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

$formatMetaHtml = static function (string $rawVal, string $unitStr): string {
    $trimmed = trim($rawVal);
    $unitEsc = htmlspecialchars(trim($unitStr), ENT_QUOTES, 'UTF-8');
    if (preg_match('/^([+-]?\d+(?:\.\d+)?)[eE]([+-]?\d+)$/', $trimmed, $m)) {
        $mantissa = htmlspecialchars($m[1], ENT_QUOTES, 'UTF-8');
        $expInt = (int)$m[2];
        $expDisplay = $expInt < 0 ? ('&minus;' . abs($expInt)) : (string)$expInt;
        $valHtml = $mantissa . ' &times; 10<sup>' . $expDisplay . '</sup>';
    } else {
        $valHtml = htmlspecialchars($trimmed, ENT_QUOTES, 'UTF-8');
    }
    return $unitEsc !== '' ? ($valHtml . ' ' . $unitEsc) : $valHtml;
};
?>
<article class="wb-container symbols-lexicon-page" style="--theme-color: #64ffda; --theme-bg-color: rgba(100, 255, 218, 0.10); --theme-border-color: rgba(100, 255, 218, 0.36);">
    <header class="wb-header wb-header--split">
        <div class="wb-header-copy">
            <h1>Symbols &amp; Manifold Lexicon</h1>
            <p class="wb-tagline">Unified notation registry across <?= $counts['all'] ?> operators, tensors, field variables, and CODATA 2022 constants — click Copy TeX to copy raw LaTeX.</p>
        </div>
        <div class="wb-header-actions">
            <a href="/physics/constants" class="wb-btn-mini">Physical Constants</a>
            <a href="/physics/notation-toggle" class="wb-btn-mini">Rosetta Stone</a>
            <a href="/physics/equation-explainer" class="wb-btn-mini is-accent">Dissect Equation &rarr;</a>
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

                <div class="wb-search-wrap">
                    <svg class="wb-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
                    </svg>
                    <input type="text"
                           id="notation-search"
                           class="wb-search-input"
                           placeholder="Search symbol, TeX, or role..."
                           autocomplete="off"
                           aria-label="Filter notation symbols" />
                    <button type="button" class="wb-search-clear sym-hidden" id="search-clear-btn" aria-label="Clear search">&times;</button>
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
                        $type = (string)($item['type'] ?? 'variable');
                        $name = (string)($item['name'] ?? $item['title'] ?? ucwords(str_replace('-', ' ', (string)$slug)));
                        $symbol = (string)($item['symbol'] ?? '');
                        if ($symbol === '' && !empty($item['title']) && preg_match('/\((.*?)\)/', (string)$item['title'], $matches)) {
                            $symbol = trim($matches[1], ' \()$');
                        }
                        if ($symbol === '') {
                            $symbol = (string)$slug;
                        }
                        $originSlug = (string)($item['origin_subtopic'] ?? '');
                        if ($originSlug === 'maxwell-equations') {
                            $originSlug = 'maxwells-equations';
                        }
                        $originExists = $originSlug !== '' && $originSlug !== (string)$slug && (
                            (isset($searchIndex) && isset($searchIndex[$originSlug])) ||
                            (isset($topics) && isset($topics[$originSlug])) ||
                            file_exists(PROJECT_ROOT . "/public/cache/subtopic/{$originSlug}.html")
                        );
                        $originUrl = $originExists ? '/physics/subtopic/' . $originSlug : '';
                        $description = (string)($item['description'] ?? $item['snippet'] ?? '');
                        if ($description === '' && !empty($item['content']) && is_string($item['content'])) {
                            $description = strip_tags($item['content']);
                            if (mb_strlen($description) > 220) {
                                $description = mb_substr($description, 0, 220) . '...';
                            }
                        }
                        $metaHtml = '';
                        if ($type === 'constant' && isset($item['value']) && (string)$item['value'] !== '') {
                            $metaHtml = $formatMetaHtml((string)$item['value'], (string)($item['unit'] ?? ''));
                        } elseif (!empty($item['dimensions'])) {
                            $metaHtml = htmlspecialchars('Dim: ' . (string)$item['dimensions'], ENT_QUOTES, 'UTF-8');
                        } elseif (!empty($item['unit'])) {
                            $metaHtml = htmlspecialchars('Unit: ' . (string)$item['unit'], ENT_QUOTES, 'UTF-8');
                        }
                    ?>
                        <section class="notation-card"
                                 data-type="<?= htmlspecialchars($type) ?>"
                                 data-symbol="<?= htmlspecialchars($symbol) ?>"
                                 data-name="<?= htmlspecialchars($name) ?>"
                                 id="<?= htmlspecialchars((string)$slug) ?>">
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

                            <?php if ($metaHtml !== ''): ?>
                                <div class="notation-meta"><?= $metaHtml ?></div>
                            <?php endif; ?>

                            <p class="sym-card-desc"><?= htmlspecialchars($description) ?></p>

                            <div class="sym-card-foot">
                                <code class="sym-raw-tex"><?= htmlspecialchars($symbol) ?></code>
                                <?php if ($originUrl !== ''): ?>
                                    <a href="<?= htmlspecialchars($originUrl) ?>" class="sym-origin-link">
                                        <?= htmlspecialchars(ucwords(str_replace('-', ' ', $originSlug))) ?> &rarr;
                                    </a>
                                <?php endif; ?>
                            </div>
                        </section>
                    <?php endforeach; ?>
                </div>

                <div id="sym-empty-state" class="wb-empty-state sym-hidden">
                    No symbols match your current filter.
                    <button type="button" id="sym-empty-reset-btn" class="wb-btn-mini">Reset Filter</button>
                </div>
            </div>
        </div>
    </div>
</article>

<script src="/js/symbols_lexicon.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/symbols_lexicon.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
