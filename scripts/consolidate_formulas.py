#!/usr/bin/env python3
"""
scripts/consolidate_formulas.py

Staged, Transactional Canonical Formula Consolidation Compiler.
Merges duplicate formula records into canonical Master Human-Slug records while:
  1. Preserving clean human slugs (e.g. `euler-lagrange-equations`, `hamiltons-equations`)
     and transplanting verified multi-step `derivation_steps` and `cas_validation` onto them.
  2. Recording distinct equivalent LaTeX representations in `notation_variants` and
     indexing all variants in `app/config/formulas_latex_index.json`.
  3. Registering all retired IDs (with transitive closure) in `app/config/content/formula_aliases.json`.
  4. Rewiring reciprocal `parent_formula_id` and `subcomponents` DAG edges across all 256 shards
     with automatic hierarchical child balancing (`max_direct_children <= 22`, zero cycles, zero isolated nodes).
  5. Deduplicating `formula_ids` across subtopic & topic JSON files (`max_attachments <= 24`).
  6. Enforcing golden landmark domain invariance and zero loss of multi-step proofs.
"""

import argparse
import collections
import glob
import hashlib
import json
import os
import random
import re
import subprocess
import sys
import unicodedata
from copy import deepcopy

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from scripts.build_formula_graph import (
    build_ground_truth_domain_map,
    load_canonical_domains,
    resolve_all_domains,
)

CONTENT_DIR = os.path.join(ROOT_DIR, "app", "config", "content")
FORMULAS_DIR = os.path.join(CONTENT_DIR, "formulas")
ALIASES_PATH = os.path.join(CONTENT_DIR, "formula_aliases.json")
LATEX_INDEX_PATH = os.path.join(ROOT_DIR, "app", "config", "formulas_latex_index.json")
HASH_REGISTRY_PATH = os.path.join(ROOT_DIR, "app", "config", "formulas_hash_registry.json")

SKIP_SUBTOPIC_FILES = {
    "constants.json",
    "notation.json",
    "categories.json",
    "global_slug_registry.json",
    "search_index.json",
    "formula_aliases.json",
    "entities.json",
    "particles.json",
    "compiled_trie_regex.json",
    "pillar_profiles.json",
}

GOLDEN_DOMAINS = {
    "time-dependent-schrodinger-equation": "quantum-physics",
    "time-independent-schrodinger-equation": "quantum-physics",
    "heisenberg-uncertainty-principle": "quantum-physics",
    "probability-continuity-equation-4c9de9fa": "quantum-physics",
    "quantum-time-evolution-operator-e717a9a3": "quantum-physics",
    "schr-dinger-dynamics-c0e706de": "quantum-physics",
    "entanglement-test-9312ee27": "quantum-physics",
    "pure-state-density-operator-217cc52a": "quantum-physics",
    "the-path-integral-ab6eacde": "quantum-physics",
    "lorentz-factor-exact": "relativity",
    "einstein-field-equations": "relativity",
    "non-relativistic-limit": "relativity",
    "raychaudhuri-source-term-3b7e759f": "relativity",
    "amp-re-maxwell-identity-bf5142b0": "electromagnetism",
    "dirac-equation": "standard-model",
    "navier-stokes-momentum-fluids-27e5bf4d": "fluids-nonlinear",
    "gibbs-entropy-formula-fb0b23b8": "thermodynamics-statistical-mechanics",
    "euler-lagrange-equation": "classical-mechanics",
    "classical-kinetic-energy": "classical-mechanics",
    "stationary-action-principle-8836edf7": "classical-mechanics",
    "big-bang-start-4da62fa5": "astrophysics",
    "einstein-field-equations-simplified": "astrophysics",
    "the-cosmic-fake-6a24a3f4": "theoretical-physics",
    "time-evolution-of-expectation-value": "theoretical-physics",
}

PINNED_PHP_LATEX_IDS = {
    "area-operator-7438a24e",
    "unitary-condition-identity-18d0fe87",
    "the-100-rule-ce7b2cc3",
    "force-unifier-45f4f735",
    "minkowski-spacetime-element",
    "acceleration-rule-dd294315",
    "left-handed-projection-operator",
    "chiral-projector-completeness-relation-f2c6b0d7",
    "liouville-von-neumann-equation",
    "energy-levels-of-quantum-harmonic-oscillator-fd4cf7f2",
    "superconducting-magnetic-flux-quantum",
    "fluid-mass-conservation-form-07fd9f29",
    "magnetostatic-stationarity-condition",
    "hamilton-jacobi-canonical-momentum",
    "generalized-velocity-scalar-definition",
    "maximally-mixed-density-matrix",
    "cosmological-number-density-dilution",
    "position-4-vector-cc4585c8",
    "contravariant-spacetime-four-position",
    "position-basis-dirac-orthonormality",
    "vacuum-einstein-field-equations",
    "quantum-state-purity",
    "magnetic-flux-surface-integral",
    "magnetic-flux-through-a-surface-cf473699",
    "spin-cartesian-xy-commutation-relation",
    "non-abelian-gauge-potential-expansion",
    "monatomic-ideal-gas-isochoric-molar-heat-capacity",
    "ckm-matrix-unitarity",
    "su3-generators-gell-mann-matrices",
    "kinematic-viscosity-definition",
    "thermodynamic-enthalpy-definition",
    "hamilton-jacobi-energy-action-relation",
    "feynman-covariant-dirac-slash-operator",
    "scalar-dynamics-5c602d48",
    "spin-algebra-8c46e14a",
    "minkowski-spacetime-line-element",
    "nonlinear-pendulum-hamiltonian",
    "two-band-peierls-bloch-dispersion",
    "quartic-scalar-symmetry-breaking-potential",
    "square-wave-fourier-partial-sum",
    "mass-energy-equivalence",
    "einstein-tensor-bf76061d",
    "dirac-adjoint",
    "bosonic-algebra-48a4aef2",
    "trace-of-the-stress-energy-tensor-edb4a2fb",
    "minkowski-spacetime-coordinates",
    "origin-of-chance-f54dd2b4",
    "time-dependent-schrdinger-equation-dirac-88a94802",
    "gravitational-potential",
    "inverse-distance-potential-relation-c66bfbfb",
    "born-rule-823b20e1",
    "infinitesimal-spacetime-interval-and-proper-time-849509ea",
    "mayers-relation-for-ideal-gases-a9860c08",
}

GENERIC_PLACEHOLDER_TITLES = {
    "transformation and invariance structure",
    "fundamental governing relation",
    "governing differential equation",
    "constitutive physical relation",
    "conservation law",
    "dispersion relation",
    "continuity equation",
    "wave equation",
    "eigenvalue equation",
    "partition function",
    "hamiltonian",
    "lagrangian",
    "action functional",
}

HEX_SUFFIX_RE = re.compile(r"-[0-9a-f]{8}$", re.IGNORECASE)
AUTO_IDENTITY_RE = re.compile(r"-identity-\d+(?:-[0-9a-f]{8})*", re.IGNORECASE)
CONFIDENCE_RANK = {
    "cas_verified": 5,
    "root_axiom": 4,
    "curated": 3,
    "heuristic_dim_checked": 2,
    "heuristic": 1,
}
MAX_DIRECT_CHILDREN = 22
MAX_SUBTOPIC_ATTACHMENTS = 24
ROOT_DERIVATION_TYPES = {
    "AXIOMATIC_FOUNDATION",
    "DEFINITION",
    "EMPIRICAL_LAW",
    "POSTULATE",
    "FUNDAMENTAL_CONSTANT",
    "THEORETICAL_DERIVATION",
}


def norm_title_key(title: str) -> str:
    t = (title or "").strip().lower()
    t = t.replace("’", "'").replace("‘", "'").replace("`", "'")
    t = "".join(c for c in unicodedata.normalize("NFKD", t) if not unicodedata.combining(c))
    t = t.replace("'", "")
    t = re.sub(r"[^a-z0-9]+", " ", t).strip()
    return t


def norm_eq_key(latex: str) -> str:
    s = (latex or "").strip()
    if s.startswith("<svg"):
        m = re.search(r'data-tex="([^"]+)"', s)
        s = m.group(1) if m else ""
    s = re.sub(r"^(?:\\\[|\\\(|[$]+)|(?:\\\]|\\\)|[$]+)$", "", s).strip()
    s = re.sub(r"\\(?:left|right)(?![a-zA-Z])", "", s)
    s = re.sub(r"\\(?:quad|qquad|,|;|:|!|\s)", "", s)
    s = re.sub(r"\\(?:dfrac|tfrac)(?![a-zA-Z])", r"\\frac", s)
    s = re.sub(r"\\(?:mathrm|text)\{d\}(?=[a-zA-Z\\/])", "d", s)
    s = re.sub(r"([_^])\{([a-zA-Z0-9])\}", r"\1\2", s)
    s = re.sub(r"\s+", "", s)
    return s


def php_normalize_latex_for_index(latex: str) -> str:
    """Calls PhysicsService::normalizeLatex via PHP CLI once in batch for exact index parity."""
    raise RuntimeError("Use batch_php_normalize_latex() for 100% parity with LatexSanitizer.php")


def batch_php_normalize_latex(latex_list: list[str]) -> dict[str, str]:
    if not latex_list:
        return {}
    unique = sorted(set(x for x in latex_list if x and not x.strip().startswith("<svg")))
    if not unique:
        return {}
    php_code = (
        "define('PROJECT_ROOT', " + json.dumps(ROOT_DIR) + ");"
        "require_once PROJECT_ROOT . '/vendor/autoload.php';"
        "require_once PROJECT_ROOT . '/app/logic/LatexSanitizer.php';"
        "$s = new \\app\\logic\\LatexSanitizer();"
        "$in = json_decode(stream_get_contents(STDIN), true) ?: [];"
        "$out = [];"
        "foreach ($in as $tex) { $out[$tex] = $s->normalizeLatex((string)$tex); }"
        "echo json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);"
    )
    proc = subprocess.run(
        ["php", "-r", php_code],
        input=json.dumps(unique),
        text=True,
        capture_output=True,
        check=True,
    )
    return json.loads(proc.stdout)


def is_clean_human_slug(fid: str) -> bool:
    return not HEX_SUFFIX_RE.search(fid) and not AUTO_IDENTITY_RE.search(fid)


def master_election_key(fid: str, rec: dict, pinned_never_retire: set[str]) -> tuple:
    """
    Elects the surviving canonical ID for a duplicate cluster.
    Honors the mandate:
      1. Never retire a golden/PHP-pinned ID (if present in group, it must survive).
      2. Prefer clean human slug (no -8hex suffix, no -identity-N stub); proofs on -8hex
         clones are transplanted onto the surviving clean human slug!
      3. Among clean slugs (or if all have -8hex), prefer existing multi-step proof,
         CAS verification, equation record_type, shorter clean slug.
    """
    is_pinned = 1 if fid in pinned_never_retire else 0
    clean_slug = 1 if is_clean_human_slug(fid) else 0
    not_auto_id = 0 if AUTO_IDENTITY_RE.search(fid) else 1
    steps = rec.get("derivation_steps")
    has_proof = 1 if isinstance(steps, list) and len(steps) > 0 else 0
    conf = CONFIDENCE_RANK.get(rec.get("lineage_confidence", "heuristic"), 0)
    is_eq = 1 if rec.get("record_type", "equation") == "equation" else 0
    children_cnt = len(rec.get("subcomponents") or [])
    clean_len_tiebreak = -len(fid) if clean_slug else 0
    title_specificity = len(extract_title_content_words(rec.get("title", "")))
    return (
        is_pinned,
        clean_slug,
        not_auto_id,
        has_proof,
        conf,
        is_eq,
        clean_len_tiebreak,
        min(children_cnt, 15),
        title_specificity,
        -len(fid),
        fid,
    )


def load_all_state():
    formulas = {}
    shard_map = {}
    for sp in sorted(glob.glob(os.path.join(FORMULAS_DIR, "*", "shard_*.json"))):
        with open(sp, "r", encoding="utf-8") as f:
            data = json.load(f)
        shard_map[sp] = data
        for fid, rec in data.items():
            formulas[fid] = rec

    with open(ALIASES_PATH, "r", encoding="utf-8") as f:
        aliases = json.load(f)

    subtopic_files = {}
    for cp in sorted(glob.glob(os.path.join(CONTENT_DIR, "*.json"))):
        bn = os.path.basename(cp)
        if bn in SKIP_SUBTOPIC_FILES:
            continue
        with open(cp, "r", encoding="utf-8") as f:
            subtopic_files[cp] = json.load(f)

    topic_files = {}
    for tp in sorted(glob.glob(os.path.join(CONTENT_DIR, "topics", "*.json"))):
        with open(tp, "r", encoding="utf-8") as f:
            topic_files[tp] = json.load(f)

    return formulas, shard_map, aliases, subtopic_files, topic_files


def count_subtopic_attachments(subtopic_files: dict) -> collections.Counter:
    counts = collections.Counter()
    for _path, data in subtopic_files.items():
        container = data.get("subtopics", data)
        for _slug, st in container.items():
            if isinstance(st, dict) and isinstance(st.get("formula_ids"), list):
                for fid in st["formula_ids"]:
                    counts[fid] += 1
    return counts


def build_stage1_groups(formulas: dict, subtopic_files: dict) -> list[dict]:
    """
    Constructs Stage 1 consolidation groups:
      Part 1A: Curated Flagship Canon Families (Hamilton, Euler-Lagrange, TDSE, Einstein No-Lambda & With-Lambda)
      Part 1B: Tier A Pure Exact Clones (100% identical specific title + 100% identical normalized equation)
    """
    never_retire = set(GOLDEN_DOMAINS.keys()) | PINNED_PHP_LATEX_IDS
    groups = []
    claimed_ids = set()

    # 1A-1: Hamilton's Canonical Equations of Motion
    hamilton_clones = [
        ("hamilton-canonical-equations-5314f032", "Newton Dot"),
        ("hamiltons-equations-of-motion", "Compact Partial"),
        ("deterministic-path-identity-1-4eade3c6-acc37a49", "Contravariant Index"),
        ("canonical-physics-pdes-triumvirate-8b23c7b1", "Coupled System"),
        ("phase-space-orbit-identity-1-a501cf00-c37e5e3c", "Newton Dot"),
    ]
    h_retire = [cid for cid, _ in hamilton_clones if cid in formulas]
    if "hamiltons-equations" in formulas and h_retire:
        groups.append({
            "kind": "flagship",
            "label": "Hamilton's Canonical Equations of Motion",
            "master_id": "hamiltons-equations",
            "retire_ids": h_retire,
            "variant_labels": dict(hamilton_clones),
        })
        claimed_ids.update(["hamiltons-equations"] + h_retire)

    # 1A-2: Euler-Lagrange Equations of Motion (Clean Human Slug Promotion + 5-Step Proof Transplant!)
    el_clones = [
        ("euler-lagrange-equations-dcda7a85", "Canonical"),
        ("euler-lagrange-equation-0416c073", "RHS Force Form"),
        ("stationary-action-234d4f80", "RHS Force Form"),
        ("euler-lagrange-relation-ce13fc9e", "Single-Coordinate"),
        ("euler-lagrange-equation-of-motion-e00b5898", "Reversed Sign"),
        ("euler-lagrange-equation-variational-06525c59", "Script Lagrangian"),
        ("the-equation-of-motion-a0d000cd", "Script Lagrangian"),
        ("the-operator-shift-c0b4b7cd", "Script Reversed"),
        ("vector-coupling-ec028c33", "Canonical"),
    ]
    el_retire = [cid for cid, _ in el_clones if cid in formulas]
    if "euler-lagrange-equations" in formulas and el_retire:
        groups.append({
            "kind": "flagship",
            "label": "Euler-Lagrange Equations of Motion (Clean-Slug Proof Transplant)",
            "master_id": "euler-lagrange-equations",
            "retire_ids": el_retire,
            "variant_labels": dict(el_clones),
        })
        claimed_ids.update(["euler-lagrange-equations"] + el_retire)

    # 1A-3: Time-Dependent Schrödinger Equation (preserving quantum-physics golden domain vote)
    tdse_clones = [
        ("time-dependent-schrdinger-equation-c0e706de", "Dirac Ket"),
        ("time-dependent-schrdinger-equation-964bb78c", "Time-Indexed Ket"),
        ("time-dependent-schrdinger-equation-9d7d7281", "Operator Wavefunction"),
    ]
    tdse_retire = [cid for cid, _ in tdse_clones if cid in formulas]
    if "time-dependent-schrodinger-equation" in formulas and tdse_retire:
        groups.append({
            "kind": "flagship",
            "label": "Time-Dependent Schrödinger Equation",
            "master_id": "time-dependent-schrodinger-equation",
            "retire_ids": tdse_retire,
            "variant_labels": dict(tdse_clones),
        })
        claimed_ids.update(["time-dependent-schrodinger-equation"] + tdse_retire)

    # 1A-4: Einstein Field Equations (No Cosmological Constant — preserving relativity golden domain)
    efe_no_lambda = [
        ("einstein-field-equations-629aad3d", "Compact Coupling κ"),
        ("einstein-field-equations-67502ecb", "Contravariant Form"),
    ]
    efe_retire = [cid for cid, _ in efe_no_lambda if cid in formulas]
    if "einstein-field-equations" in formulas and efe_retire:
        groups.append({
            "kind": "flagship",
            "label": "Einstein Field Equations (Standard No-Lambda Tensor Identity)",
            "master_id": "einstein-field-equations",
            "retire_ids": efe_retire,
            "variant_labels": dict(efe_no_lambda),
        })
        claimed_ids.update(["einstein-field-equations"] + efe_retire)

    # 1A-5: Einstein Field Equations with Cosmological Constant
    efe_with_lambda = [
        ("einstein-field-equations-861eb6a5", "Einstein Tensor + Λ"),
        ("machs-principle-identity-1-48316b81-13bfe3c8", "Einstein Tensor + Λ"),
        ("dynamical-spacetime-18abdd17", "Einstein Tensor + Λ"),
        ("einstein-and-stress-energy-tensor-proportionality", "Einstein Tensor + Λ"),
        ("causal-doom-fb28c39e", "Expanded Ricci + Λ"),
        ("limit-of-knowledge-7972b03c", "Expanded Ricci + Λ"),
    ]
    efe_l_retire = [cid for cid, _ in efe_with_lambda if cid in formulas]
    if "einstein-field-equations-cosmological-constant" in formulas and efe_l_retire:
        groups.append({
            "kind": "flagship",
            "label": "Einstein Field Equations with Cosmological Constant",
            "master_id": "einstein-field-equations-cosmological-constant",
            "retire_ids": efe_l_retire,
            "variant_labels": dict(efe_with_lambda),
        })
        claimed_ids.update(["einstein-field-equations-cosmological-constant"] + efe_l_retire)

    # Part 1B: Tier A Pure Exact Clones (Identical Specific Title + Identical Normalized Equation)
    by_pair = collections.defaultdict(list)
    for fid, rec in sorted(formulas.items()):
        if fid in claimed_ids:
            continue
        tk = norm_title_key(rec.get("title") or "")
        ek = norm_eq_key(rec.get("equation") or "")
        if not tk or not ek or len(ek) < 4:
            continue
        if tk in GENERIC_PLACEHOLDER_TITLES or "identity in " in tk or "equation in " in tk:
            continue
        unit_sys = rec.get("unit_system", "SI")
        rec_type = rec.get("record_type", "equation")
        by_pair[(tk, ek, unit_sys, rec_type)].append(fid)

    for (tk, _ek, _us, _rt), fids in sorted(by_pair.items()):
        if len(fids) <= 1:
            continue
        # Never merge if >= 2 members carry separate multi-step proofs (zero proof loss rule!)
        proved_members = [
            f for f in fids
            if isinstance(formulas[f].get("derivation_steps"), list) and len(formulas[f]["derivation_steps"]) > 0
        ]
        if len(proved_members) > 1:
            continue
        # Never merge if >= 2 members are pinned in GOLDEN_DOMAINS or PINNED_PHP_LATEX_IDS
        pinned_members = [f for f in fids if f in never_retire]
        if len(pinned_members) > 1:
            continue

        ranked = sorted(
            fids,
            key=lambda f: master_election_key(f, formulas[f], never_retire),
            reverse=True,
        )
        master_id = ranked[0]
        retire_ids = [f for f in ranked[1:] if f not in never_retire]
        if not retire_ids:
            continue

        groups.append({
            "kind": "tier_a_exact",
            "label": formulas[master_id].get("title", tk),
            "master_id": master_id,
            "retire_ids": retire_ids,
            "variant_labels": {},
        })
        claimed_ids.update([master_id] + retire_ids)

    return groups


def strip_trailing_eq_note(latex: str) -> str:
    s = (latex or "").strip()
    s = re.sub(r"(?:\\quad|\\qquad|\\,|\\;|\s+)*\(\s*\\(?:text|mathrm)\{[^{}]*\}[^()]*\)\s*$", "", s)
    return s.strip()


def norm_core_eq_key(latex: str) -> str:
    return norm_eq_key(strip_trailing_eq_note(latex))


TITLE_STOP_WORDS = {
    "the", "of", "in", "for", "and", "to", "a", "an", "with", "by", "from", "on", "at", "as", "is",
    "law", "laws", "equation", "equations", "formula", "relation", "relations", "identity", "condition",
    "definition", "principle", "general", "form", "rule", "theorem", "term", "state", "states", "system",
    "systems", "function", "value", "model", "theory", "property", "constant", "variable", "parameter",
    "factor", "first", "second", "third", "total", "net", "local", "global", "standard", "simple",
    "expression", "explicit", "fundamental", "canonical", "physical", "mathematical", "algebraic",
}

UMBRELLA_CATEGORIES = {"theoretical-physics", "mathematical-methods", "philosophy-of-physics"}


def extract_title_content_words(title: str) -> set[str]:
    tk = norm_title_key(title)
    return {w for w in tk.split() if len(w) >= 3 and w not in TITLE_STOP_WORDS}


def normalize_unit_token(u: str) -> str:
    u = (u or "").strip().lower()
    if not u or u in {"n/a", "none", "varies", "context-dependent", "arbitrary", "unknown"} or "context" in u:
        return ""
    u = u.replace("·", "*").replace(" ", "").replace("\\text{", "").replace("}", "")
    return u


def are_physically_same_identity(rec_a: dict, rec_b: dict) -> bool:
    """
    Homograph & cross-domain collision guard for Tier C (same core equation, different titles):
      1. Veto if any shared symbol in semantic_variables has conflicting explicit SI units
         (e.g. T in 's' [Period] vs T in 'K' [Temperature], or p in 'Pa' vs 'kg*m/s').
      2. Require substantive physical affinity:
         - Either >= 1 shared content/eponym word in titles within the same (or umbrella-compatible) domain,
         - Or >= 2 shared content words in titles across closely coupled domains,
         - Or same domain + >= 50% overlap in semantic_variables physical name tokens.
    """
    vars_a = rec_a.get("semantic_variables") if isinstance(rec_a.get("semantic_variables"), dict) else {}
    vars_b = rec_b.get("semantic_variables") if isinstance(rec_b.get("semantic_variables"), dict) else {}

    # 1. Hard Unit Conflict Veto on shared symbols
    shared_syms = set(vars_a.keys()) & set(vars_b.keys())
    for sym in shared_syms:
        va = vars_a[sym] if isinstance(vars_a[sym], dict) else {}
        vb = vars_b[sym] if isinstance(vars_b[sym], dict) else {}
        ua = normalize_unit_token(va.get("unit", ""))
        ub = normalize_unit_token(vb.get("unit", ""))
        if ua and ub and ua != ub:
            # Allow equivalent energy/action unit synonyms (e.g. J vs kg*m^2/s^2, N/m^2 vs Pa)
            equiv_sets = [
                {"j", "kg*m^2/s^2", "kg*m²/s²", "n*m"},
                {"pa", "n/m^2", "n/m²", "j/m^3", "j/m³"},
                {"w", "j/s"},
                {"hz", "1/s", "s^-1", "rad/s"},
                {"dimensionless", "1", "rad"},
            ]
            if not any(ua in es and ub in es for es in equiv_sets):
                return False

    cat_a = rec_a.get("category", "")
    cat_b = rec_b.get("category", "")
    same_or_umbrella_domain = (
        cat_a == cat_b
        or cat_a in UMBRELLA_CATEGORIES
        or cat_b in UMBRELLA_CATEGORIES
    )

    words_a = extract_title_content_words(rec_a.get("title", ""))
    words_b = extract_title_content_words(rec_b.get("title", ""))

    # Coordinate-system / symmetry-group mismatch veto (e.g. spherical vs cylindrical vs cartesian)
    coord_systems = {"spherical", "cylindrical", "cartesian", "polar", "parabolic", "toroidal", "elliptic"}
    ca = words_a & coord_systems
    cb = words_b & coord_systems
    if ca and cb and ca != cb:
        return False

    shared_title_words = words_a & words_b

    if same_or_umbrella_domain and len(shared_title_words) >= 1:
        return True
    if len(shared_title_words) >= 2:
        return True

    # Variable physical-name token overlap within same domain
    if same_or_umbrella_domain and shared_syms:
        name_matches = 0
        compared = 0
        for sym in shared_syms:
            na = extract_title_content_words((vars_a[sym].get("name", "") if isinstance(vars_a[sym], dict) else str(vars_a[sym])))
            nb = extract_title_content_words((vars_b[sym].get("name", "") if isinstance(vars_b[sym], dict) else str(vars_b[sym])))
            if na and nb:
                compared += 1
                if na & nb:
                    name_matches += 1
        if compared >= 1 and (name_matches / compared) >= 0.5:
            return True

    return False


def build_stage2_groups(formulas: dict, subtopic_files: dict) -> list[dict]:
    """
    Constructs Stage 2 consolidation groups:
      Guarded Tier C Core-Equation Clones — equations with identical core mathematical structure
      (after stripping trailing `\\quad (\\text{...})` commentary) that pass unit-homograph and
      domain/title physical-identity verification.
    """
    never_retire = set(GOLDEN_DOMAINS.keys()) | PINNED_PHP_LATEX_IDS
    by_core_eq = collections.defaultdict(list)

    for fid, rec in sorted(formulas.items()):
        if rec.get("record_type", "equation") not in ("equation", "inequality"):
            continue
        raw_eq = (rec.get("equation") or "").strip()
        if not raw_eq or raw_eq.startswith("<svg"):
            continue
        if not any(op in raw_eq for op in ("=", "\\equiv", "\\approx", "<", ">", "\\le", "\\ge", "\\gg", "\\ll")):
            continue
        cek = norm_core_eq_key(raw_eq)
        if len(cek) < 5:
            continue
        # Skip ultra-short trivial zeroings like x=0, v=0 (keep >=10 chars if ending in =0)
        if cek.endswith("=0") and len(cek) < 10:
            continue
        unit_sys = rec.get("unit_system", "SI")
        by_core_eq[(cek, unit_sys)].append(fid)

    groups = []
    for (cek, _us), fids in sorted(by_core_eq.items()):
        if len(fids) <= 1:
            continue

        # Sort candidates so cleanest human slug / proved card leads cluster formation
        def stage2_key(f: str) -> tuple:
            r = formulas[f]
            no_note = 0 if re.search(r"\(\s*\\(?:text|mathrm)\{", r.get("equation") or "") else 1
            base = master_election_key(f, r, never_retire)
            return (base[0], base[1], base[2], base[3], no_note) + base[4:]

        ranked = sorted(fids, key=stage2_key, reverse=True)
        unassigned = list(ranked)

        # Partition into physically-verified equivalence subclusters (so homographs never merge!)
        while len(unassigned) > 1:
            master_id = unassigned.pop(0)
            mrec = formulas[master_id]
            m_has_proof = isinstance(mrec.get("derivation_steps"), list) and len(mrec["derivation_steps"]) > 0
            m_is_pinned = master_id in never_retire

            compatible_retire = []
            remaining = []
            for cand_id in unassigned:
                crec = formulas[cand_id]
                c_has_proof = isinstance(crec.get("derivation_steps"), list) and len(crec["derivation_steps"]) > 0
                c_is_pinned = cand_id in never_retire

                # Never retire a pinned ID, and never merge two cards that BOTH carry separate proofs
                if c_is_pinned or (m_has_proof and c_has_proof):
                    remaining.append(cand_id)
                    continue

                if are_physically_same_identity(mrec, crec):
                    compatible_retire.append(cand_id)
                    if c_has_proof:
                        m_has_proof = True
                else:
                    remaining.append(cand_id)

            unassigned = remaining
            if compatible_retire:
                groups.append({
                    "kind": "tier_c_core_eq",
                    "label": mrec.get("title", master_id),
                    "master_id": master_id,
                    "retire_ids": compatible_retire,
                    "variant_labels": {},
                })

    return groups


RELATIONAL_OP_RE = re.compile(
    r"(?:=|\\equiv|\\approx|\\sim|\\simeq|\\cong|<|>|\\le|\\leq|\\ge|\\geq|\\ll|\\gg|\\propto|\\to|\\rightarrow|\\mapsto|\\implies|\\iff)"
)
MAX_NOTATION_VARIANTS = 4


def has_relational_op(latex: str) -> bool:
    core = strip_trailing_eq_note(latex or "")
    return bool(RELATIONAL_OP_RE.search(core))


def structural_ui_variant_key(latex: str) -> str:
    """
    Mirrors public/js/equation_explainer.js structural deduplication so notation_variants
    only stores genuinely distinct mathematical forms (never redundant q_i vs q^i or \\mathbf vs \\boldsymbol).
    """
    s = strip_trailing_eq_note(latex or "")
    s = re.sub(r"^(?:\\\[|\\\(|[$]+)|(?:\\\]|\\\)|[$]+)$", "", s).strip()
    s = re.sub(r"\\(?:left|right|quad|qquad|,|;|:|!|limits|\s)", "", s)
    s = re.sub(r"\\(?:dfrac|tfrac)(?![a-zA-Z])", r"\\frac", s)
    s = re.sub(r"\\(?:mathrm|text)\{d\}(?=[a-zA-Z\\/])", "d", s)
    s = re.sub(r"\\(?:mathbf|boldsymbol|vec|mathcal)\{([^{}]+)\}", r"\1", s)
    s = re.sub(r"\\varepsilon(?![a-zA-Z])", r"\\epsilon", s)
    s = re.sub(r"\\varphi(?![a-zA-Z])", r"\\phi", s)
    s = re.sub(r"\((?:t|x|x,t|\\mathbf\{r\}|\\mathbf\{r\},t)\)", "", s)
    s = re.sub(r"[\^_]\{([a-zA-Z0-9\\]+)\}", r"_\1", s)
    s = re.sub(r"\^([a-zA-Z0-9])", r"_\1", s)
    s = re.sub(r"\s+", "", s)
    return s


def extract_equation_physics_signature(latex: str, rec: dict) -> dict:
    """
    Extracts physical-constant flags, canonicalized base-symbol tokens, explicit numeric/spatial
    component indices, and coupling signs for Stage 3B's 4-Check Compatibility Gate.
    """
    core = strip_trailing_eq_note(latex or "")
    core_no_text = re.sub(r"\\(?:text|mathrm|operatorname)\{[^{}]*\}", " ", core)
    sv = rec.get("semantic_variables") if isinstance(rec.get("semantic_variables"), dict) else {}
    sv_blob = " ".join(
        (v.get("name", "") if isinstance(v, dict) else str(v)).lower()
        for v in sv.values()
    )

    has_hbar = bool(re.search(r"\\hbar(?![a-zA-Z])", core_no_text)) or (
        bool(re.search(r"(?<![a-zA-Z\\])h(?![a-zA-Z])", core_no_text)) and "planck" in sv_blob
    )
    has_G = bool(re.search(r"(?<![a-zA-Z\\])G(?![a-zA-Z_])", core_no_text)) and (
        "gravit" in sv_blob or "8\\pi" in core_no_text or "GM" in core_no_text.replace(" ", "")
    )
    has_eps0 = bool(re.search(r"\\(?:var)?epsilon_0(?![a-zA-Z0-9])", core_no_text))
    has_mu0 = bool(re.search(r"\\mu_0(?![a-zA-Z0-9])", core_no_text))

    # Coupling sign (+i vs -i after \partial)
    plus_i_cov = bool(re.search(r"\\partial(?:_\{?[a-zA-Z0-9\\]+\}?)?\s*\+\s*i(?![a-zA-Z])", core_no_text))
    minus_i_cov = bool(re.search(r"\\partial(?:_\{?[a-zA-Z0-9\\]+\}?)?\s*-\s*i(?![a-zA-Z])", core_no_text))
    cov_sign = 1 if (plus_i_cov and not minus_i_cov) else (-1 if (minus_i_cov and not plus_i_cov) else 0)

    # Explicit fixed component labels (e.g. 00 vs ii, _x vs _y)
    fixed_comps = set(re.findall(r"_\{?(00|11|22|33|ii|jj|xx|yy|zz)\}?(?![a-zA-Z0-9])", core_no_text))

    # Canonicalized mathematical/physical symbol set (mapping standard textbook notation synonyms)
    norm_s = core_no_text
    norm_s = re.sub(r"\\(?:left|right|quad|qquad|limits|displaystyle|mathbf|boldsymbol|vec|hat|bar|tilde|mathrm|mathcal)", " ", norm_s)
    norm_s = norm_s.replace("\\varepsilon", "\\epsilon").replace("\\varphi", "\\phi").replace("\\Psi", "\\psi")
    raw_tokens = re.findall(r"\\[a-zA-Z]+|[a-zA-Z]+|[0-9]+", norm_s)

    DUMMY_INDICES = {
        "i", "j", "k", "l", "n", "d", "x", "r",
        "\\mu", "\\nu", "\\alpha", "\\beta", "\\gamma", "\\lambda", "\\rho", "\\sigma", "\\kappa",
        "\\partial", "\\frac", "\\dfrac", "\\tfrac", "\\cdot", "\\times", "\\int", "\\oint", "\\sum",
        "\\sqrt", "\\exp", "\\ln", "\\log", "\\sin", "\\cos", "\\delta", "\\Delta", "\\nabla",
        "\\langle", "\\rangle", "\\to", "\\implies", "\\equiv", "\\approx", "\\sim", "\\ge", "\\le",
        "\\infty", "dt", "dx", "dr",
    }
    SYNONYM_MAP = {
        "U": "V", "\\Phi": "V", "\\nu": "f", "\\omega": "f",
        "crit": "c", "tot": "total", "net": "total", "max": "m",
        "\\Pi": "\\pi", "P": "p",
    }
    phys_tokens = set()
    op_tokens = set()
    for tok in raw_tokens:
        if tok in {"\\int", "\\oint", "\\sum", "\\nabla", "\\partial", "\\sqrt", "\\langle"}:
            op_tokens.add(tok)
        if tok in DUMMY_INDICES:
            continue
        mapped = SYNONYM_MAP.get(tok, tok)
        phys_tokens.add(mapped)

    # Normalize bra-ket inner product <-> volume integral norm equivalence
    if "\\langle" in op_tokens:
        op_tokens.add("INNER_NORM")
    if "\\int" in op_tokens and "2" in phys_tokens:
        op_tokens.add("INNER_NORM")

    # Normalize spacetime interval symbols (ds^2, \Delta s^2, s^2, \eta_{\mu\nu}\Delta x^\mu\Delta x^\nu)
    if ("s" in phys_tokens and "2" in phys_tokens) or "\\eta" in phys_tokens:
        phys_tokens.add("INTERVAL_SQ")

    # Primary LHS symbol (before first relational operator)
    lhs_part = RELATIONAL_OP_RE.split(core)[0].strip() if has_relational_op(core) else ""

    return {
        "consts": (has_hbar, has_G, has_eps0, has_mu0),
        "cov_sign": cov_sign,
        "fixed_comps": fixed_comps,
        "phys_tokens": phys_tokens,
        "op_tokens": op_tokens,
        "lhs_part": lhs_part,
        "has_sqrt": "\\sqrt" in core_no_text,
    }


def lhs_unit_conflict(mrec: dict, crec: dict, sig_m: dict, sig_c: dict) -> bool:
    """Vetoes merging two cards whose primary LHS symbols carry incompatible explicit SI units (e.g. J vs V)."""
    vars_m = mrec.get("semantic_variables") if isinstance(mrec.get("semantic_variables"), dict) else {}
    vars_c = crec.get("semantic_variables") if isinstance(crec.get("semantic_variables"), dict) else {}
    lhs_m = sig_m["lhs_part"]
    lhs_c = sig_c["lhs_part"]
    if not lhs_m or not lhs_c:
        return False
    um = normalize_unit_token((vars_m.get(lhs_m) or {}).get("unit", "") if isinstance(vars_m.get(lhs_m), dict) else "")
    uc = normalize_unit_token((vars_c.get(lhs_c) or {}).get("unit", "") if isinstance(vars_c.get(lhs_c), dict) else "")
    if um and uc and um != uc:
        # Allow squared vs unsquared when one side uses \sqrt (e.g. E^2 [J^2] vs E = \sqrt{...} [J])
        if sig_m["has_sqrt"] != sig_c["has_sqrt"]:
            return False
        equiv_sets = [
            {"j", "kg*m^2/s^2", "kg*m²/s²", "n*m", "ev", "kev", "mev", "gev"},
            {"pa", "n/m^2", "n/m²", "j/m^3", "j/m³"},
            {"w", "j/s"},
            {"hz", "1/s", "s^-1", "rad/s"},
            {"dimensionless", "1", "rad"},
        ]
        if not any(um in es and uc in es for es in equiv_sets):
            return True
    return False


def are_stage3_two_sided_compatible(mrec: dict, crec: dict) -> bool:
    """
    4-Check Compatibility Gate for Stage 3B Two-Sided Same-Title Notation Variants:
      1. Domain, Coordinate-System, Shared-Variable Unit, LHS-Unit, & CAS-Dimension Parity
      2. Fundamental Physical-Constant & Extra-Field Signature Parity
      3. Coupling Sign & Fixed Tensor-Component Parity
      4. Structural / Mathematical Symbol Affinity Floor
    """
    cat_m = mrec.get("category", "")
    cat_c = crec.get("category", "")
    if len({cat_m, cat_c} - UMBRELLA_CATEGORIES) > 1:
        return False

    if not are_physically_same_identity(mrec, crec):
        return False

    m_eq = mrec.get("equation") or ""
    c_eq = crec.get("equation") or ""
    sig_m = extract_equation_physics_signature(m_eq, mrec)
    sig_c = extract_equation_physics_signature(c_eq, crec)

    # Check 1b: Primary LHS unit & CAS dimension parity
    if lhs_unit_conflict(mrec, crec, sig_m, sig_c):
        return False

    cas_m = mrec.get("cas_validation") if isinstance(mrec.get("cas_validation"), dict) else {}
    cas_c = crec.get("cas_validation") if isinstance(crec.get("cas_validation"), dict) else {}
    if cas_m.get("status") == "HOMOGENEOUS" and cas_c.get("status") == "HOMOGENEOUS":
        dm = cas_m.get("dimension_latex", "")
        dc = cas_c.get("dimension_latex", "")
        if dm and dc and dm != dc and (sig_m["has_sqrt"] == sig_c["has_sqrt"]) and "[1]" not in (dm, dc):
            return False

    # Check 2: Fundamental physical constant parity (\hbar, G, \epsilon_0, \mu_0)
    if sig_m["consts"] != sig_c["consts"]:
        return False

    # Guard against vacuum vs dielectric/magnetized medium extra field terms (e.g. +\partial P/\partial t, +M)
    vars_m_keys = set((mrec.get("semantic_variables") or {}).keys()) if isinstance(mrec.get("semantic_variables"), dict) else set()
    vars_c_keys = set((crec.get("semantic_variables") or {}).keys()) if isinstance(crec.get("semantic_variables"), dict) else set()
    for medium_sym in (r"\mathbf{P}", r"\mathbf{M}", r"\vec{P}", r"\vec{M}"):
        if (medium_sym in vars_m_keys) != (medium_sym in vars_c_keys):
            return False

    # Check 3: Coupling sign parity (+ig vs -ig) and explicit component index parity (00 vs ii)
    if sig_m["cov_sign"] and sig_c["cov_sign"] and sig_m["cov_sign"] != sig_c["cov_sign"]:
        return False
    if sig_m["fixed_comps"] and sig_c["fixed_comps"] and sig_m["fixed_comps"] != sig_c["fixed_comps"]:
        return False

    # Scalar opposite-sign RHS guard (e.g. X = -1 vs X = 1)
    m_core = norm_core_eq_key(m_eq)
    c_core = norm_core_eq_key(c_eq)
    if "=" in m_core and "=" in c_core:
        ml, mr = m_core.split("=", 1)
        cl, cr = c_core.split("=", 1)
        if ml == cl and ((mr == "-" + cr) or (cr == "-" + mr)):
            return False

    # Check 4: Mathematical symbol/operator affinity floor
    tm = sig_m["phys_tokens"] | sig_m["op_tokens"]
    tc = sig_c["phys_tokens"] | sig_c["op_tokens"]
    if not tm or not tc:
        return False
    inter = tm & tc
    union = tm | tc
    jaccard = len(inter) / len(union)
    min_overlap = len(inter) / min(len(tm), len(tc))
    if jaccard < 0.35 and min_overlap < 0.60:
        return False

    return True


def fragment_skeleton(latex: str) -> str:
    s = strip_trailing_eq_note(latex or "")
    s = re.sub(r"\\(?:left|right|quad|qquad|,|;|:|!|limits|displaystyle|\s)", "", s)
    s = re.sub(r"\\(?:dfrac|tfrac)(?![a-zA-Z])", r"\\frac", s)
    s = re.sub(r"\\(?:mathrm|text)\{d\}(?=[a-zA-Z\\/])", "d", s)
    s = re.sub(r"\\(?:mathbf|boldsymbol|vec|hat|mathcal)\{([^{}]+)\}", r"\1", s)
    s = re.sub(r"\\(?:mu|nu|alpha|beta|gamma|lambda|rho|sigma|kappa)(?![a-zA-Z])", "IDX", s)
    s = re.sub(r"([_^])\{?[ijkmnpq]\}?(?![a-zA-Z])", r"\1IDX", s)
    s = re.sub(r"\\\\+$", "", s)
    s = re.sub(r"\s+", "", s)
    return s


def is_stage3_bare_fragment_of_master(mrec: dict, crec: dict) -> bool:
    """
    Choice A — Verifies that an operator-less stub card (same title, compatible domain & units)
    is a direct LHS or RHS mathematical sub-expression of the two-sided Master equation.
    """
    cat_m = mrec.get("category", "")
    cat_c = crec.get("category", "")
    if len({cat_m, cat_c} - UMBRELLA_CATEGORIES) > 1:
        return False
    if not are_physically_same_identity(mrec, crec):
        return False

    m_eq = mrec.get("equation") or ""
    c_eq = crec.get("equation") or ""
    if not has_relational_op(m_eq) or has_relational_op(c_eq):
        return False

    sk_m = fragment_skeleton(m_eq)
    sk_c = fragment_skeleton(c_eq)
    if len(sk_c) < 2:
        return False
    if sk_c in sk_m:
        return True

    # Token subset check (e.g. a + bi vs z = a + ib, or e^{-\beta E_i} vs w_n = e^{-E_n / k_B T}, or \oint p_i dq_i vs J = \oint p dq)
    sig_m = extract_equation_physics_signature(m_eq, mrec)
    sig_c = extract_equation_physics_signature(c_eq, crec)
    tc = sig_c["phys_tokens"] | sig_c["op_tokens"]
    tm = sig_m["phys_tokens"] | sig_m["op_tokens"]
    if tc and (len(tc & tm) / len(tc)) >= 0.75:
        return True
    return False


def build_stage3_groups(formulas: dict, subtopic_files: dict) -> list[dict]:
    """
    Constructs Stage 3B consolidation groups:
      1. 4-Check Guarded Tier B Two-Sided Same-Title Notation-Variant Families (folded into compact Forms: chips)
      2. Choice A Same-Title Bare LHS/RHS Fragment Stubs (folded silently into their two-sided Master equation)
    """
    never_retire = set(GOLDEN_DOMAINS.keys()) | PINNED_PHP_LATEX_IDS
    by_title_us = collections.defaultdict(list)

    for fid, rec in sorted(formulas.items()):
        raw_eq = (rec.get("equation") or "").strip()
        if not raw_eq or raw_eq.startswith("<svg"):
            continue
        tk = norm_title_key(rec.get("title") or "")
        if len(tk) < 10 or tk in GENERIC_PLACEHOLDER_TITLES:
            continue
        unit_sys = rec.get("unit_system", "SI")
        by_title_us[(tk, unit_sys)].append(fid)

    groups = []
    for (tk, _us), fids in sorted(by_title_us.items()):
        if len(fids) <= 1:
            continue

        # Sort so two-sided equations ALWAYS rank ahead of operator-less stubs, then clean human slug / proof
        def stage3_key(f: str) -> tuple:
            r = formulas[f]
            two_sided = 1 if has_relational_op(r.get("equation") or "") else 0
            no_note = 0 if re.search(r"\(\s*\\(?:text|mathrm)\{", r.get("equation") or "") else 1
            base = master_election_key(f, r, never_retire)
            # two_sided right after is_pinned? Wait: even a pinned bare symbol shouldn't swallow a two-sided equation;
            # keep two_sided at top so only two-sided equations lead Stage 3 clusters!
            return (two_sided, base[0], base[1], base[2], base[3], no_note) + base[4:]

        ranked = sorted(fids, key=stage3_key, reverse=True)
        unassigned = list(ranked)

        while len(unassigned) > 1:
            master_id = unassigned.pop(0)
            mrec = formulas[master_id]
            if not has_relational_op(mrec.get("equation") or ""):
                # Remaining candidates are all operator-less bare terms; do not merge bare terms with each other here
                break

            m_has_proof = isinstance(mrec.get("derivation_steps"), list) and len(mrec["derivation_steps"]) > 0

            compatible_retire = []
            silent_fragments = set()
            remaining = []

            for cand_id in unassigned:
                crec = formulas[cand_id]
                c_has_proof = isinstance(crec.get("derivation_steps"), list) and len(crec["derivation_steps"]) > 0
                c_is_pinned = cand_id in never_retire

                if c_is_pinned or (m_has_proof and c_has_proof):
                    remaining.append(cand_id)
                    continue

                c_two_sided = has_relational_op(crec.get("equation") or "")
                if c_two_sided:
                    if are_stage3_two_sided_compatible(mrec, crec):
                        compatible_retire.append(cand_id)
                        if c_has_proof:
                            m_has_proof = True
                    else:
                        remaining.append(cand_id)
                else:
                    if is_stage3_bare_fragment_of_master(mrec, crec):
                        compatible_retire.append(cand_id)
                        silent_fragments.add(cand_id)
                    else:
                        remaining.append(cand_id)

            unassigned = remaining
            if compatible_retire:
                groups.append({
                    "kind": "tier_b_variants",
                    "label": mrec.get("title", tk),
                    "master_id": master_id,
                    "retire_ids": compatible_retire,
                    "silent_fragment_ids": sorted(silent_fragments),
                    "variant_labels": {},
                })

    return groups


def has_ancestor_cycle(start_id: str, candidate_parent: str, formulas: dict) -> bool:
    curr = candidate_parent
    visited = {start_id}
    steps = 0
    while curr and steps < 100:
        if curr in visited:
            return True
        visited.add(curr)
        rec = formulas.get(curr)
        curr = rec.get("parent_formula_id") if isinstance(rec, dict) else None
        steps += 1
    return False


def apply_group_in_memory(
    group: dict,
    formulas: dict,
    aliases: dict,
    subtopic_files: dict,
    topic_files: dict,
    undo_f: dict | None = None,
) -> dict:
    """Applies a single consolidation group in memory (recording undo entries in undo_f) and returns delta telemetry."""
    def touch(fid: str) -> None:
        if undo_f is not None and fid not in undo_f:
            undo_f[fid] = deepcopy(formulas[fid]) if fid in formulas else None

    master_id = group["master_id"]
    retire_ids = [r for r in group["retire_ids"] if r in formulas and r != master_id]
    retire_set = set(retire_ids)
    silent_fragment_set = set(group.get("silent_fragment_ids") or [])
    retired_equations = [(formulas[r].get("equation") or "").strip() for r in retire_ids if (formulas[r].get("equation") or "").strip()]
    touch(master_id)
    master = formulas[master_id]
    variant_labels = group.get("variant_labels", {})

    proof_transplanted_from = None
    cas_transplanted_from = None
    note_stripped = False

    # 0. Polish: If surviving Master's equation carries a trailing (\text{...}) commentary note,
    #    adopt the clean pure-math equation from an absorbed clone (or strip the trailing note).
    master_raw_eq = (master.get("equation") or "").strip()
    if re.search(r"\(\s*\\(?:text|mathrm)\{", master_raw_eq):
        master_core = norm_core_eq_key(master_raw_eq)
        adopted_clean = None
        for rid in retire_ids:
            cand_eq = (formulas[rid].get("equation") or "").strip()
            if (
                cand_eq
                and not cand_eq.startswith("<svg")
                and not re.search(r"\(\s*\\(?:text|mathrm)\{", cand_eq)
                and norm_core_eq_key(cand_eq) == master_core
            ):
                adopted_clean = cand_eq
                break
        if adopted_clean:
            master["equation"] = adopted_clean
            note_stripped = True
        else:
            stripped_eq = strip_trailing_eq_note(master_raw_eq)
            if stripped_eq and stripped_eq != master_raw_eq:
                master["equation"] = stripped_eq
                note_stripped = True

    # 1. Enrich Master Record (Transplant proof, CAS verification, richer prose, semantic_variables, notation_variants)
    primary_eq_key = norm_eq_key(master.get("equation") or "")
    primary_struct_key = structural_ui_variant_key(master.get("equation") or "")
    primary_core_key = norm_core_eq_key(master.get("equation") or "")
    existing_variants = list(master.get("notation_variants") or [])
    seen_variant_keys = {primary_eq_key}
    seen_struct_keys = {primary_struct_key} if primary_struct_key else set()
    for v in existing_variants:
        v_tex = v["latex"] if isinstance(v, dict) else str(v)
        seen_variant_keys.add(norm_eq_key(v_tex))
        sk = structural_ui_variant_key(v_tex)
        if sk:
            seen_struct_keys.add(sk)

    stale_cas_statuses = {"INHOMOGENEOUS", "UNVERIFIED", "PARSE_ERROR", "PARSE_SKIPPED"}

    for rid in retire_ids:
        rrec = formulas[rid]

        # Transplant multi-step derivation proof if master lacks one
        r_steps = rrec.get("derivation_steps")
        m_steps = master.get("derivation_steps")
        if isinstance(r_steps, list) and len(r_steps) > 0 and not (isinstance(m_steps, list) and len(m_steps) > 0):
            master["derivation_steps"] = deepcopy(r_steps)
            proof_transplanted_from = rid

        # Upgrade CAS validation & lineage_confidence if clone has stronger verification on equivalent core equation
        r_conf = CONFIDENCE_RANK.get(rrec.get("lineage_confidence", "heuristic"), 0)
        m_conf = CONFIDENCE_RANK.get(master.get("lineage_confidence", "heuristic"), 0)
        if r_conf > m_conf:
            master["lineage_confidence"] = rrec["lineage_confidence"]
        r_cas = rrec.get("cas_validation")
        if (
            not master.get("cas_validation")
            and isinstance(r_cas, dict)
            and r_cas.get("status") not in stale_cas_statuses
            and rid not in silent_fragment_set
        ):
            same_sqrt_power = ("\\sqrt" in (master.get("equation") or "")) == ("\\sqrt" in (rrec.get("equation") or ""))
            if (
                norm_core_eq_key(rrec.get("equation") or "") == primary_core_key
                or proof_transplanted_from == rid
                or (group.get("kind") == "tier_b_variants" and same_sqrt_power)
            ):
                master["cas_validation"] = deepcopy(r_cas)
                cas_transplanted_from = rid

        # Union missing semantic_variables keys without overwriting master's curated definitions
        m_vars = master.get("semantic_variables")
        r_vars = rrec.get("semantic_variables")
        if isinstance(m_vars, dict) and isinstance(r_vars, dict):
            for vk, vv in r_vars.items():
                if vk not in m_vars:
                    m_vars[vk] = deepcopy(vv)

        # Record genuinely distinct pure-math two-sided representation in notation_variants
        # (Choice A: skip equationless bare fragments, and cap at MAX_NOTATION_VARIANTS structurally distinct forms)
        if rid in silent_fragment_set:
            continue
        r_eq_raw = (rrec.get("equation") or "").strip()
        r_eq = strip_trailing_eq_note(r_eq_raw) if re.search(r"\(\s*\\(?:text|mathrm)\{", r_eq_raw) else r_eq_raw
        if not has_relational_op(r_eq):
            continue
        r_eq_key = norm_eq_key(r_eq)
        r_struct_key = structural_ui_variant_key(r_eq)
        is_flagship = group.get("kind") == "flagship"
        under_cap = is_flagship or len(existing_variants) < MAX_NOTATION_VARIANTS
        struct_novel = is_flagship or (not r_struct_key or r_struct_key not in seen_struct_keys)
        if (
            under_cap
            and struct_novel
            and r_eq
            and not r_eq.startswith("<svg")
            and r_eq_key
            and r_eq_key not in seen_variant_keys
        ):
            seen_variant_keys.add(r_eq_key)
            if r_struct_key:
                seen_struct_keys.add(r_struct_key)
            entry = {"latex": r_eq}
            lbl = variant_labels.get(rid)
            if lbl and lbl != "Canonical":
                entry["label"] = lbl
            existing_variants.append(entry)

    if existing_variants:
        master["notation_variants"] = existing_variants

    # 2. Repair or inherit Master's upstream parent if missing or pointing to one of its own retired clones!
    m_parent = master.get("parent_formula_id")
    needs_parent = (m_parent in retire_set) or (
        not m_parent and master.get("derivation_type") not in ROOT_DERIVATION_TYPES
    )
    if needs_parent:
        replacement_parent = None
        replacement_dtype = master.get("derivation_type")
        search_order = ([m_parent] if m_parent in retire_set else []) + retire_ids
        for rid in search_order:
            cand_p = formulas[rid].get("parent_formula_id")
            if cand_p and cand_p != master_id and cand_p not in retire_set and cand_p in formulas:
                p_subs_existing = list(formulas[cand_p].get("subcomponents") or [])
                if len(p_subs_existing) < 24 and not has_ancestor_cycle(master_id, cand_p, formulas):
                    replacement_parent = cand_p
                    if not replacement_dtype:
                        replacement_dtype = formulas[rid].get("derivation_type") or "DERIVED_FROM"
                    break
        if m_parent in retire_set or replacement_parent:
            master["parent_formula_id"] = replacement_parent
            if replacement_dtype and not master.get("derivation_type"):
                master["derivation_type"] = replacement_dtype
            if replacement_parent and replacement_parent in formulas:
                touch(replacement_parent)
                p_subs = list(formulas[replacement_parent].get("subcomponents") or [])
                if master_id not in p_subs:
                    p_subs.append(master_id)
                formulas[replacement_parent]["subcomponents"] = p_subs

    # 3. Remove retired IDs from their old upstream parents' subcomponents
    for rid in retire_ids:
        old_p = formulas[rid].get("parent_formula_id")
        if old_p and old_p in formulas and old_p not in retire_set:
            touch(old_p)
            p_subs = [c for c in (formulas[old_p].get("subcomponents") or []) if c != rid]
            formulas[old_p]["subcomponents"] = p_subs

    # 4. Collect all surviving downstream children from master + retired clones
    combined_children = []
    seen_c = set()
    for src_id in [master_id] + retire_ids:
        for cid in (formulas[src_id].get("subcomponents") or []):
            if cid == master_id or cid in retire_set or cid not in formulas:
                continue
            if cid not in seen_c:
                seen_c.add(cid)
                combined_children.append(cid)

    # Also catch any formula across all shards whose parent_formula_id pointed to a retired clone
    for fid, frec in formulas.items():
        if fid == master_id or fid in retire_set:
            continue
        if frec.get("parent_formula_id") in retire_set:
            if fid not in seen_c:
                seen_c.add(fid)
                combined_children.append(fid)

    # Filter out any child that is ACTUALLY an ancestor of master_id (cycle prevention!)
    safe_children = []
    for cid in combined_children:
        if has_ancestor_cycle(cid, master_id, formulas):
            # cid is already an upstream ancestor of master_id; repoint cid's retired parent to a valid non-cyclic parent or root DEFINITION
            fallback_p = master.get("parent_formula_id")
            if fallback_p and fallback_p != cid and fallback_p not in retire_set and fallback_p in formulas and not has_ancestor_cycle(cid, fallback_p, formulas):
                touch(cid)
                touch(fallback_p)
                formulas[cid]["parent_formula_id"] = fallback_p
                fp_subs = list(formulas[fallback_p].get("subcomponents") or [])
                if cid not in fp_subs:
                    fp_subs.append(cid)
                formulas[fallback_p]["subcomponents"] = fp_subs
            elif formulas[cid].get("parent_formula_id") in retire_set:
                old_rid = formulas[cid]["parent_formula_id"]
                gp = formulas.get(old_rid, {}).get("parent_formula_id")
                if gp and gp != cid and gp not in retire_set and gp in formulas and not has_ancestor_cycle(cid, gp, formulas):
                    touch(cid)
                    touch(gp)
                    formulas[cid]["parent_formula_id"] = gp
                    gp_subs = list(formulas[gp].get("subcomponents") or [])
                    if cid not in gp_subs:
                        gp_subs.append(cid)
                    formulas[gp]["subcomponents"] = gp_subs
                else:
                    touch(cid)
                    formulas[cid]["parent_formula_id"] = None
                    if formulas[cid].get("derivation_type") not in ROOT_DERIVATION_TYPES:
                        formulas[cid]["derivation_type"] = "DEFINITION"
            continue
        safe_children.append(cid)

    # 5. Hierarchical Child Balancing (Anti-Goodhart Safeguard #1: max_direct_children <= 22)
    direct_children = safe_children[:MAX_DIRECT_CHILDREN]
    overflow_children = safe_children[MAX_DIRECT_CHILDREN:]

    for cid in direct_children:
        touch(cid)
        formulas[cid]["parent_formula_id"] = master_id

    if overflow_children:
        # Route overflow children under direct children of master that have low fanout (< 12 children)
        carrier_candidates = sorted(
            direct_children,
            key=lambda c: len(formulas[c].get("subcomponents") or []),
        )
        for ocid in overflow_children:
            placed = False
            for carrier in carrier_candidates:
                c_subs = list(formulas[carrier].get("subcomponents") or [])
                if len(c_subs) < 16 and not has_ancestor_cycle(ocid, carrier, formulas):
                    touch(carrier)
                    touch(ocid)
                    c_subs.append(ocid)
                    formulas[carrier]["subcomponents"] = c_subs
                    formulas[ocid]["parent_formula_id"] = carrier
                    placed = True
                    break
            if not placed:
                touch(ocid)
                direct_children.append(ocid)
                formulas[ocid]["parent_formula_id"] = master_id

    master["subcomponents"] = direct_children

    # 6. Repoint related_formula_ids across remaining formulas and delete retired records
    for rid in retire_ids:
        touch(rid)
        del formulas[rid]

    for fid, frec in formulas.items():
        if isinstance(frec.get("subcomponents"), list):
            old_subs = frec["subcomponents"]
            new_subs = []
            for c in old_subs:
                mapped = master_id if c in retire_set else c
                if mapped != fid and mapped in formulas and mapped not in new_subs:
                    new_subs.append(mapped)
            if new_subs != old_subs:
                touch(fid)
                formulas[fid]["subcomponents"] = new_subs
        if isinstance(frec.get("related_formula_ids"), list):
            old_rel = frec["related_formula_ids"]
            new_rel = []
            for r in old_rel:
                mapped = master_id if r in retire_set else r
                if mapped != fid and mapped in formulas and mapped not in new_rel:
                    new_rel.append(mapped)
            if new_rel != old_rel:
                touch(fid)
                formulas[fid]["related_formula_ids"] = new_rel

    # 7. Update formula_aliases.json with transitive closure
    for rid in retire_ids:
        aliases[rid] = master_id
    for ak, av in list(aliases.items()):
        if av in retire_set:
            aliases[ak] = master_id

    # 8. Rewrite & deduplicate subtopic formula_ids (respecting max_attachments <= 24)
    current_att = count_subtopic_attachments(subtopic_files)
    projected_att = current_att[master_id] + sum(current_att[r] for r in retire_ids)

    # Check if rewriting subtopic formula_ids would exceed MAX_SUBTOPIC_ATTACHMENTS
    # or flip a GOLDEN_DOMAINS landmark's majority domain vote!
    rewrite_subtopic_ids = projected_att <= MAX_SUBTOPIC_ATTACHMENTS
    if rewrite_subtopic_ids:
        for _path, data in subtopic_files.items():
            container = data.get("subtopics", data)
            for _slug, st in container.items():
                if isinstance(st, dict) and isinstance(st.get("formula_ids"), list):
                    dedup_fids = []
                    seen_norms_on_page = set()
                    for fid in st["formula_ids"]:
                        mapped = master_id if fid in retire_set else fid
                        resolved = aliases.get(mapped, mapped) if mapped not in formulas else mapped
                        eq_norm = norm_eq_key(formulas.get(resolved, {}).get("equation", ""))
                        if mapped in dedup_fids:
                            continue
                        if eq_norm and eq_norm in seen_norms_on_page:
                            continue
                        dedup_fids.append(mapped)
                        if eq_norm:
                            seen_norms_on_page.add(eq_norm)
                    st["formula_ids"] = dedup_fids

    for _tpath, tdata in topic_files.items():
        if isinstance(tdata.get("formula_ids"), list):
            new_tfids = []
            for fid in tdata["formula_ids"]:
                mapped = master_id if fid in retire_set else fid
                if mapped not in new_tfids:
                    new_tfids.append(mapped)
            tdata["formula_ids"] = new_tfids

    return {
        "master_id": master_id,
        "retired_count": len(retire_ids),
        "retire_ids": retire_ids,
        "silent_fragments_count": len(silent_fragment_set & retire_set),
        "retired_equations": retired_equations,
        "proof_transplanted_from": proof_transplanted_from,
        "cas_transplanted_from": cas_transplanted_from,
        "note_stripped": note_stripped,
        "variants_count": len(master.get("notation_variants") or []),
        "direct_children_count": len(master.get("subcomponents") or []),
        "overflow_routed": len(overflow_children),
    }


def compute_baseline_Sets(formulas: dict) -> tuple[set[str], set[str]]:
    isolated = set()
    non_recip = set()
    for fid, rec in formulas.items():
        p = rec.get("parent_formula_id")
        subs = rec.get("subcomponents") or []
        if not p and len(subs) == 0 and rec.get("derivation_type") not in ROOT_DERIVATION_TYPES:
            isolated.add(fid)
        if p and p in formulas and fid not in (formulas[p].get("subcomponents") or []):
            non_recip.add(fid)
    return isolated, non_recip


def validate_global_invariants(
    formulas: dict,
    aliases: dict,
    subtopic_files: dict,
    baseline_isolated: set[str],
    baseline_non_recip: set[str],
    check_domains: bool = True,
) -> list[str]:
    """Verifies 100% of DAG, subtopic hygiene, proof count, and golden domain invariants in memory."""
    errors = []

    # 1. Reciprocity, zero dangling edges, zero cycles, zero new isolated nodes, max children <= 25
    for fid, rec in formulas.items():
        p = rec.get("parent_formula_id")
        subs = rec.get("subcomponents") or []
        if p:
            if p not in formulas:
                errors.append(f"Dangling parent_formula_id on {fid} -> {p}")
            elif fid not in baseline_non_recip and fid not in (formulas[p].get("subcomponents") or []):
                errors.append(f"Non-reciprocal parent link: {fid} -> {p} missing from parent subcomponents")
        for c in subs:
            if c not in formulas:
                errors.append(f"Dangling subcomponent on {fid} -> {c}")
            elif c not in baseline_non_recip and formulas[c].get("parent_formula_id") != fid:
                errors.append(f"Non-reciprocal child link: {fid} lists {c}, whose parent is {formulas[c].get('parent_formula_id')}")
        if len(subs) > 25:
            errors.append(f"Overloaded star-hub {fid}: {len(subs)} direct children (>25)")
        if (
            fid not in baseline_isolated
            and not p
            and len(subs) == 0
            and rec.get("derivation_type") not in ROOT_DERIVATION_TYPES
        ):
            errors.append(f"Newly isolated node detected: {fid}")
        if p and has_ancestor_cycle(fid, p, formulas):
            errors.append(f"Cycle detected involving {fid}")

    # 2. Subtopic card hygiene (max attachments <= 25, zero empty decks)
    att = collections.Counter()
    for _path, data in subtopic_files.items():
        container = data.get("subtopics", data)
        for slug, st in container.items():
            if not isinstance(st, dict) or "content" not in st:
                continue
            fids = st.get("formula_ids", [])
            if not fids:
                errors.append(f"Subtopic {slug} left with empty formula_ids")
            for fid in fids:
                att[fid] += 1
                rfid = aliases.get(fid, fid) if fid not in formulas else fid
                if rfid not in formulas:
                    errors.append(f"Subtopic {slug} references unresolvable formula {fid}")
    for fid, cnt in att.items():
        if cnt > 25:
            errors.append(f"Over-attached formula {fid}: {cnt} subtopic attachments (>25)")

    # 3. TDSE curated children >= 8
    tdse = formulas.get("time-dependent-schrodinger-equation", {})
    curated_tdse = [
        c for c in (tdse.get("subcomponents") or [])
        if formulas.get(c, {}).get("lineage_confidence") == "curated"
    ]
    if len(curated_tdse) < 8:
        errors.append(f"TDSE curated children dropped to {len(curated_tdse)} (<8)")

    # 4. Simulate domain resolution on in-memory subtopic_files & formulas for GOLDEN_DOMAINS
    if check_domains:
        categories = load_canonical_domains()
        cat_order = list(categories.keys())
        cat_rank = {c: i for i, c in enumerate(cat_order)}
        formula_votes = collections.defaultdict(collections.Counter)
        subtopic_to_domain = {}
        for cp, data in subtopic_files.items():
            bn = os.path.basename(cp)[:-5]
            if bn not in cat_rank:
                continue
            for sub_id, st in data.get("subtopics", data).items():
                subtopic_to_domain[sub_id] = bn
                if isinstance(st, dict):
                    w = 1 if sub_id.endswith("-overview") else 3
                    for fid in st.get("formula_ids", []):
                        if isinstance(fid, str):
                            formula_votes[fid][bn] += w
        meta_domains = {"philosophy-of-physics"}
        f_to_dom = {}
        for fid, votes in formula_votes.items():
            core = {d: w for d, w in votes.items() if d not in meta_domains}
            pool = core if core else dict(votes)
            f_to_dom[fid] = min(pool.items(), key=lambda kv: (-kv[1], cat_rank.get(kv[0], 999)))[0]
        # Suppress verbose stdout inside resolve_all_domains during simulation
        old_stdout = sys.stdout
        sys.stdout = open(os.devnull, "w")
        try:
            resolved_domains = resolve_all_domains(formulas, f_to_dom, subtopic_to_domain, categories)
        finally:
            sys.stdout.close()
            sys.stdout = old_stdout
        for gfid, expected_dom in GOLDEN_DOMAINS.items():
            if gfid not in formulas:
                errors.append(f"Golden landmark {gfid} was retired!")
            elif resolved_domains.get(gfid) != expected_dom:
                errors.append(f"Golden landmark {gfid} domain drifted: expected {expected_dom}, got {resolved_domains.get(gfid)}")

    return errors


def main():
    parser = argparse.ArgumentParser(description="Staged Canonical Formula Consolidation Compiler")
    parser.add_argument("--stage", choices=["stage1", "stage2", "stage3"], default="stage1")
    parser.add_argument("--apply", action="store_true", help="Commit verified changes to shards & indices")
    parser.add_argument("--dry-run", action="store_true", help="Preview consolidation without writing files")
    args = parser.parse_args()

    do_apply = args.apply and not args.dry_run
    formulas, shard_map, aliases, subtopic_files, topic_files = load_all_state()

    initial_formula_count = len(formulas)
    initial_proof_count = sum(
        1 for r in formulas.values()
        if isinstance(r.get("derivation_steps"), list) and len(r["derivation_steps"]) > 0
    )

    baseline_isolated, baseline_non_recip = compute_baseline_Sets(formulas)

    if args.stage == "stage3":
        candidate_groups = build_stage3_groups(formulas, subtopic_files)
    elif args.stage == "stage2":
        candidate_groups = build_stage2_groups(formulas, subtopic_files)
    else:
        candidate_groups = build_stage1_groups(formulas, subtopic_files)
    print(f"Loaded {initial_formula_count:,} formulas ({initial_proof_count} verified multi-step proofs).")
    print(f"Discovered {len(candidate_groups)} candidate consolidation groups for {args.stage}.")

    accepted_summaries = []
    skipped_groups = []

    def snapshot_formula_lists(s_files, t_files):
        s_snap = {}
        for cp, data in s_files.items():
            cont = data.get("subtopics", data)
            for slug, st in cont.items():
                if isinstance(st, dict) and isinstance(st.get("formula_ids"), list):
                    s_snap[(cp, slug)] = list(st["formula_ids"])
        t_snap = {
            tp: list(td["formula_ids"])
            for tp, td in t_files.items()
            if isinstance(td.get("formula_ids"), list)
        }
        return s_snap, t_snap

    def restore_formula_lists(s_files, t_files, s_snap, t_snap):
        for (cp, slug), fids in s_snap.items():
            s_files[cp].get("subtopics", s_files[cp])[slug]["formula_ids"] = list(fids)
        for tp, fids in t_snap.items():
            t_files[tp]["formula_ids"] = list(fids)

    for grp in candidate_groups:
        touches_golden = (grp["master_id"] in GOLDEN_DOMAINS) or any(r in GOLDEN_DOMAINS for r in grp["retire_ids"])
        undo_f = {}
        snap_a = dict(aliases)
        snap_s, snap_t = snapshot_formula_lists(subtopic_files, topic_files)

        summary = apply_group_in_memory(grp, formulas, aliases, subtopic_files, topic_files, undo_f=undo_f)
        errs = validate_global_invariants(
            formulas,
            aliases,
            subtopic_files,
            baseline_isolated,
            baseline_non_recip,
            check_domains=touches_golden,
        )
        if errs:
            for fid, orig in undo_f.items():
                if orig is None:
                    formulas.pop(fid, None)
                else:
                    formulas[fid] = orig
            aliases.clear()
            aliases.update(snap_a)
            restore_formula_lists(subtopic_files, topic_files, snap_s, snap_t)
            skipped_groups.append((grp["label"], grp["master_id"], errs[0]))
        else:
            summary["kind"] = grp["kind"]
            summary["label"] = grp["label"]
            accepted_summaries.append(summary)

    # Full domain & DAG verification across all accepted groups together
    final_errors = validate_global_invariants(
        formulas,
        aliases,
        subtopic_files,
        baseline_isolated,
        baseline_non_recip,
        check_domains=True,
    )
    final_formula_count = len(formulas)
    final_proof_count = sum(
        1 for r in formulas.values()
        if isinstance(r.get("derivation_steps"), list) and len(r["derivation_steps"]) > 0
    )
    assert final_proof_count >= initial_proof_count, (
        f"Proof loss detected! {initial_proof_count} -> {final_proof_count}"
    )
    assert not final_errors, f"Global invariant violations: {final_errors[:10]}"

    total_retired = sum(s["retired_count"] for s in accepted_summaries)
    total_silent_frags = sum(s.get("silent_fragments_count", 0) for s in accepted_summaries)
    flagship_accepted = [s for s in accepted_summaries if s["kind"] == "flagship"]
    tier_a_accepted = [s for s in accepted_summaries if s["kind"] == "tier_a_exact"]
    tier_c_accepted = [s for s in accepted_summaries if s["kind"] == "tier_c_core_eq"]
    tier_b_accepted = [s for s in accepted_summaries if s["kind"] == "tier_b_variants"]

    print("\n========================================================================")
    print(f"{args.stage.upper()} CONSOLIDATION SUMMARY ({'APPLY' if do_apply else 'DRY-RUN'})")
    print("========================================================================")
    if args.stage == "stage3":
        print(
            f"  Accepted Groups:      {len(accepted_summaries)} "
            f"({len(tier_b_accepted)} Guarded Tier B Variant Groups; {total_silent_frags} bare-fragment stubs silently folded)"
        )
    elif args.stage == "stage2":
        print(f"  Accepted Groups:      {len(accepted_summaries)} ({len(tier_c_accepted)} Guarded Tier C Core-Equation Groups)")
    else:
        print(f"  Accepted Groups:      {len(accepted_summaries)} ({len(flagship_accepted)} Flagship + {len(tier_a_accepted)} Tier A Exact)")
    print(f"  Skipped (Guarded):    {len(skipped_groups)}")
    print(f"  Formulas Consolidated:{initial_formula_count:,} -> {final_formula_count:,} (-{total_retired} redundant clones)")
    print(f"  Multi-Step Proofs:    {initial_proof_count} -> {final_proof_count} (0 lost)")

    print("\n--- FLAGSHIP CANON CONSOLIDATIONS ---")
    for s in flagship_accepted:
        tp = f" [Proof transplanted from {s['proof_transplanted_from']}]" if s["proof_transplanted_from"] else ""
        print(
            f"  * {s['master_id']} ({s['label']}): retired {s['retired_count']} clones | "
            f"variants={s['variants_count']} | direct_children={s['direct_children_count']}{tp}"
        )

    # Anti-Goodhart Safeguard #4: Extreme-Tail Spot Check (Top 5 most-affected) + 5 Random Samples
    print("\n--- EXTREME-TAIL SPOT CHECK (TOP 5 BY CHILDREN/RETIRED) ---")
    top5 = sorted(accepted_summaries, key=lambda s: (s["retired_count"], s["direct_children_count"]), reverse=True)[:5]
    for s in top5:
        print(
            f"  [Top] {s['master_id']} | retired={s['retired_count']} {s['retire_ids'][:4]} | "
            f"children={s['direct_children_count']} (overflow_routed={s['overflow_routed']}) | variants={s['variants_count']}"
        )

    rng = random.Random(42)
    sample_pool = tier_a_accepted if len(tier_a_accepted) >= 5 else accepted_summaries
    print("\n--- RANDOM SAMPLE SPOT CHECK (5 TIER-A GROUPS) ---")
    for s in rng.sample(sample_pool, min(5, len(sample_pool))):
        print(
            f"  [Sample] {s['master_id']} ({s['label']}) <- retired {s['retire_ids']} | "
            f"children={s['direct_children_count']}"
        )

    if skipped_groups:
        print("\n--- GUARDED / SKIPPED GROUPS ---")
        for lbl, mid, reason in skipped_groups[:10]:
            print(f"  [Skip] {mid} ({lbl}): {reason}")

    if not do_apply:
        print("\nDry-run complete. Re-run with --apply to commit changes.")
        return

    # ========================================================================
    # TRANSACTIONAL WRITE PHASE
    # ========================================================================
    # 1. Partition surviving formulas by md5(fid)[0:2] across all 256 shards
    new_shards = {f"{i:02x}": {} for i in range(256)}
    for fid, frec in formulas.items():
        hx = hashlib.md5(fid.encode("utf-8")).hexdigest()[:2]
        # Ensure semantic_variables is never an empty list
        if not isinstance(frec.get("semantic_variables"), dict):
            frec["semantic_variables"] = {}
        new_shards[hx][fid] = frec

    with open(HASH_REGISTRY_PATH, "r", encoding="utf-8") as f:
        hash_registry = json.load(f)

    shards_modified = 0
    for hx, sdata in sorted(new_shards.items()):
        rel_path = f"app/config/content/formulas/{hx}/shard_{hx}.json"
        abs_path = os.path.join(ROOT_DIR, rel_path)
        encoded = json.dumps(sdata, indent=4, ensure_ascii=False) + "\n"
        # Preserve exact formatting style if shard didn't change
        old_raw = ""
        if os.path.exists(abs_path):
            with open(abs_path, "r", encoding="utf-8") as f:
                old_raw = f.read()
        old_decoded = json.loads(old_raw) if old_raw else {}
        if old_decoded != sdata:
            with open(abs_path, "w", encoding="utf-8") as f:
                f.write(encoded)
            hash_registry[rel_path] = hashlib.sha256(encoded.encode("utf-8")).hexdigest()
            shards_modified += 1
        else:
            hash_registry[rel_path] = hashlib.sha256(old_raw.encode("utf-8")).hexdigest()

    with open(HASH_REGISTRY_PATH, "w", encoding="utf-8") as f:
        json.dump(hash_registry, f, indent=4, ensure_ascii=False)
        f.write("\n")

    # 2. Write formula_aliases.json
    with open(ALIASES_PATH, "w", encoding="utf-8") as f:
        json.dump(dict(sorted(aliases.items())), f, indent=2, ensure_ascii=False)
        f.write("\n")

    # 3. Update formulas_latex_index.json (repoint retired IDs -> master & index all notation_variants!)
    with open(LATEX_INDEX_PATH, "r", encoding="utf-8") as f:
        latex_index = json.load(f)

    retired_to_master = {}
    for s in accepted_summaries:
        for rid in s["retire_ids"]:
            retired_to_master[rid] = s["master_id"]

    for lk, lfid in list(latex_index.items()):
        if lfid in retired_to_master:
            latex_index[lk] = retired_to_master[lfid]
        elif lfid in aliases and lfid not in formulas:
            target = aliases[lfid]
            if target in formulas:
                latex_index[lk] = target

    # Batch-normalize primary equations, notation_variants, and all retired equations via PHP LatexSanitizer
    tex_to_norm = []
    for s in accepted_summaries:
        mrec = formulas[s["master_id"]]
        if mrec.get("equation"):
            tex_to_norm.append(mrec["equation"])
        for v in (mrec.get("notation_variants") or []):
            vtex = v["latex"] if isinstance(v, dict) else str(v)
            tex_to_norm.append(vtex)
        for req in s.get("retired_equations", []):
            tex_to_norm.append(req)

    norm_map = batch_php_normalize_latex(tex_to_norm)
    for s in accepted_summaries:
        mid = s["master_id"]
        mrec = formulas[mid]
        peq = mrec.get("equation", "")
        if peq in norm_map and norm_map[peq]:
            # Do not overwrite a PINNED_PHP_LATEX_IDS mapping
            existing_target = latex_index.get(norm_map[peq])
            if existing_target not in PINNED_PHP_LATEX_IDS:
                latex_index[norm_map[peq]] = mid
        for v in (mrec.get("notation_variants") or []):
            vtex = v["latex"] if isinstance(v, dict) else str(v)
            nk = norm_map.get(vtex, "")
            if nk:
                existing_target = latex_index.get(nk)
                if not existing_target or existing_target not in formulas or existing_target in retired_to_master:
                    latex_index[nk] = mid
        for req in s.get("retired_equations", []):
            nk = norm_map.get(req, "")
            if nk:
                existing_target = latex_index.get(nk)
                if not existing_target or existing_target not in formulas or existing_target in retired_to_master:
                    latex_index[nk] = mid

    with open(LATEX_INDEX_PATH, "w", encoding="utf-8") as f:
        json.dump(latex_index, f, indent=4, ensure_ascii=False)
        f.write("\n")

    # 4. Write modified subtopic & topic JSON files
    subtopic_files_modified = 0
    for cp, sdata in subtopic_files.items():
        with open(cp, "r", encoding="utf-8") as f:
            old_sdata = json.load(f)
        if old_sdata != sdata:
            with open(cp, "w", encoding="utf-8") as f:
                json.dump(sdata, f, indent=2, ensure_ascii=False)
                f.write("\n")
            subtopic_files_modified += 1

    for tp, tdata in topic_files.items():
        with open(tp, "r", encoding="utf-8") as f:
            old_tdata = json.load(f)
        if old_tdata != tdata:
            with open(tp, "w", encoding="utf-8") as f:
                json.dump(tdata, f, indent=2, ensure_ascii=False)
                f.write("\n")

    print(
        f"\nApplied cleanly: {shards_modified} formula shards updated, "
        f"{subtopic_files_modified} subtopic domain files updated, "
        f"aliases & LaTeX index synchronized."
    )


if __name__ == "__main__":
    main()
