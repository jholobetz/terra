<article class="wb-container noether-wb">
    <header class="wb-header wb-header--split">
        <div class="wb-header-copy">
            <h1>Noether's Vault</h1>
            <p class="wb-tagline">Explore the deep mathematical symmetry of spacetime and fields, and trace their Noether mappings to conserved physical currents.</p>
        </div>
        <div class="wb-header-actions">
            <a href="/physics/lab-tools" class="wb-btn-mini">Lab Tools</a>
            <a href="/physics/legendre-transformer" class="wb-btn-mini">Legendre Transformer</a>
        </div>
    </header>

    <div class="wb-grid">
        <!-- Left Rail: Continuous Symmetries Directory -->
        <aside class="wb-rail" aria-label="Continuous Symmetries">
            <div class="wb-card wb-rail-card list-card">
                <div class="wb-card-head vault-list-head">
                    <h2>Symmetries &amp; Generators</h2>
                    <span class="wb-count-pill sym-count-pill">5 Laws</span>
                </div>
                <div class="symmetry-list" id="symmetry-list"></div>
            </div>
        </aside>

        <!-- Right Stage: Interactive Vault Console -->
        <div class="wb-stage">
            <div class="wb-card main-vault-card" id="vault-card">

                <!-- Active Header + Instant Noether Mapping Ribbon -->
                <div class="vault-header-info">
                    <div class="symmetry-meta">
                        <span id="active-category" class="category-badge">Spacetime Symmetry</span>
                        <h2 id="active-symmetry-title">Time Translation Invariance</h2>
                    </div>
                    <p id="active-symmetry-description" class="symmetry-desc">The laws of physics do not change from one moment to the next. Invariance under translations in time leads directly to the conservation of energy.</p>
                    <div class="wb-ribbon noether-mapping-ribbon">
                        <span class="ribbon-pill">
                            <span class="ribbon-label">Symmetry Shift</span>
                            <span id="noether-shift-math">\( t \to t + \epsilon \)</span>
                        </span>
                        <span class="ribbon-arrow" aria-hidden="true">&Longrightarrow;</span>
                        <span class="ribbon-pill ribbon-pill-conserved">
                            <span class="ribbon-label">Conserved Quantity</span>
                            <strong id="noether-conserved-label">Energy</strong>
                        </span>
                    </div>
                </div>

                <!-- Interactive Symmetry Sandbox -->
                <div class="playground-section">
                    <div class="playground-header">
                        <h3>Interactive Symmetry Sandbox</h3>
                        <span class="sandbox-badge">Real-Time Numerical Solver</span>
                    </div>
                    <div class="playground-layout">
                        <div class="canvas-container">
                            <canvas id="vault-canvas"></canvas>
                        </div>
                        <div class="controls-sidebar">
                            <div class="sandbox-info">
                                <span class="label">System State:</span>
                                <span id="system-status" class="status-value status-conserved">Symmetric (Conserved)</span>
                            </div>

                            <button type="button" id="btn-toggle-break" class="btn-break-toggle">
                                Break Symmetry (Demo)
                            </button>

                            <div id="controls-container" class="sliders-box"></div>

                            <div class="simulation-chart-box">
                                <span class="chart-label">Conserved Quantity Over Time</span>
                                <div class="chart-canvas-wrapper">
                                    <canvas id="chart-canvas"></canvas>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Conserved Current & Local Conservation Equation -->
                <div class="law-highlight-box">
                    <div class="law-header">Conserved Current &amp; Conservation Law</div>
                    <div class="law-math-grid">
                        <div class="math-sub-box">
                            <span class="math-sub-label">Conserved Noether Current \( J^\mu \)</span>
                            <div id="math-current" class="math-render-small">
                                \[ J^\mu = T^{\mu 0} \]
                            </div>
                        </div>
                        <div class="math-sub-box">
                            <span class="math-sub-label">Local Conservation Equation</span>
                            <div id="math-conservation" class="math-render-small highlight-gold">
                                \[ \partial_\mu T^{\mu 0} = 0 \]
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Euler-Lagrange Derivation Flow -->
                <div class="derivation-section">
                    <h3>Euler&ndash;Lagrange Derivation Flow</h3>
                    <p class="ref-sub">Applying an infinitesimal shift \( \delta \phi \) to the fields in the action functional \( S[\phi] \):</p>
                    <div class="derivation-box">
                        <div id="derivation-math" class="math-render-field"></div>
                    </div>
                    <div class="derivation-text-desc">
                        <h4>Physical Mechanism</h4>
                        <p id="derivation-description">Detailed step breakdown of coordinate shifts.</p>
                    </div>
                </div>

            </div>
        </div>
    </div>
</article>

<script src="/js/noethers_vault.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/noethers_vault.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
