<?php
/**
 * Platinum Standard Topic Hub — Interactive Master–Detail Curriculum Atlas
 * Balances visual mathematical beauty with calm, scannable academic structure.
 */

require_once __DIR__ . '/_topic_icons.php';

$meta = get_topic_icon_and_class($slug);
$theme = $meta['theme'] ?? 'default';
$domainIconSvg = $meta['svg'] ?? '';

// Flagship Governing Equations for the Hero Axiom Spotlight
$landmarkAxioms = [
    'classical-mechanics' => [
        'label' => 'Euler–Lagrange Equations of Motion',
        'latex' => '\\frac{d}{dt}\\left(\\frac{\\partial L}{\\partial \\dot{q}_i}\\right) - \\frac{\\partial L}{\\partial q_i} = 0',
    ],
    'electromagnetism' => [
        'label' => 'Ampère–Maxwell Law',
        'latex' => '\\nabla \\times \\mathbf{B} = \\mu_0 \\mathbf{J} + \\mu_0 \\varepsilon_0 \\frac{\\partial \\mathbf{E}}{\\partial t}',
    ],
    'relativity' => [
        'label' => 'Einstein Field Equations',
        'latex' => 'G_{\\mu\\nu} + \\Lambda g_{\\mu\\nu} = \\frac{8\\pi G}{c^4} T_{\\mu\\nu}',
    ],
    'quantum-physics' => [
        'label' => 'Time-Dependent Schrödinger Equation',
        'latex' => 'i\\hbar \\frac{\\partial}{\\partial t}|\\Psi(t)\\rangle = \\hat{H}|\\Psi(t)\\rangle',
    ],
    'thermodynamics-statistical-mechanics' => [
        'label' => 'Boltzmann Entropy & Second Law',
        'latex' => 'S = k_B \\ln \\Omega, \\qquad dS \\ge \\frac{\\delta Q}{T}',
    ],
    'fluids-nonlinear' => [
        'label' => 'Incompressible Navier–Stokes Momentum Equation',
        'latex' => '\\rho \\left(\\frac{\\partial \\mathbf{u}}{\\partial t} + (\\mathbf{u}\\cdot\\nabla)\\mathbf{u}\\right) = -\\nabla p + \\mu \\nabla^2 \\mathbf{u}',
    ],
    'astrophysics' => [
        'label' => 'First Friedmann Cosmological Equation',
        'latex' => 'H^2 = \\left(\\frac{\\dot{a}}{a}\\right)^2 = \\frac{8\\pi G}{3}\\rho - \\frac{k c^2}{a^2} + \\frac{\\Lambda c^2}{3}',
    ],
    'condensed-matter' => [
        'label' => 'Bloch Theorem & Many-Body Lattice Exchange',
        'latex' => '\\psi_{n\\mathbf{k}}(\\mathbf{r}) = e^{i\\mathbf{k}\\cdot\\mathbf{r}} u_{n\\mathbf{k}}(\\mathbf{r})',
    ],
    'standard-model' => [
        'label' => 'Yang–Mills & Dirac Gauge Lagrangian',
        'latex' => '\\mathcal{L} = -\\frac{1}{4}F_{\\mu\\nu}^a F^{a\\mu\\nu} + \\bar{\\psi}\\, i\\gamma^\\mu D_\\mu \\psi',
    ],
    'theoretical-physics' => [
        'label' => 'Stationary Action & Path-Integral Generating Functional',
        'latex' => '\\delta S[\\phi] = \\delta \\int d^4x\\, \\mathcal{L}(\\phi, \\partial_\\mu \\phi) = 0',
    ],
    'mathematical-methods' => [
        'label' => 'Fourier Spectral Transform & Green\'s Identity',
        'latex' => '\\hat{f}(\\mathbf{k}) = \\int_{\\mathbb{R}^n} f(\\mathbf{x})\\, e^{-i\\mathbf{k}\\cdot\\mathbf{x}}\\, d^n x',
    ],
    'philosophy-of-physics' => [
        'label' => 'Quantum Expectation & Bayesian Confirmation',
        'latex' => '\\langle \\hat{A} \\rangle = \\operatorname{Tr}(\\hat{\\rho}\\hat{A}), \\qquad P(H\\mid E) = \\frac{P(E\\mid H)P(H)}{P(E)}',
    ],
];
$flagship = $landmarkAxioms[$slug] ?? null;

$totalPillars = !empty($pillars) && is_array($pillars) ? count($pillars) : 0;

// Derive meaningful progression tier from track position within the curriculum arc
$resolveTrackTier = static function (int $pIdx, int $count): array {
    if ($count <= 1 || $pIdx < (int)ceil($count / 3)) {
        return ['label' => 'Foundational', 'key' => 'foundational'];
    }
    if ($pIdx < (int)ceil(($count * 2) / 3)) {
        return ['label' => 'Core Theory', 'key' => 'analytical'];
    }
    return ['label' => 'Frontier', 'key' => 'frontier'];
};

$conceptsList = [];
$orderedSlugs = [];
$firstActiveSlug = null;

if (!empty($pillars) && is_array($pillars)) {
    foreach ($pillars as $pIdx => $p) {
        $tierInfo = $resolveTrackTier((int)$pIdx, $totalPillars);
        $cleanPillarTitle = preg_replace('/^\d+\.\s*/', '', (string)($p['title'] ?? ''));
        if (!empty($p['slugs']) && is_array($p['slugs'])) {
            foreach ($p['slugs'] as $sIdx => $s) {
                $sub = $subtopics_map[$s] ?? null;
                if (!$sub) continue;
                if ($firstActiveSlug === null) {
                    $firstActiveSlug = $s;
                }
                if (!isset($conceptsList[$s])) {
                    $orderedSlugs[] = $s;
                }
                $conceptsList[$s] = [
                    'slug' => $s,
                    'index_code' => ($pIdx + 1) . '.' . ($sIdx + 1),
                    'order_num' => count($orderedSlugs),
                    'title' => str_replace('\\\\', '\\', (string)$sub['title']),
                    'pillar_idx' => (int)$pIdx,
                    'pillar_title' => $cleanPillarTitle,
                    'pillar_narrative' => (string)($p['narrative'] ?? ''),
                    'level' => $tierInfo['label'],
                    'level_key' => $tierInfo['key'],
                    'hero_math' => (string)($sub['hero_math'] ?? ''),
                    'hero_formula_id' => (string)($sub['hero_formula_id'] ?? ''),
                    'hero_tex' => (string)($sub['hero_tex'] ?? ''),
                    'snippet' => (string)($sub['snippet'] ?? ''),
                    'snippet_svg' => (string)($sub['snippet_svg'] ?? ''),
                ];
            }
        }
    }
}

$totalConcepts = count($conceptsList);
$totalFormulas = !empty($formulas) && is_array($formulas) ? count($formulas) : 0;
$firstConcept = ($firstActiveSlug && isset($conceptsList[$firstActiveSlug])) ? $conceptsList[$firstActiveSlug] : null;

$labUrl = !empty($featuredLab['url']) ? (string)$featuredLab['url'] : '/physics/simulations';
$labLabel = !empty($featuredLab['action_label']) ? (string)$featuredLab['action_label'] : 'Interactive Simulations';
$labToolName = !empty($featuredLab['tool_name']) ? (string)$featuredLab['tool_name'] : 'Interactive Lab';
?>

<article class="topic-content atlas-topic-view" style="--accent-color: var(--accent-<?= htmlspecialchars($theme) ?>);">

    <!-- 1. EDITORIAL HERO & FLAGSHIP EQUATION SPOTLIGHT -->
    <header class="atlas-hero">
        <div class="atlas-hero-grid">
            <div class="atlas-hero-copy">
                <div class="atlas-eyebrow-row">
                    <?php if ($domainIconSvg): ?>
                        <span class="atlas-domain-emblem" aria-hidden="true"><?= $domainIconSvg ?></span>
                    <?php endif; ?>
                    <span class="atlas-eyebrow-text">
                        CURRICULUM ATLAS &middot; <?= $totalPillars ?> TRACKS &middot; <?= $totalConcepts ?> TREATISES
                    </span>
                </div>

                <h1 class="atlas-title">
                    <a href="/physics/subtopic/<?= htmlspecialchars($slug) ?>-overview" class="atlas-title-link" title="Read the <?= htmlspecialchars($title ?? 'Physics Hub') ?> Overview Treatise">
                        <?= htmlspecialchars($title ?? 'Physics Hub') ?>
                    </a>
                </h1>

                <p id="topic-beginning-abstract" class="atlas-lead-prose">
                    <?= $intro ?? 'Comprehensive theoretical roadmap and mathematical manifold of the discipline.' ?>
                </p>

                <div class="atlas-hero-actions">
                    <a href="/physics/subtopic/<?= htmlspecialchars($slug) ?>-overview" class="atlas-btn-primary">
                        <span>Read Overview Treatise</span>
                        <span class="atlas-arrow" aria-hidden="true">&rarr;</span>
                    </a>
                    <a href="<?= htmlspecialchars($labUrl) ?>" class="atlas-btn-secondary" title="<?= htmlspecialchars($labToolName) ?>">
                        <span><?= htmlspecialchars($labLabel) ?></span>
                    </a>
                    <a href="/physics/universe-graph" class="atlas-btn-ghost">
                        <span>Derivation Lineage Graph</span>
                    </a>
                </div>
            </div>

            <?php if ($flagship): ?>
                <?php
                    $flagshipExplainUrl = '/physics/equation-explainer?latex=' . rawurlencode($flagship['latex']) . '&domain=' . rawurlencode($slug);
                ?>
                <aside class="atlas-axiom-card" aria-label="Governing Domain Equation">
                    <div class="axiom-card-top">
                        <span class="axiom-kicker">GOVERNING DOMAIN AXIOM</span>
                        <a href="<?= htmlspecialchars($flagshipExplainUrl) ?>" class="axiom-dissect-link">
                            Inspect in Explainer &rarr;
                        </a>
                    </div>
                    <div class="axiom-equation-stage">
                        \[ <?= $flagship['latex'] ?> \]
                    </div>
                    <div class="axiom-card-caption">
                        <?= htmlspecialchars($flagship['label']) ?>
                    </div>
                </aside>
            <?php endif; ?>
        </div>

        <!-- Toolbar: View Switcher, Search & Track Progression Filter -->
        <div class="atlas-toolbar">
            <div class="atlas-toolbar-top">
                <div class="view-mode-switch" role="tablist" aria-label="Curriculum Layout Mode">
                    <button type="button" id="btn-mode-atlas" class="btn-mode-pill active" role="tab" aria-selected="true">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="10" height="18" rx="2"/><rect x="16" y="3" width="5" height="18" rx="2"/></svg>
                        <span>Interactive Atlas</span>
                    </button>
                    <button type="button" id="btn-mode-directory" class="btn-mode-pill" role="tab" aria-selected="false">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
                        <span>Full Curriculum Grid</span>
                    </button>
                </div>

                <div class="atlas-search-wrapper">
                    <svg class="atlas-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    <input type="text" id="directory-filter-input" placeholder="Filter <?= $totalConcepts ?> treatises by concept or track..." autocomplete="off" aria-label="Filter treatises" />
                    <span id="directory-match-counter" class="match-counter"></span>
                </div>
            </div>

            <?php if (!empty($pillars) && is_array($pillars)): ?>
                <div class="atlas-track-strip" role="navigation" aria-label="Curriculum Tracks">
                    <button type="button" class="track-filter-chip active" data-track-target="all">
                        <span class="chip-num">ALL</span>
                        <span>All Tracks (<?= $totalConcepts ?>)</span>
                    </button>
                    <?php foreach ($pillars as $pIdx => $pillar):
                        $cleanPillarTitle = preg_replace('/^\d+\.\s*/', '', (string)($pillar['title'] ?? ''));
                    ?>
                        <button type="button" class="track-filter-chip" data-track-target="<?= (int)$pIdx ?>">
                            <span class="chip-num"><?= sprintf('%02d', $pIdx + 1) ?></span>
                            <span><?= htmlspecialchars($cleanPillarTitle) ?></span>
                        </button>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
        </div>
    </header>

    <!-- 2. SECTION A: TWO-COLUMN INTERACTIVE MASTER–DETAIL ATLAS (DEFAULT) -->
    <section class="atlas-split-stage" id="stage-atlas-mode">

        <!-- Left Column: Numbered Track & Concept Navigator -->
        <div class="atlas-navigator-pane" id="atlas-navigator-pane">
            <?php if (!empty($pillars) && is_array($pillars)): ?>
                <?php foreach ($pillars as $pIdx => $pillar):
                    $cleanPillarTitle = preg_replace('/^\d+\.\s*/', '', (string)($pillar['title'] ?? ''));
                    $tierInfo = $resolveTrackTier((int)$pIdx, $totalPillars);
                    $trackCount = 0;
                    foreach (($pillar['slugs'] ?? []) as $sCheck) {
                        if (isset($conceptsList[$sCheck])) $trackCount++;
                    }
                    if ($trackCount === 0) continue;
                ?>
                    <div class="atlas-track-group" data-pillar-idx="<?= (int)$pIdx ?>">
                        <div class="atlas-track-header">
                            <div class="track-header-top">
                                <span class="track-index-pill">TRACK <?= sprintf('%02d', $pIdx + 1) ?></span>
                                <span class="topic-level-badge level-badge-<?= $tierInfo['key'] ?>"><?= $tierInfo['label'] ?></span>
                            </div>
                            <h2 class="track-group-title"><?= htmlspecialchars($cleanPillarTitle) ?></h2>
                            <?php if (!empty($pillar['narrative'])): ?>
                                <p class="track-group-narrative"><?= htmlspecialchars($pillar['narrative']) ?></p>
                            <?php endif; ?>
                        </div>

                        <div class="atlas-concept-list" role="listbox" aria-label="<?= htmlspecialchars($cleanPillarTitle) ?>">
                            <?php foreach (($pillar['slugs'] ?? []) as $slugItem):
                                $c = $conceptsList[$slugItem] ?? null;
                                if (!$c) continue;
                                $isInitialActive = ($slugItem === $firstActiveSlug);
                            ?>
                                <div class="atlas-concept-row<?= $isInitialActive ? ' is-active' : '' ?>"
                                     role="option"
                                     tabindex="0"
                                     aria-selected="<?= $isInitialActive ? 'true' : 'false' ?>"
                                     data-slug="<?= htmlspecialchars($slugItem) ?>"
                                     data-pillar-idx="<?= (int)$pIdx ?>"
                                     data-title="<?= htmlspecialchars(strtolower($c['title'] . ' ' . $cleanPillarTitle)) ?>"
                                     data-level="<?= htmlspecialchars($c['level_key']) ?>">
                                    <span class="concept-row-code"><?= htmlspecialchars($c['index_code']) ?></span>
                                    <span class="concept-row-title"><?= $c['title'] ?></span>
                                    <a href="/physics/subtopic/<?= htmlspecialchars($slugItem) ?>"
                                       class="concept-row-open"
                                       title="Open <?= htmlspecialchars(strip_tags($c['title'])) ?> treatise">
                                        <span>Read</span>
                                        <span aria-hidden="true">&rarr;</span>
                                    </a>
                                </div>
                            <?php endforeach; ?>
                        </div>
                    </div>
                <?php endforeach; ?>
            <?php endif; ?>
        </div>

        <!-- Right Column: Sticky Live Treatise Inspector -->
        <aside class="atlas-inspector-pane" id="atlas-inspector-pane" aria-live="polite">
            <div class="inspector-card">
                <div class="inspector-top-bar">
                    <div class="inspector-meta-tags">
                        <span class="inspector-track-tag" id="hud-orbit-label">
                            <?php if ($firstConcept): ?>
                                TRACK <?= sprintf('%02d', $firstConcept['pillar_idx'] + 1) ?> &middot; <?= htmlspecialchars(strtoupper($firstConcept['pillar_title'])) ?>
                            <?php else: ?>
                                TRACK 01
                            <?php endif; ?>
                        </span>
                        <span class="hud-level-tag level-<?= htmlspecialchars($firstConcept['level_key'] ?? 'foundational') ?>" id="hud-level-tag">
                            <?= htmlspecialchars($firstConcept['level'] ?? 'Foundational') ?>
                        </span>
                    </div>

                    <div class="inspector-stepper">
                        <button type="button" id="inspector-prev-btn" class="stepper-btn" title="Previous concept" aria-label="Previous concept">&larr;</button>
                        <span id="inspector-position-lbl" class="stepper-count">1 / <?= max(1, $totalConcepts) ?></span>
                        <button type="button" id="inspector-next-btn" class="stepper-btn" title="Next concept" aria-label="Next concept">&rarr;</button>
                    </div>
                </div>

                <h2 class="inspector-concept-title" id="hud-concept-title">
                    <a href="<?= $firstConcept ? '/physics/subtopic/' . htmlspecialchars($firstConcept['slug']) : '#' ?>" id="hud-concept-link" class="inspector-title-link">
                        <?= $firstConcept ? $firstConcept['title'] : 'Select a Treatise' ?>
                    </a>
                </h2>

                <div class="inspector-equation-panel" id="hud-equation-box">
                    <div class="inspector-panel-header">
                        <span class="panel-kicker">GOVERNING MATHEMATICAL IDENTITY</span>
                        <?php
                            $initialExplainHref = '#';
                            $showInitialExplain = false;
                            if ($firstConcept && !empty($firstConcept['hero_math'])) {
                                $showInitialExplain = true;
                                if (!empty($firstConcept['hero_formula_id'])) {
                                    $initialExplainHref = '/physics/equation-explainer?id=' . rawurlencode($firstConcept['hero_formula_id']) . '&subtopic=' . rawurlencode($firstConcept['slug']) . '&domain=' . rawurlencode($slug);
                                } elseif (!empty($firstConcept['hero_tex'])) {
                                    $initialExplainHref = '/physics/equation-explainer?latex=' . rawurlencode($firstConcept['hero_tex']) . '&subtopic=' . rawurlencode($firstConcept['slug']) . '&domain=' . rawurlencode($slug);
                                }
                            }
                        ?>
                        <a href="<?= htmlspecialchars($initialExplainHref) ?>"
                           id="hud-btn-explainer-inline"
                           class="panel-dissect-link"
                           style="<?= $showInitialExplain ? '' : 'display: none;' ?>">
                            Dissect Equation &rarr;
                        </a>
                    </div>
                    <div class="inspector-equation-display" id="hud-equation-display">
                        <?php if ($firstConcept && !empty($firstConcept['hero_math'])): ?>
                            <?= $firstConcept['hero_math'] ?>
                        <?php else: ?>
                            <span class="equation-empty-note">Conceptual Physical Principle</span>
                        <?php endif; ?>
                    </div>
                </div>

                <div class="inspector-abstract-panel">
                    <div class="panel-kicker">FIRST-PRINCIPLES ABSTRACT</div>
                    <div class="inspector-abstract-body subtopic-card-abstract" id="hud-abstract-body">
                        <?php if ($firstConcept && !empty($firstConcept['snippet_svg'])): ?>
                            <?= $firstConcept['snippet_svg'] ?>
                        <?php elseif ($firstConcept && !empty($firstConcept['snippet'])): ?>
                            <p><?= htmlspecialchars($firstConcept['snippet']) ?></p>
                        <?php else: ?>
                            <p>Select any concept in the track navigator to inspect its governing identity and first-principles abstract.</p>
                        <?php endif; ?>
                    </div>
                </div>

                <?php if ($firstConcept && !empty($firstConcept['pillar_narrative'])): ?>
                    <div class="inspector-track-context" id="hud-pillar-narrative">
                        <span class="context-label">Track Arc:</span>
                        <span id="hud-narrative-text"><?= htmlspecialchars($firstConcept['pillar_narrative']) ?></span>
                    </div>
                <?php else: ?>
                    <div class="inspector-track-context" id="hud-pillar-narrative" style="display: none;">
                        <span class="context-label">Track Arc:</span>
                        <span id="hud-narrative-text"></span>
                    </div>
                <?php endif; ?>

                <div class="inspector-actions-footer">
                    <a href="<?= $firstConcept ? '/physics/subtopic/' . htmlspecialchars($firstConcept['slug']) : '#' ?>" id="hud-btn-primary" class="atlas-btn-primary inspector-cta-main">
                        <span>Read Full Treatise</span>
                        <span class="atlas-arrow" aria-hidden="true">&rarr;</span>
                    </a>
                    <a href="<?= htmlspecialchars($initialExplainHref) ?>"
                       id="hud-btn-explainer"
                       class="atlas-btn-secondary"
                       style="<?= $showInitialExplain ? '' : 'display: none;' ?>">
                        <span>Equation Explainer</span>
                    </a>
                </div>
            </div>
        </aside>
    </section>

    <!-- 3. SECTION B: FULL CURRICULUM GRID (ALTERNATIVE MULTI-COLUMN VIEW) -->
    <section class="curriculum-directory-section" id="stage-directory-mode" style="display: none;">
        <?php if (!empty($pillars) && is_array($pillars)): ?>
            <div class="directory-pillar-grid">
                <?php foreach ($pillars as $pIdx => $pillar):
                    $cleanPillarTitle = preg_replace('/^\d+\.\s*/', '', (string)($pillar['title'] ?? ''));
                    $tierInfo = $resolveTrackTier((int)$pIdx, $totalPillars);
                ?>
                    <div class="directory-pillar-column" data-pillar-idx="<?= (int)$pIdx ?>">
                        <div class="directory-column-header">
                            <div class="track-header-top">
                                <span class="column-track-num">TRACK <?= sprintf('%02d', $pIdx + 1) ?></span>
                                <span class="topic-level-badge level-badge-<?= $tierInfo['key'] ?>"><?= $tierInfo['label'] ?></span>
                            </div>
                            <h3 class="column-title"><?= htmlspecialchars($cleanPillarTitle) ?></h3>
                            <?php if (!empty($pillar['narrative'])): ?>
                                <p class="column-narrative"><?= htmlspecialchars($pillar['narrative']) ?></p>
                            <?php endif; ?>
                        </div>

                        <div class="directory-column-list">
                            <?php foreach (($pillar['slugs'] ?? []) as $slugItem):
                                $c = $conceptsList[$slugItem] ?? null;
                                if (!$c) continue;
                            ?>
                                <div class="directory-card topic-subtopic-row directory-concept-row"
                                     data-subtopic-slug="<?= htmlspecialchars($slugItem) ?>"
                                     data-pillar-idx="<?= (int)$pIdx ?>"
                                     data-title="<?= htmlspecialchars(strtolower($c['title'] . ' ' . $cleanPillarTitle)) ?>"
                                     data-level="<?= htmlspecialchars($c['level_key']) ?>">
                                    <a href="/physics/subtopic/<?= htmlspecialchars($slugItem) ?>" class="directory-card-link">
                                        <div class="card-headline">
                                            <span class="card-code"><?= htmlspecialchars($c['index_code']) ?></span>
                                            <span class="card-name"><?= $c['title'] ?></span>
                                        </div>
                                        <?php if (!empty($c['hero_math'])): ?>
                                            <div class="card-mini-math"><?= $c['hero_math'] ?></div>
                                        <?php endif; ?>
                                    </a>
                                    <span class="subtopic-card-abstract" style="display: none;">
                                        <?= !empty($c['snippet_svg']) ? $c['snippet_svg'] : htmlspecialchars($c['snippet']) ?>
                                    </span>
                                </div>
                            <?php endforeach; ?>
                        </div>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </section>

    <!-- 4. CONNECTED DISCIPLINES (CROSS-DISCIPLINE BRIDGES) -->
    <?php if (!empty($bridges)): ?>
        <section class="constellation-bridges-strip">
            <div class="bridges-strip-label">HOW IT CONNECTS &middot; NEIGHBORING DISCIPLINES</div>
            <div class="bridges-strip-grid">
                <?php foreach ($bridges as $b): ?>
                    <a href="<?= !empty($b['slug']) ? '/physics/topic/' . htmlspecialchars($b['slug']) : '#' ?>"
                       class="bridge-console-card">
                        <div class="bridge-card-header">
                            <span class="bridge-title"><?= htmlspecialchars($b['title']) ?></span>
                            <span class="bridge-arrow" aria-hidden="true">&rarr;</span>
                        </div>
                        <?php if (!empty($b['description'])): ?>
                            <div class="bridge-card-desc"><?= htmlspecialchars($b['description']) ?></div>
                        <?php endif; ?>
                    </a>
                <?php endforeach; ?>
            </div>
        </section>
    <?php endif; ?>

    <!-- 5. KEY THEORETICAL IDENTITIES DRAWER -->
    <?php if ($totalFormulas > 0): ?>
        <details class="constellation-equations-drawer" id="topic-equations-drawer">
            <summary class="drawer-header-toggle">
                <span class="drawer-title">Key Theoretical Identities (<?= $totalFormulas ?>)</span>
                <span class="drawer-hint">Expand Canonical Equations &amp; Variable Breakdowns</span>
            </summary>
            <div id="topic-equations-section" class="drawer-body">
                <?php $this->render('physics/_equations_partial', [
                    'equations' => $equations ?? [],
                    'breakdowns' => $breakdowns ?? [],
                    'formulas' => $formulas ?? [],
                    'nonce' => $nonce,
                    'domain' => $slug,
                ]); ?>
            </div>
        </details>
    <?php endif; ?>

    <!-- Structured Data Payloads for Client Atlas & Variable Popover Controllers -->
    <script id="constellation-data" type="application/json">
    <?= json_encode([
        'slug' => $slug,
        'title' => $title,
        'orderedSlugs' => $orderedSlugs,
        'concepts' => $conceptsList,
        'firstSlug' => $firstActiveSlug,
    ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE) ?>
    </script>

    <script id="topic-var-map" type="application/json">
    <?= json_encode($topicVariableMap ?? [], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE) ?>
    </script>

    <footer class="constellation-footer">
        <a href="/physics" class="btn-console-back">&larr; Back to Physics Disciplines</a>
    </footer>
</article>

<script src="/js/topic_constellation.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/topic_constellation.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
