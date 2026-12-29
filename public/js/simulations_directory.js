(function() {
    'use strict';

    function typesetDirectoryMath(rootEl) {
        if (!rootEl) return;
        if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
            window.MathJax.typesetPromise([rootEl]).catch(function() {});
        } else if (typeof window.ensureMathJax === 'function') {
            window.ensureMathJax().then(function(mj) {
                if (mj && typeof mj.typesetPromise === 'function') {
                    return mj.typesetPromise([rootEl]);
                }
            }).catch(function() {});
        }
    }

    function initSimulationsDirectory() {
        const searchInput = document.getElementById('sim-search-input');
        const filterPills = document.querySelectorAll('.sim-filter-pill');
        const grid = document.getElementById('simulations-deck-grid');
        const cards = document.querySelectorAll('.sim-card');
        const countBadge = document.getElementById('sim-visible-count');
        const noResults = document.getElementById('sim-no-results');
        const resetBtn = document.getElementById('sim-reset-filters-btn');

        let activeCategory = 'all';
        let searchQuery = '';

        function applyFilters() {
            let visibleCount = 0;
            const query = searchQuery.trim().toLowerCase();

            cards.forEach(function(card) {
                const cardCat = card.getAttribute('data-category');
                const cardTitle = card.getAttribute('data-title') || '';
                const cardDesc = card.getAttribute('data-desc') || '';
                const cardKeywords = card.getAttribute('data-keywords') || '';
                const cardSlug = card.getAttribute('data-slug') || '';

                const matchesCategory = (activeCategory === 'all' || cardCat === activeCategory);
                const matchesSearch = !query ||
                    cardTitle.includes(query) ||
                    cardDesc.includes(query) ||
                    cardKeywords.includes(query) ||
                    cardSlug.includes(query);

                if (matchesCategory && matchesSearch) {
                    card.classList.remove('hidden');
                    visibleCount++;
                } else {
                    card.classList.add('hidden');
                }
            });

            if (countBadge) {
                countBadge.textContent = String(visibleCount);
            }

            if (noResults) {
                noResults.classList.toggle('is-visible', visibleCount === 0);
            }
        }

        filterPills.forEach(function(pill) {
            pill.addEventListener('click', function() {
                filterPills.forEach(function(p) {
                    p.classList.remove('active');
                });
                this.classList.add('active');
                activeCategory = this.getAttribute('data-category') || 'all';
                applyFilters();
            });
        });

        if (searchInput) {
            searchInput.addEventListener('input', function(e) {
                searchQuery = e.target.value;
                applyFilters();
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', function() {
                if (searchInput) searchInput.value = '';
                searchQuery = '';
                const allPill = document.querySelector('.sim-filter-pill[data-category="all"]');
                if (allPill) allPill.click();
            });
        }

        typesetDirectoryMath(grid);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSimulationsDirectory);
    } else {
        initSimulationsDirectory();
    }
})();
