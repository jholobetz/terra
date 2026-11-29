document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('simulation-canvas');
    const controls = document.getElementById('controls');
    if (!canvas || !controls) return;
    const ctx = canvas.getContext('2d');

    let charges = [];
    let currentType = 1; // 1 for positive, -1 for negative
    const sphereRadius = 130;
    let selectedCharge = null;
    let isDragging = false;
    const k = 100000; // electrostatic constant

    let drawQueued = false;
    function requestDraw() {
        if (!drawQueued) {
            drawQueued = true;
            requestAnimationFrame(() => {
                drawQueued = false;
                draw();
            });
        }
    }

    // Set canvas size
    function resize() {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = 500; // Fixed height to prevent collapse
        requestDraw();
    }
    window.addEventListener('resize', resize);
    resize();

    // Inject Cosmic Instrument controls
    controls.innerHTML = `
        <div class="control-group">
            <label style="font-weight: 600; color: #fff; margin-bottom: 6px; display: block;">Gaussian Configurations:</label>
            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px;">
                <button type="button" class="btn btn-primary gl-preset" data-cfg="dipole" style="font-size: 0.71rem; padding: 6px;">Dipole (Φ=0)</button>
                <button type="button" class="btn btn-secondary gl-preset" data-cfg="mono" style="font-size: 0.71rem; padding: 6px;">Inside (+q)</button>
                <button type="button" class="btn btn-secondary gl-preset" data-cfg="ext" style="font-size: 0.71rem; padding: 6px;">Outside (+q)</button>
            </div>
        </div>
        <div class="control-group">
            <label style="margin-bottom: 5px; display: block;">Click-to-Place Polarity:</label>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 6px;">
                <button type="button" id="btn-pos" class="btn btn-primary" style="background: rgba(239, 68, 68, 0.88); border: 1px solid rgba(248, 113, 113, 0.55); font-size: 0.78rem; padding: 7px;">Positive (+q)</button>
                <button type="button" id="btn-neg" class="btn btn-primary" style="background: rgba(59, 130, 246, 0.88); border: 1px solid rgba(96, 165, 250, 0.55); font-size: 0.78rem; padding: 7px; opacity: 0.5;">Negative (−q)</button>
            </div>
            <button type="button" id="btn-clear" class="btn btn-secondary" style="width: 100%; font-size: 0.78rem; padding: 7px;">↺ Clear All Charges</button>
        </div>
        <div class="control-group" style="background: rgba(15, 23, 42, 0.45); border: 1px solid rgba(255, 255, 255, 0.06); border-radius: 8px; padding: 8px 11px; font-size: 0.8rem;">
            <label style="display: flex; align-items: center; gap: 7px; cursor: pointer; margin: 0;"><input type="checkbox" id="show-crossings" checked> Highlight Boundary Crossings</label>
        </div>
        <div class="stat-card" style="text-align: center; border: 1px solid rgba(168, 85, 247, 0.3); border-top: 2px solid #a855f7; background: rgba(2, 6, 23, 0.7); padding: 11px 12px; border-radius: 9px;">
            <div style="font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8;">Enclosed Charge Q_enc / ε₀</div>
            <div id="q-enc-val" style="font-size: 1.85rem; font-weight: 800; color: #c084fc; font-family: monospace; line-height: 1.2; margin: 3px 0;">0</div>
            <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: #94a3b8; border-top: 1px solid rgba(255, 255, 255, 0.06); padding-top: 6px; margin-top: 4px;">
                <span>Exiting: <strong id="exiting-lines" style="color: #10b981; font-family: monospace;">0</strong></span>
                <span>Entering: <strong id="entering-lines" style="color: #f43f5e; font-family: monospace;">0</strong></span>
            </div>
        </div>
        <div class="wb-context-bar">
            Click anywhere to add charges or drag existing charges across the dashed Gaussian boundary—exterior charges contribute equal entering and exiting flux (Φ_E = 0).
        </div>
    `;

    const btnPos = document.getElementById('btn-pos');
    const btnNeg = document.getElementById('btn-neg');
    const btnClear = document.getElementById('btn-clear');
    const showCrossings = document.getElementById('show-crossings');
    const qEncVal = document.getElementById('q-enc-val');
    const exitingLinesVal = document.getElementById('exiting-lines');
    const enteringLinesVal = document.getElementById('entering-lines');

    // Preset charges (dipole inside/outside sphere)
    function init() {
        charges = [
            { x: canvas.width / 2 - 50, y: canvas.height / 2, type: 1, radius: 12 },
            { x: canvas.width / 2 + 50, y: canvas.height / 2, type: -1, radius: 12 }
        ];
        requestDraw();
    }
    init();

    document.querySelectorAll('.gl-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.gl-preset').forEach(b => b.className = 'btn btn-secondary gl-preset');
            btn.className = 'btn btn-primary gl-preset';
            const cx = canvas.width / 2;
            const cy = canvas.height / 2;
            const cfg = btn.dataset.cfg;
            if (cfg === 'dipole') {
                charges = [
                    { x: cx - 50, y: cy, type: 1, radius: 12 },
                    { x: cx + 50, y: cy, type: -1, radius: 12 }
                ];
            } else if (cfg === 'mono') {
                charges = [{ x: cx, y: cy, type: 1, radius: 12 }];
            } else {
                charges = [{ x: cx + sphereRadius + 65, y: cy, type: 1, radius: 12 }];
            }
            requestDraw();
        });
    });

    btnPos.onclick = () => { currentType = 1; btnPos.style.opacity = 1; btnNeg.style.opacity = 0.5; };
    btnNeg.onclick = () => { currentType = -1; btnNeg.style.opacity = 1; btnPos.style.opacity = 0.5; };
    btnClear.onclick = () => { charges = []; requestDraw(); };
    showCrossings.onchange = requestDraw;

    // Get Mouse positions
    function getMousePos(e) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    // Canvas click to add or drag
    canvas.addEventListener('mousedown', (e) => {
        const pos = getMousePos(e);
        selectedCharge = null;

        // Check if clicked near any charge
        for (let c of charges) {
            const dist = Math.sqrt((pos.x - c.x) ** 2 + (pos.y - c.y) ** 2);
            if (dist < c.radius + 6) {
                selectedCharge = c;
                isDragging = true;
                break;
            }
        }

        // If not dragging, place a charge
        if (!isDragging) {
            charges.push({
                x: pos.x,
                y: pos.y,
                type: currentType,
                radius: 12
            });
            requestDraw();
        }
    });

    canvas.addEventListener('mousemove', (e) => {
        if (isDragging && selectedCharge) {
            const pos = getMousePos(e);
            selectedCharge.x = Math.max(selectedCharge.radius, Math.min(canvas.width - selectedCharge.radius, pos.x));
            selectedCharge.y = Math.max(selectedCharge.radius, Math.min(canvas.height - selectedCharge.radius, pos.y));
            requestDraw();
        }
    });

    canvas.addEventListener('mouseup', () => {
        isDragging = false;
        selectedCharge = null;
    });

    // Double click to remove charge
    canvas.addEventListener('dblclick', (e) => {
        const pos = getMousePos(e);
        charges = charges.filter(c => {
            const dist = Math.sqrt((pos.x - c.x) ** 2 + (pos.y - c.y) ** 2);
            return dist >= c.radius + 6;
        });
        requestDraw();
    });

    // Calculate E field vector E = (Ex, Ey) at point (x, y)
    function getElectricField(x, y) {
        let ex = 0;
        let ey = 0;
        for (let c of charges) {
            const dx = x - c.x;
            const dy = y - c.y;
            const r2 = dx * dx + dy * dy;
            const r = Math.sqrt(r2);
            if (r < c.radius) return { x: 0, y: 0 };
            const E = (k * c.type) / r2;
            ex += E * (dx / r);
            ey += E * (dy / r);
        }
        return { x: ex, y: ey };
    }

    function draw() {
        ctx.fillStyle = '#0a0f1d';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;

        let qEnc = 0;
        let exitingLinesCount = 0;
        let enteringLinesCount = 0;
        let intersectionPoints = [];

        // 1. Calculate enclosed charges
        charges.forEach(c => {
            const dist = Math.sqrt((c.x - cx) ** 2 + (c.y - cy) ** 2);
            if (dist < sphereRadius) {
                qEnc += c.type;
            }
        });

        // 2. Trace field lines and find circle crossings (deduplicating dipole tubes & tracing wide return loops)
        if (charges.length > 0) {
            const stepSize = 4;
            const maxSteps = 750;
            const margin = Math.max(canvas.width, canvas.height) * 1.5;

            charges.forEach(c => {
                const numLines = 16;
                const dir = c.type;

                for (let i = 0; i < numLines; i++) {
                    const angle = (i * 2 * Math.PI) / numLines;
                    let px = c.x + (c.radius + 2) * Math.cos(angle);
                    let py = c.y + (c.radius + 2) * Math.sin(angle);

                    const rayPts = [{ x: px, y: py }];
                    const rayCrossings = [];
                    let steps = 0;
                    let hitPositive = false;
                    let hitAnyOther = false;
                    let prevDistFromCenter = Math.sqrt((px - cx) ** 2 + (py - cy) ** 2);

                    while (steps < maxSteps && px > -margin && px < canvas.width + margin && py > -margin && py < canvas.height + margin) {
                        const E = getElectricField(px, py);
                        const mag = Math.sqrt(E.x * E.x + E.y * E.y);
                        if (mag === 0) break;

                        // RK2 midpoint step for closed dipole accuracy
                        const mx = px + dir * (E.x / mag) * (stepSize * 0.5);
                        const my = py + dir * (E.y / mag) * (stepSize * 0.5);
                        const Emid = getElectricField(mx, my);
                        const magMid = Math.sqrt(Emid.x * Emid.x + Emid.y * Emid.y);
                        if (magMid === 0) break;

                        const prevX = px;
                        const prevY = py;
                        px += dir * (Emid.x / magMid) * stepSize;
                        py += dir * (Emid.y / magMid) * stepSize;
                        rayPts.push({ x: px, y: py });

                        const currDistFromCenter = Math.sqrt((px - cx) ** 2 + (py - cy) ** 2);

                        if ((prevDistFromCenter < sphereRadius && currDistFromCenter >= sphereRadius) ||
                            (prevDistFromCenter >= sphereRadius && currDistFromCenter < sphereRadius)) {
                            const frac = (sphereRadius - prevDistFromCenter) / ((currDistFromCenter - prevDistFromCenter) || 1e-6);
                            const ix = prevX + frac * (px - prevX);
                            const iy = prevY + frac * (py - prevY);
                            const theta = Math.atan2(iy - cy, ix - cx);

                            const E_int = getElectricField(ix, iy);
                            const Emag = Math.sqrt(E_int.x * E_int.x + E_int.y * E_int.y);
                            const nx = Math.cos(theta);
                            const ny = Math.sin(theta);

                            if (Emag > 0) {
                                const dot = (E_int.x / Emag) * nx + (E_int.y / Emag) * ny;
                                rayCrossings.push({
                                    x: cx + sphereRadius * nx,
                                    y: cy + sphereRadius * ny,
                                    ex: E_int.x / Emag,
                                    ey: E_int.y / Emag,
                                    nx: nx,
                                    ny: ny,
                                    isExiting: dot > 0
                                });
                            }
                        }

                        for (let n of charges) {
                            if (n !== c) {
                                const d = Math.sqrt((px - n.x) ** 2 + (py - n.y) ** 2);
                                if (d < n.radius) {
                                    hitAnyOther = true;
                                    if (n.type > 0) hitPositive = true;
                                    break;
                                }
                            }
                        }

                        if (hitAnyOther) break;
                        prevDistFromCenter = currDistFromCenter;
                        steps++;
                    }

                    // Discard backward rays from -q that connect to a +q (already traced forward from +q)
                    if (c.type < 0 && hitPositive) continue;

                    ctx.strokeStyle = c.type > 0 ? 'rgba(239, 68, 68, 0.28)' : 'rgba(59, 130, 246, 0.28)';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(rayPts[0].x, rayPts[0].y);
                    for (let k = 1; k < rayPts.length; k++) {
                        ctx.lineTo(rayPts[k].x, rayPts[k].y);
                    }
                    ctx.stroke();

                    for (const cr of rayCrossings) {
                        if (cr.isExiting) exitingLinesCount++;
                        else enteringLinesCount++;
                        intersectionPoints.push(cr);
                    }
                }
            });
        }

        // 3. Draw Gaussian Surface (The Sphere)
        ctx.beginPath();
        ctx.arc(cx, cy, sphereRadius, 0, Math.PI * 2);
        ctx.setLineDash([8, 4]);
        // Green color for surface, glowing
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.setLineDash([]);
        
        // Label Gaussian Surface
        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Gaussian Surface (dA)', cx, cy - sphereRadius - 15);

        // 4. Draw crossing points and vectors
        if (showCrossings.checked) {
            intersectionPoints.forEach(pt => {
                // Draw intersection dot
                ctx.fillStyle = pt.isExiting ? '#22c55e' : '#ef4444';
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
                ctx.fill();

                // Draw local surface normal vector (dA) in green
                ctx.strokeStyle = '#10b981';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(pt.x, pt.y);
                ctx.lineTo(pt.x + pt.nx * 15, pt.y + pt.ny * 15);
                ctx.stroke();

                // Draw electric field vector (E)
                ctx.strokeStyle = '#a855f7';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(pt.x, pt.y);
                ctx.lineTo(pt.x + pt.ex * 15, pt.y + pt.ey * 15);
                ctx.stroke();
            });
        }

        // 5. Draw Charge Particles
        charges.forEach(c => {
            // Check boundary indicator
            const dist = Math.sqrt((c.x - cx) ** 2 + (c.y - cy) ** 2);
            const isInside = dist < sphereRadius;

            // Highlight ring if inside Gaussian surface
            if (isInside) {
                ctx.strokeStyle = '#10b981';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(c.x, c.y, c.radius + 4, 0, Math.PI * 2);
                ctx.stroke();
            }

            ctx.beginPath();
            ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
            ctx.fillStyle = c.type > 0 ? '#ef4444' : '#3b82f6';
            ctx.fill();
            
            ctx.fillStyle = 'white';
            ctx.font = 'bold 14px sans-serif';
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'center';
            ctx.fillText(c.type > 0 ? '+' : '−', c.x, c.y);
        });

        // Update UI
        qEncVal.innerText = qEnc > 0 ? `+${qEnc} q` : qEnc === 0 ? '0' : `${qEnc} q`;
        exitingLinesVal.innerText = `+${exitingLinesCount}`;
        enteringLinesVal.innerText = `-${enteringLinesCount}`;
    }

    requestDraw();
});