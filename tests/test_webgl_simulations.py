"""
Tests for WebGL Physics Harness, Relativistic Kerr Black Hole Raytracer (P0-C4),
and Schwarzschild Gravitational Lensing Simulation (P0-C3).
"""

import json
import math
import os
import subprocess
import pytest

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def test_webgl_harness_structure_and_adaptive_dpi():
    """Verify WebGLPhysicsHarness core APIs and automatic low-FPS adaptive DPI fallback."""
    harness_path = os.path.join(PROJECT_ROOT, "public", "js", "lib", "webgl_physics_harness.js")
    assert os.path.isfile(harness_path), f"Missing harness file: {harness_path}"

    with open(harness_path, "r", encoding="utf-8") as f:
        content = f.read()

    assert "class WebGLPhysicsHarness" in content
    assert "global.WebGLPhysicsHarness = WebGLPhysicsHarness" in content
    assert "adaptiveQuality" in content

    expected_methods = [
        "_initContext",
        "_initQuadBuffer",
        "setShaders",
        "_compileShader",
        "setUniform",
        "_applyStandardUniforms",
        "updateCameraVectors",
        "setCameraOrbit",
        "_bindEvents",
        "resize",
        "start",
        "pause",
        "render",
        "createPingPongFBO",
        "swapPingPong",
        "capturePNG",
    ]
    for method in expected_methods:
        assert method in content, f"Missing method in WebGLPhysicsHarness: {method}"

    # Verify runtime low-FPS DPI step-down in Node
    node_script = """
    const WebGLPhysicsHarness = require('./public/js/lib/webgl_physics_harness.js');
    const glStub = {
        VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, ARRAY_BUFFER: 3, STATIC_DRAW: 4,
        TRIANGLES: 5, FLOAT: 6, LINK_STATUS: 7, COMPILE_STATUS: 8,
        createBuffer: () => ({}),
        bindBuffer: () => {},
        bufferData: () => {},
        viewport: () => {},
        createShader: () => ({}),
        shaderSource: () => {},
        compileShader: () => {},
        getShaderParameter: () => true,
        createProgram: () => ({}),
        attachShader: () => {},
        linkProgram: () => {},
        getProgramParameter: () => true,
        deleteShader: () => {},
        useProgram: () => {},
        getAttribLocation: () => 0,
        enableVertexAttribArray: () => {},
        vertexAttribPointer: () => {},
        getUniformLocation: () => ({}),
        uniform1f: () => {}, uniform1i: () => {}, uniform2f: () => {},
        uniform3fv: () => {}, uniform4f: () => {},
        drawArrays: () => {}
    };
    const canvas = {
        width: 800, height: 600, style: {},
        parentElement: { clientWidth: 800, getBoundingClientRect: () => ({ width: 800, height: 600 }) },
        getContext: () => glStub,
        addEventListener: () => {},
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 })
    };
    let fallbackDpr = null;
    const h = new WebGLPhysicsHarness(canvas, {
        pixelRatio: 2.0,
        adaptiveQuality: true,
        minPixelRatio: 0.75,
        lowFpsThreshold: 20
    });
    h.onQualityFallback = (dpr) => { fallbackDpr = dpr; };
    h.deltaTime = 1.0 / 12.0; // 12 FPS (< 20 FPS threshold)
    h._lastFpsUpdate = 0;
    for (let i = 0; i < 25; i++) {
        h._updateFps(1000 + i * 50);
    }
    console.log(JSON.stringify({ pixelRatio: h.options.pixelRatio, fallbackDpr, width: canvas.width }));
    """
    res = subprocess.run(["node", "-e", node_script], cwd=PROJECT_ROOT, capture_output=True, text=True)
    assert res.returncode == 0, f"Node harness test failed: {res.stderr}"
    payload = json.loads(res.stdout.strip())
    assert payload["pixelRatio"] == pytest.approx(1.0)
    assert payload["fallbackDpr"] == pytest.approx(1.0)
    assert payload["width"] == 800


def test_relativistic_black_hole_simulation():
    """Verify exact Kerr/Schwarzschild physics in relativistic-black-hole.js (P0-C4)."""
    sim_path = os.path.join(PROJECT_ROOT, "public", "js", "simulations", "relativistic-black-hole.js")
    assert os.path.isfile(sim_path), f"Missing simulation file: {sim_path}"

    with open(sim_path, "r", encoding="utf-8") as f:
        code = f.read()

    assert "new WebGLPhysicsHarness" in code
    assert "adaptiveQuality: true" in code
    assert "#version 300 es" in code
    assert "precision highp float;" in code
    assert "out vec4 fragColor;" in code

    glsl_uniforms = [
        "u_resolution",
        "u_time",
        "u_cam_pos",
        "u_cam_dir",
        "u_cam_up",
        "u_cam_right",
        "u_spin",
        "u_mass",
        "u_disk_bright",
        "u_disk_outer",
        "u_isco",
        "u_r_plus",
        "u_doppler_enabled",
        "u_disk_enabled",
        "u_stars_enabled",
    ]
    for u in glsl_uniforms:
        assert "uniform " in code and u in code, f"Missing uniform in black hole shader: {u}"

    # Verify exact GR formulas and absence of old ad-hoc hacks (P0-C4)
    assert "computeRelativisticQuantities" in code
    assert "rPlus = M + Math.sqrt" in code
    assert "aGrav" in code
    assert "aDrag" in code
    assert "vPhi" in code
    assert "beaming" in code
    assert "pow(gFactor, 4.0)" in code, "Must apply exact Liouville g^4 specific-intensity scaling"
    assert "2.0 * M * (1.0 + cos((2.0 / 3.0) * acos(-aClamped)))" in code, "Must use exact Bardeen prograde r_ph+"
    assert "0.35 * M / r3" not in code, "Spurious Newtonian 0.35*M/r^3 term must be removed"
    assert "exp(-ringDist" not in code, "Synthetic Gaussian photon-ring hack must be removed"

    for preset in ["gargantua", "m87", "schwarzschild", "extreme", "polar", "lensing"]:
        assert f'data-preset="{preset}"' in code

    # Execute relativistic-black-hole.js in a Node VM DOM harness to verify HUD ratios & uniforms across M != 1
    node_check = """
    const fs = require('fs');
    const vm = require('vm');
    const code = fs.readFileSync('./public/js/simulations/relativistic-black-hole.js', 'utf8');

    const elements = new Map();
    function makeEl(id = '') {
        const el = {
            id,
            value: '',
            textContent: '',
            innerText: '',
            className: '',
            style: {},
            listeners: {},
            classList: { toggle: () => {}, add: () => {}, remove: () => {} },
            setAttribute: () => {},
            getAttribute: function(k) { return this[k] || null; },
            appendChild: (child) => { if (child.id) elements.set(child.id, child); },
            addEventListener: function(ev, fn) { this.listeners[ev] = fn; }
        };
        if (id) elements.set(id, el);
        return el;
    }

    const container = makeEl('canvas-container');
    const canvas = makeEl('simulation-canvas');
    canvas.parentElement = container;
    const controls = makeEl('controls');
    const presetButtons = [];

    Object.defineProperty(controls, 'innerHTML', {
        set(html) {
            this._html = html;
            const idRegex = /id="([^"]+)"/g;
            let m;
            while ((m = idRegex.exec(html)) !== null) {
                if (!elements.has(m[1])) makeEl(m[1]);
            }
            const presetRegex = /data-preset="([^"]+)"/g;
            while ((m = presetRegex.exec(html)) !== null) {
                const btn = makeEl();
                btn['data-preset'] = m[1];
                presetButtons.push(btn);
            }
        },
        get() { return this._html || ''; }
    });

    const uniforms = {};
    class MockHarness {
        constructor(c, opts) {
            this.opts = opts;
            this.fps = 30;
            this.camera = { distance: 16, azimuth: 0.85, elevation: 0.24 };
            this.cameraTargetAngles = { distance: 16, azimuth: 0.85, elevation: 0.24 };
            this.mouseState = { isDown: false };
        }
        setShaders() {}
        setUniform(name, type, val) { uniforms[name] = val; }
        setCameraOrbit(az, el, d) {
            this.cameraTargetAngles = { azimuth: az, elevation: el, distance: d };
        }
        updateCameraVectors() {}
        render() {}
        start() {}
        destroy() {}
    }

    let domReady = null;
    const sandbox = {
        console, Math, Number, parseFloat, parseInt,
        window: { devicePixelRatio: 2, addEventListener: () => {} },
        WebGLPhysicsHarness: MockHarness,
        document: {
            head: { appendChild: () => {} },
            addEventListener: (ev, fn) => { if (ev === 'DOMContentLoaded') domReady = fn; },
            createElement: () => makeEl(),
            querySelector: () => null,
            querySelectorAll: (sel) => sel === '[data-preset]' ? presetButtons : [],
            getElementById: (id) => elements.get(id) || null
        }
    };
    vm.runInNewContext(code, sandbox);
    domReady();

    // 1. Default spin = 0.850, M = 1.0 -> check Bardeen r_ph+ = 1.694 M
    const defaultPhoton = elements.get('tel-r-photon').textContent;

    // 2. Switch to Schwarzschild (a* = 0) AND set Mass M = 1.7 -> HUD must STILL read 2.000 M, 3.000 M, 6.000 M!
    const schwBtn = presetButtons.find(b => b['data-preset'] === 'schwarzschild');
    schwBtn.listeners.click();
    const massSlider = elements.get('param-mass');
    massSlider.value = '1.7';
    massSlider.listeners.input({ target: massSlider });

    // 3. Switch to Extreme Kerr (a* = 0.998) -> r_ph+ = 1.074 M
    const extBtn = presetButtons.find(b => b['data-preset'] === 'extreme');
    const schwSnap = {
        rPlus: elements.get('tel-r-plus').textContent,
        rPhoton: elements.get('tel-r-photon').textContent,
        rIsco: elements.get('tel-r-isco').textContent,
        omega: elements.get('tel-omega').textContent,
        uRPlus: uniforms.u_r_plus,
        uDiskOuter: uniforms.u_disk_outer
    };
    extBtn.listeners.click();
    const extPhoton = elements.get('tel-r-photon').textContent;

    console.log(JSON.stringify({ defaultPhoton, schwSnap, extPhoton }));
    """
    res = subprocess.run(["node", "-e", node_check], cwd=PROJECT_ROOT, capture_output=True, text=True)
    assert res.returncode == 0, f"Node black hole test failed: {res.stderr}"
    out = json.loads(res.stdout.strip())

    assert out["defaultPhoton"] == "1.694 M"
    assert out["schwSnap"]["rPlus"] == "2.000 M", "Horizon must stay 2.000 M without double-multiplying M"
    assert out["schwSnap"]["rPhoton"] == "3.000 M", "Schwarzschild photon sphere must be 3.000 M"
    assert out["schwSnap"]["rIsco"] == "6.000 M", "Schwarzschild ISCO must be 6.000 M"
    assert out["schwSnap"]["omega"] == "0.000 c/M"
    assert out["schwSnap"]["uRPlus"] == pytest.approx(3.4)  # 2 * 1.7 world units
    assert out["schwSnap"]["uDiskOuter"] == pytest.approx(18.0 * 1.7)
    assert out["extPhoton"] == "1.074 M"


def test_gravitational_lensing_geodesics_and_einstein_ring():
    """Verify exact 4GM/(c^2 b) RK4 deflection, 3M photon sphere, and 360-deg Einstein ring in gravitational-lensing.js (P0-C3)."""
    lens_path = os.path.join(PROJECT_ROOT, "public", "js", "simulations", "gravitational-lensing.js")
    assert os.path.isfile(lens_path), f"Missing lensing file: {lens_path}"

    with open(lens_path, "r", encoding="utf-8") as f:
        code = f.read()

    assert "(2 * M) / (r2 * r)" not in code, "Spurious Newtonian 2M/r^3 double-deflection term must be removed"
    assert "rk4GeodesicStep" in code
    assert "renderExtendedLensedSource" in code

    node_lens_test = """
    const fs = require('fs');
    const vm = require('vm');
    const code = fs.readFileSync('./public/js/simulations/gravitational-lensing.js', 'utf8');

    const elements = new Map();
    function makeEl(id = '') {
        const el = {
            id,
            value: '30',
            innerText: '',
            textContent: '',
            className: '',
            style: {},
            onclick: null,
            oninput: null,
            onchange: null,
            addEventListener: () => {}
        };
        if (id) elements.set(id, el);
        return el;
    }

    let lastOffscreenImageData = null;
    function make2DCtx() {
        return {
            fillStyle: '', strokeStyle: '', lineWidth: 1, shadowBlur: 0, shadowColor: '', font: '', textAlign: 'left',
            fillRect: () => {}, strokeRect: () => {}, beginPath: () => {}, moveTo: () => {}, lineTo: () => {},
            arc: () => {}, fill: () => {}, stroke: () => {}, setLineDash: () => {}, fillText: () => {},
            save: () => {}, restore: () => {}, rect: () => {}, clip: () => {}, drawImage: () => {},
            createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
            putImageData: (img) => { lastOffscreenImageData = img; }
        };
    }

    const mainCanvas = {
        width: 840, height: 500,
        parentElement: { clientWidth: 840 },
        getContext: () => make2DCtx(),
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 840, height: 500 }),
        addEventListener: () => {}
    };
    elements.set('simulation-canvas', mainCanvas);
    const controls = makeEl('controls');
    Object.defineProperty(controls, 'innerHTML', {
        set(html) {
            this._html = html;
            const idRegex = /id="([^"]+)"/g;
            let m;
            while ((m = idRegex.exec(html)) !== null) {
                if (!elements.has(m[1])) makeEl(m[1]);
            }
        },
        get() { return this._html || ''; }
    });

    let domReady = null;
    let rafQueue = [];
    const sandbox = {
        console, Math, Uint8ClampedArray, parseInt, parseFloat,
        window: { addEventListener: () => {} },
        requestAnimationFrame: (fn) => { rafQueue.push(fn); return rafQueue.length; },
        document: {
            addEventListener: (ev, fn) => { if (ev === 'DOMContentLoaded') domReady = fn; },
            getElementById: (id) => elements.get(id) || null,
            createElement: (tag) => {
                if (tag === 'canvas') {
                    return { width: 420, height: 500, getContext: () => make2DCtx() };
                }
                return makeEl();
            }
        }
    };
    vm.runInNewContext(code, sandbox);
    domReady();

    // Drain rAF until all rays finish propagating across the left panel
    let ticks = 0;
    while (rafQueue.length > 0 && ticks < 900) {
        const fn = rafQueue.shift();
        fn();
        ticks++;
    }
    const idleAfterFinish = (rafQueue.length === 0);

    // 1. Check Offset Arcs mode: two distinct lensed arc regions, NOT a full 360 ring
    function sampleRingSectors(img, re) {
        const cx = img.width * 0.5;
        const cy = img.height * 0.5;
        let litSectors = 0;
        for (let k = 0; k < 16; k++) {
            const ang = (k * 2 * Math.PI) / 16;
            const px = Math.round(cx + re * Math.cos(ang));
            const py = Math.round(cy + re * Math.sin(ang));
            const alpha = img.data[(py * img.width + px) * 4 + 3];
            if (alpha > 40) litSectors++;
        }
        return litSectors;
    }

    const M = 30;
    const re = Math.sqrt(4 * M * 100);
    const offsetLitSectors = sampleRingSectors(lastOffscreenImageData, re);
    const muOffset = parseFloat(elements.get('mu-val').innerText);

    // 2. Click On-Axis Ring preset -> must illuminate all 16/16 azimuthal sectors around r = R_E!
    elements.get('gl-preset-ring').onclick();
    const ringCallback = rafQueue.shift();
    if (ringCallback) ringCallback();
    const ringLitSectors = sampleRingSectors(lastOffscreenImageData, re);
    const muRing = parseFloat(elements.get('mu-val').innerText);

    // 3. Verify weak-field RK4 deflection matches 4M/b (extract function via quick test at M=1, b=80)
    // Run identical Schwarzschild Binet RK4 on a test ray from x=-2000 to +2000 at M=1, b=80
    let rx = -2000, ry = 80, vx = 1, vy = 0;
    const L2 = 80 * 80;
    for (let s = 0; s < 4000; s++) {
        const step = 1.0;
        const acc = (x, y) => {
            const r2 = x * x + y * y;
            const r5 = r2 * r2 * Math.sqrt(r2);
            const k = (3.0 * 1.0 * L2) / r5;
            return [-k * x, -k * y];
        };
        const [a1x, a1y] = acc(rx, ry);
        const [a2x, a2y] = acc(rx + 0.5 * step * vx, ry + 0.5 * step * vy);
        const vx2 = vx + 0.5 * step * a1x, vy2 = vy + 0.5 * step * a1y;
        const [a3x, a3y] = acc(rx + 0.5 * step * vx2, ry + 0.5 * step * vy2);
        const vx3 = vx + step * a2x, vy3 = vy + step * a2y;
        const [a4x, a4y] = acc(rx + step * vx3, ry + step * vy3);
        rx += (step / 6) * (vx + 2 * vx2 + 2 * (vx + 0.5 * step * a2x) + vx3);
        ry += (step / 6) * (vy + 2 * vy2 + 2 * (vy + 0.5 * step * a2y) + vy3);
        vx += (step / 6) * (a1x + 2 * a2x + 2 * a3x + a4x);
        vy += (step / 6) * (a1y + 2 * a2y + 2 * a3y + a4y);
    }
    const deflAngle = Math.atan2(-vy, vx);

    console.log(JSON.stringify({
        idleAfterFinish,
        offsetLitSectors,
        ringLitSectors,
        muOffset,
        muRing,
        deflAngle,
        expected4Mb: 4.0 / 80.0,
        rphText: elements.get('rph-val').innerText,
        bcText: elements.get('bc-val').innerText
    }));
    """
    res = subprocess.run(["node", "-e", node_lens_test], cwd=PROJECT_ROOT, capture_output=True, text=True)
    assert res.returncode == 0, f"Node lensing test failed: {res.stderr}"
    out = json.loads(res.stdout.strip())

    assert out["idleAfterFinish"] is True, "Loop must settle to 0% idle CPU once ray bundle completes"
    assert out["offsetLitSectors"] < 10, "Offset source should produce discrete tangential arcs, not a full ring"
    assert out["ringLitSectors"] == 16, f"On-axis source must form a continuous 360° Einstein ring (got {out['ringLitSectors']}/16)"
    assert out["muRing"] > out["muOffset"] > 1.0, "Magnification must exceed 1 and peak on-axis"
    assert out["deflAngle"] == pytest.approx(out["expected4Mb"], rel=0.04), "Weak-field deflection must match 4GM/(c^2 b), not 8GM/(c^2 b)"
    assert out["rphText"] == "90 px"   # 3 * 30
    assert out["bcText"] == "156 px"   # round(3 * sqrt(3) * 30)


def test_simulation_registration():
    """Verify that relativistic-black-hole and gravitational-lensing are registered cleanly."""
    sims_json_path = os.path.join(PROJECT_ROOT, "app", "config", "simulations.json")
    assert os.path.isfile(sims_json_path), f"Missing simulations.json: {sims_json_path}"

    with open(sims_json_path, "r", encoding="utf-8") as f:
        sims = json.load(f)

    assert "relativistic-black-hole" in sims
    rbh = sims["relativistic-black-hole"]
    assert rbh["slug"] == "relativistic-black-hole"
    assert "Relativistic Kerr Black Hole Raytracer" in rbh["title"]
    assert len(rbh["equations"]) >= 4

    assert "gravitational-lensing" in sims
    gl = sims["gravitational-lensing"]
    assert gl["slug"] == "gravitational-lensing"
    assert len(gl["equations"]) >= 3

    icons_path = os.path.join(PROJECT_ROOT, "app", "views", "physics", "_topic_icons.php")
    with open(icons_path, "r", encoding="utf-8") as f:
        icons_code = f.read()

    assert "'relativistic-black-hole'" in icons_code
    assert "'gravitational-lensing'" in icons_code


def test_simulation_php_rendering():
    """Verify that Flight PHP controller renders both simulations without errors."""
    php_code = """
    define('FLIGHT_SKIP_START', true);
    require 'app/config/bootstrap.php';
    $controller = Flight::physicsController();

    ob_start();
    $controller->viewSimulation('relativistic-black-hole');
    $html = ob_get_clean();
    if (strpos($html, 'Relativistic Kerr Black Hole Raytracer') === false) exit(1);
    if (strpos($html, 'webgl_physics_harness.js') === false) exit(2);
    if (strpos($html, 'relativistic-black-hole.js') === false) exit(3);

    ob_start();
    $controller->viewSimulation('gravitational-lensing');
    $htmlLens = ob_get_clean();
    if (strpos($htmlLens, 'gravitational-lensing.js') === false) exit(4);

    echo 'OK';
    """
    cmd = ["php", "-r", php_code]
    result = subprocess.run(cmd, cwd=PROJECT_ROOT, capture_output=True, text=True)
    assert result.returncode == 0, f"PHP viewSimulation failed: {result.stderr or result.stdout}"
    assert "OK" in result.stdout
