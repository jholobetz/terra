(function () {
    'use strict';

    const root = document.querySelector('.playable-syllabus-view');
    if (!root) return;

    const domain = root.getAttribute('data-domain-slug') || 'classical-mechanics';
    const canvas = document.getElementById('playable-axiom-canvas');
    const slider = document.getElementById('playable-axiom-slider');
    const paramReadout = document.getElementById('playable-param-readout');
    const telemetryStrip = document.getElementById('playable-telemetry-strip');

    // =========================================================================
    // 1. SYLLABUS FILTER, SCROLL-SPY & EQUATION DRAWER
    // =========================================================================
    const filterInput = document.getElementById('directory-filter-input');
    const matchCounter = document.getElementById('directory-match-counter');
    const chapterSections = Array.from(document.querySelectorAll('.ps-chapter-section'));
    const allRows = Array.from(document.querySelectorAll('.ps-treatise-row'));
    const jumpLinks = Array.from(document.querySelectorAll('.ps-jump-link'));

    if (filterInput) {
        const applyFilter = () => {
            const q = filterInput.value.trim().toLowerCase();
            let hits = 0;

            chapterSections.forEach(sec => {
                let secHits = 0;
                sec.querySelectorAll('.ps-treatise-row').forEach(row => {
                    const hay = (row.getAttribute('data-title') || '') + ' ' + (row.getAttribute('data-subtopic-slug') || '');
                    const match = !q || hay.includes(q);
                    row.style.display = match ? '' : 'none';
                    if (match) {
                        secHits++;
                        hits++;
                    }
                });
                sec.style.display = secHits > 0 ? '' : 'none';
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

    if ('IntersectionObserver' in window && chapterSections.length > 0 && jumpLinks.length > 0) {
        const spy = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const id = '#' + entry.target.id;
                    jumpLinks.forEach(link => {
                        link.classList.toggle('is-current', link.getAttribute('href') === id);
                    });
                }
            });
        }, { rootMargin: '-18% 0px -68% 0px', threshold: 0 });

        chapterSections.forEach(sec => spy.observe(sec));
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
        'fluids-nonlinear',
        'quantum-physics',
        'classical-mechanics',
        'thermodynamics-statistical-mechanics',
        'theoretical-physics',
    ]);

    function setTelemetry(items) {
        if (!telemetryStrip) return;
        telemetryStrip.innerHTML = items
            .map(it => `<div class="ps-telem-item"><span class="ps-telem-lbl">${it.label}</span><span class="ps-telem-val${it.accent ? ' is-accent' : ''}">${it.value}</span></div>`)
            .join('');
    }

    function formatSliderDisplay(v) {
        const step = parseFloat(slider.step) || 0.01;
        if (step >= 1) return String(Math.round(v));
        if (step >= 0.1) return v.toFixed(1);
        return v.toFixed(2);
    }

    // Persistent thermal particles for thermodynamics chamber
    const gasParticles = Array.from({ length: 34 }, (_, i) => ({
        x: ((i * 73) % 100) / 100,
        y: ((i * 41 + 17) % 100) / 100,
        vx: Math.cos(i * 1.9),
        vy: Math.sin(i * 1.9),
    }));

    function drawLabel(text, x, y, color = '#94a3b8', align = 'left', size = 11) {
        ctx.save();
        ctx.font = `600 ${size}px "Space Grotesk", sans-serif`;
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.fillText(text, x, y);
        ctx.restore();
    }

    // --- 1. RELATIVITY: Minkowski Lorentz Boost & Invariant Light Cone ---
    function renderRelativity(beta) {
        const ox = W * 0.44;
        const oy = H * 0.78;
        const R = Math.min(W * 0.42, H * 0.7);
        const gamma = 1 / Math.sqrt(Math.max(1e-4, 1 - beta * beta));

        // Rest-frame orthogonal grid
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        for (let g = -4; g <= 4; g++) {
            const d = (g / 4) * R;
            ctx.beginPath();
            ctx.moveTo(ox - R, oy - Math.abs(d));
            ctx.lineTo(ox + R, oy - Math.abs(d));
            ctx.moveTo(ox + d, oy);
            ctx.lineTo(ox + d, oy - R);
            ctx.stroke();
        }

        // Shaded causal future light cone
        ctx.fillStyle = 'rgba(250, 204, 21, 0.055)';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox - R, oy - R);
        ctx.lineTo(ox + R, oy - R);
        ctx.closePath();
        ctx.fill();

        // Invariant hyperbola c^2 t^2 - x^2 = s^2
        const tauScale = R * 0.46;
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        for (let u = -1.35; u <= 1.35; u += 0.05) {
            const hx = ox + tauScale * Math.sinh(u);
            const hy = oy - tauScale * Math.cosh(u);
            if (hy >= oy - R - 8) {
                if (u === -1.35) ctx.moveTo(hx, hy);
                else ctx.lineTo(hx, hy);
            }
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // 45° Invariant Light-Cone Rays (x = ±ct)
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ox - R, oy - R);
        ctx.lineTo(ox, oy);
        ctx.lineTo(ox + R, oy - R);
        ctx.stroke();
        drawLabel('x = +ct (Light Cone)', ox + R - 6, oy - R + 14, '#facc15', 'right', 10.5);

        // Rest-frame axes (x, ct)
        ctx.strokeStyle = 'rgba(148,163,184,0.5)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(ox - R * 1.05, oy);
        ctx.lineTo(ox + R * 1.05, oy);
        ctx.moveTo(ox, oy + 18);
        ctx.lineTo(ox, oy - R * 1.04);
        ctx.stroke();
        drawLabel('ct', ox - 8, oy - R + 4, '#94a3b8', 'right');
        drawLabel('x', ox + R + 8, oy + 4, '#94a3b8', 'left');

        // Boosted (ct', x') axes scissoring toward x = ct at angle atan(beta)
        const len = R * 0.98;
        const norm = Math.hypot(1, beta);
        const ctPx = ox + (beta / norm) * len;
        const ctPy = oy - (1 / norm) * len;
        const xPx = ox + (1 / norm) * len;
        const xPy = oy - (beta / norm) * len;

        ctx.strokeStyle = accent(0.95);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ctPx, ctPy);
        ctx.moveTo(ox, oy);
        ctx.lineTo(xPx, xPy);
        ctx.stroke();

        drawLabel("ct'", ctPx + 6, ctPy + 2, accent(1), 'left', 12);
        drawLabel("x'", xPx + 6, xPy + 4, accent(1), 'left', 12);

        // Event of moving clock at proper time tau = 1 along hyperbola
        const evX = ox + tauScale * gamma * beta;
        const evY = oy - tauScale * gamma;
        if (evY > 10) {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(evX, evY, 4.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // --- 2. FLUIDS: Cylinder Wake & Von Kármán Vortex Bifurcation ---
    function renderFluids(Re, t) {
        const cx = W * 0.22;
        const cy = H * 0.5;
        const cylR = 24;
        const onset = Math.max(0, (Re - 47) / 233);
        const freq = 1.2 + onset * 3.4;

        // Streamlines
        const rows = 13;
        for (let i = 0; i < rows; i++) {
            const y0 = ((i + 0.5) / rows) * (H - 24) + 12;
            const dy0 = y0 - cy;
            ctx.beginPath();
            ctx.lineWidth = Math.abs(dy0) < 48 ? 1.5 : 1.05;
            ctx.strokeStyle = Math.abs(dy0) < 52 ? accent(0.75) : 'rgba(148, 163, 184, 0.24)';

            for (let x = 8; x <= W - 8; x += 8) {
                const dx = x - cx;
                const r2 = dx * dx + dy0 * dy0 + 180;
                let y = y0 + dy0 * ((cylR * cylR * 1.25) / r2);

                if (dx > cylR * 0.6) {
                    const wakeEnv = Math.exp(-(dy0 * dy0) / 4800) * Math.min(1, (dx - cylR * 0.6) / 70);
                    if (Re > 47) {
                        const k = 0.042;
                        y += wakeEnv * onset * 30 * Math.sin(k * dx - t * freq);
                    } else if (Re > 15) {
                        const recirc = ((Re - 15) / 32) * Math.exp(-dx / 65);
                        y += dy0 * recirc * 0.35;
                    }
                }
                if (x === 8) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }

        // Shedding vortex cores downstream when Re > 47
        if (onset > 0.02) {
            const spacing = 74;
            const phaseShift = ((t * freq) / 0.042) % (spacing * 2);
            for (let k = 0; k < 7; k++) {
                const vx = cx + 52 + k * spacing + (phaseShift % spacing);
                if (vx > W - 16) continue;
                const sign = (k + Math.floor(phaseShift / spacing)) % 2 === 0 ? 1 : -1;
                const vy = cy + sign * (12 + onset * 14);
                ctx.strokeStyle = sign > 0 ? accent(0.55 * onset) : 'rgba(244, 114, 182, ' + (0.5 * onset).toFixed(2) + ')';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.arc(vx, vy, 7 + onset * 8, 0, Math.PI * 1.65);
                ctx.stroke();
            }
        }

        // Solid cylinder obstacle
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, cylR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }

    // --- 3. QUANTUM: 1D Rectangular Barrier Scattering & Tunneling ---
    function renderQuantum(ratio, t) {
        const midY = H * 0.56;
        const bLeft = W * 0.42;
        const bRight = W * 0.56;
        const bWidth = bRight - bLeft;
        const eLineY = midY - 34;
        const vTopY = midY - 34 * ratio;

        // Baseline & Energy level E
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(12, midY);
        ctx.lineTo(W - 12, midY);
        ctx.stroke();

        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = 'rgba(148,163,184,0.4)';
        ctx.beginPath();
        ctx.moveTo(12, eLineY);
        ctx.lineTo(W - 12, eLineY);
        ctx.stroke();
        ctx.setLineDash([]);
        drawLabel('Particle Energy E', 16, eLineY - 6, '#94a3b8', 'left', 10.5);

        // Potential barrier box V_0
        const barH = midY - vTopY;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.13)';
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.fillRect(bLeft, vTopY, bWidth, barH);
        ctx.strokeRect(bLeft, vTopY, bWidth, barH);
        drawLabel('Barrier V₀', (bLeft + bRight) / 2, Math.max(16, vTopY - 6), '#e2e8f0', 'center', 10.5);

        // Exact 1D transmission amplitude magnitude
        const k1 = 0.095;
        const aScaled = 1.55;
        let Tprob = 1;
        if (Math.abs(ratio - 1) < 0.015) {
            Tprob = 1 / (1 + (aScaled * aScaled) / 4);
        } else if (ratio > 1) {
            const sh = Math.sinh(aScaled * Math.sqrt(ratio - 1));
            Tprob = 1 / (1 + (ratio * ratio * sh * sh) / (4 * ratio * (ratio - 1)));
        } else {
            const sn = Math.sin(aScaled * Math.sqrt(1 - ratio));
            Tprob = 1 / (1 + (ratio * ratio * sn * sn) / (4 * (1 - ratio)));
        }
        const Tamp = Math.sqrt(Math.max(0.02, Tprob));
        const Ramp = Math.sqrt(Math.max(0, 1 - Tprob));
        const amp = 42;

        // Wavefunction Re[psi(x, t)]
        ctx.beginPath();
        ctx.strokeStyle = accent(0.95);
        ctx.lineWidth = 2.2;
        for (let x = 14; x <= W - 14; x += 3) {
            let y = midY;
            if (x < bLeft) {
                const dx = x - bLeft;
                const inc = Math.cos(k1 * dx - t * 3.2);
                const ref = Ramp * Math.cos(-k1 * dx - t * 3.2 + 0.6);
                y = midY - (inc + 0.55 * ref) * amp * 0.72;
            } else if (x <= bRight) {
                const frac = (x - bLeft) / bWidth;
                if (ratio >= 1) {
                    const kappa = Math.sqrt(ratio - 1) * 2.1;
                    const env = ((1 - Tamp) * Math.exp(-kappa * frac) + Tamp);
                    y = midY - env * Math.cos(-t * 3.2) * amp * 0.72;
                } else {
                    const k2 = k1 * Math.sqrt(1 - ratio);
                    y = midY - Math.cos(k2 * (x - bLeft) - t * 3.2) * amp * 0.72;
                }
            } else {
                const dx = x - bRight;
                y = midY - Tamp * Math.cos(k1 * dx - t * 3.2) * amp * 0.72;
            }
            if (x === 14) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
        return Tprob;
    }

    // --- 4. CLASSICAL MECHANICS: Pendulum + Symplectic Phase Space ---
    function renderClassical(eNorm, t) {
        // Left: physical pendulum; Right: (theta, p) phase space
        const pivX = W * 0.16;
        const pivY = H * 0.48;
        const L = 74;

        // Phase space background contours on right
        const pcx = W * 0.63;
        const pcy = H * 0.52;
        const scaleX = 56;
        const scaleY = 38;

        const levels = [-0.6, -0.1, 0.45, 1.0, 1.45];
        levels.forEach(lv => {
            const isSep = Math.abs(lv - 1.0) < 0.02;
            ctx.strokeStyle = isSep ? 'rgba(250, 204, 21, 0.35)' : 'rgba(255,255,255,0.1)';
            ctx.lineWidth = isSep ? 1.3 : 1;
            for (const sgn of [1, -1]) {
                ctx.beginPath();
                let started = false;
                for (let th = -Math.PI * 1.35; th <= Math.PI * 1.35; th += 0.06) {
                    const p2 = 2 * (lv + Math.cos(th));
                    if (p2 >= 0) {
                        const x = pcx + th * scaleX;
                        const y = pcy - sgn * Math.sqrt(p2) * scaleY;
                        if (!started) { ctx.moveTo(x, y); started = true; }
                        else ctx.lineTo(x, y);
                    } else started = false;
                }
                ctx.stroke();
            }
        });

        // Active energy contour
        ctx.strokeStyle = accent(0.95);
        ctx.lineWidth = 2.2;
        for (const sgn of [1, -1]) {
            ctx.beginPath();
            let started = false;
            for (let th = -Math.PI * 1.35; th <= Math.PI * 1.35; th += 0.04) {
                const p2 = 2 * (eNorm + Math.cos(th));
                if (p2 >= 0) {
                    const x = pcx + th * scaleX;
                    const y = pcy - sgn * Math.sqrt(p2) * scaleY;
                    if (!started) { ctx.moveTo(x, y); started = true; }
                    else ctx.lineTo(x, y);
                } else started = false;
            }
            ctx.stroke();
        }

        // Instantaneous state (theta(t), p(t))
        let thetaNow = 0;
        let pNow = 0;
        if (eNorm < 0.995) {
            const thMax = Math.acos(Math.max(-1, Math.min(1, -eNorm)));
            thetaNow = thMax * Math.sin(t * 1.8);
            const pMag = Math.sqrt(Math.max(0, 2 * (eNorm + Math.cos(thetaNow))));
            pNow = Math.cos(t * 1.8) >= 0 ? pMag : -pMag;
        } else {
            thetaNow = ((t * 2.2 + Math.PI) % (Math.PI * 2)) - Math.PI;
            pNow = Math.sqrt(Math.max(0, 2 * (eNorm + Math.cos(thetaNow))));
        }

        // Phase point dot
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pcx + thetaNow * scaleX, pcy - pNow * scaleY, 4.8, 0, Math.PI * 2);
        ctx.fill();
        drawLabel('θ', pcx + Math.PI * 1.35 * scaleX - 4, pcy + 14, '#64748b', 'right');
        drawLabel('p_θ', pcx + 6, 20, '#64748b', 'left');

        // Physical pendulum on left
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pivX, pivY, L, 0, Math.PI * 2);
        ctx.stroke();

        const bobX = pivX + Math.sin(thetaNow) * L;
        const bobY = pivY + Math.cos(thetaNow) * L;
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pivX, pivY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        ctx.fillStyle = accent(1);
        ctx.beginPath();
        ctx.arc(bobX, bobY, 8.5, 0, Math.PI * 2);
        ctx.fill();
    }

    // --- 5. ELECTROMAGNETISM: Two-Charge Superposition Field ---
    function renderElectromagnetism(qRatio) {
        const p1 = { x: W * 0.35, y: H * 0.5, q: 1 };
        const p2 = { x: W * 0.65, y: H * 0.5, q: qRatio };
        const nRays = 20;

        for (let i = 0; i < nRays; i++) {
            const ang = (i / nRays) * Math.PI * 2 + 0.08;
            let x = p1.x + Math.cos(ang) * 14;
            let y = p1.y + Math.sin(ang) * 14;
            ctx.beginPath();
            ctx.strokeStyle = accent(i % 2 === 0 ? 0.65 : 0.34);
            ctx.lineWidth = 1.3;
            ctx.moveTo(x, y);

            for (let s = 0; s < 140; s++) {
                const dx1 = x - p1.x, dy1 = y - p1.y;
                const r1 = Math.pow(dx1 * dx1 + dy1 * dy1 + 60, 1.5);
                const dx2 = x - p2.x, dy2 = y - p2.y;
                const r2 = Math.pow(dx2 * dx2 + dy2 * dy2 + 60, 1.5);
                const ex = p1.q * (dx1 / r1) + p2.q * (dx2 / r2);
                const ey = p1.q * (dy1 / r1) + p2.q * (dy2 / r2);
                const m = Math.hypot(ex, ey) || 1e-6;
                x += (ex / m) * 7;
                y += (ey / m) * 7;
                ctx.lineTo(x, y);
                if (p2.q < -0.05 && Math.hypot(x - p2.x, y - p2.y) < 13) break;
                if (x < -10 || x > W + 10 || y < -10 || y > H + 10) break;
            }
            ctx.stroke();
        }

        // If q2 > 0, trace outgoing rays from +q2 as well
        if (qRatio > 0.08) {
            const subRays = Math.max(6, Math.round(nRays * qRatio));
            for (let i = 0; i < subRays; i++) {
                const ang = (i / subRays) * Math.PI * 2 + 0.15;
                let x = p2.x + Math.cos(ang) * 14;
                let y = p2.y + Math.sin(ang) * 14;
                ctx.beginPath();
                ctx.strokeStyle = accent(0.45);
                ctx.lineWidth = 1.2;
                ctx.moveTo(x, y);
                for (let s = 0; s < 110; s++) {
                    const dx1 = x - p1.x, dy1 = y - p1.y;
                    const r1 = Math.pow(dx1 * dx1 + dy1 * dy1 + 60, 1.5);
                    const dx2 = x - p2.x, dy2 = y - p2.y;
                    const r2 = Math.pow(dx2 * dx2 + dy2 * dy2 + 60, 1.5);
                    const ex = dx1 / r1 + qRatio * (dx2 / r2);
                    const ey = dy1 / r1 + qRatio * (dy2 / r2);
                    const m = Math.hypot(ex, ey) || 1e-6;
                    x += (ex / m) * 7;
                    y += (ey / m) * 7;
                    ctx.lineTo(x, y);
                    if (x < -10 || x > W + 10 || y < -10 || y > H + 10) break;
                }
                ctx.stroke();
            }
        }

        // Charge markers
        ctx.fillStyle = '#f87171';
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, 11, 0, Math.PI * 2);
        ctx.fill();
        drawLabel('+q₁', p1.x, p1.y + 4, '#020617', 'center', 10);

        if (Math.abs(qRatio) > 0.03) {
            ctx.fillStyle = qRatio < 0 ? '#38bdf8' : '#f87171';
            ctx.beginPath();
            ctx.arc(p2.x, p2.y, 7 + Math.abs(qRatio) * 4, 0, Math.PI * 2);
            ctx.fill();
            drawLabel(qRatio < 0 ? '−q₂' : '+q₂', p2.x, p2.y + 3.5, '#020617', 'center', 9.5);
        }
    }

    // --- 6. THERMODYNAMICS: Kinetic Chamber + Maxwell-Boltzmann Distribution ---
    function renderThermodynamics(T, dt) {
        const boxX = 16, boxY = 24, boxW = 175, boxH = H - 48;
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(boxX, boxY, boxW, boxH);

        const speedScale = Math.sqrt(T / 300) * 1.45;
        gasParticles.forEach(p => {
            p.x += p.vx * speedScale * dt * 0.42;
            p.y += p.vy * speedScale * dt * 0.42;
            if (p.x < 0.04) { p.x = 0.04; p.vx = Math.abs(p.vx); }
            if (p.x > 0.96) { p.x = 0.96; p.vx = -Math.abs(p.vx); }
            if (p.y < 0.05) { p.y = 0.05; p.vy = Math.abs(p.vy); }
            if (p.y > 0.95) { p.y = 0.95; p.vy = -Math.abs(p.vy); }

            ctx.fillStyle = accent(0.85);
            ctx.beginPath();
            ctx.arc(boxX + p.x * boxW, boxY + p.y * boxH, 3.1, 0, Math.PI * 2);
            ctx.fill();
        });

        // Right: Maxwell-Boltzmann curve f(v)
        const gx0 = 225, gx1 = W - 18, gy0 = H - 30;
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath();
        ctx.moveTo(gx0, gy0);
        ctx.lineTo(gx1, gy0);
        ctx.stroke();

        // Reference 300K ghost curve
        const plotCurve = (temp, stroke, width, fillAlpha) => {
            const a = temp / 360;
            ctx.beginPath();
            for (let x = gx0; x <= gx1; x += 4) {
                const v = ((x - gx0) / (gx1 - gx0)) * 3.6;
                const fv = (v * v / Math.pow(a, 1.5)) * Math.exp(-(v * v) / a);
                const y = gy0 - fv * (H * 0.62);
                if (x === gx0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = stroke;
            ctx.lineWidth = width;
            ctx.stroke();
            if (fillAlpha > 0) {
                ctx.lineTo(gx1, gy0);
                ctx.lineTo(gx0, gy0);
                ctx.closePath();
                ctx.fillStyle = accent(fillAlpha);
                ctx.fill();
            }
        };

        plotCurve(300, 'rgba(148,163,184,0.28)', 1.1, 0);
        plotCurve(T, accent(0.95), 2.2, 0.11);

        const vpNorm = Math.sqrt(T / 360) / 3.6;
        const vpX = gx0 + Math.min(0.96, vpNorm) * (gx1 - gx0);
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = accent(0.7);
        ctx.beginPath();
        ctx.moveTo(vpX, gy0);
        ctx.lineTo(vpX, 26);
        ctx.stroke();
        ctx.setLineDash([]);
        drawLabel('Peak speed v_p', vpX + 6, 36, accent(1), 'left', 10.5);
        drawLabel('Molecular speed v →', gx1, gy0 + 18, '#64748b', 'right', 10.5);
    }

    // --- 7. ASTROPHYSICS: Friedmann Scale-Factor Evolution a(t) ---
    function renderAstrophysics(omL) {
        const omM = Math.max(0.02, 1 - omL);
        const gx0 = 46, gx1 = W - 20, gy0 = H - 30, gyTop = 20;

        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gx0, gyTop);
        ctx.lineTo(gx0, gy0);
        ctx.lineTo(gx1, gy0);
        ctx.stroke();

        // Integrate da/dt = sqrt(omM / a + omL * a^2)
        const integrate = (m, l) => {
            const pts = [];
            let a = 0.03;
            let t = 0;
            const dt = 0.015;
            let tNow = null;
            for (let i = 0; i < 240; i++) {
                pts.push([t, a]);
                if (tNow === null && a >= 1.0) tNow = t;
                const rate = Math.sqrt(Math.max(1e-4, m / a + l * a * a));
                a += rate * dt;
                t += dt;
                if (a > 3.2) break;
            }
            return { pts, tNow: tNow || 1.0 };
        };

        const ref = integrate(1.0, 0.0); // Matter-only Einstein-de Sitter
        const cur = integrate(omM, omL);
        const maxT = 2.6;
        const maxA = 2.8;

        const toXY = (t, a) => [
            gx0 + (t / maxT) * (gx1 - gx0),
            gy0 - Math.min(1, a / maxA) * (gy0 - gyTop),
        ];

        // Ghost matter-only curve
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ref.pts.forEach(([t, a], idx) => {
            if (t > maxT) return;
            const [x, y] = toXY(t, a);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        // Active universe curve
        ctx.strokeStyle = accent(0.95);
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        cur.pts.forEach(([t, a], idx) => {
            if (t > maxT) return;
            const [x, y] = toXY(t, a);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Present epoch a = 1 marker
        const [nx, ny] = toXY(cur.tNow, 1.0);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(nx, ny, 4.5, 0, Math.PI * 2);
        ctx.fill();
        drawLabel('Today (a = 1)', nx + 8, ny + 4, '#ffffff', 'left', 10.5);
        drawLabel('Scale factor a(t)', gx0 + 8, gyTop + 10, '#94a3b8', 'left', 10.5);
        drawLabel('Cosmic time H₀t →', gx1, gy0 + 18, '#64748b', 'right', 10.5);
    }

    // --- 8. CONDENSED MATTER: Brillouin Electronic Band Gap ---
    function renderCondensedMatter(delta) {
        const cx = W * 0.5;
        const cy = H * 0.5;
        const halfW = W * 0.4;
        const scaleE = 46;

        // Zone boundaries k = ±π/a
        ctx.strokeStyle = 'rgba(255,255,255,0.13)';
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(cx - halfW, 18);
        ctx.lineTo(cx - halfW, H - 22);
        ctx.moveTo(cx + halfW, 18);
        ctx.lineTo(cx + halfW, H - 22);
        ctx.moveTo(cx - halfW - 20, cy);
        ctx.lineTo(cx + halfW + 20, cy);
        ctx.stroke();
        ctx.setLineDash([]);

        // Shaded forbidden band gap [-delta, +delta]
        if (delta > 0.02) {
            const gapHalfPx = delta * scaleE;
            ctx.fillStyle = accent(0.11);
            ctx.fillRect(cx - halfW, cy - gapHalfPx, halfW * 2, gapHalfPx * 2);
            drawLabel(`Band Gap E_g = ${(2 * delta).toFixed(2)} t`, cx, cy + 4, accent(1), 'center', 11);
        }

        // Conduction (+) and Valence (-) bands: E(k) = ±sqrt((2 cos(ka/2))^2 + delta^2)
        for (const band of [1, -1]) {
            ctx.beginPath();
            ctx.strokeStyle = band > 0 ? accent(0.95) : 'rgba(56, 189, 248, 0.85)';
            ctx.lineWidth = 2.3;
            for (let i = 0; i <= 160; i++) {
                const u = (i / 160) * 2 - 1; // ka / pi in [-1, 1]
                const ek = Math.sqrt(Math.pow(1.65 * Math.cos(u * Math.PI * 0.5), 2) + delta * delta);
                const x = cx + u * halfW;
                const y = cy - band * ek * scaleE;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }

        drawLabel('−π/a', cx - halfW, H - 7, '#64748b', 'center', 10.5);
        drawLabel('0', cx, H - 7, '#64748b', 'center', 10.5);
        drawLabel('+π/a', cx + halfW, H - 7, '#64748b', 'center', 10.5);
    }

    // --- 9. STANDARD MODEL: Higgs Potential V(phi) ---
    function renderStandardModel(mu2) {
        const cx = W * 0.5;
        const baseY = H * 0.64;
        const lambda = 0.55;
        const scaleX = 135;
        const scaleY = 72;

        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(30, baseY);
        ctx.lineTo(W - 30, baseY);
        ctx.moveTo(cx, 16);
        ctx.lineTo(cx, H - 16);
        ctx.stroke();

        ctx.beginPath();
        ctx.strokeStyle = accent(0.95);
        ctx.lineWidth = 2.4;
        for (let i = 0; i <= 200; i++) {
            const phi = ((i / 200) * 2 - 1) * 2.15;
            const V = 0.5 * mu2 * phi * phi + 0.25 * lambda * Math.pow(phi, 4);
            const x = cx + phi * scaleX;
            const y = baseY - V * scaleY;
            if (y > 8 && y < H - 6) {
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
        }
        ctx.stroke();

        if (mu2 < -0.02) {
            const vev = Math.sqrt(-mu2 / lambda);
            const vMin = 0.5 * mu2 * vev * vev + 0.25 * lambda * Math.pow(vev, 4);
            for (const sgn of [-1, 1]) {
                const vx = cx + sgn * vev * scaleX;
                const vy = baseY - vMin * scaleY;
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(vx, vy, 4.8, 0, Math.PI * 2);
                ctx.fill();
                drawLabel(sgn > 0 ? '+v' : '−v', vx, vy + 17, accent(1), 'center', 11);
            }
        } else {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(cx, baseY, 4.8, 0, Math.PI * 2);
            ctx.fill();
            drawLabel('⟨φ⟩ = 0', cx + 10, baseY - 8, '#e2e8f0', 'left', 10.5);
        }
        drawLabel('Higgs Field φ →', W - 34, baseY - 8, '#64748b', 'right', 10.5);
    }

    // --- 10. THEORETICAL PHYSICS: Feynman Sum-Over-Histories ---
    function renderTheoretical(hbar, t) {
        const ax = 54, ay = H * 0.68;
        const bx = W - 54, by = H * 0.3;

        for (let k = -6; k <= 6; k++) {
            const isClassical = k === 0;
            const dS = k * k * 0.22;
            const coherence = Math.exp(-dS / Math.max(0.04, hbar * 1.4));
            ctx.beginPath();
            ctx.lineWidth = isClassical ? 2.5 : 1.15;
            ctx.strokeStyle = isClassical ? accent(0.98) : `rgba(148, 163, 184, ${(0.07 + coherence * 0.45).toFixed(3)})`;

            for (let i = 0; i <= 80; i++) {
                const u = i / 80;
                const x = ax + (bx - ax) * u;
                const classicalSag = Math.sin(u * Math.PI) * 24;
                const fluct = isClassical
                    ? 0
                    : Math.sin(u * Math.PI) * k * 18 + Math.sin(u * Math.PI * 2 + t * 1.6 + k) * 7 * Math.min(1, hbar);
                const y = ay + (by - ay) * u + classicalSag + fluct;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }

        for (const [px, py, lbl] of [[ax, ay, '(x_A, t_A)'], [bx, by, '(x_B, t_B)']]) {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(px, py, 4.8, 0, Math.PI * 2);
            ctx.fill();
            drawLabel(lbl, px, py + 18, '#cbd5e1', 'center', 10.5);
        }
    }

    // --- 11. MATHEMATICAL METHODS: Fourier Partial Sum Synthesis ---
    function renderMathMethods(N) {
        const nTerms = Math.max(1, Math.round(N));
        const x0 = 28, x1 = W - 28, cy = H * 0.5, amp = H * 0.32;

        // Target ideal square wave
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let i = 0; i <= 240; i++) {
            const th = (i / 240) * Math.PI * 2;
            const sq = Math.sin(th) >= 0 ? 1 : -1;
            const x = x0 + (i / 240) * (x1 - x0);
            const y = cy - sq * amp;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Individual harmonics (faint)
        for (let n = 1; n <= Math.min(nTerms, 6); n++) {
            const k = 2 * n - 1;
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(148,163,184,0.16)';
            ctx.lineWidth = 1;
            for (let i = 0; i <= 220; i++) {
                const th = (i / 220) * Math.PI * 2;
                const x = x0 + (i / 220) * (x1 - x0);
                const y = cy - ((4 / (Math.PI * k)) * Math.sin(k * th)) * amp;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }

        // Partial sum f_N(x)
        ctx.beginPath();
        ctx.strokeStyle = accent(0.96);
        ctx.lineWidth = 2.3;
        for (let i = 0; i <= 320; i++) {
            const th = (i / 320) * Math.PI * 2;
            let sum = 0;
            for (let n = 1; n <= nTerms; n++) {
                const k = 2 * n - 1;
                sum += (4 / (Math.PI * k)) * Math.sin(k * th);
            }
            const x = x0 + (i / 320) * (x1 - x0);
            const y = cy - sum * amp;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    }

    // --- 12. PHILOSOPHY OF PHYSICS: Bell-CHSH Nonlocality Curve ---
    function renderPhilosophy(thetaDeg) {
        const gx0 = 44, gx1 = W - 26, gy0 = H - 28, gyTop = 22;
        const maxS = 3.1;
        const yOf = (s) => gy0 - (s / maxS) * (gy0 - gyTop);

        // Classical ceiling |S| = 2 & Tsirelson bound 2*sqrt(2)
        const yClass = yOf(2.0);
        const yQuant = yOf(2 * Math.SQRT2);

        ctx.fillStyle = accent(0.08);
        ctx.fillRect(gx0, yQuant, gx1 - gx0, yClass - yQuant);

        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(gx0, yClass);
        ctx.lineTo(gx1, yClass);
        ctx.stroke();
        drawLabel('Classical Local-Realism Limit (|S| = 2)', gx1 - 4, yClass - 6, '#f87171', 'right', 10.5);

        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.beginPath();
        ctx.moveTo(gx0, yQuant);
        ctx.lineTo(gx1, yQuant);
        ctx.stroke();
        ctx.setLineDash([]);
        drawLabel('Tsirelson Quantum Bound (2√2 ≈ 2.828)', gx1 - 4, yQuant - 5, '#94a3b8', 'right', 10);

        // Quantum CHSH curve |3 cos(2θ) - cos(6θ)|
        ctx.beginPath();
        ctx.strokeStyle = accent(0.95);
        ctx.lineWidth = 2.3;
        for (let d = 0; d <= 90; d += 0.5) {
            const rad = (d * Math.PI) / 180;
            const sVal = Math.abs(3 * Math.cos(2 * rad) - Math.cos(6 * rad));
            const x = gx0 + (d / 90) * (gx1 - gx0);
            const y = yOf(sVal);
            if (d === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();

        const radNow = (thetaDeg * Math.PI) / 180;
        const sNow = Math.abs(3 * Math.cos(2 * radNow) - Math.cos(6 * radNow));
        const mx = gx0 + (thetaDeg / 90) * (gx1 - gx0);
        const my = yOf(sNow);

        ctx.fillStyle = sNow > 2.0001 ? accent(1) : '#ffffff';
        ctx.beginPath();
        ctx.arc(mx, my, 5.2, 0, Math.PI * 2);
        ctx.fill();
        drawLabel('Detector angle θ (0° → 90°)', gx1, gy0 + 18, '#64748b', 'right', 10.5);
        return sNow;
    }

    function updateTelemetryForDomain(v) {
        switch (domain) {
            case 'relativity': {
                const g = 1 / Math.sqrt(Math.max(1e-4, 1 - v * v));
                setTelemetry([
                    { label: 'Lorentz Factor γ', value: g.toFixed(3), accent: true },
                    { label: 'Time Dilation dτ/dt', value: (1 / g).toFixed(3) },
                    { label: 'Axis Tilt arctan(v/c)', value: ((Math.atan(v) * 180) / Math.PI).toFixed(1) + '°' },
                ]);
                break;
            }
            case 'fluids-nonlinear': {
                const regime = v < 15 ? 'Creeping Laminar' : (v <= 47 ? 'Steady Twin Wake' : 'Von Kármán Vortex Street');
                const st = v > 47 ? (0.198 * (1 - 19.7 / v)).toFixed(3) : '0.000 (Steady)';
                setTelemetry([
                    { label: 'Flow Regime', value: regime, accent: v > 47 },
                    { label: 'Strouhal Number St', value: st },
                    { label: 'Critical Threshold', value: 'Re_c ≈ 47' },
                ]);
                break;
            }
            case 'quantum-physics': {
                const Tprob = renderQuantumTelemetry(v);
                setTelemetry([
                    { label: 'Transmission |T|²', value: (Tprob * 100).toFixed(1) + '%', accent: true },
                    { label: 'Reflection |R|²', value: ((1 - Tprob) * 100).toFixed(1) + '%' },
                    { label: 'Regime', value: v > 1 ? 'Quantum Tunneling (E < V₀)' : 'Over-Barrier Wave (E ≥ V₀)' },
                ]);
                break;
            }
            case 'classical-mechanics': {
                const reg = v < 0.98 ? 'Bound Libration' : (v <= 1.03 ? 'Homoclinic Separatrix' : 'Continuous Rotation');
                setTelemetry([
                    { label: 'Phase Regime', value: reg, accent: true },
                    { label: 'Peak Momentum p_max', value: Math.sqrt(Math.max(0, 2 * (v + 1))).toFixed(2) },
                    { label: 'Separatrix Threshold', value: 'E / mgℓ = 1.00' },
                ]);
                break;
            }
            case 'electromagnetism': {
                const cfg = v < -0.25 ? 'Attractive Dipole' : (Math.abs(v) <= 0.25 ? 'Near-Monopole Field' : 'Repulsive Saddle');
                setTelemetry([
                    { label: 'Field Topology', value: cfg, accent: true },
                    { label: 'Net Enclosed Flux ∮E·dA', value: ((1 + v)).toFixed(2) + ' q₁/ε₀' },
                    { label: 'Midpoint |E(0)|', value: Math.abs(1 - v).toFixed(2) + ' E₀' },
                ]);
                break;
            }
            case 'thermodynamics-statistical-mechanics': {
                const vp = Math.round(410 * Math.sqrt(v / 300));
                const ds = (1.5 * Math.log(v / 300)).toFixed(2);
                setTelemetry([
                    { label: 'Most Probable Speed v_p', value: vp + ' m/s (N₂)', accent: true },
                    { label: 'Entropy Shift ΔS / Nk_B', value: (ds >= 0 ? '+' : '') + ds },
                    { label: 'Mean Energy ⟨E⟩', value: '3/2 k_B T' },
                ]);
                break;
            }
            case 'astrophysics': {
                const omM = (1 - v).toFixed(2);
                const q0 = (0.5 * (1 - v) - v).toFixed(2);
                setTelemetry([
                    { label: 'Matter Fraction Ω_m', value: omM },
                    { label: 'Deceleration q₀', value: q0, accent: parseFloat(q0) < 0 },
                    { label: 'Cosmic Expansion', value: parseFloat(q0) < 0 ? 'Accelerating (q₀ < 0)' : 'Decelerating (q₀ ≥ 0)' },
                ]);
                break;
            }
            case 'condensed-matter': {
                const state = v < 0.04 ? 'Gapless Metal / Semimetal' : (v < 0.6 ? 'Direct-Gap Semiconductor' : 'Wide-Gap Insulator');
                setTelemetry([
                    { label: 'Electronic Phase', value: state, accent: true },
                    { label: 'Band Gap E_g', value: (2 * v).toFixed(2) + ' t' },
                    { label: 'Zone Boundary', value: 'k = ±π/a' },
                ]);
                break;
            }
            case 'standard-model': {
                const broken = v < -0.02;
                const vev = broken ? Math.sqrt(-v / 0.55).toFixed(2) : '0.00';
                setTelemetry([
                    { label: 'Electroweak Vacuum', value: broken ? 'Spontaneously Broken' : 'Symmetric (Unbroken)', accent: broken },
                    { label: 'Higgs VEV ⟨φ⟩ = ±v', value: '±' + vev },
                    { label: 'Boson Mass Scale m_W ∝ g v', value: broken ? 'Massive Gauge Bosons' : 'Massless (m_W = 0)' },
                ]);
                break;
            }
            case 'theoretical-physics': {
                const reg = v < 0.2 ? 'Classical Extremal Limit (δS = 0)' : (v < 0.7 ? 'Semiclassical WKB Regime' : 'Deep Quantum Fluctuations');
                setTelemetry([
                    { label: 'Path Regime', value: reg, accent: true },
                    { label: 'Phase Weight', value: 'exp(i S[x] / ℏ)' },
                    { label: 'Stationary Trajectory', value: 'Euler–Lagrange Path' },
                ]);
                break;
            }
            case 'mathematical-methods': {
                const n = Math.max(1, Math.round(v));
                setTelemetry([
                    { label: 'Highest Harmonic', value: `${2 * n - 1} ω₀`, accent: true },
                    { label: 'Basis Functions', value: `${n} Orthogonal Sine Modes` },
                    { label: 'Jump Overshoot', value: 'Gibbs Constant ≈ 8.95%' },
                ]);
                break;
            }
            case 'philosophy-of-physics': {
                const rad = (v * Math.PI) / 180;
                const s = Math.abs(3 * Math.cos(2 * rad) - Math.cos(6 * rad));
                const violates = s > 2.0001;
                setTelemetry([
                    { label: 'CHSH Correlation |S(θ)|', value: s.toFixed(3), accent: violates },
                    { label: 'Ontological Verdict', value: violates ? 'Violates Local Realism (|S| > 2)' : 'Compatible with Local Hidden Variables', accent: violates },
                    { label: 'Tsirelson Maximum', value: '2√2 ≈ 2.828 at 22.5°' },
                ]);
                break;
            }
        }
    }

    function renderQuantumTelemetry(ratio) {
        const aScaled = 1.55;
        if (Math.abs(ratio - 1) < 0.015) return 1 / (1 + (aScaled * aScaled) / 4);
        if (ratio > 1) {
            const sh = Math.sinh(aScaled * Math.sqrt(ratio - 1));
            return 1 / (1 + (ratio * ratio * sh * sh) / (4 * ratio * (ratio - 1)));
        }
        const sn = Math.sin(aScaled * Math.sqrt(1 - ratio));
        return 1 / (1 + (ratio * ratio * sn * sn) / (4 * (1 - ratio)));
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
            case 'relativity': renderRelativity(smoothVal); break;
            case 'fluids-nonlinear': renderFluids(smoothVal, t); break;
            case 'quantum-physics': renderQuantum(smoothVal, t); break;
            case 'classical-mechanics': renderClassical(smoothVal, t); break;
            case 'electromagnetism': renderElectromagnetism(smoothVal); break;
            case 'thermodynamics-statistical-mechanics': renderThermodynamics(smoothVal, prefersReduced ? 0 : dt); break;
            case 'astrophysics': renderAstrophysics(smoothVal); break;
            case 'condensed-matter': renderCondensedMatter(smoothVal); break;
            case 'standard-model': renderStandardModel(smoothVal); break;
            case 'theoretical-physics': renderTheoretical(smoothVal, t); break;
            case 'mathematical-methods': renderMathMethods(smoothVal); break;
            case 'philosophy-of-physics': renderPhilosophy(smoothVal); break;
            default: renderClassical(smoothVal, t); break;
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
        drawFrame(performance.now());
    }

    function onParamInput(newVal) {
        const min = parseFloat(slider.min);
        const max = parseFloat(slider.max);
        const clamped = Math.max(min, Math.min(max, newVal));
        slider.value = String(clamped);
        targetVal = parseFloat(slider.value);
        if (paramReadout) paramReadout.textContent = formatSliderDisplay(targetVal);
        updateTelemetryForDomain(targetVal);
        ensureLoop();
    }

    slider.addEventListener('input', () => {
        onParamInput(parseFloat(slider.value));
    });

    // Direct horizontal scrubbing on the canvas itself (Ciechanowski interaction)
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
        onParamInput(snapped);
    };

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
    updateTelemetryForDomain(targetVal);
    resizeCanvas();
    ensureLoop();
})();
