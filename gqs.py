#!/usr/bin/env python3
"""
🪐 Physics Lab - Graduation Queue & Quality Status CLI (`gqs.py`)
Unified status dashboard, telemetry freshness guard, and integrity audit runner.

Note: Pre-Phase-5 subtopic drafting/seeding subcommands (`template`, `ingest`,
`refill`, `seed`, `formula-*`) have been retired in favor of the transactional
compiler `scripts/expand_hub.py` and `lib.pipeline.formula_pipeline`.
"""

import json
import os
import subprocess
import sys

HEALTH_PATH = "system_health.json"

RETIRED_SUBCOMMANDS = {
    "template",
    "ingest",
    "refill",
    "seed",
    "formula-status",
    "formula-template",
    "formula-ingest",
    "formula-create",
    "formula-link",
    "formula-auto-seed",
}


def is_system_health_stale(health_path=HEALTH_PATH, content_dir="app/config/content"):
    """Checks whether system_health.json is missing or older than any subtopic content shard on disk."""
    if not os.path.exists(content_dir):
        return False
    if not os.path.exists(health_path):
        return True
    try:
        health_mtime = os.path.getmtime(health_path)
        excluded = {
            "categories.json", "formulas.json", "constants.json", "search_index.json",
            "entities.json", "global_slug_registry.json", "compiled_trie_regex.json",
            "notation.json", "particles.json", "pillar_profiles.json",
            "formula_aliases.json", "formulas_latex_index.json",
            "simulations.json", "unindexed_subcomponents.json", "subcomponents_checkpoint.json",
        }
        for fname in os.listdir(content_dir):
            if fname.endswith(".json") and fname not in excluded:
                fpath = os.path.join(content_dir, fname)
                if os.path.isfile(fpath) and os.path.getmtime(fpath) > health_mtime:
                    return True
    except OSError:
        return False
    return False


def print_quality_breakdown(health_path=HEALTH_PATH):
    """Surface the platinum classification + qualitative violations from
    system_health.json so users see both the CTA-aligned (flagged) count
    and the strict (organic) count in one place. Silent no-op if the
    file is missing or malformed — the CTA dashboard above is the
    authoritative live source.
    """
    if health_path == HEALTH_PATH and is_system_health_stale(health_path):
        print("🔄 Notice: system_health.json is missing or older than subtopic shards; refreshing telemetry...")
        try:
            subprocess.run([sys.executable, "scripts/maintenance/generate_system_health.py"], check=False)
        except Exception:
            pass

    if not os.path.exists(health_path):
        return
    try:
        with open(health_path, encoding="utf-8") as f:
            health = json.load(f)
    except (json.JSONDecodeError, OSError):
        return

    sc = health.get("platinum_scorecard")
    if not sc:
        return

    integrity = health.get("integrity_summary", {})
    last = health.get("last_updated", "unknown")

    flagged = sc.get("flagged_platinum_count", 0)
    flagged_pct = sc.get("flagged_platinum_percentage", 0)
    organic = sc.get("organic_platinum_count", 0)
    organic_pct = sc.get("organic_platinum_percentage", 0)
    flag_viol = sc.get("flag_violations", 0)
    pseudo = sc.get("pseudo_platinum_count", 0)

    print()
    print("=" * 80)
    print(f" QUALITY BREAKDOWN (system_health.json @ {last}) ".center(80, "="))
    print("=" * 80)
    print("  PLATINUM CLASSIFICATION:")
    print(f"    \033[92mFlagged (CTA-aligned):    {flagged:>4}\033[0m  ({flagged_pct}%)  -- standard == \"platinum\" on disk")
    print(f"    \033[92mOrganic (strict):         {organic:>4}\033[0m  ({organic_pct}%)  -- flagged + passes qualitative gates")
    print(f"    \033[93mFlag violations:          {flag_viol:>4}\033[0m            -- flagged but fails lead/artifact")
    print(f"    \033[93mPseudo-platinum:          {pseudo:>4}\033[0m            -- meets quant but not flagged")
    print()
    print("  QUALITATIVE VIOLATIONS:")
    print(f"    Lead-rule (In Media Res):    {sc.get('lead_violations', 0)}")
    print(f"    Artifact (lists/bullets):    {sc.get('artifact_violations', 0)}")
    print(f"    Low depth (<650 words):      {sc.get('low_depth_count', 0)}")
    print(f"    Non-technical density:       {sc.get('non_technical_count', 0)}")
    print()
    print("  INTEGRITY SUMMARY:")
    print(f"    Broken links:         {integrity.get('broken_links', 0)}")
    print(f"    Broken formulas:      {integrity.get('broken_formulas', 0)}")
    print(f"    Orphans (no inbound): {integrity.get('orphans_count', 0)}")
    print("=" * 80)


def show_status():
    print("=" * 80)
    print("🪐 PHYSICS LAB: ENCYCLOPEDIA QUALITY & BACKLOG STATUS".center(80))
    print("=" * 80)

    print("🤖 Synchronizing backlog and auditing database...")
    sync_res = subprocess.run([sys.executable, "scripts/maintenance/sync_backlog.py"], check=False)

    print_quality_breakdown()

    print("\n👉 Authoring & Expansion Pipeline: .venv/bin/python3 scripts/expand_hub.py --help")
    print("👉 Unified Platform Assessment:    bash scripts/assess -q")
    print("=" * 80)
    if sync_res.returncode != 0:
        sys.exit(sync_res.returncode)


def audit(slug=None):
    cmd = [sys.executable, "integrity_shield.py"]
    if slug:
        cmd.append(slug)
        print(f"🛡️ Running single-node audit for: {slug}...")
    else:
        print("🛡️ Running full sitewide integrity audit...")
    res = subprocess.run(cmd, check=False)
    sys.exit(res.returncode)


def print_usage():
    print("Usage: .venv/bin/python3 gqs.py [status | audit [slug]]")
    print("  status        Display encyclopedia backlog synchronization and OPS quality breakdown (Default)")
    print("  audit [slug]  Run structural and formula validation audit (exits non-zero on failure)")


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "status"

    if cmd == "status":
        show_status()
    elif cmd == "audit":
        slug = sys.argv[2] if len(sys.argv) > 2 else None
        audit(slug)
    elif cmd in ("-h", "--help", "help"):
        print_usage()
    elif cmd in RETIRED_SUBCOMMANDS:
        print(
            f"Error: Legacy subcommand 'gqs.py {cmd}' has been retired.\n"
            "Use 'scripts/expand_hub.py' for subtopic authoring/compilation and\n"
            "'lib.pipeline.formula_pipeline' / 'scripts/fixlatex' for formula workflows.",
            file=sys.stderr,
        )
        sys.exit(2)
    else:
        print(f"Unknown command '{cmd}'.", file=sys.stderr)
        print_usage()
        sys.exit(1)


if __name__ == "__main__":
    main()
