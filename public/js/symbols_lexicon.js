/**
 * Physics Lab — Symbols & Manifold Lexicon (symbols_lexicon.js)
 * Category rail filtering, URL ?type= / ?q= hydration, Copy TeX feedback,
 * live LaTeX token context bar, and #<slug> Spotlight Search deep-link arrival.
 */
document.addEventListener('DOMContentLoaded', () => {
    const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
    const cards = Array.from(document.querySelectorAll('.notation-card'));
    const searchInput = document.getElementById('notation-search');
    const clearBtn = document.getElementById('search-clear-btn');
    const resetBtn = document.getElementById('sym-reset-btn');
    const emptyResetBtn = document.getElementById('sym-empty-reset-btn');
    const visiblePill = document.getElementById('sym-visible-pill');
    const emptyState = document.getElementById('sym-empty-state');
    const contextBar = document.getElementById('sym-context-bar');
    const totalCount = cards.length;

    let currentFilter = 'all';

    // Hydrate ?type= or ?q= query parameters if present
    const params = new URLSearchParams(window.location.search);
    const initType = params.get('type');
    const initQ = params.get('q');
    if (initType) {
        const matchBtn = filterButtons.find(b => b.getAttribute('data-type') === initType);
        if (matchBtn) {
            filterButtons.forEach(b => b.classList.remove('active'));
            matchBtn.classList.add('active');
            currentFilter = initType;
        }
    }
    if (initQ && searchInput) {
        searchInput.value = initQ;
    }

    function setCategoryFilter(typeKey) {
        currentFilter = typeKey || 'all';
        filterButtons.forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-type') === currentFilter);
        });
        updateFilters();
    }

    function updateFilters() {
        const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
        if (clearBtn) {
            clearBtn.classList.toggle('sym-hidden', query.length === 0);
        }

        let visibleCount = 0;
        cards.forEach(card => {
            const cardType = card.getAttribute('data-type') || '';
            const cardName = (card.getAttribute('data-name') || '').toLowerCase();
            const cardSymbol = (card.getAttribute('data-symbol') || '').toLowerCase();
            const cardSymbolBare = cardSymbol.replace(/^\\+/, '');
            const descEl = card.querySelector('.sym-card-desc');
            const cardDesc = descEl ? descEl.textContent.toLowerCase() : '';

            let typeMatches = false;
            if (currentFilter === 'all') {
                typeMatches = true;
            } else if (currentFilter === 'variable') {
                typeMatches = cardType.includes('variable') || cardType === 'density';
            } else {
                typeMatches = cardType === currentFilter;
            }

            const searchMatches = !query
                || cardName.includes(query)
                || cardSymbol.includes(query)
                || cardSymbolBare.includes(query)
                || cardDesc.includes(query)
                || card.id.toLowerCase().includes(query);

            const show = typeMatches && searchMatches;
            card.classList.toggle('sym-hidden', !show);
            if (show) {
                visibleCount++;
            }
        });

        if (visiblePill) {
            visiblePill.textContent = `Showing ${visibleCount} of ${totalCount}`;
        }
        if (emptyState) {
            emptyState.classList.toggle('sym-hidden', visibleCount > 0);
        }
    }

    function resetAllFilters() {
        if (searchInput) searchInput.value = '';
        setCategoryFilter('all');
    }

    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            setCategoryFilter(btn.getAttribute('data-type') || 'all');
        });
    });

    if (searchInput) {
        searchInput.addEventListener('input', updateFilters);
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && searchInput.value !== '') {
                e.stopPropagation();
                searchInput.value = '';
                updateFilters();
            }
        });
    }

    if (clearBtn && searchInput) {
        clearBtn.addEventListener('click', () => {
            searchInput.value = '';
            updateFilters();
            searchInput.focus();
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', resetAllFilters);
    }
    if (emptyResetBtn) {
        emptyResetBtn.addEventListener('click', resetAllFilters);
    }

    // Copy TeX micro-button feedback
    document.querySelectorAll('.sym-copy-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const tex = btn.getAttribute('data-copy') || '';
            if (!tex || !navigator.clipboard) return;
            try {
                await navigator.clipboard.writeText(tex);
                const prev = btn.textContent;
                btn.textContent = '✓ Copied';
                btn.classList.add('is-copied');
                setTimeout(() => {
                    btn.textContent = prev;
                    btn.classList.remove('is-copied');
                }, 1300);
            } catch (_) {}
        });
    });

    if (contextBar) {
        cards.forEach(card => {
            card.addEventListener('mouseenter', () => {
                const name = card.getAttribute('data-name') || '';
                const sym = card.getAttribute('data-symbol') || '';
                contextBar.textContent = `${name} — LaTeX token: ${sym}`;
            });
        });
    }

    // #<slug> Spotlight Search deep-link arrival (initial load & in-page hashchange)
    function handleHashArrival(smoothScroll = false) {
        const rawHash = window.location.hash ? window.location.hash.slice(1) : '';
        if (!rawHash) return;

        let slug = rawHash;
        try {
            slug = decodeURIComponent(rawHash);
        } catch (_) {}

        const targetCard = document.getElementById(slug);
        if (!targetCard || !targetCard.classList.contains('notation-card')) return;

        // Widen filters automatically if the deep-linked symbol is hidden
        if (targetCard.classList.contains('sym-hidden')) {
            resetAllFilters();
        }

        cards.forEach(c => c.classList.remove('is-target-highlight'));
        targetCard.classList.add('is-target-highlight');

        if (contextBar) {
            const name = targetCard.getAttribute('data-name') || '';
            const sym = targetCard.getAttribute('data-symbol') || '';
            contextBar.textContent = `${name} — LaTeX token: ${sym}`;
        }

        requestAnimationFrame(() => {
            targetCard.scrollIntoView({
                behavior: smoothScroll ? 'smooth' : 'auto',
                block: 'center'
            });
        });
    }

    updateFilters();
    handleHashArrival(false);
    window.addEventListener('hashchange', () => handleHashArrival(true));
});
