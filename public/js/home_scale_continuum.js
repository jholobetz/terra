/**
 * Physics Lab Homepage — "Powers of Ten" Continuous Nested Spatial Zoom Engine
 * True logarithmic camera zoom (scale = ZOOM_BASE^(objExp - currentExp)) across 61 orders
 * of spatial magnitude (10^-35 m Planck Foam to 10^26 m Observable Hubble Horizon),
 * with concentric Eames 10^n m reticle frames and 15 nested physical structures.
 */

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('scale-continuum-canvas');
    const slider = document.getElementById('scale-continuum-slider');
    if (!canvas || !slider) return;

    const ctx = canvas.getContext('2d');
    const stageEl = canvas.closest('.ha-continuum-stage');
    const readoutEl = document.getElementById('continuum-scale-readout');
    const landmarkEl = document.getElementById('continuum-landmark-label');
    const energyEl = document.getElementById('continuum-energy-readout');
    const kickerEl = document.getElementById('continuum-regime-kicker');
    const linkEl = document.getElementById('continuum-regime-link');
    const promptEl = document.getElementById('continuum-regime-prompt');
    const eqSlots = Array.from(document.querySelectorAll('.ha-regime-eq-slot'));
    const stopBtns = Array.from(document.querySelectorAll('.ha-scale-stop'));
    const disciplineRows = Array.from(document.querySelectorAll('.ha-discipline-row'));
    const jumpChips = Array.from(document.querySelectorAll('[data-jump-exp]'));

    const MIN_EXP = -35;
    const MAX_EXP = 26;
    const ZOOM_BASE = 1.48; // Optical magnification per order of magnitude
    const R_UNIT = 102;     // Reference 1:1 hero radius in CSS pixels

    const REGIMES = [
        {
            id: 0,
            kicker: 'POWERS OF TEN · PLANCK & PATH-INTEGRAL ACTION',
            color: '#c084fc',
            hubHref: '/physics/topic/theoretical-physics',
            hubLabel: 'Explore Theoretical Physics →',
            prompt: 'Spacetime geometry fluctuates at quantum-gravitational scales while off-shell Feynman histories interfere around stationary action δS = 0.',
        },
        {
            id: 1,
            kicker: 'POWERS OF TEN · SUBATOMIC & GAUGE CONFINEMENT',
            color: '#f472b6',
            hubHref: '/physics/topic/standard-model',
            hubLabel: 'Explore The Standard Model →',
            prompt: 'Non-Abelian SU(3) gluon flux tubes confine color-charged quarks inside hadrons while electroweak gauge bosons mediate subatomic scattering.',
        },
        {
            id: 2,
            kicker: 'POWERS OF TEN · ATOMIC & QUANTUM MATTER',
            color: '#38bdf8',
            hubHref: '/physics/topic/quantum-physics',
            hubLabel: 'Explore Quantum Physics →',
            prompt: 'Quantized Schrödinger electron orbitals and periodic Bravais crystal lattices form standing de Broglie harmonics and Bloch energy bands.',
        },
        {
            id: 3,
            kicker: 'POWERS OF TEN · MACROSCOPIC CONTINUUM & FIELDS',
            color: '#64ffda',
            hubHref: '/physics/topic/fluids-nonlinear',
            hubLabel: 'Explore Continuum Hub →',
            prompt: 'Discrete quantum phases average into Navier–Stokes vortex wakes, Maxwell electromagnetic waves, and classical Hamiltonian trajectories.',
        },
        {
            id: 4,
            kicker: 'POWERS OF TEN · RELATIVISTIC SPACETIME & COSMOS',
            color: '#fbbf24',
            hubHref: '/physics/topic/relativity',
            hubLabel: 'Explore Relativity & Cosmos →',
            prompt: 'Mass-energy curves pseudo-Riemannian spacetime, bending Keplerian orbits and lensing null geodesics across an expanding Friedmann cosmos.',
        },
    ];

    const BENCHMARKS = [
        { exp: -35.0, short: 'ℓ_P', label: 'Planck Metric Foam (1.6×10⁻³⁵ m)' },
        { exp: -29.0, short: 'l_GUT', label: 'Grand Unified Gauge Scale (10⁻²⁹ m)' },
        { exp: -22.0, short: 'l_ν', label: 'Electroweak & Chiral Neutrino Scale (10⁻²² m)' },
        { exp: -18.0, short: 'l_EW', label: 'Quark–Boson Vertex Probe Limit (10⁻¹⁸ m)' },
        { exp: -15.2, short: 'r_p', label: 'Proton & QCD Color Confinement (~0.84 fm)' },
        { exp: -13.0, short: 'R_nuc', label: 'Atomic Nucleus & Compton Shell (~10 fm)' },
        { exp: -10.2, short: 'a_0', label: 'Bohr Atom & Electron Orbitals (0.53 Å)' },
        { exp: -8.0, short: 'a_lat', label: 'Crystalline Bravais Lattice (~10 nm)' },
        { exp: -4.5, short: 'λ_opt', label: 'Optical EM Wave & Micro-Eddies (~30 μm)' },
        { exp: 0.0, short: '1 m', label: 'Human & Laboratory Continuum (1 m)' },
        { exp: 3.6, short: 'r_s', label: 'Compact Relativistic Throat (~4 km)' },
        { exp: 6.8, short: 'R_⊕', label: 'Planetary Magnetosphere (6.4×10⁶ m)' },
        { exp: 11.2, short: '1 AU', label: 'Stellar & Keplerian Planetary System (1.5×10¹¹ m)' },
        { exp: 15.5, short: '1 ly', label: 'Interstellar Einstein Lensing Scale (~1 ly)' },
        { exp: 20.8, short: 'MW', label: 'Spiral Galaxy & Dark-Matter Halo (~100 kly)' },
        { exp: 26.0, short: 'R_H', label: 'Cosmic Web & Hubble Horizon (4.4×10²⁶ m)' },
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
        if (exp < -5.5) return 2;
        if (exp < 3.0) return 3;
        return 4;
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
        if (exp <= 2.5) {
            const logEv = -6.7 - exp;
            if (logEv >= 18) return `ħc/L ~ 10${toSuperscript(Math.round(logEv - 9))} GeV`;
            if (logEv >= 9) return `ħc/L ~ 10${toSuperscript((logEv - 9).toFixed(1))} GeV`;
            if (logEv >= 6) return `ħc/L ~ ${Math.pow(10, logEv - 6).toFixed(1)} MeV`;
            if (logEv >= 3) return `ħc/L ~ ${Math.pow(10, logEv - 3).toFixed(1)} keV`;
            if (logEv >= -1) return `ħc/L ~ ${Math.pow(10, logEv).toFixed(2)} eV`;
            if (logEv >= -4) return `ħc/L ~ ${(Math.pow(10, logEv) * 1000).toFixed(1)} meV`;
            return `ħc/L ~ ${(Math.pow(10, logEv) * 1e6).toFixed(2)} μeV`;
        }
        if (exp < 6.0) return 'GM/rc² ~ 0.05–0.5 (Strong Field)';
        if (exp < 14.0) return 'GM/rc² ~ 10⁻⁹–10⁻⁶ (Keplerian)';
        if (exp < 22.5) return 'v_rot ≈ 220 km·s⁻¹ (Galactic)';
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

        const bm = nearestBenchmark(exp);
        if (landmarkEl) {
            landmarkEl.textContent = bm.label;
        }
        if (energyEl) {
            energyEl.textContent = formatEnergyScale(exp);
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
                row.classList.toggle('is-regime-active', regimesAttr.includes(String(rIdx)));
            });
        }

        stopBtns.forEach((btn) => {
            const bExp = parseFloat(btn.getAttribute('data-exp') || '0');
            btn.classList.toggle('is-active', Math.abs(bExp - exp) < 1.9);
        });
    }

    // High-DPI responsive canvas sizing
    let cssW = 1312;
    let cssH = 310;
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
    // LOGARITHMIC CAMERA LAYER HELPER (TRUE NESTED SPATIAL ZOOM)
    // -------------------------------------------------------------------------
    /**
     * Transforms local object coordinates (where R_UNIT = 102px is 1:1 scale)
     * by pxScale = ZOOM_BASE^(objExp - currentExp) around viewport center (cx, cy).
     * As currentExp increases (zooming out), pxScale shrinks toward 0 into the center;
     * as currentExp decreases (zooming in), pxScale expands past the viewport edges.
     */
    function renderNestedLayer(objExp, exp, cx, cy, drawFn) {
        const delta = objExp - exp;
        // Visible across ~12 orders of magnitude simultaneously (-6.8 shrunk core to +4.9 outer surround)
        if (delta < -6.8 || delta > 4.9) return;

        const pxScale = Math.pow(ZOOM_BASE, delta);
        let alpha = 1.0;
        if (delta < -2.2) {
            alpha = Math.max(0, 1 - (-2.2 - delta) / 4.6);
        } else if (delta > 1.8) {
            alpha = Math.max(0, 1 - (delta - 1.8) / 3.1);
        }
        // Smooth cubic ease so layers never pop
        alpha = alpha * alpha * (3 - 2 * alpha);
        if (alpha < 0.015) return;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(pxScale, pxScale);
        ctx.globalAlpha = alpha;
        // Stroke helper keeps vector lines crisp 1-2px on screen regardless of magnification
        const lw = (screenPx) => screenPx / pxScale;
        drawFn(lw, pxScale, delta);
        ctx.restore();
    }

    // Eames-style Concentric Powers-of-Ten 10^n m Reference Reticle Frames
    function drawPowersOfTenFrames(exp, cx, cy, playH) {
        const maxHalf = Math.max(cssW, playH) * 0.85;
        ctx.save();
        ctx.font = '600 10px "Space Grotesk", sans-serif';

        for (let d = -35; d <= 27; d++) {
            const delta = d - exp;
            if (delta < -8.5 || delta > 6.5) continue;
            const halfH = R_UNIT * Math.pow(ZOOM_BASE, delta);
            const halfW = halfH * 1.45;
            if (halfH < 6 || halfH > maxHalf) continue;

            const isMajor = d % 5 === 0;
            let fade = 1.0;
            if (halfH < 24) fade = (halfH - 6) / 18;
            else if (halfH > playH * 0.46) fade = Math.max(0, 1 - (halfH - playH * 0.46) / (maxHalf - playH * 0.46));

            if (fade <= 0.02) continue;

            if (isMajor) {
                const x0 = cx - halfW;
                const y0 = cy - halfH;
                const w = halfW * 2;
                const h = halfH * 2;

                // Subtle hairline frame
                ctx.strokeStyle = `rgba(148, 163, 184, ${(0.16 * fade).toFixed(3)})`;
                ctx.lineWidth = 1;
                ctx.strokeRect(x0, y0, w, h);

                // Crisp corner L-brackets
                const br = Math.min(12, halfH * 0.25);
                ctx.strokeStyle = `rgba(100, 255, 218, ${(0.42 * fade).toFixed(3)})`;
                ctx.lineWidth = 1.25;
                ctx.beginPath();
                // Top-left
                ctx.moveTo(x0, y0 + br); ctx.lineTo(x0, y0); ctx.lineTo(x0 + br, y0);
                // Top-right
                ctx.moveTo(x0 + w - br, y0); ctx.lineTo(x0 + w, y0); ctx.lineTo(x0 + w, y0 + br);
                // Bottom-left
                ctx.moveTo(x0, y0 + h - br); ctx.lineTo(x0, y0 + h); ctx.lineTo(x0 + br, y0 + h);
                // Bottom-right
                ctx.moveTo(x0 + w - br, y0 + h); ctx.lineTo(x0 + w, y0 + h); ctx.lineTo(x0 + w, y0 + h - br);
                ctx.stroke();

                if (halfH > 22 && y0 > 12 && x0 + w < cssW - 10) {
                    ctx.fillStyle = `rgba(203, 213, 225, ${(0.68 * fade).toFixed(3)})`;
                    ctx.textAlign = 'right';
                    ctx.fillText(`10${toSuperscript(d)} m`, x0 + w - 4, y0 - 4);
                }
            } else {
                // Intermediate single-decade subtle radial ring
                ctx.beginPath();
                ctx.arc(cx, cy, halfH, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(148, 163, 184, ${(0.055 * fade).toFixed(3)})`;
                ctx.lineWidth = 0.8;
                ctx.stroke();
            }
        }

        // Subtle center optical crosshair
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy); ctx.lineTo(cx + 8, cy);
        ctx.moveTo(cx, cy - 8); ctx.lineTo(cx, cy + 8);
        ctx.stroke();

        ctx.restore();
    }

    // -------------------------------------------------------------------------
    // 15 NESTED PHYSICAL STRUCTURES (FROM +26 HUBBLE HORIZON DOWN TO -35 PLANCK)
    // -------------------------------------------------------------------------
    const STRUCTURES = [
        // 1. +26.0: Observable Hubble Horizon & Filamentary Cosmic Web
        {
            exp: 26.0,
            draw(t, lw) {
                // Causal Hubble horizon shell
                ctx.beginPath();
                ctx.arc(0, 0, R_UNIT * 1.15, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
                ctx.lineWidth = lw(1.8);
                ctx.stroke();

                // Cosmic web filaments & supercluster nodes
                const nodes = [];
                for (let i = 0; i < 14; i++) {
                    const a = i * 2.39996 + t * 0.03;
                    const r = R_UNIT * (0.24 + 0.78 * Math.sqrt((i + 0.5) / 14));
                    nodes.push({ x: Math.cos(a) * r * 1.15, y: Math.sin(a) * r * 0.88 });
                }
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.32)';
                ctx.lineWidth = lw(1.1);
                for (let i = 0; i < nodes.length; i++) {
                    for (let j = i + 1; j < nodes.length; j++) {
                        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
                        if (d < R_UNIT * 0.68) {
                            ctx.beginPath();
                            ctx.moveTo(nodes[i].x, nodes[i].y);
                            ctx.lineTo(nodes[j].x, nodes[j].y);
                            ctx.stroke();
                        }
                    }
                }
                nodes.forEach((n) => {
                    ctx.beginPath();
                    ctx.arc(n.x, n.y, lw(2.6), 0, Math.PI * 2);
                    ctx.fillStyle = '#fde68a';
                    ctx.fill();
                });
            },
        },

        // 2. +20.8: Logarithmic Spiral Galaxy & Dark-Matter Halo
        {
            exp: 20.8,
            draw(t, lw) {
                const arms = 4;
                for (let arm = 0; arm < arms; arm++) {
                    const baseAngle = (arm * Math.PI * 2) / arms - t * 0.35;
                    ctx.beginPath();
                    for (let s = 0; s <= 55; s++) {
                        const u = s / 55;
                        const r = R_UNIT * (0.08 + u * 1.08);
                        const theta = baseAngle + u * 3.4;
                        const x = Math.cos(theta) * r * 1.25;
                        const y = Math.sin(theta) * r * 0.72;
                        if (s === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.strokeStyle = arm % 2 === 0 ? 'rgba(251, 191, 36, 0.75)' : 'rgba(253, 224, 71, 0.45)';
                    ctx.lineWidth = lw(1.7);
                    ctx.stroke();
                }
                // Dark matter virial halo contour
                ctx.beginPath();
                ctx.ellipse(0, 0, R_UNIT * 1.38, R_UNIT * 0.84, 0, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
                ctx.lineWidth = lw(1.0);
                ctx.stroke();
            },
        },

        // 3. +15.5: Interstellar Gravitational Einstein Ring Lensing
        {
            exp: 15.5,
            draw(t, lw) {
                const shift = Math.sin(t * 0.7) * 0.32;
                [0, 1].forEach((arcIdx) => {
                    const a0 = (arcIdx === 0 ? -0.85 : 2.25) + shift;
                    ctx.beginPath();
                    ctx.arc(0, 0, R_UNIT * 0.96, a0, a0 + 1.65);
                    ctx.strokeStyle = 'rgba(253, 224, 71, 0.82)';
                    ctx.lineWidth = lw(2.1);
                    ctx.stroke();
                });
                ctx.beginPath();
                ctx.arc(0, 0, R_UNIT * 0.96, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(251, 191, 36, 0.24)';
                ctx.lineWidth = lw(1.0);
                ctx.stroke();
            },
        },

        // 4. +11.2: Stellar & Keplerian Planetary System
        {
            exp: 11.2,
            draw(t, lw) {
                const orbits = [
                    { rx: 0.34, ry: 0.24, speed: 1.9, col: '#93c5fd' },
                    { rx: 0.62, ry: 0.43, speed: 1.15, col: '#64ffda' },
                    { rx: 0.96, ry: 0.66, speed: 0.68, col: '#fcd34d' },
                    { rx: 1.32, ry: 0.88, speed: 0.42, col: '#fda4af' },
                ];
                orbits.forEach((o, idx) => {
                    const a = R_UNIT * o.rx;
                    const b = R_UNIT * o.ry;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, a, b, 0, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(226, 232, 240, 0.26)';
                    ctx.lineWidth = lw(1.1);
                    ctx.stroke();

                    const ang = t * o.speed + idx * 1.7;
                    const px = Math.cos(ang) * a;
                    const py = Math.sin(ang) * b;
                    ctx.beginPath();
                    ctx.arc(px, py, lw(3.4), 0, Math.PI * 2);
                    ctx.fillStyle = o.col;
                    ctx.fill();
                });
            },
        },

        // 5. +6.8: Planetary Body & Dipolar Magnetosphere
        {
            exp: 6.8,
            draw(t, lw) {
                // Dipolar magnetic field lobes
                [-1, 1].forEach((side) => {
                    [0.65, 1.0, 1.35].forEach((shell) => {
                        ctx.beginPath();
                        for (let s = 0; s <= 40; s++) {
                            const theta = (s / 40) * Math.PI;
                            const r = R_UNIT * shell * Math.pow(Math.sin(theta), 2);
                            const x = side * r * Math.sin(theta) * 1.15;
                            const y = -r * Math.cos(theta) * 0.9;
                            if (s === 0) ctx.moveTo(x, y);
                            else ctx.lineTo(x, y);
                        }
                        ctx.strokeStyle = 'rgba(96, 165, 250, 0.46)';
                        ctx.lineWidth = lw(1.25);
                        ctx.stroke();
                    });
                });

                // Planet limb
                ctx.beginPath();
                ctx.arc(0, 0, R_UNIT * 0.28, 0, Math.PI * 2);
                ctx.strokeStyle = '#60a5fa';
                ctx.lineWidth = lw(2.0);
                ctx.stroke();

                // Low-orbit geodesic ring
                const satA = t * 1.6;
                ctx.beginPath();
                ctx.ellipse(0, 0, R_UNIT * 0.46, R_UNIT * 0.2, -0.32, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(100, 255, 218, 0.65)';
                ctx.lineWidth = lw(1.3);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(Math.cos(satA) * R_UNIT * 0.45, Math.sin(satA) * R_UNIT * 0.18, lw(2.8), 0, Math.PI * 2);
                ctx.fillStyle = '#64ffda';
                ctx.fill();
            },
        },

        // 6. +3.6: Relativistic Schwarzschild Throat & Null-Geodesic Lensing
        {
            exp: 3.6,
            draw(t, lw) {
                const rs = R_UNIT * 0.28;
                const rPh = rs * 1.5;

                // Bent null-geodesic rays passing throat
                [-0.95, -0.68, -0.46, 0.46, 0.68, 0.95].forEach((bNorm) => {
                    const b = bNorm * R_UNIT;
                    const sign = b < 0 ? -1 : 1;
                    const bend = (rs * 0.55) / Math.abs(bNorm);
                    ctx.beginPath();
                    for (let s = 0; s <= 50; s++) {
                        const u = (s / 50) * 2 - 1; // -1..+1
                        const x = u * R_UNIT * 1.75;
                        const pinch = -sign * bend * 0.45 * Math.exp(-u * u * 3.2);
                        const defl = -sign * bend * 0.38 * (0.5 + 0.5 * Math.tanh(u * 2.2));
                        const y = b + pinch + defl;
                        if (s === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.strokeStyle = 'rgba(251, 146, 60, 0.52)';
                    ctx.lineWidth = lw(1.35);
                    ctx.stroke();
                });

                // Photon sphere r = 3GM/c²
                ctx.beginPath();
                ctx.arc(0, 0, rPh, 0, Math.PI * 2);
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = lw(1.9);
                ctx.stroke();

                // Event horizon
                ctx.beginPath();
                ctx.arc(0, 0, rs, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
                ctx.lineWidth = lw(1.4);
                ctx.stroke();
            },
        },

        // 7. 0.0: Human & Laboratory Continuum (Navier–Stokes Vortex Wake & Phase Portrait)
        {
            exp: 0.0,
            draw(t, lw) {
                const cylR = R_UNIT * 0.22;
                const spanX = R_UNIT * 2.2;

                // Streamlines deflecting around central obstacle + Kármán wake
                for (let i = -4; i <= 4; i++) {
                    if (i === 0) continue;
                    const y0 = (i / 4) * R_UNIT * 0.88;
                    ctx.beginPath();
                    for (let s = 0; s <= 64; s++) {
                        const x = -spanX + (s / 64) * (spanX * 2);
                        const r2 = x * x + y0 * y0 + R_UNIT * 4;
                        let y = y0 + (y0 * cylR * cylR * 1.6) / r2;
                        if (x > 0) {
                            const wake = Math.exp(-Math.pow(y0 / (R_UNIT * 0.65), 2)) * Math.min(1, x / (R_UNIT * 0.5));
                            y += wake * Math.sin((x / R_UNIT) * 4.2 - t * 3.4) * (R_UNIT * 0.18);
                        }
                        if (s === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.strokeStyle = 'rgba(100, 255, 218, 0.52)';
                    ctx.lineWidth = lw(1.4);
                    ctx.stroke();
                }

                // Shedding downstream vortices
                for (let v = 0; v < 4; v++) {
                    const prog = ((t * 0.55 + v * 0.25) % 1);
                    const vx = cylR * 1.4 + prog * spanX * 0.82;
                    const sign = v % 2 === 0 ? 1 : -1;
                    const vy = sign * R_UNIT * 0.16 + Math.sin((vx / R_UNIT) * 4.2 - t * 3.4) * (R_UNIT * 0.08);
                    ctx.beginPath();
                    ctx.arc(vx, vy, R_UNIT * (0.06 + prog * 0.08), 0, Math.PI * 2);
                    ctx.strokeStyle = `rgba(100, 255, 218, ${((1 - prog) * 0.65).toFixed(3)})`;
                    ctx.lineWidth = lw(1.35);
                    ctx.stroke();
                }

                // Central cylinder boundary
                ctx.beginPath();
                ctx.arc(0, 0, cylR, 0, Math.PI * 2);
                ctx.strokeStyle = '#64ffda';
                ctx.lineWidth = lw(2.0);
                ctx.stroke();
            },
        },

        // 8. -4.5: Optical Electromagnetic Wave (E ⊥ B) & Micro-Eddies
        {
            exp: -4.5,
            draw(t, lw) {
                const span = R_UNIT * 1.85;
                // E-field vertical transverse wave
                ctx.beginPath();
                for (let s = 0; s <= 72; s++) {
                    const u = (s / 72) * 2 - 1;
                    const x = u * span;
                    const env = Math.cos(u * Math.PI * 0.46);
                    const y = Math.sin(u * Math.PI * 3.5 - t * 3.8) * R_UNIT * 0.58 * env;
                    if (s === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.strokeStyle = '#2dd4bf';
                ctx.lineWidth = lw(1.9);
                ctx.stroke();

                // Orthogonal B-field perspective wave
                ctx.beginPath();
                for (let s = 0; s <= 72; s++) {
                    const u = (s / 72) * 2 - 1;
                    const x = u * span;
                    const env = Math.cos(u * Math.PI * 0.46);
                    const zProj = Math.sin(u * Math.PI * 3.5 - t * 3.8) * R_UNIT * 0.26 * env;
                    if (s === 0) ctx.moveTo(x + zProj * 0.55, -zProj);
                    else ctx.lineTo(x + zProj * 0.55, -zProj);
                }
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.68)';
                ctx.lineWidth = lw(1.45);
                ctx.stroke();
            },
        },

        // 9. -8.0: Crystalline Bravais Ion Lattice & Bloch Standing Waves
        {
            exp: -8.0,
            draw(t, lw) {
                const step = R_UNIT * 0.46;
                // Periodic Bravais lattice bonds & ion cores
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
                ctx.lineWidth = lw(1.0);
                for (let gx = -3; gx <= 3; gx++) {
                    ctx.beginPath();
                    ctx.moveTo(gx * step, -2 * step);
                    ctx.lineTo(gx * step, 2 * step);
                    ctx.stroke();
                }
                for (let gy = -2; gy <= 2; gy++) {
                    ctx.beginPath();
                    ctx.moveTo(-3 * step, gy * step);
                    ctx.lineTo(3 * step, gy * step);
                    ctx.stroke();
                }

                for (let gx = -3; gx <= 3; gx++) {
                    for (let gy = -2; gy <= 2; gy++) {
                        const x = gx * step;
                        const y = gy * step;
                        const phase = 0.5 + 0.5 * Math.cos(gx * 1.2 + gy * 0.8 - t * 2.6);
                        ctx.beginPath();
                        ctx.arc(x, y, lw(2.4 + phase * 2.0), 0, Math.PI * 2);
                        ctx.fillStyle = `rgba(125, 211, 252, ${(0.45 + 0.5 * phase).toFixed(3)})`;
                        ctx.fill();
                    }
                }
            },
        },

        // 10. -10.2: Bohr Atom & Quantized de Broglie Standing-Wave Orbitals
        {
            exp: -10.2,
            draw(t, lw) {
                // Standing de Broglie circular matter-wave shells (n = 2, 3, 4)
                [
                    { n: 3, r: 0.48, col: 'rgba(125, 211, 252, 0.65)' },
                    { n: 5, r: 0.82, col: 'rgba(56, 189, 248, 0.85)' },
                    { n: 7, r: 1.14, col: 'rgba(56, 189, 248, 0.42)' },
                ].forEach((sh) => {
                    ctx.beginPath();
                    const pts = 96;
                    for (let s = 0; s <= pts; s++) {
                        const a = (s / pts) * Math.PI * 2;
                        const mod = 1 + 0.085 * Math.cos(sh.n * a - t * 2.8);
                        const rad = R_UNIT * sh.r * mod;
                        const x = Math.cos(a) * rad;
                        const y = Math.sin(a) * rad;
                        if (s === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.closePath();
                    ctx.strokeStyle = sh.col;
                    ctx.lineWidth = lw(1.65);
                    ctx.stroke();
                });

                // 2p probability density lobes
                [0, Math.PI * 0.5].forEach((rot, idx) => {
                    ctx.beginPath();
                    for (let s = 0; s <= 80; s++) {
                        const a = (s / 80) * Math.PI * 2;
                        const r = R_UNIT * 0.72 * Math.abs(Math.cos(a));
                        const x = Math.cos(a + rot) * r;
                        const y = Math.sin(a + rot) * r;
                        if (s === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.strokeStyle = idx === 0 ? 'rgba(186, 230, 253, 0.55)' : 'rgba(125, 211, 252, 0.3)';
                    ctx.lineWidth = lw(1.2);
                    ctx.stroke();
                });
            },
        },

        // 11. -13.0: Atomic Nucleus Shell & Relativistic Compton Ring
        {
            exp: -13.0,
            draw(t, lw) {
                // Relativistic Compton wavelength ring
                ctx.beginPath();
                ctx.arc(0, 0, R_UNIT * 0.98, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(129, 140, 248, 0.52)';
                ctx.lineWidth = lw(1.4);
                ctx.stroke();

                // Packed proton/neutron nucleon cluster
                for (let i = 0; i < 12; i++) {
                    const a = i * 2.39996 + t * 0.5;
                    const r = R_UNIT * (0.12 + 0.32 * Math.sqrt(i / 12));
                    const x = Math.cos(a) * r;
                    const y = Math.sin(a) * r;
                    ctx.beginPath();
                    ctx.arc(x, y, R_UNIT * 0.13, 0, Math.PI * 2);
                    ctx.strokeStyle = i % 2 === 0 ? '#818cf8' : '#f472b6';
                    ctx.lineWidth = lw(1.55);
                    ctx.stroke();
                }
            },
        },

        // 12. -15.2: Proton Hadron & QCD Color Flux-Tube Confinement
        {
            exp: -15.2,
            draw(t, lw) {
                // Confinement bag boundary
                ctx.beginPath();
                ctx.arc(0, 0, R_UNIT * 0.96, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(244, 114, 182, 0.36)';
                ctx.lineWidth = lw(1.3);
                ctx.stroke();

                const qCols = ['#fb7185', '#4ade80', '#60a5fa'];
                for (let i = 0; i < 3; i++) {
                    const a = t * 1.2 + (i * Math.PI * 2) / 3;
                    const rad = R_UNIT * (0.64 + 0.08 * Math.sin(t * 2.5 + i * 2));
                    const qx = Math.cos(a) * rad;
                    const qy = Math.sin(a) * rad;
                    const nx = -Math.sin(a);
                    const ny = Math.cos(a);

                    // Coiling gluon flux string from Steiner Y-junction at (0,0)
                    ctx.beginPath();
                    for (let s = 0; s <= 32; s++) {
                        const u = s / 32;
                        const coil = Math.sin(u * Math.PI * 6 - t * 5 + i) * (R_UNIT * 0.07) * Math.sin(Math.PI * u);
                        const x = qx * u + nx * coil;
                        const y = qy * u + ny * coil;
                        if (s === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.strokeStyle = 'rgba(244, 114, 182, 0.85)';
                    ctx.lineWidth = lw(1.85);
                    ctx.stroke();

                    ctx.beginPath();
                    ctx.arc(qx, qy, lw(5.2), 0, Math.PI * 2);
                    ctx.fillStyle = qCols[i];
                    ctx.fill();
                }
            },
        },

        // 13. -22.0: Electroweak Gauge Vertex & Chiral Neutrino Wavelets
        {
            exp: -22.0,
            draw(t, lw) {
                // 4-leg Feynman gauge boson radiation vertex
                for (let leg = 0; leg < 4; leg++) {
                    const a = (leg * Math.PI) / 2 + 0.42;
                    const ca = Math.cos(a);
                    const sa = Math.sin(a);
                    ctx.beginPath();
                    for (let s = 0; s <= 40; s++) {
                        const u = s / 40;
                        const r = u * R_UNIT * 1.15;
                        const wig = (leg % 2 === 0 ? Math.sin(u * Math.PI * 8 - t * 4) : 0) * (R_UNIT * 0.075);
                        const x = ca * r - sa * wig;
                        const y = sa * r + ca * wig;
                        if (s === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.strokeStyle = leg % 2 === 0 ? '#f472b6' : '#c084fc';
                    ctx.lineWidth = lw(1.7);
                    ctx.stroke();
                }
            },
        },

        // 14. -29.0: Grand Unified Symmetry Vacuum & Polarization Loops
        {
            exp: -29.0,
            draw(t, lw) {
                for (let k = 1; k <= 3; k++) {
                    ctx.beginPath();
                    const pts = 72;
                    for (let s = 0; s <= pts; s++) {
                        const a = (s / pts) * Math.PI * 2;
                        const r = R_UNIT * (0.34 * k) * (1 + 0.09 * Math.sin(6 * a + t * (2.2 - 0.4 * k)));
                        const x = Math.cos(a) * r;
                        const y = Math.sin(a) * r;
                        if (s === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.closePath();
                    ctx.strokeStyle = `rgba(168, 85, 247, ${(0.82 - k * 0.18).toFixed(2)})`;
                    ctx.lineWidth = lw(1.55);
                    ctx.stroke();
                }
            },
        },

        // 15. -35.0: Planck Spacetime Foam & Feynman Path-Integral Stationary Phase
        {
            exp: -35.0,
            draw(t, lw) {
                const span = R_UNIT * 1.45;
                // Undulating quantum metric lattice
                ctx.strokeStyle = 'rgba(192, 132, 252, 0.28)';
                ctx.lineWidth = lw(1.0);
                for (let r = -2; r <= 2; r++) {
                    ctx.beginPath();
                    for (let s = 0; s <= 36; s++) {
                        const u = (s / 36) * 2 - 1;
                        const x = u * span;
                        const y = r * (R_UNIT * 0.36) + Math.sin(u * 7 + t * 2.4 + r) * (R_UNIT * 0.08);
                        if (s === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.stroke();
                }

                // Interfering off-shell Feynman paths around δS = 0
                for (let k = -3; k <= 3; k++) {
                    ctx.beginPath();
                    for (let s = 0; s <= 56; s++) {
                        const u = s / 56;
                        const x = -span + u * span * 2;
                        const env = Math.sin(Math.PI * u);
                        const y =
                            k * (R_UNIT * 0.24) * env +
                            (k === 0 ? 0 : Math.sin(u * Math.PI * (3 + Math.abs(k)) + t * 2.6 + k) * (R_UNIT * 0.09) * env);
                        if (s === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.strokeStyle = k === 0 ? '#f3e8ff' : 'rgba(192, 132, 252, 0.48)';
                    ctx.lineWidth = lw(k === 0 ? 2.3 : 1.25);
                    ctx.stroke();
                }
            },
        },
    ];

    // Gliding Logarithmic Scale Ruler Tape along bottom 36px of full-width canvas
    function drawLogScaleRuler(exp) {
        const rulerTop = cssH - 36;
        const centerX = cssW * 0.5;
        const pxPerDecade = 36;

        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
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
                ctx.fillStyle = 'rgba(203, 213, 225, 0.8)';
                ctx.fillText(`10${toSuperscript(d)}m`, x, rulerTop + 21);
            }
        }

        BENCHMARKS.forEach((bm) => {
            const x = centerX + (bm.exp - exp) * pxPerDecade;
            if (x < -30 || x > cssW + 30) return;
            ctx.fillStyle = '#64ffda';
            ctx.beginPath();
            ctx.arc(x, rulerTop + 30, 2.1, 0, Math.PI * 2);
            ctx.fill();
        });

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
        ctx.lineWidth = 1.5;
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

        if (Math.abs(targetExp - currentExp) > 0.005) {
            currentExp += (targetExp - currentExp) * 0.16;
            if (Math.abs(targetExp - currentExp) <= 0.02) {
                currentExp = targetExp;
            }
            slider.value = currentExp.toFixed(1);
            syncTelemetryUI(currentExp);
        }

        ctx.clearRect(0, 0, cssW, cssH);

        const playH = cssH - 36;
        const cx = cssW * 0.5;
        const cy = playH * 0.5;

        // Clip nested spatial zoom strictly above the bottom ruler tape
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, cssW, playH);
        ctx.clip();

        drawPowersOfTenFrames(currentExp, cx, cy, playH);
        for (let i = 0; i < STRUCTURES.length; i++) {
            const st = STRUCTURES[i];
            renderNestedLayer(st.exp, currentExp, cx, cy, (lw, pxScale, delta) => {
                st.draw(t, lw, pxScale, delta);
            });
        }
        ctx.restore();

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

    slider.addEventListener('input', () => {
        currentExp = clampExp(parseFloat(slider.value) || 0);
        targetExp = currentExp;
        syncTelemetryUI(currentExp);
        if (!rafId) renderFrame(performance.now());
    });

    // Direct horizontal pointer scrubbing across the full-width canvas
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
        const deltaDecades = -dx / 16;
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

    // Independent up-down expand/collapse for 01–03 topic accordions
    const accordionTriggers = Array.from(document.querySelectorAll('.ha-accordion-trigger'));
    accordionTriggers.forEach((trigger) => {
        trigger.addEventListener('click', () => {
            const section = trigger.closest('.ha-accordion-section');
            if (!section) return;
            const willOpen = !section.classList.contains('is-open');
            section.classList.toggle('is-open', willOpen);
            trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            const inner = section.querySelector('.ha-accordion-inner');
            if (inner) {
                if (willOpen) {
                    inner.removeAttribute('inert');
                } else {
                    inner.setAttribute('inert', '');
                }
            }
        });
    });

    // -------------------------------------------------------------------------
    // SECTION 04: HOVER-TO-IGNITE MICRO-CANVASES (STILL AT REST, 60FPS ON HOVER)
    // -------------------------------------------------------------------------
    const labCanvases = Array.from(document.querySelectorAll('.ha-lab-canvas[data-lab-plate]'));

    const PLATE_RENDERERS = {
        // 1. Relativistic Kerr Black Hole: Boyer-Lindquist shadow, lensed disk & g^4 Doppler beaming
        kerr(pCtx, w, h, t, active) {
            const cx = w * 0.5;
            const cy = h * 0.52;
            const rs = 17;

            // Lensed upper & lower Einstein halo arcs
            for (let k = 0; k < 3; k++) {
                const rad = rs * (1.42 + k * 0.34);
                pCtx.beginPath();
                pCtx.ellipse(cx + 2, cy, rad * 1.45, rad * 0.92, 0, Math.PI * 1.08, Math.PI * 1.92);
                pCtx.strokeStyle = `rgba(251, 191, 36, ${(0.45 - k * 0.12).toFixed(2)})`;
                pCtx.lineWidth = 1.4 - k * 0.25;
                pCtx.stroke();

                pCtx.beginPath();
                pCtx.ellipse(cx + 2, cy, rad * 1.35, rad * 0.76, 0, Math.PI * 0.12, Math.PI * 0.88);
                pCtx.strokeStyle = `rgba(245, 158, 11, ${(0.28 - k * 0.08).toFixed(2)})`;
                pCtx.lineWidth = 1.1;
                pCtx.stroke();
            }

            // Inclined relativistic accretion disk (left prograde Doppler-boosted, right redshifted)
            for (let rIdx = 0; rIdx < 4; rIdx++) {
                const rx = rs * (2.3 + rIdx * 0.72);
                const ry = rx * 0.23;

                // Approaching bright left wing (g^4 beaming)
                pCtx.beginPath();
                pCtx.ellipse(cx, cy + 2, rx, ry, -0.07, Math.PI * 0.52, Math.PI * 1.48);
                pCtx.strokeStyle = rIdx === 0 ? '#fef08a' : `rgba(251, 191, 36, ${(0.82 - rIdx * 0.18).toFixed(2)})`;
                pCtx.lineWidth = rIdx === 0 ? 2.1 : 1.3;
                pCtx.stroke();

                // Receding redshifted right wing
                pCtx.beginPath();
                pCtx.ellipse(cx, cy + 2, rx, ry, -0.07, -Math.PI * 0.48, Math.PI * 0.48);
                pCtx.strokeStyle = `rgba(217, 119, 6, ${(0.42 - rIdx * 0.08).toFixed(2)})`;
                pCtx.lineWidth = 1.15;
                pCtx.stroke();
            }

            // Orbiting plasma tracers (animate smoothly when hovered)
            for (let p = 0; p < 7; p++) {
                const ang = (p * Math.PI * 2) / 7 - t * (2.6 - (p % 3) * 0.35);
                const rx = rs * (2.45 + (p % 3) * 0.68);
                const ry = rx * 0.23;
                const px = cx + Math.cos(ang) * rx;
                const py = cy + 2 + Math.sin(ang) * ry - (px - cx) * 0.07;
                const doppler = 0.55 - 0.45 * Math.cos(ang); // Peaks on left side (ang ~ pi)
                pCtx.beginPath();
                pCtx.arc(px, py, 1.3 + doppler * (active ? 1.5 : 0.9), 0, Math.PI * 2);
                pCtx.fillStyle = doppler > 0.6 ? '#fef9c3' : 'rgba(251, 191, 36, 0.55)';
                pCtx.fill();
            }

            // Asymmetric D-shaped Kerr prograde shadow & photon ring
            pCtx.beginPath();
            pCtx.ellipse(cx + 2.5, cy, rs * 1.06, rs * 0.98, 0, 0, Math.PI * 2);
            pCtx.fillStyle = '#020617';
            pCtx.fill();
            pCtx.strokeStyle = '#fde047';
            pCtx.lineWidth = 1.5;
            pCtx.stroke();
        },

        // 2. Equation Explainer Suite: AST token tree, Bézier lineage edges & dimensional scan
        explainer(pCtx, w, h, t, active) {
            const rootX = w * 0.16;
            const rootY = h * 0.5;
            const col1X = w * 0.48;
            const col2X = w * 0.82;
            const nodes = [
                { x: col1X, y: h * 0.25, label: 'G_μν', dim: '[L⁻²]' },
                { x: col1X, y: h * 0.75, label: '8πG/c⁴', dim: '[M⁻¹L⁻¹T²]' },
                { x: col2X, y: h * 0.25, label: 'R_μν − ½Rg_μν', dim: 'Curvature' },
                { x: col2X, y: h * 0.75, label: 'T_μν', dim: 'Stress-Energy' },
            ];
            const edges = [
                [rootX, rootY, nodes[0].x, nodes[0].y, 0],
                [rootX, rootY, nodes[1].x, nodes[1].y, 1],
                [nodes[0].x, nodes[0].y, nodes[2].x, nodes[2].y, 2],
                [nodes[1].x, nodes[1].y, nodes[3].x, nodes[3].y, 3],
            ];

            const activeIdx = active ? Math.floor((t * 1.8) % 4) : 0;

            edges.forEach(([x1, y1, x2, y2, idx]) => {
                const mx = (x1 + x2) * 0.5;
                pCtx.beginPath();
                pCtx.moveTo(x1, y1);
                pCtx.bezierCurveTo(mx, y1, mx, y2, x2, y2);
                const lit = idx === activeIdx;
                pCtx.strokeStyle = lit ? 'rgba(56, 189, 248, 0.9)' : 'rgba(56, 189, 248, 0.28)';
                pCtx.lineWidth = lit ? 1.8 : 1.15;
                pCtx.stroke();

                if (active && lit) {
                    const u = (t * 1.8) % 1;
                    const inv = 1 - u;
                    const px = inv * inv * inv * x1 + 3 * inv * inv * u * mx + 3 * inv * u * u * mx + u * u * u * x2;
                    const py = inv * inv * inv * y1 + 3 * inv * inv * u * y1 + 3 * inv * u * u * y2 + u * u * u * y2;
                    pCtx.beginPath();
                    pCtx.arc(px, py, 2.6, 0, Math.PI * 2);
                    pCtx.fillStyle = '#e0f2fe';
                    pCtx.fill();
                }
            });

            // Root axiom node
            pCtx.beginPath();
            pCtx.arc(rootX, rootY, 5, 0, Math.PI * 2);
            pCtx.fillStyle = '#38bdf8';
            pCtx.fill();

            pCtx.font = '600 9.5px "Space Grotesk", monospace';
            pCtx.textBaseline = 'middle';
            nodes.forEach((n, idx) => {
                const lit = idx === activeIdx;
                pCtx.beginPath();
                pCtx.arc(n.x, n.y, 3.6, 0, Math.PI * 2);
                pCtx.fillStyle = lit ? '#bae6fd' : '#0284c7';
                pCtx.fill();

                pCtx.fillStyle = lit ? '#f8fafc' : 'rgba(203, 213, 225, 0.78)';
                pCtx.fillText(n.label, n.x + 8, n.y - 5);
                pCtx.fillStyle = lit ? '#38bdf8' : 'rgba(100, 116, 139, 0.85)';
                pCtx.fillText(n.dim, n.x + 8, n.y + 7);
            });
        },

        // 3. Analytical Mechanics Legendre: Convex L(q_dot) tangent slope -> Hamiltonian H(q,p)
        legendre(pCtx, w, h, t, active) {
            const leftCx = w * 0.27;
            const baseY = h * 0.78;
            const spanW = w * 0.17;
            const curveH = h * 0.56;

            // Left axes & convex L(q_dot) parabola
            pCtx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
            pCtx.lineWidth = 1;
            pCtx.beginPath();
            pCtx.moveTo(leftCx - spanW - 6, baseY);
            pCtx.lineTo(leftCx + spanW + 6, baseY);
            pCtx.stroke();

            pCtx.beginPath();
            for (let s = -24; s <= 24; s++) {
                const u = s / 24;
                const x = leftCx + u * spanW;
                const y = baseY - u * u * curveH;
                if (s === -24) pCtx.moveTo(x, y);
                else pCtx.lineTo(x, y);
            }
            pCtx.strokeStyle = '#a78bfa';
            pCtx.lineWidth = 1.9;
            pCtx.stroke();

            // Rolling tangent slope p = dL / dq_dot
            const phase = active ? t * 1.9 : 0.75;
            const u0 = 0.68 * Math.cos(phase);
            const tx = leftCx + u0 * spanW;
            const ty = baseY - u0 * u0 * curveH;
            const slope = (-2 * u0 * curveH) / spanW;

            pCtx.beginPath();
            pCtx.moveTo(tx - 26, ty - slope * 26);
            pCtx.lineTo(tx + 26, ty + slope * 26);
            pCtx.strokeStyle = '#ddd6fe';
            pCtx.lineWidth = 1.35;
            pCtx.stroke();

            pCtx.beginPath();
            pCtx.arc(tx, ty, 3.4, 0, Math.PI * 2);
            pCtx.fillStyle = '#f5f3ff';
            pCtx.fill();

            // Duality mapping bridge arrow
            const rightCx = w * 0.74;
            const rightCy = h * 0.5;
            pCtx.strokeStyle = 'rgba(167, 139, 250, 0.32)';
            pCtx.setLineDash([3, 3]);
            pCtx.beginPath();
            pCtx.moveTo(w * 0.47, h * 0.5);
            pCtx.lineTo(w * 0.56, h * 0.5);
            pCtx.stroke();
            pCtx.setLineDash([]);

            // Right Hamiltonian phase-space ellipses H(q, p) = E
            [0.48, 0.78, 1.06].forEach((s, idx) => {
                pCtx.beginPath();
                pCtx.ellipse(rightCx, rightCy, w * 0.14 * s, h * 0.31 * s, 0, 0, Math.PI * 2);
                pCtx.strokeStyle = idx === 1 ? 'rgba(167, 139, 250, 0.85)' : 'rgba(167, 139, 250, 0.28)';
                pCtx.lineWidth = idx === 1 ? 1.7 : 1.05;
                pCtx.stroke();
            });

            const qx = rightCx + Math.sin(phase) * (w * 0.14 * 0.78);
            const py = rightCy - Math.cos(phase) * (h * 0.31 * 0.78);
            pCtx.beginPath();
            pCtx.arc(qx, py, 3.5, 0, Math.PI * 2);
            pCtx.fillStyle = '#ede9fe';
            pCtx.fill();
        },

        // 4. Chaotic Driven Pendulum: Homoclinic separatrix & stroboscopic Poincaré section
        pendulum(pCtx, w, h, t, active) {
            const cx = w * 0.5;
            const cy = h * 0.5;
            const amp = h * 0.34;

            // Upper & lower homoclinic separatrix curves p = ±2 cos(θ/2)
            [-1, 1].forEach((sgn) => {
                pCtx.beginPath();
                for (let px = 12; px <= w - 12; px += 4) {
                    const theta = ((px - cx) / (w * 0.34)) * Math.PI;
                    const y = cy + sgn * Math.cos(theta * 0.5) * amp;
                    if (px === 12) pCtx.moveTo(px, y);
                    else pCtx.lineTo(px, y);
                }
                pCtx.strokeStyle = 'rgba(244, 114, 182, 0.32)';
                pCtx.lineWidth = 1.2;
                pCtx.stroke();
            });

            // Closed inner libration contours
            [0.38, 0.68].forEach((r) => {
                pCtx.beginPath();
                pCtx.ellipse(cx, cy, w * 0.28 * r, amp * r, 0, 0, Math.PI * 2);
                pCtx.strokeStyle = 'rgba(244, 114, 182, 0.22)';
                pCtx.lineWidth = 1;
                pCtx.stroke();
            });

            // Stroboscopic Poincaré strange-attractor points
            for (let i = 0; i < 26; i++) {
                const s = i / 26;
                const ang = s * Math.PI * 3.6 + (active ? t * 0.45 : 0);
                const rad = 0.55 + 0.36 * Math.sin(i * 1.9);
                const px = cx + Math.cos(ang) * (w * 0.31 * rad);
                const py = cy + Math.sin(ang * 1.5) * (amp * 0.85 * rad);
                pCtx.beginPath();
                pCtx.arc(px, py, 1.55, 0, Math.PI * 2);
                pCtx.fillStyle = i % 3 === 0 ? '#fbcfe8' : 'rgba(244, 114, 182, 0.72)';
                pCtx.fill();
            }

            // Live RK4 phase trajectory ribbon
            const phase = active ? t * 2.6 : 1.1;
            pCtx.beginPath();
            for (let k = 0; k <= 28; k++) {
                const tau = phase - k * 0.065;
                const px = cx + Math.sin(tau) * (w * 0.24) + Math.sin(tau * 0.61) * (w * 0.08);
                const py = cy + Math.cos(tau) * (amp * 0.74) + Math.cos(tau * 1.7) * (amp * 0.18);
                if (k === 0) pCtx.moveTo(px, py);
                else pCtx.lineTo(px, py);
            }
            pCtx.strokeStyle = '#f472b6';
            pCtx.lineWidth = 1.85;
            pCtx.stroke();

            const hx = cx + Math.sin(phase) * (w * 0.24) + Math.sin(phase * 0.61) * (w * 0.08);
            const hy = cy + Math.cos(phase) * (amp * 0.74) + Math.cos(phase * 1.7) * (amp * 0.18);
            pCtx.beginPath();
            pCtx.arc(hx, hy, 3.3, 0, Math.PI * 2);
            pCtx.fillStyle = '#fdf2f8';
            pCtx.fill();
        },

        // 5. Physics Universe Graph: 4-tier Directed Acyclic Derivation Lattice & shortest-path solver
        universe_graph(pCtx, w, h, t, active) {
            const tiers = [
                [{ x: w * 0.12, y: h * 0.34 }, { x: w * 0.12, y: h * 0.68 }],
                [{ x: w * 0.37, y: h * 0.22 }, { x: w * 0.37, y: h * 0.52 }, { x: w * 0.37, y: h * 0.8 }],
                [{ x: w * 0.63, y: h * 0.28 }, { x: w * 0.63, y: h * 0.66 }],
                [{ x: w * 0.88, y: h * 0.36 }, { x: w * 0.88, y: h * 0.7 }],
            ];

            const dagEdges = [
                [tiers[0][0], tiers[1][0]],
                [tiers[0][0], tiers[1][1]],
                [tiers[0][1], tiers[1][1]],
                [tiers[0][1], tiers[1][2]],
                [tiers[1][0], tiers[2][0]],
                [tiers[1][1], tiers[2][0]],
                [tiers[1][1], tiers[2][1]],
                [tiers[1][2], tiers[2][1]],
                [tiers[2][0], tiers[3][0]],
                [tiers[2][0], tiers[3][1]],
                [tiers[2][1], tiers[3][1]],
            ];

            // Background DAG edges
            dagEdges.forEach(([a, b]) => {
                const mx = (a.x + b.x) * 0.5;
                pCtx.beginPath();
                pCtx.moveTo(a.x, a.y);
                pCtx.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y);
                pCtx.strokeStyle = 'rgba(52, 211, 153, 0.18)';
                pCtx.lineWidth = 1.05;
                pCtx.stroke();
            });

            // Highlighted shortest-path derivation chain (alternates smoothly when hovered)
            const altRoute = active && Math.floor((t * 0.55) % 2) === 1;
            const pathNodes = altRoute
                ? [tiers[0][1], tiers[1][1], tiers[2][1], tiers[3][1]]
                : [tiers[0][0], tiers[1][1], tiers[2][0], tiers[3][0]];

            for (let i = 0; i < pathNodes.length - 1; i++) {
                const a = pathNodes[i];
                const b = pathNodes[i + 1];
                const mx = (a.x + b.x) * 0.5;
                pCtx.beginPath();
                pCtx.moveTo(a.x, a.y);
                pCtx.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y);
                pCtx.strokeStyle = '#34d399';
                pCtx.lineWidth = 2.0;
                pCtx.stroke();
            }

            // Travelling proof pulse along the 3 shortest-path hops when hovered
            if (active) {
                const prog = ((t * 1.35) % 3);
                const seg = Math.min(2, Math.floor(prog));
                const u = prog - seg;
                const a = pathNodes[seg];
                const b = pathNodes[seg + 1];
                const mx = (a.x + b.x) * 0.5;
                const inv = 1 - u;
                const px = inv * inv * inv * a.x + 3 * inv * inv * u * mx + 3 * inv * u * u * mx + u * u * u * b.x;
                const py = inv * inv * inv * a.y + 3 * inv * inv * u * a.y + 3 * inv * u * u * b.y + u * u * u * b.y;
                pCtx.beginPath();
                pCtx.arc(px, py, 3.1, 0, Math.PI * 2);
                pCtx.fillStyle = '#ecfdf5';
                pCtx.fill();
            }

            // Render DAG nodes
            tiers.forEach((col) => {
                col.forEach((n) => {
                    const onPath = pathNodes.includes(n);
                    pCtx.beginPath();
                    pCtx.arc(n.x, n.y, onPath ? 4.2 : 2.8, 0, Math.PI * 2);
                    pCtx.fillStyle = onPath ? '#6ee7b7' : 'rgba(52, 211, 153, 0.38)';
                    pCtx.fill();
                });
            });
        },

        // 6. Quantum Tunneling & Schrödinger Well: Barrier V₀ > E, evanescent decay & transmission
        quantum_tunneling(pCtx, w, h, t, active) {
            const baseY = h * 0.62;
            const bLeft = w * 0.46;
            const bRight = w * 0.57;
            const bTop = h * 0.16;

            // Baseline axis & dashed particle energy level E < V₀
            pCtx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
            pCtx.lineWidth = 1;
            pCtx.beginPath();
            pCtx.moveTo(12, baseY);
            pCtx.lineTo(w - 12, baseY);
            pCtx.stroke();

            pCtx.setLineDash([3, 3]);
            pCtx.strokeStyle = 'rgba(100, 255, 218, 0.24)';
            pCtx.beginPath();
            pCtx.moveTo(14, h * 0.34);
            pCtx.lineTo(w - 14, h * 0.34);
            pCtx.stroke();
            pCtx.setLineDash([]);

            // Classical forbidden potential barrier V₀
            pCtx.fillStyle = 'rgba(56, 189, 248, 0.11)';
            pCtx.fillRect(bLeft, bTop, bRight - bLeft, baseY - bTop);
            pCtx.strokeStyle = 'rgba(125, 211, 252, 0.52)';
            pCtx.lineWidth = 1.25;
            pCtx.beginPath();
            pCtx.moveTo(bLeft, baseY);
            pCtx.lineTo(bLeft, bTop);
            pCtx.lineTo(bRight, bTop);
            pCtx.lineTo(bRight, baseY);
            pCtx.stroke();

            const phase = active ? t * 6.2 : 1.1;
            const kappa = 1.45 / Math.max(12, bRight - bLeft);
            const transAmp = Math.exp(-kappa * (bRight - bLeft));

            // Probability envelope |ψ(x)|² across incident, evanescent & transmitted zones
            pCtx.beginPath();
            for (let px = 14; px <= w - 14; px += 2) {
                let amp;
                if (px < bLeft) {
                    const dist = (bLeft - px) / (bLeft - 14);
                    const packet = Math.exp(-Math.pow((dist - 0.42) / 0.36, 2));
                    const standing = 0.78 + 0.22 * Math.cos((bLeft - px) * 0.22);
                    amp = 32 * packet * standing;
                } else if (px <= bRight) {
                    const entryAmp = 32 * Math.exp(-Math.pow(0.42 / 0.36, 2));
                    amp = entryAmp * Math.exp(-kappa * (px - bLeft));
                } else {
                    const entryAmp = 32 * Math.exp(-Math.pow(0.42 / 0.36, 2));
                    amp = entryAmp * transAmp;
                }
                const y = baseY - amp;
                if (px === 14) pCtx.moveTo(px, y);
                else pCtx.lineTo(px, y);
            }
            pCtx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
            pCtx.lineWidth = 1.2;
            pCtx.stroke();

            // Real oscillatory wavefunction Re[ψ(x,t)]
            pCtx.beginPath();
            for (let px = 14; px <= w - 14; px += 2) {
                let val;
                if (px < bLeft) {
                    const dist = (bLeft - px) / (bLeft - 14);
                    const packet = Math.exp(-Math.pow((dist - 0.42) / 0.36, 2));
                    const inc = Math.cos(px * 0.28 - phase);
                    const refl = 0.35 * Math.cos(-px * 0.28 - phase + 0.6);
                    val = 24 * packet * (inc + refl);
                } else if (px <= bRight) {
                    const bVal =
                        24 *
                        Math.exp(-Math.pow(0.42 / 0.36, 2)) *
                        (Math.cos(bLeft * 0.28 - phase) + 0.35 * Math.cos(-bLeft * 0.28 - phase + 0.6));
                    val = bVal * Math.exp(-kappa * (px - bLeft));
                } else {
                    const transBase = 24 * Math.exp(-Math.pow(0.42 / 0.36, 2)) * transAmp * 1.18;
                    val = transBase * Math.cos( bLeft * 0.28 + (px - bRight) * 0.28 - phase);
                }
                const y = baseY - val;
                if (px === 14) pCtx.moveTo(px, y);
                else pCtx.lineTo(px, y);
            }
            pCtx.strokeStyle = '#64ffda';
            pCtx.lineWidth = 1.75;
            pCtx.stroke();
        },
    };

    const labPlateStates = labCanvases.map((cEl) => {
        const key = cEl.getAttribute('data-lab-plate') || '';
        const renderer = PLATE_RENDERERS[key];
        const parentItem = cEl.closest('.ha-lab-item');
        const pCtx = cEl.getContext('2d');
        const state = {
            cEl,
            pCtx,
            renderer,
            w: 380,
            h: 92,
            active: false,
            raf: null,
            tOffset: 0,
            lastStart: 0,
        };

        function sizePlate() {
            const rect = cEl.parentElement.getBoundingClientRect();
            if (rect.width < 10 || rect.height < 10) return;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            state.w = rect.width;
            state.h = rect.height;
            cEl.width = Math.round(state.w * dpr);
            cEl.height = Math.round(state.h * dpr);
            pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawPlate(state.tOffset);
        }

        function drawPlate(tSec) {
            if (!renderer) return;
            pCtx.clearRect(0, 0, state.w, state.h);
            renderer(pCtx, state.w, state.h, tSec, state.active);
        }

        function stepPlate(now) {
            if (!state.active || document.hidden) {
                state.raf = null;
                return;
            }
            const elapsed = (now - state.lastStart) * 0.001;
            drawPlate(state.tOffset + elapsed);
            state.raf = requestAnimationFrame(stepPlate);
        }

        function ignite() {
            if (state.active) return;
            state.active = true;
            state.lastStart = performance.now();
            if (!state.raf) {
                state.raf = requestAnimationFrame(stepPlate);
            }
        }

        function extinguish() {
            if (!state.active) return;
            state.tOffset += (performance.now() - state.lastStart) * 0.001;
            state.active = false;
            if (state.raf) {
                cancelAnimationFrame(state.raf);
                state.raf = null;
            }
            drawPlate(state.tOffset);
        }

        if (parentItem) {
            parentItem.addEventListener('mouseenter', ignite);
            parentItem.addEventListener('mouseleave', extinguish);
            parentItem.addEventListener('focusin', ignite);
            parentItem.addEventListener('focusout', extinguish);
        }

        state.sizePlate = sizePlate;
        sizePlate();
        return state;
    });

    window.addEventListener('resize', () => {
        labPlateStates.forEach((st) => st.sizePlate());
    });

    syncTelemetryUI(currentExp);
    renderFrame(performance.now());
    startLoop();
});
