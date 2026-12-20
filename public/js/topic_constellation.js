(function () {
    'use strict';

    const root = document.querySelector('.playable-syllabus-view');
    if (!root) return;

    const domain = root.getAttribute('data-domain-slug') || 'classical-mechanics';
    const canvas = document.getElementById('playable-axiom-canvas');
    const slider = document.getElementById('playable-axiom-slider');
    const paramReadout = document.getElementById('playable-param-readout');
    const telemetryStrip = document.getElementById('playable-telemetry-strip');
    const stopButtons = Array.from(document.querySelectorAll('.ps-scale-stop[data-stop-val]'));
    const sliderTicks = Array.from(document.querySelectorAll('.ps-slider-tick[data-stop-val]'));

    // =========================================================================
    // 1. INDEPENDENT CHAPTER ACCORDIONS, FILTER & EQUATION DRAWER
    // =========================================================================
    const filterInput = document.getElementById('directory-filter-input');
    const matchCounter = document.getElementById('directory-match-counter');
    const chapterSections = Array.from(document.querySelectorAll('.ps-chapter-section'));
    const allRows = Array.from(document.querySelectorAll('.ps-treatise-row'));

    function setSectionOpenState(sec, open) {
        sec.classList.toggle('is-open', open);
        const trig = sec.querySelector('.ps-accordion-trigger');
        if (trig) {
            trig.setAttribute('aria-expanded', open ? 'true' : 'false');
        }
        const inner = sec.querySelector('.ps-accordion-inner');
        if (inner) {
            if (open) {
                inner.removeAttribute('inert');
            } else {
                inner.setAttribute('inert', '');
            }
        }
    }

    // Initialize userOpen state from server-rendered default-open (Chapter 01 open, 02..N collapsed)
    chapterSections.forEach((sec) => {
        sec.dataset.userOpen = sec.classList.contains('is-open') ? '1' : '0';
        const trig = sec.querySelector('.ps-accordion-trigger');
        if (trig) {
            trig.addEventListener('click', () => {
                const nextOpen = !sec.classList.contains('is-open');
                sec.dataset.userOpen = nextOpen ? '1' : '0';
                setSectionOpenState(sec, nextOpen);
            });
        }
    });

    if (filterInput) {
        const applyFilter = () => {
            const q = filterInput.value.trim().toLowerCase();
            let hits = 0;

            chapterSections.forEach((sec) => {
                let secHits = 0;
                sec.querySelectorAll('.ps-treatise-row').forEach((row) => {
                    const hay = (row.getAttribute('data-title') || '') + ' ' + (row.getAttribute('data-subtopic-slug') || '');
                    const match = !q || hay.includes(q);
                    row.style.display = match ? '' : 'none';
                    if (match) {
                        secHits++;
                        hits++;
                    }
                });
                sec.style.display = secHits > 0 ? '' : 'none';
                if (q) {
                    setSectionOpenState(sec, secHits > 0);
                } else {
                    setSectionOpenState(sec, sec.dataset.userOpen === '1');
                }
            });

            if (matchCounter) {
                matchCounter.textContent = q ? `${hits} / ${allRows.length}` : '';
            }
        };

        filterInput.addEventListener('input', applyFilter);
        filterInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && filterInput.value) {
                filterInput.value = '';
                applyFilter();
            }
        });
    }

    const eqDrawer = document.getElementById('topic-equations-drawer');
    if (eqDrawer) {
        eqDrawer.addEventListener('toggle', function () {
            if (this.open && window.MathJax && window.MathJax.typesetPromise) {
                window.MathJax.typesetPromise([this]).catch(() => {});
            }
        });
    }

    // =========================================================================
    // 2. 12 DOMAIN-SPECIFIC PLAYABLE AXIOM MICRO-EXPERIMENTS
    // =========================================================================
    if (!canvas || !canvas.getContext || !slider) return;

    const ctx = canvas.getContext('2d');
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resolveAccentRgb() {
        const raw = getComputedStyle(root).getPropertyValue('--accent-color').trim();
        const hexMatch = raw.match(/^#([0-9a-f]{3,8})$/i);
        if (hexMatch) {
            let h = hexMatch[1];
            if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
            return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
        }
        const rgbMatch = raw.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
        if (rgbMatch) return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
        return [100, 255, 218];
    }

    const [ar, ag, ab] = resolveAccentRgb();
    const accent = (alpha = 1) => `rgba(${ar}, ${ag}, ${ab}, ${alpha})`;

    let W = 740;
    let H = 244;
    let targetVal = parseFloat(slider.value);
    let smoothVal = targetVal;
    let isCanvasVisible = true;
    let rafId = null;

    // Animated domains that evolve continuously with time t
    const ANIMATED_DOMAINS = new Set([
        'relativity',
        'fluids-nonlinear',
        'quantum-physics',
        'classical-mechanics',
        'electromagnetism',
        'thermodynamics-statistical-mechanics',
        'astrophysics',
        'condensed-matter',
        'standard-model',
        'theoretical-physics',
        'mathematical-methods',
        'philosophy-of-physics',
    ]);

    function setTelemetry(items) {
        if (!telemetryStrip) return;
        telemetryStrip.innerHTML = items
            .map(it => `<div class="ps-telem-item"><span class="ps-telem-lbl">${it.label}</span><span class="ps-telem-val${it.accent ? ' is-accent' : ''}">${it.value}</span></div>`)
            .join('');
    }

    function thermoKelvinFromSlider(s) {
        const T = s * s;
        return Math.max(0.5, Math.min(1200, T));
    }

    function thermoSliderFromKelvin(T) {
        return Math.sqrt(Math.max(0.5, Math.min(1200, T)));
    }

    function formatSliderDisplay(v) {
        if (domain === 'relativity') {
            const g = 1 / Math.sqrt(Math.max(1e-5, 1 - v * v));
            return `${v.toFixed(3)} c (γ = ${g.toFixed(2)})`;
        }
        if (domain === 'astrophysics') {
            const sign = v < -0.004 ? '−' : '';
            const age = astroAgeTodayGyr(v).toFixed(1);
            const tag = Math.abs(v - 0.69) < 0.025 ? 'ΛCDM, ' : '';
            return `${sign}${Math.abs(v).toFixed(2)} (${tag}${age} Gyr)`;
        }
        if (domain === 'thermodynamics-statistical-mechanics') {
            const T = thermoKelvinFromSlider(v);
            return T < 10 ? T.toFixed(1) + ' K' : Math.round(T) + ' K';
        }
        if (domain === 'quantum-physics') {
            const pct = Math.round(v * 100);
            return pct === 0 ? '0% (Unobserved)' : (pct === 100 ? '100% (Measured)' : `${pct}%`);
        }
        if (domain === 'condensed-matter') {
            return `${v.toFixed(2)} (E_g = ${(2 * v).toFixed(2)} t)`;
        }
        if (domain === 'standard-model') {
            const sign = v > 0.004 ? '+' : (v < -0.004 ? '−' : '');
            const vevGev = v < 0 ? Math.round(246.22 * Math.sqrt(-v / 0.90)) : 0;
            return `${sign}${Math.abs(v).toFixed(2)} (v = ${vevGev} GeV)`;
        }
        if (domain === 'theoretical-physics') {
            const tag = v < 0.14 ? 'Classical' : (v < 0.40 ? 'WKB' : (v < 0.92 ? 'Crossover' : 'Quantum'));
            return `${v.toFixed(2)} S₀ (${tag})`;
        }
        if (domain === 'mathematical-methods') {
            const n = Math.max(1, Math.round(v));
            const isSq = typeof mmSim === 'undefined' || mmSim.mode === 'square';
            return isSq ? `N = ${n} (up to ${2 * n - 1}ω₀)` : `N = ${n} (1..${n}ω₀)`;
        }
        if (domain === 'philosophy-of-physics') {
            const rad = (v * Math.PI) / 180;
            const isLhv = typeof philSim !== 'undefined' && philSim.ontology === 'lhv';
            const sVal = isLhv ? evalLhvChsh(rad) : Math.abs(3 * Math.cos(2 * rad) - Math.cos(6 * rad));
            return isLhv ? `${v.toFixed(1)}° (|S_λ| = ${sVal.toFixed(2)})` : `${v.toFixed(1)}° (|S| = ${sVal.toFixed(2)})`;
        }
        const step = parseFloat(slider.step) || 0.01;
        if (step >= 1) return String(Math.round(v));
        if (step >= 0.1) return v.toFixed(1);
        if (step < 0.01) return (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(3);
        return v.toFixed(2);
    }

    function syncStopButtons(v) {
        if (!stopButtons.length) return;
        const min = parseFloat(slider.min) || 0;
        const max = parseFloat(slider.max) || 1;
        const tol = Math.max(1e-4, (max - min) * 0.032);
        let bestBtn = null;
        let bestDist = Infinity;
        stopButtons.forEach((btn) => {
            const sv = parseFloat(btn.getAttribute('data-stop-val') || '0');
            const d = Math.abs(sv - v);
            if (d <= tol && d < bestDist) {
                bestDist = d;
                bestBtn = btn;
            }
        });
        stopButtons.forEach((btn) => {
            btn.classList.toggle('is-active', btn === bestBtn);
        });
        if (sliderTicks.length) {
            const activeVal = bestBtn ? bestBtn.getAttribute('data-stop-val') : null;
            sliderTicks.forEach((tk) => {
                tk.classList.toggle('is-active', activeVal !== null && tk.getAttribute('data-stop-val') === activeVal);
            });
        }
    }

    function drawLabel(text, x, y, color = '#94a3b8', align = 'left', size = 11) {
        ctx.save();
        ctx.font = `600 ${size}px "Space Grotesk", sans-serif`;
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.fillText(text, x, y);
        ctx.restore();
    }

    // --- 1. RELATIVITY: Einstein Photon Light-Clock, Lorentz Contraction & Minkowski Causal Cone ---
    const REL_CLOCK_RATE = 1.05; // Lab half-bounces per second
    const relSim = {
        initialized: false,
        labPhase: 0.25,          // Continuous lab half-tick count (1.0 = one vertical bounce H_clock)
        shipPhase: 0.20,         // Continuous ship proper half-tick count (advances at 1/γ)
        shipU: 0.24,             // Normalized horizontal vessel center along flight track [0, 1]
        sawtooth: [],            // Recorded lab-frame (x, y) photon positions inside moving ship
        labMirrorFlash: 0,
        shipMirrorFlash: 0,
        // Bow/Stern Relativity-of-Simultaneity pulse state
        simPulse: null,          // { emitX, emitShipU, emitBeta, dist, sternHit, bowHit, sternX, bowX, age }
        // Draggable Test Spacetime Event E(x, ct) in Minkowski units
        evX: 1.08,
        evCt: 0.54,
        dragMode: null,          // 'event' | 'worldline' | 'ship' | null
        dragStartX: 0,
        dragStartBeta: 0.60,
        dragMoved: false,
        hoverTarget: null,       // 'event' | 'worldline' | 'ship' | 'flashBtn' | null
    };

    function relGamma(beta) {
        return 1 / Math.sqrt(Math.max(1e-4, 1 - beta * beta));
    }

    function getRelativityLayout() {
        const splitX = Math.round(Math.max(W * 0.48, Math.min(705, W * 0.515)));
        const pad = W < 540 ? 12 : 18;
        const leftX0 = pad;
        const leftX1 = splitX - pad;

        // Stationary Lab Reference Light-Clock on left margin
        const labClockX = leftX0 + (W < 540 ? 24 : 34);
        const clockTop = 64;
        const clockBot = H - 64;
        const clockH = Math.max(96, clockBot - clockTop);
        const clockMidY = (clockTop + clockBot) * 0.5;

        // Moving Relativistic Vessel Arena
        const trackLeft = leftX0 + (W < 540 ? 60 : 82);
        const trackRight = leftX1 - 8;
        const trackW = Math.max(96, trackRight - trackLeft);
        const restHullW = Math.min(126, trackW * 0.44);

        const flashBtnW = W < 520 ? 98 : 112;
        const flashBtnH = 20;
        const flashBtnX = leftX1 - flashBtnW;
        const flashBtnY = 8;

        // Right Lens: Isotropic 1:1 Minkowski Spacetime Diagram (strictly 45° light cones!)
        const rightX0 = splitX + (W < 540 ? 14 : 22);
        const rightX1 = W - pad;
        const rightW = Math.max(120, rightX1 - rightX0);
        const minkTop = 30;
        const minkBot = H - 28;
        const minkH = Math.max(140, minkBot - minkTop);

        // Origin O(0, 0) with ct ∈ [-0.42, +1.62] and x ∈ [-1.55, +1.55]
        const unitPx = Math.min((rightW * 0.46) / 1.52, minkH / 2.04);
        const ox = (rightX0 + rightX1) * 0.5;
        const oy = minkTop + 1.62 * unitPx;

        return {
            splitX,
            leftX0, leftX1,
            labClockX, clockTop, clockBot, clockH, clockMidY,
            trackLeft, trackRight, trackW, restHullW,
            flashBtnX, flashBtnY, flashBtnW, flashBtnH,
            rightX0, rightX1, rightW,
            minkTop, minkBot, ox, oy, unitPx,
        };
    }

    function triggerRelativitySimultaneityPulse(beta, lay) {
        const g = relGamma(beta);
        const hullW = Math.max(16, lay.restHullW / g);
        const margin = Math.min(lay.trackW * 0.35, hullW * 0.5 + 8);
        const flightSpan = Math.max(24, lay.trackW - 2 * margin);
        const oneMinusB = Math.max(0.008, 1 - beta);

        // Effective photon-chase half-cabin scale (exact 1:1 pixel hullW/2 up to ~0.95 c, capped smoothly above so
        // 0.985 c completes its full Stern-first -> Bow-late chase across 56% of the track with a full ~1.25 s post-hit hold)
        const maxChaseShipDx = flightSpan * 0.56;
        const rawChaseShipDx = beta > 1e-4 ? (beta * hullW * 0.5) / oneMinusB : 0;
        const effHalfCabin = rawChaseShipDx > maxChaseShipDx && beta > 1e-4
            ? (maxChaseShipDx * oneMinusB) / beta
            : hullW * 0.5;
        const neededU = Math.min(0.60, (beta * effHalfCabin / oneMinusB) / flightSpan);

        // If vessel is too close to right wraparound gate to finish the bow chase + full post-hit readout, launch from left gate
        if (relSim.shipU + neededU + 0.30 > 0.98) {
            relSim.shipU = 0.04;
            relSim.sawtooth = [];
        }

        const shipCx = lay.trackLeft + margin + relSim.shipU * flightSpan;
        relSim.simPulse = {
            emitX: shipCx,
            emitShipCx: shipCx,
            effHalfCabin,
            dist: 0, // Distance traveled by both ±c pulses
            sternHit: null,
            bowHit: null,
            age: 0,
        };
    }

    function triangleBounce01(phase) {
        // Maps continuous half-tick phase ≥ 0 to vertical fraction [0 (bottom), 1 (top)]
        const m = ((phase % 2) + 2) % 2;
        return m <= 1 ? m : 2 - m;
    }

    function renderRelativity(beta, dt, t) {
        const lay = getRelativityLayout();
        const gamma = relGamma(beta);
        const hullW = Math.max(16, lay.restHullW / gamma);
        const margin = Math.min(lay.trackW * 0.35, hullW * 0.5 + 8);
        const flightSpan = Math.max(24, lay.trackW - 2 * margin);

        if (!relSim.initialized) {
            relSim.initialized = true;
            relSim.sawtooth = [];
        }

        if (dt > 0) {
            const dLab = dt * REL_CLOCK_RATE; // Lab half-ticks elapsed (light moves dLab * clockH px!)
            const dShip = dLab / gamma;       // Proper half-ticks elapsed (Δτ = Δt / γ)

            const prevLabTick = Math.floor(relSim.labPhase);
            const prevShipTick = Math.floor(relSim.shipPhase);
            relSim.labPhase += dLab;
            relSim.shipPhase += dShip;

            if (Math.floor(relSim.labPhase) > prevLabTick) relSim.labMirrorFlash = 1.0;
            if (Math.floor(relSim.shipPhase) > prevShipTick) relSim.shipMirrorFlash = 1.0;
            relSim.labMirrorFlash = Math.max(0, relSim.labMirrorFlash - dt * 3.4);
            relSim.shipMirrorFlash = Math.max(0, relSim.shipMirrorFlash - dt * 3.4);

            // Exact lab-frame ship displacement: dx = β * c * dt = β * (dLab * clockH) pixels!
            const dxPx = beta * dLab * lay.clockH;
            relSim.shipU += dxPx / flightSpan;
            if (relSim.shipU > 1.0) {
                relSim.shipU -= 1.0;
                relSim.sawtooth = [];
                if (relSim.simPulse) relSim.simPulse = null;
            }

            const shipCxNow = lay.trackLeft + margin + relSim.shipU * flightSpan;
            const shipPhotFrac = triangleBounce01(relSim.shipPhase);
            const shipPhotY = lay.clockBot - shipPhotFrac * lay.clockH;
            relSim.sawtooth.push({ x: shipCxNow, y: shipPhotY });
            if (relSim.sawtooth.length > 165) relSim.sawtooth.shift();

            // Advance Bow/Stern Relativity-of-Simultaneity photons at exact light speed c relative to vessel motion βc!
            if (relSim.simPulse) {
                const p = relSim.simPulse;
                p.age += dt;
                p.dist += dLab * lay.clockH;
                const effHalf = p.effHalfCabin || (hullW * 0.5);
                const shipDisp = shipCxNow - p.emitShipCx;
                // Leftward photon moves -p.dist while stern moves +shipDisp from -effHalf => stern fraction uL ∈ [-1, 0]
                const uLeft = (-p.dist - shipDisp) / Math.max(1, effHalf);
                // Rightward photon moves +p.dist while bow moves +shipDisp from +effHalf => bow fraction uR ∈ [0, +1]
                const uRight = (p.dist - shipDisp) / Math.max(1, effHalf);
                p.uLeft = Math.max(-1, uLeft);
                p.uRight = Math.min(1, uRight);

                if (!p.sternHit && uLeft <= -1.0) {
                    p.sternHit = { tLab: p.age };
                }
                if (!p.bowHit && uRight >= 1.0) {
                    p.bowHit = { tLab: p.age };
                }
                if (p.age > 6.5 || (p.sternHit && p.bowHit && p.age > p.bowHit.tLab + 1.35)) {
                    relSim.simPulse = null;
                }
            }
        }

        const shipCx = lay.trackLeft + margin + relSim.shipU * flightSpan;
        const labPhotFrac = triangleBounce01(relSim.labPhase);
        const labPhotY = lay.clockBot - labPhotFrac * lay.clockH;
        const shipPhotFrac = triangleBounce01(relSim.shipPhase);
        const shipPhotY = lay.clockBot - shipPhotFrac * lay.clockH;

        // Divider between Left Lens (Einstein Light-Clock Arena) and Right Lens (Minkowski Diagram)
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.splitX, 12);
        ctx.lineTo(lay.splitX, H - 12);
        ctx.stroke();
        ctx.restore();

        // =====================================================================
        // LEFT LENS: EINSTEIN PHOTON LIGHT-CLOCK & LORENTZ-CONTRACTED VESSEL
        // =====================================================================
        const leftHdrRoom = lay.flashBtnX - lay.leftX0;
        const leftHdr = leftHdrRoom < 145
            ? 'LIGHT-CLOCK'
            : (leftHdrRoom < 250 ? 'LIGHT-CLOCK & CONTRACTION' : 'EINSTEIN LIGHT-CLOCK & LENGTH CONTRACTION');
        drawLabel(leftHdr, lay.leftX0, 19, '#94a3b8', 'left', 9.8);

        // Interactive [⚡ Bow/Stern Flash] button in top-right of Left Lens
        const flashHot = relSim.hoverTarget === 'flashBtn' || relSim.simPulse !== null;
        ctx.save();
        ctx.fillStyle = flashHot ? 'rgba(251, 191, 36, 0.20)' : 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = flashHot ? 'rgba(251, 191, 36, 0.92)' : 'rgba(251, 191, 36, 0.42)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(lay.flashBtnX, lay.flashBtnY, lay.flashBtnW, lay.flashBtnH, 5);
        else ctx.rect(lay.flashBtnX, lay.flashBtnY, lay.flashBtnW, lay.flashBtnH);
        ctx.fill();
        ctx.stroke();
        drawLabel('⚡ Bow/Stern Flash', lay.flashBtnX + lay.flashBtnW * 0.5, lay.flashBtnY + 13.5, '#fde68a', 'center', 9.0);
        ctx.restore();

        // 1. Stationary Lab Reference Light-Clock (v = 0)
        ctx.save();
        // Vertical photon guide line
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(lay.labClockX, lay.clockTop);
        ctx.lineTo(lay.labClockX, lay.clockBot);
        ctx.stroke();
        ctx.setLineDash([]);

        // Top & bottom lab mirrors
        const mwLab = 26;
        for (const my of [lay.clockTop, lay.clockBot]) {
            ctx.fillStyle = relSim.labMirrorFlash > 0.1 ? '#7dd3fc' : '#334155';
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 1.3;
            ctx.fillRect(lay.labClockX - mwLab * 0.5, my - 2.5, mwLab, 5);
            ctx.strokeRect(lay.labClockX - mwLab * 0.5, my - 2.5, mwLab, 5);
        }

        // Bouncing Lab Photon (speed c)
        const labGlow = ctx.createRadialGradient(lay.labClockX, labPhotY, 0.5, lay.labClockX, labPhotY, 9);
        labGlow.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
        labGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = labGlow;
        ctx.beginPath();
        ctx.arc(lay.labClockX, labPhotY, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(lay.labClockX, labPhotY, 3.3, 0, Math.PI * 2);
        ctx.fill();

        drawLabel('LAB (v=0)', lay.labClockX, lay.clockTop - 13, '#94a3b8', 'center', 8.7);
        drawLabel(`t = ${relSim.labPhase.toFixed(1)}`, lay.labClockX, lay.clockBot + 18, '#7dd3fc', 'center', 9.2);
        ctx.restore();

        // Subtle separator behind lab reference clock
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
        ctx.beginPath();
        ctx.moveTo(lay.trackLeft - 8, 38);
        ctx.lineTo(lay.trackLeft - 8, H - 30);
        ctx.stroke();

        // 2. Moving Relativistic Vessel & Sawtooth Diagonal Photon Path (speed = exact same c!)
        ctx.save();
        // Diagonal lab-frame sawtooth photon trail
        if (relSim.sawtooth.length > 1) {
            ctx.beginPath();
            for (let i = 0; i < relSim.sawtooth.length; i++) {
                const pt = relSim.sawtooth[i];
                if (i === 0) ctx.moveTo(pt.x, pt.y);
                else ctx.lineTo(pt.x, pt.y);
            }
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
            ctx.lineWidth = 1.75;
            ctx.stroke();
        }

        // Faint dashed Rest-Length Blueprint Ghost L₀ around shipCx to contrast against contracted L = L₀/γ
        if (beta > 0.05) {
            const ghostHalf = lay.restHullW * 0.5;
            const calY = lay.clockBot + 16;
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.30)';
            ctx.setLineDash([2, 3]);
            ctx.lineWidth = 1.0;
            ctx.strokeRect(shipCx - ghostHalf, lay.clockTop - 5, lay.restHullW, lay.clockH + 10);
            ctx.setLineDash([]);

            // Rest length L₀ vs Contracted L caliper below vessel
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
            ctx.beginPath();
            ctx.moveTo(shipCx - ghostHalf, calY);
            ctx.lineTo(shipCx + ghostHalf, calY);
            ctx.stroke();
        }

        // Contracted Relativistic Vessel Frame (width L = L₀ / γ)
        const shipHot = relSim.hoverTarget === 'ship' || relSim.dragMode === 'ship';
        const halfHull = hullW * 0.5;
        ctx.fillStyle = shipHot ? 'rgba(30, 41, 59, 0.62)' : 'rgba(15, 23, 42, 0.52)';
        ctx.strokeStyle = shipHot ? '#fde68a' : accent(0.75);
        ctx.lineWidth = shipHot ? 1.8 : 1.35;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(shipCx - halfHull, lay.clockTop - 5, hullW, lay.clockH + 10, 7);
        else ctx.rect(shipCx - halfHull, lay.clockTop - 5, hullW, lay.clockH + 10);
        ctx.fill();
        ctx.stroke();

        // Internal co-moving vertical axis inside vessel
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(shipCx, lay.clockTop);
        ctx.lineTo(shipCx, lay.clockBot);
        ctx.stroke();
        ctx.setLineDash([]);

        // Vessel Top & Bottom Light-Clock Mirrors (width contracts by 1/γ too!)
        const mwShip = Math.max(12, Math.min(hullW - 4, 34 / gamma));
        for (const my of [lay.clockTop, lay.clockBot]) {
            ctx.fillStyle = relSim.shipMirrorFlash > 0.1 ? '#fde047' : '#334155';
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1.3;
            ctx.fillRect(shipCx - mwShip * 0.5, my - 2.5, mwShip, 5);
            ctx.strokeRect(shipCx - mwShip * 0.5, my - 2.5, mwShip, 5);
        }

        // Bouncing Ship Photon (golden, exact Euclidean lab speed c!)
        const sGlow = ctx.createRadialGradient(shipCx, shipPhotY, 0.5, shipCx, shipPhotY, 10);
        sGlow.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
        sGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = sGlow;
        ctx.beginPath();
        ctx.arc(shipCx, shipPhotY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(shipCx, shipPhotY, 3.4, 0, Math.PI * 2);
        ctx.fill();

        // Bow/Stern Relativity-of-Simultaneity Pulses inside the Vessel
        if (relSim.simPulse) {
            const p = relSim.simPulse;
            const sternX = shipCx - halfHull;
            const bowX = shipCx + halfHull;
            const xL = shipCx + (typeof p.uLeft === 'number' ? p.uLeft : -0.1) * halfHull;
            const xR = shipCx + (typeof p.uRight === 'number' ? p.uRight : 0.1) * halfHull;

            if (!p.sternHit) {
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.arc(Math.max(sternX, xL), lay.clockMidY, 4.0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(sternX, lay.clockMidY - 18);
                ctx.lineTo(sternX, lay.clockMidY + 18);
                ctx.stroke();
                drawLabel('① Stern Hit', sternX - 4, lay.clockMidY - 22, '#7dd3fc', 'right', 8.8);
            }

            if (!p.bowHit) {
                ctx.fillStyle = '#fbbf24';
                ctx.beginPath();
                ctx.arc(Math.min(bowX, xR), lay.clockMidY, 4.0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.strokeStyle = '#fbbf24';
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(bowX, lay.clockMidY - 18);
                ctx.lineTo(bowX, lay.clockMidY + 18);
                ctx.stroke();
                drawLabel(
                    beta < 0.02 ? '① Bow Hit (Sync)' : '② Bow Hit (Late!)',
                    bowX + 4,
                    lay.clockMidY - 22,
                    '#fde68a',
                    'left',
                    8.8
                );
            }
        }

        // Contracted length & proper time labels attached to vessel
        const clampShipLblX = Math.max(lay.trackLeft + 44, Math.min(lay.trackRight - 44, shipCx));
        drawLabel(
            `SHIP (v = ${beta.toFixed(2)}c)  ·  L = ${(100 / gamma).toFixed(0)}% L₀`,
            clampShipLblX,
            lay.clockTop - 13,
            '#fde68a',
            'center',
            8.9
        );
        drawLabel(
            `τ = ${relSim.shipPhase.toFixed(1)}  (dτ/dt = ${(1 / gamma).toFixed(2)})`,
            clampShipLblX,
            lay.clockBot + 18,
            accent(0.98),
            'center',
            9.2
        );
        ctx.restore();

        const leftFooter = (lay.leftX1 - lay.leftX0) < 290
            ? 'cΔt = √((cΔτ)² + (vΔt)²) ⇒ Δt = γΔτ'
            : 'Diagonal photon path cΔt = √((cΔτ)² + (vΔt)²)  ⇒  Δt = γ Δτ';
        drawLabel(
            leftFooter,
            (lay.leftX0 + lay.leftX1) * 0.5,
            H - 10,
            '#64748b',
            'center',
            8.9
        );

        // =====================================================================
        // RIGHT LENS: ISOTROPIC MINKOWSKI MANIFOLD & EAST-COAST INTERVAL ds²
        // =====================================================================
        const rightHdr = lay.rightW < 235
            ? 'MINKOWSKI CONE · ds²'
            : 'MINKOWSKI CAUSAL CONE  ·  ds² = −c²t² + x²';
        drawLabel(rightHdr, lay.rightX0, 19, '#94a3b8', 'left', 9.8);

        const toMX = (xVal) => lay.ox + xVal * lay.unitPx;
        const toMY = (ctVal) => lay.oy - ctVal * lay.unitPx;
        const xLim = 1.52;
        const ctTop = 1.60;
        const ctBot = -0.38;

        ctx.save();
        // Clip Minkowski plot box cleanly
        ctx.beginPath();
        ctx.rect(lay.rightX0 - 4, lay.minkTop - 4, lay.rightW + 8, lay.minkBot - lay.minkTop + 10);
        ctx.clip();

        // 1. Rest-Frame Orthogonal Minkowski Grid
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1;
        for (let g = -2; g <= 2; g++) {
            const gv = g * 0.5;
            ctx.beginPath();
            ctx.moveTo(toMX(-xLim), toMY(gv));
            ctx.lineTo(toMX(xLim), toMY(gv));
            ctx.moveTo(toMX(gv), toMY(ctBot));
            ctx.lineTo(toMX(gv), toMY(ctTop));
            ctx.stroke();
        }

        // 2. Shaded Future & Past 45° Causal Light Cone (ds² ≤ 0)
        ctx.fillStyle = 'rgba(250, 204, 21, 0.065)';
        ctx.beginPath();
        ctx.moveTo(lay.ox, lay.oy);
        ctx.lineTo(toMX(-ctTop), toMY(ctTop));
        ctx.lineTo(toMX(ctTop), toMY(ctTop));
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(lay.ox, lay.oy);
        ctx.lineTo(toMX(ctBot), toMY(ctBot));
        ctx.lineTo(toMX(-ctBot), toMY(ctBot));
        ctx.closePath();
        ctx.fill();

        // 3. Skewed Boosted Simultaneity Grid Lines (t' = const, parallel to x')
        if (beta > 0.02) {
            ctx.strokeStyle = accent(0.14);
            ctx.lineWidth = 1;
            for (const tauTick of [0.45, 0.90, 1.35]) {
                // Boosted line ct' = tauTick => ct - β x = tauTick / γ
                const xA = -xLim;
                const ctA = tauTick / gamma + beta * xA;
                const xB = xLim;
                const ctB = tauTick / gamma + beta * xB;
                ctx.beginPath();
                ctx.moveTo(toMX(xA), toMY(ctA));
                ctx.lineTo(toMX(xB), toMY(ctB));
                ctx.stroke();
            }
        }

        // 4. East-Coast Invariant Hyperbolas: Timelike (ds² = -1) & Spacelike (ds² = +1)
        const tauCal = 0.85;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1.1;
        // Timelike hyperbola ct = tauCal * cosh(η), x = tauCal * sinh(η)
        ctx.beginPath();
        for (let u = -1.45; u <= 1.45; u += 0.05) {
            const hx = toMX(tauCal * Math.sinh(u));
            const hy = toMY(tauCal * Math.cosh(u));
            if (u === -1.45) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
        }
        ctx.stroke();

        // Spacelike hyperbola x = +tauCal * cosh(η), ct = tauCal * sinh(η)
        ctx.beginPath();
        for (let u = -0.55; u <= 1.25; u += 0.05) {
            const hx = toMX(tauCal * Math.cosh(u));
            const hy = toMY(tauCal * Math.sinh(u));
            if (u === -0.55) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // 5. Invariant 45° Null Light-Cone Rays (ds² = 0, x = ±ct)
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(toMX(ctBot), toMY(ctBot));
        ctx.lineTo(toMX(ctTop), toMY(ctTop));
        ctx.moveTo(toMX(-ctBot), toMY(ctBot));
        ctx.lineTo(toMX(-ctTop), toMY(ctTop));
        ctx.stroke();

        // 6. Rest-Frame Lab Axes (x, ct)
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.48)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(toMX(-xLim), lay.oy);
        ctx.lineTo(toMX(xLim), lay.oy);
        ctx.moveTo(lay.ox, toMY(ctBot));
        ctx.lineTo(lay.ox, toMY(ctTop));
        ctx.stroke();

        // 7. Scissoring Boosted Axes (ct' worldline & x' line of simultaneity)
        const wlHot = relSim.hoverTarget === 'worldline' || relSim.dragMode === 'worldline';
        const axisSpan = 1.50;
        const normB = Math.hypot(1, beta);
        const ctEndCt = (1 / normB) * axisSpan;
        const ctEndX = (beta / normB) * axisSpan;
        const xEndX = (1 / normB) * axisSpan;
        const xEndCt = (beta / normB) * axisSpan;

        ctx.strokeStyle = wlHot ? '#fde68a' : accent(0.95);
        ctx.lineWidth = wlHot ? 2.6 : 2.15;
        ctx.beginPath();
        ctx.moveTo(toMX(-ctEndX * 0.24), toMY(-ctEndCt * 0.24));
        ctx.lineTo(toMX(ctEndX), toMY(ctEndCt));
        ctx.moveTo(toMX(-xEndX * 0.24), toMY(-xEndCt * 0.24));
        ctx.lineTo(toMX(xEndX), toMY(xEndCt));
        ctx.stroke();

        // Proper-time calibration event where ct' pierces ds² = -tauCal²
        const calX = tauCal * gamma * beta;
        const calCt = tauCal * gamma;
        if (calCt <= ctTop + 0.15 && calX <= xLim + 0.1) {
            const pulseR = 3.8 + 2.2 * relSim.shipMirrorFlash;
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(toMX(calX), toMY(calCt), pulseR, 0, Math.PI * 2);
            ctx.fill();
        }

        // Coupled Bow/Stern Simultaneity 45° Rays on Minkowski Diagram when active
        // Unclamped exact Lorentz geometry: emission E₀ on ct', ±45° null rays to stern/bow worldlines,
        // and reflection chord (xStern, ctStern) → (xBow, ctBow) with exact slope β parallel to x' for all β ∈ [0, 0.99]!
        if (relSim.simPulse) {
            const ctEmit = 0.22;
            const xEmit = beta * ctEmit;
            const hLab = Math.min(0.44 / gamma, 1.02 * Math.max(0.008, 1 - beta));
            const dStern = hLab / (1 + beta);
            const dBow = hLab / Math.max(0.008, 1 - beta);
            const ctStern = ctEmit + dStern;
            const xStern = xEmit - dStern;
            const ctBow = ctEmit + dBow;
            const xBow = xEmit + dBow;

            // Faint parallel stern & bow worldlines x = xEmit ± hLab + β(ct - ctEmit)
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
            ctx.setLineDash([2, 3]);
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            for (const sgn of [-1, 1]) {
                const x0 = xEmit + sgn * hLab - beta * ctEmit;
                const xTop = x0 + beta * ctTop;
                ctx.moveTo(toMX(x0), toMY(0));
                ctx.lineTo(toMX(xTop), toMY(ctTop));
            }
            ctx.stroke();

            // Exact ±45° null rays & boosted simultaneity reflection chord (slope ≡ β!)
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.90)';
            ctx.setLineDash([2, 2]);
            ctx.lineWidth = 1.45;
            ctx.beginPath();
            ctx.moveTo(toMX(xEmit), toMY(ctEmit));
            ctx.lineTo(toMX(xStern), toMY(ctStern));
            ctx.moveTo(toMX(xEmit), toMY(ctEmit));
            ctx.lineTo(toMX(xBow), toMY(ctBow));
            ctx.moveTo(toMX(xStern), toMY(ctStern));
            ctx.lineTo(toMX(xBow), toMY(ctBow));
            ctx.stroke();
            ctx.setLineDash([]);

            // Reflection event markers on stern (sky-blue) & bow (gold)
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(toMX(xStern), toMY(ctStern), 3.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(toMX(xBow), toMY(ctBow), 3.1, 0, Math.PI * 2);
            ctx.fill();
        }

        // 8. Interactive Draggable Test Event E(x, ct) & Skewed Lorentz Projections
        const ex = relSim.evX;
        const ect = relSim.evCt;
        const ds2 = -ect * ect + ex * ex; // East-Coast (-, +, +, +)
        const exPrime = gamma * (ex - beta * ect);
        const ectPrime = gamma * (ect - beta * ex);

        // Skewed projection from E onto ct' axis (parallel to x': slope β) and onto x' axis (parallel to ct': slope 1/β)
        // Event E = (ct'/γ? No: E = ectPrime * e_{ct'} + exPrime * e_{x'}, where e_{ct'} = (γβ, γ), e_{x'} = (γ, γβ)!)
        // Check: ectPrime*(γβ) + exPrime*(γ) = γ²(ct - βx)β + γ²(x - βct) = γ²(1 - β²)x = x! Exact!
        const projCtX = ectPrime * gamma * beta;
        const projCtY = ectPrime * gamma;
        const projXX = exPrime * gamma;
        const projXY = exPrime * gamma * beta;

        ctx.strokeStyle = 'rgba(232, 121, 249, 0.45)';
        ctx.setLineDash([2, 3]);
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(toMX(ex), toMY(ect));
        ctx.lineTo(toMX(projCtX), toMY(projCtY));
        ctx.moveTo(toMX(ex), toMY(ect));
        ctx.lineTo(toMX(projXX), toMY(projXY));
        ctx.stroke();
        ctx.setLineDash([]);

        const isNull = Math.abs(ds2) <= 0.045;
        const isTimelike = !isNull && ds2 < 0;
        const evCol = isNull ? '#facc15' : (isTimelike ? '#34d399' : '#e879f9');
        const evHot = relSim.hoverTarget === 'event' || relSim.dragMode === 'event';

        const evSx = toMX(ex);
        const evSy = toMY(ect);
        ctx.fillStyle = evCol;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = evHot ? 2.0 : 1.4;
        ctx.beginPath();
        ctx.arc(evSx, evSy, evHot ? 6.0 : 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Axis & Event Labels (unclipped so text stays crisp)
        drawLabel('ct', lay.ox - 7, lay.minkTop + 9, '#94a3b8', 'right', 9.8);
        drawLabel('x', toMX(xLim) - 2, lay.oy + 13, '#94a3b8', 'right', 9.8);
        drawLabel('ds² = 0', toMX(ctTop * 0.92) - 4, toMY(ctTop * 0.92) + 13, '#facc15', 'right', 8.9);

        if (beta > 0.03) {
            drawLabel("ct'", Math.min(lay.rightX1 - 14, toMX(ctEndX) + 6), Math.max(28, toMY(ctEndCt) + 4), accent(1), 'left', 10.5);
            drawLabel("x'", Math.min(lay.rightX1 - 14, toMX(xEndX) + 5), Math.max(28, toMY(xEndCt) - 4), accent(1), 'left', 10.5);
        }

        const regimeTag = isNull
            ? `E: Lightlike Null (ds² ≈ 0)`
            : (isTimelike
                ? `E: Timelike (ds² = ${ds2.toFixed(2)} < 0, Δτ = ${Math.sqrt(-ds2).toFixed(2)})`
                : `E: Spacelike (ds² = +${ds2.toFixed(2)} > 0, ct' = ${ectPrime >= 0 ? '+' : '−'}${Math.abs(ectPrime).toFixed(2)})`);
        const tagAlign = evSx > lay.ox + 28 ? 'right' : 'left';
        const tagX = tagAlign === 'right' ? Math.min(lay.rightX1 - 4, evSx - 8) : Math.max(lay.rightX0 + 4, evSx + 8);
        const tagY = Math.max(34, Math.min(H - 24, evSy - 8));
        drawLabel(regimeTag, tagX, tagY, evCol, tagAlign, 8.9);

        const rightFooter = lay.rightW < 340
            ? 'Drag Event E(x, ct): Timelike vs Spacelike'
            : 'Drag Event E(x, ct): Timelike (ds² < 0) vs Spacelike (ds² > 0, order ct\' can flip)';
        drawLabel(
            rightFooter,
            (lay.rightX0 + lay.rightX1) * 0.5,
            H - 10,
            '#64748b',
            'center',
            8.8
        );
    }

    // --- 2. FLUIDS & NONLINEAR: Incompressible Wake, Lagrangian Dye Tank & Hopf Limit Cycle ---
    const FLUID_PARTICLE_CAP = 360;
    const fluidsSim = {
        initialized: false,
        lastW: 0,
        lastH: 0,
        lastRe: 155,
        cylU: 0.21,
        cylV: 0.50,
        lastShedHalf: -1,
        vortices: [],
        particles: [],
        hopfX: 0.82, // C_L
        hopfY: 0.0,  // (1/ω) dC_L/dt
        hopfTrail: [],
        dragMode: null, // 'cylinder' | 'dye' | null
        hoverCyl: false,
        dragOffX: 0,
        dragOffY: 0,
        nozzleJitter: 0,
    };

    function getFluidsLayout() {
        const splitFrac = W < 620 ? 0.56 : (W < 920 ? 0.63 : 0.705);
        const splitX = Math.round(Math.max(W * 0.52, Math.min(980, W * splitFrac)));
        const pad = W < 540 ? 8 : 10;
        const tunLeft = pad;
        const tunRight = splitX - pad;
        const tunW = Math.max(140, tunRight - tunLeft);
        const cylR = Math.max(15, Math.min(25, H * 0.082));
        const cx = tunLeft + fluidsSim.cylU * tunW;
        const cy = fluidsSim.cylV * H;

        const plotLeft = splitX + (W < 540 ? 12 : 18);
        const plotRight = W - (W < 540 ? 10 : 16);
        const plotTop = 32;
        const plotBottom = H - 56;
        const pcx = (plotLeft + plotRight) * 0.5;
        const pcy = (plotTop + plotBottom) * 0.5;
        const pRadius = Math.max(32, Math.min((plotRight - plotLeft) * 0.42, (plotBottom - plotTop) * 0.44));

        return {
            splitX, tunLeft, tunRight, tunW, cylR, cx, cy,
            plotLeft, plotRight, plotTop, plotBottom, pcx, pcy, pRadius,
        };
    }

    function strouhalForRe(Re) {
        if (Re <= 47) return 0;
        return Math.max(0.11, 0.198 * (1 - 19.7 / Re));
    }

    function evalFluidsStreamPsi(x, y, lay, Re) {
        const U = 118; // free-stream px/s
        const R = lay.cylR;
        const dx = x - lay.cx;
        const dy = y - lay.cy;
        const r2 = dx * dx + dy * dy;
        const r = Math.sqrt(r2);
        if (r <= R) return 0;

        // Viscous creeping blend at low Re vs potential doublet at higher Re
        const expPow = Re < 15 ? (1.32 + 0.68 * (Re / 15)) : 2.0;
        const ratio = Math.pow(R / r, expPow);
        let psi = U * dy * (1 - ratio);

        // Smooth second-order wall mask w(R)=0, w'(R)=0 guaranteeing zero wall penetration
        const dr = r - R;
        const wallDelta = R * 0.42;
        const wallMask = (dr * dr) / (dr * dr + wallDelta * wallDelta);

        let psiWake = 0;

        // Attached Föppl twin recirculation eddies for 7 < Re <= 58 (fading smoothly into shed street above 47)
        if (Re > 7 && Re < 64) {
            const attachStrength = Re <= 47
                ? Math.min(1, (Re - 7) / 34)
                : Math.max(0, 1 - (Re - 47) / 17);
            if (attachStrength > 0.01) {
                const eddyX = lay.cx + R * (1.12 + 0.036 * Math.min(40, Re - 7));
                const eddyOffY = R * 0.56;
                const core2 = R * R * (0.48 + 0.012 * Math.min(40, Re - 7));
                const amp = U * R * 1.48 * attachStrength;

                // Screen coords (+y downward) with u = +∂ψ/∂y, v = -∂ψ/∂x:
                // ψ > 0 rotates clockwise (top shear-layer eddy), ψ < 0 rotates counter-clockwise (bottom eddy),
                // driving physical upstream reverse recirculation (u < 0) along the wake centerline behind the cylinder.
                const dxE = x - eddyX;
                const dyTop = y - (lay.cy - eddyOffY);
                const dyBot = y - (lay.cy + eddyOffY);
                psiWake += amp * (core2 / (dxE * dxE + dyTop * dyTop + core2));
                psiWake -= amp * (core2 / (dxE * dxE + dyBot * dyBot + core2));
            }
        }

        // Discrete advected Lamb-Oseen / Scully vortex street cores (Re > 47)
        for (let k = 0; k < fluidsSim.vortices.length; k++) {
            const v = fluidsSim.vortices[k];
            const vdx = x - v.x;
            const vdy = y - v.y;
            const d2 = vdx * vdx + vdy * vdy;
            if (d2 > 28000) continue;
            psiWake += v.amp * (v.core2 / (d2 + v.core2));
        }

        return psi + wallMask * psiWake;
    }

    function evalFluidsVelocity(x, y, lay, Re) {
        const eps = 1.4;
        const dx = x - lay.cx;
        const dy = y - lay.cy;
        const r = Math.hypot(dx, dy);
        if (r <= lay.cylR + 1.5) {
            const nx = dx / (r || 1);
            const ny = dy / (r || 1);
            return [nx * 18, ny * 18];
        }
        const psiYp = evalFluidsStreamPsi(x, y + eps, lay, Re);
        const psiYm = evalFluidsStreamPsi(x, y - eps, lay, Re);
        const psiXp = evalFluidsStreamPsi(x + eps, y, lay, Re);
        const psiXm = evalFluidsStreamPsi(x - eps, y, lay, Re);
        return [
            (psiYp - psiYm) / (2 * eps),
            -(psiXp - psiXm) / (2 * eps),
        ];
    }

    function spawnFluidNozzleParticle(lay, band, xOverride = null) {
        const R = lay.cylR;
        fluidsSim.nozzleJitter = (fluidsSim.nozzleJitter + 0.6180339887) % 1;
        const jit = fluidsSim.nozzleJitter;
        let y = lay.cy;
        let kind = 'ambient';
        if (band === 'upper') {
            y = lay.cy - R * (0.10 + jit * 0.62);
            kind = 'upper';
        } else if (band === 'lower') {
            y = lay.cy + R * (0.10 + jit * 0.62);
            kind = 'lower';
        } else {
            y = 16 + jit * (H - 32);
            kind = 'ambient';
        }
        y = Math.max(12, Math.min(H - 12, y));
        const x = xOverride !== null ? xOverride : (lay.tunLeft + 4 + jit * 10);
        return { x, y, px: x, py: y, kind, age: 0 };
    }

    function stepFluidsPhysics(dt, Re, lay) {
        if (dt <= 0) return;
        const U = 118;
        const D = lay.cylR * 2;
        const st = strouhalForRe(Re);
        const shedFreq = st > 0 ? (st * U) / D : 0.72; // Hz
        const omega = Math.PI * 2 * shedFreq;

        // 1. Advance Stuart-Landau supercritical Hopf oscillator with exact phase coordinate y = Ċ_L / ω:
        // dx/dt = growth·x + ω·y,  dy/dt = growth·y - ω·x
        const mu = (Re - 47) / 138; // μ = 0 at Re_c = 47, μ = 1.0 at Re = 185
        const subHopf = 3;
        const dtH = dt / subHopf;
        const relaxRate = 2.6;
        for (let s = 0; s < subHopf; s++) {
            const x = fluidsSim.hopfX;
            const y = fluidsSim.hopfY;
            const r2 = x * x + y * y;
            const growth = relaxRate * (mu - r2);
            fluidsSim.hopfX += (growth * x + omega * y) * dtH;
            fluidsSim.hopfY += (growth * y - omega * x) * dtH;
        }
        // Softly prevent absolute zero trap so crossing Re > 47 always nucleates Hopf oscillation cleanly
        if (Re > 47.2 && Math.hypot(fluidsSim.hopfX, fluidsSim.hopfY) < 0.015) {
            fluidsSim.hopfX = 0.02;
        }

        fluidsSim.hopfTrail.push([fluidsSim.hopfX, fluidsSim.hopfY]);
        if (fluidsSim.hopfTrail.length > 62) {
            fluidsSim.hopfTrail.shift();
        }

        // 2. Shed discrete alternating Lamb-Oseen vortices synced to Hopf phase when Re > 47
        if (Re > 47.2) {
            const hopfAng = Math.atan2(fluidsSim.hopfY, fluidsSim.hopfX); // [-π, π]
            const halfCycle = hopfAng >= 0 ? 0 : 1;
            if (fluidsSim.lastShedHalf !== -1 && halfCycle !== fluidsSim.lastShedHalf) {
                const isTop = halfCycle === 1; // Top clockwise vortex detaches at C_L peak (+x), bottom CCW at -x
                const hopfAmp = Math.min(1.35, Math.hypot(fluidsSim.hopfX, fluidsSim.hopfY));
                const sign = isTop ? 1 : -1; // +1 clockwise (top, ψ > 0), -1 counter-clockwise (bottom, ψ < 0)
                const coreR = lay.cylR * 0.72;
                fluidsSim.vortices.push({
                    x: lay.cx + lay.cylR * 1.05,
                    y: lay.cy + (isTop ? -1 : 1) * lay.cylR * 0.64,
                    isTop,
                    sign,
                    amp: sign * U * lay.cylR * (0.62 + 0.92 * hopfAmp),
                    core2: coreR * coreR,
                    age: 0,
                });
            }
            fluidsSim.lastShedHalf = halfCycle;
        } else {
            fluidsSim.lastShedHalf = -1;
        }

        // Advect & viscously diffuse shed vortices downstream
        const advectSpeed = U * 0.84;
        const viscDiff = Math.max(18, (260 / Math.max(10, Re)) * 16);
        for (let i = fluidsSim.vortices.length - 1; i >= 0; i--) {
            const v = fluidsSim.vortices[i];
            v.x += advectSpeed * dt;
            v.age += dt;
            v.core2 += viscDiff * dt;
            v.amp *= Math.exp(-dt * (Re > 47 ? 0.16 : 2.8));
            if (v.x > lay.tunRight + 65 || Math.abs(v.amp) < 12) {
                fluidsSim.vortices.splice(i, 1);
            }
        }

        // 3. Emit continuous upstream shear-layer & ambient tracer dye
        const emitCount = 4;
        for (let e = 0; e < emitCount; e++) {
            const band = e === 0 ? 'upper' : (e === 1 ? 'lower' : (e === 2 ? (Math.random() < 0.5 ? 'upper' : 'lower') : 'ambient'));
            if (fluidsSim.particles.length < FLUID_PARTICLE_CAP) {
                fluidsSim.particles.push(spawnFluidNozzleParticle(lay, band));
            }
        }

        // Seed subtle resident eddies inside attached Föppl recirculation zone when 10 < Re <= 48
        if (Re > 10 && Re <= 48 && fluidsSim.particles.length < FLUID_PARTICLE_CAP - 4 && Math.random() < 0.35) {
            const topHalf = Math.random() < 0.5;
            const rx = lay.cx + lay.cylR * (1.12 + Math.random() * (0.04 * (Re - 7)));
            const ry = lay.cy + (topHalf ? -1 : 1) * lay.cylR * (0.18 + Math.random() * 0.62);
            fluidsSim.particles.push({
                x: rx, y: ry, px: rx, py: ry,
                kind: topHalf ? 'upper' : 'lower',
                age: 0,
            });
        }

        // 4. Advect all Lagrangian dye particles via incompressible RK2 midpoint step
        for (let i = fluidsSim.particles.length - 1; i >= 0; i--) {
            const p = fluidsSim.particles[i];
            p.px = p.x;
            p.py = p.y;

            const [u1, v1] = evalFluidsVelocity(p.x, p.y, lay, Re);
            const mx = p.x + 0.5 * dt * u1;
            const my = p.y + 0.5 * dt * v1;
            const [u2, v2] = evalFluidsVelocity(mx, my, lay, Re);

            p.x += dt * u2;
            p.y += dt * v2;
            p.age += dt;

            // Project gently outside cylinder boundary if dragged cylinder sweeps onto a particle
            const cdx = p.x - lay.cx;
            const cdy = p.y - lay.cy;
            const cr = Math.hypot(cdx, cdy);
            if (cr < lay.cylR + 1.8) {
                const push = (lay.cylR + 2.2) / (cr || 1);
                p.x = lay.cx + cdx * push;
                p.y = lay.cy + cdy * push;
            }

            const maxAge = (Re <= 48 && p.x < lay.cx + lay.cylR * 3.2) ? 4.2 : 8.5;
            if (p.x > lay.tunRight + 8 || p.x < lay.tunLeft - 12 || p.y < 4 || p.y > H - 4 || p.age > maxAge) {
                if (p.kind === 'injected') {
                    fluidsSim.particles.splice(i, 1);
                } else {
                    const respawn = spawnFluidNozzleParticle(lay, p.kind);
                    p.x = respawn.x;
                    p.y = respawn.y;
                    p.px = respawn.x;
                    p.py = respawn.y;
                    p.age = 0;
                }
            }
        }
    }

    function initFluidsSim(Re) {
        const lay = getFluidsLayout();
        fluidsSim.vortices = [];
        fluidsSim.particles = [];
        fluidsSim.hopfTrail = [];
        const mu0 = Math.max(0, (Re - 47) / 138);
        fluidsSim.hopfX = mu0 > 0 ? Math.sqrt(mu0) : 0.18;
        fluidsSim.hopfY = 0;
        fluidsSim.lastShedHalf = 0;

        // Pre-populate particles across tunnel width and run 125 fast pre-warm steps so wake is full on arrival
        for (let i = 0; i < 180; i++) {
            const band = i % 3 === 0 ? 'upper' : (i % 3 === 1 ? 'lower' : 'ambient');
            const xSeed = lay.tunLeft + (i / 180) * (lay.tunRight - lay.tunLeft) * 0.45;
            fluidsSim.particles.push(spawnFluidNozzleParticle(lay, band, xSeed));
        }
        for (let s = 0; s < 130; s++) {
            stepFluidsPhysics(0.036, Re, lay);
        }
        fluidsSim.initialized = true;
        fluidsSim.lastW = W;
        fluidsSim.lastH = H;
        fluidsSim.lastRe = Re;
    }

    function renderFluids(Re, dt) {
        if (
            !fluidsSim.initialized ||
            Math.abs(W - fluidsSim.lastW) > 140 ||
            Math.abs(H - fluidsSim.lastH) > 40 ||
            (dt === 0 && Math.abs(Re - fluidsSim.lastRe) > 1.5)
        ) {
            initFluidsSim(Re);
        }
        fluidsSim.lastRe = Re;
        const lay = getFluidsLayout();
        stepFluidsPhysics(dt, Re, lay);

        // Divider line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.splitX, 14);
        ctx.lineTo(lay.splitX, H - 14);
        ctx.stroke();

        // =====================================================================
        // LEFT / CENTER LENS: INCOMPRESSIBLE WIND TUNNEL & LAGRANGIAN DYE TANK
        // =====================================================================
        ctx.save();
        ctx.beginPath();
        ctx.rect(lay.tunLeft, 6, lay.tunRight - lay.tunLeft, H - 12);
        ctx.clip();

        // 1. Subtle background reference streamlines ψ(x, y) with stagnation & recirculation guards
        const bgRows = 9;
        for (let rIdx = 0; rIdx < bgRows; rIdx++) {
            if (rIdx === 4) continue;
            let sx = lay.tunLeft + 4;
            let sy = 20 + (rIdx / (bgRows - 1)) * (H - 40);
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
            ctx.lineWidth = 1.0;
            ctx.moveTo(sx, sy);
            for (let step = 0; step < 96; step++) {
                const [ux, uy] = evalFluidsVelocity(sx, sy, lay, Re);
                const mag = Math.hypot(ux, uy);
                if (mag < 4.0) break;
                const ds = Math.min(7.5, mag * 0.14);
                const nx = sx + (ux / mag) * ds;
                const ny = sy + (uy / mag) * ds;
                if (Math.hypot(nx - lay.cx, ny - lay.cy) <= lay.cylR + 2.0) break;
                if (nx < sx - 1.5 && sx > lay.cx) break; // Stop open upstream streamlines at closed eddy separatrix
                sx = nx;
                sy = ny;
                ctx.lineTo(sx, sy);
                if (sx > lay.tunRight + 6 || sy < 4 || sy > H - 4) break;
            }
            ctx.stroke();
        }

        // 2. Soft vorticity curl halos (ω_z < 0 coral clockwise, ω_z > 0 teal counter-clockwise)
        if (Re > 7 && Re <= 52) {
            const strength = Re <= 47 ? Math.min(1, (Re - 7) / 34) : Math.max(0, 1 - (Re - 47) / 8);
            const eddyX = lay.cx + lay.cylR * (1.14 + 0.036 * Math.min(40, Re - 7));
            const eddyOffY = lay.cylR * 0.54;
            const rad = lay.cylR * (0.65 + 0.45 * strength);
            for (const sgn of [-1, 1]) {
                const ey = lay.cy + sgn * eddyOffY;
                const grad = ctx.createRadialGradient(eddyX, ey, 1, eddyX, ey, rad);
                grad.addColorStop(0, sgn < 0 ? `rgba(251, 146, 60, ${(0.24 * strength).toFixed(3)})` : `rgba(45, 212, 191, ${(0.24 * strength).toFixed(3)})`);
                grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(eddyX, ey, rad, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        for (let k = 0; k < fluidsSim.vortices.length; k++) {
            const v = fluidsSim.vortices[k];
            const coreR = Math.min(44, Math.sqrt(v.core2) * 1.35);
            const strength = Math.min(1, Math.abs(v.amp) / (118 * lay.cylR * 1.4));
            const grad = ctx.createRadialGradient(v.x, v.y, 1, v.x, v.y, coreR);
            if (v.isTop || v.sign > 0) {
                grad.addColorStop(0, `rgba(251, 146, 60, ${(0.26 * strength).toFixed(3)})`);
                grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
            } else {
                grad.addColorStop(0, `rgba(45, 212, 191, ${(0.26 * strength).toFixed(3)})`);
                grad.addColorStop(1, 'rgba(45, 212, 191, 0)');
            }
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(v.x, v.y, coreR, 0, Math.PI * 2);
            ctx.fill();
        }

        // 3. Advected Lagrangian Dye Streaks & Droplets
        for (let i = 0; i < fluidsSim.particles.length; i++) {
            const p = fluidsSim.particles[i];
            const segDx = p.x - p.px;
            const segDy = p.y - p.py;
            let strokeCol;
            let fillCol;
            let rDot = 1.65;
            if (p.kind === 'upper') {
                strokeCol = 'rgba(251, 146, 60, 0.62)';
                fillCol = 'rgba(253, 186, 116, 0.92)';
            } else if (p.kind === 'lower') {
                strokeCol = 'rgba(45, 212, 191, 0.62)';
                fillCol = 'rgba(94, 234, 212, 0.92)';
            } else if (p.kind === 'injected') {
                strokeCol = 'rgba(254, 240, 138, 0.85)';
                fillCol = '#fef9c3';
                rDot = 2.2;
            } else {
                strokeCol = 'rgba(148, 163, 184, 0.25)';
                fillCol = 'rgba(203, 213, 225, 0.48)';
                rDot = 1.25;
            }

            if (Math.hypot(segDx, segDy) < 28) {
                ctx.strokeStyle = strokeCol;
                ctx.lineWidth = p.kind === 'ambient' ? 1.0 : 1.55;
                ctx.beginPath();
                ctx.moveTo(p.x - segDx * 2.1, p.y - segDy * 2.1);
                ctx.lineTo(p.x, p.y);
                ctx.stroke();
            }
            ctx.fillStyle = fillCol;
            ctx.beginPath();
            ctx.arc(p.x, p.y, rDot, 0, Math.PI * 2);
            ctx.fill();
        }

        // 4. Draggable Bluff Cylinder Obstacle + Oscillating Transverse Lift Vector F_L(t)
        if (fluidsSim.hoverCyl || fluidsSim.dragMode === 'cylinder') {
            ctx.strokeStyle = accent(0.6);
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(lay.cx, lay.cy, lay.cylR + 5.5, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(lay.cx, lay.cy, lay.cylR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Transverse Kutta-Joukowski Lift Vector F_L(t) proportional to Hopf C_L
        const liftPx = -fluidsSim.hopfX * 32;
        if (Math.abs(liftPx) > 2.5) {
            drawArrowVec(lay.cx, lay.cy, 0, liftPx, '#facc15', 2.0);
            drawLabel('F_L', lay.cx + 8, lay.cy + liftPx * 0.7, '#facc15', 'left', 9.2);
        }

        ctx.restore();

        const leftHdr = (lay.tunRight - lay.tunLeft) < 290
            ? 'WIND TUNNEL (∇·u = 0) & WAKE ω_z'
            : 'INCOMPRESSIBLE WIND TUNNEL  (∇·u = 0)  &  VORTICITY WAKE  ω_z';
        drawLabel(leftHdr, lay.tunLeft + 6, 19, 'rgba(148, 163, 184, 0.78)', 'left', 9.5);

        // =====================================================================
        // RIGHT LENS: STUART–LANDAU HOPF BIFURCATION & LIFT LIMIT CYCLE
        // =====================================================================
        const rightHdr = (lay.plotRight - lay.plotLeft) < 200
            ? 'HOPF PORTRAIT (C_L, Ċ_L/ω)'
            : 'HOPF PHASE PORTRAIT  (C_L, Ċ_L / ω)';
        drawLabel(rightHdr, lay.plotLeft, 19, 'rgba(148, 163, 184, 0.78)', 'left', 9.5);

        const maxCoord = 1.28;
        const toPX = (c) => lay.pcx + (c / maxCoord) * lay.pRadius;
        const toPY = (dc) => lay.pcy - (dc / maxCoord) * lay.pRadius;

        // Phase axes
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.pcx - lay.pRadius - 10, lay.pcy);
        ctx.lineTo(lay.pcx + lay.pRadius + 10, lay.pcy);
        ctx.moveTo(lay.pcx, lay.pcy - lay.pRadius - 8);
        ctx.lineTo(lay.pcx, lay.pcy + lay.pRadius + 8);
        ctx.stroke();

        // Asymptotic limit-cycle attractor ring when Re > 47
        const mu = (Re - 47) / 138;
        if (mu > 0) {
            const lcR = (Math.sqrt(mu) / maxCoord) * lay.pRadius;
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(lay.pcx, lay.pcy, lcR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Fading Stuart-Landau spiral / limit-cycle trajectory tail
        if (fluidsSim.hopfTrail.length > 2) {
            for (let i = 1; i < fluidsSim.hopfTrail.length; i++) {
                const a = fluidsSim.hopfTrail[i - 1];
                const b = fluidsSim.hopfTrail[i];
                const alpha = (i / fluidsSim.hopfTrail.length) * 0.88;
                ctx.strokeStyle = accent(alpha);
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(toPX(a[0]), toPY(a[1]));
                ctx.lineTo(toPX(b[0]), toPY(b[1]));
                ctx.stroke();
            }
        }

        // Origin fixed point: filled stable attractor (Re <= 47) vs open unstable repeller (Re > 47)
        if (Re <= 47) {
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(lay.pcx, lay.pcy, 4.0, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.fillStyle = '#020617';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(lay.pcx, lay.pcy, 3.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }

        // Live state dot (C_L(t), dC_L/dt)
        const hx = toPX(fluidsSim.hopfX);
        const hy = toPY(fluidsSim.hopfY);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(hx, hy, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = accent(1);
        ctx.lineWidth = 1.7;
        ctx.stroke();

        drawLabel('C_L →', lay.pcx + lay.pRadius + 8, lay.pcy + 13, '#64748b', 'right', 9.0);

        // Mini Supercritical Pitchfork/Hopf Amplitude Gauge at foot of Right Lens
        const pW = Math.max(90, lay.plotRight - lay.plotLeft);
        const barY = H - 27;
        const critFrac = (47 - 5) / (280 - 5);
        const curFrac = Math.max(0, Math.min(1, (Re - 5) / (280 - 5)));
        const critX = lay.plotLeft + critFrac * pW;
        const curX = lay.plotLeft + curFrac * pW;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lay.plotLeft, barY);
        ctx.lineTo(critX, barY);
        ctx.stroke();

        // Parabolic Hopf amplitude envelope |C_L| ∝ √(Re - 47)
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let s = 0; s <= 32; s++) {
            const f = critFrac + (s / 32) * (1 - critFrac);
            const ampPx = Math.sqrt((s / 32)) * 9.5;
            const bx = lay.plotLeft + f * pW;
            if (s === 0) ctx.moveTo(bx, barY);
            else ctx.lineTo(bx, barY - ampPx);
        }
        ctx.stroke();

        ctx.fillStyle = Re > 47 ? '#facc15' : '#38bdf8';
        ctx.beginPath();
        const curAmpPx = Re > 47 ? Math.sqrt((Re - 47) / (280 - 47)) * 9.5 : 0;
        ctx.arc(curX, barY - curAmpPx, 3.2, 0, Math.PI * 2);
        ctx.fill();

        const clAmp = Math.hypot(fluidsSim.hopfX, fluidsSim.hopfY);
        if (pW >= 165) {
            drawLabel('Re_c = 47', Math.max(lay.plotLeft + 24, critX), H - 10, 'rgba(250, 204, 21, 0.8)', 'center', 8.9);
        }
        drawLabel(
            Re > 47 ? `Limit Cycle |C_L| ≈ ${(clAmp * 0.62).toFixed(2)}` : 'Fixed Point C_L = 0',
            lay.plotRight,
            H - 10,
            Re > 47 ? accent(0.95) : '#94a3b8',
            'right',
            9.3
        );
    }

    // --- 3. QUANTUM PHYSICS: Single-Quantum Double-Slit, Wave-Particle Duality & Which-Way Collapse ---
    const QUANTUM_HIST_BINS = 38;
    const QUANTUM_MAX_HITS = 340;
    const QUANTUM_LAMBDA = 18.5; // de Broglie wavelength in px
    const quantumSim = {
        initialized: false,
        lastD: 0,
        lastSep: 0.30,
        slitSepFrac: 0.30, // d / benchH in [0.16, 0.52]
        hits: [],          // { vNorm: [0..1], jitterX: [0..1], tag: 0 (coherent) | 1 (slit1) | 2 (slit2), flash: 0..1 }
        quanta: [],        // In-flight single electrons
        slitFlashes: [],   // { slit: 1 | 2, alpha: 0..1 }
        histSmooth: new Float32Array(QUANTUM_HIST_BINS),
        emitAccum: 0,
        burstRemaining: 0,
        fieldCanvas: null,
        fieldCtx: null,
        fieldImg: null,
        pdfCache: null,
        dragMode: null,    // 'slits' | null
        hoverTarget: null, // 'slits' | 'sensor' | 'source' | null
    };

    function getQuantumLayout() {
        const splitFrac = W < 620 ? 0.57 : (W < 920 ? 0.64 : 0.695);
        const splitX = Math.round(Math.max(W * 0.53, Math.min(935, W * splitFrac)));
        const pad = W < 540 ? 12 : 18;
        const topY = 30;
        const botY = H - 28;
        const benchH = Math.max(120, botY - topY);
        const midY = (topY + botY) * 0.5;

        const sourceX = W < 540 ? 22 : 30;
        const slitX = Math.round(sourceX + (splitX - sourceX - 38) * 0.29);
        const screenW = W < 540 ? 18 : 22;
        const screenX = splitX - screenW - (W < 540 ? 8 : 12);
        const propL = Math.max(64, screenX - slitX);

        const d = quantumSim.slitSepFrac * benchH;
        const y1 = midY - 0.5 * d;
        const y2 = midY + 0.5 * d;
        const sensorX = slitX + 17;
        const sensorY = midY;

        const plotLeft = splitX + pad;
        const plotRight = W - pad;
        const plotW = Math.max(80, plotRight - plotLeft);

        return {
            splitX, topY, botY, benchH, midY,
            sourceX, slitX, screenX, screenW, propL,
            d, y1, y2, sensorX, sensorY,
            plotLeft, plotRight, plotW,
        };
    }

    // Raw unnormalized Born intensity components at screen height y:
    // I(y) = I₁(y) + I₂(y) + 2 V √(I₁ I₂) cos(k(r₁ - r₂)),  V = √(1 - D²)
    function evalRawDoubleSlitAtY(y, lay, D) {
        const visibility = Math.sqrt(Math.max(0, 1 - D * D));
        const sigmaWave = lay.benchH * 0.34;
        const sigmaBallistic = Math.max(14, lay.d * 0.33);
        const sigma = sigmaWave * visibility + sigmaBallistic * (1 - visibility);
        const inv2Sig2 = 1 / (2 * sigma * sigma);

        const dy1 = y - lay.y1;
        const dy2 = y - lay.y2;
        const p1 = Math.exp(-dy1 * dy1 * inv2Sig2);
        const p2 = Math.exp(-dy2 * dy2 * inv2Sig2);

        const r1 = Math.hypot(lay.propL, dy1);
        const r2 = Math.hypot(lay.propL, dy2);
        const k = (Math.PI * 2) / QUANTUM_LAMBDA;
        const cross = 2 * visibility * Math.sqrt(p1 * p2) * Math.cos(k * (r1 - r2));
        const total = Math.max(0, p1 + p2 + cross);
        return { p1, p2, incoherent: p1 + p2, total, visibility };
    }

    // Unit-integral normalized PDF & CDF over vNorm ∈ [0, 1] so P(y), P₁+P₂, and histSmooth share 1:1 area & scale
    function getQuantumPdfProfile(lay, D) {
        const c = quantumSim.pdfCache;
        if (
            c &&
            Math.abs(c.D - D) < 1e-4 &&
            Math.abs(c.d - lay.d) < 0.05 &&
            Math.abs(c.benchH - lay.benchH) < 0.5 &&
            Math.abs(c.propL - lay.propL) < 0.5
        ) {
            return c;
        }

        const N = 180;
        const dv = 1 / N;
        const rawTot = new Float32Array(N + 1);
        const rawInc = new Float32Array(N + 1);
        const p1Arr = new Float32Array(N + 1);
        const p2Arr = new Float32Array(N + 1);

        for (let i = 0; i <= N; i++) {
            const y = lay.topY + (i * dv) * lay.benchH;
            const r = evalRawDoubleSlitAtY(y, lay, D);
            rawTot[i] = r.total;
            rawInc[i] = r.incoherent;
            p1Arr[i] = r.p1;
            p2Arr[i] = r.p2;
        }

        let areaTot = 0;
        let areaInc = 0;
        const cdf = new Float32Array(N + 1);
        cdf[0] = 0;
        for (let i = 0; i < N; i++) {
            const dTot = 0.5 * (rawTot[i] + rawTot[i + 1]) * dv;
            const dInc = 0.5 * (rawInc[i] + rawInc[i + 1]) * dv;
            areaTot += dTot;
            areaInc += dInc;
            cdf[i + 1] = areaTot;
        }
        const normTot = Math.max(1e-6, areaTot);
        const normInc = Math.max(1e-6, areaInc);

        const pdfTot = new Float32Array(N + 1);
        const pdfInc = new Float32Array(N + 1);
        let maxVal = 0;
        for (let i = 0; i <= N; i++) {
            pdfTot[i] = rawTot[i] / normTot;
            pdfInc[i] = rawInc[i] / normInc;
            cdf[i] = cdf[i] / normTot;
            if (pdfTot[i] > maxVal) maxVal = pdfTot[i];
            if (pdfInc[i] > maxVal) maxVal = pdfInc[i];
        }
        cdf[N] = 1.0;

        const profile = {
            D,
            d: lay.d,
            benchH: lay.benchH,
            propL: lay.propL,
            N,
            pdfTot,
            pdfInc,
            p1Arr,
            p2Arr,
            cdf,
            maxVal,
        };
        quantumSim.pdfCache = profile;
        return profile;
    }

    function sampleDoubleSlitHit(lay, D) {
        const prof = getQuantumPdfProfile(lay, D);
        const u = Math.random();
        let lo = 0;
        let hi = prof.N;
        while (hi - lo > 1) {
            const mid = (lo + hi) >> 1;
            if (prof.cdf[mid] <= u) lo = mid;
            else hi = mid;
        }
        const c0 = prof.cdf[lo];
        const c1 = prof.cdf[hi];
        const frac = c1 > c0 + 1e-8 ? (u - c0) / (c1 - c0) : 0.5;
        const vNorm = Math.max(0.004, Math.min(0.996, (lo + frac) / prof.N));

        let tag = 0;
        if (Math.random() < D * D) {
            const p1 = prof.p1Arr[lo] + frac * (prof.p1Arr[hi] - prof.p1Arr[lo]);
            const p2 = prof.p2Arr[lo] + frac * (prof.p2Arr[hi] - prof.p2Arr[lo]);
            tag = Math.random() < (p1 / (p1 + p2 + 1e-8)) ? 1 : 2;
        }
        return { vNorm, tag };
    }

    function rebuildQuantumScreenHits(lay, D, count = 230) {
        quantumSim.hits = [];
        for (let i = 0; i < count; i++) {
            const s = sampleDoubleSlitHit(lay, D);
            quantumSim.hits.push({
                vNorm: s.vNorm,
                jitterX: Math.random(),
                tag: s.tag,
                flash: 0,
            });
        }
        quantumSim.histSmooth.fill(0);
        const binSize = 1 / QUANTUM_HIST_BINS;
        for (let i = 0; i < quantumSim.hits.length; i++) {
            const b = Math.min(QUANTUM_HIST_BINS - 1, Math.floor(quantumSim.hits[i].vNorm / binSize));
            quantumSim.histSmooth[b] += 1 / (quantumSim.hits.length * binSize);
        }
        quantumSim.lastD = D;
        quantumSim.lastSep = quantumSim.slitSepFrac;
    }

    function spawnSingleQuantumElectron(lay, D) {
        const hit = sampleDoubleSlitHit(lay, D);
        const targetY = lay.topY + hit.vNorm * lay.benchH;
        quantumSim.quanta.push({
            x: lay.sourceX + 8,
            y: lay.midY + (Math.random() - 0.5) * 10,
            targetY,
            vNorm: hit.vNorm,
            tag: hit.tag,
            passedSlit: false,
            chosenY: hit.tag === 1 ? lay.y1 : (hit.tag === 2 ? lay.y2 : lay.midY),
        });
    }

    function renderQuantumWaveField(lay, D, tSec) {
        const gw = 136;
        const gh = 64;
        if (!quantumSim.fieldCanvas) {
            quantumSim.fieldCanvas = document.createElement('canvas');
            quantumSim.fieldCanvas.width = gw;
            quantumSim.fieldCanvas.height = gh;
            quantumSim.fieldCtx = quantumSim.fieldCanvas.getContext('2d');
            quantumSim.fieldImg = quantumSim.fieldCtx.createImageData(gw, gh);
        }

        const data = quantumSim.fieldImg.data;
        const visibility = Math.sqrt(Math.max(0, 1 - D * D));
        const k = (Math.PI * 2) / QUANTUM_LAMBDA;
        const omegaT = tSec * 7.2;
        const sigmaBeam = (lay.benchH * 0.36 * visibility) + (Math.max(15, lay.d * 0.36) * (1 - visibility));
        const inv2Sig2 = 1 / (2 * sigmaBeam * sigmaBeam);

        let ptr = 0;
        for (let j = 0; j < gh; j++) {
            const y = lay.topY + ((j + 0.5) / gh) * lay.benchH;
            const dy1 = y - lay.y1;
            const dy2 = y - lay.y2;

            for (let i = 0; i < gw; i++) {
                const dx = ((i + 0.5) / gw) * lay.propL;
                const r1 = Math.hypot(dx, dy1);
                const r2 = Math.hypot(dx, dy2);

                // Cylindrical spread envelope from each slit
                const spread = 1 + (dx / lay.propL) * 0.55;
                const env1 = Math.exp(-(dy1 * dy1) * inv2Sig2 / (spread * spread)) / Math.sqrt(1 + dx * 0.012);
                const env2 = Math.exp(-(dy2 * dy2) * inv2Sig2 / (spread * spread)) / Math.sqrt(1 + dx * 0.012);

                const ph1 = k * r1 - omegaT;
                const ph2 = k * r2 - omegaT;

                // Coherent superposition ripple vs incoherent classical intensity beams
                const reSum = env1 * Math.cos(ph1) + env2 * Math.cos(ph2);
                const imSum = env1 * Math.sin(ph1) + env2 * Math.sin(ph2);
                const cohWave = 0.52 * (reSum * reSum + imSum * imSum) + 0.22 * reSum;
                const incohSum = env1 * env1 + env2 * env2;

                if (visibility >= 0.98) {
                    const val = Math.max(0, Math.min(1, cohWave * 0.36));
                    data[ptr] = Math.round(ar * val);
                    data[ptr + 1] = Math.round(ag * val);
                    data[ptr + 2] = Math.round(ab * val);
                    data[ptr + 3] = Math.round(val * 145);
                } else {
                    const cohPart = cohWave * visibility;
                    const inc1 = env1 * env1 * (1 - visibility);
                    const inc2 = env2 * env2 * (1 - visibility);
                    const tot = Math.max(0, Math.min(1, (cohPart + incohSum * (1 - visibility)) * 0.34));
                    // Blend quantum accent with amber (Slit 1) & sky-blue (Slit 2) path-tagged beams
                    const wsum = cohPart + inc1 + inc2 + 1e-5;
                    const cr = (ar * cohPart + 251 * inc1 + 56 * inc2) / wsum;
                    const cg = (ag * cohPart + 191 * inc1 + 189 * inc2) / wsum;
                    const cb = (ab * cohPart + 36 * inc1 + 248 * inc2) / wsum;
                    data[ptr] = Math.round(cr);
                    data[ptr + 1] = Math.round(cg);
                    data[ptr + 2] = Math.round(cb);
                    data[ptr + 3] = Math.round(tot * 148);
                }
                ptr += 4;
            }
        }

        quantumSim.fieldCtx.putImageData(quantumSim.fieldImg, 0, 0);
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(quantumSim.fieldCanvas, lay.slitX + 3, lay.topY, lay.propL - 4, lay.benchH);
        ctx.restore();
    }

    function stepQuantumPhysics(dt, D, lay) {
        if (!quantumSim.initialized) {
            rebuildQuantumScreenHits(lay, D, 225);
            quantumSim.initialized = true;
        }
        const paramDelta = Math.abs(D - quantumSim.lastD) + Math.abs(quantumSim.slitSepFrac - quantumSim.lastSep) * 2.2;
        if (dt <= 0) {
            if (paramDelta > 0.01) {
                rebuildQuantumScreenHits(lay, D, 225);
            }
            return;
        }

        // If user moved Which-Way Detector D or Slit Spacing d significantly, rapidly turnover older hits so screen morphs live
        if (paramDelta > 0.035) {
            const replaceCount = Math.min(quantumSim.hits.length, Math.max(10, Math.round(paramDelta * 95)));
            for (let r = 0; r < replaceCount; r++) {
                if (quantumSim.hits.length > 40) quantumSim.hits.shift();
                const s = sampleDoubleSlitHit(lay, D);
                quantumSim.hits.push({ vNorm: s.vNorm, jitterX: Math.random(), tag: s.tag, flash: 0.25 });
            }
            quantumSim.lastD += (D - quantumSim.lastD) * 0.45;
            quantumSim.lastSep += (quantumSim.slitSepFrac - quantumSim.lastSep) * 0.45;
        }

        // Emit steady single-electron stream (~14/s) + optional user-triggered burst
        const rate = quantumSim.burstRemaining > 0 ? 58 : 13.5;
        quantumSim.emitAccum += dt * rate;
        while (quantumSim.emitAccum >= 1.0) {
            quantumSim.emitAccum -= 1.0;
            if (quantumSim.quanta.length < 28) {
                spawnSingleQuantumElectron(lay, D);
            }
            if (quantumSim.burstRemaining > 0) quantumSim.burstRemaining--;
        }

        // Advance flying single-electron packets from emitter -> slits -> phosphor screen
        const speedPx = 235;
        for (let i = quantumSim.quanta.length - 1; i >= 0; i--) {
            const q = quantumSim.quanta[i];
            const prevX = q.x;
            q.x += speedPx * dt;

            if (!q.passedSlit && prevX < lay.slitX && q.x >= lay.slitX) {
                q.passedSlit = true;
                if (q.tag !== 0) {
                    quantumSim.slitFlashes.push({ slit: q.tag, alpha: 0.95 });
                    q.y = q.tag === 1 ? lay.y1 : lay.y2;
                }
            }

            if (q.passedSlit) {
                const u = Math.max(0, Math.min(1, (q.x - lay.slitX) / Math.max(10, lay.propL)));
                const startY = q.tag === 1 ? lay.y1 : (q.tag === 2 ? lay.y2 : lay.midY);
                q.y = startY + (q.targetY - startY) * u;
            }

            if (q.x >= lay.screenX) {
                quantumSim.hits.push({
                    vNorm: q.vNorm,
                    jitterX: Math.random(),
                    tag: q.tag,
                    flash: 1.0,
                });
                if (quantumSim.hits.length > QUANTUM_MAX_HITS) {
                    quantumSim.hits.shift();
                }
                quantumSim.quanta.splice(i, 1);
            }
        }

        for (let i = 0; i < quantumSim.hits.length; i++) {
            if (quantumSim.hits[i].flash > 0) {
                quantumSim.hits[i].flash = Math.max(0, quantumSim.hits[i].flash - dt * 2.4);
            }
        }

        for (let i = quantumSim.slitFlashes.length - 1; i >= 0; i--) {
            quantumSim.slitFlashes[i].alpha -= dt * 3.4;
            if (quantumSim.slitFlashes[i].alpha <= 0.03) {
                quantumSim.slitFlashes.splice(i, 1);
            }
        }

        // Smooth 38-bin screen hit histogram
        const rawBins = new Float32Array(QUANTUM_HIST_BINS);
        const binSize = 1 / QUANTUM_HIST_BINS;
        const nHits = Math.max(1, quantumSim.hits.length);
        for (let i = 0; i < quantumSim.hits.length; i++) {
            const b = Math.min(QUANTUM_HIST_BINS - 1, Math.floor(quantumSim.hits[i].vNorm / binSize));
            rawBins[b] += 1 / (nHits * binSize);
        }
        const blend = Math.min(0.45, dt * 8.0);
        for (let b = 0; b < QUANTUM_HIST_BINS; b++) {
            quantumSim.histSmooth[b] += (rawBins[b] - quantumSim.histSmooth[b]) * blend;
        }
    }

    function renderQuantum(D, dt, tSec = 0) {
        const lay = getQuantumLayout();
        stepQuantumPhysics(dt, D, lay);

        const visibility = Math.sqrt(Math.max(0, 1 - D * D));

        // Divider line between Optical Bench and Aligned Born Intensity Profile
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.splitX, 14);
        ctx.lineTo(lay.splitX, H - 14);
        ctx.stroke();

        // =====================================================================
        // LEFT / CENTER LENS: SINGLE-QUANTUM DOUBLE-SLIT OPTICAL BENCH
        // =====================================================================
        const leftSpan = lay.screenX - 16;
        const leftHdr = leftSpan < 245
            ? 'DOUBLE-SLIT BENCH (ψ₁ + ψ₂)'
            : 'SINGLE-QUANTUM DOUBLE-SLIT BENCH  (ψ = ψ₁ + ψ₂)';
        drawLabel(leftHdr, 16, 19, 'rgba(148, 163, 184, 0.78)', 'left', 9.5);
        if (leftSpan >= 195) {
            drawLabel('PHOSPHOR', lay.screenX + lay.screenW * 0.5, 19, 'rgba(148, 163, 184, 0.78)', 'center', 8.8);
        }

        // 1. Upstream incident coherent de Broglie plane wavefronts (sourceX -> slitX)
        const k = (Math.PI * 2) / QUANTUM_LAMBDA;
        const phaseShift = ((tSec * 7.2) / k) % QUANTUM_LAMBDA;
        ctx.strokeStyle = accent(0.18);
        ctx.lineWidth = 1.2;
        for (let wx = lay.sourceX + 14 + phaseShift; wx < lay.slitX - 3; wx += QUANTUM_LAMBDA) {
            const envH = Math.min(lay.benchH * 0.42, 22 + (wx - lay.sourceX) * 0.52);
            ctx.beginPath();
            ctx.moveTo(wx, lay.midY - envH);
            ctx.lineTo(wx, lay.midY + envH);
            ctx.stroke();
        }

        // 2. Downstream 2D Huygens-Fresnel Superposition / Decoherence Wavefield
        renderQuantumWaveField(lay, D, tSec);

        // 3. Double-Slit Aperture Wall (draggable slit spacing d!)
        const slitHalfOpen = 6.5;
        const wallActive = quantumSim.hoverTarget === 'slits' || quantumSim.dragMode === 'slits';
        ctx.strokeStyle = wallActive ? accent(0.95) : '#cbd5e1';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        // Top barrier segment
        ctx.moveTo(lay.slitX, lay.topY);
        ctx.lineTo(lay.slitX, Math.max(lay.topY, lay.y1 - slitHalfOpen));
        // Middle septum between Slit 1 and Slit 2
        ctx.moveTo(lay.slitX, lay.y1 + slitHalfOpen);
        ctx.lineTo(lay.slitX, lay.y2 - slitHalfOpen);
        // Bottom barrier segment
        ctx.moveTo(lay.slitX, lay.y2 + slitHalfOpen);
        ctx.lineTo(lay.slitX, lay.botY);
        ctx.stroke();

        // Subtle draggable grip ticks on slit jaws
        ctx.fillStyle = wallActive ? accent(1) : 'rgba(226, 232, 240, 0.72)';
        for (const sy of [lay.y1, lay.y2]) {
            ctx.beginPath();
            ctx.arc(lay.slitX, sy - slitHalfOpen, 2.5, 0, Math.PI * 2);
            ctx.arc(lay.slitX, sy + slitHalfOpen, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
        drawLabel('Slit 1', lay.slitX - 8, lay.y1 + 3, 'rgba(251, 191, 36, 0.85)', 'right', 8.8);
        drawLabel('Slit 2', lay.slitX - 8, lay.y2 + 3, 'rgba(56, 189, 248, 0.85)', 'right', 8.8);

        // 4. Clickable Which-Way Path Detector Sensor at Slits
        const sensorLit = D > 0.03;
        const sensorHover = quantumSim.hoverTarget === 'sensor';
        ctx.save();
        ctx.fillStyle = sensorLit ? 'rgba(244, 114, 182, 0.20)' : 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = sensorHover ? '#ffffff' : (sensorLit ? '#f472b6' : 'rgba(148, 163, 184, 0.55)');
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(lay.sensorX, lay.sensorY, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Eye / photon probe pupil inside sensor
        ctx.fillStyle = sensorLit ? '#f472b6' : 'rgba(148, 163, 184, 0.55)';
        ctx.beginPath();
        ctx.arc(lay.sensorX, lay.sensorY, sensorLit ? 3.2 : 2.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawLabel(
            sensorLit ? `Detector ON (${Math.round(D * 100)}%)` : 'Detector OFF',
            lay.sensorX + 12,
            lay.sensorY + 3,
            sensorLit ? '#f472b6' : 'rgba(148, 163, 184, 0.65)',
            'left',
            8.7
        );

        // Which-Way Path-Tag Flashes when an electron is observed traversing Slit 1 or Slit 2
        for (let i = 0; i < quantumSim.slitFlashes.length; i++) {
            const fl = quantumSim.slitFlashes[i];
            const fy = fl.slit === 1 ? lay.y1 : lay.y2;
            const col = fl.slit === 1
                ? `rgba(251, 191, 36, ${fl.alpha.toFixed(3)})`
                : `rgba(56, 189, 248, ${fl.alpha.toFixed(3)})`;
            ctx.strokeStyle = col;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(lay.slitX + 3, fy, 12 * (1.2 - 0.5 * fl.alpha), 0, Math.PI * 2);
            ctx.stroke();
        }

        // 5. Quantum Electron Source Emitter (click for burst!)
        const srcHover = quantumSim.hoverTarget === 'source';
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = srcHover ? '#ffffff' : accent(0.85);
        ctx.lineWidth = 1.7;
        ctx.fillRect(lay.sourceX - 14, lay.midY - 11, 20, 22);
        ctx.strokeRect(lay.sourceX - 14, lay.midY - 11, 20, 22);
        ctx.fillStyle = accent(1);
        ctx.beginPath();
        ctx.arc(lay.sourceX + 6, lay.midY, 3.2, 0, Math.PI * 2);
        ctx.fill();
        drawLabel('e⁻ Gun', lay.sourceX - 4, lay.midY + 23, 'rgba(148, 163, 184, 0.75)', 'center', 8.8);

        // 6. In-Flight Single Quanta (unobserved twin-slit wave arc vs path-tagged localized electron!)
        for (let i = 0; i < quantumSim.quanta.length; i++) {
            const q = quantumSim.quanta[i];
            if (!q.passedSlit || q.tag !== 0) {
                const col = q.tag === 1 ? '#fbbf24' : (q.tag === 2 ? '#38bdf8' : '#e2e8f0');
                ctx.fillStyle = col;
                ctx.beginPath();
                ctx.arc(q.x, q.y, 2.5, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Unobserved electron propagates in coherent superposition across BOTH slits until Born screen collapse!
                const rArc = Math.max(6, q.x - lay.slitX);
                ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
                ctx.lineWidth = 1.3;
                for (const sy of [lay.y1, lay.y2]) {
                    ctx.beginPath();
                    ctx.arc(lay.slitX, sy, rArc, -0.34, 0.34);
                    ctx.stroke();
                }
            }
        }

        // 7. Vertical Phosphor Detector Strip (Accumulating Discrete Pinpoint Electron Impacts •)
        ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.fillRect(lay.screenX, lay.topY, lay.screenW, lay.benchH);
        ctx.strokeRect(lay.screenX, lay.topY, lay.screenW, lay.benchH);

        for (let i = 0; i < quantumSim.hits.length; i++) {
            const h = quantumSim.hits[i];
            const hx = lay.screenX + 3 + h.jitterX * (lay.screenW - 6);
            const hy = lay.topY + h.vNorm * lay.benchH;
            let dotCol = accent(0.88);
            if (h.tag === 1) dotCol = 'rgba(251, 191, 36, 0.9)';
            else if (h.tag === 2) dotCol = 'rgba(56, 189, 248, 0.9)';

            ctx.fillStyle = h.flash > 0.2 ? '#ffffff' : dotCol;
            ctx.beginPath();
            ctx.arc(hx, hy, h.flash > 0.2 ? 2.1 : 1.3, 0, Math.PI * 2);
            ctx.fill();

            if (h.flash > 0.15) {
                ctx.strokeStyle = `rgba(255, 255, 255, ${(h.flash * 0.65).toFixed(3)})`;
                ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.arc(hx, hy, 4.5 * (1.2 - 0.5 * h.flash), 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        drawLabel(
            `Slit Spacing d = ${(lay.d / QUANTUM_LAMBDA).toFixed(1)} λ_dB   ·   Single-Electron Impacts: ${quantumSim.hits.length}`,
            16,
            H - 10,
            'rgba(148, 163, 184, 0.78)',
            'left',
            9.1
        );

        // =====================================================================
        // RIGHT LENS: PIXEL-ALIGNED BORN DISTRIBUTION P(y) & COMPLEMENTARITY
        // =====================================================================
        const rightHdr = lay.plotW < 230
            ? 'BORN P(y) vs. P₁ + P₂'
            : 'BORN INTENSITY  P(y)  vs.  CLASSICAL  P₁ + P₂';
        drawLabel(rightHdr, lay.plotLeft, 19, 'rgba(148, 163, 184, 0.78)', 'left', 9.5);

        // Shared unit-area probability density scale for P(y), P₁+P₂, and empirical histSmooth
        const prof = getQuantumPdfProfile(lay, D);
        const axisMax = Math.max(2.65, prof.maxVal * 1.10);
        const xOfProb = (p) => lay.plotLeft + Math.min(1.0, Math.max(0, p / axisMax)) * lay.plotW;

        // 1. Horizontal Empirical Screen-Hit Histogram Bars (aligned 1:1 with Phosphor Screen y & Born density!)
        const binH = lay.benchH / QUANTUM_HIST_BINS;
        for (let b = 0; b < QUANTUM_HIST_BINS; b++) {
            const hVal = quantumSim.histSmooth[b];
            if (hVal < 0.02) continue;
            const by = lay.topY + b * binH + 0.6;
            const bw = Math.min(lay.plotW, (hVal / axisMax) * lay.plotW);
            const yMid = by + binH * 0.5;
            const barCol = visibility > 0.55
                ? accent(0.30)
                : (yMid < lay.midY ? 'rgba(251, 191, 36, 0.28)' : 'rgba(56, 189, 248, 0.28)');
            ctx.fillStyle = barCol;
            ctx.fillRect(lay.plotLeft, by, bw, Math.max(1.5, binH - 1.2));
        }

        // 2. Dashed Classical Incoherent Sum P₁(y) + P₂(y) Reference Envelope (unit-area normalized)
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let i = 0; i <= prof.N; i++) {
            const y = lay.topY + (i / prof.N) * lay.benchH;
            const px = xOfProb(prof.pdfInc[i]);
            if (i === 0) ctx.moveTo(px, y);
            else ctx.lineTo(px, y);
        }
        ctx.stroke();
        ctx.restore();

        // 3. Exact Quantum Born Distribution P(y) = P₁ + P₂ + 2 V √(P₁ P₂) cos Δφ (unit-area normalized)
        ctx.beginPath();
        for (let i = 0; i <= prof.N; i++) {
            const y = lay.topY + (i / prof.N) * lay.benchH;
            const px = xOfProb(prof.pdfTot[i]);
            if (i === 0) ctx.moveTo(px, y);
            else ctx.lineTo(px, y);
        }
        ctx.strokeStyle = visibility > 0.15 ? accent(0.96) : '#f472b6';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Vertical baseline at plotLeft
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.plotLeft, lay.topY);
        ctx.lineTo(lay.plotLeft, lay.botY);
        ctx.stroke();

        // Englert-Greenberger Complementarity Readout (V² + D² = 1) at foot of Right Lens
        const compFooter = lay.plotW < 235
            ? `V = ${Math.round(visibility * 100)}% · D = ${Math.round(D * 100)}% (V²+D²=1)`
            : `Visibility V = ${Math.round(visibility * 100)}%   ·   Path Info D = ${Math.round(D * 100)}%   (V² + D² = 1)`;
        drawLabel(
            compFooter,
            lay.plotLeft,
            H - 10,
            visibility > 0.5 ? accent(0.92) : '#f472b6',
            'left',
            9.1
        );
    }

    // --- 4. CLASSICAL MECHANICS: Symplectic Phase Manifold, RK4 Separatrix & Liouville Droplet ---
    const LIOUVILLE_VERTS = 108;
    const LIOUVILLE_RADIUS = 0.185;
    const classicalSim = {
        initialized: false,
        theta: 0,
        p: 0,
        energy: parseFloat(slider.value) || 0.985,
        trail: [],
        droplet: [],
        initialArea: Math.PI * LIOUVILLE_RADIUS * LIOUVILLE_RADIUS,
        currentArea: Math.PI * LIOUVILLE_RADIUS * LIOUVILLE_RADIUS,
        dropletAlpha: 1,
        fadingOut: false,
        dragMode: null, // 'bob' | 'phase' | null
        hoverBob: false,
        lastDragAngle: 0,
        lastDragTime: 0,
        dragAngVel: 0,
    };

    function wrapAnglePi(a) {
        let x = (a + Math.PI) % (Math.PI * 2);
        if (x < 0) x += Math.PI * 2;
        return x - Math.PI;
    }

    function rk4PendulumStep(th, p, h) {
        const k1t = p;
        const k1p = -Math.sin(th);

        const k2t = p + 0.5 * h * k1p;
        const k2p = -Math.sin(th + 0.5 * h * k1t);

        const k3t = p + 0.5 * h * k2p;
        const k3p = -Math.sin(th + 0.5 * h * k2t);

        const k4t = p + h * k3p;
        const k4p = -Math.sin(th + h * k3t);

        return [
            th + (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t),
            p + (h / 6) * (k1p + 2 * k2p + 2 * k3p + k4p),
        ];
    }

    function computePolygonAreaAndPerim(pts) {
        const n = pts.length;
        if (n < 3) return { area: 0, perim: 0 };
        let sum = 0;
        let perim = 0;
        for (let i = 0; i < n; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % n];
            sum += a[0] * b[1] - b[0] * a[1];
            perim += Math.hypot(b[0] - a[0], b[1] - a[1]);
        }
        return { area: 0.5 * Math.abs(sum), perim };
    }

    function spawnLiouvilleDroplet(th0, p0) {
        const pts = [];
        for (let k = 0; k < LIOUVILLE_VERTS; k++) {
            const ang = (k / LIOUVILLE_VERTS) * Math.PI * 2;
            pts.push([
                th0 + LIOUVILLE_RADIUS * Math.cos(ang),
                p0 + LIOUVILLE_RADIUS * Math.sin(ang),
            ]);
        }
        classicalSim.droplet = pts;
        const stats = computePolygonAreaAndPerim(pts);
        classicalSim.initialArea = Math.max(1e-6, stats.area);
        classicalSim.currentArea = stats.area;
        classicalSim.dropletAlpha = 1;
        classicalSim.fadingOut = false;
    }

    function seedClassicalFromEnergy(eVal) {
        classicalSim.energy = eVal;
        smoothVal = eVal;
        classicalSim.trail = [];
        let th0 = 0;
        let p0 = 0;
        if (eVal <= -0.998) {
            th0 = 0;
            p0 = 0;
        } else if (eVal < 0.999) {
            const thMax = Math.acos(Math.max(-1, Math.min(1, -eVal)));
            // Launch climbing toward +π apex so the inverted slowdown and saddle shear appear immediately
            th0 = 0.46 * thMax;
            p0 = Math.sqrt(Math.max(0, 2 * (eVal + Math.cos(th0))));
        } else if (eVal <= 1.001) {
            // Exact homoclinic separatrix E = mgℓ climbing asymptotically toward unstable saddle (+π, 0)
            th0 = 0.35 * Math.PI;
            p0 = Math.sqrt(Math.max(0, 2 * (1.0 + Math.cos(th0))));
        } else {
            th0 = 0.28 * Math.PI;
            p0 = Math.sqrt(Math.max(0, 2 * (eVal + Math.cos(th0))));
        }
        classicalSim.theta = th0;
        classicalSim.p = p0;
        spawnLiouvilleDroplet(th0, p0);
        classicalSim.initialized = true;
    }

    function getClassicalLayout() {
        const splitX = Math.round(Math.max(Math.min(185, W * 0.38), Math.min(340, W * 0.28)));
        const pivX = splitX * 0.5;
        const pivY = H * 0.455;
        const L = Math.max(38, Math.min(78, Math.min(splitX * 0.33, H * 0.265)));

        const phaseLeft = splitX + (W < 540 ? 12 : 16);
        const phaseRight = W - (W < 540 ? 10 : 14);
        const phaseTop = 28;
        const phaseBottom = H - 24;
        const pcx = (phaseLeft + phaseRight) * 0.5;
        const pcy = (phaseTop + phaseBottom) * 0.5 + 2;
        const thetaSpan = Math.PI * 1.42;
        const pSpan = 2.68;
        const scaleX = ((phaseRight - phaseLeft) * 0.5) / thetaSpan;
        const scaleY = ((phaseBottom - phaseTop) * 0.5) / pSpan;

        return {
            splitX, pivX, pivY, L,
            phaseLeft, phaseRight, phaseTop, phaseBottom,
            pcx, pcy, thetaSpan, pSpan, scaleX, scaleY,
        };
    }

    function drawArrowVec(x0, y0, dx, dy, color, width = 1.8) {
        const len = Math.hypot(dx, dy);
        if (len < 3.5) return;
        const x1 = x0 + dx;
        const y1 = y0 + dy;
        const ux = dx / len;
        const uy = dy / len;
        const head = Math.min(6.5, Math.max(4, len * 0.28));

        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - ux * head - uy * head * 0.58, y1 - uy * head + ux * head * 0.58);
        ctx.lineTo(x1 - ux * head + uy * head * 0.58, y1 - uy * head - ux * head * 0.58);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function exactEllipticK(k) {
        const kc2 = Math.max(1e-10, 1 - k * k);
        let a = 1.0;
        let b = Math.sqrt(kc2);
        for (let i = 0; i < 6; i++) {
            const nextA = 0.5 * (a + b);
            b = Math.sqrt(a * b);
            a = nextA;
        }
        return Math.PI / (2 * a);
    }

    function pendulumPeriodRatioText(eVal) {
        if (Math.abs(eVal - 1.0) < 0.0012) return '∞ (Saddle)';
        if (eVal < 1.0) {
            const k = Math.sqrt(Math.max(0, Math.min(0.999999, 0.5 * (1 + eVal))));
            const ratio = (2 / Math.PI) * exactEllipticK(k);
            return ratio.toFixed(2) + '× T₀';
        }
        const k = Math.sqrt(Math.max(1e-6, Math.min(0.999999, 2 / (1 + eVal))));
        const ratio = (k / Math.PI) * exactEllipticK(k);
        return ratio.toFixed(2) + '× T₀ (2π)';
    }

    function stepClassicalPhysics(dt) {
        if (!classicalSim.initialized) {
            seedClassicalFromEnergy(targetVal);
        }
        if (dt <= 0 || classicalSim.dragMode !== null) return;

        const omega0 = 2.32;
        const subSteps = 4;
        const h = (dt * omega0) / subSteps;

        for (let s = 0; s < subSteps; s++) {
            const [nt, np] = rk4PendulumStep(classicalSim.theta, classicalSim.p, h);
            classicalSim.theta = nt;
            classicalSim.p = np;

            for (let k = 0; k < classicalSim.droplet.length; k++) {
                const pt = classicalSim.droplet[k];
                const [dtk, dpk] = rk4PendulumStep(pt[0], pt[1], h);
                pt[0] = dtk;
                pt[1] = dpk;
            }
        }

        const wrappedTh = wrapAnglePi(classicalSim.theta);
        classicalSim.trail.push([wrappedTh, classicalSim.p]);
        if (classicalSim.trail.length > 26) {
            classicalSim.trail.shift();
        }

        const stats = computePolygonAreaAndPerim(classicalSim.droplet);
        classicalSim.currentArea = stats.area;

        // Gracefully respawn droplet once filament stretches ultra-thin across multiple revolutions
        if (!classicalSim.fadingOut && stats.perim > 9.4) {
            classicalSim.fadingOut = true;
        }
        if (classicalSim.fadingOut) {
            classicalSim.dropletAlpha -= dt * 2.1;
            if (classicalSim.dropletAlpha <= 0.04) {
                spawnLiouvilleDroplet(classicalSim.theta, classicalSim.p);
                classicalSim.dropletAlpha = 0.12;
            }
        } else if (classicalSim.dropletAlpha < 1) {
            classicalSim.dropletAlpha = Math.min(1, classicalSim.dropletAlpha + dt * 2.6);
        }
    }

    function renderClassical(eNorm, dt) {
        stepClassicalPhysics(dt);

        const lay = getClassicalLayout();
        const {
            splitX, pivX, pivY, L,
            phaseLeft, phaseRight, phaseTop, phaseBottom,
            pcx, pcy, thetaSpan, scaleX, scaleY,
        } = lay;

        const activeE = classicalSim.dragMode ? classicalSim.energy : eNorm;
        const thetaNow = wrapAnglePi(classicalSim.theta);
        const pNow = classicalSim.p;

        // Pane separator line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(splitX, 14);
        ctx.lineTo(splitX, H - 14);
        ctx.stroke();

        // =====================================================================
        // LEFT LENS: PHYSICAL PENDULUM, VECTORS & KINETIC/POTENTIAL GAUGE
        // =====================================================================
        drawLabel(
            splitX < 210 ? 'PENDULUM q = θ' : 'PHYSICAL CONFIGURATION  q = θ',
            14,
            19,
            'rgba(148, 163, 184, 0.78)',
            'left',
            9.5
        );

        // Circular swing dial + angle ticks
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(pivX, pivY, L, 0, Math.PI * 2);
        ctx.stroke();

        // Vertical gravity reference axis (dashed)
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
        ctx.beginPath();
        ctx.moveTo(pivX, pivY - L - 8);
        ctx.lineTo(pivX, pivY + L + 8);
        ctx.stroke();
        ctx.restore();

        // Unstable inverted saddle marker at top (θ = ±π) & stable center at bottom (θ = 0)
        const topY = pivY - L;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pivX - 4, topY - 4);
        ctx.lineTo(pivX + 4, topY + 4);
        ctx.moveTo(pivX + 4, topY - 4);
        ctx.lineTo(pivX - 4, topY + 4);
        ctx.stroke();
        drawLabel('±π (Unstable Apex)', pivX, topY - 9, 'rgba(250, 204, 21, 0.85)', 'center', 9.5);
        drawLabel('0', pivX, pivY + L + 13, 'rgba(148, 163, 184, 0.65)', 'center', 9.5);

        // Turning-point markers on dial when in bound libration (E < 1)
        if (activeE < 0.9999 && activeE > -0.999) {
            const thTurn = Math.acos(Math.max(-1, Math.min(1, -activeE)));
            for (const sgn of [-1, 1]) {
                const tx = pivX + Math.sin(sgn * thTurn) * L;
                const ty = pivY + Math.cos(sgn * thTurn) * L;
                ctx.fillStyle = 'rgba(250, 204, 21, 0.6)';
                ctx.beginPath();
                ctx.arc(tx, ty, 2.3, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Bob motion comet trail
        if (classicalSim.trail.length > 2) {
            for (let i = 1; i < classicalSim.trail.length; i++) {
                const prev = classicalSim.trail[i - 1][0];
                const curr = classicalSim.trail[i][0];
                if (Math.abs(curr - prev) > 1.2) continue;
                const alpha = (i / classicalSim.trail.length) * 0.42;
                ctx.strokeStyle = accent(alpha);
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(pivX + Math.sin(prev) * L, pivY + Math.cos(prev) * L);
                ctx.lineTo(pivX + Math.sin(curr) * L, pivY + Math.cos(curr) * L);
                ctx.stroke();
            }
        }

        const bobX = pivX + Math.sin(thetaNow) * L;
        const bobY = pivY + Math.cos(thetaNow) * L;

        // Tangential unit vector e_theta = (cos θ, -sin θ)
        const txUnit = Math.cos(thetaNow);
        const tyUnit = -Math.sin(thetaNow);

        // Restoring gravity tangent vector (-mg sin θ) in warm amber & velocity vector (p) in cyan/accent
        const gravTan = -Math.sin(thetaNow);
        if (Math.abs(gravTan) > 0.06) {
            drawArrowVec(bobX, bobY, txUnit * gravTan * 28, tyUnit * gravTan * 28, 'rgba(251, 191, 36, 0.85)', 1.6);
        }
        if (Math.abs(pNow) > 0.08 && !classicalSim.dragMode) {
            const vClamp = Math.max(-2.4, Math.min(2.4, pNow));
            drawArrowVec(bobX, bobY, txUnit * vClamp * 16, tyUnit * vClamp * 16, '#38bdf8', 1.8);
        }

        // Rigid pendulum rod + pivot pin
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(pivX, pivY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(pivX, pivY, 3.3, 0, Math.PI * 2);
        ctx.fill();

        // Bob interactive grab halo
        if (classicalSim.hoverBob || classicalSim.dragMode === 'bob') {
            ctx.strokeStyle = accent(0.55);
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(bobX, bobY, 13.5, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.fillStyle = accent(1);
        ctx.beginPath();
        ctx.arc(bobX, bobY, 8.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Compact T <-> V Energy Conservation Split Bar at bottom of Left Lens
        const kinE = 0.5 * pNow * pNow;                    // T / mgℓ >= 0
        const potE = 1 - Math.cos(thetaNow);               // (V - V_min) / mgℓ in [0, 2]
        const totAboveMin = Math.max(0.02, kinE + potE);   // (E + 1) <= 2.80
        const maxBarCap = 2.80;                            // Matches slider max 1.80 + 1.00
        const barX = 18;
        const barMaxW = splitX - 36;
        const barY = H - 30;
        const barH = 7;
        const totW = Math.min(barMaxW, (totAboveMin / maxBarCap) * barMaxW);
        const kinW = totW * (kinE / totAboveMin);
        const potW = Math.max(0, totW - kinW);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
        ctx.fillRect(barX, barY, barMaxW, barH);
        if (kinW > 0.4) {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(barX, barY, kinW, barH);
        }
        if (potW > 0.4) {
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(barX + kinW, barY, potW, barH);
        }
        // Total conserved energy lock tick
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(barX + totW, barY - 2.5);
        ctx.lineTo(barX + totW, barY + barH + 2.5);
        ctx.stroke();

        drawLabel(`T ${(kinE).toFixed(2)}`, barX, barY - 5, '#38bdf8', 'left', 9.2);
        drawLabel(`V ${(potE - 1).toFixed(2)}`, barX + barMaxW * 0.48, barY - 5, '#fbbf24', 'center', 9.2);
        drawLabel('T + V = E', barX + barMaxW, barY - 5, 'rgba(226, 232, 240, 0.78)', 'right', 9.2);

        // =====================================================================
        // RIGHT LENS: SYMPLECTIC PHASE MANIFOLD (θ, p_θ) & LIOUVILLE DROPLET
        // =====================================================================
        const phaseW = phaseRight - phaseLeft;
        drawLabel(
            phaseW < 420 ? 'PHASE SPACE (θ, p_θ)' : 'SYMPLECTIC PHASE SPACE  (θ, p_θ)',
            phaseLeft + 2,
            19,
            'rgba(148, 163, 184, 0.78)',
            'left',
            9.5
        );
        const areaDriftPct = ((classicalSim.currentArea - classicalSim.initialArea) / classicalSim.initialArea) * 100;
        const cleanDrift = Math.abs(areaDriftPct) < 0.05 ? 0 : areaDriftPct;
        if (phaseW >= 255) {
            const areaTxt = phaseW < 480
                ? `∬dθdp = ${classicalSim.currentArea.toFixed(3)} (ΔA ${cleanDrift >= 0 ? '+' : ''}${cleanDrift.toFixed(1)}%)`
                : `Liouville Phase Area  ∬ dθ dp = ${classicalSim.currentArea.toFixed(3)}  (ΔA ${cleanDrift >= 0 ? '+' : ''}${cleanDrift.toFixed(1)}%)`;
            drawLabel(areaTxt, phaseRight - 2, 19, accent(0.9), 'right', 9.5);
        }

        ctx.save();
        ctx.beginPath();
        ctx.rect(phaseLeft, phaseTop - 4, phaseRight - phaseLeft, phaseBottom - phaseTop + 10);
        ctx.clip();

        // Coordinate axes p = 0 and θ = 0, ±π
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(phaseLeft, pcy);
        ctx.lineTo(phaseRight, pcy);
        ctx.moveTo(pcx, phaseTop);
        ctx.lineTo(pcx, phaseBottom);
        ctx.stroke();

        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.16)';
        for (const sgn of [-1, 1]) {
            const sx = pcx + sgn * Math.PI * scaleX;
            ctx.beginPath();
            ctx.moveTo(sx, phaseTop);
            ctx.lineTo(sx, phaseBottom);
            ctx.stroke();
        }
        ctx.setLineDash([]);

        // Subtle Hamiltonian vector field arrows (∂H/∂p, −∂H/∂θ) = (p, −sin θ)
        const cols = 15;
        const rows = 7;
        for (let ci = 0; ci < cols; ci++) {
            const thG = -thetaSpan * 0.94 + (ci / (cols - 1)) * (thetaSpan * 1.88);
            for (let ri = 0; ri < rows; ri++) {
                const pG = -2.25 + (ri / (rows - 1)) * 4.5;
                if (Math.abs(pG) < 0.05 && Math.abs(Math.sin(thG)) < 0.08) continue;
                const vx = pG * scaleX;
                const vy = Math.sin(thG) * scaleY; // screen y inverted: -(-sin θ) = +sin θ
                const mag = Math.hypot(vx, vy) || 1;
                const len = Math.min(10, 4.5 + mag * 0.03);
                const gx = pcx + thG * scaleX;
                const gy = pcy - pG * scaleY;
                drawArrowVec(gx - (vx / mag) * len * 0.4, gy - (vy / mag) * len * 0.4, (vx / mag) * len, (vy / mag) * len, 'rgba(148, 163, 184, 0.18)', 1.0);
            }
        }

        // Background iso-energy contours + Glowing Gold Homoclinic Separatrix (E = 1.0)
        const bgLevels = [-0.7, -0.25, 0.35, 1.0, 1.45];
        bgLevels.forEach((lv) => {
            const isSep = Math.abs(lv - 1.0) < 0.01;
            ctx.strokeStyle = isSep ? 'rgba(250, 204, 21, 0.58)' : 'rgba(255, 255, 255, 0.09)';
            ctx.lineWidth = isSep ? 1.55 : 1.0;
            if (isSep) ctx.setLineDash([5, 4]);
            for (const sgn of [1, -1]) {
                ctx.beginPath();
                let started = false;
                for (let th = -thetaSpan; th <= thetaSpan; th += 0.035) {
                    const p2 = 2 * (lv + Math.cos(th));
                    if (p2 >= 0) {
                        const x = pcx + th * scaleX;
                        const y = pcy - sgn * Math.sqrt(p2) * scaleY;
                        if (!started) { ctx.moveTo(x, y); started = true; }
                        else ctx.lineTo(x, y);
                    } else {
                        started = false;
                    }
                }
                ctx.stroke();
            }
            if (isSep) ctx.setLineDash([]);
        });

        // Active energy contour H(θ, p) = activeE
        ctx.strokeStyle = accent(0.95);
        ctx.lineWidth = 2.25;
        for (const sgn of [1, -1]) {
            ctx.beginPath();
            let started = false;
            for (let th = -thetaSpan; th <= thetaSpan; th += 0.025) {
                const p2 = 2 * (activeE + Math.cos(th));
                if (p2 >= 0) {
                    const x = pcx + th * scaleX;
                    const y = pcy - sgn * Math.sqrt(p2) * scaleY;
                    if (!started) { ctx.moveTo(x, y); started = true; }
                    else ctx.lineTo(x, y);
                } else {
                    started = false;
                }
            }
            ctx.stroke();
        }

        // Render Co-Evolving Liouville Phase-Area Droplet across periodic 2π cylinder sheets
        if (classicalSim.droplet.length >= 3) {
            const meanTh = classicalSim.droplet.reduce((acc, pt) => acc + pt[0], 0) / classicalSim.droplet.length;
            const baseShift = -Math.round(meanTh / (Math.PI * 2)) * (Math.PI * 2);
            const dAlpha = Math.max(0, Math.min(1, classicalSim.dropletAlpha));

            for (const sheet of [-1, 0, 1]) {
                const offset = baseShift + sheet * Math.PI * 2;
                ctx.beginPath();
                for (let k = 0; k < classicalSim.droplet.length; k++) {
                    const px = pcx + (classicalSim.droplet[k][0] + offset) * scaleX;
                    const py = pcy - classicalSim.droplet[k][1] * scaleY;
                    if (k === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fillStyle = accent(0.22 * dAlpha);
                ctx.fill();
                ctx.strokeStyle = accent(0.88 * dAlpha);
                ctx.lineWidth = 1.45;
                ctx.stroke();
            }
        }

        // Fixed equilibrium markers: Elliptic Center (0,0) and Hyperbolic Saddles (±π, 0)
        ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
        ctx.beginPath();
        ctx.arc(pcx, pcy, 3.0, 0, Math.PI * 2);
        ctx.fill();

        for (const sgn of [-1, 1]) {
            const sx = pcx + sgn * Math.PI * scaleX;
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.moveTo(sx - 4.5, pcy - 4.5);
            ctx.lineTo(sx + 4.5, pcy + 4.5);
            ctx.moveTo(sx + 4.5, pcy - 4.5);
            ctx.lineTo(sx - 4.5, pcy + 4.5);
            ctx.stroke();
        }

        // Primary instantaneous state point (θ(t), p(t))
        const stateX = pcx + thetaNow * scaleX;
        const stateY = pcy - pNow * scaleY;
        ctx.fillStyle = accent(0.28);
        ctx.beginPath();
        ctx.arc(stateX, stateY, 9.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(stateX, stateY, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = accent(1);
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.restore();

        // Phase-space axis & landmark labels
        drawLabel('−π (Saddle)', pcx - Math.PI * scaleX, H - 8, 'rgba(250, 204, 21, 0.78)', 'center', 9.5);
        drawLabel('0 (Center)', pcx, H - 8, 'rgba(148, 163, 184, 0.72)', 'center', 9.5);
        drawLabel('+π (Saddle)', pcx + Math.PI * scaleX, H - 8, 'rgba(250, 204, 21, 0.78)', 'center', 9.5);
        drawLabel('Separatrix E = mgℓ', pcx + Math.PI * 0.52 * scaleX, pcy - 1.48 * scaleY - 5, 'rgba(250, 204, 21, 0.82)', 'center', 9.5);
        drawLabel('p_θ ↑', pcx + 6, phaseTop + 9, 'rgba(148, 163, 184, 0.72)', 'left', 9.5);
    }

    // --- 5. ELECTROMAGNETISM: Topological Gauss Flux, Equipotentials & Superposition Field ---
    const emSim = {
        p1: { u: 0.29, v: 0.52 },
        p2: { u: 0.72, v: 0.52 },
        gauss: { u: 0.34, v: 0.50 },
        dragTarget: null, // 'p1' | 'p2' | 'gauss' | null
        hoverTarget: null,
        dragOffsetX: 0,
        dragOffsetY: 0,
        fluxOut: 1.0,
        fluxIn: 0.0,
        fluxNet: 1.0,
        enc1: true,
        enc2: false,
    };

    function getEmLayout() {
        const splitFrac = W < 620 ? 0.56 : (W < 920 ? 0.63 : 0.705);
        const splitX = Math.round(Math.max(W * 0.52, Math.min(980, W * splitFrac)));
        const pad = W < 540 ? 8 : 10;
        const fieldLeft = pad;
        const fieldRight = splitX - pad;
        const fieldW = Math.max(140, fieldRight - fieldLeft);
        const gaussR = Math.max(38, Math.min(72, Math.min(fieldW * 0.115, H * 0.245)));

        const p1x = fieldLeft + emSim.p1.u * fieldW;
        const p1y = emSim.p1.v * H;
        const p2x = fieldLeft + emSim.p2.u * fieldW;
        const p2y = emSim.p2.v * H;
        const gx = fieldLeft + emSim.gauss.u * fieldW;
        const gy = emSim.gauss.v * H;

        const plotLeft = splitX + (W < 540 ? 12 : 18);
        const plotRight = W - (W < 540 ? 10 : 16);
        const plotTop = 34;
        const plotBottom = H - 56;
        const plotMidY = (plotTop + plotBottom) * 0.5;

        return {
            splitX, fieldLeft, fieldRight, fieldW, gaussR,
            p1x, p1y, p2x, p2y, gx, gy,
            plotLeft, plotRight, plotTop, plotBottom, plotMidY,
        };
    }

    function evalPlanarEmField(x, y, p1x, p1y, p2x, p2y, q2, eps2 = 9.0) {
        const dx1 = x - p1x;
        const dy1 = y - p1y;
        const r1Sq = dx1 * dx1 + dy1 * dy1 + eps2;
        let ex = dx1 / r1Sq;
        let ey = dy1 / r1Sq;
        if (Math.abs(q2) > 1e-4) {
            const dx2 = x - p2x;
            const dy2 = y - p2y;
            const r2Sq = dx2 * dx2 + dy2 * dy2 + eps2;
            ex += q2 * (dx2 / r2Sq);
            ey += q2 * (dy2 / r2Sq);
        }
        return [ex, ey];
    }

    function evalPlanarPotential(x, y, p1x, p1y, p2x, p2y, q2, refScale) {
        const r1 = Math.hypot(x - p1x, y - p1y) + 4.0;
        let pot = -Math.log(r1 / refScale);
        if (Math.abs(q2) > 1e-4) {
            const r2 = Math.hypot(x - p2x, y - p2y) + 4.0;
            pot -= q2 * Math.log(r2 / refScale);
        }
        return pot;
    }

    function traceEmStreamline(startX, startY, dirSign, lay, q2, stopTarget) {
        const pts = [[startX, startY]];
        let x = startX;
        let y = startY;
        const stepLen = 6.5;
        const maxSteps = 135;

        for (let s = 0; s < maxSteps; s++) {
            const [ex1, ey1] = evalPlanarEmField(x, y, lay.p1x, lay.p1y, lay.p2x, lay.p2y, q2, 16.0);
            const m1 = Math.hypot(ex1, ey1);
            if (m1 < 1e-5) break;
            const mx = x + dirSign * (ex1 / m1) * (stepLen * 0.5);
            const my = y + dirSign * (ey1 / m1) * (stepLen * 0.5);

            const [ex2, ey2] = evalPlanarEmField(mx, my, lay.p1x, lay.p1y, lay.p2x, lay.p2y, q2, 16.0);
            const m2 = Math.hypot(ex2, ey2);
            if (m2 < 1e-5) break;

            x += dirSign * (ex2 / m2) * stepLen;
            y += dirSign * (ey2 / m2) * stepLen;
            pts.push([x, y]);

            if (stopTarget === 'p2' && Math.hypot(x - lay.p2x, y - lay.p2y) < 12.5) {
                pts.push([lay.p2x, lay.p2y]);
                break;
            }
            if (stopTarget === 'p1' && Math.hypot(x - lay.p1x, y - lay.p1y) < 13.5) {
                return null; // Already covered by forward rays from +q1
            }
            if (x < lay.fieldLeft - 14 || x > lay.fieldRight + 14 || y < -14 || y > H + 14) {
                break;
            }
        }
        return pts;
    }

    function drawStreamlineWithPulses(pts, forwardFlow, t, lineAlpha, pulseColor) {
        if (!pts || pts.length < 2) return;
        ctx.beginPath();
        ctx.strokeStyle = accent(lineAlpha);
        ctx.lineWidth = 1.25;
        for (let i = 0; i < pts.length; i++) {
            if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
            else ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.stroke();

        // Stream glowing directional flux quanta smoothly along the traced field line
        const spacing = 11;
        const phase = ((t * 8.5) % spacing + spacing) % spacing;
        const startPos = forwardFlow ? phase : (spacing - phase) % spacing;
        for (let pos = startPos; pos < pts.length - 1; pos += spacing) {
            const baseIdx = Math.floor(pos);
            const frac = pos - baseIdx;
            const px = pts[baseIdx][0] + (pts[baseIdx + 1][0] - pts[baseIdx][0]) * frac;
            const py = pts[baseIdx][1] + (pts[baseIdx + 1][1] - pts[baseIdx][1]) * frac;
            ctx.fillStyle = pulseColor;
            ctx.beginPath();
            ctx.arc(px, py, 1.9, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawEquipotentialContours(lay, q2) {
        const nx = 44;
        const ny = 22;
        const x0 = lay.fieldLeft;
        const y0 = 6;
        const wSpan = lay.fieldRight - lay.fieldLeft;
        const hSpan = H - 12;
        const dx = wSpan / nx;
        const dy = hSpan / ny;
        const refScale = Math.max(55, 0.5 * Math.hypot(lay.p2x - lay.p1x, lay.p2y - lay.p1y));

        const grid = new Float32Array((nx + 1) * (ny + 1));
        for (let j = 0; j <= ny; j++) {
            const py = y0 + j * dy;
            for (let i = 0; i <= nx; i++) {
                const px = x0 + i * dx;
                grid[j * (nx + 1) + i] = evalPlanarPotential(px, py, lay.p1x, lay.p1y, lay.p2x, lay.p2y, q2, refScale);
            }
        }

        const levels = q2 < -0.04
            ? [-1.65, -1.0, -0.48, 0.0, 0.48, 1.0, 1.65]
            : [-0.75, -0.25, 0.25, 0.75, 1.3, 1.95];

        const interp = (a, b, va, vb, lv) => {
            const denom = vb - va;
            if (Math.abs(denom) < 1e-6) return a + 0.5 * (b - a);
            return a + ((lv - va) / denom) * (b - a);
        };

        levels.forEach((lv) => {
            const isZero = Math.abs(lv) < 1e-4 && q2 < -0.04;
            ctx.save();
            if (isZero) {
                ctx.setLineDash([4, 4]);
                ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
                ctx.lineWidth = 1.15;
            } else {
                ctx.strokeStyle = lv > 0 ? 'rgba(248, 113, 113, 0.13)' : 'rgba(56, 189, 248, 0.13)';
                ctx.lineWidth = 1.0;
            }
            ctx.beginPath();

            for (let j = 0; j < ny; j++) {
                const yT = y0 + j * dy;
                const yB = yT + dy;
                for (let i = 0; i < nx; i++) {
                    const xL = x0 + i * dx;
                    const xR = xL + dx;
                    const vTL = grid[j * (nx + 1) + i];
                    const vTR = grid[j * (nx + 1) + i + 1];
                    const vBR = grid[(j + 1) * (nx + 1) + i + 1];
                    const vBL = grid[(j + 1) * (nx + 1) + i];

                    // Skip cells directly over singular charge cores
                    if (Math.max(Math.abs(vTL), Math.abs(vTR), Math.abs(vBR), Math.abs(vBL)) > 3.6) continue;

                    const mask = (vTL >= lv ? 8 : 0) | (vTR >= lv ? 4 : 0) | (vBR >= lv ? 2 : 0) | (vBL >= lv ? 1 : 0);
                    if (mask === 0 || mask === 15) continue;

                    const topX = interp(xL, xR, vTL, vTR, lv);
                    const rightY = interp(yT, yB, vTR, vBR, lv);
                    const botX = interp(xL, xR, vBL, vBR, lv);
                    const leftY = interp(yT, yB, vTL, vBL, lv);

                    const seg = (ax, ay, bx, by) => { ctx.moveTo(ax, ay); ctx.lineTo(bx, by); };
                    switch (mask) {
                        case 1: case 14: seg(xL, leftY, botX, yB); break;
                        case 2: case 13: seg(botX, yB, xR, rightY); break;
                        case 3: case 12: seg(xL, leftY, xR, rightY); break;
                        case 4: case 11: seg(topX, yT, xR, rightY); break;
                        case 5: seg(xL, leftY, topX, yT); seg(botX, yB, xR, rightY); break;
                        case 6: case 9: seg(topX, yT, botX, yB); break;
                        case 7: case 8: seg(xL, leftY, topX, yT); break;
                        case 10: seg(xL, leftY, botX, yB); seg(topX, yT, xR, rightY); break;
                    }
                }
            }
            ctx.stroke();
            ctx.restore();
        });
    }

    function computeEmGaussProfile(lay, q2) {
        const N = 360;
        const dPhi = (Math.PI * 2) / N;
        const samples = new Float32Array(N);
        let fluxOut = 0;
        let fluxIn = 0;

        for (let k = 0; k < N; k++) {
            const phi = (k + 0.5) * dPhi;
            const nx = Math.cos(phi);
            const ny = Math.sin(phi);
            const sx = lay.gx + nx * lay.gaussR;
            const sy = lay.gy + ny * lay.gaussR;
            // Micro-softened Coulomb kernel (eps² = 1e-3) eliminates finite-radius Lorentzian flux leakage near ∂Ω
            const [ex, ey] = evalPlanarEmField(sx, sy, lay.p1x, lay.p1y, lay.p2x, lay.p2y, q2, 1e-3);
            const fVal = (lay.gaussR / (Math.PI * 2)) * (ex * nx + ey * ny);
            samples[k] = fVal;
            if (fVal >= 0) fluxOut += fVal * dPhi;
            else fluxIn += fVal * dPhi;
        }

        const enc1 = Math.hypot(lay.p1x - lay.gx, lay.p1y - lay.gy) < lay.gaussR;
        const enc2 = Math.abs(q2) > 0.02 && Math.hypot(lay.p2x - lay.gx, lay.p2y - lay.gy) < lay.gaussR;
        const exactNet = (enc1 ? 1.0 : 0.0) + (enc2 ? q2 : 0.0);

        // Reconcile narrow near-boundary Poisson spike quadrature residual so topological step invariance holds identically
        // without injecting spurious inward flux when discrete midpoint sampling overshoots an enclosed positive charge (or vice versa)
        let resid = exactNet - (fluxOut + fluxIn);
        if (resid < 0) {
            const cutOut = Math.min(Math.max(0, fluxOut - Math.max(0, exactNet)), -resid);
            fluxOut -= cutOut;
            resid += cutOut;
            if (resid < 0) fluxIn = Math.min(0, fluxIn + resid);
        } else if (resid > 0) {
            const cutIn = Math.min(Math.max(0, Math.min(0, exactNet) - fluxIn), resid);
            fluxIn += cutIn;
            resid -= cutIn;
            if (resid > 0) fluxOut = Math.max(0, fluxOut + resid);
        }

        emSim.fluxOut = fluxOut;
        emSim.fluxIn = fluxIn;
        emSim.fluxNet = exactNet;
        emSim.enc1 = enc1;
        emSim.enc2 = enc2;
        return samples;
    }

    function renderElectromagnetism(qRatio, t) {
        const lay = getEmLayout();

        // Divider between Left/Center Field Arena and Right Boundary Flux Unwrap Lens
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.splitX, 14);
        ctx.lineTo(lay.splitX, H - 14);
        ctx.stroke();

        // =====================================================================
        // LEFT / CENTER LENS: SUPERPOSITION FIELD, EQUIPOTENTIALS & GAUSS LOOP
        // =====================================================================
        ctx.save();
        ctx.beginPath();
        ctx.rect(lay.fieldLeft, 4, lay.fieldRight - lay.fieldLeft, H - 8);
        ctx.clip();

        // 1. Orthogonal marching-squares equipotential contours V(r) = const
        drawEquipotentialContours(lay, qRatio);

        // 2. Electric field streamlines + animated flux quanta
        const nRays = 18;
        const stopAtP2 = qRatio < -0.05 ? 'p2' : null;
        for (let i = 0; i < nRays; i++) {
            const ang = (i / nRays) * Math.PI * 2 + 0.09;
            const sx = lay.p1x + Math.cos(ang) * 13;
            const sy = lay.p1y + Math.sin(ang) * 13;
            const pts = traceEmStreamline(sx, sy, +1, lay, qRatio, stopAtP2);
            drawStreamlineWithPulses(pts, true, t, i % 2 === 0 ? 0.54 : 0.32, 'rgba(253, 224, 71, 0.88)');
        }

        if (qRatio > 0.05) {
            const subRays = Math.max(6, Math.round(nRays * qRatio));
            for (let i = 0; i < subRays; i++) {
                const ang = (i / subRays) * Math.PI * 2 + 0.17;
                const sx = lay.p2x + Math.cos(ang) * 12;
                const sy = lay.p2y + Math.sin(ang) * 12;
                const pts = traceEmStreamline(sx, sy, +1, lay, qRatio, null);
                drawStreamlineWithPulses(pts, true, t, 0.42, 'rgba(253, 224, 71, 0.82)');
            }

            // Analytical E = 0 hyperbolic stagnation saddle marker between repulsive charges
            const alpha = 1 / (1 + qRatio);
            const sadX = lay.p1x + alpha * (lay.p2x - lay.p1x);
            const sadY = lay.p1y + alpha * (lay.p2y - lay.p1y);
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.65;
            ctx.beginPath();
            ctx.moveTo(sadX - 4.5, sadY - 4.5);
            ctx.lineTo(sadX + 4.5, sadY + 4.5);
            ctx.moveTo(sadX + 4.5, sadY - 4.5);
            ctx.lineTo(sadX - 4.5, sadY + 4.5);
            ctx.stroke();
            drawLabel('E = 0 Saddle', sadX, sadY - 9, 'rgba(250, 204, 21, 0.88)', 'center', 9.2);
        } else if (qRatio < -0.08) {
            // Far-field incoming rays terminating on −q₂ from outside the finite vertical strip
            const inRays = Math.max(6, Math.round(nRays * Math.abs(qRatio)));
            for (let i = 0; i < inRays; i++) {
                const ang = (i / inRays) * Math.PI * 2 + 0.14;
                const sx = lay.p2x + Math.cos(ang) * 12;
                const sy = lay.p2y + Math.sin(ang) * 12;
                const backPts = traceEmStreamline(sx, sy, -1, lay, qRatio, 'p1');
                if (backPts && backPts.length > 3) {
                    backPts.reverse();
                    drawStreamlineWithPulses(backPts, true, t, 0.34, 'rgba(125, 211, 252, 0.85)');
                }
            }
        }

        // 3. Topological Closed Gaussian Surface ∂Ω + 36 Normal Projection Bristles (E · n̂)
        const samples = computeEmGaussProfile(lay, qRatio);
        const netAbs = Math.abs(emSim.fluxNet);
        const ringColor = netAbs < 0.04
            ? 'rgba(226, 232, 240, 0.72)'
            : (emSim.fluxNet > 0 ? 'rgba(250, 204, 21, 0.9)' : 'rgba(56, 189, 248, 0.9)');

        // Subtle interior Gaussian fill
        ctx.fillStyle = netAbs < 0.04
            ? 'rgba(148, 163, 184, 0.045)'
            : (emSim.fluxNet > 0 ? 'rgba(250, 204, 21, 0.06)' : 'rgba(56, 189, 248, 0.065)');
        ctx.beginPath();
        ctx.arc(lay.gx, lay.gy, lay.gaussR, 0, Math.PI * 2);
        ctx.fill();

        if (emSim.hoverTarget === 'gauss' || emSim.dragTarget === 'gauss') {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
            ctx.lineWidth = 5.0;
            ctx.beginPath();
            ctx.arc(lay.gx, lay.gy, lay.gaussR, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.arc(lay.gx, lay.gy, lay.gaussR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 36 normal flux bristles around ∂Ω: outward warm gold (E·n̂ > 0), inward cool cyan (E·n̂ < 0)
        const bristleStep = Math.max(1, Math.round(samples.length / 36));
        for (let k = 0; k < samples.length; k += bristleStep) {
            const fVal = samples[k];
            if (Math.abs(fVal) < 0.012) continue;
            const phi = ((k + 0.5) / samples.length) * Math.PI * 2;
            const nx = Math.cos(phi);
            const ny = Math.sin(phi);
            const bx = lay.gx + nx * lay.gaussR;
            const by = lay.gy + ny * lay.gaussR;
            // Smooth logarithmic visual scaling so near-boundary spikes stay clean & readable
            const visMag = Math.min(26, 7.5 * Math.log1p(Math.abs(fVal) * 4.2));
            const sgn = fVal >= 0 ? 1 : -1;
            const col = sgn > 0 ? 'rgba(251, 191, 36, 0.9)' : 'rgba(56, 189, 248, 0.9)';
            drawArrowVec(bx, by, nx * sgn * visMag, ny * sgn * visMag, col, 1.45);
        }

        // Gaussian surface badge
        const fluxTag = (emSim.fluxNet >= 0 ? '+' : '−') + Math.abs(emSim.fluxNet).toFixed(2);
        const labelY = lay.gy - lay.gaussR - 11 > 24 ? lay.gy - lay.gaussR - 10 : lay.gy + lay.gaussR + 17;
        drawLabel(`∂Ω  ∮E·dA = ${Math.abs(emSim.fluxNet) < 0.005 ? '0.00' : fluxTag} q₁/ε₀`, lay.gx, labelY, ringColor, 'center', 10);

        // 4. Draggable Charge Handles (+q₁ and q₂)
        if (emSim.hoverTarget === 'p1' || emSim.dragTarget === 'p1') {
            ctx.strokeStyle = 'rgba(248, 113, 113, 0.65)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(lay.p1x, lay.p1y, 16.5, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.fillStyle = '#f87171';
        ctx.beginPath();
        ctx.arc(lay.p1x, lay.p1y, 11.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        drawLabel('+q₁', lay.p1x, lay.p1y + 3.5, '#020617', 'center', 9.8);

        const q2Abs = Math.abs(qRatio);
        if (q2Abs > 0.02) {
            const r2Vis = 7.5 + q2Abs * 4.0;
            if (emSim.hoverTarget === 'p2' || emSim.dragTarget === 'p2') {
                ctx.strokeStyle = qRatio < 0 ? 'rgba(56, 189, 248, 0.7)' : 'rgba(248, 113, 113, 0.7)';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.arc(lay.p2x, lay.p2y, r2Vis + 5, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.fillStyle = qRatio < 0 ? '#38bdf8' : '#f87171';
            ctx.beginPath();
            ctx.arc(lay.p2x, lay.p2y, r2Vis, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.3;
            ctx.stroke();
            drawLabel(qRatio < 0 ? '−q₂' : '+q₂', lay.p2x, lay.p2y + 3.3, '#020617', 'center', 9.2);
        }

        ctx.restore();

        const leftHdr = lay.fieldW < 285
            ? 'FIELD E(r) & GAUSS LOOP ∂Ω'
            : 'SUPERPOSITION FIELD  E(r)  &  GAUSSIAN SURFACE  ∂Ω';
        drawLabel(leftHdr, lay.fieldLeft + 6, 19, 'rgba(148, 163, 184, 0.78)', 'left', 9.5);

        // =====================================================================
        // RIGHT LENS: UNWRAPPED BOUNDARY FLUX INTEGRAND (E · n̂)(φ) & CANCELLATION
        // =====================================================================
        const pW = Math.max(84, lay.plotRight - lay.plotLeft);
        const rightHdr = pW < 220
            ? 'BOUNDARY FLUX (E·n̂)(φ)'
            : 'UNWRAPPED BOUNDARY FLUX  (E·n̂)(φ)';
        drawLabel(rightHdr, lay.plotLeft, 19, 'rgba(148, 163, 184, 0.78)', 'left', 9.5);

        const halfH = (lay.plotBottom - lay.plotTop) * 0.5;

        // Soft dynamic vertical scale with smooth saturation so spikes never clip ugly
        let peakAbs = 0.45;
        for (let k = 0; k < samples.length; k++) {
            if (Math.abs(samples[k]) > peakAbs) peakAbs = Math.abs(samples[k]);
        }
        const scaleCap = Math.min(2.6, Math.max(0.55, peakAbs * 1.12));
        const yOfFlux = (f) => {
            const compressed = scaleCap * Math.tanh(f / scaleCap);
            return lay.plotMidY - (compressed / scaleCap) * (halfH - 6);
        };

        // Zero-flux baseline
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.plotLeft, lay.plotMidY);
        ctx.lineTo(lay.plotRight, lay.plotMidY);
        ctx.stroke();

        // Outward positive flux area (Gold)
        ctx.beginPath();
        ctx.moveTo(lay.plotLeft, lay.plotMidY);
        for (let k = 0; k < samples.length; k++) {
            const x = lay.plotLeft + (k / (samples.length - 1)) * pW;
            const y = yOfFlux(Math.max(0, samples[k]));
            ctx.lineTo(x, y);
        }
        ctx.lineTo(lay.plotRight, lay.plotMidY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
        ctx.fill();

        // Inward negative flux area (Cyan)
        ctx.beginPath();
        ctx.moveTo(lay.plotLeft, lay.plotMidY);
        for (let k = 0; k < samples.length; k++) {
            const x = lay.plotLeft + (k / (samples.length - 1)) * pW;
            const y = yOfFlux(Math.min(0, samples[k]));
            ctx.lineTo(x, y);
        }
        ctx.lineTo(lay.plotRight, lay.plotMidY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
        ctx.fill();

        // Integrand curve stroke
        ctx.beginPath();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.75;
        for (let k = 0; k < samples.length; k++) {
            const x = lay.plotLeft + (k / (samples.length - 1)) * pW;
            const y = yOfFlux(samples[k]);
            if (k === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();

        drawLabel('0', lay.plotLeft, lay.plotBottom + 12, '#64748b', 'left', 9.0);
        drawLabel('π', lay.plotLeft + pW * 0.5, lay.plotBottom + 12, '#64748b', 'center', 9.0);
        drawLabel('2π (Loop Angle φ)', lay.plotRight, lay.plotBottom + 12, '#64748b', 'right', 9.0);

        // Bottom Cancellation Summary Strip inside Right Lens
        const sumY = H - 15;
        const netDisp = Math.abs(emSim.fluxNet) < 0.005
            ? '0.00'
            : ((emSim.fluxNet >= 0 ? '+' : '−') + Math.abs(emSim.fluxNet).toFixed(2));
        if (pW >= 245) {
            drawLabel(`Φ_out +${emSim.fluxOut.toFixed(2)}`, lay.plotLeft, sumY, '#fbbf24', 'left', 9.4);
            drawLabel(`Φ_in −${Math.abs(emSim.fluxIn).toFixed(2)}`, lay.plotLeft + pW * 0.41, sumY, '#38bdf8', 'center', 9.4);
            drawLabel(`Net = ${netDisp} q₁/ε₀`, lay.plotRight, sumY, ringColor, 'right', 9.8);
        } else {
            drawLabel(`+${emSim.fluxOut.toFixed(1)} / −${Math.abs(emSim.fluxIn).toFixed(1)}`, lay.plotLeft, sumY, '#94a3b8', 'left', 8.8);
            drawLabel(`Net ${netDisp}`, lay.plotRight, sumY, ringColor, 'right', 9.2);
        }
    }

    // --- 6. THERMODYNAMICS & STAT. MECH.: 3D Hard-Sphere Chamber, Adiabatic Piston, de Broglie & BEC ---
    const THERMO_N = 136;
    const THERMO_BINS = 36;
    const THERMO_U_MAX = 3.50;   // u = 1.0 corresponds to v_p(300 K) = 422 m/s
    const THERMO_REF_VOL = 0.76;
    const THERMO_TAU_ZPE = 0.0042; // Irreducible Heisenberg zero-point ground-state width (~1.26 K scale)
    const thermoSim = {
        initialized: false,
        lastW: 0,
        lastT: 300,
        lastCondCount: 0,
        volFrac: THERMO_REF_VOL, // [0.34, 1.00]
        mols: [],
        flashes: [],
        histSmooth: new Float32Array(THERMO_BINS),
        fAxisSmooth: 1.72,
        klDiv: 0,
        pulseBannerTimer: 0,
        dragMode: null, // 'piston' | null
        hoverPiston: false,
        dragOffX: 0,
    };

    function getThermoLayout() {
        const splitX = Math.round(Math.max(W * 0.42, Math.min(595, W * 0.435)));
        const pad = W < 540 ? 12 : 18;
        const boxLeft = pad;
        const maxBoxRight = splitX - (W < 540 ? 16 : 24);
        const maxSpan = Math.max(96, maxBoxRight - boxLeft);
        const pistonX = boxLeft + thermoSim.volFrac * maxSpan;
        const boxTop = 30;
        const boxBottom = H - 38;
        const boxH = Math.max(110, boxBottom - boxTop);

        const gx0 = splitX + (W < 540 ? 14 : 24);
        const gx1 = W - pad;
        const gyTop = 32;
        const gy0 = H - 40;

        return {
            splitX, boxLeft, maxBoxRight, maxSpan, pistonX,
            boxTop, boxBottom, boxH,
            gx0, gx1, gyTop, gy0,
        };
    }

    function thermoCriticalTempK(volFrac) {
        // Einstein BEC critical temperature T_c ∝ n^{2/3} ∝ V^{-2/3} (12 K at reference volume V₀)
        const relVol = Math.max(0.25, volFrac / THERMO_REF_VOL);
        return 12.0 * Math.pow(relVol, -2 / 3);
    }

    function thermoCondensateFraction(T, volFrac) {
        const Tc = thermoCriticalTempK(volFrac);
        if (T >= Tc) return 0;
        return Math.max(0, Math.min(0.992, 1 - Math.pow(Math.max(0, T) / Tc, 1.5)));
    }

    function thermoThirdLawEntropy(T, volFrac) {
        // Exact Bose / Sackur–Tetrode entropy S / Nk_B as a pure function of the adiabatic invariant T / T_c(V) ∝ T·V^{2/3}:
        // C⁰-continuous at T_c(V), S → 0 as T → 0 (Nernst Third Law), and ΔS ≡ 0 under reversible adiabatic piston work!
        const Tc = thermoCriticalTempK(volFrac);
        if (T <= Tc) {
            return 1.28 * Math.pow(Math.max(0, T) / Tc, 1.5);
        }
        const sAtTc = 1.28;
        return sAtTc + 1.5 * Math.log(T / Tc);
    }

    function gaussianPair() {
        let u1 = Math.random();
        if (u1 < 1e-7) u1 = 1e-7;
        const u2 = Math.random();
        const mag = Math.sqrt(-2.0 * Math.log(u1));
        return [mag * Math.cos(2 * Math.PI * u2), mag * Math.sin(2 * Math.PI * u2)];
    }

    function exactNormalizedMbDensity(u, tau) {
        if (u <= 0 || tau <= 1e-6) return 0;
        return (4 / (Math.sqrt(Math.PI) * Math.pow(tau, 1.5))) * (u * u) * Math.exp(-(u * u) / tau);
    }

    function exactBimodalDensity(u, T, volFrac) {
        const f0 = thermoCondensateFraction(T, volFrac);
        const tauTh = Math.max(THERMO_TAU_ZPE, T / 300);
        const mbTh = exactNormalizedMbDensity(u, tauTh);
        if (f0 <= 1e-4) return mbTh;
        const mbCond = exactNormalizedMbDensity(u, THERMO_TAU_ZPE);
        return (1 - f0) * mbTh + f0 * mbCond;
    }

    function moleculeColorForSpeed(u, isCondensed = false) {
        if (isCondensed) return '#a78bfa';    // Coherent ground-state matter-wave violet-cyan
        if (u < 0.35) return '#60a5fa';       // Ultracold sapphire
        if (u < 0.78) return '#38bdf8';       // Cold sky blue
        if (u < 1.35) return '#2dd4bf';       // Room-thermal teal
        if (u < 1.98) return '#fbbf24';       // Energetic warm gold
        return '#fb923c';                     // High-energy Boltzmann tail coral-amber
    }

    function computeRawThermoHistogram(outBins) {
        outBins.fill(0);
        const du = THERMO_U_MAX / THERMO_BINS;
        const n = thermoSim.mols.length || 1;
        for (let i = 0; i < thermoSim.mols.length; i++) {
            const m = thermoSim.mols[i];
            const u = Math.hypot(m.ux, m.uy, m.uz);
            if (u >= THERMO_U_MAX) continue; // High-energy tail beyond plot window (no artificial bin-35 pile-up)
            const idx = Math.floor(u / du);
            outBins[idx] += 1 / (n * du);
        }
    }

    function computeThermoAxisCeiling(T) {
        const du = THERMO_U_MAX / THERMO_BINS;
        let peakCurve = 1.4;
        for (let b = 0; b < THERMO_BINS; b++) {
            const uMid = (b + 0.5) * du;
            const fEq = exactBimodalDensity(uMid, T, thermoSim.volFrac);
            if (fEq > peakCurve) peakCurve = fEq;
            if (thermoSim.histSmooth[b] > peakCurve) peakCurve = thermoSim.histSmooth[b];
        }
        return Math.max(1.72, Math.min(13.5, peakCurve * 1.14));
    }

    function rescaleThermoTemperature(newT) {
        if (!thermoSim.mols.length) return;
        const clampedT = Math.max(0.5, Math.min(1200, newT));
        const f0 = thermoCondensateFraction(clampedT, thermoSim.volFrac);
        const nCond = Math.round(f0 * thermoSim.mols.length);
        const tauTh = Math.max(THERMO_TAU_ZPE, clampedT / 300);
        const sigmaCond = Math.sqrt(0.5 * THERMO_TAU_ZPE);
        const sigmaTh = Math.sqrt(0.5 * tauTh);

        // First re-seed any molecules freshly released from the BEC condensate (prevCondCount -> nCond)
        const prevCond = Math.min(thermoSim.mols.length, Math.max(nCond, thermoSim.lastCondCount || 0));
        for (let i = nCond; i < prevCond; i++) {
            const m = thermoSim.mols[i];
            const [g1, g2] = gaussianPair();
            const [g3] = gaussianPair();
            m.ux = g1 * sigmaTh;
            m.uy = g2 * sigmaTh;
            m.uz = g3 * sigmaTh;
        }

        // Rescale thermal fraction while relaxing condensed fraction into ground-state zero-point packet
        let sumThU2 = 0;
        const nTh = thermoSim.mols.length - nCond;
        for (let i = nCond; i < thermoSim.mols.length; i++) {
            const m = thermoSim.mols[i];
            sumThU2 += m.ux * m.ux + m.uy * m.uy + m.uz * m.uz;
        }
        const curTauTh = nTh > 0 ? (2 / (3 * nTh)) * sumThU2 : 0;

        for (let i = 0; i < thermoSim.mols.length; i++) {
            const m = thermoSim.mols[i];
            if (i < nCond) {
                const [g1, g2] = gaussianPair();
                const [g3] = gaussianPair();
                m.ux = g1 * sigmaCond;
                m.uy = g2 * sigmaCond;
                m.uz = g3 * sigmaCond;
            } else if (curTauTh > 1e-6) {
                const scale = Math.sqrt(tauTh / curTauTh);
                m.ux *= scale;
                m.uy *= scale;
                m.uz *= scale;
            } else {
                const [g1, g2] = gaussianPair();
                const [g3] = gaussianPair();
                m.ux = g1 * sigmaTh;
                m.uy = g2 * sigmaTh;
                m.uz = g3 * sigmaTh;
            }
        }
        thermoSim.lastCondCount = nCond;
        thermoSim.lastT = clampedT;
        computeRawThermoHistogram(thermoSim.histSmooth);
        if (prefersReduced) {
            thermoSim.fAxisSmooth = computeThermoAxisCeiling(clampedT);
        }
    }

    function triggerMonoEnergeticPulse(T) {
        if (!thermoSim.mols.length) return;
        const tau = Math.max(THERMO_TAU_ZPE * 1.4, Math.max(0.5, Math.min(1200, T)) / 300);
        const uRms = Math.sqrt(1.5 * tau);
        for (let i = 0; i < thermoSim.mols.length; i++) {
            const cosTh = 2 * Math.random() - 1;
            const sinTh = Math.sqrt(Math.max(0, 1 - cosTh * cosTh));
            const phi = Math.random() * Math.PI * 2;
            thermoSim.mols[i].ux = uRms * sinTh * Math.cos(phi);
            thermoSim.mols[i].uy = uRms * sinTh * Math.sin(phi);
            thermoSim.mols[i].uz = uRms * cosTh;
        }
        thermoSim.lastCondCount = 0;
        computeRawThermoHistogram(thermoSim.histSmooth);
        thermoSim.pulseBannerTimer = 2.8;
    }

    function initThermoSim(T) {
        const lay = getThermoLayout();
        const tau = Math.max(THERMO_TAU_ZPE, Math.max(0.5, Math.min(1200, T)) / 300);
        const sigma = Math.sqrt(0.5 * tau);
        const pad = 6;
        const spanX = Math.max(40, lay.pistonX - lay.boxLeft - pad * 2);
        const spanY = Math.max(40, lay.boxH - pad * 2);

        thermoSim.mols = [];
        for (let i = 0; i < THERMO_N; i++) {
            const [g1, g2] = gaussianPair();
            const [g3] = gaussianPair();
            thermoSim.mols.push({
                x: lay.boxLeft + pad + ((i * 73 + 19) % 997) / 997 * spanX,
                y: lay.boxTop + pad + ((i * 137 + 43) % 991) / 991 * spanY,
                ux: g1 * sigma,
                uy: g2 * sigma,
                uz: g3 * sigma,
                phase: (i * 2.39996) % (Math.PI * 2),
            });
        }
        thermoSim.lastCondCount = 0;
        rescaleThermoTemperature(T);
        computeRawThermoHistogram(thermoSim.histSmooth);
        thermoSim.fAxisSmooth = computeThermoAxisCeiling(T);
        thermoSim.flashes = [];
        thermoSim.initialized = true;
        thermoSim.lastW = W;
    }

    function stepThermoPhysics(dt, T, lay, tSec) {
        if (dt <= 0) {
            if (Math.abs(T - thermoSim.lastT) > 0.05) {
                rescaleThermoTemperature(T);
            }
            return;
        }
        const rMol = 3.1;
        const dCol = 7.4;
        const dCol2 = dCol * dCol;
        const pxSpeedScale = 112;
        const subSteps = 2;
        const h = dt / subSteps;
        const minX = lay.boxLeft + rMol + 1;
        const maxX = lay.pistonX - rMol - 3;
        const minY = lay.boxTop + rMol + 1;
        const maxY = lay.boxBottom - rMol - 1;
        const trapCx = (lay.boxLeft + lay.pistonX) * 0.5;
        const trapCy = (lay.boxTop + lay.boxBottom) * 0.5;

        const f0 = thermoSim.pulseBannerTimer > 1.2 ? 0 : thermoCondensateFraction(T, thermoSim.volFrac);
        const nCond = Math.round(f0 * thermoSim.mols.length);
        const sigmaCond = Math.sqrt(0.5 * THERMO_TAU_ZPE);
        const tauTh = Math.max(THERMO_TAU_ZPE, Math.max(0.5, Math.min(1200, T)) / 300);
        const sigmaTh = Math.sqrt(0.5 * tauTh);

        // Re-thermalize molecules evaporating out of the BEC core as smoothVal rises across T_c
        if (nCond < thermoSim.lastCondCount) {
            const endIdx = Math.min(thermoSim.mols.length, thermoSim.lastCondCount);
            for (let i = nCond; i < endIdx; i++) {
                const m = thermoSim.mols[i];
                const [g1, g2] = gaussianPair();
                const [g3] = gaussianPair();
                m.ux = g1 * sigmaTh;
                m.uy = g2 * sigmaTh;
                m.uz = g3 * sigmaTh;
            }
        }
        thermoSim.lastCondCount = nCond;

        // Keep thermal kinetic energy locked to live temperature T during smoothVal sweeps (never touches H-theorem pulses)
        if (thermoSim.pulseBannerTimer <= 0 && nCond < thermoSim.mols.length) {
            let sumThU2 = 0;
            const nTh = thermoSim.mols.length - nCond;
            for (let i = nCond; i < thermoSim.mols.length; i++) {
                const m = thermoSim.mols[i];
                sumThU2 += m.ux * m.ux + m.uy * m.uy + m.uz * m.uz;
            }
            const curTauTh = (2 / (3 * nTh)) * sumThU2;
            if (curTauTh > 1e-6 && Math.abs(curTauTh - tauTh) > tauTh * 0.03) {
                const scale = Math.sqrt(tauTh / curTauTh);
                for (let i = nCond; i < thermoSim.mols.length; i++) {
                    const m = thermoSim.mols[i];
                    m.ux *= scale;
                    m.uy *= scale;
                    m.uz *= scale;
                }
            }
        }
        thermoSim.lastT = T;

        for (let s = 0; s < subSteps; s++) {
            // 1. Coherent BEC ground-state zero-point wavepacket (indices 0 .. nCond - 1) + free thermal flight
            for (let i = 0; i < thermoSim.mols.length; i++) {
                const m = thermoSim.mols[i];
                if (i < nCond) {
                    // Gently draw condensed atoms into the coherent ground-state wavefunction core with Heisenberg zero-point breathing
                    const breath = 1 + 0.08 * Math.sin(tSec * 2.6);
                    const ringFrac = Math.sqrt((i + 0.5) / Math.max(1, nCond));
                    const targetR = ringFrac * Math.min(26, (maxX - minX) * 0.22) * breath;
                    const ang = m.phase + tSec * 0.45;
                    const tx = trapCx + Math.cos(ang) * targetR;
                    const ty = trapCy + Math.sin(ang) * targetR * 0.86;
                    m.x += (tx - m.x) * Math.min(1, h * 4.2);
                    m.y += (ty - m.y) * Math.min(1, h * 4.2);
                    // Maintain irreducible zero-point momentum floor Δp ≥ ħ / (2 Δx)
                    const zpeSpeed = sigmaCond * (1.05 + 0.35 * Math.sin(tSec * 3.1 + m.phase));
                    m.ux = -Math.sin(ang) * zpeSpeed;
                    m.uy = Math.cos(ang) * zpeSpeed;
                    m.uz = Math.cos(tSec * 2.3 + m.phase) * sigmaCond * 0.7;
                    continue;
                }

                m.x += m.ux * pxSpeedScale * h;
                m.y += m.uy * pxSpeedScale * h;

                if (m.x < minX) {
                    m.x = minX;
                    m.ux = Math.abs(m.ux);
                } else if (m.x > maxX) {
                    m.x = maxX;
                    if (m.ux > 0.65 && thermoSim.flashes.length < 18 && Math.random() < 0.35) {
                        thermoSim.flashes.push({ y: m.y, alpha: Math.min(0.85, m.ux * 0.32) });
                    }
                    m.ux = -Math.abs(m.ux);
                }

                if (m.y < minY) {
                    m.y = minY;
                    m.uy = Math.abs(m.uy);
                } else if (m.y > maxY) {
                    m.y = maxY;
                    m.uy = -Math.abs(m.uy);
                }
            }

            // 2. Pairwise 3D elastic hard-sphere collisions among uncondensed thermal atoms
            const n = thermoSim.mols.length;
            for (let i = nCond; i < n - 1; i++) {
                const a = thermoSim.mols[i];
                for (let j = i + 1; j < n; j++) {
                    const b = thermoSim.mols[j];
                    const dx = b.x - a.x;
                    if (Math.abs(dx) > dCol) continue;
                    const dy = b.y - a.y;
                    if (Math.abs(dy) > dCol) continue;
                    const dist2 = dx * dx + dy * dy;
                    if (dist2 >= dCol2 || dist2 < 1e-5) continue;

                    const dist = Math.sqrt(dist2);
                    const ex = dx / dist;
                    const ey = dy / dist;

                    const overlap = 0.5 * (dCol - dist);
                    a.x -= ex * overlap;
                    a.y -= ey * overlap;
                    b.x += ex * overlap;
                    b.y += ey * overlap;

                    const sinA = (Math.random() - 0.5) * 1.44;
                    const cosA = Math.sqrt(Math.max(0.05, 1 - sinA * sinA));
                    const nx = cosA * ex;
                    const ny = cosA * ey;
                    const nz = sinA;

                    const dvx = a.ux - b.ux;
                    const dvy = a.uy - b.uy;
                    const dvz = a.uz - b.uz;
                    const relDot = dvx * nx + dvy * ny + dvz * nz;
                    if (relDot <= 0) continue;

                    a.ux -= relDot * nx;
                    a.uy -= relDot * ny;
                    a.uz -= relDot * nz;
                    b.ux += relDot * nx;
                    b.uy += relDot * ny;
                    b.uz += relDot * nz;
                }
            }
        }

        for (let i = thermoSim.flashes.length - 1; i >= 0; i--) {
            thermoSim.flashes[i].alpha -= dt * 2.8;
            if (thermoSim.flashes[i].alpha <= 0.02) {
                thermoSim.flashes.splice(i, 1);
            }
        }

        if (thermoSim.pulseBannerTimer > 0) {
            thermoSim.pulseBannerTimer = Math.max(0, thermoSim.pulseBannerTimer - dt);
        }

        // Smooth 36-bin empirical histogram & compute KL divergence against bimodal equilibrium curve
        const rawBins = new Float32Array(THERMO_BINS);
        computeRawThermoHistogram(rawBins);
        const du = THERMO_U_MAX / THERMO_BINS;
        const blend = Math.min(0.45, dt * 8.0);
        let kl = 0;
        let peakCurve = 1.4;
        for (let b = 0; b < THERMO_BINS; b++) {
            thermoSim.histSmooth[b] += (rawBins[b] - thermoSim.histSmooth[b]) * blend;
            const hVal = thermoSim.histSmooth[b];
            const uMid = (b + 0.5) * du;
            const fEq = Math.max(1e-4, exactBimodalDensity(uMid, T, thermoSim.volFrac));
            if (fEq > peakCurve) peakCurve = fEq;
            if (hVal > peakCurve) peakCurve = hVal;
            if (hVal > 1e-4) {
                kl += hVal * Math.log(hVal / fEq) * du;
            }
        }
        thermoSim.klDiv = Math.max(0, kl);

        // Smooth auto-ranging vertical axis ceiling below 80 K so near-zero BEC spire never clips
        const targetAxis = Math.max(1.72, Math.min(13.5, peakCurve * 1.14));
        thermoSim.fAxisSmooth += (targetAxis - thermoSim.fAxisSmooth) * Math.min(1, dt * 8.5);
    }

    function renderThermodynamics(T, dt, tSec = 0) {
        if (!thermoSim.initialized || Math.abs(W - thermoSim.lastW) > 140) {
            initThermoSim(T);
        }
        const lay = getThermoLayout();
        stepThermoPhysics(dt, T, lay, tSec);

        const Tc = thermoCriticalTempK(thermoSim.volFrac);
        const f0 = thermoCondensateFraction(T, thermoSim.volFrac);
        const nCond = thermoSim.pulseBannerTimer > 1.2 ? 0 : Math.round(f0 * thermoSim.mols.length);

        // Divider line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.splitX, 14);
        ctx.lineTo(lay.splitX, H - 14);
        ctx.stroke();

        // =====================================================================
        // LEFT LENS: KINETIC CHAMBER, DE BROGLIE WAVEPACKETS & BEC SUPER-WAVE
        // =====================================================================
        const leftRoom = lay.splitX - lay.boxLeft;
        const chamberTitle = f0 > 0.02
            ? (leftRoom < 260 ? `BEC (${Math.round(f0 * 100)}% < T_c)` : `QUANTUM CONDENSATE  (T < T_c = ${Tc.toFixed(1)} K · ${Math.round(f0 * 100)}% BEC)`)
            : (T < 42
                ? (leftRoom < 260 ? 'DE BROGLIE SWELLING (λ_th)' : 'DE BROGLIE WAVEPACKET SWELLING  (λ_th ∝ 1/√T)')
                : (leftRoom < 260 ? 'KINETIC CHAMBER & PISTON' : 'ELASTIC KINETIC CHAMBER  &  ADIABATIC PISTON'));
        drawLabel(chamberTitle, lay.boxLeft, 19, f0 > 0.02 ? '#c4b5fd' : 'rgba(148, 163, 184, 0.78)', 'left', 9.5);

        // Outer guide cylinder track
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(lay.boxLeft, lay.boxTop, lay.maxSpan, lay.boxH);
        ctx.restore();

        // Active gas chamber backdrop
        const tau = Math.max(THERMO_TAU_ZPE, T / 300);
        const heatTint = Math.max(0, Math.min(1, (T - 150) / 950));
        ctx.fillStyle = `rgba(${Math.round(14 + heatTint * 36)}, 22, ${Math.round(52 - heatTint * 26)}, 0.44)`;
        ctx.fillRect(lay.boxLeft, lay.boxTop, lay.pistonX - lay.boxLeft, lay.boxH);

        // Coherent Macroscopic Bose-Einstein Condensate Ground-State Matter-Wave Cloud (when T < T_c)
        const trapCx = (lay.boxLeft + lay.pistonX) * 0.5;
        const trapCy = (lay.boxTop + lay.boxBottom) * 0.5;
        if (f0 > 0.01 && thermoSim.pulseBannerTimer <= 1.2) {
            const breath = 1 + 0.07 * Math.sin(tSec * 2.6);
            const cloudR = (16 + f0 * 30) * breath;
            const grad = ctx.createRadialGradient(trapCx, trapCy, 2, trapCx, trapCy, cloudR);
            grad.addColorStop(0, `rgba(196, 181, 253, ${(0.42 * f0).toFixed(3)})`);
            grad.addColorStop(0.48, `rgba(56, 189, 248, ${(0.24 * f0).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(trapCx, trapCy, cloudR, 0, Math.PI * 2);
            ctx.fill();

            // Coherent matter-wave phase rings
            ctx.strokeStyle = `rgba(196, 181, 253, ${(0.28 * f0).toFixed(3)})`;
            ctx.lineWidth = 1.0;
            for (const rf of [0.48, 0.78]) {
                ctx.beginPath();
                ctx.ellipse(trapCx, trapCy, cloudR * rf, cloudR * rf * 0.86, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        // Thermal de Broglie wavepacket swelling halos below 45 K (λ_th = h / √(2π m k_B T))
        const showDeBroglie = T < 45;
        const haloR = showDeBroglie
            ? Math.min(20, 3.2 + 2.8 * (Math.sqrt(45 / Math.max(0.5, T)) - 1))
            : 0;

        for (let i = 0; i < thermoSim.mols.length; i++) {
            const m = thermoSim.mols[i];
            const isCond = i < nCond;
            const u = Math.hypot(m.ux, m.uy, m.uz);

            if (showDeBroglie && !isCond && haloR > 4.0) {
                ctx.fillStyle = 'rgba(96, 165, 250, 0.12)';
                ctx.beginPath();
                ctx.arc(m.x, m.y, haloR, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.fillStyle = moleculeColorForSpeed(u, isCond);
            ctx.beginPath();
            ctx.arc(m.x, m.y, isCond ? 2.4 : 3.0, 0, Math.PI * 2);
            ctx.fill();
        }

        if (f0 > 0.25 && thermoSim.pulseBannerTimer <= 1.2) {
            drawLabel('ψ₀ Coherent BEC Core (Zero-Point Motion)', trapCx, lay.boxBottom - 9, 'rgba(221, 214, 254, 0.88)', 'center', 8.9);
        }

        // Chamber walls
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lay.pistonX, lay.boxTop);
        ctx.lineTo(lay.boxLeft, lay.boxTop);
        ctx.lineTo(lay.boxLeft, lay.boxBottom);
        ctx.lineTo(lay.pistonX, lay.boxBottom);
        ctx.stroke();

        // Wall-impact pressure flashes on piston face
        for (let i = 0; i < thermoSim.flashes.length; i++) {
            const fl = thermoSim.flashes[i];
            ctx.fillStyle = `rgba(253, 224, 71, ${fl.alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(lay.pistonX - 2, fl.y, 5.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draggable Adiabatic Piston Head + Shaft
        const pistActive = thermoSim.hoverPiston || thermoSim.dragMode === 'piston';
        const pistW = 9;
        ctx.fillStyle = pistActive ? accent(0.92) : '#cbd5e1';
        ctx.fillRect(lay.pistonX - 2, lay.boxTop - 1, pistW, lay.boxH + 2);

        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 1.1;
        for (const off of [-14, 0, 14]) {
            const gy = (lay.boxTop + lay.boxBottom) * 0.5 + off;
            ctx.beginPath();
            ctx.moveTo(lay.pistonX + 1, gy - 4);
            ctx.lineTo(lay.pistonX + 1, gy + 4);
            ctx.moveTo(lay.pistonX + 4, gy - 4);
            ctx.lineTo(lay.pistonX + 4, gy + 4);
            ctx.stroke();
        }

        const shaftMidY = (lay.boxTop + lay.boxBottom) * 0.5;
        ctx.fillStyle = pistActive ? accent(0.55) : 'rgba(148, 163, 184, 0.35)';
        ctx.fillRect(lay.pistonX + pistW - 2, shaftMidY - 3.5, Math.max(8, lay.splitX - 12 - (lay.pistonX + pistW)), 7);

        // Bottom chamber readout: Volume V/V₀ & Pressure P/P₀ (with Bose condensate pressure softening below T_c)
        const relVol = thermoSim.volFrac / THERMO_REF_VOL;
        const activeThermalFrac = 1 - f0;
        const relPres = ((T / 300) * Math.max(0.015, activeThermalFrac)) / Math.max(0.2, relVol);
        drawLabel(`Volume V = ${relVol.toFixed(2)} V₀`, lay.boxLeft, H - 14, '#94a3b8', 'left', 9.4);
        drawLabel(`Pressure P = ${relPres < 0.05 ? relPres.toFixed(3) : relPres.toFixed(2)} P₀`, lay.maxBoxRight, H - 14, '#fbbf24', 'right', 9.4);

        if (thermoSim.pulseBannerTimer > 0) {
            drawLabel('Mono-Energetic Pulse → Collisions Relaxing to Equilibrium', trapCx, lay.boxTop + 15, '#fef08a', 'center', 9.1);
        }

        // =====================================================================
        // RIGHT LENS: 36-BIN AUTO-RANGING HISTOGRAM, BIMODAL SPIRE & MB f(v)
        // =====================================================================
        const gW = Math.max(96, lay.gx1 - lay.gx0);
        const gH = Math.max(110, lay.gy0 - lay.gyTop);
        const zoomFactor = thermoSim.fAxisSmooth / 1.72;
        const rightTitle = zoomFactor > 1.15
            ? (gW < 330 ? `f(v) (×${zoomFactor.toFixed(1)} BEC ZOOM)` : `VELOCITY DISTRIBUTION  f(v)  (AUTO-SCALED ×${zoomFactor.toFixed(1)} FOR ULTRACOLD SPIRE)`)
            : (gW < 330 ? 'SPEED DISTRIBUTION f(v)' : 'SPEED DISTRIBUTION  f(v)  (EMPIRICAL COLLISIONS vs. ANALYTIC MB)');
        drawLabel(
            rightTitle,
            lay.gx0,
            19,
            zoomFactor > 1.15 ? '#c4b5fd' : 'rgba(148, 163, 184, 0.78)',
            'left',
            9.5
        );
        const fAxisMax = Math.max(1.72, thermoSim.fAxisSmooth);

        const xOfU = (u) => lay.gx0 + Math.min(1, Math.max(0, u / THERMO_U_MAX)) * gW;
        const yOfF = (f) => lay.gy0 - Math.min(1.03, Math.max(0, f / fAxisMax)) * gH;

        // 1. 36-Bin High-Resolution Empirical Speed Histogram
        const du = THERMO_U_MAX / THERMO_BINS;
        const barW = gW / THERMO_BINS;
        for (let b = 0; b < THERMO_BINS; b++) {
            const hVal = thermoSim.histSmooth[b];
            if (hVal < 0.005) continue;
            const uMid = (b + 0.5) * du;
            const bx = lay.gx0 + b * barW + 0.7;
            const by = yOfF(hVal);
            const bh = lay.gy0 - by;
            const isCondBin = f0 > 0.05 && b <= 2;
            const col = moleculeColorForSpeed(uMid, isCondBin);

            ctx.globalAlpha = isCondBin ? 0.36 : 0.26;
            ctx.fillStyle = col;
            ctx.fillRect(bx, by, Math.max(1.5, barW - 1.4), bh);

            ctx.globalAlpha = isCondBin ? 0.85 : 0.65;
            ctx.strokeStyle = col;
            ctx.lineWidth = 1.0;
            ctx.strokeRect(bx, by, Math.max(1.5, barW - 1.4), bh);
        }
        ctx.globalAlpha = 1.0;

        // 2. Reference 300 K Room-Temperature Ghost Curve (scaled on the exact same vertical axis!)
        if (Math.abs(T - 300) > 15) {
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.30)';
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            for (let s = 0; s <= 120; s++) {
                const u = (s / 120) * THERMO_U_MAX;
                const x = xOfU(u);
                const y = yOfF(exactNormalizedMbDensity(u, 1.0));
                if (s === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
            ctx.restore();
        }

        // 3. Analytic Distribution Curve (Pure Classical MB above T_c, Bimodal BEC Spire + Thermal Pedestal below T_c)
        ctx.beginPath();
        const curveSamples = 240;
        for (let s = 0; s <= curveSamples; s++) {
            // Finer sampling near u → 0 so the narrow ultracold ground-state spire is razor-crisp
            const frac = s / curveSamples;
            const u = (frac * frac * 0.65 + frac * 0.35) * THERMO_U_MAX;
            const x = xOfU(u);
            const y = yOfF(exactBimodalDensity(u, T, thermoSim.volFrac));
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = f0 > 0.05 ? '#c4b5fd' : accent(0.96);
        ctx.lineWidth = 2.25;
        ctx.stroke();

        // Baseline axis & speed ticks
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.gx0, lay.gy0);
        ctx.lineTo(lay.gx1, lay.gy0);
        ctx.stroke();

        for (const ms of [0, 400, 800, 1200]) {
            const tx = xOfU(ms / 422);
            drawLabel(`${ms}`, tx, lay.gy0 + 13, '#64748b', ms === 0 ? 'left' : 'center', 8.9);
        }
        drawLabel('Speed v (m/s) →', lay.gx1, lay.gy0 + 13, '#64748b', 'right', 8.9);

        // 4. Characteristic Speed Triad Markers (or BEC Ground-State Spire Callout below T_c)
        if (f0 > 0.12) {
            const uSpire = Math.sqrt(THERMO_TAU_ZPE);
            const sx = xOfU(uSpire);
            const sy = yOfF(exactBimodalDensity(uSpire, T, thermoSim.volFrac));
            ctx.fillStyle = '#c4b5fd';
            ctx.beginPath();
            ctx.arc(sx, sy, 3.4, 0, Math.PI * 2);
            ctx.fill();
            drawLabel(`BEC Ground Spire (${Math.round(f0 * 100)}% N₀)`, sx + 8, Math.max(lay.gyTop + 10, sy + 4), '#ddd6fe', 'left', 9.1);
        } else {
            const uPeak = Math.sqrt(tau);
            const uMean = (2 / Math.sqrt(Math.PI)) * Math.sqrt(tau);
            const uRms = Math.sqrt(1.5 * tau);
            const triad = [
                { u: uPeak, lbl: 'v_p', col: accent(0.9), dash: [3, 3] },
                { u: uMean, lbl: '⟨v⟩', col: 'rgba(56, 189, 248, 0.85)', dash: [2, 3] },
                { u: uRms, lbl: 'v_rms', col: 'rgba(251, 191, 36, 0.88)', dash: [4, 3] },
            ];
            triad.forEach((mk, idx) => {
                if (mk.u > THERMO_U_MAX * 0.98) return;
                const mx = xOfU(mk.u);
                const my = yOfF(exactBimodalDensity(mk.u, T, thermoSim.volFrac));
                ctx.save();
                ctx.setLineDash(mk.dash);
                ctx.strokeStyle = mk.col;
                ctx.lineWidth = 1.15;
                ctx.beginPath();
                ctx.moveTo(mx, lay.gy0);
                ctx.lineTo(mx, my);
                ctx.stroke();
                ctx.restore();

                ctx.fillStyle = mk.col;
                ctx.beginPath();
                ctx.arc(mx, my, 3.0, 0, Math.PI * 2);
                ctx.fill();
                drawLabel(mk.lbl, mx, Math.max(lay.gyTop + 8, my - (8 + (idx % 2) * 10)), mk.col, 'center', 9.0);
            });
        }

        // 5. Third-Law Regularized Entropy & Quantum Crossover Status at foot of Right Lens
        const sThirdLaw = thermoThirdLawEntropy(T, thermoSim.volFrac);
        const relaxing = thermoSim.pulseBannerTimer > 0.2 && thermoSim.klDiv > 0.22;
        let footerStatus = gW < 420 ? 'Boltzmann Equilibrium (S_max)' : 'Boltzmann Classical Equilibrium (S = S_max)';
        let footerCol = 'rgba(148, 163, 184, 0.82)';
        if (relaxing) {
            footerStatus = gW < 450 ? 'H-Theorem: dS/dt > 0' : 'H-Theorem: Non-Equilibrium Collisions Increasing S (dS/dt > 0)';
            footerCol = '#fef08a';
        } else if (f0 > 0.02) {
            footerStatus = gW < 490 ? 'BEC & Third Law (S → 0)' : 'Bose–Einstein Condensate & Nernst Third-Law Limit (S → 0, Zero-Point E₀ > 0)';
            footerCol = '#c4b5fd';
        } else if (T < 42) {
            footerStatus = gW < 490 ? 'Quantum Crossover (λ_th → d)' : 'Quantum Crossover: Heisenberg de Broglie Wavepackets Swelling (λ_th → d)';
            footerCol = '#7dd3fc';
        }
        if (gW >= 230) {
            drawLabel(footerStatus, lay.gx0, H - 12, footerCol, 'left', 9.1);
        }
        drawLabel(`Entropy S / Nk_B = ${sThirdLaw.toFixed(2)}`, lay.gx1, H - 12, f0 > 0.02 ? '#c4b5fd' : accent(0.95), 'right', 9.5);
    }

    // --- 7. ASTROPHYSICS: Expanding FLRW Comoving Web, Supernova Redshift & Friedmann Fate ---
    const ASTRO_HUBBLE_GYR = 14.45; // H₀⁻¹ ≈ 14.45 Gyr => 13.8 Gyr exact Planck age at Ω_Λ = 0.69
    const astroSim = {
        initialized: false,
        epochFrac: 0.36,         // Normalized playback position along integrated history [0.02, 0.98]
        autoPlay: true,
        lockedToToday: false,
        galaxies: [],            // Comoving coordinates (ux, uy, orient, spiral)
        photons: [],             // In-flight supernova photon wavepackets { galIdx, uProg, chi, tracked }
        snFlashes: [],           // { galIdx, life }
        autoEmitTimer: 0,
        curveCacheKey: null,
        curveCacheVal: null,
        refEdSCurve: null,
        dragMode: null,          // 'epoch' | null
        hoverTarget: null,       // 'galaxy' | 'epoch' | 'todayBtn' | null
        hoverGalIdx: -1,
    };

    function astroAgeTodayGyr(omL) {
        const omM = Math.max(0.02, 1 - omL);
        let tau0;
        if (omL > 1e-4) {
            const x = Math.sqrt(omL / omM);
            tau0 = (2 / (3 * Math.sqrt(omL))) * Math.log(x + Math.sqrt(1 + x * x));
        } else if (omL < -1e-4) {
            const x = Math.min(0.999, Math.sqrt(Math.abs(omL) / omM));
            tau0 = (2 / (3 * Math.sqrt(Math.abs(omL)))) * Math.asin(x);
        } else {
            tau0 = 2 / (3 * Math.sqrt(omM));
        }
        return tau0 * ASTRO_HUBBLE_GYR;
    }

    function initAstroSim() {
        if (astroSim.initialized) return;
        astroSim.initialized = true;
        // 16 deterministic comoving field galaxies arranged on multi-ring cosmic web around Milky Way (0, 0)
        const rings = [
            { r: 0.30, n: 5, off: 0.25 },
            { r: 0.56, n: 6, off: 0.78 },
            { r: 0.84, n: 5, off: 0.12 },
        ];
        astroSim.galaxies = [];
        rings.forEach((rg, rIdx) => {
            for (let k = 0; k < rg.n; k++) {
                const ang = rg.off + (k / rg.n) * Math.PI * 2 + Math.sin(k * 2.1 + rIdx) * 0.16;
                const rad = rg.r * (0.92 + 0.14 * ((k * 0.618) % 1));
                astroSim.galaxies.push({
                    ux: Math.cos(ang) * rad,
                    uy: Math.sin(ang) * rad * 0.78,
                    orient: ang * 1.7,
                    spiral: (k + rIdx) % 2 === 0,
                });
            }
        });
    }

    function integrateFriedmannCurve(omL) {
        const key = Number(omL).toFixed(4);
        if (omL === 0.0 && astroSim.refEdSCurve) return astroSim.refEdSCurve;
        if (astroSim.curveCacheKey === key && astroSim.curveCacheVal) return astroSim.curveCacheVal;

        // Conformal-time regularization dη = dτ / a eliminates the 1/a² Big Bang/Crunch singularity identically:
        // (da/dη)² = Ω_m a + Ω_Λ a⁴  ==>  d²a/dη² = Ω_m / 2 + 2 Ω_Λ a³,   dτ/dη = a
        const omM = Math.max(0.02, 1 - omL);
        const hEta = 0.02;
        const maxSteps = 460;
        const maxA = 3.05;

        let eta = 0.0;
        let a = 0.0;
        let w = 0.0; // da/dη
        let tau = 0.0;

        const pts = [{ tau: 0.0, eta: 0.0, a: 0.0, v: 25.0 }];

        let todayTau = null;
        let turnPt = null;
        let crunchTau = null;
        const aInflect = omL > 0.005 ? Math.pow(omM / (2 * omL), 1 / 3) : null;
        let inflectPt = null;

        const dwEta = (aVal) => 0.5 * omM + 2.0 * omL * aVal * aVal * aVal;

        for (let step = 0; step < maxSteps; step++) {
            const prevEta = eta;
            const prevA = a;
            const prevW = w;
            const prevTau = tau;
            const prevV = prevA > 1e-4 ? prevW / prevA : 25.0;

            // 4th-order Runge-Kutta in smooth conformal time η
            const k1a = w;
            const k1w = dwEta(a);
            const k1t = a;

            const a2 = a + 0.5 * hEta * k1a;
            const w2 = w + 0.5 * hEta * k1w;
            const k2a = w2;
            const k2w = dwEta(a2);
            const k2t = a2;

            const a3 = a + 0.5 * hEta * k2a;
            const w3 = w + 0.5 * hEta * k2w;
            const k3a = w3;
            const k3w = dwEta(a3);
            const k3t = a3;

            const a4 = a + hEta * k3a;
            const w4 = w + hEta * k3w;
            const k4a = w4;
            const k4w = dwEta(a4);
            const k4t = a4;

            const aNext = a + (hEta / 6) * (k1a + 2 * k2a + 2 * k3a + k4a);
            const wNext = w + (hEta / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
            const tauNext = tau + (hEta / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
            const etaNext = eta + hEta;

            if (step > 2 && aNext <= 0.005 && prevW < 0) {
                const frac = Math.max(0, Math.min(1, prevA / Math.max(1e-6, prevA - aNext)));
                crunchTau = prevTau + frac * (tauNext - prevTau);
                const crunchEta = prevEta + frac * hEta;
                pts.push({ tau: crunchTau, eta: crunchEta, a: 0.0, v: Math.min(-0.5, prevV) });
                break;
            }

            a = Math.max(0, aNext);
            w = wNext;
            tau = tauNext;
            eta = etaNext;
            const v = a > 1e-4 ? w / a : 25.0;
            pts.push({ tau, eta, a, v });

            if (todayTau === null && prevA < 1.0 && a >= 1.0 && w > 0) {
                const f = (1.0 - prevA) / Math.max(1e-6, a - prevA);
                todayTau = prevTau + f * (tau - prevTau);
            }
            if (inflectPt === null && aInflect !== null && aInflect < maxA && prevA < aInflect && a >= aInflect && w > 0) {
                const f = (aInflect - prevA) / Math.max(1e-6, a - prevA);
                inflectPt = { tau: prevTau + f * (tau - prevTau), a: aInflect };
            }
            if (turnPt === null && prevW > 0 && w <= 0) {
                const f = prevW / Math.max(1e-6, prevW - w);
                const aTurnExact = omL < -1e-5 ? Math.pow(omM / Math.abs(omL), 1 / 3) : prevA + f * (a - prevA);
                turnPt = { tau: prevTau + f * (tau - prevTau), a: aTurnExact };
            }

            if (a > maxA || (crunchTau === null && tau > 4.45)) break;
        }

        const lastTau = pts[pts.length - 1].tau;
        const maxTauPlot = crunchTau !== null
            ? Math.max(2.65, crunchTau * 1.05)
            : Math.max(2.55, Math.min(3.25, lastTau));
        const res = {
            pts,
            hEta,
            todayTau,
            inflectPt,
            turnPt,
            crunchTau,
            maxTauPlot,
            maxAPlot: 2.85,
        };
        if (omL === 0.0) {
            astroSim.refEdSCurve = res;
        } else {
            astroSim.curveCacheKey = key;
            astroSim.curveCacheVal = res;
        }
        return res;
    }

    function sampleAstroEpoch(curve, frac) {
        const targetTau = Math.max(0.015, Math.min(curve.pts[curve.pts.length - 1].tau, frac * curve.maxTauPlot));
        for (let i = 1; i < curve.pts.length; i++) {
            const p0 = curve.pts[i - 1];
            const p1 = curve.pts[i];
            if (targetTau <= p1.tau || i === curve.pts.length - 1) {
                const u = Math.max(0, Math.min(1, (targetTau - p0.tau) / Math.max(1e-6, p1.tau - p0.tau)));
                return {
                    tau: p0.tau + u * (p1.tau - p0.tau),
                    eta: p0.eta + u * (p1.eta - p0.eta),
                    a: p0.a + u * (p1.a - p0.a),
                    v: p0.v + u * (p1.v - p0.v),
                };
            }
        }
        return curve.pts[curve.pts.length - 1];
    }

    function sampleAstroByEta(curve, targetEta) {
        const pts = curve.pts;
        const last = pts[pts.length - 1];
        if (targetEta <= 0) return pts[0];
        if (targetEta >= last.eta) return last;
        const fIdx = targetEta / curve.hEta;
        const i0 = Math.max(0, Math.min(pts.length - 2, Math.floor(fIdx)));
        const p0 = pts[i0];
        const p1 = pts[i0 + 1];
        const u = Math.max(0, Math.min(1, (targetEta - p0.eta) / Math.max(1e-6, p1.eta - p0.eta)));
        return {
            tau: p0.tau + u * (p1.tau - p0.tau),
            eta: targetEta,
            a: p0.a + u * (p1.a - p0.a),
            v: p0.v + u * (p1.v - p0.v),
        };
    }

    function astroRedshiftColor(onePlusZ) {
        // Spectral mapping: < 0.96 blueshifted UV-violet, ~1.0 cyan-blue, ~1.35 gold, ≥ 1.85 deep crimson IR
        if (onePlusZ < 0.96) return '#a78bfa';
        if (onePlusZ < 1.18) return '#38bdf8';
        if (onePlusZ < 1.48) return '#34d399';
        if (onePlusZ < 1.85) return '#fbbf24';
        return '#f87171';
    }

    function getAstrophysicsLayout() {
        const splitX = Math.round(Math.max(W * 0.47, Math.min(695, W * 0.505)));
        const pad = W < 540 ? 12 : 18;
        const leftX0 = pad;
        const leftX1 = splitX - pad;
        const webTop = 30;
        const webBot = H - 26;
        const webCx = (leftX0 + leftX1) * 0.5;
        const webCy = (webTop + webBot) * 0.5;
        const comovScale = Math.min((leftX1 - leftX0) * 0.34, (webBot - webTop) * 0.42);

        const rightX0 = splitX + (W < 540 ? 14 : 24);
        const rightX1 = W - pad;
        const gx0 = rightX0 + (W < 540 ? 14 : 18);
        const gx1 = rightX1 - 6;
        const gyTop = 32;
        const gy0 = H - 34;

        const todayBtnW = W < 520 ? 94 : 106;
        const todayBtnH = 20;
        const todayBtnX = rightX1 - todayBtnW;
        const todayBtnY = 8;

        return {
            splitX,
            leftX0, leftX1,
            webTop, webBot, webCx, webCy, comovScale,
            rightX0, rightX1,
            gx0, gx1, gyTop, gy0,
            todayBtnX, todayBtnY, todayBtnW, todayBtnH,
        };
    }

    function spawnSupernovaPhoton(galIdx, tracked = true) {
        if (galIdx < 0 || galIdx >= astroSim.galaxies.length) return;
        const g = astroSim.galaxies[galIdx];
        const chi = g ? Math.hypot(g.ux, g.uy) / 0.72 : 1.0;
        astroSim.photons.push({
            galIdx,
            uProg: 0.0,
            chi,
            tracked,
        });
        if (astroSim.photons.length > 10) astroSim.photons.shift();
        astroSim.snFlashes.push({ galIdx, life: 0.75 });
    }

    function renderAstrophysics(omL, dt, t) {
        initAstroSim();
        const lay = getAstrophysicsLayout();
        const curve = integrateFriedmannCurve(omL);
        const refCurve = integrateFriedmannCurve(0.0); // Matter-only Einstein-de Sitter reference

        const maxValidFrac = Math.min(0.985, curve.pts[curve.pts.length - 1].tau / curve.maxTauPlot);

        if (!astroSim.autoPlay && astroSim.lockedToToday && curve.todayTau !== null) {
            astroSim.epochFrac = Math.min(maxValidFrac, curve.todayTau / curve.maxTauPlot);
        }

        if (dt > 0) {
            if (astroSim.autoPlay && astroSim.dragMode !== 'epoch') {
                astroSim.epochFrac += dt * 0.068;
                if (astroSim.epochFrac >= maxValidFrac) {
                    astroSim.epochFrac = 0.05;
                    astroSim.photons = [];
                }
            } else {
                astroSim.epochFrac = Math.min(maxValidFrac, astroSim.epochFrac);
            }

            const epNow = sampleAstroEpoch(curve, astroSim.epochFrac);

            // Periodic ambient distant galaxy photon emission so redshift stretching is always visible
            astroSim.autoEmitTimer += dt;
            if (astroSim.autoEmitTimer > 1.55 && epNow.a > 0.22) {
                astroSim.autoEmitTimer = 0;
                const outerIdx = 11 + (Math.floor(t * 1.7) % 5);
                spawnSupernovaPhoton(Math.min(astroSim.galaxies.length - 1, outerIdx), false);
            }

            for (let i = astroSim.photons.length - 1; i >= 0; i--) {
                const ph = astroSim.photons[i];
                ph.uProg += dt * 0.42;
                if (ph.uProg >= 1.0) {
                    astroSim.photons.splice(i, 1);
                }
            }

            for (let i = astroSim.snFlashes.length - 1; i >= 0; i--) {
                astroSim.snFlashes[i].life -= dt;
                if (astroSim.snFlashes[i].life <= 0) astroSim.snFlashes.splice(i, 1);
            }
        }

        const ep = sampleAstroEpoch(curve, Math.min(maxValidFrac, astroSim.epochFrac));
        const aVis = Math.max(0.14, Math.min(2.35, ep.a)); // Visual clamping near Big Bang/Crunch singularities

        // Divider between Left Lens (Expanding Comoving Web) and Right Lens (Friedmann Scale Factor a(t))
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.splitX, 12);
        ctx.lineTo(lay.splitX, H - 12);
        ctx.stroke();
        ctx.restore();

        // =====================================================================
        // LEFT LENS: EXPANDING FLRW COMOVING GRID & REDSHIFTING SUPERNOVA WAVES
        // =====================================================================
        const leftHdr = (lay.leftX1 - lay.leftX0) < 235
            ? 'COSMIC WEB · 1+z = a_obs/a_emit'
            : 'COMOVING COSMIC WEB  ·  1 + z = a_obs / a_emit';
        drawLabel(leftHdr, lay.leftX0, 19, '#94a3b8', 'left', 9.8);

        ctx.save();
        ctx.beginPath();
        ctx.rect(lay.leftX0, lay.webTop, lay.leftX1 - lay.leftX0, lay.webBot - lay.webTop);
        ctx.clip();

        // Hot early-universe / Big-Crunch plasma glow when scale factor a(t) < 0.35
        if (ep.a < 0.38) {
            const heat = Math.min(1, (0.38 - ep.a) / 0.30);
            const pGrad = ctx.createRadialGradient(lay.webCx, lay.webCy, 4, lay.webCx, lay.webCy, lay.comovScale * 1.3);
            pGrad.addColorStop(0, `rgba(251, 146, 60, ${(0.34 * heat).toFixed(3)})`);
            pGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
            ctx.fillStyle = pGrad;
            ctx.fillRect(lay.leftX0, lay.webTop, lay.leftX1 - lay.leftX0, lay.webBot - lay.webTop);
        }

        // 1. Stretching Comoving Metric Grid (spacing ∝ a(t)!)
        const gridStep = Math.max(11, 30 * aVis);
        ctx.strokeStyle = ep.v < 0 ? 'rgba(248, 113, 113, 0.13)' : 'rgba(148, 163, 184, 0.10)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = -8; k <= 8; k++) {
            const gx = lay.webCx + k * gridStep;
            const gy = lay.webCy + k * gridStep;
            ctx.moveTo(gx, lay.webTop);
            ctx.lineTo(gx, lay.webBot);
            ctx.moveTo(lay.leftX0, gy);
            ctx.lineTo(lay.leftX1, gy);
        }
        ctx.stroke();

        // 2. Live Hubble Sphere Boundary (v_rec = H(a)·d = c  =>  R_H ∝ 1 / |H(a)| = a / |da/dτ|)
        const hRate = Math.max(0.18, Math.abs(ep.v) / Math.max(0.12, ep.a));
        const hubbleRadPx = Math.min(lay.comovScale * 2.4, (0.72 / hRate) * lay.comovScale);
        ctx.strokeStyle = ep.v < 0 ? 'rgba(248, 113, 113, 0.35)' : 'rgba(251, 191, 36, 0.28)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(lay.webCx, lay.webCy, hubbleRadPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // 3. Comoving Field Galaxies r_i(t) = a(t) x_i & Hubble Flow Velocity Vectors v_i = da/dt x_i
        for (let i = 0; i < astroSim.galaxies.length; i++) {
            const g = astroSim.galaxies[i];
            const gx = lay.webCx + g.ux * aVis * lay.comovScale;
            const gy = lay.webCy + g.uy * aVis * lay.comovScale;
            const distPx = Math.hypot(gx - lay.webCx, gy - lay.webCy);
            const superluminal = distPx > hubbleRadPx;
            const isHover = astroSim.hoverGalIdx === i;

            // Hubble velocity vector v = H r
            const vx = g.ux * ep.v * 11;
            const vy = g.uy * ep.v * 11;
            if (Math.hypot(vx, vy) > 1.8) {
                ctx.strokeStyle = ep.v < 0
                    ? 'rgba(248, 113, 113, 0.52)'
                    : (superluminal ? 'rgba(251, 191, 36, 0.48)' : 'rgba(125, 211, 252, 0.38)');
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(gx, gy);
                ctx.lineTo(gx + vx, gy + vy);
                ctx.stroke();
            }

            // Galaxy disk / spiral arms
            ctx.save();
            ctx.translate(gx, gy);
            ctx.rotate(g.orient + t * 0.25);
            if (isHover) {
                ctx.strokeStyle = '#fde68a';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.fillStyle = g.spiral ? 'rgba(186, 230, 253, 0.85)' : 'rgba(253, 224, 71, 0.82)';
            ctx.beginPath();
            ctx.ellipse(0, 0, g.spiral ? 5.2 : 4.2, 2.3, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Supernova detonation flashes on host galaxies
        for (let i = 0; i < astroSim.snFlashes.length; i++) {
            const fl = astroSim.snFlashes[i];
            const g = astroSim.galaxies[fl.galIdx];
            if (!g) continue;
            const gx = lay.webCx + g.ux * aVis * lay.comovScale;
            const gy = lay.webCy + g.uy * aVis * lay.comovScale;
            const a = fl.life / 0.75;
            ctx.strokeStyle = `rgba(254, 249, 195, ${a.toFixed(3)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(gx, gy, (1 - a) * 18 + 3, 0, Math.PI * 2);
            ctx.stroke();
        }

        // 4. In-Flight Redshifting (or Blueshifting!) Supernova Photon Wavepackets
        // Exact FLRW null-geodesic past lightcone: Δη = χ  =>  η_emit = η_obs - χ
        for (let i = 0; i < astroSim.photons.length; i++) {
            const ph = astroSim.photons[i];
            const g = astroSim.galaxies[ph.galIdx];
            if (!g) continue;
            const startX = lay.webCx + g.ux * aVis * lay.comovScale;
            const startY = lay.webCy + g.uy * aVis * lay.comovScale;
            const px = startX + (lay.webCx - startX) * ph.uProg;
            const py = startY + (lay.webCy - startY) * ph.uProg;
            const ang = Math.atan2(lay.webCy - startY, lay.webCx - startX);

            const etaObs = Math.max(0.24, ep.eta);
            const etaEmit = Math.max(0.18, etaObs - ph.chi);
            const etaCurr = etaEmit + ph.uProg * (etaObs - etaEmit);
            const aEmit = Math.max(0.10, sampleAstroByEta(curve, etaEmit).a);
            const aCurr = Math.max(0.10, sampleAstroByEta(curve, etaCurr).a);
            const onePlusZ = Math.max(0.42, aCurr / aEmit);
            const zVal = onePlusZ - 1;
            const col = astroRedshiftColor(onePlusZ);
            // Physical wavelength λ(t) stretches proportionally to 1 + z(u) = a(η) / a_emit!
            const waveLenPx = Math.max(4.5, Math.min(20, 7.5 * onePlusZ));
            const packetLen = 22;

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(ang);
            ctx.strokeStyle = col;
            ctx.lineWidth = ph.tracked ? 2.0 : 1.5;
            ctx.beginPath();
            for (let s = -packetLen * 0.5; s <= packetLen * 0.5; s += 1.2) {
                const env = Math.cos((s / packetLen) * Math.PI);
                const wy = Math.sin((s / waveLenPx) * Math.PI * 2 - t * 18) * 4.2 * env;
                if (s === -packetLen * 0.5) ctx.moveTo(s, wy);
                else ctx.lineTo(s, wy);
            }
            ctx.stroke();
            ctx.restore();

            if (ph.tracked) {
                const zSign = zVal >= 0 ? '+' : '−';
                drawLabel(`z = ${zSign}${Math.abs(zVal).toFixed(2)}`, px + 8, py - 7, col, 'left', 8.9);
            }
        }

        // 5. Central Milky Way Observer Crosshair
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = accent(0.95);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(lay.webCx, lay.webCy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawLabel('Observer', lay.webCx, lay.webCy + 14, '#e2e8f0', 'center', 8.6);
        ctx.restore();

        const webStatus = ep.v < -0.01
            ? 'Contraction Phase (da/dt < 0, Incoming Photons Blueshift!)'
            : `Scale a(t) = ${ep.a.toFixed(2)}  ·  Dashed Ring = Hubble Sphere (v_rec = c)`;
        drawLabel(webStatus, lay.webCx, H - 10, ep.v < -0.01 ? '#fca5a5' : '#64748b', 'center', 8.8);

        // =====================================================================
        // RIGHT LENS: FRIEDMANN SCALE FACTOR a(t) & SCRUBBABLE COSMIC EPOCH
        // =====================================================================
        const rightHdrRoom = lay.todayBtnX - lay.rightX0;
        const rightHdr = rightHdrRoom < 120
            ? 'a(t)'
            : (rightHdrRoom < 195 ? 'SCALE FACTOR a(t)' : 'FRIEDMANN SCALE FACTOR a(t)');
        drawLabel(rightHdr, lay.rightX0, 19, '#94a3b8', 'left', 9.8);

        // Interactive [⊙ Lock Today a=1] / [▶ Play History] button in top-right of Right Lens
        const btnHot = astroSim.hoverTarget === 'todayBtn';
        ctx.save();
        ctx.fillStyle = btnHot ? 'rgba(251, 191, 36, 0.20)' : 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = btnHot ? 'rgba(251, 191, 36, 0.92)' : 'rgba(148, 163, 184, 0.36)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(lay.todayBtnX, lay.todayBtnY, lay.todayBtnW, lay.todayBtnH, 5);
        else ctx.rect(lay.todayBtnX, lay.todayBtnY, lay.todayBtnW, lay.todayBtnH);
        ctx.fill();
        ctx.stroke();
        drawLabel(
            astroSim.autoPlay ? '⊙ Lock Today a=1' : '▶ Play History',
            lay.todayBtnX + lay.todayBtnW * 0.5,
            lay.todayBtnY + 13.5,
            '#fde68a',
            'center',
            8.9
        );
        ctx.restore();

        const plotW = Math.max(120, lay.gx1 - lay.gx0);
        const plotH = Math.max(90, lay.gy0 - lay.gyTop);
        const toAX = (tauVal) => lay.gx0 + (tauVal / curve.maxTauPlot) * plotW;
        const toAY = (aVal) => lay.gy0 - Math.min(1.03, aVal / curve.maxAPlot) * plotH;

        // Axes & Present-Scale Horizon a = 1.0
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.20)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.gx0, lay.gyTop);
        ctx.lineTo(lay.gx0, lay.gy0);
        ctx.lineTo(lay.gx1, lay.gy0);
        ctx.stroke();

        const yOne = toAY(1.0);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(lay.gx0, yOne);
        ctx.lineTo(lay.gx1, yOne);
        ctx.stroke();
        ctx.setLineDash([]);
        drawLabel('a = 1', lay.gx0 - 4, yOne + 3, '#64748b', 'right', 8.6);

        // Faint dashed Matter-Only (Ω_m = 1, Ω_Λ = 0) Reference Curve
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.30)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i < refCurve.pts.length; i++) {
            const pt = refCurve.pts[i];
            if (pt.tau > curve.maxTauPlot || pt.a > curve.maxAPlot) break;
            const sx = toAX(pt.tau);
            const sy = toAY(pt.a);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Active Universe Trajectory a(t)
        ctx.beginPath();
        for (let i = 0; i < curve.pts.length; i++) {
            const pt = curve.pts[i];
            if (pt.tau > curve.maxTauPlot) break;
            const sx = toAX(pt.tau);
            const sy = toAY(pt.a);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = curve.crunchTau !== null ? '#f87171' : accent(0.96);
        ctx.lineWidth = 2.35;
        ctx.stroke();

        // Key Physical Landmarks on a(t): Inflection Point (ä = 0), Turnaround / Big Crunch, and Today (a = 1)
        if (curve.inflectPt) {
            const ix = toAX(curve.inflectPt.tau);
            const iy = toAY(curve.inflectPt.a);
            ctx.fillStyle = '#34d399';
            ctx.beginPath();
            ctx.arc(ix, iy, 3.4, 0, Math.PI * 2);
            ctx.fill();
            drawLabel('ä = 0 (Accel. Onset)', ix + 6, iy + 11, '#6ee7b7', 'left', 8.5);
        }

        if (curve.turnPt) {
            const tx = toAX(curve.turnPt.tau);
            const ty = toAY(curve.turnPt.a);
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(tx, ty, 3.8, 0, Math.PI * 2);
            ctx.fill();
            drawLabel(`Turnaround a_max = ${curve.turnPt.a.toFixed(2)}`, tx, Math.max(28, ty - 8), '#fde68a', 'center', 8.7);
        }

        if (curve.crunchTau !== null) {
            const cx = toAX(curve.crunchTau);
            ctx.fillStyle = '#f87171';
            ctx.beginPath();
            ctx.arc(cx, lay.gy0, 4.2, 0, Math.PI * 2);
            ctx.fill();
            drawLabel('Big Crunch!', Math.min(lay.gx1 - 4, cx), lay.gy0 - 8, '#fca5a5', 'right', 8.9);
        }

        if (curve.todayTau !== null) {
            const nx = toAX(curve.todayTau);
            const ny = toAY(1.0);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(nx, ny, 4.0, 0, Math.PI * 2);
            ctx.fill();
            const todayText = `Today (${astroAgeTodayGyr(omL).toFixed(1)} Gyr)`;
            if (nx - lay.gx0 > 108) {
                drawLabel(todayText, nx - 6, ny - 7, '#e2e8f0', 'right', 8.8);
            } else {
                drawLabel(todayText, nx + 7, ny + 4, '#e2e8f0', 'left', 8.8);
            }
        }

        // Scrubbable Live Cosmic Epoch Bead on a(t)
        const epX = toAX(ep.tau);
        const epY = toAY(ep.a);
        const epHot = astroSim.hoverTarget === 'epoch' || astroSim.dragMode === 'epoch';

        ctx.strokeStyle = 'rgba(253, 224, 71, 0.28)';
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(epX, lay.gy0);
        ctx.lineTo(epX, epY);
        ctx.stroke();
        ctx.setLineDash([]);

        const eGlow = ctx.createRadialGradient(epX, epY, 1, epX, epY, epHot ? 14 : 10);
        eGlow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        eGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = eGlow;
        ctx.beginPath();
        ctx.arc(epX, epY, epHot ? 14 : 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(epX, epY, epHot ? 5.2 : 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const epGyr = (ep.tau * ASTRO_HUBBLE_GYR).toFixed(1);
        drawLabel(
            `Scrub Epoch: t = ${epGyr} Gyr  ·  Cosmic Time →`,
            (lay.gx0 + lay.gx1) * 0.5,
            H - 10,
            '#64748b',
            'center',
            8.8
        );
    }

    // --- 8. CONDENSED MATTER: Bloch Crystal Lattice, Bragg Standing Waves & Band Gap ---
    const CM_CELLS = 6;
    const CM_THERMAL_SLOTS = 12;
    const CM_E_MAX = 2.46;
    const cmSim = {
        initialized: false,
        driftPhase: 0,
        thermalSlots: [],
        photoPairs: [],
        recombFlashes: [],
        photonFlash: 0,
        dragMode: null, // 'lattice' | null
        dragStartX: 0,
        dragStartVal: 0.42,
        dragMoved: false,
        hoverTarget: null, // 'lattice' | 'photon' | 'gap' | null
    };

    function initCondensedSim() {
        if (cmSim.initialized) return;
        cmSim.initialized = true;
        cmSim.thermalSlots = [];
        for (let i = 0; i < CM_THERMAL_SLOTS; i++) {
            // Thresholds distributed in (0, 1) so Boltzmann factor smoothly freezes out carriers as E_g grows
            cmSim.thermalSlots.push({
                u0: (i + 0.37) / CM_THERMAL_SLOTS,
                thresh: (i + 0.45) / (CM_THERMAL_SLOTS + 0.4),
                kSign: i % 2 === 0 ? 1 : -1,
                kOffset: ((i * 0.6180339) % 1) * 0.28,
            });
        }
    }

    function getCondensedLayout() {
        const splitX = Math.round(Math.max(W * 0.48, Math.min(700, W * 0.52)));
        const pad = W < 540 ? 12 : 20;
        const crystLeft = pad;
        const crystRight = splitX - pad;
        const crystW = Math.max(120, crystRight - crystLeft);

        const pumpW = W < 520 ? 86 : 98;
        const pumpH = 20;
        const pumpX = crystRight - pumpW;
        const pumpY = 8;

        const waveMidY = 74;
        const waveAmp = Math.max(15, Math.min(24, H * 0.076));
        const condY = Math.round(H * 0.415);
        const ionY = Math.round(H * 0.545);
        const potBaseY = H - 38;
        const potAmp = Math.max(11, Math.min(16, H * 0.050));

        const bzLeft = splitX + (W < 540 ? 14 : 26);
        const rightPad = W < 540 ? 12 : 18;
        const rightSpan = Math.max(130, W - rightPad - bzLeft);
        const dosW = Math.max(40, Math.min(92, Math.round(rightSpan * 0.22)));
        const gapCol = W < 540 ? 10 : 14;
        const bzRight = W - rightPad - dosW - gapCol;
        const dosLeft = bzRight + gapCol;
        const dosRight = W - rightPad;
        const plotTop = 30;
        const plotBot = H - 34;
        const plotMidY = (plotTop + plotBot) * 0.5;

        return {
            splitX,
            crystLeft, crystRight, crystW,
            pumpX, pumpY, pumpW, pumpH,
            waveMidY, waveAmp,
            condY, ionY,
            potBaseY, potAmp,
            bzLeft, bzRight,
            dosLeft, dosRight, dosW,
            plotTop, plotBot, plotMidY,
        };
    }

    function triggerCondensedPhotonPulse() {
        initCondensedSim();
        cmSim.photonFlash = 1.15;
        const spawnCount = 7;
        for (let i = 0; i < spawnCount; i++) {
            const side = i % 2 === 0 ? 1 : -1;
            const kJitter = 0.72 + ((i * 0.37) % 0.26); // Near zone-boundary direct gap k ≈ ±π/a
            cmSim.photoPairs.push({
                uE: ((i + 0.25) / spawnCount + Math.random() * 0.08) % 1,
                uH: ((i + 0.25) / spawnCount + Math.random() * 0.08) % 1,
                kU: side * kJitter, // k / (π/a) in [-1, 1]
                life: 0,
                maxLife: 4.4 + (i % 3) * 0.85,
            });
        }
        if (cmSim.photoPairs.length > 22) {
            cmSim.photoPairs.splice(0, cmSim.photoPairs.length - 22);
        }
        updateTelemetryForDomain(targetVal);
    }

    function evalCondensedDos(E, delta) {
        // Exact 1D Peierls-Bloch density of states g(E) ∝ |E| / √((E² - Δ²)(4t² + Δ² - E²)):
        // Strictly zero inside the forbidden Bragg band gap |E| < Δ, with van Hove singularities at band edges!
        const absE = Math.abs(E);
        if (delta > 0.015 && absE < delta) return 0;
        const eTop = Math.sqrt(4 + delta * delta);
        if (absE > eTop + 0.06) return 0;
        const e2 = absE * absE;
        const d2 = delta * delta;
        const top2 = 4 + d2;
        const eta2 = 0.018;
        const lower = Math.max(0, e2 - d2) + eta2;
        const upper = Math.max(0, top2 - e2) + eta2 * 2.2;
        const edgeFade = absE > eTop ? Math.exp(-Math.pow((absE - eTop) / 0.035, 2)) : 1.0;
        return ((absE + 0.06) / Math.sqrt(lower * upper)) * edgeFade;
    }

    function renderCondensedMatter(delta, dt, t) {
        initCondensedSim();
        const lay = getCondensedLayout();

        // Physical transport & excitation scales
        // Band gap E_g = 2Δ; thermal Boltzmann factor exp(-E_g / 2k_BT_eff)
        const eGap = 2 * delta;
        const braggLock = delta / Math.sqrt(delta * delta + 0.28 * 0.28); // 0 = pure running wave, →1 = Bragg standing wave
        const mobilityFactor = 1 / Math.sqrt(1 + Math.pow(delta / 0.34, 2)); // Group-velocity suppression as bands flatten
        const boltzmann = Math.exp(-eGap / 0.52); // 1.0 at Δ=0, ~0.20 at Δ=0.42, ~0.014 at Δ=1.10

        if (dt > 0) {
            cmSim.driftPhase = (cmSim.driftPhase + dt * (0.24 + 0.58 * mobilityFactor)) % 1;
            if (cmSim.photonFlash > 0) {
                cmSim.photonFlash = Math.max(0, cmSim.photonFlash - dt);
            }

            // Advance photo-excited electron-hole pairs & relax intraband toward direct zone-edge valleys k → ±π/a
            const driftSpeed = 0.13 + 0.22 * mobilityFactor;
            for (let i = cmSim.photoPairs.length - 1; i >= 0; i--) {
                const p = cmSim.photoPairs[i];
                p.life += dt;
                p.uE = (p.uE + dt * driftSpeed) % 1;
                p.uH = (p.uH - dt * driftSpeed * 0.82 + 1) % 1;
                const valley = (p.kU >= 0 ? 1 : -1) * 0.95;
                p.kU += (valley - p.kU) * Math.min(1, dt * 1.45);

                if (p.life >= p.maxLife) {
                    if (delta >= 0.035) {
                        const rx = lay.crystLeft + p.uE * lay.crystW;
                        cmSim.recombFlashes.push({
                            x: rx,
                            yTop: lay.condY,
                            yBot: lay.ionY,
                            life: 0.55,
                        });
                    }
                    cmSim.photoPairs.splice(i, 1);
                    updateTelemetryForDomain(targetVal);
                }
            }

            for (let i = cmSim.recombFlashes.length - 1; i >= 0; i--) {
                cmSim.recombFlashes[i].life -= dt;
                if (cmSim.recombFlashes[i].life <= 0) cmSim.recombFlashes.splice(i, 1);
            }
        }

        // Count active intrinsic thermal carriers
        let activeThermal = 0;
        for (let i = 0; i < cmSim.thermalSlots.length; i++) {
            if (cmSim.thermalSlots[i].thresh < boltzmann) activeThermal++;
        }

        // Divider between Left Lens (Real-Space Crystal) and Right Lens (k-Space Brillouin Zone + DOS)
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.splitX, 12);
        ctx.lineTo(lay.splitX, H - 12);
        ctx.stroke();
        ctx.restore();

        // =====================================================================
        // LEFT LENS: REAL-SPACE BLOCH CRYSTAL, STANDING WAVE & e⁻/h⁺ TRANSPORT
        // =====================================================================
        const leftHdrRoom = lay.pumpX - lay.crystLeft;
        const leftHdr = leftHdrRoom < 145
            ? 'BLOCH CRYSTAL'
            : (leftHdrRoom < 250 ? 'BLOCH CRYSTAL · ψ_k(x)' : 'REAL-SPACE BLOCH CRYSTAL  ·  ψ_k(x) = u_k(x)e^{ikx}');
        drawLabel(leftHdr, lay.crystLeft, 19, '#94a3b8', 'left', 9.8);

        // Interactive [☀ Pump hν] optical excitation button in top-right of Left Lens
        const pumpHot = cmSim.hoverTarget === 'photon' || cmSim.photonFlash > 0.25;
        ctx.save();
        ctx.fillStyle = pumpHot ? 'rgba(251, 191, 36, 0.20)' : 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = pumpHot ? 'rgba(251, 191, 36, 0.92)' : 'rgba(251, 191, 36, 0.42)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(lay.pumpX, lay.pumpY, lay.pumpW, lay.pumpH, 5);
        else ctx.rect(lay.pumpX, lay.pumpY, lay.pumpW, lay.pumpH);
        ctx.fill();
        ctx.stroke();
        drawLabel('☀ Pump hν ≥ E_g', lay.pumpX + lay.pumpW * 0.5, lay.pumpY + 13.5, '#fde68a', 'center', 9.2);
        ctx.restore();

        // 1. Upper Track: Bloch Wavefunction Re[ψ(x,t)] & Bragg Standing-Wave Probability |ψ|²
        // Baseline for Bloch wave track
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.crystLeft, lay.waveMidY);
        ctx.lineTo(lay.crystRight, lay.waveMidY);
        ctx.stroke();

        const cellW = lay.crystW / CM_CELLS;
        const dimerShift = Math.min(0.135, (delta / 1.25) * 0.135); // Sublattice A-B Peierls dimerization

        // Probability density envelope |ψ_-(x,t)|² (shaded above waveMidY)
        // Running wave e^{i(πx/a - ωt)} smoothly locks into Bragg standing wave cos(πx/a - π/2) centered on A-dimers
        const runWeight = 1 - braggLock;
        const standWeight = braggLock;
        const omegaT = t * 4.4;

        ctx.save();
        ctx.beginPath();
        const waveSteps = 180;
        for (let s = 0; s <= waveSteps; s++) {
            const u = s / waveSteps; // [0, 1] across CM_CELLS unit cells
            const cellPhase = u * CM_CELLS * Math.PI * 2; // 2π per unit cell a (so ka = π corresponds to half-frequency π per cell, wait: zone boundary k = π/a has wavelength 2a, or for diatomic cell period a, k = π/a modulates at cos(π x / a))
            const kxZone = u * CM_CELLS * Math.PI; // k = π/a -> phase advances π per unit cell a
            // Valence bonding wave peaks on A-B dimer bond centers (u_cell ≈ 0.5)
            const reRun = Math.cos(kxZone - omegaT);
            const imRun = Math.sin(kxZone - omegaT);
            const standBond = Math.sin(kxZone); // Peaks at u_cell = 0.5 (covalent dimer center)
            const rePsi = runWeight * reRun + standWeight * standBond * Math.cos(omegaT * 0.35);
            const imPsi = runWeight * imRun + standWeight * standBond * Math.sin(omegaT * 0.35);
            const prob = Math.min(1.25, rePsi * rePsi + imPsi * imPsi);

            const px = lay.crystLeft + u * lay.crystW;
            const py = lay.waveMidY - prob * lay.waveAmp * 0.88;
            if (s === 0) ctx.moveTo(lay.crystLeft, lay.waveMidY);
            ctx.lineTo(px, py);
        }
        ctx.lineTo(lay.crystRight, lay.waveMidY);
        ctx.closePath();
        ctx.fillStyle = delta < 0.05 ? 'rgba(56, 189, 248, 0.20)' : 'rgba(56, 189, 248, 0.15)';
        ctx.fill();

        // Real part Re[ψ_-(x, t)] oscillating waveform
        ctx.beginPath();
        ctx.strokeStyle = delta < 0.05 ? 'rgba(125, 211, 252, 0.95)' : 'rgba(56, 189, 248, 0.88)';
        ctx.lineWidth = 1.75;
        for (let s = 0; s <= waveSteps; s++) {
            const u = s / waveSteps;
            const kxZone = u * CM_CELLS * Math.PI;
            const rePsi = runWeight * Math.cos(kxZone - omegaT) + standWeight * Math.sin(kxZone) * Math.cos(omegaT * 0.75);
            const px = lay.crystLeft + u * lay.crystW;
            const py = lay.waveMidY - rePsi * lay.waveAmp * 0.82;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // If photo-excited or narrow-gap excited, overlay faint antibonding conduction standing wave |ψ_+(x)|² (nodes on bonds, peaks at cell edges)
        const excAmp = Math.min(1, cmSim.photoPairs.length * 0.12 + (delta > 0.03 ? boltzmann * 0.45 : 0));
        if (excAmp > 0.06 && delta > 0.03) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${(0.25 + 0.55 * excAmp).toFixed(3)})`;
            ctx.setLineDash([3, 3]);
            ctx.lineWidth = 1.3;
            for (let s = 0; s <= waveSteps; s++) {
                const u = s / waveSteps;
                const kxZone = u * CM_CELLS * Math.PI;
                const probAnti = Math.pow(Math.cos(kxZone), 2);
                const px = lay.crystLeft + u * lay.crystW;
                const py = lay.waveMidY - probAnti * lay.waveAmp * 0.78 * excAmp;
                if (s === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();
            ctx.setLineDash([]);
        }
        ctx.restore();

        const waveCaption = delta < 0.04
            ? 'Travelling Metallic Bloch Wave (v_g = ∂E/ℏ∂k ≠ 0)'
            : (delta < 0.78
                ? 'Partial Bragg Reflection + Excited Conduction States'
                : 'Pinned Bragg Standing Wave ψ₋ (v_g → 0 at k = ±π/a)');
        drawLabel(waveCaption, lay.crystLeft, lay.waveMidY - lay.waveAmp - 6, delta < 0.04 ? '#7dd3fc' : '#cbd5e1', 'left', 9.0);

        // 2. Photon Optical Pump Wavelets (when clicked)
        if (cmSim.photonFlash > 0) {
            const prog = 1 - cmSim.photonFlash / 1.15;
            const alphaP = Math.sin(Math.min(1, cmSim.photonFlash / 1.15) * Math.PI);
            ctx.save();
            ctx.strokeStyle = `rgba(251, 191, 36, ${(0.85 * alphaP).toFixed(3)})`;
            ctx.lineWidth = 1.7;
            for (let r = 0; r < 3; r++) {
                const rx0 = lay.crystLeft + lay.crystW * (0.22 + r * 0.27);
                const ry0 = lay.pumpY + 22 + prog * 26;
                ctx.beginPath();
                for (let s = 0; s <= 24; s++) {
                    const u = s / 24;
                    const wx = rx0 - 18 * (1 - u) + Math.sin(u * Math.PI * 5 - t * 18) * 3.5;
                    const wy = ry0 + u * (lay.ionY - 22 - ry0);
                    if (s === 0) ctx.moveTo(wx, wy);
                    else ctx.lineTo(wx, wy);
                }
                ctx.stroke();
            }
            ctx.restore();
        }

        // 3. Electric Bias Indicator & Conduction / Valence Channel Guides
        drawLabel('E_bias ← (e⁻ drift → , h⁺ drift ←)', lay.crystRight, lay.condY - 14, '#64748b', 'right', 8.8);
        ctx.strokeStyle = 'rgba(100, 255, 218, 0.11)';
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(lay.crystLeft, lay.condY);
        ctx.lineTo(lay.crystRight, lay.condY);
        ctx.stroke();
        ctx.setLineDash([]);

        // 4. Periodic Crystal Ion Chain (Sublattice A & B Dimerizing Cores + Covalent Bonds)
        const latticeHot = cmSim.hoverTarget === 'lattice' || cmSim.dragMode === 'lattice';
        const ionPositions = [];
        for (let c = 0; c < CM_CELLS; c++) {
            // Acoustic phonon micro-jiggle
            const phA = prefersReduced ? 0 : Math.sin(t * 5.2 + c * 1.15) * 1.25;
            const phB = prefersReduced ? 0 : Math.sin(t * 5.2 + c * 1.15 + 0.9) * 1.25;
            const xA = lay.crystLeft + (c + 0.25 + dimerShift) * cellW + phA;
            const xB = lay.crystLeft + (c + 0.75 - dimerShift) * cellW + phB;
            ionPositions.push({ xA, xB, c });

            // Intra-cell A-B dimer covalent bond (strengthens as Δ/t opens gap)
            ctx.save();
            const intraAlpha = 0.20 + 0.58 * Math.min(1, delta / 0.95);
            ctx.strokeStyle = `rgba(56, 189, 248, ${intraAlpha.toFixed(3)})`;
            ctx.lineWidth = 2.0 + 2.8 * Math.min(1, delta / 0.95);
            ctx.beginPath();
            ctx.moveTo(xA, lay.ionY);
            ctx.lineTo(xB, lay.ionY);
            ctx.stroke();

            // Inter-cell bond to next cell's A ion (weakens as Peierls dimerization increases)
            if (c < CM_CELLS - 1) {
                const phNextA = prefersReduced ? 0 : Math.sin(t * 5.2 + (c + 1) * 1.15) * 1.25;
                const xNextA = lay.crystLeft + (c + 1 + 0.25 + dimerShift) * cellW + phNextA;
                const interAlpha = Math.max(0.06, 0.24 - 0.17 * Math.min(1, delta / 0.95));
                ctx.strokeStyle = `rgba(148, 163, 184, ${interAlpha.toFixed(3)})`;
                ctx.lineWidth = Math.max(0.9, 2.0 - 1.0 * Math.min(1, delta / 0.95));
                ctx.beginPath();
                ctx.moveTo(xB, lay.ionY);
                ctx.lineTo(xNextA, lay.ionY);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Draw Ion Cores (Sublattice A & B)
        for (let c = 0; c < ionPositions.length; c++) {
            const { xA, xB } = ionPositions[c];
            for (const [ix, sub] of [[xA, 'A'], [xB, 'B']]) {
                const rIon = sub === 'A' ? 6.4 + Math.min(1.3, delta * 1.1) : 6.0;
                // Halo
                const grad = ctx.createRadialGradient(ix, lay.ionY, 1, ix, lay.ionY, rIon * 2.1);
                if (sub === 'A') {
                    grad.addColorStop(0, 'rgba(251, 191, 36, 0.36)');
                    grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
                } else {
                    grad.addColorStop(0, 'rgba(148, 163, 184, 0.30)');
                    grad.addColorStop(1, 'rgba(148, 163, 184, 0)');
                }
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(ix, lay.ionY, rIon * 2.1, 0, Math.PI * 2);
                ctx.fill();

                // Core sphere
                ctx.fillStyle = sub === 'A' ? '#1e293b' : '#0f172a';
                ctx.strokeStyle = latticeHot
                    ? '#fde68a'
                    : (sub === 'A' ? 'rgba(251, 191, 36, 0.88)' : 'rgba(148, 163, 184, 0.75)');
                ctx.lineWidth = latticeHot ? 1.8 : 1.4;
                ctx.beginPath();
                ctx.arc(ix, lay.ionY, rIon, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                drawLabel('+', ix, lay.ionY + 3.3, sub === 'A' ? '#fde68a' : '#cbd5e1', 'center', 9.2);
            }
        }

        // Sublattice Peierls Dimer Drag Caliper under central unit cell
        const midCell = ionPositions[Math.floor(CM_CELLS / 2)];
        if (midCell) {
            const calY = lay.ionY + 18;
            ctx.save();
            ctx.strokeStyle = latticeHot ? '#fde68a' : 'rgba(251, 191, 36, 0.55)';
            ctx.lineWidth = latticeHot ? 1.5 : 1.1;
            ctx.beginPath();
            ctx.moveTo(midCell.xA, calY - 4);
            ctx.lineTo(midCell.xA, calY + 2);
            ctx.moveTo(midCell.xB, calY - 4);
            ctx.lineTo(midCell.xB, calY + 2);
            ctx.moveTo(midCell.xA, calY - 1);
            ctx.lineTo(midCell.xB, calY - 1);
            ctx.stroke();
            drawLabel(
                latticeHot ? `⇄ Drag Dimer Δ/t = ${delta.toFixed(2)}` : `⇄ Dimer Δ/t`,
                (midCell.xA + midCell.xB) * 0.5,
                calY + 11,
                latticeHot ? '#fde68a' : '#94a3b8',
                'center',
                8.8
            );
            ctx.restore();
        }

        // 5. Live Charge Carriers: Metallic Fermi Stream, Thermal e⁻/h⁺ Pairs, and Photo-Injected e⁻/h⁺ Pairs
        const drawConductionElectron = (px, py, isPhoto) => {
            ctx.save();
            const glow = ctx.createRadialGradient(px, py, 0.5, px, py, isPhoto ? 9.5 : 7.5);
            glow.addColorStop(0, isPhoto ? 'rgba(253, 224, 71, 0.85)' : accent(0.85));
            glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(px, py, isPhoto ? 9.5 : 7.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = isPhoto ? '#fef08a' : '#a7f3d0';
            ctx.beginPath();
            ctx.arc(px, py, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        };

        const drawValenceHole = (px, py, isPhoto) => {
            ctx.save();
            ctx.strokeStyle = isPhoto ? '#fb923c' : 'rgba(251, 146, 60, 0.88)';
            ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
            ctx.lineWidth = 1.65;
            ctx.beginPath();
            ctx.arc(px, py, 3.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        };

        if (delta < 0.045) {
            // Gapless metallic regime: dense delocalized Fermi conduction stream gliding smoothly across lattice
            const nMetal = 14;
            for (let i = 0; i < nMetal; i++) {
                const u = (i / nMetal + cmSim.driftPhase) % 1;
                const px = lay.crystLeft + u * lay.crystW;
                const py = lay.condY + Math.sin(u * CM_CELLS * Math.PI * 2) * 3.2;
                drawConductionElectron(px, py, false);
            }
        } else {
            // Intrinsic thermally activated electron-hole pairs (freeze out exponentially as E_g = 2Δ widens)
            for (let i = 0; i < cmSim.thermalSlots.length; i++) {
                const sl = cmSim.thermalSlots[i];
                if (sl.thresh >= boltzmann) continue;
                const uE = (sl.u0 + cmSim.driftPhase) % 1;
                const uH = (sl.u0 - cmSim.driftPhase * 0.78 + 2) % 1;
                const ex = lay.crystLeft + uE * lay.crystW;
                const hx = lay.crystLeft + uH * lay.crystW;
                drawConductionElectron(ex, lay.condY + Math.sin(uE * Math.PI * 12) * 2.4, false);
                drawValenceHole(hx, lay.ionY - 9, false);
            }

            // Localized covalent valence electron clouds around A-B dimers when insulating
            const locAlpha = Math.min(0.65, delta * 0.58);
            if (locAlpha > 0.08) {
                for (let c = 0; c < ionPositions.length; c++) {
                    const midX = (ionPositions[c].xA + ionPositions[c].xB) * 0.5;
                    const jitter = prefersReduced ? 0 : Math.sin(t * 6.5 + c * 1.7) * (1.8 * (1 - braggLock * 0.75));
                    ctx.fillStyle = `rgba(56, 189, 248, ${locAlpha.toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(midX + jitter, lay.ionY, 2.5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        // Photo-excited photoconductive e⁻ / h⁺ pairs (work in every regime, including Wide-Gap Insulator!)
        for (let i = 0; i < cmSim.photoPairs.length; i++) {
            const p = cmSim.photoPairs[i];
            const ex = lay.crystLeft + p.uE * lay.crystW;
            const hx = lay.crystLeft + p.uH * lay.crystW;
            drawConductionElectron(ex, lay.condY - 2 + Math.sin(p.uE * Math.PI * 10) * 2.2, true);
            drawValenceHole(hx, lay.ionY - 9, true);
        }

        // Radiative electron-hole recombination flashes (e⁻ drops back to valence hole emitting hν)
        for (let i = 0; i < cmSim.recombFlashes.length; i++) {
            const fl = cmSim.recombFlashes[i];
            const a = Math.max(0, fl.life / 0.55);
            ctx.save();
            ctx.strokeStyle = `rgba(251, 191, 36, ${(a * 0.85).toFixed(3)})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(fl.x, fl.yTop + 3);
            ctx.lineTo(fl.x, fl.yBot - 8);
            ctx.stroke();
            ctx.fillStyle = `rgba(254, 240, 138, ${(a * 0.75).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(fl.x, (fl.yTop + fl.yBot) * 0.5, 4.5 * (1.2 - a * 0.5), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // 6. Lower Track: Periodic Crystal Potential Landscape V(x) phase-locked to Sublattice A & B Dimers
        // Attractive ionic wells at u_A = 0.25 + dimerShift and u_B = 0.75 - dimerShift merge into a deep covalent
        // bonding valley at u_cell = 0.50 directly beneath |ψ_-(x)|² = sin²(πx/a), while raising barriers at u_cell = 0, 1!
        ctx.save();
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.56)';
        ctx.lineWidth = 1.45;
        const uA = 0.25 + dimerShift;
        const uB = 0.75 - dimerShift;
        for (let s = 0; s <= 180; s++) {
            const u = s / 180;
            const uCell = (u * CM_CELLS) % 1;
            const sA = Math.sin(Math.PI * (uCell - uA));
            const sB = Math.sin(Math.PI * (uCell - uB));
            const vRaw = -1 / (1 + 5.5 * sA * sA) - 1 / (1 + 5.5 * sB * sB); // Negative at attractive ionic troughs
            const vEnergy = (vRaw + 0.78) * 1.35; // V(x) < 0 at attractive wells => py = potBaseY - V·amp dips downward
            const px = lay.crystLeft + u * lay.crystW;
            const py = lay.potBaseY - vEnergy * lay.potAmp;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();
        if (lay.crystW >= 265) {
            drawLabel(
                lay.crystW < 340 ? 'Potential V(x + a) = V(x)' : 'Periodic Lattice Potential V(x + a) = V(x)',
                lay.crystLeft,
                H - 10,
                '#64748b',
                'left',
                8.9
            );
        }

        const carrierCount = (delta < 0.045 ? 14 : activeThermal) + cmSim.photoPairs.length;
        const jNorm = Math.min(1.0, (carrierCount / 14) * mobilityFactor);
        drawLabel(
            lay.crystW < 230 ? `J: ${(jNorm * 100).toFixed(0)}%` : `Drift Current J ∝ n·v_g: ${(jNorm * 100).toFixed(0)}%`,
            lay.crystRight,
            H - 10,
            jNorm > 0.15 ? accent(0.95) : '#94a3b8',
            'right',
            9.2
        );
        ctx.restore();

        // =====================================================================
        // RIGHT LENS: 1ST BRILLOUIN ZONE E_±(k) & VAN HOVE DENSITY OF STATES g(E)
        // =====================================================================
        const bzW = Math.max(76, lay.bzRight - lay.bzLeft);
        const bzMidX = (lay.bzLeft + lay.bzRight) * 0.5;
        const halfPlotH = (lay.plotBot - lay.plotTop) * 0.5;
        const yOfE = (E) => lay.plotMidY - (E / CM_E_MAX) * halfPlotH;
        const xOfK = (uK) => bzMidX + uK * (bzW * 0.5); // uK = ka/π in [-1, 1]

        drawLabel(bzW < 185 ? 'BRILLOUIN E_±(k)' : '1ST BRILLOUIN ZONE E_±(k)', lay.bzLeft, 19, '#94a3b8', 'left', 9.8);
        drawLabel(lay.dosW < 58 ? 'g(E)' : 'DOS g(E)', lay.dosLeft, 19, '#94a3b8', 'left', 9.5);

        // Zone boundary lines k = -π/a, 0, +π/a & Fermi level E_F = 0
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(lay.bzLeft, lay.plotTop);
        ctx.lineTo(lay.bzLeft, lay.plotBot);
        ctx.moveTo(lay.bzRight, lay.plotTop);
        ctx.lineTo(lay.bzRight, lay.plotBot);
        ctx.moveTo(lay.bzLeft, lay.plotMidY);
        ctx.lineTo(lay.dosRight, lay.plotMidY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Center k = 0 axis
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
        ctx.beginPath();
        ctx.moveTo(bzMidX, lay.plotTop);
        ctx.lineTo(bzMidX, lay.plotBot);
        ctx.moveTo(lay.dosLeft, lay.plotTop);
        ctx.lineTo(lay.dosLeft, lay.plotBot);
        ctx.stroke();

        // Shaded Forbidden Band Gap [-Δ, +Δ] spanning BOTH E(k) and DOS g(E)
        const yGapTop = yOfE(delta);
        const yGapBot = yOfE(-delta);
        if (delta > 0.015) {
            const gapHot = cmSim.hoverTarget === 'gap' || cmSim.photonFlash > 0.2;
            ctx.fillStyle = gapHot ? 'rgba(251, 191, 36, 0.16)' : accent(0.10);
            ctx.fillRect(lay.bzLeft, yGapTop, lay.dosRight - lay.bzLeft, yGapBot - yGapTop);

            // Dashed conduction & valence band-edge horizons
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(lay.bzLeft, yGapTop);
            ctx.lineTo(lay.dosRight, yGapTop);
            ctx.moveTo(lay.bzLeft, yGapBot);
            ctx.lineTo(lay.dosRight, yGapBot);
            ctx.stroke();
            ctx.setLineDash([]);

            // Double-headed Band Gap caliper at k = +π/a
            const calX = lay.bzRight - 6;
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(calX, yGapTop + 2);
            ctx.lineTo(calX, yGapBot - 2);
            ctx.stroke();
            drawLabel(`E_g = ${(2 * delta).toFixed(2)} t`, bzMidX, lay.plotMidY + 3.5, '#fde68a', 'center', 10.0);
        } else {
            drawLabel('Gapless Metallic Crossing (E_g = 0)', bzMidX, lay.plotMidY - 7, '#7dd3fc', 'center', 9.5);
        }

        // Faint dashed gapless metallic reference ±2 cos(ka/2) when gap is open
        if (delta > 0.05) {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.20)';
            ctx.setLineDash([2, 3]);
            ctx.lineWidth = 1.1;
            for (const sgn of [1, -1]) {
                ctx.beginPath();
                for (let i = 0; i <= 100; i++) {
                    const uK = (i / 100) * 2 - 1;
                    const e0 = sgn * 2 * Math.cos(uK * Math.PI * 0.5);
                    const px = xOfK(uK);
                    const py = yOfE(e0);
                    if (i === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.stroke();
            }
            ctx.setLineDash([]);
        }

        // Filled Valence Band Fermi Sea shading under E_-(k)
        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
            const uK = (i / 140) * 2 - 1;
            const c = Math.cos(uK * Math.PI * 0.5);
            const eVal = -Math.sqrt(4 * c * c + delta * delta);
            const px = xOfK(uK);
            const py = yOfE(eVal);
            if (i === 0) ctx.moveTo(px, lay.plotBot);
            ctx.lineTo(px, py);
        }
        ctx.lineTo(lay.bzRight, lay.plotBot);
        ctx.closePath();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.13)';
        ctx.fill();

        // Exact Conduction E_+(k) and Valence E_-(k) Dispersion Curves
        for (const band of [1, -1]) {
            ctx.beginPath();
            ctx.strokeStyle = band > 0 ? accent(0.96) : 'rgba(56, 189, 248, 0.92)';
            ctx.lineWidth = 2.25;
            for (let i = 0; i <= 150; i++) {
                const uK = (i / 150) * 2 - 1;
                const c = Math.cos(uK * Math.PI * 0.5);
                const ek = band * Math.sqrt(4 * c * c + delta * delta);
                const px = xOfK(uK);
                const py = yOfE(ek);
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();
        }

        // Optical hν vertical k-space transition arrows across direct zone-boundary gap
        if (cmSim.photonFlash > 0) {
            const aP = Math.min(1, cmSim.photonFlash / 0.8);
            ctx.strokeStyle = `rgba(251, 191, 36, ${(0.9 * aP).toFixed(3)})`;
            ctx.lineWidth = 1.6;
            for (const uK of [-0.88, 0.88]) {
                const c = Math.cos(uK * Math.PI * 0.5);
                const ek = Math.sqrt(4 * c * c + delta * delta);
                const px = xOfK(uK);
                const y1 = yOfE(-ek) - 3;
                const y2 = yOfE(ek) + 4;
                ctx.beginPath();
                ctx.moveTo(px, y1);
                ctx.lineTo(px, y2);
                ctx.lineTo(px - 3.5, y2 + 5);
                ctx.moveTo(px, y2);
                ctx.lineTo(px + 3.5, y2 + 5);
                ctx.stroke();
            }
        }

        // Live k-space carrier markers on E_-(k) and E_+(k)
        // Full valence sea states (subtle filled blue dots)
        const nKVal = 13;
        for (let i = 0; i < nKVal; i++) {
            let uK = -0.94 + (i / (nKVal - 1)) * 1.88 + (cmSim.driftPhase - 0.5) * 0.14;
            if (uK > 1) uK -= 2;
            if (uK < -1) uK += 2;
            const c = Math.cos(uK * Math.PI * 0.5);
            const eVal = -Math.sqrt(4 * c * c + delta * delta);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
            ctx.beginPath();
            ctx.arc(xOfK(uK), yOfE(eVal), 2.3, 0, Math.PI * 2);
            ctx.fill();
        }

        // Active conduction electrons & valence holes near k = ±π/a in k-space
        if (delta < 0.045) {
            // Gapless crossing states sweeping smoothly across E_F = 0 at k = ±π/a
            for (let i = 0; i < 6; i++) {
                const sgn = i % 2 === 0 ? 1 : -1;
                const uK = sgn * (0.72 + ((i * 0.11 + cmSim.driftPhase * 0.28) % 0.27));
                const c = Math.cos(uK * Math.PI * 0.5);
                const ek = (i < 3 ? 1 : -1) * Math.sqrt(4 * c * c + delta * delta);
                drawConductionElectron(xOfK(uK), yOfE(ek), false);
            }
        } else {
            // Thermally activated e⁻/h⁺ near zone-edge pockets k ≈ ±π/a
            let shownTh = 0;
            for (let i = 0; i < cmSim.thermalSlots.length && shownTh < 6; i++) {
                const sl = cmSim.thermalSlots[i];
                if (sl.thresh >= boltzmann) continue;
                shownTh++;
                const uK = sl.kSign * (0.98 - sl.kOffset);
                const c = Math.cos(uK * Math.PI * 0.5);
                const ek = Math.sqrt(4 * c * c + delta * delta);
                drawConductionElectron(xOfK(uK), yOfE(ek), false);
                drawValenceHole(xOfK(uK), yOfE(-ek), false);
            }
        }

        // Photo-excited e⁻/h⁺ pairs in k-space
        for (let i = 0; i < Math.min(8, cmSim.photoPairs.length); i++) {
            const p = cmSim.photoPairs[i];
            const c = Math.cos(p.kU * Math.PI * 0.5);
            const ek = Math.sqrt(4 * c * c + delta * delta);
            drawConductionElectron(xOfK(p.kU), yOfE(ek), true);
            drawValenceHole(xOfK(p.kU), yOfE(-ek), true);
        }

        // Pixel-Aligned 1D Van Hove Density of States g(E) sub-panel on far right
        const dosSamples = 160;
        const dosVals = new Float32Array(dosSamples + 1);
        let maxDos = 0.8;
        for (let s = 0; s <= dosSamples; s++) {
            const E = CM_E_MAX - (s / dosSamples) * (2 * CM_E_MAX);
            const gVal = evalCondensedDos(E, delta);
            dosVals[s] = gVal;
            if (gVal > maxDos) maxDos = gVal;
        }

        // Filled DOS curve
        ctx.beginPath();
        ctx.moveTo(lay.dosLeft, lay.plotTop);
        for (let s = 0; s <= dosSamples; s++) {
            const E = CM_E_MAX - (s / dosSamples) * (2 * CM_E_MAX);
            const py = yOfE(E);
            const px = lay.dosLeft + (dosVals[s] / maxDos) * (lay.dosW - 4);
            ctx.lineTo(px, py);
        }
        ctx.lineTo(lay.dosLeft, lay.plotBot);
        ctx.closePath();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.fill();

        ctx.beginPath();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.45;
        for (let s = 0; s <= dosSamples; s++) {
            const E = CM_E_MAX - (s / dosSamples) * (2 * CM_E_MAX);
            const py = yOfE(E);
            const px = lay.dosLeft + (dosVals[s] / maxDos) * (lay.dosW - 4);
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Brillouin Zone & DOS axis labels
        drawLabel('E_+(k)', lay.bzLeft + 5, yOfE(Math.sqrt(1 + delta * delta)) - 7, accent(0.95), 'left', 9.2);
        drawLabel('E_−(k)', lay.bzLeft + 5, yOfE(-Math.sqrt(1 + delta * delta)) + 14, '#38bdf8', 'left', 9.2);
        drawLabel('E_F', lay.dosRight, lay.plotMidY - 4, '#64748b', 'right', 8.6);
        drawLabel('−π/a', lay.bzLeft, H - 10, '#64748b', 'center', 9.4);
        drawLabel('0', bzMidX, H - 10, '#64748b', 'center', 9.4);
        drawLabel('+π/a', lay.bzRight, H - 10, '#64748b', 'center', 9.4);
        drawLabel('Van Hove', (lay.dosLeft + lay.dosRight) * 0.5, H - 10, '#64748b', 'center', 8.8);
        ctx.restore();
    }

    // --- 9. STANDARD MODEL: 3D Mexican-Hat Higgs Vacuum & Electroweak Mass Generation ---
    const SM_LAMBDA = 0.55;
    const SM_V0_DIM = Math.sqrt(0.90 / SM_LAMBDA); // ≈ 1.2792 at μ² = -0.90 (v = 246.22 GeV)
    const SM_V_TOP = 0.48; // Equipotential upper brim height
    const SM_CAM_AZ = 0.36;
    const SM_SPECIES = [
        { key: 'gamma', sym: 'γ', name: 'Photon', mRef: 0.0, color: '#7dd3fc', pRef: 95 },
        { key: 'tau', sym: 'τ⁻', name: 'Tau Lepton', mRef: 1.78, color: '#34d399', pRef: 5.2 },
        { key: 'wz', sym: 'W/Z', name: 'Weak Bosons', mRef: 91.19, color: '#a78bfa', pRef: 95 },
        { key: 'top', sym: 't', name: 'Top Quark', mRef: 172.69, color: '#fbbf24', pRef: 95 },
    ];

    const smSim = {
        initialized: false,
        lastMu2: -0.90,
        phi1: SM_V0_DIM * 1.14,
        phi2: 0.12,
        v1: -0.18,
        v2: 0.62,
        trail: [],
        lanePos: [0.12, 0.12, 0.12, 0.12],
        raceFlash: 0,
        perchFlash: 0,
        dragMode: null, // 'field' | null
        lastDragTime: 0,
        hoverTarget: null, // 'field' | 'perch' | 'race' | null
    };

    function smPotential(r, mu2) {
        const r2 = r * r;
        return 0.5 * mu2 * r2 + 0.25 * SM_LAMBDA * r2 * r2;
    }

    function smRimRadius(mu2) {
        // Exact outer radius where V(r_rim) = SM_V_TOP so the 3D brim never clips vertically
        const disc = Math.sqrt(Math.max(0, mu2 * mu2 + 4 * SM_LAMBDA * SM_V_TOP));
        const r2 = Math.max(0.35, (-mu2 + disc) / SM_LAMBDA);
        return Math.sqrt(r2);
    }

    function smVevDim(mu2) {
        return mu2 < 0 ? Math.sqrt(-mu2 / SM_LAMBDA) : 0;
    }

    function smVevGev(mu2) {
        return 246.22 * (smVevDim(mu2) / SM_V0_DIM);
    }

    function getStandardModelLayout() {
        const splitX = Math.round(Math.max(W * 0.48, Math.min(685, W * 0.50)));
        const pad = W < 540 ? 12 : 18;
        const leftX0 = pad;
        const leftX1 = splitX - pad;
        const leftW = Math.max(130, leftX1 - leftX0);

        const hatCx = (leftX0 + leftX1) * 0.5;
        const hatCy = Math.round(H * 0.485);
        // Max possible r_rim at μ² = -1.40 is ~2.38; lifted hatCy keeps both back brim & -1.40 front trough clear of captions
        const scaleR = Math.min((leftW * 0.44) / 2.38, Math.max(52, H * 0.305));
        const tiltY = 0.34;
        const scaleV = Math.min(58, H * 0.192);

        const perchW = W < 520 ? 92 : 104;
        const perchH = 20;
        const perchX = leftX1 - perchW;
        const perchY = 8;

        const rightX0 = splitX + (W < 540 ? 14 : 22);
        const rightX1 = W - pad;
        const rightW = Math.max(130, rightX1 - rightX0);

        const raceBtnW = W < 520 ? 84 : 92;
        const raceBtnH = 20;
        const raceBtnX = rightX1 - raceBtnW;
        const raceBtnY = 8;

        const chLeft = rightX0;
        const chRight = rightX1;
        const chTop = 34;
        const chBot = Math.round(H * 0.655);

        const barTop = chBot + 18;
        const barBot = H - 14;

        return {
            splitX,
            leftX0, leftX1, leftW,
            hatCx, hatCy, scaleR, tiltY, scaleV,
            perchX, perchY, perchW, perchH,
            rightX0, rightX1, rightW,
            raceBtnX, raceBtnY, raceBtnW, raceBtnH,
            chLeft, chRight, chTop, chBot,
            barTop, barBot,
        };
    }

    function projectHiggsPoint(p1, p2, mu2, lay) {
        const c = Math.cos(SM_CAM_AZ);
        const s = Math.sin(SM_CAM_AZ);
        const uX = p1 * c - p2 * s;
        const uZ = p1 * s + p2 * c;
        const r = Math.hypot(p1, p2);
        const V = Math.min(SM_V_TOP + 0.08, smPotential(r, mu2));
        return {
            x: lay.hatCx + uX * lay.scaleR,
            y: lay.hatCy + uZ * lay.scaleR * lay.tiltY - V * lay.scaleV,
            z: uZ,
            V,
        };
    }

    function unprojectHiggsPointer(sx, sy, mu2, lay, isStart = false) {
        const rMax = smRimRadius(mu2) * 0.98;
        const c = Math.cos(SM_CAM_AZ);
        const s = Math.sin(SM_CAM_AZ);
        let uX = (sx - lay.hatCx) / Math.max(1e-3, lay.scaleR);
        uX = Math.max(-rMax, Math.min(rMax, uX));
        const zLim = Math.sqrt(Math.max(0, rMax * rMax - uX * uX));

        // Continuous branch-tracked 1D surface root search on uZ ∈ [-zLim, +zLim]:
        // Eliminates Picard fixed-point divergence (|g'| > 1) on the steep upper quartic rim!
        const uZPrev = smSim.phi1 * s + smSim.phi2 * c;
        const wCont = isStart ? 0.0 : 18.0;
        const screenYForZ = (zVal) => {
            const r = Math.hypot(uX, zVal);
            const V = Math.min(SM_V_TOP + 0.08, smPotential(r, mu2));
            return lay.hatCy + zVal * lay.scaleR * lay.tiltY - V * lay.scaleV;
        };
        const costForZ = (zVal) => {
            const dy = screenYForZ(zVal) - sy;
            const dz = zVal - uZPrev;
            return dy * dy + wCont * dz * dz - (isStart ? zVal * 0.25 : 0);
        };

        let uZ = 0;
        if (zLim > 1e-4) {
            const NS = 44;
            let bestZ = 0;
            let bestCost = Infinity;
            for (let k = 0; k <= NS; k++) {
                const zk = -zLim + (2 * zLim * k) / NS;
                const ck = costForZ(zk);
                if (ck < bestCost) {
                    bestCost = ck;
                    bestZ = zk;
                }
            }
            // 10-step golden-section local polish around bestZ
            const stepZ = (2 * zLim) / NS;
            let a = Math.max(-zLim, bestZ - stepZ);
            let b = Math.min(zLim, bestZ + stepZ);
            const invPhi = 0.61803398875;
            for (let it = 0; it < 10; it++) {
                const x1 = b - (b - a) * invPhi;
                const x2 = a + (b - a) * invPhi;
                if (costForZ(x1) < costForZ(x2)) b = x2;
                else a = x1;
            }
            uZ = 0.5 * (a + b);
        }

        return {
            phi1: uX * c + uZ * s,
            phi2: -uX * s + uZ * c,
        };
    }

    function perchHiggsAtFalseVacuum() {
        const randAng = Math.random() * Math.PI * 2;
        smSim.phi1 = Math.cos(randAng) * 0.028;
        smSim.phi2 = Math.sin(randAng) * 0.028;
        // Tiny quantum zero-point tangential + radial kick so spontaneous symmetry breaking rolls off φ = 0
        smSim.v1 = Math.cos(randAng + 0.55) * 0.16;
        smSim.v2 = Math.sin(randAng + 0.55) * 0.16;
        smSim.trail = [];
        smSim.perchFlash = 0.95;
    }

    function triggerStandardModelRace() {
        smSim.lanePos = [0.0, 0.0, 0.0, 0.0];
        smSim.raceFlash = 0.95;
    }

    function initStandardModelSim(mu2) {
        if (smSim.initialized) return;
        smSim.initialized = true;
        const v0 = smVevDim(mu2);
        if (v0 > 0.05) {
            smSim.phi1 = v0 * 1.16;
            smSim.phi2 = 0.0;
            smSim.v1 = 0.0;
            smSim.v2 = 0.56;
        } else {
            smSim.phi1 = 0.52;
            smSim.phi2 = 0.0;
            smSim.v1 = 0.0;
            smSim.v2 = 0.45;
        }
        smSim.trail = [];
        smSim.lanePos = [0.08, 0.08, 0.08, 0.08];
    }

    function stepStandardModelSim(mu2, dt) {
        if (dt <= 0) {
            if (smSim.dragMode !== 'field' && Math.abs(mu2 - smSim.lastMu2) > 1e-3) {
                const v0 = smVevDim(mu2);
                const ang = Math.atan2(smSim.phi2, smSim.phi1);
                smSim.phi1 = v0 > 0.04 ? Math.cos(ang) * v0 : 0.0;
                smSim.phi2 = v0 > 0.04 ? Math.sin(ang) * v0 : 0.0;
                smSim.v1 = 0;
                smSim.v2 = 0;
                smSim.trail = [];
                smSim.lastMu2 = mu2;
            }
            return;
        }
        smSim.lastMu2 = mu2;
        if (smSim.raceFlash > 0) smSim.raceFlash = Math.max(0, smSim.raceFlash - dt);
        if (smSim.perchFlash > 0) smSim.perchFlash = Math.max(0, smSim.perchFlash - dt);

        const rMax = smRimRadius(mu2) * 0.99;

        if (smSim.dragMode !== 'field') {
            // If μ² just went negative while the ball sat motionless at the symmetric origin φ ≈ 0, give a quantum zero-point nudge
            const rNow = Math.hypot(smSim.phi1, smSim.phi2);
            const vMag = Math.hypot(smSim.v1, smSim.v2);
            if (mu2 < -0.025 && rNow < 0.02 && vMag < 0.04) {
                perchHiggsAtFalseVacuum();
            }

            // 4-substep symplectic Velocity-Verlet with gentle radiative damping + sustained Goldstone angular drift
            const subSteps = 4;
            const h = (dt * 2.25) / subSteps;
            const damp = 0.13;
            const vev = smVevDim(mu2);

            for (let s = 0; s < subSteps; s++) {
                const r2 = smSim.phi1 * smSim.phi1 + smSim.phi2 * smSim.phi2;
                const dVdrOverR = mu2 + SM_LAMBDA * r2;
                // Gentle azimuthal sustain torque in trough so the Goldstone + Higgs breathing remains alive
                const r = Math.sqrt(r2);
                let tang1 = 0;
                let tang2 = 0;
                if (vev > 0.12 && r > 0.18) {
                    const angMom = smSim.phi1 * smSim.v2 - smSim.phi2 * smSim.v1;
                    const targetL = 0.36 * vev;
                    const torque = (targetL - angMom) * 0.32;
                    tang1 = (-smSim.phi2 / r) * torque;
                    tang2 = (smSim.phi1 / r) * torque;
                }

                const a1 = -dVdrOverR * smSim.phi1 - damp * smSim.v1 + tang1;
                const a2 = -dVdrOverR * smSim.phi2 - damp * smSim.v2 + tang2;

                smSim.v1 += 0.5 * h * a1;
                smSim.v2 += 0.5 * h * a2;
                smSim.phi1 += h * smSim.v1;
                smSim.phi2 += h * smSim.v2;

                const rNext = Math.hypot(smSim.phi1, smSim.phi2);
                if (rNext > rMax) {
                    const nx = smSim.phi1 / rNext;
                    const ny = smSim.phi2 / rNext;
                    smSim.phi1 = nx * rMax;
                    smSim.phi2 = ny * rMax;
                    const vn = smSim.v1 * nx + smSim.v2 * ny;
                    if (vn > 0) {
                        smSim.v1 -= 1.6 * vn * nx;
                        smSim.v2 -= 1.6 * vn * ny;
                    }
                }

                const r2New = smSim.phi1 * smSim.phi1 + smSim.phi2 * smSim.phi2;
                const dVNew = mu2 + SM_LAMBDA * r2New;
                const a1New = -dVNew * smSim.phi1 - damp * smSim.v1 + tang1;
                const a2New = -dVNew * smSim.phi2 - damp * smSim.v2 + tang2;
                smSim.v1 += 0.5 * h * a1New;
                smSim.v2 += 0.5 * h * a2New;
            }
        }

        smSim.trail.push({ p1: smSim.phi1, p2: smSim.phi2 });
        if (smSim.trail.length > 44) smSim.trail.shift();

        // Advance relativistic Standard Model particle packets across Higgs condensate chamber
        const vevRatio = smVevDim(mu2) / SM_V0_DIM; // 1.0 at v = 246.2 GeV, 0.0 when μ² ≥ 0
        for (let i = 0; i < SM_SPECIES.length; i++) {
            const sp = SM_SPECIES[i];
            const massGev = sp.mRef * vevRatio;
            // Relativistic group velocity β = v_g / c = p / sqrt(p² + m²c²)
            const beta = sp.pRef / Math.sqrt(sp.pRef * sp.pRef + massGev * massGev);
            smSim.lanePos[i] = (smSim.lanePos[i] + dt * 0.44 * beta) % 1;
        }
    }

    function renderStandardModel(mu2, dt, t) {
        initStandardModelSim(mu2);
        stepStandardModelSim(mu2, dt);
        const lay = getStandardModelLayout();

        const vevDim = smVevDim(mu2);
        const vevGev = smVevGev(mu2);
        const vevRatio = vevDim / SM_V0_DIM;
        const rRim = smRimRadius(mu2);

        // Divider between Left Lens (3D Mexican Hat) and Right Lens (Higgs Condensate & Mass Chamber)
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.splitX, 12);
        ctx.lineTo(lay.splitX, H - 12);
        ctx.stroke();
        ctx.restore();

        // =====================================================================
        // LEFT LENS: 3D ISOMETRIC MEXICAN-HAT POTENTIAL V(φ₁, φ₂)
        // =====================================================================
        const leftHdrRoom = lay.perchX - lay.leftX0;
        const leftHdr = leftHdrRoom < 120
            ? 'V(φ₁, φ₂)'
            : (leftHdrRoom < 205 ? '3D HIGGS V(φ₁, φ₂)' : '3D HIGGS POTENTIAL V(φ₁, φ₂)');
        drawLabel(leftHdr, lay.leftX0, 19, '#94a3b8', 'left', 9.8);

        // Interactive [⚡ Perch on φ = 0] button in top-right of Left Lens
        const perchHot = smSim.hoverTarget === 'perch' || smSim.perchFlash > 0.2;
        ctx.save();
        ctx.fillStyle = perchHot ? 'rgba(251, 191, 36, 0.20)' : 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = perchHot ? 'rgba(251, 191, 36, 0.92)' : 'rgba(251, 191, 36, 0.40)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(lay.perchX, lay.perchY, lay.perchW, lay.perchH, 5);
        else ctx.rect(lay.perchX, lay.perchY, lay.perchW, lay.perchH);
        ctx.fill();
        ctx.stroke();
        drawLabel('⚡ Perch at φ = 0', lay.perchX + lay.perchW * 0.5, lay.perchY + 13.5, '#fde68a', 'center', 9.1);
        ctx.restore();

        // 1. Concentric 3D Radial Equipotential Rings on V(φ₁, φ₂)
        const nRings = 11;
        const nSegs = 64;
        for (let j = 1; j <= nRings; j++) {
            const r = (j / nRings) * rRim;
            const isRim = j === nRings;
            ctx.beginPath();
            for (let k = 0; k <= nSegs; k++) {
                const th = (k / nSegs) * Math.PI * 2;
                const pt = projectHiggsPoint(r * Math.cos(th), r * Math.sin(th), mu2, lay);
                if (k === 0) ctx.moveTo(pt.x, pt.y);
                else ctx.lineTo(pt.x, pt.y);
            }
            ctx.strokeStyle = isRim ? 'rgba(148, 163, 184, 0.34)' : 'rgba(148, 163, 184, 0.14)';
            ctx.lineWidth = isRim ? 1.25 : 0.9;
            ctx.stroke();
        }

        // 2. Azimuthal Meridian Spokes across the 3D Sombrero
        const nSpokes = 16;
        for (let k = 0; k < nSpokes; k++) {
            const th = (k / nSpokes) * Math.PI * 2;
            const cTh = Math.cos(th);
            const sTh = Math.sin(th);
            ctx.beginPath();
            for (let j = 0; j <= 26; j++) {
                const r = (j / 26) * rRim;
                const pt = projectHiggsPoint(r * cTh, r * sTh, mu2, lay);
                if (j === 0) ctx.moveTo(pt.x, pt.y);
                else ctx.lineTo(pt.x, pt.y);
            }
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
            ctx.lineWidth = 0.85;
            ctx.stroke();
        }

        // 3. Highlighted Degenerate Vacuum Goldstone Circle |φ| = v (when μ² < 0)
        if (vevDim > 0.04) {
            ctx.save();
            ctx.beginPath();
            for (let k = 0; k <= 72; k++) {
                const th = (k / 72) * Math.PI * 2;
                const pt = projectHiggsPoint(vevDim * Math.cos(th), vevDim * Math.sin(th), mu2, lay);
                if (k === 0) ctx.moveTo(pt.x, pt.y);
                else ctx.lineTo(pt.x, pt.y);
            }
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.82)';
            ctx.setLineDash([4, 3]);
            ctx.lineWidth = 1.75;
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }

        // 4. Bold Principal Cross-Section Profile V(φ₁, 0) across front plane
        ctx.save();
        ctx.beginPath();
        const cAz = Math.cos(SM_CAM_AZ);
        const sAz = Math.sin(SM_CAM_AZ);
        for (let i = 0; i <= 120; i++) {
            const u = ((i / 120) * 2 - 1) * rRim;
            // Slice along camera-aligned horizontal diameter (uZ = 0 => p1 = u*cos, p2 = -u*sin)
            const pt = projectHiggsPoint(u * cAz, -u * sAz, mu2, lay);
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = accent(0.92);
        ctx.lineWidth = 2.25;
        ctx.stroke();
        ctx.restore();

        // 5. Central False-Vacuum Apex (μ² < 0) or True Symmetric Minimum (μ² ≥ 0) at φ = 0
        const originPt = projectHiggsPoint(0, 0, mu2, lay);
        if (mu2 < -0.02) {
            ctx.save();
            ctx.strokeStyle = 'rgba(248, 113, 113, 0.78)';
            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(originPt.x, originPt.y, 3.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            drawLabel('φ = 0 (Unstable)', originPt.x, originPt.y - 8, '#fca5a5', 'center', 8.8);
            ctx.restore();

            // Mark ±v trough minima along principal slice
            const leftMin = projectHiggsPoint(-vevDim * cAz, vevDim * sAz, mu2, lay);
            const rightMin = projectHiggsPoint(vevDim * cAz, -vevDim * sAz, mu2, lay);
            drawLabel('−v', leftMin.x - 4, leftMin.y + 13, '#fde68a', 'center', 9.4);
            drawLabel('+v', rightMin.x + 4, rightMin.y + 13, '#fde68a', 'center', 9.4);
        } else {
            drawLabel('Symmetric Vacuum ⟨φ⟩ = 0', originPt.x, originPt.y + 16, '#7dd3fc', 'center', 9.3);
        }

        // 6. Live 3D Trajectory Ribbon & Symplectic Field State Ball (φ₁(t), φ₂(t))
        if (smSim.trail.length > 1) {
            for (let i = 1; i < smSim.trail.length; i++) {
                const a0 = smSim.trail[i - 1];
                const a1 = smSim.trail[i];
                const p0 = projectHiggsPoint(a0.p1, a0.p2, mu2, lay);
                const p1 = projectHiggsPoint(a1.p1, a1.p2, mu2, lay);
                const alpha = (i / smSim.trail.length) * 0.68;
                ctx.strokeStyle = `rgba(253, 224, 71, ${alpha.toFixed(3)})`;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(p0.x, p0.y);
                ctx.lineTo(p1.x, p1.y);
                ctx.stroke();
            }
        }

        const ballPt = projectHiggsPoint(smSim.phi1, smSim.phi2, mu2, lay);
        const ballHot = smSim.hoverTarget === 'field' || smSim.dragMode === 'field';
        ctx.save();
        const bGlow = ctx.createRadialGradient(ballPt.x, ballPt.y, 1, ballPt.x, ballPt.y, ballHot ? 15 : 11);
        bGlow.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
        bGlow.addColorStop(0.5, accent(0.42));
        bGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(ballPt.x, ballPt.y, ballHot ? 15 : 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ballPt.x, ballPt.y, ballHot ? 5.2 : 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Bottom caption explaining radial Higgs vs angular Goldstone modes
        const leftCaption = mu2 < -0.02
            ? (lay.leftW < 330 ? 'Radial = Higgs H⁰ · Trough |φ| = v = Goldstone' : 'Radial oscillation = Higgs H⁰  ·  Circular trough |φ| = v = Goldstone mode')
            : (Math.abs(mu2) <= 0.02
                ? (lay.leftW < 330 ? 'Critical Transition (T_EW ≈ 159.5 GeV)' : 'Critical Electroweak Phase Transition (T_EW ≈ 159.5 GeV, Quartic Basin)')
                : (lay.leftW < 330 ? 'Unbroken Symmetric Bowl (v = 0)' : 'Unbroken SU(2)_L × U(1)_Y Symmetric Bowl — Zero Higgs Condensate'));
        drawLabel(leftCaption, lay.hatCx, H - 10, '#64748b', 'center', 8.9);

        // =====================================================================
        // RIGHT LENS: HIGGS CONDENSATE PROPAGATION CHAMBER & GeV MASS SPECTRUM
        // =====================================================================
        const rightHdrRoom = lay.raceBtnX - lay.rightX0;
        const rightHdr = rightHdrRoom < 135
            ? 'HIGGS DRAG & MASS'
            : (rightHdrRoom < 245 ? 'HIGGS CONDENSATE & MASSES' : 'HIGGS CONDENSATE DRAG & PARTICLE MASSES');
        drawLabel(rightHdr, lay.rightX0, 19, '#94a3b8', 'left', 9.8);

        // Interactive [▶ Sync c-Race] button in top-right of Right Lens
        const raceHot = smSim.hoverTarget === 'race' || smSim.raceFlash > 0.2;
        ctx.save();
        ctx.fillStyle = raceHot ? 'rgba(125, 211, 252, 0.18)' : 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = raceHot ? 'rgba(125, 211, 252, 0.90)' : 'rgba(148, 163, 184, 0.36)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(lay.raceBtnX, lay.raceBtnY, lay.raceBtnW, lay.raceBtnH, 5);
        else ctx.rect(lay.raceBtnX, lay.raceBtnY, lay.raceBtnW, lay.raceBtnH);
        ctx.fill();
        ctx.stroke();
        drawLabel('▶ Sync c-Race', lay.raceBtnX + lay.raceBtnW * 0.5, lay.raceBtnY + 13.5, '#e0f2fe', 'center', 9.1);
        ctx.restore();

        // 1. Subatomic Condensate Chamber Box (golden background glow proportional to VEV v)
        const chW = lay.chRight - lay.chLeft;
        const chH = lay.chBot - lay.chTop;
        const condDensity = Math.min(1, vevRatio * 0.85);

        ctx.save();
        const chGrad = ctx.createLinearGradient(lay.chLeft, lay.chTop, lay.chRight, lay.chBot);
        chGrad.addColorStop(0, `rgba(251, 191, 36, ${(0.015 + 0.13 * condDensity).toFixed(3)})`);
        chGrad.addColorStop(0.5, `rgba(245, 158, 11, ${(0.02 + 0.18 * condDensity).toFixed(3)})`);
        chGrad.addColorStop(1, `rgba(251, 191, 36, ${(0.015 + 0.11 * condDensity).toFixed(3)})`);
        ctx.fillStyle = chGrad;
        ctx.strokeStyle = condDensity > 0.03 ? 'rgba(251, 191, 36, 0.30)' : 'rgba(148, 163, 184, 0.20)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(lay.chLeft, lay.chTop, chW, chH, 6);
        else ctx.rect(lay.chLeft, lay.chTop, chW, chH);
        ctx.fill();
        ctx.stroke();

        // Subtle golden Higgs condensate background field lattice nodes when v > 0
        if (condDensity > 0.02) {
            ctx.fillStyle = `rgba(253, 224, 71, ${(0.06 + 0.18 * condDensity).toFixed(3)})`;
            const cols = 13;
            const rows = 4;
            for (let r = 0; r < rows; r++) {
                const gy = lay.chTop + ((r + 0.5) / rows) * chH;
                for (let c = 0; c < cols; c++) {
                    const gx = lay.chLeft + ((c + 0.5) / cols) * chW;
                    const pulse = prefersReduced ? 1 : (0.85 + 0.25 * Math.sin(t * 2.6 + c * 0.7 + r));
                    ctx.beginPath();
                    ctx.arc(gx, gy, 1.3 * pulse, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        // 4 Relativistic Time-of-Flight Particle Lanes (γ, τ⁻, W/Z, t)
        const trackX0 = lay.chLeft + 46;
        const trackX1 = lay.chRight - 64;
        const trackSpan = Math.max(80, trackX1 - trackX0);

        for (let i = 0; i < SM_SPECIES.length; i++) {
            const sp = SM_SPECIES[i];
            const laneY = lay.chTop + ((i + 0.5) / SM_SPECIES.length) * chH;
            const massGev = sp.mRef * vevRatio;
            const beta = sp.pRef / Math.sqrt(sp.pRef * sp.pRef + massGev * massGev);
            const px = trackX0 + smSim.lanePos[i] * trackSpan;

            // Species label on left
            drawLabel(sp.sym, lay.chLeft + 8, laneY + 3.5, sp.color, 'left', 10.2);

            // Faint lane guide
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(trackX0, laneY);
            ctx.lineTo(trackX1, laneY);
            ctx.stroke();

            // Yukawa / Gauge Higgs-condensate interaction wake (proportional to generated mass!)
            const couplingStrength = Math.min(1, massGev / 172.69);
            if (couplingStrength > 0.01) {
                const wakeLen = 14 + 28 * couplingStrength;
                const wGrad = ctx.createLinearGradient(Math.max(trackX0, px - wakeLen), laneY, px, laneY);
                wGrad.addColorStop(0, 'rgba(251, 191, 36, 0)');
                wGrad.addColorStop(1, `rgba(251, 191, 36, ${(0.25 + 0.55 * couplingStrength).toFixed(3)})`);
                ctx.strokeStyle = wGrad;
                ctx.lineWidth = 2.5 + 4.5 * couplingStrength;
                ctx.beginPath();
                ctx.moveTo(Math.max(trackX0, px - wakeLen), laneY);
                ctx.lineTo(px, laneY);
                ctx.stroke();

                // Concentric Higgs-condensate drag bow-ripples around heavy W/Z and Top quark
                for (let ring = 1; ring <= 2; ring++) {
                    const rr = (4.5 + ring * 3.8) * (0.55 + 0.55 * couplingStrength);
                    ctx.strokeStyle = `rgba(253, 224, 71, ${((0.35 - ring * 0.12) * couplingStrength).toFixed(3)})`;
                    ctx.lineWidth = 1.1;
                    ctx.beginPath();
                    ctx.arc(px - ring * 2.2, laneY, rr, -1.15, 1.15);
                    ctx.stroke();
                }
            }

            // Particle quantum glyph
            if (sp.key === 'gamma') {
                // Massless photon electromagnetic wavelet racing unimpeded at 1.00 c
                ctx.strokeStyle = '#7dd3fc';
                ctx.lineWidth = 1.65;
                ctx.beginPath();
                for (let s = 0; s <= 18; s++) {
                    const u = s / 18;
                    const wx = px - 16 * (1 - u);
                    const wy = laneY + Math.sin(u * Math.PI * 4 - t * 20) * 3.6;
                    if (s === 0) ctx.moveTo(wx, wy);
                    else ctx.lineTo(wx, wy);
                }
                ctx.stroke();
            } else {
                const rQ = 3.2 + 2.1 * couplingStrength;
                ctx.fillStyle = sp.color;
                ctx.beginPath();
                ctx.arc(px, laneY, rQ, 0, Math.PI * 2);
                ctx.fill();
            }

            // Right-hand speed readout (β = v/c; massive states with m > 0 never falsely round up to "1.00 c"!)
            const isMassless = massGev <= 1e-4;
            const speedTxt = isMassless ? '1.00 c' : `${Math.min(0.99, beta).toFixed(2)} c`;
            drawLabel(speedTxt, lay.chRight - 8, laneY + 3.4, isMassless ? '#7dd3fc' : '#cbd5e1', 'right', 9.2);
        }
        ctx.restore();

        // 2. Lower Strip: Live GeV Mass Spectrum Bars (m_i ∝ v)
        const mW = 80.38 * vevRatio;
        const mZ = 91.19 * vevRatio;
        const mH = mu2 < 0 ? 125.10 * vevRatio : 0;
        const mT = 172.69 * vevRatio;
        const spectrum = [
            { lbl: 'γ', m: 0, col: '#7dd3fc' },
            { lbl: 'W±', m: mW, col: '#818cf8' },
            { lbl: 'Z⁰', m: mZ, col: '#a78bfa' },
            { lbl: 'H⁰', m: mH, col: '#f472b6' },
            { lbl: 't', m: mT, col: '#fbbf24' },
        ];

        const colW = (lay.rightW - 16) / spectrum.length;
        const maxBarGev = 220;
        const barAreaTop = lay.barTop + 2;
        const barAreaBot = lay.barBot - 14;
        const maxBarH = Math.max(18, barAreaBot - barAreaTop);

        for (let i = 0; i < spectrum.length; i++) {
            const it = spectrum[i];
            const cx = lay.rightX0 + 8 + (i + 0.5) * colW;
            const bw = Math.min(34, colW * 0.56);
            const bh = it.m <= 0.05 ? 2 : Math.max(3, Math.min(maxBarH, (it.m / maxBarGev) * maxBarH));

            // Baseline slot
            ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
            ctx.fillRect(cx - bw * 0.5, barAreaBot - maxBarH, bw, maxBarH);

            // Active mass bar
            ctx.fillStyle = it.m <= 0.05 ? 'rgba(125, 211, 252, 0.45)' : it.col;
            ctx.fillRect(cx - bw * 0.5, barAreaBot - bh, bw, bh);

            const mTxt = it.m < 0.05 ? '0 GeV' : `${it.m.toFixed(0)} GeV`;
            drawLabel(mTxt, cx, barAreaBot - bh - 4, '#e2e8f0', 'center', 8.7);
            drawLabel(it.lbl, cx, H - 10, it.col, 'center', 9.3);
        }
    }

    // --- 10. THEORETICAL PHYSICS: Feynman Sum-Over-Histories, Variational Trial Path & Cornu Spiral ---
    const TP_KAPPA = 3.10;   // Quadratic action curvature: ΔS(η, η₂) = TP_KAPPA * (η² + 4 η₂²)
    const TP_ETA_LIM = 1.12; // Sheaf & Cornu domain η ∈ [-1.12, +1.12]
    const tpSim = {
        yAFrac: 0.72,        // Start event A vertical fraction
        yBFrac: 0.36,        // Draggable end event B vertical fraction
        trialEta: 0.48,      // Primary variational bend mode sin(πu) in [-1.05, +1.05]
        trialEta2: 0.0,      // Secondary variational skew mode sin(2πu) in [-0.36, +0.36]
        snappingToClassical: false,
        packetU: 0.15,
        dragMode: null,      // 'trial' | 'endB' | 'bowl' | null
        hoverTarget: null,   // 'trial' | 'endB' | 'snap' | 'bowl' | null
    };

    function tpDeltaAction(eta1, eta2 = 0) {
        return TP_KAPPA * (eta1 * eta1 + 4 * eta2 * eta2);
    }

    function tpFresnelEta(hbar) {
        // First Fresnel coherence zone |ΔS| ≤ (π/2) ℏ  =>  |η| ≤ sqrt(π ℏ / (2 κ))
        return Math.min(TP_ETA_LIM, Math.sqrt((Math.PI * 0.5 * Math.max(0.04, hbar)) / TP_KAPPA));
    }

    function getTheoreticalLayout() {
        const splitX = Math.round(Math.max(W * 0.48, Math.min(705, W * 0.52)));
        const pad = W < 540 ? 12 : 20;
        const leftX0 = pad;
        const leftX1 = splitX - pad;
        const ax = leftX0 + (W < 540 ? 16 : 24);
        const bx = leftX1 - (W < 540 ? 16 : 24);
        const ay = Math.round(H * tpSim.yAFrac);
        const by = Math.round(H * tpSim.yBFrac);
        const gravArchPx = Math.max(30, H * 0.16); // Upward Newtonian parabolic arch ½ g T² / 4
        const etaScalePx = Math.max(48, H * 0.245); // Screen pixel excursion for η = ±1

        const snapW = W < 520 ? 90 : 102;
        const snapH = 20;
        const snapX = leftX1 - snapW;
        const snapY = 8;

        const rightX0 = splitX + (W < 540 ? 14 : 22);
        const rightX1 = W - (W < 540 ? 12 : 18);
        const rightW = Math.max(125, rightX1 - rightX0);

        const cornuTop = 30;
        const cornuBot = Math.round(H * 0.655);
        const cornuCx = (rightX0 + rightX1) * 0.5;
        const cornuCy = (cornuTop + cornuBot) * 0.5;

        const bowlLeft = rightX0 + (W < 540 ? 10 : 18);
        const bowlRight = rightX1 - (W < 540 ? 8 : 14);
        const bowlTop = cornuBot + 16;
        const bowlBot = H - 22;

        return {
            splitX,
            leftX0, leftX1,
            ax, ay, bx, by,
            gravArchPx, etaScalePx,
            snapX, snapY, snapW, snapH,
            rightX0, rightX1, rightW,
            cornuTop, cornuBot, cornuCx, cornuCy,
            bowlLeft, bowlRight, bowlTop, bowlBot,
        };
    }

    function tpPathScreenY(u, eta1, eta2, lay) {
        // Exact Newtonian parabolic arc under downward gravity + variational trial modes
        const yLin = lay.ay + (lay.by - lay.ay) * u;
        const yGrav = -4 * lay.gravArchPx * u * (1 - u); // Upward on screen (negative y)
        const yVar = -(eta1 * Math.sin(Math.PI * u) + eta2 * Math.sin(2 * Math.PI * u)) * lay.etaScalePx;
        return yLin + yGrav + yVar;
    }

    function renderTheoretical(hbar, dt, t) {
        const lay = getTheoreticalLayout();

        if (dt > 0) {
            tpSim.packetU = (tpSim.packetU + dt * 0.42) % 1;
            if (tpSim.snappingToClassical && tpSim.dragMode !== 'trial' && tpSim.dragMode !== 'bowl') {
                // Smooth gradient-flow relaxation δx/dt = -δS/δx toward the extremal Euler–Lagrange parabola (η → 0)
                const decay = Math.exp(-dt * 7.5);
                tpSim.trialEta *= decay;
                tpSim.trialEta2 *= decay;
                if (Math.abs(tpSim.trialEta) < 0.003 && Math.abs(tpSim.trialEta2) < 0.003) {
                    tpSim.trialEta = 0;
                    tpSim.trialEta2 = 0;
                    tpSim.snappingToClassical = false;
                }
                updateTelemetryForDomain(targetVal);
            }
        } else if (tpSim.snappingToClassical) {
            tpSim.trialEta = 0;
            tpSim.trialEta2 = 0;
            tpSim.snappingToClassical = false;
            updateTelemetryForDomain(targetVal);
        }

        const etaF = tpFresnelEta(hbar);
        const dSTrial = tpDeltaAction(tpSim.trialEta, tpSim.trialEta2);
        const phaseTrial = dSTrial / Math.max(0.04, hbar);

        // Divider between Left Lens (Variational Spacetime Sheaf) and Right Lens (Cornu Phasor Spiral & Action Bowl)
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.splitX, 12);
        ctx.lineTo(lay.splitX, H - 12);
        ctx.stroke();
        ctx.restore();

        // =====================================================================
        // LEFT LENS: VARIATIONAL SPACETIME ARENA & FRESNEL COHERENCE TUBE
        // =====================================================================
        const leftHdrRoom = lay.snapX - lay.leftX0;
        const leftHdr = leftHdrRoom < 140
            ? 'ACTION S[x]'
            : (leftHdrRoom < 255 ? 'VARIATIONAL SHEAF · S[x]' : 'VARIATIONAL SPACETIME SHEAF  ·  S[x] = ∫ (T − V) dt');
        drawLabel(leftHdr, lay.leftX0, 19, '#94a3b8', 'left', 9.8);

        // Interactive [↺ Snap δS = 0] button in top-right of Left Lens
        const atClassical = dSTrial < 0.004;
        const snapHot = tpSim.hoverTarget === 'snap' || tpSim.snappingToClassical;
        ctx.save();
        ctx.fillStyle = snapHot ? 'rgba(251, 191, 36, 0.20)' : 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = atClassical
            ? 'rgba(52, 211, 153, 0.65)'
            : (snapHot ? 'rgba(251, 191, 36, 0.92)' : 'rgba(251, 191, 36, 0.42)');
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(lay.snapX, lay.snapY, lay.snapW, lay.snapH, 5);
        else ctx.rect(lay.snapX, lay.snapY, lay.snapW, lay.snapH);
        ctx.fill();
        ctx.stroke();
        drawLabel(
            atClassical ? '✓ Locked δS = 0' : '↺ Relax to δS = 0',
            lay.snapX + lay.snapW * 0.5,
            lay.snapY + 13.5,
            atClassical ? '#6ee7b7' : '#fde68a',
            'center',
            9.0
        );
        ctx.restore();

        // Clip Left-Lens trajectory arena cleanly between header (y = 27) and footer caption (y = H - 20)
        // while preserving full horizontal clearance across [2, splitX - 2] for endpoint labels A and B
        ctx.save();
        ctx.beginPath();
        ctx.rect(2, 27, lay.splitX - 4, H - 46);
        ctx.clip();

        // Subtle uniform downward gravity field indicator (V(x) = m g x)
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1.1;
        const gx = lay.leftX0 + 6;
        ctx.beginPath();
        ctx.moveTo(gx, 42);
        ctx.lineTo(gx, 72);
        ctx.lineTo(gx - 3, 67);
        ctx.moveTo(gx, 72);
        ctx.lineTo(gx + 3, 67);
        ctx.stroke();
        drawLabel('g', gx + 5, 59, '#64748b', 'left', 8.8);
        ctx.restore();

        // 1. Shaded First Fresnel Quantum Coherence Envelope (|ΔS| ≤ πℏ/2)
        ctx.save();
        ctx.beginPath();
        const segs = 72;
        for (let i = 0; i <= segs; i++) {
            const u = i / segs;
            const x = lay.ax + (lay.bx - lay.ax) * u;
            const yTop = tpPathScreenY(u, etaF, 0, lay);
            if (i === 0) ctx.moveTo(x, yTop);
            else ctx.lineTo(x, yTop);
        }
        for (let i = segs; i >= 0; i--) {
            const u = i / segs;
            const x = lay.ax + (lay.bx - lay.ax) * u;
            const yBot = tpPathScreenY(u, -etaF, 0, lay);
            ctx.lineTo(x, yBot);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.085)';
        ctx.fill();

        // Dashed Fresnel boundary envelopes ±η_F(ℏ)
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.26)';
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1.0;
        for (const sgn of [1, -1]) {
            ctx.beginPath();
            for (let i = 0; i <= segs; i++) {
                const u = i / segs;
                const x = lay.ax + (lay.bx - lay.ax) * u;
                const y = tpPathScreenY(u, sgn * etaF, 0, lay);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();

        // 2. Ordered Sheaf of 21 Equal-Magnitude Quantum Histories Colored by Real Phase cos(ΔS/ℏ)
        const nPaths = 21;
        for (let k = 0; k < nPaths; k++) {
            const eta = -1.0 + (2.0 * k) / (nPaths - 1);
            if (Math.abs(eta) < 0.02) continue; // Classical path drawn prominently next
            const dS = tpDeltaAction(eta, 0);
            const ph = dS / Math.max(0.04, hbar) - t * 1.35;
            const cosPh = Math.cos(ph);
            const inFresnel = Math.abs(eta) <= etaF;

            ctx.beginPath();
            for (let i = 0; i <= 64; i++) {
                const u = i / 64;
                const x = lay.ax + (lay.bx - lay.ax) * u;
                const y = tpPathScreenY(u, eta, 0, lay);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }

            if (inFresnel) {
                const a = 0.26 + 0.24 * (0.5 + 0.5 * cosPh);
                ctx.strokeStyle = `rgba(253, 224, 71, ${a.toFixed(3)})`;
                ctx.lineWidth = 1.25;
            } else {
                // Alternating +phase (cyan) and -phase (coral-violet) outside Fresnel zone shows destructive cancellation
                ctx.strokeStyle = cosPh >= 0
                    ? `rgba(56, 189, 248, ${(0.11 + 0.16 * cosPh).toFixed(3)})`
                    : `rgba(244, 114, 182, ${(0.11 + 0.16 * (-cosPh)).toFixed(3)})`;
                ctx.lineWidth = 1.0;
            }
            ctx.stroke();
        }

        // 3. Extremal Euler–Lagrange Classical Trajectory (δS = 0, η = 0)
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
            const u = i / 72;
            const x = lay.ax + (lay.bx - lay.ax) * u;
            const y = tpPathScreenY(u, 0, 0, lay);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Propagating stationary-phase quantum wavepacket along x_cl(t)
        const pkX = lay.ax + (lay.bx - lay.ax) * tpSim.packetU;
        const pkY = tpPathScreenY(tpSim.packetU, 0, 0, lay);
        const pkR = 5 + 11 * Math.min(1, etaF / 0.85);
        const pkGlow = ctx.createRadialGradient(pkX, pkY, 1, pkX, pkY, pkR * 1.6);
        pkGlow.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
        pkGlow.addColorStop(0.55, 'rgba(251, 191, 36, 0.32)');
        pkGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = pkGlow;
        ctx.beginPath();
        ctx.arc(pkX, pkY, pkR * 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 4. Interactive Deformable Variational Trial Path x_trial(t)
        const trialHot = tpSim.hoverTarget === 'trial' || tpSim.dragMode === 'trial';
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
            const u = i / 72;
            const x = lay.ax + (lay.bx - lay.ax) * u;
            const y = tpPathScreenY(u, tpSim.trialEta, tpSim.trialEta2, lay);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = atClassical ? '#34d399' : '#e879f9';
        ctx.setLineDash(atClassical ? [] : [5, 3]);
        ctx.lineWidth = trialHot ? 2.5 : 2.05;
        ctx.stroke();
        ctx.setLineDash([]);

        // Draggable Trial Path midpoint handle & ΔS tag
        const hU = 0.5;
        const hx = lay.ax + (lay.bx - lay.ax) * hU;
        const hy = tpPathScreenY(hU, tpSim.trialEta, tpSim.trialEta2, lay);

        ctx.fillStyle = atClassical ? '#064e3b' : '#2e1065';
        ctx.strokeStyle = trialHot ? '#ffffff' : (atClassical ? '#34d399' : '#f0abfc');
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(hx, hy, trialHot ? 6.0 : 5.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const lblY = tpSim.trialEta >= 0 ? Math.max(32, hy - 11) : Math.min(H - 22, hy + 17);
        const trialTxt = atClassical
            ? 'Trial Path = Euler–Lagrange (δS = 0)'
            : `Drag Trial Path: ΔS = +${dSTrial.toFixed(2)} S₀`;
        drawLabel(trialTxt, hx, lblY, atClassical ? '#6ee7b7' : '#f5d0fe', 'center', 9.1);
        ctx.restore();

        // 5. Spacetime Endpoints A(t_A, x_A) & Draggable B(t_B, x_B)
        const bHot = tpSim.hoverTarget === 'endB' || tpSim.dragMode === 'endB';
        for (const [px, py, lbl, isB] of [
            [lay.ax, lay.ay, 'A (t_A, x_A)', false],
            [lay.bx, lay.by, '↕ B (t_B, x_B)', true],
        ]) {
            ctx.save();
            if (isB) {
                ctx.strokeStyle = bHot ? '#fde68a' : 'rgba(125, 211, 252, 0.55)';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.arc(px, py, bHot ? 9.5 : 8.0, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.fillStyle = isB && bHot ? '#fde68a' : '#ffffff';
            ctx.beginPath();
            ctx.arc(px, py, 4.4, 0, Math.PI * 2);
            ctx.fill();
            drawLabel(lbl, px, Math.min(H - 24, py + 17), isB && bHot ? '#fde68a' : '#cbd5e1', 'center', 9.3);
            ctx.restore();
        }
        ctx.restore(); // End Left-Lens trajectory clip

        const leftSpan = lay.leftX1 - lay.leftX0;
        drawLabel(
            leftSpan < 300
                ? `Fresnel Tube |ΔS| ≤ πℏ/2 (${(etaF * 100).toFixed(0)}%)`
                : `Coherent Fresnel Tube |ΔS| ≤ πℏ/2 (width ∝ √ℏ = ${(etaF * 100).toFixed(0)}%)`,
            (lay.leftX0 + lay.leftX1) * 0.5,
            H - 10,
            '#64748b',
            'center',
            8.9
        );

        // =====================================================================
        // RIGHT LENS: TIP-TO-TAIL CORNU PHASOR SPIRAL & ACTION BOWL S(η)
        // =====================================================================
        drawLabel(
            lay.rightW < 235 ? 'PHASOR SUM ∑ exp(iS/ℏ)' : 'COMPLEX PHASOR SUM  ∑ exp(i S[x] / ℏ)',
            lay.rightX0,
            19,
            '#94a3b8',
            'left',
            9.8
        );

        // 1. Integrate high-resolution Cornu (Fresnel) Spiral C(η) + i S(η) across η ∈ [-TP_ETA_LIM, +TP_ETA_LIM]
        const N_CORNU = 420;
        const ptsRe = new Float32Array(N_CORNU + 1);
        const ptsIm = new Float32Array(N_CORNU + 1);
        let curRe = 0;
        let curIm = 0;
        const dEta = (2 * TP_ETA_LIM) / N_CORNU;
        // Rotate baseline by -π/4 so the resultant stationary-phase vector K(b,a) points cleanly horizontally to the right!
        const baseRot = -Math.PI * 0.25;

        for (let i = 0; i <= N_CORNU; i++) {
            ptsRe[i] = curRe;
            ptsIm[i] = curIm;
            if (i < N_CORNU) {
                const etaMid = -TP_ETA_LIM + (i + 0.5) * dEta;
                const ang = tpDeltaAction(etaMid, 0) / Math.max(0.04, hbar) + baseRot;
                curRe += Math.cos(ang) * dEta;
                curIm += Math.sin(ang) * dEta;
            }
        }

        // Center and auto-scale the Cornu spiral cleanly inside [rightX0..rightX1, cornuTop..cornuBot]
        let minRe = Infinity, maxRe = -Infinity, minIm = Infinity, maxIm = -Infinity;
        for (let i = 0; i <= N_CORNU; i++) {
            if (ptsRe[i] < minRe) minRe = ptsRe[i];
            if (ptsRe[i] > maxRe) maxRe = ptsRe[i];
            if (ptsIm[i] < minIm) minIm = ptsIm[i];
            if (ptsIm[i] > maxIm) maxIm = ptsIm[i];
        }
        const midRe = (minRe + maxRe) * 0.5;
        const midIm = (minIm + maxIm) * 0.5;
        const spanRe = Math.max(0.42, maxRe - minRe);
        const spanIm = Math.max(0.32, maxIm - minIm);
        const availW = Math.max(120, lay.rightW - 28);
        const availH = Math.max(75, lay.cornuBot - lay.cornuTop - 16);
        const cScale = Math.min(availW / spanRe, availH / spanIm) * 0.88;

        const toCornuX = (re) => lay.cornuCx + (re - midRe) * cScale;
        const toCornuY = (im) => lay.cornuCy - (im - midIm) * cScale;

        // Complex-plane subtle crosshairs
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.rightX0 + 8, lay.cornuCy);
        ctx.lineTo(lay.rightX1 - 8, lay.cornuCy);
        ctx.moveTo(lay.cornuCx, lay.cornuTop + 4);
        ctx.lineTo(lay.cornuCx, lay.cornuBot - 4);
        ctx.stroke();

        // Draw outer self-canceling Cornu spiral wings (slate-blue) + central stationary Fresnel core (gold)
        const idxFresnelLo = Math.max(0, Math.round(((TP_ETA_LIM - etaF) / (2 * TP_ETA_LIM)) * N_CORNU));
        const idxFresnelHi = Math.min(N_CORNU, Math.round(((TP_ETA_LIM + etaF) / (2 * TP_ETA_LIM)) * N_CORNU));

        // Lower self-canceling spiral whorl [-η_lim, -η_F]
        ctx.beginPath();
        for (let i = 0; i <= idxFresnelLo; i++) {
            const sx = toCornuX(ptsRe[i]);
            const sy = toCornuY(ptsIm[i]);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.56)';
        ctx.lineWidth = 1.45;
        ctx.stroke();

        // Upper self-canceling spiral whorl [+η_F, +η_lim]
        ctx.beginPath();
        for (let i = idxFresnelHi; i <= N_CORNU; i++) {
            const sx = toCornuX(ptsRe[i]);
            const sy = toCornuY(ptsIm[i]);
            if (i === idxFresnelHi) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.56)';
        ctx.lineWidth = 1.45;
        ctx.stroke();

        // Central Constructive Stationary-Phase Backbone [-η_F, +η_F]
        ctx.beginPath();
        for (let i = idxFresnelLo; i <= idxFresnelHi; i++) {
            const sx = toCornuX(ptsRe[i]);
            const sy = toCornuY(ptsIm[i]);
            if (i === idxFresnelLo) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Discrete tip-to-tail unit phasor ticks using exact analytical tangents (skipping tightly curled < 5.5 px outer whorls)
        const nTicks = 24;
        const effHbar = Math.max(0.04, hbar);
        for (let m = 1; m < nTicks; m++) {
            const idx = Math.round((m / nTicks) * N_CORNU);
            const etaTick = -TP_ETA_LIM + idx * dEta;
            const rCurvPx = (cScale * effHbar) / Math.max(0.08, 2 * TP_KAPPA * Math.abs(etaTick));
            if (rCurvPx < 5.5) continue;
            const sx = toCornuX(ptsRe[idx]);
            const sy = toCornuY(ptsIm[idx]);
            const ang = -(tpDeltaAction(etaTick, 0) / effHbar + baseRot);
            const inCore = idx >= idxFresnelLo && idx <= idxFresnelHi;
            ctx.strokeStyle = inCore ? '#fde68a' : 'rgba(148, 163, 184, 0.58)';
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(sx - Math.cos(ang - 0.55) * 4.2, sy - Math.sin(ang - 0.55) * 4.2);
            ctx.lineTo(sx, sy);
            ctx.lineTo(sx - Math.cos(ang + 0.55) * 4.2, sy - Math.sin(ang + 0.55) * 4.2);
            ctx.stroke();
        }

        // Resultant Propagator Vector K(b, a) from Spiral Tail to Spiral Head
        const tailX = toCornuX(ptsRe[0]);
        const tailY = toCornuY(ptsIm[0]);
        const headX = toCornuX(ptsRe[N_CORNU]);
        const headY = toCornuY(ptsIm[N_CORNU]);
        const kAng = Math.atan2(headY - tailY, headX - tailX);

        ctx.strokeStyle = accent(0.95);
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.85;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(headX, headY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Arrowhead on K(b, a) + label anchored near arrowhead clear of the central η = 0 Fresnel crossover
        ctx.fillStyle = accent(1);
        ctx.beginPath();
        ctx.moveTo(headX, headY);
        ctx.lineTo(headX - Math.cos(kAng - 0.45) * 8, headY - Math.sin(kAng - 0.45) * 8);
        ctx.lineTo(headX - Math.cos(kAng + 0.45) * 8, headY - Math.sin(kAng + 0.45) * 8);
        ctx.closePath();
        ctx.fill();
        drawLabel('K(b, a)', Math.min(lay.rightX1 - 4, headX + 2), Math.max(lay.cornuTop + 11, headY - 10), accent(1), 'right', 9.3);

        // Highlighted Trial Path Phasor Position & Tangent Vector on the Cornu Spiral
        const signedEqEta = (tpSim.trialEta >= 0 ? 1 : -1) * Math.min(
            TP_ETA_LIM,
            Math.sqrt(tpSim.trialEta * tpSim.trialEta + 4 * tpSim.trialEta2 * tpSim.trialEta2)
        );
        const idxTrial = Math.max(0, Math.min(N_CORNU, Math.round(((signedEqEta + TP_ETA_LIM) / (2 * TP_ETA_LIM)) * N_CORNU)));
        const tx = toCornuX(ptsRe[idxTrial]);
        const ty = toCornuY(ptsIm[idxTrial]);
        const tAng = -(phaseTrial + baseRot); // Screen y is inverted relative to Im
        const vecLen = 15;

        ctx.strokeStyle = atClassical ? '#34d399' : '#f0abfc';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(tx - Math.cos(tAng) * vecLen * 0.5, ty - Math.sin(tAng) * vecLen * 0.5);
        ctx.lineTo(tx + Math.cos(tAng) * vecLen * 0.5, ty + Math.sin(tAng) * vecLen * 0.5);
        ctx.stroke();

        ctx.fillStyle = atClassical ? '#34d399' : '#e879f9';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(tx, ty, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // 2. Lower Strip: Variational Action Functional Parabola S(η) = S_cl + ½ δ²S
        const bW = Math.max(110, lay.bowlRight - lay.bowlLeft);
        const bH = Math.max(28, lay.bowlBot - lay.bowlTop);
        const bMidX = (lay.bowlLeft + lay.bowlRight) * 0.5;
        const maxBowlS = tpDeltaAction(TP_ETA_LIM, 0);
        const xOfEta = (e) => bMidX + (e / TP_ETA_LIM) * (bW * 0.5);
        const yOfS = (dS) => lay.bowlBot - Math.min(1.06, dS / maxBowlS) * bH;

        ctx.save();
        // Shaded Fresnel window |η| ≤ η_F inside the Action Bowl
        const fx0 = xOfEta(-etaF);
        const fx1 = xOfEta(etaF);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
        ctx.fillRect(fx0, lay.bowlTop, fx1 - fx0, bH);

        // Baseline S = S_cl horizontal tangent (δS = 0)
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.bowlLeft, lay.bowlBot);
        ctx.lineTo(lay.bowlRight, lay.bowlBot);
        ctx.stroke();

        // Quadratic Action Parabola S(η)
        ctx.beginPath();
        for (let i = 0; i <= 90; i++) {
            const e = -TP_ETA_LIM + (2 * TP_ETA_LIM * i) / 90;
            const px = xOfEta(e);
            const py = yOfS(tpDeltaAction(e, 0));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.65;
        ctx.stroke();

        // Classical minimum marker at η = 0 (δS = 0)
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(bMidX, lay.bowlBot, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // Live Trial Path dot rolling on the Action Bowl S(η)
        const bowlDotX = xOfEta(signedEqEta);
        const bowlDotY = yOfS(dSTrial);
        ctx.fillStyle = atClassical ? '#34d399' : '#e879f9';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bowlDotX, bowlDotY, 4.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (bW >= 215) {
            drawLabel('Action Bowl S[η]', lay.bowlLeft, lay.bowlTop + 9, '#94a3b8', 'left', 8.8);
        }
        drawLabel(
            bW < 215 ? `ΔS/ℏ = ${(phaseTrial / Math.PI).toFixed(2)}π` : `Phase ΔS/ℏ = ${(phaseTrial / Math.PI).toFixed(2)}π rad`,
            lay.bowlRight,
            lay.bowlTop + 9,
            atClassical ? '#6ee7b7' : '#f5d0fe',
            'right',
            8.8
        );
        drawLabel('δS = 0 (Euler–Lagrange Minimum)', bMidX, H - 7, '#64748b', 'center', 8.8);
        ctx.restore();
    }

    // --- 11. MATHEMATICAL METHODS: Spinning Fourier Epicycles, Gibbs Ringing & Hilbert Sketcher ---
    const MM_SAMPLES = 256;
    const MM_MAX_K = 35;
    const mmSim = {
        initialized: false,
        mode: 'square', // 'square' | 'custom' | 'spectrum'
        phase: 0.35,    // θ(t) = ω₀ t in [0, 2π)
        samples: new Float32Array(MM_SAMPLES),
        a0: 0,
        ak: new Float32Array(MM_MAX_K + 1),
        bk: new Float32Array(MM_MAX_K + 1),
        totalEnergy: 1.0,
        dragMode: null, // 'sketch' | 'bar' | null
        lastSketchIdx: -1,
        lastSketchVal: 0,
        hoverTarget: null, // 'sketch' | 'bar' | 'resetBtn' | null
        hoverBarIdx: -1,
    };

    function resetMathSquareWave() {
        mmSim.initialized = true;
        mmSim.mode = 'square';
        mmSim.a0 = 0;
        mmSim.ak.fill(0);
        mmSim.bk.fill(0);
        for (let m = 0; m < MM_SAMPLES; m++) {
            const th = ((m + 0.5) / MM_SAMPLES) * Math.PI * 2;
            mmSim.samples[m] = th < Math.PI ? 1.0 : -1.0;
        }
        for (let n = 1; n <= MM_MAX_K; n++) {
            const kOdd = 2 * n - 1;
            if (kOdd <= MM_MAX_K) {
                mmSim.bk[kOdd] = 4 / (Math.PI * kOdd);
            }
        }
        mmSim.totalEnergy = 1.0;
    }

    function recomputeMathFourierFromSamples() {
        let sum0 = 0;
        let eTot = 0;
        for (let m = 0; m < MM_SAMPLES; m++) {
            const val = mmSim.samples[m];
            sum0 += val;
            eTot += val * val;
        }
        mmSim.a0 = (2 * sum0) / MM_SAMPLES;
        mmSim.totalEnergy = Math.max(1e-4, eTot / MM_SAMPLES);

        for (let k = 1; k <= MM_MAX_K; k++) {
            let ca = 0;
            let cb = 0;
            const factor = (k * Math.PI * 2) / MM_SAMPLES;
            for (let m = 0; m < MM_SAMPLES; m++) {
                const ang = (m + 0.5) * factor;
                const val = mmSim.samples[m];
                ca += val * Math.cos(ang);
                cb += val * Math.sin(ang);
            }
            mmSim.ak[k] = (2 * ca) / MM_SAMPLES;
            mmSim.bk[k] = (2 * cb) / MM_SAMPLES;
        }
    }

    function getActiveMathModes(nTerms) {
        // In canonical 'square' mode, N counts the first N odd harmonics k = 1, 3, ..., 2N-1:
        // f_N(x) = (4/π) ∑_{n=1}^N sin((2n-1)x)/(2n-1).
        // In 'custom' (hand-sketched) or 'spectrum' (plucked bars) mode, N includes harmonics k = 1..N.
        const list = [];
        if (mmSim.mode === 'square') {
            for (let n = 1; n <= nTerms; n++) {
                const k = 2 * n - 1;
                list.push({ k, a: 0, b: 4 / (Math.PI * k) });
            }
        } else {
            for (let k = 1; k <= Math.min(MM_MAX_K, nTerms); k++) {
                list.push({ k, a: mmSim.ak[k], b: mmSim.bk[k] });
            }
        }
        return list;
    }

    function evalMathPartialSum(th, dcHalf, modes) {
        let sum = dcHalf;
        for (let i = 0; i < modes.length; i++) {
            const m = modes[i];
            if (m.a === 0) {
                sum += m.b * Math.sin(m.k * th);
            } else {
                sum += m.a * Math.cos(m.k * th) + m.b * Math.sin(m.k * th);
            }
        }
        return sum;
    }

    function computeMathParsevalFraction(nTerms) {
        if (mmSim.mode === 'square') {
            let ePart = 0;
            for (let n = 1; n <= nTerms; n++) {
                const b = 4 / (Math.PI * (2 * n - 1));
                ePart += 0.5 * b * b;
            }
            return Math.min(1, ePart / 1.0);
        }
        let ePart = 0.25 * mmSim.a0 * mmSim.a0;
        for (let k = 1; k <= Math.min(MM_MAX_K, nTerms); k++) {
            ePart += 0.5 * (mmSim.ak[k] * mmSim.ak[k] + mmSim.bk[k] * mmSim.bk[k]);
        }
        return Math.min(1, ePart / Math.max(1e-4, mmSim.totalEnergy));
    }

    function getMathMethodsLayout() {
        const splitX = Math.round(Math.max(W * 0.38, Math.min(540, W * 0.40)));
        const pad = W < 540 ? 12 : 18;
        const leftX0 = pad;
        const leftX1 = splitX - (W < 540 ? 10 : 16);
        const epiCx = (leftX0 + leftX1) * 0.5;
        const waveTop = 34;
        const waveBot = Math.round(H * 0.675);
        const waveCy = (waveTop + waveBot) * 0.5;
        // Share exact vertical amplitude scale ampPx between Left-Lens Epicycles and Right-Lens Waveform!
        const ampPx = Math.min((waveBot - waveTop) * 0.37, (leftX1 - leftX0) * 0.29);

        const rightX0 = splitX + (W < 540 ? 14 : 22);
        const rightX1 = W - pad;
        const wx0 = rightX0 + (W < 540 ? 4 : 8);
        const wx1 = rightX1 - (W < 540 ? 4 : 8);

        const specTop = waveBot + 18;
        const specBot = H - 22;

        const resetW = W < 520 ? 98 : 112;
        const resetH = 20;
        const resetX = rightX1 - resetW;
        const resetY = 8;

        return {
            splitX,
            leftX0, leftX1, epiCx,
            waveTop, waveBot, waveCy, ampPx,
            rightX0, rightX1, wx0, wx1,
            specTop, specBot,
            resetX, resetY, resetW, resetH,
        };
    }

    function renderMathMethods(N, dt) {
        if (!mmSim.initialized) resetMathSquareWave();
        const nTerms = Math.max(1, Math.round(N));
        const lay = getMathMethodsLayout();

        if (dt > 0 && mmSim.dragMode !== 'sketch' && mmSim.dragMode !== 'phase') {
            mmSim.phase = (mmSim.phase + dt * 1.15) % (Math.PI * 2);
        }

        const dcHalf = mmSim.mode === 'square' ? 0 : 0.5 * mmSim.a0;
        const modes = getActiveMathModes(nTerms);
        const parsevalFrac = computeMathParsevalFraction(nTerms);

        // Divider between Left Lens (Spinning Epicycles) and Right Lens (Waveform + Hilbert Spectrum)
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.splitX, 12);
        ctx.lineTo(lay.splitX, H - 12);
        ctx.stroke();
        ctx.restore();

        // =====================================================================
        // LEFT LENS: TIP-TO-TAIL SPINNING FOURIER EPICYCLE PHASOR ENGINE
        // =====================================================================
        const leftW = lay.leftX1 - lay.leftX0;
        const leftHdr = leftW < 235
            ? 'EPICYCLE SUM ∑ c_k e^{ikω₀t}'
            : 'ORTHOGONAL EPICYCLE SUM  ∑ c_k exp(ikω₀t)';
        drawLabel(leftHdr, lay.leftX0, 19, '#94a3b8', 'left', 9.8);

        // Subtle phasor crosshairs centered at (epiCx, waveCy - dcHalf * ampPx)
        const baseCy = lay.waveCy - dcHalf * lay.ampPx;
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.leftX0 + 8, lay.waveCy);
        ctx.lineTo(lay.leftX1 - 8, lay.waveCy);
        ctx.moveTo(lay.epiCx, lay.waveTop - 2);
        ctx.lineTo(lay.epiCx, lay.specBot - 6);
        ctx.stroke();

        // Chain spinning harmonic circles & vectors tip-to-tail:
        // a_k cos(kθ) + b_k sin(kθ) = A_k sin(kθ + φ_k), with φ_k = atan2(a_k, b_k)
        // Always accumulate (nextX, nextY) even when rPx < 0.25 so tipY matches f_N(θ) to machine precision!
        let tipX = lay.epiCx;
        let tipY = baseCy;
        for (let i = 0; i < modes.length; i++) {
            const m = modes[i];
            const amp = Math.hypot(m.a, m.b);
            if (amp < 1e-7) continue;
            const rPx = amp * lay.ampPx;
            const phi = Math.atan2(m.a, m.b);
            const ang = m.k * mmSim.phase + phi;
            const nextX = tipX + Math.cos(ang) * rPx;
            const nextY = tipY - Math.sin(ang) * rPx;

            if (rPx >= 0.25) {
                // Harmonic orbit circle (draw first 14 circles cleanly so high-N stays crisp)
                if (i < 14 && rPx > 1.2) {
                    ctx.strokeStyle = i === 0 ? 'rgba(125, 211, 252, 0.28)' : 'rgba(148, 163, 184, 0.17)';
                    ctx.lineWidth = 1.0;
                    ctx.beginPath();
                    ctx.arc(tipX, tipY, rPx, 0, Math.PI * 2);
                    ctx.stroke();
                }

                // Phasor arm vector
                ctx.strokeStyle = i === 0 ? '#7dd3fc' : accent(Math.max(0.45, 0.92 - i * 0.03));
                ctx.lineWidth = i === 0 ? 1.85 : 1.35;
                ctx.beginPath();
                ctx.moveTo(tipX, tipY);
                ctx.lineTo(nextX, nextY);
                ctx.stroke();

                if (i < 8) {
                    ctx.fillStyle = '#e2e8f0';
                    ctx.beginPath();
                    ctx.arc(tipX, tipY, 1.8, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            tipX = nextX;
            tipY = nextY;
        }

        // Glowing outermost epicycle stylus tip
        const tipGlow = ctx.createRadialGradient(tipX, tipY, 0.5, tipX, tipY, 10);
        tipGlow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        tipGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = tipGlow;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawLabel(
            leftW < 235
                ? `Parseval L²: ${(parsevalFrac * 100).toFixed(1)}% of ‖f‖²`
                : `Parseval L² Energy Captured: ${(parsevalFrac * 100).toFixed(1)}% of ‖f‖²`,
            lay.epiCx,
            H - 10,
            accent(0.95),
            'center',
            8.9
        );

        // =====================================================================
        // RIGHT LENS: SYNTHESIZED WAVEFORM f_N(x), GIBBS CALIPER & SPECTRUM |c_k|
        // =====================================================================
        const rightHdrRoom = lay.resetX - lay.rightX0;
        const modeTitle = rightHdrRoom < 230
            ? (mmSim.mode === 'square' ? 'PARTIAL SUM f_N(x)' : (mmSim.mode === 'custom' ? 'CUSTOM SKETCH f(x)' : 'SPECTRUM f_N(x)'))
            : (mmSim.mode === 'square'
                ? 'FOURIER PARTIAL SUM f_N(x) & GIBBS RINGING'
                : (mmSim.mode === 'custom'
                    ? 'CUSTOM HILBERT SKETCH f(x) & PARTIAL SUM f_N(x)'
                    : 'SCULPTED HARMONIC SPECTRUM SYNTHESIS f_N(x)'));
        drawLabel(modeTitle, lay.rightX0, 19, '#94a3b8', 'left', 9.8);

        // Top-right interactive Reset / Sketch hint badge
        const rstHot = mmSim.hoverTarget === 'resetBtn';
        ctx.save();
        ctx.fillStyle = rstHot ? 'rgba(251, 191, 36, 0.20)' : 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = mmSim.mode !== 'square'
            ? (rstHot ? '#fde68a' : 'rgba(251, 191, 36, 0.72)')
            : (rstHot ? 'rgba(125, 211, 252, 0.90)' : 'rgba(148, 163, 184, 0.35)');
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(lay.resetX, lay.resetY, lay.resetW, lay.resetH, 5);
        else ctx.rect(lay.resetX, lay.resetY, lay.resetW, lay.resetH);
        ctx.fill();
        ctx.stroke();
        drawLabel(
            mmSim.mode !== 'square' ? '↺ Square Wave' : '✎ Draw on Wave',
            lay.resetX + lay.resetW * 0.5,
            lay.resetY + 13.5,
            mmSim.mode !== 'square' ? '#fde68a' : '#bae6fd',
            'center',
            9.0
        );
        ctx.restore();

        const wSpan = Math.max(120, lay.wx1 - lay.wx0);
        const yOfVal = (val) => lay.waveCy - val * lay.ampPx;

        // Zero axis & ±1 reference levels
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.wx0, lay.waveCy);
        ctx.lineTo(lay.wx1, lay.waveCy);
        ctx.stroke();

        // Target Waveform f(x) (dashed square wave OR user's hand-sketched periodic curve) + L² residual shading
        if (mmSim.mode !== 'spectrum') {
            // Shaded L² error residual between target f(x) and truncated f_N(x)
            const resSteps = 180;
            ctx.beginPath();
            for (let i = 0; i <= resSteps; i++) {
                const u = i / resSteps;
                const th = u * Math.PI * 2;
                const px = lay.wx0 + u * wSpan;
                const fTarg = mmSim.mode === 'square'
                    ? (th < Math.PI ? 1.0 : -1.0)
                    : mmSim.samples[Math.min(MM_SAMPLES - 1, Math.floor(u * MM_SAMPLES))];
                const py = yOfVal(fTarg);
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            for (let i = resSteps; i >= 0; i--) {
                const u = i / resSteps;
                const th = u * Math.PI * 2;
                const px = lay.wx0 + u * wSpan;
                const py = yOfVal(evalMathPartialSum(th, dcHalf, modes));
                ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fillStyle = 'rgba(248, 113, 113, 0.10)';
            ctx.fill();

            // Target waveform stroke
            ctx.beginPath();
            ctx.strokeStyle = mmSim.mode === 'custom' ? 'rgba(253, 224, 71, 0.65)' : 'rgba(226, 232, 240, 0.34)';
            ctx.setLineDash([4, 3]);
            ctx.lineWidth = 1.3;
            for (let i = 0; i <= 220; i++) {
                const u = i / 220;
                const th = u * Math.PI * 2;
                const fTarg = mmSim.mode === 'square'
                    ? (th < Math.PI ? 1.0 : -1.0)
                    : mmSim.samples[Math.min(MM_SAMPLES - 1, Math.floor(u * MM_SAMPLES))];
                const px = lay.wx0 + u * wSpan;
                const py = yOfVal(fTarg);
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Faint individual harmonic components (first 5 modes)
        for (let i = 0; i < Math.min(modes.length, 5); i++) {
            const m = modes[i];
            if (Math.hypot(m.a, m.b) < 0.02) continue;
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
            ctx.lineWidth = 0.95;
            for (let s = 0; s <= 160; s++) {
                const u = s / 160;
                const th = u * Math.PI * 2;
                const val = m.a * Math.cos(m.k * th) + m.b * Math.sin(m.k * th);
                const px = lay.wx0 + u * wSpan;
                const py = yOfVal(val);
                if (s === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();
        }

        // Synthesized Fourier Partial Sum f_N(x) (720 samples so narrow N = 35 Gibbs lobes render to their true apex!)
        const nPlot = 720;
        ctx.beginPath();
        for (let i = 0; i <= nPlot; i++) {
            const u = i / nPlot;
            const th = u * Math.PI * 2;
            const val = evalMathPartialSum(th, dcHalf, modes);
            const px = lay.wx0 + u * wSpan;
            const py = yOfVal(val);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = accent(0.98);
        ctx.lineWidth = 2.25;
        ctx.stroke();

        // Exact Wilbraham–Gibbs Overshoot Caliper at first analytical extremum x_peak = π / (2N) (converges to +8.95%!)
        if (mmSim.mode === 'square' && nTerms >= 2) {
            const thPeak = Math.PI / (2 * nTerms);
            const peakVal = evalMathPartialSum(thPeak, 0, modes);
            const peakX = lay.wx0 + (thPeak / (Math.PI * 2)) * wSpan;
            if (peakVal > 1.02) {
                const yPlat = yOfVal(1.0);
                const yPeak = yOfVal(peakVal);
                const gibbsPct = ((peakVal - 1.0) / 2.0) * 100; // % of jump height Δf = 2
                ctx.strokeStyle = '#f87171';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(peakX, yPlat);
                ctx.lineTo(peakX, yPeak);
                ctx.moveTo(peakX - 4, yPeak);
                ctx.lineTo(peakX + 4, yPeak);
                ctx.stroke();
                drawLabel(
                    `Gibbs +${gibbsPct.toFixed(2)}% jump`,
                    Math.min(lay.wx1 - 82, peakX + 7),
                    Math.max(30, yPeak + 3),
                    '#fca5a5',
                    'left',
                    8.7
                );
            }
        }

        // Strictly Horizontal Projection Laser from Left-Lens Epicycle Tip (tipX, tipY) to Gliding Bead on f_N(x)!
        const beadX = lay.wx0 + (mmSim.phase / (Math.PI * 2)) * wSpan;
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.48)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(beadX, tipY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(beadX, tipY, 4.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Period axis ticks (0, π, 2π)
        drawLabel('0', lay.wx0, lay.waveBot + 10, '#64748b', 'left', 8.5);
        drawLabel('π', lay.wx0 + wSpan * 0.5, lay.waveBot + 10, '#64748b', 'center', 8.5);
        drawLabel('2π', lay.wx1, lay.waveBot + 10, '#64748b', 'right', 8.5);

        // =====================================================================
        // LOWER RIGHT DECK: ORTHOGONAL SPECTRAL BARS |c_k| = |⟨φ_k | f⟩|
        // =====================================================================
        const nBars = 16;
        const barSpanW = wSpan;
        const slotW = barSpanW / nBars;
        const maxBarH = Math.max(20, lay.specBot - lay.specTop - 4);
        const maxAmpRef = 1.32; // 4/π ≈ 1.273

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.wx0, lay.specBot);
        ctx.lineTo(lay.wx1, lay.specBot);
        ctx.stroke();

        // Unified 1ω .. 16ω harmonic slots across all modes (no label jump when grabbing a bar from 'square' mode!)
        const maxActiveFreq = mmSim.mode === 'square' ? (2 * nTerms - 1) : nTerms;
        for (let b = 0; b < nBars; b++) {
            const kFreq = b + 1;
            const amp = mmSim.mode === 'square'
                ? (kFreq % 2 === 1 ? 4 / (Math.PI * kFreq) : 0)
                : Math.hypot(mmSim.ak[kFreq] || 0, mmSim.bk[kFreq] || 0);
            const isIncluded = kFreq <= maxActiveFreq && (mmSim.mode !== 'square' || kFreq % 2 === 1);
            const isHover = mmSim.hoverBarIdx === b;

            const bx = lay.wx0 + (b + 0.5) * slotW;
            const bw = Math.max(4, Math.min(18, slotW * 0.58));
            const bh = Math.max(2, Math.min(maxBarH, (amp / maxAmpRef) * maxBarH));

            ctx.fillStyle = isIncluded
                ? (isHover ? '#fde047' : accent(0.88))
                : (isHover ? 'rgba(253, 224, 71, 0.55)' : 'rgba(148, 163, 184, 0.22)');
            ctx.fillRect(bx - bw * 0.5, lay.specBot - bh, bw, bh);

            if (wSpan >= 340 || b % 2 === 0) {
                drawLabel(
                    `${kFreq}ω`,
                    bx,
                    H - 8,
                    isIncluded ? '#cbd5e1' : '#475569',
                    'center',
                    8.1
                );
            }
        }
        if (wSpan >= 220) {
            drawLabel('Hilbert Spectrum |c_k| (drag bars to sculpt)', lay.wx1, lay.specTop + 7, '#64748b', 'right', 8.5);
        }
        ctx.restore();
    }

    // --- 12. PHILOSOPHY OF PHYSICS: EPR-Bell Nonlocality Bench vs. Local Hidden Variables ---
    const philSim = {
        ontology: 'quantum', // 'quantum' (Entangled |Φ⁺⟩) | 'lhv' (Einstein Local Hidden Variables λ)
        pairs: [],           // In-flight photon pairs { uProg, lambda, outA, outB, subSetting }
        emitTimer: 0,
        burstLeft: 0,
        aliceFlash: { val: 0, life: 0 },
        bobFlash: { val: 0, life: 0 },
        // Running 4-setting CHSH empirical coincidence estimator: (a,b), (a',b), (a',b'), (a,b')
        corrSum: [0, 0, 0, 0],
        corrCnt: [0, 0, 0, 0],
        totalPairs: 0,
        nextSub: 0,
        dragMode: null,      // 'dial' | 'curve' | null
        hoverTarget: null,   // 'dial' | 'toggle' | 'source' | 'curve' | null
    };

    function evalLhvCorrelation(deltaRad) {
        // Optimal local hidden-variable instruction rule A(α, λ) = sgn(cos(2(α - λ))) for uniform λ ∈ [0, π):
        // Exact integral E_LHV(Δθ) = 1 - 4 * min(Δθ mod π, π - (Δθ mod π)) / π
        const modPi = ((deltaRad % Math.PI) + Math.PI) % Math.PI;
        const folded = Math.min(modPi, Math.PI - modPi);
        return 1 - (4 * folded) / Math.PI;
    }

    function evalLhvChsh(thetaRad) {
        return Math.abs(3 * evalLhvCorrelation(thetaRad) - evalLhvCorrelation(3 * thetaRad));
    }

    function evalQuantumChsh(thetaRad) {
        return Math.abs(3 * Math.cos(2 * thetaRad) - Math.cos(6 * thetaRad));
    }

    function resetPhilEmpiricalStats(soft = false) {
        if (soft) {
            for (let k = 0; k < 4; k++) {
                philSim.corrSum[k] *= 0.18;
                philSim.corrCnt[k] *= 0.18;
            }
        } else {
            philSim.corrSum = [0, 0, 0, 0];
            philSim.corrCnt = [0, 0, 0, 0];
            philSim.totalPairs = 0;
        }
    }

    function currentEmpiricalChsh(thetaRad) {
        // Smooth blend from minimal prior into live measured 4-setting CHSH estimator |E₀ + E₁ + E₂ - E₃|
        const priorCorr = (dRad) => (philSim.ontology === 'quantum' ? Math.cos(2 * dRad) : evalLhvCorrelation(dRad));
        const e0 = (philSim.corrSum[0] + priorCorr(thetaRad) * 1.5) / (philSim.corrCnt[0] + 1.5);
        const e1 = (philSim.corrSum[1] + priorCorr(thetaRad) * 1.5) / (philSim.corrCnt[1] + 1.5);
        const e2 = (philSim.corrSum[2] + priorCorr(thetaRad) * 1.5) / (philSim.corrCnt[2] + 1.5);
        const e3 = (philSim.corrSum[3] + priorCorr(3 * thetaRad) * 1.5) / (philSim.corrCnt[3] + 1.5);
        return Math.abs(e0 + e1 + e2 - e3);
    }

    function spawnPhilPhotonPair(thetaDeg) {
        const thetaRad = (thetaDeg * Math.PI) / 180;
        // Cycle through the 4 CHSH analyzer pairs:
        // 0: (a=0, b=θ) => Δ=θ; 1: (a'=2θ, b=θ) => Δ=θ; 2: (a'=2θ, b'=3θ) => Δ=θ; 3: (a=0, b'=3θ) => Δ=3θ
        const sub = philSim.nextSub;
        philSim.nextSub = (philSim.nextSub + 1) % 4;
        const alphaA = (sub === 1 || sub === 2) ? 2 * thetaRad : 0;
        const alphaB = (sub === 2 || sub === 3) ? 3 * thetaRad : thetaRad;
        const delta = alphaB - alphaA;

        const lambda = Math.random() * Math.PI;
        let outA;
        let outB;
        if (philSim.ontology === 'quantum') {
            // Exact quantum Bell-state statistics: P(A=±1) = 1/2, P(B=A) = cos²(Δθ) => ⟨AB⟩ = cos(2Δθ)
            outA = Math.random() < 0.5 ? 1 : -1;
            const pSame = Math.pow(Math.cos(delta), 2);
            outB = Math.random() < pSame ? outA : -outA;
        } else {
            // Einstein's local deterministic instruction cards stamped at the source!
            outA = Math.cos(2 * (alphaA - lambda)) >= 0 ? 1 : -1;
            outB = Math.cos(2 * (alphaB - lambda)) >= 0 ? 1 : -1;
        }

        philSim.pairs.push({
            uProg: 0.0,
            lambda,
            outA,
            outB,
            sub,
        });
        if (philSim.pairs.length > 18) philSim.pairs.shift();
    }

    function getPhilosophyLayout() {
        const splitX = Math.round(Math.max(W * 0.48, Math.min(705, W * 0.51)));
        const pad = W < 540 ? 12 : 18;
        const leftX0 = pad;
        const leftX1 = splitX - pad;
        const benchMidY = Math.round(H * 0.545);
        const dialR = Math.max(20, Math.min(34, (leftX1 - leftX0) * 0.105));
        const aliceX = leftX0 + dialR + (W < 540 ? 10 : 18);
        const bobX = leftX1 - dialR - (W < 540 ? 10 : 18);
        const srcX = (aliceX + bobX) * 0.5;

        const togW = W < 520 ? 116 : 136;
        const togH = 20;
        const togX = leftX1 - togW;
        const togY = 8;

        const rightX0 = splitX + (W < 540 ? 14 : 24);
        const rightX1 = W - pad;
        const gx0 = rightX0 + (W < 540 ? 12 : 18);
        const gx1 = rightX1 - 8;
        const gyTop = 32;
        const gy0 = H - 34;

        return {
            splitX,
            leftX0, leftX1,
            benchMidY, dialR,
            aliceX, bobX, srcX,
            togX, togY, togW, togH,
            rightX0, rightX1,
            gx0, gx1, gyTop, gy0,
        };
    }

    function renderPhilosophy(thetaDeg, dt, t) {
        const lay = getPhilosophyLayout();
        const radNow = (thetaDeg * Math.PI) / 180;
        const isQuantum = philSim.ontology === 'quantum';

        if (dt > 0) {
            const interval = philSim.burstLeft > 0 ? 0.055 : 0.20;
            philSim.emitTimer += dt;
            if (philSim.emitTimer >= interval) {
                philSim.emitTimer = 0;
                spawnPhilPhotonPair(thetaDeg);
                if (philSim.burstLeft > 0) philSim.burstLeft--;
            }

            for (let i = philSim.pairs.length - 1; i >= 0; i--) {
                const p = philSim.pairs[i];
                p.uProg += dt * 1.35;
                if (p.uProg >= 1.0) {
                    philSim.aliceFlash = { val: p.outA, life: 0.36 };
                    philSim.bobFlash = { val: p.outB, life: 0.36 };
                    philSim.corrSum[p.sub] += p.outA * p.outB;
                    philSim.corrCnt[p.sub] += 1;
                    philSim.totalPairs += 1;
                    philSim.pairs.splice(i, 1);
                }
            }

            philSim.aliceFlash.life = Math.max(0, philSim.aliceFlash.life - dt);
            philSim.bobFlash.life = Math.max(0, philSim.bobFlash.life - dt);
        }

        const sQuantumNow = evalQuantumChsh(radNow);
        const sLhvNow = evalLhvChsh(radNow);
        const sTheoryActive = isQuantum ? sQuantumNow : sLhvNow;
        const sEmpNow = currentEmpiricalChsh(radNow);

        // Divider between Left Lens (EPR-Bell Optical Bench) and Right Lens (CHSH Nonlocality Graph)
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.splitX, 12);
        ctx.lineTo(lay.splitX, H - 12);
        ctx.stroke();
        ctx.restore();

        // =====================================================================
        // LEFT LENS: SPACELIKE-SEPARATED EPR SOURCE & ALICE/BOB POLARIZERS
        // =====================================================================
        const leftHdrRoom = lay.togX - lay.leftX0;
        const leftHdr = leftHdrRoom < 115
            ? 'EPR BENCH'
            : (leftHdrRoom < 210 ? 'SPACELIKE EPR BENCH' : 'SPACELIKE EPR BENCH (ds² > 0)');
        drawLabel(leftHdr, lay.leftX0, 19, '#94a3b8', 'left', 9.8);

        // Top-right Interactive Ontology Switch: [⚛ Entangled |Φ⁺⟩] <-> [📜 Hidden Variables λ]
        const togHot = philSim.hoverTarget === 'toggle';
        ctx.save();
        ctx.fillStyle = isQuantum
            ? (togHot ? 'rgba(192, 132, 252, 0.25)' : 'rgba(30, 27, 75, 0.78)')
            : (togHot ? 'rgba(248, 113, 113, 0.22)' : 'rgba(30, 41, 59, 0.82)');
        ctx.strokeStyle = isQuantum
            ? (togHot ? '#f5d0fe' : 'rgba(192, 132, 252, 0.78)')
            : (togHot ? '#fecaca' : 'rgba(248, 113, 113, 0.72)');
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(lay.togX, lay.togY, lay.togW, lay.togH, 5);
        else ctx.rect(lay.togX, lay.togY, lay.togW, lay.togH);
        ctx.fill();
        ctx.stroke();
        drawLabel(
            isQuantum
                ? (W < 520 ? '⚛ Bell |Φ⁺⟩ ⇄' : '⚛ Entangled |Φ⁺⟩ ⇄')
                : (W < 520 ? '📜 Hidden (λ) ⇄' : '📜 Hidden Vars (λ) ⇄'),
            lay.togX + lay.togW * 0.5,
            lay.togY + 13.5,
            isQuantum ? '#f3e8ff' : '#fecaca',
            'center',
            9.0
        );
        ctx.restore();

        // Optical flight axis & subtle spacelike light-cone isolation arcs around Alice & Bob
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.aliceX + lay.dialR, lay.benchMidY);
        ctx.lineTo(lay.bobX - lay.dialR, lay.benchMidY);
        ctx.stroke();
        // Spacelike causal separation cones around Alice and Bob (separate subpaths so no diagonal chord connects them!)
        ctx.beginPath();
        ctx.arc(lay.aliceX, lay.benchMidY, lay.dialR + 10, -0.7, 0.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(lay.bobX, lay.benchMidY, lay.dialR + 10, Math.PI - 0.7, Math.PI + 0.7);
        ctx.stroke();
        ctx.setLineDash([]);

        // Central EPR BBO Down-Conversion Source Crystal
        const srcHot = philSim.hoverTarget === 'source';
        ctx.save();
        ctx.translate(lay.srcX, lay.benchMidY);
        ctx.rotate(Math.PI * 0.25);
        ctx.fillStyle = isQuantum ? 'rgba(168, 85, 247, 0.26)' : 'rgba(248, 113, 113, 0.20)';
        ctx.strokeStyle = srcHot ? '#fde68a' : (isQuantum ? '#c084fc' : '#f87171');
        ctx.lineWidth = srcHot ? 1.8 : 1.4;
        ctx.fillRect(-10, -10, 20, 20);
        ctx.strokeRect(-10, -10, 20, 20);
        ctx.restore();
        drawLabel('EPR Source', lay.srcX, lay.benchMidY + 25, '#94a3b8', 'center', 8.7);

        // In-Flight Counter-Propagating Photon Pairs: Nonlocal Quantum Bridge vs. Classical λ Instruction Cards
        const leftStart = lay.srcX - 13;
        const leftEnd = lay.aliceX + lay.dialR + 2;
        const rightStart = lay.srcX + 13;
        const rightEnd = lay.bobX - lay.dialR - 2;

        for (let i = 0; i < philSim.pairs.length; i++) {
            const p = philSim.pairs[i];
            const ax = leftStart + (leftEnd - leftStart) * p.uProg;
            const bx = rightStart + (rightEnd - rightStart) * p.uProg;
            const py = lay.benchMidY;

            if (isQuantum) {
                // Nonlocal entangled Bell-state |Φ⁺⟩ phase arc linking the uncollapsed pair across space
                const archH = (12 + 16 * p.uProg) * Math.sin(t * 7 + i * 1.4);
                ctx.strokeStyle = `rgba(192, 132, 252, ${(0.42 * (1 - p.uProg * 0.35)).toFixed(3)})`;
                ctx.lineWidth = 1.25;
                ctx.beginPath();
                ctx.moveTo(ax, py);
                ctx.quadraticCurveTo(lay.srcX, py - archH, bx, py);
                ctx.stroke();

                for (const px of [ax, bx]) {
                    const g = ctx.createRadialGradient(px, py, 0.5, px, py, 7.5);
                    g.addColorStop(0, 'rgba(243, 232, 255, 0.95)');
                    g.addColorStop(1, 'rgba(192, 132, 252, 0)');
                    ctx.fillStyle = g;
                    ctx.beginPath();
                    ctx.arc(px, py, 7.5, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else {
                // Einstein's Local Hidden-Variable (λ) pre-stamped classical instruction packets!
                for (const px of [ax, bx]) {
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
                    ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
                    ctx.lineWidth = 1.15;
                    ctx.fillRect(px - 6, py - 6, 12, 12);
                    ctx.strokeRect(px - 6, py - 6, 12, 12);
                    // Pre-existing hidden polarization axis λ stamped inside each card
                    const lx = Math.cos(p.lambda) * 4.2;
                    const ly = -Math.sin(p.lambda) * 4.2;
                    ctx.strokeStyle = '#fde68a';
                    ctx.beginPath();
                    ctx.moveTo(px - lx, py - ly);
                    ctx.lineTo(px + lx, py + ly);
                    ctx.stroke();
                }
            }
        }

        // Helper to render Alice (0°) and Bob (rotatable θ) Polarizer Analyzer Dials & ±1 Coincidence LEDs
        const drawPolarizerStation = (cx, cy, angRad, title, subLbl, flash, interactive) => {
            const hot = interactive && (philSim.hoverTarget === 'dial' || philSim.dragMode === 'dial');
            ctx.save();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
            ctx.strokeStyle = hot ? '#fde68a' : (interactive ? accent(0.88) : 'rgba(148, 163, 184, 0.55)');
            ctx.lineWidth = hot ? 2.1 : 1.5;
            ctx.beginPath();
            ctx.arc(cx, cy, lay.dialR, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Subtle polarizer grating lines parallel to analyzer axis
            const cA = Math.cos(angRad);
            const sA = Math.sin(angRad);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
            ctx.lineWidth = 0.9;
            for (const off of [-0.52, 0.52]) {
                const chord = Math.sqrt(Math.max(0, 1 - off * off)) * (lay.dialR - 4);
                const ox = cx - sA * off * lay.dialR;
                const oy = cy - cA * off * lay.dialR;
                ctx.beginPath();
                ctx.moveTo(ox - cA * chord, oy + sA * chord);
                ctx.lineTo(ox + cA * chord, oy - sA * chord);
                ctx.stroke();
            }

            // Primary transmission axis diameter + draggable rim knob on Bob's dial
            const rIn = lay.dialR - 3;
            ctx.strokeStyle = hot ? '#fde68a' : (interactive ? '#e9d5ff' : '#cbd5e1');
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.moveTo(cx - cA * rIn, cy + sA * rIn);
            ctx.lineTo(cx + cA * rIn, cy - sA * rIn);
            ctx.stroke();

            if (interactive) {
                const kx = cx + cA * lay.dialR;
                const ky = cy - sA * lay.dialR;
                ctx.fillStyle = hot ? '#fde047' : accent(1);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(kx, ky, 4.4, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }

            // Coincidence outcome badge (+1 cyan / -1 coral)
            if (flash.life > 0.02) {
                const col = flash.val > 0 ? '#34d399' : '#fb7185';
                drawLabel(
                    flash.val > 0 ? '+1' : '−1',
                    cx,
                    cy - lay.dialR - 18,
                    col,
                    'center',
                    10.2
                );
            }

            drawLabel(title, cx, cy - lay.dialR - 6, interactive ? '#fde68a' : '#cbd5e1', 'center', 9.1);
            drawLabel(subLbl, cx, cy + lay.dialR + 15, interactive ? accent(0.98) : '#94a3b8', 'center', 9.0);
            ctx.restore();
        };

        drawPolarizerStation(lay.aliceX, lay.benchMidY, 0, 'Alice (a)', '0.0° Ref', philSim.aliceFlash, false);
        drawPolarizerStation(
            lay.bobX,
            lay.benchMidY,
            radNow,
            '↻ Bob (b)',
            `θ = ${thetaDeg.toFixed(1)}°`,
            philSim.bobFlash,
            true
        );
        ctx.restore();

        const leftSpan = lay.leftX1 - lay.leftX0;
        const leftFooter = isQuantum
            ? (leftSpan < 330 ? 'Bell state |Φ⁺⟩: uncollapsed until measured' : 'Entangled Bell state |Φ⁺⟩ has no pre-existing values before measurement')
            : (leftSpan < 330 ? 'Local hidden cards λ: trapped at |S_λ| ≤ 2.00' : 'Pre-stamped hidden cards λ obey locality — trapped at |S_λ| ≤ 2.00');
        drawLabel(leftFooter, (lay.leftX0 + lay.leftX1) * 0.5, H - 10, isQuantum ? '#c4b5fd' : '#fca5a5', 'center', 8.8);

        // =====================================================================
        // RIGHT LENS: CHSH NONLOCALITY CURVE vs. BELL LOCAL-REALISM CEILING
        // =====================================================================
        const maxS = 3.12;
        const plotW = Math.max(96, lay.gx1 - lay.gx0);
        const plotH = Math.max(90, lay.gy0 - lay.gyTop);
        drawLabel(
            plotW < 235 ? 'BELL–CHSH |S(θ)| vs. REALISM' : 'BELL–CHSH CORRELATION  |S(θ)|  vs.  LOCAL REALISM',
            lay.rightX0,
            19,
            '#94a3b8',
            'left',
            9.8
        );
        const xOfDeg = (deg) => lay.gx0 + (deg / 90) * plotW;
        const yOfS = (s) => lay.gy0 - (Math.min(maxS, Math.max(0, s)) / maxS) * plotH;

        const yClass = yOfS(2.0);
        const yQuant = yOfS(2 * Math.SQRT2);

        ctx.save();
        // Axes
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.20)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lay.gx0, lay.gyTop);
        ctx.lineTo(lay.gx0, lay.gy0);
        ctx.lineTo(lay.gx1, lay.gy0);
        ctx.stroke();

        // Shaded Quantum Nonlocal Zone (2.00 < |S| ≤ 2√2 ≈ 2.828)
        ctx.fillStyle = isQuantum ? accent(0.11) : 'rgba(148, 163, 184, 0.05)';
        ctx.fillRect(lay.gx0, yQuant, plotW, yClass - yQuant);

        // Red Bell Local-Realism Ceiling |S| = 2.00
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(lay.gx0, yClass);
        ctx.lineTo(lay.gx1, yClass);
        ctx.stroke();
        drawLabel(
            plotW < 235 ? 'Bell Ceiling (|S| = 2.00)' : 'Bell Local-Realism Ceiling (|S| = 2.00)',
            lay.gx1 - 4,
            yClass - 5,
            '#f87171',
            'right',
            8.9
        );

        // Tsirelson Quantum Ceiling 2√2 ≈ 2.828
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
        ctx.beginPath();
        ctx.moveTo(lay.gx0, yQuant);
        ctx.lineTo(lay.gx1, yQuant);
        ctx.stroke();
        ctx.setLineDash([]);
        drawLabel(
            plotW < 235 ? 'Tsirelson (2√2 ≈ 2.83)' : 'Tsirelson Quantum Bound (2√2 ≈ 2.83)',
            lay.gx1 - 4,
            yQuant - 5,
            '#cbd5e1',
            'right',
            8.8
        );

        // 1. Einstein's Optimal Local Hidden-Variable Curve |S_LHV(θ)| ≤ 2.00 (flat-topped trapezoid!)
        ctx.beginPath();
        for (let d = 0; d <= 90; d += 0.5) {
            const sL = evalLhvChsh((d * Math.PI) / 180);
            const px = xOfDeg(d);
            const py = yOfS(sL);
            if (d === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = isQuantum ? 'rgba(248, 113, 113, 0.42)' : '#f87171';
        ctx.setLineDash(isQuantum ? [3, 3] : []);
        ctx.lineWidth = isQuantum ? 1.35 : 2.3;
        ctx.stroke();
        ctx.setLineDash([]);

        // 2. Quantum Entangled Bell-State |Φ⁺⟩ CHSH Curve |S_QM(θ)| = |3 cos(2θ) - cos(6θ)|
        ctx.beginPath();
        for (let d = 0; d <= 90; d += 0.5) {
            const sQ = evalQuantumChsh((d * Math.PI) / 180);
            const px = xOfDeg(d);
            const py = yOfS(sQ);
            if (d === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = isQuantum ? accent(0.96) : 'rgba(192, 132, 252, 0.30)';
        ctx.lineWidth = isQuantum ? 2.35 : 1.3;
        ctx.stroke();

        // Vertical guide at active analyzer separation θ
        const mx = xOfDeg(thetaDeg);
        const myTheory = yOfS(sTheoryActive);
        const myEmp = yOfS(sEmpNow);

        ctx.strokeStyle = 'rgba(226, 232, 240, 0.18)';
        ctx.beginPath();
        ctx.moveTo(mx, lay.gy0);
        ctx.lineTo(mx, Math.min(myTheory, myEmp));
        ctx.stroke();

        // Live Empirical Coincidence Marker (hollow golden diamond converging onto active ontology curve)
        ctx.save();
        ctx.translate(mx, myEmp);
        ctx.rotate(Math.PI * 0.25);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-4.5, -4.5, 9, 9);
        ctx.strokeRect(-4.5, -4.5, 9, 9);
        ctx.restore();

        // Theoretical Point Marker on Active Curve
        const violatesNow = sTheoryActive > 2.0001;
        ctx.fillStyle = violatesNow ? accent(1) : (isQuantum ? '#ffffff' : '#f87171');
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(mx, myTheory, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Degree ticks along bottom axis
        for (const degTick of [0, 22.5, 45, 67.5, 90]) {
            drawLabel(`${degTick}°`, xOfDeg(degTick), lay.gy0 + 13, '#64748b', 'center', 8.4);
        }

        drawLabel(
            `Live Coincidence Tally (${philSim.totalPairs} pairs): |S_exp| = ${sEmpNow.toFixed(2)}`,
            (lay.gx0 + lay.gx1) * 0.5,
            H - 8,
            violatesNow ? '#fde68a' : '#94a3b8',
            'center',
            8.8
        );
        ctx.restore();
        return sTheoryActive;
    }

    function updateTelemetryForDomain(v) {
        switch (domain) {
            case 'relativity': {
                const g = relGamma(v);
                const ds2 = -relSim.evCt * relSim.evCt + relSim.evX * relSim.evX;
                const ectP = g * (relSim.evCt - v * relSim.evX);
                const causal = Math.abs(ds2) <= 0.045
                    ? 'Lightlike Null (ds² ≈ 0)'
                    : (ds2 < 0
                        ? `Timelike (ds² = ${ds2.toFixed(2)}, Δτ = ${Math.sqrt(-ds2).toFixed(2)})`
                        : `Spacelike (ds² = +${ds2.toFixed(2)}, ct' = ${ectP >= 0 ? '+' : '−'}${Math.abs(ectP).toFixed(2)})`);
                setTelemetry([
                    { label: 'Lorentz γ & Clock Rate', value: `γ = ${g.toFixed(2)}  ·  dτ/dt = ${(1 / g).toFixed(3)}`, accent: true },
                    { label: 'Hull Length L = L₀/γ', value: `${(100 / g).toFixed(1)}% L₀  (Tilt ${((Math.atan(v) * 180) / Math.PI).toFixed(1)}°)` },
                    { label: 'Event E Interval ds²', value: causal, accent: ds2 > 0.045 && ectP < 0 },
                ]);
                break;
            }
            case 'fluids-nonlinear': {
                const regime = v < 9
                    ? 'Creeping Stokes Flow'
                    : (v <= 47 ? 'Attached Föppl Twin Eddies' : 'Von Kármán Vortex Street');
                const st = v > 47 ? strouhalForRe(v).toFixed(3) : '0.000 (Steady)';
                const attr = v <= 47
                    ? 'Stable Fixed Point (C_L = 0)'
                    : `Hopf Limit Cycle (|C_L| ≈ ${(Math.sqrt((v - 47) / 138) * 0.62).toFixed(2)})`;
                setTelemetry([
                    { label: 'Hydrodynamic Regime', value: regime, accent: v > 47 },
                    { label: 'Strouhal Number St', value: st },
                    { label: 'Nonlinear Attractor', value: attr, accent: v > 47 },
                ]);
                break;
            }
            case 'quantum-physics': {
                const vis = Math.sqrt(Math.max(0, 1 - v * v));
                const state = v < 0.04
                    ? 'Coherent Wave Superposition'
                    : (v < 0.96 ? 'Partial Decoherence (V² + D² = 1)' : 'Collapsed Classical Paths (P₁ + P₂)');
                setTelemetry([
                    { label: 'Fringe Visibility V', value: Math.round(vis * 100) + '%', accent: vis > 0.2 },
                    { label: 'Path Knowledge D', value: Math.round(v * 100) + '%', accent: v > 0.8 },
                    { label: 'Quantum State', value: state },
                ]);
                break;
            }
            case 'classical-mechanics': {
                const isSepExact = Math.abs(v - 1.0) <= 0.002;
                const reg = v < 0.985 ? 'Bound Libration' : (v <= 1.015 ? 'Knife-Edge Separatrix' : 'Over-the-Top Rotation');
                const apexLbl = isSepExact ? 'Saddle Asymptote' : (v < 1.0 ? 'Turning Angle' : 'Apex Momentum');
                const apexStat = isSepExact
                    ? 'θ → ±180.0° (p → 0)'
                    : (v < 1.0
                        ? `θ_max = ${((Math.acos(Math.max(-1, Math.min(1, -v))) * 180) / Math.PI).toFixed(1)}°`
                        : `p_apex = ${Math.sqrt(Math.max(0, 2 * (v - 1))).toFixed(2)}`);
                setTelemetry([
                    { label: 'Topology', value: reg, accent: true },
                    { label: 'Period Stretch T', value: pendulumPeriodRatioText(v) },
                    { label: apexLbl, value: apexStat },
                ]);
                break;
            }
            case 'electromagnetism': {
                const lay = getEmLayout();
                computeEmGaussProfile(lay, v);
                const cfg = v < -0.82
                    ? 'Symmetric Dipole'
                    : (v < -0.04 ? 'Asymmetric Dipole' : (v <= 0.04 ? 'Coulomb Monopole' : 'Repulsive Saddle'));
                const netVal = Math.abs(emSim.fluxNet) < 0.005
                    ? '0.00 (Cancelled)'
                    : ((emSim.fluxNet >= 0 ? '+' : '−') + Math.abs(emSim.fluxNet).toFixed(2) + ' q₁/ε₀');
                const encList = [];
                if (emSim.enc1) encList.push('+q₁');
                if (emSim.enc2) encList.push(v < 0 ? '−q₂' : '+q₂');
                const encSummary = encList.length ? encList.join(' , ') : 'None (Vacuum)';
                setTelemetry([
                    { label: 'Field Topology', value: cfg, accent: true },
                    { label: 'Gauss Flux ∮E·dA', value: netVal, accent: Math.abs(emSim.fluxNet) >= 0.005 },
                    { label: 'Enclosed in ∂Ω', value: encSummary },
                ]);
                break;
            }
            case 'thermodynamics-statistical-mechanics': {
                const T = thermoKelvinFromSlider(v);
                const f0 = thermoCondensateFraction(T, thermoSim.volFrac);
                const vp = Math.round(422 * Math.sqrt(T / 300));
                const vrms = Math.round(517 * Math.sqrt(T / 300));
                const sThird = thermoThirdLawEntropy(T, thermoSim.volFrac);
                const stateSummary = f0 > 0.02
                    ? `BEC Condensate (${Math.round(f0 * 100)}% N₀)`
                    : (T < 42 ? 'de Broglie Wave Swelling' : `${vp} / ${vrms} m/s`);
                const stateLabel = (f0 > 0.02 || T < 42) ? 'Quantum Crossover' : 'Peak / RMS Speed';
                const eEv = Math.max(0.00016, (0.0388 * T) / 300);
                setTelemetry([
                    { label: stateLabel, value: stateSummary, accent: true },
                    { label: 'Entropy S / Nk_B', value: sThird.toFixed(2), accent: f0 > 0.02 },
                    { label: f0 > 0.02 ? 'Zero-Point + Thermal ⟨E⟩' : 'Equipartition ⟨E⟩', value: eEv < 0.005 ? `${(eEv * 1000).toFixed(2)} meV` : `${eEv.toFixed(3)} eV` },
                ]);
                break;
            }
            case 'astrophysics': {
                const omM = Math.max(0.02, 1 - v);
                const q0 = 0.5 * omM - v;
                const ageGyr = astroAgeTodayGyr(v).toFixed(1);
                const fate = v < -0.005
                    ? `Big Crunch Recollapse (a_max = ${Math.pow(omM / Math.abs(v), 1 / 3).toFixed(2)})`
                    : (v < 0.01
                        ? 'Perpetual Deceleration (Einstein–de Sitter)'
                        : (q0 < 0 ? 'Accelerating de Sitter Horizon (q₀ < 0)' : 'Matter-Decelerated Expansion Today'));
                setTelemetry([
                    { label: 'Cosmic Destiny', value: fate, accent: v < -0.005 || q0 < 0 },
                    { label: 'Composition & Age', value: `Ω_m = ${omM.toFixed(2)}  ·  t₀ = ${ageGyr} Gyr` },
                    { label: 'Deceleration q₀', value: `${q0 >= 0 ? '+' : '−'}${Math.abs(q0).toFixed(2)}`, accent: q0 < 0 },
                ]);
                break;
            }
            case 'condensed-matter': {
                const state = v < 0.045
                    ? 'Gapless Metal (E_g = 0)'
                    : (v < 0.25 ? 'Narrow-Gap Semimetal' : (v < 0.78 ? 'Direct-Gap Semiconductor' : 'Wide-Gap Bragg Insulator'));
                const eGap = (2 * v).toFixed(2) + ' t';
                const mEff = v < 0.025 ? 'm* → 0 (Linear Crossing)' : `m* ∝ ${(v / 0.42).toFixed(2)} m_sc`;
                const nPhoto = cmSim.photoPairs ? cmSim.photoPairs.length : 0;
                const transport = v < 0.045
                    ? 'Delocalized Bloch Drift'
                    : (nPhoto > 0
                        ? `${nPhoto} Photo e⁻/h⁺ Pairs Active`
                        : (v < 0.78 ? 'Thermal e⁻/h⁺ Conduction' : 'Pinned Covalent Bonds (σ → 0)'));
                setTelemetry([
                    { label: 'Electronic Phase', value: state, accent: true },
                    { label: 'Band Gap & Mass', value: `${eGap}  ·  ${mEff}` },
                    { label: 'Carrier Transport', value: transport, accent: nPhoto > 0 || v < 0.045 },
                ]);
                break;
            }
            case 'standard-model': {
                const broken = v < -0.015;
                const vevGev = broken ? smVevGev(v) : 0;
                const ratio = vevGev / 246.22;
                const mW = (80.4 * ratio).toFixed(1);
                const mZ = (91.2 * ratio).toFixed(1);
                const mH = broken ? (125.1 * ratio).toFixed(1) : '0.0';
                const phase = broken
                    ? 'Broken Electroweak Vacuum'
                    : (Math.abs(v) <= 0.015 ? 'Critical Transition (T_EW ≈ 160 GeV)' : 'Symmetric SU(2)_L × U(1)_Y (Gauge & Fermion m = 0)');
                setTelemetry([
                    { label: 'Electroweak Vacuum', value: phase, accent: broken },
                    { label: 'Higgs VEV v & Boson m_H', value: broken ? `v = ${vevGev.toFixed(1)} GeV  ·  m_H = ${mH} GeV` : 'v = 0 GeV (Uncondensed)', accent: broken },
                    { label: 'Generated W± / Z⁰ Mass', value: broken ? `${mW} / ${mZ} GeV (γ = 0)` : '0.0 / 0.0 GeV (All Race at c)' },
                ]);
                break;
            }
            case 'theoretical-physics': {
                const reg = v < 0.14
                    ? 'Classical Limit (δS = 0)'
                    : (v < 0.40 ? 'Semiclassical WKB / Fresnel' : (v < 0.92 ? 'Stationary-Phase Crossover' : 'Deep Quantum Fluctuations'));
                const etaF = tpFresnelEta(v);
                const dSTrial = tpDeltaAction(tpSim.trialEta, tpSim.trialEta2);
                const trialSummary = dSTrial < 0.004
                    ? 'Extremal Parabola (δS = 0)'
                    : `+${dSTrial.toFixed(2)} S₀ (${(dSTrial / Math.max(0.04, v) / Math.PI).toFixed(2)}π rad)`;
                setTelemetry([
                    { label: 'Correspondence Regime', value: reg, accent: true },
                    { label: 'Fresnel Coherence Tube', value: `±${(etaF * 100).toFixed(0)}% around x_cl(t)` },
                    { label: 'Trial Path Excess ΔS', value: trialSummary, accent: dSTrial < 0.004 },
                ]);
                break;
            }
            case 'mathematical-methods': {
                if (!mmSim.initialized) resetMathSquareWave();
                const n = Math.max(1, Math.round(v));
                const pFrac = computeMathParsevalFraction(n);
                const topFreq = mmSim.mode === 'square' ? `${2 * n - 1} ω₀ (${n} Odd Modes)` : `${n} ω₀ (${n} Hilbert Modes)`;
                const convInfo = mmSim.mode === 'square'
                    ? (n === 1 ? 'Pure Sinusoid (No Jump)' : 'Gibbs Constant ≈ +8.95% Jump')
                    : (mmSim.mode === 'custom' ? 'Freehand Wave Inner Products ⟨φ_k|f⟩' : 'Custom Sculpted Eigenmodes');
                setTelemetry([
                    { label: 'Active Bandwidth', value: topFreq, accent: true },
                    { label: 'Parseval L² Completeness', value: `${(pFrac * 100).toFixed(1)}% of ‖f‖²`, accent: pFrac > 0.98 },
                    { label: 'Boundary Convergence', value: convInfo },
                ]);
                break;
            }
            case 'philosophy-of-physics': {
                const rad = (v * Math.PI) / 180;
                const isQ = philSim.ontology === 'quantum';
                const s = isQ ? evalQuantumChsh(rad) : evalLhvChsh(rad);
                const violates = s > 2.0001;
                const modelName = isQ ? 'Entangled Bell State |Φ⁺⟩' : 'Local Hidden Variables (λ)';
                const verdict = isQ
                    ? (violates ? 'Violates Local Realism (|S| > 2)' : 'No Bell Violation at This Angle')
                    : 'Obeys Bell Ceiling (|S_λ| ≤ 2.000)';
                setTelemetry([
                    { label: 'Active Ontology', value: modelName, accent: isQ },
                    { label: 'CHSH Correlation |S(θ)|', value: `${s.toFixed(3)}  (Bell ≤ 2.000)`, accent: violates },
                    { label: 'Ontological Verdict', value: verdict, accent: violates },
                ]);
                break;
            }
        }
    }

    let lastTime = performance.now();

    function drawFrame(now) {
        const dt = Math.min(0.05, (now - lastTime) * 0.001 || 0.016);
        lastTime = now;
        const t = prefersReduced ? 0 : now * 0.001;

        smoothVal += (targetVal - smoothVal) * 0.26;
        if (Math.abs(targetVal - smoothVal) < 1e-4) smoothVal = targetVal;

        ctx.clearRect(0, 0, W, H);

        switch (domain) {
            case 'relativity': renderRelativity(smoothVal, prefersReduced ? 0 : dt, t); break;
            case 'fluids-nonlinear': renderFluids(smoothVal, prefersReduced ? 0 : dt); break;
            case 'quantum-physics': renderQuantum(smoothVal, prefersReduced ? 0 : dt, t); break;
            case 'classical-mechanics': renderClassical(smoothVal, prefersReduced ? 0 : dt); break;
            case 'electromagnetism': renderElectromagnetism(smoothVal, t); break;
            case 'thermodynamics-statistical-mechanics': renderThermodynamics(thermoKelvinFromSlider(smoothVal), prefersReduced ? 0 : dt, t); break;
            case 'astrophysics': renderAstrophysics(smoothVal, prefersReduced ? 0 : dt, t); break;
            case 'condensed-matter': renderCondensedMatter(smoothVal, prefersReduced ? 0 : dt, t); break;
            case 'standard-model': renderStandardModel(smoothVal, prefersReduced ? 0 : dt, t); break;
            case 'theoretical-physics': renderTheoretical(smoothVal, prefersReduced ? 0 : dt, t); break;
            case 'mathematical-methods': renderMathMethods(smoothVal, prefersReduced ? 0 : dt); break;
            case 'philosophy-of-physics': renderPhilosophy(smoothVal, prefersReduced ? 0 : dt, t); break;
            default: renderClassical(smoothVal, prefersReduced ? 0 : dt); break;
        }

        const settling = Math.abs(targetVal - smoothVal) > 1e-3;
        const keepRunning = isCanvasVisible && !document.hidden && (settling || (!prefersReduced && ANIMATED_DOMAINS.has(domain)));

        if (keepRunning) {
            rafId = requestAnimationFrame(drawFrame);
        } else {
            rafId = null;
        }
    }

    function ensureLoop() {
        if (rafId === null && isCanvasVisible && !document.hidden) {
            lastTime = performance.now();
            rafId = requestAnimationFrame(drawFrame);
        }
    }

    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = rect.width;
        H = rect.height;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        drawFrame(performance.now());
    }

    function syncSliderAndTelemetryOnly(newVal) {
        const min = parseFloat(slider.min);
        const max = parseFloat(slider.max);
        const step = parseFloat(slider.step) || 0;
        let clamped = Math.max(min, Math.min(max, newVal));
        if (step > 0) {
            clamped = min + Math.round((clamped - min) / step) * step;
            clamped = Math.max(min, Math.min(max, Number(clamped.toFixed(6))));
        }
        if (Math.abs(clamped) < 1e-9) clamped = 0;
        slider.value = String(clamped);
        targetVal = parseFloat(slider.value);
        smoothVal = targetVal;
        if (paramReadout) paramReadout.textContent = formatSliderDisplay(targetVal);
        syncStopButtons(targetVal);
        updateTelemetryForDomain(targetVal);
        ensureLoop();
    }

    function onParamInput(newVal, source = 'slider') {
        const prevTarget = targetVal;
        const min = parseFloat(slider.min);
        const max = parseFloat(slider.max);
        const clamped = Math.max(min, Math.min(max, newVal));
        slider.value = String(clamped);
        targetVal = parseFloat(slider.value);
        if (domain === 'classical-mechanics' && source !== 'canvas') {
            seedClassicalFromEnergy(targetVal);
        } else if (domain === 'thermodynamics-statistical-mechanics' && source !== 'canvas') {
            rescaleThermoTemperature(thermoKelvinFromSlider(targetVal));
        } else if (domain === 'philosophy-of-physics' && Math.abs(targetVal - prevTarget) > 1e-6) {
            resetPhilEmpiricalStats(true);
        }
        if (paramReadout) paramReadout.textContent = formatSliderDisplay(targetVal);
        syncStopButtons(targetVal);
        updateTelemetryForDomain(targetVal);
        ensureLoop();
    }

    slider.addEventListener('input', () => {
        onParamInput(parseFloat(slider.value), 'slider');
    });

    stopButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const sv = parseFloat(btn.getAttribute('data-stop-val') || '0');
            onParamInput(sv, 'preset');
        });
    });

    // Direct canvas manipulation: object-native for upgraded Dual-Lens stages, 1D scrubbing fallback for legacy hubs
    let isDraggingCanvas = false;
    const scrubFromPointer = (clientX) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width) return;
        const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const min = parseFloat(slider.min);
        const max = parseFloat(slider.max);
        const step = parseFloat(slider.step) || 0.01;
        const raw = min + frac * (max - min);
        const snapped = Math.round(raw / step) * step;
        onParamInput(snapped, 'canvas');
    };

    if (domain === 'classical-mechanics') {
        canvas.classList.add('is-direct-stage');

        const applyClassicalPointer = (clientX, clientY, isStart) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = clientX - rect.left;
            const y = clientY - rect.top;
            const lay = getClassicalLayout();
            const minE = parseFloat(slider.min);
            const maxE = parseFloat(slider.max);

            if (isStart) {
                classicalSim.dragMode = x < lay.splitX ? 'bob' : 'phase';
                classicalSim.dragAngVel = 0;
                classicalSim.lastDragTime = performance.now();
            }

            if (classicalSim.dragMode === 'bob') {
                const dxPiv = x - lay.pivX;
                const dyPiv = y - lay.pivY;
                if (!isStart && Math.hypot(dxPiv, dyPiv) < 8) return;
                const th = Math.hypot(dxPiv, dyPiv) < 8 ? classicalSim.theta : Math.atan2(dxPiv, dyPiv);
                const now = performance.now();
                const dtMs = now - classicalSim.lastDragTime;
                if (!isStart && dtMs > 4 && dtMs < 120) {
                    const dTh = wrapAnglePi(th - classicalSim.lastDragAngle);
                    const instVel = dTh / (dtMs * 0.001) / 2.32;
                    classicalSim.dragAngVel = classicalSim.dragAngVel * 0.55 + instVel * 0.45;
                } else if (!isStart && dtMs >= 120) {
                    classicalSim.dragAngVel = 0;
                }
                classicalSim.lastDragAngle = th;
                classicalSim.lastDragTime = now;

                classicalSim.theta = th;
                classicalSim.p = 0;
                classicalSim.trail = [];
                const eRest = Math.max(minE, Math.min(maxE, -Math.cos(th)));
                classicalSim.energy = eRest;
                spawnLiouvilleDroplet(th, 0);
                syncSliderAndTelemetryOnly(eRest);
            } else if (classicalSim.dragMode === 'phase') {
                const thRaw = (x - lay.pcx) / lay.scaleX;
                const th = Math.max(-lay.thetaSpan * 0.96, Math.min(lay.thetaSpan * 0.96, thRaw));
                let p = (lay.pcy - y) / lay.scaleY;

                let eCand = 0.5 * p * p - Math.cos(th);
                if (eCand > maxE) {
                    const pCap = Math.sqrt(Math.max(0, 2 * (maxE + Math.cos(th))));
                    p = (p >= 0 ? 1 : -1) * pCap;
                    eCand = maxE;
                } else if (eCand < minE) {
                    const pFloor = Math.sqrt(Math.max(0, 2 * (minE + Math.cos(th))));
                    p = (p >= 0 ? 1 : -1) * pFloor;
                    eCand = 0.5 * p * p - Math.cos(th);
                }

                classicalSim.theta = th;
                classicalSim.p = p;
                classicalSim.energy = eCand;
                classicalSim.trail = [];
                spawnLiouvilleDroplet(th, p);
                syncSliderAndTelemetryOnly(eCand);
            }
        };

        const finishClassicalDrag = () => {
            if (!isDraggingCanvas) return;
            // Clear stale flick velocity if user held the bob stationary (> 120 ms) before releasing
            if (performance.now() - classicalSim.lastDragTime > 120) {
                classicalSim.dragAngVel = 0;
            }
            if (classicalSim.dragMode === 'bob' && Math.abs(classicalSim.dragAngVel) > 0.55) {
                const minE = parseFloat(slider.min);
                const maxE = parseFloat(slider.max);
                let pThrow = Math.max(-2.4, Math.min(2.4, classicalSim.dragAngVel * 0.65));
                let eThrow = 0.5 * pThrow * pThrow - Math.cos(classicalSim.theta);
                if (eThrow > maxE) {
                    const pCap = Math.sqrt(Math.max(0, 2 * (maxE + Math.cos(classicalSim.theta))));
                    pThrow = (pThrow >= 0 ? 1 : -1) * pCap;
                    eThrow = maxE;
                }
                classicalSim.p = pThrow;
                classicalSim.energy = Math.max(minE, eThrow);
                spawnLiouvilleDroplet(classicalSim.theta, classicalSim.p);
                syncSliderAndTelemetryOnly(classicalSim.energy);
            }
            isDraggingCanvas = false;
            classicalSim.dragMode = null;
            canvas.classList.remove('is-grabbing');
            ensureLoop();
        };

        canvas.addEventListener('pointerdown', (e) => {
            isDraggingCanvas = true;
            canvas.classList.add('is-grabbing');
            canvas.setPointerCapture(e.pointerId);
            applyClassicalPointer(e.clientX, e.clientY, true);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (isDraggingCanvas) {
                applyClassicalPointer(e.clientX, e.clientY, false);
                return;
            }
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getClassicalLayout();
            const thNow = wrapAnglePi(classicalSim.theta);
            const bx = lay.pivX + Math.sin(thNow) * lay.L;
            const by = lay.pivY + Math.cos(thNow) * lay.L;
            const nearBob = x < lay.splitX && Math.hypot(x - bx, y - by) <= 24;
            if (nearBob !== classicalSim.hoverBob) {
                classicalSim.hoverBob = nearBob;
                canvas.classList.toggle('is-hover-handle', nearBob);
                ensureLoop();
            }
        });
        canvas.addEventListener('pointerleave', () => {
            if (classicalSim.hoverBob) {
                classicalSim.hoverBob = false;
                canvas.classList.remove('is-hover-handle');
                ensureLoop();
            }
        });
        canvas.addEventListener('pointerup', finishClassicalDrag);
        canvas.addEventListener('pointercancel', finishClassicalDrag);
    } else if (domain === 'electromagnetism') {
        canvas.classList.add('is-direct-stage');

        const hitTestEmTarget = (x, y, lay) => {
            if (x > lay.splitX) return null;
            if (Math.hypot(x - lay.p1x, y - lay.p1y) <= 21) return 'p1';
            if (Math.abs(targetVal) > 0.02 && Math.hypot(x - lay.p2x, y - lay.p2y) <= 21) return 'p2';
            const dGauss = Math.hypot(x - lay.gx, y - lay.gy);
            if (dGauss <= lay.gaussR + 16) return 'gauss';
            return 'gauss';
        };

        const applyEmDrag = (clientX, clientY) => {
            if (!emSim.dragTarget) return;
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = clientX - rect.left - emSim.dragOffsetX;
            const y = clientY - rect.top - emSim.dragOffsetY;
            const lay = getEmLayout();
            const p2Active = Math.abs(targetVal) > 0.02;

            if (emSim.dragTarget === 'p1') {
                const u = Math.max(0.06, Math.min(0.94, (x - lay.fieldLeft) / lay.fieldW));
                const v = Math.max(0.12, Math.min(0.88, y / H));
                // Prevent exact singularity overlap with active p2
                if (!p2Active || Math.hypot((u - emSim.p2.u) * lay.fieldW, (v - emSim.p2.v) * H) > 26) {
                    emSim.p1.u = u;
                    emSim.p1.v = v;
                }
            } else if (emSim.dragTarget === 'p2' && p2Active) {
                const u = Math.max(0.06, Math.min(0.94, (x - lay.fieldLeft) / lay.fieldW));
                const v = Math.max(0.12, Math.min(0.88, y / H));
                if (Math.hypot((u - emSim.p1.u) * lay.fieldW, (v - emSim.p1.v) * H) > 26) {
                    emSim.p2.u = u;
                    emSim.p2.v = v;
                }
            } else if (emSim.dragTarget === 'gauss') {
                const padU = Math.min(0.32, (lay.gaussR * 0.55) / lay.fieldW);
                const padV = Math.min(0.35, (lay.gaussR * 0.55) / H);
                emSim.gauss.u = Math.max(padU, Math.min(1 - padU, (x - lay.fieldLeft) / lay.fieldW));
                emSim.gauss.v = Math.max(padV, Math.min(1 - padV, y / H));
            }
            updateTelemetryForDomain(targetVal);
            ensureLoop();
        };

        canvas.addEventListener('pointerdown', (e) => {
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getEmLayout();
            const hit = hitTestEmTarget(x, y, lay);
            if (!hit) return;

            isDraggingCanvas = true;
            emSim.dragTarget = hit;
            if (hit === 'p1') {
                emSim.dragOffsetX = x - lay.p1x;
                emSim.dragOffsetY = y - lay.p1y;
            } else if (hit === 'p2') {
                emSim.dragOffsetX = x - lay.p2x;
                emSim.dragOffsetY = y - lay.p2y;
            } else {
                const dGauss = Math.hypot(x - lay.gx, y - lay.gy);
                if (dGauss <= lay.gaussR + 16) {
                    emSim.dragOffsetX = x - lay.gx;
                    emSim.dragOffsetY = y - lay.gy;
                } else {
                    // Clicking empty field jumps the Gaussian loop smoothly under the pointer
                    emSim.dragOffsetX = 0;
                    emSim.dragOffsetY = 0;
                }
            }
            canvas.classList.add('is-grabbing');
            canvas.setPointerCapture(e.pointerId);
            applyEmDrag(e.clientX, e.clientY);
        });

        canvas.addEventListener('pointermove', (e) => {
            if (isDraggingCanvas) {
                applyEmDrag(e.clientX, e.clientY);
                return;
            }
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getEmLayout();
            let hover = null;
            if (x <= lay.splitX) {
                if (Math.hypot(x - lay.p1x, y - lay.p1y) <= 21) hover = 'p1';
                else if (Math.abs(targetVal) > 0.02 && Math.hypot(x - lay.p2x, y - lay.p2y) <= 21) hover = 'p2';
                else if (Math.hypot(x - lay.gx, y - lay.gy) <= lay.gaussR + 14) hover = 'gauss';
            }
            if (hover !== emSim.hoverTarget) {
                emSim.hoverTarget = hover;
                canvas.classList.toggle('is-hover-handle', hover !== null);
                ensureLoop();
            }
        });

        const endEmDrag = () => {
            if (!isDraggingCanvas) return;
            isDraggingCanvas = false;
            emSim.dragTarget = null;
            canvas.classList.remove('is-grabbing');
        };
        canvas.addEventListener('pointerup', endEmDrag);
        canvas.addEventListener('pointercancel', endEmDrag);
        canvas.addEventListener('pointerleave', () => {
            if (emSim.hoverTarget !== null) {
                emSim.hoverTarget = null;
                canvas.classList.remove('is-hover-handle');
                ensureLoop();
            }
        });
    } else if (domain === 'fluids-nonlinear') {
        canvas.classList.add('is-direct-stage');

        const injectDyeBurst = (x, y, lay) => {
            if (x < lay.tunLeft || x > lay.tunRight || y < 8 || y > H - 8) return;
            for (let k = 0; k < 5; k++) {
                const ang = Math.random() * Math.PI * 2;
                const rad = Math.random() * 6.5;
                const px = x + Math.cos(ang) * rad;
                const py = y + Math.sin(ang) * rad;
                if (Math.hypot(px - lay.cx, py - lay.cy) <= lay.cylR + 2.5) continue;
                if (fluidsSim.particles.length >= FLUID_PARTICLE_CAP + 60) {
                    fluidsSim.particles.shift();
                }
                fluidsSim.particles.push({
                    x: px, y: py, px, py,
                    kind: 'injected',
                    age: 0,
                });
            }
        };

        const applyFluidsPointer = (clientX, clientY, isStart) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = clientX - rect.left;
            const y = clientY - rect.top;
            const lay = getFluidsLayout();

            if (isStart) {
                if (x <= lay.splitX && Math.hypot(x - lay.cx, y - lay.cy) <= lay.cylR + 12) {
                    fluidsSim.dragMode = 'cylinder';
                    fluidsSim.dragOffX = x - lay.cx;
                    fluidsSim.dragOffY = y - lay.cy;
                } else if (x <= lay.splitX) {
                    fluidsSim.dragMode = 'dye';
                } else {
                    fluidsSim.dragMode = null;
                }
            }

            if (fluidsSim.dragMode === 'cylinder') {
                const nx = x - fluidsSim.dragOffX;
                const ny = y - fluidsSim.dragOffY;
                fluidsSim.cylU = Math.max(0.11, Math.min(0.58, (nx - lay.tunLeft) / lay.tunW));
                fluidsSim.cylV = Math.max(0.20, Math.min(0.80, ny / H));
                ensureLoop();
            } else if (fluidsSim.dragMode === 'dye') {
                injectDyeBurst(x, y, lay);
                ensureLoop();
            }
        };

        canvas.addEventListener('pointerdown', (e) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const lay = getFluidsLayout();
            if (x > lay.splitX) return;
            isDraggingCanvas = true;
            canvas.classList.add('is-grabbing');
            canvas.setPointerCapture(e.pointerId);
            applyFluidsPointer(e.clientX, e.clientY, true);
        });

        canvas.addEventListener('pointermove', (e) => {
            if (isDraggingCanvas) {
                applyFluidsPointer(e.clientX, e.clientY, false);
                return;
            }
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getFluidsLayout();
            const nearCyl = x <= lay.splitX && Math.hypot(x - lay.cx, y - lay.cy) <= lay.cylR + 12;
            if (nearCyl !== fluidsSim.hoverCyl) {
                fluidsSim.hoverCyl = nearCyl;
                canvas.classList.toggle('is-hover-handle', nearCyl);
                ensureLoop();
            }
        });

        const endFluidsDrag = () => {
            if (!isDraggingCanvas) return;
            isDraggingCanvas = false;
            fluidsSim.dragMode = null;
            canvas.classList.remove('is-grabbing');
        };
        canvas.addEventListener('pointerup', endFluidsDrag);
        canvas.addEventListener('pointercancel', endFluidsDrag);
        canvas.addEventListener('pointerleave', () => {
            if (fluidsSim.hoverCyl) {
                fluidsSim.hoverCyl = false;
                canvas.classList.remove('is-hover-handle');
                ensureLoop();
            }
        });
    } else if (domain === 'thermodynamics-statistical-mechanics') {
        canvas.classList.add('is-direct-stage');

        const applyPistonDrag = (clientX) => {
            if (thermoSim.dragMode !== 'piston') return;
            const rect = canvas.getBoundingClientRect();
            if (!rect.width) return;
            const x = clientX - rect.left - thermoSim.dragOffX;
            const lay = getThermoLayout();
            const oldVol = thermoSim.volFrac;
            const newVol = Math.max(0.34, Math.min(1.00, (x - lay.boxLeft) / lay.maxSpan));
            if (Math.abs(newVol - oldVol) < 1e-4) return;

            // Reversible 3D monatomic adiabatic compression/expansion: T · V^{2/3} = const
            const curT = thermoKelvinFromSlider(targetVal);
            const rawNewT = curT * Math.pow(oldVol / newVol, 2 / 3);
            const clampedT = Math.max(0.5, Math.min(1200, rawNewT));

            // Proportionally remap particle x-positions inside the moving piston wall
            const oldSpan = oldVol * lay.maxSpan;
            const newSpan = newVol * lay.maxSpan;
            for (let i = 0; i < thermoSim.mols.length; i++) {
                const m = thermoSim.mols[i];
                const relX = Math.max(0.02, Math.min(0.98, (m.x - lay.boxLeft) / Math.max(20, oldSpan)));
                m.x = lay.boxLeft + relX * newSpan;
            }
            thermoSim.volFrac = newVol;
            rescaleThermoTemperature(clampedT);
            syncSliderAndTelemetryOnly(thermoSliderFromKelvin(clampedT));
        };

        canvas.addEventListener('pointerdown', (e) => {
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getThermoLayout();

            if (Math.abs(x - (lay.pistonX + 2)) <= 20 && y >= lay.boxTop - 8 && y <= lay.boxBottom + 8) {
                isDraggingCanvas = true;
                thermoSim.dragMode = 'piston';
                thermoSim.dragOffX = x - lay.pistonX;
                canvas.classList.add('is-grabbing');
                canvas.setPointerCapture(e.pointerId);
            } else if (x >= lay.boxLeft && x < lay.pistonX - 10 && y >= lay.boxTop && y <= lay.boxBottom) {
                // Click inside gas chamber launches mono-energetic non-equilibrium H-theorem pulse
                triggerMonoEnergeticPulse(thermoKelvinFromSlider(targetVal));
                ensureLoop();
            }
        });

        canvas.addEventListener('pointermove', (e) => {
            if (isDraggingCanvas && thermoSim.dragMode === 'piston') {
                applyPistonDrag(e.clientX);
                return;
            }
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getThermoLayout();
            const nearPiston = Math.abs(x - (lay.pistonX + 2)) <= 18 && y >= lay.boxTop - 8 && y <= lay.boxBottom + 8;
            if (nearPiston !== thermoSim.hoverPiston) {
                thermoSim.hoverPiston = nearPiston;
                canvas.classList.toggle('is-hover-handle', nearPiston);
                ensureLoop();
            }
        });

        const endThermoDrag = () => {
            if (!isDraggingCanvas) return;
            isDraggingCanvas = false;
            thermoSim.dragMode = null;
            canvas.classList.remove('is-grabbing');
        };
        canvas.addEventListener('pointerup', endThermoDrag);
        canvas.addEventListener('pointercancel', endThermoDrag);
        canvas.addEventListener('pointerleave', () => {
            if (thermoSim.hoverPiston) {
                thermoSim.hoverPiston = false;
                canvas.classList.remove('is-hover-handle');
                ensureLoop();
            }
        });
    } else if (domain === 'quantum-physics') {
        canvas.classList.add('is-direct-stage');

        const applySlitDrag = (clientY) => {
            if (quantumSim.dragMode !== 'slits') return;
            const rect = canvas.getBoundingClientRect();
            if (!rect.height) return;
            const y = clientY - rect.top;
            const lay = getQuantumLayout();
            const halfDist = Math.abs(y - lay.midY);
            quantumSim.slitSepFrac = Math.max(0.16, Math.min(0.54, (halfDist * 2) / lay.benchH));
            ensureLoop();
        };

        canvas.addEventListener('pointerdown', (e) => {
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getQuantumLayout();

            if (Math.hypot(x - lay.sensorX, y - lay.sensorY) <= 17) {
                // Toggle Which-Way Detector ON (100%) <-> OFF (0% Quantum Eraser)
                const nextD = targetVal > 0.5 ? 0.0 : 1.0;
                onParamInput(nextD, 'preset');
                return;
            }
            if (Math.abs(x - lay.slitX) <= 15 && y >= lay.topY && y <= lay.botY) {
                isDraggingCanvas = true;
                quantumSim.dragMode = 'slits';
                canvas.classList.add('is-grabbing');
                canvas.setPointerCapture(e.pointerId);
                applySlitDrag(e.clientY);
                return;
            }
            if (x < lay.splitX) {
                // Fire rapid burst of 22 individual single-quantum electrons
                quantumSim.burstRemaining = 22;
                ensureLoop();
            }
        });

        canvas.addEventListener('pointermove', (e) => {
            if (isDraggingCanvas && quantumSim.dragMode === 'slits') {
                applySlitDrag(e.clientY);
                return;
            }
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getQuantumLayout();
            let hover = null;
            if (Math.hypot(x - lay.sensorX, y - lay.sensorY) <= 16) hover = 'sensor';
            else if (Math.abs(x - lay.slitX) <= 14 && y >= lay.topY && y <= lay.botY) hover = 'slits';
            else if (Math.hypot(x - lay.sourceX, y - lay.midY) <= 22) hover = 'source';

            if (hover !== quantumSim.hoverTarget) {
                quantumSim.hoverTarget = hover;
                canvas.classList.toggle('is-hover-handle', hover !== null);
                ensureLoop();
            }
        });

        const endQuantumDrag = () => {
            if (!isDraggingCanvas) return;
            isDraggingCanvas = false;
            quantumSim.dragMode = null;
            canvas.classList.remove('is-grabbing');
        };
        canvas.addEventListener('pointerup', endQuantumDrag);
        canvas.addEventListener('pointercancel', endQuantumDrag);
        canvas.addEventListener('pointerleave', () => {
            if (quantumSim.hoverTarget !== null) {
                quantumSim.hoverTarget = null;
                canvas.classList.remove('is-hover-handle');
                ensureLoop();
            }
        });
    } else if (domain === 'condensed-matter') {
        canvas.classList.add('is-direct-stage');

        const hitCondensedTarget = (x, y, lay) => {
            if (
                x >= lay.pumpX - 4 && x <= lay.pumpX + lay.pumpW + 4 &&
                y >= lay.pumpY - 4 && y <= lay.pumpY + lay.pumpH + 4
            ) {
                return 'photon';
            }
            if (x >= lay.crystLeft - 6 && x <= lay.crystRight + 6 && Math.abs(y - lay.ionY) <= 28) {
                return 'lattice';
            }
            if (x >= lay.bzLeft && x <= lay.dosRight && y >= lay.plotTop && y <= lay.plotBot) {
                return 'gap';
            }
            return null;
        };

        canvas.addEventListener('pointerdown', (e) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getCondensedLayout();
            const hit = hitCondensedTarget(x, y, lay);

            if (hit === 'photon') {
                triggerCondensedPhotonPulse();
                ensureLoop();
                return;
            }
            if (hit === 'lattice') {
                isDraggingCanvas = true;
                cmSim.dragMode = 'lattice';
                cmSim.dragStartX = x;
                cmSim.dragStartVal = targetVal;
                cmSim.dragMoved = false;
                canvas.classList.add('is-grabbing');
                canvas.setPointerCapture(e.pointerId);
                return;
            }
            // Clicking anywhere else in the crystal or Brillouin band gap fires an optical hν photon burst
            triggerCondensedPhotonPulse();
            ensureLoop();
        });

        canvas.addEventListener('pointermove', (e) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getCondensedLayout();

            if (isDraggingCanvas && cmSim.dragMode === 'lattice') {
                const dx = x - cmSim.dragStartX;
                if (Math.abs(dx) > 4) cmSim.dragMoved = true;
                const span = Math.max(120, lay.crystW * 0.55);
                const nextDelta = Math.max(0, Math.min(1.25, cmSim.dragStartVal + (dx / span) * 1.25));
                const snapped = Math.round(nextDelta / 0.01) * 0.01;
                onParamInput(snapped, 'canvas');
                return;
            }

            const hover = hitCondensedTarget(x, y, lay);
            if (hover !== cmSim.hoverTarget) {
                cmSim.hoverTarget = hover;
                canvas.classList.toggle('is-hover-handle', hover !== null);
                ensureLoop();
            }
        });

        const endCondensedDrag = (e) => {
            if (!isDraggingCanvas) return;
            const wasClick = (!e || e.type !== 'pointercancel') && cmSim.dragMode === 'lattice' && !cmSim.dragMoved;
            isDraggingCanvas = false;
            cmSim.dragMode = null;
            canvas.classList.remove('is-grabbing');
            if (wasClick) {
                triggerCondensedPhotonPulse();
                ensureLoop();
            }
        };
        canvas.addEventListener('pointerup', endCondensedDrag);
        canvas.addEventListener('pointercancel', endCondensedDrag);
        canvas.addEventListener('pointerleave', () => {
            if (cmSim.hoverTarget !== null) {
                cmSim.hoverTarget = null;
                canvas.classList.remove('is-hover-handle');
                ensureLoop();
            }
        });
    } else if (domain === 'standard-model') {
        canvas.classList.add('is-direct-stage');

        const hitStandardModelTarget = (x, y, lay, isHover = false) => {
            if (
                x >= lay.perchX - 4 && x <= lay.perchX + lay.perchW + 4 &&
                y >= lay.perchY - 4 && y <= lay.perchY + lay.perchH + 4
            ) {
                return 'perch';
            }
            if (
                x >= lay.raceBtnX - 4 && x <= lay.raceBtnX + lay.raceBtnW + 4 &&
                y >= lay.raceBtnY - 4 && y <= lay.raceBtnY + lay.raceBtnH + 4
            ) {
                return 'race';
            }
            if (x < lay.splitX) {
                if (!isHover) return 'field';
                const ballPt = projectHiggsPoint(smSim.phi1, smSim.phi2, smoothVal, lay);
                if (Math.hypot(x - ballPt.x, y - ballPt.y) <= 22) return 'field';
                if (x >= lay.leftX0 && x <= lay.leftX1 && y >= 28 && y <= H - 22) return 'field';
                return null;
            }
            if (!isHover) return 'race';
            if (x >= lay.chLeft && x <= lay.chRight && y >= lay.chTop && y <= lay.chBot) return 'race';
            return null;
        };

        const applyHiggsFieldDrag = (clientX, clientY, isStart) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = clientX - rect.left;
            const y = clientY - rect.top;
            const lay = getStandardModelLayout();
            const unproj = unprojectHiggsPointer(x, y, targetVal, lay, isStart);
            const now = performance.now();
            const dtMs = now - smSim.lastDragTime;

            if (!isStart && dtMs > 4 && dtMs < 120) {
                const iv1 = (unproj.phi1 - smSim.phi1) / (dtMs * 0.001) * 0.35;
                const iv2 = (unproj.phi2 - smSim.phi2) / (dtMs * 0.001) * 0.35;
                smSim.v1 = Math.max(-2.2, Math.min(2.2, smSim.v1 * 0.5 + iv1 * 0.5));
                smSim.v2 = Math.max(-2.2, Math.min(2.2, smSim.v2 * 0.5 + iv2 * 0.5));
            } else if (isStart) {
                smSim.v1 = 0;
                smSim.v2 = 0;
                smSim.trail = [];
            }

            smSim.phi1 = unproj.phi1;
            smSim.phi2 = unproj.phi2;
            smSim.lastDragTime = now;
            ensureLoop();
        };

        canvas.addEventListener('pointerdown', (e) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getStandardModelLayout();
            const hit = hitStandardModelTarget(x, y, lay);

            if (hit === 'perch') {
                perchHiggsAtFalseVacuum();
                ensureLoop();
                return;
            }
            if (hit === 'race') {
                triggerStandardModelRace();
                ensureLoop();
                return;
            }
            if (hit === 'field') {
                isDraggingCanvas = true;
                smSim.dragMode = 'field';
                canvas.classList.add('is-grabbing');
                canvas.setPointerCapture(e.pointerId);
                applyHiggsFieldDrag(e.clientX, e.clientY, true);
            }
        });

        canvas.addEventListener('pointermove', (e) => {
            if (isDraggingCanvas && smSim.dragMode === 'field') {
                applyHiggsFieldDrag(e.clientX, e.clientY, false);
                return;
            }
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getStandardModelLayout();
            const hover = hitStandardModelTarget(x, y, lay, true);
            if (hover !== smSim.hoverTarget) {
                smSim.hoverTarget = hover;
                canvas.classList.toggle('is-hover-handle', hover !== null);
                ensureLoop();
            }
        });

        const endStandardModelDrag = () => {
            if (!isDraggingCanvas) return;
            isDraggingCanvas = false;
            smSim.dragMode = null;
            canvas.classList.remove('is-grabbing');
            if (performance.now() - smSim.lastDragTime > 120) {
                smSim.v1 = 0;
                smSim.v2 = 0;
            }
            // If user dropped the field ball right atop the φ = 0 peak when μ² < 0, ensure quantum nudge breaks symmetry
            if (targetVal < -0.02 && Math.hypot(smSim.phi1, smSim.phi2) < 0.04 && Math.hypot(smSim.v1, smSim.v2) < 0.08) {
                perchHiggsAtFalseVacuum();
            }
            ensureLoop();
        };
        canvas.addEventListener('pointerup', endStandardModelDrag);
        canvas.addEventListener('pointercancel', endStandardModelDrag);
        canvas.addEventListener('pointerleave', () => {
            if (smSim.hoverTarget !== null) {
                smSim.hoverTarget = null;
                canvas.classList.remove('is-hover-handle');
                ensureLoop();
            }
        });
    } else if (domain === 'theoretical-physics') {
        canvas.classList.add('is-direct-stage');

        const hitTheoreticalTarget = (x, y, lay, isHover = false) => {
            if (
                x >= lay.snapX - 4 && x <= lay.snapX + lay.snapW + 4 &&
                y >= lay.snapY - 4 && y <= lay.snapY + lay.snapH + 4
            ) {
                return 'snap';
            }
            if (Math.hypot(x - lay.bx, y - lay.by) <= 18) {
                return 'endB';
            }
            if (x < lay.splitX) {
                if (!isHover) return 'trial';
                const u = Math.max(0.05, Math.min(0.95, (x - lay.ax) / Math.max(40, lay.bx - lay.ax)));
                const yPath = tpPathScreenY(u, tpSim.trialEta, tpSim.trialEta2, lay);
                if (x >= lay.ax - 10 && x <= lay.bx + 10 && Math.abs(y - yPath) <= 24) {
                    return 'trial';
                }
                return null;
            }
            if (x >= lay.bowlLeft - 8 && x <= lay.bowlRight + 8 && y >= lay.bowlTop - 8) {
                return 'bowl';
            }
            return null;
        };

        const applyTheoreticalDrag = (clientX, clientY) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = clientX - rect.left;
            const y = clientY - rect.top;
            const lay = getTheoreticalLayout();

            if (tpSim.dragMode === 'endB') {
                tpSim.yBFrac = Math.max(0.20, Math.min(0.80, y / H));
                ensureLoop();
                return;
            }

            if (tpSim.dragMode === 'bowl') {
                const bMidX = (lay.bowlLeft + lay.bowlRight) * 0.5;
                const halfW = Math.max(40, (lay.bowlRight - lay.bowlLeft) * 0.5);
                tpSim.snappingToClassical = false;
                tpSim.trialEta = Math.max(-1.08, Math.min(1.08, ((x - bMidX) / halfW) * TP_ETA_LIM));
                tpSim.trialEta2 = 0;
                updateTelemetryForDomain(targetVal);
                ensureLoop();
                return;
            }

            if (tpSim.dragMode === 'trial') {
                tpSim.snappingToClassical = false;
                const u = Math.max(0.14, Math.min(0.86, (x - lay.ax) / Math.max(40, lay.bx - lay.ax)));
                const yCl = tpPathScreenY(u, 0, 0, lay);
                const dyNorm = (yCl - y) / lay.etaScalePx;
                const s1 = Math.max(0.38, Math.sin(Math.PI * u));
                const s2 = Math.sin(2 * Math.PI * u);
                // Solve (η₁, η₂) so trial path passes directly through cursor, then clamp radially √(η₁² + 4η₂²) ≤ 1.08 < TP_ETA_LIM
                let e2 = Math.max(-0.32, Math.min(0.32, s2 * dyNorm * 0.28));
                let e1 = (dyNorm - e2 * s2) / s1;
                const eqNorm = Math.sqrt(e1 * e1 + 4 * e2 * e2);
                const maxEq = 1.08;
                if (eqNorm > maxEq && eqNorm > 1e-5) {
                    const scale = maxEq / eqNorm;
                    e1 *= scale;
                    e2 *= scale;
                }
                tpSim.trialEta = e1;
                tpSim.trialEta2 = e2;
                updateTelemetryForDomain(targetVal);
                ensureLoop();
            }
        };

        canvas.addEventListener('pointerdown', (e) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getTheoreticalLayout();
            const hit = hitTheoreticalTarget(x, y, lay);

            if (hit === 'snap') {
                tpSim.snappingToClassical = true;
                ensureLoop();
                return;
            }
            if (hit === 'endB' || hit === 'trial' || hit === 'bowl') {
                isDraggingCanvas = true;
                tpSim.dragMode = hit;
                canvas.classList.add('is-grabbing');
                canvas.setPointerCapture(e.pointerId);
                applyTheoreticalDrag(e.clientX, e.clientY);
            }
        });

        canvas.addEventListener('pointermove', (e) => {
            if (isDraggingCanvas && tpSim.dragMode) {
                applyTheoreticalDrag(e.clientX, e.clientY);
                return;
            }
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getTheoreticalLayout();
            const hover = hitTheoreticalTarget(x, y, lay, true);
            if (hover !== tpSim.hoverTarget) {
                tpSim.hoverTarget = hover;
                canvas.classList.toggle('is-hover-handle', hover !== null);
                ensureLoop();
            }
        });

        const endTheoreticalDrag = () => {
            if (!isDraggingCanvas) return;
            isDraggingCanvas = false;
            tpSim.dragMode = null;
            canvas.classList.remove('is-grabbing');
            ensureLoop();
        };
        canvas.addEventListener('pointerup', endTheoreticalDrag);
        canvas.addEventListener('pointercancel', endTheoreticalDrag);
        canvas.addEventListener('pointerleave', () => {
            if (tpSim.hoverTarget !== null) {
                tpSim.hoverTarget = null;
                canvas.classList.remove('is-hover-handle');
                ensureLoop();
            }
        });
    } else if (domain === 'relativity') {
        canvas.classList.add('is-direct-stage');

        const hitRelativityTarget = (x, y, lay, isHover = false) => {
            if (
                x >= lay.flashBtnX - 4 && x <= lay.flashBtnX + lay.flashBtnW + 4 &&
                y >= lay.flashBtnY - 4 && y <= lay.flashBtnY + lay.flashBtnH + 4
            ) {
                return 'flashBtn';
            }
            if (x < lay.splitX) {
                if (!isHover) return 'ship';
                const g = relGamma(smoothVal);
                const hullW = Math.max(16, lay.restHullW / g);
                const margin = Math.min(lay.trackW * 0.35, hullW * 0.5 + 8);
                const flightSpan = Math.max(24, lay.trackW - 2 * margin);
                const shipCx = lay.trackLeft + margin + relSim.shipU * flightSpan;
                if (Math.abs(x - shipCx) <= Math.max(24, hullW * 0.65) && y >= lay.clockTop - 12 && y <= lay.clockBot + 12) {
                    return 'ship';
                }
                return null;
            }
            // Right Lens: check proximity to draggable Test Event E(x, ct) first
            const evSx = lay.ox + relSim.evX * lay.unitPx;
            const evSy = lay.oy - relSim.evCt * lay.unitPx;
            if (Math.hypot(x - evSx, y - evSy) <= 19) {
                return 'event';
            }
            // Check proximity to worldline ct' in future cone
            const dxM = (x - lay.ox) / lay.unitPx;
            const dctM = (lay.oy - y) / lay.unitPx;
            if (dctM > 0.12 && dxM >= -0.15) {
                const distWl = Math.abs(dxM - targetVal * dctM) / Math.hypot(1, targetVal);
                if (distWl <= 0.18) return 'worldline';
            }
            return isHover ? null : 'event';
        };

        const applyRelativityDrag = (clientX, clientY) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = clientX - rect.left;
            const y = clientY - rect.top;
            const lay = getRelativityLayout();

            if (relSim.dragMode === 'event') {
                relSim.evX = Math.max(-1.42, Math.min(1.42, (x - lay.ox) / lay.unitPx));
                relSim.evCt = Math.max(-0.30, Math.min(1.50, (lay.oy - y) / lay.unitPx));
                updateTelemetryForDomain(targetVal);
                ensureLoop();
                return;
            }

            if (relSim.dragMode === 'worldline') {
                const dxM = Math.max(0, (x - lay.ox) / lay.unitPx);
                const dctM = Math.max(0.18, (lay.oy - y) / lay.unitPx);
                const rawBeta = Math.max(0, Math.min(0.99, dxM / dctM));
                const snapped = Math.round(rawBeta / 0.005) * 0.005;
                onParamInput(snapped, 'canvas');
                return;
            }

            if (relSim.dragMode === 'ship') {
                const dx = x - relSim.dragStartX;
                if (Math.abs(dx) > 5) relSim.dragMoved = true;
                const span = Math.max(110, lay.trackW * 0.65);
                const rawBeta = Math.max(0, Math.min(0.99, relSim.dragStartBeta + (dx / span) * 0.99));
                const snapped = Math.round(rawBeta / 0.005) * 0.005;
                onParamInput(snapped, 'canvas');
            }
        };

        canvas.addEventListener('pointerdown', (e) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getRelativityLayout();
            const hit = hitRelativityTarget(x, y, lay);

            if (hit === 'flashBtn') {
                triggerRelativitySimultaneityPulse(targetVal, lay);
                ensureLoop();
                return;
            }
            if (hit === 'ship') {
                isDraggingCanvas = true;
                relSim.dragMode = 'ship';
                relSim.dragStartX = x;
                relSim.dragStartBeta = targetVal;
                relSim.dragMoved = false;
                canvas.classList.add('is-grabbing');
                canvas.setPointerCapture(e.pointerId);
                return;
            }
            if (hit === 'event' || hit === 'worldline') {
                isDraggingCanvas = true;
                relSim.dragMode = hit;
                canvas.classList.add('is-grabbing');
                canvas.setPointerCapture(e.pointerId);
                applyRelativityDrag(e.clientX, e.clientY);
            }
        });

        canvas.addEventListener('pointermove', (e) => {
            if (isDraggingCanvas && relSim.dragMode) {
                applyRelativityDrag(e.clientX, e.clientY);
                return;
            }
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getRelativityLayout();
            const hover = hitRelativityTarget(x, y, lay, true);
            if (hover !== relSim.hoverTarget) {
                relSim.hoverTarget = hover;
                canvas.classList.toggle('is-hover-handle', hover !== null);
                ensureLoop();
            }
        });

        const endRelativityDrag = (e) => {
            if (!isDraggingCanvas) return;
            const wasClickOnShip = (!e || e.type !== 'pointercancel') && relSim.dragMode === 'ship' && !relSim.dragMoved;
            isDraggingCanvas = false;
            relSim.dragMode = null;
            canvas.classList.remove('is-grabbing');
            if (wasClickOnShip) {
                triggerRelativitySimultaneityPulse(targetVal, getRelativityLayout());
            }
            ensureLoop();
        };
        canvas.addEventListener('pointerup', endRelativityDrag);
        canvas.addEventListener('pointercancel', endRelativityDrag);
        canvas.addEventListener('pointerleave', () => {
            if (relSim.hoverTarget !== null) {
                relSim.hoverTarget = null;
                canvas.classList.remove('is-hover-handle');
                ensureLoop();
            }
        });
    } else if (domain === 'astrophysics') {
        canvas.classList.add('is-direct-stage');

        const findNearestGalaxy = (x, y, lay, epA) => {
            const aVis = Math.max(0.14, Math.min(2.35, epA));
            let bestIdx = -1;
            let bestDist = Infinity;
            for (let i = 0; i < astroSim.galaxies.length; i++) {
                const g = astroSim.galaxies[i];
                const gx = lay.webCx + g.ux * aVis * lay.comovScale;
                const gy = lay.webCy + g.uy * aVis * lay.comovScale;
                const d = Math.hypot(x - gx, y - gy);
                if (d < bestDist) {
                    bestDist = d;
                    bestIdx = i;
                }
            }
            return { idx: bestIdx, dist: bestDist };
        };

        const scrubAstroEpoch = (clientX) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width) return;
            const x = clientX - rect.left;
            const lay = getAstrophysicsLayout();
            const curve = integrateFriedmannCurve(targetVal);
            const maxFrac = Math.min(0.985, curve.pts[curve.pts.length - 1].tau / curve.maxTauPlot);
            const raw = (x - lay.gx0) / Math.max(60, lay.gx1 - lay.gx0);
            astroSim.epochFrac = Math.max(0.03, Math.min(maxFrac, raw));
            ensureLoop();
        };

        canvas.addEventListener('pointerdown', (e) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getAstrophysicsLayout();
            const curve = integrateFriedmannCurve(targetVal);
            const ep = sampleAstroEpoch(curve, astroSim.epochFrac);

            if (
                x >= lay.todayBtnX - 4 && x <= lay.todayBtnX + lay.todayBtnW + 4 &&
                y >= lay.todayBtnY - 4 && y <= lay.todayBtnY + lay.todayBtnH + 4
            ) {
                if (astroSim.autoPlay && curve.todayTau !== null) {
                    astroSim.autoPlay = false;
                    astroSim.lockedToToday = true;
                    astroSim.epochFrac = curve.todayTau / curve.maxTauPlot;
                } else {
                    astroSim.autoPlay = true;
                    astroSim.lockedToToday = false;
                }
                ensureLoop();
                return;
            }

            if (x < lay.splitX) {
                initAstroSim();
                const nearest = findNearestGalaxy(x, y, lay, ep.a);
                const chosen = nearest.idx >= 0 ? nearest.idx : 12;
                spawnSupernovaPhoton(chosen, true);
                ensureLoop();
                return;
            }

            // Right Lens: scrub cosmic epoch bead along a(t)
            isDraggingCanvas = true;
            astroSim.dragMode = 'epoch';
            astroSim.autoPlay = false;
            astroSim.lockedToToday = false;
            canvas.classList.add('is-grabbing');
            canvas.setPointerCapture(e.pointerId);
            scrubAstroEpoch(e.clientX);
        });

        canvas.addEventListener('pointermove', (e) => {
            if (isDraggingCanvas && astroSim.dragMode === 'epoch') {
                scrubAstroEpoch(e.clientX);
                return;
            }
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getAstrophysicsLayout();
            initAstroSim();
            const curve = integrateFriedmannCurve(targetVal);
            const ep = sampleAstroEpoch(curve, astroSim.epochFrac);

            let hover = null;
            let galIdx = -1;
            if (
                x >= lay.todayBtnX - 4 && x <= lay.todayBtnX + lay.todayBtnW + 4 &&
                y >= lay.todayBtnY - 4 && y <= lay.todayBtnY + lay.todayBtnH + 4
            ) {
                hover = 'todayBtn';
            } else if (x < lay.splitX) {
                const nearest = findNearestGalaxy(x, y, lay, ep.a);
                if (nearest.dist <= 26) {
                    hover = 'galaxy';
                    galIdx = nearest.idx;
                }
            } else if (x >= lay.gx0 - 10 && x <= lay.gx1 + 10) {
                hover = 'epoch';
            }

            if (hover !== astroSim.hoverTarget || galIdx !== astroSim.hoverGalIdx) {
                astroSim.hoverTarget = hover;
                astroSim.hoverGalIdx = galIdx;
                canvas.classList.toggle('is-hover-handle', hover !== null);
                ensureLoop();
            }
        });

        const endAstroDrag = () => {
            if (!isDraggingCanvas) return;
            isDraggingCanvas = false;
            astroSim.dragMode = null;
            canvas.classList.remove('is-grabbing');
            ensureLoop();
        };
        canvas.addEventListener('pointerup', endAstroDrag);
        canvas.addEventListener('pointercancel', endAstroDrag);
        canvas.addEventListener('pointerleave', () => {
            if (astroSim.hoverTarget !== null || astroSim.hoverGalIdx !== -1) {
                astroSim.hoverTarget = null;
                astroSim.hoverGalIdx = -1;
                canvas.classList.remove('is-hover-handle');
                ensureLoop();
            }
        });
    } else if (domain === 'mathematical-methods') {
        canvas.classList.add('is-direct-stage');

        const applyMathSketch = (x, y, lay, isStart) => {
            const wSpan = Math.max(80, lay.wx1 - lay.wx0);
            const u = Math.max(0, Math.min(0.999, (x - lay.wx0) / wSpan));
            const idx = Math.floor(u * MM_SAMPLES);
            const val = Math.max(-1.25, Math.min(1.25, (lay.waveCy - y) / Math.max(16, lay.ampPx)));

            if (mmSim.mode !== 'custom') {
                // Seed sample buffer from current partial sum before painting user's stroke
                const nTerms = Math.max(1, Math.round(targetVal));
                const dcHalf = mmSim.mode === 'square' ? 0 : 0.5 * mmSim.a0;
                const curModes = getActiveMathModes(nTerms);
                for (let m = 0; m < MM_SAMPLES; m++) {
                    const th = ((m + 0.5) / MM_SAMPLES) * Math.PI * 2;
                    mmSim.samples[m] = evalMathPartialSum(th, dcHalf, curModes);
                }
                mmSim.mode = 'custom';
            }

            if (isStart || mmSim.lastSketchIdx < 0) {
                for (let d = -2; d <= 2; d++) {
                    const j = (idx + d + MM_SAMPLES) % MM_SAMPLES;
                    mmSim.samples[j] = val;
                }
            } else {
                const i0 = mmSim.lastSketchIdx;
                const v0 = mmSim.lastSketchVal;
                const steps = Math.abs(idx - i0);
                if (steps === 0) {
                    mmSim.samples[idx] = val;
                } else {
                    for (let s = 0; s <= steps; s++) {
                        const f = s / steps;
                        const j = Math.round(i0 + (idx - i0) * f);
                        if (j >= 0 && j < MM_SAMPLES) {
                            mmSim.samples[j] = v0 + (val - v0) * f;
                        }
                    }
                }
            }

            mmSim.lastSketchIdx = idx;
            mmSim.lastSketchVal = val;
            recomputeMathFourierFromSamples();
            if (paramReadout) paramReadout.textContent = formatSliderDisplay(targetVal);
            updateTelemetryForDomain(targetVal);
            ensureLoop();
        };

        const applyMathBarDrag = (x, y, lay) => {
            const nBars = 16;
            const slotW = Math.max(8, (lay.wx1 - lay.wx0) / nBars);
            const bIdx = Math.max(0, Math.min(nBars - 1, Math.floor((x - lay.wx0) / slotW)));
            const kFreq = bIdx + 1;
            let minKeepCutoff = Math.max(1, Math.round(targetVal));

            if (mmSim.mode === 'square') {
                // Convert active odd square-wave harmonics into editable spectrum buffer while preserving active max frequency!
                minKeepCutoff = Math.min(MM_MAX_K, 2 * minKeepCutoff - 1);
                mmSim.a0 = 0;
                mmSim.ak.fill(0);
                mmSim.bk.fill(0);
                for (let k = 1; k <= MM_MAX_K; k += 2) {
                    mmSim.bk[k] = 4 / (Math.PI * k);
                }
                mmSim.totalEnergy = 1.0;
                mmSim.mode = 'spectrum';
            } else if (mmSim.mode === 'custom') {
                mmSim.mode = 'spectrum';
            }

            const maxBarH = Math.max(20, lay.specBot - lay.specTop - 4);
            const amp = Math.max(0, Math.min(1.32, ((lay.specBot - y) / maxBarH) * 1.32));
            const oldA = mmSim.ak[kFreq] || 0;
            const oldB = mmSim.bk[kFreq] || 0;
            const oldMag = Math.hypot(oldA, oldB);
            if (oldMag > 1e-5) {
                mmSim.ak[kFreq] = (oldA / oldMag) * amp;
                mmSim.bk[kFreq] = (oldB / oldMag) * amp;
            } else {
                mmSim.ak[kFreq] = 0;
                mmSim.bk[kFreq] = amp;
            }

            // Update total spectrum energy for Parseval readout
            let eSum = 0.25 * mmSim.a0 * mmSim.a0;
            for (let k = 1; k <= MM_MAX_K; k++) {
                eSum += 0.5 * (mmSim.ak[k] * mmSim.ak[k] + mmSim.bk[k] * mmSim.bk[k]);
            }
            mmSim.totalEnergy = Math.max(1e-4, eSum);

            const nextCutoff = Math.max(minKeepCutoff, kFreq);
            if (nextCutoff !== Math.round(targetVal)) {
                syncSliderAndTelemetryOnly(nextCutoff);
            } else {
                if (paramReadout) paramReadout.textContent = formatSliderDisplay(targetVal);
                updateTelemetryForDomain(targetVal);
                ensureLoop();
            }
        };

        canvas.addEventListener('pointerdown', (e) => {
            if (!mmSim.initialized) resetMathSquareWave();
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getMathMethodsLayout();

            if (
                x >= lay.resetX - 4 && x <= lay.resetX + lay.resetW + 4 &&
                y >= lay.resetY - 4 && y <= lay.resetY + lay.resetH + 4
            ) {
                resetMathSquareWave();
                if (paramReadout) paramReadout.textContent = formatSliderDisplay(targetVal);
                updateTelemetryForDomain(targetVal);
                ensureLoop();
                return;
            }

            if (x >= lay.wx0 - 6 && x <= lay.wx1 + 6 && y >= lay.specTop - 6) {
                isDraggingCanvas = true;
                mmSim.dragMode = 'bar';
                canvas.classList.add('is-grabbing');
                canvas.setPointerCapture(e.pointerId);
                applyMathBarDrag(x, y, lay);
                return;
            }

            if (x >= lay.wx0 - 6 && x <= lay.wx1 + 6 && y >= lay.waveTop - 8 && y <= lay.waveBot + 10) {
                isDraggingCanvas = true;
                mmSim.dragMode = 'sketch';
                mmSim.lastSketchIdx = -1;
                canvas.classList.add('is-grabbing');
                canvas.setPointerCapture(e.pointerId);
                applyMathSketch(x, y, lay, true);
                return;
            }

            // Dragging/clicking on Left-Lens epicycle dial scrubs phase θ manually
            if (x < lay.splitX) {
                isDraggingCanvas = true;
                mmSim.dragMode = 'phase';
                canvas.classList.add('is-grabbing');
                canvas.setPointerCapture(e.pointerId);
                mmSim.phase = ((Math.atan2(lay.waveCy - y, x - lay.epiCx) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
                ensureLoop();
            }
        });

        canvas.addEventListener('pointermove', (e) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getMathMethodsLayout();

            if (isDraggingCanvas) {
                if (mmSim.dragMode === 'sketch') applyMathSketch(x, y, lay, false);
                else if (mmSim.dragMode === 'bar') applyMathBarDrag(x, y, lay);
                else if (mmSim.dragMode === 'phase') {
                    mmSim.phase = ((Math.atan2(lay.waveCy - y, x - lay.epiCx) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
                    ensureLoop();
                }
                return;
            }

            let hover = null;
            let barIdx = -1;
            if (
                x >= lay.resetX - 4 && x <= lay.resetX + lay.resetW + 4 &&
                y >= lay.resetY - 4 && y <= lay.resetY + lay.resetH + 4
            ) {
                hover = 'resetBtn';
            } else if (x >= lay.wx0 && x <= lay.wx1 && y >= lay.specTop - 4) {
                hover = 'bar';
                const slotW = Math.max(8, (lay.wx1 - lay.wx0) / 16);
                barIdx = Math.max(0, Math.min(15, Math.floor((x - lay.wx0) / slotW)));
            } else if (x >= lay.wx0 && x <= lay.wx1 && y >= lay.waveTop && y <= lay.waveBot) {
                hover = 'sketch';
            }

            if (hover !== mmSim.hoverTarget || barIdx !== mmSim.hoverBarIdx) {
                mmSim.hoverTarget = hover;
                mmSim.hoverBarIdx = barIdx;
                canvas.classList.toggle('is-hover-handle', hover !== null);
                ensureLoop();
            }
        });

        const endMathDrag = () => {
            if (!isDraggingCanvas) return;
            isDraggingCanvas = false;
            mmSim.dragMode = null;
            mmSim.lastSketchIdx = -1;
            canvas.classList.remove('is-grabbing');
            ensureLoop();
        };
        canvas.addEventListener('pointerup', endMathDrag);
        canvas.addEventListener('pointercancel', endMathDrag);
        canvas.addEventListener('pointerleave', () => {
            if (mmSim.hoverTarget !== null || mmSim.hoverBarIdx !== -1) {
                mmSim.hoverTarget = null;
                mmSim.hoverBarIdx = -1;
                canvas.classList.remove('is-hover-handle');
                ensureLoop();
            }
        });
    } else if (domain === 'philosophy-of-physics') {
        canvas.classList.add('is-direct-stage');

        const hitPhilosophyTarget = (x, y, lay, isHover = false) => {
            if (
                x >= lay.togX - 4 && x <= lay.togX + lay.togW + 4 &&
                y >= lay.togY - 4 && y <= lay.togY + lay.togH + 4
            ) {
                return 'toggle';
            }
            if (Math.hypot(x - lay.bobX, y - lay.benchMidY) <= lay.dialR + 16) {
                return 'dial';
            }
            if (x < lay.splitX && Math.hypot(x - lay.srcX, y - lay.benchMidY) <= 24) {
                return 'source';
            }
            if (x >= lay.gx0 - 10 && x <= lay.gx1 + 10 && (!isHover || (y >= lay.gyTop - 8 && y <= lay.gy0 + 14))) {
                return 'curve';
            }
            if (isHover) return null;
            return x < lay.splitX ? 'dial' : 'curve';
        };

        const applyPhilosophyDrag = (clientX, clientY) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = clientX - rect.left;
            const y = clientY - rect.top;
            const lay = getPhilosophyLayout();

            if (philSim.dragMode === 'dial') {
                // Angle of pointer around Bob's polarizer center (folded cleanly into [0°, 90°] polarization quadrant)
                let angDeg = (Math.atan2(lay.benchMidY - y, x - lay.bobX) * 180) / Math.PI;
                angDeg = ((angDeg % 180) + 180) % 180;
                if (angDeg > 90) angDeg = 180 - angDeg;
                const snapped = Math.round(angDeg / 0.5) * 0.5;
                onParamInput(snapped, 'canvas');
                return;
            }

            if (philSim.dragMode === 'curve') {
                const frac = Math.max(0, Math.min(1, (x - lay.gx0) / Math.max(60, lay.gx1 - lay.gx0)));
                const snapped = Math.round((frac * 90) / 0.5) * 0.5;
                onParamInput(snapped, 'canvas');
            }
        };

        canvas.addEventListener('pointerdown', (e) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getPhilosophyLayout();
            const hit = hitPhilosophyTarget(x, y, lay);

            if (hit === 'toggle') {
                philSim.ontology = philSim.ontology === 'quantum' ? 'lhv' : 'quantum';
                philSim.pairs = [];
                philSim.burstLeft = 14;
                resetPhilEmpiricalStats(false);
                if (paramReadout) paramReadout.textContent = formatSliderDisplay(targetVal);
                updateTelemetryForDomain(targetVal);
                ensureLoop();
                return;
            }

            if (hit === 'source') {
                philSim.burstLeft = 18;
                ensureLoop();
                return;
            }

            isDraggingCanvas = true;
            philSim.dragMode = hit === 'dial' ? 'dial' : 'curve';
            canvas.classList.add('is-grabbing');
            canvas.setPointerCapture(e.pointerId);
            applyPhilosophyDrag(e.clientX, e.clientY);
        });

        canvas.addEventListener('pointermove', (e) => {
            if (isDraggingCanvas && philSim.dragMode) {
                applyPhilosophyDrag(e.clientX, e.clientY);
                return;
            }
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const lay = getPhilosophyLayout();
            const hover = hitPhilosophyTarget(x, y, lay, true);
            if (hover !== philSim.hoverTarget) {
                philSim.hoverTarget = hover;
                canvas.classList.toggle('is-hover-handle', hover !== null);
                ensureLoop();
            }
        });

        const endPhilosophyDrag = () => {
            if (!isDraggingCanvas) return;
            isDraggingCanvas = false;
            philSim.dragMode = null;
            canvas.classList.remove('is-grabbing');
            ensureLoop();
        };
        canvas.addEventListener('pointerup', endPhilosophyDrag);
        canvas.addEventListener('pointercancel', endPhilosophyDrag);
        canvas.addEventListener('pointerleave', () => {
            if (philSim.hoverTarget !== null) {
                philSim.hoverTarget = null;
                canvas.classList.remove('is-hover-handle');
                ensureLoop();
            }
        });
    } else {
        canvas.addEventListener('pointerdown', (e) => {
            isDraggingCanvas = true;
            canvas.setPointerCapture(e.pointerId);
            scrubFromPointer(e.clientX);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (isDraggingCanvas) scrubFromPointer(e.clientX);
        });
        canvas.addEventListener('pointerup', () => { isDraggingCanvas = false; });
        canvas.addEventListener('pointercancel', () => { isDraggingCanvas = false; });
    }

    window.addEventListener('resize', resizeCanvas);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) ensureLoop();
    });

    if ('IntersectionObserver' in window) {
        const visObs = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                isCanvasVisible = entry.isIntersecting;
                if (isCanvasVisible) ensureLoop();
            });
        }, { threshold: 0.05 });
        visObs.observe(canvas);
    }

    if (paramReadout) paramReadout.textContent = formatSliderDisplay(targetVal);
    syncStopButtons(targetVal);
    updateTelemetryForDomain(targetVal);
    resizeCanvas();
    ensureLoop();

    // =========================================================================
    // 3. DOMAIN COMPUTATIONAL LAB HOVER-TO-IGNITE MICRO-CANVASES (STILL AT REST)
    // =========================================================================
    const labCanvases = Array.from(document.querySelectorAll('.ps-lab-canvas[data-lab-plate]'));

    const PLATE_RENDERERS = {
        kerr(pCtx, w, h, t, active) {
            const cx = w * 0.5, cy = h * 0.52, rs = 17;
            for (let k = 0; k < 3; k++) {
                const rad = rs * (1.42 + k * 0.34);
                pCtx.beginPath();
                pCtx.ellipse(cx + 2, cy, rad * 1.45, rad * 0.92, 0, Math.PI * 1.08, Math.PI * 1.92);
                pCtx.strokeStyle = `rgba(251, 191, 36, ${(0.45 - k * 0.12).toFixed(2)})`;
                pCtx.lineWidth = 1.4 - k * 0.25;
                pCtx.stroke();
            }
            for (let rIdx = 0; rIdx < 4; rIdx++) {
                const rx = rs * (2.3 + rIdx * 0.72), ry = rx * 0.23;
                pCtx.beginPath();
                pCtx.ellipse(cx, cy + 2, rx, ry, -0.07, Math.PI * 0.52, Math.PI * 1.48);
                pCtx.strokeStyle = rIdx === 0 ? '#fef08a' : `rgba(251, 191, 36, ${(0.82 - rIdx * 0.18).toFixed(2)})`;
                pCtx.lineWidth = rIdx === 0 ? 2.1 : 1.3;
                pCtx.stroke();
                pCtx.beginPath();
                pCtx.ellipse(cx, cy + 2, rx, ry, -0.07, -Math.PI * 0.48, Math.PI * 0.48);
                pCtx.strokeStyle = `rgba(217, 119, 6, ${(0.42 - rIdx * 0.08).toFixed(2)})`;
                pCtx.lineWidth = 1.15;
                pCtx.stroke();
            }
            for (let p = 0; p < 7; p++) {
                const ang = (p * Math.PI * 2) / 7 - t * (2.6 - (p % 3) * 0.35);
                const rx = rs * (2.45 + (p % 3) * 0.68), ry = rx * 0.23;
                const px = cx + Math.cos(ang) * rx;
                const py = cy + 2 + Math.sin(ang) * ry - (px - cx) * 0.07;
                const dop = 0.55 - 0.45 * Math.cos(ang);
                pCtx.beginPath();
                pCtx.arc(px, py, 1.3 + dop * (active ? 1.5 : 0.9), 0, Math.PI * 2);
                pCtx.fillStyle = dop > 0.6 ? '#fef9c3' : 'rgba(251, 191, 36, 0.55)';
                pCtx.fill();
            }
            pCtx.beginPath();
            pCtx.ellipse(cx + 2.5, cy, rs * 1.06, rs * 0.98, 0, 0, Math.PI * 2);
            pCtx.fillStyle = '#020617';
            pCtx.fill();
            pCtx.strokeStyle = '#fde047';
            pCtx.lineWidth = 1.5;
            pCtx.stroke();
        },

        pendulum(pCtx, w, h, t, active) {
            const cx = w * 0.5, cy = h * 0.5, amp = h * 0.34;
            [-1, 1].forEach((sgn) => {
                pCtx.beginPath();
                for (let px = 12; px <= w - 12; px += 4) {
                    const th = ((px - cx) / (w * 0.34)) * Math.PI;
                    const y = cy + sgn * Math.cos(th * 0.5) * amp;
                    if (px === 12) pCtx.moveTo(px, y);
                    else pCtx.lineTo(px, y);
                }
                pCtx.strokeStyle = 'rgba(244, 114, 182, 0.32)';
                pCtx.lineWidth = 1.2;
                pCtx.stroke();
            });
            for (let i = 0; i < 24; i++) {
                const ang = (i / 24) * Math.PI * 3.6 + (active ? t * 0.45 : 0);
                const rad = 0.55 + 0.35 * Math.sin(i * 1.9);
                pCtx.beginPath();
                pCtx.arc(cx + Math.cos(ang) * (w * 0.31 * rad), cy + Math.sin(ang * 1.5) * (amp * 0.85 * rad), 1.5, 0, Math.PI * 2);
                pCtx.fillStyle = i % 3 === 0 ? '#fbcfe8' : 'rgba(244, 114, 182, 0.72)';
                pCtx.fill();
            }
            const phase = active ? t * 2.6 : 1.1;
            pCtx.beginPath();
            for (let k = 0; k <= 26; k++) {
                const tau = phase - k * 0.065;
                const px = cx + Math.sin(tau) * (w * 0.24) + Math.sin(tau * 0.61) * (w * 0.08);
                const py = cy + Math.cos(tau) * (amp * 0.74) + Math.cos(tau * 1.7) * (amp * 0.18);
                if (k === 0) pCtx.moveTo(px, py);
                else pCtx.lineTo(px, py);
            }
            pCtx.strokeStyle = '#f472b6';
            pCtx.lineWidth = 1.85;
            pCtx.stroke();
        },

        legendre(pCtx, w, h, t, active) {
            const leftCx = w * 0.27, baseY = h * 0.78, spanW = w * 0.17, curveH = h * 0.56;
            pCtx.beginPath();
            for (let s = -24; s <= 24; s++) {
                const u = s / 24;
                const x = leftCx + u * spanW, y = baseY - u * u * curveH;
                if (s === -24) pCtx.moveTo(x, y);
                else pCtx.lineTo(x, y);
            }
            pCtx.strokeStyle = '#a78bfa';
            pCtx.lineWidth = 1.9;
            pCtx.stroke();

            const phase = active ? t * 1.9 : 0.75;
            const u0 = 0.68 * Math.cos(phase);
            const tx = leftCx + u0 * spanW, ty = baseY - u0 * u0 * curveH;
            const slope = (-2 * u0 * curveH) / spanW;
            pCtx.beginPath();
            pCtx.moveTo(tx - 24, ty - slope * 24);
            pCtx.lineTo(tx + 24, ty + slope * 24);
            pCtx.strokeStyle = '#ddd6fe';
            pCtx.lineWidth = 1.35;
            pCtx.stroke();

            const rightCx = w * 0.74, rightCy = h * 0.5;
            [0.48, 0.78, 1.06].forEach((s, idx) => {
                pCtx.beginPath();
                pCtx.ellipse(rightCx, rightCy, w * 0.14 * s, h * 0.31 * s, 0, 0, Math.PI * 2);
                pCtx.strokeStyle = idx === 1 ? 'rgba(167, 139, 250, 0.85)' : 'rgba(167, 139, 250, 0.28)';
                pCtx.lineWidth = idx === 1 ? 1.7 : 1.05;
                pCtx.stroke();
            });
            pCtx.beginPath();
            pCtx.arc(rightCx + Math.sin(phase) * (w * 0.14 * 0.78), rightCy - Math.cos(phase) * (h * 0.31 * 0.78), 3.4, 0, Math.PI * 2);
            pCtx.fillStyle = '#ede9fe';
            pCtx.fill();
        },

        nbody(pCtx, w, h, t, active) {
            const cx = w * 0.5, cy = h * 0.5, rx = w * 0.33, ry = h * 0.32;
            // Chenciner-Montgomery Figure-8 lemniscate choreography
            pCtx.beginPath();
            for (let s = 0; s <= 120; s++) {
                const a = (s / 120) * Math.PI * 2;
                const denom = 1 + Math.sin(a) * Math.sin(a);
                const x = cx + (rx * Math.cos(a)) / denom;
                const y = cy + (ry * 1.35 * Math.sin(a) * Math.cos(a)) / denom;
                if (s === 0) pCtx.moveTo(x, y);
                else pCtx.lineTo(x, y);
            }
            pCtx.closePath();
            pCtx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
            pCtx.lineWidth = 1.4;
            pCtx.stroke();

            const cols = ['#38bdf8', '#fbbf24', '#f472b6'];
            const phase = active ? t * 2.2 : 0.4;
            for (let b = 0; b < 3; b++) {
                const a = phase + (b * Math.PI * 2) / 3;
                const denom = 1 + Math.sin(a) * Math.sin(a);
                const bx = cx + (rx * Math.cos(a)) / denom;
                const by = cy + (ry * 1.35 * Math.sin(a) * Math.cos(a)) / denom;
                pCtx.beginPath();
                pCtx.arc(bx, by, 4.1, 0, Math.PI * 2);
                pCtx.fillStyle = cols[b];
                pCtx.fill();
            }
        },

        explainer(pCtx, w, h, t, active) {
            const rootX = w * 0.16, rootY = h * 0.5;
            const nodes = [
                { x: w * 0.48, y: h * 0.25, label: '∂L/∂q', dim: '[MLT⁻²]' },
                { x: w * 0.48, y: h * 0.75, label: 'd/dt(∂L/∂q̇)', dim: '[MLT⁻²]' },
                { x: w * 0.8, y: h * 0.25, label: 'Symmetry', dim: 'δS = 0' },
                { x: w * 0.8, y: h * 0.75, label: 'Invariance', dim: 'CAS ✓' },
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
                pCtx.strokeStyle = idx === activeIdx ? 'rgba(56, 189, 248, 0.9)' : 'rgba(56, 189, 248, 0.28)';
                pCtx.lineWidth = idx === activeIdx ? 1.8 : 1.15;
                pCtx.stroke();
            });
            pCtx.beginPath();
            pCtx.arc(rootX, rootY, 4.8, 0, Math.PI * 2);
            pCtx.fillStyle = '#38bdf8';
            pCtx.fill();
            pCtx.font = '600 9.5px "Space Grotesk", monospace';
            pCtx.textBaseline = 'middle';
            nodes.forEach((n, idx) => {
                const lit = idx === activeIdx;
                pCtx.beginPath();
                pCtx.arc(n.x, n.y, 3.5, 0, Math.PI * 2);
                pCtx.fillStyle = lit ? '#bae6fd' : '#0284c7';
                pCtx.fill();
                pCtx.fillStyle = lit ? '#f8fafc' : 'rgba(203, 213, 225, 0.78)';
                pCtx.fillText(n.label, n.x + 7, n.y - 5);
                pCtx.fillStyle = lit ? '#38bdf8' : 'rgba(100, 116, 139, 0.85)';
                pCtx.fillText(n.dim, n.x + 7, n.y + 7);
            });
        },

        universe_graph(pCtx, w, h, t, active) {
            const tiers = [
                [{ x: w * 0.12, y: h * 0.34 }, { x: w * 0.12, y: h * 0.68 }],
                [{ x: w * 0.37, y: h * 0.22 }, { x: w * 0.37, y: h * 0.52 }, { x: w * 0.37, y: h * 0.8 }],
                [{ x: w * 0.63, y: h * 0.28 }, { x: w * 0.63, y: h * 0.66 }],
                [{ x: w * 0.88, y: h * 0.36 }, { x: w * 0.88, y: h * 0.7 }],
            ];
            const dagEdges = [
                [tiers[0][0], tiers[1][0]], [tiers[0][0], tiers[1][1]], [tiers[0][1], tiers[1][1]],
                [tiers[0][1], tiers[1][2]], [tiers[1][0], tiers[2][0]], [tiers[1][1], tiers[2][0]],
                [tiers[1][1], tiers[2][1]], [tiers[1][2], tiers[2][1]], [tiers[2][0], tiers[3][0]],
                [tiers[2][0], tiers[3][1]], [tiers[2][1], tiers[3][1]],
            ];
            dagEdges.forEach(([a, b]) => {
                const mx = (a.x + b.x) * 0.5;
                pCtx.beginPath();
                pCtx.moveTo(a.x, a.y);
                pCtx.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y);
                pCtx.strokeStyle = 'rgba(52, 211, 153, 0.18)';
                pCtx.lineWidth = 1.05;
                pCtx.stroke();
            });
            const altRoute = active && Math.floor((t * 0.55) % 2) === 1;
            const pathNodes = altRoute
                ? [tiers[0][1], tiers[1][1], tiers[2][1], tiers[3][1]]
                : [tiers[0][0], tiers[1][1], tiers[2][0], tiers[3][0]];
            for (let i = 0; i < pathNodes.length - 1; i++) {
                const a = pathNodes[i], b = pathNodes[i + 1], mx = (a.x + b.x) * 0.5;
                pCtx.beginPath();
                pCtx.moveTo(a.x, a.y);
                pCtx.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y);
                pCtx.strokeStyle = '#34d399';
                pCtx.lineWidth = 2.0;
                pCtx.stroke();
            }
            if (active) {
                const prog = (t * 1.35) % 3;
                const seg = Math.min(2, Math.floor(prog)), u = prog - seg;
                const a = pathNodes[seg], b = pathNodes[seg + 1], mx = (a.x + b.x) * 0.5, inv = 1 - u;
                const px = inv * inv * inv * a.x + 3 * inv * inv * u * mx + 3 * inv * u * u * mx + u * u * u * b.x;
                const py = inv * inv * inv * a.y + 3 * inv * inv * u * a.y + 3 * inv * u * u * b.y + u * u * u * b.y;
                pCtx.beginPath();
                pCtx.arc(px, py, 3.1, 0, Math.PI * 2);
                pCtx.fillStyle = '#ecfdf5';
                pCtx.fill();
            }
            tiers.forEach((col) => col.forEach((n) => {
                const onPath = pathNodes.includes(n);
                pCtx.beginPath();
                pCtx.arc(n.x, n.y, onPath ? 4.1 : 2.8, 0, Math.PI * 2);
                pCtx.fillStyle = onPath ? '#6ee7b7' : 'rgba(52, 211, 153, 0.38)';
                pCtx.fill();
            }));
        },

        quantum_tunneling(pCtx, w, h, t, active) {
            const baseY = h * 0.62, bLeft = w * 0.46, bRight = w * 0.57, bTop = h * 0.16;
            pCtx.fillStyle = 'rgba(56, 189, 248, 0.11)';
            pCtx.fillRect(bLeft, bTop, bRight - bLeft, baseY - bTop);
            pCtx.strokeStyle = 'rgba(125, 211, 252, 0.52)';
            pCtx.lineWidth = 1.25;
            pCtx.strokeRect(bLeft, bTop, bRight - bLeft, baseY - bTop);

            const phase = active ? t * 6.2 : 1.1;
            const kappa = 1.45 / Math.max(12, bRight - bLeft);
            const transAmp = Math.exp(-kappa * (bRight - bLeft));
            pCtx.beginPath();
            for (let px = 14; px <= w - 14; px += 2) {
                let val;
                if (px < bLeft) {
                    const dist = (bLeft - px) / (bLeft - 14);
                    const packet = Math.exp(-Math.pow((dist - 0.42) / 0.36, 2));
                    val = 24 * packet * (Math.cos(px * 0.28 - phase) + 0.35 * Math.cos(-px * 0.28 - phase + 0.6));
                } else if (px <= bRight) {
                    const bVal = 24 * Math.exp(-Math.pow(0.42 / 0.36, 2)) * (Math.cos(bLeft * 0.28 - phase) + 0.35 * Math.cos(-bLeft * 0.28 - phase + 0.6));
                    val = bVal * Math.exp(-kappa * (px - bLeft));
                } else {
                    const transBase = 24 * Math.exp(-Math.pow(0.42 / 0.36, 2)) * transAmp * 1.18;
                    val = transBase * Math.cos(bLeft * 0.28 + (px - bRight) * 0.28 - phase);
                }
                if (px === 14) pCtx.moveTo(px, baseY - val);
                else pCtx.lineTo(px, baseY - val);
            }
            pCtx.strokeStyle = '#64ffda';
            pCtx.lineWidth = 1.75;
            pCtx.stroke();
        },

        correspondence(pCtx, w, h, t, active) {
            const cy = h * 0.64, margin = 20, span = w - margin * 2;
            const phase = active ? t * 2.3 : 0.55;
            const centerX = w * 0.5 + Math.sin(phase) * (span * 0.28);
            const sigma = active ? 26 + 8 * Math.cos(t * 1.5) : 28;
            pCtx.beginPath();
            for (let px = margin; px <= w - margin; px += 2) {
                const dx = px - centerX;
                const env = Math.exp(-(dx * dx) / (2 * sigma * sigma));
                const y = cy - env * (18 + Math.cos(px * 0.28 - (active ? t * 6 : 1.2)) * 18);
                if (px === margin) pCtx.moveTo(px, y);
                else pCtx.lineTo(px, y);
            }
            pCtx.strokeStyle = '#64ffda';
            pCtx.lineWidth = 1.65;
            pCtx.stroke();
            pCtx.beginPath();
            pCtx.arc(centerX, cy - 36, 3.2, 0, Math.PI * 2);
            pCtx.fillStyle = '#ccfbf1';
            pCtx.fill();
        },

        noether(pCtx, w, h, t, active) {
            const cx = w * 0.5, cy = h * 0.54;
            [0.42, 0.72, 1.0].forEach((s, idx) => {
                pCtx.beginPath();
                pCtx.ellipse(cx, cy, w * 0.33 * s, h * 0.32 * s, 0, 0, Math.PI * 2);
                pCtx.strokeStyle = idx === 1 ? 'rgba(52, 211, 153, 0.86)' : 'rgba(52, 211, 153, 0.24)';
                pCtx.lineWidth = idx === 1 ? 1.85 : 1.05;
                pCtx.stroke();
            });
            const ang = active ? -t * 2.1 : -0.75;
            const px = cx + Math.cos(ang) * (w * 0.33 * 0.72);
            const py = cy + Math.sin(ang) * (h * 0.32 * 0.72);
            pCtx.beginPath();
            pCtx.moveTo(px, py);
            pCtx.lineTo(px - Math.sin(ang) * 24, py + Math.cos(ang) * 11);
            pCtx.strokeStyle = '#a7f3d0';
            pCtx.lineWidth = 1.7;
            pCtx.stroke();
            pCtx.beginPath();
            pCtx.arc(px, py, 3.5, 0, Math.PI * 2);
            pCtx.fillStyle = '#ecfdf5';
            pCtx.fill();
        },

        vortex(pCtx, w, h, t, active) {
            const cx = w * 0.22, cy = h * 0.5, r = 12;
            const phase = active ? t * 4.2 : 1.0;
            for (let i = -3; i <= 3; i++) {
                if (i === 0) continue;
                const y0 = cy + i * 10;
                pCtx.beginPath();
                for (let x = 10; x <= w - 10; x += 5) {
                    const dx = x - cx;
                    let y = y0 + ((y0 - cy) * r * r * 1.4) / (dx * dx + (y0 - cy) * (y0 - cy) + 60);
                    if (dx > 0) {
                        y += Math.exp(-Math.pow((y0 - cy) / 24, 2)) * Math.min(1, dx / 40) * Math.sin(dx * 0.07 - phase) * 11;
                    }
                    if (x === 10) pCtx.moveTo(x, y);
                    else pCtx.lineTo(x, y);
                }
                pCtx.strokeStyle = 'rgba(45, 212, 191, 0.56)';
                pCtx.lineWidth = 1.3;
                pCtx.stroke();
            }
            pCtx.beginPath();
            pCtx.arc(cx, cy, r, 0, Math.PI * 2);
            pCtx.fillStyle = '#020617';
            pCtx.fill();
            pCtx.strokeStyle = '#2dd4bf';
            pCtx.lineWidth = 1.8;
            pCtx.stroke();
        },

        notation(pCtx, w, h, t, active) {
            const cols = [
                { x: w * 0.2, title: 'VECTOR', eq: '∇ × B − ∂E/∂t' },
                { x: w * 0.5, title: 'TENSOR', eq: '∂_μ F^μν = μ₀J^ν' },
                { x: w * 0.8, title: 'FORMS', eq: 'd⋆F = μ₀ J' },
            ];
            const litIdx = active ? Math.floor((t * 1.4) % 3) : 1;
            pCtx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
            pCtx.lineWidth = 1.1;
            pCtx.beginPath();
            pCtx.moveTo(w * 0.29, h * 0.52);
            pCtx.lineTo(w * 0.39, h * 0.52);
            pCtx.moveTo(w * 0.61, h * 0.52);
            pCtx.lineTo(w * 0.71, h * 0.52);
            pCtx.stroke();

            pCtx.textAlign = 'center';
            cols.forEach((c, idx) => {
                const lit = idx === litIdx;
                pCtx.font = '700 8.5px "Space Grotesk", sans-serif';
                pCtx.fillStyle = lit ? '#38bdf8' : 'rgba(148, 163, 184, 0.65)';
                pCtx.fillText(c.title, c.x, h * 0.32);
                pCtx.font = '600 10.5px "Space Grotesk", monospace';
                pCtx.fillStyle = lit ? '#f8fafc' : 'rgba(203, 213, 225, 0.65)';
                pCtx.fillText(c.eq, c.x, h * 0.58);
            });
            pCtx.textAlign = 'left';
        },

        bell(pCtx, w, h, t, active) {
            const gx0 = 20, gx1 = w - 20, gy0 = h - 14, gyTop = 14;
            const yOf = (s) => gy0 - (s / 3.05) * (gy0 - gyTop);
            pCtx.setLineDash([3, 3]);
            pCtx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
            pCtx.beginPath();
            pCtx.moveTo(gx0, yOf(2.0));
            pCtx.lineTo(gx1, yOf(2.0));
            pCtx.stroke();
            pCtx.setLineDash([]);

            pCtx.beginPath();
            for (let d = 0; d <= 90; d += 1) {
                const rad = (d * Math.PI) / 180;
                const s = Math.abs(3 * Math.cos(2 * rad) - Math.cos(6 * rad));
                const x = gx0 + (d / 90) * (gx1 - gx0), y = yOf(s);
                if (d === 0) pCtx.moveTo(x, y);
                else pCtx.lineTo(x, y);
            }
            pCtx.strokeStyle = '#c084fc';
            pCtx.lineWidth = 1.85;
            pCtx.stroke();

            const deg = active ? 45 + 38 * Math.sin(t * 1.5) : 22.5;
            const rad = (deg * Math.PI) / 180;
            const sNow = Math.abs(3 * Math.cos(2 * rad) - Math.cos(6 * rad));
            pCtx.beginPath();
            pCtx.arc(gx0 + (deg / 90) * (gx1 - gx0), yOf(sNow), 3.6, 0, Math.PI * 2);
            pCtx.fillStyle = sNow > 2 ? '#f3e8ff' : '#94a3b8';
            pCtx.fill();
        },

        maxwell_demon(pCtx, w, h, t, active) {
            const bx = 24, by = 14, bw = w - 48, bh = h - 28, midX = w * 0.5;
            pCtx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
            pCtx.lineWidth = 1.2;
            pCtx.strokeRect(bx, by, bw, bh);
            pCtx.beginPath();
            pCtx.moveTo(midX, by);
            pCtx.lineTo(midX, h * 0.38);
            pCtx.moveTo(midX, h * 0.62);
            pCtx.lineTo(midX, by + bh);
            pCtx.stroke();

            const tau = active ? t * 1.6 : 0.7;
            for (let i = 0; i < 14; i++) {
                const hot = i % 2 === 0;
                const chamberX = hot ? midX + 8 : bx + 8;
                const span = bw * 0.5 - 16;
                const px = chamberX + ((Math.sin(i * 2.3 + tau * (hot ? 2.2 : 1.0)) * 0.5 + 0.5) * span);
                const py = by + 8 + ((Math.cos(i * 1.7 + tau * (hot ? 1.9 : 0.9)) * 0.5 + 0.5) * (bh - 16));
                pCtx.beginPath();
                pCtx.arc(px, py, 2.5, 0, Math.PI * 2);
                pCtx.fillStyle = hot ? '#fb923c' : '#38bdf8';
                pCtx.fill();
            }
        },

        path_integral(pCtx, w, h, t, active) {
            const ax = 26, bx = w - 26, cy = h * 0.52;
            const tau = active ? t * 2.2 : 0.8;
            for (let k = -3; k <= 3; k++) {
                pCtx.beginPath();
                for (let s = 0; s <= 50; s++) {
                    const u = s / 50;
                    const x = ax + (bx - ax) * u;
                    const env = Math.sin(Math.PI * u);
                    const y = cy + k * 9 * env + (k === 0 ? 0 : Math.sin(u * Math.PI * (2 + Math.abs(k)) + tau + k) * 5 * env);
                    if (s === 0) pCtx.moveTo(x, y);
                    else pCtx.lineTo(x, y);
                }
                pCtx.strokeStyle = k === 0 ? '#e9d5ff' : 'rgba(192, 132, 252, 0.36)';
                pCtx.lineWidth = k === 0 ? 2.1 : 1.1;
                pCtx.stroke();
            }
        },

        anthropic(pCtx, w, h, t, active) {
            const cx = w * 0.5, cy = h * 0.5;
            // Habitable stellar-stability island contour in (α, α_G) parameter space
            [1.0, 0.65, 0.35].forEach((s, idx) => {
                pCtx.beginPath();
                pCtx.ellipse(cx, cy, w * 0.28 * s, h * 0.3 * s, -0.22, 0, Math.PI * 2);
                pCtx.strokeStyle = idx === 1 ? 'rgba(251, 191, 36, 0.82)' : 'rgba(251, 191, 36, 0.24)';
                pCtx.lineWidth = idx === 1 ? 1.7 : 1.0;
                pCtx.stroke();
            });
            const ang = active ? t * 1.7 : 0.5;
            const px = cx + Math.cos(ang) * (w * 0.12), py = cy + Math.sin(ang * 1.4) * (h * 0.12);
            pCtx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
            pCtx.beginPath();
            pCtx.moveTo(px - 8, py); pCtx.lineTo(px + 8, py);
            pCtx.moveTo(px, py - 8); pCtx.lineTo(px, py + 8);
            pCtx.stroke();
            pCtx.beginPath();
            pCtx.arc(px, py, 3.2, 0, Math.PI * 2);
            pCtx.fillStyle = '#fef9c3';
            pCtx.fill();
        },

        em_field(pCtx, w, h, t, active) {
            const p1 = { x: w * 0.36, y: h * 0.5 }, p2 = { x: w * 0.64, y: h * 0.5 };
            const q2 = active ? -Math.cos(t * 1.4) : -1;
            for (let i = 0; i < 12; i++) {
                const a = (i / 12) * Math.PI * 2 + 0.12;
                let x = p1.x + Math.cos(a) * 8, y = p1.y + Math.sin(a) * 8;
                pCtx.beginPath();
                pCtx.moveTo(x, y);
                for (let s = 0; s < 55; s++) {
                    const dx1 = x - p1.x, dy1 = y - p1.y, r1 = Math.pow(dx1 * dx1 + dy1 * dy1 + 30, 1.5);
                    const dx2 = x - p2.x, dy2 = y - p2.y, r2 = Math.pow(dx2 * dx2 + dy2 * dy2 + 30, 1.5);
                    const ex = dx1 / r1 + q2 * (dx2 / r2), ey = dy1 / r1 + q2 * (dy2 / r2);
                    const m = Math.hypot(ex, ey) || 1e-5;
                    x += (ex / m) * 5; y += (ey / m) * 5;
                    pCtx.lineTo(x, y);
                    if (q2 < -0.1 && Math.hypot(x - p2.x, y - p2.y) < 8) break;
                    if (x < 0 || x > w || y < 0 || y > h) break;
                }
                pCtx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
                pCtx.lineWidth = 1.2;
                pCtx.stroke();
            }
            pCtx.beginPath(); pCtx.arc(p1.x, p1.y, 5.5, 0, Math.PI * 2); pCtx.fillStyle = '#f87171'; pCtx.fill();
            pCtx.beginPath(); pCtx.arc(p2.x, p2.y, 5.5, 0, Math.PI * 2); pCtx.fillStyle = q2 < 0 ? '#38bdf8' : '#f87171'; pCtx.fill();
        },
    };

    const labPlateStates = labCanvases.map((cEl) => {
        const key = cEl.getAttribute('data-lab-plate') || '';
        const renderer = PLATE_RENDERERS[key];
        const parentItem = cEl.closest('.ps-lab-item');
        const pCtx = cEl.getContext('2d');
        const state = { cEl, pCtx, renderer, w: 380, h: 92, active: false, raf: null, tOffset: 0, lastStart: 0 };

        function drawPlate(tSec) {
            if (!renderer) return;
            pCtx.clearRect(0, 0, state.w, state.h);
            renderer(pCtx, state.w, state.h, tSec, state.active);
        }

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

        function stepPlate(now) {
            if (!state.active || document.hidden) {
                state.raf = null;
                return;
            }
            drawPlate(state.tOffset + (now - state.lastStart) * 0.001);
            state.raf = requestAnimationFrame(stepPlate);
        }

        function ignite() {
            if (state.active) return;
            state.active = true;
            state.lastStart = performance.now();
            if (!state.raf) state.raf = requestAnimationFrame(stepPlate);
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
})();
