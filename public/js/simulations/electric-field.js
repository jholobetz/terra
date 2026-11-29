document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('simulation-canvas');
    const ctx = canvas.getContext('2d');
    const controls = document.getElementById('controls');

    // Inject Cosmic Instrument controls
    controls.innerHTML = `
        <div class="control-group">
            <label style="font-weight: 600; color: #fff; margin-bottom: 6px; display: block;">Multipole Presets:</label>
            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px;">
                <button type="button" class="btn btn-primary ef-preset" data-cfg="dipole" style="font-size: 0.72rem; padding: 6px;">Dipole</button>
                <button type="button" class="btn btn-secondary ef-preset" data-cfg="quadrupole" style="font-size: 0.72rem; padding: 6px;">Quadrupole</button>
                <button type="button" class="btn btn-secondary ef-preset" data-cfg="repel" style="font-size: 0.72rem; padding: 6px;">+q / +q</button>
            </div>
        </div>
        <div class="control-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
            <button type="button" id="add-pos" class="btn btn-primary" style="background: rgba(239, 68, 68, 0.85); border: 1px solid rgba(248, 113, 113, 0.5); font-size: 0.78rem; padding: 8px;">+ Add (+q)</button>
            <button type="button" id="add-neg" class="btn btn-primary" style="background: rgba(59, 130, 246, 0.85); border: 1px solid rgba(96, 165, 250, 0.5); font-size: 0.78rem; padding: 8px;">− Add (−q)</button>
            <button type="button" id="clear-btn" class="btn btn-secondary" style="grid-column: span 2; font-size: 0.78rem; padding: 7px;">↺ Clear All Charges</button>
        </div>
        <div class="control-group" style="display: flex; flex-direction: column; gap: 6px; background: rgba(15, 23, 42, 0.45); border: 1px solid rgba(255, 255, 255, 0.06); border-radius: 8px; padding: 9px 11px; font-size: 0.8rem;">
            <label style="display: flex; align-items: center; gap: 7px; cursor: pointer; margin: 0;"><input type="checkbox" id="show-field-lines" checked> Trace Field Lines</label>
            <label style="display: flex; align-items: center; gap: 7px; cursor: pointer; margin: 0;"><input type="checkbox" id="show-vector-grid" checked> Vector Field Grid</label>
            <label style="display: flex; align-items: center; gap: 7px; cursor: pointer; margin: 0;"><input type="checkbox" id="show-equipotentials" checked> Equipotential Contours</label>
        </div>
        <div class="physics-readout" style="background: rgba(2, 6, 23, 0.65); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 9px; padding: 9px 12px; font-size: 0.8rem; display: flex; justify-content: space-between;">
            <span>Active Charges / Net Q:</span>
            <strong id="ef-net-q" style="color: #38bdf8; font-family: monospace;">2 (0q)</strong>
        </div>
        <div class="wb-context-bar">
            Drag point charges across the plane to deform equipotential contours in real time; double-click any charge to remove it.
        </div>
    `;

    const addPosBtn = document.getElementById('add-pos');
    const addNegBtn = document.getElementById('add-neg');
    const clearBtn = document.getElementById('clear-btn');
    const showFieldLines = document.getElementById('show-field-lines');
    const showVectorGrid = document.getElementById('show-vector-grid');
    const showEquipotentials = document.getElementById('show-equipotentials');

    let charges = [];
    let selectedCharge = null;
    let isDragging = false;
    const k = 120000; // electrostatic constant in simulation units

    // Initialize with a dipole
    function init() {
        charges = [
            { x: canvas.width / 3, y: canvas.height / 2, q: 1, radius: 12 },
            { x: (2 * canvas.width) / 3, y: canvas.height / 2, q: -1, radius: 12 }
        ];
    }

    const netQEl = document.getElementById('ef-net-q');
    function updateChargeReadout() {
        if (!netQEl) return;
        const net = charges.reduce((acc, c) => acc + c.q, 0);
        const sign = net > 0 ? '+' : '';
        netQEl.innerText = `${charges.length} (${sign}${net}q)`;
    }

    let drawQueued = false;
    function requestDraw() {
        updateChargeReadout();
        if (!drawQueued) {
            drawQueued = true;
            requestAnimationFrame(() => {
                drawQueued = false;
                draw();
            });
        }
    }

    document.querySelectorAll('.ef-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.ef-preset').forEach(b => b.className = 'btn btn-secondary ef-preset');
            btn.className = 'btn btn-primary ef-preset';
            const cx = canvas.width / 2;
            const cy = canvas.height / 2;
            const cfg = btn.dataset.cfg;
            if (cfg === 'dipole') {
                charges = [
                    { x: canvas.width / 3, y: cy, q: 1, radius: 12 },
                    { x: (2 * canvas.width) / 3, y: cy, q: -1, radius: 12 }
                ];
            } else if (cfg === 'quadrupole') {
                charges = [
                    { x: cx - 90, y: cy - 90, q: 1, radius: 12 },
                    { x: cx + 90, y: cy + 90, q: 1, radius: 12 },
                    { x: cx + 90, y: cy - 90, q: -1, radius: 12 },
                    { x: cx - 90, y: cy + 90, q: -1, radius: 12 }
                ];
            } else {
                charges = [
                    { x: cx - 110, y: cy, q: 1, radius: 12 },
                    { x: cx + 110, y: cy, q: 1, radius: 12 }
                ];
            }
            requestDraw();
        });
    });

    // Resize canvas
    function resize() {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = 500;
        if (charges.length === 0) {
            init();
        }
        requestDraw();
    }
    window.addEventListener('resize', resize);
    resize();

    // Event listeners
    addPosBtn.onclick = () => {
        charges.push({
            x: Math.random() * (canvas.width - 60) + 30,
            y: Math.random() * (canvas.height - 60) + 30,
            q: 1.0,
            radius: 12
        });
        requestDraw();
    };

    addNegBtn.onclick = () => {
        charges.push({
            x: Math.random() * (canvas.width - 60) + 30,
            y: Math.random() * (canvas.height - 60) + 30,
            q: -1.0,
            radius: 12
        });
        requestDraw();
    };

    clearBtn.onclick = () => {
        charges = [];
        requestDraw();
    };

    showFieldLines.onchange = requestDraw;
    showVectorGrid.onchange = requestDraw;
    showEquipotentials.onchange = requestDraw;

    // Mouse events for drag-and-drop
    function getMousePos(e) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    canvas.addEventListener('mousedown', (e) => {
        const pos = getMousePos(e);
        selectedCharge = null;

        // Check if clicked on a charge
        for (let c of charges) {
            const dist = Math.sqrt((pos.x - c.x) ** 2 + (pos.y - c.y) ** 2);
            if (dist < c.radius + 6) {
                selectedCharge = c;
                isDragging = true;
                break;
            }
        }
    });

    canvas.addEventListener('mousemove', (e) => {
        if (isDragging && selectedCharge) {
            const pos = getMousePos(e);
            // Contain within canvas boundaries
            selectedCharge.x = Math.max(selectedCharge.radius, Math.min(canvas.width - selectedCharge.radius, pos.x));
            selectedCharge.y = Math.max(selectedCharge.radius, Math.min(canvas.height - selectedCharge.radius, pos.y));
            requestDraw();
        }
    });

    canvas.addEventListener('mouseup', () => {
        isDragging = false;
        selectedCharge = null;
    });

    canvas.addEventListener('mouseleave', () => {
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

    // Calculate electric field vector E = (Ex, Ey) at point (x, y)
    function getElectricField(x, y) {
        let ex = 0;
        let ey = 0;
        for (let c of charges) {
            const dx = x - c.x;
            const dy = y - c.y;
            const r2 = dx * dx + dy * dy;
            const r = Math.sqrt(r2);
            if (r < c.radius) {
                // Inside charge, field is zero or extremely small to avoid infinity
                return { x: 0, y: 0, v: 0 };
            }
            // E = k * q / r^2
            const E = (k * c.q) / r2;
            ex += E * (dx / r);
            ey += E * (dy / r);
        }
        return { x: ex, y: ey };
    }

    // Calculate electrical potential V at point (x, y)
    function getPotential(x, y) {
        let potential = 0;
        for (let c of charges) {
            const dx = x - c.x;
            const dy = y - c.y;
            const r = Math.sqrt(dx * dx + dy * dy);
            if (r < c.radius) continue;
            // V = k * q / r
            potential += (k * c.q * 0.05) / r;
        }
        return potential;
    }

    // Trace field lines from both positive charges (outward) and negative charges (inward from infinity)
    function drawFieldLines() {
        if (charges.length === 0) return;

        ctx.lineWidth = 1.2;
        const stepSize = 4;
        const maxSteps = 320;

        charges.forEach(c => {
            const isPos = c.q > 0;
            const dir = isPos ? 1 : -1;
            const numLines = 16;

            for (let i = 0; i < numLines; i++) {
                const angle = (i * 2 * Math.PI) / numLines;
                let px = c.x + (c.radius + 2) * Math.cos(angle);
                let py = c.y + (c.radius + 2) * Math.sin(angle);

                const pts = [{ x: px, y: py }];
                let steps = 0;
                let hitOpposite = false;

                while (steps < maxSteps && px > -40 && px < canvas.width + 40 && py > -40 && py < canvas.height + 40) {
                    const E = getElectricField(px, py);
                    const mag = Math.sqrt(E.x * E.x + E.y * E.y);
                    if (mag === 0) break;

                    // Midpoint RK2 step for smooth field lines
                    const mx1 = px + dir * (E.x / mag) * (stepSize * 0.5);
                    const my1 = py + dir * (E.y / mag) * (stepSize * 0.5);
                    const Emid = getElectricField(mx1, my1);
                    const magMid = Math.sqrt(Emid.x * Emid.x + Emid.y * Emid.y);
                    if (magMid === 0) break;

                    px += dir * (Emid.x / magMid) * stepSize;
                    py += dir * (Emid.y / magMid) * stepSize;
                    pts.push({ x: px, y: py });

                    for (let n of charges) {
                        if (n !== c) {
                            const d = Math.sqrt((px - n.x) ** 2 + (py - n.y) ** 2);
                            if (d < n.radius) {
                                if ((isPos && n.q < 0) || (!isPos && n.q > 0)) {
                                    hitOpposite = true;
                                }
                                steps = maxSteps; // stop ray
                                break;
                            }
                        }
                    }
                    steps++;
                }

                // Skip backward rays from negative charges that connected to a positive charge (already traced forward from +q)
                if (!isPos && hitOpposite) continue;
                if (pts.length < 2) continue;

                ctx.strokeStyle = 'rgba(100, 255, 218, 0.4)';
                ctx.beginPath();
                ctx.moveTo(pts[0].x, pts[0].y);
                for (let k = 1; k < pts.length; k++) {
                    ctx.lineTo(pts[k].x, pts[k].y);
                }
                ctx.stroke();

                // Draw arrowhead at midpoint pointing along E (outward from +q, inward toward -q)
                if (pts.length > 16) {
                    const midIdx = Math.floor(pts.length * 0.45);
                    const mp = pts[midIdx];
                    const E = getElectricField(mp.x, mp.y);
                    const mag = Math.sqrt(E.x * E.x + E.y * E.y);
                    if (mag > 0) {
                        const dx = E.x / mag;
                        const dy = E.y / mag;
                        ctx.fillStyle = 'rgba(100, 255, 218, 0.75)';
                        ctx.beginPath();
                        ctx.moveTo(mp.x, mp.y);
                        ctx.lineTo(mp.x - dx * 8 + dy * 4, mp.y - dy * 8 - dx * 4);
                        ctx.lineTo(mp.x - dx * 8 - dy * 4, mp.y - dy * 8 + dx * 4);
                        ctx.closePath();
                        ctx.fill();
                    }
                }
            }
        });
    }

    // Draw Vector Field Grid (small arrow vectors)
    function drawVectorGrid() {
        const step = 28;
        ctx.lineWidth = 1.2;

        for (let x = step / 2; x < canvas.width; x += step) {
            for (let y = step / 2; y < canvas.height; y += step) {
                // Don't draw arrows too close to charges
                let nearCharge = false;
                for (let c of charges) {
                    if (Math.sqrt((x - c.x) ** 2 + (y - c.y) ** 2) < c.radius + 10) {
                        nearCharge = true;
                        break;
                    }
                }
                if (nearCharge) continue;

                const E = getElectricField(x, y);
                const mag = Math.sqrt(E.x * E.x + E.y * E.y);

                if (mag > 0.1) {
                    const arrowLen = Math.min(16, 4 + mag * 0.02);
                    const dx = (E.x / mag) * arrowLen;
                    const dy = (E.y / mag) * arrowLen;

                    // Color based on strength (opacity)
                    const opacity = Math.min(0.7, 0.15 + mag * 0.003);
                    ctx.strokeStyle = `rgba(165, 180, 252, ${opacity})`;
                    ctx.beginPath();
                    ctx.moveTo(x - dx / 2, y - dy / 2);
                    ctx.lineTo(x + dx / 2, y + dy / 2);
                    ctx.stroke();

                    // Arrowhead
                    if (arrowLen > 6) {
                        ctx.fillStyle = `rgba(165, 180, 252, ${opacity})`;
                        const hx = x + dx / 2;
                        const hy = y + dy / 2;
                        const udx = E.x / mag;
                        const udy = E.y / mag;
                        ctx.beginPath();
                        ctx.moveTo(hx, hy);
                        ctx.lineTo(hx - udx * 4 + udy * 2, hy - udy * 4 - udx * 2);
                        ctx.lineTo(hx - udx * 4 - udy * 2, hy - udy * 4 + udx * 2);
                        ctx.closePath();
                        ctx.fill();
                    }
                }
            }
        }
    }

    // Render Equipotential Potential Glow (pixel-level map of potential V)
    function drawEquipotentialGlow() {
        const resolution = 4; // grid cell size
        for (let x = 0; x < canvas.width; x += resolution) {
            for (let y = 0; y < canvas.height; y += resolution) {
                const V = getPotential(x, y);
                const absV = Math.abs(V);
                if (absV > 0.8) {
                    const opacity = Math.min(0.2, absV * 0.005);
                    if (V > 0) {
                        // Positive potential: Red glow
                        ctx.fillStyle = `rgba(239, 68, 68, ${opacity})`;
                    } else {
                        // Negative potential: Blue glow
                        ctx.fillStyle = `rgba(59, 130, 246, ${opacity})`;
                    }
                    ctx.fillRect(x, y, resolution, resolution);
                }
            }
        }
    }

    // Render loop
    function draw() {
        // Clear screen
        ctx.fillStyle = '#0a0f1d';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 1. Draw Equipotential potential background
        if (showEquipotentials.checked) {
            drawEquipotentialGlow();
        }

        // 2. Draw Vector field grid
        if (showVectorGrid.checked) {
            drawVectorGrid();
        }

        // 3. Draw continuous field lines
        if (showFieldLines.checked) {
            drawFieldLines();
        }

        // 4. Draw charge boundary disks (+ and -)
        charges.forEach(c => {
            // outer ring
            ctx.strokeStyle = c.q > 0 ? '#ef4444' : '#3b82f6';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.radius + 3, 0, Math.PI * 2);
            ctx.stroke();

            // inner circle
            ctx.fillStyle = c.q > 0 ? '#f87171' : '#60a5fa';
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
            ctx.fill();

            // Sign text (+ or -)
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 15px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(c.q > 0 ? '+' : '−', c.x, c.y);
        });
    }

    // Initial render (event-driven via requestDraw)
    requestDraw();
});
