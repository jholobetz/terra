document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('simulation-canvas');
    const ctx = canvas.getContext('2d');
    const controls = document.getElementById('controls');

    // Inject Cosmic Instrument controls
    controls.innerHTML = `
        <div class="control-group">
            <label style="font-weight: 600; color: #fff; margin-bottom: 6px; display: block;">Action Regime:</label>
            <div class="sim-preset-grid">
                <button type="button" class="btn btn-primary pi-preset" data-hbar="0.40" data-barrier="double">Double-Slit</button>
                <button type="button" class="btn btn-secondary pi-preset" data-hbar="0.45" data-barrier="single">Single-Slit</button>
                <button type="button" class="btn btn-secondary pi-preset" data-hbar="0.55" data-barrier="tunnel">WKB Tunneling</button>
                <button type="button" class="btn btn-secondary pi-preset" data-hbar="0.06" data-barrier="free">Classical (ħ → 0)</button>
            </div>
        </div>
        <div class="control-group">
            <label>Planck's Constant (ħ): <span id="hbar-val" class="math-value" style="color: #38bdf8; font-weight: 700;">0.40</span></label>
            <input type="range" id="hbar-slider" min="0.05" max="1.50" step="0.01" value="0.40" style="width: 100%">
        </div>
        <div class="control-group">
            <label>Path Count (N): <span id="n-val" class="math-value" style="color: #a855f7; font-weight: 700;">120</span></label>
            <input type="range" id="n-slider" min="20" max="250" step="5" value="120" style="width: 100%">
        </div>
        <div class="control-group">
            <label>Particle Mass (m): <span id="m-val" class="math-value" style="color: #10b981; font-weight: 700;">1.0</span></label>
            <input type="range" id="m-slider" min="0.2" max="3.0" step="0.1" value="1.0" style="width: 100%">
        </div>
        <div class="control-group">
            <label style="margin-bottom: 4px; display: block;">Barrier Configuration:</label>
            <select id="barrier-type" style="width: 100%; padding: 7px 10px; background: rgba(2, 6, 23, 0.8); color: #f8fafc; border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 7px; font-size: 0.82rem; outline: none;">
                <option value="free">Free Space (No Barrier)</option>
                <option value="single">Single Slit Diffraction</option>
                <option value="double" selected>Double Slit Interference</option>
                <option value="tunnel">Potential Energy Barrier</option>
            </select>
        </div>
        <div class="control-group">
            <button type="button" id="regenerate-paths" class="btn btn-secondary" style="width: 100%">↻ Sample New Paths</button>
        </div>
        <div class="physics-readout" style="background: rgba(2, 6, 23, 0.65); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 9px; padding: 10px 12px; font-size: 0.8rem; display: flex; justify-content: space-between; align-items: center;">
            <span>Transition Probability |Ψ|²:</span>
            <strong id="prob-val" class="math-value" style="color: #38bdf8; font-family: monospace; font-size: 0.92rem;">0%</strong>
        </div>
        <div class="wb-context-bar">
            Drag Detector B vertically on the left canvas to watch the Feynman phasor chain uncoil at constructive interference maxima and curl into Cornu spirals at nodes.
        </div>
    `;

    const hbarSlider = document.getElementById('hbar-slider');
    const nSlider = document.getElementById('n-slider');
    const mSlider = document.getElementById('m-slider');
    const barrierTypeSelect = document.getElementById('barrier-type');
    const hbarVal = document.getElementById('hbar-val');
    const nVal = document.getElementById('n-val');
    const mVal = document.getElementById('m-val');
    const probVal = document.getElementById('prob-val');
    const regenerateBtn = document.getElementById('regenerate-paths');

    // Physical and simulation variables
    let hbar = 0.40;
    let pathCount = 120;
    let mass = 1.0;
    let barrierType = 'double';

    // Source (A) and Detector (B) positions
    let posA = { x: 40, y: 250 };
    let posB = { x: 0, y: 250 }; // x set in resize
    let isDraggingB = false;

    // Paths storage
    let paths = [];
    const numSegments = 40; // discretization segments per path
    const travelTime = 2.0;
    const dt = travelTime / numSegments;

    // Slits / Barrier properties
    const barrierWidth = 20;
    const slitSize = 40;
    const slitSep = 55;
    let barrierV0 = 15.0; // potential barrier height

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

    // Resize canvas
    function resize() {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = 500;
        posB.x = canvas.width / 2 - 40;
        posA.y = canvas.height / 2;
        posB.y = canvas.height / 2;
        generatePaths();
    }
    window.addEventListener('resize', resize);
    resize();

    // Recompute discretized coordinates from stored Fourier modes without re-randomizing
    function rebuildPathCoords() {
        const dx = (posB.x - posA.x) / numSegments;
        for (let p of paths) {
            const numModes = p.modes.length;
            for (let k = 0; k <= numSegments; k++) {
                const fraction = k / numSegments;
                const x = posA.x + k * dx;
                const yClassical = posA.y + fraction * (posB.y - posA.y);
                let fluctuation = 0;
                for (let n = 1; n <= numModes; n++) {
                    fluctuation += p.modes[n - 1] * Math.sin(n * Math.PI * fraction);
                }
                p.coords[k] = { x, y: yClassical + fluctuation };
            }
        }
        calculateActions();
        requestDraw();
    }

    // Generate path fluctuations using Fourier mode expansion:
    // y(x) = y_classical(x) + sum a_n * sin(n * pi * x / L)
    function generatePaths() {
        paths = [];
        const numModes = 4;

        for (let j = 0; j < pathCount; j++) {
            const modes = [];
            // Random amplitudes for modes (higher modes are scaled down)
            for (let n = 1; n <= numModes; n++) {
                const maxAmp = 100.0 / n;
                modes.push((Math.random() - 0.5) * maxAmp);
            }

            paths.push({
                modes: modes,
                coords: new Array(numSegments + 1),
                action: 0,
                phase: 0,
                weight: 1.0,
                blocked: false
            });
        }

        rebuildPathCoords();
    }

    // Calculate action S = integral(T - V) dt along each path (with WKB sub-barrier attenuation for tunneling)
    function calculateActions() {
        const xBarrier = (posA.x + posB.x) / 2;
        const vClassical = (posB.x - posA.x) / travelTime;
        const eClassical = 0.5 * mass * vClassical * vClassical;
        // Scale action to natural classroom units around ~O(1..10) so hbar in [0.05, 1.50] controls phase coherence cleanly
        const actionScale = 0.00025;

        for (let p of paths) {
            let S = 0;
            let euclideanDecay = 0;
            p.blocked = false;
            p.weight = 1.0;

            for (let k = 0; k < numSegments; k++) {
                const pt1 = p.coords[k];
                const pt2 = p.coords[k + 1];

                const vx = (pt2.x - pt1.x) / dt;
                const vy = (pt2.y - pt1.y) / dt;

                // 1. Kinetic energy T = 0.5 * m * v^2
                const T = 0.5 * mass * (vx * vx + vy * vy);

                // 2. Potential energy V at segment midpoint
                const mx = (pt1.x + pt2.x) / 2;
                const my = (pt1.y + pt2.y) / 2;
                let V = 0;

                // Check potential barrier interactions
                if (Math.abs(mx - xBarrier) < barrierWidth / 2) {
                    if (barrierType === 'tunnel') {
                        // Sub-barrier regime V0 > E_classical: WKB Euclidean action suppression exp(-S_E / hbar)
                        const vBar = 1.35 * eClassical;
                        V = vBar;
                        const deficit = Math.max(0, vBar - 0.5 * mass * vx * vx);
                        const segDx = Math.abs(pt2.x - pt1.x);
                        euclideanDecay += Math.sqrt(2 * mass * deficit) * segDx * 0.00035 / hbar;
                    } else if (barrierType === 'single') {
                        // Check single slit crossing
                        if (Math.abs(my - canvas.height / 2) > slitSize / 2) {
                            p.blocked = true;
                        }
                    } else if (barrierType === 'double') {
                        // Check double slit crossing
                        const d1 = Math.abs(my - (canvas.height / 2 - slitSep / 2));
                        const d2 = Math.abs(my - (canvas.height / 2 + slitSep / 2));
                        if (d1 > slitSize / 2 && d2 > slitSize / 2) {
                            p.blocked = true;
                        }
                    }
                }

                // Subtract classical free baseline so phases remain centered & smooth
                const L = (T - eClassical - V) * actionScale;
                S += L * dt;
            }

            p.action = S;
            p.phase = S / hbar;
            if (barrierType === 'tunnel') {
                p.weight = Math.exp(-Math.min(8.0, euclideanDecay));
            }
        }
    }

    // UI Control listeners
    document.querySelectorAll('.pi-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.pi-preset').forEach(b => b.className = 'btn btn-secondary pi-preset');
            btn.className = 'btn btn-primary pi-preset';
            hbar = parseFloat(btn.dataset.hbar);
            barrierType = btn.dataset.barrier;
            hbarSlider.value = hbar;
            hbarVal.innerText = hbar.toFixed(2);
            barrierTypeSelect.value = barrierType;
            calculateActions();
            requestDraw();
        });
    });

    hbarSlider.oninput = () => {
        hbar = parseFloat(hbarSlider.value);
        hbarVal.innerText = hbar.toFixed(2);
        calculateActions();
        requestDraw();
    };

    nSlider.oninput = () => {
        pathCount = parseInt(nSlider.value);
        nVal.innerText = pathCount;
        generatePaths();
    };

    mSlider.oninput = () => {
        mass = parseFloat(mSlider.value);
        mVal.innerText = mass.toFixed(1);
        calculateActions();
        requestDraw();
    };

    barrierTypeSelect.onchange = () => {
        barrierType = barrierTypeSelect.value;
        calculateActions();
        requestDraw();
    };

    regenerateBtn.onclick = () => {
        generatePaths();
    };

    // Drag Point B Bounding rect calculations
    function getMousePos(e) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    canvas.addEventListener('mousedown', (e) => {
        const pos = getMousePos(e);
        const dist = Math.sqrt((pos.x - posB.x) ** 2 + (pos.y - posB.y) ** 2);
        if (dist < 15) {
            isDraggingB = true;
        }
    });

    canvas.addEventListener('mousemove', (e) => {
        if (isDraggingB) {
            const pos = getMousePos(e);
            // Lock x coordinate, allow vertical drag
            posB.y = Math.max(20, Math.min(canvas.height - 20, pos.y));
            
            // Smoothly deform existing Fourier modes relative to B's new position
            rebuildPathCoords();
        }
    });

    canvas.addEventListener('mouseup', () => {
        isDraggingB = false;
    });

    canvas.addEventListener('mouseleave', () => {
        isDraggingB = false;
    });

    // Draw Loop
    function draw() {
        // Clear canvas
        ctx.fillStyle = '#0a0f1d';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const cxRight = (3 * canvas.width) / 4;
        const cyRight = canvas.height / 2;
        const xBarrier = (posA.x + posB.x) / 2;

        // ==========================================
        // LEFT PANEL: Quantum Paths Workspace
        // ==========================================
        ctx.fillStyle = 'rgba(10, 15, 30, 0.3)';
        ctx.fillRect(0, 0, canvas.width / 2, canvas.height);

        // Labels
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('Quantum Paths (Sum over Histories)', 15, 25);

        // Draw physical potential barrier representation
        if (barrierType !== 'free') {
            ctx.fillStyle = 'rgba(71, 85, 105, 0.9)'; // solid barrier grey
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 1;

            if (barrierType === 'tunnel') {
                // Glow effect for potential barrier
                ctx.fillStyle = 'rgba(236, 72, 153, 0.25)'; // pink potential barrier glow
                ctx.fillRect(xBarrier - barrierWidth / 2, 0, barrierWidth, canvas.height);
                
                ctx.fillStyle = 'rgba(236, 72, 153, 0.8)';
                ctx.font = '9px monospace';
                ctx.fillText('Potential V₀', xBarrier - 25, 12);
            } else if (barrierType === 'single') {
                // Draw top block
                ctx.fillRect(xBarrier - barrierWidth / 2, 0, barrierWidth, canvas.height / 2 - slitSize / 2);
                ctx.strokeRect(xBarrier - barrierWidth / 2, 0, barrierWidth, canvas.height / 2 - slitSize / 2);
                
                // Draw bottom block
                ctx.fillRect(xBarrier - barrierWidth / 2, canvas.height / 2 + slitSize / 2, barrierWidth, canvas.height / 2 - slitSize / 2);
                ctx.strokeRect(xBarrier - barrierWidth / 2, canvas.height / 2 + slitSize / 2, barrierWidth, canvas.height / 2 - slitSize / 2);
            } else if (barrierType === 'double') {
                // Draw top block
                ctx.fillRect(xBarrier - barrierWidth / 2, 0, barrierWidth, canvas.height / 2 - slitSep / 2 - slitSize / 2);
                ctx.strokeRect(xBarrier - barrierWidth / 2, 0, barrierWidth, canvas.height / 2 - slitSep / 2 - slitSize / 2);
                
                // Draw middle block
                const midStart = canvas.height / 2 - slitSep / 2 + slitSize / 2;
                const midHeight = slitSep - slitSize;
                ctx.fillRect(xBarrier - barrierWidth / 2, midStart, barrierWidth, midHeight);
                ctx.strokeRect(xBarrier - barrierWidth / 2, midStart, barrierWidth, midHeight);
                
                // Draw bottom block
                ctx.fillRect(xBarrier - barrierWidth / 2, canvas.height / 2 + slitSep / 2 + slitSize / 2, barrierWidth, canvas.height / 2);
                ctx.strokeRect(xBarrier - barrierWidth / 2, canvas.height / 2 + slitSep / 2 + slitSize / 2, barrierWidth, canvas.height / 2);
            }
        }

        // Draw paths
        for (let p of paths) {
            if (p.blocked) continue; // don't draw blocked paths

            ctx.beginPath();
            ctx.moveTo(p.coords[0].x, p.coords[0].y);
            for (let i = 1; i <= numSegments; i++) {
                ctx.lineTo(p.coords[i].x, p.coords[i].y);
            }

            // Color path according to phase angle
            const hue = (p.phase * (180 / Math.PI)) % 360;
            ctx.strokeStyle = `hsla(${hue}, 80%, 60%, 0.13)`; // semi-transparent phase color
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // Draw Source A (Green glowing emitter)
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#10b981';
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(posA.x, posA.y, 7, 0, Math.PI * 2);
        ctx.fill();

        // Draw Bob Detector B (Blue glowing draggable collector)
        ctx.shadowColor = '#3b82f6';
        ctx.fillStyle = '#60a5fa';
        ctx.beginPath();
        ctx.arc(posB.x, posB.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0; // reset

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(posB.x, posB.y, 8, 0, Math.PI * 2);
        ctx.stroke();

        // Labels emitters
        ctx.fillStyle = '#10b981';
        ctx.font = '10px monospace';
        ctx.fillText('Source (A)', posA.x - 25, posA.y - 12);
        ctx.fillStyle = '#60a5fa';
        ctx.fillText('Detector (B)', posB.x - 28, posB.y - 14);

        // ==========================================
        // RIGHT PANEL: Feynman Phase Vector Chain
        // ==========================================
        ctx.fillStyle = 'rgba(5, 7, 15, 0.5)';
        ctx.fillRect(canvas.width / 2, 0, canvas.width / 2, canvas.height);

        // Panel label
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 13px monospace';
        ctx.fillText("Feynman's Phase Vector Sum", canvas.width / 2 + 15, 25);

        // Draw Complex Plane Grid
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.15)';
        ctx.lineWidth = 1;
        
        // Horizontal and Vertical Axes
        ctx.beginPath();
        ctx.moveTo(canvas.width / 2 + 30, cyRight);
        ctx.lineTo(canvas.width - 30, cyRight);
        ctx.moveTo(cxRight, 30);
        ctx.lineTo(cxRight, canvas.height - 30);
        ctx.stroke();

        // Axis Labels
        ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.font = '9px monospace';
        ctx.fillText('Re', canvas.width - 45, cyRight + 12);
        ctx.fillText('Im', cxRight + 8, 40);

        // Concentric Circles
        for (let r = 40; r <= 160; r += 40) {
            ctx.beginPath();
            ctx.arc(cxRight, cyRight, r, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Calculate Feynman Vector Chain and draw head-to-tail
        let sumRe = 0;
        let sumIm = 0;
        let activePathsCount = 0;

        // Normalizing vector length scale
        const vecScale = Math.min(1.6, 200 / pathCount);

        let currX = cxRight;
        let currY = cyRight;

        ctx.lineWidth = 1.5;

        for (let p of paths) {
            if (p.blocked) continue;
            activePathsCount++;

            const w = p.weight !== undefined ? p.weight : 1.0;
            const cosP = w * Math.cos(p.phase);
            const sinP = w * Math.sin(p.phase);

            sumRe += cosP;
            sumIm += sinP;

            // Draw segment vector
            const nextX = currX + cosP * vecScale;
            const nextY = currY - sinP * vecScale; // complex Im goes UP, canvas Y goes DOWN

            // Color code phase vector segment
            const hue = ((p.phase * (180 / Math.PI)) % 360 + 360) % 360;
            ctx.strokeStyle = `hsla(${hue}, 85%, 65%, ${0.2 + 0.4 * w})`;

            ctx.beginPath();
            ctx.moveTo(currX, currY);
            ctx.lineTo(nextX, nextY);
            ctx.stroke();

            currX = nextX;
            currY = nextY;
        }

        // Draw resulting propagator vector (Sum Vector)
        if (activePathsCount > 0) {
            // Draw large neon arrow from center to end of chain
            ctx.strokeStyle = '#fbbf24'; // amber/gold resulting vector
            ctx.lineWidth = 3;
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#fbbf24';
            ctx.beginPath();
            ctx.moveTo(cxRight, cyRight);
            ctx.lineTo(currX, currY);
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Resulting arrow head
            const dx = currX - cxRight;
            const dy = currY - cyRight;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 5) {
                const udx = dx / dist;
                const udy = dy / dist;
                ctx.fillStyle = '#fbbf24';
                ctx.beginPath();
                ctx.moveTo(currX, currY);
                ctx.lineTo(currX - udx * 10 + udy * 5, currY - udy * 10 - udx * 5);
                ctx.lineTo(currX - udx * 10 - udy * 5, currY - udy * 10 + udx * 5);
                ctx.closePath();
                ctx.fill();
            }

            // Calculate transition probability P = |Ψ|^2
            // Normalized by total path ensemble (pathCount * vecScale) so blocked/attenuated paths reduce |Ψ|^2 honestly
            const magnitude = dist / (Math.max(1, pathCount) * vecScale);
            const prob = magnitude * magnitude;
            probVal.innerText = (prob * 100).toFixed(1) + '%';

            // Draw a glowing probability magnitude circle at the center
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.2)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cxRight, cyRight, dist, 0, Math.PI * 2);
            ctx.stroke();
        } else {
            probVal.innerText = '0%';
        }

        // Middle separator line
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(canvas.width / 2, 0);
        ctx.lineTo(canvas.width / 2, canvas.height);
        ctx.stroke();
    }

    // Initial render (subsequent renders are event-driven via requestDraw)
    requestDraw();
});
