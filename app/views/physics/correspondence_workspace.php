<article class="wb-container correspondence-wb">
    <header class="wb-header wb-header--split">
        <div class="wb-header-copy">
            <h1>Classical-to-Quantum Correspondence Workspace</h1>
            <p class="wb-tagline">Explore the boundary of quantum mechanics and classical dynamics. Visualize wave packet decoherence, quantum tunneling, and phase-space divergence.</p>
        </div>
        <div class="wb-header-actions">
            <a href="/physics/lab-tools" class="wb-btn-mini">Lab Tools</a>
            <a href="/physics/simulations" class="wb-btn-mini">Simulations</a>
        </div>
    </header>

    <div class="wb-grid">
        <!-- Left Rail: Simulation Modes & Potential Landscape -->
        <aside class="wb-rail" aria-label="Simulation Modes and Potentials">
            <div class="wb-card wb-rail-card list-card">
                <div class="wb-card-head list-head-row">
                    <h2>Simulation Modes</h2>
                    <span class="wb-count-pill mode-count-pill">2 Modes</span>
                </div>

                <div class="mode-select-box">
                    <button type="button" class="mode-btn active" id="mode-btn-ehrenfest">
                        <span class="mode-title">Ehrenfest's Sandbox</span>
                        <span class="mode-desc">Expectation Values vs Classical path</span>
                    </button>
                    <button type="button" class="mode-btn" id="mode-btn-phase">
                        <span class="mode-title">Phase Space Flows</span>
                        <span class="mode-desc">Classical Liouville vs Quantum Wigner</span>
                    </button>
                </div>

                <div class="potential-select-section" id="potential-selector-box">
                    <h3 class="potential-subhead">Potential Landscape \(V(x)\)</h3>
                    <div class="potential-list">
                        <button type="button" class="pot-btn active" data-pot="harmonic">Harmonic Oscillator</button>
                        <button type="button" class="pot-btn" data-pot="double_well">Anharmonic Double Well</button>
                        <button type="button" class="pot-btn" data-pot="barrier">Tunneling Barrier</button>
                    </div>
                </div>
            </div>
        </aside>

        <!-- Right Stage: Interactive Correspondence Console -->
        <div class="wb-stage">
            <div class="wb-card main-workspace-card" id="workspace-card">

                <!-- Active Header + Correspondence Ribbon -->
                <div class="workspace-header-info">
                    <div class="theory-meta">
                        <span id="active-category" class="category-badge">Quantum Dynamics</span>
                        <h2 id="active-mode-title">Ehrenfest's Sandbox</h2>
                    </div>
                    <p id="active-mode-description" class="theory-desc">Visualizes the classical trajectory of a point particle alongside the expectation values of position and momentum for a quantum wave packet.</p>
                    <div class="wb-ribbon correspondence-ribbon">
                        <span class="ribbon-side">
                            <span class="ribbon-tag">Classical</span>
                            <span id="corr-ribbon-left">\( x_{\text{class}}(t),\; p_{\text{class}}(t) \)</span>
                        </span>
                        <span class="ribbon-bridge" aria-hidden="true">&Longleftrightarrow;</span>
                        <span class="ribbon-side ribbon-side-quantum">
                            <span class="ribbon-tag">Quantum</span>
                            <span id="corr-ribbon-right">\( \langle \hat{x} \rangle(t),\; \langle \hat{p} \rangle(t) \)</span>
                        </span>
                    </div>
                </div>

                <!-- Real-Time Correspondence Sandbox -->
                <div class="playground-section">
                    <div class="playground-header">
                        <h3>Real-Time Correspondence Sandbox</h3>
                        <span class="sandbox-badge">Symplectic Integrator</span>
                    </div>
                    <div class="playground-layout">
                        <div class="canvas-container">
                            <canvas id="correspondence-canvas"></canvas>
                        </div>
                        <div class="controls-sidebar">
                            <div class="sandbox-info">
                                <span class="label">Quantum State:</span>
                                <span id="coherence-status" class="status-value status-coherent">Coherent (Phase Lock)</span>
                            </div>

                            <button type="button" id="btn-regime-toggle" class="btn-regime-toggle">
                                Classical Limit (&hbar; &rarr; 0.15)
                            </button>

                            <div id="sliders-container" class="sliders-box"></div>

                            <div class="wb-context-bar corr-context-bar" id="correspondence-context-readout" aria-live="polite">
                                Hover or drag any slider to inspect its role in the classical&ndash;quantum transition.
                            </div>

                            <div class="restart-actions-row">
                                <button type="button" id="restart-btn" class="wb-btn-mini restart-wave-btn">&circlearrowleft; Reset Wave</button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Mathematical & Physical Identities -->
                <div class="math-details-section">
                    <div class="insight-grid">
                        <div class="insight-card">
                            <h3 id="math-box-title-1">Ehrenfest's Equations</h3>
                            <div id="math-formula-1" class="math-render-field-small">
                                \[ \frac{d}{dt}\langle \hat{x} \rangle = \frac{\langle \hat{p} \rangle}{m} \]
                                \[ \frac{d}{dt}\langle \hat{p} \rangle = -\langle V'(\hat{x}) \rangle \]
                            </div>
                            <p id="math-desc-1" class="math-card-caption">
                                Quantum expectation values trace classical trajectories exactly ONLY when the potential force field is linear (e.g. the Harmonic Oscillator).
                            </p>
                        </div>
                        <div class="insight-card">
                            <h3 id="math-box-title-2">Classical Convergence Limit</h3>
                            <div id="math-formula-2" class="math-render-field-small">
                                \[ \lim_{\hbar \to 0} \langle \hat{x} \rangle(t) = x_{\text{class}}(t) \]
                            </div>
                            <p id="math-desc-2" class="math-card-caption">
                                Reducing the effective Planck constant (\( \hbar \)) pushes the quantum wave packet to act as a localized Dirac delta function centered at the classical path.
                            </p>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    </div>
</article>

<script src="/js/correspondence_workspace.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/correspondence_workspace.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
