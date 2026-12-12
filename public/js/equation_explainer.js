/**
 * 🔬 PHYSICS LAB: Interactive Equation Explainer
 * 
 * Manages the LaTeX equation compiler workbench, handles real-time lookups to the database,
 * performs fallback symbol tokenization, and connects analytical tools together.
 */

const EquationExplainer = {
    // State variables
    currentId: null,
    currentLatex: '',
    currentFormula: null,
    currentSubtopics: [],
    navigationStack: [],
    activeBinder: null,

    fallbackBinders: (typeof window !== 'undefined' && window.ExplainerDictionary && window.ExplainerDictionary.fallbackBinders) || [],
    variableDictionary: (typeof window !== 'undefined' && window.ExplainerDictionary && window.ExplainerDictionary.variableDictionary) || {},

    init() {
        if (typeof window !== 'undefined') {
            if (window.ExplainerDictionary) Object.assign(this, window.ExplainerDictionary);
            if (window.ExplainerTokenizer) Object.assign(this, window.ExplainerTokenizer);
            if (window.ExplainerCards) Object.assign(this, window.ExplainerCards);
            if (window.ExplainerSimulations) Object.assign(this, window.ExplainerSimulations);
            if (window.ExplainerCurator) Object.assign(this, window.ExplainerCurator);
        }
        this.activeDomain = '';
        this.formulaDomain = '';
        this.isUmbrellaCategory = false;
        this.userSelectedDomain = false;
        this.proseVariableHints = {};
        this.cacheElements();
        this.loadReferrerContext();
        this.loadUserCustomizations();
        this.bindEvents();
        this.loadInitialState();
    },

    mapCategoryToDomain(category) {
        if (!category) return '';
        const DOMAIN_MAP = {
            'classical-mechanics': 'classical_mechanics',
            'thermodynamics-statistical-mechanics': 'thermodynamics',
            'electromagnetism': 'electromagnetism',
            'quantum-physics': 'quantum_mechanics',
            'quantum_mechanics': 'quantum_mechanics',
            'particle-physics': 'quantum_mechanics',
            'standard-model': 'quantum_mechanics',
            'relativity': 'relativity',
            'general-relativity': 'relativity',
            'special-relativity': 'relativity',
            'astrophysics': 'astrophysics',
            'fluids-nonlinear': 'fluid_dynamics',
            'fluid-dynamics': 'fluid_dynamics',
            'condensed-matter': 'condensed_matter',
            'mathematical-methods': 'mathematics',
            'philosophy-of-physics': 'philosophy_of_physics',
            'theoretical-physics': 'classical_mechanics',
            'optics': 'optics'
        };
        return DOMAIN_MAP[category] || category;
    },

    formatVariableName(rawName, fallbackSymbol) {
        if (!rawName || typeof rawName !== 'string') return fallbackSymbol;
        const trimmed = rawName.trim();
        if (!trimmed || trimmed === fallbackSymbol) return fallbackSymbol;
        // Leave strings containing HTML or starting with LaTeX backslash untouched
        if (trimmed.includes('<') || trimmed.startsWith('\\')) return trimmed;
        // Title-case purely lowercase / mixed prose labels while preserving inline math ($...$) and uppercase acronyms
        if (/^[a-z]/.test(trimmed) || /\s+[a-z]{3,}/.test(trimmed)) {
            const minorWords = new Set(['of', 'in', 'on', 'at', 'to', 'for', 'per', 'by', 'and', 'or', 'the', 'a', 'an', 'with']);
            const parts = trimmed.split(/(\$[^$]+\$|\\\([\s\S]*?\\\))/g);
            return parts.map((seg, segIdx) => {
                if (seg.startsWith('$') || seg.startsWith('\\(')) return seg;
                return seg.replace(/\b([a-zA-Z])([a-zA-Z0-9'-]*)\b/g, (word, first, rest, offset) => {
                    // Keep existing mixed/uppercase tokens (e.g. SI, FLRW, CKM, Lorentz, Planck) intact
                    if (/[A-Z]/.test(word)) return word;
                    const lower = word.toLowerCase();
                    if ((segIdx > 0 || offset > 0) && minorWords.has(lower)) return lower;
                    return first.toUpperCase() + rest;
                });
            }).join('');
        }
        return trimmed;
    },

    loadReferrerContext() {
        const urlParams = new URLSearchParams(window.location.search);
        
        // 1. Resolve Active Domain
        const domainParam = urlParams.get('domain') || window.INITIAL_DOMAIN;
        if (domainParam) {
            this.activeDomain = this.mapCategoryToDomain(domainParam);
            this.hasAmbientDomain = Boolean(this.activeDomain);
            if (this.activeDomainSelect && this.activeDomain) {
                this.activeDomainSelect.value = this.activeDomain;
            }
        }

        // 1b. Resolve Parent Formula Context (when clicking inline prose math inside a formula explanation or drawer)
        let contextFormulaId = urlParams.get('context_id');
        if (!contextFormulaId && document.referrer && document.referrer.includes('/physics/equation-explainer')) {
            try {
                const refUrl = new URL(document.referrer, window.location.origin);
                contextFormulaId = refUrl.searchParams.get('id');
            } catch (_) {}
        }
        if (contextFormulaId && !window.INITIAL_FORMULA && !urlParams.get('id')) {
            fetch(`/physics/api/explain?id=${encodeURIComponent(contextFormulaId)}`)
                .then(res => (res.ok ? res.json() : null))
                .then(data => {
                    if (!data || !data.success || !data.formula || this.currentId) return;
                    const pf = data.formula;
                    if (!this.activeDomain && pf.category) {
                        this.activeDomain = this.mapCategoryToDomain(pf.category);
                        this.hasAmbientDomain = Boolean(this.activeDomain);
                        if (this.activeDomainSelect && this.activeDomain) {
                            this.activeDomainSelect.value = this.activeDomain;
                        }
                    }
                    if (typeof this.extractProseVariableHints === 'function') {
                        this.proseVariableHints = {
                            ...this.extractProseVariableHints(pf),
                            ...(this.proseVariableHints || {})
                        };
                    }
                    const pSem = pf.semantic_variables || pf.variables || {};
                    const inheritedVars = { ...(window.SUBTOPIC_VARIABLES || {}) };
                    for (const [k, v] of Object.entries(pSem)) {
                        if (!inheritedVars[k]) inheritedVars[k] = v;
                        const fnHead = k.match(/^(.+?)\s*\([^()]+\)$/);
                        if (fnHead && !inheritedVars[fnHead[1].trim()]) {
                            inheritedVars[fnHead[1].trim()] = v;
                        }
                    }
                    window.SUBTOPIC_VARIABLES = inheritedVars;
                    if (this.latexInput && this.latexInput.value.trim()) {
                        this.renderElementsBreakdown(this.latexInput.value.trim(), this.officialVariables || {});
                    }
                })
                .catch(err => console.warn('Could not fetch parent formula context:', err));
        }
        
        // 2. Resolve Subtopic variables (from Query param or injected script state)
        const subtopicParam = urlParams.get('subtopic') || window.SUBTOPIC_SLUG;
        if (subtopicParam) {
            window.SUBTOPIC_SLUG = subtopicParam;
            if (!window.SUBTOPIC_VARIABLES || Object.keys(window.SUBTOPIC_VARIABLES).length === 0) {
                fetch(`/physics/api/subtopic-variables/${encodeURIComponent(subtopicParam)}`)
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            window.SUBTOPIC_VARIABLES = data.variables || {};
                            if (this.latexInput && this.latexInput.value.trim()) {
                                this.renderElementsBreakdown(this.latexInput.value.trim(), this.officialVariables || {});
                            }
                        }
                    })
                    .catch(err => console.warn('Could not fetch subtopic variables:', err));
            }
        }

        // 3. Resolve HTTP Referrer Context (when deep linking from a subtopic page without parameters)
        const referrer = document.referrer;
        if (!subtopicParam && referrer && referrer.includes('/physics/subtopic/')) {
            const parts = referrer.split('/');
            const subtopicSlug = parts[parts.length - 1].split('?')[0];
            window.SUBTOPIC_SLUG = subtopicSlug;
            
            // Fetch variables for the referrer subtopic
            fetch(`/physics/api/subtopic-variables/${subtopicSlug}`)
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        window.SUBTOPIC_VARIABLES = data.variables || {};
                        if (this.latexInput && this.latexInput.value.trim()) {
                            this.renderElementsBreakdown(this.latexInput.value.trim(), this.officialVariables || {});
                        }
                    }
                })
                .catch(err => console.warn('Could not fetch subtopic variables from referrer:', err));
            
            // Map the referrer subtopic back to its physics domain
            fetch(`/physics/search-index`)
                .then(res => res.json())
                .then(index => {
                    const entry = index[subtopicSlug];
                    if (entry && entry.s) {
                        const shard = entry.s.replace('.json', '');
                        this.activeDomain = this.mapCategoryToDomain(shard);
                        this.hasAmbientDomain = Boolean(this.activeDomain);
                        if (this.activeDomain) {
                            console.log(`Detected active domain: ${this.activeDomain} from referrer subtopic ${subtopicSlug}`);
                            if (this.activeDomainSelect) {
                                this.activeDomainSelect.value = this.activeDomain;
                            }
                            if (this.latexInput && this.latexInput.value.trim() && !this.currentId) {
                                this.renderElementsBreakdown(this.latexInput.value.trim(), {});
                            }
                        }
                    }
                })
                .catch(err => console.warn('Could not determine referrer context:', err));
        } else if (!domainParam && !subtopicParam) {
            // Legacy context param fallback
            const contextParam = urlParams.get('context');
            if (contextParam) {
                this.activeDomain = this.mapCategoryToDomain(contextParam);
                this.hasAmbientDomain = Boolean(this.activeDomain);
                if (this.activeDomainSelect && this.activeDomain) {
                    this.activeDomainSelect.value = this.activeDomain;
                }
            }
        }
    },

    drillDownIntoSymbol(symbol, info) {
        this.pushToNavigationStack();
        this.updateUrlParams(symbol, null);
        if (this.latexInput) {
            this.latexInput.value = symbol;
        }
        this.compileMathJax(symbol);
        this.renderSymbolExplanation(symbol, info ? (info.tokenType || info.type) : null, info || null);
    },

    pushToNavigationStack() {
        const currentItem = {
            id: this.currentId,
            latex: this.currentLatex,
            formula: this.currentFormula,
            subtopics: this.currentSubtopics,
            title: this.formulaTitle.textContent || this.formulaTitle.innerHTML
        };
        if (this.navigationStack.length > 0) {
            const last = this.navigationStack[this.navigationStack.length - 1];
            if (last.latex === currentItem.latex) return;
        }
        this.navigationStack.push(currentItem);
    },

    popNavigationStack() {
        if (this.navigationStack.length === 0) return;
        const previous = this.navigationStack.pop();
        
        this.currentId = previous.id;
        this.currentLatex = previous.latex;
        this.currentFormula = previous.formula;
        this.currentSubtopics = previous.subtopics;
        
        this.latexInput.value = previous.latex;
        
        this.compileMathJax(previous.latex);
        if (previous.formula) {
            this.renderFormula(previous.formula, previous.subtopics);
        } else {
            this.renderCustomExplanation(previous.latex);
        }
        
        this.updateUrlParams(previous.latex, previous.id);
        this.renderBreadcrumbs();
    },

    updateUrlParams(latex, id) {
        const url = new URL(window.location);
        if (latex) {
            url.searchParams.set('latex', latex);
        } else {
            url.searchParams.delete('latex');
        }
        if (id) {
            url.searchParams.set('id', id);
        } else {
            url.searchParams.delete('id');
        }
        window.history.pushState({}, '', url);
    },

    renderBreadcrumbs() {
        const container = document.getElementById('explainer-breadcrumbs');
        if (!container) return;
        
        console.log("Rendering breadcrumbs, navigation stack length:", this.navigationStack.length);
        
        if (this.navigationStack.length === 0) {
            container.style.display = 'none';
            container.innerHTML = '';
            return;
        }
        
        try {
            container.style.display = 'flex';
            container.innerHTML = '';
            
            const backBtn = document.createElement('button');
            backBtn.style.background = 'transparent';
            backBtn.style.border = 'none';
            backBtn.style.color = 'var(--accent-default, #64ffda)';
            backBtn.style.cursor = 'pointer';
            backBtn.style.fontSize = '0.8rem';
            backBtn.style.padding = '0';
            backBtn.style.display = 'inline-flex';
            backBtn.style.alignItems = 'center';
            backBtn.style.gap = '4px';
            backBtn.style.marginRight = '8px';
            backBtn.innerHTML = `
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                Back
            `;
            backBtn.addEventListener('click', () => {
                this.popNavigationStack();
            });
            container.appendChild(backBtn);
            
            this.navigationStack.forEach((item, index) => {
                const link = document.createElement('span');
                link.style.cursor = 'pointer';
                link.style.textDecoration = 'underline';
                link.style.textUnderlineOffset = '2px';
                link.style.color = 'var(--text-muted, #94a3b8)';
                
                let text = '';
                if (item.formula) {
                    text = item.title.replace(/\([^\)]+\)/g, '').trim();
                } else {
                    text = '\\( ' + (item.latex || '') + ' \\)';
                }
                
                link.innerHTML = text;
                link.addEventListener('click', () => {
                    while (this.navigationStack.length > index) {
                        this.popNavigationStack();
                    }
                });
                container.appendChild(link);
                
                const separator = document.createElement('span');
                separator.textContent = ' › ';
                separator.style.color = 'rgba(255,255,255,0.2)';
                container.appendChild(separator);
            });
            
            const currentLabel = document.createElement('span');
            currentLabel.style.color = '#ffffff';
            currentLabel.style.fontWeight = '500';
            currentLabel.textContent = '\\( ' + (this.latexInput ? this.latexInput.value : '') + ' \\)';
            container.appendChild(currentLabel);
            
            this.triggerTypeset([container]);
        } catch (e) {
            console.error("Error rendering breadcrumbs:", e);
        }
    },

    renderSymbolExplanation(latex, type = null, preResolvedInfo = null) {
        this.currentFormula = null;
        this.currentSubtopics = [];

        const symbol = latex.trim();
        
        if (this.mathPreviewCard) this.mathPreviewCard.style.display = 'block';
        this.explainerPlaceholder.style.display = 'none';
        if (this.explainerNavTabs) this.explainerNavTabs.style.display = 'none';
        const chainEl = document.getElementById('hero-ancestry-chain');
        const downstreamBar = document.getElementById('hero-ancestry-downstream');
        const variantsBar = document.getElementById('ee-notation-variants-bar');
        if (chainEl) chainEl.style.display = 'none';
        if (downstreamBar) downstreamBar.style.display = 'none';
        if (variantsBar) {
            variantsBar.style.display = 'none';
            variantsBar.innerHTML = '';
        }
        this.switchTab('stage-narrative');
        this.officialBreakdown.style.display = 'none';
        this.symbolsBreakdown.style.display = 'block';
        this.topologicalBridges.style.display = 'none';
        if (this.aiSimulationCard) this.aiSimulationCard.style.display = 'none';
        if (this.solverRedirectContainer) this.solverRedirectContainer.style.display = 'none';

        let symbolInfo = this.resolveSymbolInfo(symbol, type);
        if (preResolvedInfo && preResolvedInfo.name && preResolvedInfo.source !== 'fallback') {
            symbolInfo = {
                ...symbolInfo,
                name: preResolvedInfo.name,
                type: preResolvedInfo.type || symbolInfo.type,
                description: preResolvedInfo.description || preResolvedInfo.desc || symbolInfo.description,
                unit: preResolvedInfo.unit || symbolInfo.unit
            };
        }

        const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        this.formulaTitle.innerHTML = `${esc(symbolInfo.name)} (\\( ${esc(symbol)} \\))`;
        if (this.formulaBadge) {
            this.formulaBadge.style.display = 'inline-block';
            if (symbolInfo.type === 'constant') {
                this.formulaBadge.className = 'badge-status';
                this.formulaBadge.style.background = 'rgba(234, 179, 8, 0.1)';
                this.formulaBadge.style.color = '#eab308';
                this.formulaBadge.style.border = '1px solid rgba(234, 179, 8, 0.25)';
                this.formulaBadge.textContent = 'Physical Constant';
            } else {
                this.formulaBadge.className = 'badge-status';
                this.formulaBadge.style.background = 'rgba(59, 130, 246, 0.1)';
                this.formulaBadge.style.color = '#3b82f6';
                this.formulaBadge.style.border = '1px solid rgba(59, 130, 246, 0.25)';
                this.formulaBadge.textContent = 'Physical Variable';
            }
        }

        if (this.conceptualIntroCard) {
            this.conceptualIntroCard.style.display = 'flex';
            
            let valRow = '';
            if (symbolInfo.type === 'constant' && symbolInfo.value) {
                valRow = `
                    <div style="margin-top: 8px; padding: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 6px; font-family: 'Fira Code', monospace; font-size: 0.88rem;">
                        <span style="color: var(--text-muted, #94a3b8);">Numerical Value:</span>
                        <strong style="color: #fbbf24; margin-left: 6px;">${symbolInfo.value}</strong> 
                        <span style="color: #a8a29e; margin-left: 6px;">${symbolInfo.unit || ''}</span>
                    </div>
                `;
            } else if (symbolInfo.unit && symbolInfo.unit !== 'dimensionless') {
                valRow = `
                    <div style="margin-top: 8px; padding: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 6px; font-family: 'Fira Code', monospace; font-size: 0.88rem;">
                        <span style="color: var(--text-muted, #94a3b8);">Standard SI Unit:</span>
                        <strong style="color: var(--accent-default, #64ffda); margin-left: 6px;">${symbolInfo.unit}</strong>
                    </div>
                `;
            }

            this.conceptualIntroCard.innerHTML = `
                <h4 style="font-size: 0.8rem; text-transform: uppercase; color: var(--accent-default, #64ffda); margin: 0; letter-spacing: 0.1em; display: flex; align-items: center; gap: 6px; font-family: 'Space Grotesk', sans-serif;">
                    ✦ Symbol Definition
                </h4>
                <div class="conceptual-definition" style="font-size: 1.05rem; line-height: 1.5; color: #f8fafc; font-weight: 500; font-family: 'Space Grotesk', sans-serif;">
                    ${this.wrapTextMathDelimiters(symbolInfo.description)}
                </div>
                ${valRow}
            `;
        }

        this.renderSymbolContextEquations(symbol, symbolInfo);
        this.renderBreadcrumbs();
        this.triggerTypeset([this.formulaTitle, this.conceptualIntroCard]);
    },

    renderSymbolContextEquations(symbol, symbolInfo) {
        this.symbolsList.innerHTML = '';
        
        let equations = symbolInfo.featuredEquations || [];
        
        if (equations.length === 0) {
            this.symbolsList.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem; font-style: italic; padding: 10px;">Select another equation in the editor to see it breakdown into its components.</div>';
            return;
        }

        const header = document.createElement('div');
        header.style.fontSize = '0.85rem';
        header.style.textTransform = 'uppercase';
        header.style.letterSpacing = '0.05em';
        header.style.color = 'var(--text-muted, #94a3b8)';
        header.style.marginBottom = '12px';
        header.style.fontFamily = "'Space Grotesk', sans-serif";
        header.textContent = `Featured Equations with ${symbol}`;
        this.symbolsList.appendChild(header);

        equations.forEach(eq => {
            const row = document.createElement('div');
            row.className = 'symbol-row';
            row.style.cursor = 'pointer';
            row.style.transition = 'all 0.2s';
            row.style.border = '1px solid rgba(255, 255, 255, 0.04)';
            
            row.addEventListener('mouseover', () => {
                row.style.background = 'rgba(100, 255, 218, 0.03)';
                row.style.borderColor = 'rgba(100, 255, 218, 0.2)';
            });
            row.addEventListener('mouseout', () => {
                row.style.background = '';
                row.style.borderColor = 'rgba(255, 255, 255, 0.04)';
            });
            
            row.addEventListener('click', () => {
                this.navigationStack = [];
                this.latexInput.value = eq.latex;
                this.handleInputChange();
            });

            row.innerHTML = `
                <div class="symbol-badge" style="background: rgba(100, 255, 218, 0.05); border-color: rgba(100, 255, 218, 0.15); color: var(--accent-default, #64ffda); font-size: 0.8rem; padding: 4px 8px; border-radius: 4px; font-family: 'Space Grotesk', sans-serif;">EQ</div>
                <div class="symbol-content-wrapper" style="flex: 1; display: flex; flex-direction: column; gap: 4px;">
                    <strong style="color: #ffffff; font-size: 0.92rem;">${eq.name}</strong>
                    <div style="font-family: 'Fira Code', monospace; font-size: 0.82rem; color: var(--text-muted, #94a3b8); margin-top: 2px;">$${eq.latex}$</div>
                </div>
            `;
            this.symbolsList.appendChild(row);
        });

        this.triggerTypeset([this.symbolsList]);
    },

    getCustomizationScopeKey(symbol) {
        const eqKey = (this.currentId || (this.currentLatex || '').replace(/\s+/g, '') || 'custom').slice(0, 80);
        return `${eqKey}::${symbol}`;
    },

    loadUserCustomizations() {
        this.userCustomizations = {};
        try {
            const legacyKeysToPurge = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (!key) continue;
                // Purge legacy unscoped global keys (e.g. physics_explainer_custom_T) that polluted all formulas
                if (key.startsWith('physics_explainer_custom_')) {
                    legacyKeysToPurge.push(key);
                } else if (key.startsWith('physics_explainer_scoped_')) {
                    const scopeKey = key.replace('physics_explainer_scoped_', '');
                    const value = JSON.parse(localStorage.getItem(key));
                    if (value) {
                        this.userCustomizations[scopeKey] = value;
                    }
                }
            }
            legacyKeysToPurge.forEach(k => localStorage.removeItem(k));
        } catch (err) {
            console.warn('Could not load user customizations:', err);
        }
    },

    cacheElements() {
        this.latexInput = document.getElementById('latex-input');
        this.clearBtn = document.getElementById('clear-input-btn');
        this.copyBtn = document.getElementById('copy-input-btn');
        this.mathRenderTarget = document.getElementById('math-render-target');
        this.compilerStatus = document.getElementById('compiler-status');
        
        this.formulaTitle = document.getElementById('formula-title');
        this.formulaBadge = document.getElementById('formula-badge');
        this.conceptualIntroCard = document.getElementById('conceptual-intro-card');
        
        this.aiScenariosSection = document.getElementById('ai-scenarios-section');
        this.aiScenariosList = document.getElementById('ai-scenarios-list');
        this.aiSimulationCard = document.getElementById('ai-simulation-card');
        this.sandboxCanvas = document.getElementById('sandbox-canvas');
        this.sandboxSliders = document.getElementById('sandbox-sliders');
        this.sonifyToggleBtn = document.getElementById('sonify-toggle-btn');
        
        this.officialBreakdown = document.getElementById('official-breakdown');
        this.symbolsBreakdown = document.getElementById('symbols-breakdown');
        this.symbolsList = document.getElementById('symbols-list');
        this.operatorsSection = document.getElementById('operators-section');
        this.operatorsList = document.getElementById('operators-list');
        this.modifiersSection = document.getElementById('modifiers-section');
        this.modifiersList = document.getElementById('modifiers-list');
        this.topologicalBridges = document.getElementById('topological-bridges');
        this.bridgesContainer = document.getElementById('bridges-container');
        this.explainerPlaceholder = document.getElementById('explainer-placeholder');
        this.solverRedirectContainer = document.getElementById('solver-redirect-container');
        this.solverRedirectLink = document.getElementById('solver-redirect-link');
        this.activeDomainSelect = document.getElementById('active-domain-select');
        this.autocompleteDropdown = document.getElementById('latex-autocomplete-dropdown');
        this.explainerNavTabs = document.getElementById('explainer-nav-tabs');
        this.tabButtons = document.querySelectorAll('.explainer-tab-btn');
        this.tabPanes = document.querySelectorAll('.explainer-tab-pane');

        this.derivationAccordionSection = document.getElementById('derivation-accordion-section');
        this.derivationStepsList = document.getElementById('derivation-steps-list');
        this.derivationStepsCount = document.getElementById('derivation-steps-count');
        this.btnToggleAllDerivationSteps = document.getElementById('btn-toggle-all-derivation-steps');

        this.mathPreviewCard = document.getElementById('math-preview-card');
        this.launchpadInput = document.getElementById('launchpad-latex-input');
        this.launchpadAutocomplete = document.getElementById('launchpad-autocomplete-dropdown');
        this.launchpadCompileBtn = document.getElementById('launchpad-compile-btn');
        this.launchpadExampleCards = document.querySelectorAll('.launchpad-example-card');
        this.launchpadLiveMath = document.getElementById('launchpad-live-math');
        this.launchpadLiveTitle = document.getElementById('launchpad-live-title');
        this.launchpadFilterInput = document.getElementById('launchpad-filter-input');
        this.launchpadMatchCounter = document.getElementById('launchpad-match-counter');
        this.launchpadPreviewTex = 'i\\hbar \\frac{\\partial \\Psi}{\\partial t} = \\hat{H}\\Psi';
    },

    submitLaunchpadInput() {
        if (!this.launchpadInput) return;
        const val = this.launchpadInput.value.trim() || this.launchpadPreviewTex || '';
        if (!val) {
            this.launchpadInput.focus();
            return;
        }
        if (this.launchpadAutocomplete) this.launchpadAutocomplete.style.display = 'none';
        if (this.latexInput) {
            this.latexInput.value = val;
        }
        this.updateUrlParams(val, null);
        this.handleInputChange();
    },

    updateLaunchpadLivePreview(rawLatex, titleHint = '') {
        if (!this.launchpadLiveMath) return;
        const tex = String(rawLatex || '').trim();
        if (!tex) return;

        // Avoid compiling plain-English multi-word search queries (e.g. "blackbody radiation") as raw math
        const looksLikePlainQuery = /^[a-zA-Z][a-zA-Z0-9\s\-']+$/.test(tex) && tex.includes(' ') && !/[=\\^_+\-*/<>()]/.test(tex.replace(/-/g, ''));
        if (looksLikePlainQuery) {
            return;
        }

        this.launchpadPreviewTex = tex;
        if (this.launchpadLiveTitle && titleHint) {
            this.launchpadLiveTitle.textContent = titleHint;
        }

        if (this._lastRenderedLaunchpadTex !== tex) {
            this._lastRenderedLaunchpadTex = tex;
            this.launchpadLiveMath.innerHTML = '\\[ ' + this.escapeMathForHtml(tex) + ' \\]';
            this.triggerTypeset([this.launchpadLiveMath]);
        }
    },

    bindEvents() {
        // Tab switching
        if (this.tabButtons) {
            this.tabButtons.forEach(btn => {
                btn.addEventListener('click', () => {
                    const targetId = btn.getAttribute('data-target');
                    this.switchTab(targetId);
                });
            });
        }

        if (this.activeDomainSelect) {
            this.activeDomainSelect.addEventListener('change', (e) => {
                this.activeDomain = e.target.value;
                this.userSelectedDomain = Boolean(e.target.value);
                if (this.latexInput && this.latexInput.value.trim()) {
                    this.renderElementsBreakdown(this.latexInput.value.trim(), this.officialVariables || {});
                }
            });
        }

        // Close autocomplete when clicking outside
        document.addEventListener('click', (e) => {
            if (this.autocompleteDropdown && this.latexInput && !this.latexInput.contains(e.target) && !this.autocompleteDropdown.contains(e.target)) {
                this.autocompleteDropdown.style.display = 'none';
            }
            if (this.launchpadAutocomplete && this.launchpadInput && !this.launchpadInput.contains(e.target) && !this.launchpadAutocomplete.contains(e.target)) {
                this.launchpadAutocomplete.style.display = 'none';
            }
        });

        // Launchpad Quick-Load Example Cards + Hover Preview into Top Observatory
        if (this.launchpadExampleCards) {
            this.launchpadExampleCards.forEach(card => {
                card.addEventListener('click', () => {
                    const id = card.getAttribute('data-formula-id');
                    if (id) {
                        this.loadFormulaById(id, { switchToNarrative: true });
                    }
                });
                const previewCardInStage = () => {
                    if (this.launchpadInput && this.launchpadInput.value.trim()) return;
                    const pTex = card.getAttribute('data-preview-tex');
                    const pTitle = card.getAttribute('data-preview-title') || '';
                    if (pTex) {
                        this.updateLaunchpadLivePreview(pTex, pTitle);
                    }
                };
                card.addEventListener('mouseenter', previewCardInStage);
                card.addEventListener('focus', previewCardInStage);
            });
        }

        // Launchpad Search & Live Compile Input
        if (this.launchpadInput) {
            this.launchpadInput.addEventListener('input', () => {
                const immediateVal = this.launchpadInput.value.trim();
                if (immediateVal) {
                    this.updateLaunchpadLivePreview(immediateVal, 'Custom Expression Preview');
                } else {
                    this.updateLaunchpadLivePreview(
                        'i\\hbar \\frac{\\partial \\Psi}{\\partial t} = \\hat{H}\\Psi',
                        'Schrödinger Time-Evolution Axiom'
                    );
                }

                clearTimeout(this.launchpadDebounceTimer);
                this.launchpadDebounceTimer = setTimeout(() => {
                    const q = this.launchpadInput.value.trim();
                    if (q) {
                        this.fetchAutocompleteSuggestions(q, this.launchpadAutocomplete);
                    } else if (this.launchpadAutocomplete) {
                        this.launchpadAutocomplete.style.display = 'none';
                    }
                }, 250);
            });

            this.launchpadInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.submitLaunchpadInput();
                }
            });
        }

        if (this.launchpadCompileBtn) {
            this.launchpadCompileBtn.addEventListener('click', () => {
                this.submitLaunchpadInput();
            });
        }

        // Quick-Insert Physics Symbol Rail
        if (typeof document !== 'undefined' && document.querySelectorAll) {
            const insertBtns = Array.from(document.querySelectorAll('.ee-token-insert-btn[data-insert-tex]') || []);
            insertBtns.forEach((btn) => {
                btn.addEventListener('click', () => {
                    if (!this.launchpadInput) return;
                    const snippet = btn.getAttribute('data-insert-tex') || '';
                    const el = this.launchpadInput;
                    const start = typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
                    const end = typeof el.selectionEnd === 'number' ? el.selectionEnd : el.value.length;
                    el.value = el.value.slice(0, start) + snippet + el.value.slice(end);
                    const caret = start + snippet.length;
                    el.focus();
                    if (typeof el.setSelectionRange === 'function') {
                        el.setSelectionRange(caret, caret);
                    }
                    this.updateLaunchpadLivePreview(el.value.trim(), 'Custom Expression Preview');
                });
            });

            // Independent 01–04 Equation Accordions + Filter Auto-Expand/Restore
            const accSections = Array.from(document.querySelectorAll('.ee-accordion-section') || []);
            const setAccOpen = (sec, open) => {
                sec.classList.toggle('is-open', open);
                const trig = sec.querySelector('.ee-accordion-trigger');
                if (trig) trig.setAttribute('aria-expanded', open ? 'true' : 'false');
                const inner = sec.querySelector('.ee-accordion-inner');
                if (inner) {
                    if (open) inner.removeAttribute('inert');
                    else inner.setAttribute('inert', '');
                }
            };

            accSections.forEach((sec) => {
                sec.dataset.userOpen = sec.classList.contains('is-open') ? '1' : '0';
                const trig = sec.querySelector('.ee-accordion-trigger');
                if (trig) {
                    trig.addEventListener('click', () => {
                        const nextOpen = !sec.classList.contains('is-open');
                        sec.dataset.userOpen = nextOpen ? '1' : '0';
                        setAccOpen(sec, nextOpen);
                    });
                }
            });

            if (this.launchpadFilterInput) {
                const allEqRows = Array.from(document.querySelectorAll('.ee-eq-row') || []);
                const applyEqFilter = () => {
                    const q = this.launchpadFilterInput.value.trim().toLowerCase();
                    let hits = 0;
                    accSections.forEach((sec) => {
                        let secHits = 0;
                        Array.from(sec.querySelectorAll('.ee-eq-row') || []).forEach((row) => {
                            const hay = row.getAttribute('data-search-text') || '';
                            const match = !q || hay.includes(q);
                            row.style.display = match ? '' : 'none';
                            if (match) {
                                secHits++;
                                hits++;
                            }
                        });
                        sec.style.display = secHits > 0 ? '' : 'none';
                        setAccOpen(sec, q ? secHits > 0 : sec.dataset.userOpen === '1');
                    });
                    if (this.launchpadMatchCounter) {
                        this.launchpadMatchCounter.textContent = q ? `${hits} / ${allEqRows.length}` : '';
                    }
                };
                this.launchpadFilterInput.addEventListener('input', applyEqFilter);
                this.launchpadFilterInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && this.launchpadFilterInput.value) {
                        this.launchpadFilterInput.value = '';
                        applyEqFilter();
                    }
                });
            }

            // Initialize Section 05 companion hover-to-ignite plates
            this._lastRenderedLaunchpadTex = 'i\\hbar \\frac{\\partial \\Psi}{\\partial t} = \\hat{H}\\Psi';
            this.initLaunchpadLabPlates();
        }

        // Handle browser back/forward buttons natively
        window.addEventListener('popstate', () => {
            const urlParams = new URLSearchParams(window.location.search);
            const id = urlParams.get('id');
            const latex = urlParams.get('latex');
            
            this.navigationStack = []; // Reset stack on external history change
            
            if (id) {
                fetch(`/physics/api/explain?latex=` + encodeURIComponent(latex || '') + `&id=${encodeURIComponent(id)}`)
                    .then(res => {
                        if (!res.ok) throw new Error(`HTTP ${res.status}`);
                        return res.json();
                    })
                    .then(data => {
                        if (data.success && data.formula) {
                            this.currentId = data.formula.id;
                            this.currentLatex = data.formula.latex_source || this.getCleanLatexFromEq(data.formula.equation);
                            this.latexInput.value = this.currentLatex;
                            this.compileMathJax(this.currentLatex);
                            this.renderFormula(data.formula, []);
                            this.fetchSubtopicsForFormula(data.formula.id).then(subtopics => {
                                if (this.currentId === data.formula.id) {
                                    this.currentSubtopics = subtopics;
                                    this.renderBridges(subtopics);
                                }
                            });
                        }
                    })
                    .catch(err => console.warn('History navigation formula fetch failed:', err));
            } else if (latex) {
                this.latexInput.value = latex;
                this.compileMathJax(latex);
                if (this.isSingleSymbol(latex)) {
                    this.renderSymbolExplanation(latex);
                } else {
                    this.lookupFormulaByLatex(latex);
                }
            } else {
                this.resetExplanation();
            }
        });

        // Debounced input compiling and autocomplete
        this.latexInput.addEventListener('input', () => {
            this.setCompilerStatus('Compiling...', '#fbbf24');
            clearTimeout(this.debounceTimer);
            this.debounceTimer = setTimeout(() => {
                this.handleInputChange();
                if (this.latexInput && this.latexInput.value.trim()) {
                    this.fetchAutocompleteSuggestions(this.latexInput.value.trim());
                } else if (this.autocompleteDropdown) {
                    this.autocompleteDropdown.style.display = 'none';
                }
            }, 300);
        });

        // Clear button
        this.clearBtn.addEventListener('click', () => {
            this.latexInput.value = '';
            if (this.autocompleteDropdown) this.autocompleteDropdown.style.display = 'none';
            this.handleInputChange();
            this.latexInput.focus();
        });

        // Copy button to copy LaTeX input to clipboard
        if (this.copyBtn) {
            this.copyBtn.addEventListener('click', () => {
                const latex = this.latexInput.value;
                if (!latex) return;
                
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(latex).then(() => {
                        this.copyBtn.textContent = 'Copied!';
                        this.copyBtn.style.color = 'var(--accent-default, #64ffda)';
                        setTimeout(() => {
                            this.copyBtn.textContent = 'Copy';
                            this.copyBtn.style.color = '#eab308';
                        }, 1500);
                    });
                } else {
                    // Fallback
                    this.latexInput.select();
                    document.execCommand('copy');
                    this.copyBtn.textContent = 'Copied!';
                    this.copyBtn.style.color = 'var(--accent-default, #64ffda)';
                    setTimeout(() => {
                        this.copyBtn.textContent = 'Copy';
                        this.copyBtn.style.color = '#eab308';
                    }, 1500);
                }
            });
        }

        // Sonification toggle
        if (this.sonifyToggleBtn) {
            this.sonifyToggleBtn.addEventListener('click', () => {
                this.toggleSonification();
            });
        }

        // Initialize Curator Drawer
        this.initCuratorDrawer();
    },

    switchTab(targetId) {
        if (!this.tabButtons || !this.tabPanes) return;

        // Update button states
        this.tabButtons.forEach(btn => {
            if (btn.getAttribute('data-target') === targetId) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // Update stage visibility
        this.tabPanes.forEach(pane => {
            if (pane.id === targetId) {
                if (pane.classList.contains('explainer-grid')) {
                    pane.style.display = 'grid';
                } else {
                    pane.style.display = 'flex';
                }
            } else {
                pane.style.display = 'none';
            }
        });

        // If switching to Lineage graph stage, trigger reset/fit on full-width canvas
        if (targetId === 'stage-lineage' && this.lineageGraph) {
            requestAnimationFrame(() => {
                if (this.currentFormula && this.currentFormula.id) {
                    this.lineageGraph.loadFormula(this.currentFormula.id);
                } else if (this.lineageGraph.resetView) {
                    this.lineageGraph.resetView();
                }
            });
        }

        // Typeset any unrendered math on the activated stage without clearing existing MathItem sources
        const activePane = document.getElementById(targetId);
        if (activePane && window.MathJax && window.MathJax.typesetPromise) {
            window.MathJax.typesetPromise([activePane])
                .then(() => this.stampMathJaxSources())
                .catch(err => console.warn('MathJax stage typeset failed:', err));
        }
    },

    loadInitialState() {
        if (window.INITIAL_FORMULA) {
            // Server pre-loaded from formula ID or initial lookup
            const formula = window.INITIAL_FORMULA;
            this.currentId = formula.id;
            this.currentLatex = formula.latex_source || this.getCleanLatexFromEq(formula.equation);
            this.latexInput.value = this.currentLatex;
            
            this.compileMathJax(this.currentLatex);
            this.renderFormula(formula, window.INITIAL_SUBTOPICS || []);
        } else if (window.INITIAL_LATEX) {
            // Just raw LaTeX passed
            let rawLatex = (window.INITIAL_LATEX || '').trim().replace(/^['"\s]+|['"\s]+$/g, '');
            const quotePos = rawLatex.indexOf("'");
            if (quotePos > 0 && /'\s*(?:\\text|\\mathrm|\\mathbf|[a-zA-Z]{2,})/.test(rawLatex.slice(quotePos))) {
                rawLatex = rawLatex.substring(0, quotePos).trim();
            }
            this.latexInput.value = rawLatex;
            this.handleInputChange(true);
        } else {
            // Set defaults or display placeholder
            this.resetExplanation();
        }
    },

    getCleanLatexFromEq(eqStr) {
        if (!eqStr) return '';
        if (eqStr.includes('data-tex=')) {
            const match = eqStr.match(/data-tex="([^"]+)"/);
            if (match) return this.decodeHtmlEntities(match[1]).replace(/\\par\b/g, ' ');
        }
        if (eqStr.trim().startsWith('<svg') || eqStr.trim().startsWith('<div') || eqStr.trim().startsWith('<g')) {
            return '';
        }
        return eqStr.replace(/^\\\[/, '').replace(/\\\]$/, '').trim().replace(/\\par\b/g, ' ');
    },

    decodeHtmlEntities(str) {
        const txt = document.createElement("textarea");
        txt.innerHTML = str;
        return txt.value;
    },

    escapeMathForHtml(str) {
        if (typeof str !== 'string' || !str) return '';
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    },

    handleInputChange(preserveAmbientContext = false) {
        let latex = (this.latexInput ? this.latexInput.value : '').trim().replace(/^['"\s]+|['"\s]+$/g, '');
        const quotePos = latex.indexOf("'");
        if (quotePos > 0 && /'\s*(?:\\text|\\mathrm|\\mathbf|[a-zA-Z]{2,})/.test(latex.slice(quotePos))) {
            latex = latex.substring(0, quotePos).trim();
            if (this.latexInput) this.latexInput.value = latex;
        }
        this.currentLatex = latex;
        this.currentId = null; // Typing custom formula clears registered ID
        this.formulaDomain = '';
        this.isUmbrellaCategory = false;
        if (!preserveAmbientContext) {
            this.proseVariableHints = {};
            this.hasAmbientDomain = false;
        }
        if (!this.userSelectedDomain && !this.hasAmbientDomain) {
            this.activeDomain = '';
            if (this.activeDomainSelect) this.activeDomainSelect.value = '';
        }

        if (latex === '') {
            this.mathRenderTarget.innerHTML = '<span style="font-family: \'Space Grotesk\', sans-serif; font-size: 1.1rem; opacity: 0.5;">Enter an equation to compile...</span>';
            this.setCompilerStatus('Ready', '#10b981');
            this.resetExplanation();
            return;
        }

        // 1. Compile MathJax preview
        this.compileMathJax(latex);

        // 2. Immediately render local component breakdown (0ms instant UI feedback)
        this.renderElementsBreakdown(latex, this.officialVariables || {});

        // 3. Route single symbols directly
        if (this.isSingleSymbol(latex)) {
            this.renderSymbolExplanation(latex);
            return;
        }

        // 4. Perform database lookup
        this.lookupFormulaByLatex(latex);
    },

    async fetchAutocompleteSuggestions(query, targetDropdown = null) {
        const dropdown = targetDropdown || this.autocompleteDropdown;
        if (!dropdown) return;
        const clean = (query || '').trim();
        if (clean.length < 2) {
            dropdown.style.display = 'none';
            return;
        }

        try {
            // Query dedicated formula search mode so subtopics never starve equation autocomplete
            let res = await fetch(`/physics/api/search?q=${encodeURIComponent(clean)}&limit=8&type=formula`);
            let data = await res.json();
            let items = (data.results || []).filter(r => r.type === 'formula' && r.id && r.equation);

            // Only invoke semantic fallback when lexical/equation search returned 0 formula matches
            if (items.length === 0 && clean.length >= 3) {
                const semRes = await fetch(`/physics/api/semantic-search?q=${encodeURIComponent(clean)}&limit=5`);
                if (semRes.ok) {
                    const semData = await semRes.json();
                    if (semData.results && semData.results.length > 0) {
                        const existingIds = new Set(items.map(i => i.id));
                        for (const sr of semData.results) {
                            if (sr.id && sr.equation && !existingIds.has(sr.id)) {
                                items.push({
                                    type: 'formula',
                                    id: sr.id,
                                    title: sr.title,
                                    equation: sr.equation,
                                    confidence: sr.confidence
                                });
                            }
                        }
                    }
                }
            }

            if (items.length === 0) {
                dropdown.style.display = 'none';
                return;
            }

            const escHtml = (s) => String(s ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');

            dropdown.innerHTML = items.map(item => `
                <div class="latex-suggestion-item" data-id="${encodeURIComponent(item.id || '')}" data-eq="${encodeURIComponent(item.equation || '')}" style="padding: 10px 14px; border-bottom: 1px solid rgba(255,255,255,0.06); cursor: pointer; transition: background 0.15s; display: flex; flex-direction: column; gap: 4px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span style="font-family: 'Space Grotesk', sans-serif; font-size: 0.85rem; font-weight: 600; color: #ffffff;">${escHtml(item.title)}</span>
                        ${item.confidence ? `<span style="font-size: 0.7rem; color: #10b981; background: rgba(16, 185, 129, 0.15); padding: 1px 6px; border-radius: 4px;">✨ ${escHtml(item.confidence)} Match</span>` : ''}
                    </div>
                    <div style="font-family: 'Fira Code', monospace; font-size: 0.8rem; color: #64ffda; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        \\(${escHtml(item.equation)}\\)
                    </div>
                </div>
            `).join('');

            dropdown.querySelectorAll('.latex-suggestion-item').forEach(el => {
                el.addEventListener('mouseenter', () => el.style.background = 'rgba(100, 255, 218, 0.12)');
                el.addEventListener('mouseleave', () => el.style.background = 'transparent');
                el.addEventListener('click', () => {
                    const id = decodeURIComponent(el.getAttribute('data-id') || '');
                    const eq = decodeURIComponent(el.getAttribute('data-eq'));
                    dropdown.style.display = 'none';
                    if (id) {
                        this.loadFormulaById(id, { switchToNarrative: true });
                    } else {
                        if (this.latexInput) this.latexInput.value = eq;
                        this.handleInputChange();
                    }
                });
            });

            dropdown.style.display = 'block';

            if (window.MathJax && window.MathJax.typesetPromise) {
                window.MathJax.typesetPromise([dropdown]).catch(e => {});
            }
        } catch (e) {
            console.warn('Autocomplete fetch failed:', e);
        }
    },

    compileMathJax(latex) {
        if (typeof latex !== 'string' || !latex) return;
        
        let cleanedLatex = latex.replace(/\\par\b/g, ' ').trim();
        
        const safeBareTexCmds = new Set([
            'delta', 'alpha', 'beta', 'gamma', 'epsilon', 'zeta', 'eta', 'theta', 'iota', 'kappa',
            'lambda', 'mu', 'nu', 'xi', 'rho', 'sigma', 'tau', 'upsilon', 'phi', 'chi', 'psi', 'omega',
            'Gamma', 'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Upsilon', 'Phi', 'Psi', 'Omega',
            'partial', 'infty', 'approx', 'equiv', 'simeq', 'propto', 'nabla', 'cdot', 'times',
            'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'sinh', 'cosh', 'tanh', 'log', 'exp', 'lim', 'max', 'min',
            'dim', 'det', 'ker', 'gcd', 'deg', 'arg', 'inf', 'sup', 'forall', 'exists', 'implies'
        ]);

        // 1. Protect existing backslashed LaTeX macros and environments
        const macroPlaceholders = [];
        let tempLatex = cleanedLatex.replace(/(?:\\(?:text|mathrm|mathbf|mathcal|mathbb|operatorname)\{(?:[^{}]|\{[^{}]*\})*\}|\\(?:begin|end)\{[a-zA-Z*]+\}|\\[a-zA-Z]+|\\[^a-zA-Z])/g, (match) => {
            macroPlaceholders.push(match);
            return `___TEXMACRO_${macroPlaceholders.length - 1}___`;
        });

        // 2. Wrap un-escaped multi-letter words (3+ chars) inside subscripts/superscripts directly in \text{}
        tempLatex = tempLatex.replace(/([_^]\{)\s*([a-zA-Z]{3,})\s*(\})/g, (m, open, word, close) => {
            macroPlaceholders.push(`\\text{${word}}`);
            return `${open}___TEXMACRO_${macroPlaceholders.length - 1}___${close}`;
        });

        // 3. Wrap remaining un-escaped 3+ letter words in \text{} unless safe parameterless TeX commands
        tempLatex = tempLatex.replace(/\b([a-zA-Z]{3,})\b/g, (match) => {
            if (safeBareTexCmds.has(match)) {
                return `\\${match}`;
            }
            return `\\text{${match}}`;
        });

        // 4. Restore backslashed LaTeX macros
        for (let i = 0; i < macroPlaceholders.length; i++) {
            tempLatex = tempLatex.replace(`___TEXMACRO_${i}___`, () => macroPlaceholders[i]);
        }

        let formattedLatex = tempLatex;

        // Enforce equation delimiters
        let mathMarkup = formattedLatex;
        if (!formattedLatex.startsWith('\\[') && !formattedLatex.startsWith('\\(') && !formattedLatex.startsWith('$$') && !formattedLatex.startsWith('$')) {
            mathMarkup = '\\[ ' + formattedLatex + ' \\]';
        }

        this.mathRenderTarget.textContent = mathMarkup;

        const runCompile = (retryCount = 0) => {
            if (window.MathJax && window.MathJax.typesetPromise) {
                if (window.MathJax.typesetClear) {
                    try {
                        window.MathJax.typesetClear([this.mathRenderTarget]);
                    } catch (e) {}
                }
                window.MathJax.typesetPromise([this.mathRenderTarget])
                    .then(() => {
                        this.setCompilerStatus('Ready', '#10b981');
                    })
                    .catch((err) => {
                        console.error('MathJax Compilation Error:', err);
                        this.setCompilerStatus('Syntax Error', '#ef4444');
                    });
            } else if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
                this.setCompilerStatus('Loading Engine...', '#f59e0b');
                window.MathJax.startup.promise.then(() => {
                    if (window.MathJax.typesetClear) {
                        try {
                            window.MathJax.typesetClear([this.mathRenderTarget]);
                        } catch (e) {}
                    }
                    window.MathJax.typesetPromise([this.mathRenderTarget])
                        .then(() => {
                            this.setCompilerStatus('Ready', '#10b981');
                        })
                        .catch((err) => {
                            console.error('MathJax Compilation Error (deferred):', err);
                            this.setCompilerStatus('Syntax Error', '#ef4444');
                        });
                });
            } else if (retryCount < 30) {
                this.setCompilerStatus('Loading Engine...', '#f59e0b');
                setTimeout(() => runCompile(retryCount + 1), 100);
            } else {
                this.setCompilerStatus('Renderer Offline', '#f59e0b');
            }
        };

        runCompile();
    },

    stampMathJaxSources() {
        if (window.MathJax && window.MathJax.startup && window.MathJax.startup.document && window.MathJax.startup.document.math) {
            try {
                for (const mathItem of window.MathJax.startup.document.math) {
                    if (mathItem && mathItem.typesetRoot && mathItem.math && !mathItem.typesetRoot.getAttribute('data-latex')) {
                        mathItem.typesetRoot.setAttribute('data-latex', mathItem.math);
                    }
                }
            } catch (e) {}
        }
    },

    triggerTypeset(elements) {
        if (!elements || elements.length === 0) return;

        const runTypeset = (retryCount = 0) => {
            if (window.MathJax && window.MathJax.typesetPromise) {
                this.stampMathJaxSources();
                window.MathJax.typesetPromise(elements)
                    .then(() => this.stampMathJaxSources())
                    .catch(err => console.warn('MathJax typesetting failed:', err));
            } else if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
                window.MathJax.startup.promise.then(() => {
                    this.stampMathJaxSources();
                    window.MathJax.typesetPromise(elements)
                        .then(() => this.stampMathJaxSources())
                        .catch(err => console.warn('MathJax typesetting failed (deferred):', err));
                });
            } else if (retryCount < 30) {
                setTimeout(() => runTypeset(retryCount + 1), 100);
            }
        };

        runTypeset();
    },

    setCompilerStatus(text, color) {
        if (!this.compilerStatus) return;
        this.compilerStatus.textContent = text;
        this.compilerStatus.style.color = color;
        const dot = this.compilerStatus.querySelector('span') || document.createElement('span');
        dot.style.background = color;
        // Only show if actively compiling or erroring; hide on Ready
        if (text === 'Compiling...' || text.includes('Error')) {
            this.compilerStatus.style.display = 'inline-flex';
            if (text === 'Compiling...') {
                dot.style.animation = 'pulse 1s infinite alternate';
            } else {
                dot.style.animation = '';
            }
        } else {
            this.compilerStatus.style.display = 'none';
        }
    },

    lookupFormulaByLatex(latex) {
        // Request database matching
        fetch(`/physics/api/explain?latex=` + encodeURIComponent(latex))
            .then(res => res.json())
            .then(data => {
                if (data.success && data.formula) {
                    // Match found! Load official sharded content
                    this.currentId = data.formula.id;
                    
                    // Render formula immediately
                    this.renderFormula(data.formula, []);

                    // Fetch referencing subtopics in background
                    this.fetchSubtopicsForFormula(data.formula.id).then(subtopics => {
                        if (this.currentId === data.formula.id) {
                            this.currentSubtopics = subtopics;
                            this.renderBridges(subtopics);
                        }
                    });
                } else {
                    // Unregistered equation: parse variables and constants locally
                    this.renderCustomExplanation(latex);
                }
            })
            .catch(err => {
                console.warn('API lookup failed, falling back to local analysis:', err);
                this.renderCustomExplanation(latex);
            });
    },

    fetchSubtopicsForFormula(id) {
        return fetch(`/physics/search-index`)
            .then(res => res.json())
            .then(index => {
                const results = [];
                const cleanId = id.replace(/-/g, ' ');
                for (const [slug, item] of Object.entries(index)) {
                    const isSubtopic = item.s && !item.s.startsWith('topics/');
                    if (isSubtopic && item.k) {
                        const hasFormula = item.k.some(kw => kw === cleanId || kw === id.toLowerCase() || kw.includes(cleanId));
                        if (hasFormula) {
                            results.push({
                                slug: slug,
                                title: item.t
                            });
                        }
                    }
                }
                return results;
            })
            .catch(err => {
                console.warn('Could not load referencing subtopics:', err);
                return [];
            });
    },

    loadFormulaById(id, options = {}) {
        if (!id) return;
        fetch(`/physics/api/explain?id=${encodeURIComponent(id)}`)
            .then(res => res.json())
            .then(data => {
                if (data.success && data.formula) {
                    // Clear any referrer subtopic variables when navigating to a new formula
                    if (typeof window !== 'undefined') {
                        window.SUBTOPIC_VARIABLES = {};
                        window.SUBTOPIC_SLUG = '';
                    }
                    this.currentId = data.formula.id;
                    this.currentLatex = data.formula.latex_source || this.getCleanLatexFromEq(data.formula.equation);
                    if (this.latexInput) {
                        this.latexInput.value = this.currentLatex;
                    }
                    this.compileMathJax(this.currentLatex);

                    if (options.switchToNarrative !== false) {
                        this.switchTab('stage-narrative');
                    }
                    
                    // Render formula immediately
                    this.renderFormula(data.formula, []);

                    if (options.scrollToTop !== false) {
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }

                    this.fetchSubtopicsForFormula(data.formula.id).then(subtopics => {
                        if (this.currentId === data.formula.id) {
                            this.currentSubtopics = subtopics;
                            this.renderBridges(subtopics);
                        }
                    });
                    
                    const url = new URL(window.location);
                    url.searchParams.set('id', data.formula.id);
                    url.searchParams.delete('latex');
                    window.history.pushState({}, '', url);
                }
            })
            .catch(err => console.warn('Could not load formula by id:', err));
    },

    renderFormula(formula, subtopics) {
        this.currentFormula = formula;
        if (formula && formula.id && !String(formula.id).startsWith('synthesized-')) {
            this.currentId = formula.id;
        }
        this.currentSubtopics = subtopics;

        const isSynthesized = formula.status === 'synthesized-ast'
            || formula.title === 'Custom Physical Relation'
            || formula.is_synthesized
            || !formula.id
            || String(formula.id).startsWith('synthesized-');

        const umbrellaCategories = new Set(['theoretical-physics', 'philosophy-of-physics', 'mathematical-methods']);
        this.isUmbrellaCategory = Boolean(!isSynthesized && formula.category && umbrellaCategories.has(formula.category));
        this.formulaDomain = (!isSynthesized && formula.category) ? this.mapCategoryToDomain(formula.category) : '';
        this.proseVariableHints = (!isSynthesized && typeof this.extractProseVariableHints === 'function')
            ? this.extractProseVariableHints(formula)
            : {};
        if (!this.userSelectedDomain) {
            this.activeDomain = '';
            if (this.activeDomainSelect) {
                const resolvedDom = (this.isUmbrellaCategory
                    ? (this.detectDomainFromLatex(this.currentLatex) || this.formulaDomain)
                    : (this.formulaDomain || this.detectDomainFromLatex(this.currentLatex))) || '';
                this.activeDomainSelect.value = resolvedDom;
            }
        }

        // Display status
        if (this.mathPreviewCard) this.mathPreviewCard.style.display = 'block';
        this.explainerPlaceholder.style.display = 'none';
        if (this.explainerNavTabs) {
            this.explainerNavTabs.style.display = isSynthesized ? 'none' : 'inline-flex';
        }
        
        // Ensure active stage is displayed (force narrative stage if synthesized has no lineage graph)
        let activeTab = document.querySelector('.explainer-tab-btn.active');
        let activeStageId = (!isSynthesized && activeTab) ? activeTab.getAttribute('data-target') : 'stage-narrative';
        this.switchTab(activeStageId);

        this.officialBreakdown.style.display = 'none'; // Keep legacy tiers container hidden, we map them below
        this.symbolsBreakdown.style.display = 'block';
        
        // Populate Title and Subtitle
        this.formulaTitle.textContent = formula.title;

        const descSubtitle = document.getElementById('formula-description-subtitle');
        if (descSubtitle) {
            const rawDesc = (formula.description || '').trim();
            const rawDef = (formula.conceptual_definition || '').trim();
            if (isSynthesized) {
                descSubtitle.style.display = 'block';
                descSubtitle.textContent = 'Unregistered expression · Live symbol & dimensional analysis';
            } else if (rawDesc && rawDesc !== rawDef) {
                descSubtitle.style.display = 'block';
                descSubtitle.innerHTML = this.wrapTextMathDelimiters(rawDesc);
                this.triggerTypeset([descSubtitle]);
            } else {
                descSubtitle.style.display = 'none';
                descSubtitle.innerHTML = '';
            }
        }

        // Update Curation Drawer button label contextually
        const btnCuratorLabel = document.getElementById('btn-curator-label');
        if (btnCuratorLabel) {
            btnCuratorLabel.textContent = isSynthesized ? 'Propose / Register Equation' : 'Curate / Suggest Fix';
        }

        const synthesis = this.synthesizeCustomOverview(this.currentLatex);

        // Populate Conceptual Definition / Google-style summary at the top
        if (this.conceptualIntroCard) {
            const definition = this.wrapTextMathDelimiters(formula.conceptual_definition || synthesis.intro);
            const summary = this.wrapTextMathDelimiters(formula.intuitive_summary || synthesis.summary);
            
            this.conceptualIntroCard.style.display = 'flex';
            this.conceptualIntroCard.innerHTML = `
                <h4 style="font-size: 0.8rem; text-transform: uppercase; color: var(--accent-default, #64ffda); margin: 0; letter-spacing: 0.1em; display: flex; align-items: center; gap: 6px; font-family: 'Space Grotesk', sans-serif;">
                    ✦ Explanation
                </h4>
                <div class="conceptual-definition" style="font-size: 1.05rem; line-height: 1.5; color: #f8fafc; font-weight: 500; font-family: 'Space Grotesk', sans-serif;">
                    ${definition}
                </div>
                <div class="intuitive-summary" style="font-size: 0.92rem; line-height: 1.5; color: var(--text-muted, #94a3b8); border-left: 2px solid var(--accent-default, #64ffda); padding-left: 12px; font-style: italic; margin-top: 4px;">
                    ${summary}
                </div>
            `;
            this.triggerTypeset([this.conceptualIntroCard]);
        }

        // Build and render scenarios
        let scenarios = formula.scenarios;
        if (!scenarios || scenarios.length === 0) {
            // Map legacy tiers to scenarios
            scenarios = [];
            if (formula.interpretation && formula.interpretation !== 'No interpretation provided.') {
                scenarios.push({
                    condition: 'Interpretation (Local Identity)',
                    implication: formula.interpretation
                });
            }
            if (formula.symmetry_origin && formula.symmetry_origin !== 'Symmetry derivations pending.') {
                scenarios.push({
                    condition: 'Symmetry & Coordinate Invariance',
                    implication: formula.symmetry_origin
                });
            }
            if (formula.limits_and_boundary && formula.limits_and_boundary !== 'Boundary analysis pending.') {
                scenarios.push({
                    condition: 'Limiting Cases & Boundaries',
                    implication: formula.limits_and_boundary
                });
            }

            // If still empty, use synthesis fallback
            if (scenarios.length === 0) {
                scenarios = synthesis.scenarios;
            }
        }
        this.renderAIScenariosSection(scenarios);

        // Render Knowledge Graph Ancestry card
        this.renderKnowledgeGraphCard(formula);

        // Render Step-by-Step Derivation Accordion
        this.renderDerivationAccordion(formula);

        // Render clean Equivalent Notations bar when consolidated notation_variants exist
        this.renderNotationVariants(formula);

        // Deconstruct EVERY element in the LaTeX string, merging database semantic definitions for left panel hover list
        this.renderElementsBreakdown(this.currentLatex, formula.semantic_variables || {});

        // Populate Topological Bridges
        this.renderBridges(subtopics);

        // Setup Dimensional Solver Link
        this.setupSolverLink(this.currentLatex);

        // Render Symbolic CAS & Asymptotic Limits Card
        this.renderCasLimitsCard(this.currentLatex, formula.semantic_variables || {});

        // Initialize sandbox simulator
        this.initSandbox(this.currentLatex, formula.semantic_variables || {});
    },

    renderCustomExplanation(latex) {
        this.currentFormula = null;
        this.currentSubtopics = [];
        this.formulaDomain = '';
        this.isUmbrellaCategory = false;
        this.proseVariableHints = {};

        // Show workbench & hide launchpad placeholder
        if (this.mathPreviewCard) this.mathPreviewCard.style.display = 'block';
        this.explainerPlaceholder.style.display = 'none';
        if (this.explainerNavTabs) this.explainerNavTabs.style.display = 'none';
        const chainEl = document.getElementById('hero-ancestry-chain');
        const downstreamBar = document.getElementById('hero-ancestry-downstream');
        const variantsBar = document.getElementById('ee-notation-variants-bar');
        if (chainEl) chainEl.style.display = 'none';
        if (downstreamBar) downstreamBar.style.display = 'none';
        if (variantsBar) {
            variantsBar.style.display = 'none';
            variantsBar.innerHTML = '';
        }
        this.switchTab('stage-narrative');
        this.officialBreakdown.style.display = 'none';
        this.symbolsBreakdown.style.display = 'block';
        this.topologicalBridges.style.display = 'none';

        // Deconstruct EVERY element in the custom LaTeX string first to populate activeBinder
        this.renderElementsBreakdown(latex, {});

        // Synthesize dynamic AI Overview
        const synthesis = this.synthesizeCustomOverview(latex);

        // Title
        this.formulaTitle.textContent = this.activeBinder ? this.activeBinder.name : (synthesis.title || 'Custom Physics Formula');
        const descSubtitle = document.getElementById('formula-description-subtitle');
        if (descSubtitle) descSubtitle.style.display = 'none';

        if (this.conceptualIntroCard) {
            this.conceptualIntroCard.style.display = 'flex';
            this.conceptualIntroCard.innerHTML = `
                <h4 style="font-size: 0.8rem; text-transform: uppercase; color: var(--accent-default, #64ffda); margin: 0; letter-spacing: 0.1em; display: flex; align-items: center; gap: 6px; font-family: 'Space Grotesk', sans-serif;">
                    ✦ Explanation
                </h4>
                <div class="conceptual-definition" style="font-size: 1.05rem; line-height: 1.5; color: #f8fafc; font-weight: 500; font-family: 'Space Grotesk', sans-serif;">
                    ${this.wrapTextMathDelimiters(synthesis.intro)}
                </div>
                <div class="intuitive-summary" style="font-size: 0.92rem; line-height: 1.5; color: var(--text-muted, #94a3b8); border-left: 2px solid var(--accent-default, #64ffda); padding-left: 12px; font-style: italic; margin-top: 4px;">
                    ${this.wrapTextMathDelimiters(synthesis.summary)}
                </div>
            `;
            this.triggerTypeset([this.conceptualIntroCard]);
        }

        // Render AI scenarios
        this.renderAIScenariosSection(synthesis.scenarios);

        // Setup Dimensional Solver Link
        this.setupSolverLink(latex);

        // Render Symbolic CAS & Asymptotic Limits Card
        this.renderCasLimitsCard(latex, {});

        // Initialize sandbox simulator
        this.initSandbox(latex, {});
    },

    renderNotationVariants(formula) {
        const bar = document.getElementById('ee-notation-variants-bar');
        if (!bar) return;

        const rawVariants = (formula && Array.isArray(formula.notation_variants)) ? formula.notation_variants : [];
        const primaryTex = (formula && (formula.latex_source || this.getCleanLatexFromEq(formula.equation))) || this.currentLatex || '';

        // Flatten multi-line \begin{cases}...\end{cases} and wide \quad gaps for compact single-line chip display
        const toCompactSingleLine = (s) => String(s || '')
            .replace(/^\\\[|\\\]$|^\\\(|\\\)$|^\$\$|\$\$$|^\$|\$$/g, '')
            .replace(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/g, (_, body) => body.replace(/\\\\/g, ', \\; '))
            .replace(/\\(?:qquad|quad)/g, '\\; ')
            .replace(/\s+/g, ' ')
            .trim();

        // Normalize a single algebraic expression side for UI structural-equivalence comparison:
        // collapses dummy index height (^i vs _i, ^{\mu\nu} vs _{\mu\nu}), particle index omission (_i),
        // implicit wavefunction arguments |\Psi(t)\rangle vs |\Psi\rangle, \frac{A}{B} vs (A/B), and L vs \mathcal{L}
        const normalizeExprAtom = (expr, hasFieldDerivs) => {
            let e = String(expr || '')
                .replace(/\\(?:left|right)(?![a-zA-Z])/g, '')
                .replace(/\\(?:mathrm|text)\{d\}/g, 'd')
                .replace(/\\(?:dfrac|tfrac)(?![a-zA-Z])/g, '\\frac');

            if (!hasFieldDerivs) {
                e = e.replace(/\\mathcal\{([LH])\}/g, '$1');
            }

            // Strip implicit time/position arguments on state vectors & wavefunctions: \Psi(t), \psi(\mathbf{x}, t)
            e = e.replace(/(\\(?:Psi|psi|Phi|phi))\s*\((?:t|x,\s*t|\\mathbf\{[rx]\},\s*t)\)/g, '$1');

            // Collapse contravariant vs covariant dummy tensor/coordinate indices (preserving numeric powers like c^4, x^2)
            e = e.replace(/\^\{([i-n]|(?:\s*\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa))+)\}/g, '_{$1}');
            e = e.replace(/\^([i-n])(?![a-zA-Z0-9])/g, '_$1');
            e = e.replace(/([_^])\{([a-zA-Z0-9])\}/g, '$1$2');

            // Collapse optional discrete particle index _i on generalized coordinates & momenta (q_i vs q, \dot{q}_i vs \dot{q})
            e = e.replace(/(\\(?:dot|ddot)\{[qp]\}|\b[qp])_i(?![a-zA-Z0-9])/g, '$1');

            // Canonicalize \frac{A}{B} and parenthesized (A/B) to A/B so (8\pi G/c^4) matches \frac{8\pi G}{c^4}
            let prev = '';
            while (e !== prev) {
                prev = e;
                e = e.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1/$2)');
            }
            e = e.replace(/\\(?:quad|qquad|,|;|:|!|\s)/g, '').replace(/\s+/g, '');
            // Strip redundant outer/simple fraction parentheses around A/B
            e = e.replace(/([()[\]])/g, '');
            return e;
        };

        // Split top-level subtraction A - B (ignoring '-' nested inside braces or parentheses)
        const splitTopLevelDiff = (side) => {
            let depth = 0;
            for (let i = 1; i < side.length; i++) {
                const ch = side[i];
                if (ch === '{' || ch === '(' || ch === '[') depth++;
                else if (ch === '}' || ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
                else if (ch === '-' && depth === 0) {
                    const left = side.slice(0, i);
                    const right = side.slice(i + 1);
                    if (left && right && !/[=^_*/+\-]$/.test(left)) {
                        return [left, right];
                    }
                }
            }
            return null;
        };

        // Build canonical signature(s) for a single equality (or comma-separated system of equalities)
        const buildClauseSignature = (clause, hasFieldDerivs) => {
            const parts = clause.split(/(?:\\equiv|=)/).map((p) => p.trim()).filter(Boolean);
            if (parts.length < 2) {
                return [normalizeExprAtom(clause, hasFieldDerivs)];
            }
            const sigs = new Set();
            // Register every pair in chained definitions (e.g. G_{\mu\nu} \equiv R_{\mu\nu} - ... = \frac{8\pi G}{c^4} T_{\mu\nu})
            for (let i = 0; i < parts.length; i++) {
                for (let j = i + 1; j < parts.length; j++) {
                    const a = normalizeExprAtom(parts[i], hasFieldDerivs);
                    const b = normalizeExprAtom(parts[j], hasFieldDerivs);
                    if ((b === '0' || a === '0')) {
                        const nonZero = (b === '0') ? a : b;
                        const diff = splitTopLevelDiff(nonZero);
                        if (diff) {
                            const sortedDiff = [diff[0], diff[1]].sort();
                            sigs.add(`ZERODIFF:${sortedDiff[0]}|${sortedDiff[1]}`);
                            continue;
                        }
                    }
                    const sortedSides = [a, b].sort();
                    sigs.add(`EQ:${sortedSides[0]}=${sortedSides[1]}`);
                }
            }
            return Array.from(sigs);
        };

        // Returns one or more structural equivalence keys for an equation (or coupled system)
        const structuralVariantSignatures = (raw) => {
            const single = toCompactSingleLine(raw);
            if (!single) return [];
            const hasFieldDerivs = /\\partial_\{?\\(?:mu|nu|alpha|beta)|\\nabla/.test(single);
            const clauses = single.split(',').map((c) => c.replace(/^\\;+|\\;+$/g, '').trim()).filter(Boolean);
            if (clauses.length <= 1) {
                return buildClauseSignature(single, hasFieldDerivs);
            }
            const perClause = clauses.map((c) => buildClauseSignature(c, hasFieldDerivs)[0] || '').sort();
            return [`SYS:${perClause.join('&&')}`];
        };

        const exactClickKey = (s) => toCompactSingleLine(s).replace(/\\(?:quad|qquad|,|;|:|!|\s)/g, '').replace(/\s+/g, '');

        const seenSignatures = new Set(structuralVariantSignatures(primaryTex));
        const distinctVariants = [];

        for (const item of rawVariants) {
            const rawTex = (typeof item === 'string' ? item : (item && item.latex ? item.latex : '')).trim();
            const label = (item && typeof item === 'object' && item.label) ? String(item.label).trim() : '';
            if (!rawTex) continue;
            const sigs = structuralVariantSignatures(rawTex);
            if (sigs.length === 0 || sigs.some((sig) => seenSignatures.has(sig))) continue;
            sigs.forEach((sig) => seenSignatures.add(sig));
            const singleLineTex = toCompactSingleLine(rawTex);
            const chipPreviewTex = singleLineTex.replace(/\\(?:d)?frac(?![a-zA-Z])/g, '\\tfrac');
            distinctVariants.push({
                latex: singleLineTex,
                previewLatex: chipPreviewTex,
                label,
            });
        }

        if (!primaryTex || distinctVariants.length === 0) {
            bar.style.display = 'none';
            bar.innerHTML = '';
            return;
        }

        const forms = [
            { latex: primaryTex, previewLatex: '', label: 'Canonical', isPrimary: true },
            ...distinctVariants.slice(0, 3),
        ];

        bar.innerHTML = '';
        const kicker = document.createElement('span');
        kicker.className = 'ee-variants-kicker';
        kicker.textContent = 'Forms:';
        bar.appendChild(kicker);

        const activeExact = exactClickKey(this.currentLatex || primaryTex);

        forms.forEach((form) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            const isCurr = exactClickKey(form.latex) === activeExact;
            btn.className = 'ee-variant-pill'
                + (form.isPrimary ? ' ee-variant-pill--primary' : '')
                + (isCurr ? ' is-active' : '');
            btn.title = form.isPrimary
                ? 'Restore canonical equation'
                : (form.label ? `${form.label} notation` : 'Equivalent notation');

            if (form.isPrimary) {
                btn.textContent = 'Canonical';
            } else {
                const mathSpan = document.createElement('span');
                mathSpan.className = 'ee-variant-math';
                mathSpan.textContent = `\\( ${form.previewLatex} \\)`;
                btn.appendChild(mathSpan);
            }

            btn.addEventListener('click', () => {
                Array.from(bar.querySelectorAll('.ee-variant-pill')).forEach((el) => el.classList.remove('is-active'));
                btn.classList.add('is-active');
                this.currentLatex = form.latex;
                if (this.latexInput) {
                    this.latexInput.value = form.latex;
                }
                this.compileMathJax(form.latex);
                this.renderElementsBreakdown(form.latex, (formula && formula.semantic_variables) || {});
                this.renderCasLimitsCard(form.latex, (formula && formula.semantic_variables) || {});
            });

            bar.appendChild(btn);
        });

        bar.style.display = 'flex';
        this.triggerTypeset([bar]);
    },

    renderElementsBreakdown(latex, officialVariables) {
        if (this.symbolsBreakdown) {
            this.symbolsBreakdown.style.display = 'block';
        }
        this.symbolsList.innerHTML = '';
        if (this.operatorsList) {
            this.operatorsList.innerHTML = '';
        }
        if (this.modifiersList) {
            this.modifiersList.innerHTML = '';
        }
        
        // Save officialVariables for redraw on domain change, normalizing keys and filtering out corrupted operator/delimiter tokens
        this.officialVariables = {};
        const structuralBlacklist = new Set([
            '\\rangle', '\\langle', '\\mid', '|', '(', ')', '[', ']', '{', '}', '+', '-', '=', '/', 
            '\\cdot', '\\times', '\\div', '\\left', '\\right', '\\text', '\\mathrm', '\\mathsf',
            '\\colon', '\\quad', '\\qquad', '\\dots', '\\cdots', '\\ldots', '\\ddots', '\\vdots',
            '\\circ', '\\bullet'
        ]);

        if (officialVariables) {
            for (const [key, val] of Object.entries(officialVariables)) {
                const cleanKey = key.trim()
                                    .replace(/^\\\(/, '')
                                    .replace(/\\\)$/, '')
                                    .replace(/^\\\[/, '')
                                    .replace(/\\\]$/, '')
                                    .replace(/^\$\$/, '')
                                    .replace(/\$\$$/, '')
                                    .replace(/^\$/, '')
                                    .replace(/\$/, '')
                                    .trim();

                // Skip structural delimiters or placeholder corrupted parameters
                if (structuralBlacklist.has(cleanKey) || structuralBlacklist.has('\\' + cleanKey)) {
                    continue;
                }
                if (typeof val === 'object' && val !== null) {
                    if (val.description === 'Physics variable or parameter.' && (val.name || '').endsWith(' Parameter')) {
                        continue;
                    }
                }
                let resolvedCleanKey = cleanKey;
                const hasUnescapedPlainKey = latex && new RegExp('(?<!\\\\)\\b' + cleanKey.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '\\b').test(latex);
                if (cleanKey === 'Epsilon' && latex && latex.includes('\\mathcal{E}') && !hasUnescapedPlainKey) {
                    resolvedCleanKey = '\\mathcal{E}';
                } else if (/^(?:Alpha|Beta|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega|alpha|beta|gamma|delta|epsilon|varepsilon|zeta|eta|theta|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|phi|varphi|chi|psi|omega)(?:_[a-zA-Z0-9\{\}]+)?$/.test(cleanKey) && latex && !hasUnescapedPlainKey) {
                    const withSlash = '\\' + cleanKey;
                    const bracedMulti = withSlash.replace(/_([a-zA-Z0-9]{2,})$/, '_{$1}');
                    if (latex.includes(withSlash)) {
                        resolvedCleanKey = withSlash;
                    } else if (latex.includes(bracedMulti)) {
                        resolvedCleanKey = bracedMulti;
                    }
                } else if (cleanKey === 'dl' && latex && /d\\(?:mathbf|vec)\{l\}/.test(latex)) {
                    resolvedCleanKey = 'l';
                }
                this.officialVariables[resolvedCleanKey] = val;
            }
        }
        
        // Match fallback binders if present (without mutating user-selected activeDomain across SPA navigations)
        this.activeBinder = null;
        if (latex) {
            for (const binder of this.fallbackBinders) {
                if (binder.matchPattern.test(latex)) {
                    this.activeBinder = binder;
                    if (!this.activeDomain && !this.formulaDomain && this.activeDomainSelect) {
                        this.activeDomainSelect.value = binder.domain;
                    }
                    break;
                }
            }
        }
        
        const binderDomain = this.activeBinder ? this.activeBinder.domain : '';
        const effectiveDomain = this.activeDomain
            || binderDomain
            || (this.isUmbrellaCategory
                ? (this.detectDomainFromLatex(latex) || this.formulaDomain)
                : (this.formulaDomain || this.detectDomainFromLatex(latex)))
            || 'classical_mechanics';

        const tokens = this.extractAllMathTokens(latex, this.officialVariables);
        
        if (tokens.length === 0) {
            this.symbolsList.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem; font-style: italic;">No math variables, constants, or operators detected.</div>';
            if (this.operatorsSection) {
                this.operatorsSection.style.display = 'none';
            }
            if (this.modifiersSection) {
                this.modifiersSection.style.display = 'none';
            }
            return;
        }

        const dynamicOverrides = this.getDynamicOverrides(latex);
        const rawProseHints = this.proseVariableHints || {};
        const proseHints = {};
        for (const [pKey, pVal] of Object.entries(rawProseHints)) {
            proseHints[pKey] = pVal;
            if (typeof this.normalizeTokenAlias === 'function') {
                const pAlias = this.normalizeTokenAlias(pKey);
                if (pAlias && !proseHints[pAlias]) {
                    proseHints[pAlias] = pVal;
                }
            }
        }
        const extractLookupHeads = (sym) => {
            const heads = [sym];
            if (typeof this.normalizeTokenAlias === 'function') {
                const alias = this.normalizeTokenAlias(sym);
                if (alias && !heads.includes(alias)) heads.push(alias);
            }
            const fnMatch = sym.match(/^(.+?)\s*\([^()]+\)$/);
            if (fnMatch) {
                const bare = fnMatch[1].trim().replace(/_\{([a-zA-Z0-9\\]+)\}$/, '_$1');
                if (bare && !heads.includes(bare)) heads.push(bare);
                if (typeof this.normalizeTokenAlias === 'function') {
                    const bareAlias = this.normalizeTokenAlias(bare);
                    if (bareAlias && !heads.includes(bareAlias)) heads.push(bareAlias);
                }
            }
            return heads;
        };
        const findByHeads = (mapObj, sym) => {
            if (!mapObj) return null;
            for (const h of extractLookupHeads(sym)) {
                if (mapObj[h]) return mapObj[h];
            }
            return null;
        };
        const officialAliasMap = {};
        for (const [oKey, oVal] of Object.entries(this.officialVariables)) {
            if (typeof this.normalizeTokenAlias === 'function') {
                const alias = this.normalizeTokenAlias(oKey);
                if (alias && !officialAliasMap[alias]) {
                    officialAliasMap[alias] = oVal;
                }
            }
            // Map bare function head (e.g. \rho(\nu, T) -> \rho, B_{\nu}(T) -> B_\nu) as a lookup fallback without polluting extractAllMathTokens
            const fnHeadMatch = oKey.match(/^([a-zA-Z\\]+'*?(?:_(?:\{[^{}]+\}|[a-zA-Z0-9\\]+))?)\s*\([^()]+\)$/);
            if (fnHeadMatch) {
                const bareHead = fnHeadMatch[1].replace(/_\{([a-zA-Z0-9\\]+)\}$/, '_$1');
                if (!this.officialVariables[bareHead] && !officialAliasMap[bareHead]) {
                    officialAliasMap[bareHead] = oVal;
                }
                if (typeof this.normalizeTokenAlias === 'function') {
                    const normBareHead = this.normalizeTokenAlias(bareHead);
                    if (normBareHead && !this.officialVariables[normBareHead] && !officialAliasMap[normBareHead]) {
                        officialAliasMap[normBareHead] = oVal;
                    }
                }
            }
            // Inherit indexed coordinate/momentum/velocity/position family definitions (e.g. q_i -> q, p_i -> p, \dot{q}_i -> \dot{q}, \mathbf{r}_i -> r_j)
            // onto unindexed tuple arguments or pairwise sibling indices when not separately defined
            if (oKey === '\\partial_a' && !this.officialVariables['\\partial_b']) {
                officialAliasMap['\\partial_b'] = oVal;
            }
            const idxFamMatch = oKey.match(/^(\\(?:dot|ddot|mathbf|boldsymbol|vec|hat)\{[a-zA-Z\\]+\}|\\[a-zA-Z]+|[a-zA-Z])_(?:[ijknm]|\{[ijknm]\})$/);
            if (idxFamMatch) {
                const tupleBase = idxFamMatch[1];
                if (!this.officialVariables[tupleBase] && !officialAliasMap[tupleBase]) {
                    officialAliasMap[tupleBase] = oVal;
                }
                if (oKey.endsWith('_i') && oVal && typeof oVal === 'object') {
                    const normBase = typeof this.normalizeTokenAlias === 'function' ? this.normalizeTokenAlias(tupleBase) : tupleBase;
                    for (const jCand of [`${tupleBase}_j`, `${normBase}_j`]) {
                        if (jCand && !this.officialVariables[jCand] && !officialAliasMap[jCand]) {
                            officialAliasMap[jCand] = {
                                ...oVal,
                                name: String(oVal.name || '').replace(/\bi\b/g, 'j'),
                                description: String(oVal.description || '').replace(/\bi-th\b/g, 'j-th').replace(/\bi\b/g, 'j')
                            };
                        }
                    }
                }
            }
        }
        // Track function-form tokens (e.g. \psi(x), a(t), S_k(\chi)) so duplicate bare heads (\psi, a, S_k) are never double-rendered
        const activeFunctionHeads = new Set();
        tokens.forEach(t => {
            if (t.type === 'operator' || t.type === 'modifier') return;
            const m = t.symbol.match(/^(.+?)\s*\(([^()]+)\)$/);
            if (m) {
                const rawHead = m[1].trim().replace(/_\{([a-zA-Z0-9\\]+)\}$/, '_$1');
                activeFunctionHeads.add(rawHead);
                if (typeof this.normalizeTokenAlias === 'function') {
                    const normHead = this.normalizeTokenAlias(rawHead);
                    if (normHead) activeFunctionHeads.add(normHead);
                }
            }
        });
        let hasModifiers = false;
        let hasOperators = false;
        const pendingRows = [];
        const decodedCompoundSet = new Set();

        const parseOfficialStringEntry = (rawStr, sym) => {
            let text = String(rawStr || '').trim();
            let extractedUnit = 'dimensionless';
            const unitMatch = text.match(/,\s*measured in ([^.]+)/i);
            if (unitMatch) {
                extractedUnit = unitMatch[1].trim();
            } else {
                const parenUnitMatch = text.match(/\s*\(((?:[^()]|\([^()]*\)){1,28})\)\s*\.?$/);
                if (parenUnitMatch) {
                    const uCand = parenUnitMatch[1].trim();
                    if (/^(?:dimensionless|unitless|none|varies|rad|sr|bits|nats|K|m|s|kg|N|J|W|Pa|Hz|V|A|C|T|F|H|Wb|mol|cd|eV|keV|MeV|GeV|bar|atm)\b|\$?\\text\{|[mJsKgNPaVAW]\s*[\^\/*·\-]|[0-9]\s*\/\s*[a-zA-Z]/i.test(uCand) && !/ratio|factor|constant|number|index|form|space/i.test(uCand)) {
                        extractedUnit = uCand.replace(/^\$|\$$/g, '').trim();
                        text = text.slice(0, parenUnitMatch.index).trim();
                    }
                }
            }
            const commaIdx = text.indexOf(',');
            let titlePart = commaIdx !== -1 ? text.substring(0, commaIdx).trim() : text;
            let descPart = commaIdx !== -1 ? text.substring(commaIdx + 1).trim() : String(rawStr || '').trim();
            if (commaIdx === -1) {
                titlePart = titlePart
                    .replace(/\$[^$]+\$/g, '')
                    .replace(/\b(?:df\/dy|dq\/dt|dx\/dt|1\/[A-Za-z0-9_]+)\b/g, '')
                    .replace(/\s+(?:driving|whose|where|which|that|within|between|across|acting|in the|for jump|for channel|of measuring|satisfying|governing|evaluated|measured|defined as|at angular|at delay|at time|at position|representing|denoting|quantifying|measuring)\b[\s\S]*$/i, '')
                    .replace(/\s*\([^()]*\)\s*$/g, '')
                    .replace(/\s+/g, ' ')
                    .trim();
            }
            titlePart = titlePart.replace(/\s+\/\s+.*$/, '').replace(/([A-Za-z]{3,})\/([A-Za-z]{3,}).*$/, '$1').trim();
            if (titlePart.length > 68) {
                titlePart = titlePart.replace(/\s+(?:of|for|in|on|at|with|under|from|by|over|along)\s+[\s\S]*$/i, '').trim();
            }
            if (titlePart.length > 85) {
                titlePart = titlePart.slice(0, 80).replace(/\s+\S*$/, '').trim();
            }
            if (!titlePart) {
                titlePart = sym;
            } else {
                titlePart = titlePart.charAt(0).toUpperCase() + titlePart.slice(1);
            }
            descPart = descPart ? (descPart.charAt(0).toUpperCase() + descPart.slice(1)) : titlePart;
            return { name: titlePart, desc: descPart, unit: extractedUnit };
        };

        const PURE_SYNTACTIC_OPERATOR_SYMS = new Set([
            '\\Box', '\\square', '\\nabla^2', 'D_\\mu', 'D^\\mu', '\\partial_\\mu', '\\partial^\\mu',
            '\\nabla_\\mu', '\\nabla^\\mu', '\\partial', '\\int', '\\oint', '\\iint', '\\iiint',
            '\\sum', '\\prod', '\\lim', '\\Tr', '\\det', '\\ln', '\\log', '\\exp'
        ]);
        const ONE_WORD_OP_UPGRADES = {
            'summation': 'Discrete Summation Operator',
            'integral': 'Integral Operator',
            'four-gradient': 'Spacetime Four-Gradient',
            'identity': 'Identity Relation',
            'plus-minus': 'Plus-Minus Operator',
            'determinant': 'Matrix Determinant',
            'trace': 'Matrix Trace Operator',
            'commutator': 'Commutator Bracket',
            'tangent': 'Tangent Function',
            'logarithm': 'Logarithm Function',
            'factorial': 'Factorial Operator',
            'norm': 'Vector or Operator Norm',
            'dimension': 'Vector-Space Dimension',
            'magnitude': 'Absolute Magnitude',
            'variation': 'Variational Operator',
            'operator': 'Quantum Linear Operator',
            'equality': 'Equality Relation',
            'isomorphism': 'Algebraic Isomorphism',
            'transpose': 'Matrix Transpose Operator',
            'differential': 'Differential Operator',
            'infinity': 'Asymptotic Infinity',
            's-matrix': 'Scattering S-Matrix Operator',
            'probability': 'Probability Measure Operator',
            'hamiltonian': 'Hamiltonian Operator',
            'covariant': 'Covariant Derivative Operator',
            'function': 'Mathematical Function',
            'intersection': 'Set Intersection',
            'union': 'Set Union',
            'complement': 'Logical Complement',
            'diffeomorphism': 'Smooth Diffeomorphism',
            'subset': 'Subset Relation',
            'superset': 'Superset Relation',
            'limit': 'Asymptotic Limit Operator',
            'holonomy': 'Gauge Holonomy Operator',
            'definition': 'Definitional Identity',
            'law': 'Physical Law Operator',
            'gradient': 'Spatial Gradient Operator',
            'divergence': 'Divergence Operator',
            'curl': 'Curl Operator',
            'laplacian': 'Laplacian Operator',
            'product': 'Discrete Product Operator',
            'exponential': 'Exponential Function',
            'sine': 'Sine Function',
            'cosine': 'Cosine Function',
            'expectation': 'Expectation Value Operator',
            'projector': 'Projection Operator',
            'propagator': 'Propagator Operator',
            'measure': 'Functional Measure',
            'adjoint': 'Hermitian Adjoint Operator',
            'membership': 'Set Membership',
            'implication': 'Logical Implication',
            'negation': 'Logical Negation',
            'conjunction': 'Logical Conjunction',
            'disjunction': 'Logical Disjunction',
            'proportionality': 'Proportionality Relation',
            'approximation': 'Approximation Relation',
            'equivalence': 'Equivalence Relation',
            'inequality': 'Inequality Relation'
        };
        const sanitizeOperatorInfo = (sym, rawInfo) => {
            if (!rawInfo || rawInfo.type !== 'operator') return rawInfo;
            let nm = String(rawInfo.name || '').trim();
            const plainForSlash = nm.replace(/\\\([\s\S]*?\\\)/g, 'X').replace(/\$[^$]*\$/g, 'X').replace(/\([^()]*\)/g, '').trim();
            const plainForWords = nm.replace(/\\\([\s\S]*?\\\)/g, 'X').replace(/\$[^$]*\$/g, 'X').trim();
            const hasWordSlash = /[A-Za-z\s]\/[A-Za-z\s]/.test(plainForSlash) && !/[0-9]\/[0-9]/.test(plainForSlash);
            const wordCount = plainForWords.split(/\s+/).filter(Boolean).length;
            if (/^(?:H|I|A|P)$/.test(sym) && hasWordSlash && !/\\hat\{/.test(latex)) {
                const dynHit = findByHeads(dynamicOverrides, sym);
                if (dynHit && dynHit.type !== 'operator') {
                    return { ...dynHit, source: 'dynamic' };
                }
                if (sym === 'I' && /I_1\s*=\s*I_2/.test(latex)) {
                    return { name: 'Principal Moment of Inertia', type: 'variable', unit: 'kg·m²', description: 'Principal-axis rotational inertia component.', source: 'heuristic' };
                }
                if (sym === 'A' && /A_\{?(?:\\text\{)?total|A\^\\mu/.test(latex)) {
                    return { name: 'Electromagnetic Four-Potential', type: 'variable', unit: 'V·s/m', description: 'Covariant electromagnetic four-potential vector field.', source: 'heuristic' };
                }
                if (sym === 'H' && !/\bH\s*\|/.test(latex)) {
                    return { name: 'Hamiltonian Function', type: 'variable', unit: 'J', description: 'Total system energy expressed in canonical phase-space coordinates.', source: 'heuristic' };
                }
            }
            if (sym === '\\Pi' && hasWordSlash) {
                return { name: 'Conjugate Momentum Operator', type: 'operator', unit: 'operator', description: 'Canonical field momentum density operator conjugate to the field configuration.', source: 'contextual_operator' };
            }
            if (!nm || nm === sym || hasWordSlash || wordCount <= 1) {
                const ctxOp = typeof this.resolveContextualOperator === 'function'
                    ? this.resolveContextualOperator(sym, latex, effectiveDomain, nm)
                    : null;
                if (ctxOp) {
                    return {
                        ...rawInfo,
                        name: ctxOp.name,
                        description: (rawInfo.description && rawInfo.description !== 'Sharded variable reference.') ? rawInfo.description : ctxOp.description,
                        unit: (rawInfo.unit && !/^(?:logic|geometry|measure|varies|context-dependent)$/i.test(rawInfo.unit)) ? rawInfo.unit : ctxOp.unit
                    };
                }
                const lowKey = plainForWords.toLowerCase();
                if (ONE_WORD_OP_UPGRADES[lowKey]) {
                    nm = ONE_WORD_OP_UPGRADES[lowKey];
                } else if (hasWordSlash) {
                    nm = nm.split(/\s*\/\s*/)[0].trim();
                    if (nm.split(/\s+/).length <= 1 && ONE_WORD_OP_UPGRADES[nm.toLowerCase()]) {
                        nm = ONE_WORD_OP_UPGRADES[nm.toLowerCase()];
                    } else if (nm.split(/\s+/).length <= 1) {
                        nm = nm + ' Operator';
                    }
                } else if (wordCount <= 1) {
                    nm = nm + ' Operator';
                }
                return { ...rawInfo, name: nm };
            }
            return rawInfo;
        };

        const recordDecodedCompound = (rawSym) => {
            if (!rawSym || typeof rawSym !== 'string') return;
            let s = rawSym.trim()
                .replace(/^\|\s*([\s\S]+?)\s*\\rangle$/, '$1')
                .replace(/^\\langle\s*([\s\S]+?)\s*\\rangle$/, '$1')
                .replace(/^\\(?:Delta|delta)\s+/, '')
                .replace(/^\\operatorname\{[A-Za-z]+\}\s*/, '')
                .replace(/\s*\([^()]+\)$/, '')
                .replace(/\^(?:\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z0-9+\-\*']+)$/, '')
                .replace(/_\{\s*\\(?:text|mathrm|mathsf)\{\s*([^{}]+?)\s*\}\s*\}/g, '_{$1}')
                .replace(/\^(?:\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z0-9]+)(?=_)/, '')
                .replace(/^\[([^\[\]]+)\]/, (_, inner) => inner.replace(/^\\(?:text|mathrm|mathsf)\{([^{}]+)\}$/, '$1'))
                .trim();
            const norm = typeof this.normalizeTokenAlias === 'function' ? this.normalizeTokenAlias(s) : s;
            const plainUnitUnwrap = norm ? norm.replace(/^\\hat\{\\(?:mathbf|boldsymbol)\{([^{}]+)\}\}$/, '$1') : '';
            for (const cand of [s, norm, plainUnitUnwrap]) {
                if (!cand || !cand.includes('_')) continue;
                decodedCompoundSet.add(cand);
                const bracedToBare = cand.replace(/_\{([^{}]+)\}$/, '_$1');
                const bareToBraced = cand.replace(/_([^{}_]+)$/, '_{$1}');
                decodedCompoundSet.add(bracedToBare);
                decodedCompoundSet.add(bareToBraced);
            }
        };

        tokens.forEach(tok => {
            const symbol = tok.symbol;
            if (tok.type !== 'modifier' && !symbol.includes('(')) {
                const cleanBare = symbol.replace(/_\{([a-zA-Z0-9\\]+)\}$/, '_$1');
                if (activeFunctionHeads.has(symbol) || activeFunctionHeads.has(cleanBare)) {
                    return;
                }
            }
            let info = null;

            if (tok.type === 'integration_boundary') {
                let name = 'Integration Domain Boundary';
                let desc = 'The domain, region, curve, or endpoint over which the integral is evaluated.';
                if (symbol === 'C') {
                    name = 'Integration Path Contour';
                    desc = 'The closed or open boundary path over which the line integral is evaluated.';
                } else if (symbol === 'S') {
                    name = 'Integration Surface';
                    desc = 'The two-dimensional surface over which the surface integral is evaluated.';
                } else if (symbol === 'V') {
                    name = 'Integration Volume';
                    desc = 'The three-dimensional volume region over which the volume integral is evaluated.';
                } else if (/^[ABPQ12ab]$/.test(symbol)) {
                    name = `Integration Endpoint (${symbol})`;
                    desc = `Boundary endpoint (${symbol}) of the definite or path integral.`;
                }
                info = {
                    name: name,
                    type: 'operator',
                    tokenType: 'integration_boundary',
                    description: desc,
                    unit: 'dimensionless',
                    source: 'heuristic'
                };
            } else if (tok.type === 'operator' && (symbol.includes('\\frac{') || /^D(?:\^2)?\s*[^/]+\/\s*(?:D|d)(?:t|s|\\tau)(?:\^2)?$/.test(symbol)) && !(this.officialVariables[symbol] && !/^\\frac\{\s*(?:\\partial|\\delta|\\mathrm\{[dD]\}|[dD])/.test(symbol))) {
                const cleanSym = symbol.replace(/\\(mathbf|mathsf|mathrm|text|boldsymbol|vec|hat|bar|tilde|dot|ddot|underline)\{([^{}]*)\}/g, '$2');
                const isPartial = cleanSym.includes('\\partial');
                const isVariational = cleanSym.includes('\\delta');
                const isMaterial = /^\\frac\{D|^D(?:\^2)?\s*[^/]+\//.test(cleanSym);
                const isTotal = cleanSym.includes('\\frac{d');
                if (isPartial || isTotal || isVariational || isMaterial) {
                    const ordMatch = cleanSym.match(/^(?:\\frac\{(?:\\partial|\\delta|D|d)|D)\^(?:\{([0-9]+)\}|([0-9]+))/);
                    const ordNum = ordMatch ? (ordMatch[1] || ordMatch[2]) : '1';
                    const ordPrefix = ordNum === '2' ? 'Second ' : (ordNum === '3' ? 'Third ' : (ordNum !== '1' ? ordNum + 'th-Order ' : ''));
                    const isCovariantCurve = isMaterial && /\}\{\s*d(?:\\tau|s|t|\\lambda)|\/\s*d(?:s|\\tau)/.test(cleanSym);
                    const kindLabel = isVariational ? 'Functional' : (isPartial ? 'Partial' : (isMaterial ? (isCovariantCurve ? 'Covariant Curve' : 'Material Convective') : 'Total'));
                    const match = cleanSym.match(/\\frac\{(?:\\partial|\\delta|D|d)(?:\^(?:\{[0-9]+\}|[0-9]+))?\s*([a-zA-Z\\]+(?:_(?:\{[^{}]+\}|[a-zA-Z0-9]+))?(?:\^(?:\{[^{}]+\}|[a-zA-Z0-9\\]+))?)?\}\{(?:\\partial|\\delta|D|d)\s*([a-zA-Z\\]+(?:_(?:\{[^{}]+\}|[a-zA-Z0-9]+))?)(?:\^(?:\{[0-9]+\}|[0-9]+))?\}/)
                        || cleanSym.match(/^D(?:\^2)?\s*([a-zA-Z\\]+(?:\^(?:\{[^{}]+\}|[a-zA-Z0-9\\]+))?)\s*\/\s*(?:D|d)(t|s|\\tau)(?:\^2)?$/);
                    let name = ordPrefix + kindLabel + ' Derivative Operator';
                    let desc = isMaterial
                        ? (isCovariantCurve ? 'Intrinsic covariant derivative along a worldline or parameterized curve incorporating affine connection transport.' : 'Lagrangian rate of change D/Dt = ∂/∂t + (u·∇) following a moving fluid parcel.')
                        : (isVariational ? 'Variational (functional) derivative with respect to a field or trajectory.' : 'Instantaneous rate of change with respect to the denominator coordinate.');
                    if (match) {
                        const rawNum = (match[1] || '').trim();
                        const rawDen = (match[2] || '').trim();
                        const baseNumKey = rawNum.replace(/\^(?:\{[^{}]+\}|[a-zA-Z0-9\\]+)$/, '').trim();
                        const lookupFriendly = (k) => {
                            if (!k) return '';
                            const e = this.officialVariables[k] || officialAliasMap[k] || dynamicOverrides[k] || this.physicsDictionary[k];
                            if (typeof e === 'string') return parseOfficialStringEntry(e, k).name;
                            if (e && e.name) return e.name.split('/')[0].trim();
                            return k.startsWith('\\') || /[\^_]/.test(k) ? ('\\(' + k + '\\)') : k;
                        };
                        const denName = lookupFriendly(rawDen);
                        if (rawNum) {
                            const numName = lookupFriendly(rawNum) !== ('\\(' + rawNum + '\\)') ? lookupFriendly(rawNum) : lookupFriendly(baseNumKey);
                            name = ordPrefix + kindLabel + ' Derivative of ' + numName + ' with respect to ' + denName;
                        } else if (denName) {
                            name = ordPrefix + kindLabel + ' Derivative Operator (' + denName + ')';
                        }
                    }
                    info = { name, type: 'operator', description: desc, unit: 'operator', source: 'heuristic' };
                } else {
                    info = { name: 'Composite Differential Operator', type: 'operator', description: 'Composite differential or integral operator acting on the expression.', unit: 'operator', source: 'heuristic' };
                }
            } else if (tok.type === 'spacetime_derivative' && (this.officialVariables[symbol] || officialAliasMap[symbol]) && (() => {
                const od = this.officialVariables[symbol] || officialAliasMap[symbol];
                const odName = typeof od === 'string' ? od : (od && od.name ? od.name : '');
                return /^\\partial_[ab]$/.test(symbol) || (odName && !/^Partial Derivative(?:\s+Operator)?$/i.test(odName.trim()));
            })()) {
                const offDeriv = this.officialVariables[symbol] || officialAliasMap[symbol];
                const offName = typeof offDeriv === 'string' ? offDeriv : (offDeriv.name || symbol);
                info = {
                    name: this.formatVariableName(offName, symbol),
                    type: 'operator',
                    description: offDeriv.description || 'Coordinate partial derivative operator.',
                    unit: offDeriv.unit || 'm⁻¹',
                    source: 'database'
                };
            } else if (tok.type === 'spacetime_derivative') {
                const isWorldsheetTangent = /^\\partial_[ab]$/.test(symbol);
                const isContravariant = symbol.includes('^');
                info = {
                    name: isWorldsheetTangent
                        ? 'Worldsheet Tangent Partial Derivative'
                        : (isContravariant ? 'Contravariant Spacetime Derivative' : 'Covariant Spacetime Derivative'),
                    type: 'operator',
                    description: isContravariant 
                        ? 'Partial derivative with respect to a contravariant coordinate index, raising the coordinate index in tensor calculus.' 
                        : 'Partial derivative with respect to a covariant coordinate index, lowering the coordinate index in tensor calculus.',
                    unit: 'operator',
                    source: 'heuristic'
                };
            } else if (tok.type === 'covariant_derivative') {
                const isContravariant = symbol.includes('^');
                info = {
                    name: isContravariant ? 'Contravariant Levi-Civita Derivative' : 'Covariant Derivative Operator',
                    type: 'operator',
                    description: 'Differentiates tensor fields along a curved spacetime manifold using Christoffel connection coefficients to preserve general covariance.',
                    unit: 'm⁻¹',
                    source: 'heuristic'
                };
            } else if (tok.type === 'differential_operator') {
                info = {
                    name: 'Differential Operator',
                    type: 'operator',
                    description: 'Represents an infinitesimal change or differential element in calculus (e.g. dx, dt).',
                    unit: 'operator',
                    source: 'heuristic'
                };
            } else if (this.userCustomizations[this.getCustomizationScopeKey(symbol)]) {
                info = { ...this.userCustomizations[this.getCustomizationScopeKey(symbol)], type: tok.type, source: 'user' };
            } else if ((this.officialVariables[symbol] || (typeof this.normalizeTokenAlias === 'function' && officialAliasMap[this.normalizeTokenAlias(symbol)])) && (
                tok.type !== 'modifier' || (() => {
                    const cand = this.officialVariables[symbol] || officialAliasMap[this.normalizeTokenAlias(symbol)];
                    const cName = typeof cand === 'string' ? cand : (cand && cand.name ? cand.name : '');
                    const cType = cand && typeof cand === 'object' ? cand.type : '';
                    if (cName.includes('/')) return false;
                    return cType === 'modifier' || /\b(?:Index|Indices|Subscript|Superscript|Label|Order|Sector|Component)\b/i.test(cName);
                })()
            )) {
                const official = this.officialVariables[symbol] || officialAliasMap[this.normalizeTokenAlias(symbol)];
                if (typeof official === 'string') {
                    const parsedStr = parseOfficialStringEntry(official, symbol);
                    const name = parsedStr.name;
                    const desc = parsedStr.desc;
                    const unit = parsedStr.unit;
                    const isUnitVec = /^\\hat\{\\(?:mathbf|boldsymbol|vec)\{[rnijkxyz]/.test(symbol);
                    const isOperator = !isUnitVec && (/operator/i.test(official) || PURE_SYNTACTIC_OPERATOR_SYMS.has(symbol) || symbol.startsWith('\\partial') || symbol.startsWith('\\nabla') || symbol.startsWith('\\hat'));
                    const isConstant = !isOperator && /constant/i.test(official);
                    let resolvedModName = this.formatVariableName(name, symbol);
                    if (tok.type === 'modifier' && (!name || name === symbol || /^(?:Index|Indices)$/i.test(name.trim()))) {
                        const ctxM = typeof this.resolveContextualModifier === 'function' ? this.resolveContextualModifier(tok, latex, effectiveDomain) : null;
                        const glM = this.modifierGlossary && (this.modifierGlossary[symbol] || this.modifierGlossary[symbol.toLowerCase()]);
                        if (ctxM && ctxM.name) resolvedModName = ctxM.name;
                        else if (glM && glM.name) resolvedModName = glM.name;
                    }
                    info = {
                        name: resolvedModName,
                        type: tok.type === 'modifier' ? 'modifier' : (isOperator ? 'operator' : (isConstant ? 'constant' : (tok.type || 'variable'))),
                        description: (tok.type === 'modifier' && (symbol === '\\nu' || symbol === '\\mu')) ? desc.replace(/\$u\$/g, '$\\nu$') : desc,
                        unit: tok.type === 'modifier' ? 'modifier' : unit,
                        ref: null,
                        source: 'database'
                    };
                } else {
                    const rawOffName = String(official.name || '').trim();
                    let resolvedObjName = this.formatVariableName(rawOffName || symbol, symbol);
                    if (tok.type === 'modifier' && (!rawOffName || rawOffName === symbol || /^(?:Index|Indices)$/i.test(rawOffName))) {
                        const ctxM = typeof this.resolveContextualModifier === 'function' ? this.resolveContextualModifier(tok, latex, effectiveDomain) : null;
                        const glM = this.modifierGlossary && (this.modifierGlossary[symbol] || this.modifierGlossary[symbol.toLowerCase()]);
                        if (ctxM && ctxM.name) resolvedObjName = ctxM.name;
                        else if (glM && glM.name) resolvedObjName = glM.name;
                    }
                    const rawOffDesc = official.description || 'Sharded variable reference.';
                    const forcePureOp = (PURE_SYNTACTIC_OPERATOR_SYMS.has(symbol) && !(symbol === '\\nabla_\\mu' && /Molecular Weight Gradient/i.test(rawOffName)))
                        || (symbol === '\\nabla' && !/Temperature Gradient|Adiabatic Gradient/i.test(rawOffName))
                        || (symbol === '\\mathcal{D}' && /Measure|Path|Functional/i.test(rawOffName));
                    const forceNonOpFrac = official.type === 'operator' && /^\\frac\{1\}\{\\sqrt\{1\s*-/.test(symbol);
                    const resolvedType = tok.type === 'modifier'
                        ? 'modifier'
                        : (forceNonOpFrac ? 'variable' : (forcePureOp ? 'operator' : (official.type === 'scalar' ? 'variable' : (official.type || tok.type))));
                    info = {
                        name: resolvedObjName,
                        type: resolvedType,
                        description: (tok.type === 'modifier' && (symbol === '\\nu' || symbol === '\\mu')) ? rawOffDesc.replace(/\$u\$/g, '$\\nu$') : rawOffDesc,
                        unit: tok.type === 'modifier' ? 'modifier' : (official.unit || 'dimensionless'),
                        ref: official.ref || null,
                        source: 'database'
                    };
                }
            } else if (tok.type === 'modifier' && typeof this.resolveContextualModifier === 'function' && this.resolveContextualModifier(tok, latex, effectiveDomain)) {
                info = this.resolveContextualModifier(tok, latex, effectiveDomain);
            } else if (tok.type === 'modifier' && (this.modifierGlossary[symbol] || this.modifierGlossary[symbol.toLowerCase()])) {
                const glossaryEntry = this.modifierGlossary[symbol] || this.modifierGlossary[symbol.toLowerCase()];
                info = {
                    name: glossaryEntry.name,
                    type: 'modifier',
                    description: glossaryEntry.desc,
                    unit: 'modifier',
                    source: 'glossary'
                };
            } else if (tok.type === 'operator' && typeof this.resolveContextualOperator === 'function' && this.resolveContextualOperator(symbol, latex, effectiveDomain)) {
                info = this.resolveContextualOperator(symbol, latex, effectiveDomain);
            } else if (/\\frac\{\\partial/.test(symbol)) {
                info = {
                    name: 'Partial Derivative',
                    type: tok.type,
                    description: 'Represents the rate of change of the numerator with respect to the denominator.',
                    unit: 'dimensionless',
                    source: 'heuristic'
                };
            } else if (/\\frac\{d/.test(symbol)) {
                info = {
                    name: 'Total Derivative',
                    type: tok.type,
                    description: 'Represents the total rate of change of a quantity with respect to an independent variable.',
                    unit: 'dimensionless',
                    source: 'heuristic'
                };
            } else if (findByHeads(dynamicOverrides, symbol)) {
                info = { ...findByHeads(dynamicOverrides, symbol), source: 'dynamic' };
            } else if (findByHeads(proseHints, symbol)) {
                info = { ...findByHeads(proseHints, symbol), source: 'prose' };
            } else if (/\\(dot|ddot)/.test(symbol)) {
                const isSecond = symbol.includes('\\ddot');
                const innerVar = symbol.replace(/^\\(?:dot|ddot)\{?([^\}]+)\}?$/, '$1').trim();
                const baseEntry = this.officialVariables[innerVar] || officialAliasMap[innerVar] || dynamicOverrides[innerVar] || this.physicsDictionary[innerVar];
                const baseLabel = baseEntry && baseEntry.name ? baseEntry.name.split('/')[0].trim() : innerVar;
                info = {
                    name: `${isSecond ? 'Second' : 'First'} Time Derivative (${baseLabel})`,
                    type: 'variable',
                    description: isSecond
                        ? `Instantaneous second derivative of ${baseLabel.toLowerCase()} with respect to time (generalized acceleration).`
                        : `Instantaneous rate of change of ${baseLabel.toLowerCase()} with respect to time (generalized velocity).`,
                    unit: 'time derivative',
                    source: 'heuristic'
                };
            } else if (window.SUBTOPIC_VARIABLES && window.SUBTOPIC_VARIABLES[symbol]) {
                const local = window.SUBTOPIC_VARIABLES[symbol];
                if (typeof local === 'string') {
                    const parsedLocal = parseOfficialStringEntry(local, symbol);
                    info = {
                        name: this.formatVariableName(parsedLocal.name || symbol, symbol),
                        type: /operator/i.test(local) ? 'operator' : (/constant/i.test(local) ? 'constant' : tok.type),
                        description: parsedLocal.desc || 'Contextual reference.',
                        unit: parsedLocal.unit || 'dimensionless',
                        ref: window.SUBTOPIC_SLUG ? 'subtopic/' + window.SUBTOPIC_SLUG : null,
                        source: 'subtopic_context'
                    };
                } else {
                    info = {
                        name: this.formatVariableName(local.name || symbol, symbol),
                        type: local.type || tok.type,
                        description: local.description || 'Contextual subtopic reference.',
                        unit: local.unit || 'dimensionless',
                        ref: window.SUBTOPIC_SLUG ? 'subtopic/' + window.SUBTOPIC_SLUG : null,
                        source: 'subtopic_context'
                    };
                }
            } else if (tok.type !== 'modifier') {
                // Try unambiguous constants.json entries (keep ambiguous single letters R, F, g, e, k, N domain-scoped)
                const ambiguousConstantSymbols = new Set(['R', 'F', 'g', 'e', 'k', 'N']);
                const allowAmbiguous = (sym) => {
                    if (!ambiguousConstantSymbols.has(sym)) return true;
                    if (sym === 'R') return effectiveDomain === 'thermodynamics';
                    if (sym === 'e') return effectiveDomain === 'electromagnetism' || effectiveDomain === 'quantum_mechanics';
                    return false;
                };
                const constants = window.PHYSICS_CONSTANTS || {};
                let foundConstant = null;
                for (const [key, details] of Object.entries(constants)) {
                    if (details.symbol === symbol && allowAmbiguous(details.symbol)) {
                        foundConstant = details;
                        break;
                    }
                }
                
                if (foundConstant) {
                    info = {
                        name: foundConstant.name,
                        type: 'constant',
                        description: foundConstant.description,
                        unit: foundConstant.unit,
                        ref: 'constants/' + foundConstant.symbol,
                        source: 'constants'
                    };
                } else if (this.physicsDictionary[symbol]) {
                    const dictEntry = this.physicsDictionary[symbol];
                    let activeEntry = dictEntry;
                    
                    // Check if there is an override matching the active domain
                    let match = null;
                    if (dictEntry.alternatives) {
                        match = dictEntry.alternatives.find(alt => alt.domain === effectiveDomain);
                    }
                    if (match) {
                        activeEntry = {
                            name: match.name,
                            type: match.type || dictEntry.type,
                            unit: match.unit || dictEntry.unit,
                            desc: match.desc || dictEntry.desc,
                            alternatives: dictEntry.alternatives
                        };
                    } else if (dictEntry.domain === effectiveDomain) {
                        activeEntry = dictEntry;
                    }
                    
                    info = {
                        name: activeEntry.name,
                        type: activeEntry.type || tok.type,
                        description: activeEntry.desc || activeEntry.description,
                        unit: activeEntry.unit || 'dimensionless',
                        alternatives: dictEntry.alternatives,
                        source: 'dictionary'
                    };
                } else if (tok.type !== 'operator' && typeof this.resolveCompositionalVariable === 'function' && this.resolveCompositionalVariable(symbol, effectiveDomain, latex)) {
                    const comp = this.resolveCompositionalVariable(symbol, effectiveDomain, latex);
                    info = {
                        name: comp.name,
                        type: comp.type || tok.type || 'variable',
                        description: comp.description,
                        unit: comp.unit || 'dimensionless',
                        isGenericCompoundEcho: Boolean(comp.isGenericCompoundEcho),
                        source: 'compositional'
                    };
                } else {
                    const cleanName = symbol.replace(/^\\/, '');
                    const formattedName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
                    info = {
                        name: formattedName + (tok.type === 'operator' ? ' Operator' : ' Variable'),
                        type: tok.type,
                        description: tok.type === 'operator' ? 'Mathematical or logical operator.' : 'Custom variable. Click Edit to customize name, unit, and definition.',
                        unit: tok.type === 'operator' ? 'operator' : 'dimensionless',
                        source: 'fallback'
                    };
                }
            } else if (/^\(([0-9]+)\)$/.test(symbol)) {
                const ord = symbol.slice(1, -1);
                info = {
                    name: ord === '0' ? 'Unperturbed Zeroth-Order Label' : `Perturbation or Derivative Order (${symbol})`,
                    type: 'modifier',
                    description: ord === '0'
                        ? 'Denotes the baseline unperturbed (zeroth-order) term prior to perturbation corrections.'
                        : `Parenthesized superscript label (${symbol}) indexing perturbation order, derivative order, or subsystem copy.`,
                    unit: 'modifier',
                    source: 'compositional_modifier'
                };
            } else if (/^[abcdrsABCMN]$/.test(symbol)) {
                info = {
                    name: `Internal Subsystem Index (${symbol})`,
                    type: 'modifier',
                    description: `Index or label (${symbol}) enumerating internal gauge-algebra generators, spinor/color components, or subsystems.`,
                    unit: 'modifier',
                    source: 'compositional_modifier'
                };
            } else if (/^[A-Za-z]{2,}$/.test(symbol)) {
                const cleanMod = symbol === symbol.toUpperCase() ? symbol : (symbol.charAt(0).toUpperCase() + symbol.slice(1).toLowerCase());
                info = {
                    name: `${cleanMod} Regime or Sector Label`,
                    type: 'modifier',
                    description: `Qualifies the parent physical quantity with the ${symbol} state, regime, or subsystem.`,
                    unit: 'modifier',
                    source: 'compositional_modifier'
                };
            } else {
                const cleanName = symbol.replace(/^\\/, '');
                const formattedName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
                info = {
                    name: formattedName + ' Modifier',
                    type: 'modifier',
                    description: 'Custom modifier constraint. Click Edit to customize definition.',
                    unit: 'modifier',
                    source: 'fallback'
                };
            }

            if (info && info.type === 'operator') {
                info = sanitizeOperatorInfo(symbol, info);
            }
            if (info && info.type !== 'modifier' && info.source !== 'fallback' && !info.isGenericCompoundEcho) {
                recordDecodedCompound(symbol);
            }
            pendingRows.push({ tok, symbol, info });
        });

        // Option A Post-Filter: Suppress single-owner subscript modifiers whose parent compound (e.g. E_{rad}, E_k, S_{BH}, \sigma_T)
        // is already authoritatively decoded in Base Variables & Constants, while preserving shared contraction/summation indices
        // (\sum_i p_i \dot{q}_i, \partial_\mu A^\mu) and unabsorbed superscript markers (^T, ^\dagger, ^*, ', ^0, ^\pm).
        const OPERATOR_MOD_PARENTS = new Set(['\\sum', '\\prod', '\\partial', '\\nabla', '\\int', '\\oint', '\\iint', '\\iiint', '\\lim']);
        const activeSingleIndexMods = new Set(
            pendingRows
                .filter(r => r.info && r.info.type === 'modifier' && /^[ijklmnpqrsabcd]$/.test(r.symbol))
                .map(r => r.symbol)
        );
        const COMPOSITE_DUMMY_TUPLES = new Set(['ij', 'ji', 'jk', 'kj', 'kl', 'lk', 'ik', 'ki', 'mn', 'nm', 'ab', 'ba', 'bc', 'cb', 'ac', 'ca', 'ijkl', 'abcd']);
        pendingRows.forEach(({ tok, symbol, info }) => {
            if (info && info.type === 'modifier') {
                if (COMPOSITE_DUMMY_TUPLES.has(symbol) && [...symbol].every(ch => activeSingleIndexMods.has(ch))) {
                    return;
                }
                const positions = Array.isArray(tok.positions) ? tok.positions : [];
                const parents = Array.isArray(tok.parents) ? tok.parents : [];
                const isSubscriptOnly = positions.length === 1 && positions[0] === 'sub';
                const hasOperatorParent = parents.some(p => OPERATOR_MOD_PARENTS.has(p) || (p === 'D' && /^(?:\\(?:mu|nu|alpha|beta|rho|sigma|lambda)|[0-3ij])$/.test(symbol)));
                if (isSubscriptOnly && !hasOperatorParent && parents.length === 1) {
                    const pNorm = typeof this.normalizeTokenAlias === 'function' ? this.normalizeTokenAlias(parents[0]) : parents[0];
                    const cand1 = `${parents[0]}_${symbol}`;
                    const cand2 = `${parents[0]}_{${symbol}}`;
                    const cand3 = pNorm ? `${pNorm}_${symbol}` : '';
                    const cand4 = pNorm ? `${pNorm}_{${symbol}}` : '';
                    if (
                        decodedCompoundSet.has(cand1) ||
                        decodedCompoundSet.has(cand2) ||
                        (cand3 && decodedCompoundSet.has(cand3)) ||
                        (cand4 && decodedCompoundSet.has(cand4))
                    ) {
                        return;
                    }
                }
                hasModifiers = true;
            } else if (info && info.type === 'operator') {
                hasOperators = true;
            }
            this.renderVariableRow(symbol, info);
        });

        if (this.operatorsSection) {
            this.operatorsSection.style.display = hasOperators ? 'block' : 'none';
        }

        if (this.modifiersSection) {
            this.modifiersSection.style.display = hasModifiers ? 'block' : 'none';
        }

        const typesetTargets = [this.symbolsList];
        if (hasOperators && this.operatorsList) {
            typesetTargets.push(this.operatorsList);
        }
        if (hasModifiers && this.modifiersList) {
            typesetTargets.push(this.modifiersList);
        }
        this.triggerTypeset(typesetTargets);
    },

    bindRowEvents(targetRow, symbol, info) {
        // Highlight on hover
        targetRow.addEventListener('mouseenter', () => {
            this.highlightSymbolInMath(symbol, true);
        });
        targetRow.addEventListener('mouseleave', () => {
            this.highlightSymbolInMath(symbol, false);
        });

        // Edit button
        const editBtn = targetRow.querySelector('.edit-var-btn');
        if (editBtn) {
            editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleVarEditForm(targetRow, symbol, info);
            });
        }

        // Drill down click handler on badge
        const badge = targetRow.querySelector('.symbol-badge');
        if (badge) {
            badge.style.cursor = 'pointer';
            badge.addEventListener('click', (e) => {
                e.stopPropagation();
                this.drillDownIntoSymbol(symbol, info);
            });
        }

        // Drill down click handler on name
        const nameLbl = targetRow.querySelector('.var-name-lbl');
        if (nameLbl) {
            nameLbl.addEventListener('click', (e) => {
                e.stopPropagation();
                this.drillDownIntoSymbol(symbol, info);
            });
        }
    },

    renderVariableRow(symbol, info, existingRow = null) {
        const row = existingRow || document.createElement('div');
        row.className = 'symbol-row';
        row.setAttribute('data-symbol', symbol);
        
        let typeClass = '';
        let badgeTypeLabel = 'Variable';
        if (info.type === 'constant') {
            typeClass = 'constant-type';
            badgeTypeLabel = 'Constant';
        } else if (info.type === 'operator') {
            typeClass = 'operator-type';
            badgeTypeLabel = 'Operator';
        } else if (info.type === 'modifier') {
            typeClass = 'modifier-type';
            badgeTypeLabel = 'Modifier';
        }

        // Wrap badge symbol in \(...\) MathJax delimiters so it renders cleanly without '$' cross-pairing
        let displaySymbol = symbol;
        if (symbol === '\\sqrt') {
            displaySymbol = '\\sqrt{\\phantom{x}}';
        } else if (symbol === '\\lfloor' || symbol === '\\rfloor') {
            displaySymbol = '\\lfloor \\cdot \\rfloor';
        } else if (symbol === '\\lceil' || symbol === '\\rceil') {
            displaySymbol = '\\lceil \\cdot \\rceil';
        }
        const mathjaxSymbol = `\\(${displaySymbol}\\)`;

        const hasHtmlTag = (s) => /<\/?[a-zA-Z][^>]*>/.test(s);

        // Build name link or strong label (preserve prose + inline math via wrapTextMathDelimiters instead of blind outer $...$ wrapping)
        let displayName = info.name || symbol;
        if (!info.name || info.name === symbol) {
            displayName = `\\(${symbol}\\)`;
        } else if (!hasHtmlTag(info.name)) {
            displayName = this.wrapTextMathDelimiters(info.name);
        } else {
            displayName = info.name.replace(/(?<!\$)\$(?!\$)/g, '');
        }
        let nameHtml = `<span class="var-name-lbl" style="color: var(--accent-default, #64ffda); text-decoration: none; font-size: 0.92rem; font-weight: 600; cursor: pointer; border-bottom: 1px dashed rgba(100,255,218,0.3); transition: border-color 0.2s;">${displayName}</span>`;

        const rawUnit = info.unit || '';
        const formattedUnit = this.formatUnitForDisplay(rawUnit);
        const rawDesc = info.description || info.desc || '';
        const formattedDesc = hasHtmlTag(rawDesc)
            ? rawDesc.replace(/(?<!\$)\$(?!\$)/g, '')
            : this.wrapTextMathDelimiters(rawDesc);

        row.innerHTML = `
            <div class="symbol-badge ${typeClass}" title="${badgeTypeLabel}" style="cursor: pointer;">${mathjaxSymbol}</div>
            <div class="symbol-content-wrapper" style="flex: 1; display: flex; flex-direction: column;">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 2px;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        ${nameHtml}
                        <button class="edit-var-btn" style="background: transparent; border: none; color: var(--text-muted, #94a3b8); cursor: pointer; padding: 2px; display: inline-flex; align-items: center; justify-content: center; transition: color 0.2s;" title="Edit Definition">
                             <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z"/></svg>
                        </button>
                    </div>
                    <span class="var-unit-lbl" style="font-size: 0.76rem; font-family: 'Fira Code', clock, monospace; color: #a8a29e; background: rgba(255,255,255,0.04); padding: 2px 6px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.04); ${info.type !== 'modifier' && rawUnit && !/^(?:dimensionless|unitless|none|n\/a|1|1\s*\(dimensionless\)|operator|modifier|logic|geometry|measure|varies|context[\s\-]dependent|arbitrary(?:\s+units)?|theoretical_structure|phase_space|formal_language|empirical_space)$/i.test(formattedUnit.replace(/^\\(?:text|mathrm)\{([^{}]+)\}$/, '$1').trim()) ? '' : 'display: none;'}">${formattedUnit}</span>
                </div>
                <div class="var-desc-lbl" style="font-size: 0.82rem; color: var(--text-muted, #94a3b8); line-height: 1.4;">${formattedDesc}</div>
            </div>
        `;

        if (existingRow) {
            const newRow = row.cloneNode(true);
            row.parentNode.replaceChild(newRow, row);
            this.bindRowEvents(newRow, symbol, info);
            return newRow;
        }

        this.bindRowEvents(row, symbol, info);

        if (!existingRow) {
            if (info.type === 'modifier') {
                if (this.modifiersList) this.modifiersList.appendChild(row);
            } else if (info.type === 'operator') {
                if (this.operatorsList) this.operatorsList.appendChild(row);
                else this.symbolsList.appendChild(row);
            } else {
                this.symbolsList.appendChild(row);
            }
        }
        return row;
    },

    formatUnitForDisplay(rawUnit) {
        if (!rawUnit || typeof rawUnit !== 'string') return '';
        if (/<\/?[a-zA-Z][^>]*>/.test(rawUnit)) {
            return rawUnit.replace(/(?<!\$)\$(?!\$)/g, '');
        }

        const mulBetweenUnits = /(?<=[a-zA-Z0-9\}\)\]\u00B2\u00B3\u00B9\u2070-\u209F])\s*\*\s*(?=[a-zA-Z0-9\\\(\[])/g;

        const normalizeExponents = (str) => {
            return str
                // Parenthesized exponents/subscripts (including nested parens like ^((p-1)/2) or ^(3*(n+1)/n))
                .replace(/\^\(((?:[^()]|\([^()]*\))+)\)/g, (_, inner) => `^{${inner.replace(mulBetweenUnits, ' \\cdot ')}}`)
                .replace(/_\(((?:[^()]|\([^()]*\))+)\)/g, '_{$1}')
                // Unbraced numeric, fractional, signed, or single-symbol exponents: s^-1 -> s^{-1}, 10^-26 -> 10^{-26}, m^3 -> m^{3}
                .replace(/\^(?!\{)([+\-]?[0-9]+(?:\.[0-9]+)?(?:\/[0-9]+)?|[+\-][a-zA-Z0-9]+|[a-zA-Z])(?![a-zA-Z0-9])/g, '^{$1}')
                // Unbraced simple subscripts: k_B -> k_{B}
                .replace(/(?<!\\)_(?!\{)([a-zA-Z0-9]+)\b/g, '_{$1}');
        };

        let unit = rawUnit.trim();

        // Already MathJax-delimited unit string: normalize exponents/asterisks inside math blocks and convert $...$ -> \(...\)
        if (unit.includes('$') || unit.includes('\\(') || unit.includes('\\[')) {
            unit = unit
                .replace(/\$([^$]+)\$/g, (_, inner) => `\\(${normalizeExponents(inner).replace(mulBetweenUnits, ' \\cdot ')}\\)`)
                .replace(/\\\(([\s\S]*?)\\\)/g, (_, inner) => `\\(${normalizeExponents(inner).replace(mulBetweenUnits, ' \\cdot ')}\\)`);
            unit = unit.replace(mulBetweenUnits, ' · ');
            return unit.replace(/(?<!\$)\$(?!\$)/g, '');
        }

        // Clean redundant \text{dimensionless} wrappers in mixed strings like "V or \text{dimensionless}"
        unit = unit.replace(/\\(?:text|mathrm)\{\s*(dimensionless|varies|none|unitless)\s*\}/gi, '$1');

        const strippedCommands = unit.replace(/\\(?:text|mathrm|mathsf)\{[^}]*\}/g, '').replace(/\\[a-zA-Z]+/g, '');
        const hasProseWords = /\b(or|and|of|in|on|at|for|per|to|with|depends|varies|context|dimensionless|unitless|units?|arbitrary|same|as|QM|QFT|SI|CGS|natural)\b/i.test(strippedCommands);

        // Plain unit string with no LaTeX scripts/commands (e.g. "kg*m/s", "J/(mol*K)", "[Unit of A] * [Unit of B]", "N*m")
        if (!/[\\^_]/.test(unit)) {
            return unit.replace(mulBetweenUnits, '·');
        }

        // Mixed prose + math unit string (e.g. "m^{-3/2} (QM) or GeV^{3/2} (QFT)", "J^2 or GeV^2", "(Energy)^((d-2)/2)")
        if (hasProseWords) {
            let mixed = normalizeExponents(unit);
            mixed = mixed.replace(mulBetweenUnits, ' · ');
            // Wrap contiguous math/unit fragments containing \, ^, or _ (including parenthesized bases like (Energy)^{(d-2)/2}) in \(...\)
            mixed = mixed.replace(/(?:\([A-Za-z0-9]+\)|\\[a-zA-Z]+(?:\{[^{}]*\})?|[A-Za-z0-9]+)(?:(?:\s*\\cdot\s*|[\/])?(?:\\[a-zA-Z]+(?:\{[^{}]*\})?|[A-Za-z0-9]+|[\^_]\{(?:[^{}]|\{[^{}]*\})+\}))+/g, (frag) => {
                if (!/[\\^_]/.test(frag)) return frag;
                return `\\(${frag}\\)`;
            });
            // Catch standalone Greek/LaTeX commands like \phi or \hbar not attached to ^/_
            mixed = mixed.replace(/(?<!\\\()(\\[a-zA-Z]+(?:\{[^{}]*\})?)(?![^{]*\\\))/g, (m, _cmd, offset, full) => {
                const before = full.slice(0, offset);
                const openCount = (before.match(/\\\(/g) || []).length;
                const closeCount = (before.match(/\\\)/g) || []).length;
                return openCount > closeCount ? m : `\\(${m}\\)`;
            });
            return mixed.replace(/(?<!\$)\$(?!\$)/g, '');
        }

        // Pure symbolic unit expression (e.g. "m^(-3/2)", "m^3*kg^-1*s^-2", "m^2 s^-1", "[mass]*[length]/[time]^2")
        let pureMath = normalizeExponents(unit);
        // Preserve visual separation between space-separated unit factors (e.g. "m^{2} s^{-1}" -> "m^{2}\; s^{-1}") before expanding '*' -> ' \cdot '
        pureMath = pureMath.replace(/(?<=[a-zA-Z0-9\}\)\]])\s+(?!(?:\\cdot|\\times)\b)(?=[a-zA-Z0-9\\\(\[])/g, '\\; ');
        pureMath = pureMath.replace(/\s+(?=\\(?:cdot|times)\b)|(?<=\\(?:cdot|times))\s+/g, ' ');
        pureMath = pureMath.replace(mulBetweenUnits, ' \\cdot ');
        return `\\(${pureMath}\\)`;
    },

    toggleVarEditForm(row, symbol, info) {
        const wrapper = row.querySelector('.symbol-content-wrapper');
        const scopeKey = this.getCustomizationScopeKey(symbol);
        const hasScopedCustom = Boolean(this.userCustomizations[scopeKey]);
        
        wrapper.innerHTML = `
            <div class="edit-var-form" style="display: flex; flex-direction: column; gap: 8px; width: 100%; padding: 4px 0; box-sizing: border-box;">
                <div style="display: flex; gap: 10px;">
                    <input type="text" class="edit-var-name" value="${info.name}" placeholder="Variable Name" style="flex: 2; padding: 4px 8px; background: #030712; border: 1px solid rgba(255,255,255,0.12); border-radius: 4px; color: #fff; font-size: 0.85rem; font-family: inherit; outline: none;">
                    <input type="text" class="edit-var-unit" value="${info.unit === 'dimensionless' || info.unit === 'operator' ? '' : (info.unit || '')}" placeholder="Unit (e.g. m/s)" style="flex: 1; padding: 4px 8px; background: #030712; border: 1px solid rgba(255,255,255,0.12); border-radius: 4px; color: #fff; font-size: 0.85rem; font-family: inherit; outline: none;">
                </div>
                <textarea class="edit-var-desc" rows="2" placeholder="Describe what this component represents..." style="width: 100%; padding: 6px 8px; background: #030712; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 4px; color: #fff; font-size: 0.82rem; font-family: inherit; line-height: 1.3; resize: vertical; outline: none; box-sizing: border-box;">${info.description || info.desc || ''}</textarea>
                <div style="display: flex; gap: 8px; justify-content: flex-end;">
                    ${hasScopedCustom ? '<button class="reset-var-btn" style="background: rgba(244,63,94,0.12); border: 1px solid rgba(244,63,94,0.35); color: #fda4af; padding: 3px 10px; border-radius: 4px; font-size: 0.76rem; cursor: pointer; margin-right: auto;">Reset Default</button>' : ''}
                    <button class="save-var-btn" style="background: var(--accent-default, #64ffda); border: none; color: #030712; padding: 3px 10px; border-radius: 4px; font-size: 0.76rem; font-weight: 600; cursor: pointer; transition: opacity 0.2s;">Save</button>
                    <button class="cancel-var-btn" style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); color: #fff; padding: 3px 10px; border-radius: 4px; font-size: 0.76rem; cursor: pointer; transition: background 0.2s;">Cancel</button>
                </div>
            </div>
        `;

        const saveBtn = wrapper.querySelector('.save-var-btn');
        const cancelBtn = wrapper.querySelector('.cancel-var-btn');
        const resetBtn = wrapper.querySelector('.reset-var-btn');

        if (resetBtn) {
            resetBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                delete this.userCustomizations[scopeKey];
                try {
                    localStorage.removeItem('physics_explainer_scoped_' + scopeKey);
                } catch (err) {}
                this.renderElementsBreakdown(this.currentLatex, this.officialVariables || {});
            });
        }

        saveBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const newName = wrapper.querySelector('.edit-var-name').value.trim() || symbol;
            const newUnit = wrapper.querySelector('.edit-var-unit').value.trim() || 'dimensionless';
            const newDesc = wrapper.querySelector('.edit-var-desc').value.trim() || '';

            const updatedInfo = {
                name: newName,
                unit: newUnit,
                description: newDesc,
                type: info.type
            };

            this.userCustomizations[scopeKey] = updatedInfo;
            try {
                localStorage.setItem('physics_explainer_scoped_' + scopeKey, JSON.stringify(updatedInfo));
            } catch (err) {
                console.warn('Could not write custom variable definitions to localStorage:', err);
            }

            const updatedRow = this.renderVariableRow(symbol, { ...updatedInfo, source: 'user' }, row);

            // Retypeset the row
            EquationExplainer.triggerTypeset([updatedRow]);
        });

        cancelBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const updatedRow = this.renderVariableRow(symbol, info, row);

            // Retypeset the row
            EquationExplainer.triggerTypeset([updatedRow]);
        });

        wrapper.querySelector('.edit-var-name').focus();
    },

    highlightSymbolInMath(symbol, active) {
        // Strip leading backslash for HTML text searching
        const cleanSymbol = symbol.startsWith('\\') ? symbol.substring(1) : symbol;
        
        // Find elements in preview box containing symbol
        const mathBox = document.getElementById('math-render-target');
        if (!mathBox) return;

        const elements = mathBox.querySelectorAll('mjx-container, svg, mjx-c, use, text');
        elements.forEach(el => {
            let matches = false;
            
            if (el.tagName === 'mjx-c' || el.tagName === 'text') {
                const cMatch = el.getAttribute('c');
                if (cMatch && cMatch.toLowerCase() === cleanSymbol.toLowerCase()) {
                    matches = true;
                } else if (el.textContent === cleanSymbol) {
                    matches = true;
                }
            } else if (el.tagName === 'use') {
                const href = el.getAttribute('href') || el.getAttribute('xlink:href') || '';
                if (href.toLowerCase().includes(cleanSymbol.toLowerCase())) {
                    matches = true;
                }
            }

            if (matches) {
                if (active) {
                    el.style.filter = 'drop-shadow(0 0 5px var(--accent-default, #64ffda))';
                    el.style.fill = 'var(--accent-default, #64ffda)';
                    el.style.stroke = 'var(--accent-default, #64ffda)';
                    el.style.strokeWidth = '10px';
                } else {
                    el.style.filter = '';
                    el.style.fill = '';
                    el.style.stroke = '';
                    el.style.strokeWidth = '';
                }
            }
        });
    },

    resetExplanation() {
        this.stopSandbox();
        this.stopSonification();
        
        if (this.mathPreviewCard) this.mathPreviewCard.style.display = 'none';
        this.explainerPlaceholder.style.display = 'flex';
        this.triggerTypeset([this.explainerPlaceholder]);
        if (this._launchpadPlateStates && Array.isArray(this._launchpadPlateStates)) {
            this._launchpadPlateStates.forEach((st) => st.sizePlate());
        }
        if (this.explainerNavTabs) this.explainerNavTabs.style.display = 'none';
        const chainEl = document.getElementById('hero-ancestry-chain');
        const downstreamBar = document.getElementById('hero-ancestry-downstream');
        const variantsBar = document.getElementById('ee-notation-variants-bar');
        if (chainEl) chainEl.style.display = 'none';
        if (downstreamBar) downstreamBar.style.display = 'none';
        if (variantsBar) {
            variantsBar.style.display = 'none';
            variantsBar.innerHTML = '';
        }
        if (this.tabPanes) {
            this.tabPanes.forEach(pane => pane.style.display = 'none');
        }
        this.officialBreakdown.style.display = 'none';
        this.symbolsBreakdown.style.display = 'none';
        if (this.modifiersSection) this.modifiersSection.style.display = 'none';
        if (this.modifiersList) this.modifiersList.innerHTML = '';
        this.topologicalBridges.style.display = 'none';
        if (this.conceptualIntroCard) this.conceptualIntroCard.style.display = 'none';
        if (this.aiScenariosSection) this.aiScenariosSection.style.display = 'none';
        if (this.aiSimulationCard) this.aiSimulationCard.style.display = 'none';
        
        this.formulaTitle.textContent = 'Selecting Equation...';
        if (this.formulaBadge) {
            this.formulaBadge.className = 'badge-status badge-unregistered';
            this.formulaBadge.textContent = 'Live Analysis';
        }
        if (this.solverRedirectContainer) {
            this.solverRedirectContainer.style.display = 'none';
        }
    },

    setupSolverLink(latex) {
        // Deprecated: standalone dimensional solver removed in favor of upcoming integrated lab tools workbench
    },

    initLaunchpadLabPlates() {
        if (typeof document === 'undefined' || !document.querySelectorAll) return;
        const canvases = Array.from(document.querySelectorAll('.ee-lab-canvas[data-lab-plate]') || []);
        if (!canvases.length) return;

        const PLATE_RENDERERS = {
            universe_graph(pCtx, w, h, t, active) {
                const tiers = [
                    [{ x: w * 0.12, y: h * 0.34 }, { x: w * 0.12, y: h * 0.68 }],
                    [{ x: w * 0.37, y: h * 0.22 }, { x: w * 0.37, y: h * 0.52 }, { x: w * 0.37, y: h * 0.8 }],
                    [{ x: w * 0.63, y: h * 0.28 }, { x: w * 0.63, y: h * 0.66 }],
                    [{ x: w * 0.88, y: h * 0.36 }, { x: w * 0.88, y: h * 0.7 }],
                ];
                const dagEdges = [
                    [tiers[0][0], tiers[1][0]], [tiers[0][0], tiers[1][1]], [tiers[0][1], tiers[1][1]],
                    [tiers[0][1], tiers[1][2]], [tiers[1][0], tiers[2][0]], [tiers[1][1], tiers[2][0]],
                    [tiers[1][1], tiers[2][1]], [tiers[1][2], tiers[2][1]], [tiers[2][0], tiers[3][0]],
                    [tiers[2][0], tiers[3][1]], [tiers[2][1], tiers[3][1]],
                ];
                dagEdges.forEach(([a, b]) => {
                    const mx = (a.x + b.x) * 0.5;
                    pCtx.beginPath();
                    pCtx.moveTo(a.x, a.y);
                    pCtx.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y);
                    pCtx.strokeStyle = 'rgba(52, 211, 153, 0.18)';
                    pCtx.lineWidth = 1.05;
                    pCtx.stroke();
                });
                const altRoute = active && Math.floor((t * 0.55) % 2) === 1;
                const pathNodes = altRoute
                    ? [tiers[0][1], tiers[1][1], tiers[2][1], tiers[3][1]]
                    : [tiers[0][0], tiers[1][1], tiers[2][0], tiers[3][0]];
                for (let i = 0; i < pathNodes.length - 1; i++) {
                    const a = pathNodes[i], b = pathNodes[i + 1], mx = (a.x + b.x) * 0.5;
                    pCtx.beginPath();
                    pCtx.moveTo(a.x, a.y);
                    pCtx.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y);
                    pCtx.strokeStyle = '#34d399';
                    pCtx.lineWidth = 2.0;
                    pCtx.stroke();
                }
                if (active) {
                    const prog = (t * 1.35) % 3;
                    const seg = Math.min(2, Math.floor(prog)), u = prog - seg;
                    const a = pathNodes[seg], b = pathNodes[seg + 1], mx = (a.x + b.x) * 0.5, inv = 1 - u;
                    const px = inv * inv * inv * a.x + 3 * inv * inv * u * mx + 3 * inv * u * u * mx + u * u * u * b.x;
                    const py = inv * inv * inv * a.y + 3 * inv * inv * u * a.y + 3 * inv * u * u * b.y + u * u * u * b.y;
                    pCtx.beginPath();
                    pCtx.arc(px, py, 3.1, 0, Math.PI * 2);
                    pCtx.fillStyle = '#ecfdf5';
                    pCtx.fill();
                }
                tiers.forEach((col) => col.forEach((n) => {
                    const onPath = pathNodes.includes(n);
                    pCtx.beginPath();
                    pCtx.arc(n.x, n.y, onPath ? 4.1 : 2.8, 0, Math.PI * 2);
                    pCtx.fillStyle = onPath ? '#6ee7b7' : 'rgba(52, 211, 153, 0.38)';
                    pCtx.fill();
                }));
            },

            notation(pCtx, w, h, t, active) {
                const cols = [
                    { x: w * 0.2, title: 'VECTOR', eq: '∇ × B − ∂E/∂t' },
                    { x: w * 0.5, title: 'TENSOR', eq: '∂_μ F^μν = μ₀J^ν' },
                    { x: w * 0.8, title: 'FORMS', eq: 'd⋆F = μ₀ J' },
                ];
                const litIdx = active ? Math.floor((t * 1.4) % 3) : 1;
                pCtx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
                pCtx.lineWidth = 1.1;
                pCtx.beginPath();
                pCtx.moveTo(w * 0.29, h * 0.52);
                pCtx.lineTo(w * 0.39, h * 0.52);
                pCtx.moveTo(w * 0.61, h * 0.52);
                pCtx.lineTo(w * 0.71, h * 0.52);
                pCtx.stroke();

                pCtx.textAlign = 'center';
                cols.forEach((c, idx) => {
                    const lit = idx === litIdx;
                    pCtx.font = '700 8.5px "Space Grotesk", sans-serif';
                    pCtx.fillStyle = lit ? '#38bdf8' : 'rgba(148, 163, 184, 0.65)';
                    pCtx.fillText(c.title, c.x, h * 0.32);
                    pCtx.font = '600 10.5px "Space Grotesk", monospace';
                    pCtx.fillStyle = lit ? '#f8fafc' : 'rgba(203, 213, 225, 0.65)';
                    pCtx.fillText(c.eq, c.x, h * 0.58);
                });
                pCtx.textAlign = 'left';
            },

            legendre(pCtx, w, h, t, active) {
                const leftCx = w * 0.27, baseY = h * 0.78, spanW = w * 0.17, curveH = h * 0.56;
                pCtx.beginPath();
                for (let s = -24; s <= 24; s++) {
                    const u = s / 24;
                    const x = leftCx + u * spanW, y = baseY - u * u * curveH;
                    if (s === -24) pCtx.moveTo(x, y);
                    else pCtx.lineTo(x, y);
                }
                pCtx.strokeStyle = '#a78bfa';
                pCtx.lineWidth = 1.9;
                pCtx.stroke();

                const phase = active ? t * 1.9 : 0.75;
                const u0 = 0.68 * Math.cos(phase);
                const tx = leftCx + u0 * spanW, ty = baseY - u0 * u0 * curveH;
                const slope = (-2 * u0 * curveH) / spanW;
                pCtx.beginPath();
                pCtx.moveTo(tx - 24, ty - slope * 24);
                pCtx.lineTo(tx + 24, ty + slope * 24);
                pCtx.strokeStyle = '#ddd6fe';
                pCtx.lineWidth = 1.35;
                pCtx.stroke();

                const rightCx = w * 0.74, rightCy = h * 0.5;
                [0.48, 0.78, 1.06].forEach((s, idx) => {
                    pCtx.beginPath();
                    pCtx.ellipse(rightCx, rightCy, w * 0.14 * s, h * 0.31 * s, 0, 0, Math.PI * 2);
                    pCtx.strokeStyle = idx === 1 ? 'rgba(167, 139, 250, 0.85)' : 'rgba(167, 139, 250, 0.28)';
                    pCtx.lineWidth = idx === 1 ? 1.7 : 1.05;
                    pCtx.stroke();
                });
                pCtx.beginPath();
                pCtx.arc(rightCx + Math.sin(phase) * (w * 0.14 * 0.78), rightCy - Math.cos(phase) * (h * 0.31 * 0.78), 3.4, 0, Math.PI * 2);
                pCtx.fillStyle = '#ede9fe';
                pCtx.fill();
            },
        };

        this._launchpadPlateStates = canvases.map((cEl) => {
            if (!cEl || !cEl.getContext) return { sizePlate() {} };
            const key = cEl.getAttribute('data-lab-plate') || '';
            const renderer = PLATE_RENDERERS[key];
            const parentItem = cEl.closest ? cEl.closest('.ee-lab-item') : null;
            const pCtx = cEl.getContext('2d');
            const state = { w: 380, h: 92, active: false, raf: null, tOffset: 0, lastStart: 0 };

            function drawPlate(tSec) {
                if (!renderer || !pCtx) return;
                pCtx.clearRect(0, 0, state.w, state.h);
                renderer(pCtx, state.w, state.h, tSec, state.active);
            }

            function sizePlate() {
                if (!cEl.parentElement || !cEl.parentElement.getBoundingClientRect) return;
                const rect = cEl.parentElement.getBoundingClientRect();
                if (rect.width < 10 || rect.height < 10) return;
                const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
                state.w = rect.width;
                state.h = rect.height;
                cEl.width = Math.round(state.w * dpr);
                cEl.height = Math.round(state.h * dpr);
                pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
                drawPlate(state.tOffset);
            }

            function stepPlate(now) {
                if (!state.active || (typeof document !== 'undefined' && document.hidden)) {
                    state.raf = null;
                    return;
                }
                drawPlate(state.tOffset + (now - state.lastStart) * 0.001);
                state.raf = requestAnimationFrame(stepPlate);
            }

            function ignite() {
                if (state.active) return;
                state.active = true;
                state.lastStart = performance.now();
                if (!state.raf) state.raf = requestAnimationFrame(stepPlate);
            }

            function extinguish() {
                if (!state.active) return;
                state.tOffset += (performance.now() - state.lastStart) * 0.001;
                state.active = false;
                if (state.raf) {
                    cancelAnimationFrame(state.raf);
                    state.raf = null;
                }
                drawPlate(state.tOffset);
            }

            if (parentItem && parentItem.addEventListener) {
                parentItem.addEventListener('mouseenter', ignite);
                parentItem.addEventListener('mouseleave', extinguish);
                parentItem.addEventListener('focusin', ignite);
                parentItem.addEventListener('focusout', extinguish);
            }

            state.sizePlate = sizePlate;
            sizePlate();
            return state;
        });

        if (typeof window !== 'undefined' && window.addEventListener) {
            window.addEventListener('resize', () => {
                this._launchpadPlateStates.forEach((st) => st.sizePlate());
            });
        }
    },

    /* ==========================================================================
       INTERACTIVE SIMULATIONS & SONIFICATION (Delegated to ExplainerSimulations)
       ========================================================================== */

    initSandbox(latex, variables) {
        if (window.ExplainerSimulations && window.ExplainerSimulations.initSandbox) {
            return window.ExplainerSimulations.initSandbox.call(this, latex, variables);
        }
    },

    stopSandbox() {
        if (window.ExplainerSimulations && window.ExplainerSimulations.stopSandbox) {
            return window.ExplainerSimulations.stopSandbox.call(this);
        }
    },

    toggleSonification() {
        if (window.ExplainerSimulations && window.ExplainerSimulations.toggleSonification) {
            return window.ExplainerSimulations.toggleSonification.call(this);
        }
    },

    stopSonification() {
        if (window.ExplainerSimulations && window.ExplainerSimulations.stopSonification) {
            return window.ExplainerSimulations.stopSonification.call(this);
        }
    },

    /* ==========================================================================
       CURATION WORKSPACE & MULTI-TIER RBAC (Delegated to ExplainerCurator)
       ========================================================================== */

    initCuratorDrawer() {
        if (window.ExplainerCurator && window.ExplainerCurator.initCuratorDrawer) {
            return window.ExplainerCurator.initCuratorDrawer.call(this);
        }
    },

    openCuratorDrawer() {
        if (window.ExplainerCurator && window.ExplainerCurator.openCuratorDrawer) {
            return window.ExplainerCurator.openCuratorDrawer.call(this);
        }
    },

    closeCuratorDrawer() {
        if (window.ExplainerCurator && window.ExplainerCurator.closeCuratorDrawer) {
            return window.ExplainerCurator.closeCuratorDrawer.call(this);
        }
    }
};

// Synchronize sub-modules in browser and Node/CLI environments
if (typeof window !== 'undefined') {
    if (window.ExplainerDictionary) Object.assign(EquationExplainer, window.ExplainerDictionary);
    if (window.ExplainerTokenizer) Object.assign(EquationExplainer, window.ExplainerTokenizer);
    if (window.ExplainerCards) Object.assign(EquationExplainer, window.ExplainerCards);
    if (window.ExplainerSimulations) Object.assign(EquationExplainer, window.ExplainerSimulations);
    if (window.ExplainerCurator) Object.assign(EquationExplainer, window.ExplainerCurator);
    window.EquationExplainer = EquationExplainer;
} else if (typeof require === 'function') {
    try { Object.assign(EquationExplainer, require('./explainer_dictionary.js')); } catch (e) {}
    try { Object.assign(EquationExplainer, require('./explainer_tokenizer.js')); } catch (e) {}
    try { Object.assign(EquationExplainer, require('./explainer_cards.js')); } catch (e) {}
    try { Object.assign(EquationExplainer, require('./explainer_curator.js')); } catch (e) {}
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquationExplainer;
}

// Start initialization
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => EquationExplainer.init());
    } else {
        EquationExplainer.init();
    }
}

