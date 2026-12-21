<?php
require_once __DIR__ . '/_topic_icons.php';

// Calculate counts per category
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
?>

<div class="wb-container simulations-observatory-wrapper" style="--theme-color: #38bdf8; --theme-bg-color: rgba(56, 189, 248, 0.12); --theme-border-color: rgba(56, 189, 248, 0.35);">
    <!-- ================================================================= -->
    <!-- COMPACT COSMIC INSTRUMENT COMMAND HEADER                          -->
    <!-- ================================================================= -->
    <header class="wb-header" style="flex-direction: row; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 12px;">
        <div style="display: flex; flex-direction: column; gap: 4px;">
            <h1>The Simulations Observatory</h1>
            <p class="wb-tagline">
                <?= count($simulations) ?> real-time numerical solvers, symplectic Runge–Kutta integrators, and GPU spacetime raytracers across classical, quantum, and relativistic regimes.
            </p>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <a href="/physics/universe-graph" class="wb-btn-mini" style="text-decoration: none; padding: 6px 11px; font-size: 0.76rem;">Universe Graph</a>
            <a href="/physics/lab-tools" class="wb-btn-mini" style="text-decoration: none; padding: 6px 12px; font-size: 0.76rem; border-color: var(--wb-accent-border); color: var(--wb-accent); background: var(--wb-accent-bg);">
                Lab Tools Cockpit &rarr;
            </a>
        </div>
    </header>

    <!-- ================================================================= -->
    <!-- HERO STAGE: THE LIVING OBSERVATORY VIEWPORT                       -->
    <!-- ================================================================= -->
    <section class="observatory-hero-section wb-card" style="margin-bottom: 22px; padding: 18px 20px;">
        <!-- Hero Header: Title & Preset Buttons -->
        <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 14px;">
            <div style="max-width: 580px;">
                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                    <span id="hero-live-indicator" style="display: inline-block; width: 8px; height: 8px; background: #10b981; border-radius: 50%; box-shadow: 0 0 8px #10b981;"></span>
                    <span id="hero-badge" style="font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #38bdf8;">
                        GENERAL RELATIVITY • GPU NULL GEODESICS
                    </span>
                </div>
                <h2 id="hero-title" style="font-size: 1.25rem; margin: 0 0 4px 0; color: #ffffff; font-family: 'Space Grotesk', sans-serif; font-weight: 700;">
                    Relativistic Kerr Black Hole Raytracer
                </h2>
                <div id="hero-desc" style="color: var(--text-muted); font-size: 0.85rem; line-height: 1.45;">
                    Simulating photons and a relativistic accretion disk around a spinning Kerr black hole (\(a/M = 0.94\)). Gravitational redshift and Doppler beaming (\(I_{\text{obs}} = g^4 I_{\text{emit}}\)) intensely brighten the approaching disk.
                </div>
            </div>

            <!-- Marquee Preset Switcher Buttons -->
            <div class="hero-preset-group" style="display: flex; gap: 8px; flex-wrap: wrap;">
                <button class="hero-preset-btn active" data-preset="kerr" style="background: rgba(56, 189, 248, 0.15); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.4); padding: 8px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 600; cursor: pointer; transition: all 0.2s;">
                    Kerr Black Hole
                </button>
                <button class="hero-preset-btn" data-preset="chaos" style="background: rgba(255, 255, 255, 0.04); color: var(--text-muted); border: 1px solid rgba(255, 255, 255, 0.08); padding: 8px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 500; cursor: pointer; transition: all 0.2s;">
                    Double Pendulum
                </button>
                <button class="hero-preset-btn" data-preset="quantum" style="background: rgba(255, 255, 255, 0.04); color: var(--text-muted); border: 1px solid rgba(255, 255, 255, 0.08); padding: 8px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 500; cursor: pointer; transition: all 0.2s;">
                    Quantum Tunneling
                </button>
                <button class="hero-preset-btn" data-preset="vortex" style="background: rgba(255, 255, 255, 0.04); color: var(--text-muted); border: 1px solid rgba(255, 255, 255, 0.08); padding: 8px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 500; cursor: pointer; transition: all 0.2s;">
                    Kármán Vortex
                </button>
            </div>
        </div>

        <!-- Canvas Container with Interactive Insets -->
        <div style="position: relative; width: 100%; border-radius: 12px; overflow: hidden; background: #030712; border: 1px solid rgba(255, 255, 255, 0.08);">
            <canvas id="observatory-hero-canvas" style="width: 100%; height: 380px; display: block; cursor: crosshair;"></canvas>

            <!-- Top Controls Overlay -->
            <div style="position: absolute; top: 14px; right: 14px; display: flex; gap: 8px; z-index: 10;">
                <button id="hero-play-pause" class="btn btn-secondary" style="background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(255, 255, 255, 0.15); color: #fff; font-size: 0.78rem; padding: 6px 12px; border-radius: 6px; cursor: pointer; backdrop-filter: blur(8px);">
                    ❚❚ Pause
                </button>
                <button id="hero-reset" class="btn btn-secondary" style="background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(255, 255, 255, 0.15); color: #fff; font-size: 0.78rem; padding: 6px 12px; border-radius: 6px; cursor: pointer; backdrop-filter: blur(8px);">
                    ↺ Reset
                </button>
                <a id="hero-launch-link" href="/physics/simulations/relativistic-black-hole" class="btn btn-primary" style="background: linear-gradient(135deg, #0284c7, #2563eb); border: none; color: #fff; font-size: 0.78rem; font-weight: 600; padding: 6px 14px; border-radius: 6px; text-decoration: none; display: inline-flex; align-items: center; gap: 4px; box-shadow: 0 4px 12px rgba(2, 132, 199, 0.35);">
                    Launch Full Sandbox &rarr;
                </a>
            </div>

            <!-- Telemetry Bar Bottom Inset -->
            <div style="position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(0deg, rgba(3, 7, 18, 0.95) 0%, rgba(3, 7, 18, 0.6) 75%, transparent 100%); padding: 16px 20px 14px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; z-index: 10;">
                <div style="display: flex; gap: 24px; flex-wrap: wrap;">
                    <div>
                        <span id="hero-telem-label-1" style="font-size: 0.7rem; text-transform: uppercase; color: var(--text-muted); display: block; font-weight: 600;">Singularity Spin (a/M)</span>
                        <strong id="hero-telem-val-1" style="color: #38bdf8; font-size: 0.95rem; font-family: monospace;">0.94</strong>
                    </div>
                    <div>
                        <span id="hero-telem-label-2" style="font-size: 0.7rem; text-transform: uppercase; color: var(--text-muted); display: block; font-weight: 600;">Event Horizon (r₊)</span>
                        <strong id="hero-telem-val-2" style="color: #34d399; font-size: 0.95rem; font-family: monospace;">1.34 M</strong>
                    </div>
                    <div>
                        <span id="hero-telem-label-3" style="font-size: 0.7rem; text-transform: uppercase; color: var(--text-muted); display: block; font-weight: 600;">Photon Sphere (r_ph)</span>
                        <strong id="hero-telem-val-3" style="color: #fbbf24; font-size: 0.95rem; font-family: monospace;">1.42 M</strong>
                    </div>
                    <div>
                        <span id="hero-telem-label-4" style="font-size: 0.7rem; text-transform: uppercase; color: var(--text-muted); display: block; font-weight: 600;">Max Doppler Boost (g⁴)</span>
                        <strong id="hero-telem-val-4" style="color: #c084fc; font-size: 0.95rem; font-family: monospace;">5.2×</strong>
                    </div>
                </div>

                <!-- Equation Preview -->
                <div id="hero-equation" data-formula-id="frame-dragging-5aecf094" style="color: #ffd700; font-size: 0.85rem; max-width: 440px; overflow-x: auto;">
                    \[ ds^2 = -\left(1 - \frac{2Mr}{\rho^2}\right)dt^2 - \frac{4Mar\sin^2\theta}{\rho^2}dtd\phi + \dots \]
                </div>
            </div>
        </div>
    </section>

    <!-- ================================================================= -->
    <!-- FILTER BAR: CATEGORY PILLS & REAL-TIME SEARCH                      -->
    <!-- ================================================================= -->
    <div class="observatory-controls-bar wb-card" style="padding: 15px 18px; margin-bottom: 20px; display: flex; flex-direction: column; gap: 12px;">
        
        <!-- Search & Telemetry Row -->
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap;">
            <h2 style="margin: 0; font-size: 1.02rem; font-family: 'Space Grotesk', sans-serif; color: #ffffff;">Interactive Sandbox Deck</h2>
            <div style="position: relative; flex: 1; min-width: 260px; max-width: 520px;">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--text-muted); pointer-events: none;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input 
                    type="text" 
                    id="sim-search-input" 
                    placeholder="Search by concept, equation, or solver (e.g. chaos, kerr, tunneling, rk4)..." 
                    style="width: 100%; box-sizing: border-box; background: rgba(2, 6, 23, 0.72); border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 8px; padding: 9px 14px 9px 36px; color: #ffffff; font-size: 0.86rem; outline: none; transition: all 0.2s;"
                />
            </div>
            <div style="display: flex; align-items: center; gap: 10px;">
                <span id="sim-count-badge" class="wb-status-pill is-ok">
                    Showing <strong id="sim-visible-count"><?= count($simulations) ?></strong> of <?= count($simulations) ?>
                </span>
            </div>
        </div>

        <!-- Domain Taxonomy Filter Pills -->
        <div class="sim-filter-pills" style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
            <span style="font-size: 0.8rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); margin-right: 4px;">Domains:</span>
            
            <button class="sim-filter-pill active" data-category="all" style="background: rgba(56, 189, 248, 0.15); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.4); padding: 6px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 600; cursor: pointer; transition: all 0.2s;">
                All (<?= $categoryCounts['all'] ?>)
            </button>
            <button class="sim-filter-pill" data-category="classical-mechanics" style="background: rgba(255, 255, 255, 0.04); color: var(--text-muted); border: 1px solid rgba(255, 255, 255, 0.08); padding: 6px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 500; cursor: pointer; transition: all 0.2s;">
                Mechanics (<?= $categoryCounts['classical-mechanics'] ?>)
            </button>
            <button class="sim-filter-pill" data-category="electromagnetism" style="background: rgba(255, 255, 255, 0.04); color: var(--text-muted); border: 1px solid rgba(255, 255, 255, 0.08); padding: 6px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 500; cursor: pointer; transition: all 0.2s;">
                Electromagnetism (<?= $categoryCounts['electromagnetism'] ?>)
            </button>
            <button class="sim-filter-pill" data-category="relativity" style="background: rgba(255, 255, 255, 0.04); color: var(--text-muted); border: 1px solid rgba(255, 255, 255, 0.08); padding: 6px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 500; cursor: pointer; transition: all 0.2s;">
                Relativity (<?= $categoryCounts['relativity'] ?>)
            </button>
            <button class="sim-filter-pill" data-category="quantum-physics" style="background: rgba(255, 255, 255, 0.04); color: var(--text-muted); border: 1px solid rgba(255, 255, 255, 0.08); padding: 6px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 500; cursor: pointer; transition: all 0.2s;">
                Quantum (<?= $categoryCounts['quantum-physics'] ?>)
            </button>
            <button class="sim-filter-pill" data-category="thermodynamics-statistical-mechanics" style="background: rgba(255, 255, 255, 0.04); color: var(--text-muted); border: 1px solid rgba(255, 255, 255, 0.08); padding: 6px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 500; cursor: pointer; transition: all 0.2s;">
                Thermodynamics (<?= $categoryCounts['thermodynamics-statistical-mechanics'] ?>)
            </button>
            <button class="sim-filter-pill" data-category="fluids-nonlinear" style="background: rgba(255, 255, 255, 0.04); color: var(--text-muted); border: 1px solid rgba(255, 255, 255, 0.08); padding: 6px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 500; cursor: pointer; transition: all 0.2s;">
                Fluids (<?= $categoryCounts['fluids-nonlinear'] ?>)
            </button>
            <button class="sim-filter-pill" data-category="astrophysics" style="background: rgba(255, 255, 255, 0.04); color: var(--text-muted); border: 1px solid rgba(255, 255, 255, 0.08); padding: 6px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 500; cursor: pointer; transition: all 0.2s;">
                Celestial (<?= $categoryCounts['astrophysics'] ?>)
            </button>
        </div>
    </div>

    <!-- ================================================================= -->
    <!-- OBSERVATORY GRID: RICH DYNAMIC SCIENTIFIC CARDS                   -->
    <!-- ================================================================= -->
    <section class="topics-grid" id="simulations-deck-grid">
        <?php foreach ($simulations as $sim): 
            $catSlug = $sim['category'] ?? get_simulation_category($sim['slug']);
            $meta = get_topic_icon_and_class($catSlug);
            $engine = $sim['engine'] ?? 'Numerical Simulation';
            $difficulty = $sim['difficulty'] ?? 'Intermediate';
            $tags = $sim['tags'] ?? [];
            $equations = $sim['equations'] ?? [];
            $primaryEq = !empty($equations) ? $equations[0] : null;

            // Difficulty Color Tag
            $diffColor = '#38bdf8'; // blue
            $diffBg = 'rgba(56, 189, 248, 0.12)';
            if (stripos($difficulty, 'Introductory') !== false) {
                $diffColor = '#34d399'; // green
                $diffBg = 'rgba(52, 211, 153, 0.12)';
            } elseif (stripos($difficulty, 'Advanced') !== false) {
                $diffColor = '#fbbf24'; // amber
                $diffBg = 'rgba(251, 191, 36, 0.12)';
            } elseif (stripos($difficulty, 'Graduate') !== false || stripos($difficulty, 'Relativistic') !== false) {
                $diffColor = '#c084fc'; // purple
                $diffBg = 'rgba(192, 132, 252, 0.12)';
            }

            // Engine Tag
            $isWebGL = stripos($engine, 'WebGL') !== false;
            $engineColor = $isWebGL ? '#ec4899' : '#0ea5e9';
            $engineBg = $isWebGL ? 'rgba(236, 72, 153, 0.12)' : 'rgba(14, 165, 233, 0.12)';
        ?>
        <a 
            href="/physics/simulations/<?= htmlspecialchars($sim['slug']) ?>" 
            class="topic-card <?= $meta['class'] ?> sim-card"
            data-category="<?= htmlspecialchars($catSlug) ?>"
            data-slug="<?= htmlspecialchars($sim['slug']) ?>"
            data-title="<?= htmlspecialchars(strtolower($sim['title'])) ?>"
            data-desc="<?= htmlspecialchars(strtolower($sim['description'])) ?>"
            data-keywords="<?= htmlspecialchars(strtolower(implode(' ', $tags) . ' ' . $engine . ' ' . $difficulty . ' ' . ($primaryEq ?? ''))) ?>"
            style="min-height: 380px; justify-content: flex-start;"
        >
            <div class="card-watermark">
                <?= $meta['svg'] ?>
            </div>

            <!-- Card Header -->
            <div class="topic-card-header">
                <?= $meta['svg'] ?>
                <div>
                    <h3 style="margin: 0 0 6px 0;"><?= htmlspecialchars($sim['title']) ?></h3>
                    <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                        <span style="background: <?= $engineBg ?>; color: <?= $engineColor ?>; border: 1px solid <?= $engineColor ?>40; border-radius: 4px; padding: 2px 7px; font-size: 0.72rem; font-weight: 600;">
                            <?= htmlspecialchars($engine) ?>
                        </span>
                        <span style="background: <?= $diffBg ?>; color: <?= $diffColor ?>; border: 1px solid <?= $diffColor ?>40; border-radius: 4px; padding: 2px 7px; font-size: 0.72rem; font-weight: 600;">
                            <?= htmlspecialchars($difficulty) ?>
                        </span>
                    </div>
                </div>
            </div>

            <!-- Description -->
            <p style="margin: 12px 0 16px 0; flex-grow: 0;"><?= htmlspecialchars($sim['description']) ?></p>

            <!-- Mathematical Scaffolding Callout Box -->
            <?php if ($primaryEq): ?>
            <div class="sim-card-equation-box" style="background: rgba(2, 6, 23, 0.55); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; padding: 10px 14px; margin-bottom: 16px; font-size: 0.88rem; overflow-x: auto;">
                <div style="font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); margin-bottom: 4px; font-weight: 600;">
                    Governing Equation
                </div>
                <div class="sim-math-token" style="color: #ffd700; text-align: center;">
                    \[ <?= $primaryEq ?> \]
                </div>
            </div>
            <?php endif; ?>

            <!-- Pedagogical Tags Row -->
            <?php if (!empty($tags)): ?>
            <div style="display: flex; gap: 5px; flex-wrap: wrap; margin-bottom: 16px; margin-top: auto;">
                <?php foreach ($tags as $tag): ?>
                <span style="background: rgba(255, 255, 255, 0.04); color: var(--text-muted); border-radius: 4px; padding: 2px 6px; font-size: 0.72rem;">
                    #<?= htmlspecialchars($tag) ?>
                </span>
                <?php endforeach; ?>
            </div>
            <?php endif; ?>

            <!-- Launch Sandbox Footer Button -->
            <span class="read-more" style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid rgba(255, 255, 255, 0.05); padding-top: 12px; margin-top: auto;">
                <span>Launch Interactive Sandbox</span>
                <span style="font-size: 1.1rem; transition: transform 0.2s;">&rarr;</span>
            </span>
        </a>
        <?php endforeach; ?>
    </section>

    <!-- Empty State when filter yields 0 matches -->
    <div id="sim-no-results" style="display: none; text-align: center; padding: 60px 20px; background: rgba(15, 23, 42, 0.4); border-radius: 16px; border: 1px dashed rgba(255, 255, 255, 0.12); margin-top: 20px;">
        <h3 style="color: #ffffff; margin: 0 0 8px 0; font-size: 1.3rem;">No simulation engines matched your filter</h3>
        <p style="color: var(--text-muted); font-size: 0.95rem; margin: 0 0 18px 0; max-width: 480px; margin-left: auto; margin-right: auto;">
            Try adjusting your search query or domain category pill to explore other physical systems.
        </p>
        <button id="sim-reset-filters-btn" class="btn btn-secondary" style="background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.15); color: #fff; padding: 8px 18px; border-radius: 8px; cursor: pointer;">
            Reset All Filters
        </button>
    </div>
</div>

<!-- ===================================================================== -->
<!-- CLIENT-SIDE OBSERVATORY FILTERING & SEARCH CONTROLLER                 -->
<!-- ===================================================================== -->
<script src="/js/simulations_directory.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/simulations_directory.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
<script src="/js/observatory_hero.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/observatory_hero.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
