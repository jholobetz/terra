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

<style>
.subtopic-editorial-view {
    max-width: 980px;
    margin: 0 auto;
    padding: 4px 0 48px;
    color: #f1f5f9;
}

/* 1. CLEAN MASTHEAD */
.st-masthead {
    padding: 0 0 22px;
    margin-bottom: 28px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.st-breadcrumb {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    margin-bottom: 12px;
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.76rem;
    font-weight: 500;
    color: #64748b;
    line-height: 1.45;
}

.st-breadcrumb a {
    color: #94a3b8;
    text-decoration: none;
    transition: color 0.15s ease;
}

.st-breadcrumb a:hover {
    color: var(--accent-color, #64ffda);
}

.st-breadcrumb .breadcrumb-sep {
    opacity: 0.45;
    user-select: none;
}

.st-title {
    font-family: 'Space Grotesk', sans-serif;
    font-size: clamp(1.85rem, 3vw, 2.35rem);
    font-weight: 700;
    line-height: 1.12;
    letter-spacing: -0.022em;
    margin: 0;
    color: #ffffff;
}

/* 2. OPEN EDITORIAL TREATISE PROSE (OPS 1.0 & OPS 2.0) — QUIET SILVER MATH & DUSTY STEEL-BLUE LINKS */
.st-prose.subtopic-prose-card {
    background: transparent;
    border: none;
    border-radius: 0;
    padding: 0;
    box-shadow: none;
    backdrop-filter: none;
    font-size: 1.03rem;
    line-height: 1.78;
    color: #cbd5e1;
}

.st-prose p {
    margin: 0 0 1.35rem 0;
}

.st-prose p:last-child {
    margin-bottom: 0;
}

.st-prose strong {
    color: #e2e8f0;
    font-weight: 600;
}

/* OPS 2.0 Internal Section Subheadings */
.st-prose h3 {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 1.2rem;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: -0.014em;
    color: #f8fafc;
    margin: 2.25rem 0 0.85rem 0;
    padding-left: 12px;
    border-left: 2px solid var(--accent-color, #64ffda);
}

/* Dusty Antique Brass (#d4be8d) Inline Math — Faint Same-Colour Underline on Rollover Only */
#subtopic-main-prose svg:not([data-diagram]),
#subtopic-main-prose mjx-container {
    color: #d4be8d !important;
}

#subtopic-main-prose p svg:not([data-diagram]),
#subtopic-main-prose p mjx-container:not([display="true"]) {
    box-sizing: content-box;
    padding-bottom: 1px;
    border-bottom: 1px solid transparent;
    border-radius: 0;
    cursor: pointer;
    transition: color 0.16s ease, border-color 0.16s ease;
}

#subtopic-main-prose p svg:not([data-diagram]):hover,
#subtopic-main-prose p mjx-container:not([display="true"]):hover,
#subtopic-main-prose .var-math-token:hover {
    color: #eab949 !important;
    background: transparent !important;
    border-bottom-color: rgba(234, 185, 73, 0.62) !important;
    filter: none !important;
    outline: none !important;
    box-shadow: none !important;
}

/* OPS 2.0 & Legacy Centered Display Equations — Open-Air Textbook Style (Same #d4be8d Base -> Bold Gold #eab949 on Rollover) */
.st-prose .math-display {
    margin: 1.4rem 0 !important;
    padding: 6px 0 !important;
    text-align: center;
    max-width: 100%;
    overflow-x: auto;
    box-sizing: border-box;
    background: transparent !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    scrollbar-width: thin;
}

#subtopic-main-prose .math-display svg,
#subtopic-main-prose .math-display mjx-container {
    color: #d4be8d !important;
    border-bottom: none !important;
    transition: color 0.18s ease;
}

#subtopic-main-prose .math-display:hover svg,
#subtopic-main-prose .math-display:hover mjx-container,
#subtopic-main-prose .math-display svg:hover,
#subtopic-main-prose .math-display mjx-container:hover {
    color: #eab949 !important;
    border-bottom: none !important;
    filter: none !important;
    outline: none !important;
}

/* OPS 2.0 Vector Physics Schematics */
.st-prose figure.physics-diagram {
    margin: 1.9rem 0;
    padding: 20px;
    background: rgba(2, 6, 23, 0.62);
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-radius: 6px;
    text-align: center;
    max-width: 100%;
    overflow-x: auto;
}

.st-prose figure.physics-diagram svg {
    max-width: 100%;
    height: auto;
}

.st-prose figure.physics-diagram figcaption {
    margin-top: 12px;
    font-size: 0.83rem;
    line-height: 1.52;
    color: #94a3b8;
    text-align: left;
}

/* Dusty Steel-Blue Subtopic Links — Faint Same-Colour Underline on Rollover Only
   (ID-scoped to beat physics.css .subtopic-prose-card a:not(...) 5-class specificity) */
#subtopic-main-prose a:not(.btn):not(.concept-card):not(.verification-badge):not(.explainer-link-btn),
#subtopic-main-prose a.subtopic-link {
    color: #8ab4d8;
    text-decoration: none;
    border-bottom: 1px solid transparent;
    font-weight: 500;
    padding-bottom: 1px;
    text-shadow: none;
    transition: border-color 0.16s ease, color 0.16s ease;
}

#subtopic-main-prose a:not(.btn):not(.concept-card):not(.verification-badge):not(.explainer-link-btn) strong,
#subtopic-main-prose a.subtopic-link strong {
    color: inherit;
    font-weight: 500;
}

#subtopic-main-prose a:not(.btn):not(.concept-card):not(.verification-badge):not(.explainer-link-btn):hover,
#subtopic-main-prose a.subtopic-link:hover {
    color: #58a2e8;
    border-bottom: 1px solid rgba(88, 162, 232, 0.62);
    text-shadow: none;
}

/* 3. CURATED-ONLY INTERACTIVE WORKBENCH STRIP (OPEN HAIRLINE, ZERO BOX) */
.st-workbench-strip {
    margin: 34px 0 0;
    padding: 18px 2px 0;
    background: transparent;
    border: none;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
}

.st-workbench-copy {
    min-width: 0;
}

.st-workbench-kicker,
.st-section-kicker {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.71rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: var(--accent-color, #64ffda);
    text-transform: uppercase;
}

.st-workbench-kicker {
    margin-bottom: 4px;
}

.st-workbench-title {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 1rem;
    font-weight: 700;
    color: #ffffff;
    margin-bottom: 3px;
}

.st-workbench-desc {
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.5;
    color: #94a3b8;
    max-width: 660px;
}

.st-workbench-link {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.83rem;
    font-weight: 600;
    color: #e2e8f0;
    text-decoration: none;
    white-space: nowrap;
    flex-shrink: 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.22);
    padding-bottom: 1px;
    transition: color 0.15s ease, border-color 0.15s ease;
}

.st-workbench-link:hover {
    color: var(--accent-color, #64ffda);
    border-bottom-color: var(--accent-color, #64ffda);
}

/* 5. CANONICAL REFERENCES */
.st-references-section {
    margin-top: 36px;
    padding-top: 26px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.st-references-section .st-section-kicker {
    margin-bottom: 14px;
}

.st-reference-list {
    margin: 0;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 9px;
    color: #94a3b8;
    font-size: 0.87rem;
    line-height: 1.55;
}

.st-reference-main {
    color: #cbd5e1;
}

.st-ref-author {
    color: #e2e8f0;
    font-weight: 500;
}

.st-ref-work {
    color: #f8fafc;
    font-style: italic;
    text-decoration: none;
}

a.st-ref-work {
    border-bottom: 1px solid rgba(255, 255, 255, 0.22);
    transition: color 0.15s ease, border-color 0.15s ease;
}

a.st-ref-work:hover {
    color: var(--accent-color, #64ffda);
    border-bottom-color: var(--accent-color, #64ffda);
}

.st-ref-meta {
    color: #94a3b8;
}

.st-ref-doi {
    margin-left: 6px;
    font-family: monospace;
    font-size: 0.78rem;
    color: #64748b;
}

/* 6. OPEN EDITORIAL CONNECTED TREATISES */
.st-related-section {
    margin-top: 36px;
    padding-top: 28px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.st-related-section .st-section-kicker {
    margin-bottom: 18px;
}

.st-related-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 22px 34px;
}

.st-related-item {
    display: block;
    text-decoration: none;
    color: inherit;
    padding-left: 16px;
    border-left: 1px solid rgba(255, 255, 255, 0.14);
    transition: border-color 0.16s ease;
}

.st-related-item:hover {
    border-left-color: var(--accent-color, #64ffda);
}

.st-related-kicker {
    display: block;
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.11em;
    text-transform: uppercase;
    color: #64748b;
    margin-bottom: 4px;
}

.st-related-kicker.is-bridge {
    color: #c084fc;
}

.st-related-head {
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.97rem;
    font-weight: 700;
    color: #ffffff;
    margin-bottom: 5px;
    transition: color 0.15s ease;
}

.st-related-item:hover .st-related-head {
    color: var(--accent-color, #64ffda);
}

.st-related-arrow {
    color: var(--accent-color, #64ffda);
    transition: transform 0.16s ease;
}

.st-related-item:hover .st-related-arrow {
    transform: translateX(4px);
}

.st-related-desc {
    margin: 0;
    font-size: 0.83rem;
    line-height: 1.52;
    color: #94a3b8;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

/* 7. MINIMAL FOOTER */
.st-footer {
    margin-top: 34px;
    padding-top: 20px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.st-back-link {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.82rem;
    font-weight: 600;
    color: #94a3b8;
    text-decoration: none;
    transition: color 0.16s ease;
}

.st-back-link:hover {
    color: #ffffff;
}

/* VARIABLE GLOSSARY HOVER CARD */
.st-var-hover-card {
    display: none;
    position: absolute;
    z-index: 9999;
    width: 300px;
    background: rgba(2, 6, 23, 0.97);
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-top: 2px solid var(--accent-color, #64ffda);
    border-radius: 6px;
    padding: 14px;
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.65);
    pointer-events: auto;
}

.st-var-card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    padding-bottom: 8px;
    margin-bottom: 8px;
}

.st-var-card-symbol,
.st-var-card-symbol mjx-container {
    font-size: 1.05rem;
    font-weight: 700;
    color: #d4be8d !important;
}

.st-var-card-unit {
    font-size: 0.74rem;
    color: #94a3b8;
    font-family: monospace;
}

.st-var-card-name {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.88rem;
    font-weight: 700;
    color: #f8fafc;
    margin-bottom: 5px;
}

.st-var-card-desc {
    font-size: 0.8rem;
    color: #94a3b8;
    line-height: 1.45;
    margin-bottom: 10px;
}

.st-var-card-eqs-title {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 0.66rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: #64748b;
    margin-bottom: 6px;
}

.st-var-card-eqs-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 0.76rem;
    color: #cbd5e1;
}

.st-var-card-eq-item {
    background: rgba(255, 255, 255, 0.03);
    padding: 6px 8px;
    border-radius: 4px;
    border-left: 2px solid var(--accent-color, #64ffda);
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.st-var-card-eq-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-weight: 600;
    color: #e2e8f0;
    font-size: 0.74rem;
}

.st-var-card-eq-math,
.st-var-card-eq-math mjx-container {
    color: #d4be8d !important;
    font-size: 0.8rem;
}

.st-var-card-empty {
    opacity: 0.6;
    font-style: italic;
}

@media (max-width: 760px) {
    .st-workbench-strip {
        flex-direction: column;
        align-items: flex-start;
        gap: 14px;
    }

    .st-related-grid {
        grid-template-columns: 1fr;
    }
}
</style>
