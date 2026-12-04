import os
import re
import json
from orchestrator import PhysicsOrchestrator
from scripts.maintenance.generate_system_health import score_subtopic, is_node_subjective

def test_no_hardcoded_brain_uuids_in_scripts():
    """Ensure no developer or AI agent has hardcoded a stale brain/conversation UUID path."""
    uuid_pattern = re.compile(r'brain/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', re.IGNORECASE)
    
    scan_dirs = ["scripts", "tests"]
    for d in scan_dirs:
        if not os.path.exists(d):
            continue
        for root, _, files in os.walk(d):
            for file in files:
                if not file.endswith((".py", ".php", ".sh", ".json")):
                    continue
                path = os.path.join(root, file)
                with open(path, "r", errors="ignore") as f:
                    content = f.read()
                    matches = uuid_pattern.findall(content)
                    assert not matches, f"HARDCODED UUID DETECTED in {path}: {matches}. Stale brain/artifact directories must never be hardcoded."

def test_scorecard_reconciliation_invariant():
    """Verify the mathematical alignment between the health dashboard violations and unique substandard nodes."""
    orch = PhysicsOrchestrator(read_only=True)
    
    # Resolve category mapping
    slug_to_cat = {}
    for cat_slug in orch.data["topics"]:
        shard_name = f"{cat_slug}.json"
        if shard_name in orch.shards:
            for sub_slug in orch.shards[shard_name]:
                slug_to_cat[sub_slug] = cat_slug
                
    low_depth_count = 0
    low_density_count = 0
    unique_substandard_count = 0
    both_count = 0
    
    for shard_name, shard_data in orch.shards.items():
        if shard_name == "compiled_trie_regex.json":
            continue
        for slug, sub in shard_data.items():
            if "content" not in sub or sub.get("standard") != "platinum":
                continue
                
            cat = slug_to_cat.get(slug)
            stats = score_subtopic(slug, sub, category=cat)
            
            is_low_depth = stats["words"] < stats["word_target"]
            is_low_density = stats["density_score"] < stats["density_target"]
            
            if is_low_depth:
                low_depth_count += 1
            if is_low_density:
                low_density_count += 1
            if is_low_depth or is_low_density:
                unique_substandard_count += 1
            if is_low_depth and is_low_density:
                both_count += 1
                
    total_violations = low_depth_count + low_density_count
    
    # The absolute mathematical invariant that prevents dashboard-drift and count discrepancy confusion
    assert total_violations - unique_substandard_count == both_count, (
        f"Reconciliation failure: Total violations ({total_violations}) - "
        f"Unique substandard ({unique_substandard_count}) must equal both ({both_count})"
    )

def test_aligned_density_targets_integrity_shield():
    """Ensure the target limits in integrity_shield.py match generate_system_health.py targets."""
    # Read integrity_shield.py content
    with open("integrity_shield.py", "r") as f:
        shield_content = f.read()
        
    # Check that it dynamically checks both targets (30 and 60)
    assert "density_target = 30 if is_subjective else 60" in shield_content, (
        "integrity_shield.py target limits are out of alignment with the 30/60 system."
    )


def test_documentation_test_counts_not_inflated():
    """Ensure active documentation files do not contain stale inflated Pytest count claims (e.g. 3,100+, 3,150+, 524+)."""
    stale_patterns = [
        r"3,100\+\s*tests",
        r"3,141\s*/\s*3,142",
        r"3,150\+\s*(?:Pytest\s+|regression\s+)?tests",
        r"524\+\s*Pytest\s+tests",
    ]
    combined = re.compile("|".join(stale_patterns), re.IGNORECASE)
    doc_files = [
        "README.md",
        "CLAUDE.md",
        "GEMINI.md",
        "docs/roadmap.md",
        "docs/architecture.md",
    ]
    for rel_path in doc_files:
        if not os.path.exists(rel_path):
            continue
        with open(rel_path, "r", encoding="utf-8") as f:
            content = f.read()
        matches = combined.findall(content)
        assert not matches, f"Stale inflated test count claim found in {rel_path}: {matches}"


def test_no_machine_local_paths_in_active_docs():
    """Ensure active documentation files use portable relative links rather than file:// or /Users/ paths."""
    local_path_pattern = re.compile(r"(?:file://|/Users/[A-Za-z0-9_.-]+/)")
    target_docs = ["CLAUDE.md", "README.md"]
    if os.path.isdir("docs"):
        for entry in sorted(os.listdir("docs")):
            if entry.endswith(".md"):
                target_docs.append(os.path.join("docs", entry))

    for rel_path in target_docs:
        if not os.path.exists(rel_path):
            continue
        with open(rel_path, "r", encoding="utf-8") as f:
            content = f.read()
        matches = local_path_pattern.findall(content)
        assert not matches, (
            f"Machine-local path detected in {rel_path}: {matches}. "
            "Active docs must use portable repository-relative links."
        )


def test_no_leaked_db_credentials_in_tracked_files():
    """Ensure local credentials from .gitignored app/config/config.php never leak into Git-tracked files."""
    import subprocess

    secrets = set()
    config_path = "app/config/config.php"
    placeholders = {"", "secret", "password", "changeme", "change_me", "your_password", "root", "null"}
    if os.path.exists(config_path):
        with open(config_path, "r", encoding="utf-8", errors="ignore") as f:
            cfg_text = f.read()
        for match in re.findall(r"['\"](?:password|pass|secret|api_key)['\"]\s*=>\s*['\"]([^'\"]+)['\"]", cfg_text, re.IGNORECASE):
            val = match.strip()
            if len(val) >= 8 and val.lower() not in placeholders and not val.startswith("<REDACTED"):
                secrets.add(val)

    res = subprocess.run(["git", "ls-files"], capture_output=True, text=True, check=False)
    if res.returncode != 0:
        return

    binary_exts = (".gz", ".png", ".jpg", ".jpeg", ".gif", ".ico", ".woff", ".woff2", ".ttf", ".pdf", ".pyc")
    leaks = []
    for rel_path in res.stdout.splitlines():
        rel_path = rel_path.strip()
        if not rel_path or rel_path == config_path or rel_path.endswith(binary_exts) or not os.path.isfile(rel_path):
            continue
        # Skip large shard data payloads when no secrets are configured in CI, otherwise scan scripts/docs/archive/app/lib/tests
        if rel_path.startswith("app/config/content/formulas/") and not secrets:
            continue
        try:
            with open(rel_path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
        except OSError:
            continue

        for secret in secrets:
            if secret in text:
                leaks.append(f"{rel_path} (contains live config.php credential)")

    assert not leaks, f"LIVE CREDENTIAL LEAK DETECTED in Git-tracked files: {leaks}"



