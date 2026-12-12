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

    <!-- 1. EDITORIAL MASTHEAD -->
    <header class="ha-masthead">
        <div class="ha-title-bar">
            <h1 class="ha-title"><?= htmlspecialchars($title) ?></h1>
        </div>
    </header>

    <!-- 2. POWERS OF TEN: 100% FULL-WIDTH NESTED SPATIAL ZOOM & HORIZONTAL CONTROL DECK -->
    <section class="ha-continuum-stage" aria-label="Powers of Ten Physical Scale Continuum">
        <div class="ha-continuum-visual">
            <canvas id="scale-continuum-canvas"
                    class="ha-continuum-canvas"
                    width="1312"
                    height="310"></canvas>
        </div>

        <div class="ha-continuum-controls">
            <div class="ha-slider-block">
                <div class="ha-slider-labels">
                    <div class="ha-slider-left-meta">
                        <span class="ha-regime-kicker" id="continuum-regime-kicker">POWERS OF TEN &middot; MACROSCOPIC CONTINUUM</span>
                        <span class="ha-meta-sep" aria-hidden="true">&mdash;</span>
                        <label for="scale-continuum-slider" class="ha-slider-name" id="continuum-landmark-label">
                            Human &amp; Laboratory Continuum (1 m)
                        </label>
                    </div>
                    <div class="ha-slider-right-meta">
                        <span class="ha-energy-readout" id="continuum-energy-readout">ħc / L ~ 0.20 μeV</span>
                        <output id="continuum-scale-readout" for="scale-continuum-slider" class="ha-slider-val">10⁰·⁰ m</output>
                    </div>
                </div>

                <input type="range"
                       id="scale-continuum-slider"
                       class="ha-range-input"
                       min="-35"
                       max="26"
                       step="0.1"
                       value="0.0" />

                <div class="ha-scale-stops" role="group" aria-label="Scale Landmarks">
                    <button type="button" class="ha-scale-stop" style="--stop-pct: 0%;" data-exp="-35">10⁻³⁵ Planck</button>
                    <button type="button" class="ha-scale-stop" style="--stop-pct: 21.31%;" data-exp="-22">10⁻²² Weak</button>
                    <button type="button" class="ha-scale-stop" style="--stop-pct: 32.79%;" data-exp="-15">10⁻¹⁵ Proton</button>
                    <button type="button" class="ha-scale-stop" style="--stop-pct: 40.98%;" data-exp="-10">10⁻¹⁰ Atom</button>
                    <button type="button" class="ha-scale-stop" style="--stop-pct: 49.18%;" data-exp="-5">10⁻⁵ Wave</button>
                    <button type="button" class="ha-scale-stop is-active" style="--stop-pct: 57.38%;" data-exp="0">10⁰ Human</button>
                    <button type="button" class="ha-scale-stop" style="--stop-pct: 72.13%;" data-exp="9">10⁹ Stellar</button>
                    <button type="button" class="ha-scale-stop" style="--stop-pct: 91.48%;" data-exp="20.8">10²¹ Galaxy</button>
                    <button type="button" class="ha-scale-stop" style="--stop-pct: 100%;" data-exp="26">10²⁶ Horizon</button>
                </div>
            </div>

            <div class="ha-regime-bar">
                <p class="ha-regime-prompt" id="continuum-regime-prompt">
                    Discrete quantum phases average into Navier–Stokes vortex wakes, Maxwell electromagnetic waves, and Hamiltonian trajectories.
                </p>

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

                <a href="/physics/topic/fluids-nonlinear" class="ha-regime-link" id="continuum-regime-link">Explore Continuum Hub &rarr;</a>
            </div>
        </div>
    </section>

    <!-- 3. INDEPENDENT STACKABLE ACCORDIONS FOR SECTIONS 01–03 (12 MAIN TOPICS) -->
    <section class="ha-atlas-section" id="discipline-atlas" aria-label="12 Encyclopedia Pillar Disciplines">
        <?php foreach ($strataDefinitions as $sIdx => $stratum):
            $isOpen = ($sIdx === 0);
            $panelId = 'ha-stratum-panel-' . htmlspecialchars($stratum['num']);
            $triggerId = 'ha-stratum-trigger-' . htmlspecialchars($stratum['num']);
            $previewTitles = [];
            foreach ($stratum['slugs'] as $pSlug) {
                if (!empty($topicsBySlug[$pSlug]['title'])) {
                    $previewTitles[] = (string)$topicsBySlug[$pSlug]['title'];
                }
            }
            $previewSummary = implode(' · ', $previewTitles);
        ?>
            <div class="ha-accordion-section<?= $isOpen ? ' is-open' : '' ?>" data-stratum="<?= htmlspecialchars($stratum['num']) ?>">
                <h2 class="ha-accordion-heading">
                    <button type="button"
                            class="ha-accordion-trigger"
                            id="<?= $triggerId ?>"
                            aria-expanded="<?= $isOpen ? 'true' : 'false' ?>"
                            aria-controls="<?= $panelId ?>">
                        <span class="ha-accordion-title-wrap">
                            <span class="ha-stratum-num"><?= htmlspecialchars($stratum['num']) ?></span>
                            <span class="ha-accordion-title"><?= htmlspecialchars($stratum['title']) ?></span>
                            <span class="ha-stratum-tier"><?= htmlspecialchars($stratum['tier']) ?></span>
                        </span>

                        <span class="ha-accordion-right">
                            <span class="ha-accordion-peek"><?= htmlspecialchars($previewSummary) ?></span>
                            <span class="ha-accordion-chevron" aria-hidden="true">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="6 9 12 15 18 9"></polyline>
                                </svg>
                            </span>
                        </span>
                    </button>
                </h2>

                <div class="ha-accordion-body"
                     id="<?= $panelId ?>"
                     role="region"
                     aria-labelledby="<?= $triggerId ?>">
                    <div class="ha-accordion-inner"<?= $isOpen ? '' : ' inert' ?>>
                        <p class="ha-accordion-narrative"><?= htmlspecialchars($stratum['narrative']) ?></p>

                        <div class="ha-discipline-grid">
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
                                        </div>
                                        <?php if (!empty($topic['description'])): ?>
                                            <p class="ha-discipline-desc"><?= htmlspecialchars((string)$topic['description']) ?></p>
                                        <?php endif; ?>
                                    </a>

                                    <?php if (!empty($cfg['equation'])): ?>
                                        <div class="ha-discipline-aside">
                                            <a href="<?= htmlspecialchars($eqHref) ?>"
                                               class="ha-discipline-eq"
                                               title="Inspect flagship identity in Equation Explainer">
                                                \( <?= $cfg['equation'] ?> \)
                                            </a>
                                        </div>
                                    <?php endif; ?>
                                </div>
                            <?php endforeach; ?>
                        </div>
                    </div>
                </div>
            </div>
        <?php endforeach; ?>
    </section>

    <!-- 4. THE LIVING LAB: 100%-WIDE GALLERY WITH HOVER-TO-IGNITE MICRO-CANVASES -->
    <section class="ha-living-lab" aria-label="Interactive Simulations and Symbolic Workbenches">
        <div class="ha-lab-header">
            <div class="ha-lab-title-wrap">
                <span class="ha-stratum-num">04</span>
                <h2 class="ha-lab-heading">Real-Time Solvers &amp; CAS Workbenches</h2>
                <span class="ha-stratum-tier">Computational Lab</span>
            </div>
            <div class="ha-lab-all-links">
                <a href="/physics/simulations" class="ha-text-link">All Simulations &rarr;</a>
                <a href="/physics/lab-tools" class="ha-text-link">Lab Cockpit &rarr;</a>
            </div>
        </div>

        <p class="ha-lab-intro">
            Perturb parameters at 60 frames per second across GPU raytracers, RK4 phase-space integrators, and SymPy symbolic provers.
        </p>

        <div class="ha-lab-grid">
            <a href="/physics/simulations/relativistic-black-hole" class="ha-lab-item" style="--lab-accent: #fbbf24;">
                <div class="ha-lab-plate" aria-hidden="true">
                    <canvas class="ha-lab-canvas" data-lab-plate="kerr" width="380" height="92"></canvas>
                </div>
                <span class="ha-lab-kicker">WEBGL2 GPU RAYTRACER</span>
                <strong class="ha-lab-name">Relativistic Kerr Black Hole &rarr;</strong>
                <span class="ha-lab-desc">Null-geodesic raymarching in Boyer–Lindquist coordinates (a &le; 0.998), Doppler beaming (g⁴), and Einstein-ring lensing.</span>
            </a>

            <a href="/physics/equation-explainer" class="ha-lab-item" style="--lab-accent: #38bdf8;">
                <div class="ha-lab-plate" aria-hidden="true">
                    <canvas class="ha-lab-canvas" data-lab-plate="explainer" width="380" height="92"></canvas>
                </div>
                <span class="ha-lab-kicker">AST &amp; LINEAGE DISSECTOR</span>
                <strong class="ha-lab-name">Equation Explainer Suite &rarr;</strong>
                <span class="ha-lab-desc">Deconstruct any of <?= $formattedFormulas ?> canonical equations into dimensional signatures, parent axioms, and multi-step proofs.</span>
            </a>

            <a href="/physics/legendre-transformer" class="ha-lab-item" style="--lab-accent: #a78bfa;">
                <div class="ha-lab-plate" aria-hidden="true">
                    <canvas class="ha-lab-canvas" data-lab-plate="legendre" width="380" height="92"></canvas>
                </div>
                <span class="ha-lab-kicker">SYMPY CAS WORKBENCH</span>
                <strong class="ha-lab-name">Analytical Mechanics Legendre &rarr;</strong>
                <span class="ha-lab-desc">Symbolic velocity inversion q̇ᵢ(q, p), Hessian regularity Wᵢⱼ, constraint detection, and live L &harr; H duality across 10 presets.</span>
            </a>

            <a href="/physics/simulations/pendulum" class="ha-lab-item" style="--lab-accent: #f472b6;">
                <div class="ha-lab-plate" aria-hidden="true">
                    <canvas class="ha-lab-canvas" data-lab-plate="pendulum" width="380" height="92"></canvas>
                </div>
                <span class="ha-lab-kicker">RK4 PHASE PORTRAIT</span>
                <strong class="ha-lab-name">Chaotic Driven Pendulum &rarr;</strong>
                <span class="ha-lab-desc">Fourth-order Runge–Kutta solver with live stroboscopic Poincaré sections and period-doubling bifurcation cascades.</span>
            </a>

            <a href="/physics/universe-graph" class="ha-lab-item" style="--lab-accent: #34d399;">
                <div class="ha-lab-plate" aria-hidden="true">
                    <canvas class="ha-lab-canvas" data-lab-plate="universe_graph" width="380" height="92"></canvas>
                </div>
                <span class="ha-lab-kicker">DERIVATION LINEAGE DAG</span>
                <strong class="ha-lab-name">Physics Universe Graph &rarr;</strong>
                <span class="ha-lab-desc">Traverse the loop-free <?= $formattedFormulas ?>-formula derivation lattice and compute shortest-path proof chains from axioms to phenomena.</span>
            </a>

            <a href="/physics/simulations/wavefunction-tunneling" class="ha-lab-item" style="--lab-accent: #64ffda;">
                <div class="ha-lab-plate" aria-hidden="true">
                    <canvas class="ha-lab-canvas" data-lab-plate="quantum_tunneling" width="380" height="92"></canvas>
                </div>
                <span class="ha-lab-kicker">SYMPLECTIC FDTD PDE</span>
                <strong class="ha-lab-name">Quantum Tunneling &amp; Well &rarr;</strong>
                <span class="ha-lab-desc">Time-dependent Schrödinger wavepacket scattering across a potential barrier V₀ &gt; E with evanescent decay and transmission.</span>
            </a>
        </div>
    </section>

    <?php if (!empty($subtitle)): ?>
        <footer class="ha-bottom-disclaimer" role="contentinfo">
            <p class="ha-colophon"><?= htmlspecialchars($subtitle) ?></p>
        </footer>
    <?php endif; ?>

</div>

<script src="/js/home_scale_continuum.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/home_scale_continuum.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
