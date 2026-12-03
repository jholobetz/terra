<div class="universe-graph-container">

    <!-- Compact Cosmic Instrument Command Header -->
    <header class="ug-header">
        <div class="ug-header-left">
            <h1>Physics Universe Knowledge Graph</h1>
            <p class="ug-tagline">Explore mathematical lineage, upstream axioms, and downstream derivations across all 12 branches of physics.</p>
        </div>

        <!-- Quick Actions & Hop Depth Control -->
        <div class="ug-header-actions">
            <div class="ug-depth-group" role="group" aria-label="Graph Hop Depth">
                <span class="ug-depth-label">Depth</span>
                <button type="button" class="ug-depth-btn" data-depth="1">1</button>
                <button type="button" class="ug-depth-btn active" data-depth="2">2</button>
                <button type="button" class="ug-depth-btn" data-depth="3">3</button>
            </div>
            <button type="button" id="btn-verified-only" class="ug-action-btn ug-verified-toggle" aria-pressed="false" title="Show only curated and CAS-verified derivations (hide heuristic links)">
                <span class="ug-verified-dot"></span>
                <span>Verified Only</span>
            </button>
            <button type="button" id="btn-universe-fullscreen" class="ug-action-btn ug-action-primary">
                ⛶ Full Screen Map
            </button>
            <a href="/physics/equation-explainer" class="ug-action-btn">
                🔬 Equation Explainer
            </a>
        </div>
    </header>

    <!-- Main Split-Rail Workspace Grid -->
    <div class="universe-workspace-grid">

        <!-- Left Sticky Rail: Search + Landmark Hubs & Route Finder -->
        <aside class="ug-rail" aria-label="Formula Search and Route Finder">

            <!-- 1. Unified Search & Landmark Hubs Card -->
            <div class="ug-card">
                <div class="ug-card-head">
                    <h2>Find &amp; Center Formula</h2>
                    <span class="ug-count-pill">15,584 Formulas</span>
                </div>

                <div class="ug-search-wrap">
                    <input type="text"
                           id="graph-search-input"
                           class="ug-input"
                           placeholder="Search 'Schrödinger', 'Lorentz', 'Carnot'..."
                           autocomplete="off" />
                    <div id="graph-search-dropdown" class="graph-autocomplete-menu" style="display: none;"></div>
                </div>

                <div class="ug-sub-label">Landmark Physics Hubs</div>
                <div class="ug-hubs-list" id="landmark-hubs-list">
                    <button type="button" class="hub-btn is-active" data-id="time-dependent-schrodinger-equation">
                        <span>Schrödinger Wave Equation</span>
                        <span class="hub-domain" style="color: #34d399;">Quantum</span>
                    </button>
                    <button type="button" class="hub-btn" data-id="lorentz-factor-exact">
                        <span>Exact Lorentz Factor (γ)</span>
                        <span class="hub-domain" style="color: #38bdf8;">Relativity</span>
                    </button>
                    <button type="button" class="hub-btn" data-id="amp-re-maxwell-identity-bf5142b0">
                        <span>Ampère–Maxwell Law</span>
                        <span class="hub-domain" style="color: #60a5fa;">E&amp;M</span>
                    </button>
                    <button type="button" class="hub-btn" data-id="dirac-equation">
                        <span>Dirac Relativistic Equation</span>
                        <span class="hub-domain" style="color: #c084fc;">QFT</span>
                    </button>
                    <button type="button" class="hub-btn" data-id="navier-stokes-momentum-fluids-27e5bf4d">
                        <span>Navier–Stokes Equations</span>
                        <span class="hub-domain" style="color: #2dd4bf;">Fluids</span>
                    </button>
                    <button type="button" class="hub-btn" data-id="gibbs-entropy-formula-fb0b23b8">
                        <span>Gibbs Entropy Formula</span>
                        <span class="hub-domain" style="color: #fbbf24;">Thermo</span>
                    </button>
                </div>
            </div>

            <!-- 2. Derivation Route Finder Card -->
            <div class="ug-card ug-route-card">
                <div class="ug-card-head">
                    <h2>Derivation Route Finder</h2>
                    <span class="ug-count-pill">Shortest Path</span>
                </div>

                <div class="ug-sample-routes">
                    <button type="button" class="ug-sample-btn" data-start="stationary-action-principle-8836edf7" data-end="pure-state-density-operator-217cc52a">
                        Action ➔ Density Matrix
                    </button>
                    <button type="button" class="ug-sample-btn" data-start="time-dependent-schrodinger-equation" data-end="dirac-equation">
                        Schrödinger ➔ Dirac
                    </button>
                </div>

                <div class="ug-route-inputs">
                    <div class="ug-input-group">
                        <label for="path-start-id">Start Formula</label>
                        <input type="text" id="path-start-id" class="ug-input ug-input-mono" value="stationary-action-principle-8836edf7" placeholder="Search title or ID..." autocomplete="off">
                        <div id="path-start-dropdown" class="graph-autocomplete-menu" style="display: none;"></div>
                    </div>
                    <div class="ug-input-group">
                        <label for="path-end-id">Target Formula</label>
                        <input type="text" id="path-end-id" class="ug-input ug-input-mono" value="pure-state-density-operator-217cc52a" placeholder="Search title or ID..." autocomplete="off">
                        <div id="path-end-dropdown" class="graph-autocomplete-menu" style="display: none;"></div>
                    </div>
                </div>

                <button type="button" id="btn-find-path" class="ug-trace-btn">
                    Trace Derivation Route ➔
                </button>

                <!-- Path Result Box -->
                <div id="path-result-box" class="ug-path-result" style="display: none;"></div>
            </div>
        </aside>

        <!-- Right Main Stage: Interactive DAG Canvas + Compact Domain Strip + Active Node Card -->
        <div class="ug-stage">
            <div id="universe-graph-canvas" class="ug-canvas-well">
                <!-- FormulaLineageGraph instance mounts here -->
            </div>

            <!-- Compact 12-Domain Color Legend Strip -->
            <div class="ug-domain-strip" aria-label="Physics Domain Color Legend">
                <span class="ug-legend-item"><span class="ug-dot" style="background: #c084fc;"></span>Theoretical</span>
                <span class="ug-legend-item"><span class="ug-dot" style="background: #60a5fa;"></span>E&amp;M</span>
                <span class="ug-legend-item"><span class="ug-dot" style="background: #f472b6;"></span>Astrophysics</span>
                <span class="ug-legend-item"><span class="ug-dot" style="background: #e879f9;"></span>Philosophy</span>
                <span class="ug-legend-item"><span class="ug-dot" style="background: #94a3b8;"></span>Classical</span>
                <span class="ug-legend-item"><span class="ug-dot" style="background: #38bdf8;"></span>Relativity</span>
                <span class="ug-legend-item"><span class="ug-dot" style="background: #f87171;"></span>Standard Model</span>
                <span class="ug-legend-item"><span class="ug-dot" style="background: #34d399;"></span>Quantum</span>
                <span class="ug-legend-item"><span class="ug-dot" style="background: #fbbf24;"></span>Thermo</span>
                <span class="ug-legend-item"><span class="ug-dot" style="background: #818cf8;"></span>Math Methods</span>
                <span class="ug-legend-item"><span class="ug-dot" style="background: #2dd4bf;"></span>Fluids</span>
                <span class="ug-legend-item"><span class="ug-dot" style="background: #a78bfa;"></span>Condensed</span>
                <span class="ug-edge-key" aria-label="Edge Provenance Key">
                    <span class="ug-legend-item" title="Curated or CAS-verified derivation"><span class="ug-line ug-line-solid"></span>Verified</span>
                    <span class="ug-legend-item" title="Heuristic / inferred connection"><span class="ug-line ug-line-dashed"></span>Heuristic</span>
                </span>
            </div>

            <!-- Active Node Inspector Card -->
            <div id="active-node-card" class="ug-active-card">
                <div class="ug-active-main">
                    <div class="ug-active-meta">
                        <span id="active-card-domain" class="ug-domain-tag">Quantum Physics</span>
                        <span id="active-card-id" class="ug-formula-id">time-dependent-schrodinger-equation</span>
                    </div>
                    <h2 id="active-card-title" class="ug-active-title">
                        Time-Dependent Schrödinger Equation
                    </h2>
                    <div id="active-card-equation" class="ug-active-eq">
                        \(i\hbar \frac{\partial}{\partial t}\Psi(\mathbf{r}, t) = \hat{H}\Psi(\mathbf{r}, t)\)
                    </div>
                    <p id="active-card-summary" class="ug-active-summary">
                        The fundamental non-relativistic wave equation governing the unitary time evolution of quantum state vectors.
                    </p>
                </div>
                <div class="ug-active-actions">
                    <button type="button" id="btn-copy-graph-latex" class="ug-copy-btn" title="Copy formula LaTeX">Copy LaTeX</button>
                    <a id="btn-open-explainer" href="/physics/equation-explainer?id=time-dependent-schrodinger-equation" class="ug-explainer-cta">
                        <span>Open in Equation Explainer</span>
                        <span>➔</span>
                    </a>
                </div>
            </div>
        </div>
    </div>
</div>

<script src="/js/formula_graph.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/formula_graph.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
<script nonce="<?= $nonce ?>">
document.addEventListener('DOMContentLoaded', () => {
    const canvasContainer = document.getElementById('universe-graph-canvas');
    if (!canvasContainer || !window.FormulaLineageGraph) return;

    const hubBtns = document.querySelectorAll('.hub-btn');
    const depthBtns = document.querySelectorAll('.ug-depth-btn');
    const copyLatexBtn = document.getElementById('btn-copy-graph-latex');
    let currentFormulaId = 'time-dependent-schrodinger-equation';
    let currentEquationLatex = 'i\\hbar \\frac{\\partial}{\\partial t}\\Psi(\\mathbf{r}, t) = \\hat{H}\\Psi(\\mathbf{r}, t)';

    function typesetGraphMath(targets) {
        const list = (Array.isArray(targets) ? targets : [targets]).filter(Boolean);
        if (!list.length) return;
        if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
            window.MathJax.typesetPromise(list).catch(() => {});
        } else if (typeof window.ensureMathJax === 'function') {
            window.ensureMathJax().then(mj => mj && mj.typesetPromise && mj.typesetPromise(list)).catch(() => {});
        }
    }

    function syncHubActiveState(activeId) {
        hubBtns.forEach(btn => {
            btn.classList.toggle('is-active', btn.getAttribute('data-id') === activeId);
        });
    }

    function updateActiveCard(node) {
        if (!node) return;
        currentFormulaId = node.id || currentFormulaId;
        currentEquationLatex = node.equation || '';
        document.getElementById('active-card-title').innerText = node.title || node.id;
        document.getElementById('active-card-domain').innerText = node.domain_label || node.domain || 'Physics';
        document.getElementById('active-card-id').innerText = node.id;
        document.getElementById('active-card-summary').innerText = node.summary || 'Click Open in Equation Explainer to inspect full variable definitions, CAS verification, and derivations.';
        document.getElementById('btn-open-explainer').href = `/physics/equation-explainer?id=${encodeURIComponent(node.id)}`;

        const eqBox = document.getElementById('active-card-equation');
        if (eqBox) {
            if (node.equation) {
                eqBox.style.display = 'inline-block';
                eqBox.textContent = `\\(${node.equation}\\)`;
                typesetGraphMath(eqBox);
            } else {
                eqBox.style.display = 'none';
            }
        }
        syncHubActiveState(node.id);
    }

    function loadAndSyncUrl(formulaId) {
        if (!formulaId) return;
        currentFormulaId = formulaId;
        universeGraph.loadFormula(formulaId);
        const url = new URL(window.location);
        url.searchParams.set('id', formulaId);
        window.history.replaceState({}, '', url);
    }

    const universeGraph = new window.FormulaLineageGraph('universe-graph-canvas', {
        depth: 2,
        onNodeClick: (node) => {
            updateActiveCard(node);
            loadAndSyncUrl(node.id);
        },
        onRootLoaded: (node) => {
            updateActiveCard(node);
        }
    });

    // Header Depth Switcher (1 | 2 | 3)
    depthBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const d = parseInt(btn.getAttribute('data-depth'), 10) || 2;
            depthBtns.forEach(b => b.classList.toggle('active', b === btn));
            universeGraph.options.depth = d;
            const innerSelect = canvasContainer.querySelector('#graph-depth-select');
            if (innerSelect) innerSelect.value = String(d);
            universeGraph.loadFormula(currentFormulaId);
        });
    });

    // Verified Only Toggle (curated + cas_verified edges only)
    const verifiedBtn = document.getElementById('btn-verified-only');
    if (verifiedBtn) {
        const initVerified = new URLSearchParams(window.location.search).get('verified') === '1';
        if (initVerified) {
            universeGraph.options.verifiedOnly = true;
            verifiedBtn.classList.add('is-active');
            verifiedBtn.setAttribute('aria-pressed', 'true');
        }
        verifiedBtn.addEventListener('click', () => {
            const next = !universeGraph.options.verifiedOnly;
            universeGraph.options.verifiedOnly = next;
            verifiedBtn.classList.toggle('is-active', next);
            verifiedBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
            const url = new URL(window.location);
            if (next) {
                url.searchParams.set('verified', '1');
            } else {
                url.searchParams.delete('verified');
            }
            window.history.replaceState({}, '', url);
            universeGraph.loadFormula(currentFormulaId);
        });
    }

    // Fullscreen button
    const fsBtn = document.getElementById('btn-universe-fullscreen');
    if (fsBtn) {
        fsBtn.addEventListener('click', () => {
            universeGraph.toggleFullscreen(true);
        });
    }

    // Copy Active Formula LaTeX
    if (copyLatexBtn) {
        copyLatexBtn.addEventListener('click', () => {
            if (!currentEquationLatex || !navigator.clipboard) return;
            navigator.clipboard.writeText(currentEquationLatex).then(() => {
                copyLatexBtn.textContent = 'Copied ✓';
                copyLatexBtn.classList.add('is-copied');
                setTimeout(() => {
                    copyLatexBtn.textContent = 'Copy LaTeX';
                    copyLatexBtn.classList.remove('is-copied');
                }, 1400);
            }).catch(() => {});
        });
    }

    // Hub selection
    hubBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const fid = btn.getAttribute('data-id');
            if (fid) loadAndSyncUrl(fid);
        });
    });

    // Reusable Autocomplete Binder for Search & Route Finder Inputs
    function bindFormulaAutocomplete(inputEl, dropdownEl, onSelect) {
        if (!inputEl || !dropdownEl) return;
        let timer = null;

        inputEl.addEventListener('input', () => {
            clearTimeout(timer);
            const q = inputEl.value.trim();
            if (q.length < 2) {
                dropdownEl.style.display = 'none';
                return;
            }
            timer = setTimeout(async () => {
                try {
                    const res = await fetch(`/physics/api/search?q=${encodeURIComponent(q)}&limit=8&type=formula`);
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    const data = await res.json();
                    const items = (data.results || []).filter(r => r.type === 'formula' && r.id);
                    if (items.length === 0) {
                        dropdownEl.style.display = 'none';
                        return;
                    }
                    const escapeHtml = (s) => String(s ?? '')
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;')
                        .replace(/'/g, '&#39;');
                    dropdownEl.innerHTML = items.map(item => `
                        <div class="graph-ac-item" data-id="${encodeURIComponent(item.id)}" data-title="${encodeURIComponent(item.title || item.id)}">
                            <div class="graph-ac-title">${escapeHtml(item.title || item.id)}</div>
                            ${item.equation ? `<div class="graph-ac-eq">\\(${escapeHtml(item.equation)}\\)</div>` : ''}
                        </div>
                    `).join('');
                    dropdownEl.style.display = 'block';
                    dropdownEl.querySelectorAll('.graph-ac-item').forEach(el => {
                        el.addEventListener('click', () => {
                            const id = decodeURIComponent(el.getAttribute('data-id'));
                            const title = decodeURIComponent(el.getAttribute('data-title'));
                            dropdownEl.style.display = 'none';
                            onSelect(id, title);
                        });
                    });
                    typesetGraphMath(dropdownEl);
                } catch (e) {
                    dropdownEl.style.display = 'none';
                }
            }, 220);
        });

        document.addEventListener('click', (e) => {
            if (!inputEl.contains(e.target) && !dropdownEl.contains(e.target)) {
                dropdownEl.style.display = 'none';
            }
        });
    }

    // Bind Top Sidebar Search
    const searchInput = document.getElementById('graph-search-input');
    const searchDropdown = document.getElementById('graph-search-dropdown');
    bindFormulaAutocomplete(searchInput, searchDropdown, (id, title) => {
        searchInput.value = title;
        loadAndSyncUrl(id);
    });

    // Bind Route Finder Autocomplete
    const startInput = document.getElementById('path-start-id');
    const startDropdown = document.getElementById('path-start-dropdown');
    bindFormulaAutocomplete(startInput, startDropdown, (id) => {
        startInput.value = id;
    });

    const endInput = document.getElementById('path-end-id');
    const endDropdown = document.getElementById('path-end-dropdown');
    bindFormulaAutocomplete(endInput, endDropdown, (id) => {
        endInput.value = id;
    });

    // Path Finder Execution
    const btnFindPath = document.getElementById('btn-find-path');
    const resultBox = document.getElementById('path-result-box');

    async function runPathSearch() {
        const start = startInput.value.trim();
        const end = endInput.value.trim();
        if (!start || !end || !resultBox) return;

        resultBox.style.display = 'block';
        resultBox.innerHTML = '<span style="color: #64ffda;">Calculating derivation path...</span>';

        try {
            const resp = await fetch(`/physics/api/formula-path?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`);
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const res = await resp.json();

            if (res.success && res.data && res.data.found) {
                const modeLabel = res.data.mode === 'bridge' ? 'Shared Axiom Bridge' : 'Direct Derivation Chain';
                let html = `<div style="color: #64ffda; font-weight: 700; margin-bottom: 6px;">✓ ${modeLabel} (${res.data.hops} Steps):</div>`;
                html += `<ol style="margin: 0; padding-left: 18px; color: #cbd5e1; line-height: 1.65;">`;
                const esc = (s) => String(s ?? '')
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
                res.data.path_nodes.forEach(pn => {
                    html += `
                        <li style="margin-bottom: 4px;">
                            <button type="button" class="path-node-focus-btn" data-id="${esc(pn.id)}" title="Center graph on this formula">
                                ${esc(pn.title || pn.id)}
                            </button>
                            <a href="/physics/equation-explainer?id=${encodeURIComponent(pn.id)}" title="Open in Equation Explainer" style="color: #94a3b8; text-decoration: none; font-size: 0.72rem; margin-left: 4px;">↗</a>
                        </li>`;
                });
                html += `</ol>`;
                resultBox.innerHTML = html;

                resultBox.querySelectorAll('.path-node-focus-btn').forEach(b => {
                    b.addEventListener('click', () => {
                        loadAndSyncUrl(b.getAttribute('data-id'));
                    });
                });
            } else {
                const escMsg = String(res.data?.message || 'No derivation path found.')
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;');
                resultBox.innerHTML = `<span style="color: #f87171;">${escMsg}</span>`;
            }
        } catch (e) {
            resultBox.innerHTML = '<span style="color: #f87171;">Route search error.</span>';
        }
    }

    if (btnFindPath) {
        btnFindPath.addEventListener('click', runPathSearch);
    }

    // One-click sample route presets
    document.querySelectorAll('.ug-sample-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            startInput.value = btn.getAttribute('data-start') || '';
            endInput.value = btn.getAttribute('data-end') || '';
            runPathSearch();
        });
    });

    // Initial load: check ?id= query param or default to Time-Dependent Schrödinger Equation
    const urlParams = new URLSearchParams(window.location.search);
    const initialId = urlParams.get('id') || 'time-dependent-schrodinger-equation';
    currentFormulaId = initialId;
    universeGraph.loadFormula(initialId);
});
</script>
