"""
tests/test_derivation_steps.py

Validates the schema, syntax, delimiter integrity, and step ordering
of Step-by-Step Derivation Accordions across the 256 formula shards.
"""

import json
import os
import pytest
from jsonschema import Draft7Validator
from tests.conftest import get_cached_shard_dicts

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCHEMA_PATH = os.path.join(PROJECT_ROOT, "app", "config", "formula.schema.json")


def load_formula_schema():
    assert os.path.exists(SCHEMA_PATH), f"Missing schema at {SCHEMA_PATH}"
    with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def test_schema_defines_derivation_steps():
    """Verify that formula.schema.json specifies derivation_steps and derivation_type."""
    schema = load_formula_schema()
    props = schema.get("additionalProperties", {}).get("properties", {})
    assert "derivation_steps" in props, "formula.schema.json must define derivation_steps"
    assert "derivation_type" in props, "formula.schema.json must define derivation_type"
    
    steps_schema = props["derivation_steps"]
    assert steps_schema.get("type") == "array"
    assert steps_schema.get("items", {}).get("required") == ["step", "latex", "rationale"]


def test_canonical_formulas_have_derivation_steps():
    """Verify that canonical seed formulas have multi-step derivations."""
    canonical_ids = [
        "euler-lagrange-equations",
        "time-independent-schrodinger-53ae29ae",
        "relativistic-energy-momentum-invariant-f61a9ff1",
        "schwarzschild-metric",
        "wave-equation-physics-816dc899",
        "local-energy-conservation-in-electromagnetism-7fd769fd",
        "dirac-equation-relativistic",
        "algebraic-uncertainty-bound-9e7e0df3",
        "plancks-law",
        "carnot-efficiency-factor-47f8b746",
        "expansion-clock-26a3aced",
        "exact-gravitational-redshift-factor-schwarzschild-5a0de121",
        "hamiltons-equations",
        "virial-theorem",
        "snells-law-of-refraction-74d97afe",
        "larmor-formula-aa594928",
        "relativistic-sum-5e65d748",
        "relativistic-doppler-factor-receding-source-f059487f",
        "de-broglie-relation-8bbf6275",
        "photoelectric-equation-einstein-identity-1-3be3f842-00b8e623",
        "bernoulli-constant-standard-form-ff90fb4b",
        "jeans-mass-critical-threshold-21a223b3",
        "chandrasekhar-limit-88f98df2-31bbfff0-c5efb2d1",
        "stefan-boltzmann-law",
        "total-field-56c1f6d7",
        "matrix-math-8b8a3af3",
        "unified-wave-3e179f6c",
        "technical-relation-02b01ceb",
        "free-waves-2fc9d212",
        "fermi-golden-rule-interaction-024fbf64",
        "maxwell-boltzmann-speed-distribution",
        "dimensional-reduction-42f3bbfb",
        "recombination-era-identity-1-f2d0deec-439586e5",
        "geodesic-equation-in-general-relativity-e9a37d9e",
        "relativistic-edge-6bd78c24",
        "geometric-bending-32fd3f54",
        "noether-rule-58a13a95",
        "higgs-kibble-mechanism-identity-1-246b2a79-548a3047",
        "classical-yukawa-potential-pole-7e982f85",
        "yang-mills-curvature-general-3f6b1546",
        "debye-specific-heat-90ea8693",
        "london-equation-8bf340c8",
        "superconducting-gap-equation-ident-4f2aa7e5",
        "hall-conductivity-quantization-law-5524fc65",
        "navier-stokes-momentum-viscous-form-7b93eee6",
        "tov-equation-identity-1-6e8eb3b1-43637a35",
        "hawking-temperature-schwarzschild",
        "friedmann-acceleration-equation-expansion-4aa65f2c",
        "ampere-maxwell-law",
        "adiabatic-process-equation-for-ideal-gas-c04c4026",
        "lorentz-transformations-identity-1-1f8aae35-61f743d4",
        "orbit-stability-b0058333",
        "orbital-angular-momentum-afe05d2a",
        "definition-of-canonical-momentum",
        "variation-of-action",
        "generalized-force-law-014c3b75",
        "work-energy-theorem-integral",
        "net-external-force-law-fa53d667",
        "hamiltonian-energy-identity-493b3a3c",
        "lagrangian-for-free-particle",
        "temperature-link-f5b2150a",
        "entropy-derivative-2654973e",
        "statistical-mean-identity-1-b75a734e-820f488c",
        "grand-canonical-ensemble-identity-1-36347184-16b76b72",
        "density-of-states-identity-1-fac333b9-e5683d20",
        "maximum-entropy-equilibrium-state-714b3ee6",
        "entanglement-entropy-identity-1-52a4c2e6-f9444fb5",
        "time-dependent-schrodinger-e3d395cd",
        "canonical-commutation-relation-e0328594",
        "oscillator-hamiltonian-algebraic-eec20ea1",
        "probability-current-vector-3783f63c",
        "reciprocal-primitive-vector-transform-27b61553",
        "bragg-diffraction-reciprocal-limit-59e541de",
        "monoatomic-lattice-dispersion-relation-3b911160",
        "bloch-wavefunction-condensed-c8c165bc",
        "first-london-equation-acceleration-68a286ae",
        "material-derivative-operator-fluid-46089746",
        "euler-equation-momentum",
        "incompressible-laplace-potential-flow-eb7744a6",
        "reynolds-number-scaling-ident-b08188f8",
        "kelvin-circulation-invariance-law-2000f7f7",
        "instability-math-665b9678",
        "cauchy-riemann-differentiability-idents-2087b552",
        "cauchy-integral-theorem-boundary-ident-8815feaa",
        "cauchy-integral-formula-ident-4d88cd56",
        "fourier-transform-forward-ident-5ca854f6",
        "parseval-theorem-energy-conservation-ident-c46e59d3",
        "greens-function-integral-solution-ident-46642bfc",
        "sturm-liouville-orthogonality-relation-f0a882e7",
        "helmholtz-decomposition-identity-a9d4d53f",
        "qft-qed-lagrangian-f42f7650",
        "ckm-unitary-triangle-closure-relation-9141f5b2",
        "electron-anomalous-magnetic-moment-26a2cf45",
        "von-neumann-measurement-chain-ident-accfc7c1",
        "projection-postulate-von-neumann-ident-c15721b0",
        "ontology-identity-1-8fc2010b",
        "existence-bias-cd89ac90"
    ]
    aliases_path = os.path.join(PROJECT_ROOT, "app", "config", "content", "formula_aliases.json")
    aliases = {}
    if os.path.exists(aliases_path):
        with open(aliases_path, "r", encoding="utf-8") as af:
            aliases = json.load(af)

    all_by_id = {}
    for _, data in get_cached_shard_dicts():
        all_by_id.update(data)

    found = {}
    for cid in canonical_ids:
        resolved = cid if cid in all_by_id else aliases.get(cid, cid)
        if resolved in all_by_id:
            found[cid] = all_by_id[resolved]

    for cid in canonical_ids:
        assert cid in found, f"Canonical formula {cid} not found in shards"
        f_data = found[cid]
        assert "derivation_steps" in f_data, f"{cid} missing derivation_steps"
        steps = f_data["derivation_steps"]
        assert isinstance(steps, list), f"{cid} derivation_steps must be a list"
        assert len(steps) >= 4, f"{cid} expected >= 4 derivation steps, found {len(steps)}"

        for i, s in enumerate(steps):
            assert s["step"] == i + 1, f"{cid} step numbers must be sequential (expected {i+1}, got {s['step']})"
            assert isinstance(s["latex"], str) and len(s["latex"].strip()) > 0, f"{cid} step {i+1} empty latex"
            assert isinstance(s["rationale"], str) and len(s["rationale"].strip()) > 10, f"{cid} step {i+1} empty rationale"


def test_all_derivation_steps_schema_and_tex_integrity():
    """Verify that every formula containing derivation_steps obeys strict schema and TeX syntax."""
    schema = load_formula_schema()
    validator = Draft7Validator(schema)

    total_with_steps = 0
    for shard, data in get_cached_shard_dicts():
        for err in validator.iter_errors(data):
            pytest.fail(f"Schema violation in {os.path.basename(shard)}: {err.message}")

        for fid, f_data in data.items():
            if isinstance(f_data, dict) and "derivation_steps" in f_data:
                steps = f_data["derivation_steps"]
                if steps:
                    total_with_steps += 1
                    for st in steps:
                        # Check balanced braces in LaTeX
                        latex = st["latex"]
                        open_braces = latex.count("{") - latex.count("\\{")
                        close_braces = latex.count("}") - latex.count("\\}")
                        assert open_braces == close_braces, f"Unbalanced braces in {fid} step {st.get('step')}: {latex}"

                        # Check balanced dollar delimiters in rationale
                        rat = st["rationale"]
                        unescaped_dollars = rat.count("$") - rat.count("\\$")
                        assert unescaped_dollars % 2 == 0, f"Unbalanced math dollar delimiters in {fid} rationale: {rat}"

    assert total_with_steps >= 135, f"Expected at least 135 formulas with derivation steps, found {total_with_steps}"


def test_homepage_topic_hub_and_simulation_primaries_have_derivation_steps():
    """Lock 100% step-by-step derivation coverage across all 12 Homepage flagships, 12 Topic Hub axioms, and 17 Simulation primaries."""
    flagship_ids = [
        # 12 Homepage Discipline Flagships
        "euler-lagrange-equations",
        "ampere-maxwell-law",
        "hydrodynamic-stability-identity-1-2331b432-0e706a9a",
        "statistical-entropy-bcb2d134",
        "time-dependent-schrodinger-equation",
        "bloch-wavefunction-condensed-c8c165bc",
        "standard-model-lagrangian-f2947c97",
        "path-integral-7abe0d1c",
        "einstein-field-equations-cosmological-constant",
        "expansion-clock-26a3aced",
        "s-matrix-basis-identity-1-b99f66de-20172664",
        "bell-chsh-inequality-a9d6c165",
        # 12 Topic Hub Playable Axioms
        "lorentz-factor-exact",
        "navier-stokes-momentum-viscous-form-7b93eee6",
        "quantum-interference-law-99264ac0",
        "nonlinear-pendulum-hamiltonian",
        "gausss-law",
        "maxwell-boltzmann-speed-distribution",
        "two-band-peierls-bloch-dispersion",
        "quartic-scalar-symmetry-breaking-potential",
        "path-integral-propagator",
        "square-wave-fourier-partial-sum",
        "ontology-identity-1-8fc2010b",
    ]
    sims_path = os.path.join(PROJECT_ROOT, "app", "config", "simulations.json")
    with open(sims_path, "r", encoding="utf-8") as sf:
        sims = json.load(sf)
    assert len(sims) >= 17, f"Expected >= 17 simulations, found {len(sims)}"
    for sim_slug, sim_data in sims.items():
        prim_id = sim_data.get("primary_formula_id")
        assert prim_id, f"Simulation {sim_slug} missing primary_formula_id"
        flagship_ids.append(prim_id)

    aliases_path = os.path.join(PROJECT_ROOT, "app", "config", "content", "formula_aliases.json")
    with open(aliases_path, "r", encoding="utf-8") as af:
        aliases = json.load(af)

    all_by_id = {}
    for _, data in get_cached_shard_dicts():
        all_by_id.update(data)

    for fid in flagship_ids:
        resolved = fid if fid in all_by_id else aliases.get(fid, fid)
        assert resolved in all_by_id, f"Flagship formula {fid} ({resolved}) missing from shards"
        steps = all_by_id[resolved].get("derivation_steps")
        assert isinstance(steps, list) and len(steps) >= 4, (
            f"Flagship formula {fid} ({resolved}) must have >= 4 derivation steps"
        )

