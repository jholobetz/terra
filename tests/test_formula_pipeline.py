#!/usr/bin/env python3
"""
🧪 Pytest Suite for Terra Unified Formula Ingestion Pipeline (Roadmap §3.2)
Tests all 5 stages, collision guards, CAS proofs, DAG reciprocal wiring,
hash registry synchronization, and rollback safety.
"""

import os
import sys
import json
import pytest
import tempfile
import shutil

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from lib.pipeline.formula_pipeline import (
    FormulaIngestionPipeline,
    slugify,
    get_shard_hex,
    normalize_latex_key,
    sanitize_prose_text
)


def test_slugify_and_hex():
    assert slugify("Position-Space Green Function") == "position-space-green-function"
    assert slugify("Maxwell's Equations in Vacuum") == "maxwells-equations-in-vacuum"
    assert len(get_shard_hex("position-space-green-function")) == 2


def test_normalize_latex_key():
    k1 = normalize_latex_key(r"E = \frac{1}{2} m v^2")
    k2 = normalize_latex_key(r"E=\frac{1}{2}mv^2")
    k3 = normalize_latex_key(r"E = \frac{1}{2} v^2 m")
    assert k1 == k2 == k3 == "e=/21mv^2"
    assert "frac" not in k1
    assert "/2" in k1


def test_sanitize_prose_text():
    dirty = r"The field is\$\frac{1}{2} and \(x = 5\) with \x08ar{x}."
    cleaned = sanitize_prose_text(dirty)
    assert r"is \frac" in cleaned
    assert "$x = 5$" in cleaned
    assert r"\bar{x}" in cleaned
    assert "\x08" not in cleaned


def test_stage1_validation_and_collision_guard():
    pipeline = FormulaIngestionPipeline(sync_db=False, rebuild_graph=False)

    # Missing equation raises ValueError
    with pytest.raises(ValueError, match="missing required 'equation'"):
        pipeline.stage1_validate_and_prepare({"title": "Test"})

    # HTML tags in equation are stripped
    payload = {
        "title": "Unique New Particle Kinetic Energy",
        "equation": "<b>E</b> = \\frac{1}{2} m v^2",
        "conceptual_definition": "Kinetic energy \\(E\\)."
    }
    prep = pipeline.stage1_validate_and_prepare(payload)
    assert "\\mathbf{E}" in prep["equation"]
    assert "<b>" not in prep["equation"]
    assert "$E$" in prep["conceptual_definition"]
    assert prep["id"] == "unique-new-particle-kinetic-energy"
    assert isinstance(prep["semantic_variables"], dict)


def test_stage1_collision_guard_disambiguation():
    pipeline = FormulaIngestionPipeline(sync_db=False, rebuild_graph=False)

    # Identical equation to existing formula preserves ID
    prep_same = pipeline.stage1_validate_and_prepare({
        "id": "light-cone-boundary-d970bdae",
        "title": "Light Cone Boundary",
        "equation": "ds^2 = 0 \\iff -c^2 dt^2 + d\\mathbf{x}^2 = 0"
    })
    assert prep_same["id"] == "light-cone-boundary-d970bdae"

    # Differing equation to existing formula gets disambiguated with hash suffix
    prep_diff = pipeline.stage1_validate_and_prepare({
        "id": "light-cone-boundary-d970bdae",
        "title": "Light Cone Boundary",
        "equation": "ds^2 = c^2 dt^2 - dx^2 - dy^2 - dz^2"
    })
    assert prep_diff["id"].startswith("light-cone-boundary-d970bdae-")
    assert prep_diff["id"] != "light-cone-boundary-d970bdae"


def test_stage2_lineage_resolution_and_reciprocal_wiring():
    pipeline = FormulaIngestionPipeline(sync_db=False, rebuild_graph=False)

    payload = {
        "id": "test-relativistic-momentum-xyz",
        "title": "Relativistic Momentum Component",
        "equation": r"p = \gamma m v",
        "conceptual_definition": "Relativistic momentum with Lorentz gamma factor."
    }
    prep = pipeline.stage1_validate_and_prepare(payload)
    wired, parent_update = pipeline.stage2_wire_bidirectional_dag(prep)

    assert wired["parent_formula_id"] != ""
    assert wired["derivation_type"] != ""
    if parent_update:
        p_path, p_data = parent_update
        p_id = wired["parent_formula_id"]
        assert p_id in p_data
        assert "test-relativistic-momentum-xyz" in p_data[p_id]["subcomponents"]


def test_stage3_cas_invariance_prover():
    pipeline = FormulaIngestionPipeline(sync_db=False, rebuild_graph=False)

    # Homogeneous equation
    homo_data = {
        "id": "test-kinetic-energy",
        "title": "Test Kinetic Energy",
        "equation": "E = \\frac{1}{2} m v^2"
    }
    prep = pipeline.stage1_validate_and_prepare(homo_data)
    proven = pipeline.stage3_verify_cas_invariance(prep)
    assert proven["cas_validation"]["status"] == "HOMOGENEOUS"
    assert proven["cas_validation"]["is_homogeneous"] is True

    # Inhomogeneous equation
    inhomo_data = {
        "id": "test-mismatch-energy",
        "title": "Test Mismatch Energy",
        "equation": "E = m v^3"
    }
    prep2 = pipeline.stage1_validate_and_prepare(inhomo_data)
    proven2 = pipeline.stage3_verify_cas_invariance(prep2)
    assert proven2["cas_validation"]["status"] == "INHOMOGENEOUS"
    assert proven2["cas_validation"]["is_homogeneous"] is False


def test_dry_run_ingest():
    pipeline = FormulaIngestionPipeline(sync_db=False, rebuild_graph=False)
    test_formula = {
        "title": "Harmonic Oscillator Restoring Force",
        "equation": "F = -k x",
        "conceptual_definition": "Hooke's law describing linear restorative force.",
        "interpretation": "Displacement induces proportional restoring force.",
        "symmetry_origin": "Spatial translation invariance around potential minimum.",
        "limits_and_boundary": "Valid in small oscillation linear regime."
    }
    res = pipeline.ingest(test_formula, dry_run=True)
    assert res["success"] is True
    assert res["dry_run"] is True
    assert res["formula_id"] == "harmonic-oscillator-restoring-force"
    assert "shard_file" in res
    assert "cas_validation" in res
    assert res["cas_validation"]["status"] == "HOMOGENEOUS"


def test_isolated_sandbox_stage4_dual_layer_sync_and_rollback():
    """Tests Stage 4 dual layer sync and rollback using an isolated temporary workspace."""
    with tempfile.TemporaryDirectory() as tmpdir:
        # Create minimal mock project hierarchy
        formulas_dir = os.path.join(tmpdir, "app", "config", "content", "formulas")
        os.makedirs(formulas_dir, exist_ok=True)
        reg_path = os.path.join(tmpdir, "app", "config", "formulas_hash_registry.json")
        with open(reg_path, "w") as f:
            json.dump({}, f)
        latex_idx_path = os.path.join(tmpdir, "app", "config", "formulas_latex_index.json")
        with open(latex_idx_path, "w") as f:
            json.dump({}, f)

        pipeline = FormulaIngestionPipeline(project_root=tmpdir, sync_db=False, rebuild_graph=False)

        test_data = {
            "title": "Mock Gravitational Force",
            "equation": "F = G m_1 m_2 / r^2",
            "conceptual_definition": "Newton's law of universal gravitation."
        }
        res = pipeline.ingest(test_data)
        assert res["success"] is True
        assert res["hash_registry_updated"] is True

        # Verify shard was written and hash registry updated
        shard_path = res["shard_path"]
        assert os.path.exists(shard_path)
        with open(reg_path, "r") as f:
            reg = json.load(f)
        rel_shard = os.path.relpath(shard_path, tmpdir)
        assert rel_shard in reg

        # Verify rollback on simulated failure
        class FailingPipeline(FormulaIngestionPipeline):
            def _sync_database_formula(self, formula_data):
                raise RuntimeError("Simulated Database Crash")

        failing_pipe = FailingPipeline(project_root=tmpdir, sync_db=True, rebuild_graph=False)
        fail_data = {
            "title": "Failing Formula",
            "equation": "x = y"
        }
        with pytest.raises(RuntimeError, match="rolled back"):
            failing_pipe.ingest(fail_data)


def test_sanitize_prose_preserves_bar_and_star():
    """Verify P0-4: sanitize_prose_text does not corrupt valid \\bar{x} or \\star{x}."""
    assert sanitize_prose_text(r"The mean $\bar{x}$ and dual $\star{F}$") == r"The mean $\bar{x}$ and dual $\star{F}$"
    assert sanitize_prose_text("Corrupt \x08ar{x}") == r"Corrupt \bar{x}"


def test_pipeline_fails_fast_on_corrupt_hash_registry():
    """Verify P0-6: corrupt formulas_hash_registry.json must raise instead of wiping all hashes."""
    with tempfile.TemporaryDirectory() as tmpdir:
        os.makedirs(os.path.join(tmpdir, "app", "config", "content", "formulas"), exist_ok=True)
        reg_path = os.path.join(tmpdir, "app", "config", "formulas_hash_registry.json")
        latex_idx_path = os.path.join(tmpdir, "app", "config", "formulas_latex_index.json")
        with open(reg_path, "w") as f:
            f.write("{corrupt json")
        with open(latex_idx_path, "w") as f:
            json.dump({}, f)

        pipeline = FormulaIngestionPipeline(project_root=tmpdir, sync_db=False, rebuild_graph=False)
        with pytest.raises(RuntimeError, match="rolled back"):
            pipeline.ingest({"title": "Test", "equation": "a = b"})
        # Original corrupt file must NOT be silently overwritten with a 1-entry dict
        with open(reg_path, "r") as f:
            assert f.read() == "{corrupt json"


def test_stage_b_schema_compliance_fixlatex_and_cost_governance():
    """Stage B regression: pipeline schema compliance, lineage_resolver syntax/enums, fixlatex CLI safety, and cost ceiling."""
    import subprocess
    from jsonschema import Draft7Validator

    # 1. FormulaIngestionPipeline preserves mandatory formula.schema.json fields & normalizes LIMIT_CASE
    schema_path = os.path.join(PROJECT_ROOT, "app", "config", "formula.schema.json")
    with open(schema_path, "r", encoding="utf-8") as f:
        schema = json.load(f)
    validator = Draft7Validator(schema)

    pipeline = FormulaIngestionPipeline(sync_db=False, rebuild_graph=False)
    res = pipeline.ingest(
        {
            "title": "Hookean Linear Elastic Restoring Force",
            "category": "classical-mechanics",
            "equation": "F = -k x",
            "conceptual_definition": "Hooke's law relating linear restoring force $F$ to spring constant $k$ and displacement $x$.",
            "intuitive_summary": "Pulling or compressing a linear spring produces an opposing force proportional to displacement.",
            "interpretation": "Within the elastic limit, $F = -kx$ governs harmonic oscillations around equilibrium.",
            "symmetry_origin": "Arises from quadratic expansion of a smooth potential well around a stable minimum.",
            "limits_and_boundary": "Breaks down beyond the material yield threshold where anharmonic terms dominate.",
            "derivation_type": "LIMIT_CASE",
            "semantic_variables": {"F": {"name": "Restoring Force", "type": "variable"}},
        },
        dry_run=True,
    )
    formula_entry = {k: v for k, v in res["formula"].items() if k != "id"}
    if formula_entry.get("cas_validation"):
        # Trim transient CAS keys not in strict shard schema if needed, or validate directly
        formula_entry["cas_validation"] = {
            k: v for k, v in formula_entry["cas_validation"].items()
            if k in schema["additionalProperties"]["properties"]["cas_validation"]["properties"]
        }
    schema_errors = list(validator.iter_errors({"hookean-linear-elastic-restoring-force": formula_entry}))
    assert schema_errors == [], f"Schema validation errors: {[e.message for e in schema_errors]}"
    assert formula_entry["category"] == "classical-mechanics"
    assert formula_entry["record_type"] == "equation"
    assert formula_entry["derivation_type"] == "LIMITING_CASE"
    assert len(formula_entry["description"]) >= 20

    # 2. lineage_resolver imports cleanly (no SyntaxError) and emits LIMITING_CASE
    from scripts.maintenance.lineage_resolver import discover_lineage
    lin = discover_lineage("Classical Limit Approximation", "E = p^2 / (2m)", formulas_db=({}, {}, {}))
    assert lin["derivation_type"] == "LIMITING_CASE"

    # 3. fix_equation_by_url.php: trailing --dry-run, URL ?id=...&latex=... protection, m_e math masking, and exit 1 on missing ID
    fix_script = os.path.join(PROJECT_ROOT, "scripts", "fix_equation_by_url.php")
    p_dry = subprocess.run(
        ["php", fix_script, "http://localhost:8000/physics/equation-explainer?id=schrodinger-equation&latex=x%3D1", "--dry-run", "--json"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
    )
    assert p_dry.returncode == 0, p_dry.stderr
    dry_json = json.loads(p_dry.stdout)
    assert dry_json["dry_run"] is True
    assert dry_json["clean_equation"] != "x=1", "URL ?latex=... query param must not clobber canonical shard equation!"

    p_miss = subprocess.run(
        ["php", fix_script, "nonexistent-formula-id-999999", "--dry-run", "--json"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
    )
    assert p_miss.returncode == 1, "fix_equation_by_url.php must exit 1 on unresolved/missing formula ID"

    # 4. generate_gemini_formula.py rejects --max-cost-dollars <= 0.0 pre-dispatch
    gen_script = os.path.join(PROJECT_ROOT, "scripts", "maintenance", "generate_gemini_formula.py")
    p_cost = subprocess.run(
        [sys.executable, gen_script, "--latex", "F = m a", "--allow-external-api", "--max-cost-dollars", "0.0", "--dry-run"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
    )
    assert p_cost.returncode == 1
    assert "must be > 0.0" in p_cost.stdout

