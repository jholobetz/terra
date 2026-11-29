<?php
$catThemeMap = [
    'classical-mechanics' => ['#38bdf8', 'rgba(56, 189, 248, 0.10)', 'rgba(56, 189, 248, 0.35)'],
    'astrophysics'        => ['#fbbf24', 'rgba(251, 191, 36, 0.10)', 'rgba(251, 191, 36, 0.35)'],
    'relativity'          => ['#c084fc', 'rgba(192, 132, 252, 0.10)', 'rgba(192, 132, 252, 0.35)'],
    'quantum-physics'     => ['#64ffda', 'rgba(100, 255, 218, 0.10)', 'rgba(100, 255, 218, 0.35)'],
    'electromagnetism'    => ['#60a5fa', 'rgba(96, 165, 250, 0.10)', 'rgba(96, 165, 250, 0.35)'],
    'thermodynamics-statistical-mechanics' => ['#f97316', 'rgba(249, 115, 22, 0.10)', 'rgba(249, 115, 22, 0.35)'],
    'fluids-nonlinear'    => ['#22d3ee', 'rgba(34, 211, 238, 0.10)', 'rgba(34, 211, 238, 0.35)'],
];
$catKey = $category ?? 'classical-mechanics';
[$themeHex, $themeBg, $themeBorder] = $catThemeMap[$catKey] ?? $catThemeMap['classical-mechanics'];
$primaryLatex = (!empty($equations) && is_array($equations)) ? (string)$equations[0] : '';
$dissectHref = $primaryLatex !== ''
    ? '/physics/equation-explainer?latex=' . rawurlencode($primaryLatex)
    : '/physics/equation-explainer';
?>
<article class="wb-container simulation-view" style="--theme-color: <?= $themeHex ?>; --theme-bg-color: <?= $themeBg ?>; --theme-border-color: <?= $themeBorder ?>; --accent-color: <?= $themeHex ?>;">
    <header class="wb-header sim-page-header">
        <div class="sim-page-title-block">
            <h1><?= htmlspecialchars((string)$title, ENT_QUOTES, 'UTF-8') ?></h1>
            <p class="wb-tagline description"><?= htmlspecialchars((string)$description, ENT_QUOTES, 'UTF-8') ?></p>
        </div>
        <div class="sim-page-actions">
            <a href="/physics/simulations" class="wb-btn-mini sim-hdr-link">&larr; Observatory</a>
            <?php if ($primaryLatex !== ''): ?>
                <a href="<?= htmlspecialchars($dissectHref, ENT_QUOTES, 'UTF-8') ?>" class="wb-btn-mini sim-hdr-link is-accent">Dissect Equation &rarr;</a>
            <?php endif; ?>
        </div>
    </header>

    <div class="simulation-layout">
        <div class="canvas-panel">
            <div id="canvas-container" class="canvas-container">
                <canvas id="simulation-canvas"></canvas>
            </div>
        </div>

        <aside class="controls-panel wb-card" aria-label="Simulation Controls">
            <div class="wb-card-head sim-controls-head">
                <h2>Controls</h2>
                <?php if (!empty($engine)): ?>
                    <span class="wb-count-pill"><?= htmlspecialchars((string)$engine, ENT_QUOTES, 'UTF-8') ?></span>
                <?php endif; ?>
            </div>
            <div id="controls" class="controls">
                <!-- Controls injected by simulation script -->
            </div>
        </aside>

        <section class="physics-info wb-card">
            <div class="wb-card-head">
                <h2>Physical Manifold &amp; Governing Equations</h2>
                <?php if (!empty($category_name)): ?>
                    <span class="wb-count-pill"><?= htmlspecialchars((string)$category_name, ENT_QUOTES, 'UTF-8') ?></span>
                <?php endif; ?>
            </div>
            <p><?= $physics ?></p>
            <?php if (!empty($formulas) && is_array($formulas)): ?>
                <?php $this->render('physics/_equations_partial', ['formulas' => $formulas, 'equations' => $equations ?? [], 'breakdowns' => $breakdowns ?? [], 'nonce' => $nonce]); ?>
            <?php elseif (!empty($equations) && is_array($equations)): ?>
                <div class="equations sim-equations-grid">
                    <?php foreach ($equations as $eq): ?>
                        <div class="sim-equation-item wb-math-well">
                            <div class="sim-eq-scroll">\[ <?= $eq ?> \]</div>
                            <button type="button" class="wb-btn-mini sim-copy-eq-btn" data-copy="<?= htmlspecialchars((string)$eq, ENT_QUOTES, 'UTF-8') ?>" title="Copy LaTeX">
                                Copy LaTeX
                            </button>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
        </section>
    </div>
</article>

<style>
.sim-page-header {
    flex-direction: row;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 12px;
}
.sim-page-title-block {
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-width: 880px;
}
.sim-page-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
}
.sim-hdr-link {
    text-decoration: none;
    padding: 6px 11px;
    font-size: 0.76rem;
}
.sim-hdr-link.is-accent {
    border-color: var(--wb-accent-border);
    color: var(--wb-accent);
    background: var(--wb-accent-bg);
}
.simulation-view .simulation-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 325px;
    gap: 20px;
    margin-bottom: 24px;
    align-items: start;
}
.simulation-view .canvas-panel {
    min-width: 0;
}
.simulation-view .controls-panel {
    position: sticky;
    top: 84px;
    min-width: 0;
    padding: 16px 18px;
}
.sim-controls-head {
    margin-bottom: 12px;
}
.simulation-view .controls-panel h2 {
    margin: 0;
    font-size: 1.02rem;
    color: #ffffff;
}
.simulation-view .controls input[type="range"] {
    accent-color: var(--wb-accent);
    cursor: pointer;
}
.simulation-view .physics-info {
    grid-column: 1 / -1;
    min-width: 0;
}
.simulation-view .physics-info h2 {
    text-transform: none;
    letter-spacing: normal;
    color: #ffffff;
    font-size: 1.04rem;
    margin: 0;
}
.sim-equations-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 12px;
    margin-top: 14px;
}
.sim-equation-item {
    position: relative;
    flex-direction: column;
    gap: 8px;
    padding: 14px 16px;
    color: #ffd700;
    min-width: 0;
}
.sim-eq-scroll {
    width: 100%;
    overflow-x: auto;
    text-align: center;
}
.sim-copy-eq-btn {
    align-self: flex-end;
    font-size: 0.68rem;
    padding: 2px 8px;
}
@media (max-width: 960px) {
    .simulation-view .simulation-layout {
        grid-template-columns: minmax(0, 1fr);
    }
    .simulation-view .controls-panel {
        position: static;
    }
}
</style>

<script nonce="<?= $nonce ?>">
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.sim-copy-eq-btn').forEach(btn => {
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
});
</script>

<?php
$harnessVer = @filemtime(PROJECT_ROOT . '/public/js/lib/webgl_physics_harness.js') ?: 1;
$simJsVer = @filemtime(PROJECT_ROOT . "/public/js/simulations/{$slug}.js") ?: 1;
?>
<script src="/js/lib/webgl_physics_harness.js?v=<?= $harnessVer ?>" nonce="<?= $nonce ?>"></script>
<script src="/js/simulations/<?= htmlspecialchars($slug, ENT_QUOTES, 'UTF-8') ?>.js?v=<?= $simJsVer ?>" nonce="<?= $nonce ?>"></script>
