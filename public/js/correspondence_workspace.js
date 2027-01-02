/**
 * Classical-to-Quantum Correspondence Workspace
 * Integrates a Crank-Nicolson quantum solver and Verlet classical integrator.
 */

// Simulation settings
let activeMode = "ehrenfest"; // "ehrenfest" or "phase"
let activePotential = "harmonic"; // "harmonic", "double_well", "barrier"
let simAnimationId = null;
let simTime = 0;

// Physics parameters
let hbar = 0.8;
let mass = 1.0;
let initialX = -2.5;
let initialP = 2.0;
let initialWidth = 0.5;
let potentialScale = 4.0;

// Grids
const N = 120; // Number of spatial grid points
const xMin = -6.0;
const xMax = 6.0;
const dx = (xMax - xMin) / (N - 1);
const xGrid = new Float32Array(N);
const VGrid = new Float32Array(N);

// Quantum State: complex wavefunction ψ represented as two arrays
const psiReal = new Float32Array(N);
const psiImag = new Float32Array(N);

// Classical State
let classX = initialX;
let classP = initialP;

// Canvas details
let canvas, ctx;

// Thomas algorithm helper matrices (preallocated)
const diagReal = new Float32Array(N);
const diagImag = new Float32Array(N);
const rightReal = new Float32Array(N);
const rightImag = new Float32Array(N);

// Wigner/Phase Space details
let phaseParticles = [];
const numPhaseParticles = 120;

// Slider definitions
const SLIDERS_EHRENFEST = [
    { id: "slide-hbar", label: "Planck's Constant (ℏ)", min: 0.1, max: 2.0, value: 0.8, step: 0.05, unit: "", desc: "Smaller ℏ shrinks wave dispersion so ⟨x̂⟩ tracks the classical particle; larger ℏ amplifies tunneling and spreading." },
    { id: "slide-mass", label: "Particle Mass (m)", min: 0.5, max: 3.0, value: 1.0, step: 0.1, unit: "", desc: "Heavier mass suppresses kinetic dispersion and reduces quantum barrier penetration." },
    { id: "slide-p0", label: "Initial Momentum (p₀)", min: -4.0, max: 4.0, value: 2.0, step: 0.2, unit: "", desc: "Sets the initial launch velocity of both the classical point particle and the Gaussian wave packet." },
    { id: "slide-v0", label: "Potential Scale (V₀)", min: 1.0, max: 8.0, value: 4.0, step: 0.5, unit: "", desc: "Scales the restoring well depth or tunneling barrier height V(x)." }
];

const SLIDERS_PHASE = [
    { id: "slide-cat-dist", label: "Schrödinger Cat Separation", min: 1.0, max: 4.0, value: 2.5, step: 0.1, unit: "σ", desc: "Separates two coherent phase-space lobes; wider separation produces rapid negative Wigner interference fringes." },
    { id: "slide-squeeze", label: "Phase Squeezing Factor", min: 0.5, max: 2.0, value: 1.0, step: 0.05, unit: "", desc: "Compresses uncertainty along position while expanding momentum spread, conserving Heisenberg area." }
];

let activeModeSummary = "Ehrenfest's Sandbox: lower ℏ toward 0.15 to watch the quantum packet lock onto the classical dot.";

function setCorrespondenceContext(text) {
    const el = document.getElementById("correspondence-context-readout");
    if (el) el.textContent = text;
}

// Initialize
document.addEventListener("DOMContentLoaded", () => {
    canvas = document.getElementById("correspondence-canvas");
    ctx = canvas.getContext("2d");

    // Initialize coordinate grid
    for (let i = 0; i < N; i++) {
        xGrid[i] = xMin + i * dx;
    }

    // Set UI handlers
    setupUIHandlers();

    // Resize canvas
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Initial setup from URL
    const urlParams = new URLSearchParams(window.location.search);
    const reqMode = urlParams.get("mode");
    const reqPot = urlParams.get("pot") || urlParams.get("potential");

    const validModes = ["ehrenfest", "phase"];
    const targetMode = (reqMode && validModes.includes(reqMode.toLowerCase())) ? reqMode.toLowerCase() : "ehrenfest";

    const potMap = {
        "harmonic": "harmonic",
        "double_well": "double_well",
        "double-well": "double_well",
        "barrier": "barrier",
        "tunneling": "barrier"
    };
    if (reqPot && potMap[reqPot.toLowerCase()]) {
        activePotential = potMap[reqPot.toLowerCase()];
    }

    setMode(targetMode, false);
    if (reqPot && potMap[reqPot.toLowerCase()]) {
        setPotential(potMap[reqPot.toLowerCase()], false);
    }
});

function resizeCanvas() {
    if (canvas) {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = canvas.parentElement.clientHeight;
    }
}

function setupUIHandlers() {
    // Mode toggles
    document.getElementById("mode-btn-ehrenfest").addEventListener("click", () => setMode("ehrenfest"));
    document.getElementById("mode-btn-phase").addEventListener("click", () => setMode("phase"));

    // Potential toggles
    document.querySelectorAll(".pot-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            document.querySelectorAll(".pot-btn").forEach(b => b.classList.remove("active"));
            e.target.classList.add("active");
            setPotential(e.target.getAttribute("data-pot"));
        });
    });

    // Reset button
    document.getElementById("restart-btn").addEventListener("click", () => {
        resetSimulation();
    });

    // 1-click Classical Limit <-> Deep Quantum demo toggle
    const regimeBtn = document.getElementById("btn-regime-toggle");
    if (regimeBtn) {
        regimeBtn.addEventListener("click", () => {
            if (activeMode === "ehrenfest") {
                const el = document.getElementById("slide-hbar");
                if (!el) return;
                const isClassical = parseFloat(el.value) <= 0.25;
                el.value = isClassical ? "1.8" : "0.15";
                el.dispatchEvent(new Event("input", { bubbles: true }));
                resetSimulation();
            } else {
                const el = document.getElementById("slide-cat-dist");
                if (!el) return;
                const isWide = parseFloat(el.value) >= 3.2;
                el.value = isWide ? "1.2" : "3.6";
                el.dispatchEvent(new Event("input", { bubbles: true }));
            }
        });
    }
}

function syncRegimeButton() {
    const regimeBtn = document.getElementById("btn-regime-toggle");
    if (!regimeBtn) return;
    if (activeMode === "ehrenfest") {
        const isClassical = hbar <= 0.25;
        regimeBtn.classList.toggle("is-quantum", isClassical);
        regimeBtn.textContent = isClassical
            ? "Deep Quantum Regime (ℏ = 1.80)"
            : "Classical Limit (ℏ → 0.15)";
    } else {
        const el = document.getElementById("slide-cat-dist");
        const isWide = el && parseFloat(el.value) >= 3.2;
        regimeBtn.classList.toggle("is-quantum", !isWide);
        regimeBtn.textContent = isWide
            ? "Merge to Classical Gaussian (1.2σ)"
            : "Amplify Cat Interference (3.6σ)";
    }
}

function setMode(mode, updateURL = true) {
    activeMode = mode;
    
    if (updateURL) {
        try {
            const currentUrl = new URL(window.location.href);
            currentUrl.searchParams.set("mode", mode);
            window.history.replaceState({}, "", currentUrl.toString());
        } catch (_) {}
    }
    
    // UI elements
    document.getElementById("mode-btn-ehrenfest").classList.toggle("active", mode === "ehrenfest");
    document.getElementById("mode-btn-phase").classList.toggle("active", mode === "phase");
    
    const potSelector = document.getElementById("potential-selector-box");
    
    const ribbonLeft = document.getElementById("corr-ribbon-left");
    const ribbonRight = document.getElementById("corr-ribbon-right");

    if (mode === "ehrenfest") {
        potSelector.style.display = "block";
        document.getElementById("active-mode-title").textContent = "Ehrenfest's Sandbox";
        document.getElementById("active-mode-description").textContent = "Visualizes classical particle trajectories alongside quantum expectation values (⟨x⟩, ⟨p⟩) to demonstrate where classical and quantum mechanics correspond.";
        if (ribbonLeft) ribbonLeft.innerHTML = "\\( x_{\\text{class}}(t),\\; p_{\\text{class}}(t) \\)";
        if (ribbonRight) ribbonRight.innerHTML = "\\( \\langle \\hat{x} \\rangle(t),\\; \\langle \\hat{p} \\rangle(t) \\)";
        activeModeSummary = "Ehrenfest's Sandbox: lower ℏ toward 0.15 to watch the quantum packet lock onto the classical dot.";
        
        document.getElementById("math-box-title-1").textContent = "Ehrenfest's Equations";
        document.getElementById("math-formula-1").innerHTML = `
            \\[ \\frac{d}{dt}\\langle \\hat{x} \\rangle = \\frac{\\langle \\hat{p} \\rangle}{m} \\]
            \\[ \\frac{d}{dt}\\langle \\hat{p} \\rangle = -\\langle V'(\\hat{x}) \\rangle \\]
        `;
        document.getElementById("math-desc-1").textContent = "Quantum expectation values trace classical paths exactly when the potential derivative (force) is linear. For non-linear potentials, the quantum wave packet diverges.";
        
        document.getElementById("math-box-title-2").textContent = "Classical Limit (ℏ → 0)";
        document.getElementById("math-formula-2").innerHTML = `
            \\[ \\lim_{\\hbar \\to 0} \\langle \\hat{x} \\rangle(t) = x_{\\text{class}}(t) \\]
        `;
        document.getElementById("math-desc-2").textContent = "As the effective Planck constant ℏ is reduced, quantum fluctuations decrease, and the wave packet expectation value matches the classical path.";

        renderSliders(SLIDERS_EHRENFEST);
    } else {
        potSelector.style.display = "none";
        document.getElementById("active-mode-title").textContent = "Phase Space Flows";
        document.getElementById("active-mode-description").textContent = "Compares a classical ensemble density flow (Liouville theorem) with the quantum Wigner quasi-probability distribution showing negative interference fringes.";
        if (ribbonLeft) ribbonLeft.innerHTML = "\\( \\text{Liouville Fluid } \\rho(x, p) \\ge 0 \\)";
        if (ribbonRight) ribbonRight.innerHTML = "\\( \\text{Wigner Function } W(x, p) \\lessgtr 0 \\)";
        activeModeSummary = "Phase Space Flows: increase cat separation to intensify negative quantum Wigner fringes.";
        
        document.getElementById("math-box-title-1").textContent = "Classical Liouville Equation";
        document.getElementById("math-formula-1").innerHTML = `
            \\[ \\frac{\\partial \\rho}{\\partial t} = -\\{\\rho, H\\} \\]
        `;
        document.getElementById("math-desc-1").textContent = "In classical phase space, probability density behaves like an incompressible fluid, conserving phase volume under Hamiltonian flow.";
        
        document.getElementById("math-box-title-2").textContent = "Quantum Wigner Flow";
        document.getElementById("math-formula-2").innerHTML = `
            \\[ \\frac{\\partial W}{\\partial t} = -\\{W, H\\}_M \\]
        `;
        document.getElementById("math-desc-2").textContent = "The Wigner function represents quantum states in phase space. Quantum Moyal brackets include ℏ corrections, creating negative probability density regions.";

        renderSliders(SLIDERS_PHASE);
    }

    setCorrespondenceContext(activeModeSummary);
    syncRegimeButton();

    const mathTargets = [
        ribbonLeft,
        ribbonRight,
        document.getElementById("math-formula-1"),
        document.getElementById("math-formula-2")
    ].filter(Boolean);
    if (window.MathJax && typeof window.MathJax.typesetPromise === "function") {
        window.MathJax.typesetPromise(mathTargets).catch(err => console.warn("MathJax typeset error:", err));
    } else if (typeof window.ensureMathJax === "function") {
        window.ensureMathJax().then(mj => mj && mj.typesetPromise && mj.typesetPromise(mathTargets)).catch(() => {});
    }

    resetSimulation();
}

function setPotential(pot, updateURL = true) {
    activePotential = pot;

    document.querySelectorAll(".pot-btn").forEach(btn => {
        btn.classList.toggle("active", btn.getAttribute("data-pot") === pot);
    });

    if (updateURL) {
        try {
            const currentUrl = new URL(window.location.href);
            currentUrl.searchParams.set("pot", pot);
            window.history.replaceState({}, "", currentUrl.toString());
        } catch (_) {}
    }

    resetSimulation();
}

function renderSliders(sliders) {
    const container = document.getElementById("sliders-container");
    container.innerHTML = "";

    sliders.forEach(slider => {
        const group = document.createElement("div");
        group.className = "control-group";
        
        group.title = slider.desc || "";
        group.innerHTML = `
            <label for="${slider.id}">
                <span>${slider.label}</span>
                <strong id="val-${slider.id}" class="slider-val-accent">${slider.value}${slider.unit}</strong>
            </label>
            <input type="range" id="${slider.id}" min="${slider.min}" max="${slider.max}" value="${slider.value}" step="${slider.step}">
        `;
        
        container.appendChild(group);

        const showSliderInfo = () => {
            if (slider.desc) setCorrespondenceContext(`${slider.label}: ${slider.desc}`);
        };
        group.addEventListener("mouseenter", showSliderInfo);
        group.addEventListener("focusin", showSliderInfo);
        group.addEventListener("mouseleave", () => setCorrespondenceContext(activeModeSummary));

        // Add event listener
        document.getElementById(slider.id).addEventListener("input", (e) => {
            showSliderInfo();
            const val = parseFloat(e.target.value);
            document.getElementById(`val-${slider.id}`).textContent = `${val}${slider.unit}`;
            
            // Sync variables
            if (slider.id === "slide-hbar") hbar = val;
            if (slider.id === "slide-mass") mass = val;
            if (slider.id === "slide-p0") {
                initialP = val;
                resetSimulation();
            }
            if (slider.id === "slide-v0") {
                potentialScale = val;
                updatePotential();
            }
            if (slider.id === "slide-cat-dist" || slider.id === "slide-squeeze") {
                resetSimulation();
            }
            syncRegimeButton();
        });
    });
}

function updatePotential() {
    // Recompute potential profile on grid
    const center = 0.0;
    
    for (let i = 0; i < N; i++) {
        const x = xGrid[i];
        
        if (activePotential === "harmonic") {
            // V(x) = 0.5 * k * x^2
            const k = potentialScale * 0.2;
            VGrid[i] = 0.5 * k * x * x;
        } else if (activePotential === "double_well") {
            // V(x) = v0 * (x^2 - d^2)^2
            // Let d = 2
            const d2 = 4.0;
            const factor = potentialScale * 0.02;
            VGrid[i] = factor * Math.pow(x * x - d2, 2);
        } else if (activePotential === "barrier") {
            // V(x) = v0 * exp(-x^2 / w^2)
            const w = 0.8;
            VGrid[i] = potentialScale * Math.exp(-x * x / (w * w));
        }
    }
}

// Lifecycle & 30 FPS Throttling State
let isCorrInViewport = true;
let isCorrWindowFocused = document.hasFocus ? document.hasFocus() : true;
let lastCorrFrameTime = 0;
const corrFrameInterval = 1000 / 30;
let corrLifecycleInitialized = false;

function shouldAnimateCorr() {
    return !document.hidden && isCorrWindowFocused && isCorrInViewport;
}

function startCorrLoop() {
    if (!corrLifecycleInitialized) {
        corrLifecycleInitialized = true;
        document.addEventListener("visibilitychange", () => {
            if (document.hidden) stopCorrLoop();
            else startCorrLoop();
        });
        window.addEventListener("focus", () => {
            isCorrWindowFocused = true;
            startCorrLoop();
        });
        window.addEventListener("blur", () => {
            isCorrWindowFocused = false;
            stopCorrLoop();
        });
        if ("IntersectionObserver" in window && canvas) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    isCorrInViewport = entry.isIntersecting;
                    if (isCorrInViewport) startCorrLoop();
                    else stopCorrLoop();
                });
            }, { threshold: 0.05 });
            observer.observe(canvas);
        }
    }

    if (simAnimationId === null && shouldAnimateCorr()) {
        lastCorrFrameTime = 0;
        simAnimationId = requestAnimationFrame(simulationLoop);
    }
}

function stopCorrLoop() {
    if (simAnimationId !== null) {
        cancelAnimationFrame(simAnimationId);
        simAnimationId = null;
    }
}

// Reset quantum wave packet and classical position
function resetSimulation() {
    stopCorrLoop();

    simTime = 0;
    classX = initialX;
    classP = initialP;

    // Read sliders values if present
    const hbarEl = document.getElementById("slide-hbar");
    const massEl = document.getElementById("slide-mass");
    const v0El = document.getElementById("slide-v0");
    if (hbarEl) hbar = parseFloat(hbarEl.value);
    if (massEl) mass = parseFloat(massEl.value);
    if (v0El) potentialScale = parseFloat(v0El.value);

    updatePotential();

    if (activeMode === "ehrenfest") {
        // Initialize wavefunction: Gaussian wave packet
        // ψ(x) = A * exp(-(x - x0)^2 / (4 * σ^2)) * exp(i * p0 * x / ℏ)
        const x0 = initialX;
        const p0 = initialP;
        const sigma = initialWidth;
        
        let normSq = 0.0;
        for (let i = 0; i < N; i++) {
            const x = xGrid[i];
            const envelope = Math.exp(-Math.pow(x - x0, 2) / (4.0 * sigma * sigma));
            const phase = (p0 * x) / hbar;
            
            psiReal[i] = envelope * Math.cos(phase);
            psiImag[i] = envelope * Math.sin(phase);
            
            normSq += (psiReal[i]*psiReal[i] + psiImag[i]*psiImag[i]) * dx;
        }
        
        // Normalize ψ
        const norm = Math.sqrt(normSq);
        for (let i = 0; i < N; i++) {
            psiReal[i] /= norm;
            psiImag[i] /= norm;
        }
    } else {
        // Initialize classical Liouville ensemble as two incoherent lobes matching catDist & squeeze
        phaseParticles = [];
        const catD = parseFloat(document.getElementById("slide-cat-dist")?.value || 2.5);
        const sqz = parseFloat(document.getElementById("slide-squeeze")?.value || 1.0);
        const pxPerUnitX = (canvas ? canvas.width : 600) / (40 * 0.25);
        const pxPerUnitP = (canvas ? canvas.height : 400) / (40 * 0.25);
        const rBase = 26.0;
        const stretchX = Math.sqrt(Math.max(0.25, sqz));
        const stretchP = 1.0 / stretchX;

        for (let i = 0; i < numPhaseParticles; i++) {
            const lobeSign = (i % 2 === 0) ? -1.0 : 1.0;
            const theta = Math.random() * Math.PI * 2;
            const dist = Math.sqrt(-Math.log(Math.max(1e-4, Math.random()))) * 0.55 * rBase;
            phaseParticles.push({
                x: lobeSign * catD * pxPerUnitX + dist * stretchX * Math.cos(theta),
                p: dist * stretchP * (pxPerUnitP / pxPerUnitX) * Math.sin(theta)
            });
        }
    }

    renderCorrFrame();
    startCorrLoop();
}

function renderCorrFrame() {
    if (!ctx || !canvas) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (activeMode === "ehrenfest") {
        runEhrenfestEngine();
    } else {
        runPhaseSpaceEngine();
    }
}

// Master loop (Capped at 30 FPS)
function simulationLoop(timestamp) {
    if (!shouldAnimateCorr()) {
        simAnimationId = null;
        return;
    }

    if (!lastCorrFrameTime) lastCorrFrameTime = timestamp;
    const elapsed = timestamp - lastCorrFrameTime;

    if (elapsed >= corrFrameInterval) {
        lastCorrFrameTime = timestamp - (elapsed % corrFrameInterval);
        renderCorrFrame();
    }

    simAnimationId = requestAnimationFrame(simulationLoop);
}

// CRANK-NICOLSON SCHRÖDINGER SOLVER + VERLET INTEGRATOR
function runEhrenfestEngine() {
    // 1. Step Classical Particle (Verlet)
    // Find force: F = -dV/dx. Approximate V'(x) analytically.
    let force = 0;
    if (activePotential === "harmonic") {
        const k = potentialScale * 0.2;
        force = -k * classX;
    } else if (activePotential === "double_well") {
        const factor = potentialScale * 0.02;
        force = -4.0 * factor * classX * (classX * classX - 4.0);
    } else if (activePotential === "barrier") {
        const w = 0.8;
        force = 2.0 * potentialScale * classX * Math.exp(-classX * classX / (w * w)) / (w * w);
    }

    const dt = 0.05; // Time step
    // Velocity Verlet
    classX += (classP / mass) * dt + 0.5 * (force / mass) * dt * dt;
    
    // Recompute force at new position
    let nextForce = 0;
    if (activePotential === "harmonic") {
        const k = potentialScale * 0.2;
        nextForce = -k * classX;
    } else if (activePotential === "double_well") {
        const factor = potentialScale * 0.02;
        nextForce = -4.0 * factor * classX * (classX * classX - 4.0);
    } else if (activePotential === "barrier") {
        const w = 0.8;
        nextForce = 2.0 * potentialScale * classX * Math.exp(-classX * classX / (w * w)) / (w * w);
    }
    
    classP += 0.5 * (force + nextForce) * dt;

    // Elastic reflection at infinite potential box walls (matching Dirichlet psi[0] = psi[N-1] = 0)
    if (classX > xMax) {
        classX = xMax;
        classP = -Math.abs(classP);
    }
    if (classX < xMin) {
        classX = xMin;
        classP = Math.abs(classP);
    }

    // 2. Step Quantum Wave function (Crank-Nicolson tridiagonal solver)
    solveTDSECrankNicolson(dt);

    // 3. Compute quantum expectation values
    let expX = 0.0;
    let prob = new Float32Array(N);
    for (let i = 0; i < N; i++) {
        prob[i] = psiReal[i]*psiReal[i] + psiImag[i]*psiImag[i];
        expX += xGrid[i] * prob[i] * dx;
    }

    // 4. Render everything to canvas
    renderEhrenfestCanvas(prob, expX);
}

// Crank-Nicolson Tridiagonal Equation Solver
// Solves (1 + i * dt * H / (2*hbar)) ψ^(n+1) = (1 - i * dt * H / (2*hbar)) ψ^n
function solveTDSECrankNicolson(dt) {
    const alpha = (hbar * dt) / (4.0 * mass * dx * dx); // coupling factor
    
    // Right hand side vector y = (1 - i * dt * H / (2*hbar)) ψ^n
    const yReal = new Float32Array(N);
    const yImag = new Float32Array(N);
    
    for (let j = 1; j < N - 1; j++) {
        const V_term = (dt * VGrid[j]) / (2.0 * hbar);
        
        // H ψ = -hbar^2/(2m) * d2ψ/dx2 + V ψ
        // (1 - i * dt * H / (2*hbar)) ψ_j
        // = (1 - 2i * alpha - i * V_term) ψ_j + i * alpha * (ψ_{j+1} + ψ_{j-1})
        
        const sumReal = psiReal[j+1] + psiReal[j-1];
        const sumImag = psiImag[j+1] + psiImag[j-1];
        
        yReal[j] = psiReal[j] + (2.0 * alpha + V_term) * psiImag[j] - alpha * sumImag;
        yImag[j] = psiImag[j] - (2.0 * alpha + V_term) * psiReal[j] + alpha * sumReal;
    }
    
    // Boundary conditions (infinite potential well at grid edges)
    yReal[0] = 0; yImag[0] = 0;
    yReal[N-1] = 0; yImag[N-1] = 0;

    // Tridiagonal Matrix Diagonal terms for: (1 + i * dt * H / (2*hbar))
    // Diagonal A_j = (1 + 2i * alpha + i * V_term)
    // Off-diagonals B = C = -i * alpha
    // We solve A x = y using Thomas tridiagonal algorithm adapted for complex elements.
    
    // Thomas forward sweep
    const eReal = new Float32Array(N);
    const eImag = new Float32Array(N);
    const fReal = new Float32Array(N);
    const fImag = new Float32Array(N);

    // Border conditions
    // A_0 = 1, f_0 = 0
    eReal[0] = 0; eImag[0] = 0;
    fReal[0] = 0; fImag[0] = 0;

    for (let j = 1; j < N - 1; j++) {
        const V_term = (dt * VGrid[j]) / (2.0 * hbar);
        
        // Complex diagonal elements
        const ajReal = 1.0;
        const ajImag = 2.0 * alpha + V_term;
        const bjReal = 0.0;
        const bjImag = -alpha; // subdiagonal
        const cjReal = 0.0;
        const cjImag = -alpha; // superdiagonal
        
        // Denominator = A_j - B * e_{j-1}
        // Let's compute complex term: term = B * e_{j-1}
        // B is purely imaginary: i*bjImag. e_{j-1} is eReal + i*eImag
        // termReal = -bjImag * eImag
        // termImag = bjImag * eReal
        const termReal = -bjImag * eImag[j-1];
        const termImag = bjImag * eReal[j-1];
        
        const denReal = ajReal - termReal;
        const denImag = ajImag - termImag;
        const denMagSq = denReal*denReal + denImag*denImag;
        
        // e_j = C_j / Denominator
        // C_j is purely imaginary: i * cjImag
        // e_j = (i * cjImag) * (denReal - i * denImag) / denMagSq
        //     = (cjImag * denImag + i * cjImag * denReal) / denMagSq
        eReal[j] = (cjImag * denImag) / denMagSq;
        eImag[j] = (cjImag * denReal) / denMagSq;
        
        // f_j = (y_j - B * f_{j-1}) / Denominator
        // term2 = B * f_{j-1} ==> term2Real = -bjImag * fImag, term2Imag = bjImag * fReal
        const term2Real = -bjImag * fImag[j-1];
        const term2Imag = bjImag * fReal[j-1];
        
        const numReal = yReal[j] - term2Real;
        const numImag = yImag[j] - term2Imag;
        
        // f_j = (numReal + i*numImag) * (denReal - i*denImag) / denMagSq
        fReal[j] = (numReal * denReal + numImag * denImag) / denMagSq;
        fImag[j] = (numImag * denReal - numReal * denImag) / denMagSq;
    }

    // Thomas backward substitution
    psiReal[N-1] = 0.0;
    psiImag[N-1] = 0.0;
    
    for (let j = N - 2; j >= 0; j--) {
        // ψ_j = f_j - e_j * ψ_{j+1}
        // term = e_j * ψ_{j+1}
        const termReal = eReal[j] * psiReal[j+1] - eImag[j] * psiImag[j+1];
        const termImag = eReal[j] * psiImag[j+1] + eImag[j] * psiReal[j+1];
        
        psiReal[j] = fReal[j] - termReal;
        psiImag[j] = fImag[j] - termImag;
    }
}

// Render Ehrenfest Sandbox Canvas
function renderEhrenfestCanvas(prob, expX) {
    const W = canvas.width;
    const H = canvas.height;
    
    // Scale mapping coordinates
    const mapX = (x) => ((x - xMin) / (xMax - xMin)) * W;
    const mapY = (y) => H * 0.7 - y * (H * 0.06);

    // 1. Draw potential barrier V(x) curve
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.fillStyle = "rgba(255,255,255,0.02)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.7);
    for (let i = 0; i < N; i++) {
        ctx.lineTo(mapX(xGrid[i]), mapY(VGrid[i]));
    }
    ctx.lineTo(W, H * 0.7);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Zero ground axis
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.7);
    ctx.lineTo(W, H * 0.7);
    ctx.stroke();

    // 2. Draw Quantum Wave packet Probability Density
    ctx.fillStyle = "rgba(255, 78, 136, 0.09)";
    ctx.strokeStyle = "#ff4e88"; // Neon Pink
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.7);
    for (let i = 0; i < N; i++) {
        // scale probability density visually
        const visualHeight = prob[i] * 120.0;
        ctx.lineTo(mapX(xGrid[i]), mapY(VGrid[i] + visualHeight));
    }
    ctx.lineTo(W, H * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Draw Classical Particle (Yellow sphere)
    // Sitting on top of classical potential landscape
    let classV = 0.0;
    if (activePotential === "harmonic") classV = 0.5 * (potentialScale * 0.2) * classX * classX;
    else if (activePotential === "double_well") classV = (potentialScale * 0.02) * Math.pow(classX*classX - 4.0, 2);
    else if (activePotential === "barrier") classV = potentialScale * Math.exp(-classX*classX / 0.64);

    const classPixelX = mapX(classX);
    const classPixelY = mapY(classV);

    ctx.fillStyle = "#ffd700"; // gold
    ctx.shadowColor = "#ffd700";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(classPixelX, classPixelY - 8, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // 4. Draw vertical expectation markers
    // Classical position marker (dotted yellow)
    ctx.strokeStyle = "rgba(255, 215, 0, 0.4)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(classPixelX, 0);
    ctx.lineTo(classPixelX, H * 0.7);
    ctx.stroke();
    
    // Quantum expectation value marker (dotted pink)
    ctx.strokeStyle = "rgba(255, 78, 136, 0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mapX(expX), 0);
    ctx.lineTo(mapX(expX), H * 0.7);
    ctx.stroke();
    ctx.setLineDash([]); // reset

    // Draw coordinate markers
    ctx.fillStyle = "#ffffff";
    ctx.font = "10px Space Grotesk, sans-serif";
    ctx.fillText("x_class", classPixelX - 18, H * 0.7 + 15);
    ctx.fillStyle = "#ff4e88";
    ctx.fillText("⟨x⟩_quant", mapX(expX) - 20, H * 0.7 + 28);

    // Compute divergence status
    const div = Math.abs(classX - expX);
    const statusEl = document.getElementById("coherence-status");
    if (div > 0.45) {
        statusEl.textContent = "Divergent (Quantum Decohered)";
        statusEl.className = "status-value status-divergent";
    } else {
        statusEl.textContent = "Coherent (Correspondence Lock)";
        statusEl.className = "status-value status-coherent";
    }

    // Legend
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = "11px Space Grotesk, sans-serif";
    ctx.fillText(`Classical Position (x_class): ${classX.toFixed(3)}`, 20, 30);
    ctx.fillStyle = "#ff4e88";
    ctx.fillText(`Quantum Expectation (⟨x⟩): ${expX.toFixed(3)}`, 20, 48);
    ctx.fillStyle = "#ffd700";
    ctx.fillText(`Divergence Δx: ${div.toFixed(3)}`, 20, 66);
}

// 2D PHASE SPACE SIMULATION (LIOUVILLE vs WIGNER COHERENT CAT STATE)
function runPhaseSpaceEngine() {
    const W = canvas.width;
    const H = canvas.height;
    const centerX = W / 2;
    const centerY = H / 2;

    const catDistVal = parseFloat(document.getElementById("slide-cat-dist")?.value || 2.5);
    const squeezeVal = parseFloat(document.getElementById("slide-squeeze")?.value || 1.0);

    // Increment phase angles for rotation
    simTime++;
    let timeScale = 0.02;
    let angle = simTime * timeScale;

    // 1. Draw Wigner Density Background (Quantum phase space representation)
    // We render a Schrödinger's Cat state on a grid of Wigner function:
    // W(x, p) = Coherent blobs + interference fringe in center with negative ripples.
    // Analytical representation:
    // Two coherent states located at ±catDist in x-axis, rotating around origin.
    // Interferences sit exactly at origin, aligned orthogonally to the separation axis.

    const gridSize = 40;
    const cellW = W / gridSize;
    const cellH = H / gridSize;

    // Coordinates in phase space units
    const dX = catDistVal; // Cat separation parameter
    
    // Draw heatmap
    for (let i = 0; i < gridSize; i++) {
        for (let j = 0; j < gridSize; j++) {
            // Coordinate relative to center
            const x = (i - gridSize / 2) * 0.25;
            const p = (j - gridSize / 2) * 0.25;

            // Rotating coordinates to simulate time evolution
            const xr = x * Math.cos(angle) + p * Math.sin(angle);
            const pr = -x * Math.sin(angle) + p * Math.cos(angle);

            // Left blob: centered at -dX
            const g1 = Math.exp(-Math.pow(xr + dX, 2) / squeezeVal - Math.pow(pr, 2) * squeezeVal);
            // Right blob: centered at +dX
            const g2 = Math.exp(-Math.pow(xr - dX, 2) / squeezeVal - Math.pow(pr, 2) * squeezeVal);
            
            // Interference fringe (contains negative oscillatory cos values)
            // Frequency of oscillations increases with separation dX
            const cosTerm = 2.0 * Math.exp(-Math.pow(xr, 2) / squeezeVal - Math.pow(pr, 2) * squeezeVal) * Math.cos(2.0 * pr * dX);

            const wigner = g1 + g2 + cosTerm; // Total Wigner density

            // Draw pixel cells
            if (Math.abs(wigner) > 0.05) {
                let opacity = Math.min(Math.abs(wigner) * 0.45, 0.45);
                
                if (wigner > 0) {
                    // Positive values (blue/cyan)
                    ctx.fillStyle = `rgba(0, 210, 255, ${opacity})`;
                } else {
                    // Negative values (red/pink quantum interference)
                    ctx.fillStyle = `rgba(255, 78, 136, ${opacity * 1.5})`;
                }
                ctx.fillRect(i * cellW, j * cellH, cellW + 1, cellH + 1);
            }
        }
    }

    // Axis dividers
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(W, centerY);
    ctx.moveTo(centerX, 0);
    ctx.lineTo(centerX, H);
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.font = "11px Space Grotesk, sans-serif";
    ctx.fillText("Position (x)", W - 80, centerY + 15);
    ctx.fillText("Momentum (p)", centerX + 10, 20);

    // 2. Draw Classical Ensemble Particles (Liouville density points)
    // Classical particles rotate in circles (harmonic oscillator) in phase space.
    // They are initialized in two blobs matching the cat state density.
    ctx.fillStyle = "#ffd700"; // gold particles
    
    phaseParticles.forEach(part => {
        // Rotate particle phase coordinates
        const omega = 0.02;
        // Harmonic orbit
        const prevX = part.x;
        const prevP = part.p;
        
        part.x = prevX * Math.cos(omega) + prevP * Math.sin(omega);
        part.p = -prevX * Math.sin(omega) + prevP * Math.cos(omega);

        // Render classical dots
        ctx.beginPath();
        ctx.arc(centerX + part.x, centerY - part.p, 2, 0, Math.PI * 2);
        ctx.fill();
    });

    // Draw legend/labels
    ctx.fillStyle = "#ffd700";
    ctx.fillText("● Classical Ensemble Flow (Liouville density points)", 20, H - 45);
    ctx.fillStyle = "#00d2ff";
    ctx.fillText("■ Positive Wigner Density (Coherent state blobs)", 20, H - 30);
    ctx.fillStyle = "#ff4e88";
    ctx.fillText("■ Negative Wigner Density (Quantum interference fringes)", 20, H - 15);

    document.getElementById("coherence-status").textContent = "Non-Classical (Wigner Interference)";
    document.getElementById("coherence-status").className = "status-value status-divergent";
}
