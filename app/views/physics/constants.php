<?php
$regimeMap = [
    'c'          => ['id' => 'spacetime', 'label' => 'Spacetime & Planck', 'color' => '#38bdf8'],
    'G'          => ['id' => 'spacetime', 'label' => 'Spacetime & Planck', 'color' => '#38bdf8'],
    'l-P'        => ['id' => 'spacetime', 'label' => 'Spacetime & Planck', 'color' => '#38bdf8'],
    't-P'        => ['id' => 'spacetime', 'label' => 'Spacetime & Planck', 'color' => '#38bdf8'],
    'm-P'        => ['id' => 'spacetime', 'label' => 'Spacetime & Planck', 'color' => '#38bdf8'],
    'h-bar'      => ['id' => 'quantum',   'label' => 'Quantum & Atomic',   'color' => '#34d399'],
    'h'          => ['id' => 'quantum',   'label' => 'Quantum & Atomic',   'color' => '#34d399'],
    'alpha'      => ['id' => 'quantum',   'label' => 'Quantum & Atomic',   'color' => '#34d399'],
    'm-e'        => ['id' => 'quantum',   'label' => 'Quantum & Atomic',   'color' => '#34d399'],
    'm-p'        => ['id' => 'quantum',   'label' => 'Quantum & Atomic',   'color' => '#34d399'],
    'm-n'        => ['id' => 'quantum',   'label' => 'Quantum & Atomic',   'color' => '#34d399'],
    'u'          => ['id' => 'quantum',   'label' => 'Quantum & Atomic',   'color' => '#34d399'],
    'R-inf'      => ['id' => 'quantum',   'label' => 'Quantum & Atomic',   'color' => '#34d399'],
    'a-0'        => ['id' => 'quantum',   'label' => 'Quantum & Atomic',   'color' => '#34d399'],
    'e'          => ['id' => 'em',        'label' => 'Electromagnetism',   'color' => '#60a5fa'],
    'epsilon-0'  => ['id' => 'em',        'label' => 'Electromagnetism',   'color' => '#60a5fa'],
    'mu-0'       => ['id' => 'em',        'label' => 'Electromagnetism',   'color' => '#60a5fa'],
    'mu-B'       => ['id' => 'em',        'label' => 'Electromagnetism',   'color' => '#60a5fa'],
    'mu-N'       => ['id' => 'em',        'label' => 'Electromagnetism',   'color' => '#60a5fa'],
    'F'          => ['id' => 'em',        'label' => 'Electromagnetism',   'color' => '#60a5fa'],
    'k-B'        => ['id' => 'thermo',    'label' => 'Thermodynamics',     'color' => '#fbbf24'],
    'N-A'        => ['id' => 'thermo',    'label' => 'Thermodynamics',     'color' => '#fbbf24'],
    'R'          => ['id' => 'thermo',    'label' => 'Thermodynamics',     'color' => '#fbbf24'],
    'sigma-sb'   => ['id' => 'thermo',    'label' => 'Thermodynamics',     'color' => '#fbbf24'],
];
$defaultRegime = ['id' => 'quantum', 'label' => 'Fundamental Constant', 'color' => '#64ffda'];
?>

<article class="constants-stack-page" style="--accent-color: var(--accent-default, #64ffda);">
    <!-- Compact Cosmic Instrument Command Header -->
    <header class="cs-header">
        <div class="cs-header-left">
            <h1>Fundamental Physical Constants</h1>
            <p class="cs-tagline">NIST CODATA 2022 recommended values governing physical law — scroll through the 3D specimen stack or filter by regime.</p>
        </div>
        <div class="cs-header-actions">
            <a href="/physics/symbols" class="cs-action-btn">Symbols Lexicon</a>
            <a href="/physics/lab-tools" class="cs-action-btn cs-action-primary">Lab Tools</a>
        </div>
    </header>

    <!-- Unified Filter & Regime Bar -->
    <div class="cs-toolbar">
        <div class="cs-search-wrap">
            <svg class="cs-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
            </svg>
            <input type="text" id="constants-filter" class="cs-search-input" placeholder="Search quantity, symbol, unit, or value..." autocomplete="off" />
            <button type="button" id="constants-filter-clear" class="cs-search-clear" aria-label="Clear filter" style="display: none;">&times;</button>
        </div>

        <div class="cs-regime-pills" role="group" aria-label="Filter by Physics Regime">
            <button type="button" class="cs-pill active" data-regime="all">All (<?= count($constants) ?>)</button>
            <button type="button" class="cs-pill" data-regime="spacetime">Spacetime &amp; Planck</button>
            <button type="button" class="cs-pill" data-regime="quantum">Quantum &amp; Atomic</button>
            <button type="button" class="cs-pill" data-regime="em">Electromagnetism</button>
            <button type="button" class="cs-pill" data-regime="thermo">Thermodynamics</button>
        </div>

        <span id="constants-count-label" class="cs-count-label">
            <?= count($constants) ?> / <?= count($constants) ?>
        </span>
    </div>

    <!-- CSS 3D Stacking Specimen Deck -->
    <div id="constants-stack-deck" class="cs-stack-deck">
        <?php
        $idx = 0;
        foreach ($constants as $slug => $c):
            $regime = $regimeMap[$slug] ?? $defaultRegime;
            $valStr = (string) ($c['value'] ?? '');
            $unitStr = (string) ($c['unit'] ?? '');
            $copyPayload = trim($valStr . ($unitStr !== '' ? ' ' . $unitStr : ''));
            $searchHaystack = strtolower(trim(
                ($c['name'] ?? '') . ' ' . ($c['symbol'] ?? '') . ' ' . $valStr . ' ' . $unitStr . ' ' . ($c['description'] ?? '') . ' ' . $slug . ' ' . $regime['label']
            ));
            $slot = min($idx, 7);
            $idx++;
        ?>
            <section class="cs-plate"
                     id="<?= htmlspecialchars($slug) ?>"
                     data-regime="<?= htmlspecialchars($regime['id']) ?>"
                     data-search="<?= htmlspecialchars($searchHaystack) ?>"
                     style="--slot: <?= $slot ?>; --plate-accent: <?= htmlspecialchars($regime['color']) ?>; z-index: <?= $idx ?>;">
                <div class="cs-plate-inner">
                    <div class="cs-plate-symbol">
                        <span class="cs-plate-index"><?= str_pad((string) $idx, 2, '0', STR_PAD_LEFT) ?></span>
                        <span class="cs-symbol-math">\( <?= $c['symbol'] ?> \)</span>
                    </div>

                    <div class="cs-plate-body">
                        <div class="cs-plate-meta">
                            <span class="cs-regime-dot" style="background: <?= htmlspecialchars($regime['color']) ?>;"></span>
                            <span class="cs-regime-label" style="color: <?= htmlspecialchars($regime['color']) ?>;"><?= htmlspecialchars($regime['label']) ?></span>
                        </div>
                        <h2 class="cs-plate-title"><?= htmlspecialchars($c['name']) ?></h2>
                        <p class="cs-plate-desc"><?= htmlspecialchars($c['description'] ?? '') ?></p>
                    </div>

                    <div class="cs-plate-readout">
                        <div class="cs-val-block">
                            <span class="cs-val-num"><?= htmlspecialchars($valStr !== '' ? $valStr : 'Pending') ?></span>
                            <?php if ($unitStr !== ''): ?>
                                <span class="cs-val-unit"><?= htmlspecialchars($unitStr) ?></span>
                            <?php endif; ?>
                        </div>
                        <?php if ($copyPayload !== ''): ?>
                            <button type="button" class="cs-copy-btn" data-copy="<?= htmlspecialchars($copyPayload) ?>" title="Copy value and unit">
                                Copy Value
                            </button>
                        <?php endif; ?>
                    </div>
                </div>
            </section>
        <?php endforeach; ?>
    </div>

    <div id="constants-empty" class="cs-empty-state" style="display: none;">
        No constants match your filter.
    </div>
</article>

<style>
.constants-stack-page {
    max-width: 1120px;
    margin: 0 auto;
    padding: 8px 0 96px;
    font-family: 'Space Grotesk', sans-serif;
}

.cs-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 14px;
    padding-bottom: 14px;
    margin-bottom: 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.cs-header-left h1 {
    margin: 0 0 4px 0;
    font-size: 1.7rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #ffffff;
}

.cs-tagline {
    margin: 0;
    font-size: 0.88rem;
    color: var(--text-muted, #94a3b8);
    max-width: 680px;
    line-height: 1.4;
}

.cs-header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

.cs-action-btn {
    display: inline-flex;
    align-items: center;
    padding: 7px 12px;
    background: rgba(15, 23, 42, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.14);
    color: #cbd5e1;
    border-radius: 8px;
    text-decoration: none;
    font-size: 0.78rem;
    font-weight: 600;
    transition: all 0.15s ease;
}

.cs-action-btn:hover {
    background: rgba(255, 255, 255, 0.08);
    color: #ffffff;
}

.cs-action-primary {
    background: rgba(100, 255, 218, 0.12);
    border-color: rgba(100, 255, 218, 0.4);
    color: #64ffda;
    font-weight: 700;
}

.cs-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px 14px;
    margin-bottom: 24px;
}

.cs-search-wrap {
    position: relative;
    flex: 1;
    min-width: 220px;
    max-width: 340px;
}

.cs-search-icon {
    position: absolute;
    left: 11px;
    top: 50%;
    transform: translateY(-50%);
    width: 15px;
    height: 15px;
    fill: #64748b;
    pointer-events: none;
}

.cs-search-input {
    width: 100%;
    box-sizing: border-box;
    padding: 7px 30px 7px 32px;
    background: rgba(15, 23, 42, 0.7);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 8px;
    color: #f8fafc;
    font-family: inherit;
    font-size: 0.82rem;
    outline: none;
    transition: border-color 0.15s ease;
}

.cs-search-input:focus {
    border-color: rgba(100, 255, 218, 0.5);
}

.cs-search-clear {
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

.cs-regime-pills {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
}

.cs-pill {
    padding: 5px 11px;
    background: rgba(15, 23, 42, 0.65);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 999px;
    color: #94a3b8;
    font-family: inherit;
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
}

.cs-pill:hover {
    color: #ffffff;
    border-color: rgba(255, 255, 255, 0.24);
}

.cs-pill.active {
    background: rgba(100, 255, 218, 0.15);
    border-color: rgba(100, 255, 218, 0.5);
    color: #64ffda;
}

.cs-count-label {
    font-size: 0.76rem;
    color: #64748b;
    font-family: 'JetBrains Mono', monospace;
    font-variant-numeric: tabular-nums;
}

/* CSS 3D Stacking Card List Deck */
.cs-stack-deck {
    display: flex;
    flex-direction: column;
    gap: 18px;
    perspective: 1400px;
    padding-bottom: 120px;
}

.cs-plate {
    position: sticky;
    top: calc(78px + var(--slot, 0) * 14px);
    transform-origin: center top;
    will-change: transform, filter;
    transition: box-shadow 0.2s ease, border-color 0.2s ease;
}

.cs-plate-inner {
    display: grid;
    grid-template-columns: 116px minmax(0, 1fr) 280px;
    align-items: center;
    gap: 20px;
    padding: 20px 24px;
    background: linear-gradient(180deg, rgba(15, 23, 42, 0.96) 0%, rgba(7, 13, 27, 0.98) 100%);
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-top: 1px solid color-mix(in srgb, var(--plate-accent, #64ffda) 45%, rgba(255, 255, 255, 0.12));
    border-left: 3px solid var(--plate-accent, #64ffda);
    border-radius: 14px;
    box-shadow: 0 -14px 34px rgba(2, 6, 23, 0.85), 0 12px 28px rgba(0, 0, 0, 0.45);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
}

.cs-plate:hover .cs-plate-inner {
    border-color: color-mix(in srgb, var(--plate-accent, #64ffda) 55%, rgba(255, 255, 255, 0.15));
}

.cs-plate:target .cs-plate-inner {
    border-color: #64ffda;
    box-shadow: 0 0 0 1px rgba(100, 255, 218, 0.45), 0 16px 40px rgba(100, 255, 218, 0.14);
}

.cs-plate-symbol {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 10px 8px;
    background: rgba(2, 6, 23, 0.65);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 10px;
    position: relative;
}

.cs-plate-index {
    position: absolute;
    top: 6px;
    left: 8px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.64rem;
    color: #475569;
    font-weight: 700;
}

.cs-symbol-math {
    color: var(--plate-accent, #64ffda);
    font-size: 1.55rem;
    font-weight: 700;
    line-height: 1.2;
}

.cs-plate-body {
    min-width: 0;
}

.cs-plate-meta {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 4px;
}

.cs-regime-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    display: inline-block;
}

.cs-regime-label {
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
}

.cs-plate-title {
    margin: 0 0 6px 0;
    font-size: 1.12rem;
    font-weight: 700;
    color: #ffffff;
    line-height: 1.25;
}

.cs-plate-desc {
    margin: 0;
    font-size: 0.84rem;
    color: #cbd5e1;
    line-height: 1.5;
}

.cs-plate-readout {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
    text-align: right;
    padding-left: 16px;
    border-left: 1px solid rgba(255, 255, 255, 0.07);
}

.cs-val-block {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    font-variant-numeric: tabular-nums;
}

.cs-val-num {
    font-size: 0.96rem;
    font-weight: 700;
    color: #ffd700;
    word-break: break-all;
}

.cs-val-unit {
    font-size: 0.78rem;
    color: #94a3b8;
}

.cs-copy-btn {
    padding: 5px 11px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 6px;
    color: #cbd5e1;
    font-family: inherit;
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
}

.cs-copy-btn:hover {
    border-color: rgba(100, 255, 218, 0.45);
    color: #ffffff;
    background: rgba(100, 255, 218, 0.1);
}

.cs-copy-btn.is-copied {
    border-color: #34d399;
    color: #34d399;
    background: rgba(16, 185, 129, 0.15);
}

.cs-empty-state {
    padding: 40px 12px;
    text-align: center;
    color: #94a3b8;
    font-size: 0.9rem;
}

@media (max-width: 860px) {
    .cs-plate-inner {
        grid-template-columns: 84px minmax(0, 1fr);
        padding: 16px 18px;
        gap: 14px;
    }
    .cs-plate-readout {
        grid-column: 1 / -1;
        flex-direction: row;
        justify-content: space-between;
        align-items: center;
        text-align: left;
        padding-left: 0;
        padding-top: 12px;
        border-left: none;
        border-top: 1px solid rgba(255, 255, 255, 0.07);
    }
    .cs-val-block {
        align-items: flex-start;
    }
}

@media (prefers-reduced-motion: reduce) {
    .cs-plate {
        position: static;
        transform: none !important;
        filter: none !important;
    }
}
</style>

<script nonce="<?= $nonce ?>">
document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('constants-filter');
    const clearBtn = document.getElementById('constants-filter-clear');
    const countLabel = document.getElementById('constants-count-label');
    const emptyEl = document.getElementById('constants-empty');
    const pills = Array.from(document.querySelectorAll('.cs-pill'));
    const plates = Array.from(document.querySelectorAll('#constants-stack-deck .cs-plate'));
    const total = plates.length;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let activeRegime = 'all';
    let visiblePlates = plates.slice();
    let rafPending = false;

    function updateStackTransforms() {
        rafPending = false;
        if (reduceMotion) return;

        for (let i = 0; i < visiblePlates.length; i++) {
            const plate = visiblePlates[i];
            const next = visiblePlates[i + 1];
            if (!next) {
                plate.style.transform = 'translate3d(0, 0, 0) scale(1) rotateX(0deg)';
                plate.style.filter = 'brightness(1)';
                continue;
            }

            const curRect = plate.getBoundingClientRect();
            const nextRect = next.getBoundingClientRect();
            const overlapStart = curRect.bottom;
            const overlapEnd = curRect.top + 14;
            const span = Math.max(1, overlapStart - overlapEnd);
            const progress = Math.max(0, Math.min(1, (overlapStart - nextRect.top) / span));

            const scale = 1 - progress * 0.055;
            const tilt = progress * 2.6;
            const brightness = 1 - progress * 0.28;

            plate.style.transform = `translate3d(0, 0, 0) scale(${scale.toFixed(4)}) rotateX(${tilt.toFixed(2)}deg)`;
            plate.style.filter = `brightness(${brightness.toFixed(3)})`;
        }
    }

    function requestStackUpdate() {
        if (rafPending) return;
        rafPending = true;
        window.requestAnimationFrame(updateStackTransforms);
    }

    function applyFilter() {
        const q = (input ? input.value : '').toLowerCase().trim();
        if (clearBtn) clearBtn.style.display = q ? 'block' : 'none';

        visiblePlates = [];
        let slotIdx = 0;

        plates.forEach(plate => {
            const regime = plate.getAttribute('data-regime') || '';
            const hay = plate.getAttribute('data-search') || '';
            const matchRegime = activeRegime === 'all' || regime === activeRegime;
            const matchText = !q || hay.includes(q);
            const show = matchRegime && matchText;

            plate.style.display = show ? '' : 'none';
            if (show) {
                const slot = Math.min(slotIdx, 7);
                plate.style.setProperty('--slot', String(slot));
                plate.style.zIndex = String(slotIdx + 1);
                visiblePlates.push(plate);
                slotIdx++;
            } else {
                plate.style.transform = '';
                plate.style.filter = '';
            }
        });

        if (countLabel) countLabel.textContent = `${visiblePlates.length} / ${total}`;
        if (emptyEl) emptyEl.style.display = visiblePlates.length === 0 ? 'block' : 'none';
        requestStackUpdate();
    }

    if (input) input.addEventListener('input', applyFilter);
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            input.value = '';
            applyFilter();
            input.focus();
        });
    }

    pills.forEach(pill => {
        pill.addEventListener('click', () => {
            pills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            activeRegime = pill.getAttribute('data-regime') || 'all';
            applyFilter();
        });
    });

    document.querySelectorAll('.cs-copy-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const val = btn.getAttribute('data-copy') || '';
            if (!val) return;
            try {
                await navigator.clipboard.writeText(val);
                btn.textContent = '✓ Copied';
                btn.classList.add('is-copied');
                setTimeout(() => {
                    btn.textContent = 'Copy Value';
                    btn.classList.remove('is-copied');
                }, 1300);
            } catch (err) {}
        });
    });

    window.addEventListener('scroll', requestStackUpdate, { passive: true });
    window.addEventListener('resize', requestStackUpdate, { passive: true });
    requestStackUpdate();
});
</script>
