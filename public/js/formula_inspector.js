/**
 * 🔬 Project Terra - In-Context Formula Inspector Drawer
 * Omnipresent glassmorphic slide-over drawer that deconstructs any equation in-place.
 */

const FormulaInspector = {
    drawerEl: null,
    backdropEl: null,
    currentLatex: '',
    currentFormulaId: null,

    init() {
        this.injectStyles();
        this.createDrawerDOM();
        this.bindEvents();
    },

    injectStyles() {
        if (document.getElementById('formula-inspector-styles')) return;
        const style = document.createElement('style');
        style.id = 'formula-inspector-styles';
        style.textContent = `
            .formula-inspector-backdrop {
                position: fixed;
                top: 0;
                left: 0;
                width: 100vw;
                height: 100vh;
                background: rgba(3, 7, 18, 0.6);
                backdrop-filter: blur(8px);
                -webkit-backdrop-filter: blur(8px);
                z-index: 99990;
                opacity: 0;
                pointer-events: none;
                transition: opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            }
            .formula-inspector-backdrop.visible {
                opacity: 1;
                pointer-events: auto;
            }

            .formula-inspector-drawer {
                position: fixed;
                top: 0;
                right: 0;
                width: 480px;
                max-width: 90vw;
                height: 100vh;
                background: rgba(15, 23, 42, 0.96);
                backdrop-filter: blur(16px) saturate(180%);
                -webkit-backdrop-filter: blur(16px) saturate(180%);
                border-left: 1px solid rgba(255, 255, 255, 0.1);
                box-shadow: -10px 0 40px rgba(0, 0, 0, 0.7);
                z-index: 99999;
                transform: translateX(100%);
                transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
                display: flex;
                flex-direction: column;
                box-sizing: border-box;
                font-family: 'Space Grotesk', 'Inter', system-ui, sans-serif;
                color: #f1f5f9;
            }
            .formula-inspector-drawer.open {
                transform: translateX(0);
            }

            .drawer-header {
                padding: 20px 24px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
            }
            .drawer-title {
                font-size: 1.15rem;
                font-weight: 700;
                color: #ffffff;
                margin: 0;
                font-family: 'Space Grotesk', sans-serif;
            }
            .drawer-close-btn {
                background: transparent;
                border: none;
                color: var(--text-muted, #94a3b8);
                font-size: 1.4rem;
                cursor: pointer;
                padding: 4px;
                border-radius: 4px;
                transition: color 0.2s;
            }
            .drawer-close-btn:hover {
                color: var(--accent-default, #64ffda);
            }

            .drawer-body {
                flex: 1;
                overflow-y: auto;
                padding: 24px;
                display: flex;
                flex-direction: column;
                gap: 20px;
            }

            .drawer-math-preview {
                background: linear-gradient(135deg, rgba(15, 23, 42, 0.8) 0%, rgba(3, 7, 18, 0.95) 100%);
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 10px;
                padding: 24px 16px;
                text-align: center;
                font-size: 1.4rem;
                color: #ffd700;
                overflow-x: auto;
                max-width: 100%;
                box-sizing: border-box;
                scrollbar-width: thin;
                scrollbar-color: rgba(100, 255, 218, 0.25) transparent;
            }

            .drawer-card {
                background: rgba(255, 255, 255, 0.02);
                border: 1px solid rgba(255, 255, 255, 0.06);
                border-radius: 8px;
                padding: 16px;
            }
            .drawer-card-title {
                font-size: 0.76rem;
                text-transform: uppercase;
                letter-spacing: 0.08em;
                color: var(--accent-default, #64ffda);
                margin: 0 0 8px 0;
                font-weight: 600;
            }

            .drawer-footer {
                padding: 16px 24px;
                border-top: 1px solid rgba(255, 255, 255, 0.08);
                display: flex;
                gap: 12px;
            }
            .drawer-btn-primary {
                flex: 1;
                background: linear-gradient(135deg, rgba(100, 255, 218, 0.15) 0%, rgba(0, 210, 255, 0.15) 100%);
                border: 1px solid rgba(100, 255, 218, 0.3);
                color: var(--accent-default, #64ffda);
                padding: 10px 16px;
                border-radius: 6px;
                font-size: 0.85rem;
                font-weight: 600;
                font-family: 'Space Grotesk', sans-serif;
                cursor: pointer;
                text-align: center;
                text-decoration: none;
                transition: all 0.2s;
            }
            .drawer-btn-primary:hover {
                background: linear-gradient(135deg, rgba(100, 255, 218, 0.25) 0%, rgba(0, 210, 255, 0.25) 100%);
                border-color: var(--accent-default, #64ffda);
            }
        `;
        document.head.appendChild(style);
    },

    createDrawerDOM() {
        if (document.getElementById('formula-inspector-drawer')) return;

        this.backdropEl = document.createElement('div');
        this.backdropEl.className = 'formula-inspector-backdrop';

        this.drawerEl = document.createElement('div');
        this.drawerEl.id = 'formula-inspector-drawer';
        this.drawerEl.className = 'formula-inspector-drawer';
        this.drawerEl.innerHTML = `
            <div class="drawer-header">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="display: inline-block; width: 4px; height: 16px; background: var(--accent-default, #64ffda); border-radius: 2px;"></span>
                    <h3 id="drawer-formula-title" class="drawer-title">Inspecting Equation...</h3>
                </div>
                <button id="drawer-close-btn" class="drawer-close-btn">&times;</button>
            </div>
            <div class="drawer-body">
                <div id="drawer-math-target" class="drawer-math-preview">
                    <!-- Rendered LaTeX -->
                </div>

                <p id="drawer-description-text" style="display: none; margin: -4px 0 0 0; font-size: 0.87rem; line-height: 1.45; color: #94a3b8; padding: 0 2px;"></p>

                <div id="drawer-concept-card" class="drawer-card">
                    <h4 class="drawer-card-title">✦ Conceptual Definition</h4>
                    <p id="drawer-concept-text" style="margin: 0; font-size: 0.92rem; line-height: 1.5; color: #cbd5e1;">Loading definition...</p>
                </div>

                <div id="drawer-variables-card" class="drawer-card" style="display: none;">
                    <h4 class="drawer-card-title">🔬 Variables &amp; Physical Constants</h4>
                    <div id="drawer-variables-list" style="display: flex; flex-direction: column; gap: 8px;"></div>
                </div>

                <div id="drawer-summary-card" class="drawer-card">
                    <h4 class="drawer-card-title">💡 Intuitive Summary</h4>
                    <p id="drawer-summary-text" style="margin: 0; font-size: 0.9rem; line-height: 1.5; color: #94a3b8; font-style: italic;">Loading summary...</p>
                </div>

                <div id="drawer-cas-card" class="drawer-card" style="display: none; border-color: rgba(168, 85, 247, 0.25); background: rgba(168, 85, 247, 0.03);">
                    <h4 class="drawer-card-title" style="color: #c084fc;">⚙️ Symbolic Limits (SymPy CAS)</h4>
                    <div id="drawer-cas-chips" style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px;"></div>
                    <div id="drawer-cas-result" style="display: none; background: rgba(15, 23, 42, 0.8); border: 1px solid rgba(168, 85, 247, 0.3); border-radius: 6px; padding: 10px; font-size: 0.92rem;">
                        <div id="drawer-cas-math" style="color: #ffffff; overflow-x: auto;"></div>
                    </div>
                </div>

                <div id="drawer-graph-card" class="drawer-card" style="display: none;">
                    <h4 class="drawer-card-title">🕸️ Knowledge Graph Ancestry</h4>
                    <div id="drawer-graph-content" style="font-size: 0.85rem; line-height: 1.4; color: #cbd5e1;"></div>
                </div>
            </div>
            <div class="drawer-footer">
                <a id="drawer-workbench-btn" href="/physics/equation-explainer" class="drawer-btn-primary">
                    Open in Full Equation Explainer &rarr;
                </a>
            </div>
        `;

        document.body.appendChild(this.backdropEl);
        document.body.appendChild(this.drawerEl);
    },

    bindEvents() {
        const closeBtn = this.drawerEl.querySelector('#drawer-close-btn');
        closeBtn.addEventListener('click', () => this.close());
        this.backdropEl.addEventListener('click', () => this.close());

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen()) {
                this.close();
            }
        });
    },

    isOpen() {
        return this.drawerEl && this.drawerEl.classList.contains('open');
    },

    open(latex, formulaId = null) {
        if (!latex) return;
        this.currentLatex = latex;
        this.currentFormulaId = formulaId;
        this.currentCategory = null;

        const titleEl = this.drawerEl.querySelector('#drawer-formula-title');
        const targetEl = this.drawerEl.querySelector('#drawer-math-target');
        const descText = this.drawerEl.querySelector('#drawer-description-text');
        const conceptText = this.drawerEl.querySelector('#drawer-concept-text');
        const summaryText = this.drawerEl.querySelector('#drawer-summary-text');
        const variablesCard = this.drawerEl.querySelector('#drawer-variables-card');
        const variablesList = this.drawerEl.querySelector('#drawer-variables-list');
        const graphCard = this.drawerEl.querySelector('#drawer-graph-card');
        const graphContent = this.drawerEl.querySelector('#drawer-graph-content');
        const workbenchBtn = this.drawerEl.querySelector('#drawer-workbench-btn');

        titleEl.textContent = 'Inspecting Equation...';
        targetEl.innerHTML = `\\[ ${latex} \\]`;
        if (descText) {
            descText.style.display = 'none';
            descText.innerHTML = '';
        }
        conceptText.textContent = 'Analyzing identity...';
        summaryText.textContent = 'Analyzing intuition...';
        variablesCard.style.display = 'none';
        variablesList.innerHTML = '';
        graphCard.style.display = 'none';

        const subMatch = (window.location && window.location.pathname || '').match(/\/physics\/subtopic\/([^/?#]+)/);
        const subSlug = window.SUBTOPIC_SLUG || (subMatch ? decodeURIComponent(subMatch[1]) : '');
        const domHint = window.INITIAL_DOMAIN || '';
        workbenchBtn.href = `/physics/equation-explainer?latex=${encodeURIComponent(latex)}${formulaId ? '&id=' + encodeURIComponent(formulaId) : (subSlug ? '&subtopic=' + encodeURIComponent(subSlug) : '') + (domHint ? '&domain=' + encodeURIComponent(domHint) : '')}`;

        this.backdropEl.classList.add('visible');
        this.drawerEl.classList.add('open');

        // Typeset MathJax
        if (window.MathJax && window.MathJax.typesetPromise) {
            window.MathJax.typesetPromise([targetEl]).catch(err => console.warn(err));
        }

        // Fetch formula data & graph from API
        const apiUrl = `/physics/equation-explainer?format=json${formulaId ? '&id=' + encodeURIComponent(formulaId) : ''}${latex ? '&latex=' + encodeURIComponent(latex) : ''}`;
        fetch(apiUrl)
            .then(res => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .catch(() => null)
            .then(data => {
                if (data && data.formula) {
                    const f = data.formula;
                    this.currentFormulaId = f.id || this.currentFormulaId;
                    this.currentCategory = f.category || null;
                    if (f.id && workbenchBtn) {
                        workbenchBtn.href = `/physics/equation-explainer?latex=${encodeURIComponent(latex)}&id=${encodeURIComponent(f.id)}`;
                    }
                    const provMap = {
                        curated: { label: 'Curated Lineage', icon: '✦', color: '#10b981', bg: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)' },
                        cas_verified: { label: 'CAS-Verified Lineage', icon: '✓', color: '#38bdf8', bg: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.3)' },
                        root_axiom: { label: 'Foundational Axiom', icon: '◈', color: '#fbbf24', bg: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.32)' },
                        heuristic_dim_checked: { label: 'Dim-Checked Link', icon: '◇', color: '#93c5fd', bg: 'rgba(147,197,253,0.08)', border: '1px dashed rgba(147,197,253,0.34)' },
                        heuristic: { label: 'Heuristic Link', icon: '◌', color: '#94a3b8', bg: 'rgba(148,163,184,0.08)', border: '1px dashed rgba(148,163,184,0.34)' }
                    };
                    const provMeta = provMap[f.lineage_confidence] || null;

                    if (f.title) {
                        titleEl.textContent = f.title;
                        if (f.cas_validation) {
                            const cv = f.cas_validation;
                            const tier = cv.tier || (cv.status === 'HOMOGENEOUS' ? 'strict_si_equation' : (cv.status === 'DIMENSIONAL_EXPRESSION' ? 'dimensional_expression' : (cv.status === 'OPERATOR_OR_TENSOR' ? 'operator_or_tensor' : null)));
                            if (tier === 'strict_si_equation' || (cv.is_homogeneous && !cv.tier)) {
                                const casSpan = document.createElement('span');
                                casSpan.style.cssText = 'font-size: 0.72rem; color: #38bdf8; background: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 10px; padding: 1px 7px; font-weight: 600; margin-left: 8px; display: inline-flex; align-items: center; gap: 4px; vertical-align: middle;';
                                casSpan.textContent = `✓ CAS: ${cv.quantity || 'SI Equation Verified'}`;
                                titleEl.appendChild(casSpan);
                            } else if (tier === 'natural_unit_equation') {
                                const casSpan = document.createElement('span');
                                casSpan.style.cssText = 'font-size: 0.72rem; color: #7dd3fc; background: rgba(125, 211, 252, 0.1); border: 1px solid rgba(125, 211, 252, 0.3); border-radius: 10px; padding: 1px 7px; font-weight: 600; margin-left: 8px; display: inline-flex; align-items: center; gap: 4px; vertical-align: middle;';
                                casSpan.textContent = `✓ CAS (Nat. Units): ${cv.quantity || 'Verified'}`;
                                titleEl.appendChild(casSpan);
                            } else if (tier === 'dimensional_expression') {
                                const casSpan = document.createElement('span');
                                casSpan.style.cssText = 'font-size: 0.7rem; color: #cbd5e1; background: rgba(148, 163, 184, 0.1); border: 1px dashed rgba(148, 163, 184, 0.34); border-radius: 10px; padding: 1px 7px; font-weight: 600; margin-left: 8px; display: inline-flex; align-items: center; gap: 4px; vertical-align: middle;';
                                casSpan.textContent = `◈ Dim Term: ${cv.quantity || 'Checked'}`;
                                titleEl.appendChild(casSpan);
                            } else if (tier === 'operator_or_tensor') {
                                const casSpan = document.createElement('span');
                                casSpan.style.cssText = 'font-size: 0.7rem; color: #d8b4fe; background: rgba(168, 85, 247, 0.1); border: 1px solid rgba(168, 85, 247, 0.28); border-radius: 10px; padding: 1px 7px; font-weight: 600; margin-left: 8px; display: inline-flex; align-items: center; gap: 4px; vertical-align: middle;';
                                casSpan.textContent = '⊗ Operator / Tensor Form';
                                titleEl.appendChild(casSpan);
                            }
                        }
                        if (provMeta) {
                            const provSpan = document.createElement('span');
                            provSpan.style.cssText = `font-size: 0.7rem; color: ${provMeta.color}; background: ${provMeta.bg}; border: ${provMeta.border}; border-radius: 10px; padding: 1px 7px; font-weight: 600; margin-left: 6px; display: inline-flex; align-items: center; gap: 4px; vertical-align: middle;`;
                            provSpan.innerHTML = `${provMeta.icon} ${provMeta.label}`;
                            titleEl.appendChild(provSpan);
                        }
                        if (f.record_type === 'symbol_or_term') {
                            const symSpan = document.createElement('span');
                            symSpan.style.cssText = 'font-size: 0.68rem; color: #c084fc; background: rgba(192, 132, 252, 0.1); border: 1px solid rgba(192, 132, 252, 0.28); border-radius: 10px; padding: 1px 7px; font-weight: 600; margin-left: 6px; display: inline-flex; align-items: center; gap: 4px; vertical-align: middle;';
                            symSpan.textContent = 'Symbol / Term';
                            titleEl.appendChild(symSpan);
                        }
                    }
                    const formatMath = (txt) => (window.MathProseFormatter && typeof window.MathProseFormatter.format === 'function') ? window.MathProseFormatter.format(txt) : txt;
                    if (descText) {
                        const rawDesc = (f.description || '').trim();
                        const rawDef = (f.conceptual_definition || '').trim();
                        if (rawDesc && rawDesc !== rawDef) {
                            descText.style.display = 'block';
                            descText.innerHTML = formatMath(rawDesc);
                        }
                    }
                    conceptText.innerHTML = formatMath(f.conceptual_definition) || 'Physical relationship between operators and fields.';
                    summaryText.innerHTML = formatMath(f.intuitive_summary) || 'Calculates the relative dynamics of the system.';

                    // Populate Semantic Variables
                    if (f.semantic_variables && typeof f.semantic_variables === 'object' && Object.keys(f.semantic_variables).length > 0) {
                        variablesCard.style.display = 'block';
                        let varsHtml = '';
                        for (const [sym, vInfo] of Object.entries(f.semantic_variables)) {
                            const name = (vInfo && vInfo.name) ? vInfo.name : sym;
                            const unit = (vInfo && vInfo.unit && vInfo.unit !== 'dimensionless') ? ` [${vInfo.unit}]` : '';
                            const desc = (vInfo && vInfo.description) ? ` — ${formatMath(vInfo.description)}` : '';
                            varsHtml += `
                                <div style="display: flex; align-items: baseline; gap: 8px; font-size: 0.86rem; color: #cbd5e1; background: rgba(255, 255, 255, 0.02); border: 1px solid rgba(255, 255, 255, 0.04); border-radius: 6px; padding: 6px 10px;">
                                    <span style="color: var(--accent-default, #64ffda); font-weight: 600; font-family: monospace;">\\(${sym}\\)</span>
                                    <span><strong>${name}</strong><span style="color: #94a3b8; font-size: 0.8rem;">${unit}</span>${desc}</span>
                                </div>`;
                        }

                        variablesList.innerHTML = varsHtml;
                    }

                    if (f.parent_formula_id || f.derivation_type || f.constraints || (f.derivation_steps && f.derivation_steps.length > 0)) {
                        graphCard.style.display = 'block';
                        let html = '';
                        if (f.derivation_type) {
                            const provHtml = provMeta
                                ? ` <span style="font-size: 0.7rem; color: ${provMeta.color}; background: ${provMeta.bg}; border: ${provMeta.border}; border-radius: 4px; padding: 1px 6px; font-weight: 600; margin-left: 4px;">${provMeta.icon} ${provMeta.label}</span>`
                                : '';
                            html += `<div style="margin-bottom: 6px;"><strong>Derivation Type:</strong> <span style="color: var(--accent-default, #64ffda); font-weight: 600;">${f.derivation_type}</span>${provHtml}</div>`;
                        }
                        if (f.parent_formula_id) {
                            const pName = f.parent_formula_id.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                            html += `<div style="margin-bottom: 6px;"><strong>Master Parent Law:</strong> <a href="/physics/equation-explainer?id=${encodeURIComponent(f.parent_formula_id)}" style="color: var(--accent-default, #64ffda); text-decoration: none; border-bottom: 1px dashed rgba(100,255,218,0.4); font-weight: 600;">${pName}</a></div>`;
                        }
                        if (f.constraints) {
                            try {
                                const c = typeof f.constraints === 'string' ? JSON.parse(f.constraints) : f.constraints;
                                const pills = [];
                                for (const [k, v] of Object.entries(c)) {
                                    let lbl = `${k}: ${v}`;
                                    if (k === 'partial_t' && (v === 0 || v === '0')) lbl = 'Time-Independent (\\(\\partial/\\partial t = 0\\))';
                                    else if (k === 'regime') lbl = `Regime: ${String(v).replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}`;
                                    pills.push(`<span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 0.76rem; background: rgba(168, 85, 247, 0.15); color: #c084fc; border: 1px solid rgba(168, 85, 247, 0.3); margin-top: 4px;">${lbl}</span>`);
                                }
                                html += `<div style="margin-top: 6px;"><strong>Physical Constraints:</strong><br>${pills.join(' ')}</div>`;
                            } catch(e) {}
                        }
                        if (Array.isArray(f.derivation_steps) && f.derivation_steps.length > 0) {
                            html += `
                                <div style="margin-top: 10px; border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 10px;">
                                    <div style="font-size: 0.78rem; text-transform: uppercase; color: var(--accent-default, #64ffda); font-weight: 600; margin-bottom: 6px; display: flex; align-items: center; justify-content: space-between;">
                                        <span>📐 Derivation Steps (${f.derivation_steps.length})</span>
                                        <a href="/physics/equation-explainer?id=${encodeURIComponent(f.id || '')}" style="color: var(--accent-default, #64ffda); font-size: 0.72rem; text-decoration: none;">Full Explainer ↗</a>
                                    </div>
                                    <div style="display: flex; flex-direction: column; gap: 6px;">
                            `;
                            f.derivation_steps.forEach((st, idx) => {
                                const stepNum = st.step !== undefined ? st.step : (idx + 1);
                                const cleanEq = (st.latex || '').trim();
                                const safeEq = cleanEq.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                                html += `
                                    <details style="background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 6px; padding: 6px 10px; cursor: pointer;">
                                        <summary style="font-size: 0.8rem; font-weight: 600; color: #f1f5f9; outline: none; display: flex; align-items: center; gap: 6px;">
                                            <span style="color: var(--accent-default, #64ffda);">Step ${stepNum}:</span>
                                            <span style="color: #94a3b8; font-weight: normal; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${(st.rationale || '').replace(/<[^>]*>?/gm, '').replace(/\$+/g, '')}</span>
                                        </summary>
                                        <div style="margin-top: 6px; padding-top: 6px; border-top: 1px dashed rgba(255, 255, 255, 0.08);">
                                            ${cleanEq ? `<div style="font-size: 0.95rem; color: #ffd700; text-align: center; margin-bottom: 4px;">\\[ ${safeEq} \\]</div>` : ''}
                                            <div style="font-size: 0.8rem; color: #cbd5e1; line-height: 1.4;">${st.rationale || ''}</div>
                                        </div>
                                    </details>
                                `;
                            });
                            html += `
                                    </div>
                                </div>
                            `;
                        }
                        graphContent.innerHTML = html;
                    }
                } else {
                    titleEl.textContent = 'Custom Physics Identity';
                    conceptText.innerHTML = 'This mathematical statement represents a physical relation between variables and vector differential operators.';
                    summaryText.innerHTML = 'It defines how physical fields or particle states evolve and interact under boundary constraints.';
                }

                // Render CAS Limits in Drawer
                this.renderDrawerCasLimits(latex);

                if (window.MathJax && window.MathJax.typesetPromise) {
                    const elsToTypeset = [conceptText, summaryText];
                    if (descText && descText.style.display !== 'none') elsToTypeset.push(descText);
                    if (variablesList) elsToTypeset.push(variablesList);
                    if (graphContent) elsToTypeset.push(graphContent);
                    window.MathJax.typesetPromise(elsToTypeset).catch(err => console.warn(err));
                }
            });
    },

    renderDrawerCasLimits(latex) {
        const casCard = this.drawerEl.querySelector('#drawer-cas-card');
        const casChips = this.drawerEl.querySelector('#drawer-cas-chips');
        const casResult = this.drawerEl.querySelector('#drawer-cas-result');
        const casMath = this.drawerEl.querySelector('#drawer-cas-math');

        if (!casCard || !casChips || !latex) return;
        casChips.innerHTML = '';
        casResult.style.display = 'none';

        const quickLimits = [
            { label: 'v → 0', var: 'v', to: '0', test: latex.includes('v') },
            { label: 'c → ∞', var: 'c', to: 'oo', test: latex.includes('c') },
            { label: 'ℏ → 0', var: 'hbar', to: '0', test: latex.includes('hbar') || latex.includes('\\hbar') },
            { label: 'T → 0', var: 'T', to: '0', test: latex.includes('T') }
        ];

        let hasChips = false;
        quickLimits.forEach(ql => {
            if (ql.test) {
                hasChips = true;
                const btn = document.createElement('button');
                btn.style.cssText = 'padding: 3px 8px; background: rgba(168, 85, 247, 0.12); border: 1px solid rgba(168, 85, 247, 0.3); color: #e9d5ff; border-radius: 4px; font-size: 0.75rem; cursor: pointer; font-family: "Space Grotesk", sans-serif;';
                btn.textContent = ql.label;
                btn.onclick = () => {
                    casResult.style.display = 'block';
                    casMath.innerHTML = '<span style="font-size: 0.8rem; color: #94a3b8;">Computing limit...</span>';
                    fetch('/physics/api/cas-evaluate', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ latex, limit_var: ql.var, limit_to: ql.to })
                    })
                    .then(r => {
                        if (!r.ok) throw new Error(`HTTP ${r.status}`);
                        return r.json();
                    })
                    .then(data => {
                        if (data.success && data.limit && data.limit.result_latex) {
                            const tgt = ql.to === 'oo' ? '\\infty' : ql.to;
                            casMath.innerHTML = `\\[ \\lim_{${ql.var} \\to ${tgt}} = ${data.limit.result_latex} \\]`;
                            if (window.MathJax && window.MathJax.typesetPromise) {
                                window.MathJax.typesetPromise([casMath]).catch(e => console.warn(e));
                            }
                        } else {
                            casMath.innerHTML = `<span style="font-size: 0.78rem; color: #f87171;">${data.error || 'Evaluation error'}</span>`;
                        }
                    })
                    .catch(() => {
                        casMath.innerHTML = '<span style="font-size: 0.78rem; color: #f87171;">CAS request failed</span>';
                    });
                };
                casChips.appendChild(btn);
            }
        });

        casCard.style.display = hasChips ? 'block' : 'none';
    },

    close() {
        if (this.backdropEl) this.backdropEl.classList.remove('visible');
        if (this.drawerEl) this.drawerEl.classList.remove('open');
    }
};

// Global export & auto init
if (typeof window !== 'undefined') {
    window.FormulaInspector = FormulaInspector;
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => FormulaInspector.init());
    } else {
        FormulaInspector.init();
    }
}
