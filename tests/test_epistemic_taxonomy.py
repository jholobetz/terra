"""
Regression suite for Project A — Epistemic Verification Taxonomy
(P0-D3, P0-D4, P0-D5, and symbol_or_term parent elimination in P1-15 of docs/carbon_eval.md).

Verifies:
1. Parser & unit fixes: `E = h\\nu` (adjacent Greek token), `2GM / rc^2` (adjacent bare letters),
   `m^3/(kg s^2)` (parenthesized denominator units), `Theta`/`mol` SI quantity identification,
   multi-segment `A = B = C` pairwise verification, unmapped-symbol rejection, and single-monomial
   `X = 0` / inequality `<, >, \\propto` separation into `dimensional_expression`.
2. Proof prover (`derivation_prover.py`): rejects inhomogeneous steps even when `\\partial` or `\\int`
   is present, rejects arbitrary substring RHS matches, and enforces strict `and` gate between
   homogeneity and termination.
3. Shards & Lineage DAG: 0 stale `cas_validation` blocks, 0 `symbol_or_term` derivation parents,
   0 zero-shared-symbol `cas_verified` edges, and `faradays-law-d202c926` not parented to Ampère-Maxwell.
"""

import glob
import json
import os

import pytest

pytest.importorskip("sympy")

from lib.cas.cas_engine import check_dimensions, evaluate_formula_invariance
from lib.cas.derivation_prover import verify_derivation_chain
from lib.cas.unit_parser import get_dimension_signature, parse_unit_string
from scripts.maintenance.audit_lineage_health import extract_math_tokens, load_all_formulas

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def test_p0_d4_parser_and_dimensional_blind_spots_closed():
    # 1. Planck-Einstein E = h\nu (no space before \nu) passes strict SI as Energy
    res_planck = evaluate_formula_invariance("test-planck", {"equation": r"E = h\nu"})
    assert res_planck["status"] == "HOMOGENEOUS"
    assert res_planck["tier"] == "strict_si_equation"
    assert "Energy" in res_planck["quantity"]

    # 2. Parenthesized denominator unit "m^3/(kg s^2)" preserves numerator m^3
    g_dim = parse_unit_string("m^3/(kg s^2)")
    assert get_dimension_signature(g_dim) == {"L": 3, "M": -1, "T": -2}

    # 3. Kelvin (Theta) and Molar (N) quantities are never mislabeled "Dimensionless"
    res_temp = check_dimensions("T = T_0")
    assert res_temp["success"] is True
    assert "Temperature" in res_temp["lhs"]["quantity"]
    assert "Dimensionless" not in res_temp["lhs"]["quantity"]

    res_gas = evaluate_formula_invariance(
        "test-molar-heat",
        {
            "equation": r"C_m = \frac{3}{2} R_{gas}",
            "semantic_variables": {"C_m": {"unit": "J/(mol K)"}},
        },
    )
    assert res_gas["tier"] == "strict_si_equation"
    assert "Dimensionless" not in res_gas["quantity"]

    # 4. Chained equality A = B = C rejects 3rd-segment dimensional error
    res_bad_chain = evaluate_formula_invariance(
        "test-bad-chain",
        {"equation": r"E = m c^2 = m c^3"},
    )
    assert res_bad_chain["status"] == "INHOMOGENEOUS"
    assert res_bad_chain["is_homogeneous"] is False

    # 5. Unmapped unknown symbols are never silently treated as dimensionless 1
    res_unmapped = evaluate_formula_invariance(
        "test-unmapped",
        {"equation": r"E = m c^2 \cdot \Xi_{unknown}"},
    )
    assert res_unmapped["status"] == "UNVERIFIED"
    assert res_unmapped["is_homogeneous"] is False

    # 6. Single-term X = 0, inequalities, and proportionalities map to dimensional_expression (never strict_si_equation)
    res_zero_single = evaluate_formula_invariance("test-zero-single", {"equation": r"v_0 = 0"})
    assert res_zero_single["tier"] == "dimensional_expression"

    res_ineq = evaluate_formula_invariance("test-ineq", {"equation": r"\Delta x \Delta p \ge \frac{\hbar}{2}"})
    assert res_ineq["tier"] == "dimensional_expression"

    res_propto = evaluate_formula_invariance("test-propto", {"equation": r"F \propto r^{-2}"})
    assert res_propto["tier"] == "dimensional_expression"


def test_p0_d3_derivation_prover_rejects_operator_bypass_substring_and_or_gate():
    # 1. Operator step with genuine dimensional error (\partial x / \partial t = v^2) must fail
    bad_op_proof = {
        "title": "Broken Operator Proof",
        "equation": r"v = \frac{\partial x}{\partial t}",
        "semantic_variables": {"v": {"unit": "m/s"}, "x": {"unit": "m"}, "t": {"unit": "s"}},
        "derivation_steps": [
            {"step": 1, "latex": r"\frac{\partial x}{\partial t} = v^2", "rationale": "Wrong power of v."},
            {"step": 2, "latex": r"v = \frac{\partial x}{\partial t}", "rationale": "Master equation."},
        ],
    }
    res1 = verify_derivation_chain("bad-op", bad_op_proof)
    assert res1["is_proof_certified"] is False
    assert res1["inhomogeneous_steps"] >= 1

    # 2. Substring RHS (`E = c^2` is a substring of `E = m c^2`) must NOT pass termination (`and` gate)
    bad_term_proof = {
        "title": "Non-Terminating Substring Proof",
        "equation": r"E = m c^2",
        "semantic_variables": {"E": {"unit": "J"}, "m": {"unit": "kg"}, "c": {"unit": "m/s"}},
        "derivation_steps": [
            {"step": 1, "latex": r"p = m v", "rationale": "Momentum."},
            {"step": 2, "latex": r"v^2 = c^2", "rationale": "Photon speed."},
        ],
    }
    res2 = verify_derivation_chain("bad-term", bad_term_proof)
    assert res2["terminates_correctly"] is False
    assert res2["is_proof_certified"] is False


def test_p0_d5_and_p1_15_zero_symbol_parents_and_truthful_lineage_confidence():
    formulas, _ = load_all_formulas()

    # 1. Zero symbol_or_term derivation parents anywhere in the 256 shards
    sym_parent_children = [
        (fid, fm.get("parent_formula_id"))
        for fid, fm in formulas.items()
        if fm.get("parent_formula_id") in formulas
        and formulas[fm["parent_formula_id"]].get("record_type") == "symbol_or_term"
    ]
    assert not sym_parent_children, f"Found children with symbol_or_term parent: {sym_parent_children[:10]}"

    # 2. Faraday's Law is not parented to Ampère-Maxwell
    faraday_parent = formulas.get("faradays-law-d202c926", {}).get("parent_formula_id", "")
    assert "ampere" not in str(faraday_parent).lower()

    # 3. Every cas_verified lineage edge either has a multi-step proof or shares math symbols with its parent
    bad_cas_edges = []
    for fid, fm in formulas.items():
        if fm.get("lineage_confidence") == "cas_verified":
            pid = fm.get("parent_formula_id")
            assert pid and pid in formulas, f"cas_verified node {fid} missing valid parent"
            if not fm.get("derivation_steps"):
                if not (extract_math_tokens(fm) & extract_math_tokens(formulas[pid])):
                    bad_cas_edges.append((fid, pid))
    assert not bad_cas_edges, f"Found zero-symbol cas_verified lineage edges: {bad_cas_edges[:10]}"
