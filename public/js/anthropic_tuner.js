/**
 * Anthropic Constant Tuner & Cosmological Scaling Sandbox
 * Real-time scale calculator and multi-viewport visualizer.
 */

// Universe Constant Dials (relative multipliers, standard = 1.0)
let dialG = 1.0;
let dialC = 1.0;
let dialHbar = 1.0;
let dialAlpha = 1.0;
let dialMe = 1.0;
let dialMp = 1.0;

let simAnimationId = null;
let simTime = 0;

// Canvas details (3 tiled scale viewports)
let canvas, ctx;
let atomicCanvas, atomicCtx;
let planetaryCanvas, planetaryCtx;
let stellarCanvas, stellarCtx;

// Orbit Angles for Visualizers
let atomAngle = 0;
let planetAngle = 0;
let starPulse = 0;

// Sliders config
const DIALS = [
    { id: "dial-G", key: "G", label: "Gravitational Constant (G)", min: -3.0, max: 3.0, value: 0.0, step: 0.1, isLog: true, description: "Governs strength of gravitational attraction." },
    { id: "dial-c", key: "c", label: "Speed of Light (c)", min: 0.2, max: 3.0, value: 1.0, step: 0.1, isLog: false, description: "Governs speed limit and mass-energy equivalence." },
    { id: "dial-hbar", key: "hbar", label: "Planck Constant (ℏ)", min: 0.15, max: 4.0, value: 1.0, step: 0.05, isLog: false, description: "Governs quantum fuzziness and uncertainty scale." },
    { id: "dial-alpha", key: "alpha", label: "Fine-Structure Constant (α)", min: 0.05, max: 3.0, value: 1.0, step: 0.05, isLog: false, description: "Governs strength of electromagnetic force (atoms/chemistry)." },
    { id: "dial-me", key: "me", label: "Electron Mass (m_e)", min: 0.1, max: 5.0, value: 1.0, step: 0.1, isLog: false, description: "Governs atomic electron shell mass." },
    { id: "dial-mp", key: "mp", label: "Proton Mass (m_p)", min: 0.1, max: 5.0, value: 1.0, step: 0.1, isLog: false, description: "Governs nuclear mass and gravity scale." }
];

const TUNER_PRESETS = {
    standard: { label: "Standard Universe", summary: "Observed physical constants (1.00×) supporting stable atoms, planetary orbits, and long-lived stars.", G: 1.0, c: 1.0, hbar: 1.0, alpha: 1.0, me: 1.0, mp: 1.0 },
    weak_gravity: { label: "Weak Gravity Universe", summary: "G reduced 100×: planets drift outward and gas clouds struggle to ignite stellar fusion.", G: 0.01, c: 1.0, hbar: 1.0, alpha: 1.0, me: 1.0, mp: 1.0 },
    collapse: { label: "Gravitational Crunch", summary: "G amplified 250×: planetary orbits spiral inward and stellar cores collapse into black holes.", G: 250.0, c: 1.0, hbar: 1.0, alpha: 1.0, me: 1.0, mp: 1.0 },
    quantum_realm: { label: "Macroscopic Quantum Realm", summary: "ℏ amplified 3.5×: atomic orbitals swell and macroscopic wave-packet fuzziness dominates.", G: 1.0, c: 1.0, hbar: 3.5, alpha: 1.0, me: 1.0, mp: 1.0 },
    weak_alpha: { label: "Weak Electromagnetism", summary: "α reduced 5×: atomic binding weakens sharply and chemistry expands to fragile oversized shells.", G: 1.0, c: 1.0, hbar: 1.0, alpha: 0.2, me: 1.0, mp: 1.0 }
};

let activePresetSummary = TUNER_PRESETS.standard.summary;

function setDialContext(text) {
    const readout = document.getElementById("dial-context-readout");
    if (readout) {
        readout.textContent = text;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    atomicCanvas = document.getElementById("tuner-canvas-atomic");
    planetaryCanvas = document.getElementById("tuner-canvas-planetary");
    stellarCanvas = document.getElementById("tuner-canvas-stellar");
    atomicCtx = atomicCanvas ? atomicCanvas.getContext("2d") : null;
    planetaryCtx = planetaryCanvas ? planetaryCanvas.getContext("2d") : null;
    stellarCtx = stellarCanvas ? stellarCanvas.getContext("2d") : null;
    canvas = atomicCanvas || document.getElementById("tuner-canvas");
    ctx = atomicCtx || (canvas ? canvas.getContext("2d") : null);

    // UI actions
    document.getElementById("reset-dials-btn").addEventListener("click", resetToStandard);

    // Preset button listeners
    document.querySelectorAll(".tuner-preset-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            applyPreset(btn.dataset.preset, true);
        });
    });

    // Populate sliders
    renderDials();

    // Resize canvas
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // URL state hydration (deep-linking)
    const urlParams = new URLSearchParams(window.location.search);
    const reqPreset = urlParams.get("preset");
    if (reqPreset && TUNER_PRESETS[reqPreset]) {
        applyPreset(reqPreset, false);
    } else {
        let modified = false;
        if (urlParams.has("G")) { const val = parseFloat(urlParams.get("G")); if (!isNaN(val)) { setDialValue("dial-G", val); dialG = val; modified = true; } }
        if (urlParams.has("c")) { const val = parseFloat(urlParams.get("c")); if (!isNaN(val)) { setDialValue("dial-c", val); dialC = val; modified = true; } }
        if (urlParams.has("hbar")) { const val = parseFloat(urlParams.get("hbar")); if (!isNaN(val)) { setDialValue("dial-hbar", val); dialHbar = val; modified = true; } }
        if (urlParams.has("alpha")) { const val = parseFloat(urlParams.get("alpha")); if (!isNaN(val)) { setDialValue("dial-alpha", val); dialAlpha = val; modified = true; } }
        if (urlParams.has("me")) { const val = parseFloat(urlParams.get("me")); if (!isNaN(val)) { setDialValue("dial-me", val); dialMe = val; modified = true; } }
        if (urlParams.has("mp")) { const val = parseFloat(urlParams.get("mp")); if (!isNaN(val)) { setDialValue("dial-mp", val); dialMp = val; modified = true; } }
        if (modified) {
            document.querySelectorAll(".tuner-preset-btn").forEach(b => b.classList.remove("active"));
        }
    }

    // Initial check & start loop
    recalculateScaling();
    renderTunerFrame();
    startTunerLoop();
});

function resizeCanvas() {
    [atomicCanvas, planetaryCanvas, stellarCanvas].forEach(c => {
        if (c && c.parentElement) {
            c.width = c.parentElement.clientWidth;
            c.height = c.parentElement.clientHeight;
        }
    });
}

function renderDials() {
    const container = document.getElementById("dials-sliders-container");
    container.innerHTML = "";

    DIALS.forEach(dial => {
        const group = document.createElement("div");
        group.className = "control-group";
        
        // Formatted value display
        let displayVal = dial.value;
        if (dial.isLog) {
            displayVal = Math.pow(10, dial.value).toFixed(2);
        } else {
            displayVal = dial.value.toFixed(2);
        }

        group.title = dial.description;
        group.innerHTML = `
            <label for="${dial.id}">
                <span>${dial.label}</span>
                <strong id="val-${dial.id}" style="color: var(--accent-astrophysics);">${displayVal}×</strong>
            </label>
            <input type="range" id="${dial.id}" min="${dial.min}" max="${dial.max}" value="${dial.value}" step="${dial.step}">
        `;
        
        container.appendChild(group);

        const showDialInfo = () => setDialContext(`${dial.label}: ${dial.description}`);
        group.addEventListener("mouseenter", showDialInfo);
        group.addEventListener("focusin", showDialInfo);
        group.addEventListener("mouseleave", () => setDialContext(activePresetSummary));

        // Slider listeners
        document.getElementById(dial.id).addEventListener("input", (e) => {
            showDialInfo();
            let val = parseFloat(e.target.value);
            let absoluteVal = val;
            
            if (dial.isLog) {
                absoluteVal = Math.pow(10, val);
                document.getElementById(`val-${dial.id}`).textContent = `${absoluteVal.toFixed(2)}×`;
            } else {
                document.getElementById(`val-${dial.id}`).textContent = `${val.toFixed(2)}×`;
            }

            // Sync dial variables
            if (dial.id === "dial-G") dialG = absoluteVal;
            if (dial.id === "dial-c") dialC = absoluteVal;
            if (dial.id === "dial-hbar") dialHbar = absoluteVal;
            if (dial.id === "dial-alpha") dialAlpha = absoluteVal;
            if (dial.id === "dial-me") dialMe = absoluteVal;
            if (dial.id === "dial-mp") dialMp = absoluteVal;

            // Clear preset active badge since custom dial was moved
            document.querySelectorAll(".tuner-preset-btn").forEach(b => b.classList.remove("active"));

            // Sync URL parameters
            try {
                const currentUrl = new URL(window.location.href);
                currentUrl.searchParams.delete("preset");
                currentUrl.searchParams.set(dial.key, absoluteVal.toFixed(3));
                window.history.replaceState({}, "", currentUrl.toString());
            } catch (_) {}

            recalculateScaling();
        });
    });
}

function applyPreset(presetKey, updateURL = true) {
    const p = TUNER_PRESETS[presetKey];
    if (!p) return false;

    setDialValue("dial-G", p.G);
    setDialValue("dial-c", p.c);
    setDialValue("dial-hbar", p.hbar);
    setDialValue("dial-alpha", p.alpha);
    setDialValue("dial-me", p.me);
    setDialValue("dial-mp", p.mp);

    dialG = p.G;
    dialC = p.c;
    dialHbar = p.hbar;
    dialAlpha = p.alpha;
    dialMe = p.me;
    dialMp = p.mp;

    document.querySelectorAll(".tuner-preset-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.preset === presetKey);
    });

    activePresetSummary = `${p.label}: ${p.summary}`;
    setDialContext(activePresetSummary);

    if (updateURL) {
        try {
            const currentUrl = new URL(window.location.href);
            currentUrl.searchParams.set("preset", presetKey);
            ["G", "c", "hbar", "alpha", "me", "mp"].forEach(k => currentUrl.searchParams.delete(k));
            window.history.replaceState({}, "", currentUrl.toString());
        } catch (_) {}
    }

    recalculateScaling();
    return true;
}

function setDialValue(dialId, multiplier) {
    const dial = DIALS.find(d => d.id === dialId);
    const input = document.getElementById(dialId);
    if (!dial || !input) return;

    if (dial.isLog) {
        const sliderVal = Math.log10(multiplier);
        input.value = Math.max(dial.min, Math.min(dial.max, sliderVal));
        document.getElementById(`val-${dialId}`).textContent = `${multiplier.toFixed(2)}×`;
    } else {
        input.value = Math.max(dial.min, Math.min(dial.max, multiplier));
        document.getElementById(`val-${dialId}`).textContent = `${multiplier.toFixed(2)}×`;
    }
}

function resetToStandard() {
    applyPreset("standard", true);
}

// Recalculate physical quantities relative to standard values
function recalculateScaling() {
    // Bohr Radius ratio: a0 ∝ ℏ / (α * me * c)
    const bohrRadius = dialHbar / (dialAlpha * dialMe * dialC);
    
    // Rydberg Energy ratio: ER ∝ α² * me * c²
    const rydbergEnergy = Math.pow(dialAlpha, 2) * dialMe * Math.pow(dialC, 2);
    
    // Planck Length ratio: lP ∝ sqrt(G * ℏ / c³)
    const planckLength = Math.sqrt((dialG * dialHbar) / Math.pow(dialC, 3));
    
    // Chandrasekhar Limit ratio: Mch ∝ (ℏ * c / (G * mp²))^(3/2) * mp
    const chLimit = Math.pow((dialHbar * dialC) / (dialG * Math.pow(dialMp, 2)), 1.5) * dialMp;
    
    // Main sequence star lifetime ratio: τms ∝ ℏ² / (G * mp³ * c)
    const starLifetime = Math.pow(dialHbar, 2) / (dialG * Math.pow(dialMp, 3) * dialC);

    // Update Table
    updateTable([
        { name: "Bohr Radius (Size of Atoms)", math: "a_0 \\propto \\frac{\\hbar}{\\alpha m_e c}", ratio: bohrRadius, desc: "Determines physical boundary scale of electron shells." },
        { name: "Rydberg Energy (Atomic Bonds)", math: "E_{\\infty} \\propto \\alpha^2 m_e c^2", ratio: rydbergEnergy, desc: "Determines chemical binding energy and material stability." },
        { name: "Planck Length (Quantum Gravity)", math: "\\ell_P \\propto \\sqrt{\\frac{G \\hbar}{c^3}}", ratio: planckLength, desc: "Minimal spatial scale where general covariance breaks down." },
        { name: "Chandrasekhar Limit (Stellar Collapse)", math: "M_{\\text{Ch}} \\propto \\left(\\frac{\\hbar c}{G m_p^2}\\right)^{3/2} m_p", ratio: chLimit, desc: "Mass threshold for stellar ignition and final black hole collapse." },
        { name: "Stellar Lifetime (Main Sequence)", math: "\\tau_{\\text{ms}} \\propto \\frac{\\hbar^2}{G m_p^3 c}", ratio: starLifetime, desc: "Governs duration of fusion burn in standard hydrogen stars." }
    ]);

    // Check boundaries and output warnings
    checkAnthropicBoundaries(bohrRadius, rydbergEnergy, chLimit, starLifetime);
}

function updateTable(metrics) {
    const tbody = document.getElementById("metrics-tbody");
    tbody.innerHTML = "";

    metrics.forEach(m => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${m.name}</strong></td>
            <td class="math-def">\\[ ${m.math} \\]</td>
            <td class="val-computed">${m.ratio.toExponential(3)}×</td>
            <td style="color: var(--text-muted); font-size: 0.8rem;">${m.desc}</td>
        `;
        tbody.appendChild(tr);
    });

    if (window.MathJax && typeof window.MathJax.typesetPromise === "function") {
        window.MathJax.typesetPromise([tbody]).catch(err => console.warn("MathJax typeset error:", err));
    } else if (typeof window.ensureMathJax === "function") {
        window.ensureMathJax().then(mj => mj && mj.typesetPromise && mj.typesetPromise([tbody])).catch(() => {});
    }
}

// Audits the constants configuration and outputs warning flags
function checkAnthropicBoundaries(bohrRadius, rydbergEnergy, chLimit, starLifetime) {
    const consoleBox = document.getElementById("console-output");
    consoleBox.innerHTML = "";

    const warnings = [];

    // 1. Electromagnetism Boundaries
    if (dialAlpha > 2.2) {
        warnings.push({
            title: "Relativistic Orbit Disintegration",
            desc: "The Fine-Structure Constant (α) is too large. Relativistic nuclear corrections destabilize core electron shells; orbits disintegrate into the nucleus, preventing heavy chemistry."
        });
    } else if (dialAlpha < 0.25) {
        warnings.push({
            title: "Chemical Bond Dissolution",
            desc: "The Fine-Structure Constant (α) is too small. Chemical bond energies (Rydberg scale) are weak, molecules dissolve, and complex chemistry cannot coalesce."
        });
    }

    // 2. Gravity / Stellar Boundaries
    if (dialG > 150.0) {
        warnings.push({
            title: "Instant Black Hole Collapse",
            desc: "Gravity Constant (G) is excessively strong. Stellar mass thresholds (Chandrasekhar Limit) drop, causing all collapsing matter to fall immediately into black holes. Stable planets are crushed."
        });
    } else if (dialG < 0.005) {
        warnings.push({
            title: "Stellar Fusion Deficit",
            desc: "Gravity Constant (G) is too weak. Gas clouds lack the gravitational pressure required to trigger nuclear fusion core ignition. The universe is a cold, dark place."
        });
    }

    // 3. Planck scale
    if (dialHbar > 3.0) {
        warnings.push({
            title: "Macroscopic Quantum Chaos",
            desc: "Planck's Constant (ℏ) is too large. Quantum wave packet spreading and uncertainty effects manifest at macroscopic human scales; fuzzy reality fails coordinate coherence."
        });
    } else if (dialHbar < 0.25) {
        warnings.push({
            title: "Atomic Orbital Collapse",
            desc: "Planck's Constant (ℏ) is too small. Quantum degeneracy pressure fails, causing orbital electrons to fall directly into protons; atoms collapse into point charges."
        });
    }

    // 4. Relativistic Causality
    if (dialC < 0.25) {
        warnings.push({
            title: "Causality Dilatancy Boundary",
            desc: "The speed of light (c) is too slow. Everyday kinetic speeds correspond to relativistic bounds, creating localized time dilation and causality breakdowns that destroy macroscopic structures."
        });
    }

    // 5. Lifespans
    if (starLifetime < 1.0e-5) {
        warnings.push({
            title: "Stellar Flash Burnout",
            desc: "Stellar main sequence lifetimes are too short (less than a few days/hours). Stars exhaust hydrogen fuel in a flash, preventing planetary thermal cycles and biological evolution."
        });
    }

    // Output warnings
    if (warnings.length > 0) {
        warnings.forEach(w => {
            const item = document.createElement("div");
            item.className = "warning-item";
            item.innerHTML = `
                <span class="badge-crit">CRITICAL</span>
                <span><strong>${w.title}</strong>: ${w.desc}</span>
            `;
            consoleBox.appendChild(item);
        });
    } else {
        // Universe is habitable!
        const ok = document.createElement("div");
        ok.className = "console-ok";
        ok.innerHTML = `
            <span style="color: #34d399; font-weight: 700;">&#10003;</span>
            <strong>ANTHROPIC CONGRUENCE UNLOCKED</strong>: The physical dials of this universe are balanced. Stable atomic orbitals, nuclear core fusion, and planetary orbital structures are stable. Life is habitable.
        `;
        consoleBox.appendChild(ok);
    }
}

// Lifecycle & 30 FPS Throttling State
let isTunerInViewport = true;
let isTunerWindowFocused = document.hasFocus ? document.hasFocus() : true;
let lastTunerFrameTime = 0;
const tunerFrameInterval = 1000 / 30;
let tunerLifecycleInitialized = false;

function shouldAnimateTuner() {
    return !document.hidden && isTunerWindowFocused && isTunerInViewport;
}

function startTunerLoop() {
    if (!tunerLifecycleInitialized) {
        tunerLifecycleInitialized = true;
        document.addEventListener("visibilitychange", () => {
            if (document.hidden) stopTunerLoop();
            else startTunerLoop();
        });
        window.addEventListener("focus", () => {
            isTunerWindowFocused = true;
            startTunerLoop();
        });
        window.addEventListener("blur", () => {
            isTunerWindowFocused = false;
            stopTunerLoop();
        });
        if ("IntersectionObserver" in window && canvas) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    isTunerInViewport = entry.isIntersecting;
                    if (isTunerInViewport) startTunerLoop();
                    else stopTunerLoop();
                });
            }, { threshold: 0.05 });
            observer.observe(canvas);
        }
    }

    if (simAnimationId === null && shouldAnimateTuner()) {
        lastTunerFrameTime = 0;
        simAnimationId = requestAnimationFrame(simulationLoop);
    }
}

function stopTunerLoop() {
    if (simAnimationId !== null) {
        cancelAnimationFrame(simAnimationId);
        simAnimationId = null;
    }
}

function renderTunerFrame() {
    if (!atomicCtx || !planetaryCtx || !stellarCtx) return;

    // Orbit incrementers
    atomAngle += 0.05 * (dialC * dialAlpha * dialMe / dialHbar); // Speed scales with constants
    planetAngle += 0.02 * Math.sqrt(dialG * dialMp);
    simTime++;

    // 1. ATOMIC VIEWPORT (Tile I)
    ctx = atomicCtx;
    ctx.clearRect(0, 0, atomicCanvas.width, atomicCanvas.height);
    ctx.fillStyle = "rgba(15, 23, 42, 0.2)";
    ctx.fillRect(0, 0, atomicCanvas.width, atomicCanvas.height);
    drawAtomicViewport(0, 0, atomicCanvas.width, atomicCanvas.height);

    // 2. PLANETARY SYSTEM VIEWPORT (Tile II)
    ctx = planetaryCtx;
    ctx.clearRect(0, 0, planetaryCanvas.width, planetaryCanvas.height);
    ctx.fillStyle = "rgba(15, 23, 42, 0.2)";
    ctx.fillRect(0, 0, planetaryCanvas.width, planetaryCanvas.height);
    drawPlanetaryViewport(0, 0, planetaryCanvas.width, planetaryCanvas.height);

    // 3. STELLAR FUSION VIEWPORT (Tile III)
    ctx = stellarCtx;
    ctx.clearRect(0, 0, stellarCanvas.width, stellarCanvas.height);
    ctx.fillStyle = "rgba(15, 23, 42, 0.2)";
    ctx.fillRect(0, 0, stellarCanvas.width, stellarCanvas.height);
    drawStellarViewport(0, 0, stellarCanvas.width, stellarCanvas.height);
}

// Master Loop (Capped at 30 FPS)
function simulationLoop(timestamp) {
    if (!shouldAnimateTuner()) {
        simAnimationId = null;
        return;
    }

    if (!lastTunerFrameTime) lastTunerFrameTime = timestamp;
    const elapsed = timestamp - lastTunerFrameTime;

    if (elapsed >= tunerFrameInterval) {
        lastTunerFrameTime = timestamp - (elapsed % tunerFrameInterval);
        renderTunerFrame();
    }

    simAnimationId = requestAnimationFrame(simulationLoop);
}

// ATOMIC VIEWPORT
function drawAtomicViewport(x, y, w, h) {
    const cx = x + w / 2;
    const cy = h / 2;
    
    // Label
    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Space Grotesk, sans-serif";
    ctx.fillText("I. ATOMIC ORBIT SCALE", x + 15, 25);

    // Calculate Bohr Radius relative radius
    const bohrRadius = dialHbar / (dialAlpha * dialMe * dialC);
    let r = 55.0 * bohrRadius;

    // Quantum wave packet fuzziness overlay
    const quantumFuzz = dialHbar * 20.0;

    // Draw grid rings
    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI*2);
    ctx.arc(cx, cy, 60, 0, Math.PI*2);
    ctx.arc(cx, cy, 90, 0, Math.PI*2);
    ctx.stroke();

    // Check states
    const isCollapsed = (dialHbar < 0.25);
    const isRelativisticDisintegrating = (dialAlpha > 2.2);

    if (isCollapsed) {
        // Bohr radius collapses, electron sits inside nucleus
        r = 0;
    }

    if (isRelativisticDisintegrating) {
        // Chaotic loop paths
        ctx.strokeStyle = "rgba(239, 68, 68, 0.25)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let t = 0; t < 100; t++) {
            let chaoticR = r * (0.8 + 0.3 * Math.sin(t * 0.1));
            let ca = t * 0.15 + atomAngle * 0.2;
            ctx.lineTo(cx + chaoticR * Math.cos(ca), cy + chaoticR * Math.sin(ca));
        }
        ctx.stroke();

        ctx.fillStyle = "#ef4444";
        ctx.font = "10px monospace";
        ctx.fillText("ORBIT CRUSHED", cx - 40, cy + r + 35);
    } else if (r > 0) {
        // Draw standard orbit
        ctx.strokeStyle = "rgba(100, 255, 218, 0.25)";
        ctx.lineWidth = 1.5;
        
        // Quantum fuzziness aura
        ctx.fillStyle = `rgba(100, 255, 218, ${Math.min(0.08 / dialHbar, 0.25)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, r + quantumFuzz, 0, Math.PI*2);
        ctx.arc(cx, cy, Math.max(r - quantumFuzz, 0), 0, Math.PI*2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI*2);
        ctx.stroke();

        // Draw Electron dot orbiting
        let ex = cx + r * Math.cos(atomAngle);
        let ey = cy + r * Math.sin(atomAngle);
        
        ctx.fillStyle = "#64ffda"; // electron teal
        ctx.shadowColor = "#64ffda";
        ctx.shadowBlur = 10 + quantumFuzz * 0.5;
        ctx.beginPath();
        ctx.arc(ex, ey, 6, 0, Math.PI*2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    // Draw Nucleus (Proton)
    ctx.fillStyle = "#f43f5e"; // red proton
    ctx.shadowColor = "#f43f5e";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI*2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "11px Space Grotesk, sans-serif";
    ctx.fillText(`Atomic Size: ${bohrRadius.toFixed(3)} a₀`, x + 15, h - 15);
}

// PLANETARY SYSTEM VIEWPORT
function drawPlanetaryViewport(x, y, w, h) {
    const cx = x + w / 2;
    const cy = h / 2;

    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Space Grotesk, sans-serif";
    ctx.fillText("II. SOLAR SYSTEM SCALE", x + 15, 25);

    // Circular Keplerian orbit at fixed specific angular momentum: r_orb = l^2 / (G M_*) ∝ G^-1
    // Log-compressed onto viewport so G tuning smoothly contracts/expands the planetary orbit
    const G = dialG;
    let baseOrbitR = 60.0;
    let scaledOrbitR = Math.max(20.0, Math.min(Math.min(w, h) * 0.43, baseOrbitR * Math.pow(G, -0.22)));
    let planetR = scaledOrbitR;

    if (G > 150.0) {
        // Gravity too strong, orbit spirals into collapse
        planetR = Math.max(scaledOrbitR - (simTime * 0.4 % scaledOrbitR), 16);
    } else if (G < 0.005) {
        // Gravity too weak, planet flies out
        planetR = scaledOrbitR + simTime * 1.5;
    }

    // Orbit path
    if (G < 0.005 && planetR > w) {
        // Draw straight flyaway path
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 30, cy - 30);
        ctx.lineTo(cx + w, cy - h);
        ctx.stroke();
    } else if (planetR > 0) {
        ctx.strokeStyle = "rgba(251, 191, 36, 0.2)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, planetR, 0, Math.PI*2);
        ctx.stroke();

        // Planet dot orbiting
        let px = cx + planetR * Math.cos(planetAngle);
        let py = cy + planetR * Math.sin(planetAngle);
        
        ctx.fillStyle = "#3b82f6"; // blue planet
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI*2);
        ctx.fill();
    }

    // Star (Central Sun)
    ctx.fillStyle = "#fbbf24"; // yellow sun
    ctx.shadowColor = "#fbbf24";
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI*2);
    ctx.fill();
    ctx.shadowBlur = 0;

    if (G > 150.0 && planetR <= 16) {
        ctx.fillStyle = "#ef4444";
        ctx.font = "10px monospace";
        ctx.fillText("PLANET COLLAPSED", cx - 45, cy + 35);
    } else if (G < 0.005 && planetR > w) {
        ctx.fillStyle = "#3b82f6";
        ctx.font = "10px monospace";
        ctx.fillText("PLANET ESCAPED", cx - 40, cy + 35);
    }

    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "11px Space Grotesk, sans-serif";
    ctx.fillText(`Relative G: ${dialG.toFixed(3)} G₀`, x + 15, h - 15);
}

// STELLAR FUSION VIEWPORT
function drawStellarViewport(x, y, w, h) {
    const cx = x + w / 2;
    const cy = h / 2;

    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Space Grotesk, sans-serif";
    ctx.fillText("III. STELLAR PRESSURE BALANCE", x + 15, 25);

    // Hydrostatic / quantum degeneracy & radiative support vs gravitational compression (including ħ^3/2 Chandrasekhar scaling)
    const gravityIn = Math.pow(dialG, 1.5) * Math.pow(dialMp, 2);
    const radiationOut = Math.pow(dialHbar, 1.5) * Math.pow(dialC, 1.5) * Math.pow(dialAlpha, 0.5) / Math.pow(dialMe, 0.25);
    
    // Balance ratio
    const ratio = radiationOut / gravityIn;
    
    let starR = 40.0;
    let starColor = "#fbbf24"; // standard gold
    let coreCollapse = false;
    let supernovaExplode = false;

    if (dialG > 150.0) {
        // instant collapse to black hole
        starR = 12.0;
        starColor = "#000000";
        coreCollapse = true;
    } else if (dialG < 0.005) {
        // cold gas cloud
        starR = 60.0;
        starColor = "rgba(59, 130, 246, 0.15)";
    } else if (ratio > 10.0) {
        // Radiation pressure explodes star (supernova)
        starR = 50.0 + (simTime * 2.0 % 80);
        starColor = "#ef4444";
        supernovaExplode = true;
    } else if (ratio < 0.1) {
        // Gravity crushes star (white dwarf / superdense)
        starR = 18.0;
        starColor = "#818cf8"; // blue-violet
    } else {
        // stable orbit/pulse
        starR = 35.0 + 3.0 * Math.sin(simTime * 0.05);
    }

    // Render Star
    if (coreCollapse) {
        // Draw Black Hole singularity
        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.arc(cx, cy, starR, 0, Math.PI*2);
        ctx.fill();
        
        // Draw gravitational lensing aura
        ctx.strokeStyle = "#f97316"; // orange lensing
        ctx.lineWidth = 3;
        ctx.shadowColor = "#f97316";
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(cx, cy, starR + 5, 0, Math.PI*2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = "#f97316";
        ctx.font = "10px monospace";
        ctx.fillText("BLACK HOLE COLLAPSE", cx - 55, cy + starR + 30);
    } else if (supernovaExplode) {
        // Draw expanding plasma shell
        ctx.fillStyle = `rgba(239, 68, 68, ${Math.max(1.0 - (starR-50)/80.0, 0)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, starR, 0, Math.PI*2);
        ctx.fill();

        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, starR, 0, Math.PI*2);
        ctx.stroke();

        ctx.fillStyle = "#ef4444";
        ctx.font = "10px monospace";
        ctx.fillText("SUPERNOVA IN PROGRESS", cx - 60, cy + 80);
    } else {
        // Draw Star Core
        ctx.fillStyle = starColor;
        
        if (dialG >= 0.005) {
            ctx.shadowColor = starColor;
            ctx.shadowBlur = starR * 0.6;
        }
        ctx.beginPath();
        ctx.arc(cx, cy, starR, 0, Math.PI*2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Draw gravity inward arrows
        ctx.strokeStyle = "#f43f5e"; // red inward
        ctx.lineWidth = 1.5;
        drawArrow(cx, cy - starR - 20, cx, cy - starR - 5);
        drawArrow(cx, cy + starR + 20, cx, cy + starR + 5);
        drawArrow(cx - starR - 20, cy, cx - starR - 5, cy);
        drawArrow(cx + starR + 20, cy, cx + starR + 5, cy);

        // Draw pressure outward arrows
        if (dialG >= 0.005) {
            ctx.strokeStyle = "#34d399"; // green outward
            drawArrow(cx, cy - starR + 5, cx, cy - starR + 18);
            drawArrow(cx, cy + starR - 5, cx, cy + starR - 18);
            drawArrow(cx - starR + 5, cy, cx - starR + 18, cy);
            drawArrow(cx + starR - 5, cy, cx + starR + 18, cy);
        }
    }

    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "11px Space Grotesk, sans-serif";
    ctx.fillText(`P_out / P_in: ${ratio.toExponential(2)}`, x + 15, h - 15);
}

function drawArrow(x1, y1, x2, y2) {
    const headlen = 6; // length of head in pixels
    const dx = x2 - x1;
    const dy = y2 - y1;
    const angle = Math.atan2(dy, dx);
    
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x2 - headlen * Math.cos(angle - Math.PI / 6), y2 - headlen * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headlen * Math.cos(angle + Math.PI / 6), y2 - headlen * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
}
