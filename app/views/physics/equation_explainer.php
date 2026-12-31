<?php
// Interactive LaTeX Equation Explainer view
$constantsJson = @file_get_contents(PROJECT_ROOT . '/app/config/content/constants.json') ?: '{}';
$formattedFormulas = number_format((int)($total_formulas ?? 14571));
$hasInitialExpression = (!empty($formula) || !empty($latex));
$canCurate = in_array($currentUser->role ?? 'guest', ['admin', 'curator'], true);
?>

<div class="explainer-container">
    <!-- Compact Editorial Command Header -->
    <header class="ee-header">
        <div class="ee-header-left">
            <h1><a href="/physics/equation-explainer" id="ee-home-link" class="ee-title-link">Equation Explainer</a></h1>
        </div>
    </header>

    <!-- Active Hero Equation Stage (Unboxed Editorial Frame Matching Launchpad) -->
    <div id="math-preview-card" class="math-preview-fullwidth<?= $hasInitialExpression ? ' is-initial-open' : '' ?>">
        <div id="explanation-header-wrapper" class="ee-active-header">
            <div class="ee-active-header-top">
                <div class="ee-active-title-group">
                    <div id="explainer-breadcrumbs" class="ee-breadcrumbs"></div>
                    <h2 id="formula-title" class="ee-formula-title">Selecting Equation...</h2>
                </div>
                <button id="btn-open-curator-drawer" type="button" class="ee-curate-btn<?= $canCurate ? ' is-can-curate' : '' ?>">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    <span id="btn-curator-label">Curate / Suggest Fix</span>
                </button>
            </div>
            <p id="formula-description-subtitle" class="ee-formula-subtitle"></p>
        </div>

        <div id="math-preview-box" class="ee-math-preview-box">
            <div class="ee-preview-top-bar">
                <div id="hero-ancestry-chain" class="ee-ancestry-chain ee-ancestry-upstream"></div>
                <a href="#" id="link-hero-copy-latex" class="ee-copy-link" title="Copy equation LaTeX to clipboard">Copy LaTeX</a>
            </div>

            <div id="math-render-target" class="ee-math-render-target">
                <!-- LaTeX rendered here -->
            </div>

            <div id="ee-notation-variants-bar" class="ee-notation-variants-bar" aria-label="Equivalent Mathematical Notations"></div>

            <div id="hero-ancestry-downstream" class="ee-preview-bottom-bar">
                <nav id="explainer-nav-tabs" class="ee-segmented-tabs" aria-label="Explainer Workbench Stages">
                    <button type="button" class="explainer-tab-btn active" data-target="stage-narrative">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                        <span>Breakdown</span>
                    </button>
                    <button type="button" class="explainer-tab-btn" id="btn-tab-lineage" data-target="stage-lineage">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                        <span>Lineage Map</span>
                        <span id="lineage-tab-count" class="ee-tab-count">0</span>
                    </button>
                    <button type="button" class="explainer-tab-btn ee-tab-btn--cas" data-target="stage-cas">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
                        <span>CAS</span>
                    </button>
                </nav>
                <span id="hero-ancestry-spawns" class="ee-ancestry-chain ee-ancestry-spawns"></span>
            </div>
        </div>
    </div>

    <!-- Mode 1: Interactive Equation Atlas Launchpad (when no specific equation is loaded) -->
    <?php
    $atlasStrata = !empty($atlas_strata) && is_array($atlas_strata) ? $atlas_strata : [];
    $totalAtlasEqs = 0;
    foreach ($atlasStrata as $st) {
        $totalAtlasEqs += !empty($st['items']) && is_array($st['items']) ? count($st['items']) : 0;
    }
    $quickInsertTokens = [
        ['label' => '∇·', 'tex' => '\\nabla \\cdot ', 'title' => 'Divergence operator'],
        ['label' => '∇×', 'tex' => '\\nabla \\times ', 'title' => 'Curl operator'],
        ['label' => '∂_μ', 'tex' => '\\partial_\\mu ', 'title' => 'Covariant partial derivative'],
        ['label' => '∂/∂t', 'tex' => '\\frac{\\partial}{\\partial t}', 'title' => 'Partial time derivative'],
        ['label' => 'ℏ', 'tex' => '\\hbar ', 'title' => 'Reduced Planck constant'],
        ['label' => 'Ĥ', 'tex' => '\\hat{H}', 'title' => 'Hamiltonian operator'],
        ['label' => 'g_μν', 'tex' => 'g_{\\mu\\nu}', 'title' => 'Spacetime metric tensor'],
        ['label' => '□', 'tex' => '\\Box ', 'title' => 'd’Alembertian wave operator'],
        ['label' => '∫ d⁴x', 'tex' => '\\int d^4x\\, ', 'title' => 'Spacetime action integral'],
        ['label' => 'Ψ', 'tex' => '\\Psi ', 'title' => 'Quantum state / wavefunction'],
    ];
    ?>
    <div id="explainer-placeholder" class="ee-atlas-launchpad<?= $hasInitialExpression ? ' is-initial-closed' : '' ?>">

        <!-- 1. 100%-WIDE LIVE EQUATION OBSERVATORY & HORIZONTAL COMPILER DECK -->
        <section class="ee-atlas-stage" aria-label="Live LaTeX Compiler Preview">
            <div class="ee-live-viewport">
                <div class="ee-live-kicker-row">
                    <span class="ee-live-kicker" id="launchpad-live-kicker">LIVE COMPILER PREVIEW</span>
                    <span class="ee-live-hint" id="launchpad-live-title">Schrödinger Time-Evolution Axiom</span>
                </div>

                <div class="ee-live-math" id="launchpad-live-math">
                    \[ i\hbar \frac{\partial \Psi}{\partial t} = \hat{H}\Psi \]
                </div>
            </div>

            <div class="ee-compiler-deck">
                <div class="ee-search-row">
                    <div class="ee-search-input-wrap">
                        <svg class="ee-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                        <input type="text"
                               id="launchpad-latex-input"
                               class="ee-compiler-input"
                               placeholder="Search <?= $formattedFormulas ?> canonical equations by name ('Euler-Lagrange', 'Kerr') or type LaTeX like i\hbar\partial_t\Psi = \hat{H}\Psi..."
                               autocomplete="off"
                               aria-label="Search catalog or type custom LaTeX expression" />
                        <div id="launchpad-autocomplete-dropdown" class="ee-autocomplete-dropdown"></div>
                    </div>

                    <button type="button" id="launchpad-compile-btn" class="ee-compile-cta">
                        <span>Analyze Equation</span>
                        <span aria-hidden="true">&rarr;</span>
                    </button>
                </div>

                <div class="ee-symbol-rail" role="group" aria-label="Quick-Insert Physics Operators">
                    <span class="ee-rail-label">INSERT TOKEN</span>
                    <?php foreach ($quickInsertTokens as $tok): ?>
                        <button type="button"
                                class="ee-token-insert-btn"
                                data-insert-tex="<?= htmlspecialchars($tok['tex'], ENT_QUOTES, 'UTF-8') ?>"
                                title="<?= htmlspecialchars($tok['title'], ENT_QUOTES, 'UTF-8') ?>">
                            <?= htmlspecialchars($tok['label'], ENT_QUOTES, 'UTF-8') ?>
                        </button>
                    <?php endforeach; ?>
                </div>
            </div>
        </section>

        <!-- 2. SLIM FILTER BAR + 4 INDEPENDENT STACKABLE EQUATION ACCORDIONS (01–03 STRATA + 04 PROOFS) -->
        <?php if (!empty($atlasStrata)): ?>
            <div class="ee-filter-bar">
                <div class="ee-filter-box">
                    <svg class="ee-filter-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    <input type="text" id="launchpad-filter-input" placeholder="Filter <?= $totalAtlasEqs ?> flagship identities &amp; proofs..." autocomplete="off" aria-label="Filter flagship equations" />
                    <span id="launchpad-match-counter" class="ee-match-counter"></span>
                </div>
            </div>

            <section class="ee-atlas-accordions" aria-label="Canonical Equations by Physical Stratum">
                <?php foreach ($atlasStrata as $stratum):
                    $isOpen = !empty($stratum['is_open']);
                    $panelId = 'ee-stratum-panel-' . htmlspecialchars($stratum['num']);
                    $triggerId = 'ee-stratum-trigger-' . htmlspecialchars($stratum['num']);
                ?>
                    <div class="ee-accordion-section<?= $isOpen ? ' is-open' : '' ?>"
                         data-stratum="<?= htmlspecialchars($stratum['num']) ?>">
                        <h2 class="ee-accordion-heading">
                            <button type="button"
                                    class="ee-accordion-trigger"
                                    id="<?= $triggerId ?>"
                                    aria-expanded="<?= $isOpen ? 'true' : 'false' ?>"
                                    aria-controls="<?= $panelId ?>">
                                <span class="ee-accordion-title-wrap">
                                    <span class="ee-stratum-num"><?= htmlspecialchars($stratum['num']) ?></span>
                                    <span class="ee-accordion-title"><?= htmlspecialchars($stratum['title']) ?></span>
                                    <span class="ee-stratum-tier"><?= htmlspecialchars($stratum['tier']) ?></span>
                                </span>

                                <span class="ee-accordion-right">
                                    <?php if (!empty($stratum['peek_summary'])): ?>
                                        <span class="ee-accordion-peek"><?= htmlspecialchars($stratum['peek_summary']) ?></span>
                                    <?php endif; ?>
                                    <span class="ee-accordion-chevron" aria-hidden="true">
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                            <polyline points="6 9 12 15 18 9"></polyline>
                                        </svg>
                                    </span>
                                </span>
                            </button>
                        </h2>

                        <div class="ee-accordion-body"
                             id="<?= $panelId ?>"
                             role="region"
                             aria-labelledby="<?= $triggerId ?>">
                            <div class="ee-accordion-inner"<?= $isOpen ? '' : ' inert' ?>>
                                <?php if (!empty($stratum['narrative'])): ?>
                                    <p class="ee-accordion-narrative"><?= htmlspecialchars($stratum['narrative']) ?></p>
                                <?php endif; ?>

                                <div class="ee-eq-grid">
                                    <?php foreach ($stratum['items'] as $eqItem):
                                        $searchHay = strtolower($eqItem['title'] . ' ' . $eqItem['domain_title'] . ' ' . $eqItem['summary'] . ' ' . $eqItem['latex']);
                                    ?>
                                        <button type="button"
                                                class="launchpad-example-card ee-eq-row"
                                                style="--eq-accent: <?= htmlspecialchars($eqItem['accent']) ?>;"
                                                data-formula-id="<?= htmlspecialchars($eqItem['id']) ?>"
                                                data-preview-tex="<?= htmlspecialchars($eqItem['latex'], ENT_QUOTES, 'UTF-8') ?>"
                                                data-preview-title="<?= htmlspecialchars($eqItem['title'], ENT_QUOTES, 'UTF-8') ?>"
                                                data-search-text="<?= htmlspecialchars($searchHay, ENT_QUOTES, 'UTF-8') ?>">
                                            <span class="ee-eq-head">
                                                <span class="ee-eq-title"><?= htmlspecialchars($eqItem['title']) ?></span>
                                                <span class="ee-eq-domain"><?= htmlspecialchars($eqItem['domain_title']) ?></span>
                                                <?php if ($eqItem['proof_steps'] > 0): ?>
                                                    <span class="ee-eq-proof-tag"><?= (int)$eqItem['proof_steps'] ?>-step proof</span>
                                                <?php endif; ?>
                                            </span>
                                            <?php if ($eqItem['summary'] !== ''): ?>
                                                <span class="ee-eq-summary"><?= htmlspecialchars($eqItem['summary']) ?></span>
                                            <?php endif; ?>
                                            <span class="ee-eq-math">\( <?= $eqItem['latex'] ?> \)</span>
                                        </button>
                                    <?php endforeach; ?>
                                </div>
                            </div>
                        </div>
                    </div>
                <?php endforeach; ?>
            </section>
        <?php endif; ?>

        <!-- 3. SECTION 05: 3-COLUMN HOVER-TO-IGNITE COMPANION ANALYTICAL WORKBENCHES -->
        <section class="ee-living-lab" aria-label="Companion Symbolic and Derivation Workbenches">
            <div class="ee-lab-header">
                <div class="ee-lab-title-wrap">
                    <span class="ee-stratum-num">05</span>
                    <h2 class="ee-lab-heading">Companion Analytical Workbenches</h2>
                    <span class="ee-stratum-tier">Computational Lab</span>
                </div>
                <div class="ee-lab-all-links">
                    <a href="/physics/simulations" class="ee-text-link">All Simulations &rarr;</a>
                    <a href="/physics/lab-tools" class="ee-text-link">Lab Cockpit &rarr;</a>
                </div>
            </div>

            <p class="ee-lab-intro">
                Extend individual equation dissection across the full derivation DAG, multi-formalism notation translation, and live SymPy symbolic transformations.
            </p>

            <div class="ee-lab-grid">
                <a href="/physics/universe-graph" class="ee-lab-item" style="--lab-accent: #34d399;">
                    <div class="ee-lab-plate" aria-hidden="true">
                        <canvas class="ee-lab-canvas" data-lab-plate="universe_graph" width="380" height="92"></canvas>
                    </div>
                    <span class="ee-lab-kicker">DERIVATION LINEAGE DAG</span>
                    <strong class="ee-lab-name">Physics Universe Graph &rarr;</strong>
                    <span class="ee-lab-desc">Traverse the loop-free <?= $formattedFormulas ?>-formula derivation lattice and compute shortest-path proof chains from axioms to phenomena.</span>
                </a>

                <a href="/physics/notation-toggle" class="ee-lab-item" style="--lab-accent: #38bdf8;">
                    <div class="ee-lab-plate" aria-hidden="true">
                        <canvas class="ee-lab-canvas" data-lab-plate="notation" width="380" height="92"></canvas>
                    </div>
                    <span class="ee-lab-kicker">MULTI-FORMALISM ROSETTA</span>
                    <strong class="ee-lab-name">Notation Toggle Workbench &rarr;</strong>
                    <span class="ee-lab-desc">Translate Maxwell, Einstein, Schrödinger, and Dirac equations live across vector calculus, tensor index, and differential forms.</span>
                </a>

                <a href="/physics/legendre-transformer" class="ee-lab-item" style="--lab-accent: #a78bfa;">
                    <div class="ee-lab-plate" aria-hidden="true">
                        <canvas class="ee-lab-canvas" data-lab-plate="legendre" width="380" height="92"></canvas>
                    </div>
                    <span class="ee-lab-kicker">SYMPY CAS WORKBENCH</span>
                    <strong class="ee-lab-name">Analytical Mechanics Legendre &rarr;</strong>
                    <span class="ee-lab-desc">Symbolic velocity inversion q̇ᵢ(q, p), Hessian regularity Wᵢⱼ, constraint detection, and live L &harr; H duality across 10 presets.</span>
                </a>
            </div>
        </section>

    </div>

    <!-- WORKBENCH STAGE 1: Narrative & Breakdown (Side-by-Side Editorial Grid) -->
    <div id="stage-narrative" class="explainer-tab-pane explainer-grid">

        <!-- Stage 1 Left: Compiler and Equation Component Breakdown -->
        <div class="explainer-panel-left">
            <div class="glass-card main-explainer-card">
                <div class="ee-compiler-head">
                    <h3 class="ee-panel-heading">Equation Compiler</h3>
                    <div class="ee-compiler-actions">
                        <button id="copy-input-btn" type="button" class="ee-mini-btn">Copy</button>
                        <button id="clear-input-btn" type="button" class="ee-mini-btn">Clear</button>
                    </div>
                </div>

                <div class="input-group ee-input-group">
                    <label for="latex-input" class="ee-sr-label">Input LaTeX Equation</label>
                    <div class="ee-textarea-wrap">
                        <textarea id="latex-input"
                                  class="ee-latex-textarea"
                                  placeholder="e.g. i \hbar \frac{\partial}{\partial t}\Psi = \hat{H}\Psi, or search a concept like 'Cooper pairs'..."
                                  autocomplete="off"
                                  rows="3"></textarea>
                        <div id="latex-autocomplete-dropdown" class="ee-inline-autocomplete"></div>
                    </div>
                </div>

                <!-- Tokenized Symbols Breakdown Section -->
                <div id="symbols-breakdown" class="ee-symbols-breakdown<?= $hasInitialExpression ? ' is-initial-open' : '' ?>">
                    <h4 class="ee-section-kicker">Equation Component Breakdown</h4>

                    <!-- Dynamic Domain Selector -->
                    <div id="domain-selector-wrapper" class="ee-domain-selector">
                        <span class="ee-domain-label">Active Physics Domain</span>
                        <select id="active-domain-select" class="ee-domain-select">
                            <option value="">Auto-Detect Domain</option>
                            <option value="classical_mechanics">Classical Mechanics</option>
                            <option value="relativity">Relativity &amp; Cosmology</option>
                            <option value="astrophysics">Astrophysics &amp; Stellar Physics</option>
                            <option value="thermodynamics">Thermodynamics &amp; Statistical Mechanics</option>
                            <option value="electromagnetism">Electromagnetism</option>
                            <option value="quantum_mechanics">Quantum &amp; Particle Physics</option>
                            <option value="condensed_matter">Condensed Matter &amp; Solid State</option>
                            <option value="fluid_dynamics">Fluid Dynamics &amp; Continuum</option>
                            <option value="optics">Optics &amp; Wave Physics</option>
                            <option value="mathematics">Mathematical Methods</option>
                            <option value="philosophy_of_physics">Philosophy &amp; Mathematical Foundations</option>
                        </select>
                    </div>

                    <div id="variables-section" class="ee-token-group">
                        <div class="ee-token-group-label ee-token-group-label--vars">Base Variables &amp; Constants</div>
                        <div id="symbols-list" class="ee-token-list">
                            <!-- JS populated -->
                        </div>
                    </div>

                    <div id="operators-section" class="ee-token-group ee-token-group--divided">
                        <div class="ee-token-group-label ee-token-group-label--ops">Mathematical &amp; Logical Operators</div>
                        <div id="operators-list" class="ee-token-list">
                            <!-- JS populated -->
                        </div>
                    </div>

                    <div id="modifiers-section" class="ee-token-group ee-token-group--divided">
                        <div class="ee-token-group-label ee-token-group-label--mods">Subscripts, Superscripts &amp; Modifiers</div>
                        <div id="modifiers-list" class="ee-token-list">
                            <!-- JS populated -->
                        </div>
                    </div>

                    <!-- Step-by-Step Mathematical Derivation Accordion (Left Column) -->
                    <div id="derivation-accordion-section" class="ee-derivation-section">
                        <div class="ee-derivation-head">
                            <h4 class="ee-derivation-title">Mathematical Derivation</h4>
                            <div class="ee-derivation-controls">
                                <span id="derivation-steps-count" class="ee-steps-count">0 Steps</span>
                                <button id="btn-toggle-all-derivation-steps" type="button" class="ee-mini-btn">Expand All</button>
                            </div>
                        </div>
                        <div id="derivation-steps-list" class="ee-derivation-list">
                            <!-- JS populated step accordions -->
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Stage 1 Right: Physical Meaning, Scenarios, and Conceptual Intuition -->
        <div class="explainer-panel-right">
            <div class="glass-card details-card">

                <!-- Section 1: Unboxed Editorial Lead & Intuitive Summary -->
                <div id="conceptual-intro-card" class="ee-conceptual-lead">
                    <!-- JS populated -->
                </div>

                <!-- Section 2: Hairline-Separated Physical Interpretation, Symmetry & Limiting Cases -->
                <div id="ai-scenarios-section" class="ee-scenarios-section">
                    <h3 class="ee-narrative-heading">Physical Interpretation &amp; Regimes</h3>
                    <div id="ai-scenarios-list" class="ee-scenarios-list">
                        <!-- Dynamic scenario blocks -->
                    </div>
                </div>

                <!-- Legacy Tiers Container (kept in DOM for backwards JS compatibility) -->
                <div id="official-breakdown" class="ee-official-breakdown">
                    <div class="tier-card">
                        <h4>Interpretation (Local Identity)</h4>
                        <p id="local-interpretation">--</p>
                    </div>
                    <div class="tier-card">
                        <h4>Symmetry &amp; Coordinate Invariance</h4>
                        <p id="symmetry-origin">--</p>
                    </div>
                    <div class="tier-card">
                        <h4>Limiting Cases &amp; Boundaries</h4>
                        <p id="limits-boundary">--</p>
                    </div>
                </div>

                <!-- Topological Bridges Section -->
                <div id="topological-bridges" class="ee-bridges-section">
                    <h4 class="ee-section-kicker">Topological Bridges (Encyclopedia Contexts)</h4>
                    <div id="bridges-container" class="ee-bridges-list">
                        <!-- JS populated -->
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- WORKBENCH STAGE 2: Full-Width Symbolic CAS & Limits Laboratory -->
    <div id="stage-cas" class="explainer-tab-pane glass-card ee-stage-panel">
        <div id="cas-limits-card" class="ee-cas-card">
            <div class="ee-stage-head">
                <div>
                    <h3 class="ee-stage-title">Symbolic CAS &amp; Asymptotic Limits Laboratory</h3>
                    <p class="ee-stage-sub">Compute rigorous limits, asymptotic regimes, and Taylor/Laurent series expansions via SymPy AST symbolic engine.</p>
                </div>
                <span class="ee-cas-status-tag">SymPy AST Engine Active</span>
            </div>

            <div>
                <div class="ee-section-kicker">Automated Physical Edge-Case Presets</div>
                <div id="cas-quick-limits" class="ee-cas-chips">
                    <!-- Populated dynamically -->
                </div>
            </div>

            <div id="cas-result-box" class="ee-cas-result-box">
                <div class="ee-cas-result-head">
                    <span id="cas-eval-title" class="ee-cas-eval-title">Limit Reduction</span>
                    <span id="cas-loading-spinner" class="ee-cas-spinner">Computing AST...</span>
                </div>
                <div id="cas-limit-math" class="ee-cas-limit-math"></div>
                <div id="cas-series-math" class="ee-cas-series-math"></div>
            </div>
        </div>
    </div>

    <!-- WORKBENCH STAGE 3: Full-Width Derivation Lineage Map -->
    <div id="stage-lineage" class="explainer-tab-pane glass-card ee-stage-panel">
        <div id="knowledge-graph-card" class="ee-lineage-card">
            <div>
                <h3 class="ee-stage-title">Mathematical Lineage &amp; Derivation Map</h3>
                <p class="ee-stage-sub">Explore multi-hop mathematical ancestry, prerequisite foundational laws, and derived component sub-equations.</p>
            </div>

            <div id="formula-lineage-graph-canvas" class="ee-lineage-canvas"></div>

            <div id="knowledge-graph-details" class="ee-lineage-details">
                <!-- JS populated -->
            </div>
        </div>
    </div>
</div>

<!-- Curator Slide-Over Drawer Modal (Local Studio / Admin-Curator Workspace) -->
<div id="curator-drawer-overlay" class="ee-drawer-overlay"></div>
<div id="curator-drawer" class="ee-drawer">

    <div class="ee-drawer-header">
        <div>
            <div class="ee-drawer-title-row">
                <h2 class="ee-drawer-title">Equation Curation Workspace</h2>
                <span id="drawer-user-role-badge" class="ee-drawer-role-badge"></span>
            </div>
            <p id="drawer-formula-id-label" class="ee-drawer-id-label">--</p>
        </div>
        <button id="btn-close-curator-drawer" type="button" class="ee-drawer-close" aria-label="Close curation drawer">&times;</button>
    </div>

    <div class="ee-drawer-tabs">
        <button type="button" class="drawer-tab active" data-tab="edit">Edit &amp; Reference</button>
        <button type="button" class="drawer-tab" data-tab="preview">Live Preview</button>
        <button type="button" class="drawer-tab ee-drawer-tab--queue" data-tab="reviews">
            <span>Staged Queue</span>
            <span id="drawer-staged-count-badge" class="ee-drawer-queue-count">0</span>
        </button>
    </div>

    <div class="ee-drawer-body">

        <!-- Tab 1: Edit & Reference -->
        <div id="drawer-tab-content-edit" class="drawer-tab-pane ee-drawer-pane--edit">
            <div class="ee-drawer-field">
                <label for="drawer-field-title" class="ee-drawer-label">Formula Title / Identifier</label>
                <input id="drawer-field-title" type="text" class="ee-drawer-input" placeholder="e.g. Poisson's Equation for Electrostatic Potential">
            </div>

            <div class="ee-drawer-field">
                <div class="ee-drawer-label-row">
                    <label for="drawer-latex-input" class="ee-drawer-label">LaTeX Equation</label>
                    <div class="ee-drawer-tool-btns">
                        <button id="drawer-btn-fixlatex" type="button" class="ee-drawer-tool-btn ee-drawer-tool-btn--sky" title="Decorrupt TeX syntax, incorporate hint, and sync shard &amp; database">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
                            <span>Fix LaTeX</span>
                        </button>
                        <button id="drawer-btn-autodraft" type="button" class="ee-drawer-tool-btn ee-drawer-tool-btn--mint" title="Synthesize draft fields from equation AST">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                            <span>Auto-Draft</span>
                        </button>
                    </div>
                </div>
                <textarea id="drawer-latex-input" rows="2" class="ee-drawer-textarea ee-drawer-textarea--code"></textarea>
            </div>

            <div id="drawer-action-progress-container" class="ee-drawer-progress">
                <div class="ee-drawer-progress-head">
                    <span id="drawer-progress-status-text" class="ee-drawer-progress-status">
                        <span class="ee-drawer-spinner"></span>
                        <span id="drawer-progress-status-msg">Processing LaTeX repair...</span>
                    </span>
                    <span id="drawer-progress-percent" class="ee-drawer-progress-pct">0%</span>
                </div>
                <div class="ee-drawer-progress-track">
                    <div id="drawer-progress-bar-fill" class="ee-drawer-progress-fill"></div>
                </div>
            </div>

            <div class="ee-drawer-field">
                <label for="drawer-hint-input" class="ee-drawer-label">Pasted Reference Text / Hint</label>
                <textarea id="drawer-hint-input" rows="5" class="ee-drawer-textarea" placeholder="Paste textbook excerpts, limits analysis, or hints with section headings..."></textarea>
                <small class="ee-drawer-help">Supports headers like 'Limiting Cases &amp; Boundaries:', 'Interpretation:', 'Symmetry Origin:'.</small>
            </div>

            <div class="ee-drawer-advanced">
                <details>
                    <summary class="ee-drawer-summary">Advanced: Direct Field Overrides</summary>
                    <div class="ee-drawer-overrides">
                        <div class="ee-drawer-field">
                            <label for="drawer-field-conceptual-definition" class="ee-drawer-sublabel">Conceptual Definition</label>
                            <textarea id="drawer-field-conceptual-definition" rows="3" class="ee-drawer-textarea" placeholder="Academic definition of the physical relation..."></textarea>
                        </div>
                        <div class="ee-drawer-field">
                            <label for="drawer-field-intuitive-summary" class="ee-drawer-sublabel">Intuitive Summary</label>
                            <textarea id="drawer-field-intuitive-summary" rows="2" class="ee-drawer-textarea" placeholder="Physical intuition and takeaway..."></textarea>
                        </div>
                        <div class="ee-drawer-field">
                            <label for="drawer-field-interpretation" class="ee-drawer-sublabel">Interpretation</label>
                            <textarea id="drawer-field-interpretation" rows="3" class="ee-drawer-textarea"></textarea>
                        </div>
                        <div class="ee-drawer-field">
                            <label for="drawer-field-symmetry" class="ee-drawer-sublabel">Symmetry Origin</label>
                            <textarea id="drawer-field-symmetry" rows="3" class="ee-drawer-textarea"></textarea>
                        </div>
                        <div class="ee-drawer-field">
                            <label for="drawer-field-limits" class="ee-drawer-sublabel">Limiting Cases &amp; Boundaries</label>
                            <textarea id="drawer-field-limits" rows="3" class="ee-drawer-textarea"></textarea>
                        </div>
                        <div class="ee-drawer-field">
                            <label for="drawer-field-derivation-steps" class="ee-drawer-sublabel">Step-by-Step Derivations (JSON)</label>
                            <textarea id="drawer-field-derivation-steps" rows="4" class="ee-drawer-textarea ee-drawer-textarea--code" placeholder='[{"step": 1, "latex": "...", "rationale": "..."}]'></textarea>
                            <small class="ee-drawer-help">Array of objects with step (int), latex (str), and rationale (str).</small>
                        </div>
                    </div>
                </details>
            </div>
        </div>

        <!-- Tab 2: Live Preview -->
        <div id="drawer-tab-content-preview" class="drawer-tab-pane ee-drawer-pane--preview">
            <div class="ee-drawer-preview-box ee-drawer-preview-box--math">
                <div class="ee-drawer-preview-kicker">Rendered Equation</div>
                <div id="drawer-preview-equation" class="ee-drawer-preview-eq">--</div>
            </div>

            <div class="ee-drawer-preview-box">
                <div class="ee-drawer-preview-kicker">Rendered Definition &amp; Summary</div>
                <div id="drawer-preview-definition" class="ee-drawer-preview-prose">--</div>
            </div>

            <div class="ee-drawer-preview-box">
                <div class="ee-drawer-preview-kicker ee-drawer-preview-kicker--muted">Rendered Limiting Cases &amp; Boundaries</div>
                <div id="drawer-preview-limits" class="ee-drawer-preview-prose">--</div>
            </div>
        </div>

        <!-- Tab 3: Staged Queue -->
        <div id="drawer-tab-content-reviews" class="drawer-tab-pane ee-drawer-pane--reviews">
            <div id="drawer-reviews-container" class="ee-drawer-reviews-list">
                <div class="ee-drawer-loading">Loading review queue...</div>
            </div>
        </div>

    </div>

    <div class="ee-drawer-footer">
        <div id="drawer-status-alert" class="ee-drawer-alert"></div>

        <div class="ee-drawer-footer-btns">
            <button id="drawer-btn-suggest" type="button" class="ee-drawer-btn ee-drawer-btn--secondary">Submit for Review</button>
            <button id="drawer-btn-apply-direct" type="button" class="ee-drawer-btn ee-drawer-btn--primary">Apply &amp; Sync Directly</button>
        </div>
    </div>
</div>

<!-- Inject state from PHP to JS -->
<script nonce="<?= $nonce ?>">
window.INITIAL_ID = <?= json_encode($id) ?>;
window.INITIAL_LATEX = <?= json_encode($latex) ?>;
<?php $jsonFlags = JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP; ?>
window.INITIAL_FORMULA = <?= json_encode($formula, $jsonFlags) ?>;
window.INITIAL_SUBTOPICS = <?= json_encode($subtopics, $jsonFlags) ?>;
window.PHYSICS_CONSTANTS = <?= $constantsJson ?>;
window.SUBTOPIC_SLUG = <?= json_encode($subtopicSlug, $jsonFlags) ?>;
window.SUBTOPIC_VARIABLES = <?= json_encode($subtopicVariables, $jsonFlags) ?>;
window.INITIAL_DOMAIN = <?= json_encode($domain, $jsonFlags) ?>;
window.CURRENT_USER = <?= json_encode($currentUser ?? (object)['role' => 'guest', 'display_name' => 'Guest'], $jsonFlags) ?>;
</script>

<script src="/js/formula_graph.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/formula_graph.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
<script src="/js/explainer_dictionary.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/explainer_dictionary.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
<script src="/js/explainer_tokenizer.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/explainer_tokenizer.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
<script src="/js/explainer_cards.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/explainer_cards.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
<script src="/js/explainer_simulations.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/explainer_simulations.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
<script src="/js/explainer_curator.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/explainer_curator.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
<script src="/js/equation_explainer.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/equation_explainer.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
