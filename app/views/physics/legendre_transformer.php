<article class="wb-container legendre-wb">
    <header class="wb-header wb-header--split">
        <div class="wb-header-copy">
            <h1>Symbolic Legendre Transformer</h1>
            <p class="wb-tagline">Live SymPy Computer Algebra engine transforming Lagrangians \(L(q, \dot{q})\) into canonical Hamiltonians \(H(q, p)\), velocity Hessians, and phase-space equations of motion.</p>
        </div>
        <div class="wb-header-actions">
            <a href="/physics/lab-tools" class="wb-btn-mini">Lab Tools</a>
            <a href="/physics/noethers-vault" class="wb-btn-mini">Noether's Vault</a>
        </div>
    </header>

    <div class="wb-grid">
        <!-- Left Rail: Physical Presets & Custom Lagrangian Editor -->
        <aside class="wb-rail" aria-label="Lagrangian Presets and Parameters">
            <div class="wb-rail-stack">
                <div class="wb-card presets-card">
                    <div class="wb-card-head">
                        <h2>Physical Presets</h2>
                        <span class="wb-count-pill">10 Systems</span>
                    </div>
                    <div class="preset-buttons">
                        <button type="button" class="preset-btn active" data-preset="sho">Harmonic Oscillator</button>
                        <button type="button" class="preset-btn" data-preset="pendulum">Simple Pendulum</button>
                        <button type="button" class="preset-btn" data-preset="duffing">Duffing Oscillator</button>
                        <button type="button" class="preset-btn" data-preset="relativistic">Relativistic Particle</button>
                        <button type="button" class="preset-btn" data-preset="em_field">Charged Particle (EM)</button>
                        <button type="button" class="preset-btn" data-preset="coriolis">Rotating Frame</button>
                        <button type="button" class="preset-btn" data-preset="central_force">Central Force (2D)</button>
                        <button type="button" class="preset-btn" data-preset="kepler">Kepler Two-Body</button>
                        <button type="button" class="preset-btn" data-preset="spherical_3d">Spherical 3D</button>
                        <button type="button" class="preset-btn preset-singular" data-preset="singular">Singular (det W = 0)</button>
                    </div>
                </div>

                <div class="wb-card config-card">
                    <div class="wb-card-head">
                        <h2>Custom Lagrangian Editor</h2>
                        <span class="wb-count-pill">SymPy CAS</span>
                    </div>

                    <div class="input-group-row">
                        <div class="input-field-wrapper">
                            <label for="coord-var">Coords (\(q_i\))</label>
                            <input type="text" id="coord-var" value="q" placeholder="q or r, phi" />
                        </div>
                        <div class="input-field-wrapper">
                            <label for="velocity-var">Velocities (\(\dot{q}_i\))</label>
                            <input type="text" id="velocity-var" value="dq" placeholder="dq or dr, dphi" />
                        </div>
                    </div>

                    <div class="input-field-wrapper full-width">
                        <label for="parameter-vars">Constants (comma-separated)</label>
                        <input type="text" id="parameter-vars" value="m, k" placeholder="e.g. m, k, g, l" />
                    </div>

                    <div class="input-field-wrapper full-width">
                        <label for="lagrangian-expr">Lagrangian \(L(q, \dot{q})\)</label>
                        <textarea id="lagrangian-expr" rows="2" placeholder="0.5 * m * dq^2 - 0.5 * k * q^2">0.5 * m * dq^2 - 0.5 * k * q^2</textarea>
                    </div>

                    <button type="button" id="compute-btn" class="compute-submit-btn">
                        Compute Legendre Duality &rarr;
                    </button>
                </div>
            </div>
        </aside>

        <!-- Right Stage: Live Symbolic Outputs -->
        <div class="wb-stage">
            <div class="wb-card main-viewer-card" id="output-card">

                <!-- Initial Loading / Placeholder State -->
                <div id="output-placeholder" class="output-placeholder">
                    <div class="placeholder-icon">&Sigma;</div>
                    <h2>Initializing SymPy CAS Engine&hellip;</h2>
                    <p>Computing canonical momenta, velocity inversion, and Hamiltonian duality.</p>
                </div>

                <!-- Error / Singular Notice Banner -->
                <div id="output-error" class="output-error">
                    <div class="error-badge">Transformation Notice</div>
                    <p id="error-message"></p>
                </div>

                <!-- Evaluated CAS Output Stage -->
                <div id="output-content" class="output-content">
                    <div class="wb-stage-top output-top-bar">
                        <div class="wb-tabs rep-tabs">
                            <button type="button" class="wb-tab tab-btn active" data-tab="hamiltonian">Hamiltonian &amp; Steps</button>
                            <button type="button" class="wb-tab tab-btn" data-tab="equations">Equations of Motion</button>
                            <button type="button" class="wb-tab tab-btn" data-tab="geometry">Phase Space Geometry</button>
                        </div>
                        <span id="cas-regularity-badge" class="regularity-badge is-regular">&check; Non-Singular &middot; det(W) &ne; 0</span>
                    </div>

                    <!-- Tab 1: Hamiltonian & 3-Step Derivation Pipeline -->
                    <div class="tab-panel active" id="tab-hamiltonian">
                        <div class="wb-dual-grid duality-hero-grid">
                            <div class="wb-pane duality-pane">
                                <div class="math-label-bar">
                                    <span class="math-label">Input Lagrangian \(L(q, \dot{q})\)</span>
                                </div>
                                <div class="wb-math-well math-box">
                                    <div id="latex-lagrangian" class="math-render-field"></div>
                                </div>
                            </div>

                            <div class="wb-bridge-badge duality-arrow-badge" aria-hidden="true">&Longrightarrow;</div>

                            <div class="wb-pane is-hero duality-pane hero-pane">
                                <div class="math-label-bar">
                                    <span class="math-label accent-hero">Derived Hamiltonian \(H(q, p) = \sum p_i\dot{q}_i - L\)</span>
                                    <button type="button" id="copy-latex-btn" class="wb-btn-mini copy-hamiltonian-btn" title="Copy Hamiltonian LaTeX">
                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="copy-icon" aria-hidden="true">
                                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                        </svg>
                                        <span class="btn-text">Copy LaTeX</span>
                                    </button>
                                </div>
                                <div class="wb-math-well math-box hero-box">
                                    <div id="latex-hamiltonian" class="math-render-field"></div>
                                </div>
                            </div>
                        </div>

                        <div class="pipeline-section">
                            <h2 class="pipeline-heading">Symbolic Derivation Pipeline</h2>
                            <div class="pipeline-steps-grid">
                                <div class="step-card">
                                    <div class="step-card-header">
                                        <span class="step-num">Step 1</span>
                                        <span class="step-title">Canonical Momenta (\(p_i = \frac{\partial L}{\partial \dot{q}_i}\))</span>
                                    </div>
                                    <div class="wb-math-well math-box step-math-box">
                                        <div id="latex-momentum" class="math-render-field"></div>
                                    </div>
                                </div>

                                <div class="step-card">
                                    <div class="step-card-header">
                                        <span class="step-num">Step 2</span>
                                        <span class="step-title">Velocity Inversion (\(\dot{q}_i(q, p)\))</span>
                                    </div>
                                    <div class="wb-math-well math-box step-math-box">
                                        <div id="latex-inverted-vel" class="math-render-field"></div>
                                    </div>
                                </div>

                                <div class="step-card step-card-wide">
                                    <div class="step-card-header">
                                        <span class="step-num">Step 3</span>
                                        <span class="step-title">Velocity Hessian &amp; Non-Singularity Check (\(W_{ij} = \frac{\partial^2 L}{\partial \dot{q}_i \partial \dot{q}_j}\))</span>
                                    </div>
                                    <div class="wb-math-well math-box step-math-box">
                                        <div id="latex-hessian" class="math-render-field"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Tab 2: Equations of Motion -->
                    <div class="tab-panel" id="tab-equations">
                        <h2 class="tab-section-title">Hamilton's Equations of Motion</h2>
                        <p class="section-desc">First-order symmetric phase-space flow (\(\dot{q}_i = \partial H/\partial p_i,\; \dot{p}_i = -\partial H/\partial q_i\)), replacing the second-order Euler&ndash;Lagrange equations.</p>

                        <div id="equations-container"></div>
                    </div>

                    <!-- Tab 3: Phase Space Topology -->
                    <div class="tab-panel" id="tab-geometry">
                        <h2 class="tab-section-title">Phase Space Topology</h2>

                        <div class="geometry-insight-grid">
                            <div class="insight-card">
                                <h3>Degrees of Freedom</h3>
                                <p id="dof-text">The system possesses <strong>1 degree of freedom</strong>. In the Lagrangian formulation, this is represented by the tangent bundle \(TQ\) spanned by \((q, \dot{q})\). In the Hamiltonian formulation, this is mapped to a <strong>2D Phase Space Manifold</strong> spanned by the coordinate \(q\) and its momentum \(p\).</p>
                            </div>
                            <div class="insight-card">
                                <h3>Conservation &amp; Energy</h3>
                                <p id="conservation-text">Since the Lagrangian \(L\) contains no explicit time dependency (\(\partial L/\partial t = 0\)), the Hamiltonian \(H(q, p)\) is conserved along trajectories (\(dH/dt = 0\)), constraining phase-space orbits to constant-energy hypersurfaces.</p>
                            </div>
                            <div class="insight-card full-width-card">
                                <h3>Symplectic Structure</h3>
                                <p>Hamilton's equations conserve phase space volume over time. This mathematical property is known as <strong>Liouville's Theorem</strong>, meaning the flow in phase space is a volume-preserving diffeomorphism generated by the symplectic 2-form \(\omega = \sum_i dq_i \wedge dp_i\).</p>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    </div>
</article>

<script src="/js/legendre_transformer.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/legendre_transformer.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
