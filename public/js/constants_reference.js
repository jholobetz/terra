/**
 * Physics Lab — Fundamental Physical Constants Reference Ledger (constants_reference.js)
 * Regime tab filtering, instant text filtering, dual Value / TeX clipboard copy,
 * and seamless #<slug> Spotlight Search deep-link arrival (initial load & hashchange).
 */
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('constants-filter');
    const clearBtn = document.getElementById('constants-filter-clear');
    const resetBtn = document.getElementById('constants-reset-btn');
    const emptyEl = document.getElementById('constants-empty');
    const statusPill = document.getElementById('constants-status-pill');
    const regimeTabs = Array.from(document.querySelectorAll('.cr-regime-tab'));
    const sections = Array.from(document.querySelectorAll('.cr-regime-section'));
    const allRows = Array.from(document.querySelectorAll('.cr-row'));
    const totalConstants = allRows.length;

    let activeRegime = 'all';

    function applyFilters() {
        const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
        if (clearBtn) {
            clearBtn.classList.toggle('cr-search-clear-hidden', query.length === 0);
        }

        let visibleRows = 0;
        let visibleSections = 0;

        sections.forEach(section => {
            const regimeKey = section.getAttribute('data-regime') || '';
            const regimeMatches = (activeRegime === 'all' || activeRegime === regimeKey);
            const rows = Array.from(section.querySelectorAll('.cr-row'));
            let sectionVisibleCount = 0;

            rows.forEach(row => {
                const hay = row.getAttribute('data-search') || '';
                const textMatches = !query || hay.includes(query);
                const show = regimeMatches && textMatches;
                row.classList.toggle('cr-hidden', !show);
                if (show) {
                    sectionVisibleCount++;
                    visibleRows++;
                }
            });

            section.classList.toggle('cr-hidden', sectionVisibleCount === 0);
            if (sectionVisibleCount > 0) {
                visibleSections++;
            }
        });

        if (statusPill) {
            statusPill.textContent = (query || activeRegime !== 'all')
                ? `Showing ${visibleRows} of ${totalConstants}`
                : `${totalConstants} CODATA 2022 Constants`;
        }

        if (emptyEl) {
            emptyEl.classList.toggle('cr-empty-hidden', visibleRows > 0);
        }
    }

    function setActiveRegime(regimeKey) {
        activeRegime = regimeKey || 'all';
        regimeTabs.forEach(tab => {
            const isMatch = (tab.getAttribute('data-regime') || 'all') === activeRegime;
            tab.classList.toggle('active', isMatch);
            tab.setAttribute('aria-selected', isMatch ? 'true' : 'false');
        });
        applyFilters();
    }

    regimeTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            setActiveRegime(tab.getAttribute('data-regime') || 'all');
        });
    });

    if (searchInput) {
        searchInput.addEventListener('input', applyFilters);
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && searchInput.value !== '') {
                e.stopPropagation();
                searchInput.value = '';
                applyFilters();
            }
        });
    }

    if (clearBtn && searchInput) {
        clearBtn.addEventListener('click', () => {
            searchInput.value = '';
            applyFilters();
            searchInput.focus();
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (searchInput) searchInput.value = '';
            setActiveRegime('all');
        });
    }

    // Dual clipboard copy (machine-ready float Value & raw LaTeX TeX)
    document.querySelectorAll('.cr-copy-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const payload = btn.getAttribute('data-copy') || '';
            const defaultLabel = btn.getAttribute('data-label') || btn.textContent || 'Copy';
            if (!payload || !navigator.clipboard) return;
            try {
                await navigator.clipboard.writeText(payload);
                btn.textContent = `✓ ${defaultLabel}`;
                btn.classList.add('is-copied');
                setTimeout(() => {
                    btn.textContent = defaultLabel;
                    btn.classList.remove('is-copied');
                }, 1300);
            } catch (_) {
                // Clipboard unavailable
            }
        });
    });

    // #<slug> Spotlight Search deep-link arrival (clears hiding filters, scrolls cleanly, highlights target row)
    function handleHashArrival(smoothScroll = false) {
        const rawHash = window.location.hash ? window.location.hash.slice(1) : '';
        if (!rawHash) return;

        let slug = rawHash;
        try {
            slug = decodeURIComponent(rawHash);
        } catch (_) {}

        const targetRow = document.getElementById(slug);
        if (!targetRow || !targetRow.classList.contains('cr-row')) return;

        // Clear any active regime/text filter that hides the targeted constant
        if (targetRow.classList.contains('cr-hidden') || (targetRow.closest('.cr-regime-section') || {}).classList?.contains('cr-hidden')) {
            if (searchInput) searchInput.value = '';
            setActiveRegime('all');
        }

        allRows.forEach(r => r.classList.remove('is-target-highlight'));
        targetRow.classList.add('is-target-highlight');

        requestAnimationFrame(() => {
            targetRow.scrollIntoView({
                behavior: smoothScroll ? 'smooth' : 'auto',
                block: 'center'
            });
        });
    }

    handleHashArrival(false);
    window.addEventListener('hashchange', () => handleHashArrival(true));
});
