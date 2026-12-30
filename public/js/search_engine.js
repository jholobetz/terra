/**
 * Physics Lab — Cmd+K Spotlight Search (search_engine.js)
 * Progressive-disclosure Spotlight capsule with 0ms inline predictive ghost-text
 * autocomplete, unified match_tier relevance grouping, and MathJax equation previews.
 */
document.addEventListener('DOMContentLoaded', () => {
    const trigger = document.getElementById('search-modal-trigger');
    const modal = document.getElementById('search-modal');
    const modalContent = modal ? modal.querySelector('.search-modal-content') : null;
    const input = document.getElementById('modal-search-input');
    const mirrorTyped = document.getElementById('sp-mirror-typed');
    const mirrorGhost = document.getElementById('sp-mirror-ghost');
    const results = document.getElementById('modal-search-results');
    const scopeBar = document.getElementById('modal-search-scopes');
    const countEl = document.getElementById('sp-result-count');
    const closeBtn = modal ? modal.querySelector('.close-modal-btn') : null;
    const backdrop = modal ? modal.querySelector('.search-modal-backdrop') : null;

    if (!modal || !modalContent || !input || !results) return;

    const SCOPES = ['all', 'treatise', 'formula', 'lab', 'reference'];
    const SCOPE_TO_CODE = {
        treatise: 't',
        formula: 'f',
        lab: 'l',
        reference: 'r'
    };

    // Strict 1-to-1 character folding (preserves exact string length so slice indices never drift)
    const CHAR_FOLD_MAP = {
        'á': 'a', 'à': 'a', 'ä': 'a', 'â': 'a', 'å': 'a', 'Á': 'a', 'À': 'a', 'Ä': 'a', 'Â': 'a', 'Å': 'a',
        'é': 'e', 'è': 'e', 'ë': 'e', 'ê': 'e', 'É': 'e', 'È': 'e', 'Ë': 'e', 'Ê': 'e',
        'í': 'i', 'ì': 'i', 'ï': 'i', 'î': 'i', 'Í': 'i', 'Ì': 'i', 'Ï': 'i', 'Î': 'i',
        'ó': 'o', 'ò': 'o', 'ö': 'o', 'ô': 'o', 'ø': 'o', 'Ó': 'o', 'Ò': 'o', 'Ö': 'o', 'Ô': 'o', 'Ø': 'o',
        'ú': 'u', 'ù': 'u', 'ü': 'u', 'û': 'u', 'Ú': 'u', 'Ù': 'u', 'Ü': 'u', 'Û': 'u',
        'ç': 'c', 'Ç': 'c', 'ñ': 'n', 'Ñ': 'n',
        '’': "'", '‘': "'", '`': "'", '´': "'",
        '–': '-', '—': '-', '−': '-'
    };

    function fold1to1(str) {
        let out = '';
        for (let i = 0; i < str.length; i++) {
            const ch = str[i];
            out += CHAR_FOLD_MAP[ch] || ch.toLowerCase();
        }
        return out;
    }

    let activeScope = 'all';
    let searchData = null;
    let prefixList = null; // Array of { phrase, folded, scope }
    let prefixLoadPromise = null;
    let activeGhostValue = '';
    let topResultCandidate = '';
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

    function clearGhost() {
        activeGhostValue = '';
        if (mirrorTyped) mirrorTyped.textContent = '';
        if (mirrorGhost) mirrorGhost.textContent = '';
    }

    function ensurePrefixDictionary() {
        if (prefixList) return Promise.resolve(prefixList);
        if (prefixLoadPromise) return prefixLoadPromise;
        prefixLoadPromise = fetch('/physics/api/search-prefixes')
            .then(r => (r.ok ? r.json() : null))
            .then(data => {
                const raw = (data && Array.isArray(data.prefixes)) ? data.prefixes : [];
                prefixList = raw
                    .filter(item => Array.isArray(item) && typeof item[0] === 'string' && item[0].length >= 4)
                    .map(item => ({
                        phrase: item[0],
                        folded: fold1to1(item[0]),
                        scope: item[1] || 't'
                    }));
                if (modal.classList.contains('active') && document.activeElement === input) {
                    updateGhostPrediction();
                }
                return prefixList;
            })
            .catch(() => {
                prefixList = [];
                return prefixList;
            })
            .finally(() => {
                prefixLoadPromise = null;
            });
        return prefixLoadPromise;
    }

    function sanitizeCandidatePhrase(rawTitle) {
        if (!rawTitle) return '';
        let s = String(rawTitle)
            .replace(/\(\s*(?:\\\(.+?\\\)|\$[^$]+\$)\s*\)/g, '')
            .replace(/\\\(.+?\\\)|\\\[.+?\\\]|\$[^$]+\$/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        if (!s || /[\\{}^_<>=$]/.test(s)) return '';
        return s;
    }

    function updateGhostPrediction() {
        if (!mirrorTyped || !mirrorGhost) return;

        const rawVal = input.value;
        // Guardrail 1: >= 2 chars, no leading whitespace or double trailing spaces, no raw LaTeX tokens
        if (
            rawVal.length < 2
            || /^\s/.test(rawVal)
            || /\s{2,}$/.test(rawVal)
            || /[\\{}^_<>=$]/.test(rawVal)
            || input.scrollLeft > 0
        ) {
            clearGhost();
            return;
        }

        // Guardrail 2: Caret must be at the very end with zero text selection
        if (
            document.activeElement === input
            && typeof input.selectionStart === 'number'
            && (input.selectionStart !== rawVal.length || input.selectionEnd !== rawVal.length)
        ) {
            clearGhost();
            return;
        }

        const qFold = fold1to1(rawVal);
        let matchedPhrase = '';

        // Prefer active #1 search result title if it cleanly extends the typed prefix (<= 44 chars)
        if (topResultCandidate) {
            const cleanedTop = sanitizeCandidatePhrase(topResultCandidate);
            const strippedTop = cleanedTop.replace(/^(?:The|An?)\s+/i, '').trim();
            for (const cand of [strippedTop, cleanedTop]) {
                if (cand && cand.length > rawVal.length && cand.length <= 44) {
                    const cFold = fold1to1(cand);
                    if (cFold.startsWith(qFold)) {
                        matchedPhrase = cand;
                        break;
                    }
                }
            }
        }

        // Otherwise query 0ms in-memory canonical prefix dictionary
        if (!matchedPhrase && prefixList && prefixList.length > 0) {
            const wantedScopeCode = activeScope === 'all' ? null : SCOPE_TO_CODE[activeScope];
            for (let i = 0; i < prefixList.length; i++) {
                const entry = prefixList[i];
                if (wantedScopeCode && entry.scope !== wantedScopeCode) continue;
                if (entry.phrase.length <= rawVal.length || entry.phrase.length > 44) continue;
                if (entry.folded.startsWith(qFold)) {
                    matchedPhrase = entry.phrase;
                    break;
                }
            }
        }

        if (!matchedPhrase || matchedPhrase.length <= rawVal.length) {
            clearGhost();
            return;
        }

        const rawSuffix = matchedPhrase.slice(rawVal.length);
        const isAllLowerTyped = (rawVal === rawVal.toLowerCase());
        const displaySuffix = isAllLowerTyped ? rawSuffix.toLowerCase() : rawSuffix;

        mirrorTyped.textContent = rawVal;
        mirrorGhost.textContent = displaySuffix;
        // Preserve canonical diacritics (e.g. "schro" -> "schrödinger equation") while honoring user's lowercase/titlecase choice
        activeGhostValue = isAllLowerTyped ? matchedPhrase.toLowerCase() : matchedPhrase;
    }

    function acceptGhostPrediction() {
        if (!activeGhostValue) return false;
        const accepted = activeGhostValue;
        input.value = accepted;
        clearGhost();
        clearTimeout(debounceTimer);
        performSearch(accepted.trim());
        return true;
    }

    function expandDrawer() {
        modalContent.classList.add('has-query');
    }

    function collapseToIdleCapsule() {
        if (activeSearchController) {
            activeSearchController.abort();
            activeSearchController = null;
        }
        clearTimeout(debounceTimer);
        modalContent.classList.remove('has-query');
        results.innerHTML = '';
        resultItems = [];
        highlightedIndex = -1;
        topResultCandidate = '';
        clearGhost();
        activeScope = 'all';
        if (scopeBar) {
            scopeBar.querySelectorAll('.sp-scope-pill').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-scope') === 'all');
            });
        }
        setFooterCount('');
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
            topResultCandidate = '';
            updateGhostPrediction();
            performSearch(q);
        } else {
            collapseToIdleCapsule();
        }
    }

    function openModal() {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        ensurePrefixDictionary();
        if (input.value.trim() === '') {
            collapseToIdleCapsule();
        }
        setTimeout(() => {
            input.focus();
            updateGhostPrediction();
        }, 30);
    }

    function closeModal() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        input.value = '';
        collapseToIdleCapsule();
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

        const caretAtEnd = typeof input.selectionStart === 'number'
            && input.selectionStart === input.value.length
            && input.selectionEnd === input.value.length;

        // Autocomplete First: Right Arrow or Tab accepts active ghost suggestion when caret is at end
        if (activeGhostValue && caretAtEnd && (e.key === 'ArrowRight' || (e.key === 'Tab' && !e.shiftKey))) {
            e.preventDefault();
            acceptGhostPrediction();
            return;
        }

        // Scope Second: When no ghost text is pending, Tab / Shift+Tab cycles Scope Filter Pills
        if (e.key === 'Tab' && modalContent.classList.contains('has-query')) {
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

    ['keyup', 'click', 'select', 'scroll'].forEach(evtName => {
        input.addEventListener(evtName, () => {
            if (modal.classList.contains('active')) {
                updateGhostPrediction();
            }
        });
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
        return str;
    }

    function metaTextForItem(m) {
        const t = String(m.type || '').toLowerCase();
        if (t === 'topic') {
            return { label: 'Discipline Hub', cls: 'sp-item-meta sp-item-meta--hub' };
        }
        if (t === 'simulation' || t === 'workbench') {
            return m.badge ? { label: m.badge, cls: 'sp-item-meta' } : null;
        }
        if (t === 'constant') {
            return m.value ? { label: m.value, cls: 'sp-item-meta sp-item-meta--mono' } : null;
        }
        if (t === 'symbol') {
            return m.value ? { label: `[${m.value}]`, cls: 'sp-item-meta sp-item-meta--mono' } : null;
        }
        return null;
    }

    function renderResultRow(m) {
        const t = String(m.type || '').toLowerCase();
        const meta = metaTextForItem(m);
        const eqTex = sanitizePreviewTex(m.equation || '');
        const symTex = sanitizePreviewTex(m.symbol || '');

        const mathBlock = (t === 'formula' && eqTex)
            ? `<div class="sp-item-math">\\( \\displaystyle ${escHtml(eqTex)} \\)</div>`
            : '';

        const inlineSym = symTex
            ? `<span class="sp-item-sym">\\( ${escHtml(symTex)} \\)</span>`
            : '';

        const metaHtml = meta
            ? `<span class="${meta.cls}">${escHtml(meta.label)}</span>`
            : '';

        const snippetHtml = (t !== 'formula' && m.snippet)
            ? `<div class="modal-search-item-path"><span>${escSnippet(m.snippet)}</span></div>`
            : '';

        return `
            <a href="${escHtml(m.url)}" class="modal-search-item" data-result-type="${escHtml(t)}">
                <div class="modal-search-item-header">
                    <span class="modal-search-item-title">${escHtml(m.title)}${inlineSym}</span>
                    ${metaHtml}
                </div>
                ${mathBlock}
                ${snippetHtml}
            </a>
        `;
    }

    function renderGroupedResults(items) {
        const groups = [
            {
                key: 'treatises',
                priority: 0,
                title: 'Disciplines & Treatises',
                items: items.filter(m => m.type === 'topic' || m.type === 'subtopic')
            },
            {
                key: 'formulas',
                priority: 1,
                title: 'Canonical Equations',
                items: items.filter(m => m.type === 'formula')
            },
            {
                key: 'labs',
                priority: 2,
                title: 'Simulations & Lab Workbenches',
                items: items.filter(m => m.type === 'simulation' || m.type === 'workbench')
            },
            {
                key: 'references',
                priority: 3,
                title: 'Constants & Symbols',
                items: items.filter(m => m.type === 'constant' || m.type === 'symbol')
            }
        ];

        const nonEmpty = groups
            .filter(g => g.items.length > 0)
            .map(g => {
                const sortedItems = g.items
                    .map((it, idx) => ({ it, idx, tier: (typeof it.match_tier === 'number') ? it.match_tier : 3 }))
                    .sort((a, b) => (a.tier - b.tier) || (a.idx - b.idx))
                    .map(entry => entry.it);
                const bestTier = sortedItems.reduce((minT, it) => {
                    const tier = (typeof it.match_tier === 'number') ? it.match_tier : 3;
                    return tier < minT ? tier : minT;
                }, 3);
                return { ...g, items: sortedItems, bestTier };
            })
            .sort((a, b) => (a.bestTier - b.bestTier) || (a.priority - b.priority));

        if (nonEmpty.length === 0) {
            topResultCandidate = items[0] ? (items[0].title || '') : '';
            results.innerHTML = items.map(renderResultRow).join('');
        } else {
            topResultCandidate = nonEmpty[0].items[0] ? (nonEmpty[0].items[0].title || '') : '';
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

        expandDrawer();
        updateGhostPrediction();
        const total = items.length;
        setFooterCount(`${total} ${total === 1 ? 'match' : 'matches'}`);
        syncResultItems(true);
        typesetSearchResults();
    }

    function renderEmptyMatches(query) {
        topResultCandidate = '';
        expandDrawer();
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
            expandDrawer();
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
                    match_tier: title.toLowerCase().startsWith(qLower) ? 1 : 3,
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
            collapseToIdleCapsule();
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

            if (input.value.trim() === '') {
                collapseToIdleCapsule();
                return;
            }

            if (data.results && data.results.length > 0) {
                renderGroupedResults(data.results);
                return;
            }

            if (activeScope === 'all' && query.length >= 3) {
                try {
                    const semRes = await fetch(`/physics/api/semantic-search?q=${encodeURIComponent(query)}&limit=8`, { signal });
                    if (semRes.ok) {
                        const semData = await semRes.json();
                        if (input.value.trim() === '') {
                            collapseToIdleCapsule();
                            return;
                        }
                        if (semData.results && semData.results.length > 0) {
                            topResultCandidate = '';
                            expandDrawer();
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
                                                        ${m.domain ? `<span class="sp-item-meta">${escHtml(m.domain)}</span>` : ''}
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
        const raw = e.target.value;
        const query = raw.trim();
        clearTimeout(debounceTimer);
        if (query === '') {
            collapseToIdleCapsule();
            return;
        }
        topResultCandidate = '';
        updateGhostPrediction();
        debounceTimer = setTimeout(() => performSearch(query), 140);
    });

    const urlParams = new URLSearchParams(window.location.search);
    const searchQuery = urlParams.get('search');
    if (searchQuery) {
        openModal();
        input.value = searchQuery;
        performSearch(searchQuery.trim());
    } else {
        collapseToIdleCapsule();
    }
});
