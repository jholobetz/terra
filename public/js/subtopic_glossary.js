/**
 * Physics Lab — Subtopic Variable Hover Glossary & Static SVG Accessibility (subtopic_glossary.js)
 * Hydrates screen-reader LaTeX labels and variable hover/click cards on /physics/subtopic/*.
 */
(function() {
    'use strict';

    const CONTEXTUAL_PHYSICS_TERMS = {
        'M_SUSY': {
            symbol: 'M_{\\text{SUSY}}',
            display_symbol: 'M_SUSY',
            name: 'Supersymmetry Breaking Scale',
            unit: 'GeV',
            description: 'The mass-energy scale at which supersymmetry is spontaneously broken, governing superpartner mass splittings and gravitino coupling in MSSM and supergravity.'
        },
        'tau_G': {
            symbol: '\\tau_G',
            display_symbol: '\\tau_G',
            name: 'Diosi-Penrose Collapse Time',
            unit: 's',
            description: 'The characteristic timescale (\\tau_G \\approx \\hbar / \\Delta E_G) for gravitational self-energy instability to induce spontaneous, objective wave function reduction.'
        },
        'Delta_E_G': {
            symbol: '\\Delta E_G',
            display_symbol: '\\Delta E_G',
            name: 'Gravitational Self-Energy Difference',
            unit: 'J',
            description: 'The difference in gravitational self-energy between superposed spatial mass distributions driving objective wave function collapse.'
        },
        'R_0': {
            symbol: 'R_0',
            display_symbol: 'R_0',
            name: 'Regularization Cutoff Parameter',
            unit: 'm',
            description: 'Spatial cutoff radius (typically nucleon size) regularizing the continuous mass density operator to prevent ultraviolet self-energy divergence.'
        },
        'g_kahler': {
            symbol: 'g_{i\\bar{j}}',
            display_symbol: 'g_{i\\bar{j}}',
            name: 'Kahler Metric Tensor',
            unit: 'dimensionless',
            description: 'Hermitian metric tensor on a complex Kahler manifold defining holomorphic line elements and symplectic geometry.'
        },
        'g_ij': {
            symbol: 'g_{ij}',
            display_symbol: 'g_{ij}',
            name: 'Spatial Metric Tensor',
            unit: 'dimensionless',
            description: 'Symmetric rank-2 spatial metric tensor defining infinitesimal proper distances and inner products in curvilinear or Riemannian coordinates.'
        },
        'g_munu': {
            symbol: 'g_{\\mu\\nu}',
            display_symbol: 'g_{\\mu\\nu}',
            name: 'Spacetime Metric Tensor',
            unit: 'dimensionless',
            description: 'The fundamental rank-2 symmetric metric tensor of general relativity defining spacetime curvature, proper intervals, and gravitational field geometry.'
        },
        'kappa': {
            symbol: '\\kappa',
            display_symbol: '\\kappa',
            name: 'Physical Coupling / Curvature Parameter',
            unit: 'context-dependent',
            description: 'Denotes surface gravity, Einstein\'s gravitational constant (8\\pi G/c^4), thermal conductivity, spring coupling, or geometric curvature depending on domain.'
        },
        'A_mu': {
            symbol: 'A_\\mu',
            display_symbol: 'A_\\mu',
            name: 'Gauge Connection 1-Form',
            unit: 'V·s/m',
            description: 'Gauge potential 1-form mediating local gauge interactions across principal fiber bundles in Maxwell and Yang-Mills theories.'
        },
        'F_munu': {
            symbol: 'F_{\\mu\\nu}',
            display_symbol: 'F_{\\mu\\nu}',
            name: 'Field Strength Curvature Tensor',
            unit: 'V/m or T',
            description: 'The curvature 2-form of the gauge connection representing the field strength tensor in electrodynamics and gauge theories.'
        }
    };

    function initSubtopicGlossary() {
        const mainProse = document.getElementById('subtopic-main-prose');

        if (mainProse) {
            mainProse.querySelectorAll('svg[data-tex]').forEach(function(svg) {
                if (svg.hasAttribute('data-diagram')) return;
                const rawTex = svg.getAttribute('data-tex');
                if (rawTex && !svg.hasAttribute('aria-label')) {
                    svg.setAttribute('role', 'img');
                    svg.setAttribute('aria-label', rawTex);
                }
            });
        }

        let domainSlug = '';
        const dataScript = document.getElementById('subtopic-vars-data');
        if (dataScript) {
            domainSlug = dataScript.getAttribute('data-domain') || '';
            if (!window.SUBTOPIC_VARIABLES || Object.keys(window.SUBTOPIC_VARIABLES).length === 0) {
                try {
                    window.SUBTOPIC_VARIABLES = JSON.parse(dataScript.textContent || '{}') || {};
                } catch (err) {
                    window.SUBTOPIC_VARIABLES = {};
                }
            }
        }

        const vars = window.SUBTOPIC_VARIABLES || {};
        const hoverCard = document.getElementById('var-hover-card');
        if (!hoverCard || Object.keys(vars).length === 0) return;

        const cardSym = document.getElementById('var-card-symbol');
        const cardUnit = document.getElementById('var-card-unit');
        const cardName = document.getElementById('var-card-name');
        const cardDesc = document.getElementById('var-card-desc');
        const cardEqsList = document.getElementById('var-card-eqs-list');

        let isOverNode = false;
        let isOverCard = false;

        function updateCardVisibility() {
            hoverCard.style.display = (isOverNode || isOverCard) ? 'block' : 'none';
        }

        hoverCard.addEventListener('mouseenter', function() {
            isOverCard = true;
            updateCardVisibility();
        });

        hoverCard.addEventListener('mouseleave', function() {
            isOverCard = false;
            updateCardVisibility();
        });

        function getSymbolKeyFromTex(tex) {
            if (!tex) return null;
            let clean = tex.trim();
            if (clean.includes('=') || clean.includes('\\int') || clean.includes('\\sum') || clean.includes('\\prod') || clean.includes('\\frac')) {
                return null;
            }

            if (tex.includes('M_{\\text{SUSY}}') || tex.includes('M_{\\mathrm{SUSY}}') || tex.includes('M_{SUSY}') || tex.includes('M_{\\text{susy}}')) return 'M_SUSY';
            if (tex.includes('\\tau_G') || tex.includes('\\tau_g') || tex.includes('\\tau_{G}')) return 'tau_G';
            if (tex.includes('\\Delta E_G') || tex.includes('\\Delta E_{G}')) return 'Delta_E_G';
            if (tex.includes('R_0') || tex.includes('R_{0}')) return 'R_0';
            if (tex.includes('g_{i\\bar{j}}') || tex.includes('g_{i\\bar{j}')) return 'g_kahler';
            if (tex.includes('g_{ij}')) return 'g_ij';
            if (tex.includes('g_{\\mu\\nu}') || tex.includes('g_{\\mu \\nu}')) return 'g_munu';
            if (tex.includes('A_\\mu') || tex.includes('A_{\\mu}')) return 'A_mu';
            if (tex.includes('F_{\\mu\\nu}') || tex.includes('F_{\\mu \\nu}')) return 'F_munu';

            clean = clean.replace(/\\(mathbf|vec|hat|tilde|mathrm|boldsymbol)\{([^}]+)\}/g, '$2');
            clean = clean.replace(/[\$\\{\}]/g, '').trim();
            if (/^-?\d+(\.\d+)?$/.test(clean)) return null;

            if (vars[clean]) return clean;
            if (CONTEXTUAL_PHYSICS_TERMS[clean]) return clean;

            if (clean.includes('_')) {
                const parts = clean.split('_');
                const base = parts[0];
                const sub = parts[1];
                if (/^[ijkxyz123]$/i.test(sub) && vars[base]) {
                    return base;
                }
            }
            return null;
        }

        function buildExplainerHref(eq) {
            const rawEq = (eq && eq.equation) ? String(eq.equation) : '';
            const eqId = (eq && eq.id) ? String(eq.id).trim() : '';
            const domParam = domainSlug ? '&domain=' + encodeURIComponent(domainSlug) : '';
            if (eqId) {
                return '/physics/equation-explainer?id=' + encodeURIComponent(eqId) + domParam;
            }
            return '/physics/equation-explainer?latex=' + encodeURIComponent(rawEq) + domParam;
        }

        function populateHoverCard(data, symKey) {
            const rawSym = data.symbol || data.display_symbol || symKey;
            const formattedSym = (rawSym.indexOf('\\(') !== -1 || rawSym.indexOf('$') !== -1) ? rawSym : '\\(' + rawSym + '\\)';
            cardSym.innerHTML = formattedSym;
            cardUnit.textContent = data.unit ? '[' + data.unit + ']' : '';
            cardName.textContent = data.name || symKey;
            cardDesc.textContent = data.description || '';

            cardEqsList.innerHTML = '';
            if (data.equations && data.equations.length > 0) {
                data.equations.forEach(function(eq) {
                    const item = document.createElement('div');
                    item.className = 'st-var-card-eq-item';

                    const head = document.createElement('div');
                    head.className = 'st-var-card-eq-head';

                    const titleSpan = document.createElement('span');
                    titleSpan.textContent = ((eq && eq.title) ? eq.title : 'Identity') + ':';

                    const link = document.createElement('a');
                    link.className = 'explainer-link-btn';
                    link.href = buildExplainerHref(eq);
                    link.textContent = 'Inspect →';

                    head.appendChild(titleSpan);
                    head.appendChild(link);

                    const mathDiv = document.createElement('div');
                    mathDiv.className = 'st-var-card-eq-math';
                    const rawEq = (eq && eq.equation) ? String(eq.equation) : '';
                    mathDiv.innerHTML = (rawEq.indexOf('\\(') !== -1 || rawEq.indexOf('$') !== -1) ? rawEq : '\\(' + rawEq + '\\)';

                    item.appendChild(head);
                    item.appendChild(mathDiv);
                    cardEqsList.appendChild(item);
                });
            } else {
                const empty = document.createElement('span');
                empty.className = 'st-var-card-empty';
                empty.textContent = 'No specific identities listed';
                cardEqsList.appendChild(empty);
            }

            if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
                window.MathJax.typesetPromise([cardSym, cardEqsList]).catch(function() {});
            } else if (typeof window.ensureMathJax === 'function') {
                window.ensureMathJax().then(function(mj) {
                    if (mj && typeof mj.typesetPromise === 'function') {
                        return mj.typesetPromise([cardSym, cardEqsList]);
                    }
                }).catch(function() {});
            }
        }

        function positionCardNearNode(node) {
            const rect = node.getBoundingClientRect();
            const clampedLeft = Math.min(rect.left + window.scrollX, window.innerWidth + window.scrollX - 324);
            hoverCard.style.left = Math.max(12, clampedLeft) + 'px';
            hoverCard.style.top = (rect.bottom + window.scrollY + 8) + 'px';
        }

        if (mainProse) {
            const mathNodes = mainProse.querySelectorAll('svg[data-tex], [data-tex]');
            mathNodes.forEach(function(node) {
                if (node.closest('.formula-card, .equation-card, .math-display, .display-math, [display="true"], [data-display="1"], .physics-diagram')) {
                    return;
                }

                const tex = node.getAttribute('data-tex');
                const symKey = getSymbolKeyFromTex(tex);
                const varData = (symKey && vars[symKey]) ? vars[symKey] : (symKey && CONTEXTUAL_PHYSICS_TERMS[symKey] ? CONTEXTUAL_PHYSICS_TERMS[symKey] : null);

                if (symKey && varData) {
                    node.classList.add('var-math-token');
                    node.setAttribute('data-sym', symKey);

                    node.addEventListener('mouseenter', function() {
                        populateHoverCard(varData, symKey);
                        isOverNode = true;
                        updateCardVisibility();
                        positionCardNearNode(node);
                    });

                    node.addEventListener('mouseleave', function() {
                        isOverNode = false;
                        setTimeout(updateCardVisibility, 150);
                    });

                    node.addEventListener('click', function(e) {
                        e.preventDefault();
                        e.stopPropagation();
                        populateHoverCard(varData, symKey);
                        isOverNode = true;
                        updateCardVisibility();
                        positionCardNearNode(node);
                    });
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSubtopicGlossary);
    } else {
        initSubtopicGlossary();
    }
})();
