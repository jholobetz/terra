<article class="wb-container rosetta-wb">
    <header class="wb-header wb-header--split">
        <div class="wb-header-copy">
            <h1>The Physics Rosetta Stone</h1>
            <p class="wb-tagline">Translate fundamental physical laws across vector calculus, relativistic tensors, differential forms, Hilbert space, and variational mechanics.</p>
        </div>
        <div class="wb-header-actions">
            <a href="/physics/lab-tools" class="wb-btn-mini">Lab Tools</a>
            <a href="/physics/symbols" class="wb-btn-mini">Symbols Lexicon</a>
        </div>
    </header>

    <div class="wb-grid">
        <!-- Left Rail: Physical Laws Selector -->
        <aside class="wb-rail" aria-label="Physical Theories">
            <div class="wb-card wb-rail-card list-card">
                <div class="wb-card-head list-card-header">
                    <h2>Physical Laws</h2>
                    <span class="wb-count-pill theory-count-pill">5 Laws</span>
                </div>
                <div class="theory-list" id="theory-list"></div>
            </div>
        </aside>

        <!-- Right Stage: Interactive Representation Translator -->
        <div class="wb-stage">
            <div class="wb-card main-viewer-card" id="viewer-card">
                <div class="viewer-header-info">
                    <div class="theory-meta">
                        <span id="active-category" class="category-badge">Electromagnetism</span>
                        <h2 id="active-theory-title">Maxwell's Equations</h2>
                    </div>
                    <p id="active-theory-description" class="theory-desc">The classical equations of electrodynamics.</p>
                </div>

                <!-- Representation Tab Bar + Rosetta Compare Controls -->
                <div class="wb-stage-top rep-tabs-wrapper">
                    <div class="wb-tabs rep-tabs" id="rep-tabs-container"></div>
                    <div class="compare-controls">
                        <button type="button" id="btn-compare-toggle" class="wb-btn-mini btn-compare-toggle" aria-pressed="false" title="Compare two formulations side-by-side">
                            <span class="compare-icon" aria-hidden="true">&rightleftarrows;</span> Compare Side-by-Side
                        </button>
                        <div class="compare-select-wrap" id="compare-select-wrap">
                            <label for="compare-rep-select" class="compare-vs-label">vs:</label>
                            <select id="compare-rep-select" class="compare-rep-select" aria-label="Compare against representation"></select>
                        </div>
                    </div>
                </div>

                <!-- Active Equation Math Stage (Single or Side-by-Side Compare) -->
                <div class="math-stage-grid" id="math-stage-grid">
                    <div class="wb-pane math-display-container" id="math-card-primary">
                        <div class="math-label-bar">
                            <div class="math-label-left">
                                <span class="math-label"><strong id="active-rep-name" class="accent-text">Gibbs Vector (Differential)</strong></span>
                                <div class="rep-tags-strip" id="active-rep-tags"></div>
                            </div>
                            <button type="button" id="btn-copy-latex" class="wb-btn-mini btn-copy-latex" title="Copy raw LaTeX to clipboard">Copy LaTeX</button>
                        </div>
                        <div class="wb-math-well math-box">
                            <div id="active-math-render" class="math-render-field"></div>
                        </div>
                    </div>

                    <div class="wb-bridge-badge compare-bridge-badge" id="compare-bridge-badge" aria-hidden="true">&Longleftrightarrow;</div>

                    <div class="wb-pane math-display-container math-compare-card" id="math-card-compare">
                        <div class="math-label-bar">
                            <div class="math-label-left">
                                <span class="math-label"><strong id="compare-rep-name" class="accent-text">Relativistic Tensor</strong></span>
                                <div class="rep-tags-strip" id="compare-rep-tags"></div>
                            </div>
                            <button type="button" id="btn-copy-compare-latex" class="wb-btn-mini btn-copy-latex" title="Copy comparison LaTeX to clipboard">Copy LaTeX</button>
                        </div>
                        <div class="wb-math-well math-box">
                            <div id="compare-math-render" class="math-render-field"></div>
                        </div>
                    </div>
                </div>

                <!-- Visual Translation Key Ribbon -->
                <div class="wb-ribbon translation-key-bar" id="translation-key-bar">
                    <span class="wb-ribbon-label translation-key-label">Translation Key</span>
                    <div class="wb-ribbon-chips translation-chips" id="translation-chips"></div>
                </div>

                <!-- Physical Interpretation & Utility -->
                <div class="insight-section">
                    <div class="insight-grid">
                        <div class="insight-card">
                            <h3>Physical Interpretation &amp; Insight</h3>
                            <p id="active-rep-insight">Select a representation to view its physical description.</p>
                        </div>
                        <div class="insight-card">
                            <h3>Formulation Utility</h3>
                            <p id="active-rep-utility">Explanation of why and when this formulation is used by physicists.</p>
                        </div>
                    </div>
                </div>

                <!-- Semantic Variable Glossary Table -->
                <div class="glossary-section" id="glossary-section">
                    <h3>Semantic Variable Glossary</h3>
                    <p class="ref-sub">Click variable names to jump directly to their definitions in the Constants &amp; Symbols Registry.</p>
                    <div class="wb-table-wrap table-wrapper">
                        <table class="wb-table glossary-table">
                            <thead>
                                <tr>
                                    <th>Symbol</th>
                                    <th>Variable Name</th>
                                    <th>Base Dimension</th>
                                </tr>
                            </thead>
                            <tbody id="glossary-tbody"></tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    </div>
</article>

<script src="/js/notation_toggle.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/notation_toggle.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
