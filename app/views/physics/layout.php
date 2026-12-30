<?php
$pageTitle = htmlspecialchars(($title ?? 'Physics Lab') . ' - Terra', ENT_QUOTES, 'UTF-8');
$metaDesc = !empty($meta_description) ? htmlspecialchars((string)$meta_description, ENT_QUOTES, 'UTF-8') : '';
$canonicalHref = !empty($canonical_url) ? htmlspecialchars((string)$canonical_url, ENT_QUOTES, 'UTF-8') : '';
$ogTypeVal = htmlspecialchars((string)($og_type ?? 'website'), ENT_QUOTES, 'UTF-8');
$robotsVal = !empty($robots) ? htmlspecialchars((string)$robots, ENT_QUOTES, 'UTF-8') : '';
$hoistedStyles = '';
if (!empty($body_content) && is_string($body_content) && stripos($body_content, '<style') !== false) {
    $body_content = preg_replace_callback(
        '/<style\b[^>]*>.*?<\/style>/is',
        static function (array $m) use (&$hoistedStyles): string {
            $hoistedStyles .= "\n    " . $m[0];
            return '';
        },
        $body_content
    ) ?? $body_content;
}
$reqUrl = parse_url(Flight::request()->url ?? '', PHP_URL_PATH) ?: '';
$isMathFreeLanding = (bool)preg_match('#^(?:/|/physics/?|/physics/topic/[^/]+/?|/physics/simulations/?)$#', $reqUrl);
$eagerMathJax = isset($load_mathjax) ? (bool)$load_mathjax : !$isMathFreeLanding;
$mathJaxSrc = '/js/lib/tex-svg-full.js?v=' . (@filemtime(PROJECT_ROOT . '/public/js/lib/tex-svg-full.js') ?: 1);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $pageTitle ?></title>
    <?php if ($metaDesc !== ''): ?>
    <meta name="description" content="<?= $metaDesc ?>">
    <?php endif; ?>
    <?php if ($robotsVal !== ''): ?>
    <meta name="robots" content="<?= $robotsVal ?>">
    <?php endif; ?>
    <?php if ($canonicalHref !== ''): ?>
    <link rel="canonical" href="<?= $canonicalHref ?>">
    <?php endif; ?>
    <meta property="og:site_name" content="Physics Lab">
    <meta property="og:type" content="<?= $ogTypeVal ?>">
    <meta property="og:title" content="<?= $pageTitle ?>">
    <?php if ($metaDesc !== ''): ?>
    <meta property="og:description" content="<?= $metaDesc ?>">
    <?php endif; ?>
    <?php if ($canonicalHref !== ''): ?>
    <meta property="og:url" content="<?= $canonicalHref ?>">
    <?php endif; ?>
    <meta name="twitter:card" content="summary">
    <meta name="theme-color" content="#030712">
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">

    <!-- Google Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">

    <!-- MathJax Static-Safe Configuration (deferred; tex-svg-full.js lazy-loaded on math-free landing routes) -->
    <script src="/js/mathjax_config.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/mathjax_config.js') ?: 1 ?>" id="mathjax-config-script" data-mathjax-src="<?= htmlspecialchars($mathJaxSrc, ENT_QUOTES, 'UTF-8') ?>" nonce="<?= $nonce ?>" defer></script>
    <script src="/js/math_prose_formatter.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/math_prose_formatter.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
    <?php if ($eagerMathJax): ?>
    <script src="<?= htmlspecialchars($mathJaxSrc, ENT_QUOTES, 'UTF-8') ?>" id="MathJax-script" nonce="<?= $nonce ?>" defer></script>
    <?php endif; ?>
    <script src="/js/hub_interactions.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/hub_interactions.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
    <link rel="stylesheet" href="/css/physics.css?v=<?= @filemtime(PROJECT_ROOT . '/public/css/physics.css') ?: 1 ?>">
    <?php if (!empty($extra_css) && is_array($extra_css)): ?>
        <?php foreach ($extra_css as $cssAsset): ?>
            <?php $cleanCssAsset = preg_replace('#^/?css/#', '', ltrim((string)$cssAsset, '/')); ?>
            <link rel="stylesheet" href="/css/<?= htmlspecialchars($cleanCssAsset, ENT_QUOTES, 'UTF-8') ?>?v=<?= @filemtime(PROJECT_ROOT . '/public/css/' . $cleanCssAsset) ?: 1 ?>">
        <?php endforeach; ?>
    <?php endif; ?><?= $hoistedStyles ?>
</head>
<body class="physics-lab">

    <?php if ($is_preview ?? false): ?>
        <div class="preview-banner">
            PREVIEW MODE ACTIVE: Viewing changes from sharded JSON files 
            &nbsp;&nbsp;|&nbsp;&nbsp; 
            <a href="?preview=0">Exit Preview</a>
        </div>
    <?php endif; ?>

    <header class="main-header">
        <div class="container nav-wrapper">
            <a href="/physics" class="logo">Physics Lab</a>
            
            <div class="search-trigger-container">
                <button id="search-modal-trigger" class="search-modal-trigger" type="button" aria-label="Search Physics Lab">
                    <span class="search-trigger-label">
                        <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                        <span>Search...</span>
                    </span>
                    <kbd class="shortcut">⌘K</kbd>
                </button>
            </div>

            <?php
            $topicAccentColors = [
                'classical-mechanics' => 'var(--accent-classical)',
                'electromagnetism' => 'var(--accent-electromagnetism)',
                'relativity' => 'var(--accent-relativity)',
                'quantum-physics' => 'var(--accent-quantum)',
                'astrophysics' => 'var(--accent-astrophysics)',
                'thermodynamics-statistical-mechanics' => 'var(--accent-thermodynamics)',
                'fluids-nonlinear' => 'var(--accent-fluids)',
                'condensed-matter' => 'var(--accent-condensed)',
                'condensed-matter-optics' => 'var(--accent-condensed)',
                'standard-model' => 'var(--accent-standard-model)',
                'particle-nuclear-physics' => 'var(--accent-standard-model)',
                'theoretical-physics' => 'var(--accent-theoretical)',
                'quantum-field-theory-high-energy' => 'var(--accent-theoretical)',
                'mathematical-methods' => 'var(--accent-math-methods)',
                'mathematical-methods-computational' => 'var(--accent-math-methods)',
                'philosophy-of-physics' => 'var(--accent-philosophy)',
                'foundations-philosophy-of-physics' => 'var(--accent-philosophy)',
                'legacy-orphans' => 'var(--accent-default)',
                'biophysics-complex-systems' => 'var(--accent-default)',
            ];
            $flagshipSimSlugs = ['relativistic-black-hole', 'pendulum', 'projectile-motion'];

            $reqUrl = parse_url(Flight::request()->url ?? '', PHP_URL_PATH) ?: '';
            $isTopicsActive = (bool)preg_match('#^/physics/(?:topic|subtopic)(?:/|$)#', $reqUrl);
            $isSimsActive = (bool)preg_match('#^/physics/simulations(?:/|$)#', $reqUrl);
            $isLabActive = (bool)preg_match('#^/physics/(?:lab-tools|legendre-transformer|noethers-vault|correspondence-workspace|notation-toggle|anthropic-tuner|equation-explainer|universe-graph|constants|symbols)(?:/|$)#', $reqUrl);
            ?>
            <nav class="primary-nav-bar" aria-label="Main Navigation">
                <!-- 1. TOPICS PILLAR -->
                <div class="dropdown" data-nav-pillar="topics">
                    <a href="/physics" class="dropbtn btn nav-pillar-btn<?= $isTopicsActive ? ' nav-pillar-active' : '' ?>">Topics <span class="nav-caret">&blacktriangledown;</span></a>
                    <div class="dropdown-content dropdown-mega dropdown-mega-topics">
                        <?php $pillarCount = !empty($menu_topics) ? count($menu_topics) : 12; ?>
                        <div class="mega-section-label"><?= $pillarCount ?> Encyclopedia Pillar Hubs</div>
                        <div class="mega-topics-grid">
                            <?php foreach ($menu_topics as $slug => $topic):
                                $dotColor = $topicAccentColors[$slug] ?? 'var(--accent-default)';
                                $isCurrentTopic = ($reqUrl === '/physics/topic/' . $slug);
                            ?>
                                <a href="/physics/topic/<?= htmlspecialchars($slug) ?>" class="mega-topic-item<?= $isCurrentTopic ? ' is-current' : '' ?>" style="--topic-dot-color: <?= $dotColor ?>;">
                                    <span class="topic-color-dot" style="background: <?= $dotColor ?>; box-shadow: 0 0 8px <?= $dotColor ?>;"></span>
                                    <span class="topic-item-title"><?= $topic['title'] ?></span>
                                </a>
                            <?php endforeach; ?>
                        </div>
                        <div class="mega-dropdown-footer">
                            <a href="/physics/random" class="mega-footer-link">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>
                                <span>Random Subtopic</span>
                            </a>
                            <a href="/physics" class="mega-footer-link accent">View All <?= $pillarCount ?> Pillars &rarr;</a>
                        </div>
                    </div>
                </div>

                <!-- 2. SIMULATIONS PILLAR -->
                <div class="dropdown" data-nav-pillar="simulations">
                    <a href="/physics/simulations" class="dropbtn btn nav-pillar-btn<?= $isSimsActive ? ' nav-pillar-active' : '' ?>">Simulations <span class="nav-caret">&blacktriangledown;</span></a>
                    <div class="dropdown-content dropdown-mega dropdown-mega-sims">
                        <a href="/physics/simulations" class="mega-featured-banner sims-banner">
                            <div class="banner-top-row">
                                <span class="banner-title">The Simulations Observatory</span>
                                <span class="banner-cta">Explore All &rarr;</span>
                            </div>
                            <span class="banner-desc"><?= count($menu_simulations ?: []) ?: 17 ?> Real-Time Numerical Solvers, RK4 Integrators &amp; WebGL2 GPU Sandboxes</span>
                        </a>

                        <div class="mega-section-label">Flagship Elevated Sandboxes</div>
                        <div class="mega-flagship-sims">
                            <a href="/physics/simulations/relativistic-black-hole" class="nav-module-link<?= $reqUrl === '/physics/simulations/relativistic-black-hole' ? ' is-current' : '' ?>">
                                <span class="module-title">Relativistic Kerr Black Hole</span>
                                <span class="module-desc">WebGL2 GPU null geodesic raytracer, Doppler beaming &amp; accretion disk</span>
                            </a>
                            <a href="/physics/simulations/pendulum" class="nav-module-link<?= $reqUrl === '/physics/simulations/pendulum' ? ' is-current' : '' ?>">
                                <span class="module-title">Chaotic Driven Pendulum</span>
                                <span class="module-desc">RK4 nonlinear solver with real-time Poincaré phase sections</span>
                            </a>
                            <a href="/physics/simulations/projectile-motion" class="nav-module-link<?= $reqUrl === '/physics/simulations/projectile-motion' ? ' is-current' : '' ?>">
                                <span class="module-title">Projectile &amp; Newton's Cannon</span>
                                <span class="module-desc">Sub-orbital kinematics, circular orbits &amp; escape trajectories</span>
                            </a>
                        </div>

                        <?php if (!empty($menu_simulations)): ?>
                            <div class="mega-section-label" style="margin-top: 6px;">Interactive Sandbox Directory</div>
                            <div class="mega-sims-directory-grid">
                                <?php foreach ($menu_simulations as $simSlug => $sim):
                                    if (in_array($simSlug, $flagshipSimSlugs, true)) continue;
                                    $isCurrentSim = ($reqUrl === '/physics/simulations/' . $simSlug);
                                ?>
                                    <a href="/physics/simulations/<?= htmlspecialchars($simSlug) ?>" class="mega-sim-pill<?= $isCurrentSim ? ' is-current' : '' ?>">
                                        <?= $sim['title'] ?>
                                    </a>
                                <?php endforeach; ?>
                            </div>
                        <?php endif; ?>
                    </div>
                </div>

                <!-- 3. LAB TOOLS PILLAR -->
                <div class="dropdown" data-nav-pillar="lab-tools">
                    <a href="/physics/lab-tools" class="dropbtn btn nav-pillar-btn<?= $isLabActive ? ' nav-pillar-active' : '' ?>">Lab Tools <span class="nav-caret">&blacktriangledown;</span></a>
                    <div class="dropdown-content dropdown-content-tertiary dropdown-mega dropdown-mega-lab">
                        <a href="/physics/lab-tools" class="mega-featured-banner lab-banner">
                            <div class="banner-top-row">
                                <span class="banner-title">Unified Physics Cockpit &amp; Cosmic Arena</span>
                                <span class="banner-cta">Launch Lab &rarr;</span>
                            </div>
                            <span class="banner-desc">6 Physical Systems &bull; 5 Transformation Prisms &bull; Live SymPy CAS</span>
                        </a>

                        <div class="mega-two-col">
                            <div class="mega-col">
                                <div class="mega-section-label">Analytical &amp; Duality Workbenches</div>
                                <a href="/physics/legendre-transformer" class="nav-module-link<?= $reqUrl === '/physics/legendre-transformer' ? ' is-current' : '' ?>">
                                    <span class="module-title">Analytical Mechanics Workbench</span>
                                    <span class="module-desc">SymPy CAS Lagrangian &harr; Hamiltonian Legendre mapping</span>
                                </a>
                                <a href="/physics/noethers-vault" class="nav-module-link<?= $reqUrl === '/physics/noethers-vault' ? ' is-current' : '' ?>">
                                    <span class="module-title">The Symmetry Playground</span>
                                    <span class="module-desc">Noether's Vault: Lie symmetries &amp; conserved currents <em>J<sup>&mu;</sup></em></span>
                                </a>
                                <a href="/physics/correspondence-workspace" class="nav-module-link<?= $reqUrl === '/physics/correspondence-workspace' ? ' is-current' : '' ?>">
                                    <span class="module-title">Quantum-to-Classical Bridge</span>
                                    <span class="module-desc">Correspondence Workspace: Ehrenfest &amp; Wigner flow</span>
                                </a>
                                <a href="/physics/notation-toggle" class="nav-module-link<?= $reqUrl === '/physics/notation-toggle' ? ' is-current' : '' ?>">
                                    <span class="module-title">The Rosetta Stone</span>
                                    <span class="module-desc">Notation Toggle: Vectors &harr; Tensors &harr; Differential Forms</span>
                                </a>
                                <a href="/physics/anthropic-tuner" class="nav-module-link<?= $reqUrl === '/physics/anthropic-tuner' ? ' is-current' : '' ?>">
                                    <span class="module-title">The Multiverse Creator</span>
                                    <span class="module-desc">Anthropic Tuner: Cosmological dials (<em>G, c, &hbar;, &alpha;</em>)</span>
                                </a>
                            </div>

                            <div class="mega-col">
                                <div class="mega-section-label">Manifold Explorers &amp; Registers</div>
                                <a href="/physics/equation-explainer" class="nav-module-link<?= $reqUrl === '/physics/equation-explainer' ? ' is-current' : '' ?>">
                                    <span class="module-title">Equation Explainer</span>
                                    <span class="module-desc">Deconstruct LaTeX identities, dimensions &amp; CAS proofs</span>
                                </a>
                                <a href="/physics/universe-graph" class="nav-module-link<?= $reqUrl === '/physics/universe-graph' ? ' is-current' : '' ?>">
                                    <span class="module-title">Physics Universe Graph</span>
                                    <span class="module-desc">Complete formula derivation DAG &amp; shortest-path solver</span>
                                </a>
                                <a href="/physics/constants" class="nav-module-link<?= $reqUrl === '/physics/constants' ? ' is-current' : '' ?>">
                                    <span class="module-title">Fundamental Physical Constants</span>
                                    <span class="module-desc">Exact SI values, uncertainties &amp; dimensional groups</span>
                                </a>
                                <a href="/physics/symbols" class="nav-module-link<?= $reqUrl === '/physics/symbols' ? ' is-current' : '' ?>">
                                    <span class="module-title">Symbols &amp; Manifold Lexicon</span>
                                    <span class="module-desc">Tensor indices, differential operators &amp; field notation</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 4. LOCAL DEV STUDIO ADMIN SLOT (Populated dynamically only in local dev studio) -->
                <!-- DEV_STUDIO_NAV_SLOT -->
            </nav>
        </div>
    </header>

    <main class="container">
        <?= $body_content ?>
    </main>

    <?php
    $colophonPillarCount = !empty($menu_topics) ? count($menu_topics) : 12;
    $colophonSubtopics = number_format((int)($total_subtopics ?? 1704));
    $colophonFormulas = number_format((int)($total_formulas ?? 14571));
    ?>
    <footer class="site-colophon" role="contentinfo">
        <div class="container site-colophon-inner">
            <div class="site-colophon-primary">
                <div class="site-colophon-identity">
                    <a href="/physics" class="site-colophon-brand">Physics Lab</a>
                    <span class="site-colophon-sep" aria-hidden="true">&middot;</span>
                    <span class="site-colophon-counts"><?= $colophonPillarCount ?> Disciplines &middot; <?= $colophonSubtopics ?> Treatises &middot; <?= $colophonFormulas ?> Canonical Identities</span>
                </div>
                <nav class="site-colophon-nav" aria-label="Footer Navigation">
                    <a href="/physics">Disciplines</a>
                    <a href="/physics/simulations">Simulations</a>
                    <a href="/physics/lab-tools">Lab Cockpit</a>
                    <a href="/physics/equation-explainer">Equation Explainer</a>
                    <a href="/physics/universe-graph">Universe Graph</a>
                    <a href="/physics/constants">Constants</a>
                    <a href="/physics/symbols">Symbols</a>
                </nav>
            </div>
            <div class="site-colophon-secondary">
                <span class="site-colophon-conventions">SI Units &middot; Lorentzian Signature (&minus;, +, +, +) &middot; NIST CODATA 2022</span>
                <p class="site-colophon-disclaimer">Disclaimer: Physics Lab is an exploratory project built to gain experience with AI-assisted software development using undergraduate-level physics as an interest base.</p>
            </div>
        </div>
    </footer>

    <!-- Spotlight Scientific Command Palette (Cmd+K / Ctrl+K) -->
    <div id="search-modal" class="search-modal" role="dialog" aria-modal="true" aria-label="Search Physics Lab">
        <div class="search-modal-backdrop"></div>
        <div class="search-modal-container">
            <div class="search-modal-content">
                <div class="search-modal-header">
                    <svg class="search-icon" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                    <div class="sp-input-stage">
                        <div class="sp-input-mirror" id="modal-search-mirror" aria-hidden="true"><span class="sp-mirror-typed" id="sp-mirror-typed"></span><span class="sp-mirror-ghost" id="sp-mirror-ghost"></span></div>
                        <input type="text"
                               id="modal-search-input"
                               placeholder="Search equations, treatises, simulations, or constants..."
                               autocomplete="off"
                               spellcheck="false">
                    </div>
                    <button type="button" class="close-modal-btn" aria-label="Close search">&times;</button>
                </div>

                <div class="sp-scope-bar" id="modal-search-scopes" role="tablist" aria-label="Search Result Scope">
                    <button type="button" class="sp-scope-pill active" data-scope="all">All</button>
                    <button type="button" class="sp-scope-pill" data-scope="treatise">Treatises</button>
                    <button type="button" class="sp-scope-pill" data-scope="formula">Equations</button>
                    <button type="button" class="sp-scope-pill" data-scope="lab">Labs &amp; Sims</button>
                    <button type="button" class="sp-scope-pill" data-scope="reference">Constants &amp; Symbols</button>
                </div>

                <div class="search-modal-body">
                    <div id="modal-search-results" class="modal-search-results"></div>
                </div>

                <div class="sp-footer-bar">
                    <div class="sp-footer-hints">
                        <span><kbd>&uarr;</kbd><kbd>&darr;</kbd> Navigate</span>
                        <span><kbd>&crarr;</kbd> Open</span>
                        <span><kbd>&rarr;</kbd><kbd>Tab</kbd> Complete / Scope</span>
                        <span><kbd>Esc</kbd> Close</span>
                    </div>
                    <span id="sp-result-count" class="sp-result-count"></span>
                </div>
            </div>
        </div>
    </div>

    <script src="/js/search_engine.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/search_engine.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
    <script src="/js/formula_inspector.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/formula_inspector.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
    <script src="/js/mathjax_inspector.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/mathjax_inspector.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
    <script src="/js/derivation_accordions.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/derivation_accordions.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
    <script nonce="<?= $nonce ?>">
        document.addEventListener('click', function (e) {
            // 1. Dev Role Switcher handler
            const roleBtn = e.target.closest('.dev-role-pill');
            if (roleBtn) {
                e.preventDefault();
                const role = roleBtn.getAttribute('data-dev-role');
                if (!role) return;
                fetch('/physics/api/auth/switch-role', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ role: role })
                })
                .then(function (r) {
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    return r.json();
                })
                .then(function (data) {
                    if (data && data.success) {
                        window.location.reload();
                    }
                })
                .catch(function (err) {
                    console.warn('Dev role switch failed:', err);
                });
                return;
            }

            // 2. Click-to-pin / caret toggle support for top-right dropdowns
            const caret = e.target.closest('.nav-caret');
            const dropBtn = e.target.closest('.dropdown > .dropbtn');
            if (caret && dropBtn) {
                e.preventDefault();
                const parentDropdown = dropBtn.closest('.dropdown');
                const wasOpen = parentDropdown.classList.contains('is-open');
                document.querySelectorAll('.primary-nav-bar .dropdown.is-open').forEach(function (d) {
                    d.classList.remove('is-open');
                });
                if (!wasOpen) {
                    parentDropdown.classList.add('is-open');
                }
                return;
            }

            // Close any pinned dropdown when clicking outside
            if (!e.target.closest('.primary-nav-bar .dropdown')) {
                document.querySelectorAll('.primary-nav-bar .dropdown.is-open').forEach(function (d) {
                    d.classList.remove('is-open');
                });
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                document.querySelectorAll('.primary-nav-bar .dropdown.is-open').forEach(function (d) {
                    d.classList.remove('is-open');
                });
            }
        });
    </script>
</body>
</html>