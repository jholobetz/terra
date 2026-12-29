<?php
$catKey = (string)($category ?? 'classical-mechanics');
$catName = (string)($category_name ?? 'Physics');
$engineLabel = (string)($engine ?? 'Numerical Solver');
$eqList = (!empty($equations) && is_array($equations)) ? array_values($equations) : [];
$eqIds = (!empty($equation_ids) && is_array($equation_ids)) ? array_values($equation_ids) : [];
$primaryFid = (string)($primary_formula_id ?? ($eqIds[0] ?? ''));
$primaryLatex = !empty($eqList) ? (string)$eqList[0] : '';

if ($primaryFid !== '') {
    $dissectHref = '/physics/equation-explainer?id=' . rawurlencode($primaryFid) . '&domain=' . rawurlencode($catKey);
} elseif ($primaryLatex !== '') {
    $dissectHref = '/physics/equation-explainer?latex=' . rawurlencode($primaryLatex);
} else {
    $dissectHref = '/physics/equation-explainer';
}
$topicHubHref = '/physics/topic/' . rawurlencode($catKey);
?>
<article class="so-page simulation-view" data-category="<?= htmlspecialchars($catKey, ENT_QUOTES, 'UTF-8') ?>">
    <header class="sp-masthead sim-page-header">
        <div class="sp-title-block">
            <span class="sp-kicker"><?= htmlspecialchars($catName, ENT_QUOTES, 'UTF-8') ?> &middot; <?= htmlspecialchars($engineLabel, ENT_QUOTES, 'UTF-8') ?></span>
            <h1 class="sp-title"><?= htmlspecialchars((string)$title, ENT_QUOTES, 'UTF-8') ?></h1>
            <p class="sp-subtitle description"><?= htmlspecialchars((string)$description, ENT_QUOTES, 'UTF-8') ?></p>
        </div>
        <div class="sp-actions">
            <a href="/physics/simulations" class="so-nav-link">&larr; Observatory</a>
            <a href="<?= htmlspecialchars($topicHubHref, ENT_QUOTES, 'UTF-8') ?>" class="so-nav-link"><?= htmlspecialchars($catName, ENT_QUOTES, 'UTF-8') ?> Hub &rarr;</a>
            <?php if ($primaryFid !== '' || $primaryLatex !== ''): ?>
                <a href="<?= htmlspecialchars($dissectHref, ENT_QUOTES, 'UTF-8') ?>" class="so-nav-link sp-nav-link--themed">Dissect Equation &rarr;</a>
            <?php endif; ?>
        </div>
    </header>

    <div class="simulation-layout">
        <div class="canvas-panel">
            <div id="canvas-container" class="canvas-container">
                <canvas id="simulation-canvas"></canvas>
            </div>
        </div>

        <aside class="controls-panel" aria-label="Simulation Controls">
            <div class="sp-controls-head">
                <h2>Instrument Controls</h2>
                <?php if ($engineLabel !== ''): ?>
                    <span class="sp-solver-pill"><?= htmlspecialchars($engineLabel, ENT_QUOTES, 'UTF-8') ?></span>
                <?php endif; ?>
            </div>
            <div id="controls" class="controls">
                <!-- Controls injected by simulation script -->
            </div>
        </aside>

        <section class="physics-info">
            <div class="sp-manifold-head">
                <div class="sp-manifold-title-group">
                    <span class="sp-kicker">Governing Identities</span>
                    <h2>Physical Manifold &amp; Governing Equations</h2>
                </div>
                <a href="<?= htmlspecialchars($topicHubHref, ENT_QUOTES, 'UTF-8') ?>" class="sp-domain-bridge">
                    Explore <?= htmlspecialchars($catName, ENT_QUOTES, 'UTF-8') ?> Treatise &rarr;
                </a>
            </div>
            <p class="sp-physics-prose"><?= $physics ?></p>

            <?php if (!empty($formulas) && is_array($formulas)): ?>
                <?php $this->render('physics/_equations_partial', ['formulas' => $formulas, 'equations' => $eqList, 'breakdowns' => $breakdowns ?? [], 'nonce' => $nonce]); ?>
            <?php elseif (!empty($eqList)): ?>
                <ul class="equations sp-eq-ledger">
                    <?php foreach ($eqList as $idx => $eq):
                        $rowFid = (string)($eqIds[$idx] ?? '');
                        $rowHref = $rowFid !== ''
                            ? '/physics/equation-explainer?id=' . rawurlencode($rowFid) . '&domain=' . rawurlencode($catKey)
                            : '/physics/equation-explainer?latex=' . rawurlencode((string)$eq);
                    ?>
                        <li class="sp-eq-row">
                            <span class="sp-eq-num"><?= sprintf('%02d', $idx + 1) ?></span>
                            <a href="<?= htmlspecialchars($rowHref, ENT_QUOTES, 'UTF-8') ?>"
                               class="sp-eq-link"
                               <?php if ($rowFid !== ''): ?>data-formula-id="<?= htmlspecialchars($rowFid, ENT_QUOTES, 'UTF-8') ?>"<?php endif; ?>
                               title="Open governing equation in Equation Explainer">
                                \( \displaystyle <?= $eq ?> \)
                            </a>
                            <button type="button"
                                    class="sim-copy-eq-btn"
                                    data-copy="<?= htmlspecialchars((string)$eq, ENT_QUOTES, 'UTF-8') ?>"
                                    title="Copy raw LaTeX to clipboard">
                                Copy LaTeX
                            </button>
                        </li>
                    <?php endforeach; ?>
                </ul>
            <?php endif; ?>
        </section>
    </div>
</article>

<script nonce="<?= $nonce ?>">
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.sim-copy-eq-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const tex = btn.getAttribute('data-copy') || '';
            if (!tex) return;
            try {
                await navigator.clipboard.writeText(tex);
                const prev = btn.textContent;
                btn.textContent = 'Copied';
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
