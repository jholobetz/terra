<?php
/**
 * Topic Hub — Playable Axiom Micro-Sandbox & Editorial Syllabus
 * Inspired by Bartosz Ciechanowski, Brilliant.org, and Stripe/MIT Press:
 * 1. Immediate above-the-fold tactile physics micro-experiment tied to the domain's flagship law.
 * 2. Open, borderless numbered chapter syllabus with inline governing equations (zero mystery dots, zero nested cards).
 */

require_once __DIR__ . '/_topic_icons.php';

$meta = get_topic_icon_and_class($slug);
$theme = $meta['theme'] ?? 'default';
$domainIconSvg = $meta['svg'] ?? '';

$playableConfigs = [
    'relativity' => [
        'axiom_title' => 'Lorentz Boost & Invariant Light Cone',
        'latex' => 'ds^2 = -c^2 dt^2 + dx^2, \\quad \\gamma = \\frac{1}{\\sqrt{1 - v^2/c^2}}',
        'param_label' => 'Relative Velocity',
        'param_symbol' => 'v / c',
        'min' => '0',
        'max' => '0.95',
        'step' => '0.01',
        'default' => '0.55',
        'prompt' => 'Drag velocity v/c to watch boosted spacetime axes (x\', ct\') scissor symmetrically toward the invariant 45° light cone.',
    ],
    'fluids-nonlinear' => [
        'axiom_title' => 'Navier–Stokes Wake & Vortex Bifurcation',
        'latex' => '\\rho \\frac{D\\mathbf{u}}{Dt} = -\\nabla p + \\mu \\nabla^2 \\mathbf{u}, \\quad \\mathrm{Re} = \\frac{\\rho U D}{\\mu}',
        'param_label' => 'Reynolds Number',
        'param_symbol' => 'Re',
        'min' => '5',
        'max' => '280',
        'step' => '1',
        'default' => '135',
        'prompt' => 'Increase Re past the critical Hopf threshold (Re ≈ 47) to transition steady laminar flow into an alternating von Kármán vortex street.',
    ],
    'quantum-physics' => [
        'axiom_title' => 'Schrödinger Barrier Scattering & Tunneling',
        'latex' => '-\\frac{\\hbar^2}{2m}\\frac{d^2\\psi}{dx^2} + V(x)\\psi = E\\psi',
        'param_label' => 'Barrier Height Ratio',
        'param_symbol' => 'V₀ / E',
        'min' => '0.20',
        'max' => '2.20',
        'step' => '0.02',
        'default' => '1.30',
        'prompt' => 'Raise V₀/E above 1.0 to switch from classical over-barrier transmission into exponential quantum evanescent tunneling.',
    ],
    'classical-mechanics' => [
        'axiom_title' => 'Nonlinear Pendulum Phase Portrait & Separatrix',
        'latex' => 'H(\\theta, p) = \\frac{p^2}{2m\\ell^2} - mg\\ell\\cos\\theta',
        'param_label' => 'Normalized Energy',
        'param_symbol' => 'E / mgℓ',
        'min' => '-0.85',
        'max' => '1.75',
        'step' => '0.02',
        'default' => '0.45',
        'prompt' => 'Sweep mechanical energy across the homoclinic separatrix (E/mgℓ = 1.0) separating closed libration orbits from continuous rotation.',
    ],
    'electromagnetism' => [
        'axiom_title' => 'Gauss & Coulomb Superposition Field',
        'latex' => '\\nabla \\cdot \\mathbf{E} = \\frac{\\rho}{\\varepsilon_0}, \\quad \\mathbf{E}(\\mathbf{r}) = \\sum_i \\frac{q_i}{4\\pi\\varepsilon_0 r_i^2}\\hat{\\mathbf{r}}_i',
        'param_label' => 'Companion Charge Ratio',
        'param_symbol' => 'q₂ / q₁',
        'min' => '-1.00',
        'max' => '1.00',
        'step' => '0.02',
        'default' => '-1.00',
        'prompt' => 'Morph the vector field continuously from an attractive electric dipole (q₂ = -q₁) through a pure monopole (0) to symmetric repulsion (+q₁).',
    ],
    'thermodynamics-statistical-mechanics' => [
        'axiom_title' => 'Maxwell–Boltzmann Ensemble & Thermal Entropy',
        'latex' => 'f(v) = 4\\pi\\left(\\frac{m}{2\\pi k_B T}\\right)^{3/2} v^2 e^{-mv^2 / 2k_B T}',
        'param_label' => 'Ensemble Temperature',
        'param_symbol' => 'T (K)',
        'min' => '120',
        'max' => '1200',
        'step' => '10',
        'default' => '460',
        'prompt' => 'Heat the molecular ensemble to shift peak thermal speed v_p rightward while broadening microstate entropy S = k_B ln Ω.',
    ],
    'astrophysics' => [
        'axiom_title' => 'Friedmann Cosmic Scale-Factor Evolution',
        'latex' => 'H^2 = \\left(\\frac{\\dot{a}}{a}\\right)^2 = H_0^2\\left(\\Omega_m a^{-3} + \\Omega_\\Lambda\\right)',
        'param_label' => 'Dark Energy Fraction',
        'param_symbol' => 'Ω_Λ',
        'min' => '0.00',
        'max' => '0.95',
        'step' => '0.01',
        'default' => '0.69',
        'prompt' => 'Tune dark-energy density Ω_Λ (with Ω_m = 1 - Ω_Λ) to observe cosmic deceleration inflect into late-time exponential expansion.',
    ],
    'condensed-matter' => [
        'axiom_title' => 'Bloch Electronic Band Dispersion & Band Gap',
        'latex' => 'E_{\\pm}(k) = \\pm\\sqrt{(2t\\cos ka)^2 + \\Delta^2}',
        'param_label' => 'Lattice Gap Potential',
        'param_symbol' => 'Δ / t',
        'min' => '0.00',
        'max' => '1.50',
        'step' => '0.02',
        'default' => '0.42',
        'prompt' => 'Adjust periodic lattice potential Δ/t across the Brillouin zone [-π/a, π/a] from a gapless metal (Δ = 0) to a wide-gap insulator.',
    ],
    'standard-model' => [
        'axiom_title' => 'Higgs Potential & Spontaneous Symmetry Breaking',
        'latex' => 'V(\\phi) = \\frac{1}{2}\\mu^2 \\phi^2 + \\frac{1}{4}\\lambda \\phi^4',
        'param_label' => 'Mass-Squared Parameter',
        'param_symbol' => 'μ²',
        'min' => '-1.20',
        'max' => '0.80',
        'step' => '0.02',
        'default' => '-0.84',
        'prompt' => 'Drive μ² negative across the electroweak phase transition to buckle the symmetric vacuum (⟨φ⟩ = 0) into degenerate ±v minima.',
    ],
    'theoretical-physics' => [
        'axiom_title' => 'Feynman Path Integral & Stationary-Action Limit',
        'latex' => 'K(B, A) = \\int \\mathcal{D}[x(t)]\\, e^{\\frac{i}{\\hbar} S[x(t)]}, \\quad \\delta S = 0',
        'param_label' => 'Quantum Action Scale',
        'param_symbol' => 'ℏ_eff',
        'min' => '0.05',
        'max' => '1.40',
        'step' => '0.02',
        'default' => '0.36',
        'prompt' => 'Shrink ℏ_eff → 0 to watch wild non-classical trajectories destructively cancel, isolating the single extremal Euler–Lagrange path.',
    ],
    'mathematical-methods' => [
        'axiom_title' => 'Fourier Spectral Synthesis & Convergence',
        'latex' => 'f_N(x) = \\sum_{n=1}^{N} \\frac{4}{\\pi(2n-1)}\\sin\\big((2n-1)x\\big)',
        'param_label' => 'Harmonic Partial Sum',
        'param_symbol' => 'N modes',
        'min' => '1',
        'max' => '15',
        'step' => '1',
        'default' => '5',
        'prompt' => 'Add orthogonal odd-harmonic sine eigenfunctions to observe Hilbert-space L² convergence and the Gibbs overshoot near discontinuities.',
    ],
    'philosophy-of-physics' => [
        'axiom_title' => 'Bell–CHSH Nonlocality vs. Local Realism',
        'latex' => '|S(\\theta)| = |3\\cos(2\\theta) - \\cos(6\\theta)| \\le 2\\sqrt{2}',
        'param_label' => 'Detector Angle Offset',
        'param_symbol' => 'θ (°)',
        'min' => '0',
        'max' => '90',
        'step' => '0.5',
        'default' => '22.5',
        'prompt' => 'Sweep analyzer angle θ to breach Bell\'s classical local-hidden-variable ceiling (|S| = 2) up to the quantum Tsirelson bound (2√2 ≈ 2.828).',
    ],
];

$playCfg = $playableConfigs[$slug] ?? $playableConfigs['classical-mechanics'];
$flagshipExplainUrl = '/physics/equation-explainer?latex=' . rawurlencode($playCfg['latex']) . '&domain=' . rawurlencode($slug);

$totalPillars = !empty($pillars) && is_array($pillars) ? count($pillars) : 0;

$resolveTrackTier = static function (int $pIdx, int $count): array {
    if ($count <= 1 || $pIdx < (int)ceil($count / 3)) {
        return ['label' => 'Foundational', 'key' => 'foundational'];
    }
    if ($pIdx < (int)ceil(($count * 2) / 3)) {
        return ['label' => 'Core Theory', 'key' => 'analytical'];
    }
    return ['label' => 'Frontier', 'key' => 'frontier'];
};

$cleanPillars = [];
$totalConcepts = 0;

if (!empty($pillars) && is_array($pillars)) {
    foreach ($pillars as $pIdx => $p) {
        $tierInfo = $resolveTrackTier((int)$pIdx, $totalPillars);
        $cleanPillarTitle = preg_replace('/^\d+\.\s*/', '', (string)($p['title'] ?? ''));
        $items = [];

        if (!empty($p['slugs']) && is_array($p['slugs'])) {
            foreach ($p['slugs'] as $s) {
                $sub = $subtopics_map[$s] ?? null;
                if (!$sub) continue;
                $totalConcepts++;
                $code = ($pIdx + 1) . '.' . (count($items) + 1);

                $explainHref = '';
                if (!empty($sub['hero_math'])) {
                    if (!empty($sub['hero_formula_id'])) {
                        $explainHref = '/physics/equation-explainer?id=' . rawurlencode((string)$sub['hero_formula_id']) . '&subtopic=' . rawurlencode((string)$s) . '&domain=' . rawurlencode($slug);
                    } elseif (!empty($sub['hero_tex'])) {
                        $explainHref = '/physics/equation-explainer?latex=' . rawurlencode((string)$sub['hero_tex']) . '&subtopic=' . rawurlencode((string)$s) . '&domain=' . rawurlencode($slug);
                    }
                }

                $items[] = [
                    'slug' => $s,
                    'code' => $code,
                    'title' => str_replace('\\\\', '\\', (string)$sub['title']),
                    'hero_math' => (string)($sub['hero_math'] ?? ''),
                    'explain_href' => $explainHref,
                    'snippet' => (string)($sub['snippet'] ?? ''),
                    'snippet_svg' => (string)($sub['snippet_svg'] ?? ''),
                ];
            }
        }

        if (!empty($items)) {
            $cleanPillars[] = [
                'idx' => (int)$pIdx,
                'num' => sprintf('%02d', $pIdx + 1),
                'anchor' => 'chapter-' . sprintf('%02d', $pIdx + 1),
                'title' => $cleanPillarTitle,
                'narrative' => (string)($p['narrative'] ?? ''),
                'tier_label' => $tierInfo['label'],
                'tier_key' => $tierInfo['key'],
                'items' => $items,
            ];
        }
    }
}

$totalFormulas = !empty($formulas) && is_array($formulas) ? count($formulas) : 0;
$labUrl = !empty($featuredLab['url']) ? (string)$featuredLab['url'] : '/physics/simulations';
$labLabel = !empty($featuredLab['action_label']) ? (string)$featuredLab['action_label'] : 'Full Simulation Lab';
$labToolName = !empty($featuredLab['tool_name']) ? (string)$featuredLab['tool_name'] : 'Interactive Lab';
?>

<article class="topic-content playable-syllabus-view" style="--accent-color: var(--accent-<?= htmlspecialchars($theme) ?>);" data-domain-slug="<?= htmlspecialchars($slug) ?>">

    <!-- 1. EDITORIAL HEADER + FULL-WIDTH LEAD PROSE -->
    <header class="ps-header">
        <div class="ps-title-bar">
            <div class="ps-title-group">
                <div class="ps-eyebrow">
                    <?php if ($domainIconSvg): ?>
                        <span class="ps-emblem" aria-hidden="true"><?= $domainIconSvg ?></span>
                    <?php endif; ?>
                    <span><?= count($cleanPillars) ?> CHAPTERS &middot; <?= $totalConcepts ?> TREATISES</span>
                </div>
                <h1 class="ps-title">
                    <a href="/physics/subtopic/<?= htmlspecialchars($slug) ?>-overview" class="ps-title-link" title="Read the <?= htmlspecialchars($title ?? 'Physics Hub') ?> Overview Treatise">
                        <?= htmlspecialchars($title ?? 'Physics Hub') ?>
                    </a>
                </h1>
            </div>

            <div class="ps-header-links">
                <a href="/physics/subtopic/<?= htmlspecialchars($slug) ?>-overview" class="ps-pill-cta">
                    <span>Overview Treatise</span>
                    <span aria-hidden="true">&rarr;</span>
                </a>
                <a href="<?= htmlspecialchars($labUrl) ?>" class="ps-text-link" title="<?= htmlspecialchars($labToolName) ?>">
                    <span><?= htmlspecialchars($labLabel) ?></span>
                    <span aria-hidden="true">&nearr;</span>
                </a>
                <a href="/physics/universe-graph" class="ps-muted-link">Lineage Graph</a>
            </div>
        </div>

        <p id="topic-beginning-abstract" class="ps-lead-prose">
            <?= $intro ?? 'Comprehensive theoretical manifold and derivation structure of the discipline.' ?>
        </p>
    </header>

    <!-- 2. PLAYABLE AXIOM MICRO-SANDBOX (CIECHANOWSKI / BRILLIANT DIRECT-MANIPULATION HOOK) -->
    <section class="ps-playable-stage" aria-label="Interactive Governing Principle">
        <div class="ps-playable-visual">
            <canvas id="playable-axiom-canvas"
                    class="playable-axiom-canvas"
                    data-domain="<?= htmlspecialchars($slug) ?>"
                    width="760"
                    height="250"></canvas>
        </div>

        <div class="ps-playable-controls">
            <div class="ps-axiom-header">
                <span class="ps-axiom-kicker">INTERACTIVE AXIOM &middot; <?= htmlspecialchars(strtoupper($playCfg['axiom_title'])) ?></span>
                <a href="<?= htmlspecialchars($flagshipExplainUrl) ?>" class="ps-dissect-link">Inspect Equation &rarr;</a>
            </div>

            <div class="ps-axiom-equation">
                \( <?= $playCfg['latex'] ?> \)
            </div>

            <p class="ps-axiom-prompt"><?= htmlspecialchars($playCfg['prompt']) ?></p>

            <div class="ps-slider-block">
                <div class="ps-slider-labels">
                    <label for="playable-axiom-slider" class="ps-slider-name">
                        <?= htmlspecialchars($playCfg['param_label']) ?> (<span><?= htmlspecialchars($playCfg['param_symbol']) ?></span>)
                    </label>
                    <output id="playable-param-readout" for="playable-axiom-slider" class="ps-slider-val"><?= htmlspecialchars($playCfg['default']) ?></output>
                </div>
                <input type="range"
                       id="playable-axiom-slider"
                       class="ps-range-input"
                       min="<?= htmlspecialchars($playCfg['min']) ?>"
                       max="<?= htmlspecialchars($playCfg['max']) ?>"
                       step="<?= htmlspecialchars($playCfg['step']) ?>"
                       value="<?= htmlspecialchars($playCfg['default']) ?>" />
            </div>

            <div id="playable-telemetry-strip" class="ps-telemetry-strip" aria-live="polite"></div>
        </div>
    </section>

    <!-- 3. STICKY CHAPTER JUMP RAIL & INSTANT FILTER -->
    <nav class="ps-syllabus-nav" aria-label="Chapter Index and Filter">
        <div class="ps-chapter-jumps">
            <span class="ps-jumps-label">CHAPTERS</span>
            <?php foreach ($cleanPillars as $cp): ?>
                <a href="#<?= htmlspecialchars($cp['anchor']) ?>" class="ps-jump-link" title="<?= htmlspecialchars($cp['title']) ?>">
                    <span class="ps-jump-num"><?= $cp['num'] ?></span>
                    <span class="ps-jump-name"><?= htmlspecialchars($cp['title']) ?></span>
                </a>
            <?php endforeach; ?>
        </div>

        <div class="ps-filter-box">
            <svg class="ps-filter-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="directory-filter-input" placeholder="Filter <?= $totalConcepts ?> treatises..." autocomplete="off" aria-label="Filter treatises" />
            <span id="directory-match-counter" class="ps-match-counter"></span>
        </div>
    </nav>

    <!-- 4. STRIPE PRESS / MIT PRESS OPEN EDITORIAL SYLLABUS (ZERO NESTED CARDS) -->
    <section class="ps-syllabus-stream" id="ps-syllabus-stream">
        <?php foreach ($cleanPillars as $cp): ?>
            <div class="ps-chapter-section" id="<?= htmlspecialchars($cp['anchor']) ?>" data-pillar-idx="<?= $cp['idx'] ?>">

                <!-- Left Sticky Chapter Margin -->
                <div class="ps-chapter-margin">
                    <div class="ps-chapter-num-row">
                        <span class="ps-chapter-num"><?= $cp['num'] ?></span>
                        <span class="ps-tier-label ps-tier-<?= $cp['tier_key'] ?>"><?= $cp['tier_label'] ?></span>
                    </div>
                    <h2 class="ps-chapter-title"><?= htmlspecialchars($cp['title']) ?></h2>
                    <?php if ($cp['narrative'] !== ''): ?>
                        <p class="ps-chapter-narrative"><?= htmlspecialchars($cp['narrative']) ?></p>
                    <?php endif; ?>
                </div>

                <!-- Right Open Treatise Stream with Inline Equations -->
                <div class="ps-treatise-list">
                    <?php foreach ($cp['items'] as $item): ?>
                        <div class="ps-treatise-row directory-card topic-subtopic-row"
                             data-subtopic-slug="<?= htmlspecialchars($item['slug']) ?>"
                             data-title="<?= htmlspecialchars(strtolower(strip_tags($item['title']) . ' ' . $cp['title'] . ' ' . strip_tags($item['snippet']))) ?>"
                             data-level="<?= htmlspecialchars($cp['tier_key']) ?>">

                            <div class="ps-treatise-main">
                                <a href="/physics/subtopic/<?= htmlspecialchars($item['slug']) ?>" class="ps-treatise-link">
                                    <span class="ps-treatise-code"><?= htmlspecialchars($item['code']) ?></span>
                                    <span class="ps-treatise-copy">
                                        <span class="ps-treatise-title"><?= $item['title'] ?></span>
                                        <span class="ps-treatise-snippet subtopic-card-abstract">
                                            <?= !empty($item['snippet_svg']) ? $item['snippet_svg'] : htmlspecialchars($item['snippet']) ?>
                                        </span>
                                    </span>
                                </a>
                            </div>

                            <?php if ($item['hero_math'] !== ''): ?>
                                <div class="ps-treatise-math-col">
                                    <?php if ($item['explain_href'] !== ''): ?>
                                        <a href="<?= htmlspecialchars($item['explain_href']) ?>"
                                           class="ps-inline-math-link"
                                           title="Dissect governing equation in Equation Explainer">
                                            <?= $item['hero_math'] ?>
                                        </a>
                                    <?php else: ?>
                                        <div class="ps-inline-math-static"><?= $item['hero_math'] ?></div>
                                    <?php endif; ?>
                                </div>
                            <?php endif; ?>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>
        <?php endforeach; ?>
    </section>

    <!-- 5. OPEN EDITORIAL CROSS-DISCIPLINE BRIDGES -->
    <?php if (!empty($bridges)): ?>
        <section class="ps-bridges-section">
            <div class="ps-section-kicker">HOW IT CONNECTS &middot; NEIGHBORING DISCIPLINES</div>
            <div class="ps-bridges-grid">
                <?php foreach ($bridges as $b): ?>
                    <a href="<?= !empty($b['slug']) ? '/physics/topic/' . htmlspecialchars($b['slug']) : '#' ?>"
                       class="ps-bridge-item">
                        <div class="ps-bridge-head">
                            <span><?= htmlspecialchars($b['title']) ?></span>
                            <span class="ps-bridge-arrow" aria-hidden="true">&rarr;</span>
                        </div>
                        <?php if (!empty($b['description'])): ?>
                            <p class="ps-bridge-desc"><?= htmlspecialchars($b['description']) ?></p>
                        <?php endif; ?>
                    </a>
                <?php endforeach; ?>
            </div>
        </section>
    <?php endif; ?>

    <!-- 6. MINIMAL OPEN IDENTITIES ACCORDION -->
    <?php if ($totalFormulas > 0): ?>
        <details class="ps-identities-accordion" id="topic-equations-drawer">
            <summary class="ps-accordion-summary">
                <span class="ps-section-kicker" style="margin: 0;">KEY THEORETICAL IDENTITIES (<?= $totalFormulas ?>)</span>
                <span class="ps-accordion-cta">Expand Equations &amp; Breakdowns +</span>
            </summary>
            <div id="topic-equations-section" class="ps-accordion-body">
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

    <script id="topic-var-map" type="application/json">
    <?= json_encode($topicVariableMap ?? [], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE) ?>
    </script>

    <footer class="ps-topic-footer">
        <a href="/physics" class="ps-back-link">&larr; All Physics Disciplines</a>
    </footer>
</article>

<script src="/js/topic_constellation.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/topic_constellation.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
