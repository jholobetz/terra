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

<script<?= !empty($nonce) ? ' nonce="' . htmlspecialchars((string)$nonce, ENT_QUOTES, 'UTF-8') . '"' : '' ?>>
window.SUBTOPIC_VARIABLES = <?= json_encode($subtopicVariables ?? [], JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP) ?>;

document.addEventListener('DOMContentLoaded', () => {
    const mainProse = document.getElementById('subtopic-main-prose');

    // Enhance static compiled MathJax SVGs with screen-reader LaTeX aria-labels
    if (mainProse) {
        mainProse.querySelectorAll('svg[data-tex]').forEach(svg => {
            if (svg.hasAttribute('data-diagram')) return;
            const rawTex = svg.getAttribute('data-tex');
            if (rawTex && !svg.hasAttribute('aria-label')) {
                svg.setAttribute('role', 'img');
                svg.setAttribute('aria-label', rawTex);
            }
        });
    }

    const vars = window.SUBTOPIC_VARIABLES || {};
    const hoverCard = document.getElementById('var-hover-card');
    if (!hoverCard || Object.keys(vars).length === 0) return;

    const cardSym = document.getElementById('var-card-symbol');
    const cardUnit = document.getElementById('var-card-unit');
    const cardName = document.getElementById('var-card-name');
    const cardDesc = document.getElementById('var-card-desc');
    const cardEqsList = document.getElementById('var-card-eqs-list');

    let isOverNode = false;
    let isOverCard = false;

    function updateCardVisibility() {
        hoverCard.style.display = (isOverNode || isOverCard) ? 'block' : 'none';
    }

    hoverCard.addEventListener('mouseenter', () => {
        isOverCard = true;
        updateCardVisibility();
    });

    hoverCard.addEventListener('mouseleave', () => {
        isOverCard = false;
        updateCardVisibility();
    });

    const CONTEXTUAL_PHYSICS_TERMS = {
        'M_SUSY': {
            symbol: 'M_{\\text{SUSY}}',
            display_symbol: 'M_SUSY',
            name: 'Supersymmetry Breaking Scale',
            unit: 'GeV',
            description: 'The mass-energy scale at which supersymmetry is spontaneously broken, governing superpartner mass splittings and gravitino coupling in MSSM and supergravity.'
        },
        'tau_G': {
            symbol: '\\tau_G',
            display_symbol: '\\tau_G',
            name: 'Diósi-Penrose Collapse Time',
            unit: 's',
            description: 'The characteristic timescale (\\tau_G \\approx \\hbar / \\Delta E_G) for gravitational self-energy instability to induce spontaneous, objective wave function reduction.'
        },
        'Delta_E_G': {
            symbol: '\\Delta E_G',
            display_symbol: '\\Delta E_G',
            name: 'Gravitational Self-Energy Difference',
            unit: 'J',
            description: 'The difference in gravitational self-energy between superposed spatial mass distributions driving objective wave function collapse.'
        },
        'R_0': {
            symbol: 'R_0',
            display_symbol: 'R_0',
            name: 'Regularization Cutoff Parameter',
            unit: 'm',
            description: 'Spatial cutoff radius (typically nucleon size) regularizing the continuous mass density operator to prevent ultraviolet self-energy divergence.'
        },
        'g_kahler': {
            symbol: 'g_{i\\bar{j}}',
            display_symbol: 'g_{i\\bar{j}}',
            name: 'Kähler Metric Tensor',
            unit: 'dimensionless',
            description: 'Hermitian metric tensor on a complex Kähler manifold defining holomorphic line elements and symplectic geometry.'
        },
        'g_ij': {
            symbol: 'g_{ij}',
            display_symbol: 'g_{ij}',
            name: 'Spatial Metric Tensor',
            unit: 'dimensionless',
            description: 'Symmetric rank-2 spatial metric tensor defining infinitesimal proper distances and inner products in curvilinear or Riemannian coordinates.'
        },
        'g_munu': {
            symbol: 'g_{\\mu\\nu}',
            display_symbol: 'g_{\\mu\\nu}',
            name: 'Spacetime Metric Tensor',
            unit: 'dimensionless',
            description: 'The fundamental rank-2 symmetric metric tensor of general relativity defining spacetime curvature, proper intervals, and gravitational field geometry.'
        },
        'kappa': {
            symbol: '\\kappa',
            display_symbol: '\\kappa',
            name: 'Physical Coupling / Curvature Parameter',
            unit: 'context-dependent',
            description: 'Denotes surface gravity, Einstein\'s gravitational constant (8πG/c⁴), thermal conductivity, spring coupling, or geometric curvature depending on domain.'
        },
        'A_mu': {
            symbol: 'A_\\mu',
            display_symbol: 'A_\\mu',
            name: 'Gauge Connection 1-Form',
            unit: 'V·s/m',
            description: 'Gauge potential 1-form mediating local gauge interactions across principal fiber bundles in Maxwell and Yang-Mills theories.'
        },
        'F_munu': {
            symbol: 'F_{\\mu\\nu}',
            display_symbol: 'F_{\\mu\\nu}',
            name: 'Field Strength Curvature Tensor',
            unit: 'V/m or T',
            description: 'The curvature 2-form of the gauge connection representing the field strength tensor in electrodynamics and gauge theories.'
        }
    };

    function getSymbolKeyFromTex(tex) {
        if (!tex) return null;
        let clean = tex.trim();
        if (clean.includes('=') || clean.includes('\\int') || clean.includes('\\sum') || clean.includes('\\prod') || clean.includes('\\frac')) {
            return null;
        }

        if (tex.includes('M_{\\text{SUSY}}') || tex.includes('M_{\\mathrm{SUSY}}') || tex.includes('M_{SUSY}') || tex.includes('M_{\\text{susy}}')) return 'M_SUSY';
        if (tex.includes('\\tau_G') || tex.includes('\\tau_g') || tex.includes('\\tau_{G}')) return 'tau_G';
        if (tex.includes('\\Delta E_G') || tex.includes('\\Delta E_{G}')) return 'Delta_E_G';
        if (tex.includes('R_0') || tex.includes('R_{0}')) return 'R_0';
        if (tex.includes('g_{i\\bar{j}}') || tex.includes('g_{i\\bar{j}')) return 'g_kahler';
        if (tex.includes('g_{ij}')) return 'g_ij';
        if (tex.includes('g_{\\mu\\nu}') || tex.includes('g_{\\mu \\nu}')) return 'g_munu';
        if (tex.includes('A_\\mu') || tex.includes('A_{\\mu}')) return 'A_mu';
        if (tex.includes('F_{\\mu\\nu}') || tex.includes('F_{\\mu \\nu}')) return 'F_munu';

        clean = clean.replace(/\\(mathbf|vec|hat|tilde|mathrm|boldsymbol)\{([^}]+)\}/g, '$2');
        clean = clean.replace(/[\$\\{\}]/g, '').trim();
        if (/^-?\d+(\.\d+)?$/.test(clean)) return null;

        if (vars[clean]) return clean;
        if (CONTEXTUAL_PHYSICS_TERMS[clean]) return clean;

        if (clean.includes('_')) {
            const [base, sub] = clean.split('_');
            if (/^[ijkxyz123]$/i.test(sub) && vars[base]) {
                return base;
            }
        }
        return null;
    }

    function populateHoverCard(data, symKey) {
        const rawSym = data.symbol || data.display_symbol || symKey;
        const formattedSym = (rawSym.indexOf('\\(') !== -1 || rawSym.indexOf('$') !== -1) ? rawSym : `\\(${rawSym}\\)`;
        cardSym.innerHTML = formattedSym;
        cardUnit.textContent = data.unit ? `[${data.unit}]` : '';
        cardName.textContent = data.name || symKey;
        cardDesc.textContent = data.description || '';

        cardEqsList.innerHTML = '';
        if (data.equations && data.equations.length > 0) {
            data.equations.forEach(eq => {
                const d = document.createElement('div');
                d.className = 'st-var-card-eq-item';
                const rawEq = eq.equation || '';
                const formattedEq = (rawEq.indexOf('\\(') !== -1 || rawEq.indexOf('$') !== -1) ? rawEq : `\\(${rawEq}\\)`;
                const explainerUrl = `/physics/equation-explainer?latex=${encodeURIComponent(rawEq)}${eq.id ? '&id=' + encodeURIComponent(eq.id) : ''}`;
                d.innerHTML = `
                    <div class="st-var-card-eq-head">
                        <span>${eq.title}:</span>
                        <a href="${explainerUrl}" class="explainer-link-btn">Inspect &rarr;</a>
                    </div>
                    <div class="st-var-card-eq-math">${formattedEq}</div>
                `;
                cardEqsList.appendChild(d);
            });
        } else {
            cardEqsList.innerHTML = '<span class="st-var-card-empty">No specific identities listed</span>';
        }

        if (window.MathJax && window.MathJax.typesetPromise) {
            window.MathJax.typesetPromise([cardSym, cardEqsList]).catch(err => console.warn('MathJax hover card typeset warning:', err));
        }
    }

    if (mainProse) {
        const mathNodes = mainProse.querySelectorAll('svg[data-tex], [data-tex]');
        mathNodes.forEach(node => {
            if (node.closest('.formula-card, .equation-card, .math-display, .display-math, [display="true"], [data-display="1"], .physics-diagram')) {
                return;
            }

            const tex = node.getAttribute('data-tex');
            const symKey = getSymbolKeyFromTex(tex);
            const varData = (symKey && vars[symKey]) ? vars[symKey] : (symKey && CONTEXTUAL_PHYSICS_TERMS[symKey] ? CONTEXTUAL_PHYSICS_TERMS[symKey] : null);

            if (symKey && varData) {
                node.classList.add('var-math-token');
                node.setAttribute('data-sym', symKey);

                node.addEventListener('mouseenter', () => {
                    populateHoverCard(varData, symKey);
                    isOverNode = true;
                    updateCardVisibility();

                    const rect = node.getBoundingClientRect();
                    const clampedLeft = Math.min(rect.left + window.scrollX, window.innerWidth + window.scrollX - 324);
                    hoverCard.style.left = `${Math.max(12, clampedLeft)}px`;
                    hoverCard.style.top = `${rect.bottom + window.scrollY + 8}px`;
                });

                node.addEventListener('mouseleave', () => {
                    isOverNode = false;
                    setTimeout(() => { updateCardVisibility(); }, 150);
                });

                node.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();

                    populateHoverCard(varData, symKey);
                    isOverNode = true;
                    updateCardVisibility();

                    const rect = node.getBoundingClientRect();
                    const clampedLeft = Math.min(rect.left + window.scrollX, window.innerWidth + window.scrollX - 324);
                    hoverCard.style.left = `${Math.max(12, clampedLeft)}px`;
                    hoverCard.style.top = `${rect.bottom + window.scrollY + 8}px`;
                });
            }
        });
    }
});
</script>
