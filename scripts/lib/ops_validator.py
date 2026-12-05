#!/usr/bin/env python3
"""
Unified Organic Platinum Standard (OPS) Validator & Scorecard Library.

Single source of truth for qualitative prose gates, stripped word counting,
technical/mathematical density scoring, and batch payload syntax validation
across `integrity_shield.py`, `generate_system_health.py`, `expand_hub.py`,
and the Pytest regression suite (`tests/test_ops_gates.py`).
"""

import argparse
import json
import os
import re
import sys
from typing import Any, Dict, List, Optional, Tuple

TECH_TERMS: List[str] = [
    "manifold",
    "operator",
    "unitary",
    "tensor",
    "symmetry",
    "conservation",
    "variational",
    "hamiltonian",
    "lagrangian",
    "eigenvalue",
    "generator",
]

FORBIDDEN_STARTERS: Tuple[str, ...] = (
    "concept refers",
    "is the study",
    "refers to",
    "is a fundamental",
    "is defined as",
)

FORBIDDEN_META_PHRASES: Tuple[str, ...] = (
    "in this article",
    "this article covers",
    "this summary covers",
    "this final paragraph serves",
)

SVG_BLOCK_RE = re.compile(r"<svg.*?</svg>", re.DOTALL | re.IGNORECASE)
HTML_TAG_RE = re.compile(r"<[^>]+>")
RAW_LATEX_BLOCK_RE = re.compile(r"\\\(.*?\\\)|\\\[.*?\\\]", re.DOTALL)
WORD_TOKEN_RE = re.compile(r"\w+")


def is_node_subjective(slug: str, sub: Dict[str, Any], category: Optional[str] = None) -> bool:
    """Determine if a subtopic is conceptual/philosophical rather than derivational/mathematical."""
    parents = sub.get("parents", [])
    if (
        category == "philosophy-of-physics"
        or "philosophy-of-physics" in parents
        or (category and "philosophy" in category.lower())
        or any("philosophy" in p.lower() for p in parents)
        or slug in ["absolute-time", "absolute-space", "absolute-rotation", "mach-principle"]
        or any(p in ["absolute-time", "absolute-space", "absolute-rotation", "mach-principle"] for p in parents)
    ):
        return True

    content = sub.get("content", "").lower()
    formula_ids = sub.get("formula_ids", [])

    # If a node has registered formulas, it is treated as objective/mathematical
    if len(formula_ids) > 0:
        return False

    # Check lexical indicators if there are no registered formulas
    sub_terms = ["interpret", "epistem", "ontolog", "realis", "debate", "argument", "paradox", "thought experiment"]
    obj_terms = ["tensor", "operator", "equation", "metric", "eigen", "covariant", "derivation"]

    s_score = sum(content.count(t) for t in sub_terms)
    latex_count = len(re.findall(r"\\\(|\\\[|<svg", content))
    o_score = sum(content.count(t) for t in obj_terms) + (latex_count * 2)

    if s_score > o_score:
        return True

    return False


def strip_svg_and_html(content: str, strip_raw_latex: bool = False) -> str:
    """Strips inline/display <svg>...</svg> blocks and HTML tags (and optionally raw LaTeX blocks)."""
    if not content:
        return ""
    no_svg = SVG_BLOCK_RE.sub(" ", content)
    no_html = HTML_TAG_RE.sub(" ", no_svg)
    if strip_raw_latex:
        no_html = RAW_LATEX_BLOCK_RE.sub(" ", no_html)
    return no_html


def count_stripped_words(content: str, strip_raw_latex: bool = False) -> int:
    """Counts prose words after stripping <svg>...</svg> and all HTML tags."""
    clean = strip_svg_and_html(content, strip_raw_latex=strip_raw_latex)
    return len(WORD_TOKEN_RE.findall(clean))


def compute_density_score(content: str) -> int:
    """Computes OPS technical + MathJax/SVG density score across an article."""
    if not content:
        return 0
    no_svg_lower = SVG_BLOCK_RE.sub(" ", content).lower()
    latex_count = len(re.findall(r"\\\(|\\\[", content)) + content.count("<svg")
    term_score = sum(5 for term in TECH_TERMS if term in no_svg_lower)
    return (latex_count * 15) + term_score


def check_lead_violation(slug: str, title: str, content: str) -> Tuple[bool, List[str]]:
    """
    Validates OPS In Media Res lead and zero-meta-talk rules on stripped opening prose
    so inline <svg> markup never blinds or distorts the opening window.
    """
    reasons: List[str] = []
    if not content:
        return False, reasons

    paragraphs = re.findall(r"<p[^>]*>(.*?)</p>", content, re.DOTALL | re.IGNORECASE)
    lead_source = paragraphs[0] if paragraphs else content
    lead_plain = strip_svg_and_html(lead_source, strip_raw_latex=True)
    lead_words = [w.lower() for w in WORD_TOKEN_RE.findall(lead_plain)]
    first_15_str = " ".join(lead_words[:15])
    first_25_str = " ".join(lead_words[:25])

    if lead_words and lead_words[0] in ("this", "the") and any(st in first_25_str for st in FORBIDDEN_STARTERS):
        reasons.append(f"[{slug}] In Media Res violation: Starter phrase represents a forbidden definition format.")

    title_words = [w.lower() for w in WORD_TOKEN_RE.findall(title)]
    title_str = " ".join(title_words)
    if title_words and title_str in first_15_str:
        reasons.append(
            f"[{slug}] In Media Res violation: Title '{title}' is mentioned in the first 15 words of the opening paragraph."
        )

    slug_words = [w.lower() for w in WORD_TOKEN_RE.findall(slug.replace("-", " "))]
    slug_str = " ".join(slug_words)
    if slug_words and slug_str != title_str and slug_str in first_15_str:
        reasons.append(
            f"[{slug}] In Media Res violation: Slug phrase '{slug_str}' appears in the first 15 words of the opening paragraph."
        )

    full_plain_lower = strip_svg_and_html(content, strip_raw_latex=True).lower()
    for phrase in FORBIDDEN_META_PHRASES:
        if phrase in full_plain_lower:
            reasons.append(f"[{slug}] Meta-talk violation: Forbidden self-referential phrase '{phrase}' detected.")
            break

    return len(reasons) > 0, reasons


def check_artifact_violation(slug: str, content: str) -> Tuple[bool, List[str]]:
    """Checks for forbidden HTML list/header elements and Markdown bold/italic residue outside <svg> blocks."""
    reasons: List[str] = []
    if not content:
        return False, reasons

    no_svg = SVG_BLOCK_RE.sub(" ", content)
    if re.search(r"<(?:ul|ol|li)\b", no_svg, re.IGNORECASE):
        reasons.append(f"[{slug}] Continuous prose violation: list elements (<li>, <ul>, <ol>) are strictly forbidden.")
    if re.search(r"<h[1-6]\b", no_svg, re.IGNORECASE):
        reasons.append(
            f"[{slug}] Continuous prose violation: heading elements (<h3>, etc.) are strictly forbidden inside subtopic content."
        )
    if "**" in no_svg or "__" in no_svg:
        reasons.append(
            f"[{slug}] Markdown residue violation: double asterisks (**) or underscores (__) are forbidden. Use <strong> instead."
        )

    return len(reasons) > 0, reasons


def get_word_and_density_targets(slug: str, sub: Dict[str, Any], category: Optional[str] = None) -> Tuple[bool, int, int]:
    """Returns (is_subjective, word_target, density_target) for a subtopic."""
    is_subjective = is_node_subjective(slug, sub, category=category)
    density_target = 30 if is_subjective else 60
    if slug.endswith("-overview"):
        word_target = 800
    else:
        word_target = 500 if is_subjective else 650
    return is_subjective, word_target, density_target


def score_subtopic(slug: str, sub: Dict[str, Any], category: Optional[str] = None) -> Dict[str, Any]:
    """Compute the unified per-subtopic OPS scorecard dictionary."""
    content = sub.get("content", "")
    title = sub.get("title", "")
    standard = sub.get("standard", "legacy")

    words = count_stripped_words(content)
    density_score = compute_density_score(content)
    has_lead_violation, lead_reasons = check_lead_violation(slug, title, content)
    has_artifact_violation, artifact_reasons = check_artifact_violation(slug, content)

    is_subjective, word_target, density_target = get_word_and_density_targets(slug, sub, category=category)

    is_flagged = standard == "platinum"
    meets_quant = words >= word_target and density_score >= density_target
    is_organic_platinum = is_flagged and not (has_lead_violation or has_artifact_violation)
    is_full_platinum = is_organic_platinum and meets_quant
    has_flag_violation = is_flagged and (has_lead_violation or has_artifact_violation)
    is_pseudo_platinum = meets_quant and not is_flagged

    return {
        "words": words,
        "word_target": word_target,
        "density_score": density_score,
        "density_target": density_target,
        "is_subjective": is_subjective,
        "is_flagged": is_flagged,
        "is_organic_platinum": is_organic_platinum,
        "is_full_platinum": is_full_platinum,
        "is_pseudo_platinum": is_pseudo_platinum,
        "has_lead_violation": has_lead_violation,
        "has_artifact_violation": has_artifact_violation,
        "has_flag_violation": has_flag_violation,
        "meets_quant": meets_quant,
        "lead_reasons": lead_reasons,
        "artifact_reasons": artifact_reasons,
    }


def run_syntax_guards(
    payload_path: str = "subfiles/batch_payload.json",
    shards_dir: str = "app/config/content",
) -> bool:
    """Validates pre-compilation draft payloads (`subfiles/batch_payload.json`) against OPS Stage 1 static gates."""
    print("🛡️ [Guardrail Stage 1] Running static syntax and OPS style checks...")

    if not os.path.exists(payload_path):
        print(f"Error: Ingestion payload not found at {payload_path}")
        return False

    with open(payload_path, "r", encoding="utf-8") as f:
        try:
            payload = json.load(f)
        except Exception as e:
            print(f"\033[91mSchema Error: Failed to parse payload JSON. Error: {e}\033[0m")
            return False

    slug_to_cat: Dict[str, str] = {}
    search_index_path = os.path.join(shards_dir, "search_index.json")
    if os.path.exists(search_index_path):
        with open(search_index_path, "r", encoding="utf-8") as f:
            search_index = json.load(f)
        for s_slug, entry in search_index.items():
            shard_name = entry.get("s") if isinstance(entry, dict) else entry
            if shard_name:
                slug_to_cat[s_slug] = shard_name.replace(".json", "")

    violations: List[str] = []
    for slug, data in payload.items():
        title = data.get("title", "")
        content = data.get("content", "")

        if "[Paragraph 1" in content or "OPS In-Media-Res" in content:
            violations.append(f"[{slug}] Content is still a scaffolded placeholder. Please write the actual prose first.")
            continue

        if "placeholder" in content.lower() or "placeholder" in title.lower():
            violations.append(
                f"[{slug}] Placeholder Violation: Content or title contains scaffolded 'PLACEHOLDER' text in the math block or title."
            )

        paragraphs = re.findall(r"<p[^>]*>(.*?)</p>", content, re.DOTALL | re.IGNORECASE)
        if not paragraphs:
            violations.append(f"[{slug}] No valid HTML paragraphs (<p>...</p>) found.")
            continue

        _, artifact_reasons = check_artifact_violation(slug, content)
        violations.extend(artifact_reasons)

        math_displays_raw = re.findall(r'<div class="math-display"[^>]*>(.*?)</div>', content, re.DOTALL)
        for display in math_displays_raw:
            stripped_disp = display.strip()
            if "<svg" not in stripped_disp and not re.search(
                r"^\\{1,2}\[|^\\{1,2}\(|^\\{1,2}\]|\\{1,2}\]$|\\{1,2}\)$", stripped_disp
            ):
                violations.append(
                    f'[{slug}] Math display violation: Equation inside <div class="math-display"> is missing standard delimiters \\\\ [ and \\\\ ].'
                )

        cat = slug_to_cat.get(slug)
        _, word_target, _ = get_word_and_density_targets(slug, data, category=cat)
        word_count = count_stripped_words(content, strip_raw_latex=True)
        if word_count < word_target or word_count > 1000:
            violations.append(
                f"[{slug}] Word count violation: Total words is {word_count} (must be strictly between {word_target} and 1,000 words)."
            )

        _, lead_reasons = check_lead_violation(slug, title, content)
        violations.extend(lead_reasons)

    if violations:
        print(f"\n\033[91m❌ OPS STYLE VIOLATIONS FOUND ({len(violations)}):\033[0m")
        for v in violations:
            print(f"  - {v}")
        return False

    print("\033[92m✓ [Guardrail Stage 1 PASS] All drafts conform to OPS qualitative gates.\033[0m")
    return True


def main() -> None:
    parser = argparse.ArgumentParser(description="OPS Static Syntax & Style Validator")
    parser.add_argument("--payload", default="subfiles/batch_payload.json", help="Path to batch payload JSON")
    parser.add_argument("--dry-run", action="store_true", help="Validate payload without compiling")
    args = parser.parse_args()

    ok = run_syntax_guards(payload_path=args.payload)
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
