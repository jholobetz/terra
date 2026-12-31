<?php
$regimes = [
    'spacetime' => [
        'num' => '01',
        'short_label' => 'Spacetime & Planck',
        'title' => 'Spacetime & Planck Scale',
        'subtitle' => 'Relativistic causality, gravitational coupling, and Planck-scale quantum-gravity limits',
        'color' => '#38bdf8',
        'slugs' => ['c', 'G', 'l-P', 't-P', 'm-P'],
    ],
    'quantum' => [
        'num' => '02',
        'short_label' => 'Quantum & Atomic',
        'title' => 'Quantum & Atomic',
        'subtitle' => 'Action quanta, fine-structure coupling, and fundamental subatomic & atomic scales',
        'color' => '#34d399',
        'slugs' => ['h-bar', 'h', 'alpha', 'm-e', 'm-p', 'm-n', 'u', 'R-inf', 'a-0'],
    ],
    'em' => [
        'num' => '03',
        'short_label' => 'Electromagnetism',
        'title' => 'Electromagnetism',
        'subtitle' => 'Elementary charge, vacuum field polarizability & permeability, and magnetic dipole moments',
        'color' => '#60a5fa',
        'slugs' => ['e', 'epsilon-0', 'mu-0', 'mu-B', 'mu-N', 'F'],
    ],
    'thermo' => [
        'num' => '04',
        'short_label' => 'Thermodynamics',
        'title' => 'Thermodynamics & Matter',
        'subtitle' => 'Microscopic thermal energy, Avogadro molar scaling, and blackbody radiative flux',
        'color' => '#fb923c',
        'slugs' => ['k-B', 'N-A', 'R', 'sigma-sb'],
    ],
];

// 2019 SI Brochure (9th ed.) & NIST CODATA 2022 metrological provenance
$exactDefiningSlugs = ['c' => true, 'h' => true, 'e' => true, 'k-B' => true, 'N-A' => true];
$exactDerivedSlugs = ['h-bar' => true, 'R' => true, 'F' => true, 'sigma-sb' => true];

// Format machine float strings (e.g. "1.054571817e-34", "299792458") into clean scientific HTML
$formatScientificHtml = static function (string $rawVal): string {
    $trimmed = trim($rawVal);
    if ($trimmed === '') {
        return 'Pending';
    }
    if (preg_match('/^([+-]?\d+(?:\.\d+)?)[eE]([+-]?\d+)$/', $trimmed, $m)) {
        $mantissa = htmlspecialchars($m[1], ENT_QUOTES, 'UTF-8');
        $expInt = (int)$m[2];
        $expDisplay = $expInt < 0 ? ('&minus;' . abs($expInt)) : (string)$expInt;
        return $mantissa . ' &times; 10<sup>' . $expDisplay . '</sup>';
    }
    if (preg_match('/^(\d{5,})(\.\d+)?$/', $trimmed, $m)) {
        $groupedInt = trim(strrev(chunk_split(strrev($m[1]), 3, ' ')));
        $groupedHtml = str_replace(' ', '&#8239;', htmlspecialchars($groupedInt, ENT_QUOTES, 'UTF-8'));
        $fracHtml = isset($m[2]) ? htmlspecialchars($m[2], ENT_QUOTES, 'UTF-8') : '';
        return $groupedHtml . $fracHtml;
    }
    return htmlspecialchars($trimmed, ENT_QUOTES, 'UTF-8');
};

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
$totalConstantsCount = count($constants);
?>

<article class="wb-container constants-reference-page" style="--theme-color: #38bdf8; --theme-bg-color: rgba(56, 189, 248, 0.10); --theme-border-color: rgba(56, 189, 248, 0.36);">
    <header class="wb-header wb-header--split">
        <div class="wb-header-copy">
            <h1>Fundamental Physical Constants</h1>
            <p class="wb-tagline">NIST CODATA 2022 recommended values and 2019 SI defining constants across four physical regimes.</p>
        </div>
        <div class="wb-header-actions">
            <span class="wb-status-pill is-ok" id="constants-status-pill"><?= $totalConstantsCount ?> CODATA 2022 Constants</span>
            <a href="/physics/symbols" class="wb-btn-mini">Symbols Lexicon</a>
            <a href="/physics/anthropic-tuner" class="wb-btn-mini is-accent">Anthropic Tuner &rarr;</a>
        </div>
    </header>

    <div class="wb-toolbar">
        <div class="wb-search-wrap">
            <svg class="wb-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
            </svg>
            <input type="text"
                   id="constants-filter"
                   class="wb-search-input"
                   placeholder="Filter by name, symbol, unit, or value..."
                   autocomplete="off"
                   aria-label="Filter fundamental physical constants" />
            <button type="button" id="constants-filter-clear" class="wb-search-clear cr-search-clear-hidden" aria-label="Clear filter">&times;</button>
        </div>

        <div class="wb-tabs" role="tablist" aria-label="Physical Constant Regimes">
            <button type="button" class="wb-tab cr-regime-tab active" role="tab" aria-selected="true" data-regime="all">
                <span>All</span>
                <span class="wb-count-pill"><?= $totalConstantsCount ?></span>
            </button>
            <?php foreach ($regimes as $rKey => $rMeta):
                $rCount = count($grouped[$rKey]);
                if ($rCount === 0) continue;
            ?>
                <button type="button" class="wb-tab cr-regime-tab" role="tab" aria-selected="false" data-regime="<?= htmlspecialchars($rKey) ?>">
                    <span><?= htmlspecialchars($rMeta['short_label']) ?></span>
                    <span class="wb-count-pill"><?= $rCount ?></span>
                </button>
            <?php endforeach; ?>
        </div>
    </div>

    <div id="constants-ledger-sections">
        <?php foreach ($regimes as $rKey => $rMeta):
            $items = $grouped[$rKey];
            if (empty($items)) continue;
        ?>
            <section class="wb-section cr-regime-section" data-regime="<?= htmlspecialchars($rKey) ?>" style="--section-accent: <?= htmlspecialchars($rMeta['color']) ?>;">
                <div class="wb-section-head">
                    <div class="wb-section-title-wrap">
                        <span class="wb-section-num"><?= htmlspecialchars($rMeta['num']) ?></span>
                        <h2 class="wb-section-title"><?= htmlspecialchars($rMeta['title']) ?></h2>
                    </div>
                    <span class="wb-section-caption"><?= htmlspecialchars($rMeta['subtitle']) ?></span>
                </div>

                <div class="wb-ledger">
                    <?php foreach ($items as $slug => $c):
                        $name = (string)($c['name'] ?? $slug);
                        $sym = (string)($c['symbol'] ?? $slug);
                        $valStr = trim((string)($c['value'] ?? ''));
                        $unitStr = trim((string)($c['unit'] ?? ''));
                        $desc = (string)($c['description'] ?? '');
                        $isDimless = (strtolower($unitStr) === 'dimensionless');
                        $isExactDef = isset($exactDefiningSlugs[$slug]);
                        $isExactDer = isset($exactDerivedSlugs[$slug]);
                        $provenanceLabel = $isExactDef
                            ? 'Exact SI Defining'
                            : ($isExactDer ? 'Exact SI Derived' : 'CODATA 2022');
                        $searchHaystack = mb_strtolower(trim(
                            $name . ' ' . $sym . ' ' . ltrim($sym, '\\') . ' ' . $valStr . ' ' . $unitStr . ' ' . $desc . ' ' . $slug . ' ' . $rMeta['title'] . ' ' . $provenanceLabel
                        ), 'UTF-8');
                    ?>
                        <div class="wb-ledger-row cr-row"
                             id="<?= htmlspecialchars((string)$slug) ?>"
                             data-search="<?= htmlspecialchars($searchHaystack) ?>">
                            <div class="cr-sym" aria-label="Mathematical symbol">
                                \( <?= $sym ?> \)
                            </div>

                            <div class="cr-identity">
                                <h3 class="cr-name"><?= htmlspecialchars($name) ?></h3>
                                <?php if ($desc !== ''): ?>
                                    <p class="cr-desc"><?= htmlspecialchars($desc) ?></p>
                                <?php endif; ?>
                            </div>

                            <div class="cr-value-col">
                                <div class="cr-val-line">
                                    <span class="cr-val-num"><?= $formatScientificHtml($valStr) ?></span>
                                    <?php if ($unitStr !== ''): ?>
                                        <span class="cr-val-unit<?= $isDimless ? ' cr-val-unit--dimless' : '' ?>"><?= htmlspecialchars($unitStr) ?></span>
                                    <?php endif; ?>
                                </div>
                                <span class="cr-provenance<?= ($isExactDef || $isExactDer) ? ' cr-provenance--exact' : '' ?>"><?= $provenanceLabel ?></span>
                            </div>

                            <div class="cr-actions">
                                <?php if ($valStr !== ''): ?>
                                    <button type="button"
                                            class="wb-btn-mini cr-copy-btn"
                                            data-copy="<?= htmlspecialchars($valStr) ?>"
                                            data-label="Value"
                                            title="Copy machine-ready numerical value (<?= htmlspecialchars($valStr) ?>)">Value</button>
                                <?php endif; ?>
                                <?php if ($sym !== ''): ?>
                                    <button type="button"
                                            class="wb-btn-mini cr-copy-btn"
                                            data-copy="<?= htmlspecialchars($sym) ?>"
                                            data-label="TeX"
                                            title="Copy raw LaTeX symbol (<?= htmlspecialchars($sym) ?>)">TeX</button>
                                <?php endif; ?>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>
            </section>
        <?php endforeach; ?>
    </div>

    <div id="constants-empty" class="wb-empty-state cr-empty-hidden">
        No physical constants match your current filter.
        <button type="button" id="constants-reset-btn" class="wb-btn-mini">Reset Filter</button>
    </div>
</article>

<script src="/js/constants_reference.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/constants_reference.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
