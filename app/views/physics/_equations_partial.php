<?php
/**
 * Equations Partial — Unboxed Single-Row Open Hairline Ledger
 * Shared between Subtopic Treatises and Topic Hub Drawers.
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
?>
<section class="equations-section<?= $isTopicDrawer ? ' is-drawer-deck' : '' ?>">
    <?php if (!$isTopicDrawer): ?>
        <div class="eq-deck-header">
            <span class="eq-deck-kicker">GOVERNING IDENTITIES</span>
        </div>
    <?php endif; ?>

    <ul class="equations-list" id="equations-list">
        <?php foreach (array_values($formulas) as $fIdx => $f): ?>
            <li class="equation-item">
                <div class="platinum-formula-card">
                    <div class="formula-expand-trigger">
                        <div class="formula-ledger-title-col">
                            <span class="formula-ledger-num"><?= sprintf('%02d', $fIdx + 1) ?></span>
                            <span class="formula-card-title">
                                <?= htmlspecialchars($f['title'] ?? 'Physical Identity') ?>
                            </span>
                        </div>

                        <div class="formula-math-display" data-formula-id="<?= htmlspecialchars((string)($f['id'] ?? '')) ?>">
                            <div class="math-content">
                                <?php if (strpos((string)($f['equation'] ?? ''), '<svg') === 0): ?>
                                    <?= $f['equation'] ?>
                                <?php else: ?>
                                    \( \displaystyle <?= $f['equation'] ?? '' ?> \)
                                <?php endif; ?>
                            </div>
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
                    </div>
                </div>
            </li>
        <?php endforeach; ?>
    </ul>
</section>

<style>
/* Reset legacy outer box from physics.css (.equations-section) */
.equations-section {
    margin-top: 36px;
    padding: 26px 0 0;
    background: transparent !important;
    border: none !important;
    border-top: 1px solid rgba(255, 255, 255, 0.1) !important;
    border-radius: 0 !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
}

.equations-section.is-drawer-deck {
    margin-top: 0;
    padding-top: 4px;
    border-top: none !important;
}

.eq-deck-header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 10px;
}

.eq-deck-kicker {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.71rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: var(--accent-color, #64ffda);
    text-transform: uppercase;
}

.equations-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0;
}

.equation-item {
    list-style: none;
    margin: 0;
}

/* Unboxed Single-Row Open Hairline Ledger */
.platinum-formula-card {
    border: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.09);
    border-radius: 0;
    background: transparent;
    overflow: visible;
}

.formula-expand-trigger {
    display: grid;
    grid-template-columns: minmax(185px, 245px) minmax(0, 1fr) auto;
    align-items: center;
    gap: 14px 24px;
    padding: 15px 4px;
    background: transparent;
    border: none;
    cursor: pointer;
    transition: background 0.15s ease;
}

.formula-expand-trigger:hover {
    background: rgba(255, 255, 255, 0.016);
}

.formula-ledger-title-col {
    display: flex;
    align-items: baseline;
    gap: 10px;
    min-width: 0;
}

.formula-ledger-num {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.74rem;
    font-weight: 700;
    color: #64748b;
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
}

.platinum-formula-card.is-expanded .formula-ledger-num {
    color: var(--accent-color, #64ffda);
}

.formula-card-title {
    font-family: 'Space Grotesk', sans-serif;
    color: #e2e8f0;
    font-weight: 600;
    font-size: 0.88rem;
    line-height: 1.35;
    letter-spacing: -0.01em;
    transition: color 0.15s ease;
}

.formula-expand-trigger:hover .formula-card-title,
.platinum-formula-card.is-expanded .formula-card-title {
    color: #ffffff;
}

/* Open-Air Equation Track */
.formula-math-display {
    padding: 2px 0;
    background: transparent;
    text-align: left;
    min-width: 0;
    max-width: 100%;
    overflow-x: auto;
    scrollbar-width: none;
}

.formula-math-display::-webkit-scrollbar {
    display: none;
}

.formula-math-display .math-content {
    display: inline-flex;
    align-items: center;
    font-size: 1.08rem;
    color: #d4be8d;
    transition: color 0.18s ease;
}

.formula-math-display .math-content mjx-container {
    margin: 0 !important;
}

.formula-math-display .math-content svg,
.formula-math-display .math-content mjx-container {
    color: #d4be8d !important;
    border-bottom: none !important;
    transition: color 0.18s ease;
}

.formula-expand-trigger:hover .formula-math-display .math-content,
.formula-expand-trigger:hover .formula-math-display .math-content svg,
.formula-expand-trigger:hover .formula-math-display .math-content mjx-container,
.formula-math-display:hover .math-content,
.formula-math-display:hover .math-content svg,
.formula-math-display:hover .math-content mjx-container,
.formula-math-display .math-content svg:hover,
.formula-math-display .math-content mjx-container:hover {
    color: #eab949 !important;
    border-bottom: none !important;
    filter: none !important;
    outline: none !important;
}

.formula-card-actions {
    display: flex;
    align-items: center;
    gap: 16px;
    white-space: nowrap;
    flex-shrink: 0;
}

.expand-icon {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.75rem;
    font-weight: 600;
    color: #64748b;
    user-select: none;
    transition: color 0.15s ease;
}

.formula-expand-trigger:hover .expand-icon,
.platinum-formula-card.is-expanded .expand-icon {
    color: var(--accent-color, #64ffda);
}

.explainer-link-btn {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.75rem;
    font-weight: 600;
    color: #94a3b8;
    text-decoration: none;
    transition: color 0.15s ease;
}

.explainer-link-btn:hover {
    color: #ffffff;
}

/* Open-Air Expanded Breakdown Drawer (Zero Nested Box) */
.formula-body {
    display: none;
    padding: 6px 4px 22px 32px;
    background: transparent;
    border-top: none;
}

.platinum-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 18px 28px;
}

.depth-column h3 {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.66rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #64748b;
    margin: 0 0 6px 0;
}

.depth-column p {
    margin: 0;
    font-size: 0.88rem;
    line-height: 1.58;
    color: #cbd5e1;
}

.depth-column p mjx-container,
.depth-column p svg {
    color: #d4be8d !important;
}

.variable-definitions {
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid rgba(255, 255, 255, 0.05);
}

.variable-defs-heading {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.66rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #64748b;
    margin: 0 0 8px 0;
}

.variable-tags-wrap {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 20px;
}

/* Unbox .var-tag pills from physics.css while keeping glyph hover highlight */
.equations-section .var-tag {
    background: transparent !important;
    border: none !important;
    border-radius: 0 !important;
    padding: 2px 0 !important;
    box-shadow: none !important;
    transform: none !important;
    font-size: 0.86rem;
}

.equations-section .var-tag:hover {
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
    transform: none !important;
}

.var-tag-sym,
.var-tag-sym mjx-container {
    color: #d4be8d !important;
    font-weight: 700;
    margin-right: 5px;
    transition: color 0.15s ease;
}

.equations-section .var-tag:hover .var-tag-sym,
.equations-section .var-tag:hover .var-tag-sym mjx-container {
    color: #eab949 !important;
    text-shadow: none !important;
}

.equations-section .var-tag a.subtopic-link {
    color: #8ab4d8;
    text-decoration: none;
    border-bottom: 1px solid transparent;
    text-shadow: none;
    transition: border-color 0.15s ease, color 0.15s ease;
}

.equations-section .var-tag a.subtopic-link strong {
    color: inherit;
    font-weight: 500;
}

.equations-section .var-tag a.subtopic-link:hover {
    color: #58a2e8;
    border-bottom: 1px solid rgba(88, 162, 232, 0.62);
    text-shadow: none;
}

.var-tag-label {
    color: #94a3b8;
}

@media (max-width: 780px) {
    .formula-expand-trigger {
        grid-template-columns: 1fr auto;
        gap: 8px 16px;
    }

    .formula-math-display {
        grid-column: 1 / -1;
        order: 3;
        padding-top: 2px;
    }

    .formula-body {
        padding-left: 4px;
    }
}
</style>
<?php endif; ?>
