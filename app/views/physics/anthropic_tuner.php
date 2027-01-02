<article class="wb-container tuner-wb">
    <header class="wb-header wb-header--split">
        <div class="wb-header-copy">
            <h1>Anthropic Constant Tuner &amp; Cosmological Sandbox</h1>
            <p class="wb-tagline">Adjust the fundamental physical dials of the universe. Recalculate atomic orbits, stellar lifetimes, and gravitational limits to observe the boundaries of stable matter.</p>
        </div>
        <div class="wb-header-actions">
            <a href="/physics/lab-tools" class="wb-btn-mini">Lab Tools</a>
            <a href="/physics/constants" class="wb-btn-mini">Physical Constants</a>
        </div>
    </header>

    <div class="wb-grid">
        <!-- Left Rail: Universe Constant Dials -->
        <aside class="wb-rail" aria-label="Universe Constant Dials">
            <div class="wb-card wb-rail-card list-card">
                <div class="wb-card-head dials-header-row">
                    <h2>Universe Dials</h2>
                    <button type="button" id="reset-dials-btn" class="wb-btn-mini btn-reset-mini" title="Reset all dials to 1.00× Standard Universe">Reset</button>
                </div>

                <div class="preset-buttons tuner-preset-row">
                    <button type="button" class="tuner-preset-btn active" data-preset="standard">Standard</button>
                    <button type="button" class="tuner-preset-btn" data-preset="weak_gravity">Weak Gravity</button>
                    <button type="button" class="tuner-preset-btn" data-preset="collapse">Crunch</button>
                    <button type="button" class="tuner-preset-btn" data-preset="quantum_realm">Quantum</button>
                    <button type="button" class="tuner-preset-btn" data-preset="weak_alpha">Weak EM</button>
                </div>

                <div class="sliders-list" id="dials-sliders-container"></div>

                <div class="wb-context-bar dial-context-bar" id="dial-context-readout" aria-live="polite">
                    Hover or drag any dial to inspect its physical role.
                </div>
            </div>
        </aside>

        <!-- Right Stage: Multi-Scale Visualizer & Anthropic Boundaries -->
        <div class="wb-stage">
            <div class="wb-card main-tuner-card" id="tuner-card">
                <div class="playground-section">
                    <div class="playground-header">
                        <h2>Scale Visualizer (Atomic, Planetary, Stellar)</h2>
                        <span class="sandbox-badge">Multi-Scale Solver</span>
                    </div>
                    <div class="scale-tiles-grid">
                        <div class="scale-tile">
                            <canvas id="tuner-canvas-atomic"></canvas>
                        </div>
                        <div class="scale-tile">
                            <canvas id="tuner-canvas-planetary"></canvas>
                        </div>
                        <div class="scale-tile scale-tile-wide">
                            <canvas id="tuner-canvas-stellar"></canvas>
                        </div>
                    </div>
                </div>

                <div class="parameters-section">
                    <h2 class="tuner-subhead">Recalculated Scaling Metrics</h2>
                    <div class="wb-table-wrap table-wrapper">
                        <table class="wb-table glossary-table">
                            <thead>
                                <tr>
                                    <th>Physical Metric</th>
                                    <th>Mathematical Definition</th>
                                    <th>Computed Value (Relative)</th>
                                    <th>Physical Description</th>
                                </tr>
                            </thead>
                            <tbody id="metrics-tbody"></tbody>
                        </table>
                    </div>
                </div>

                <div class="warnings-console-section" id="warnings-console-box">
                    <h2 class="tuner-subhead tuner-subhead--warn">Anthropic Boundaries Console</h2>
                    <div class="console-box" id="console-output"></div>
                </div>

            </div>
        </div>
    </div>
</article>

<script src="/js/anthropic_tuner.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/anthropic_tuner.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
