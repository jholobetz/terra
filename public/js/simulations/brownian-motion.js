document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('simulation-canvas');
    const ctx = canvas.getContext('2d');
    const controls = document.getElementById('controls');

    // Inject Cosmic Instrument controls
    controls.innerHTML = `
        <div class="control-group">
            <label style="font-weight: 600; color: #fff; margin-bottom: 6px; display: block;">Thermal Bath Regimes:</label>
            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px;">
                <button type="button" class="btn btn-secondary bm-preset" data-t="1.2" data-c="60" style="font-size: 0.71rem; padding: 6px;">Cold Bath</button>
                <button type="button" class="btn btn-primary bm-preset" data-t="3.0" data-c="70" style="font-size: 0.71rem; padding: 6px;">Ambient</button>
                <button type="button" class="btn btn-secondary bm-preset" data-t="6.5" data-c="110" style="font-size: 0.71rem; padding: 6px;">Hot Gas</button>
            </div>
        </div>
        <div class="control-group">
            <label>Bath Temperature (T): <span id="t-val" class="math-value" style="color: #fb923c; font-weight: 700;">3.0</span></label>
            <input type="range" id="t-slider" min="0.5" max="8.0" step="0.1" value="3.0" style="width: 100%">
        </div>
        <div class="control-group">
            <label>Solvent Molecules (N): <span id="c-val" class="math-value" style="color: #38bdf8; font-weight: 700;">70</span></label>
            <input type="range" id="c-slider" min="20" max="150" step="5" value="70" style="width: 100%">
        </div>
        <div class="control-group" style="display: flex; gap: 8px;">
            <button type="button" id="play-pause" class="btn btn-primary" style="flex: 1;">❚❚ Pause</button>
            <button type="button" id="reset-sim" class="btn btn-secondary" style="flex: 1;">↺ Reset Walk</button>
        </div>
        <div class="physics-readout" style="background: rgba(2, 6, 23, 0.65); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 9px; padding: 10px 12px; font-size: 0.8rem; display: flex; flex-direction: column; gap: 5px;">
            <div style="display: flex; justify-content: space-between;"><span>Tracer Mass:</span><strong style="color: #94a3b8; font-family: monospace;">100 m₀</strong></div>
            <div style="display: flex; justify-content: space-between;"><span>Displacement (Δr):</span><strong style="color: #2dd4bf; font-family: monospace;"><span id="disp-val">0</span> px</strong></div>
            <div style="display: flex; justify-content: space-between;"><span>Instantaneous Δr²:</span><strong style="color: #38bdf8; font-family: monospace;"><span id="msd-val">0</span> px²</strong></div>
            <div style="display: flex; justify-content: space-between;"><span>Time-Avg ⟨Δr²⟩:</span><strong style="color: #fbbf24; font-family: monospace;"><span id="avg-msd-val">0</span> px²</strong></div>
        </div>
        <div class="wb-context-bar">
            Elastic Maxwell–Boltzmann collisions drive the heavy 100m₀ tracer in a random walk whose mean squared displacement grows linearly with diffusivity D = k_B T / γ.
        </div>
    `;

    const tSlider = document.getElementById('t-slider');
    const cSlider = document.getElementById('c-slider');
    const tVal = document.getElementById('t-val');
    const cVal = document.getElementById('c-val');
    const dispVal = document.getElementById('disp-val');
    const msdVal = document.getElementById('msd-val');
    const avgMsdVal = document.getElementById('avg-msd-val');
    const playPauseBtn = document.getElementById('play-pause');
    const resetSimBtn = document.getElementById('reset-sim');

    let temp = 3.0; // scales initial speeds
    let count = 70;
    let isPlaying = true;
    let particles = [];
    let tracer = null;
    let initialTracerPos = { x: 0, y: 0 };
    let msdHistory = []; // stores { time, msd } for the graph
    let msdAccumSum = 0;
    let msdSampleCount = 0;
    let simTime = 0;
    let lastTimestamp = performance.now();

    // Initialize simulation particles
    function init() {
        particles = [];
        
        // 1. Create the large tracer particle (Heavy, e.g. pollen grain)
        tracer = {
            x: canvas.width / 2,
            y: canvas.height / 2,
            vx: 0,
            vy: 0,
            radius: 14,
            mass: 100.0,
            color: '#64ffda',
            path: []
        };
        initialTracerPos = { x: tracer.x, y: tracer.y };
        particles.push(tracer);
        msdHistory = [];
        msdAccumSum = 0;
        msdSampleCount = 0;
        simTime = 0;

        // 2. Create small, fast-moving background gas particles
        for (let i = 1; i < count; i++) {
            // Place particles randomly, ensuring no initial overlaps
            let x, y, overlap;
            const radius = 4.0;
            let attempts = 0;
            do {
                overlap = false;
                x = radius + Math.random() * (canvas.width - 2 * radius);
                y = radius + Math.random() * (canvas.height - 2 * radius);
                
                // Check overlap with existing particles
                for (let p of particles) {
                    const distSq = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
                    if (distSq < (radius + p.radius) * (radius + p.radius)) {
                        overlap = true;
                        break;
                    }
                }
                attempts++;
            } while (overlap && attempts < 100);

            // Maxwell-Boltzmann like initial velocity distribution
            const theta = Math.random() * 2 * Math.PI;
            const speed = Math.sqrt(-2 * Math.log(Math.random() || 0.001)) * temp * 0.7;

            particles.push({
                x, y,
                vx: speed * Math.cos(theta),
                vy: speed * Math.sin(theta),
                radius,
                mass: 1.0,
                color: 'rgba(148, 163, 184, 0.45)', // semi-transparent slate
                path: null
            });
        }
    }

    // Resize canvas
    function resize() {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = 500;
        init();
    }
    window.addEventListener('resize', resize);
    resize();

    // Event listeners
    tSlider.oninput = () => {
        temp = parseFloat(tSlider.value);
        tVal.innerText = temp.toFixed(1);
        // Scale velocities of all gas particles dynamically to heat/cool the system
        for (let i = 1; i < particles.length; i++) {
            const p = particles[i];
            const currentSpeed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
            if (currentSpeed > 0) {
                // Re-scale to match new temp
                const ratio = temp / 3.0; // normalize
                const theta = Math.atan2(p.vy, p.vx);
                const newSpeed = Math.sqrt(-2 * Math.log(Math.random() || 0.001)) * temp * 0.7;
                p.vx = newSpeed * Math.cos(theta);
                p.vy = newSpeed * Math.sin(theta);
            }
        }
    };

    cSlider.oninput = () => {
        count = parseInt(cSlider.value);
        cVal.innerText = count;
        init();
    };

    resetSimBtn.onclick = () => {
        tracer.path = [];
        initialTracerPos = { x: tracer.x, y: tracer.y };
        msdHistory = [];
        msdAccumSum = 0;
        msdSampleCount = 0;
        simTime = 0;
    };

    document.querySelectorAll('.bm-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.bm-preset').forEach(b => b.className = 'btn btn-secondary bm-preset');
            btn.className = 'btn btn-primary bm-preset';
            temp = parseFloat(btn.dataset.t);
            count = parseInt(btn.dataset.c, 10);
            tSlider.value = temp;
            cSlider.value = count;
            tVal.innerText = temp.toFixed(1);
            cVal.innerText = count;
            isPlaying = true;
            playPauseBtn.innerText = '❚❚ Pause';
            playPauseBtn.className = 'btn btn-primary';
            init();
        });
    });

    playPauseBtn.onclick = () => {
        isPlaying = !isPlaying;
        playPauseBtn.innerText = isPlaying ? '❚❚ Pause' : '▶ Resume';
        playPauseBtn.className = isPlaying ? 'btn btn-primary' : 'btn btn-secondary';
    };

    // 2D Elastic collisions check and update
    function handleCollisions() {
        for (let i = 0; i < particles.length; i++) {
            const p1 = particles[i];
            for (let j = i + 1; j < particles.length; j++) {
                const p2 = particles[j];

                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const distSq = dx * dx + dy * dy;
                const minDist = p1.radius + p2.radius;

                if (distSq < minDist * minDist) {
                    const dist = Math.sqrt(distSq) || 0.001;

                    // 1. Resolve overlap (static penetration correction)
                    const overlap = minDist - dist;
                    const nx = dx / dist;
                    const ny = dy / dist;

                    const totalMass = p1.mass + p2.mass;
                    // Move based on mass ratio (light particles move more, heavy tracer moves less)
                    p1.x -= nx * overlap * (p2.mass / totalMass);
                    p1.y -= ny * overlap * (p2.mass / totalMass);
                    p2.x += nx * overlap * (p1.mass / totalMass);
                    p2.y += ny * overlap * (p1.mass / totalMass);

                    // 2. Perform 2D Elastic impulse collision
                    const rvx = p2.vx - p1.vx;
                    const rvy = p2.vy - p1.vy;
                    const velAlongNormal = rvx * nx + rvy * ny;

                    // Do not resolve if velocities are already separating
                    if (velAlongNormal < 0) {
                        const e = 1.0; // Coefficient of restitution (perfectly elastic)
                        const impulseScalar = -(1 + e) * velAlongNormal / (1/p1.mass + 1/p2.mass);

                        // Apply impulse vector
                        p1.vx -= (impulseScalar / p1.mass) * nx;
                        p1.vy -= (impulseScalar / p1.mass) * ny;
                        p2.vx += (impulseScalar / p2.mass) * nx;
                        p2.vy += (impulseScalar / p2.mass) * ny;
                    }
                }
            }
        }
    }

    // Main animation and integration loop
    function loop(timestamp) {
        // Enforce time-delta step
        const dt = Math.min(0.03, (timestamp - lastTimestamp) / 1000) * 60; // scale relative to 60fps
        lastTimestamp = timestamp;

        if (isPlaying) { // running
            simTime += dt;

            // Integration & Wall collisions
            for (let p of particles) {
                p.x += p.vx * dt;
                p.y += p.vy * dt;

                // Wall collisions (bounce off boundaries)
                if (p.x - p.radius < 0) {
                    p.x = p.radius;
                    p.vx *= -1;
                } else if (p.x + p.radius > canvas.width) {
                    p.x = canvas.width - p.radius;
                    p.vx *= -1;
                }

                if (p.y - p.radius < 0) {
                    p.y = p.radius;
                    p.vy *= -1;
                } else if (p.y + p.radius > canvas.height) {
                    p.y = canvas.height - p.radius;
                    p.vy *= -1;
                }
            }

            // Resolve all elastic circle-circle collisions
            handleCollisions();

            // Track tracer path
            if (tracer) {
                tracer.path.push({ x: tracer.x, y: tracer.y });
                if (tracer.path.length > 600) {
                    tracer.path.shift();
                }

                // Compute single-particle squared displacement Δr²(t) and running time-averaged MSD ⟨Δr²⟩
                const dx = tracer.x - initialTracerPos.x;
                const dy = tracer.y - initialTracerPos.y;
                const displacementSq = dx * dx + dy * dy;
                const displacement = Math.sqrt(displacementSq);

                msdAccumSum += displacementSq;
                msdSampleCount++;

                dispVal.innerText = displacement.toFixed(1);
                msdVal.innerText = Math.round(displacementSq);
                if (avgMsdVal) {
                    avgMsdVal.innerText = Math.round(msdAccumSum / msdSampleCount);
                }

                // Record history for Δr²(t) plot (every 10 frames)
                if (Math.floor(simTime) % 10 === 0) {
                    msdHistory.push({
                        time: simTime,
                        msd: displacementSq
                    });
                    if (msdHistory.length > 150) {
                        msdHistory.shift();
                    }
                }
            }
        }

        draw();
        requestAnimationFrame(loop);
    }

    function draw() {
        // Deep space background
        ctx.fillStyle = '#0a0f1d';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw tracer path history (fading cyan neon line)
        if (tracer && tracer.path.length > 1) {
            ctx.lineWidth = 2.5;
            for (let i = 1; i < tracer.path.length; i++) {
                const alpha = (i / tracer.path.length) * 0.6;
                ctx.strokeStyle = `rgba(100, 255, 218, ${alpha})`;
                ctx.beginPath();
                ctx.moveTo(tracer.path[i - 1].x, tracer.path[i - 1].y);
                ctx.lineTo(tracer.path[i].x, tracer.path[i].y);
                ctx.stroke();
            }
        }

        // Draw small gas particles
        for (let i = 1; i < particles.length; i++) {
            const p = particles[i];
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw large heavy tracer (glowing neon cyan)
        if (tracer) {
            // Shadow glow
            ctx.shadowBlur = 12;
            ctx.shadowColor = '#64ffda';
            ctx.fillStyle = tracer.color;
            ctx.beginPath();
            ctx.arc(tracer.x, tracer.y, tracer.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0; // Reset shadow

            // Border ring
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(tracer.x, tracer.y, tracer.radius, 0, Math.PI * 2);
            ctx.stroke();

            // Draw initial starting point indicator (dotted red crosshair)
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
            ctx.lineWidth = 1;
            ctx.setLineDash([2, 3]);
            ctx.beginPath();
            ctx.arc(initialTracerPos.x, initialTracerPos.y, 6, 0, Math.PI * 2);
            ctx.moveTo(initialTracerPos.x - 12, initialTracerPos.y);
            ctx.lineTo(initialTracerPos.x + 12, initialTracerPos.y);
            ctx.moveTo(initialTracerPos.x, initialTracerPos.y - 12);
            ctx.lineTo(initialTracerPos.x, initialTracerPos.y + 12);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Render small real-time MSD plot in the bottom right corner
        if (msdHistory.length > 1) {
            const plotW = 120;
            const plotH = 80;
            const plotX = canvas.width - plotW - 20;
            const plotY = canvas.height - plotH - 20;

            // Plot background box (glassmorphism look)
            ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
            ctx.strokeStyle = 'rgba(51, 65, 85, 0.6)';
            ctx.lineWidth = 1;
            ctx.fillRect(plotX, plotY, plotW, plotH);
            ctx.strokeRect(plotX, plotY, plotW, plotH);

            // Draw axis
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(plotX + 8, plotY + 5);
            ctx.lineTo(plotX + 8, plotY + plotH - 8);
            ctx.lineTo(plotX + plotW - 5, plotY + plotH - 8);
            ctx.stroke();

            // Draw MSD trend curve
            let maxMsd = 1000;
            for (let h of msdHistory) {
                if (h.msd > maxMsd) maxMsd = h.msd;
            }

            ctx.strokeStyle = '#b464ff';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let i = 0; i < msdHistory.length; i++) {
                const px = plotX + 8 + (i / msdHistory.length) * (plotW - 16);
                // Invert Y axis
                const py = plotY + plotH - 8 - (msdHistory[i].msd / maxMsd) * (plotH - 16);
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();

            // Label MSD graph
            ctx.fillStyle = '#64748b';
            ctx.font = '8px monospace';
            ctx.textAlign = 'left';
            ctx.fillText('Δr²(t) vs Time', plotX + 12, plotY + 12);
        }
    }

    // Start simulation loop
    requestAnimationFrame(loop);
});
