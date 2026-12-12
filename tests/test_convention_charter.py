"""
tests/test_convention_charter.py

Enforces the Platform Sign, Metric & Unit Convention Charter (docs/conventions.md):
  1. Global Lorentzian metric signature (-, +, +, +) across all canonical formula shards,
     multi-step proofs, and subtopic hero/inline MathJax SVGs.
  2. SI electromagnetic units by default, with any historical Gaussian/CGS card
     explicitly labeled in its title.
  3. Zero silent intra-page or intra-proof convention flips.
"""

import glob
import html
import json
import os
import re
from tests.conftest import get_cached_shard_dicts

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONVENTIONS_DOC = os.path.join(PROJECT_ROOT, "docs", "conventions.md")
CONTENT_DIR = os.path.join(PROJECT_ROOT, "app", "config", "content")

# Explicitly named historical/pedagogical reference definitions documenting the alternative (+---) convention
EXPLICIT_WEST_REF_IDS = {
    "flat-spacetime-metric-signature-plusminusminusminus",
    "minkowski-metric-plus-minus-minus-minus",
    "minkowski-metric-signature-convention-dfec9c2c",
    "minkowski-metric-signature-mostly-minus-convention-a6d7a433",
    "minkowski-metric-signature-mostly-minus-convention-df936b8b",
    "minkowski-metric-signature-plus-minus-minus-minus",
    "minkowski-metric-signature-spacetime-convention-0bf7edf9",
    "minkowski-metric-time-time-component-fa7c7fd8",
    "spacelike-separation-squared-negative",
}

# Signature-invariant proper-time formulas (c^2 d\tau^2 = c^2 dt^2 - d\mathbf{x}^2 > 0 in both signatures)
SIGNATURE_INVARIANT_PROPER_TAU_IDS = {
    "invariant-separation-2ed918a6",
    "invariant-spacetime-interval-differential-2ed918a6",
    "minkowski-line-element-1d-60812d36",
    "minkowski-spacetime-interval-squared-8af8a4ba",
    "spacetime-interval-60812d36",
}

# Gateway articles permitted to explicitly contrast (+,-,-,-) vs (-,+,+,+) in comparative prose
COMPARATIVE_SUBTOPIC_SLUGS = {
    "index-lowering-operation",
    "metric-tensor",
    "minkowski-metric",
    "parity-inversion",  # P^\mu{}_\nu = diag(1,-1,-1,-1) is the spatial parity operator, not \eta_{\mu\nu}
}

FORBIDDEN_WEST_EQUATION_PATTERNS = [
    (
        "west_ds2_interval",
        re.compile(
            r"(?:d?s\^2\s*=\s*(?:\\eta_\{\\mu\\nu\}\s*dx\^\\mu\s*dx\^\\nu\s*=\s*|x\^\\mu\s*x_\\mu\s*=\s*)?)"
            r"(?:\(\s*c\s*dt\s*\)\^2|c\^2\s*d?t\^2)\s*-\s*(?:\(\s*dx|dx\^2|d\\mathbf\{x\}|\\mathbf\{x\}\^2|d\\mathbf\{r\}|dr\^2|a(?:\(t\))?\^2)"
        ),
    ),
    (
        "west_proper_time_sqrt_positive_ds2",
        re.compile(r"d\\tau\s*=\s*(?:\\frac\{\\sqrt\{\s*ds\^2\s*\}\}\{c\}|\\sqrt\{\s*ds\^2\s*\}\s*/\s*c)"),
    ),
    (
        "west_schwarzschild",
        re.compile(r"ds\^2\s*=\s*(?:\\left)?\(\s*1\s*-\s*\\frac\{(?:2GM|r_s)[^=]*c\^2\s*dt\^2\s*-"),
    ),
    (
        "west_metric_diag",
        re.compile(
            r"\\eta_\{\\mu\\nu\}\s*=\s*(?:diag|\\mathrm\{diag\}|\\text\{diag\}|\\operatorname\{diag\})\s*\(\s*\+?1\s*,\s*-1\s*,\s*-1\s*,\s*-1\s*\)"
        ),
    ),
    (
        "west_four_momentum_norm",
        re.compile(
            r"[pP]\^\{?\\mu\}?\s*[pP]_\{?\\mu\}?(?:\s*=\s*[^=]+)*\s*=\s*\+?\s*m(?:_0)?\^2"
            r"|[pP]_\{?\\mu\}?\s*[pP]\^\{?\\mu\}?(?:\s*=\s*[^=]+)*\s*=\s*\+?\s*m(?:_0)?\^2"
        ),
    ),
    (
        "west_four_velocity_norm",
        re.compile(r"(?:[uU]\^\\mu\s*[uU]_\\mu|U\^2)\s*=\s*\+?\s*c\^2\b"),
    ),
    (
        "west_dalembertian_def",
        re.compile(
            r"(?:\\Box|\\square)\s*(?:=|\\equiv)\s*(?:\\partial_\\mu\s*\\partial\^\\mu\s*=\s*)?"
            r"(?:\\frac\{1\}\{c\^2\}\s*(?:\\partial_t\^2|\\frac\{\\partial\^2\}\{\\partial t\^2\})\s*-\s*\\nabla\^2|\\partial_t\^2\s*-\s*\\nabla\^2)"
        ),
    ),
    (
        "west_klein_gordon_proca",
        re.compile(r"\(\s*(?:\\Box|\\square|\\partial_\\mu\s*\\partial\^\\mu)\s*\+\s*(?:m\^2|\\mu\^2|m_0\^2|\\frac\{m\^2)"),
    ),
    (
        "west_clifford_algebra",
        re.compile(r"\\\{\s*\\gamma\^\\mu\s*,\s*\\gamma\^\\nu\s*\\\}\s*=\s*\+?\s*2\s*(?:\\eta|g)\^\{\\mu\\nu\}"),
    ),
    (
        "west_covariant_maxwell",
        re.compile(r"\\partial_\\mu\s*F\^\{\\mu\\nu\}\s*=\s*\+?\s*\\mu_0\s*[jJ]\^\\nu"),
    ),
    (
        "west_em_potential_wave",
        re.compile(r"(?:\\Box|\\square|\\partial_\\mu\s*\\partial\^\\mu)\s*A\^(?:\\mu|\\nu)\s*=\s*\+?\s*\\mu_0\s*[jJ]"),
    ),
]


def test_conventions_charter_doc_exists():
    assert os.path.exists(CONVENTIONS_DOC), "Missing docs/conventions.md"
    with open(CONVENTIONS_DOC, "r", encoding="utf-8") as f:
        text = f.read()
    assert "(-, +, +, +)" in text
    assert "\\{\\gamma^\\mu, \\gamma^\\nu\\} = -2\\eta^{\\mu\\nu}" in text
    assert "\\Box A^\\mu = -\\mu_0 J^\\mu" in text


def test_canonical_formulas_adhere_to_east_coast_and_si():
    violations = []
    cgs_unlabeled = []
    cgs_eq_re = re.compile(r"\\frac\{B\^2\}\{8\\pi\}|\\frac\{2\}\{3\}\s*\\frac\{q\^2\}\{c\^3\}")

    for _shard_path, shard_data in get_cached_shard_dicts():
        for fid, fm in shard_data.items():
            if fid in EXPLICIT_WEST_REF_IDS or fid in SIGNATURE_INVARIANT_PROPER_TAU_IDS or fid == "parity-transformation-matrix":
                continue
            eq = str(fm.get("equation", ""))
            for rule_name, rx in FORBIDDEN_WEST_EQUATION_PATTERNS:
                if rx.search(eq):
                    violations.append(f"{fid} [{rule_name}]: {eq}")
            if cgs_eq_re.search(eq):
                title = str(fm.get("title", ""))
                if not re.search(r"Gaussian|CGS", title, re.IGNORECASE):
                    cgs_unlabeled.append(f"{fid}: title='{title}' eq='{eq}'")

    assert not violations, f"Found {len(violations)} West-Coast formula violations:\n  " + "\n  ".join(violations[:20])
    assert not cgs_unlabeled, f"Found unlabeled Gaussian/CGS formulas:\n  " + "\n  ".join(cgs_unlabeled)


def test_multi_step_proofs_adhere_to_east_coast_charter():
    proof_violations = []
    formulas_by_id = {}
    for _sp, sd in get_cached_shard_dicts():
        formulas_by_id.update(sd)

    for fid, fm in formulas_by_id.items():
        steps = fm.get("derivation_steps")
        if not steps:
            continue
        for stp in steps:
            lx = str(stp.get("latex", ""))
            for rule_name, rx in FORBIDDEN_WEST_EQUATION_PATTERNS:
                if rx.search(lx):
                    proof_violations.append(f"{fid} Step {stp.get('step')} [{rule_name}]: {lx}")
            if r"\text{or}" in lx and r"\Box +" in lx:
                proof_violations.append(f"{fid} Step {stp.get('step')} [ambiguous_or_sign]: {lx}")

    assert not proof_violations, "Proof convention violations:\n  " + "\n  ".join(proof_violations)

    # Explicit regression checks on the 5 flagship relativistic/QFT/EM proofs
    assert r"-2\eta^{\mu\nu}" in formulas_by_id["dirac-equation-relativistic"]["derivation_steps"][3]["latex"]
    assert r"\Box A^\mu = -\mu_0 J^\mu" in formulas_by_id["unified-wave-3e179f6c"]["derivation_steps"][4]["latex"]
    assert formulas_by_id["klein-gordon-equation-mass"]["equation"] == r"(\Box - \mu^2)\phi = 0"
    assert r"(\Box - m^2)\phi = 0" in formulas_by_id["free-waves-2fc9d212"]["equation"]
    assert r"- (D_\mu \phi)^*(D^\mu \phi)" in formulas_by_id["higgs-kibble-mechanism-identity-1-246b2a79-548a3047"]["derivation_steps"][0]["latex"]


def test_subtopics_have_coherent_east_coast_prose_and_gateway_heroes():
    svg_tex_re = re.compile(r'<svg[^>]*data-tex="([^"]*)"[^>]*>', flags=re.DOTALL)
    prose_violations = []
    card_violations = []
    gateway_records = {}

    skip_files = {
        "constants.json", "notation.json", "categories.json",
        "global_slug_registry.json", "search_index.json",
        "formula_aliases.json", "entities.json", "particles.json",
        "compiled_trie_regex.json",
    }

    for cf in sorted(glob.glob(os.path.join(CONTENT_DIR, "*.json"))):
        if os.path.basename(cf) in skip_files:
            continue
        with open(cf, "r", encoding="utf-8") as f:
            data = json.load(f)
        if not isinstance(data, dict):
            continue
        items = data.get("subtopics", data)
        for slug, st in items.items():
            if not isinstance(st, dict) or "content" not in st:
                continue
            if slug in ("klein-gordon-equation", "dirac-equation", "minkowski-spacetime", "schwarzschild-metric", "larmor-formula"):
                gateway_records[slug] = st

            if slug not in COMPARATIVE_SUBTOPIC_SLUGS:
                for fid in st.get("formula_ids", []):
                    if fid in EXPLICIT_WEST_REF_IDS:
                        card_violations.append(f"{slug} attaches explicit (+---) card {fid}")
                blob = (st.get("hero_math") or "") + "\n" + st.get("content", "")
                for m in svg_tex_re.finditer(blob):
                    tex = html.unescape(m.group(1))
                    for rule_name, rx in FORBIDDEN_WEST_EQUATION_PATTERNS:
                        if rx.search(tex):
                            prose_violations.append(f"{slug} [{rule_name}]: {tex}")

    assert not card_violations, "Subtopics attaching (+---) cards:\n  " + "\n  ".join(card_violations)
    assert not prose_violations, f"Subtopic prose convention violations ({len(prose_violations)}):\n  " + "\n  ".join(prose_violations[:25])

    # Verify gateway hero equations & top cards are no longer swapped
    assert r"(\Box - m^2)\phi = 0" in gateway_records["klein-gordon-equation"]["hero_math"]
    assert gateway_records["klein-gordon-equation"]["formula_ids"][0] == "scalar-dynamics-5c602d48"
    assert r"(i\gamma^\mu \partial_\mu - m) \psi = 0" in gateway_records["dirac-equation"]["hero_math"]
    assert gateway_records["dirac-equation"]["formula_ids"][0] == "spin-algebra-8c46e14a"
    assert gateway_records["minkowski-spacetime"]["formula_ids"][0] == "minkowski-spacetime-line-element"


def test_formula_card_prose_adheres_to_east_coast_charter():
    """
    Ensures formula shard prose fields (description, conceptual_definition, intuitive_summary,
    interpretation, symmetry_origin, limits_and_boundary) do not silently use West-Coast (+,-,-,-)
    line elements, metric diagonals, mass-shells, four-velocity norms, or (+m^2) Klein-Gordon operators
    unless the card is an allowlisted historical reference or explicitly contrasts signature conventions.
    """
    skip_ids = (
        EXPLICIT_WEST_REF_IDS
        | SIGNATURE_INVARIANT_PROPER_TAU_IDS
        | {
            "parity-transformation-matrix",
            "mandelstam-variable",
            "action-for-scalar-field",
            "light-cone-link-5dc16664",
            "the-3rd-mode-bebe8580",
        }
    )
    sign_discussion_re = re.compile(
        r"\(\s*\+\s*,\s*-\s*,\s*-\s*,\s*-\s*\)|\(\s*-\s*,\s*\+\s*,\s*\+\s*,\s*\+\s*\)"
        r"|west[\s-]coast|east[\s-]coast|mostly[\s-]minus|mostly[\s-]plus|signature\s+convention",
        re.IGNORECASE,
    )
    prose_checks = [
        (
            "west_prose_ds2",
            re.compile(
                r"ds\^2\s*=\s*\+?\s*(?:\(c\s*dt\)\^2|c\^2\s*dt\^2|dt\^2)\s*-\s*"
                r"(?:d\\mathbf\{x\}\^2|d\\vec\{x\}\^2|dx\^2|\(dx\)\^2|d\\mathbf\{r\}\^2|dr\^2)"
            ),
        ),
        (
            "west_prose_eta_diag",
            re.compile(
                r"\\eta_\{?\\mu\s*\\nu\}?\s*=\s*(?:\\operatorname\{diag\}|\\mathrm\{diag\}|\\text\{diag\}|diag)"
                r"\s*\(\s*\+?1\s*,\s*-1\s*,\s*-1\s*,\s*-1\s*\)"
            ),
        ),
        (
            "west_prose_mass_shell",
            re.compile(
                r"\b(?:[pP]\^(?:\{\\mu\}|\\mu)\s*[pP]_(?:\{\\mu\}|\\mu)|[pP]_(?:\{\\mu\}|\\mu)\s*[pP]\^(?:\{\\mu\}|\\mu))"
                r"\s*=\s*\+?\s*m(?:_0)?\^2(?:\s*c\^2|\s*c\^4)?(?!\s*-)"
            ),
        ),
        (
            "west_prose_four_velocity",
            re.compile(
                r"\b(?:[uU]\^(?:\{\\mu\}|\\mu)\s*[uU]_(?:\{\\mu\}|\\mu)|[uU]_(?:\{\\mu\}|\\mu)\s*[uU]\^(?:\{\\mu\}|\\mu))"
                r"\s*=\s*\+?\s*(?:c\^2|1)\b"
            ),
        ),
        (
            "west_prose_klein_gordon",
            re.compile(r"\(\s*\\(?:Box|square)\s*\+\s*m\^2(?:\s*c\^2\s*/\s*\\hbar\^2)?\s*\)\s*\\?(?:phi|psi|varphi|Phi)"),
        ),
    ]

    violations = []
    prose_fields = ("description", "conceptual_definition", "intuitive_summary", "interpretation", "symmetry_origin", "limits_and_boundary")
    for _sp, shard_data in get_cached_shard_dicts():
        for fid, fm in shard_data.items():
            if fid in skip_ids:
                continue
            blob = json.dumps(fm, ensure_ascii=False)
            if sign_discussion_re.search(blob):
                continue
            for pf in prose_fields:
                txt = fm.get(pf) or ""
                if not isinstance(txt, str) or not txt:
                    continue
                for rname, rx in prose_checks:
                    m = rx.search(txt)
                    if m:
                        violations.append(f"{fid}.{pf} [{rname}]: {m.group(0)}")

    assert not violations, f"Found {len(violations)} silent West-Coast prose violations:\n  " + "\n  ".join(violations[:25])


def test_spacetime_interval_and_microcausality_inequalities_adhere_to_east_coast():
    """
    Enforces East-Coast (-, +, +, +) inequality signs across all formula shards:
      - Timelike intervals satisfy ds^2 < 0 (and causal intervals ds^2 <= 0), never > 0 or >= 0.
      - Spacelike intervals and QFT microcausality commutators/anticommutators satisfy
        ds^2 > 0 / (x - y)^2 > 0 (and spacelike-or-null ds^2 >= 0), never < 0 or <= 0.
      - Formula equations contain zero raw non-ASCII Unicode math glyphs outside \\text{...}/\\mathrm{...}.
    """
    west_timelike_ineq_re = re.compile(
        r"(?:\\mathrm\{d\}s\^2|\\Delta\s*s\^2|\bds\^2|\bs\^2|\\eta_\{\\mu\\nu\}\s*\\Delta\s*x\^\\mu\s*\\Delta\s*x\^\\nu|g_\{\\mu\\nu\}\s*dx\^\\mu\s*dx\^\\nu)"
        r"[^<>]*?(?:>|\\ge|\\geq)\s*0"
    )
    west_spacelike_ineq_re = re.compile(
        r"(?:\\mathrm\{d\}s\^2|\\Delta\s*s\^2|\bds\^2|\bs\^2|\(\s*x(?:_[ijAB12])?\s*-\s*(?:y|x_[jiAB12])\s*\)\^2|\\eta_\{\\mu\\nu\}\s*\([^)]+\)\s*\([^)]+\))"
        r"[^<>]*?(?:<|\\le|\\leq)\s*0"
    )
    west_explicit_diff_re = re.compile(
        r"(?:\\mathrm\{d\}s\^2|\\Delta\s*s\^2|\bds\^2)\s*(?:=|\\equiv)\s*\+?\s*c\^2\s*(?:\\mathrm\{d\}t\^2|\(\\Delta\s*t\)\^2|\\Delta\s*t\^2|dt\^2)\s*-"
    )
    text_block_re = re.compile(r"\\(?:text|mathrm)\{[^{}]*\}")

    ineq_violations = []
    unicode_violations = []

    for _sp, shard_data in get_cached_shard_dicts():
        for fid, fm in shard_data.items():
            eq = str(fm.get("equation", ""))
            stripped_eq = text_block_re.sub("", eq)
            non_ascii = [ch for ch in stripped_eq if ord(ch) > 127]
            if non_ascii:
                unicode_violations.append(f"{fid}: non-ASCII {sorted(set(non_ascii))} in '{eq}'")

            if fid in EXPLICIT_WEST_REF_IDS or fid in SIGNATURE_INVARIANT_PROPER_TAU_IDS:
                continue

            title_l = str(fm.get("title", "")).lower()
            if west_explicit_diff_re.search(eq):
                ineq_violations.append(f"{fid} [west_interval_diff]: {eq}")

            is_timelike_title = (
                ("timelike" in title_l or "time-like" in title_l or "causal connection" in title_l or "causal (timelike" in title_l or "causal structure" in title_l)
                and "spacelike" not in title_l
                and "space-like" not in title_l
                and "ricci" not in title_l
                and "killing" not in title_l
            )
            is_spacelike_or_micro_title = (
                "spacelike" in title_l
                or "space-like" in title_l
                or "microcausality" in title_l
            )

            if is_timelike_title and west_timelike_ineq_re.search(eq):
                ineq_violations.append(f"{fid} [west_timelike_gt_zero] title='{fm.get('title')}': {eq}")
            if is_spacelike_or_micro_title and west_spacelike_ineq_re.search(eq):
                ineq_violations.append(f"{fid} [west_spacelike_lt_zero] title='{fm.get('title')}': {eq}")

    assert not unicode_violations, f"Found non-ASCII Unicode math glyphs in equations:\n  " + "\n  ".join(unicode_violations)
    assert not ineq_violations, f"Found West-Coast spacetime/microcausality inequality violations:\n  " + "\n  ".join(ineq_violations)


