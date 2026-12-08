/**
 * Physics Lab Homepage — "Powers of Ten" Scale & Regime Continuum Engine
 * Interactive 60fps HTML5 Canvas across 61 orders of spatial magnitude (10^-35 m to 10^26 m),
 * smoothly cross-fading 5 physical regimes and coupling live with the 12-Discipline Editorial Atlas.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Wire inline Search Manifold CTA to global Spotlight modal
    const openSearchBtn = document.getElementById('home-open-search-btn');
    if (openSearchBtn) {
        openSearchBtn.addEventListener('click', () => {
            const navTrigger = document.getElementById('search-modal-trigger');
            if (navTrigger) {
                navTrigger.click();
            }
        });
    }

    const canvas = document.getElementById('scale-continuum-canvas');
    const slider = document.getElementById('scale-continuum-slider');
    if (!canvas || !slider) return;

    const ctx = canvas.getContext('2d');
    const stageEl = canvas.closest('.ha-continuum-stage');
    const readoutEl = document.getElementById('continuum-scale-readout');
    const kickerEl = document.getElementById('continuum-regime-kicker');
    const linkEl = document.getElementById('continuum-regime-link');
    const promptEl = document.getElementById('continuum-regime-prompt');
    const telemetryEl = document.getElementById('continuum-telemetry-strip');
    const eqSlots = Array.from(document.querySelectorAll('.ha-regime-eq-slot'));
    const stopBtns = Array.from(document.querySelectorAll('.ha-scale-stop'));
    const disciplineRows = Array.from(document.querySelectorAll('.ha-discipline-row'));
    const jumpChips = Array.from(document.querySelectorAll('[data-jump-exp]'));

    const MIN_EXP = -35;
    const MAX_EXP = 26;

    const REGIMES = [
        {
            id: 0,
            center: -28.0,
            kicker: 'POWERS OF TEN · PLANCK & PATH-INTEGRAL ACTION',
            color: '#c084fc',
            hubHref: '/physics/topic/theoretical-physics',
            hubLabel: 'Explore Theoretical Physics →',
            prompt: 'At quantum-gravitational scales (10⁻³⁵–10⁻²⁰ m), spacetime geometry fluctuates and off-shell Feynman histories interfere around stationary action δS = 0.',
        },
        {
            id: 1,
            center: -16.0,
            kicker: 'POWERS OF TEN · SUBATOMIC & GAUGE CONFINEMENT',
            color: '#f472b6',
            hubHref: '/physics/topic/standard-model',
            hubLabel: 'Explore The Standard Model →',
            prompt: 'Across femtometer scales (10⁻²⁰–10⁻¹² m), non-Abelian SU(3) gluon flux tubes confine color-charged quarks while electroweak gauge bosons mediate scattering.',
        },
        {
            id: 2,
            center: -8.5,
            kicker: 'POWERS OF TEN · ATOMIC & QUANTUM MATTER',
            color: '#38bdf8',
            hubHref: '/physics/topic/quantum-physics',
            hubLabel: 'Explore Quantum Physics →',
            prompt: 'At angstrom-to-nanometer scales (10⁻¹²–10⁻⁵ m), quantized Schrödinger wavepackets and periodic Bravais crystal potentials form coherent Bloch energy bands.',
        },
        {
            id: 3,
            center: 1.0,
            kicker: 'POWERS OF TEN · MACROSCOPIC CONTINUUM & FIELDS',
            color: '#64ffda',
            hubHref: '/physics/topic/fluids-nonlinear',
            hubLabel: 'Explore Fluid & Continuum Hub →',
            prompt: 'At macroscopic scales (10⁻⁵–10⁷ m), discrete quantum phases average into Navier–Stokes vortex wakes, Maxwell electromagnetic waves, and Hamiltonian orbits.',
        },
        {
            id: 4,
            center: 16.5,
            kicker: 'POWERS OF TEN · RELATIVISTIC SPACETIME & COSMOS',
            color: '#fbbf24',
            hubHref: '/physics/topic/relativity',
            hubLabel: 'Explore Relativity & Cosmos →',
            prompt: 'Across astronomical to horizon scales (10⁷–10²⁶ m), mass-energy curves pseudo-Riemannian spacetime, lensing null geodesics across an expanding Friedmann metric.',
        },
    ];

    const BENCHMARKS = [
        { exp: -35.0, short: 'ℓ_P', label: 'Planck Length (1.6×10⁻³⁵ m)' },
        { exp: -24.0, short: 'l_ν', label: 'High-Energy Neutrino Cross-Scale' },
        { exp: -18.0, short: 'l_EW', label: 'Electroweak / Quark Probe Limit' },
        { exp: -15.0, short: 'r_p', label: 'Proton Charge Radius (~0.84 fm)' },
        { exp: -12.0, short: 'λ_C', label: 'Electron Compton Wavelength' },
        { exp: -10.0, short: 'a_0', label: 'Bohr Atomic Radius (0.53 Å)' },
        { exp: -6.2, short: 'λ_vis', label: 'Optical Photon Wavelength (550 nm)' },
        { exp: -3.0, short: 'l_η', label: 'Kolmogorov Turbulent Microscale' },
        { exp: 0.0, short: '1 m', label: 'Human / Laboratory Pendulum Scale' },
        { exp: 3.6, short: 'r_s', label: 'Stellar Black Hole Horizon (~4 km)' },
        { exp: 6.8, short: 'R_⊕', label: 'Earth Planetary Radius (6.37×10⁶ m)' },
        { exp: 8.8, short: 'R_⊙', label: 'Solar Photosphere Radius (6.96×10⁸ m)' },
        { exp: 16.5, short: '1 ly', label: 'Interstellar Light-Year (9.46×10¹⁵ m)' },
        { exp: 20.9, short: 'MW', label: 'Milky Way Galactic Disk (~100 kly)' },
        { exp: 26.1, short: 'R_H', label: 'Observable Hubble Horizon (4.4×10²⁶ m)' },
    ];

    const SUPERSCRIPTS = {
        '-': '⁻',
        '0': '⁰',
        '1': '¹',
        '2': '²',
        '3': '³',
        '4': '⁴',
        '5': '⁵',
        '6': '⁶',
        '7': '⁷',
        '8': '⁸',
        '9': '⁹',
        '.': '·',
    };

    function toSuperscript(str) {
        return String(str)
            .split('')
            .map((ch) => SUPERSCRIPTS[ch] || ch)
            .join('');
    }

    function clampExp(val) {
        return Math.max(MIN_EXP, Math.min(MAX_EXP, val));
    }

    function activeRegimeIndex(exp) {
        if (exp < -20.0) return 0;
        if (exp < -12.0) return 1;
        if (exp < -5.0) return 2;
        if (exp < 7.0) return 3;
        return 4;
    }

    // Smooth cross-fade weights across the 5 regimes so transitions never pop abruptly
    function computeRegimeWeights(exp) {
        const bounds = [
            [-36, -20.0],
            [-20.0, -12.0],
            [-12.0, -5.0],
            [-5.0, 7.0],
            [7.0, 27.0],
        ];
        const blendHalf = 2.4;
        const raw = bounds.map(([lo, hi], idx) => {
            if (exp >= lo && exp <= hi) {
                let w = 1.0;
                if (idx > 0 && exp < lo + blendHalf) {
                    w = 0.5 + 0.5 * ((exp - lo) / blendHalf);
                }
                if (idx < 4 && exp > hi - blendHalf) {
                    w = Math.min(w, 0.5 + 0.5 * ((hi - exp) / blendHalf));
                }
                return Math.max(0, w);
            }
            if (idx > 0 && exp >= lo - blendHalf && exp < lo) {
                return 0.5 * (1 - (lo - exp) / blendHalf);
            }
            if (idx < 4 && exp > hi && exp <= hi + blendHalf) {
                return 0.5 * (1 - (exp - hi) / blendHalf);
            }
            return 0;
        });

        const sum = raw.reduce((a, b) => a + b, 0) || 1;
        return raw.map((w) => w / sum);
    }

    function nearestBenchmark(exp) {
        let best = BENCHMARKS[0];
        let bestDist = Math.abs(exp - best.exp);
        for (let i = 1; i < BENCHMARKS.length; i++) {
            const d = Math.abs(exp - BENCHMARKS[i].exp);
            if (d < bestDist) {
                best = BENCHMARKS[i];
                bestDist = d;
            }
        }
        return best;
    }

    function formatEnergyScale(exp) {
        // Characteristic quantum/wave probe energy E ~ ħc / L (~ 1.973e-7 eV·m / 10^exp m)
        if (exp <= 2.0) {
            const logEv = -6.7 - exp;
            if (logEv >= 18) return `~10${toSuperscript(Math.round(logEv - 9))} GeV (Planck)`;
            if (logEv >= 9) return `~10${toSuperscript((logEv - 9).toFixed(1))} GeV`;
            if (logEv >= 6) return `~${Math.pow(10, logEv - 6).toFixed(1)} MeV`;
            if (logEv >= 3) return `~${Math.pow(10, logEv - 3).toFixed(1)} keV`;
            if (logEv >= -1) return `~${Math.pow(10, logEv).toFixed(2)} eV`;
            return `~${(Math.pow(10, logEv) * 1000).toFixed(1)} meV`;
        }
        if (exp < 11.0) {
            return 'GM/rc² ≪ 1 (Weak Field)';
        }
        if (exp < 18.0) {
            return 'GM/rc² ~ 10⁻⁶–0.5 (Relativistic)';
        }
        return 'H₀ ≈ 67.4 km·s⁻¹·Mpc⁻¹';
    }

    let currentExp = parseFloat(slider.value) || 0.0;
    let targetExp = currentExp;
    let lastRenderedRegime = -1;

    function syncTelemetryUI(exp) {
        const expFixed = exp.toFixed(1);
        if (readoutEl) {
            readoutEl.textContent = `10${toSuperscript(expFixed)} m`;
        }

        const rIdx = activeRegimeIndex(exp);
        const reg = REGIMES[rIdx];

        if (rIdx !== lastRenderedRegime) {
            lastRenderedRegime = rIdx;
            if (stageEl) {
                stageEl.style.setProperty('--active-regime-color', reg.color);
            }
            if (kickerEl) kickerEl.textContent = reg.kicker;
            if (linkEl) {
                linkEl.href = reg.hubHref;
                linkEl.textContent = reg.hubLabel;
            }
            if (promptEl) promptEl.textContent = reg.prompt;

            eqSlots.forEach((slot) => {
                const slotIdx = parseInt(slot.getAttribute('data-regime') || '-1', 10);
                slot.classList.toggle('is-active', slotIdx === rIdx);
            });

            disciplineRows.forEach((row) => {
                const regimesAttr = (row.getAttribute('data-regimes') || '').split(',');
                const active = regimesAttr.includes(String(rIdx));
                row.classList.toggle('is-regime-active', active);
            });
        }

        stopBtns.forEach((btn) => {
            const bExp = parseFloat(btn.getAttribute('data-exp') || '0');
            btn.classList.toggle('is-active', Math.abs(bExp - exp) < 2.2);
        });

        if (telemetryEl) {
            const bm = nearestBenchmark(exp);
            const metersSci = `10${toSuperscript(expFixed)} m`;
            const energyText = formatEnergyScale(exp);
            telemetryEl.innerHTML =
                `<div class="ha-tele-item"><span class="ha-tele-label">Spatial Scale L</span><span class="ha-tele-val">${metersSci}</span></div>` +
                `<div class="ha-tele-item"><span class="ha-tele-label">Regime Coupling</span><span class="ha-tele-val">${energyText}</span></div>` +
                `<div class="ha-tele-item"><span class="ha-tele-label">Nearest Landmark</span><span class="ha-tele-val" title="${bm.label}">${bm.label}</span></div>`;
        }
    }

    // High-DPI sizing
    let cssW = 780;
    let cssH = 278;
    function resizeCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        if (rect.width < 20 || rect.height < 20) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        cssW = rect.width;
        cssH = rect.height;
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // -------------------------------------------------------------------------
    // 5 PHYSICAL REGIME RENDERERS (CROSS-FADED BY WEIGHT ALPHA)
    // -------------------------------------------------------------------------

    // Regime 0: Planck Metric Foam & Feynman Path-Integral Stationary Phase
    function drawPlanckAction(t, alpha) {
        if (alpha < 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;

        const playH = cssH - 36;
        const cy = playH * 0.5;
        const ax = cssW * 0.13;
        const bx = cssW * 0.87;

        // Undulating Planck metric grid
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.14)';
        ctx.lineWidth = 1;
        const cols = 16;
        const rows = 6;
        for (let r = 1; r < rows; r++) {
            ctx.beginPath();
            for (let c = 0; c <= cols; c++) {
                const u = c / cols;
                const x = u * cssW;
                const yBase = (r / rows) * playH;
                const dy = Math.sin(u * 9 + t * 2.1 + r) * 5.5 + Math.cos(u * 15 - t * 1.6) * 3.0;
                if (c === 0) ctx.moveTo(x, yBase + dy);
                else ctx.lineTo(x, yBase + dy);
            }
            ctx.stroke();
        }

        // Off-shell fluctuating Feynman histories
        for (let k = -3; k <= 3; k++) {
            if (k === 0) continue;
            ctx.beginPath();
            const amp = k * 21;
            const freq = 2 + Math.abs(k);
            for (let s = 0; s <= 70; s++) {
                const u = s / 70;
                const x = ax + (bx - ax) * u;
                const env = Math.sin(Math.PI * u);
                const wig = Math.sin(u * Math.PI * freq + t * (1.8 + 0.35 * k) + k) * 9 * env;
                const y = cy + amp * env + wig;
                if (s === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = `rgba(192, 132, 252, ${(0.42 / Math.abs(k)).toFixed(3)})`;
            ctx.lineWidth = 1.2;
            ctx.stroke();
        }

        // Stationary-phase classical extremum (δS = 0)
        ctx.beginPath();
        for (let s = 0; s <= 60; s++) {
            const u = s / 60;
            const x = ax + (bx - ax) * u;
            const y = cy - Math.sin(Math.PI * u) * 10;
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Endpoints A and B
        [ax, bx].forEach((px, idx) => {
            ctx.beginPath();
            ctx.arc(px, cy, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = '#c084fc';
            ctx.fill();
            ctx.fillStyle = 'rgba(233, 213, 255, 0.85)';
            ctx.font = '600 11px "Space Grotesk", sans-serif';
            ctx.fillText(idx === 0 ? 'q(t₁)' : 'q(t₂)', px - 13, cy + 19);
        });

        ctx.restore();
    }

    // Regime 1: Subatomic QCD Color Confinement & Yang-Mills Gauge Vertex
    function drawSubatomicGauge(t, alpha) {
        if (alpha < 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;

        const playH = cssH - 36;
        const cx = cssW * 0.5;
        const cy = playH * 0.5;
        const confinR = Math.min(cssW, playH) * 0.33;

        // Hadronic confinement bag & scattering ripples
        for (let ring = 0; ring < 3; ring++) {
            const pulse = ((t * 0.55 + ring / 3) % 1);
            ctx.beginPath();
            ctx.arc(cx, cy, confinR * (0.55 + pulse * 0.85), 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(244, 114, 182, ${((1 - pulse) * 0.25).toFixed(3)})`;
            ctx.lineWidth = 1.2;
            ctx.stroke();
        }

        // 3 valence quarks connected to central Steiner/Y-junction gluon flux tubes
        const quarkColors = ['#fb7185', '#4ade80', '#60a5fa'];
        const quarkLabels = ['u (R)', 'd (G)', 'u (B)'];
        const positions = [0, 1, 2].map((i) => {
            const baseA = t * 1.15 + (i * Math.PI * 2) / 3;
            const rad = confinR * (0.72 + 0.12 * Math.sin(t * 2.4 + i * 2.1));
            return {
                x: cx + Math.cos(baseA) * rad * 1.25,
                y: cy + Math.sin(baseA) * rad * 0.85,
            };
        });

        // Helical gluon flux strings from center junction to each quark
        positions.forEach((pos, idx) => {
            ctx.beginPath();
            const steps = 36;
            const dx = pos.x - cx;
            const dy = pos.y - cy;
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;
            for (let s = 0; s <= steps; s++) {
                const u = s / steps;
                const coil = Math.sin(u * Math.PI * 7 - t * 5 + idx) * 6.5 * Math.sin(Math.PI * u);
                const x = cx + dx * u + nx * coil;
                const y = cy + dy * u + ny * coil;
                if (s === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = 'rgba(244, 114, 182, 0.78)';
            ctx.lineWidth = 1.8;
            ctx.stroke();
        });

        positions.forEach((pos, idx) => {
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, 7.5, 0, Math.PI * 2);
            ctx.fillStyle = quarkColors[idx];
            ctx.fill();
            ctx.fillStyle = '#fdf2f8';
            ctx.font = '600 10.5px "Space Grotesk", sans-serif';
            ctx.fillText(quarkLabels[idx], pos.x + 11, pos.y + 4);
        });

        ctx.restore();
    }

    // Regime 2: Atomic Orbitals & Periodic Bravais Crystal Bloch Wavepacket
    function drawAtomicQuantum(t, alpha) {
        if (alpha < 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;

        const playH = cssH - 36;
        const cy = playH * 0.54;
        const latticeCount = 9;
        const marginX = cssW * 0.09;
        const spanW = cssW - marginX * 2;
        const latticeA = spanW / (latticeCount - 1);

        // Periodic crystal potential wells + ion cores
        ctx.beginPath();
        for (let px = 0; px <= cssW; px += 4) {
            const rel = (px - marginX) / latticeA;
            const pot = cy + 38 - 22 * Math.pow(Math.cos(rel * Math.PI), 8);
            if (px === 0) ctx.moveTo(px, pot);
            else ctx.lineTo(px, pot);
        }
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        for (let i = 0; i < latticeCount; i++) {
            const ix = marginX + i * latticeA;
            ctx.beginPath();
            ctx.arc(ix, cy + 40, 3.8, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(125, 211, 252, 0.65)';
            ctx.fill();
        }

        // Gaussian wavepacket envelope |Ψ|² & Re[ψ_k(x)] Bloch modulation
        const packetCenter = cssW * 0.5 + Math.sin(t * 0.75) * (cssW * 0.18);
        const sigma = cssW * 0.21;

        ctx.beginPath();
        for (let px = 0; px <= cssW; px += 3) {
            const dx = px - packetCenter;
            const env = Math.exp(-(dx * dx) / (2 * sigma * sigma));
            const blochCell = 0.72 + 0.28 * Math.cos(((px - marginX) / latticeA) * Math.PI * 2);
            const y = cy - env * blochCell * 68;
            if (px === 0) ctx.moveTo(px, y);
            else ctx.lineTo(px, y);
        }
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Real part of phase oscillation Re(Ψ)
        ctx.beginPath();
        for (let px = 0; px <= cssW; px += 2) {
            const dx = px - packetCenter;
            const env = Math.exp(-(dx * dx) / (2 * sigma * sigma));
            const blochCell = 0.72 + 0.28 * Math.cos(((px - marginX) / latticeA) * Math.PI * 2);
            const carrier = Math.cos(px * 0.085 - t * 3.2);
            const y = cy - env * blochCell * carrier * 64;
            if (px === 0) ctx.moveTo(px, y);
            else ctx.lineTo(px, y);
        }
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.1;
        ctx.stroke();

        ctx.restore();
    }

    // Regime 3: Macroscopic Navier-Stokes Vortex Wake & Maxwell Wave Streamlines
    function drawMacroscopicContinuum(t, alpha) {
        if (alpha < 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;

        const playH = cssH - 36;
        const cy = playH * 0.5;
        const cylX = cssW * 0.23;
        const cylR = 20;

        const numLines = 11;
        for (let i = 0; i < numLines; i++) {
            const norm = (i / (numLines - 1)) * 2 - 1; // -1..+1
            const y0 = cy + norm * (playH * 0.39);
            ctx.beginPath();
            for (let px = 0; px <= cssW; px += 6) {
                const dx = px - cylX;
                const r2 = dx * dx + (y0 - cy) * (y0 - cy) + 90;
                // Potential flow dipole deflection + downstream Kármán wake oscillation
                let y = y0 + ((y0 - cy) * (cylR * cylR * 1.45)) / r2;
                if (dx > 0) {
                    const wakeEnv = Math.exp(-Math.pow((y0 - cy) / (playH * 0.28), 2)) * Math.min(1, dx / 70);
                    y += wakeEnv * Math.sin(dx * 0.043 - t * 3.4) * 21;
                }
                if (px === 0) ctx.moveTo(px, y);
                else ctx.lineTo(px, y);
            }
            const centerBoost = 1 - Math.abs(norm) * 0.45;
            ctx.strokeStyle = `rgba(100, 255, 218, ${(0.22 + 0.38 * centerBoost).toFixed(3)})`;
            ctx.lineWidth = 1.35;
            ctx.stroke();
        }

        // Shedding downstream vortex cores
        for (let v = 0; v < 5; v++) {
            const travel = ((t * 58 + v * 92) % (cssW * 0.72));
            const vx = cylX + 36 + travel;
            if (vx > cssW - 14) continue;
            const sign = v % 2 === 0 ? 1 : -1;
            const vy = cy + sign * 16 + Math.sin(vx * 0.043 - t * 3.4) * 8;
            const fade = Math.max(0, 1 - travel / (cssW * 0.72));
            ctx.beginPath();
            ctx.arc(vx, vy, 5 + (1 - fade) * 7, 0, Math.PI * 2);
            ctx.strokeStyle = sign > 0
                ? `rgba(100, 255, 218, ${(fade * 0.55).toFixed(3)})`
                : `rgba(56, 189, 248, ${(fade * 0.55).toFixed(3)})`;
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }

        // Solid obstacle cylinder
        ctx.beginPath();
        ctx.arc(cylX, cy, cylR, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = '#64ffda';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
    }

    // Regime 4: Relativistic Null-Geodesic Lensing & Expanding Friedmann Horizon
    function drawRelativisticCosmos(t, alpha, exp) {
        if (alpha < 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;

        const playH = cssH - 36;
        const cx = cssW * 0.52;
        const cy = playH * 0.5;
        const rs = 21;
        const rPhoton = rs * 1.5;

        // Expanding comoving Friedmann grid rings
        const hubFactor = Math.max(0, Math.min(1, (exp - 7) / 19));
        for (let g = 1; g <= 4; g++) {
            const drift = ((t * 0.18 + g * 0.25) % 1);
            const rad = 45 + drift * (cssW * 0.45);
            ctx.beginPath();
            ctx.ellipse(cx, cy, rad, rad * 0.52, 0, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(251, 191, 36, ${((1 - drift) * (0.12 + 0.14 * hubFactor)).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // Lensed null geodesics bending around gravitational potential well
        const impacts = [-88, -66, -46, -31, 31, 46, 66, 88];
        impacts.forEach((b) => {
            ctx.beginPath();
            const sign = b < 0 ? -1 : 1;
            const absB = Math.abs(b);
            const bendStrength = (rs * 36) / Math.max(24, absB);
            for (let s = 0; s <= 70; s++) {
                const u = s / 70;
                const x = u * cssW;
                const dx = (x - cx) / 95;
                // Smooth gravitational deflection profile toward mass center
                const pinch = -sign * (bendStrength * 0.48) * Math.exp(-dx * dx * 1.4);
                const postTilt = -sign * bendStrength * 0.42 * (0.5 + 0.5 * Math.tanh(dx * 1.3));
                const y = cy + b + pinch + postTilt;
                if (s === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = absB < 40 ? 'rgba(253, 224, 71, 0.82)' : 'rgba(251, 191, 36, 0.38)';
            ctx.lineWidth = absB < 40 ? 1.7 : 1.15;
            ctx.stroke();
        });

        // Accretion / Einstein photon ring (r_ph = 3GM/c²)
        ctx.beginPath();
        ctx.arc(cx, cy, rPhoton, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Event horizon shadow
        ctx.beginPath();
        ctx.arc(cx, cy, rs, 0, Math.PI * 2);
        ctx.fillStyle = '#020617';
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.restore();
    }

    // Gliding Logarithmic Scale Ruler Tape along bottom 36px of canvas
    function drawLogScaleRuler(exp) {
        const rulerTop = cssH - 36;
        const centerX = cssW * 0.5;
        const pxPerDecade = 34; // 1 order of magnitude = 34px

        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
        ctx.fillRect(0, rulerTop, cssW, 36);

        ctx.beginPath();
        ctx.moveTo(0, rulerTop);
        ctx.lineTo(cssW, rulerTop);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const minVis = Math.floor(exp - cssW / (2 * pxPerDecade)) - 1;
        const maxVis = Math.ceil(exp + cssW / (2 * pxPerDecade)) + 1;

        ctx.font = '600 10px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';

        for (let d = minVis; d <= maxVis; d++) {
            if (d < MIN_EXP - 2 || d > MAX_EXP + 2) continue;
            const x = centerX + (d - exp) * pxPerDecade;
            const isMajor = d % 5 === 0;

            ctx.beginPath();
            ctx.moveTo(x, rulerTop);
            ctx.lineTo(x, rulerTop + (isMajor ? 9 : 5));
            ctx.strokeStyle = isMajor ? 'rgba(226, 232, 240, 0.55)' : 'rgba(148, 163, 184, 0.25)';
            ctx.lineWidth = 1;
            ctx.stroke();

            if (isMajor) {
                ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
                ctx.fillText(`10${toSuperscript(d)}m`, x, rulerTop + 21);
            }
        }

        // Physical benchmark markers on tape
        BENCHMARKS.forEach((bm) => {
            const x = centerX + (bm.exp - exp) * pxPerDecade;
            if (x < -30 || x > cssW + 30) return;
            ctx.fillStyle = '#64ffda';
            ctx.beginPath();
            ctx.arc(x, rulerTop + 30, 2.1, 0, Math.PI * 2);
            ctx.fill();
        });

        // Center Reticle Indicator
        const regColor = REGIMES[activeRegimeIndex(exp)].color;
        ctx.beginPath();
        ctx.moveTo(centerX, rulerTop - 5);
        ctx.lineTo(centerX - 5, rulerTop);
        ctx.lineTo(centerX + 5, rulerTop);
        ctx.closePath();
        ctx.fillStyle = regColor;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(centerX, rulerTop);
        ctx.lineTo(centerX, cssH);
        ctx.strokeStyle = regColor;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.restore();
    }

    // -------------------------------------------------------------------------
    // ANIMATION LOOP & VISIBILITY LIFECYCLE GATING
    // -------------------------------------------------------------------------
    let isInViewport = true;
    let isWindowFocused = document.hasFocus ? document.hasFocus() : true;
    let rafId = null;
    const t0 = performance.now();

    function shouldAnimate() {
        return !document.hidden && isWindowFocused && isInViewport;
    }

    function renderFrame(now) {
        const t = (now - t0) * 0.001;

        // Smooth glide interpolation when jumping via landmark buttons or discipline chips
        if (Math.abs(targetExp - currentExp) > 0.005) {
            currentExp += (targetExp - currentExp) * 0.16;
            if (Math.abs(targetExp - currentExp) <= 0.02) {
                currentExp = targetExp;
            }
            slider.value = currentExp.toFixed(1);
            syncTelemetryUI(currentExp);
        }

        ctx.clearRect(0, 0, cssW, cssH);

        const weights = computeRegimeWeights(currentExp);
        drawPlanckAction(t, weights[0]);
        drawSubatomicGauge(t, weights[1]);
        drawAtomicQuantum(t, weights[2]);
        drawMacroscopicContinuum(t, weights[3]);
        drawRelativisticCosmos(t, weights[4], currentExp);
        drawLogScaleRuler(currentExp);
    }

    function tick(now) {
        if (!shouldAnimate()) {
            rafId = null;
            return;
        }
        renderFrame(now);
        rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
        if (rafId === null && shouldAnimate()) {
            rafId = requestAnimationFrame(tick);
        }
    }

    function stopLoop() {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
    }

    // Slider input
    slider.addEventListener('input', () => {
        currentExp = clampExp(parseFloat(slider.value) || 0);
        targetExp = currentExp;
        syncTelemetryUI(currentExp);
        if (!rafId) renderFrame(performance.now());
    });

    // Direct horizontal pointer dragging across the canvas
    let isScrubbing = false;
    let scrubStartX = 0;
    let scrubStartExp = 0;

    canvas.addEventListener('pointerdown', (e) => {
        isScrubbing = true;
        scrubStartX = e.clientX;
        scrubStartExp = currentExp;
        if (canvas.setPointerCapture) {
            canvas.setPointerCapture(e.pointerId);
        }
    });

    canvas.addEventListener('pointermove', (e) => {
        if (!isScrubbing) return;
        const dx = e.clientX - scrubStartX;
        // Dragging right/left pans the logarithmic ruler naturally
        const deltaDecades = -dx / 11;
        currentExp = clampExp(scrubStartExp + deltaDecades);
        targetExp = currentExp;
        slider.value = currentExp.toFixed(1);
        syncTelemetryUI(currentExp);
        if (!rafId) renderFrame(performance.now());
    });

    const endScrub = () => {
        isScrubbing = false;
    };
    canvas.addEventListener('pointerup', endScrub);
    canvas.addEventListener('pointercancel', endScrub);

    // Landmark jump buttons
    stopBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            targetExp = clampExp(parseFloat(btn.getAttribute('data-exp') || '0'));
            startLoop();
            if (!rafId) {
                currentExp = targetExp;
                slider.value = currentExp.toFixed(1);
                syncTelemetryUI(currentExp);
                renderFrame(performance.now());
            }
        });
    });

    // Discipline scale chips scroll gently up & glide continuum to that discipline's scale
    jumpChips.forEach((chip) => {
        chip.addEventListener('click', () => {
            targetExp = clampExp(parseFloat(chip.getAttribute('data-jump-exp') || '0'));
            if (stageEl) {
                stageEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
            startLoop();
            if (!rafId) {
                currentExp = targetExp;
                slider.value = currentExp.toFixed(1);
                syncTelemetryUI(currentExp);
                renderFrame(performance.now());
            }
        });
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopLoop();
        else startLoop();
    });

    window.addEventListener('focus', () => {
        isWindowFocused = true;
        startLoop();
    });

    window.addEventListener('blur', () => {
        isWindowFocused = false;
        stopLoop();
    });

    if ('IntersectionObserver' in window) {
        const obs = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    isInViewport = entry.isIntersecting;
                    if (isInViewport) startLoop();
                    else stopLoop();
                });
            },
            { threshold: 0.05 }
        );
        obs.observe(canvas);
    }

    // Initial UI & first frame
    syncTelemetryUI(currentExp);
    renderFrame(performance.now());
    startLoop();
});
