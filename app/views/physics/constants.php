<?php
$regimes = [
    'spacetime' => [
        'title' => 'Spacetime & Planck Scale',
        'subtitle' => 'Relativistic causality, gravity, and quantum-gravity limits',
        'color' => '#38bdf8',
        'slugs' => ['c', 'G', 'l-P', 't-P', 'm-P'],
    ],
    'quantum' => [
        'title' => 'Quantum & Atomic',
        'subtitle' => 'Action quanta, fine structure, and fundamental particle masses',
        'color' => '#34d399',
        'slugs' => ['h-bar', 'h', 'alpha', 'm-e', 'm-p', 'm-n', 'u', 'R-inf', 'a-0'],
    ],
    'em' => [
        'title' => 'Electromagnetism',
        'subtitle' => 'Vacuum permittivity, permeability, charge, and magnetic moments',
        'color' => '#60a5fa',
        'slugs' => ['e', 'epsilon-0', 'mu-0', 'mu-B', 'mu-N', 'F'],
    ],
    'thermo' => [
        'title' => 'Thermodynamics & Matter',
        'subtitle' => 'Statistical entropy, thermal radiation, and molar scale',
        'color' => '#fbbf24',
        'slugs' => ['k-B', 'N-A', 'R', 'sigma-sb'],
    ],
];

// Group constants into regimes cleanly (preserving any extra constants in Quantum)
$grouped = [];
$assigned = [];
foreach ($regimes as $rKey => $rMeta) {
    $grouped[$rKey] = [];
    foreach ($rMeta['slugs'] as $s) {
        if (isset($constants[$s])) {
            $grouped[$rKey][$s] = $constants[$s];
            $assigned[$s] = true;
        }
    }
}
foreach ($constants as $s => $c) {
    if (!isset($assigned[$s])) {
        $grouped['quantum'][$s] = $c;
    }
}
?>

<article class="constants-3d-page" style="--accent-color: var(--accent-default, #64ffda);">
    <!-- Compact Cosmic Instrument Command Header -->
    <header class="c3d-header">
        <div class="c3d-header-left">
            <h1>Fundamental Physical Constants</h1>
            <p class="c3d-tagline">NIST CODATA 2022 recommended values — hover or click any 3D stack to fan out its constants with depth-of-field focus.</p>
        </div>
        <div class="c3d-header-actions">
            <button type="button" id="btn-toggle-all-stacks" class="c3d-action-btn" aria-pressed="false">
                Expand All Stacks
            </button>
            <a href="/physics/symbols" class="c3d-action-btn">Symbols Lexicon</a>
            <a href="/physics/lab-tools" class="c3d-action-btn c3d-action-primary">Lab Tools</a>
        </div>
    </header>

    <!-- Search & Live Counter Toolbar -->
    <div class="c3d-toolbar">
        <div class="c3d-search-wrap">
            <svg class="c3d-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
            </svg>
            <input type="text" id="constants-filter" class="c3d-search-input" placeholder="Search constant, symbol, unit, or value..." autocomplete="off" />
            <button type="button" id="constants-filter-clear" class="c3d-search-clear" aria-label="Clear search" style="display: none;">&times;</button>
        </div>
        <span id="constants-count-label" class="c3d-count-label">
            <?= count($constants) ?> CODATA 2022 Constants · 4 Regime Stacks
        </span>
    </div>

    <!-- 2-Column Grid of Interactive 3D Stacking Card Lists -->
    <div class="c3d-stacks-grid" id="constants-stacks-grid">
        <?php foreach ($regimes as $rKey => $rMeta):
            $items = $grouped[$rKey];
            if (empty($items)) continue;
            $itemCount = count($items);
        ?>
            <section class="c3d-stack-group" data-regime="<?= htmlspecialchars($rKey) ?>" style="--stack-accent: <?= htmlspecialchars($rMeta['color']) ?>;">
                <div class="c3d-stack-head">
                    <div class="c3d-stack-head-left">
                        <span class="c3d-stack-dot"></span>
                        <div>
                            <h2 class="c3d-stack-title"><?= htmlspecialchars($rMeta['title']) ?></h2>
                            <p class="c3d-stack-sub"><?= htmlspecialchars($rMeta['subtitle']) ?></p>
                        </div>
                    </div>
                    <button type="button" class="c3d-stack-toggle" aria-expanded="false">
                        <span class="c3d-toggle-count"><?= $itemCount ?></span>
                        <span class="c3d-toggle-label">Pin Open</span>
                    </button>
                </div>

                <!-- 3D Perspective Stacking List -->
                <ul class="c3d-card-list" style="--count: <?= $itemCount ?>;">
                    <?php
                    $i = 0;
                    foreach ($items as $slug => $c):
                        $valStr = (string) ($c['value'] ?? '');
                        $unitStr = (string) ($c['unit'] ?? '');
                        $copyPayload = trim($valStr . ($unitStr !== '' ? ' ' . $unitStr : ''));
                        $searchHaystack = strtolower(trim(
                            ($c['name'] ?? '') . ' ' . ($c['symbol'] ?? '') . ' ' . $valStr . ' ' . $unitStr . ' ' . ($c['description'] ?? '') . ' ' . $slug . ' ' . $rMeta['title']
                        ));
                    ?>
                        <li class="c3d-item"
                            id="<?= htmlspecialchars($slug) ?>"
                            data-search="<?= htmlspecialchars($searchHaystack) ?>"
                            style="--i: <?= $i ?>; z-index: <?= $itemCount - $i ?>;">
                            <div class="c3d-card">
                                <div class="c3d-card-sym">
                                    \( <?= $c['symbol'] ?> \)
                                </div>
                                <div class="c3d-card-main">
                                    <div class="c3d-card-top">
                                        <span class="c3d-card-name"><?= htmlspecialchars($c['name']) ?></span>
                                        <?php if ($copyPayload !== ''): ?>
                                            <button type="button" class="c3d-copy-btn" data-copy="<?= htmlspecialchars($copyPayload) ?>" title="Copy value and unit">Copy</button>
                                        <?php endif; ?>
                                    </div>
                                    <div class="c3d-card-val">
                                        <span class="c3d-val-num"><?= htmlspecialchars($valStr !== '' ? $valStr : 'Pending') ?></span>
                                        <?php if ($unitStr !== ''): ?>
                                            <span class="c3d-val-unit"><?= htmlspecialchars($unitStr) ?></span>
                                        <?php endif; ?>
                                    </div>
                                    <p class="c3d-card-desc"><?= htmlspecialchars($c['description'] ?? '') ?></p>
                                </div>
                            </div>
                        </li>
                    <?php
                        $i++;
                    endforeach;
                    ?>
                </ul>
            </section>
        <?php endforeach; ?>
    </div>

    <div id="constants-empty" class="c3d-empty-state" style="display: none;">
        No constants match your search.
    </div>
</article>

<style>
.constants-3d-page {
    max-width: 1220px;
    margin: 0 auto;
    padding: 8px 0 64px;
    font-family: 'Space Grotesk', sans-serif;
}

.c3d-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 14px;
    padding-bottom: 14px;
    margin-bottom: 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.c3d-header-left h1 {
    margin: 0 0 4px 0;
    font-size: 1.7rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #ffffff;
}

.c3d-tagline {
    margin: 0;
    font-size: 0.88rem;
    color: var(--text-muted, #94a3b8);
    max-width: 700px;
    line-height: 1.4;
}

.c3d-header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

.c3d-action-btn {
    display: inline-flex;
    align-items: center;
    padding: 7px 12px;
    background: rgba(15, 23, 42, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.14);
    color: #cbd5e1;
    border-radius: 8px;
    text-decoration: none;
    font-family: inherit;
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.18s ease;
}

.c3d-action-btn:hover {
    background: rgba(255, 255, 255, 0.08);
    color: #ffffff;
}

.c3d-action-btn.is-active {
    background: rgba(52, 211, 153, 0.15);
    border-color: rgba(52, 211, 153, 0.5);
    color: #34d399;
}

.c3d-action-primary {
    background: rgba(100, 255, 218, 0.12);
    border-color: rgba(100, 255, 218, 0.4);
    color: #64ffda;
    font-weight: 700;
}

.c3d-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 22px;
}

.c3d-search-wrap {
    position: relative;
    flex: 1;
    min-width: 240px;
    max-width: 420px;
}

.c3d-search-icon {
    position: absolute;
    left: 11px;
    top: 50%;
    transform: translateY(-50%);
    width: 15px;
    height: 15px;
    fill: #64748b;
    pointer-events: none;
}

.c3d-search-input {
    width: 100%;
    box-sizing: border-box;
    padding: 8px 30px 8px 33px;
    background: rgba(15, 23, 42, 0.7);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 8px;
    color: #f8fafc;
    font-family: inherit;
    font-size: 0.84rem;
    outline: none;
    transition: border-color 0.15s ease;
}

.c3d-search-input:focus {
    border-color: rgba(100, 255, 218, 0.5);
}

.c3d-search-clear {
    position: absolute;
    right: 7px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    color: #94a3b8;
    font-size: 1.05rem;
    cursor: pointer;
    padding: 2px 5px;
}

.c3d-count-label {
    font-size: 0.78rem;
    color: #94a3b8;
}

/* 2-Column Grid of Interactive 3D Stacks */
.c3d-stacks-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 28px;
    align-items: start;
}

.c3d-stack-group {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.c3d-stack-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.c3d-stack-head-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
}

.c3d-stack-dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--stack-accent, #64ffda);
    box-shadow: 0 0 10px var(--stack-accent, #64ffda);
    flex-shrink: 0;
}

.c3d-stack-title {
    margin: 0;
    font-size: 1.02rem;
    font-weight: 700;
    color: #ffffff;
    line-height: 1.2;
}

.c3d-stack-sub {
    margin: 2px 0 0 0;
    font-size: 0.76rem;
    color: #94a3b8;
}

.c3d-stack-toggle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    background: rgba(15, 23, 42, 0.7);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 999px;
    color: #cbd5e1;
    font-family: inherit;
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.18s ease;
}

.c3d-stack-toggle:hover {
    border-color: var(--stack-accent, #64ffda);
    color: #ffffff;
}

.c3d-stack-group.is-expanded .c3d-stack-toggle {
    background: color-mix(in srgb, var(--stack-accent, #64ffda) 16%, transparent);
    border-color: var(--stack-accent, #64ffda);
    color: var(--stack-accent, #64ffda);
}

.c3d-toggle-count {
    padding: 1px 6px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.68rem;
}

/* ============================================================
   3D STACKING CARD LIST WITH DEPTH BLUR & STAGGERED HOVER
   ============================================================ */
.c3d-card-list {
    list-style: none;
    margin: 0;
    padding: 0 0 54px 0;
    position: relative;
    perspective: 1100px;
    transform-style: preserve-3d;
    display: flex;
    flex-direction: column;
}

/* Collapsed (Resting) 3D Stack: items overlap tightly with progressive Z-depth & blur */
.c3d-item {
    position: relative;
    transform-origin: center top;
    margin-top: 0;
    transition:
        margin-top 0.48s cubic-bezier(0.22, 1, 0.36, 1),
        transform 0.48s cubic-bezier(0.22, 1, 0.36, 1),
        filter 0.38s ease,
        opacity 0.38s ease;
    transition-delay: calc(var(--i, 0) * 32ms);
}

.c3d-item + .c3d-item {
    margin-top: -88px;
}

/* Depth-of-field blur & 3D recession for stacked background cards */
.c3d-item:not(:first-child) {
    transform:
        translate3d(0, calc(min(var(--i, 0), 4) * 4px), calc(min(var(--i, 0), 4) * -36px))
        scale(calc(1 - min(var(--i, 0), 4) * 0.048));
    filter: blur(calc(min(var(--i, 0), 4) * 1.15px)) brightness(calc(1 - min(var(--i, 0), 4) * 0.14));
    opacity: calc(1 - min(var(--i, 0), 4) * 0.14);
}

/* Hide cards deeper than 4 slots in the collapsed stack so the deck stays sleek */
.c3d-item:nth-child(n + 5) {
    margin-top: -102px;
    opacity: 0;
    pointer-events: none;
}

/* STAGGERED UNSTACK ON HOVER OR PIN-OPEN */
.c3d-stack-group:hover .c3d-card-list,
.c3d-stack-group.is-expanded .c3d-card-list {
    padding-bottom: 6px;
}

.c3d-stack-group:hover .c3d-item,
.c3d-stack-group.is-expanded .c3d-item {
    transform: translate3d(0, 0, 0) scale(1);
    filter: blur(0) brightness(1);
    opacity: 1;
    pointer-events: auto;
}

.c3d-stack-group:hover .c3d-item + .c3d-item,
.c3d-stack-group.is-expanded .c3d-item + .c3d-item {
    margin-top: 10px;
}

/* DEPTH-OF-FIELD RACK FOCUS ON SIBLING HOVER WHILE EXPANDED */
.c3d-stack-group:hover .c3d-card-list:has(.c3d-item:hover) .c3d-item:not(:hover),
.c3d-stack-group.is-expanded .c3d-card-list:has(.c3d-item:hover) .c3d-item:not(:hover) {
    transform: translate3d(0, 0, -24px) scale(0.978);
    filter: blur(1.4px) brightness(0.72);
    opacity: 0.82;
    transition-delay: 0ms;
}

.c3d-stack-group:hover .c3d-item:hover,
.c3d-stack-group.is-expanded .c3d-item:hover {
    transform: translate3d(0, -2px, 24px) scale(1.018);
    filter: blur(0) brightness(1.04);
    opacity: 1;
    z-index: 40 !important;
    transition-delay: 0ms;
}

.c3d-card {
    display: grid;
    grid-template-columns: 74px minmax(0, 1fr);
    align-items: center;
    gap: 14px;
    padding: 14px 16px;
    background: linear-gradient(160deg, rgba(15, 23, 42, 0.96) 0%, rgba(7, 13, 27, 0.98) 100%);
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-top: 1px solid color-mix(in srgb, var(--stack-accent, #64ffda) 42%, rgba(255, 255, 255, 0.12));
    border-left: 3px solid var(--stack-accent, #64ffda);
    border-radius: 12px;
    box-shadow: 0 12px 28px rgba(2, 6, 23, 0.65);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.c3d-item:hover .c3d-card,
.c3d-item:target .c3d-card {
    border-color: var(--stack-accent, #64ffda);
    box-shadow: 0 14px 36px rgba(2, 6, 23, 0.8), 0 0 20px color-mix(in srgb, var(--stack-accent, #64ffda) 22%, transparent);
}

.c3d-card-sym {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 58px;
    background: rgba(2, 6, 23, 0.72);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 9px;
    color: var(--stack-accent, #64ffda);
    font-size: 1.32rem;
    font-weight: 700;
}

.c3d-card-main {
    min-width: 0;
}

.c3d-card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 3px;
}

.c3d-card-name {
    font-size: 0.94rem;
    font-weight: 700;
    color: #ffffff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.c3d-card-val {
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    font-variant-numeric: tabular-nums;
    margin-bottom: 5px;
    line-height: 1.3;
}

.c3d-val-num {
    font-size: 0.84rem;
    font-weight: 700;
    color: #ffd700;
}

.c3d-val-unit {
    margin-left: 6px;
    font-size: 0.74rem;
    color: #94a3b8;
}

.c3d-card-desc {
    margin: 0;
    font-size: 0.78rem;
    color: #cbd5e1;
    line-height: 1.42;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.c3d-item:hover .c3d-card-desc {
    -webkit-line-clamp: unset;
}

.c3d-copy-btn {
    padding: 3px 8px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 5px;
    color: #94a3b8;
    font-family: inherit;
    font-size: 0.68rem;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
    transition: all 0.15s ease;
}

.c3d-copy-btn:hover {
    border-color: var(--stack-accent, #64ffda);
    color: #ffffff;
    background: rgba(100, 255, 218, 0.1);
}

.c3d-copy-btn.is-copied {
    border-color: #34d399;
    color: #34d399;
    background: rgba(16, 185, 129, 0.16);
}

.c3d-empty-state {
    padding: 40px 12px;
    text-align: center;
    color: #94a3b8;
    font-size: 0.9rem;
}

@media (max-width: 960px) {
    .c3d-stacks-grid {
        grid-template-columns: 1fr;
    }
}

@media (prefers-reduced-motion: reduce) {
    .c3d-item,
    .c3d-item:not(:first-child),
    .c3d-item:nth-child(n + 5) {
        margin-top: 10px !important;
        transform: none !important;
        filter: none !important;
        opacity: 1 !important;
        pointer-events: auto !important;
        transition: none !important;
    }
}
</style>

<script nonce="<?= $nonce ?>">
document.addEventListener('DOMContentLoaded', () => {
    const groups = Array.from(document.querySelectorAll('.c3d-stack-group'));
    const allItems = Array.from(document.querySelectorAll('.c3d-item'));
    const toggleAllBtn = document.getElementById('btn-toggle-all-stacks');
    const searchInput = document.getElementById('constants-filter');
    const clearBtn = document.getElementById('constants-filter-clear');
    const countLabel = document.getElementById('constants-count-label');
    const emptyEl = document.getElementById('constants-empty');
    const total = allItems.length;

    function syncGroupButton(group) {
        const expanded = group.classList.contains('is-expanded');
        const btn = group.querySelector('.c3d-stack-toggle');
        const lbl = group.querySelector('.c3d-toggle-label');
        if (btn) btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        if (lbl) lbl.textContent = expanded ? 'Stack' : 'Pin Open';
    }

    function syncToggleAllBtn() {
        if (!toggleAllBtn) return;
        const allOpen = groups.every(g => g.style.display === 'none' || g.classList.contains('is-expanded'));
        toggleAllBtn.classList.toggle('is-active', allOpen);
        toggleAllBtn.setAttribute('aria-pressed', allOpen ? 'true' : 'false');
        toggleAllBtn.textContent = allOpen ? 'Stack All' : 'Expand All Stacks';
    }

    groups.forEach(group => {
        const btn = group.querySelector('.c3d-stack-toggle');
        if (btn) {
            btn.addEventListener('click', () => {
                group.classList.toggle('is-expanded');
                syncGroupButton(group);
                syncToggleAllBtn();
            });
        }
    });

    if (toggleAllBtn) {
        toggleAllBtn.addEventListener('click', () => {
            const next = toggleAllBtn.getAttribute('aria-pressed') !== 'true';
            groups.forEach(g => {
                g.classList.toggle('is-expanded', next);
                syncGroupButton(g);
            });
            syncToggleAllBtn();
        });
    }

    // If URL has a #hash anchor, automatically expand the containing stack
    if (window.location.hash) {
        const target = document.getElementById(window.location.hash.slice(1));
        if (target) {
            const parentGroup = target.closest('.c3d-stack-group');
            if (parentGroup) {
                parentGroup.classList.add('is-expanded');
                syncGroupButton(parentGroup);
                syncToggleAllBtn();
            }
        }
    }

    // Live search: auto-expands matching stacks and re-indexes visible cards
    function applySearch() {
        const q = (searchInput ? searchInput.value : '').toLowerCase().trim();
        if (clearBtn) clearBtn.style.display = q ? 'block' : 'none';

        let visibleTotal = 0;
        let visibleGroups = 0;

        groups.forEach(group => {
            const items = Array.from(group.querySelectorAll('.c3d-item'));
            let visibleInGroup = 0;

            items.forEach(item => {
                const hay = item.getAttribute('data-search') || '';
                const match = !q || hay.includes(q);
                item.style.display = match ? '' : 'none';
                if (match) {
                    item.style.setProperty('--i', String(visibleInGroup));
                    item.style.zIndex = String(items.length - visibleInGroup);
                    visibleInGroup++;
                    visibleTotal++;
                }
            });

            group.style.display = visibleInGroup > 0 ? '' : 'none';
            if (visibleInGroup > 0) {
                visibleGroups++;
                const cntEl = group.querySelector('.c3d-toggle-count');
                if (cntEl) cntEl.textContent = String(visibleInGroup);
                if (q) {
                    group.classList.add('is-expanded');
                    syncGroupButton(group);
                }
            }
        });

        if (countLabel) {
            countLabel.textContent = q
                ? `Showing ${visibleTotal} of ${total} constants across ${visibleGroups} regime${visibleGroups === 1 ? '' : 's'}`
                : `${total} CODATA 2022 Constants · 4 Regime Stacks`;
        }
        if (emptyEl) emptyEl.style.display = visibleTotal === 0 ? 'block' : 'none';
        syncToggleAllBtn();
    }

    if (searchInput) searchInput.addEventListener('input', applySearch);
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            searchInput.value = '';
            groups.forEach(g => {
                g.classList.remove('is-expanded');
                syncGroupButton(g);
            });
            applySearch();
            searchInput.focus();
        });
    }

    document.querySelectorAll('.c3d-copy-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const val = btn.getAttribute('data-copy') || '';
            if (!val) return;
            try {
                await navigator.clipboard.writeText(val);
                btn.textContent = '✓';
                btn.classList.add('is-copied');
                setTimeout(() => {
                    btn.textContent = 'Copy';
                    btn.classList.remove('is-copied');
                }, 1200);
            } catch (err) {}
        });
    });
});
</script>
