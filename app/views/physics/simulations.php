<?php
require_once __DIR__ . '/_topic_icons.php';

$categoryCounts = [
    'all' => count($simulations),
    'classical-mechanics' => 0,
    'electromagnetism' => 0,
    'relativity' => 0,
    'quantum-physics' => 0,
    'thermodynamics-statistical-mechanics' => 0,
    'fluids-nonlinear' => 0,
    'astrophysics' => 0,
];

foreach ($simulations as $sim) {
    $cat = $sim['category'] ?? get_simulation_category($sim['slug']);
    if (isset($categoryCounts[$cat])) {
        $categoryCounts[$cat]++;
    }
}

$filterDomains = [
    'all' => 'All',
    'classical-mechanics' => 'Mechanics',
    'electromagnetism' => 'Electromagnetism',
    'relativity' => 'Relativity',
    'quantum-physics' => 'Quantum',
    'thermodynamics-statistical-mechanics' => 'Thermodynamics',
    'fluids-nonlinear' => 'Fluids',
    'astrophysics' => 'Celestial',
];
?>

<div class="so-page simulations-observatory-wrapper">
    <!-- 1. OPEN EDITORIAL MASTHEAD -->
    <header class="so-masthead">
        <div class="so-masthead-copy">
            <span class="so-kicker">Computational Physics &middot; Interactive Numerical Solvers</span>
            <h1 class="so-title">The Simulations Observatory</h1>
            <p class="so-subtitle">
                <?= count($simulations) ?> real-time numerical solvers, symplectic Runge&ndash;Kutta integrators, and GPU spacetime raytracers across classical, quantum, and relativistic regimes.
            </p>
        </div>
        <div class="so-masthead-actions">
            <a href="/physics/universe-graph" class="so-nav-link">Universe Graph</a>
            <a href="/physics/lab-tools" class="so-nav-link so-nav-link--accent">Lab Tools Cockpit &rarr;</a>
        </div>
    </header>

    <!-- 2. UNCOVERED 60FPS HERO OBSERVATORY STAGE & INSTRUMENT CONSOLE -->
    <section class="observatory-hero-section" aria-label="Live Flagship Simulation Stage">
        <div class="so-hero-viewport">
            <canvas id="observatory-hero-canvas" class="so-hero-canvas" width="1312" height="340"></canvas>
        </div>

        <div class="so-hero-console">
            <div class="so-hero-meta-bar">
                <div class="so-hero-identity">
                    <span id="hero-live-indicator" class="so-live-dot" aria-hidden="true"></span>
                    <span id="hero-badge" class="so-hero-badge">GENERAL RELATIVITY &bull; GPU NULL GEODESICS</span>
                    <span class="so-meta-sep" aria-hidden="true">&mdash;</span>
                    <h2 id="hero-title" class="so-hero-title">Relativistic Kerr Black Hole Raytracer</h2>
                </div>

                <div class="so-hero-right-strip">
                    <div class="so-telemetry-strip" aria-live="polite">
                        <span class="so-telem-item">
                            <span id="hero-telem-label-1" class="so-telem-lbl">Singularity Spin (a/M)</span>
                            <strong id="hero-telem-val-1" class="so-telem-val so-telem-val--cyan">0.94</strong>
                        </span>
                        <span class="so-telem-item">
                            <span id="hero-telem-label-2" class="so-telem-lbl">Event Horizon (r&#8330;)</span>
                            <strong id="hero-telem-val-2" class="so-telem-val so-telem-val--emerald">1.34 M</strong>
                        </span>
                        <span class="so-telem-item">
                            <span id="hero-telem-label-3" class="so-telem-lbl">Photon Sphere (r_ph)</span>
                            <strong id="hero-telem-val-3" class="so-telem-val so-telem-val--amber">1.42 M</strong>
                        </span>
                        <span class="so-telem-item">
                            <span id="hero-telem-label-4" class="so-telem-lbl">Max Doppler Boost (g&#8308;)</span>
                            <strong id="hero-telem-val-4" class="so-telem-val so-telem-val--violet">5.2&times;</strong>
                        </span>
                    </div>

                    <div class="so-transport-group">
                        <button type="button" id="hero-play-pause" class="so-transport-btn">Pause</button>
                        <button type="button" id="hero-reset" class="so-transport-btn">Reset</button>
                        <a id="hero-launch-link" href="/physics/simulations/relativistic-black-hole" class="so-launch-btn">
                            Launch Full Kerr WebGL Sandbox &rarr;
                        </a>
                    </div>
                </div>
            </div>

            <div class="hero-preset-group" role="group" aria-label="Flagship Simulation Presets">
                <button type="button" class="hero-preset-btn active" data-preset="kerr">
                    <span class="so-preset-num">01</span>
                    <span>Kerr Black Hole</span>
                </button>
                <button type="button" class="hero-preset-btn" data-preset="chaos">
                    <span class="so-preset-num">02</span>
                    <span>Double Pendulum</span>
                </button>
                <button type="button" class="hero-preset-btn" data-preset="quantum">
                    <span class="so-preset-num">03</span>
                    <span>Quantum Tunneling</span>
                </button>
                <button type="button" class="hero-preset-btn" data-preset="vortex">
                    <span class="so-preset-num">04</span>
                    <span>K&aacute;rm&aacute;n Vortex</span>
                </button>
            </div>

            <div class="so-hero-axiom-bar">
                <p id="hero-desc" class="so-hero-desc">
                    Simulating photons and a relativistic accretion disk around a spinning Kerr singularity (\(a/M = 0.94\)). Gravitational redshift and Doppler beaming (\(I_{\text{obs}} = g^4 I_{\text{emit}}\)) intensely brighten the approaching disk.
                </p>

                <a id="hero-equation"
                   class="so-hero-equation"
                   href="/physics/equation-explainer?id=frame-dragging-5aecf094&amp;domain=relativity"
                   data-formula-id="frame-dragging-5aecf094"
                   aria-label="Governing Equation"
                   title="Governing Equation &mdash; open in Equation Explainer">
                    \( \displaystyle ds^2 = -\left(1 - \frac{2Mr}{\rho^2}\right)dt^2 - \frac{4Mar\sin^2\theta}{\rho^2}dt\,d\phi + \dots \)
                </a>
            </div>
        </div>
    </section>

    <!-- 3. OPEN SEARCH & DOMAIN TAXONOMY STRIP -->
    <div class="observatory-controls-bar">
        <div class="so-directory-toolbar">
            <div class="so-directory-heading-group">
                <h2 class="so-directory-heading">Interactive Sandbox Directory</h2>
                <span id="sim-count-badge" class="so-directory-count">
                    Showing <strong id="sim-visible-count"><?= count($simulations) ?></strong> of <?= count($simulations) ?>
                </span>
            </div>

            <div class="so-search-wrap">
                <svg class="so-search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input type="text"
                       id="sim-search-input"
                       class="so-search-input"
                       placeholder="Search by concept, equation, or solver (e.g. chaos, kerr, tunneling, rk4)..." />
            </div>
        </div>

        <div class="sim-filter-pills" role="group" aria-label="Filter simulations by physics domain">
            <?php foreach ($filterDomains as $catKey => $catLabel): ?>
                <button type="button"
                        class="sim-filter-pill<?= $catKey === 'all' ? ' active' : '' ?>"
                        data-category="<?= htmlspecialchars($catKey) ?>">
                    <span><?= htmlspecialchars($catLabel) ?></span>
                    <span class="so-pill-count"><?= (int)($categoryCounts[$catKey] ?? 0) ?></span>
                </button>
            <?php endforeach; ?>
        </div>
    </div>

    <!-- 4. OPEN 2-COLUMN EDITORIAL SANDBOX LEDGER -->
    <section class="so-sim-grid" id="simulations-deck-grid" aria-label="Interactive Physics Simulations">
        <?php foreach ($simulations as $sim):
            $slug = (string)($sim['slug'] ?? '');
            $catSlug = (string)($sim['category'] ?? get_simulation_category($slug));
            $meta = get_topic_icon_and_class($catSlug);
            $engine = (string)($sim['engine'] ?? 'Numerical Simulation');
            $difficulty = (string)($sim['difficulty'] ?? 'Intermediate');
            $tags = is_array($sim['tags'] ?? null) ? $sim['tags'] : [];
            $equations = is_array($sim['equations'] ?? null) ? $sim['equations'] : [];
            $primaryEq = !empty($equations) ? (string)$equations[0] : '';
            $primaryFid = (string)($sim['primary_formula_id'] ?? '');
            $isWebGL = stripos($engine, 'WebGL') !== false;
            $eqHref = $primaryFid !== ''
                ? '/physics/equation-explainer?id=' . rawurlencode($primaryFid) . '&domain=' . rawurlencode($catSlug)
                : '/physics/equation-explainer?latex=' . rawurlencode($primaryEq);
        ?>
            <article class="so-sim-row sim-card"
                     data-category="<?= htmlspecialchars($catSlug) ?>"
                     data-slug="<?= htmlspecialchars($slug) ?>"
                     data-title="<?= htmlspecialchars(strtolower((string)$sim['title'])) ?>"
                     data-desc="<?= htmlspecialchars(strtolower((string)$sim['description'])) ?>"
                     data-keywords="<?= htmlspecialchars(strtolower(implode(' ', $tags) . ' ' . $engine . ' ' . $difficulty . ' ' . $primaryEq)) ?>">

                <a href="/physics/simulations/<?= htmlspecialchars($slug) ?>" class="so-sim-main">
                    <div class="so-sim-head">
                        <div class="so-sim-title-wrap">
                            <span class="so-sim-icon" aria-hidden="true"><?= $meta['svg'] ?></span>
                            <h3 class="so-sim-title"><?= htmlspecialchars((string)$sim['title']) ?></h3>
                        </div>
                        <div class="so-sim-badges">
                            <span class="so-sim-meta <?= $isWebGL ? 'so-sim-meta--gpu' : 'so-sim-meta--solver' ?>">
                                <?= htmlspecialchars($engine) ?>
                            </span>
                            <span class="so-sim-meta">
                                <?= htmlspecialchars($difficulty) ?>
                            </span>
                        </div>
                    </div>
                    <p class="so-sim-desc"><?= htmlspecialchars((string)$sim['description']) ?></p>
                </a>

                <?php if ($primaryEq !== ''): ?>
                    <div class="so-sim-aside">
                        <a href="<?= htmlspecialchars($eqHref) ?>"
                           class="so-sim-eq"
                           <?php if ($primaryFid !== ''): ?>data-formula-id="<?= htmlspecialchars($primaryFid) ?>"<?php endif; ?>
                           aria-label="Governing Equation"
                           title="Governing Equation &mdash; open in Equation Explainer">
                            \( \displaystyle <?= $primaryEq ?> \)
                        </a>
                    </div>
                <?php endif; ?>
            </article>
        <?php endforeach; ?>
    </section>

    <!-- Empty State when filter yields 0 matches -->
    <div id="sim-no-results" class="so-empty-state">
        <h3 class="so-empty-title">No simulation engines matched your filter</h3>
        <p class="so-empty-copy">
            Try adjusting your search query or selecting another domain pill to explore all <?= count($simulations) ?> interactive solvers.
        </p>
        <button type="button" id="sim-reset-filters-btn" class="so-transport-btn">
            Reset All Filters
        </button>
    </div>
</div>

<script src="/js/simulations_directory.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/simulations_directory.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
<script src="/js/observatory_hero.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/observatory_hero.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
