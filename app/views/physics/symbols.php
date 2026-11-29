<?php
$counts = [
    'all' => count($notation),
    'constant' => 0,
    'variable' => 0,
    'tensor' => 0,
    'vector' => 0,
    'operator' => 0,
    'concept' => 0
];
foreach ($notation as $item) {
    $type = $item['type'] ?? 'variable';
    if (isset($counts[$type])) {
        $counts[$type]++;
    } elseif ($type === 'variable-state' || $type === 'density') {
        $counts['variable']++;
    } else {
        $counts['concept']++;
    }
}
?>
<article class="wb-container symbols-lexicon-page" style="--theme-color: #64ffda; --theme-bg-color: rgba(100, 255, 218, 0.10); --theme-border-color: rgba(100, 255, 218, 0.35);">
    <header class="wb-header sym-header-row">
        <div class="sym-header-left">
            <h1>Symbols &amp; Manifold Lexicon</h1>
            <p class="wb-tagline">Unified notation registry across <?= $counts['all'] ?> operators, tensors, field variables, and CODATA 2022 constants — click any symbol badge to copy its raw LaTeX.</p>
        </div>
        <div class="sym-header-actions">
            <a href="/physics/constants" class="wb-btn-mini sym-nav-link">Physical Constants</a>
            <a href="/physics/notation-toggle" class="wb-btn-mini sym-nav-link">Rosetta Stone</a>
            <a href="/physics/equation-explainer" class="wb-btn-mini sym-nav-link is-accent">Dissect Equation &rarr;</a>
        </div>
    </header>

    <div class="wb-grid">
        <!-- Sticky Left Control Rail -->
        <aside class="wb-rail" aria-label="Lexicon Search and Category Filters">
            <div class="wb-card wb-rail-card">
                <div class="wb-card-head">
                    <h2>Filter Lexicon</h2>
                    <button type="button" id="sym-reset-btn" class="wb-btn-mini">Reset</button>
                </div>

                <div class="sym-search-wrap">
                    <svg class="sym-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
                    </svg>
                    <input type="text" id="notation-search" placeholder="Search symbol, TeX, or role..." autocomplete="off" />
                    <button type="button" class="sym-search-clear" id="search-clear-btn" aria-label="Clear search" style="display: none;">&times;</button>
                </div>

                <div class="sym-filter-stack" role="group" aria-label="Notation Categories">
                    <button type="button" class="sym-filter-pill filter-btn active" data-type="all">
                        <span>All Notation</span>
                        <span class="wb-count-pill"><?= $counts['all'] ?></span>
                    </button>
                    <button type="button" class="sym-filter-pill filter-btn" data-type="operator">
                        <span>Differential &amp; Quantum Operators</span>
                        <span class="wb-count-pill"><?= $counts['operator'] ?></span>
                    </button>
                    <button type="button" class="sym-filter-pill filter-btn" data-type="tensor">
                        <span>Spacetime &amp; Curvature Tensors</span>
                        <span class="wb-count-pill"><?= $counts['tensor'] ?></span>
                    </button>
                    <button type="button" class="sym-filter-pill filter-btn" data-type="vector">
                        <span>Vector Fields &amp; Currents</span>
                        <span class="wb-count-pill"><?= $counts['vector'] ?></span>
                    </button>
                    <button type="button" class="sym-filter-pill filter-btn" data-type="variable">
                        <span>Dynamical &amp; State Variables</span>
                        <span class="wb-count-pill"><?= $counts['variable'] ?></span>
                    </button>
                    <button type="button" class="sym-filter-pill filter-btn" data-type="constant">
                        <span>Physical Constants</span>
                        <span class="wb-count-pill"><?= $counts['constant'] ?></span>
                    </button>
                    <button type="button" class="sym-filter-pill filter-btn" data-type="concept">
                        <span>Manifold Concepts &amp; Sectors</span>
                        <span class="wb-count-pill"><?= $counts['concept'] ?></span>
                    </button>
                </div>

                <div class="wb-context-bar" id="sym-context-bar" aria-live="polite">
                    Hover any card to inspect its raw LaTeX token, or click <strong>Copy TeX</strong> to paste directly into the Equation Explainer.
                </div>
            </div>
        </aside>

        <!-- Right Overflow-Safe Lexicon Stage -->
        <div class="wb-stage">
            <div class="wb-card">
                <div class="wb-stage-top">
                    <h2 class="sym-stage-heading">Canonical Symbol Register</h2>
                    <span class="wb-status-pill is-ok" id="sym-visible-pill">
                        Showing <?= $counts['all'] ?> of <?= $counts['all'] ?>
                    </span>
                </div>

                <div class="notation-grid" id="notation-grid">
                    <?php foreach ($notation as $slug => $item):
                        $type = $item['type'] ?? 'variable';
                        $name = $item['name'] ?? $item['title'] ?? ucwords(str_replace('-', ' ', $slug));
                        $symbol = $item['symbol'] ?? '';
                        if (empty($symbol) && !empty($item['title']) && preg_match('/\((.*?)\)/', $item['title'], $matches)) {
                            $symbol = trim($matches[1], ' \()$');
                        }
                        if (empty($symbol)) {
                            $symbol = $slug;
                        }
                        $originSlug = $item['origin_subtopic'] ?? '';
                        if ($originSlug === 'maxwell-equations') {
                            $originSlug = 'maxwells-equations';
                        }
                        $originExists = !empty($originSlug) && $originSlug !== $slug && (
                            (isset($searchIndex) && isset($searchIndex[$originSlug])) ||
                            (isset($topics) && isset($topics[$originSlug])) ||
                            file_exists(PROJECT_ROOT . "/public/cache/subtopic/{$originSlug}.html")
                        );
                        $originUrl = $originExists ? '/physics/subtopic/' . $originSlug : '';
                        $description = $item['description'] ?? $item['snippet'] ?? '';
                        if (empty($description) && !empty($item['content']) && is_string($item['content'])) {
                            $description = strip_tags($item['content']);
                            if (mb_strlen($description) > 220) {
                                $description = mb_substr($description, 0, 220) . '...';
                            }
                        }
                        $metaLine = '';
                        if ($type === 'constant' && isset($item['value']) && $item['value'] !== '') {
                            $metaLine = trim($item['value'] . ' ' . ($item['unit'] ?? ''));
                        } elseif (!empty($item['dimensions'])) {
                            $metaLine = 'Dim: ' . $item['dimensions'];
                        } elseif (!empty($item['unit'])) {
                            $metaLine = 'Unit: ' . $item['unit'];
                        }
                    ?>
                        <section class="notation-card"
                                 data-type="<?= htmlspecialchars($type) ?>"
                                 data-symbol="<?= htmlspecialchars($symbol) ?>"
                                 data-name="<?= htmlspecialchars($name) ?>"
                                 id="<?= htmlspecialchars($slug) ?>">
                            <div class="sym-card-top">
                                <div class="sym-card-title-group">
                                    <h3><?= htmlspecialchars($name) ?></h3>
                                    <span class="sym-type-badge"><?= htmlspecialchars(str_replace('-', ' ', $type)) ?></span>
                                </div>
                                <div class="sym-badge-col">
                                    <span class="symbol-container" data-symbol="<?= htmlspecialchars($symbol) ?>">
                                        \( <?= $symbol ?> \)
                                    </span>
                                    <button type="button" class="wb-btn-mini sym-copy-btn" data-copy="<?= htmlspecialchars($symbol) ?>" title="Copy raw LaTeX symbol">
                                        Copy TeX
                                    </button>
                                </div>
                            </div>

                            <?php if ($metaLine !== ''): ?>
                                <div class="notation-meta"><?= htmlspecialchars($metaLine) ?></div>
                            <?php endif; ?>

                            <p class="sym-card-desc"><?= htmlspecialchars($description) ?></p>

                            <div class="sym-card-foot">
                                <code class="sym-raw-tex"><?= htmlspecialchars($symbol) ?></code>
                                <?php if ($originUrl): ?>
                                    <a href="<?= htmlspecialchars($originUrl) ?>" class="sym-origin-link">
                                        <?= htmlspecialchars(ucwords(str_replace('-', ' ', $originSlug))) ?> &rarr;
                                    </a>
                                <?php endif; ?>
                            </div>
                        </section>
                    <?php endforeach; ?>
                </div>

                <div id="sym-empty-state" class="sym-empty-state" style="display: none;">
                    No symbols match your current filter. Click <strong>Reset</strong> to show all <?= $counts['all'] ?> entries.
                </div>
            </div>
        </div>
    </div>
</article>

<style>
.sym-header-row {
    flex-direction: row;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 12px;
}
.sym-header-left {
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.sym-header-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
}
.sym-nav-link {
    text-decoration: none;
    padding: 6px 11px;
    font-size: 0.76rem;
}
.sym-nav-link.is-accent {
    border-color: var(--wb-accent-border);
    color: var(--wb-accent);
    background: var(--wb-accent-bg);
}
.sym-stage-heading {
    margin: 0;
    font-family: 'Space Grotesk', sans-serif;
    font-size: 1.05rem;
    color: #ffffff;
}
.sym-search-wrap {
    position: relative;
    margin-bottom: 12px;
}
.sym-search-wrap input {
    width: 100%;
    box-sizing: border-box;
    padding: 9px 30px 9px 34px;
    font-size: 0.84rem;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(2, 6, 23, 0.72);
    color: #ffffff;
    outline: none;
    transition: border-color 0.18s ease;
}
.sym-search-wrap input:focus {
    border-color: var(--wb-accent);
}
.sym-search-icon {
    position: absolute;
    left: 10px;
    top: 50%;
    transform: translateY(-50%);
    width: 15px;
    height: 15px;
    fill: #64748b;
    pointer-events: none;
}
.sym-search-clear {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    background: transparent;
    border: none;
    color: #94a3b8;
    font-size: 1.1rem;
    cursor: pointer;
    padding: 0 4px;
}
.sym-filter-stack {
    display: flex;
    flex-direction: column;
    gap: 5px;
}
.sym-filter-pill {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    padding: 7px 10px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.025);
    border: 1px solid rgba(255, 255, 255, 0.06);
    color: #cbd5e1;
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.8rem;
    font-weight: 500;
    cursor: pointer;
    text-align: left;
    transition: all 0.15s ease;
}
.sym-filter-pill:hover {
    background: rgba(255, 255, 255, 0.07);
    color: #ffffff;
}
.sym-filter-pill.active {
    background: var(--wb-accent-bg);
    border-color: var(--wb-accent-border);
    color: #ffffff;
    font-weight: 600;
}
.notation-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
    gap: 14px;
}
.notation-card {
    background: rgba(2, 6, 23, 0.62);
    border: 1px solid rgba(255, 255, 255, 0.07);
    border-radius: 11px;
    padding: 15px 16px;
    display: flex;
    flex-direction: column;
    min-width: 0;
    transition: border-color 0.2s ease, transform 0.2s ease;
}
.notation-card:hover,
.notation-card:target {
    border-color: var(--wb-accent-border);
    transform: translateY(-2px);
}
.sym-card-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
    margin-bottom: 8px;
}
.sym-card-title-group {
    min-width: 0;
}
.sym-card-title-group h3 {
    margin: 0;
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.98rem;
    font-weight: 600;
    color: #f8fafc;
    line-height: 1.25;
}
.sym-type-badge {
    display: inline-block;
    margin-top: 3px;
    font-size: 0.66rem;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: var(--wb-accent);
    font-weight: 700;
}
.sym-badge-col {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 5px;
    flex-shrink: 0;
    max-width: 48%;
}
.symbol-container {
    background: rgba(100, 255, 218, 0.08);
    border: 1px solid rgba(100, 255, 218, 0.2);
    color: var(--wb-accent);
    padding: 4px 10px;
    border-radius: 7px;
    font-size: 1.02rem;
    max-width: 100%;
    overflow-x: auto;
    white-space: nowrap;
}
.notation-meta {
    margin-bottom: 8px;
    font-size: 0.76rem;
    font-family: 'Fira Code', monospace;
    color: #38bdf8;
    overflow-x: auto;
    white-space: nowrap;
}
.sym-card-desc {
    margin: 0 0 10px 0;
    font-size: 0.84rem;
    color: #cbd5e1;
    line-height: 1.48;
    flex: 1;
}
.sym-card-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid rgba(255, 255, 255, 0.05);
    font-size: 0.74rem;
    min-width: 0;
}
.sym-raw-tex {
    font-family: 'Fira Code', monospace;
    font-size: 0.71rem;
    color: #94a3b8;
    background: rgba(15, 23, 42, 0.7);
    padding: 2px 6px;
    border-radius: 4px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 58%;
}
.sym-origin-link {
    color: var(--wb-accent);
    text-decoration: none;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.sym-origin-link:hover {
    text-decoration: underline;
}
.sym-empty-state {
    padding: 28px;
    text-align: center;
    color: #94a3b8;
    font-size: 0.9rem;
}
</style>

<script nonce="<?= $nonce ?>">
document.addEventListener('DOMContentLoaded', () => {
    const filterButtons = document.querySelectorAll('.filter-btn');
    const cards = document.querySelectorAll('.notation-card');
    const searchInput = document.getElementById('notation-search');
    const clearBtn = document.getElementById('search-clear-btn');
    const resetBtn = document.getElementById('sym-reset-btn');
    const visiblePill = document.getElementById('sym-visible-pill');
    const emptyState = document.getElementById('sym-empty-state');
    const contextBar = document.getElementById('sym-context-bar');
    const totalCount = cards.length;

    let currentFilter = 'all';

    // Hydrate ?type= or ?q= from URL
    const params = new URLSearchParams(window.location.search);
    const initType = params.get('type');
    const initQ = params.get('q');
    if (initType) {
        const matchBtn = document.querySelector(`.filter-btn[data-type="${CSS.escape(initType)}"]`);
        if (matchBtn) {
            filterButtons.forEach(b => b.classList.remove('active'));
            matchBtn.classList.add('active');
            currentFilter = initType;
        }
    }
    if (initQ && searchInput) {
        searchInput.value = initQ;
    }

    function updateFilters() {
        const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
        if (clearBtn) {
            clearBtn.style.display = query.length > 0 ? 'block' : 'none';
        }

        let visibleCount = 0;
        cards.forEach(card => {
            const cardType = card.getAttribute('data-type') || '';
            const cardName = (card.getAttribute('data-name') || '').toLowerCase();
            const cardSymbol = (card.getAttribute('data-symbol') || '').toLowerCase();
            const p = card.querySelector('.sym-card-desc');
            const cardDesc = p ? p.textContent.toLowerCase() : '';

            let typeMatches = false;
            if (currentFilter === 'all') {
                typeMatches = true;
            } else if (currentFilter === 'variable') {
                typeMatches = cardType.includes('variable') || cardType === 'density';
            } else {
                typeMatches = cardType === currentFilter;
            }

            const searchMatches = !query ||
                                  cardName.includes(query) ||
                                  cardSymbol.includes(query) ||
                                  cardDesc.includes(query) ||
                                  card.id.toLowerCase().includes(query);

            if (typeMatches && searchMatches) {
                card.style.display = 'flex';
                visibleCount++;
            } else {
                card.style.display = 'none';
            }
        });

        if (visiblePill) {
            visiblePill.textContent = `Showing ${visibleCount} of ${totalCount}`;
        }
        if (emptyState) {
            emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
        }
    }

    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.getAttribute('data-type');
            updateFilters();
        });
    });

    if (searchInput) {
        searchInput.addEventListener('input', updateFilters);
    }

    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            searchInput.value = '';
            updateFilters();
            searchInput.focus();
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (searchInput) searchInput.value = '';
            currentFilter = 'all';
            filterButtons.forEach(b => b.classList.toggle('active', b.getAttribute('data-type') === 'all'));
            updateFilters();
        });
    }

    // Copy TeX & hover context bar
    document.querySelectorAll('.sym-copy-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const tex = btn.getAttribute('data-copy') || '';
            if (!tex) return;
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

    updateFilters();
});
</script>
