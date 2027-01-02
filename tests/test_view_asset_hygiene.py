"""Regression tests for view monolith decomposition, CSS/JS asset extraction, and CSP nonce hygiene."""

from pathlib import Path
import re


ROOT = Path(__file__).resolve().parent.parent
VIEWS_DIR = ROOT / "app" / "views" / "physics"


def test_all_physics_views_under_1000_lines():
    """Ensure no physics view template regresses into a >1,000-line HTML/CSS/JS monolith."""
    oversized = []
    for view_path in sorted(VIEWS_DIR.rglob("*.php")):
        line_count = sum(1 for _ in view_path.open(encoding="utf-8"))
        if line_count >= 1000:
            oversized.append(f"{view_path.relative_to(ROOT)} ({line_count} lines)")

    assert not oversized, f"Physics view templates must remain under 1,000 lines: {oversized}"


def test_extracted_static_assets_exist_and_contain_no_php_tags():
    """Verify extracted CSS and JS bundles exist, are non-empty, and contain zero raw PHP tags."""
    expected_assets = [
        ROOT / "public" / "js" / "home_scale_continuum.js",
        ROOT / "public" / "css" / "home_atlas.css",
        ROOT / "public" / "js" / "topic_constellation.js",
        ROOT / "public" / "css" / "topic_constellation.css",
        ROOT / "public" / "css" / "equation_explainer.css",
        ROOT / "public" / "css" / "lab_tools.css",
        ROOT / "public" / "css" / "universe_graph.css",
        ROOT / "public" / "css" / "subtopic_editorial.css",
        ROOT / "public" / "css" / "equations_ledger.css",
        ROOT / "public" / "css" / "simulations_observatory.css",
        ROOT / "public" / "css" / "workbench_theme.css",
        ROOT / "public" / "css" / "analytical_workbenches.css",
        ROOT / "public" / "css" / "constants_reference.css",
        ROOT / "public" / "js" / "constants_reference.js",
        ROOT / "public" / "css" / "symbols_lexicon.css",
        ROOT / "public" / "js" / "symbols_lexicon.js",
        ROOT / "public" / "js" / "simulations_directory.js",
        ROOT / "public" / "js" / "subtopic_glossary.js",
    ]
    for asset in expected_assets:
        assert asset.exists(), f"Missing extracted asset: {asset.relative_to(ROOT)}"
        content = asset.read_text(encoding="utf-8")
        assert len(content.strip()) > 200, f"Extracted asset unexpectedly small: {asset.relative_to(ROOT)}"
        assert "<?php" not in content and "<?=" not in content, (
            f"Raw PHP tag leaked into static asset {asset.relative_to(ROOT)}"
        )


def test_layout_extra_css_hook_and_controller_wiring():
    """Verify layout.php renders $extra_css in <head> and PhysicsController wires extracted CSS + cache invalidation."""
    layout_html = (VIEWS_DIR / "layout.php").read_text(encoding="utf-8")
    head_section = layout_html.split("</head>")[0]
    assert "$extra_css" in head_section, "layout.php must render $extra_css stylesheets inside <head>"

    controller_php = (ROOT / "app" / "controllers" / "PhysicsController.php").read_text(encoding="utf-8")
    for css_name in ("home_atlas.css", "lab_tools.css", "equation_explainer.css", "topic_constellation.css", "universe_graph.css", "subtopic_editorial.css", "equations_ledger.css", "simulations_observatory.css", "workbench_theme.css", "analytical_workbenches.css", "constants_reference.css", "symbols_lexicon.css"):
        assert css_name in controller_php, f"PhysicsController.php must wire '{css_name}' via extra_css"
        assert f"'/css/{css_name}'" not in controller_php, (
            f"PhysicsController.php must pass bare filename '{css_name}' (not '/css/{css_name}') to extra_css"
        )

    assert "topic_constellation.js" in controller_php, (
        "PhysicsController::isHubCacheStale() must check topic_constellation.js mtime"
    )
    assert "subtopic_glossary.js" in controller_php, (
        "PhysicsController::isCacheStale() must check subtopic_glossary.js mtime"
    )

    # Lock ALL public physics templates (outside admin/) against inline <style> blocks
    inline_style_tag_violations = []
    for view_path in sorted(VIEWS_DIR.rglob("*.php")):
        if "admin" in view_path.relative_to(VIEWS_DIR).parts:
            continue
        html_outside_php = re.sub(r"<\?(?:php|=).*?\?>", "", view_path.read_text(encoding="utf-8"), flags=re.DOTALL)
        if re.search(r"<style\b", html_outside_php, re.IGNORECASE):
            inline_style_tag_violations.append(str(view_path.relative_to(ROOT)))
    assert not inline_style_tag_violations, (
        f"Public physics views must use external stylesheets without inline <style> blocks: {inline_style_tag_violations}"
    )

    # Lock Equation Explainer and all 5 standalone analytical workbenches against inline presentation style="..." sprawl
    for zero_inline_view in (
        "equation_explainer.php",
        "legendre_transformer.php",
        "notation_toggle.php",
        "noethers_vault.php",
        "correspondence_workspace.php",
        "anthropic_tuner.php",
    ):
        view_src = (VIEWS_DIR / zero_inline_view).read_text(encoding="utf-8")
        non_var_inline_styles = [
            m.group(1)
            for m in re.finditer(r'\bstyle\s*=\s*"([^"]*)"', view_src)
            if not re.fullmatch(r"\s*--[a-z0-9-]+:\s*[^;]+;?\s*", m.group(1), re.IGNORECASE)
        ]
        assert not non_var_inline_styles, (
            f"{zero_inline_view} must not contain presentation inline style= attributes (found {non_var_inline_styles})"
        )


def test_inline_executable_scripts_have_csp_nonce():
    """Ensure every executable inline <script> in physics views carries a CSP nonce attribute."""
    script_tag_re = re.compile(r"<script\b([^>]*)>", re.IGNORECASE)
    violations = []

    for view_path in sorted(VIEWS_DIR.rglob("*.php")):
        content = view_path.read_text(encoding="utf-8")
        for match in script_tag_re.finditer(content):
            attrs = match.group(1)
            # External scripts with src=... are allowed via 'self' (though nonced too)
            if re.search(r"\bsrc\s*=", attrs, re.IGNORECASE):
                continue
            # Non-executable JSON data islands do not execute under CSP script-src
            if re.search(r'\btype\s*=\s*["\']application/(?:ld\+)?json["\']', attrs, re.IGNORECASE):
                continue
            if not re.search(r"\bnonce\s*=", attrs, re.IGNORECASE):
                line_no = content[: match.start()].count("\n") + 1
                violations.append(f"{view_path.relative_to(ROOT)}:{line_no} -> <script{attrs}>")

    assert not violations, (
        "Executable inline <script> tags without nonce are blocked by SecurityHeadersMiddleware CSP:\n"
        + "\n".join(violations)
    )


def test_all_first_party_js_passes_node_syntax_check():
    """P1-27: Verify every first-party JS file under public/js/ parses cleanly under node --check."""
    import shutil
    import subprocess

    node_bin = shutil.which("node")
    if not node_bin:
        return

    js_dir = ROOT / "public" / "js"
    js_files = [
        p for p in sorted(js_dir.rglob("*.js"))
        if "lib" not in p.relative_to(js_dir).parts and "dist" not in p.relative_to(js_dir).parts
    ]
    assert len(js_files) >= 15, f"Expected >= 15 first-party JS files, found {len(js_files)}"

    failures = []
    for js_path in js_files:
        res = subprocess.run([node_bin, "--check", str(js_path)], capture_output=True, text=True)
        if res.returncode != 0:
            failures.append(f"{js_path.relative_to(ROOT)}: {res.stderr.strip()}")

    assert not failures, "First-party JS syntax errors detected:\n" + "\n".join(failures)


def test_zero_inline_js_event_handlers_in_views_and_js():
    """P1-19: Enforce zero CSP-blocked inline on(click|focus|blur|mouseover|mouseout)= handlers."""
    inline_ev_re = re.compile(r"\bon(?:click|focus|blur|mouseover|mouseout)\s*=\s*[\"']", re.IGNORECASE)
    violations = []

    for view_path in sorted(VIEWS_DIR.rglob("*.php")):
        content = view_path.read_text(encoding="utf-8")
        for m in inline_ev_re.finditer(content):
            line_no = content[: m.start()].count("\n") + 1
            violations.append(f"{view_path.relative_to(ROOT)}:{line_no}")

    js_dir = ROOT / "public" / "js"
    for js_path in sorted(js_dir.rglob("*.js")):
        if "lib" in js_path.relative_to(js_dir).parts or "dist" in js_path.relative_to(js_dir).parts:
            continue
        content = js_path.read_text(encoding="utf-8")
        for m in inline_ev_re.finditer(content):
            line_no = content[: m.start()].count("\n") + 1
            violations.append(f"{js_path.relative_to(ROOT)}:{line_no}")

    assert not violations, "CSP-blocked inline JS event handlers found:\n" + "\n".join(violations)


def test_all_17_simulations_have_presets_and_zero_runtime_style_tags():
    """Track 5: Ensure all 17 simulation JS modules expose >= 3 physical presets and zero createElement('style') injections."""
    sims_dir = ROOT / "public" / "js" / "simulations"
    sim_files = sorted(sims_dir.glob("*.js"))
    assert len(sim_files) >= 17, f"Expected >= 17 simulation JS files, found {len(sim_files)}"

    missing_presets = []
    runtime_style_injections = []

    for sim_path in sim_files:
        src = sim_path.read_text(encoding="utf-8")
        if re.search(r"createElement\(\s*['\"]style['\"]\s*\)", src):
            runtime_style_injections.append(str(sim_path.relative_to(ROOT)))
        preset_hits = re.findall(r"(?:data-preset=|preset-[a-z0-9_-]+|[a-z]+-preset(?:-btn)?)", src, re.IGNORECASE)
        if len(preset_hits) < 3:
            missing_presets.append(f"{sim_path.name} ({len(preset_hits)} preset hooks)")

    assert not runtime_style_injections, (
        f"Simulation JS modules must use simulations_observatory.css instead of createElement('style'): {runtime_style_injections}"
    )
    assert not missing_presets, f"All 17 simulations must expose >= 3 curated preset hooks: {missing_presets}"

