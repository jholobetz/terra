"""
Regression suite for Project D (P0-B2 & P1-10 in docs/carbon_eval.md):
Enforces subtopic formula-card hygiene, zero normalized-equation duplicates per page,
anti-carpet-bombing attachment bounds, non-empty hero_math SVGs, academic formula titles
(zero colloquial GQS metaphor nicknames or hex-tag suffixes), and zero Friedmann boilerplate
on the 7 re-authored astrophysics subtopics.
"""

import glob
import html
import json
import os
import re
from collections import Counter

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT_DIR = os.path.join(PROJECT_ROOT, "app", "config", "content")
FORMULAS_DIR = os.path.join(CONTENT_DIR, "formulas")
ALIASES_PATH = os.path.join(CONTENT_DIR, "formula_aliases.json")

SKIP_CONTENT_FILES = {
    "constants.json",
    "notation.json",
    "categories.json",
    "global_slug_registry.json",
    "search_index.json",
    "formula_aliases.json",
    "entities.json",
    "particles.json",
    "compiled_trie_regex.json",
}

SVG_TEX_RE = re.compile(r'<svg[^>]*data-tex="([^"]*)"[^>]*>', flags=re.DOTALL)
SIMPLE_FRAC_RE = re.compile(r"\\frac\{([^{}+-]+)\}\{([^{}+-]+)\}")
HEX_SUFFIX_TITLE_RE = re.compile(r"\((?!(?:1[6-9]\d{2}|20[0-3]\d)\))[0-9A-Fa-f]{4}\)\s*$")
BANNED_COLLOQUIAL_TITLE_RE = re.compile(
    r"\b(?:"
    r"Energy Pie|Global Handshake|Observable Guard|The Gradient Link|"
    r"Uniformity Mystery|Geometric Puzzle|Quantum Crisis|Thermodynamic Paradox|"
    r"The 1-Degree Marker|The Flatness Source|Recycled Nuclei|Rate Limiter|"
    r"Cosmic Ladder|Standard Star|Star Edge|Dust Rule|Error Link"
    r")\b",
    re.IGNORECASE,
)


def _load_formulas_and_subtopics():
    with open(ALIASES_PATH, "r", encoding="utf-8") as f:
        aliases = json.load(f)

    formulas = {}
    for sp in sorted(glob.glob(os.path.join(FORMULAS_DIR, "*", "shard_*.json"))):
        with open(sp, "r", encoding="utf-8") as f:
            formulas.update(json.load(f))

    subtopics = {}
    for cp in sorted(glob.glob(os.path.join(CONTENT_DIR, "*.json"))):
        if os.path.basename(cp) in SKIP_CONTENT_FILES:
            continue
        dom = os.path.basename(cp)[:-5]
        with open(cp, "r", encoding="utf-8") as f:
            data = json.load(f)
        for slug, st in data.get("subtopics", data).items():
            if isinstance(st, dict) and "content" in st:
                subtopics[slug] = (dom, st)

    return formulas, aliases, subtopics


def _resolve(fid: str, formulas: dict, aliases: dict) -> str:
    if fid not in formulas and aliases.get(fid, fid) in formulas:
        return aliases[fid]
    return fid


def _norm_eq(eq: str) -> str:
    s = str(eq or "").strip()
    s = re.sub(r"\\quad\s*\(\\text\{[^}]*\}\)", "", s)
    s = re.sub(r"\\(?:quad|qquad|,|;|!)\b", "", s)
    s = (
        s.replace("\\vec", "\\mathbf")
        .replace("\\boldsymbol", "\\mathbf")
        .replace("\\varepsilon", "\\epsilon")
        .replace("\\mathrm{d}", "d")
    )
    s = SIMPLE_FRAC_RE.sub(r"\1/\2", s)
    return re.sub(r"\s+", "", s)


def test_zero_colloquial_or_hex_suffixed_formula_titles():
    formulas, _, _ = _load_formulas_and_subtopics()
    offenders = []
    for fid, fm in formulas.items():
        title = str(fm.get("title", "")).strip()
        if HEX_SUFFIX_TITLE_RE.search(title) or BANNED_COLLOQUIAL_TITLE_RE.search(title):
            offenders.append((fid, title))
    assert not offenders, f"Found colloquial or hex-suffixed formula titles: {offenders[:15]}"


def test_every_subtopic_has_cards_hero_and_no_duplicate_equations():
    formulas, aliases, subtopics = _load_formulas_and_subtopics()
    empty_decks = []
    missing_heroes = []
    duplicate_card_pages = []
    attachment_counts = Counter()

    for slug, (_dom, st) in subtopics.items():
        fids = st.get("formula_ids", [])
        if not fids:
            empty_decks.append(slug)

        hero_matches = SVG_TEX_RE.findall(st.get("hero_math") or "")
        if not hero_matches or not html.unescape(hero_matches[0]).strip():
            missing_heroes.append(slug)

        seen_norms = set()
        for fid in fids:
            attachment_counts[fid] += 1
            rfid = _resolve(fid, formulas, aliases)
            if rfid not in formulas:
                continue
            nk = _norm_eq(formulas[rfid].get("equation", ""))
            if nk:
                if nk in seen_norms:
                    duplicate_card_pages.append((slug, fid, nk))
                seen_norms.add(nk)

    assert not empty_decks, f"Subtopics with empty formula_ids: {empty_decks}"
    assert not missing_heroes, f"Subtopics missing hero_math SVG: {missing_heroes}"
    assert not duplicate_card_pages, f"Same-page duplicate equations in formula_ids: {duplicate_card_pages[:15]}"

    over_attached = [(fid, cnt) for fid, cnt in attachment_counts.items() if cnt > 25]
    assert not over_attached, f"Carpet-bombed formula_ids (>25 attachments): {over_attached}"


def test_seven_reauthored_astrophysics_subtopics_free_of_friedmann_contamination():
    _, _, subtopics = _load_formulas_and_subtopics()
    reauthored = [
        "cno-cycle",
        "gamow-factor",
        "ergosphere",
        "instability-strip",
        "stellar-structure-equations",
        "mass-to-light-ratio",
        "adiabatic-cooling",
    ]
    banned_friedmann_fids = {
        "early-universe-friedmann-equation-adb23e6e",
        "matter-density-parameter-equals-one",
        "cosmological-constant-density-parameter",
    }
    svg_strip_re = re.compile(r"<svg[^>]*>.*?</svg>", flags=re.DOTALL)

    for slug in reauthored:
        assert slug in subtopics, f"Missing astrophysics subtopic {slug}"
        _dom, st = subtopics[slug]
        plain = re.sub(r"<[^>]+>", " ", svg_strip_re.sub(" ", st["content"]))
        words = len(plain.split())
        assert 650 <= words <= 1000, f"{slug} word count {words} outside [650, 1000]"
        overlap = banned_friedmann_fids & set(st.get("formula_ids", []))
        assert not overlap, f"{slug} still carries Friedmann boilerplate cards: {overlap}"
        assert "Einstein-de Sitter universe" not in plain, f"{slug} still contains Friedmann boilerplate prose"


def test_named_p0_b2_and_p1_10_collisions_resolved():
    formulas, aliases, subtopics = _load_formulas_and_subtopics()

    def card_titles(slug: str) -> str:
        _, st = subtopics[slug]
        return " | ".join(
            str(formulas.get(_resolve(fid, formulas, aliases), {}).get("title", ""))
            for fid in st.get("formula_ids", [])
        )

    def hero_tex(slug: str) -> str:
        _, st = subtopics[slug]
        m = SVG_TEX_RE.findall(st.get("hero_math") or "")
        return html.unescape(m[0]).strip() if m else ""

    assert "Refractive Index" not in card_titles("lane-emden-equation")
    assert "Fermion Generation" not in card_titles("lane-emden-equation")
    assert "Fermion Generation" not in card_titles("white-dwarfs")
    assert "Bloch Sphere" not in card_titles("parsec")
    assert "Chemical Potential" not in card_titles("distance-modulus")
    assert "Hawking Temperature" not in card_titles("superconductivity")
    assert "Hawking Temperature" not in card_titles("hr-diagram")
    assert "0.8c" not in card_titles("ideal-gas-law")
    assert "\\sigma_A \\sigma_B" not in hero_tex("four-momentum")
    assert "\\mathcal{L}" not in hero_tex("hawking-radiation")
