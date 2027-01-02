document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('simulation-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const controls = document.getElementById('controls');
    if (!ctx || !controls) return;

    // Inject Cosmic Instrument controls
    controls.innerHTML = `
        <div class="control-group">
            <label style="font-weight: 600; color: #fff; margin-bottom: 6px; display: block;">Alignment Presets:</label>
            <div class="sim-preset-grid">
                <button type="button" id="gl-preset-offset" class="btn btn-primary">Offset Arcs</button>
                <button type="button" id="gl-preset-ring" class="btn btn-secondary">On-Axis Ring</button>
                <button type="button" id="gl-preset-weak" class="btn btn-secondary">Weak Deflection</button>
                <button type="button" id="gl-preset-strong" class="btn btn-secondary">Strong Starfield</button>
            </div>
        </div>
        <div class="control-group">
            <label>Black Hole Mass (M): <span id="m-val" class="math-value" style="color: #c084fc; font-weight: 700;">30</span></label>
            <input type="range" id="m-slider" min="15" max="55" step="1" value="30" style="width: 100%">
        </div>
        <div class="control-group">
            <label style="margin-bottom: 4px; display: block;">Sky Plane Background:</label>
            <select id="viz-mode" style="width: 100%; padding: 7px 10px; background: rgba(2, 6, 23, 0.8); color: #f8fafc; border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 7px; font-size: 0.82rem; outline: none;">
                <option value="grid">Spacetime Coordinate Grid</option>
                <option value="starfield">Background Starfield</option>
            </select>
        </div>
        <div class="control-group">
            <button type="button" id="reset-sim" class="btn btn-secondary" style="width: 100%">↺ Reset Ray Bundle</button>
        </div>
        <div class="physics-readout" style="background: rgba(2, 6, 23, 0.65); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 9px; padding: 10px 12px; font-size: 0.8rem; display: flex; flex-direction: column; gap: 5px;">
            <div style="display: flex; justify-content: space-between;"><span>Horizon (r_s = 2M):</span><strong id="rs-val" style="color: #f87171; font-family: monospace;">60 px</strong></div>
            <div style="display: flex; justify-content: space-between;"><span>Photon Sphere (3M):</span><strong id="rph-val" style="color: #fbbf24; font-family: monospace;">90 px</strong></div>
            <div style="display: flex; justify-content: space-between;"><span>Critical Impact (b_c):</span><strong id="bc-val" style="color: #fdba74; font-family: monospace;">156 px</strong></div>
            <div style="display: flex; justify-content: space-between;"><span>Einstein Radius (R_E):</span><strong id="re-val" style="color: #38bdf8; font-family: monospace;">110 px</strong></div>
            <div style="display: flex; justify-content: space-between;"><span>Total Magnification (μ):</span><strong id="mu-val" style="color: #34d399; font-family: monospace;">1.66×</strong></div>
        </div>
        <div class="wb-context-bar">
            Drag the extended source on the right sky plane toward the optical axis to stretch twin tangential arcs into a full 360° Einstein ring.
        </div>
    `;

    const mSlider = document.getElementById('m-slider');
    const vizModeSelect = document.getElementById('viz-mode');
    const mVal = document.getElementById('m-val');
    const rsVal = document.getElementById('rs-val');
    const rphVal = document.getElementById('rph-val');
    const bcVal = document.getElementById('bc-val');
    const reVal = document.getElementById('re-val');
    const muVal = document.getElementById('mu-val');
    const resetSimBtn = document.getElementById('reset-sim');

    let M = 30;
    let rs = 2 * M;
    let rph = 3 * M;
    let bCrit = 3 * Math.sqrt(3) * M;
    let re = Math.sqrt(4 * M * 100);
    let vizMode = 'grid';
    let rafId = null;

    // Interactive extended background source
    const source = { x: 0, y: 0, radius: 11, isDragging: false };
    let stars = [];
    let rays = [];

    // Offscreen inverse-ray-shooting buffer (cached when stationary -> 0% idle CPU)
    const lensCanvas = document.createElement('canvas');
    const lensCtx = lensCanvas.getContext('2d');
    let lensImageData = null;
    let cachedLensKey = '';

    // Observer angular shadow radius theta_sh = 3*sqrt(3)*M / D_L (strictly inside R_E across M in [15, 55])
    function computeObserverShadowRadius(mass) {
        return (Math.sqrt(27) * mass) / 3.2;
    }

    // Exact Schwarzschild Binet null-geodesic central acceleration:
    // d^2 u / dphi^2 + u = 3 M u^2  <=>  d^2 r_vec / dsigma^2 = -(3 M L^2 / r^5) * r_vec
    // Weak-field deflection: Delta theta = 4 G M / (c^2 b); circular photon sphere: r_ph = 3 M, b_c = 3*sqrt(3)*M.
    function schwarzschildNullAccel(dx, dy, L2, mass) {
        const r2 = dx * dx + dy * dy;
        const r = Math.sqrt(r2);
        const r5 = Math.max(1e-6, r2 * r2 * r);
        const accelMag = (3.0 * mass * L2) / r5;
        return { ax: -accelMag * dx, ay: -accelMag * dy };
    }

    // Single 4th-order Runge-Kutta step preserving conserved angular momentum L^2 = b^2
    function rk4GeodesicStep(state, dt, cxLeft, cyLeft, mass) {
        const L2 = state.L2;

        const dx1 = state.x - cxLeft;
        const dy1 = state.y - cyLeft;
        const a1 = schwarzschildNullAccel(dx1, dy1, L2, mass);
        const k1x = state.vx;
        const k1y = state.vy;
        const k1vx = a1.ax;
        const k1vy = a1.ay;

        const x2 = state.x + 0.5 * dt * k1x;
        const y2 = state.y + 0.5 * dt * k1y;
        const a2 = schwarzschildNullAccel(x2 - cxLeft, y2 - cyLeft, L2, mass);
        const k2x = state.vx + 0.5 * dt * k1vx;
        const k2y = state.vy + 0.5 * dt * k1vy;
        const k2vx = a2.ax;
        const k2vy = a2.ay;

        const x3 = state.x + 0.5 * dt * k2x;
        const y3 = state.y + 0.5 * dt * k2y;
        const a3 = schwarzschildNullAccel(x3 - cxLeft, y3 - cyLeft, L2, mass);
        const k3x = state.vx + 0.5 * dt * k2vx;
        const k3y = state.vy + 0.5 * dt * k2vy;
        const k3vx = a3.ax;
        const k3vy = a3.ay;

        const x4 = state.x + dt * k3x;
        const y4 = state.y + dt * k3y;
        const a4 = schwarzschildNullAccel(x4 - cxLeft, y4 - cyLeft, L2, mass);
        const k4x = state.vx + dt * k3vx;
        const k4y = state.vy + dt * k3vy;
        const k4vx = a4.ax;
        const k4vy = a4.ay;

        state.x += (dt / 6.0) * (k1x + 2.0 * k2x + 2.0 * k3x + k4x);
        state.y += (dt / 6.0) * (k1y + 2.0 * k2y + 2.0 * k3y + k4y);
        state.vx += (dt / 6.0) * (k1vx + 2.0 * k2vx + 2.0 * k3vx + k4vx);
        state.vy += (dt / 6.0) * (k1vy + 2.0 * k2vy + 2.0 * k3vy + k4vy);
    }

    function updateMetricReadouts() {
        rs = 2 * M;
        rph = 3 * M;
        bCrit = 3 * Math.sqrt(3) * M;
        re = Math.sqrt(4 * M * 100);

        rsVal.innerText = Math.round(rs) + ' px';
        rphVal.innerText = Math.round(rph) + ' px';
        bcVal.innerText = Math.round(bCrit) + ' px';
        reVal.innerText = Math.round(re) + ' px';
        updateMagnificationReadout();
    }

    function updateMagnificationReadout() {
        const cxRight = (3 * canvas.width) / 4;
        const cyRight = canvas.height / 2;
        const s = Math.hypot(source.x - cxRight, source.y - cyRight);
        // Finite-source regularized dimensionless separation u = sqrt((beta/theta_E)^2 + (0.5 R_src / theta_E)^2)
        const uEff = Math.hypot(s / Math.max(1e-6, re), (0.5 * source.radius) / Math.max(1e-6, re));
        const mu = (uEff * uEff + 2.0) / (uEff * Math.sqrt(uEff * uEff + 4.0));
        if (muVal) {
            muVal.innerText = mu.toFixed(2) + '×';
        }
    }

    function init() {
        const cxRight = (3 * canvas.width) / 4;
        const cyRight = canvas.height / 2;

        source.x = cxRight + 68;
        source.y = cyRight - 46;
        source.isDragging = false;
        cachedLensKey = '';

        updateMetricReadouts();

        // Deterministic-feeling starfield on sky plane
        stars = [];
        for (let i = 0; i < 180; i++) {
            const rx = cxRight + (Math.random() - 0.5) * (canvas.width / 2 - 40);
            const ry = cyRight + (Math.random() - 0.5) * (canvas.height - 40);
            stars.push({
                sx: rx - cxRight,
                sy: ry - cyRight,
                brightness: 0.3 + Math.random() * 0.7,
                size: 1 + Math.random() * 1.4
            });
        }

        initRays();
    }

    // Left Panel: side-view photon geodesic bundle pre-propagated from asymptotic infinity (x = -infinity)
    function initRays() {
        rays = [];
        const cxLeft = canvas.width / 4;
        const cyLeft = canvas.height / 2;
        const halfH = canvas.height / 2 - 14;

        // Impact parameter list: regular bundle + critical grazing pair at ±1.004 b_c and plunging pair at ±0.985 b_c
        const impactParams = [];
        const numRegular = 14;
        for (let i = 0; i < numRegular; i++) {
            const frac = (i - (numRegular - 1) / 2) / ((numRegular - 1) / 2);
            const b = frac * halfH;
            if (Math.abs(b) < 6) continue;
            impactParams.push({ b, isCritical: false });
        }
        if (bCrit < halfH - 4) {
            impactParams.push({ b: -1.004 * bCrit, isCritical: true });
            impactParams.push({ b: 1.004 * bCrit, isCritical: true });
            impactParams.push({ b: -0.982 * bCrit, isCritical: false });
            impactParams.push({ b: 0.982 * bCrit, isCritical: false });
        }
        impactParams.sort((a, b) => a.b - b.b);

        const xAsymptotic = cxLeft - Math.max(2400, 60 * M);
        const xEntry = 8;

        for (const item of impactParams) {
            const b = item.b;
            const ray = {
                x: xAsymptotic,
                y: cyLeft + b,
                vx: 1.0,
                vy: 0.0,
                b: b,
                L2: b * b,
                isCritical: item.isCritical,
                path: [],
                active: true,
                swallowed: false,
                steps: 0
            };

            // Pre-propagate from asymptotic flat space up to left edge of canvas (x = xEntry)
            let guard = 0;
            while (ray.x < xEntry && guard < 400) {
                const distToEntry = xEntry - ray.x;
                const speed = Math.hypot(ray.vx, ray.vy) || 1.0;
                const step = Math.min(28.0, Math.max(1.5, distToEntry * 0.35)) / speed;
                rk4GeodesicStep(ray, step, cxLeft, cyLeft, M);
                guard++;
            }

            ray.path.push({ x: ray.x, y: ray.y });
            rays.push(ray);
        }

        ensureLoopRunning();
    }

    function stepRays() {
        const cxLeft = canvas.width / 4;
        const cyLeft = canvas.height / 2;
        const panelRight = canvas.width / 2;
        const arcStep = 2.4; // visual pixels per frame along geodesic
        let anyActive = false;

        for (const ray of rays) {
            if (!ray.active) continue;

            // Sub-step RK4 twice per frame for crisp strong-field photon-sphere wrapping at r = 3M
            for (let sub = 0; sub < 2; sub++) {
                const dx = ray.x - cxLeft;
                const dy = ray.y - cyLeft;
                const r = Math.hypot(dx, dy);

                if (r <= rs) {
                    // Clamp final path vertex cleanly on the event horizon r_s = 2M
                    if (r > 1e-6) {
                        ray.x = cxLeft + (dx / r) * rs;
                        ray.y = cyLeft + (dy / r) * rs;
                        ray.path.push({ x: ray.x, y: ray.y });
                    }
                    ray.active = false;
                    ray.swallowed = true;
                    break;
                }

                if (ray.x > panelRight || ray.x < -20 || ray.y < -20 || ray.y > canvas.height + 20 || ray.steps > 1400) {
                    ray.active = false;
                    break;
                }

                const speed = Math.hypot(ray.vx, ray.vy) || 1.0;
                const dt = (0.5 * arcStep) / speed;
                rk4GeodesicStep(ray, dt, cxLeft, cyLeft, M);
                ray.steps++;
            }

            if (ray.path.length === 0 || Math.hypot(ray.x - ray.path[ray.path.length - 1].x, ray.y - ray.path[ray.path.length - 1].y) >= 1.2) {
                ray.path.push({ x: ray.x, y: ray.y });
            }

            if (ray.active) {
                anyActive = true;
            }
        }

        return anyActive;
    }

    // Point-mass forward lens mapping for point stars & coordinate grid lines:
    // theta_{1,2} = (beta ± sqrt(beta^2 + 4 * theta_E^2)) / 2
    function lensCoordinates(sx, sy, cxRight, cyRight) {
        const s = Math.hypot(sx, sy);
        if (s < 1e-5) {
            return [
                { x: cxRight + re, y: cyRight, mag: 5.0 },
                { x: cxRight - re, y: cyRight, mag: 5.0 }
            ];
        }

        const disc = Math.sqrt(s * s + 4 * re * re);
        const r1 = 0.5 * (s + disc);
        const x1 = cxRight + (sx / s) * r1;
        const y1 = cyRight + (sy / s) * r1;
        const mag1 = 1.0 / Math.max(0.05, 1.0 - Math.pow(re / r1, 4));

        const r2 = 0.5 * (s - disc);
        const x2 = cxRight + (sx / s) * r2;
        const y2 = cyRight + (sy / s) * r2;
        const mag2 = 1.0 / Math.max(0.05, Math.pow(re / Math.abs(r2), 4) - 1.0);

        return [
            { x: x1, y: y1, mag: Math.min(6, Math.abs(mag1)) },
            { x: x2, y: y2, mag: Math.min(6, Math.abs(mag2)) }
        ];
    }

    // Exact inverse ray-shooting for extended finite-radius background source:
    // Maps sky-plane angle theta -> source-plane beta = theta * (1 - R_E^2 / |theta|^2),
    // naturally stretching off-axis disks into tangential arcs and merging on-axis into a 360° Einstein ring.
    function renderExtendedLensedSource(panelW, panelH, sx, sy) {
        const w = Math.max(1, Math.floor(panelW));
        const h = Math.max(1, Math.floor(panelH));
        const key = `${M}|${sx.toFixed(2)}|${sy.toFixed(2)}|${w}|${h}`;
        if (key === cachedLensKey && lensCanvas.width === w && lensCanvas.height === h) {
            return;
        }
        cachedLensKey = key;

        if (lensCanvas.width !== w || lensCanvas.height !== h || !lensImageData) {
            lensCanvas.width = w;
            lensCanvas.height = h;
            lensImageData = lensCtx.createImageData(w, h);
        }

        const data = lensImageData.data;
        data.fill(0);

        const cxLocal = w * 0.5;
        const cyLocal = h * 0.5;
        const re2 = re * re;
        const shadowRad = computeObserverShadowRadius(M);
        const shadowRad2 = shadowRad * shadowRad;

        const rSrc = source.radius;
        const invRSrc2 = 1.0 / (rSrc * rSrc);
        const haloCutoff2 = (rSrc * 2.5) * (rSrc * 2.5);

        // Tight bounding box around the outer image radius r_1(s + 2.5 R_src)
        const sDist = Math.hypot(sx, sy) + rSrc * 2.5;
        const maxImageRad = 0.5 * (sDist + Math.sqrt(sDist * sDist + 4.0 * re2)) + 4.0;
        const maxImageRad2 = maxImageRad * maxImageRad;

        const xMin = Math.max(0, Math.floor(cxLocal - maxImageRad));
        const xMax = Math.min(w - 1, Math.ceil(cxLocal + maxImageRad));
        const yMin = Math.max(0, Math.floor(cyLocal - maxImageRad));
        const yMax = Math.min(h - 1, Math.ceil(cyLocal + maxImageRad));

        for (let py = yMin; py <= yMax; py++) {
            const dy = py - cyLocal;
            const dy2 = dy * dy;
            const rowOffset = py * w * 4;

            for (let px = xMin; px <= xMax; px++) {
                const dx = px - cxLocal;
                const r2 = dx * dx + dy2;

                if (r2 <= shadowRad2 || r2 > maxImageRad2) continue;

                // Inverse point-mass lens equation: beta = theta * (1 - R_E^2 / |theta|^2)
                const factor = 1.0 - re2 / r2;
                const bx = dx * factor - sx;
                const by = dy * factor - sy;
                const dSrc2 = bx * bx + by * by;

                if (dSrc2 >= haloCutoff2) continue;

                const u2 = dSrc2 * invRSrc2;
                let intensity = 0.0;
                if (u2 <= 1.0) {
                    const core = Math.sqrt(1.0 - 0.52 * u2);
                    const halo = 0.32 * Math.exp(-2.0 * u2);
                    intensity = Math.min(1.0, core + halo);
                } else {
                    intensity = 0.58 * Math.exp(-2.15 * (u2 - 0.35));
                }

                if (intensity < 0.012) continue;

                const idx = rowOffset + px * 4;
                // Hot white-amber core transitioning to bright relativistic coral-red limb
                const coreMix = u2 <= 1.0 ? Math.pow(1.0 - u2, 1.35) : 0.0;
                data[idx] = Math.min(255, Math.round(248 + 7 * coreMix));
                data[idx + 1] = Math.min(255, Math.round(88 + 148 * coreMix));
                data[idx + 2] = Math.min(255, Math.round(88 + 126 * coreMix));
                data[idx + 3] = Math.min(255, Math.round(255 * Math.min(1.0, intensity)));
            }
        }

        lensCtx.putImageData(lensImageData, 0, 0);
    }

    function draw() {
        ctx.fillStyle = '#05070f';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const halfW = canvas.width / 2;
        const cxLeft = canvas.width / 4;
        const cyLeft = canvas.height / 2;
        const cxRight = (3 * canvas.width) / 4;
        const cyRight = canvas.height / 2;
        const shadowRadius = computeObserverShadowRadius(M);

        // ==========================================
        // LEFT PANEL: Schwarzschild Null Geodesics
        // ==========================================
        ctx.fillStyle = 'rgba(10, 15, 30, 0.3)';
        ctx.fillRect(0, 0, halfW, canvas.height);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, halfW, canvas.height);
        ctx.clip();

        // Critical impact asymptotes ±b_c = ±3√3 M (faint guide lines)
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(0, cyLeft - bCrit);
        ctx.lineTo(halfW, cyLeft - bCrit);
        ctx.moveTo(0, cyLeft + bCrit);
        ctx.lineTo(halfW, cyLeft + bCrit);
        ctx.stroke();
        ctx.setLineDash([]);

        // Photon Sphere (Dashed orange ring at r_ph = 3M)
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(cxLeft, cyLeft, rph, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(251, 146, 60, 0.88)';
        ctx.font = '9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Photon Sphere (3M)', cxLeft, cyLeft - rph - 6);

        // Event Horizon (Black disk at r_s = 2M)
        ctx.fillStyle = '#000000';
        ctx.shadowBlur = 14;
        ctx.shadowColor = 'rgba(0, 0, 0, 1)';
        ctx.beginPath();
        ctx.arc(cxLeft, cyLeft, rs, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cxLeft, cyLeft, rs, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '9px monospace';
        ctx.fillText('Event Horizon (2M)', cxLeft, cyLeft - rs - 5);

        // Geodesic trajectories
        for (const ray of rays) {
            if (ray.path.length < 2) continue;

            ctx.beginPath();
            ctx.moveTo(ray.path[0].x, ray.path[0].y);
            for (let i = 1; i < ray.path.length; i++) {
                ctx.lineTo(ray.path[i].x, ray.path[i].y);
            }

            if (ray.swallowed) {
                ctx.strokeStyle = 'rgba(239, 68, 68, 0.58)';
                ctx.lineWidth = 1.4;
            } else if (ray.isCritical) {
                ctx.strokeStyle = 'rgba(251, 191, 36, 0.88)';
                ctx.lineWidth = 1.7;
            } else {
                ctx.strokeStyle = 'rgba(34, 211, 238, 0.68)';
                ctx.lineWidth = 1.5;
            }
            ctx.stroke();

            if (ray.active) {
                ctx.fillStyle = ray.isCritical ? '#fbbf24' : '#22d3ee';
                ctx.beginPath();
                ctx.arc(ray.x, ray.y, 3.2, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('Photon Geodesic Paths (Side View)', 15, 25);
        ctx.restore();

        // ==========================================
        // RIGHT PANEL: Observer's Sky Plane View
        // ==========================================
        ctx.fillStyle = 'rgba(5, 7, 15, 0.5)';
        ctx.fillRect(halfW, 0, halfW, canvas.height);

        ctx.save();
        ctx.beginPath();
        ctx.rect(halfW, 0, halfW, canvas.height);
        ctx.clip();

        // Einstein Ring critical curve (dashed emerald circle at R_E)
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(cxRight, cyRight, re, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Background visualization: lensed coordinate grid or starfield
        if (vizMode === 'grid') {
            ctx.lineWidth = 1;
            ctx.strokeStyle = 'rgba(139, 92, 246, 0.2)';

            const stepRad = 25;
            for (let rSrc = stepRad; rSrc <= 160; rSrc += stepRad) {
                ctx.beginPath();
                for (let a = 0; a <= 2 * Math.PI + 0.05; a += 0.05) {
                    const imgs = lensCoordinates(rSrc * Math.cos(a), rSrc * Math.sin(a), cxRight, cyRight);
                    if (a === 0) ctx.moveTo(imgs[0].x, imgs[0].y);
                    else ctx.lineTo(imgs[0].x, imgs[0].y);
                }
                ctx.stroke();

                ctx.beginPath();
                let started = false;
                for (let a = 0; a <= 2 * Math.PI + 0.05; a += 0.05) {
                    const imgs = lensCoordinates(rSrc * Math.cos(a), rSrc * Math.sin(a), cxRight, cyRight);
                    const innerD = Math.hypot(imgs[1].x - cxRight, imgs[1].y - cyRight);
                    if (innerD > shadowRadius + 1) {
                        if (!started) {
                            ctx.moveTo(imgs[1].x, imgs[1].y);
                            started = true;
                        } else {
                            ctx.lineTo(imgs[1].x, imgs[1].y);
                        }
                    } else {
                        started = false;
                    }
                }
                ctx.stroke();
            }

            const numGridRays = 12;
            for (let i = 0; i < numGridRays; i++) {
                const a = (i * 2 * Math.PI) / numGridRays;
                const cosA = Math.cos(a);
                const sinA = Math.sin(a);

                ctx.beginPath();
                for (let rSrc = 10; rSrc <= 200; rSrc += 4) {
                    const imgs = lensCoordinates(rSrc * cosA, rSrc * sinA, cxRight, cyRight);
                    if (rSrc === 10) ctx.moveTo(imgs[0].x, imgs[0].y);
                    else ctx.lineTo(imgs[0].x, imgs[0].y);
                }
                ctx.stroke();

                ctx.beginPath();
                let started = false;
                for (let rSrc = 10; rSrc <= 200; rSrc += 4) {
                    const imgs = lensCoordinates(rSrc * cosA, rSrc * sinA, cxRight, cyRight);
                    const innerD = Math.hypot(imgs[1].x - cxRight, imgs[1].y - cyRight);
                    if (innerD > shadowRadius + 1) {
                        if (!started) {
                            ctx.moveTo(imgs[1].x, imgs[1].y);
                            started = true;
                        } else {
                            ctx.lineTo(imgs[1].x, imgs[1].y);
                        }
                    } else {
                        started = false;
                    }
                }
                ctx.stroke();
            }
        } else if (vizMode === 'starfield') {
            for (const star of stars) {
                const imgs = lensCoordinates(star.sx, star.sy, cxRight, cyRight);

                ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
                const size1 = Math.max(1, star.size * Math.sqrt(imgs[0].mag));
                ctx.beginPath();
                ctx.arc(imgs[0].x, imgs[0].y, size1, 0, Math.PI * 2);
                ctx.fill();

                const d2 = Math.hypot(imgs[1].x - cxRight, imgs[1].y - cyRight);
                if (d2 > shadowRadius + 1) {
                    ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness * 0.72})`;
                    const size2 = Math.max(0.8, star.size * Math.sqrt(imgs[1].mag));
                    ctx.beginPath();
                    ctx.arc(imgs[1].x, imgs[1].y, size2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        // Render extended lensed arcs / Einstein ring via inverse ray-shooting
        const sx = source.x - cxRight;
        const sy = source.y - cyRight;
        renderExtendedLensedSource(halfW, canvas.height, sx, sy);
        ctx.drawImage(lensCanvas, halfW, 0);

        // Central Black Hole Shadow on sky plane (theta_sh = 3√3 M / D_L)
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(cxRight, cyRight, shadowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cxRight, cyRight, shadowRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Draggable unlensed true source marker (dashed outline + center handle)
        ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.9)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(source.x, source.y, source.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(source.x, source.y, 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'left';
        ctx.font = 'bold 13px monospace';
        ctx.fillText("Observer's Lensed View (Sky Plane)", halfW + 15, 25);
        ctx.restore();

        // ==========================================
        // MIDDLE SEPARATOR LINE
        // ==========================================
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(halfW, 0);
        ctx.lineTo(halfW, canvas.height);
        ctx.stroke();
    }

    function loop() {
        const anyActive = stepRays();
        draw();
        if (anyActive || source.isDragging) {
            rafId = requestAnimationFrame(loop);
        } else {
            rafId = null;
        }
    }

    function ensureLoopRunning() {
        if (rafId === null) {
            rafId = requestAnimationFrame(loop);
        }
    }

    function resize() {
        const w = (canvas.parentElement && canvas.parentElement.clientWidth) ? canvas.parentElement.clientWidth : 840;
        canvas.width = Math.max(360, w);
        canvas.height = 500;
        init();
    }
    window.addEventListener('resize', resize);
    resize();

    // Controls & Presets
    mSlider.oninput = () => {
        M = parseInt(mSlider.value, 10);
        mVal.innerText = M;
        cachedLensKey = '';
        updateMetricReadouts();
        initRays();
    };

    vizModeSelect.onchange = () => {
        vizMode = vizModeSelect.value;
        draw();
    };

    const btnOffset = document.getElementById('gl-preset-offset');
    const btnRing = document.getElementById('gl-preset-ring');
    const btnWeak = document.getElementById('gl-preset-weak');
    const btnStrong = document.getElementById('gl-preset-strong');

    function setActivePreset(activeBtn) {
        [btnOffset, btnRing, btnWeak, btnStrong].forEach(b => {
            if (!b) return;
            b.className = b === activeBtn ? 'btn btn-primary' : 'btn btn-secondary';
        });
    }

    if (btnOffset) {
        btnOffset.onclick = () => {
            M = 30;
            mSlider.value = '30';
            mVal.innerText = '30';
            vizMode = 'grid';
            vizModeSelect.value = 'grid';
            const cxRight = (3 * canvas.width) / 4;
            const cyRight = canvas.height / 2;
            source.x = cxRight + 68;
            source.y = cyRight - 46;
            cachedLensKey = '';
            setActivePreset(btnOffset);
            updateMetricReadouts();
            updateMagnificationReadout();
            initRays();
        };
    }

    if (btnRing) {
        btnRing.onclick = () => {
            source.x = (3 * canvas.width) / 4;
            source.y = canvas.height / 2;
            cachedLensKey = '';
            setActivePreset(btnRing);
            updateMagnificationReadout();
            initRays();
        };
    }

    if (btnWeak) {
        btnWeak.onclick = () => {
            M = 16;
            mSlider.value = '16';
            mVal.innerText = '16';
            vizMode = 'grid';
            vizModeSelect.value = 'grid';
            const cxRight = (3 * canvas.width) / 4;
            const cyRight = canvas.height / 2;
            source.x = cxRight + 74;
            source.y = cyRight - 36;
            cachedLensKey = '';
            setActivePreset(btnWeak);
            updateMetricReadouts();
            updateMagnificationReadout();
            initRays();
        };
    }

    if (btnStrong) {
        btnStrong.onclick = () => {
            M = 52;
            mSlider.value = '52';
            mVal.innerText = '52';
            vizMode = 'starfield';
            vizModeSelect.value = 'starfield';
            source.x = (3 * canvas.width) / 4;
            source.y = canvas.height / 2;
            cachedLensKey = '';
            setActivePreset(btnStrong);
            updateMetricReadouts();
            updateMagnificationReadout();
            initRays();
        };
    }

    resetSimBtn.onclick = () => {
        setActivePreset(btnOffset);
        init();
    };

    // Mouse & Touch dragging on extended source (Right Panel)
    function getPointerPos(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / Math.max(1, rect.width);
        const scaleY = canvas.height / Math.max(1, rect.height);
        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    }

    function updateDraggedSource(pos) {
        source.x = Math.max(canvas.width / 2 + 18, Math.min(canvas.width - 18, pos.x));
        source.y = Math.max(18, Math.min(canvas.height - 18, pos.y));
        updateMagnificationReadout();
        draw();
    }

    canvas.addEventListener('mousedown', (e) => {
        const pos = getPointerPos(e.clientX, e.clientY);
        if (Math.hypot(pos.x - source.x, pos.y - source.y) < source.radius + 14) {
            source.isDragging = true;
            ensureLoopRunning();
        } else if (pos.x > canvas.width / 2 + 12) {
            // Allow direct click-to-place anywhere on the right sky plane
            source.isDragging = true;
            updateDraggedSource(pos);
            ensureLoopRunning();
        }
    });

    canvas.addEventListener('mousemove', (e) => {
        if (!source.isDragging) return;
        updateDraggedSource(getPointerPos(e.clientX, e.clientY));
    });

    canvas.addEventListener('mouseup', () => {
        source.isDragging = false;
    });

    canvas.addEventListener('mouseleave', () => {
        source.isDragging = false;
    });

    canvas.addEventListener('touchstart', (e) => {
        if (!e.touches || e.touches.length === 0) return;
        const pos = getPointerPos(e.touches[0].clientX, e.touches[0].clientY);
        if (pos.x > canvas.width / 2) {
            e.preventDefault();
            source.isDragging = true;
            updateDraggedSource(pos);
            ensureLoopRunning();
        }
    }, { passive: false });

    canvas.addEventListener('touchmove', (e) => {
        if (!source.isDragging || !e.touches || e.touches.length === 0) return;
        e.preventDefault();
        updateDraggedSource(getPointerPos(e.touches[0].clientX, e.touches[0].clientY));
    }, { passive: false });

    canvas.addEventListener('touchend', () => {
        source.isDragging = false;
    });
});
