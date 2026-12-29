<?php
/**
 * Equations Partial — Unboxed Single-Row Open Hairline Ledger
 * Shared between Subtopic Treatises (/physics/subtopic/*) and Topic Hub Drawers (/physics/topic/*).
 * Styles loaded via external stylesheet: public/css/equations_ledger.css
 */
$hasFormulas = !empty($formulas) && is_array($formulas);

if ($hasFormulas):
    $registryValues = json_decode(@file_get_contents(PROJECT_ROOT . '/global_slug_registry.json'), true) ?: [];
    $validSlugMap = array_flip(array_values($registryValues));
    $topicsMap = json_decode(@file_get_contents(PROJECT_ROOT . '/app/config/content/categories.json'), true) ?: [];
    foreach ($topicsMap as $tSlug => $tInfo) {
        $validSlugMap[$tSlug] = true;
    }
    $notationMap = null;
    $isTopicDrawer = empty($subtopicSlug);
    $domainSlug = trim((string)($domain ?? ''));
?>
<section class="equations-section<?= $isTopicDrawer ? ' is-drawer-deck' : '' ?>">
    <?php if (!$isTopicDrawer): ?>
        <div class="eq-deck-header">
            <span class="eq-deck-kicker">GOVERNING IDENTITIES</span>
        </div>
    <?php endif; ?>

    <ul class="equations-list" id="equations-list">
        <?php foreach (array_values($formulas) as $fIdx => $f):
            $formulaId = trim((string)($f['id'] ?? ''));
            $rawEquation = trim((string)($f['equation'] ?? ''));
            $isSvgEquation = strpos($rawEquation, '<svg') === 0;
            if ($formulaId !== '') {
                $explainerHref = '/physics/equation-explainer?id=' . rawurlencode($formulaId)
                    . ($domainSlug !== '' ? '&domain=' . rawurlencode($domainSlug) : '');
            } elseif ($rawEquation !== '' && !$isSvgEquation) {
                $explainerHref = '/physics/equation-explainer?latex=' . rawurlencode($rawEquation)
                    . ($domainSlug !== '' ? '&domain=' . rawurlencode($domainSlug) : '');
            } else {
                $explainerHref = '';
            }
        ?>
            <li class="equation-item">
                <div class="platinum-formula-card">
                    <div class="formula-expand-trigger">
                        <div class="formula-ledger-title-col">
                            <span class="formula-ledger-num"><?= sprintf('%02d', $fIdx + 1) ?></span>
                            <span class="formula-card-title">
                                <?= htmlspecialchars($f['title'] ?? 'Physical Identity') ?>
                            </span>
                        </div>

                        <div class="formula-math-display" data-formula-id="<?= htmlspecialchars($formulaId) ?>">
                            <?php if ($explainerHref !== ''): ?>
                                <a href="<?= htmlspecialchars($explainerHref) ?>"
                                   class="math-content formula-math-link"
                                   title="Open in Equation Explainer &amp; Lineage">
                                    <?php if ($isSvgEquation): ?>
                                        <?= $rawEquation ?>
                                    <?php else: ?>
                                        \( \displaystyle <?= $rawEquation ?> \)
                                    <?php endif; ?>
                                </a>
                            <?php else: ?>
                                <div class="math-content">
                                    <?php if ($isSvgEquation): ?>
                                        <?= $rawEquation ?>
                                    <?php else: ?>
                                        \( \displaystyle <?= $rawEquation ?> \)
                                    <?php endif; ?>
                                </div>
                            <?php endif; ?>
                        </div>

                        <div class="formula-card-actions">
                            <span class="expand-icon">Breakdown +</span>
                        </div>
                    </div>

                    <div class="formula-body">
                        <div class="platinum-grid">
                            <div class="depth-column">
                                <h3>Physical Interpretation</h3>
                                <p><?= $f['interpretation'] ?? 'Awaiting derivation.' ?></p>
                            </div>
                            <div class="depth-column">
                                <h3>Symmetry &amp; Origin</h3>
                                <p><?= $f['symmetry_origin'] ?? 'Analysis pending.' ?></p>
                            </div>
                            <div class="depth-column">
                                <h3>Asymptotic &amp; Boundary Limits</h3>
                                <p><?= $f['limits_and_boundary'] ?? 'Case analysis pending.' ?></p>
                            </div>
                        </div>

                        <?php if (!empty($f['semantic_variables']) && is_array($f['semantic_variables'])): ?>
                            <div class="variable-definitions">
                                <h3 class="variable-defs-heading">Variables &amp; Parameters</h3>
                                <div class="variable-tags-wrap">
                                    <?php foreach ($f['semantic_variables'] as $symbol => $var):
                                        $url = '';
                                        $varName = is_array($var) ? ($var['name'] ?? $symbol) : $var;
                                        if (is_array($var)) {
                                            $ref = (string)($var['ref'] ?? '');
                                            if (strpos($ref, 'constants/') === 0) {
                                                $constantSlug = str_replace('constants/', '', $ref);
                                                $url = '/physics/constants#' . $constantSlug;
                                            } elseif (strpos($ref, 'symbols/') === 0) {
                                                $symbolSlug = str_replace('symbols/', '', $ref);
                                                $url = '/physics/symbols#' . $symbolSlug;
                                            } elseif (strpos($ref, 'notation/') === 0) {
                                                $notationSlug = str_replace('notation/', '', $ref);
                                                $url = '/physics/symbols#' . $notationSlug;
                                            } elseif (strpos($ref, 'subtopics/') === 0) {
                                                $refSubtopicSlug = str_replace('subtopics/', '', $ref);
                                                if (isset($validSlugMap[$refSubtopicSlug])) {
                                                    $url = '/physics/subtopic/' . $refSubtopicSlug;
                                                } else {
                                                    if ($notationMap === null) {
                                                        $notationMap = json_decode(@file_get_contents(PROJECT_ROOT . '/app/config/content/notation.json'), true) ?: [];
                                                    }
                                                    if (isset($notationMap[$refSubtopicSlug])) {
                                                        $url = '/physics/symbols#' . $refSubtopicSlug;
                                                    } else {
                                                        $url = '/physics?search=' . urlencode(str_replace('-', ' ', $refSubtopicSlug));
                                                    }
                                                }
                                            }
                                        }
                                    ?>
                                        <div class="var-tag" data-symbol="<?= htmlspecialchars((string)$symbol) ?>">
                                            <span class="var-tag-sym">\( <?= $symbol ?> \):</span>
                                            <?php if ($url !== ''): ?>
                                                <a href="<?= htmlspecialchars($url) ?>" class="subtopic-link"><strong><?= $varName ?></strong></a>
                                            <?php else: ?>
                                                <span class="var-tag-label"><?= $varName ?></span>
                                            <?php endif; ?>
                                        </div>
                                    <?php endforeach; ?>
                                </div>
                            </div>
                        <?php endif; ?>

                        <?php if ($explainerHref !== ''): ?>
                            <div class="formula-drawer-footer">
                                <a href="<?= htmlspecialchars($explainerHref) ?>" class="explainer-link-btn">
                                    Open in Equation Explainer &amp; Lineage &rarr;
                                </a>
                            </div>
                        <?php endif; ?>
                    </div>
                </div>
            </li>
        <?php endforeach; ?>
    </ul>
</section>
<?php endif; ?>
