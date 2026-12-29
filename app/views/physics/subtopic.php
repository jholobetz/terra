<?php
/**
 * Subtopic Treatise — Unified Editorial Blueprint (OPS 1.0 & OPS 2.0 Compatible)
 * 1. Clean Masthead (understated breadcrumb + Space Grotesk H1 + hairline rule, zero watermark clutter).
 * 2. Open Editorial Treatise Column (supporting OPS 2.0 <h3>, responsive .math-display, and .physics-diagram).
 * 3. Curated-Only Interactive Workbench Strip (zero catch-all domain fallbacks).
 * 4. Editorial Governing Identities Deck (_equations_partial.php).
 * 5. Restrained Canonical References Footer (retiring the legacy "100% Literature Consensus" badge & Wikipedia scrapes).
 * 6. Open Left-Rule Connected Treatises Grid & Minimal Back Footer.
 */

require_once __DIR__ . '/_topic_icons.php';

// Resolve parent topic slug from breadcrumbs or parents for category-specific theming
$parentSlug = null;
if (!empty($breadcrumbs) && is_array($breadcrumbs)) {
    foreach ($breadcrumbs as $crumb) {
        if (isset($crumb['url']) && strpos($crumb['url'], '/physics/topic/') === 0) {
            $parentSlug = str_replace('/physics/topic/', '', (string)$crumb['url']);
            break;
        }
        if (!empty($crumb['is_multi']) && !empty($crumb['links']) && is_array($crumb['links'])) {
            foreach ($crumb['links'] as $link) {
                if (isset($link['url']) && strpos($link['url'], '/physics/topic/') === 0) {
                    $parentSlug = str_replace('/physics/topic/', '', (string)$link['url']);
                    break 2;
                }
            }
        }
    }
}

if (empty($parentSlug) && !empty($parents)) {
    $parentList = is_string($parents) ? (json_decode($parents, true) ?: [$parents]) : (array)$parents;
    foreach ($parentList as $p) {
        if (is_string($p) && !empty($p)) {
            $parentSlug = $p;
            break;
        }
    }
}

$meta = get_topic_icon_and_class($parentSlug ?? '');
$theme = $meta['theme'] ?? 'default';

if ($theme === 'default' && !empty($parentSlug)) {
    $aliasThemeMap = [
        'quantum-mechanics' => 'quantum',
        'quantum-physics' => 'quantum',
        'special-relativity' => 'relativity',
        'general-relativity' => 'relativity',
        'relativity' => 'relativity',
        'classical-mechanics' => 'classical',
        'classical' => 'classical',
        'electromagnetism' => 'electromagnetism',
        'optics' => 'electromagnetism',
        'thermodynamics-statistical-mechanics' => 'thermodynamics',
        'thermodynamics' => 'thermodynamics',
        'fluids-nonlinear' => 'fluids',
        'fluids' => 'fluids',
        'condensed-matter' => 'condensed',
        'standard-model' => 'standard-model',
        'particle-physics' => 'standard-model',
        'theoretical-physics' => 'theoretical',
        'theoretical' => 'theoretical',
        'mathematical-methods' => 'math-methods',
        'math-methods' => 'math-methods',
        'astrophysics' => 'astrophysics',
        'cosmology' => 'astrophysics',
        'philosophy-of-physics' => 'philosophy',
        'philosophy' => 'philosophy',
    ];
    if (isset($aliasThemeMap[$parentSlug])) {
        $theme = $aliasThemeMap[$parentSlug];
    }
}

if (!array_key_exists('labLauncher', get_defined_vars())) {
    require_once __DIR__ . '/../../logic/LabToolsLauncher.php';
    $labLauncher = \app\logic\LabToolsLauncher::resolve($slug ?? '', $parentSlug ?? '');
}

// Build clean Canonical References list:
// 1. Prefer structured OPS 2.0 $references array.
// 2. Otherwise salvage authentic academic DOI/publisher citations from legacy $verification['citations']
//    while strictly rejecting Wikipedia links and uncurated keyword-scraped Semantic Scholar entries.
$editorialReferences = [];
if (!empty($references) && is_array($references)) {
    foreach ($references as $ref) {
        if (!is_array($ref)) {
            continue;
        }
        $work = trim((string)($ref['work'] ?? $ref['title'] ?? ''));
        if ($work === '') {
            continue;
        }
        $editorialReferences[] = [
            'title' => $work,
            'author' => is_array($ref['authors'] ?? null)
                ? implode(', ', $ref['authors'])
                : trim((string)($ref['author'] ?? '')),
            'section' => trim((string)($ref['section'] ?? '')),
            'meta' => trim((string)($ref['journal'] ?? '')),
            'year' => !empty($ref['year']) ? (string)$ref['year'] : '',
            'doi' => trim((string)($ref['doi'] ?? '')),
            'url' => trim((string)($ref['url'] ?? '')),
        ];
    }
} elseif (!empty($verification['citations']) && is_array($verification['citations'])) {
    foreach ($verification['citations'] as $cit) {
        if (!is_array($cit)) {
            continue;
        }
        $citTitle = trim((string)($cit['title'] ?? ''));
        $citUrl = trim((string)($cit['url'] ?? ''));
        if ($citTitle === '') {
            continue;
        }
        $combinedLower = strtolower($citTitle . ' ' . $citUrl);
        if (str_contains($combinedLower, 'wikipedia')) {
            continue;
        }
        $hasCuratedMeta = !empty($cit['journal']) || !empty($cit['year']);
        if (!$hasCuratedMeta) {
            continue;
        }
        $editorialReferences[] = [
            'title' => $citTitle,
            'author' => implode(', ', (array)($cit['authors'] ?? [])),
            'section' => trim((string)($cit['section'] ?? '')),
            'meta' => trim((string)($cit['journal'] ?? '')),
            'year' => !empty($cit['year']) ? (string)$cit['year'] : '',
            'doi' => trim((string)($cit['doi'] ?? '')),
            'url' => $citUrl,
        ];
    }
}
?>

<article class="subtopic-content subtopic-editorial-view" style="--accent-color: var(--accent-<?= htmlspecialchars($theme) ?>);">

    <!-- 1. CLEAN EDITORIAL MASTHEAD -->
    <header class="st-masthead">
        <?php if (!empty($breadcrumbs) && is_array($breadcrumbs)): ?>
            <nav class="breadcrumb st-breadcrumb" aria-label="Breadcrumb">
                <a href="/physics">Home</a>
                <?php foreach ($breadcrumbs as $crumb): ?>
                    <span class="breadcrumb-sep" aria-hidden="true">&rsaquo;</span>
                    <?php if (!empty($crumb['is_multi']) && !empty($crumb['links']) && is_array($crumb['links'])): ?>
                        <?php foreach ($crumb['links'] as $index => $link): ?>
                            <?php if ($index > 0): ?>
                                <span class="breadcrumb-sep" aria-hidden="true">/</span>
                            <?php endif; ?>
                            <a href="<?= htmlspecialchars((string)$link['url']) ?>" title="<?= htmlspecialchars(strip_tags((string)$link['title'])) ?>"><?= $link['title'] ?></a>
                        <?php endforeach; ?>
                    <?php else: ?>
                        <a href="<?= htmlspecialchars((string)($crumb['url'] ?? '/physics')) ?>" title="<?= htmlspecialchars(strip_tags((string)($crumb['title'] ?? ''))) ?>"><?= $crumb['title'] ?? '' ?></a>
                    <?php endif; ?>
                <?php endforeach; ?>
            </nav>
        <?php endif; ?>

        <h1 class="st-title"><?= htmlspecialchars($title ?? 'Subtopic') ?></h1>
    </header>

    <!-- 2. OPEN EDITORIAL TREATISE PROSE -->
    <div class="content-body subtopic-prose-card st-prose" id="subtopic-main-prose">
        <?= $content ?? '<p>No content available for this subtopic.</p>' ?>
    </div>

    <!-- 3. CURATED-ONLY INTERACTIVE WORKBENCH / SIMULATION BRIDGE -->
    <?php if (!empty($labLauncher) && is_array($labLauncher)): ?>
        <section class="subtopic-cockpit-bridge st-workbench-strip" aria-label="Interactive Companion Workbench">
            <div class="st-workbench-copy">
                <div class="st-workbench-kicker">
                    INTERACTIVE WORKBENCH<?php if (!empty($labLauncher['badge_label'])): ?> &middot; <?= htmlspecialchars((string)$labLauncher['badge_label']) ?><?php endif; ?>
                </div>
                <div class="st-workbench-title"><?= htmlspecialchars((string)($labLauncher['tool_name'] ?? 'Interactive Workbench')) ?></div>
                <?php if (!empty($labLauncher['description'])): ?>
                    <p class="st-workbench-desc"><?= htmlspecialchars((string)$labLauncher['description']) ?></p>
                <?php endif; ?>
            </div>
            <a href="<?= htmlspecialchars((string)($labLauncher['url'] ?? '/physics/lab-tools')) ?>" class="lab-launcher-cta st-workbench-link">
                <?= htmlspecialchars((string)($labLauncher['action_label'] ?? 'Launch Workbench')) ?> &rarr;
            </a>
        </section>
    <?php endif; ?>

    <!-- 4. GOVERNING IDENTITIES DECK -->
    <?php $this->render('physics/_equations_partial', [
        'equations' => $equations ?? [],
        'breakdowns' => $breakdowns ?? [],
        'formulas' => $formulas ?? [],
        'nonce' => $nonce ?? '',
        'subtopicSlug' => $slug ?? '',
        'domain' => $parentSlug,
    ]); ?>

    <!-- 5. RESTRAINED CANONICAL REFERENCES -->
    <?php if (!empty($editorialReferences)): ?>
        <section id="canonical-references" class="st-references-section" aria-label="Canonical References">
            <div class="st-section-kicker">CANONICAL REFERENCES</div>
            <ol class="st-reference-list">
                <?php foreach ($editorialReferences as $ref): ?>
                    <li class="st-reference-item">
                        <div class="st-reference-main">
                            <?php if ($ref['author'] !== ''): ?>
                                <span class="st-ref-author"><?= htmlspecialchars($ref['author']) ?>,</span>
                            <?php endif; ?>
                            <?php if ($ref['url'] !== ''): ?>
                                <a href="<?= htmlspecialchars($ref['url']) ?>" target="_blank" rel="noopener noreferrer" class="st-ref-work">
                                    <?= htmlspecialchars($ref['title']) ?>
                                </a>
                            <?php else: ?>
                                <span class="st-ref-work"><?= htmlspecialchars($ref['title']) ?></span>
                            <?php endif; ?>
                            <?php if ($ref['section'] !== ''): ?>
                                <span class="st-ref-meta">&mdash; <?= htmlspecialchars($ref['section']) ?></span>
                            <?php endif; ?>
                            <?php if ($ref['meta'] !== '' || $ref['year'] !== ''): ?>
                                <span class="st-ref-meta">
                                    (<?= htmlspecialchars(trim($ref['meta'] . ($ref['meta'] !== '' && $ref['year'] !== '' ? ', ' : '') . $ref['year'])) ?>)
                                </span>
                            <?php endif; ?>
                            <?php if ($ref['doi'] !== ''): ?>
                                <span class="st-ref-doi">DOI: <?= htmlspecialchars($ref['doi']) ?></span>
                            <?php endif; ?>
                        </div>
                    </li>
                <?php endforeach; ?>
            </ol>
        </section>
    <?php endif; ?>

    <!-- 6. OPEN EDITORIAL CONNECTED TREATISES -->
    <?php if (!empty($related_topics) && is_array($related_topics)): ?>
        <section class="related-topics st-related-section" aria-label="Connected Subtopics">
            <div class="st-section-kicker">CONNECTED TREATISES</div>
            <div class="st-related-grid">
                <?php foreach ($related_topics as $rel):
                    $relSlug = (string)($rel['slug'] ?? '');
                    $relUrl = (string)($rel['url'] ?? ('/physics/subtopic/' . $relSlug));
                    $relDomain = (string)($rel['domain'] ?? 'Physics');
                    $relSnippet = (string)($rel['snippet'] ?? '');
                    $isBridge = !empty($rel['is_bridge']);
                ?>
                    <a href="<?= htmlspecialchars($relUrl) ?>"
                       class="related-concept-card st-related-item"
                       data-subtopic-slug="<?= htmlspecialchars($relSlug) ?>">
                        <span class="st-related-kicker<?= $isBridge ? ' is-bridge' : '' ?>">
                            <?= $isBridge ? '&#8644; Bridge &middot; ' : '' ?><?= htmlspecialchars($relDomain) ?>
                        </span>
                        <div class="st-related-head">
                            <span><?= htmlspecialchars((string)($rel['title'] ?? $relSlug)) ?></span>
                            <span class="st-related-arrow" aria-hidden="true">&rarr;</span>
                        </div>
                        <?php if ($relSnippet !== ''): ?>
                            <p class="st-related-desc subtopic-card-abstract"><?= htmlspecialchars($relSnippet) ?></p>
                        <?php endif; ?>
                    </a>
                <?php endforeach; ?>
            </div>
        </section>
    <?php endif; ?>

    <!-- 7. MINIMAL FOOTER -->
    <footer class="subtopic-footer st-footer">
        <?php
        $backUrl = '/physics';
        $backTitle = 'All Physics Disciplines';
        if (!empty($breadcrumbs) && is_array($breadcrumbs)) {
            $lastCrumb = end($breadcrumbs);
            if (!empty($lastCrumb['url'])) {
                $backUrl = (string)$lastCrumb['url'];
                $backTitle = strip_tags((string)($lastCrumb['title'] ?? 'Parent Discipline'));
            } elseif (!empty($lastCrumb['is_multi']) && !empty($lastCrumb['links'][0])) {
                $backUrl = (string)($lastCrumb['links'][0]['url'] ?? '/physics');
                $backTitle = strip_tags((string)($lastCrumb['links'][0]['title'] ?? 'Parent Discipline'));
            }
        }
        ?>
        <a href="<?= htmlspecialchars($backUrl) ?>" class="st-back-link">&larr; Back to <?= htmlspecialchars($backTitle) ?></a>
    </footer>
</article>

<!-- Variable Glossary Hover Card -->
<div id="var-hover-card" class="st-var-hover-card">
    <div id="var-card-header" class="st-var-card-header">
        <span id="var-card-symbol" class="st-var-card-symbol"></span>
        <span id="var-card-unit" class="st-var-card-unit"></span>
    </div>
    <div id="var-card-name" class="st-var-card-name"></div>
    <div id="var-card-desc" class="st-var-card-desc"></div>
    <div id="var-card-eqs-title" class="st-var-card-eqs-title">Governing Identities</div>
    <div id="var-card-eqs-list" class="st-var-card-eqs-list"></div>
</div>

<script id="subtopic-vars-data" type="application/json" data-domain="<?= htmlspecialchars((string)($parentSlug ?? ''), ENT_QUOTES, 'UTF-8') ?>">
<?= json_encode($subtopicVariables ?? [], JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP) ?>
</script>
<script src="/js/subtopic_glossary.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/subtopic_glossary.js') ?: 1 ?>"<?= !empty($nonce) ? ' nonce="' . htmlspecialchars((string)$nonce, ENT_QUOTES, 'UTF-8') . '"' : '' ?> defer></script>
