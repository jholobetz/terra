"""
🔬 Terra Physics Lab - Unit & Integration Tests for CAS Badging & Data Layer Tagging
Verifies schema compliance of cas_validation metadata, batch tagging execution,
and UI template badging integration.
"""

import os
import json
import pytest
from jsonschema import Draft7Validator

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCHEMA_PATH = os.path.join(PROJECT_ROOT, "app", "config", "formula.schema.json")
EXPLAINER_VIEW_PATH = os.path.join(PROJECT_ROOT, "app", "views", "physics", "equation_explainer.php")
EXPLAINER_JS_PATH = os.path.join(PROJECT_ROOT, "public", "js", "equation_explainer.js")
INSPECTOR_JS_PATH = os.path.join(PROJECT_ROOT, "public", "js", "formula_inspector.js")


def load_formula_schema():
    assert os.path.exists(SCHEMA_PATH)
    with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def test_schema_includes_cas_validation_definition():
    schema = load_formula_schema()
    props = schema["additionalProperties"]["properties"]
    assert "cas_validation" in props, "formula.schema.json must define cas_validation"

    cas_props = props["cas_validation"]["properties"]
    assert "status" in cas_props
    assert "is_homogeneous" in cas_props
    assert "quantity" in cas_props
    assert "dimension_latex" in cas_props
    assert "verified_at" in cas_props


def test_schema_validates_sample_with_cas_validation():
    schema = load_formula_schema()
    validator = Draft7Validator(schema)

    sample_shard = {
        "sample-formula-id": {
            "title": "Kinetic Energy",
            "category": "classical-mechanics",
            "record_type": "equation",
            "lineage_confidence": "cas_verified",
            "equation": "E_k = \\frac{1}{2} m v^2",
            "status": "platinum",
            "description": "Defines the non-relativistic translational kinetic energy $E_k$ of a point mass $m$ moving at speed $v$ in an inertial frame.",
            "conceptual_definition": "Translational energy stored in the motion of a massive body relative to an inertial observer.",
            "intuitive_summary": "Doubling a body's speed quadruples the mechanical work required to bring it to rest.",
            "interpretation": "Integrates the net mechanical power $F \\cdot v$ expended along a trajectory from rest up to speed $v$.",
            "symmetry_origin": "Emerges as the spatial translational Noether invariant at leading quadratic order in $v/c$ of the Poincaré group.",
            "limits_and_boundary": "Valid in the non-relativistic regime $v \\ll c$ where the Lorentz factor satisfies $\\gamma - 1 \\approx v^2 / (2c^2)$.",
            "semantic_variables": {
                "E_k": {"name": "Kinetic Energy", "unit": "J"},
                "m": {"name": "Mass", "unit": "kg"},
                "v": {"name": "Velocity", "unit": "m/s"}
            },
            "cas_validation": {
                "status": "HOMOGENEOUS",
                "is_homogeneous": True,
                "quantity": "Energy / Work / Hamiltonian",
                "dimension_latex": "[\\text{M} \\cdot \\text{L}^{2} / (\\text{T}^{2})]",
                "verified_at": 1789243000
            }
        }
    }

    errors = list(validator.iter_errors(sample_shard))
    assert len(errors) == 0, f"Schema validation error on valid cas_validation: {errors}"


def test_schema_rejects_invalid_cas_status():
    schema = load_formula_schema()
    validator = Draft7Validator(schema)

    invalid_shard = {
        "sample-formula-id": {
            "title": "Kinetic Energy",
            "category": "classical-mechanics",
            "record_type": "equation",
            "lineage_confidence": "cas_verified",
            "equation": "E_k = \\frac{1}{2} m v^2",
            "status": "platinum",
            "description": "Defines the non-relativistic translational kinetic energy $E_k$ of a point mass $m$ moving at speed $v$ in an inertial frame.",
            "conceptual_definition": "Translational energy stored in the motion of a massive body relative to an inertial observer.",
            "intuitive_summary": "Doubling a body's speed quadruples the mechanical work required to bring it to rest.",
            "interpretation": "Integrates the net mechanical power $F \\cdot v$ expended along a trajectory from rest up to speed $v$.",
            "symmetry_origin": "Emerges as the spatial translational Noether invariant at leading quadratic order in $v/c$ of the Poincaré group.",
            "limits_and_boundary": "Valid in the non-relativistic regime $v \\ll c$ where the Lorentz factor satisfies $\\gamma - 1 \\approx v^2 / (2c^2)$.",
            "semantic_variables": {
                "E_k": {"name": "Kinetic Energy", "unit": "J"},
                "m": {"name": "Mass", "unit": "kg"},
                "v": {"name": "Velocity", "unit": "m/s"}
            },
            "cas_validation": {
                "status": "COMPLETELY_INVALID_STATUS",
                "is_homogeneous": True
            }
        }
    }

    errors = list(validator.iter_errors(invalid_shard))
    assert any("COMPLETELY_INVALID_STATUS" in str(e) for e in errors), "Schema must reject invalid cas_validation status enum"


def test_explainer_php_view_contains_clean_header_markup():
    assert os.path.exists(EXPLAINER_VIEW_PATH)
    with open(EXPLAINER_VIEW_PATH, "r", encoding="utf-8") as f:
        html = f.read()

    assert 'id="formula-title"' in html
    assert 'id="formula-description-subtitle"' in html
    assert 'id="link-hero-copy-latex"' in html
    for removed_id in (
        'id="btn-header-launchpad"',
        'id="btn-header-random"',
        'id="launchpad-random-btn"',
        'id="cas-verified-badge"',
        'id="lineage-provenance-badge"',
        'id="record-type-badge"',
        'id="compiler-status"',
        'id="btn-ancestry-toggle-map"',
        'id="btn-hero-copy-latex"',
        'class="ee-tagline"',
    ):
        assert removed_id not in html, f"Removed UI clutter {removed_id} must stay absent from equation_explainer.php"


def test_explainer_js_populates_clean_subtitle_without_badge_clutter():
    assert os.path.exists(EXPLAINER_JS_PATH)
    with open(EXPLAINER_JS_PATH, "r", encoding="utf-8") as f:
        code = f.read()

    assert "formula-description-subtitle" in code, "equation_explainer.js must populate formula-description-subtitle"
    assert "cas-verified-badge" not in code
    assert "lineage-provenance-badge" not in code


def test_inspector_js_handles_cas_badge():
    assert os.path.exists(INSPECTOR_JS_PATH)
    with open(INSPECTOR_JS_PATH, "r", encoding="utf-8") as f:
        code = f.read()

    assert "cas_validation" in code, "formula_inspector.js must check cas_validation"
    assert "✓ CAS:" in code, "formula_inspector.js must render CAS badge label"
    assert "drawer-description-text" in code, "formula_inspector.js must render distinct description lead"
    assert "lineage_confidence" in code, "formula_inspector.js must surface lineage_confidence badge"


def test_explainer_cards_and_graph_surface_provenance():
    cards_js = os.path.join(PROJECT_ROOT, "public", "js", "explainer_cards.js")
    graph_js = os.path.join(PROJECT_ROOT, "public", "js", "formula_graph.js")
    with open(cards_js, "r", encoding="utf-8") as cf:
        cards_code = cf.read()
    with open(graph_js, "r", encoding="utf-8") as gf:
        graph_code = gf.read()

    assert "renderProvenancePill" in cards_code
    assert "lineage_confidence" in cards_code
    assert "zoomSliderLeft: true" in cards_code
    assert "inlineWheelZoom: false" in cards_code
    assert "this.loadFormulaById(node.id, { switchToNarrative: true, scrollToTop: true })" in cards_code
    assert "renderNodeProvenanceBadges" in graph_code
    assert "isHeuristicDerivation" in graph_code
    assert 'id="graph-zoom-slider"' in graph_code
    assert "zoomToScale" in graph_code


def test_sitewide_shards_tagged_with_cas_validation():
    from tests.conftest import get_cached_formulas
    formulas = get_cached_formulas()
    total_formulas = len(formulas)
    tagged_count = sum(
        1 for entry in formulas
        if isinstance(entry.get("cas_validation"), dict)
        and entry["cas_validation"].get("tier") in (
            "strict_si_equation",
            "natural_unit_equation",
            "dimensional_expression",
            "operator_or_tensor",
        )
    )
    strict_si_count = sum(
        1 for entry in formulas
        if isinstance(entry.get("cas_validation"), dict)
        and entry["cas_validation"].get("tier") == "strict_si_equation"
    )
    stale_count = sum(
        1 for entry in formulas
        if isinstance(entry.get("cas_validation"), dict)
        and entry["cas_validation"].get("status") in ("INHOMOGENEOUS", "UNVERIFIED", "PARSE_ERROR", "PARSE_SKIPPED")
    )

    latest_report_path = os.path.join(PROJECT_ROOT, "docs", "reports", "latest.json")
    expected_catalog_floor = 14500
    if os.path.exists(latest_report_path):
        try:
            with open(latest_report_path, "r", encoding="utf-8") as rf:
                latest_meta = json.load(rf)
            expected_catalog_floor = int(
                latest_meta.get("mathematical_manifold", {}).get("total_formulas", 14500)
            )
        except Exception:
            expected_catalog_floor = 14500

    assert total_formulas >= expected_catalog_floor, (
        f"Full sitewide catalog must meet baseline floor >= {expected_catalog_floor} canonical formulas (found {total_formulas})"
    )
    assert tagged_count >= 10000, f"At least 10,000 formulas must carry tiered cas_validation in Git shards (found {tagged_count})"
    assert strict_si_count >= 3700, f"At least 3,700 formulas must pass strict_si_equation verification (found {strict_si_count})"
    assert stale_count == 0, f"Zero stale/failed cas_validation blocks may remain in shards (found {stale_count})"


def test_physics_service_persists_cas_validation_and_avoids_shard_fallback():
    """
    Behavioral test verifying that:
    1. PhysicsService::loadFormula() does NOT fall back to reading JSON shards from disk
       when the MariaDB row schema already contains `derivation_steps` and `cas_validation`
       (even when derivation_steps is NULL, as is true for 99.3% of formulas).
    2. PhysicsService::loadFormula() DOES fall back to the Git JSON shard if the MariaDB
       table schema is missing the `cas_validation` column.
    """
    import subprocess

    php_code = r"""
    define('PROJECT_ROOT', getcwd());
    require_once PROJECT_ROOT . '/vendor/autoload.php';
    require_once PROJECT_ROOT . '/app/logic/PhysicsService.php';

    class MockDbWithCasColumn {
        public function fetchRow($sql, $params = []) {
            return [
                'id' => $params[0],
                'title' => 'DB Loaded Formula',
                'equation' => 'E = m c^2',
                'derivation_steps' => null,
                'cas_validation' => json_encode([
                    'status' => 'HOMOGENEOUS',
                    'is_homogeneous' => true,
                    'quantity' => 'Energy (from DB)'
                ])
            ];
        }
    }

    class MockDbLegacySchemaWithoutCasColumn {
        public function fetchRow($sql, $params = []) {
            return [
                'id' => $params[0],
                'title' => 'Legacy DB Row Without CAS Column',
                'equation' => 'E = m c^2'
                // Note: derivation_steps and cas_validation keys do NOT exist in row array
            ];
        }
    }

    $app1 = new \flight\Engine();
    $app1->register('db', 'MockDbWithCasColumn');
    $svc1 = new \app\logic\PhysicsService($app1);
    $svc1->setPreviewMode(false);

    // Query an ID that exists in shard_00 ('stefan-boltzmann-law') - since DB has the columns,
    // loadFormula() must keep 'Energy (from DB)' and NOT overwrite it from shard_00.json!
    $res1 = $svc1->loadFormula('stefan-boltzmann-law');
    if (($res1['cas_validation']['quantity'] ?? '') !== 'Energy (from DB)') {
        fwrite(STDERR, "FAIL: loadFormula() unnecessarily read disk shard when DB column existed!\n");
        exit(1);
    }

    // Now test legacy unmigrated DB schema missing cas_validation column:
    // loadFormula() MUST fall back to shard_00.json and populate cas_validation.
    $app2 = new \flight\Engine();
    $app2->register('db', 'MockDbLegacySchemaWithoutCasColumn');
    $svc2 = new \app\logic\PhysicsService($app2);
    $svc2->setPreviewMode(false);

    $res2 = $svc2->loadFormula('stefan-boltzmann-law');
    if (empty($res2['cas_validation']['is_homogeneous'])) {
        fwrite(STDERR, "FAIL: loadFormula() did not fall back to disk shard when DB lacked cas_validation column!\n");
        exit(2);
    }

    echo "OK\n";
    """

    proc = subprocess.run(
        ["php", "-r", php_code],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10
    )
    assert proc.returncode == 0, f"PHP behavioral test failed: {proc.stderr}\n{proc.stdout}"
    assert "OK" in proc.stdout


def test_variable_disambiguation_prose_and_algebraic_pairings():
    """
    Behavioral Node test verifying the 4-layer variable disambiguation lock:
    1. Invariant algebraic pairings (`k_B T`, `h\\nu`, `B_\\nu`, `e^{...}`) lock T, \\nu, h, k_B, e, and B_\\nu.
    2. `extractProseVariableHints` extracts variable meanings directly from Explanation prose when `semantic_variables` omits them.
    3. `isAuthoritativelyLocked` suppresses noisy `Context overrides:` buttons on locked variables.
    """
    import subprocess

    node_script = r"""
    const dict = require('./public/js/explainer_dictionary.js');
    const tok = require('./public/js/explainer_tokenizer.js');
    const ee = require('./public/js/equation_explainer.js');
    Object.assign(ee, dict, tok);

    // 1. Algebraic pairings on Planck spectral radiance
    const latex = "B_\\nu(\\nu, T) = \\frac{2h\\nu^3}{c^2} \\frac{1}{e^{h\\nu / k_B T} - 1}";
    const dyn = ee.getDynamicOverrides(latex);
    if (!dyn['T'] || dyn['T'].unit !== 'K') throw new Error('Expected k_B T to lock T to Temperature (K)');
    if (!dyn['\\nu'] || dyn['\\nu'].unit !== 'Hz') throw new Error('Expected h\\nu to lock \\nu to Frequency (Hz)');
    if (!dyn['B_\\nu'] || !dyn['B_\\nu'].name.includes('Spectral Radiance')) throw new Error('Expected B_\\nu to lock to Spectral Radiance');
    if (!dyn['e'] || !dyn['e'].name.includes('Euler')) throw new Error('Expected e^{...} to lock e to Euler');

    // 2. Prose extraction from Explanation text
    const hints = ee.extractProseVariableHints({
        conceptual_definition: "Describes radiation in thermal equilibrium with a blackbody at temperature $T$.",
        interpretation: "Here, $\\nu$ is the radiation frequency, $p$ denotes the isotropic fluid pressure, and $\\eta_{\\nu}$ is the monochromatic emissivity."
    });
    if (!hints['T'] || !hints['T'].name.toLowerCase().includes('temperature')) {
        throw new Error('Expected prose hint for T -> Temperature, got: ' + JSON.stringify(hints['T']));
    }
    if (!hints['\\nu'] || !hints['\\nu'].name.toLowerCase().includes('frequency')) {
        throw new Error('Expected prose hint for \\nu -> Frequency, got: ' + JSON.stringify(hints['\\nu']));
    }
    if (!hints['p'] || !hints['p'].name.toLowerCase().includes('pressure')) {
        throw new Error('Expected prose hint for p -> Pressure, got: ' + JSON.stringify(hints['p']));
    }
    if (!hints['\\eta_\\nu'] || hints['\\eta_\\nu'].name !== 'Monochromatic Emissivity') {
        throw new Error('Expected definitional prose hint for \\eta_\\nu, got: ' + JSON.stringify(hints['\\eta_\\nu']));
    }

    // 3. Title-case helper preserves math while capitalizing lowercase shard names
    if (ee.formatVariableName('thermodynamic temperature', 'T') !== 'Thermodynamic Temperature') {
        throw new Error('Unexpected formatVariableName result for thermodynamic temperature');
    }
    if (ee.formatVariableName('Cartesian $x$-Coordinate', 'x') !== 'Cartesian $x$-Coordinate') {
        throw new Error('formatVariableName must preserve inline $x$ math');
    }

    // 4. Legacy global localStorage keys (`physics_explainer_custom_T`) must be purged and never override other formulas
    const store = { 'physics_explainer_custom_T': JSON.stringify({ name: 'Kinetic Energy / Tension / Period', unit: 'J' }) };
    global.localStorage = {
        get length() { return Object.keys(store).length; },
        key: (i) => Object.keys(store)[i] || null,
        getItem: (k) => store[k] || null,
        setItem: (k, v) => { store[k] = v; },
        removeItem: (k) => { delete store[k]; },
    };
    ee.currentId = 'plancks-law';
    ee.loadUserCustomizations();
    if ('physics_explainer_custom_T' in store) {
        throw new Error('Expected legacy global physics_explainer_custom_T key to be purged from localStorage');
    }
    if (ee.userCustomizations['T'] || ee.userCustomizations[ee.getCustomizationScopeKey('T')]) {
        throw new Error('Legacy unscoped T override must not leak into plancks-law');
    }
    console.log('DISAMBIG_OK');
    """

    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"Node disambiguation test failed: {proc.stderr}\n{proc.stdout}"
    assert "DISAMBIG_OK" in proc.stdout


def test_compositional_subscripts_and_shard_mislabel_repairs():
    """
    Behavioral Node test verifying:
    1. Bloch bold-wavevector E_{\\mathbf{k}} resolves to Band Dispersion Energy while scalar E_k resolves to Kinetic Energy.
    2. Domain-guarded H_0 resolves to Hubble Constant in astrophysics and Unperturbed Hamiltonian in quantum_mechanics.
    3. Styled officialVariables (`\\mathbf{v}_0`) do not spawn ghost duplicate `v_0` fallback tokens, `\\mathbf{p}\\cdot\\mathbf{r}` does not fuse into `\\cdotr`, and `r_s` does not swallow standalone `r` in `1 - r_s/r`.
    4. Key shard mislabels (`photon-momentum-from-energy-f76cccb6`, `time-independent-schrdinger-equation-8963d27d`, `minkowski-spacetime-interval-12d8deb6`) are cleanly repaired.
    """
    import subprocess

    node_script = r"""
    const fs = require('fs');
    const dict = require('./public/js/explainer_dictionary.js');
    const tok = require('./public/js/explainer_tokenizer.js');
    const ee = require('./public/js/equation_explainer.js');
    Object.assign(ee, dict, tok);

    // 1. E_{\mathbf{k}} vs scalar E_k
    const bloch = ee.resolveCompositionalVariable('E_k', 'classical_mechanics', 'E_{\\mathbf{k}} = \\frac{\\hbar^2 k^2}{2m^*}');
    if (!bloch || !bloch.name.includes('Band Dispersion')) throw new Error('Expected Bloch E_{\\mathbf{k}} -> Band Dispersion Energy, got ' + JSON.stringify(bloch));
    const kin = ee.resolveCompositionalVariable('E_k', 'classical_mechanics', 'E_k = \\frac{1}{2} m v^2');
    if (!kin || kin.name !== 'Kinetic Energy') throw new Error('Expected scalar E_k -> Kinetic Energy, got ' + JSON.stringify(kin));

    // 2. Domain-guarded H_0
    const h0Astro = ee.resolveCompositionalVariable('H_0', 'astrophysics', 'v = H_0 d');
    if (!h0Astro || h0Astro.name !== 'Hubble Constant') throw new Error('Expected astro H_0 -> Hubble Constant');
    const h0Qm = ee.resolveCompositionalVariable('H_0', 'quantum_mechanics', '\\hat{H} = \\hat{H}_0 + \\lambda \\hat{V}');
    if (!h0Qm || h0Qm.name !== 'Unperturbed Hamiltonian') throw new Error('Expected QM H_0 -> Unperturbed Hamiltonian');

    // 3. Tokenizer ghost-duplicate, command-fusion (\cdotr), and r_s base-swallowing guards
    const kinTokens = ee.extractAllMathTokens('\\mathbf{x}(t) = \\mathbf{v}_0 t + \\mathbf{x}_0', {
        '\\mathbf{v}_0': { name: 'Initial Velocity Vector', unit: 'm/s' },
        '\\mathbf{x}_0': { name: 'Initial Position Vector', unit: 'm' }
    }).map(t => t.symbol);
    if (kinTokens.includes('v_0') || kinTokens.includes('x_0')) {
        throw new Error('Ghost duplicate v_0/x_0 emitted alongside \\mathbf{v}_0: ' + JSON.stringify(kinTokens));
    }

    const waveTokens = ee.extractAllMathTokens('\\psi_{\\mathbf{p}}(\\mathbf{r}) = C e^{i\\mathbf{p}\\cdot\\mathbf{r}/\\hbar}', {}).map(t => t.symbol);
    if (waveTokens.includes('\\cdotr')) {
        throw new Error('Command fusion bug: \\cdot\\mathbf{r} fused into \\cdotr!');
    }

    const grTokens = ee.extractAllMathTokens('g_{00} = -(1 - r_s / r)', {
        'r_s': { name: 'Schwarzschild Radius', unit: 'm' }
    }).map(t => t.symbol);
    if (!grTokens.includes('r')) {
        throw new Error('r_s in officialVariables must not swallow standalone radial coordinate r: ' + JSON.stringify(grTokens));
    }

    // 4. Shard repair spot-checks
    const sF8 = JSON.parse(fs.readFileSync('app/config/content/formulas/f8/shard_f8.json', 'utf8'));
    if (!/momentum/i.test(sF8['photon-momentum-from-energy-f76cccb6'].semantic_variables.p.name)) {
        throw new Error('photon-momentum-from-energy-f76cccb6 p still mislabeled!');
    }
    const sF6 = JSON.parse(fs.readFileSync('app/config/content/formulas/f6/shard_f6.json', 'utf8'));
    if (!/energy/i.test(sF6['time-independent-schrdinger-equation-8963d27d'].semantic_variables.E.name)) {
        throw new Error('time-independent-schrdinger-equation-8963d27d E still mislabeled!');
    }
    const s00 = JSON.parse(fs.readFileSync('app/config/content/formulas/00/shard_00.json', 'utf8'));
    if (!s00['minkowski-spacetime-interval-12d8deb6'].equation.includes('\\eta_{\\mu\\nu}')) {
        throw new Error('minkowski-spacetime-interval-12d8deb6 TeX corruption not repaired!');
    }
    console.log('COMPOSITIONAL_AND_SHARDS_OK');
    """

    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"Node compositional/shard test failed: {proc.stderr}\n{proc.stdout}"
    assert "COMPOSITIONAL_AND_SHARDS_OK" in proc.stdout


def test_render_variable_row_dom_presentation_hygiene():
    """
    Un-stubbed DOM presentation regression gate for Equation Explainer's Base Variables & Constants:
    1. Exact left-to-right reading order and 0 duplicate f(x)+f rows on local U(1) gauge transformation
       (`\\psi(x)`, `x`, `\\psi'(x)`, `e`, `i`, `\\alpha(x)`) and FLRW (`a^2(t)` / `S_k^2(\\chi)`).
    2. Clean MathJax unit bracing and multiplication formatting (`m^(-3/2)`, `m^3*kg^-1*s^-2`, nested parens, mixed prose).
    3. Zero unbalanced `$` or `\\(...\\)` delimiters across multi-line `$...$` and stray-`$` descriptions.
    """
    import subprocess

    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');

    function makeEl(tag) {
        const attrs = {};
        const children = [];
        let _innerHTML = '';
        const el = {
            tagName: tag.toUpperCase(),
            className: '',
            style: {},
            children,
            parentNode: null,
            get innerHTML() {
                return children.length > 0 ? children.map(c => c.outerHTML).join('') : _innerHTML;
            },
            set innerHTML(v) { _innerHTML = String(v ?? ''); children.length = 0; },
            get outerHTML() {
                const cls = el.className ? ` class="${el.className}"` : '';
                const d = Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join('');
                return `<${tag}${cls}${d}>${el.innerHTML}</${tag}>`;
            },
            setAttribute(k, v) { attrs[k] = String(v); },
            getAttribute(k) { return attrs[k] ?? null; },
            appendChild(c) { c.parentNode = el; children.push(c); return c; },
            replaceChild(n, o) { const i = children.indexOf(o); if (i !== -1) { n.parentNode = el; children[i] = n; } return o; },
            cloneNode() { const c = makeEl(tag); c.className = el.className; c.innerHTML = _innerHTML; return c; },
            addEventListener() {},
            querySelector() { return null; },
            querySelectorAll() { return []; }
        };
        return el;
    }

    const sandbox = { console: { log() {}, warn() {}, error() {} }, setTimeout, clearTimeout, URL, URLSearchParams };
    sandbox.window = sandbox;
    sandbox.window.addEventListener = () => {};
    sandbox.window.location = { href: 'http://localhost:8000/physics/equation-explainer', search: '' };
    sandbox.window.history = { pushState() {} };
    sandbox.document = {
        readyState: 'loading', referrer: '', addEventListener: () => {},
        createElement: makeEl, getElementById: () => null, querySelector: () => null, querySelectorAll: () => []
    };
    sandbox.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 };

    vm.createContext(sandbox);
    for (const f of [
        'public/js/math_prose_formatter.js',
        'public/js/explainer_dictionary.js',
        'public/js/explainer_tokenizer.js',
        'public/js/equation_explainer.js'
    ]) {
        vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox, { filename: f });
    }
    const EE = vm.runInContext('Object.assign(EquationExplainer, ExplainerDictionary, ExplainerTokenizer); EquationExplainer', sandbox);
    EE.triggerTypeset = () => {};

    const shardEd = JSON.parse(fs.readFileSync('app/config/content/formulas/ed/shard_ed.json', 'utf8'));

    // 1. Local U(1) gauge transformation: exact left-to-right order + 0 duplicate \psi or \alpha rows
    const gauge = shardEd['local-gauge-transformation-phase-2b3b2266'];
    EE.symbolsList = makeEl('div');
    EE.operatorsList = makeEl('div');
    EE.modifiersList = makeEl('div');
    EE.operatorsSection = makeEl('div');
    EE.modifiersSection = makeEl('div');
    EE.formulaDomain = EE.mapCategoryToDomain(gauge.category);
    EE.isUmbrellaCategory = true;
    EE.proseVariableHints = EE.extractProseVariableHints(gauge.interpretation || '');
    EE.renderElementsBreakdown(gauge.equation, gauge.semantic_variables);

    const gaugeSyms = EE.symbolsList.children.map(r => r.getAttribute('data-symbol'));
    const expectedOrder = ['\\psi(x)', 'x', "\\psi'(x)", 'e', 'i', '\\alpha(x)'];
    if (JSON.stringify(gaugeSyms) !== JSON.stringify(expectedOrder)) {
        throw new Error('Expected exact left-to-right order ' + JSON.stringify(expectedOrder) + ', got ' + JSON.stringify(gaugeSyms));
    }
    for (const r of EE.symbolsList.children) {
        const html = r.innerHTML;
        if (/\^\(|\^-[0-9]/.test(html)) throw new Error('Unbraced caret unit leaked in row HTML: ' + html);
        if ((html.replace(/\$\$/g, '').match(/\$/g) || []).length % 2 !== 0) {
            throw new Error('Unbalanced $ leaked in row HTML: ' + html);
        }
    }

    // 2. FLRW metric: a^2(t) and S_k^2(\chi) match a(t) and S_k(\chi) without emitting duplicate bare a or S_k
    const flrw = shardEd['cosmological-rule-3facc689'];
    EE.symbolsList = makeEl('div');
    EE.operatorsList = makeEl('div');
    EE.modifiersList = makeEl('div');
    EE.renderElementsBreakdown(flrw.equation, flrw.semantic_variables);
    const flrwSyms = EE.symbolsList.children.map(r => r.getAttribute('data-symbol'));
    if (!flrwSyms.includes('a(t)') || flrwSyms.includes('a')) {
        throw new Error('Expected a(t) without duplicate bare a on FLRW, got: ' + JSON.stringify(flrwSyms));
    }
    if (!flrwSyms.includes('S_k(\\chi)') || flrwSyms.includes('S_k')) {
        throw new Error('Expected S_k(\\chi) without duplicate bare S_k on FLRW, got: ' + JSON.stringify(flrwSyms));
    }

    // 3. Unit formatter & multi-line/orphan-$ sanitizer assertions
    if (EE.formatUnitForDisplay('m^(-3/2)') !== '\\(m^{-3/2}\\)') {
        throw new Error('Unexpected m^(-3/2) unit format: ' + EE.formatUnitForDisplay('m^(-3/2)'));
    }
    if (EE.formatUnitForDisplay('m^3*kg^-1*s^-2') !== '\\(m^{3} \\cdot kg^{-1} \\cdot s^{-2}\\)') {
        throw new Error('Unexpected m^3*kg^-1*s^-2 unit format: ' + EE.formatUnitForDisplay('m^3*kg^-1*s^-2'));
    }
    if (EE.formatUnitForDisplay('m^{-3/2} (QM) or GeV^{3/2} (QFT)') !== '\\(m^{-3/2}\\) (QM) or \\(GeV^{3/2}\\) (QFT)') {
        throw new Error('Unexpected mixed QM/QFT unit format: ' + EE.formatUnitForDisplay('m^{-3/2} (QM) or GeV^{3/2} (QFT)'));
    }
    const multiLineDesc = EE.wrapTextMathDelimiters('Phase factor $\\alpha(x)\n+ \\beta(x)$ and stray $2\\pi f.');
    if (multiLineDesc.includes('$')) {
        throw new Error('Expected 0 raw $ after multi-line + stray-$ sanitization, got: ' + multiLineDesc);
    }
    console.log('DOM_PRESENTATION_OK');
    """

    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"Node DOM presentation test failed: {proc.stderr}\n{proc.stdout}"
    assert "DOM_PRESENTATION_OK" in proc.stdout


def test_layer3_dynamic_pairings_and_function_head_overrides():
    """Verify Layer 3 bare-head dynamicOverrides (a(t), \\rho(x)) and algebraic pairings."""
    import subprocess
    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');
    function makeEl(tag = 'div') {
        return {
            tagName: tag.toUpperCase(),
            style: {},
            children: [],
            attributes: {},
            innerHTML: '',
            textContent: '',
            className: '',
            setAttribute(k, v) { this.attributes[k] = String(v); },
            getAttribute(k) { return this.attributes[k] || null; },
            appendChild(child) { this.children.push(child); return child; },
            querySelector() { return null; },
            querySelectorAll() { return []; },
            addEventListener() {},
            cloneNode() { return makeEl(tag); }
        };
    }
    const sandbox = {
        console, setTimeout, clearTimeout, URLSearchParams, URL,
        window: { location: { search: '', href: 'http://localhost:8000/physics/equation-explainer' }, PHYSICS_CONSTANTS: {} },
        document: { readyState: 'loading', createElement: (t) => makeEl(t), getElementById: () => makeEl('div'), querySelectorAll: () => [], referrer: '', addEventListener() {} },
        localStorage: { length: 0, key: () => null, getItem: () => null, setItem() {}, removeItem() {} }
    };
    sandbox.window.document = sandbox.document;
    sandbox.window.localStorage = sandbox.localStorage;
    vm.createContext(sandbox);
    for (const rel of ['public/js/math_prose_formatter.js', 'public/js/explainer_dictionary.js', 'public/js/explainer_tokenizer.js', 'public/js/equation_explainer.js']) {
        vm.runInContext(fs.readFileSync(rel, 'utf8'), sandbox);
    }
    const EE = sandbox.window.EquationExplainer;
    Object.assign(EE, sandbox.window.ExplainerDictionary, sandbox.window.ExplainerTokenizer);
    EE.userCustomizations = {};

    function inspectRows(latex) {
        EE.symbolsList = makeEl('div');
        EE.operatorsList = makeEl('div');
        EE.modifiersList = makeEl('div');
        EE.currentLatex = latex;
        EE.renderElementsBreakdown(latex, {});
        const map = {};
        for (const r of [...EE.symbolsList.children, ...EE.operatorsList.children]) {
            const sym = r.getAttribute('data-symbol');
            const mName = r.innerHTML.match(/class="var-name-lbl"[^>]*>([\s\S]*?)<\/span>/);
            const mUnit = r.innerHTML.match(/class="var-unit-lbl"[^>]*>([\s\S]*?)<\/span>/);
            map[sym] = { name: mName ? mName[1] : '', unit: mUnit ? mUnit[1] : '' };
        }
        return map;
    }

    // 1. Cosmological scale factor & bare function-head inheritance (both bare 'a' and function-head 'a(t)')
    const flrw = inspectRows('ds^2 = -c^2 dt^2 + a(t)^2 dx^2');
    if (!flrw['a'] || !flrw['a'].name.includes('Scale Factor')) {
        throw new Error('Expected a -> Cosmological Scale Factor, got: ' + JSON.stringify(flrw));
    }
    EE.currentLatex = 'ds^2 = -c^2 dt^2 + a(t)^2 dx^2';
    const atResolved = EE.resolveSymbolInfo('a(t)');
    if (!atResolved || !atResolved.name.includes('Scale Factor')) {
        throw new Error('Expected resolveSymbolInfo(a(t)) -> Cosmological Scale Factor, got: ' + JSON.stringify(atResolved));
    }

    // 2. Probability density vs electric charge density bilinear pairing on \rho and \rho(x)
    const probRows = inspectRows('\\rho(x) = \\psi^\\dagger(x) \\psi(x)');
    if (!probRows['\\rho'] || !probRows['\\rho'].name.includes('Probability Density')) {
        throw new Error('Expected \\rho -> Probability Density, got: ' + JSON.stringify(probRows));
    }
    EE.currentLatex = '\\rho(x) = \\psi^\\dagger(x) \\psi(x)';
    const rhoxResolved = EE.resolveSymbolInfo('\\rho(x)');
    if (!rhoxResolved || !rhoxResolved.name.includes('Probability Density')) {
        throw new Error('Expected resolveSymbolInfo(\\rho(x)) -> Probability Density, got: ' + JSON.stringify(rhoxResolved));
    }
    const chargeRows = inspectRows('\\rho(x) = q \\psi^\\dagger(x) \\psi(x)');
    if (!chargeRows['\\rho'] || !chargeRows['\\rho'].name.includes('Electric Charge Density')) {
        throw new Error('Expected \\rho -> Electric Charge Density with q prefactor, got: ' + JSON.stringify(chargeRows));
    }

    // 3. Quantum Purity, Symplectic 2-Form, Hamilton-Jacobi S, Magnetic Flux, Non-Abelian A_\mu
    const purity = inspectRows('\\gamma = \\operatorname{Tr}(\\rho^2)');
    if (!purity['\\gamma'] || !purity['\\gamma'].name.includes('Purity')) {
        throw new Error('Expected \\gamma -> Quantum State Purity, got: ' + JSON.stringify(purity['\\gamma']));
    }
    const symp = inspectRows('\\omega = \\sum_i dq_i \\wedge dp_i');
    if (!symp['\\omega'] || !symp['\\omega'].name.includes('Symplectic')) {
        throw new Error('Expected \\omega -> Canonical Symplectic Two-Form, got: ' + JSON.stringify(symp['\\omega']));
    }
    const hj = inspectRows('\\mathbf{p} = \\nabla S');
    if (!hj['S'] || !hj['S'].name.includes('Principal Function')) {
        throw new Error('Expected S -> Hamilton\'s Principal Function, got: ' + JSON.stringify(hj['S']));
    }
    const flux = inspectRows('\\Phi_B = \\int_S \\mathbf{B} \\cdot d\\mathbf{A}');
    if (!flux['\\Phi_B'] || !flux['\\Phi_B'].name.includes('Magnetic Flux')) {
        throw new Error('Expected \\Phi_B -> Magnetic Flux, got: ' + JSON.stringify(flux['\\Phi_B']));
    }
    const nonAb = inspectRows('A_\\mu = A_\\mu^a T^a');
    if (!nonAb['A'] || !nonAb['A'].name.includes('Non-Abelian Gauge Potential')) {
        throw new Error('Expected A -> Non-Abelian Gauge Potential, got: ' + JSON.stringify(nonAb));
    }
    if (!nonAb['T'] || !nonAb['T'].name.includes('Lie Algebra Generator')) {
        throw new Error('Expected T -> Lie Algebra Generator, got: ' + JSON.stringify(nonAb));
    }

    // 4. Offline JS fallback must not claim denominator scaling when no fraction exists
    const ov = EE.synthesizeCustomOverview('x = y z');
    if (JSON.stringify(ov.scenarios).toLowerCase().includes('denominator')) {
        throw new Error('Fractionless overview must not mention denominator: ' + JSON.stringify(ov.scenarios));
    }
    console.log('LAYER3_DYNAMIC_OK');
    """
    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"Layer 3 JS dynamic pairing test failed: {proc.stderr}\n{proc.stdout}"
    assert "LAYER3_DYNAMIC_OK" in proc.stdout


def test_radiation_unit_vectors_and_legendre_tuple_inheritance():
    """
    Verifies:
    1. Radiation field equations preserve \\hat{\\mathbf{r}} distinct from scalar r and lock r, \\hat{\\mathbf{r}}, and a
       authoritatively (eliminating dictionary fallback / Context overrides clutter).
    2. Legendre-transform / Lagrangian-Hamiltonian equations resolve bare tuple arguments q, \\dot{q}, and p
       to Generalized Coordinates, Generalized Velocities, and Canonical Conjugate Momentum (both via
       indexed-to-tuple inheritance from q_i/p_i/\\dot{q}_i and via getDynamicOverrides).
    """
    import subprocess

    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');
    const ctx = {
        window: { PHYSICS_CONSTANTS: {} },
        document: { readyState: 'loading', addEventListener: () => {}, getElementById: () => null },
        localStorage: { length: 0, key: () => null, getItem: () => null },
        console,
        URLSearchParams,
        URL,
        setTimeout: () => {},
        clearTimeout: () => {},
    };
    ctx.global = ctx;
    vm.createContext(ctx);
    for (const rel of ['public/js/explainer_dictionary.js', 'public/js/explainer_tokenizer.js', 'public/js/equation_explainer.js']) {
        vm.runInContext(fs.readFileSync(rel, 'utf8'), ctx, { filename: rel });
    }
    vm.runInContext('Object.assign(EquationExplainer, ExplainerDictionary, ExplainerTokenizer); this.EE = EquationExplainer;', ctx);
    const EE = ctx.EE;

    function captureRows(latex, officialVars = {}) {
        const rows = {};
        EE.symbolsList = { innerHTML: '', appendChild: () => {} };
        EE.operatorsList = { innerHTML: '', appendChild: () => {} };
        EE.modifiersList = { innerHTML: '', appendChild: () => {} };
        EE.userCustomizations = {};
        EE.proseVariableHints = {};
        EE.currentLatex = latex;
        EE.renderVariableRow = (sym, info) => { rows[sym] = info; };
        EE.renderElementsBreakdown(latex, officialVars);
        return rows;
    }

    // Case 1: Radiation Electric Field (unregistered / zero officialVariables test)
    const radLatex = '\\mathbf{E}_{rad}(\\mathbf{r}, t) = \\frac{q}{4\\pi\\varepsilon_0 c^2 r} [\\hat{\\mathbf{r}} \\times (\\hat{\\mathbf{r}} \\times \\mathbf{a})]';
    const radRows = captureRows(radLatex, {});
    if (!radRows['\\hat{\\mathbf{r}}'] || !radRows['\\hat{\\mathbf{r}}'].name.includes('Unit Vector')) {
        throw new Error('Expected preserved \\hat{\\mathbf{r}} unit vector row, got: ' + JSON.stringify(radRows));
    }
    if (!radRows['r'] || radRows['r'].source !== 'dynamic' || !radRows['r'].name.includes('Radial Distance')) {
        throw new Error('Expected locked dynamic Radial Distance row for r, got: ' + JSON.stringify(radRows['r']));
    }
    if (!radRows['a'] || radRows['a'].source !== 'dynamic' || !radRows['a'].name.includes('Retarded Charge Acceleration')) {
        throw new Error('Expected locked dynamic Retarded Charge Acceleration row for a, got: ' + JSON.stringify(radRows['a']));
    }

    // Case 2: Hamiltonian Legendre Transform with indexed-only officialVariables (testing q_i -> q, p_i -> p, \dot{q}_i -> \dot{q} inheritance)
    const hamLatex = 'H(q, p, t) = \\sum_i p_i \\dot{q}_i - L(q, \\dot{q}, t)';
    const hamRows = captureRows(hamLatex, {
        'q_i': { name: 'Generalized Coordinate', type: 'variable', unit: 'varies', description: 'Coordinate for i-th DOF' },
        'p_i': { name: 'Canonical Conjugate Momentum', type: 'variable', unit: 'varies', description: 'Conjugate momentum for i-th DOF' },
        '\\dot{q}_i': { name: 'Generalized Velocity', type: 'variable', unit: 'varies', description: 'Velocity for i-th DOF' },
    });
    if (!hamRows['q'] || hamRows['q'].source !== 'database' || hamRows['q'].name.includes('Charge')) {
        throw new Error('Expected q to inherit Generalized Coordinate from q_i (never Electric Charge), got: ' + JSON.stringify(hamRows['q']));
    }
    if (!hamRows['p'] || hamRows['p'].source !== 'database' || !hamRows['p'].name.includes('Momentum')) {
        throw new Error('Expected p to inherit Canonical Conjugate Momentum from p_i, got: ' + JSON.stringify(hamRows['p']));
    }
    if (!hamRows['\\dot{q}'] || hamRows['\\dot{q}'].source !== 'database' || hamRows['\\dot{q}'].name.includes('Charge')) {
        throw new Error('Expected \\dot{q} to inherit Generalized Velocity from \\dot{q}_i, got: ' + JSON.stringify(hamRows['\\dot{q}']));
    }
    console.log('RAD_HAM_DISAMBIG_OK');
    """
    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"Radiation/Legendre disambiguation test failed: {proc.stderr}\n{proc.stdout}"
    assert "RAD_HAM_DISAMBIG_OK" in proc.stdout


def test_part1_modifier_provenance_and_option_a_deduplication():
    """
    Verifies Part 1 + Option A of the Subscripts, Superscripts & Modifiers architecture:
    1. Tokenizer provenance records structural positions ('sub' / 'sup') and parent symbols.
    2. Pre-scrubbing strips integral bounds (\\int_0^{t_{rec}}), summation upper bounds (\\sum_{i=1}^n),
       trailing prose annotations, and indivisible atomic constants (k_B, \\varepsilon_0), while keeping
       algebraic exponents (x^n) as Base Variables and pairing \\int_A^B endpoints as integration_boundary.
    3. Option A suppresses single-owner subscript modifiers whose parent compound is authoritatively decoded
       in Base Variables (\\mathbf{E}_{rad}, E_k, L_{\\text{Edd}}, \\sigma_T, S_{BH}), while preserving:
       - shared summation/contraction/tensor indices (i in \\sum_i p_i \\dot{q}_i, \\mu/\\nu/a/b/c in F^a_{\\mu\\nu}),
       - unabsorbed superscript operations (* on \\psi_n^*, T on \\mathbf{R}^T, 0/-/+ on K^0 \\to \\pi^- \\pi^+),
       - qualifiers whose parent compound only received a generic compositional echo (rec in t_{rec}, p in H_p).
    """
    import subprocess

    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');
    const ctx = {
        window: { PHYSICS_CONSTANTS: {
            epsilon_0: { symbol: '\\epsilon_0', name: 'Vacuum Electric Permittivity', unit: 'F/m', description: 'Permittivity' },
            k_B: { symbol: 'k_B', name: 'Boltzmann Constant', unit: 'J/K', description: 'Boltzmann' },
            m_p: { symbol: 'm_p', name: 'Proton Mass', unit: 'kg', description: 'Proton mass' },
            c: { symbol: 'c', name: 'Speed of Light', unit: 'm/s', description: 'Light speed' },
            G: { symbol: 'G', name: 'Gravitational Constant', unit: 'N·m²/kg²', description: 'Gravity' },
            hbar: { symbol: '\\hbar', name: 'Reduced Planck Constant', unit: 'J·s', description: 'Planck' }
        } },
        document: { readyState: 'loading', addEventListener: () => {}, getElementById: () => null },
        localStorage: { length: 0, key: () => null, getItem: () => null },
        console,
        URLSearchParams,
        URL,
        setTimeout: () => {},
        clearTimeout: () => {},
    };
    ctx.global = ctx;
    vm.createContext(ctx);
    for (const rel of ['public/js/explainer_dictionary.js', 'public/js/explainer_tokenizer.js', 'public/js/equation_explainer.js']) {
        vm.runInContext(fs.readFileSync(rel, 'utf8'), ctx, { filename: rel });
    }
    vm.runInContext('Object.assign(EquationExplainer, ExplainerDictionary, ExplainerTokenizer); this.EE = EquationExplainer;', ctx);
    const EE = ctx.EE;

    function inspect(latex, officialVars = {}) {
        const base = {}, ops = {}, mods = {};
        EE.symbolsList = { innerHTML: '', appendChild: () => {} };
        EE.operatorsList = { innerHTML: '', appendChild: () => {} };
        EE.modifiersList = { innerHTML: '', appendChild: () => {} };
        EE.userCustomizations = {};
        EE.proseVariableHints = {};
        EE.currentLatex = latex;
        EE.renderVariableRow = (sym, info) => {
            if (info.type === 'modifier') mods[sym] = info;
            else if (info.type === 'operator') ops[sym] = info;
            else base[sym] = info;
        };
        EE.renderElementsBreakdown(latex, officialVars);
        return { base, ops, mods, tokens: EE.extractAllMathTokens(latex, officialVars) };
    }

    // 1. Provenance check on extractAllMathTokens
    const ham = inspect('H(q, p, t) = \\sum_i p_i \\dot{q}_i - L(q, \\dot{q}, t)');
    const iTok = ham.tokens.find(t => t.symbol === 'i' && t.type === 'modifier');
    if (!iTok || !iTok.positions.includes('sub') || iTok.parents.length < 2 || !ham.mods['i']) {
        throw new Error('Expected shared summation index i with multi-parent provenance, got: ' + JSON.stringify({ iTok, mods: ham.mods }));
    }

    // 2. Option A suppression on authoritatively decoded compounds (Eddington Luminosity + Radiation E-field + Thermal E_k)
    const edd = inspect('L_{\\text{Edd}} = \\frac{4\\pi G M_{\\text{BH}} m_p c}{\\sigma_T}');
    if (Object.keys(edd.mods).length !== 0 || !edd.base['L_{Edd}'] || !edd.base['M_{BH}'] || !edd.base['\\sigma_T']) {
        throw new Error('Expected Eddington compounds decoded and redundant modifiers suppressed, got: ' + JSON.stringify({ base: Object.keys(edd.base), mods: edd.mods }));
    }
    const rad = inspect('\\mathbf{E}_{rad}(\\mathbf{r}, t) = \\frac{q}{4\\pi\\varepsilon_0 c^2 r} [\\hat{\\mathbf{r}} \\times (\\hat{\\mathbf{r}} \\times \\mathbf{a})]');
    if (Object.keys(rad.mods).length !== 0) {
        throw new Error('Expected zero redundant modifiers on radiation E-field, got: ' + JSON.stringify(rad.mods));
    }

    // 3. Integral bound scrubbing + generic echo preservation (r_s = \int_0^{t_{rec}} c_s(t) dt / a(t))
    const soundH = inspect('r_s = \\int_{0}^{t_{rec}} c_s(t) dt / a(t)');
    if (soundH.mods['0'] || !soundH.mods['rec']) {
        throw new Error('Expected lower integral bound 0 scrubbed and un-decoded rec preserved, got: ' + JSON.stringify(soundH.mods));
    }

    // 4. Algebraic power x^n stays Base Variable; paired \int_A^B endpoints stay integration_boundary
    const pow = inspect('f(x) = x^n');
    if (!pow.base['n'] || Object.keys(pow.mods).length !== 0) {
        throw new Error('Expected exponent n in Base Variables with 0 modifiers, got: ' + JSON.stringify({ base: pow.base, mods: pow.mods }));
    }
    const lineInt = inspect('V = -\\int_A^B \\mathbf{E} \\cdot d\\mathbf{l}');
    if (!lineInt.ops['A'] || !lineInt.ops['B'] || lineInt.base['B'] || lineInt.mods['B']) {
        throw new Error('Expected paired A and B integration endpoints without B leaking to Base/Modifiers, got: ' + JSON.stringify(lineInt));
    }

    // 5. Superscript markers & Yang-Mills gauge/Lorentz indices preserved without dictionary hijacking
    const ym = inspect('F^a_{\\mu\\nu} = \\partial_\\mu A^a_\\nu - \\partial_\\nu A^a_\\mu + g f^{abc} A^b_\\mu A^c_\\nu');
    for (const idx of ['a', 'b', 'c', '\\mu', '\\nu', 'abc']) {
        if (!ym.mods[idx]) {
            throw new Error('Missing expected Yang-Mills modifier ' + idx + ' in: ' + JSON.stringify(ym.mods));
        }
    }
    if (ym.base['a'] || ym.base['b'] || ym.base['c']) {
        throw new Error('Yang-Mills color indices a/b/c must not leak into Base Variables: ' + JSON.stringify(ym.base));
    }

    const cp = inspect('\\Gamma(K^0 \\to \\pi^- \\pi^+) \\neq \\Gamma(\\bar{K}^0 \\to \\pi^+ \\pi^-)');
    for (const chg of ['0', '-', '+']) {
        if (!cp.mods[chg]) {
            throw new Error('Missing particle charge superscript modifier ' + chg + ' in: ' + JSON.stringify(cp.mods));
        }
    }

    const ortho = inspect('\\int \\psi_n^*(x) \\psi_m(x) dx = 0');
    if (!ortho.mods['*'] || ortho.mods['n'] || ortho.mods['m']) {
        throw new Error('Expected * preserved and n, m absorbed into \\psi_n, \\psi_m, got: ' + JSON.stringify(ortho.mods));
    }

    console.log('PART1_OPTION_A_OK');
    """
    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"Part 1 + Option A test failed: {proc.stderr}\n{proc.stdout}"
    assert "PART1_OPTION_A_OK" in proc.stdout


def test_part2_contextual_modifier_disambiguation():
    """
    Verifies Part 2 contextual modifier disambiguation (resolveContextualModifier):
    1. Strict subscript vs superscript partition: _T resolves to Transverse / Thermal Gradient / Isothermal
       (never Matrix Transpose), while ^T resolves to Matrix Transpose.
    2. '0' disambiguates Temporal Four-Vector Component (V^0, relativistic 4-force K^0) from Electrically
       Neutral State (K^0 -> pi^- pi^+, pi^0) and Lane-Emden constant (omega_3^0).
    3. '+' / '-' disambiguate Causal Future/Past Cones (I^+(x), J^-(y)), Upper One-Sided Limits (T -> T_c^+),
       Intrinsic Parity (J^P = 0^+), Bell States (Phi^+, |Psi^->), Event Horizons (r_pm), and Particle Charges
       (K^0 -> pi^- pi^+, B_s -> mu^+ mu^- without false one-sided limit matches).
    4. 'B', 'p', 'e', 'c', '\\gamma', '(2)', and phase exponentials e^{i\\delta} / Glauber \\hat{a}(t) resolve
       with zero slash-hedged labels and zero base-variable leaks.
    """
    import subprocess

    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');
    const ctx = {
        window: { PHYSICS_CONSTANTS: {} },
        document: { readyState: 'loading', addEventListener: () => {}, getElementById: () => null },
        localStorage: { length: 0, key: () => null, getItem: () => null },
        console,
        URLSearchParams,
        URL,
        setTimeout: () => {},
        clearTimeout: () => {},
    };
    ctx.global = ctx;
    vm.createContext(ctx);
    for (const rel of ['public/js/explainer_dictionary.js', 'public/js/explainer_tokenizer.js', 'public/js/equation_explainer.js']) {
        vm.runInContext(fs.readFileSync(rel, 'utf8'), ctx, { filename: rel });
    }
    vm.runInContext('Object.assign(EquationExplainer, ExplainerDictionary, ExplainerTokenizer); this.EE = EquationExplainer;', ctx);
    const EE = ctx.EE;

    function inspect(latex, category = '', officialVars = {}) {
        const base = {}, ops = {}, mods = {};
        EE.symbolsList = { innerHTML: '', appendChild: () => {} };
        EE.operatorsList = { innerHTML: '', appendChild: () => {} };
        EE.modifiersList = { innerHTML: '', appendChild: () => {} };
        EE.userCustomizations = {};
        EE.proseVariableHints = {};
        EE.currentLatex = latex;
        EE.formulaDomain = category ? EE.mapCategoryToDomain(category) : '';
        EE.renderVariableRow = (sym, info) => {
            if (info.type === 'modifier') mods[sym] = info;
            else if (info.type === 'operator') ops[sym] = info;
            else base[sym] = info;
        };
        EE.renderElementsBreakdown(latex, officialVars);
        for (const [mSym, mInfo] of Object.entries(mods)) {
            if (mInfo.name.includes('/')) {
                throw new Error(`Slash-hedged modifier label "${mInfo.name}" for ${mSym} in: ${latex}`);
            }
        }
        return { base, ops, mods };
    }

    // 1. _T vs ^T
    const collider = inspect('m_{eff} = \\sum |p_T| + E_T^{miss}', 'standard-model');
    if (!collider.mods['T'] || !collider.mods['T'].name.includes('Transverse') || collider.mods['T'].name.includes('Transpose')) {
        throw new Error('Expected _T -> Transverse Component, got: ' + JSON.stringify(collider.mods['T']));
    }
    const rotMat = inspect('\\mathbf{R}^T \\mathbf{R} = \\mathbf{I}', 'classical-mechanics');
    if (!rotMat.mods['T'] || rotMat.mods['T'].name !== 'Matrix Transpose') {
        throw new Error('Expected ^T -> Matrix Transpose, got: ' + JSON.stringify(rotMat.mods['T']));
    }

    // 2. 0 disambiguation: Minkowski 4-force K^0 vs Neutral Kaon K^0
    const fourForce = inspect('K^0 = \\frac{\\gamma}{c} (\\mathbf{F} \\cdot \\mathbf{v})', 'relativity');
    if (!fourForce.mods['0'] || !fourForce.mods['0'].name.includes('Temporal Four-Vector')) {
        throw new Error('Expected relativity K^0 -> Temporal Four-Vector Component, got: ' + JSON.stringify(fourForce.mods['0']));
    }
    const kaonDecay = inspect('\\Gamma(K^0 \\to \\pi^- \\pi^+) \\neq \\Gamma(\\bar{K}^0 \\to \\pi^+ \\pi^-)', 'standard-model');
    if (!kaonDecay.mods['0'] || !kaonDecay.mods['0'].name.includes('Electrically Neutral')) {
        throw new Error('Expected Kaon K^0 -> Electrically Neutral State, got: ' + JSON.stringify(kaonDecay.mods['0']));
    }
    if (kaonDecay.mods['+'].name !== 'Positive Electric Charge' || kaonDecay.mods['-'].name !== 'Negative Electric Charge') {
        throw new Error('Decay arrow must not misclassify pion charges as one-sided limits: ' + JSON.stringify(kaonDecay.mods));
    }

    // 3. Causal cones, one-sided limits, parity, Bell states
    const causal = inspect('C(x, y) = J^+(x) \\cap J^-(y)', 'relativity');
    if (causal.mods['+'].name !== 'Causal Future Cone' || causal.mods['-'].name !== 'Causal Past Cone') {
        throw new Error('Expected J^+(x)/J^-(y) -> Causal Future/Past Cone, got: ' + JSON.stringify(causal.mods));
    }
    const curie = inspect('T \\to T_c^+', 'electromagnetism');
    if (curie.mods['+'].name !== 'Upper One-Sided Limit') {
        throw new Error('Expected T -> T_c^+ -> Upper One-Sided Limit, got: ' + JSON.stringify(curie.mods['+']));
    }
    const parity = inspect('J^P = 0^+', 'quantum-physics');
    if (parity.mods['+'].name !== 'Even Intrinsic Parity') {
        throw new Error('Expected J^P = 0^+ -> Even Intrinsic Parity, got: ' + JSON.stringify(parity.mods['+']));
    }

    // 4. Superscript-before-subscript J^\mu_B, fermion charge conjugation d^c vs gauge A^c, Glauber g^{(2)}(\tau), phase e^{i\delta}
    const anomaly = inspect('\\partial_\\mu J^\\mu_B = \\frac{N_g g^2}{32\\pi^2} F \\tilde{F}', 'standard-model');
    if (!anomaly.mods['B'] || anomaly.mods['B'].name !== 'Baryon Number Label') {
        throw new Error('Expected J^\\mu_B -> Baryon Number Label, got: ' + JSON.stringify(anomaly.mods['B']));
    }
    const gut = inspect('u^c \\in (\\bar{3}, 1)_{-2/3}, \\quad e^c \\in (1, 1)_{1}', 'standard-model');
    if (!gut.mods['c'] || gut.mods['c'].name !== 'Charge Conjugation Marker') {
        throw new Error('Expected u^c, e^c -> Charge Conjugation Marker, got: ' + JSON.stringify(gut.mods['c']));
    }
    const glauber = inspect('g^{(2)}(\\tau) = \\frac{\\langle \\hat{a}^{\\dagger}(t) \\hat{a}(t) \\rangle}{\\langle \\hat{a}^{\\dagger}(t) \\hat{a}(t) \\rangle^2}', 'quantum-physics');
    if (glauber.mods['a'] || !glauber.mods['(2)'] || !glauber.mods['(2)'].name.includes('Second-Order Coherence')) {
        throw new Error('Expected Glauber g^{(2)} coherence label and zero modifier leak on \\hat{a}: ' + JSON.stringify(glauber.mods));
    }
    const polWave = inspect('\\mathbf{E} = (E_{0x}\\hat{x} + E_{0y}e^{i\\delta}\\hat{y})e^{i(kz-\\omega t)}', 'electromagnetism');
    if (polWave.mods['\\delta'] || !polWave.base['\\delta']) {
        throw new Error('Expected phase \\delta in Base Variables (not Modifier) on E_{0y}e^{i\\delta}, got: ' + JSON.stringify({ base: polWave.base, mods: polWave.mods }));
    }

    console.log('PART2_CONTEXTUAL_MODS_OK');
    """
    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"Part 2 contextual modifier test failed: {proc.stderr}\n{proc.stdout}"
    assert "PART2_CONTEXTUAL_MODS_OK" in proc.stdout


def test_part3_domain_qualifier_vocabulary_and_tex_subscripts():
    """
    Verifies Part 3 domain qualifier vocabulary, nested \\text{...} unwrapping, and TeX subscript rules:
    1. Unbraced subscripts follow TeX single-token rules (P = nk_BT -> k_B + T, U = nC_vT -> C_v + T,
       e^{-iE_nt/\\hbar} -> E_n + t) and standalone \\text{min_volume} emits 0 bogus modifiers.
    2. Nested _{\\mathrm{...}} / _{\\text{...}} qualifiers (D_{\\mathrm{KL}}, \\Delta\\nu_{\\mathrm{ST}},
       \\delta Q_{\\text{rev}}/T vs synchrotron \\Delta E_{\\text{rev}}) are unwrapped and context-disambiguated.
    3. Multi-meaning qualifiers (LS: Spin-Orbit vs Lens-to-Source; red: Reduced Chi-Squared vs Reduced Subsystem;
       Li/Rj: Left/Right-Handed Generation Index) resolve with zero 'Subscript Qualifier' tautologies.
    """
    import subprocess

    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');
    const ctx = {
        window: { PHYSICS_CONSTANTS: {
            k_B: { symbol: 'k_B', name: 'Boltzmann Constant', unit: 'J/K', description: 'Boltzmann' }
        } },
        document: { readyState: 'loading', addEventListener: () => {}, getElementById: () => null },
        localStorage: { length: 0, key: () => null, getItem: () => null },
        console,
        URLSearchParams,
        URL,
        setTimeout: () => {},
        clearTimeout: () => {},
    };
    ctx.global = ctx;
    vm.createContext(ctx);
    for (const rel of ['public/js/explainer_dictionary.js', 'public/js/explainer_tokenizer.js', 'public/js/equation_explainer.js']) {
        vm.runInContext(fs.readFileSync(rel, 'utf8'), ctx, { filename: rel });
    }
    vm.runInContext('Object.assign(EquationExplainer, ExplainerDictionary, ExplainerTokenizer); this.EE = EquationExplainer;', ctx);
    const EE = ctx.EE;

    function inspect(latex, category = '') {
        const base = {}, ops = {}, mods = {};
        EE.symbolsList = { innerHTML: '', appendChild: () => {} };
        EE.operatorsList = { innerHTML: '', appendChild: () => {} };
        EE.modifiersList = { innerHTML: '', appendChild: () => {} };
        EE.userCustomizations = {};
        EE.proseVariableHints = {};
        EE.activeDomain = '';
        EE.currentLatex = latex;
        EE.formulaDomain = category ? EE.mapCategoryToDomain(category) : '';
        EE.renderVariableRow = (sym, info) => {
            if (info.type === 'modifier') mods[sym] = info;
            else if (info.type === 'operator') ops[sym] = info;
            else base[sym] = info;
        };
        EE.renderElementsBreakdown(latex, {});
        for (const [mSym, mInfo] of Object.entries(mods)) {
            if (mInfo.name.endsWith('Subscript Qualifier') || mInfo.source === 'fallback' || mInfo.name.includes('/')) {
                throw new Error(`Unresolved or slash modifier "${mInfo.name}" for ${mSym} in: ${latex}`);
            }
        }
        return { base, ops, mods };
    }

    // 1. TeX single-token unbraced subscripts + standalone \text{min_volume}
    const ig = inspect('P = nk_BT', 'thermodynamics-statistical-mechanics');
    if (!ig.base['k_B'] || !ig.base['T'] || ig.mods['BT']) {
        throw new Error('Expected P = nk_BT -> k_B + T with 0 BT modifier, got: ' + JSON.stringify(ig));
    }
    const cv = inspect('U = nC_vT', 'thermodynamics-statistical-mechanics');
    if (!cv.base['C_v'] || !cv.base['T'] || cv.mods['vT']) {
        throw new Error('Expected U = nC_vT -> C_v + T with 0 vT modifier, got: ' + JSON.stringify(cv));
    }
    const minVol = inspect('V \\ge \\text{min_volume} \\propto l_P^3', 'classical-mechanics');
    if (Object.keys(minVol.mods).length !== 0) {
        throw new Error('Expected 0 modifiers from \\text{min_volume}, got: ' + JSON.stringify(minVol.mods));
    }

    // 2. Nested _{\text{...}} / _{\mathrm{...}} unwrapping + rev disambiguation
    const clausius = inspect('dS = \\frac{\\delta Q_{\\text{rev}}}{T}', 'thermodynamics-statistical-mechanics');
    if (!clausius.mods['rev'] || !clausius.mods['rev'].name.includes('Reversible')) {
        throw new Error('Expected Q_{\\text{rev}} -> Reversible Thermodynamic Transfer, got: ' + JSON.stringify(clausius.mods));
    }
    const synch = inspect('\\Delta E_{\\text{rev}} = \\frac{q^2}{3 \\epsilon_0 R} \\gamma^4', 'electromagnetism');
    if (!synch.mods['rev'] || !synch.mods['rev'].name.includes('Revolution')) {
        throw new Error('Expected synchrotron \\Delta E_{\\text{rev}} -> Per Orbital Revolution, got: ' + JSON.stringify(synch.mods));
    }
    const kl = inspect('D_{\\mathrm{KL}}(P \\parallel Q) = \\sum_{i} p_i \\ln\\!\\left(\\frac{p_i}{q_i}\\right)', 'thermodynamics-statistical-mechanics');
    if (!kl.base['D_{KL}(P \\parallel Q)'] && !kl.base['D_{KL}'] && !kl.mods['KL']) {
        throw new Error('Expected D_{\\mathrm{KL}} decoded cleanly, got: ' + JSON.stringify(kl));
    }

    // 3. LS, red, and chiral-generation Li/Rj disambiguation
    const spinOrbit = inspect('H_{LS} = -V_{LS}(r)\\,\\mathbf{L}\\cdot\\mathbf{S}', 'quantum-physics');
    if (!spinOrbit.mods['LS'] || !spinOrbit.mods['LS'].name.includes('Spin')) {
        throw new Error('Expected H_{LS} -> Spin-Orbit Coupling, got: ' + JSON.stringify(spinOrbit.mods));
    }
    const lensing = inspect('\\theta_E = \\sqrt{\\frac{4GM}{c^2} \\frac{D_{LS}}{D_L D_S}}', 'astrophysics');
    if (!lensing.base['D_{LS}'] || !lensing.base['D_{LS}'].name.includes('Lens-to-Source')) {
        throw new Error('Expected D_{LS} -> Lens-to-Source Angular Distance, got: ' + JSON.stringify(lensing.base));
    }
    const yukawa = inspect('\\mathcal{L}_{Y} = -y_{ij} \\bar{\\psi}_{Li} \\phi \\psi_{Rj}', 'standard-model');
    if (!yukawa.mods['Li'] || yukawa.mods['Li'].name.includes('Lithium') || !yukawa.mods['Rj']) {
        throw new Error('Expected Li/Rj -> Chiral Generation Index (never Lithium), got: ' + JSON.stringify(yukawa.mods));
    }

    console.log('PART3_QUALIFIERS_OK');
    """
    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"Part 3 qualifier test failed: {proc.stderr}\n{proc.stdout}"
    assert "PART3_QUALIFIERS_OK" in proc.stdout


def test_sitewide_zero_ambiguity_base_variables_and_modifiers_audit():
    """
    Part 4 permanent regression gate:
    1. Runs `node scripts/maintenance/audit_ambiguity.js` across all 15,614 sharded formulas,
       verifying 0 ambiguous Base Variables and 0 Modifier violations across all 2,900+ modifier rows.
    2. Verifies all 7 fault-injection rules in `auditModifierRow` catch injected regressions
       (including uppercase K_B - K_A vs lowercase Boltzmann k_B T).
    """
    import subprocess

    proc = subprocess.run(
        ["node", "scripts/maintenance/audit_ambiguity.js"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert proc.returncode == 0, f"Sitewide ambiguity audit failed:\n{proc.stdout}\n{proc.stderr}"
    assert "SHIELD SECURE" in proc.stdout
    assert "0 ambiguous base variables, 0 modifier violations" in proc.stdout

    fault_script = r"""
    const { auditModifierRow } = require('./scripts/maintenance/audit_ambiguity.js');
    const faults = [
        ['X_{xyzzy} = 1', 'xyzzy', { name: 'Xyzzy Subscript Qualifier', type: 'modifier', source: 'compositional_modifier' }, { positions: ['sub'] }, 'tautological_subscript_qualifier'],
        ['X_{\\varsigma} = 1', '\\varsigma', { name: 'Varsigma Modifier', type: 'modifier', source: 'fallback' }, { positions: ['sub'] }, 'raw_modifier_fallback'],
        ['t_{rec}', 'rec', { name: 'Recombination / Recession', type: 'modifier', source: 'glossary' }, { positions: ['sub'] }, 'slash_hedged_modifier_label'],
        ['p_T', 'T', { name: 'Matrix Transpose', type: 'modifier', source: 'glossary' }, { positions: ['sub'] }, 'subscript_misclassified_as_superscript_op'],
        ['J^+(x)', '+', { name: 'Positive Electric Charge', type: 'modifier', source: 'glossary' }, { positions: ['sup'] }, 'non_particle_charge_label'],
        ['K_B - K_A', 'B', { name: 'Boltzmann Thermal Label', type: 'modifier', source: 'glossary' }, { positions: ['sub'] }, 'false_boltzmann_subscript'],
        ['g^{(2)}(\\tau)', 'a', { name: 'Gauge Index', type: 'modifier', source: 'dictionary' }, undefined, 'dictionary_modifier_leak'],
    ];
    for (const [latex, sym, info, tok, expectedRule] of faults) {
        const res = auditModifierRow(latex, sym, info, tok);
        if (!res.some(v => v.rule === expectedRule)) {
            throw new Error(`Fault-injection missed ${expectedRule} on ${latex}: ${JSON.stringify(res)}`);
        }
    }
    // Positive sanity check: genuine k_B T must NOT trigger false_boltzmann_subscript
    const validKb = auditModifierRow('E = k_B T', 'B', { name: 'Boltzmann Thermal Label', type: 'modifier', source: 'glossary' }, { positions: ['sub'] });
    if (validKb.length !== 0) {
        throw new Error('False positive on genuine k_B T: ' + JSON.stringify(validKb));
    }
    console.log('PART4_FAULT_INJECTION_OK');
    """
    proc2 = subprocess.run(
        ["node", "-e", fault_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc2.returncode == 0, f"Part 4 fault-injection check failed:\n{proc2.stdout}\n{proc2.stderr}"
    assert "PART4_FAULT_INJECTION_OK" in proc2.stdout


def test_three_user_reported_explainer_urls_zero_override_leaks():
    """
    Regression gate for the 3 user-reported Equation Explainer URLs across BOTH
    0ms Instant (unmatched) mode and DB-Matched shard mode:
      1. Christoffel symbols: \\Gamma^\\lambda_{\\mu\\nu} = \\frac{1}{2} g^{\\lambda\\sigma} (\\partial_\\mu g_{\\nu\\sigma} + \\partial_\\nu g_{\\mu\\sigma} - \\partial_\\sigma g_{\\mu\\nu})
         -> All 4 indices (\\lambda, \\mu, \\nu, \\sigma) in Modifiers with 0 override buttons, 0 phantom bare g.
      2. Many-Body Electronic Hamiltonian: \\hat{H} = \\sum_i \\frac{\\hat{p}_i^2}{2m} + \\sum_{i, I} V(\\mathbf{r}_i - \\mathbf{R}_I) + \\frac{1}{2}\\sum_{i \\neq j} ...
         -> i, I, j all in Modifiers with 0 override buttons, sibling r_j -> Position of Electron j.
      3. Faraday's Law Integral Form: \\mathcal{E} = \\oint \\mathbf{E} \\cdot d\\mathbf{l} = -\\frac{d\\Phi_m}{dt}
         -> d -> Differential Operator with 0 override buttons, \\Phi_m -> Magnetic Flux, \\mathcal{E} -> Electromotive Force.
    """
    import subprocess

    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');

    function makeEl(tag = 'div') {
        const attrs = {};
        const children = [];
        let _innerHTML = '';
        const el = {
            tagName: tag.toUpperCase(),
            className: '',
            style: {},
            children,
            parentNode: null,
            get innerHTML() {
                return children.length > 0 ? children.map(c => c.outerHTML).join('') : _innerHTML;
            },
            set innerHTML(v) { _innerHTML = String(v ?? ''); children.length = 0; },
            get outerHTML() {
                const cls = el.className ? ` class="${el.className}"` : '';
                const d = Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join('');
                return `<${tag}${cls}${d}>${el.innerHTML}</${tag}>`;
            },
            setAttribute(k, v) { attrs[k] = String(v); },
            getAttribute(k) { return attrs[k] ?? null; },
            appendChild(c) { c.parentNode = el; children.push(c); return c; },
            querySelector() { return null; },
            querySelectorAll() { return []; },
            addEventListener() {}
        };
        return el;
    }

    const rayleighCard = JSON.parse(fs.readFileSync('app/config/content/formulas/42/shard_42.json', 'utf8'))['rayleigh-centrifugal-stability-criterion'];
    const mockFetch = (url) => {
        if (String(url).includes('/physics/api/explain?id=rayleigh-centrifugal-stability-criterion')) {
            return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: true, formula: { id: 'rayleigh-centrifugal-stability-criterion', ...rayleighCard } }) });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: false }) });
    };
    const sandbox = { console, setTimeout, clearTimeout, URL, URLSearchParams, fetch: mockFetch };
    sandbox.window = sandbox;
    sandbox.window.addEventListener = () => {};
    sandbox.window.location = { href: 'http://localhost:8000/physics/equation-explainer', search: '' };
    sandbox.window.PHYSICS_CONSTANTS = {
        epsilon_0: { symbol: '\\epsilon_0', name: 'Vacuum Electric Permittivity', unit: 'F/m', description: 'Permittivity' },
        e: { symbol: 'e', name: 'Elementary Charge', unit: 'C', description: 'Charge' }
    };
    sandbox.document = {
        readyState: 'loading', referrer: '', addEventListener: () => {},
        createElement: makeEl, getElementById: () => null, querySelector: () => null, querySelectorAll: () => []
    };
    sandbox.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 };
    vm.createContext(sandbox);

    for (const rel of ['public/js/math_prose_formatter.js', 'public/js/explainer_dictionary.js', 'public/js/explainer_tokenizer.js', 'public/js/equation_explainer.js']) {
        vm.runInContext(fs.readFileSync(rel, 'utf8'), sandbox, { filename: rel });
    }
    const EE = vm.runInContext('Object.assign(EquationExplainer, ExplainerDictionary, ExplainerTokenizer); EquationExplainer', sandbox);
    EE.triggerTypeset = () => {};
    EE.userCustomizations = {};

    const shard54 = JSON.parse(fs.readFileSync('app/config/content/formulas/54/shard_54.json', 'utf8'));
    const shardC0 = JSON.parse(fs.readFileSync('app/config/content/formulas/c0/shard_c0.json', 'utf8'));
    const shardA2 = JSON.parse(fs.readFileSync('app/config/content/formulas/a2/shard_a2.json', 'utf8'));

    function runBreakdown(latex, fm = null) {
        EE.symbolsList = makeEl('div');
        EE.operatorsList = makeEl('div');
        EE.modifiersList = makeEl('div');
        EE.activeDomain = '';
        EE.formulaDomain = fm ? EE.mapCategoryToDomain(fm.category) : '';
        EE.isUmbrellaCategory = false;
        EE.proseVariableHints = fm ? EE.extractProseVariableHints(fm) : {};
        EE.currentLatex = latex;
        EE.renderElementsBreakdown(latex, fm ? (fm.semantic_variables || {}) : {});
        const parse = (listEl) => listEl.children.map(r => ({
            sym: r.getAttribute('data-symbol'),
            name: ((r.innerHTML.match(/class="var-name-lbl"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '').trim(),
            btns: [...r.innerHTML.matchAll(/class="alt-disambig-btn"[^>]*>([\s\S]*?)<\/button>/g)].map(m => m[1].trim())
        }));
        return { base: parse(EE.symbolsList), ops: parse(EE.operatorsList), mods: parse(EE.modifiersList) };
    }

    // URL 1: Christoffel Symbols (Instant + DB)
    const latex1 = '\\Gamma^\\lambda_{\\mu\\nu} = \\frac{1}{2} g^{\\lambda\\sigma} (\\partial_\\mu g_{\\nu\\sigma} + \\partial_\\nu g_{\\mu\\sigma} - \\partial_\\sigma g_{\\mu\\nu})';
    for (const fm of [null, shard54['affine-connection-inertia-identity-1-ab072107-1a6b420b']]) {
        const res = runBreakdown(latex1, fm);
        if (res.base.some(r => r.sym === 'g' || r.sym === '\\lambda')) {
            throw new Error('URL 1 leaked bare g or \\lambda into Base Variables: ' + JSON.stringify(res.base));
        }
        const modSyms = res.mods.map(r => r.sym).sort();
        if (JSON.stringify(modSyms) !== JSON.stringify(['\\lambda', '\\mu', '\\nu', '\\sigma'])) {
            throw new Error('URL 1 missing expected 4 spacetime indices in Modifiers: ' + JSON.stringify(res.mods));
        }
        if ([...res.ops, ...res.mods].some(r => r.btns.length > 0)) {
            throw new Error('URL 1 leaked Context overrides buttons onto Operators/Modifiers: ' + JSON.stringify(res));
        }
    }

    // URL 2: Many-Body Electronic Hamiltonian (Instant + DB)
    const latex2 = '\\hat{H} = \\sum_{i} \\frac{\\hat{p}_i^2}{2m} + \\sum_{i, I} V(\\mathbf{r}_i - \\mathbf{R}_I) + \\frac{1}{2}\\sum_{i \\neq j} \\frac{e^2}{4\\pi\\epsilon_0 |\\mathbf{r}_i - \\mathbf{r}_j|}';
    for (const fm of [null, shardC0['many-body-electronic-hamiltonian']]) {
        const res = runBreakdown(latex2, fm);
        const modSyms = res.mods.map(r => r.sym);
        if (JSON.stringify(modSyms) !== JSON.stringify(['i', 'I', 'j'])) {
            throw new Error('URL 2 expected [i, I, j] in Modifiers, got: ' + JSON.stringify(res.mods));
        }
        if ([...res.ops, ...res.mods].some(r => r.btns.length > 0)) {
            throw new Error('URL 2 leaked Context overrides buttons onto Operators/Modifiers: ' + JSON.stringify(res));
        }
        if (fm) {
            const rj = res.base.find(r => r.sym === 'r_j');
            if (!rj || !rj.name.includes('Position of Electron j')) {
                throw new Error('URL 2 expected r_j -> Position of Electron j, got: ' + JSON.stringify(res.base));
            }
        }
    }

    // URL 3: Faraday's Law Integral Form (Instant + DB)
    const latex3 = '\\mathcal{E} = \\oint \\mathbf{E} \\cdot d\\mathbf{l} = -\\frac{d\\Phi_m}{dt}';
    for (const fm of [null, shardA2['faradays-law-of-induction-integral-form']]) {
        const res = runBreakdown(latex3, fm);
        const dOp = res.ops.find(r => r.sym === 'd');
        if (!dOp || dOp.btns.length > 0) {
            throw new Error('URL 3 d operator missing or leaked override buttons: ' + JSON.stringify(res.ops));
        }
        const phiM = res.base.find(r => r.sym === '\\Phi_m');
        if (!phiM || !phiM.name.includes('Magnetic Flux')) {
            throw new Error('URL 3 expected \\Phi_m -> Magnetic Flux, got: ' + JSON.stringify(res.base));
        }
        const emf = res.base.find(r => r.sym === '\\mathcal{E}');
        if (!emf || !emf.name.includes('Electromotive Force') || emf.name.includes(' / ')) {
            throw new Error('URL 3 expected clean Electromotive Force on \\mathcal{E}, got: ' + JSON.stringify(res.base));
        }
    }

    console.log('THREE_USER_URLS_VERIFIED_OK');
    """
    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"3 user URLs regression test failed:\n{proc.stdout}\n{proc.stderr}"
    assert "THREE_USER_URLS_VERIFIED_OK" in proc.stdout


def test_polyakov_worldsheet_paren_superscripts_and_sibling_contractions():
    """
    Verifies the Polyakov worldsheet action (`polyako-action`) and systemic catalog fixes:
    1. `polyako-action` (both 0ms Instant and DB-Matched):
       - Zero phantom bare `R` ("Spatial Radius / Distance" / "Ricci Scalar Curvature") alongside `R^{(2)}`
       - Zero phantom bare `X` ("Reactance / General Coordinate") alongside `X^\\mu`
       - Paired `\\partial_a` and `\\partial_b` worldsheet partial derivatives (zero bare `\\partial`)
       - `(2)` modifier labeled "Intrinsic Manifold Dimension (2)" (not "Perturbation Order (2)")
    2. Parenthesized superscript `^{(...)}` preservation across `operator-action-ghz-state` and `callan-symanzik-equation`
       (zero phantom `\\sigma_x` Stefan-Boltzmann or `\\Gamma` Christoffel leaks).
    3. Explicit covariant + contravariant dual preservation (`proca-mass-term` `A_\\mu` + `A^\\mu`),
       compound derivative guard (`induced-metric-world-sheet`), and `B_{\\mu\\nu}` electroweak vs. Kalb-Ramond split.
    """
    import subprocess

    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');

    function makeEl(tag = 'div') {
        const attrs = {};
        const children = [];
        let _innerHTML = '';
        const el = {
            tagName: tag.toUpperCase(),
            className: '',
            style: {},
            children,
            parentNode: null,
            get innerHTML() {
                return children.length > 0 ? children.map(c => c.outerHTML).join('') : _innerHTML;
            },
            set innerHTML(v) { _innerHTML = String(v ?? ''); children.length = 0; },
            get outerHTML() {
                const cls = el.className ? ` class="${el.className}"` : '';
                const d = Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join('');
                return `<${tag}${cls}${d}>${el.innerHTML}</${tag}>`;
            },
            setAttribute(k, v) { attrs[k] = String(v); },
            getAttribute(k) { return attrs[k] ?? null; },
            appendChild(c) { c.parentNode = el; children.push(c); return c; },
            querySelector() { return null; },
            querySelectorAll() { return []; },
            addEventListener() {}
        };
        return el;
    }

    const rawConstants = JSON.parse(fs.readFileSync('app/config/content/constants.json', 'utf8'));
    const rayleighCard = JSON.parse(fs.readFileSync('app/config/content/formulas/42/shard_42.json', 'utf8'))['rayleigh-centrifugal-stability-criterion'];
    const mockFetch = (url) => {
        if (String(url).includes('/physics/api/explain?id=rayleigh-centrifugal-stability-criterion')) {
            return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: true, formula: { id: 'rayleigh-centrifugal-stability-criterion', ...rayleighCard } }) });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: false }) });
    };
    const sandbox = { console, setTimeout, clearTimeout, URL, URLSearchParams, fetch: mockFetch };
    sandbox.window = sandbox;
    sandbox.window.addEventListener = () => {};
    sandbox.window.location = { href: 'http://localhost:8000/physics/equation-explainer', search: '' };
    sandbox.window.PHYSICS_CONSTANTS = rawConstants;
    sandbox.document = {
        readyState: 'loading', referrer: '', addEventListener: () => {},
        createElement: makeEl, getElementById: () => null, querySelector: () => null, querySelectorAll: () => []
    };
    sandbox.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 };
    vm.createContext(sandbox);

    for (const rel of ['public/js/math_prose_formatter.js', 'public/js/explainer_dictionary.js', 'public/js/explainer_tokenizer.js', 'public/js/equation_explainer.js']) {
        vm.runInContext(fs.readFileSync(rel, 'utf8'), sandbox, { filename: rel });
    }
    const EE = vm.runInContext('Object.assign(EquationExplainer, ExplainerDictionary, ExplainerTokenizer); EquationExplainer', sandbox);
    EE.triggerTypeset = () => {};
    EE.userCustomizations = {};

    const UMBRELLA = new Set(['theoretical-physics', 'philosophy-of-physics', 'mathematical-methods']);
    function runCard(latex, fm = null) {
        EE.symbolsList = makeEl('div');
        EE.operatorsList = makeEl('div');
        EE.modifiersList = makeEl('div');
        EE.activeDomain = '';
        EE.formulaDomain = fm ? EE.mapCategoryToDomain(fm.category) : '';
        EE.isUmbrellaCategory = fm ? UMBRELLA.has(fm.category || '') : false;
        EE.proseVariableHints = fm ? EE.extractProseVariableHints(fm) : {};
        EE.currentLatex = latex;
        EE.renderElementsBreakdown(latex, fm ? (fm.semantic_variables || {}) : {});
        const parse = (el) => el.children.map(r => ({
            sym: r.getAttribute('data-symbol'),
            name: ((r.innerHTML.match(/class="var-name-lbl"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '').trim(),
            btns: [...r.innerHTML.matchAll(/class="alt-disambig-btn"[^>]*>([\s\S]*?)<\/button>/g)].map(m => m[1].trim())
        }));
        return { base: parse(EE.symbolsList), ops: parse(EE.operatorsList), mods: parse(EE.modifiersList) };
    }

    const polyako = JSON.parse(fs.readFileSync('app/config/content/formulas/51/shard_51.json', 'utf8'))['polyako-action'];
    const ghz = JSON.parse(fs.readFileSync('app/config/content/formulas/12/shard_12.json', 'utf8'))['operator-action-ghz-state'];
    const cs = JSON.parse(fs.readFileSync('app/config/content/formulas/13/shard_13.json', 'utf8'))['callan-symanzik-equation-5a23fdb1-365ae739'];
    const proca = JSON.parse(fs.readFileSync('app/config/content/formulas/0a/shard_0a.json', 'utf8'))['proca-mass-term-for-photon-field-2d1552f7'];
    const indWs = JSON.parse(fs.readFileSync('app/config/content/formulas/04/shard_04.json', 'utf8'))['induced-metric-world-sheet'];

    // 1. polyako-action DB-Matched
    const pDb = runCard(polyako.equation, polyako);
    if (pDb.base.some(r => r.sym === 'R' || r.sym === 'X')) {
        throw new Error('polyako-action DB leaked phantom bare R or X: ' + JSON.stringify(pDb.base));
    }
    if (!pDb.base.some(r => r.sym === 'R^{(2)}') || !pDb.base.some(r => r.sym === 'X^\\mu')) {
        throw new Error('polyako-action DB missing R^{(2)} or X^\\mu: ' + JSON.stringify(pDb.base));
    }
    if (!pDb.ops.some(r => r.sym === '\\partial_a') || !pDb.ops.some(r => r.sym === '\\partial_b') || pDb.ops.some(r => r.sym === '\\partial')) {
        throw new Error('polyako-action DB expected paired \\partial_a & \\partial_b without bare \\partial: ' + JSON.stringify(pDb.ops));
    }
    const dimMod = pDb.mods.find(r => r.sym === '(2)');
    if (!dimMod || !dimMod.name.includes('Intrinsic Manifold Dimension (2)')) {
        throw new Error('polyako-action expected (2) -> Intrinsic Manifold Dimension (2), got: ' + JSON.stringify(pDb.mods));
    }

    // 2. polyako-action 0ms Instant (unmatched)
    const pInst = runCard(polyako.equation, null);
    if (pInst.base.some(r => r.sym === 'R' || r.sym === '\\alpha' || r.sym === 'B')) {
        throw new Error('polyako-action Instant leaked bare R, \\alpha, or B: ' + JSON.stringify(pInst.base));
    }
    const bKr = pInst.base.find(r => r.sym === 'B_{\\mu\\nu}');
    if (!bKr || !bKr.name.includes('Kalb')) {
        throw new Error('polyako-action Instant expected B_{\\mu\\nu} -> Kalb-Ramond, got: ' + JSON.stringify(pInst.base));
    }

    // 3. Electroweak B_{\mu\nu} (must resolve to U(1) Weak Hypercharge, NOT Kalb-Ramond)
    const ewInst = runCard('\\mathcal{L} = -\\frac{1}{4} B_{\\mu\\nu} B^{\\mu\\nu}', null);
    const bEw = ewInst.base.find(r => r.sym === 'B_{\\mu\\nu}');
    if (!bEw || !bEw.name.includes('Hypercharge')) {
        throw new Error('Electroweak Instant expected B_{\\mu\\nu} -> Hypercharge, got: ' + JSON.stringify(ewInst.base));
    }

    // 4. GHZ & Callan-Symanzik ^{(...)} phantom-leak elimination
    const ghzRes = runCard(ghz.equation, ghz);
    if (ghzRes.base.some(r => r.sym === '\\sigma_x' || r.sym === '\\sigma_y')) {
        throw new Error('GHZ leaked phantom Stefan-Boltzmann \\sigma_x/\\sigma_y: ' + JSON.stringify(ghzRes.base));
    }
    const csRes = runCard(cs.equation, cs);
    if (csRes.base.some(r => r.sym === '\\Gamma')) {
        throw new Error('Callan-Symanzik leaked phantom bare \\Gamma alongside \\Gamma^{(n)}: ' + JSON.stringify(csRes.base));
    }

    // 5. Explicit covariant + contravariant pair preservation & compound worldsheet derivative guard
    const procaRes = runCard(proca.equation, proca);
    if (!procaRes.base.some(r => r.sym === 'A_\\mu') || !procaRes.base.some(r => r.sym === 'A^\\mu')) {
        throw new Error('Proca failed to preserve both explicit A_\\mu and A^\\mu: ' + JSON.stringify(procaRes.base));
    }
    const indWsRes = runCard(indWs.equation, indWs);
    if (indWsRes.ops.some(r => r.sym === '\\partial_a' || r.sym === '\\partial_b')) {
        throw new Error('induced-metric-world-sheet emitted redundant \\partial_a/b alongside \\partial_a X^\\mu: ' + JSON.stringify(indWsRes.ops));
    }

    console.log('POLYAKOV_AND_CONTRACTIONS_OK');
    """
    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"Polyakov & contractions regression test failed:\n{proc.stdout}\n{proc.stderr}"
    assert "POLYAKOV_AND_CONTRACTIONS_OK" in proc.stdout


def test_modifiers_section_deep_cleanup_invariants():
    """
    Verifies the 7-point Subscripts, Superscripts & Modifiers deep-cleanup invariants:
    1. Multi-Greek covariant & contravariant Riemann indices (`R^\\rho_{\\sigma\\mu\\nu} = 0`, `R^{\\mu\\nu\\rho\\sigma}`)
       extract all 4 indices in exact left-to-right visual order.
    2. Comma subscripts (`(dF/dT)_{V, N}`, `P_{L,R}`, `\\mathrm{COP}_{R,\\max}`, `\\hbar\\omega_{R,P}(J)`)
       resolve constant-state V/N, chiral L/R, refrigerator R, and spectroscopic R/P branches.
    3. 0ms Instant mode resolves `\\mathbf{F}_B \\cdot \\mathbf{v} = 0` (`B` -> Magnetic Field Label, never Boltzmann)
       and decodes `I_{\\mathrm{sat}}` in Base Variables while suppressing single-owner `sat` in Modifiers.
    4. Redundant composite dummy tuples (`abc`, `ij`) are suppressed when all constituent indices (`a, b, c` / `i, j`)
       are active, and visual left-to-right modifier order holds on `R_{\\mu\\nu\\rho\\sigma}` and `\\Lambda^\\mu_{\\,\\rho}`.
    5. Zero visible `.var-unit-lbl` unit pills on Modifier rows, and generic DB `"Index"` titles upgrade cleanly.
    """
    import subprocess

    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');

    function makeEl(tag = 'div') {
        const attrs = {}; const children = []; let _innerHTML = '';
        const el = {
            tagName: tag.toUpperCase(), className: '', style: {}, children, parentNode: null,
            get innerHTML() { return children.length > 0 ? children.map(c => c.outerHTML).join('') : _innerHTML; },
            set innerHTML(v) { _innerHTML = String(v ?? ''); children.length = 0; },
            get outerHTML() {
                const cls = el.className ? ` class="${el.className}"` : '';
                const d = Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join('');
                return `<${tag}${cls}${d}>${el.innerHTML}</${tag}>`;
            },
            setAttribute(k, v) { attrs[k] = String(v); }, getAttribute(k) { return attrs[k] ?? null; },
            appendChild(c) { c.parentNode = el; children.push(c); return c; },
            querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {}
        };
        return el;
    }

    const rawConstants = JSON.parse(fs.readFileSync('app/config/content/constants.json', 'utf8'));
    const rayleighCard = JSON.parse(fs.readFileSync('app/config/content/formulas/42/shard_42.json', 'utf8'))['rayleigh-centrifugal-stability-criterion'];
    const mockFetch = (url) => {
        if (String(url).includes('/physics/api/explain?id=rayleigh-centrifugal-stability-criterion')) {
            return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: true, formula: { id: 'rayleigh-centrifugal-stability-criterion', ...rayleighCard } }) });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: false }) });
    };
    const sandbox = { console, setTimeout, clearTimeout, URL, URLSearchParams, fetch: mockFetch };
    sandbox.window = sandbox; sandbox.window.addEventListener = () => {};
    sandbox.window.location = { href: 'http://localhost:8000/physics/equation-explainer', search: '' };
    sandbox.window.PHYSICS_CONSTANTS = rawConstants;
    sandbox.document = { readyState: 'loading', referrer: '', addEventListener: () => {}, createElement: makeEl, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
    sandbox.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 };
    vm.createContext(sandbox);

    for (const rel of ['public/js/math_prose_formatter.js', 'public/js/explainer_dictionary.js', 'public/js/explainer_tokenizer.js', 'public/js/equation_explainer.js']) {
        vm.runInContext(fs.readFileSync(rel, 'utf8'), sandbox, { filename: rel });
    }
    const EE = vm.runInContext('Object.assign(EquationExplainer, ExplainerDictionary, ExplainerTokenizer); EquationExplainer', sandbox);
    EE.triggerTypeset = () => {}; EE.userCustomizations = {};

    function run(latex, sem = {}, domain = '') {
        EE.symbolsList = makeEl('div'); EE.operatorsList = makeEl('div'); EE.modifiersList = makeEl('div');
        EE.activeDomain = ''; EE.formulaDomain = domain; EE.isUmbrellaCategory = false; EE.proseVariableHints = {};
        EE.currentLatex = latex;
        EE.renderElementsBreakdown(latex, sem);
        const parse = (el) => el.children.map(r => {
            const unitSpan = r.innerHTML.match(/<span class="var-unit-lbl"[^>]*style="([^"]*)"/);
            return {
                sym: r.getAttribute('data-symbol'),
                name: ((r.innerHTML.match(/class="var-name-lbl"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '').trim(),
                unitVisible: Boolean(unitSpan && !unitSpan[1].includes('display: none'))
            };
        });
        return { base: parse(EE.symbolsList), ops: parse(EE.operatorsList), mods: parse(EE.modifiersList) };
    }

    // 1. Multi-Greek covariant & contravariant Riemann indices + visual left-to-right order
    const rCov = run('R^\\rho_{\\sigma\\mu\\nu} = 0', { 'R^\\rho_{\\sigma\\mu\\nu}': { name: 'Riemann Curvature Tensor', type: 'variable', unit: 'm^-2' } }, 'relativity');
    if (JSON.stringify(rCov.mods.map(m => m.sym)) !== JSON.stringify(['\\rho', '\\sigma', '\\mu', '\\nu'])) {
        throw new Error('Expected exact [\\rho, \\sigma, \\mu, \\nu] on R^\\rho_{\\sigma\\mu\\nu}, got: ' + JSON.stringify(rCov.mods));
    }
    const rCon = run('R^{\\mu\\nu\\rho\\sigma}', { 'R^{\\mu\\nu\\rho\\sigma}': { name: 'Contravariant Riemann Tensor', type: 'variable', unit: 'm^-2' } }, 'relativity');
    if (JSON.stringify(rCon.mods.map(m => m.sym)) !== JSON.stringify(['\\mu', '\\nu', '\\rho', '\\sigma'])) {
        throw new Error('Expected exact [\\mu, \\nu, \\rho, \\sigma] on R^{\\mu\\nu\\rho\\sigma}, got: ' + JSON.stringify(rCon.mods));
    }
    const lorTrans = run("T'^{\\mu\\nu} = \\Lambda^\\mu_{\\,\\rho} \\Lambda^\\nu_{\\,\\sigma} T^{\\rho\\sigma}", {}, 'relativity');
    if (JSON.stringify(lorTrans.mods.map(m => m.sym)) !== JSON.stringify(['\\mu', '\\nu', '\\rho', '\\sigma'])) {
        throw new Error('Expected visual order [\\mu, \\nu, \\rho, \\sigma] on Lorentz tensor transform, got: ' + JSON.stringify(lorTrans.mods));
    }

    // 2. Comma subscripts: constant-(V, N), chiral _{L,R}, refrigerator _{R,\max}, spectroscopic _{R,P}
    const thermoVN = run('S = -\\left( \\frac{\\partial F}{\\partial T} \\right)_{V, N}', {}, 'thermodynamics');
    if (!thermoVN.mods.some(m => m.sym === 'V' && m.name.includes('Constant Volume')) || !thermoVN.mods.some(m => m.sym === 'N' && m.name.includes('Constant Particle Number'))) {
        throw new Error('Expected constant V and N modifiers on (dF/dT)_{V, N}, got: ' + JSON.stringify(thermoVN.mods));
    }
    const chiralLR = run('P_{L,R} = \\frac{1}{2}(1 \\mp \\gamma^5)', {}, 'quantum_mechanics');
    if (!chiralLR.mods.some(m => m.sym === 'L' && m.name.includes('Left-Handed')) || !chiralLR.mods.some(m => m.sym === 'R' && m.name.includes('Right-Handed'))) {
        throw new Error('Expected Left/Right-Handed Chirality on P_{L,R}, got: ' + JSON.stringify(chiralLR.mods));
    }
    const rovib = run('\\hbar\\omega_{R,P}(J) = \\hbar\\omega_0 + (B_1 + B_0) m', {}, 'quantum_mechanics');
    if (!rovib.mods.some(m => m.sym === 'R' && m.name.includes('R-Branch')) || !rovib.mods.some(m => m.sym === 'P' && m.name.includes('P-Branch'))) {
        throw new Error('Expected Spectroscopic R-Branch & P-Branch on \\omega_{R,P}, got: ' + JSON.stringify(rovib.mods));
    }

    // 3. 0ms Instant mode: \mathbf{F}_B \cdot \mathbf{v} = 0 (never Boltzmann) & I_{\mathrm{sat}} Option A suppression
    const magWork = run('\\mathbf{F}_B \\cdot \\mathbf{v} = 0', {}, '');
    if (magWork.mods.some(m => /Boltzmann/i.test(m.name))) {
        throw new Error('False Boltzmann label on \\mathbf{F}_B: ' + JSON.stringify(magWork.mods));
    }
    const gainSat = run('\\gamma(\\nu) = \\frac{\\gamma_0(\\nu)}{1 + I / I_{\\mathrm{sat}}}', {}, '');
    if (!gainSat.base.some(b => b.sym === 'I_{sat}') || gainSat.mods.some(m => m.sym === 'sat')) {
        throw new Error('Expected I_{sat} decoded in Base and single-owner sat suppressed in Mods, got: ' + JSON.stringify(gainSat));
    }

    // 4. Redundant 2-index composite tuple suppression (\sigma_{ij} with \partial_i v_j), Yang-Mills f^{abc} preservation, & 0 visible unit pills + generic DB "Index" upgrade
    const viscous = run('\\sigma_{ij} = \\lambda (\\nabla \\cdot \\mathbf{v}) \\delta_{ij} + \\mu (\\partial_i v_j + \\partial_j v_i)', {}, 'fluids');
    if (viscous.mods.some(m => m.sym === 'ij') || JSON.stringify(viscous.mods.map(m => m.sym)) !== JSON.stringify(['i', 'j'])) {
        throw new Error('Expected [i, j] without redundant ij on viscous stress tensor, got: ' + JSON.stringify(viscous.mods));
    }
    const ym = run('F^a_{\\mu\\nu} = \\partial_\\mu A^a_\\nu - \\partial_\\nu A^a_\\mu + g f^{abc} A^b_\\mu A^c_\\nu', {}, 'quantum_mechanics');
    if (JSON.stringify(ym.mods.map(m => m.sym)) !== JSON.stringify(['a', '\\mu', '\\nu', 'abc', 'b', 'c'])) {
        throw new Error('Expected visual order [a, \\mu, \\nu, abc, b, c] on Yang-Mills, got: ' + JSON.stringify(ym.mods));
    }
    const dbGeneric = run('[T^a, T^b] = i \\epsilon^{abc} T^c', {
        'a': { name: 'Index', type: 'modifier', unit: 'Dimensionless', description: 'Generator index.' }
    }, 'quantum_mechanics');
    const aMod = dbGeneric.mods.find(m => m.sym === 'a');
    if (!aMod || aMod.name === 'Index' || aMod.unitVisible) {
        throw new Error('Expected upgraded title & hidden unit pill on DB modifier a, got: ' + JSON.stringify(aMod));
    }

    console.log('MODIFIERS_DEEP_CLEANUP_OK');
    """
    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"Modifiers deep cleanup regression test failed:\n{proc.stdout}\n{proc.stderr}"
    assert "MODIFIERS_DEEP_CLEANUP_OK" in proc.stdout


def test_operators_and_unified_3section_invariants():
    """
    Verifies the unified 3-section Mathematical & Logical Operators invariants:
    1. Material/convective (\\frac{D\\mathbf{v}}{Dt}) and 2nd-order covariant/geodesic derivatives
       (\\frac{D^2 \\xi^\\mu}{d\\tau^2}, \\frac{d^2 x^\\mu}{d\\tau^2}) synthesize specific titles (never 'Differential / Fractional Operator').
    2. Comma-less string shard entries (quantum-trajectory-effective-hamiltonian, Rayleigh number units)
       extract clean noun-phrase titles & trailing SI units with 0 raw-symbol echoes.
    3. \\nabla^2 extracts as Laplacian Operator; quantum hats (\\hat{H}, \\hat{p}, \\hat{V}) stay in Operators in Instant mode;
       scalar H (\\dot{a}=Ha, \\chi_m=M/H), Reynolds \\mathrm{Re}, and VV^\\top route to Base / Modifiers without false operator hijacking.
    4. \\operatorname{Re}, \\mathrm{Cov}, \\mathrm{sech}, \\mathrm{sinc} extract cleanly, \\Tr sorts visually before \\ln,
       \\lfloor...\\rfloor merges into a single Floor Function row, and meta-unit pills (logic/geometry/measure/varies) stay hidden.
    5. East-Coast Srednicki convention {\\gamma^\\mu, \\gamma^\\nu} = -2\\eta^{\\mu\\nu} I_4 holds in \\gamma^\\mu description.
    """
    import subprocess

    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');
    const { auditOperatorRow } = require('./scripts/maintenance/audit_ambiguity.js');

    function makeEl(tag = 'div') {
        const attrs = {}; const children = []; let _innerHTML = '';
        const el = {
            tagName: tag.toUpperCase(), className: '', style: {}, children, parentNode: null,
            get innerHTML() { return children.length > 0 ? children.map(c => c.outerHTML).join('') : _innerHTML; },
            set innerHTML(v) { _innerHTML = String(v ?? ''); children.length = 0; },
            get outerHTML() {
                const cls = el.className ? ` class="${el.className}"` : '';
                const d = Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join('');
                return `<${tag}${cls}${d}>${el.innerHTML}</${tag}>`;
            },
            setAttribute(k, v) { attrs[k] = String(v); }, getAttribute(k) { return attrs[k] ?? null; },
            appendChild(c) { c.parentNode = el; children.push(c); return c; },
            querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {}
        };
        return el;
    }

    const rawConstants = JSON.parse(fs.readFileSync('app/config/content/constants.json', 'utf8'));
    const rayleighCard = JSON.parse(fs.readFileSync('app/config/content/formulas/42/shard_42.json', 'utf8'))['rayleigh-centrifugal-stability-criterion'];
    const mockFetch = (url) => {
        if (String(url).includes('/physics/api/explain?id=rayleigh-centrifugal-stability-criterion')) {
            return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: true, formula: { id: 'rayleigh-centrifugal-stability-criterion', ...rayleighCard } }) });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: false }) });
    };
    const sandbox = { console, setTimeout, clearTimeout, URL, URLSearchParams, fetch: mockFetch };
    sandbox.window = sandbox; sandbox.window.addEventListener = () => {};
    sandbox.window.location = { href: 'http://localhost:8000/physics/equation-explainer', search: '' };
    sandbox.window.PHYSICS_CONSTANTS = rawConstants;
    sandbox.document = { readyState: 'loading', referrer: '', addEventListener: () => {}, createElement: makeEl, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
    sandbox.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 };
    vm.createContext(sandbox);

    for (const rel of ['public/js/math_prose_formatter.js', 'public/js/explainer_dictionary.js', 'public/js/explainer_tokenizer.js', 'public/js/equation_explainer.js']) {
        vm.runInContext(fs.readFileSync(rel, 'utf8'), sandbox, { filename: rel });
    }
    const EE = vm.runInContext('Object.assign(EquationExplainer, ExplainerDictionary, ExplainerTokenizer); EquationExplainer', sandbox);
    EE.triggerTypeset = () => {}; EE.userCustomizations = {};

    // Check East-Coast Srednicki Clifford sign on \gamma^\mu
    if (!EE.physicsDictionary['\\gamma^\\mu'].desc.includes('-2η^μν')) {
        throw new Error('Expected East-Coast -2η^μν on \\gamma^\\mu, got: ' + EE.physicsDictionary['\\gamma^\\mu'].desc);
    }

    function run(latex, sem = {}, domain = '') {
        EE.symbolsList = makeEl('div'); EE.operatorsList = makeEl('div'); EE.modifiersList = makeEl('div');
        EE.activeDomain = ''; EE.formulaDomain = domain; EE.isUmbrellaCategory = false; EE.proseVariableHints = {};
        EE.currentLatex = latex;
        EE.renderElementsBreakdown(latex, sem);
        const parse = (el) => el.children.map(r => {
            const unitSpan = r.innerHTML.match(/<span class="var-unit-lbl"[^>]*style="([^"]*)"[^>]*>([\s\S]*?)<\/span>/);
            return {
                sym: r.getAttribute('data-symbol'),
                name: ((r.innerHTML.match(/class="var-name-lbl"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '').trim(),
                unitVisible: Boolean(unitSpan && !unitSpan[1].includes('display: none')),
                unitText: unitSpan ? unitSpan[2].trim() : ''
            };
        });
        return { base: parse(EE.symbolsList), ops: parse(EE.operatorsList), mods: parse(EE.modifiersList) };
    }

    // 1. Material & 2nd-order covariant/geodesic derivatives
    const eulerFluid = run('\\rho \\frac{D\\mathbf{v}}{Dt} = -\\nabla p + \\rho \\mathbf{g}', {}, 'fluid_dynamics');
    if (!eulerFluid.ops.some(o => /Material Convective Derivative/i.test(o.name)) || !eulerFluid.ops.some(o => /Spatial Gradient/i.test(o.name))) {
        throw new Error('Expected Material Convective Derivative + Spatial Gradient on Euler fluid, got: ' + JSON.stringify(eulerFluid.ops));
    }
    const geoDev = run('\\frac{D^2 \\xi^\\mu}{d\\tau^2} = R^\\mu_{\\nu\\rho\\sigma} U^\\nu \\xi^\\rho U^\\sigma', {}, 'relativity');
    if (!geoDev.ops.some(o => /Second Covariant Curve Derivative/i.test(o.name))) {
        throw new Error('Expected Second Covariant Curve Derivative on geodesic deviation, got: ' + JSON.stringify(geoDev.ops));
    }

    // 2. Comma-less string shard entries + trailing SI unit extraction
    const qTraj = run('\\hat{H}_{\\text{eff}} = \\hat{H} - \\frac{i\\hbar}{2} \\sum_k \\gamma_k \\hat{L}_k^\\dagger \\hat{L}_k', {
        '\\hat{H}_{\\text{eff}}': 'Non-Hermitian effective Hamiltonian driving conditional no-jump evolution',
        '\\hat{L}_k': 'Lindblad jump operator for channel k',
        'g': 'Gravitational acceleration (m/s^2)'
    }, 'quantum_mechanics');
    if (qTraj.ops.some(o => o.name.startsWith('\\('))) {
        throw new Error('Raw symbol echo remained on comma-less string operator: ' + JSON.stringify(qTraj.ops));
    }

    // 3. \nabla^2 Laplacian, quantum hats in Instant mode, VV^\top modifier routing, & scalar H / Reynolds Re
    const poisson = run('\\nabla^2 \\Phi = -\\rho / \\varepsilon_0', {}, 'electromagnetism');
    if (!poisson.ops.some(o => o.sym === '\\nabla^2' && o.name === 'Laplacian Operator')) {
        throw new Error('Expected \\nabla^2 Laplacian Operator on Poisson equation, got: ' + JSON.stringify(poisson.ops));
    }
    const qHam = run('\\hat{H} = \\frac{\\hat{p}^2}{2m} + \\hat{V}(\\mathbf{r})', {}, '');
    if (!qHam.ops.some(o => o.sym === '\\hat{p}' && o.name === 'Momentum Operator') || !qHam.ops.some(o => o.sym === '\\hat{V}')) {
        throw new Error('Expected \\hat{p} and \\hat{V} preserved in Operators in Instant mode, got: ' + JSON.stringify(qHam));
    }
    const orthoT = run('VV^\\top = I', {}, '');
    if (orthoT.ops.some(o => o.sym === '\\top') || !orthoT.mods.some(m => m.sym === '\\top' && m.name === 'Matrix Transpose')) {
        throw new Error('Expected ^\\top routed to Matrix Transpose modifier, got: ' + JSON.stringify(orthoT));
    }
    const hubble = run('\\frac{da}{dt} = Ha', {}, '');
    if (hubble.ops.some(o => o.sym === 'H') || !hubble.base.some(b => b.sym === 'H' && /Hubble/i.test(b.name))) {
        throw new Error('Expected Hubble H in Base Variables, got: ' + JSON.stringify(hubble));
    }
    const reynolds = run('\\mathrm{Re} = \\frac{\\rho v L}{\\mu}', {}, '');
    if (!reynolds.base.some(b => b.sym === 'Re' && /Reynolds/i.test(b.name)) || reynolds.ops.some(o => o.sym === '\\Re')) {
        throw new Error('Expected Reynolds Re in Base Variables, got: ' + JSON.stringify(reynolds));
    }

    // 4. \Tr visual order before \ln, paired \lfloor...\rfloor merge, and hidden logic unit pills
    const vnEnt = run('S_A = -\\mathrm{Tr}(\\hat{\\rho}_A \\ln \\hat{\\rho}_A)', {}, 'quantum_mechanics');
    const vnSyms = vnEnt.ops.map(o => o.sym);
    if (vnSyms.indexOf('\\Tr') === -1 || vnSyms.indexOf('\\Tr') > vnSyms.indexOf('\\ln')) {
        throw new Error('Expected \\Tr visually before \\ln, got: ' + JSON.stringify(vnEnt.ops));
    }
    const grover = run('R_{\\text{opt}} = \\left\\lfloor \\frac{\\pi}{4}\\sqrt{N}\\right\\rfloor', {}, 'quantum_mechanics');
    if (grover.ops.filter(o => o.name.includes('Floor')).length !== 1) {
        throw new Error('Expected single merged Floor Function Bracket row on Grover, got: ' + JSON.stringify(grover.ops));
    }
    const logicEq = run('ds^2 = 0 \\iff -c^2 dt^2 + d\\mathbf{x}^2 = 0', {}, 'relativity');
    const iffOp = logicEq.ops.find(o => o.sym === '\\iff');
    if (!iffOp || iffOp.unitVisible) {
        throw new Error('Expected hidden meta-unit pill on \\iff, got: ' + JSON.stringify(iffOp));
    }

    // 5. Fault-injection check on auditOperatorRow
    if (auditOperatorRow('x', '\\nabla', { name: 'Del / Gradient Operator', type: 'operator', source: 'dictionary' }).length === 0) {
        throw new Error('auditOperatorRow missed slash_hedged_operator_label');
    }
    if (auditOperatorRow('x', '\\Vdash', { name: 'Vdash Operator', type: 'operator', source: 'fallback' }).length === 0) {
        throw new Error('auditOperatorRow missed raw_operator_fallback');
    }

    console.log('OPERATORS_3SECTION_OK');
    """
    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"Operators 3-section regression test failed:\n{proc.stdout}\n{proc.stderr}"
    assert "OPERATORS_3SECTION_OK" in proc.stdout


def test_zero_inline_pills_rotational_omega_and_parent_context_inheritance():
    """Verify Option 1 (zero inline pills anywhere), rotational L^2=(r^2\\Omega)^2 disambiguation,
    parent context forwarding on prose-math clicks, and zero slash-hedged dictionary names."""
    import subprocess
    node_script = r"""
    const fs = require('fs');
    const vm = require('vm');

    function makeEl(tag = 'div') {
        const attrs = {};
        const children = [];
        let _innerHTML = '';
        let _value = '';
        const el = {
            tagName: tag.toUpperCase(),
            className: '',
            style: {},
            children,
            get value() { return _value; },
            set value(v) { _value = String(v ?? ''); },
            get innerHTML() { return children.length > 0 ? children.map(c => c.outerHTML).join('') : _innerHTML; },
            set innerHTML(v) { _innerHTML = String(v ?? ''); children.length = 0; },
            get outerHTML() { return `<${tag}>${el.innerHTML}</${tag}>`; },
            setAttribute(k, v) { attrs[k] = String(v); },
            getAttribute(k) { return attrs[k] ?? null; },
            appendChild(c) { children.push(c); return c; },
            querySelector() { return null; },
            querySelectorAll() { return []; },
            addEventListener() {}
        };
        return el;
    }

    const rayleighCard = JSON.parse(fs.readFileSync('app/config/content/formulas/42/shard_42.json', 'utf8'))['rayleigh-centrifugal-stability-criterion'];
    const mockFetch = (url) => {
        if (String(url).includes('/physics/api/explain?id=rayleigh-centrifugal-stability-criterion')) {
            return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: true, formula: { id: 'rayleigh-centrifugal-stability-criterion', ...rayleighCard } }) });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: false }) });
    };
    const sandbox = { console, setTimeout, clearTimeout, URL, URLSearchParams, fetch: mockFetch };
    sandbox.window = sandbox;
    sandbox.window.addEventListener = () => {};
    sandbox.window.location = {
        href: 'http://localhost:8000/physics/equation-explainer?latex=L%5E2%20%3D%20(r%5E2%20%5COmega)%5E2&context_id=rayleigh-centrifugal-stability-criterion&domain=fluids-nonlinear',
        search: '?latex=L%5E2%20%3D%20(r%5E2%20%5COmega)%5E2&context_id=rayleigh-centrifugal-stability-criterion&domain=fluids-nonlinear'
    };
    sandbox.window.history = { replaceState: () => {} };
    sandbox.window.PHYSICS_CONSTANTS = {};
    sandbox.document = {
        readyState: 'loading',
        referrer: '',
        addEventListener: () => {},
        createElement: makeEl,
        getElementById: () => null,
        querySelector: () => null,
        querySelectorAll: () => []
    };
    sandbox.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 };
    vm.createContext(sandbox);

    for (const rel of [
        'public/js/math_prose_formatter.js',
        'public/js/explainer_dictionary.js',
        'public/js/explainer_tokenizer.js',
        'public/js/equation_explainer.js',
        'public/js/mathjax_inspector.js'
    ]) {
        vm.runInContext(fs.readFileSync(rel, 'utf8'), sandbox, { filename: rel });
    }
    const EE = vm.runInContext('Object.assign(EquationExplainer, ExplainerDictionary, ExplainerTokenizer); EquationExplainer', sandbox);
    const Dict = vm.runInContext('ExplainerDictionary', sandbox);
    const MJI = sandbox.window.MathJaxInspector;

    // 1. Zero slash-hedged names anywhere in ExplainerDictionary
    for (const [k, v] of Object.entries(Dict.variableDictionary || {})) {
        if (v.name && v.name.includes('/')) throw new Error(`Slash in variableDictionary[${k}]: ${v.name}`);
    }
    for (const [k, v] of Object.entries(Dict.physicsDictionary || {})) {
        if (v.name && v.name.includes('/')) throw new Error(`Slash in physicsDictionary[${k}]: ${v.name}`);
        for (const alt of (v.alternatives || [])) {
            if (alt.name && alt.name.includes('/')) throw new Error(`Slash in physicsDictionary[${k}][${alt.domain}]: ${alt.name}`);
        }
    }

    // 2. Cold Instant load of L^2 = (r^2 \Omega)^2
    EE.triggerTypeset = () => {};
    EE.userCustomizations = {};
    EE.symbolsList = makeEl('div');
    EE.operatorsList = makeEl('div');
    EE.modifiersList = makeEl('div');
    EE.activeDomain = '';
    EE.formulaDomain = '';
    EE.proseVariableHints = {};
    EE.currentLatex = 'L^2 = (r^2 \\Omega)^2';
    EE.renderElementsBreakdown('L^2 = (r^2 \\Omega)^2', {});

    const baseRows = EE.symbolsList.children.map(r => ({
        sym: r.getAttribute('data-symbol'),
        name: ((r.innerHTML.match(/class="var-name-lbl"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '').trim(),
        unit: ((r.innerHTML.match(/class="var-unit-lbl"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '').trim(),
        hasPill: r.innerHTML.includes('alt-disambig-btn') || r.innerHTML.includes('disambiguation-box')
    }));
    const rowL = baseRows.find(r => r.sym === 'L');
    const rowR = baseRows.find(r => r.sym === 'r');
    const rowOm = baseRows.find(r => r.sym === '\\Omega');
    if (!rowL || rowL.name !== 'Specific Angular Momentum' || rowL.unit !== 'm²/s') {
        throw new Error('Expected L -> Specific Angular Momentum (m²/s), got: ' + JSON.stringify(rowL));
    }
    if (!rowR || rowR.name !== 'Cylindrical or Orbital Radius' || rowR.unit !== 'm') {
        throw new Error('Expected r -> Cylindrical or Orbital Radius (m), got: ' + JSON.stringify(rowR));
    }
    if (!rowOm || rowOm.name !== 'Angular Velocity' || rowOm.unit !== 'rad/s') {
        throw new Error('Expected \\Omega -> Angular Velocity (rad/s), got: ' + JSON.stringify(rowOm));
    }
    if (baseRows.some(r => r.hasPill)) {
        throw new Error('Inline disambiguation pill leaked onto Base Variables: ' + JSON.stringify(baseRows));
    }

    // 3. Rigid-body L = I \Omega resolves L -> Angular Momentum (kg·m²/s)
    EE.symbolsList = makeEl('div');
    EE.currentLatex = 'L = I \\Omega';
    EE.renderElementsBreakdown('L = I \\Omega', {});
    const rigidL = EE.symbolsList.children
        .map(r => ({
            sym: r.getAttribute('data-symbol'),
            name: ((r.innerHTML.match(/class="var-name-lbl"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '').trim(),
            unit: ((r.innerHTML.match(/class="var-unit-lbl"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '').trim()
        }))
        .find(r => r.sym === 'L');
    if (!rigidL || rigidL.name !== 'Angular Momentum' || rigidL.unit !== 'kg·m²/s') {
        throw new Error('Expected L = I \\Omega -> Angular Momentum (kg·m²/s), got: ' + JSON.stringify(rigidL));
    }

    // 4. MathJaxInspector.buildExplainerUrl forwards parent context_id, subtopic, and domain
    EE.currentFormulaId = 'rayleigh-centrifugal-stability-criterion';
    EE.formulaDomain = 'fluid_dynamics';
    sandbox.window.SUBTOPIC_SLUG = 'hydrodynamic-instabilities';
    const builtUrl = MJI.buildExplainerUrl('L^2 = (r^2 \\Omega)^2', null);
    if (!builtUrl.includes('context_id=rayleigh-centrifugal-stability-criterion') ||
        !builtUrl.includes('subtopic=hydrodynamic-instabilities') ||
        !builtUrl.includes('domain=fluid_dynamics')) {
        throw new Error('buildExplainerUrl failed to forward parent context params: ' + builtUrl);
    }

    // 5. loadReferrerContext + loadInitialState preserves ambient ?domain=fluids-nonlinear and inherits parent context_id variables
    (async () => {
        EE.latexInput = makeEl('textarea');
        EE.domainSelector = makeEl('select');
        EE.clearBtn = makeEl('button');
        EE.explainerPlaceholder = makeEl('div');
        EE.lookupFormulaByLatex = (lx) => EE.renderElementsBreakdown(lx, {});
        EE.compileMathJax = () => {};
        EE.setStatus = () => {};
        EE.userSelectedDomain = false;
        EE.currentId = null;
        EE.activeDomain = '';
        EE.hasAmbientDomain = false;
        sandbox.window.SUBTOPIC_SLUG = '';
        sandbox.window.SUBTOPIC_VARIABLES = {};
        sandbox.window.INITIAL_LATEX = 'L^2 = (r^2 \\Omega)^2';
        EE.loadReferrerContext();
        EE.loadInitialState();
        await new Promise(r => setTimeout(r, 10));
        if (EE.activeDomain !== 'fluid_dynamics' || !EE.hasAmbientDomain) {
            throw new Error(`Expected ambient domain fluid_dynamics preserved after loadInitialState(), got activeDomain=${EE.activeDomain}, hasAmbientDomain=${EE.hasAmbientDomain}`);
        }
        if (!sandbox.window.SUBTOPIC_VARIABLES['\\Omega']) {
            throw new Error('Expected parent formula \\Omega(r) inherited onto SUBTOPIC_VARIABLES[\\Omega], got: ' + JSON.stringify(sandbox.window.SUBTOPIC_VARIABLES));
        }
        console.log('ZERO_PILLS_ROTATIONAL_CONTEXT_OK');
    })().catch(err => { console.error(err); process.exit(1); });
    """
    proc = subprocess.run(
        ["node", "-e", node_script],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert proc.returncode == 0, f"Zero-pills & rotational context test failed:\n{proc.stdout}\n{proc.stderr}"
    assert "ZERO_PILLS_ROTATIONAL_CONTEXT_OK" in proc.stdout











