(function () {
    'use strict';

    const dataEl = document.getElementById('constellation-data');
    if (!dataEl) return;

    let atlasData = {};
    try {
        atlasData = JSON.parse(dataEl.textContent || '{}');
    } catch (err) {
        console.error('Failed to parse topic atlas data:', err);
        return;
    }

    const topicSlug = atlasData.slug || '';
    const concepts = atlasData.concepts || {};
    const orderedSlugs = Array.isArray(atlasData.orderedSlugs) ? atlasData.orderedSlugs : Object.keys(concepts);
    let activeSlug = atlasData.firstSlug || orderedSlugs[0] || null;
    let activeTrackFilter = 'all';

    // Inspector DOM references
    const hudOrbitLabel = document.getElementById('hud-orbit-label');
    const hudLevelTag = document.getElementById('hud-level-tag');
    const hudConceptLink = document.getElementById('hud-concept-link');
    const hudEquationDisplay = document.getElementById('hud-equation-display');
    const hudAbstractBody = document.getElementById('hud-abstract-body');
    const hudPillarNarrative = document.getElementById('hud-pillar-narrative');
    const hudNarrativeText = document.getElementById('hud-narrative-text');
    const hudBtnPrimary = document.getElementById('hud-btn-primary');
    const hudBtnExplainer = document.getElementById('hud-btn-explainer');
    const hudBtnExplainerInline = document.getElementById('hud-btn-explainer-inline');
    const positionLbl = document.getElementById('inspector-position-lbl');
    const prevBtn = document.getElementById('inspector-prev-btn');
    const nextBtn = document.getElementById('inspector-next-btn');

    // Mode, Track & Search controls
    const btnModeAtlas = document.getElementById('btn-mode-atlas');
    const btnModeDirectory = document.getElementById('btn-mode-directory');
    const stageAtlas = document.getElementById('stage-atlas-mode');
    const stageDirectory = document.getElementById('stage-directory-mode');
    const filterInput = document.getElementById('directory-filter-input');
    const matchCounter = document.getElementById('directory-match-counter');
    const trackChips = Array.from(document.querySelectorAll('.track-filter-chip'));
    const conceptRows = Array.from(document.querySelectorAll('.atlas-concept-row'));
    const trackGroups = Array.from(document.querySelectorAll('.atlas-track-group'));
    const dirColumns = Array.from(document.querySelectorAll('.directory-pillar-column'));
    const dirCards = Array.from(document.querySelectorAll('.directory-card'));

    function pad2(n) {
        return n < 10 ? '0' + n : String(n);
    }

    function buildExplainerHref(data, slug) {
        if (data.hero_formula_id) {
            return `/physics/equation-explainer?id=${encodeURIComponent(data.hero_formula_id)}&subtopic=${encodeURIComponent(slug)}&domain=${encodeURIComponent(topicSlug)}`;
        }
        if (data.hero_tex) {
            return `/physics/equation-explainer?latex=${encodeURIComponent(data.hero_tex)}&subtopic=${encodeURIComponent(slug)}&domain=${encodeURIComponent(topicSlug)}`;
        }
        return `/physics/equation-explainer?id=${encodeURIComponent(slug)}&domain=${encodeURIComponent(topicSlug)}`;
    }

    function getVisibleSlugs() {
        return conceptRows
            .filter(row => row.style.display !== 'none' && row.closest('.atlas-track-group')?.style.display !== 'none')
            .map(row => row.getAttribute('data-slug'))
            .filter(Boolean);
    }

    function updateInspector(slug, scrollRowIntoView = false) {
        const data = concepts[slug];
        if (!data) return;
        activeSlug = slug;

        const treatiseHref = `/physics/subtopic/${encodeURIComponent(slug)}`;

        if (hudOrbitLabel) {
            hudOrbitLabel.textContent = `TRACK ${pad2(data.pillar_idx + 1)} · ${String(data.pillar_title || '').toUpperCase()}`;
        }
        if (hudLevelTag) {
            hudLevelTag.textContent = data.level || 'Core Theory';
            hudLevelTag.className = `hud-level-tag level-${data.level_key || 'analytical'}`;
        }
        if (hudConceptLink) {
            hudConceptLink.innerHTML = data.title;
            hudConceptLink.href = treatiseHref;
            if (window.MathJax && window.MathJax.typesetPromise) {
                window.MathJax.typesetPromise([hudConceptLink]).catch(() => {});
            }
        }
        if (hudBtnPrimary) {
            hudBtnPrimary.href = treatiseHref;
        }

        if (hudEquationDisplay) {
            if (data.hero_math) {
                hudEquationDisplay.innerHTML = data.hero_math;
                const explainHref = buildExplainerHref(data, slug);
                if (hudBtnExplainer) {
                    hudBtnExplainer.href = explainHref;
                    hudBtnExplainer.style.display = 'inline-flex';
                }
                if (hudBtnExplainerInline) {
                    hudBtnExplainerInline.href = explainHref;
                    hudBtnExplainerInline.style.display = 'inline';
                }
                if (window.MathJax && window.MathJax.typesetPromise && !data.hero_math.trim().startsWith('<svg')) {
                    window.MathJax.typesetPromise([hudEquationDisplay]).catch(() => {});
                }
            } else {
                hudEquationDisplay.innerHTML = '<span class="equation-empty-note">Conceptual Physical Principle</span>';
                if (hudBtnExplainer) hudBtnExplainer.style.display = 'none';
                if (hudBtnExplainerInline) hudBtnExplainerInline.style.display = 'none';
            }
        }

        if (hudAbstractBody) {
            if (data.snippet_svg) {
                hudAbstractBody.innerHTML = data.snippet_svg;
            } else if (data.snippet) {
                hudAbstractBody.textContent = '';
                const p = document.createElement('p');
                p.textContent = data.snippet;
                hudAbstractBody.appendChild(p);
            }
        }

        if (hudPillarNarrative && hudNarrativeText) {
            if (data.pillar_narrative) {
                hudNarrativeText.textContent = data.pillar_narrative;
                hudPillarNarrative.style.display = 'block';
            } else {
                hudPillarNarrative.style.display = 'none';
            }
        }

        if (positionLbl) {
            const idx = orderedSlugs.indexOf(slug);
            positionLbl.textContent = `${idx >= 0 ? idx + 1 : 1} / ${Math.max(1, orderedSlugs.length)}`;
        }

        conceptRows.forEach(row => {
            const isMatch = row.getAttribute('data-slug') === slug;
            row.classList.toggle('is-active', isMatch);
            row.setAttribute('aria-selected', isMatch ? 'true' : 'false');
            if (isMatch && scrollRowIntoView) {
                row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
        });
    }

    // Bind interactive hover, click, double-click, and keyboard navigation on concept rows
    let hoverTimer = null;
    conceptRows.forEach(row => {
        const slug = row.getAttribute('data-slug');
        if (!slug) return;

        row.addEventListener('mouseenter', () => {
            clearTimeout(hoverTimer);
            hoverTimer = setTimeout(() => updateInspector(slug, false), 45);
        });

        row.addEventListener('mouseleave', () => {
            clearTimeout(hoverTimer);
        });

        row.addEventListener('click', (e) => {
            if (e.target && e.target.closest('.concept-row-open')) {
                return;
            }
            updateInspector(slug, false);
        });

        row.addEventListener('dblclick', () => {
            window.location.href = `/physics/subtopic/${encodeURIComponent(slug)}`;
        });

        row.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                if (activeSlug === slug) {
                    window.location.href = `/physics/subtopic/${encodeURIComponent(slug)}`;
                } else {
                    updateInspector(slug, false);
                }
            } else if (e.key === ' ') {
                e.preventDefault();
                updateInspector(slug, false);
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                const visible = getVisibleSlugs();
                const pos = visible.indexOf(slug);
                if (pos === -1) return;
                const nextSlug = e.key === 'ArrowDown'
                    ? visible[(pos + 1) % visible.length]
                    : visible[(pos - 1 + visible.length) % visible.length];
                updateInspector(nextSlug, true);
                const nextRow = conceptRows.find(r => r.getAttribute('data-slug') === nextSlug);
                if (nextRow) nextRow.focus();
            }
        });
    });

    // Prev / Next stepper buttons in Inspector
    function stepConcept(delta) {
        const visible = getVisibleSlugs();
        const pool = visible.length > 0 ? visible : orderedSlugs;
        if (pool.length === 0) return;
        const currIdx = pool.indexOf(activeSlug);
        const nextIdx = currIdx === -1 ? 0 : (currIdx + delta + pool.length) % pool.length;
        updateInspector(pool[nextIdx], true);
    }

    if (prevBtn) prevBtn.addEventListener('click', () => stepConcept(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepConcept(1));

    // Unified Track + Text Search Filtering across both Atlas and Full Grid views
    function applyFilters() {
        const query = filterInput ? filterInput.value.trim().toLowerCase() : '';
        let visibleCount = 0;
        let firstVisibleSlug = null;

        trackGroups.forEach(group => {
            const pIdx = group.getAttribute('data-pillar-idx');
            const trackAllowed = activeTrackFilter === 'all' || activeTrackFilter === pIdx;
            if (!trackAllowed) {
                group.style.display = 'none';
                return;
            }
            let groupMatches = 0;
            group.querySelectorAll('.atlas-concept-row').forEach(row => {
                const text = row.getAttribute('data-title') || '';
                const slug = row.getAttribute('data-slug') || '';
                const lvl = row.getAttribute('data-level') || '';
                const matches = !query || text.includes(query) || slug.includes(query) || lvl.includes(query);
                row.style.display = matches ? 'flex' : 'none';
                if (matches) {
                    groupMatches++;
                    visibleCount++;
                    if (!firstVisibleSlug) firstVisibleSlug = slug;
                }
            });
            group.style.display = groupMatches > 0 ? 'block' : 'none';
        });

        dirColumns.forEach(col => {
            const pIdx = col.getAttribute('data-pillar-idx');
            const trackAllowed = activeTrackFilter === 'all' || activeTrackFilter === pIdx;
            if (!trackAllowed) {
                col.style.display = 'none';
                return;
            }
            let colMatches = 0;
            col.querySelectorAll('.directory-card').forEach(card => {
                const text = card.getAttribute('data-title') || '';
                const slug = card.getAttribute('data-subtopic-slug') || '';
                const lvl = card.getAttribute('data-level') || '';
                const matches = !query || text.includes(query) || slug.includes(query) || lvl.includes(query);
                card.style.display = matches ? 'block' : 'none';
                if (matches) colMatches++;
            });
            col.style.display = colMatches > 0 ? 'flex' : 'none';
        });

        if (matchCounter) {
            matchCounter.textContent = (query || activeTrackFilter !== 'all')
                ? `${visibleCount} / ${orderedSlugs.length}`
                : '';
        }

        const visibleSlugs = getVisibleSlugs();
        if (firstVisibleSlug && !visibleSlugs.includes(activeSlug)) {
            updateInspector(firstVisibleSlug, false);
        }
    }

    trackChips.forEach(chip => {
        chip.addEventListener('click', () => {
            trackChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            activeTrackFilter = chip.getAttribute('data-track-target') || 'all';
            applyFilters();
        });
    });

    if (filterInput) {
        filterInput.addEventListener('input', applyFilters);
        filterInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && filterInput.value) {
                filterInput.value = '';
                applyFilters();
            }
        });
    }

    // View Mode Switcher (Interactive Atlas vs Full Curriculum Grid)
    if (btnModeAtlas && btnModeDirectory && stageAtlas && stageDirectory) {
        btnModeAtlas.addEventListener('click', () => {
            btnModeAtlas.classList.add('active');
            btnModeAtlas.setAttribute('aria-selected', 'true');
            btnModeDirectory.classList.remove('active');
            btnModeDirectory.setAttribute('aria-selected', 'false');
            stageAtlas.style.display = 'grid';
            stageDirectory.style.display = 'none';
        });

        btnModeDirectory.addEventListener('click', () => {
            btnModeDirectory.classList.add('active');
            btnModeDirectory.setAttribute('aria-selected', 'true');
            btnModeAtlas.classList.remove('active');
            btnModeAtlas.setAttribute('aria-selected', 'false');
            stageAtlas.style.display = 'none';
            stageDirectory.style.display = 'block';
        });
    }

    // Lazy MathJax typeset when Key Theoretical Identities drawer opens
    const eqDrawer = document.getElementById('topic-equations-drawer');
    if (eqDrawer) {
        eqDrawer.addEventListener('toggle', function () {
            if (this.open && window.MathJax && window.MathJax.typesetPromise) {
                window.MathJax.typesetPromise([this]).catch(() => {});
            }
        });
    }
})();
