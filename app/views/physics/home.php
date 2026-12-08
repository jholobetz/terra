<?php
/**
 * Physics Lab Homepage — Powers of Ten Scale Continuum & Open Editorial Atlas
 * Replaces the particle constellation and 3D spinning cube ring with:
 * 1. A 60fps tactile Logarithmic Scale Continuum (10^-35 m Planck to 10^26 m Hubble Horizon).
 * 2. A borderless, 100%-legible 12-Discipline Editorial Ledger with inline governing equations.
 * 3. An open showcase of real-time WebGL2/RK4 simulations and SymPy CAS workbenches.
 */

require_once __DIR__ . '/_topic_icons.php';

$disciplineCatalog = [
    'classical-mechanics' => [
        'badge' => 'CLASSICAL',
        'theme' => 'var(--accent-classical)',
        'scale_label' => '10⁻⁴ – 10⁸ m',
        'characteristic_exp' => '1.0',
        'regimes' => '3',
        'equation' => '\\frac{d}{dt}\\left(\\frac{\\partial L}{\\partial \\dot{q}_i}\\right) - \\frac{\\partial L}{\\partial q_i} = 0',
    ],
    'electromagnetism' => [
        'badge' => 'FIELDS',
        'theme' => 'var(--accent-electromagnetism)',
        'scale_label' => '10⁻¹² – 10⁹ m',
        'characteristic_exp' => '-1.0',
        'regimes' => '2,3',
        'equation' => '\\nabla \\times \\mathbf{B} = \\mu_0 \\mathbf{J} + \\frac{1}{c^2}\\frac{\\partial \\mathbf{E}}{\\partial t}',
    ],
    'fluids-nonlinear' => [
        'badge' => 'CONTINUUM',
        'theme' => 'var(--accent-fluids)',
        'scale_label' => '10⁻⁵ – 10⁷ m',
        'characteristic_exp' => '0.0',
        'regimes' => '3',
        'equation' => '\\rho \\frac{D\\mathbf{u}}{Dt} = -\\nabla p + \\mu \\nabla^2 \\mathbf{u}',
    ],
    'thermodynamics-statistical-mechanics' => [
        'badge' => 'STATISTICAL',
        'theme' => 'var(--accent-thermodynamics)',
        'scale_label' => '10⁻¹⁰ – 10⁴ m',
        'characteristic_exp' => '-3.0',
        'regimes' => '2,3',
        'equation' => 'S = k_B \\ln \\Omega, \\quad dF = -S\\,dT - P\\,dV',
    ],
    'quantum-physics' => [
        'badge' => 'QUANTUM',
        'theme' => 'var(--accent-quantum)',
        'scale_label' => '10⁻¹⁵ – 10⁻⁷ m',
        'characteristic_exp' => '-10.0',
        'regimes' => '1,2',
        'equation' => 'i\\hbar \\frac{\\partial}{\\partial t}\\Psi = \\hat{H}\\Psi',
    ],
    'condensed-matter' => [
        'badge' => 'MATTER',
        'theme' => 'var(--accent-condensed)',
        'scale_label' => '10⁻¹⁰ – 10⁻³ m',
        'characteristic_exp' => '-8.5',
        'regimes' => '2',
        'equation' => '\\psi_{n\\mathbf{k}}(\\mathbf{r}) = e^{i\\mathbf{k}\\cdot\\mathbf{r}} u_{n\\mathbf{k}}(\\mathbf{r})',
    ],
    'standard-model' => [
        'badge' => 'GAUGE & QFT',
        'theme' => 'var(--accent-standard-model)',
        'scale_label' => '10⁻¹⁹ – 10⁻¹⁴ m',
        'characteristic_exp' => '-15.0',
        'regimes' => '1',
        'equation' => '\\mathcal{L}_{\\text{SM}} = -\\frac{1}{4}F_{\\mu\\nu}^a F^{a\\mu\\nu} + i\\bar{\\psi}\\gamma^\\mu D_\\mu \\psi',
    ],
    'theoretical-physics' => [
        'badge' => 'ACTION & DUALITY',
        'theme' => 'var(--accent-theoretical)',
        'scale_label' => '10⁻³⁵ – 10⁻¹⁸ m',
        'characteristic_exp' => '-33.0',
        'regimes' => '0,1',
        'equation' => 'Z = \\int \\mathcal{D}\\phi \\, e^{\\frac{i}{\\hbar} S[\\phi]}',
    ],
    'relativity' => [
        'badge' => 'SPACETIME',
        'theme' => 'var(--accent-relativity)',
        'scale_label' => '10⁴ – 10²⁴ m',
        'characteristic_exp' => '10.0',
        'regimes' => '4',
        'equation' => 'G_{\\mu\\nu} + \\Lambda g_{\\mu\\nu} = \\frac{8\\pi G}{c^4} T_{\\mu\\nu}',
    ],
    'astrophysics' => [
        'badge' => 'COSMOS',
        'theme' => 'var(--accent-astrophysics)',
        'scale_label' => '10⁹ – 10²⁶ m',
        'characteristic_exp' => '23.0',
        'regimes' => '4',
        'equation' => 'H^2 = \\frac{8\\pi G}{3}\\rho - \\frac{k c^2}{a^2} + \\frac{\\Lambda c^2}{3}',
    ],
    'mathematical-methods' => [
        'badge' => 'FORMALISM',
        'theme' => 'var(--accent-math-methods)',
        'scale_label' => 'All Scales',
        'characteristic_exp' => '-25.0',
        'regimes' => '0,2,3,4',
        'equation' => '\\hat{f}(\\xi) = \\int_{-\\infty}^{\\infty} f(x)\\, e^{-2\\pi i x \\xi}\\,dx',
    ],
    'philosophy-of-physics' => [
        'badge' => 'FOUNDATIONS',
        'theme' => 'var(--accent-philosophy)',
        'scale_label' => 'Epistemic & Bell',
        'characteristic_exp' => '-35.0',
        'regimes' => '0,2,4',
        'equation' => '\\langle \\hat{A} \\rangle = \\operatorname{Tr}(\\hat{\\rho}\\hat{A}), \\quad |S_{\\text{CHSH}}| \\le 2\\sqrt{2}',
    ],
];

$topicsBySlug = [];
foreach ($topics as $t) {
    $s = (string)($t['slug'] ?? '');
    if ($s !== '') {
        $topicsBySlug[$s] = $t;
    }
}

$strataDefinitions = [
    [
        'num' => '01',
        'tier' => 'Macroscopic & Continuum',
        'title' => 'Classical, Field & Thermal Dynamics',
        'narrative' => 'Variational mechanics, covariant electrodynamics, Navier–Stokes nonlinear flows, and ensemble thermodynamics across macroscopic and continuum scales.',
        'slugs' => ['classical-mechanics', 'electromagnetism', 'fluids-nonlinear', 'thermodynamics-statistical-mechanics'],
    ],
    [
        'num' => '02',
        'tier' => 'Microscopic & Gauge',
        'title' => 'Quantum, Subatomic & Condensed Matter',
        'narrative' => 'Hilbert-space wave mechanics, crystalline Bloch bands, non-Abelian Yang–Mills gauge fields, and stationary-phase path integrals down to the Planck scale.',
        'slugs' => ['quantum-physics', 'condensed-matter', 'standard-model', 'theoretical-physics'],
    ],
    [
        'num' => '03',
        'tier' => 'Covariant & Structural',
        'title' => 'Spacetime, Cosmology & Formal Foundations',
        'narrative' => 'Pseudo-Riemannian curvature, relativistic astrophysics and cosmic expansion, spectral operator calculus, and the foundational measurement theorems.',
        'slugs' => ['relativity', 'astrophysics', 'mathematical-methods', 'philosophy-of-physics'],
    ],
];

// Ensure any additional topics in DB/shards not listed above still appear cleanly
$assignedSlugs = [];
foreach ($strataDefinitions as $sd) {
    foreach ($sd['slugs'] as $s) {
        $assignedSlugs[$s] = true;
    }
}
foreach (array_keys($topicsBySlug) as $s) {
    if (!isset($assignedSlugs[$s])) {
        $strataDefinitions[2]['slugs'][] = $s;
    }
}

$totalTopicsCount = count($topicsBySlug) ?: 12;
$formattedSubtopics = number_format((int)($total_subtopics ?? 1704));
$formattedFormulas = number_format((int)($total_formulas ?? 15614));
?>

<div class="home-atlas-view">

    <!-- 1. EDITORIAL MASTHEAD & COLOPHON -->
    <header class="ha-masthead">
        <div class="ha-title-bar">
            <div class="ha-title-group">
                <div class="ha-eyebrow">
                    <span><?= $totalTopicsCount ?> DISCIPLINES &middot; <?= $formattedSubtopics ?> TREATISES &middot; <?= $formattedFormulas ?> LINKED IDENTITIES</span>
                </div>
                <h1 class="ha-title"><?= htmlspecialchars($title) ?></h1>
            </div>

            <div class="ha-header-actions">
                <button type="button" class="ha-pill-cta" id="home-open-search-btn" aria-label="Search equations, treatises, and constants">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                    <span>Search Manifold</span>
                    <kbd class="ha-kbd">⌘K</kbd>
                </button>
                <a href="/physics/universe-graph" class="ha-text-link">
                    <span>Derivation Graph</span>
                    <span aria-hidden="true">&nearr;</span>
                </a>
                <a href="/physics/random" class="ha-muted-link">Random Treatise</a>
            </div>
        </div>

        <p class="ha-thesis">
            From Planck-scale action quanta to cosmic horizon expansion, physical law forms a single continuous mathematical manifold connected by symmetries, dimensional invariants, and asymptotic correspondence limits.
        </p>
        <?php if (!empty($subtitle)): ?>
            <p class="ha-colophon"><?= htmlspecialchars($subtitle) ?></p>
        <?php endif; ?>
    </header>

    <!-- 2. POWERS OF TEN: INTERACTIVE SCALE & REGIME CONTINUUM (10^-35 m -> 10^26 m) -->
    <section class="ha-continuum-stage" aria-label="Powers of Ten Physical Scale Continuum">
        <div class="ha-continuum-visual">
            <canvas id="scale-continuum-canvas"
                    class="ha-continuum-canvas"
                    width="780"
                    height="278"></canvas>
        </div>

        <div class="ha-continuum-controls">
            <div class="ha-regime-header">
                <span class="ha-regime-kicker" id="continuum-regime-kicker">POWERS OF TEN &middot; MACROSCOPIC CONTINUUM</span>
                <a href="/physics/topic/fluids-nonlinear" class="ha-regime-link" id="continuum-regime-link">Explore Continuum Hub &rarr;</a>
            </div>

            <!-- 5 Pre-Typeset Regime Equations for 0ms Flicker-Free Switching -->
            <div class="ha-regime-equations" aria-live="off">
                <div class="ha-regime-eq-slot" data-regime="0">
                    \( Z = \int \mathcal{D}\phi \, \exp\!\left(\frac{i}{\hbar}\int d^4x \sqrt{-g}\,\mathcal{L}\right) \)
                </div>
                <div class="ha-regime-eq-slot" data-regime="1">
                    \( \mathcal{L}_{\text{YM}} = -\frac{1}{4}F_{\mu\nu}^a F^{a\mu\nu} + i\bar{\psi}\gamma^\mu D_\mu \psi \)
                </div>
                <div class="ha-regime-eq-slot" data-regime="2">
                    \( i\hbar\frac{\partial \Psi}{\partial t} = \left(-\frac{\hbar^2}{2m}\nabla^2 + V(\mathbf{r})\right)\Psi \)
                </div>
                <div class="ha-regime-eq-slot is-active" data-regime="3">
                    \( \rho\frac{D\mathbf{u}}{Dt} = -\nabla p + \mu\nabla^2\mathbf{u}, \quad \nabla \times \mathbf{B} = \mu_0\mathbf{J} + \frac{1}{c^2}\frac{\partial \mathbf{E}}{\partial t} \)
                </div>
                <div class="ha-regime-eq-slot" data-regime="4">
                    \( G_{\mu\nu} + \Lambda g_{\mu\nu} = \frac{8\pi G}{c^4}T_{\mu\nu}, \quad ds^2 = -c^2 dt^2 + a^2(t)\,d\mathbf{x}^2 \)
                </div>
            </div>

            <p class="ha-regime-prompt" id="continuum-regime-prompt">
                Scrub across 61 orders of spatial magnitude (or drag directly across the viewport) to watch physical law transition from quantum path integrals and gauge confinement to continuum vortices and relativistic lensing.
            </p>

            <div class="ha-slider-block">
                <div class="ha-slider-labels">
                    <label for="scale-continuum-slider" class="ha-slider-name">
                        Spatial Length Scale (<span>log₁₀ L / m</span>)
                    </label>
                    <output id="continuum-scale-readout" for="scale-continuum-slider" class="ha-slider-val">10⁰·⁰ m</output>
                </div>
                <input type="range"
                       id="scale-continuum-slider"
                       class="ha-range-input"
                       min="-35"
                       max="26"
                       step="0.1"
                       value="0.0" />
                <div class="ha-scale-stops" role="group" aria-label="Scale Landmarks">
                    <button type="button" class="ha-scale-stop" data-exp="-35">10⁻³⁵ Planck</button>
                    <button type="button" class="ha-scale-stop" data-exp="-15">10⁻¹⁵ Proton</button>
                    <button type="button" class="ha-scale-stop" data-exp="-10">10⁻¹⁰ Atom</button>
                    <button type="button" class="ha-scale-stop is-active" data-exp="0">10⁰ Human</button>
                    <button type="button" class="ha-scale-stop" data-exp="9">10⁹ Stellar</button>
                    <button type="button" class="ha-scale-stop" data-exp="26">10²⁶ Horizon</button>
                </div>
            </div>

            <div id="continuum-telemetry-strip" class="ha-telemetry-strip" aria-live="polite"></div>
        </div>
    </section>

    <!-- 3. OPEN EDITORIAL DISCIPLINE ATLAS (ALL 12 PILLAR HUBS SCANNABLE AT ONCE) -->
    <section class="ha-atlas-section" id="discipline-atlas" aria-label="12 Encyclopedia Pillar Disciplines">
        <?php foreach ($strataDefinitions as $stratum): ?>
            <div class="ha-stratum-row">
                <div class="ha-stratum-margin">
                    <div class="ha-stratum-num-row">
                        <span class="ha-stratum-num"><?= htmlspecialchars($stratum['num']) ?></span>
                        <span class="ha-stratum-tier"><?= htmlspecialchars($stratum['tier']) ?></span>
                    </div>
                    <h2 class="ha-stratum-title"><?= htmlspecialchars($stratum['title']) ?></h2>
                    <p class="ha-stratum-narrative"><?= htmlspecialchars($stratum['narrative']) ?></p>
                </div>

                <div class="ha-discipline-ledger">
                    <?php foreach ($stratum['slugs'] as $slug):
                        $topic = $topicsBySlug[$slug] ?? null;
                        if (!$topic) continue;
                        $meta = get_topic_icon_and_class($slug);
                        $cfg = $disciplineCatalog[$slug] ?? [
                            'badge' => 'DISCIPLINE',
                            'theme' => 'var(--accent-default)',
                            'scale_label' => 'Multi-Scale',
                            'characteristic_exp' => '0.0',
                            'regimes' => '3',
                            'equation' => '',
                        ];
                        $chapterCnt = (int)($topic['chapter_count'] ?? 0);
                        $roadmapCnt = (int)($topic['roadmap_count'] ?? 0);
                        $flagshipFid = (string)($topic['flagship_formula_id'] ?? '');
                        $eqHref = $flagshipFid !== ''
                            ? '/physics/equation-explainer?id=' . rawurlencode($flagshipFid) . '&domain=' . rawurlencode($slug)
                            : '/physics/topic/' . rawurlencode($slug);
                    ?>
                        <div class="ha-discipline-row"
                             style="--disc-accent: <?= htmlspecialchars($cfg['theme']) ?>;"
                             data-slug="<?= htmlspecialchars($slug) ?>"
                             data-regimes="<?= htmlspecialchars($cfg['regimes']) ?>"
                             data-exp="<?= htmlspecialchars($cfg['characteristic_exp']) ?>">

                            <a href="/physics/topic/<?= htmlspecialchars($slug) ?>" class="ha-discipline-main">
                                <div class="ha-discipline-head">
                                    <span class="ha-discipline-icon" aria-hidden="true"><?= $meta['svg'] ?? '' ?></span>
                                    <h3 class="ha-discipline-title"><?= htmlspecialchars((string)$topic['title']) ?></h3>
                                    <span class="ha-discipline-badge"><?= htmlspecialchars($cfg['badge']) ?></span>
                                    <?php if ($chapterCnt > 0 && $roadmapCnt > 0): ?>
                                        <span class="ha-discipline-counts"><?= $chapterCnt ?> ch &middot; <?= $roadmapCnt ?> treatises</span>
                                    <?php endif; ?>
                                </div>
                                <?php if (!empty($topic['description'])): ?>
                                    <p class="ha-discipline-desc"><?= htmlspecialchars((string)$topic['description']) ?></p>
                                <?php endif; ?>
                            </a>

                            <div class="ha-discipline-aside">
                                <button type="button"
                                        class="ha-scale-chip"
                                        data-jump-exp="<?= htmlspecialchars($cfg['characteristic_exp']) ?>"
                                        title="Tune Scale Continuum to <?= htmlspecialchars((string)$topic['title']) ?>">
                                    <?= htmlspecialchars($cfg['scale_label']) ?>
                                </button>
                                <?php if (!empty($cfg['equation'])): ?>
                                    <a href="<?= htmlspecialchars($eqHref) ?>"
                                       class="ha-discipline-eq"
                                       title="Inspect flagship identity in Equation Explainer">
                                        \( <?= $cfg['equation'] ?> \)
                                    </a>
                                <?php endif; ?>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>
        <?php endforeach; ?>
    </section>

    <!-- 4. THE LIVING LAB: SIMULATIONS & SYMBOLIC CAS WORKBENCHES -->
    <section class="ha-living-lab" aria-label="Interactive Simulations and Symbolic Workbenches">
        <div class="ha-stratum-row ha-lab-row">
            <div class="ha-stratum-margin">
                <div class="ha-stratum-num-row">
                    <span class="ha-stratum-num">04</span>
                    <span class="ha-stratum-tier">Computational Lab</span>
                </div>
                <h2 class="ha-stratum-title">Real-Time Solvers &amp; CAS Workbenches</h2>
                <p class="ha-stratum-narrative">Perturb parameters at 60 frames per second across GPU raytracers, RK4 phase-space integrators, and SymPy symbolic provers.</p>
                <div class="ha-lab-all-links">
                    <a href="/physics/simulations" class="ha-text-link">All Simulations &rarr;</a>
                    <a href="/physics/lab-tools" class="ha-text-link">Lab Cockpit &rarr;</a>
                </div>
            </div>

            <div class="ha-lab-grid">
                <a href="/physics/simulations/relativistic-black-hole" class="ha-lab-item">
                    <span class="ha-lab-kicker">WEBGL2 GPU RAYTRACER</span>
                    <strong class="ha-lab-name">Relativistic Kerr Black Hole &rarr;</strong>
                    <span class="ha-lab-desc">Null-geodesic raymarching in Boyer–Lindquist coordinates (a &le; 0.998), Doppler beaming (g⁴), and Einstein-ring lensing.</span>
                </a>

                <a href="/physics/equation-explainer" class="ha-lab-item">
                    <span class="ha-lab-kicker">AST &amp; LINEAGE DISSECTOR</span>
                    <strong class="ha-lab-name">Equation Explainer Suite &rarr;</strong>
                    <span class="ha-lab-desc">Deconstruct any of <?= $formattedFormulas ?> canonical equations into dimensional signatures, parent axioms, and multi-step proofs.</span>
                </a>

                <a href="/physics/legendre-transformer" class="ha-lab-item">
                    <span class="ha-lab-kicker">SYMPY CAS WORKBENCH</span>
                    <strong class="ha-lab-name">Analytical Mechanics Legendre &rarr;</strong>
                    <span class="ha-lab-desc">Symbolic velocity inversion q̇ᵢ(q, p), Hessian regularity Wᵢⱼ, constraint detection, and live L &harr; H duality across 10 presets.</span>
                </a>

                <a href="/physics/simulations/pendulum" class="ha-lab-item">
                    <span class="ha-lab-kicker">RK4 PHASE PORTRAIT</span>
                    <strong class="ha-lab-name">Chaotic Driven Pendulum &rarr;</strong>
                    <span class="ha-lab-desc">Fourth-order Runge–Kutta solver with live stroboscopic Poincaré sections and period-doubling bifurcation cascades.</span>
                </a>

                <a href="/physics/correspondence-workspace" class="ha-lab-item">
                    <span class="ha-lab-kicker">ASYMPTOTIC BOUNDARIES</span>
                    <strong class="ha-lab-name">Correspondence Workspace &rarr;</strong>
                    <span class="ha-lab-desc">Verify how relativistic and quantum laws continuously reduce to classical mechanics under v/c &rarr; 0 and ħ &rarr; 0 limits.</span>
                </a>

                <a href="/physics/noethers-vault" class="ha-lab-item">
                    <span class="ha-lab-kicker">CONTINUOUS INVARIANCE</span>
                    <strong class="ha-lab-name">Noether's Symmetry Vault &rarr;</strong>
                    <span class="ha-lab-desc">Trace conservation of energy, momentum, angular momentum, and U(1) gauge charge directly to continuous action symmetries.</span>
                </a>
            </div>
        </div>
    </section>

</div>

<script src="/js/home_scale_continuum.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/home_scale_continuum.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
