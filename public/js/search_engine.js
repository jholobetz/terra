/**
 * Physics Lab — Cmd+K Scientific Command Palette (search_engine.js)
 * Grouped entity search across Treatises, Canonical Equations (with MathJax previews),
 * Simulations & CAS Workbenches, and Fundamental Constants & Symbols.
 */
document.addEventListener('DOMContentLoaded', () => {
    const trigger = document.getElementById('search-modal-trigger');
    const modal = document.getElementById('search-modal');
    const input = document.getElementById('modal-search-input');
    const results = document.getElementById('modal-search-results');
    const scopeBar = document.getElementById('modal-search-scopes');
    const countEl = document.getElementById('sp-result-count');
    const closeBtn = modal ? modal.querySelector('.close-modal-btn') : null;
    const backdrop = modal ? modal.querySelector('.search-modal-backdrop') : null;

    if (!modal || !input || !results) return;

    const SCOPES = ['all', 'treatise', 'formula', 'lab', 'reference'];
    const QUICK_JUMPS = [
        {
            title: 'The Simulations Observatory',
            badge: '17 Real-Time Solvers',
            desc: 'WebGL2 Kerr black hole raytracer, RK4 chaos, FDTD tunneling, and vortex wakes',
            url: '/physics/simulations'
        },
        {
            title: 'The Unified Physics Laboratory',
            badge: 'SymPy CAS Cockpit',
            desc: '6 physical systems coupled across 5 theoretical formalism prisms',
            url: '/physics/lab-tools'
        },
        {
            title: 'The Equation Explainer',
            badge: 'LaTeX AST & Proofs',
            desc: 'Dissect any formula into variable roles, SI dimensions, and derivations',
            url: '/physics/equation-explainer'
        },
        {
            title: 'Physics Universe Graph',
            badge: 'Derivation DAG',
            desc: 'Navigate parent-child lineage and shortest-path derivations sitewide',
            url: '/physics/universe-graph'
        },
        {
            title: 'Fundamental Physical Constants',
            badge: 'NIST CODATA 2022',
            desc: 'Exact SI defining constants, gravitational & electroweak couplings',
            url: '/physics/constants'
        },
        {
            title: 'Symbols & Manifold Lexicon',
            badge: 'Covariant Notation',
            desc: 'Standard field variables, metric indices, and differential operators',
            url: '/physics/symbols'
        }
    ];
    const EXAMPLE_QUERIES = [
        { label: 'Kerr Metric', query: 'Kerr Metric' },
        { label: 'Noether', query: 'Noether' },
        { label: 'Schrödinger', query: 'Schrödinger' },
        { label: 'Double Pendulum', query: 'Double Pendulum' },
        { label: '\\nabla \\times \\mathbf{B}', query: '\\nabla \\times \\mathbf{B}' },
        { label: 'ħ', query: 'ħ' }
    ];

    let activeScope = 'all';
    let searchData = null;
    let highlightedIndex = -1;
    let resultItems = [];
    let activeSearchController = null;
    let debounceTimer = null;

    function escHtml(val) {
        return String(val ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function escSnippet(val) {
        const raw = String(val ?? '');
        const OPEN = '\uE000MARK_O\uE001';
        const CLOSE = '\uE000MARK_C\uE001';
        const tokenized = raw.replace(/<mark>/gi, OPEN).replace(/<\/mark>/gi, CLOSE);
        return escHtml(tokenized).split(OPEN).join('<mark>').split(CLOSE).join('</mark>');
    }

    function formatPath(pathArray) {
        if (!pathArray || !Array.isArray(pathArray)) return '';
        return pathArray.map(slug =>
            String(slug).split('-')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ')
        ).join(' › ');
    }

    function setFooterCount(text) {
        if (countEl) countEl.textContent = text;
    }

    function syncResultItems(selectFirst) {
        resultItems = Array.from(results.querySelectorAll('.modal-search-item'));
        highlightedIndex = (selectFirst && resultItems.length > 0) ? 0 : -1;
        updateHighlight();
    }

    function updateHighlight() {
        resultItems.forEach((item, index) => {
            if (index === highlightedIndex) {
                item.classList.add('highlighted');
                item.scrollIntoView({ block: 'nearest' });
            } else {
                item.classList.remove('highlighted');
            }
        });
    }

    function renderZeroQueryPalette() {
        const chipsHtml = EXAMPLE_QUERIES.map(c =>
            `<button type="button" class="sp-example-chip" data-example-query="${escHtml(c.query)}">${escHtml(c.label)}</button>`
        ).join('');

        const jumpsHtml = QUICK_JUMPS.map(j => `
            <a href="${escHtml(j.url)}" class="modal-search-item sp-quick-jump-item">
                <div class="modal-search-item-header">
                    <span class="modal-search-item-title">${escHtml(j.title)}</span>
                    <span class="modal-search-item-badge modal-badge--lab">${escHtml(j.badge)}</span>
                </div>
                <div class="modal-search-item-path">
                    <span>${escHtml(j.desc)}</span>
                </div>
            </a>
        `).join('');

        results.innerHTML = `
            <div class="sp-zero-state">
                <div class="sp-group-section">
                    <div class="sp-group-header">
                        <span class="sp-group-title">Try Searching</span>
                    </div>
                    <div class="sp-example-chips">${chipsHtml}</div>
                </div>
                <div class="sp-group-section">
                    <div class="sp-group-header">
                        <span class="sp-group-title">Quick Jump Instruments</span>
                    </div>
                    <div class="sp-quick-jumps-grid">${jumpsHtml}</div>
                </div>
            </div>
        `;
        setFooterCount('Command Palette');
        syncResultItems(false);
    }

    function setScope(nextScope) {
        if (!SCOPES.includes(nextScope)) nextScope = 'all';
        activeScope = nextScope;
        if (scopeBar) {
            scopeBar.querySelectorAll('.sp-scope-pill').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-scope') === activeScope);
            });
        }
        const q = input.value.trim();
        if (q.length > 0) {
            performSearch(q);
        } else {
            renderZeroQueryPalette();
        }
    }

    function openModal() {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        if (input.value.trim() === '') {
            renderZeroQueryPalette();
        }
        setTimeout(() => input.focus(), 30);
    }

    function closeModal() {
        if (activeSearchController) {
            activeSearchController.abort();
            activeSearchController = null;
        }
        modal.classList.remove('active');
        document.body.style.overflow = '';
        input.value = '';
        activeScope = 'all';
        if (scopeBar) {
            scopeBar.querySelectorAll('.sp-scope-pill').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-scope') === 'all');
            });
        }
        renderZeroQueryPalette();
    }

    if (trigger) trigger.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (backdrop) backdrop.addEventListener('click', closeModal);

    if (scopeBar) {
        scopeBar.addEventListener('click', (e) => {
            const pill = e.target.closest('.sp-scope-pill');
            if (!pill) return;
            setScope(pill.getAttribute('data-scope') || 'all');
            input.focus();
        });
    }

    results.addEventListener('click', (e) => {
        const chip = e.target.closest('.sp-example-chip');
        if (chip) {
            const q = chip.getAttribute('data-example-query') || '';
            input.value = q;
            input.focus();
            performSearch(q);
        }
    });

    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (modal.classList.contains('active')) {
                closeModal();
            } else {
                openModal();
            }
            return;
        }
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal();
        }
    });

    input.addEventListener('keydown', (e) => {
        if (!modal.classList.contains('active')) return;

        if (e.key === 'Tab') {
            e.preventDefault();
            const idx = SCOPES.indexOf(activeScope);
            const nextIdx = e.shiftKey
                ? (idx - 1 + SCOPES.length) % SCOPES.length
                : (idx + 1) % SCOPES.length;
            setScope(SCOPES[nextIdx]);
            return;
        }

        if (resultItems.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            highlightedIndex = (highlightedIndex + 1) % resultItems.length;
            updateHighlight();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            highlightedIndex = highlightedIndex <= 0 ? resultItems.length - 1 : highlightedIndex - 1;
            updateHighlight();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const activeIndex = highlightedIndex >= 0 ? highlightedIndex : 0;
            if (resultItems[activeIndex]) {
                resultItems[activeIndex].click();
            }
        }
    });

    function typesetSearchResults() {
        if (window.hasUnrenderedMath && !window.hasUnrenderedMath(results)) return;
        if (window.MathJax && window.MathJax.typesetPromise) {
            window.MathJax.typesetPromise([results]).catch(() => {});
        } else if (typeof window.ensureMathJax === 'function') {
            window.ensureMathJax().then(mj => {
                if (mj && mj.typesetPromise) {
                    mj.typesetPromise([results]).catch(() => {});
                }
            }).catch(() => {});
        }
    }

    function sanitizePreviewTex(tex) {
        if (!tex) return '';
        const str = String(tex).trim();
        if (str === '' || str.startsWith('<svg')) return '';
        return str.length > 180 ? str.slice(0, 177) + ' \\dots' : str;
    }

    function badgeInfoForItem(m) {
        const t = String(m.type || '').toLowerCase();
        if (t === 'simulation') {
            return { label: m.badge || 'Simulation', cls: 'modal-badge--lab' };
        }
        if (t === 'workbench') {
            return { label: m.badge || 'Workbench', cls: 'modal-badge--lab' };
        }
        if (t === 'topic') {
            return { label: 'Discipline Hub', cls: 'modal-badge--topic' };
        }
        if (t === 'subtopic') {
            return { label: 'Treatise', cls: 'modal-badge--treatise' };
        }
        if (t === 'formula') {
            return { label: 'Canonical Equation', cls: 'modal-badge--formula' };
        }
        if (t === 'constant') {
            return { label: m.value ? m.value : 'Constant', cls: 'modal-badge--ref' };
        }
        if (t === 'symbol') {
            return { label: m.value ? `[${m.value}]` : 'Symbol', cls: 'modal-badge--ref' };
        }
        return { label: m.type || 'Match', cls: '' };
    }

    function renderResultRow(m) {
        const badge = badgeInfoForItem(m);
        const eqTex = sanitizePreviewTex(m.equation || '');
        const symTex = sanitizePreviewTex(m.symbol || '');

        let mathBlock = '';
        if (eqTex && (m.type === 'formula' || m.type === 'simulation' || m.type === 'workbench')) {
            mathBlock = `<div class="sp-item-math">\\( \\displaystyle ${escHtml(eqTex)} \\)</div>`;
        }

        const inlineSym = symTex
            ? `<span class="sp-item-sym">\\( ${escHtml(symTex)} \\)</span>`
            : '';

        const snippetHtml = m.snippet
            ? `<div class="modal-search-item-path"><span>${escSnippet(m.snippet)}</span></div>`
            : '';

        return `
            <a href="${escHtml(m.url)}" class="modal-search-item" data-result-type="${escHtml(m.type || '')}">
                <div class="modal-search-item-header">
                    <span class="modal-search-item-title">${escHtml(m.title)}${inlineSym}</span>
                    <span class="modal-search-item-badge ${badge.cls}">${escHtml(badge.label)}</span>
                </div>
                ${mathBlock}
                ${snippetHtml}
            </a>
        `;
    }

    function renderGroupedResults(items) {
        const groups = [
            {
                key: 'labs',
                title: 'Simulations & Lab Workbenches',
                items: items.filter(m => m.type === 'simulation' || m.type === 'workbench')
            },
            {
                key: 'treatises',
                title: 'Disciplines & Treatises',
                items: items.filter(m => m.type === 'topic' || m.type === 'subtopic')
            },
            {
                key: 'formulas',
                title: 'Canonical Equations',
                items: items.filter(m => m.type === 'formula')
            },
            {
                key: 'references',
                title: 'Constants & Symbols',
                items: items.filter(m => m.type === 'constant' || m.type === 'symbol')
            }
        ];

        const nonEmpty = groups.filter(g => g.items.length > 0);
        if (nonEmpty.length === 0) {
            results.innerHTML = items.map(renderResultRow).join('');
        } else {
            results.innerHTML = nonEmpty.map(g => `
                <div class="sp-group-section" data-group="${g.key}">
                    <div class="sp-group-header">
                        <span class="sp-group-title">${escHtml(g.title)}</span>
                        <span class="sp-group-count">${g.items.length}</span>
                    </div>
                    <div class="sp-group-list">
                        ${g.items.map(renderResultRow).join('')}
                    </div>
                </div>
            `).join('');
        }

        const total = items.length;
        setFooterCount(`${total} ${total === 1 ? 'match' : 'matches'}`);
        syncResultItems(true);
        typesetSearchResults();
    }

    function renderEmptyMatches(query) {
        results.innerHTML = `
            <div class="search-placeholder">
                <p>No matches for &ldquo;${escHtml(query)}&rdquo;</p>
                <small>Try a broader physical concept, LaTeX operator (e.g. \\nabla), or switch the scope filter above.</small>
            </div>
        `;
        setFooterCount('0 matches');
        resultItems = [];
        highlightedIndex = -1;
    }

    // Offline client-side fallback search (lazily loads /physics/search-index only if API fails)
    let indexLoadPromise = null;
    async function loadIndex() {
        if (searchData) return searchData;
        if (indexLoadPromise) return indexLoadPromise;
        indexLoadPromise = (async () => {
            try {
                const response = await fetch('/physics/search-index');
                if (!response.ok) throw new Error('Search index load failed');
                searchData = await response.json();
                return searchData;
            } catch (e) {
                console.error('Search Index Error:', e);
                return null;
            } finally {
                indexLoadPromise = null;
            }
        })();
        return indexLoadPromise;
    }

    async function performFallbackSearch(query) {
        const index = await loadIndex();
        if (!index) {
            results.innerHTML = '<div class="search-placeholder"><p>Search currently unavailable</p><small>Please check your connection and try again.</small></div>';
            setFooterCount('Offline');
            resultItems = [];
            highlightedIndex = -1;
            return;
        }

        const qLower = query.toLowerCase();
        const matches = [];
        for (const [slug, entry] of Object.entries(index)) {
            const title = entry.t || slug;
            const keywords = Array.isArray(entry.k) ? entry.k : [];
            const titleMatch = title.toLowerCase().includes(qLower) || slug.toLowerCase().includes(qLower);
            const kwMatch = keywords.some(k => String(k).toLowerCase().includes(qLower));
            if (titleMatch || kwMatch) {
                matches.push({
                    url: `/physics/subtopic/${slug}`,
                    title,
                    type: 'subtopic',
                    snippet: formatPath(entry.p)
                });
                if (matches.length >= 12) break;
            }
        }

        if (matches.length > 0) {
            renderGroupedResults(matches);
        } else {
            renderEmptyMatches(query);
        }
    }

    async function performSearch(query) {
        if (activeSearchController) {
            activeSearchController.abort();
            activeSearchController = null;
        }

        if (query.length < 1) {
            renderZeroQueryPalette();
            return;
        }

        const controller = new AbortController();
        activeSearchController = controller;
        const { signal } = controller;
        const fetchLimit = activeScope === 'all' ? 18 : 14;

        try {
            const response = await fetch(
                `/physics/api/search?q=${encodeURIComponent(query)}&limit=${fetchLimit}&type=${encodeURIComponent(activeScope)}`,
                { signal }
            );
            if (!response.ok) throw new Error('API search failed');
            const data = await response.json();

            if (data.results && data.results.length > 0) {
                renderGroupedResults(data.results);
                return;
            }

            if (activeScope === 'all' && query.length >= 3) {
                try {
                    const semRes = await fetch(`/physics/api/semantic-search?q=${encodeURIComponent(query)}&limit=8`, { signal });
                    if (semRes.ok) {
                        const semData = await semRes.json();
                        if (semData.results && semData.results.length > 0) {
                            results.innerHTML = `
                                <div class="sp-group-section">
                                    <div class="sp-group-header">
                                        <span class="sp-group-title">Conceptual Semantic Matches</span>
                                        <span class="sp-group-count">${semData.results.length}</span>
                                    </div>
                                    <div class="sp-group-list">
                                        ${semData.results.map(m => `
                                            <a href="${escHtml(m.url)}" class="modal-search-item">
                                                <div class="modal-search-item-header">
                                                    <span class="modal-search-item-title">${escHtml(m.title)}</span>
                                                    <div class="sp-badge-cluster">
                                                        ${m.domain ? `<span class="modal-search-item-badge">${escHtml(m.domain)}</span>` : ''}
                                                        <span class="modal-search-item-badge modal-badge--semantic">${escHtml(m.confidence)} Match</span>
                                                    </div>
                                                </div>
                                                <div class="modal-search-item-path">
                                                    <span>${escSnippet(m.snippet || '')}</span>
                                                </div>
                                            </a>
                                        `).join('')}
                                    </div>
                                </div>
                            `;
                            setFooterCount(`${semData.results.length} semantic matches`);
                            syncResultItems(true);
                            typesetSearchResults();
                            return;
                        }
                    }
                } catch (semErr) {
                    if (semErr && semErr.name === 'AbortError') return;
                }
            }

            renderEmptyMatches(query);
        } catch (err) {
            if (err && err.name === 'AbortError') return;
            await performFallbackSearch(query);
        }
    }

    input.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        clearTimeout(debounceTimer);
        if (query === '') {
            renderZeroQueryPalette();
            return;
        }
        debounceTimer = setTimeout(() => performSearch(query), 140);
    });

    const urlParams = new URLSearchParams(window.location.search);
    const searchQuery = urlParams.get('search');
    if (searchQuery) {
        openModal();
        input.value = searchQuery;
        performSearch(searchQuery.trim());
    } else {
        renderZeroQueryPalette();
    }
});
