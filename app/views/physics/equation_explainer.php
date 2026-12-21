<?php
// Interactive LaTeX Equation Explainer view
$constantsJson = @file_get_contents(PROJECT_ROOT . '/app/config/content/constants.json') ?: '{}';
$formattedFormulas = number_format((int)($total_formulas ?? 14571));
?>

<div class="explainer-container">
    <!-- Compact Cosmic Instrument Command Header -->
    <header class="ee-header">
        <div class="ee-header-left">
            <h1><a href="/physics/equation-explainer" id="ee-home-link" class="ee-title-link">Equation Explainer</a></h1>
        </div>
    </header>

    <!-- Math Rendering Box (Full-Width Top Panel with Integrated Title & Curation) -->
    <div id="math-preview-card" class="glass-card math-preview-fullwidth" style="<?= (!empty($formula) || !empty($latex)) ? 'display: block;' : 'display: none;' ?> margin-bottom: 25px; padding: 22px 24px;">
        <!-- Integrated Header: Title, Breadcrumbs, Full-Width Description, and Curate Button -->
        <div id="explanation-header-wrapper" style="display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.06); padding-bottom: 14px;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap;">
                <div style="display: flex; flex-direction: column; gap: 5px; min-width: 0; flex: 1;">
                    <div id="explainer-breadcrumbs" style="display: none; font-size: 0.8rem; font-family: 'Space Grotesk', sans-serif; color: var(--text-muted, #94a3b8); align-items: center; gap: 6px;"></div>
                    <h2 id="formula-title" style="margin: 0; font-size: 1.45rem; color: #ffffff; font-family: 'Space Grotesk', sans-serif; font-weight: 700;">
                        Selecting Equation...
                    </h2>
                </div>
                <?php $canCurate = in_array($currentUser->role ?? 'guest', ['admin', 'curator'], true); ?>
                <button id="btn-open-curator-drawer" style="padding: 6px 14px; border-radius: 6px; font-size: 0.78rem; font-weight: 600; font-family: 'Space Grotesk', sans-serif; background: rgba(100, 255, 218, 0.08); color: var(--accent-default, #64ffda); border: 1px solid rgba(100, 255, 218, 0.3); cursor: pointer; transition: all 0.2s ease; display: <?= $canCurate ? 'inline-flex' : 'none' ?>; align-items: center; gap: 6px; flex-shrink: 0;">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    <span id="btn-curator-label">Curate / Suggest Fix</span>
                </button>
            </div>
            <p id="formula-description-subtitle" style="display: none; margin: 2px 0 0 0; font-size: 0.9rem; line-height: 1.45; color: #cbd5e1; width: 100%; max-width: none;"></p>
        </div>

        <div id="math-preview-box" class="ee-math-preview-box">
            <div class="ee-preview-top-bar">
                <div id="hero-ancestry-chain" class="ee-ancestry-chain ee-ancestry-upstream" style="display: none;"></div>
                <a href="#" id="link-hero-copy-latex" class="ee-copy-link" title="Copy equation LaTeX to clipboard">Copy LaTeX</a>
            </div>

            <div id="math-render-target" style="font-size: 1.8rem; color: #ffd700; transition: color 0.2s; margin: 0 auto; padding: 14px 8px; line-height: 1.4; width: 100%; max-width: 100%; min-width: 0; text-align: center;">
                <!-- LaTeX rendered here -->
            </div>

            <div id="ee-notation-variants-bar" class="ee-notation-variants-bar" style="display: none;" aria-label="Equivalent Mathematical Notations"></div>

            <div id="hero-ancestry-downstream" class="ee-preview-bottom-bar" style="display: none;">
                <nav id="explainer-nav-tabs" class="ee-segmented-tabs" aria-label="Explainer Workbench Stages">
                    <button type="button" class="explainer-tab-btn active" data-target="stage-narrative">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                        <span>Breakdown</span>
                    </button>
                    <button type="button" class="explainer-tab-btn" id="btn-tab-lineage" data-target="stage-lineage">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                        <span>Lineage Map</span>
                        <span id="lineage-tab-count" class="ee-tab-count" style="display: none;">0</span>
                    </button>
                    <button type="button" class="explainer-tab-btn" data-target="stage-cas" style="display: none;">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
                        <span>CAS</span>
                    </button>
                </nav>
                <span id="hero-ancestry-spawns" class="ee-ancestry-chain ee-ancestry-spawns"></span>
            </div>
        </div>
    </div>

    <!-- Interactive Equation Atlas (Homepage-Aligned Blueprint when no specific equation is loaded) -->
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
    <div id="explainer-placeholder" class="ee-atlas-launchpad" style="<?= (!empty($formula) || !empty($latex)) ? 'display: none;' : 'display: flex;' ?>">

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
                        <div id="launchpad-autocomplete-dropdown" class="ee-autocomplete-dropdown" style="display: none;"></div>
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

    <!-- WORKBENCH STAGE 1: Narrative & Breakdown (Side-by-Side Grid) -->
    <div id="stage-narrative" class="explainer-tab-pane explainer-grid" style="display: none;">
        
        <!-- Stage 1 Left: Compiler and Equation Component Breakdown -->
        <div class="explainer-panel-left">
            <div class="glass-card main-explainer-card">
                <h3 style="font-family: 'Space Grotesk', sans-serif; margin-top: 0; color: #ffffff; display: flex; align-items: center; gap: 8px;">
                    <span style="display: inline-block; width: 4px; height: 16px; background: var(--accent-default, #64ffda); border-radius: 2px;"></span>
                    Equation Compiler
                </h3>
                
                <div class="input-group" style="margin-bottom: 20px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <label for="latex-input" style="font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted, #94a3b8); margin: 0;">
                            Input LaTeX Equation:
                        </label>
                        <button id="copy-input-btn" 
                                style="background: transparent; border: none; color: #eab308; cursor: pointer; font-size: 0.75rem; text-transform: uppercase; font-family: 'Space Grotesk', sans-serif; font-weight: 600; transition: color 0.2s; padding: 0;">
                            Copy
                        </button>
                    </div>
                    <div style="position: relative;">
                        <textarea id="latex-input" 
                                  placeholder="e.g. i \hbar \frac{\partial}{\partial t}\Psi = \hat{H}\Psi, or search a concept like 'Cooper pairs'..." 
                                  autocomplete="off" 
                                  rows="3"
                                  style="width: 100%; padding: 12px; padding-right: 60px; background: rgba(3, 7, 18, 0.75); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; color: #f1f5f9; font-family: 'Fira Code', 'Courier New', monospace; font-size: 0.95rem; line-height: 1.4; resize: vertical; box-sizing: border-box; outline: none; transition: border-color 0.2s;"></textarea>
                        <button id="clear-input-btn" 
                                style="position: absolute; right: 10px; bottom: 12px; background: transparent; border: none; color: #f43f5e; cursor: pointer; font-size: 0.75rem; text-transform: uppercase; font-family: 'Space Grotesk', sans-serif; font-weight: 600; transition: color 0.2s;">
                            Clear
                        </button>
                        <div id="latex-autocomplete-dropdown" style="display: none; position: absolute; z-index: 100; left: 0; right: 0; top: 100%; margin-top: 6px; background: rgba(15, 23, 42, 0.96); backdrop-filter: blur(16px); border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 8px; max-height: 280px; overflow-y: auto; box-shadow: 0 12px 35px rgba(0,0,0,0.6);"></div>
                    </div>
                </div>

                <!-- Tokenized Symbols Breakdown Section -->
                <div id="symbols-breakdown" style="<?= (!empty($formula) || !empty($latex)) ? 'display: block;' : 'display: none;' ?> margin-bottom: 25px; border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 20px;">
                    <h4 style="font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted, #94a3b8); margin: 0 0 15px 0; font-family: 'Space Grotesk', sans-serif;">
                        Equation Component Breakdown
                    </h4>

                    <!-- Dynamic Domain Selector -->
                    <div id="domain-selector-wrapper" style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; background: rgba(255, 255, 255, 0.02); border: 1px solid rgba(255, 255, 255, 0.05); padding: 8px 12px; border-radius: 8px;">
                        <span style="font-size: 0.76rem; color: var(--text-muted, #94a3b8); font-family: 'Space Grotesk', sans-serif; font-weight: 500;">Active Physics Domain</span>
                        <select id="active-domain-select" style="padding: 6px 12px; background: rgba(3, 7, 18, 0.8); border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 6px; color: #64ffda; font-family: 'Space Grotesk', sans-serif; font-size: 0.82rem; outline: none; cursor: pointer;">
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
                    
                    <div id="variables-section">
                        <div style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--accent-default, #64ffda); margin-bottom: 8px; font-weight: 600;">Base Variables &amp; Constants</div>
                        <div id="symbols-list" style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 20px;">
                            <!-- JS populated -->
                        </div>
                    </div>

                    <div id="operators-section" style="display: none; border-top: 1px dashed rgba(255, 255, 255, 0.08); padding-top: 15px; margin-top: 15px; margin-bottom: 20px;">
                        <div style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: #38bdf8; margin-bottom: 8px; font-weight: 600;">Mathematical &amp; Logical Operators</div>
                        <div id="operators-list" style="display: flex; flex-direction: column; gap: 8px;">
                            <!-- JS populated -->
                        </div>
                    </div>

                    <div id="modifiers-section" style="display: none; border-top: 1px dashed rgba(255, 255, 255, 0.08); padding-top: 15px; margin-top: 15px;">
                        <div style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: #a855f7; margin-bottom: 8px; font-weight: 600;">Subscripts, Superscripts &amp; Modifiers</div>
                        <div id="modifiers-list" style="display: flex; flex-direction: column; gap: 8px;">
                            <!-- JS populated -->
                        </div>
                    </div>

                    <!-- Step-by-Step Mathematical Derivation Accordion (Left Column) -->
                    <div id="derivation-accordion-section" style="display: none; flex-direction: column; gap: 12px; border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 18px; margin-top: 18px;">
                        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
                            <h4 style="font-size: 0.84rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--accent-default, #64ffda); margin: 0; font-family: 'Space Grotesk', sans-serif; display: flex; align-items: center; gap: 8px;">
                                <span>Mathematical Derivation</span>
                            </h4>
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span id="derivation-steps-count" style="font-size: 0.72rem; padding: 2px 8px; border-radius: 10px; background: rgba(100, 255, 218, 0.12); color: var(--accent-default, #64ffda); border: 1px solid rgba(100, 255, 218, 0.3); font-weight: 600; font-family: 'Space Grotesk', sans-serif;">0 Steps</span>
                                <button id="btn-toggle-all-derivation-steps" type="button" style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 6px; color: var(--text-muted, #94a3b8); font-size: 0.72rem; padding: 3px 10px; cursor: pointer; transition: all 0.2s; font-family: 'Space Grotesk', sans-serif; font-weight: 500;">Expand All</button>
                            </div>
                        </div>
                        <div id="derivation-steps-list" style="display: flex; flex-direction: column; gap: 10px;">
                            <!-- JS populated step accordions -->
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Stage 1 Right: Physical Meaning, Scenarios, and Conceptual Intuition -->
        <div class="explainer-panel-right">
            <div class="glass-card details-card" style="min-height: 480px; box-sizing: border-box; display: flex; flex-direction: column; gap: 20px;">
                
                <!-- Section 1: Explanation Banner -->
                <div id="conceptual-intro-card" style="display: none; background: rgba(100, 255, 218, 0.03); border: 1px solid rgba(100, 255, 218, 0.12); border-radius: 12px; padding: 20px; flex-direction: column; gap: 12px;">
                    <!-- JS populated -->
                </div>

                <!-- Section 3: Physical Meaning & Scenarios -->
                <div id="ai-scenarios-section" style="display: none; flex-direction: column; gap: 12px;">
                    <h3 style="font-size: 1.1rem; color: #ffffff; font-family: 'Space Grotesk', sans-serif; margin: 0; font-weight: 600; display: flex; align-items: center; gap: 8px;">
                        Understand the Physical Meaning
                    </h3>
                    <div id="ai-scenarios-list" style="display: flex; flex-direction: column; gap: 12px;">
                        <!-- Dynamic scenario blocks -->
                    </div>
                </div>

                <!-- Tiers Section (Only shown when formula has detailed breakdowns) -->
                <div id="official-breakdown" style="display: none; flex-direction: column; gap: 15px;">
                    <div class="tier-card" style="background: rgba(100, 255, 218, 0.02); border: 1px solid rgba(100, 255, 218, 0.08); border-radius: 8px; padding: 15px;">
                        <h4 style="font-size: 0.78rem; text-transform: uppercase; color: var(--accent-default, #64ffda); margin: 0 0 6px 0; letter-spacing: 0.05em; font-family: 'Space Grotesk', sans-serif;">
                            Interpretation (Local Identity)
                        </h4>
                        <p id="local-interpretation" style="margin: 0; font-size: 0.92rem; line-height: 1.5; color: #cbd5e1;">
                            --
                        </p>
                    </div>

                    <div class="tier-card" style="background: rgba(100, 255, 218, 0.02); border: 1px solid rgba(100, 255, 218, 0.08); border-radius: 8px; padding: 15px;">
                        <h4 style="font-size: 0.78rem; text-transform: uppercase; color: var(--accent-default, #64ffda); margin: 0 0 6px 0; letter-spacing: 0.05em; font-family: 'Space Grotesk', sans-serif;">
                            Symmetry &amp; Coordinate Invariance
                        </h4>
                        <p id="symmetry-origin" style="margin: 0; font-size: 0.92rem; line-height: 1.5; color: #cbd5e1;">
                            --
                        </p>
                    </div>

                    <div class="tier-card" style="background: rgba(100, 255, 218, 0.02); border: 1px solid rgba(100, 255, 218, 0.08); border-radius: 8px; padding: 15px;">
                        <h4 style="font-size: 0.78rem; text-transform: uppercase; color: var(--accent-default, #64ffda); margin: 0 0 6px 0; letter-spacing: 0.05em; font-family: 'Space Grotesk', sans-serif;">
                            Limiting Cases &amp; Boundaries
                        </h4>
                        <p id="limits-boundary" style="margin: 0; font-size: 0.92rem; line-height: 1.5; color: #cbd5e1;">
                            --
                        </p>
                    </div>
                </div>

                <!-- Topological Bridges Section -->
                <div id="topological-bridges" style="display: none; border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 18px; margin-top: 5px;">
                    <h4 style="font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted, #94a3b8); margin: 0 0 10px 0; font-family: 'Space Grotesk', sans-serif;">
                        Topological Bridges (Encyclopedia Contexts)
                    </h4>
                    <div id="bridges-container" style="display: flex; flex-wrap: wrap; gap: 10px;">
                        <!-- JS populated -->
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- WORKBENCH STAGE 2: Full-Width Symbolic CAS & Limits Laboratory -->
    <div id="stage-cas" class="explainer-tab-pane glass-card" style="display: none; padding: 30px; flex-direction: column; gap: 24px;">
        <div id="cas-limits-card" style="display: flex; flex-direction: column; gap: 20px;">
            <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
                <div>
                    <h3 style="font-size: 1.25rem; color: #ffffff; font-family: 'Space Grotesk', sans-serif; margin: 0 0 4px 0; font-weight: 600; display: flex; align-items: center; gap: 10px;">
                        <span style="display: inline-block; width: 6px; height: 20px; background: #c084fc; border-radius: 3px;"></span>
                        Symbolic CAS &amp; Asymptotic Limits Laboratory
                    </h3>
                    <p style="margin: 0; font-size: 0.9rem; color: #94a3b8;">
                        Compute rigorous limits, asymptotic regimes, and Taylor/Laurent series expansions via SymPy AST symbolic engine.
                    </p>
                </div>
                <span style="font-size: 0.78rem; color: #c084fc; background: rgba(168, 85, 247, 0.12); padding: 5px 12px; border-radius: 6px; font-weight: 600; border: 1px solid rgba(168, 85, 247, 0.3);">
                    SymPy AST Engine Active
                </span>
            </div>

            <!-- Quick Limit Chips Bar -->
            <div>
                <div style="font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted, #94a3b8); margin-bottom: 10px; font-weight: 600;">
                    Automated Physical Edge-Case Presets:
                </div>
                <div id="cas-quick-limits" style="display: flex; flex-wrap: wrap; gap: 10px;">
                    <!-- Populated dynamically -->
                </div>
            </div>

            <!-- Limit Result Display Box -->
            <div id="cas-result-box" style="display: none; background: rgba(15, 23, 42, 0.7); border: 1px solid rgba(168, 85, 247, 0.25); border-radius: 12px; padding: 24px; flex-direction: column; gap: 16px;">
                <div style="display: flex; align-items: center; justify-content: space-between;">
                    <span id="cas-eval-title" style="font-size: 0.88rem; text-transform: uppercase; letter-spacing: 0.05em; color: #c084fc; font-weight: 600;">Limit Reduction</span>
                    <span id="cas-loading-spinner" style="display: none; font-size: 0.8rem; color: var(--accent-default, #64ffda);">Computing AST...</span>
                </div>
                <div id="cas-limit-math" style="font-size: 1.35rem; color: #ffffff; padding: 8px 0; overflow-x: auto;"></div>
                <div id="cas-series-math" style="display: none; border-top: 1px dashed rgba(255, 255, 255, 0.12); padding-top: 16px; font-size: 1.05rem; color: #cbd5e1;"></div>
            </div>
        </div>
    </div>

    <!-- WORKBENCH STAGE 3: Full-Width Derivation Lineage Map -->
    <div id="stage-lineage" class="explainer-tab-pane glass-card" style="display: none; padding: 28px; flex-direction: column; gap: 20px;">
        <div id="knowledge-graph-card" style="display: flex; flex-direction: column; gap: 18px;">
            <div>
                <h3 style="font-size: 1.2rem; text-transform: uppercase; color: var(--accent-default, #64ffda); margin: 0 0 4px 0; letter-spacing: 0.08em; display: flex; align-items: center; gap: 10px; font-family: 'Space Grotesk', sans-serif;">
                    Mathematical Lineage &amp; Derivation Map
                </h3>
                <p style="margin: 0; font-size: 0.86rem; color: #94a3b8;">
                    Explore multi-hop mathematical ancestry, prerequisite foundational laws, and derived component sub-equations.
                </p>
            </div>
            
            <!-- Full-Width Canvas: 620px high -->
            <div id="formula-lineage-graph-canvas" style="height: 620px; width: 100%; position: relative; border-radius: 12px; overflow: hidden;"></div>
            
            <!-- Ancestry and Subcomponent Details -->
            <div id="knowledge-graph-details" style="font-size: 0.95rem; line-height: 1.6; color: #cbd5e1;">
                <!-- JS populated -->
            </div>
        </div>
    </div>
</div>

<!-- Curator Slide-Over Drawer Modal -->
<div id="curator-drawer-overlay" style="display: none; position: fixed; inset: 0; background: rgba(0, 0, 0, 0.6); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); z-index: 9998; transition: opacity 0.3s ease;"></div>
<div id="curator-drawer" style="position: fixed; top: 0; right: -560px; width: 540px; max-width: 95vw; height: 100vh; background: #0b1329; border-left: 1px solid rgba(100, 255, 218, 0.2); z-index: 9999; display: flex; flex-direction: column; box-shadow: -10px 0 40px rgba(0,0,0,0.8); transition: right 0.35s cubic-bezier(0.16, 1, 0.3, 1); box-sizing: border-box;">
    
    <!-- Drawer Header -->
    <div style="padding: 18px 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); display: flex; align-items: center; justify-content: space-between; background: rgba(15, 23, 42, 0.6);">
        <div>
            <div style="display: flex; align-items: center; gap: 8px;">
                <h2 style="margin: 0; font-size: 1.1rem; color: #ffffff; font-family: 'Space Grotesk', sans-serif; font-weight: 600;">Equation Curation Workspace</h2>
                <span id="drawer-user-role-badge" style="font-size: 0.68rem; font-weight: 700; text-transform: uppercase; padding: 2px 7px; border-radius: 4px; background: rgba(100,255,218,0.12); color: var(--accent-default, #64ffda); border: 1px solid rgba(100,255,218,0.3);"></span>
            </div>
            <p id="drawer-formula-id-label" style="margin: 3px 0 0 0; font-size: 0.78rem; color: var(--text-muted, #94a3b8); font-family: 'Fira Code', monospace;">--</p>
        </div>
        <button id="btn-close-curator-drawer" style="background: transparent; border: none; color: #94a3b8; font-size: 1.4rem; cursor: pointer; padding: 4px 8px; border-radius: 4px; transition: color 0.2s;">&times;</button>
    </div>

    <!-- Drawer Navigation Tabs -->
    <div style="display: flex; border-bottom: 1px solid rgba(255, 255, 255, 0.08); background: rgba(3, 7, 18, 0.4);">
        <button class="drawer-tab active" data-tab="edit" style="flex: 1; padding: 10px 12px; background: transparent; border: none; border-bottom: 2px solid var(--accent-default, #64ffda); color: var(--accent-default, #64ffda); font-family: 'Space Grotesk', sans-serif; font-size: 0.82rem; font-weight: 600; cursor: pointer; transition: all 0.2s;">
            Edit &amp; Reference
        </button>
        <button class="drawer-tab" data-tab="preview" style="flex: 1; padding: 10px 12px; background: transparent; border: none; border-bottom: 2px solid transparent; color: #94a3b8; font-family: 'Space Grotesk', sans-serif; font-size: 0.82rem; font-weight: 600; cursor: pointer; transition: all 0.2s;">
            Live Preview
        </button>
        <button class="drawer-tab" data-tab="reviews" style="flex: 1; padding: 10px 12px; background: transparent; border: none; border-bottom: 2px solid transparent; color: #94a3b8; font-family: 'Space Grotesk', sans-serif; font-size: 0.82rem; font-weight: 600; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 6px;">
            <span>Staged Queue</span>
            <span id="drawer-staged-count-badge" style="font-size: 0.65rem; padding: 1px 5px; border-radius: 10px; background: rgba(245, 158, 11, 0.2); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3);">0</span>
        </button>
    </div>

    <!-- Drawer Tab Contents (Scrollable) -->
    <div style="flex: 1; overflow-y: auto; padding: 20px 24px; display: flex; flex-direction: column; gap: 18px;">
        
        <!-- Tab 1: Edit & Reference -->
        <div id="drawer-tab-content-edit" class="drawer-tab-pane" style="display: flex; flex-direction: column; gap: 16px;">
            <div>
                <label style="display: block; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; color: #cbd5e1; margin-bottom: 6px; font-family: 'Space Grotesk', sans-serif;">
                    Formula Title / Identifier
                </label>
                <input id="drawer-field-title" type="text" placeholder="e.g. Poisson's Equation for Electrostatic Potential" style="width: 100%; padding: 8px 12px; background: rgba(3, 7, 18, 0.8); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 6px; color: #ffffff; font-family: 'Space Grotesk', sans-serif; font-size: 0.9rem; box-sizing: border-box; outline: none;">
            </div>

            <div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                    <label style="font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; color: #cbd5e1; font-family: 'Space Grotesk', sans-serif;">
                        LaTeX Equation
                    </label>
                    <div style="display: flex; align-items: center; gap: 6px;">
                        <button id="drawer-btn-fixlatex" type="button" title="Decorrupt TeX syntax, incorporate hint, and sync shard & database" style="padding: 3px 10px; border-radius: 4px; font-size: 0.72rem; font-weight: 600; font-family: 'Space Grotesk', sans-serif; background: rgba(56, 189, 248, 0.15); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.35); cursor: pointer; transition: all 0.2s ease; display: inline-flex; align-items: center; gap: 5px;">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
                            <span>Fix LaTeX</span>
                        </button>
                        <button id="drawer-btn-autodraft" type="button" title="Synthesize draft fields from equation AST" style="padding: 3px 10px; border-radius: 4px; font-size: 0.72rem; font-weight: 600; font-family: 'Space Grotesk', sans-serif; background: rgba(100, 255, 218, 0.1); color: var(--accent-default, #64ffda); border: 1px solid rgba(100, 255, 218, 0.3); cursor: pointer; transition: all 0.2s ease; display: inline-flex; align-items: center; gap: 5px;">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                            <span>Auto-Draft</span>
                        </button>
                    </div>
                </div>
                <textarea id="drawer-latex-input" rows="2" style="width: 100%; padding: 10px 12px; background: rgba(3, 7, 18, 0.8); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 6px; color: #64ffda; font-family: 'Fira Code', monospace; font-size: 0.9rem; box-sizing: border-box; outline: none;"></textarea>
            </div>

            <!-- Action Progress Status Bar (Dynamic) -->
            <div id="drawer-action-progress-container" style="display: none; background: rgba(15, 23, 42, 0.9); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 6px; padding: 10px 14px; flex-direction: column; gap: 6px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span id="drawer-progress-status-text" style="font-size: 0.76rem; color: #38bdf8; font-family: 'Space Grotesk', sans-serif; font-weight: 600; display: flex; align-items: center; gap: 6px;">
                        <span style="display:inline-block; width:8px; height:8px; border:2px solid currentColor; border-right-color:transparent; border-radius:50%; animation:explainer-spin 0.8s linear infinite;"></span>
                        <span id="drawer-progress-status-msg">Processing LaTeX repair...</span>
                    </span>
                    <span id="drawer-progress-percent" style="font-size: 0.74rem; color: #94a3b8; font-family: 'Fira Code', monospace; font-weight: 600;">0%</span>
                </div>
                <div style="width: 100%; height: 4px; background: rgba(255, 255, 255, 0.1); border-radius: 2px; overflow: hidden; position: relative;">
                    <div id="drawer-progress-bar-fill" style="width: 0%; height: 100%; background: linear-gradient(90deg, #38bdf8, #64ffda); border-radius: 2px; transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1); box-shadow: 0 0 8px rgba(56, 189, 248, 0.5);"></div>
                </div>
            </div>

            <div>
                <label style="display: block; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; color: #cbd5e1; margin-bottom: 6px; font-family: 'Space Grotesk', sans-serif;">
                    Pasted Reference Text / Hint
                </label>
                <textarea id="drawer-hint-input" rows="5" placeholder="Paste textbook excerpts, limits analysis, or hints with section headings..." style="width: 100%; padding: 10px 12px; background: rgba(3, 7, 18, 0.8); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 6px; color: #f1f5f9; font-family: sans-serif; font-size: 0.88rem; line-height: 1.4; box-sizing: border-box; outline: none;"></textarea>
                <small style="display: block; font-size: 0.72rem; color: var(--text-muted, #94a3b8); margin-top: 4px;">Supports headers like 'Limiting Cases &amp; Boundaries:', 'Interpretation:', 'Symmetry Origin:'.</small>
            </div>

            <div style="border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 14px;">
                <details style="cursor: pointer;">
                    <summary style="font-size: 0.8rem; font-weight: 600; color: var(--accent-default, #64ffda); font-family: 'Space Grotesk', sans-serif; outline: none;">
                        Advanced: Direct Field Overrides
                    </summary>
                    <div style="display: flex; flex-direction: column; gap: 12px; margin-top: 12px;">
                        <div>
                            <label style="display: block; font-size: 0.72rem; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px;">Conceptual Definition</label>
                            <textarea id="drawer-field-conceptual-definition" rows="3" placeholder="Academic definition of the physical relation..." style="width: 100%; padding: 8px; background: rgba(3,7,18,0.7); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; color: #e2e8f0; font-size: 0.85rem; box-sizing: border-box;"></textarea>
                        </div>
                        <div>
                            <label style="display: block; font-size: 0.72rem; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px;">Intuitive Summary</label>
                            <textarea id="drawer-field-intuitive-summary" rows="2" placeholder="Physical intuition and takeaway..." style="width: 100%; padding: 8px; background: rgba(3,7,18,0.7); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; color: #e2e8f0; font-size: 0.85rem; box-sizing: border-box;"></textarea>
                        </div>
                        <div>
                            <label style="display: block; font-size: 0.72rem; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px;">Interpretation</label>
                            <textarea id="drawer-field-interpretation" rows="3" style="width: 100%; padding: 8px; background: rgba(3,7,18,0.7); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; color: #e2e8f0; font-size: 0.85rem; box-sizing: border-box;"></textarea>
                        </div>
                        <div>
                            <label style="display: block; font-size: 0.72rem; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px;">Symmetry Origin</label>
                            <textarea id="drawer-field-symmetry" rows="3" style="width: 100%; padding: 8px; background: rgba(3,7,18,0.7); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; color: #e2e8f0; font-size: 0.85rem; box-sizing: border-box;"></textarea>
                        </div>
                        <div>
                            <label style="display: block; font-size: 0.72rem; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px;">Limiting Cases &amp; Boundaries</label>
                            <textarea id="drawer-field-limits" rows="3" style="width: 100%; padding: 8px; background: rgba(3,7,18,0.7); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; color: #e2e8f0; font-size: 0.85rem; box-sizing: border-box;"></textarea>
                        </div>
                        <div>
                            <label style="display: block; font-size: 0.72rem; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px;">Step-by-Step Derivations (JSON)</label>
                            <textarea id="drawer-field-derivation-steps" rows="4" placeholder='[{"step": 1, "latex": "...", "rationale": "..."}]' style="width: 100%; padding: 8px; background: rgba(3,7,18,0.7); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; color: #e2e8f0; font-size: 0.82rem; font-family: 'Fira Code', monospace; box-sizing: border-box;"></textarea>
                            <small style="display: block; font-size: 0.7rem; color: #94a3b8; margin-top: 2px;">Array of objects with step (int), latex (str), and rationale (str).</small>
                        </div>
                    </div>
                </details>
            </div>
        </div>

        <!-- Tab 2: Live Preview -->
        <div id="drawer-tab-content-preview" class="drawer-tab-pane" style="display: none; flex-direction: column; gap: 16px;">
            <div style="background: rgba(3, 7, 18, 0.6); border: 1px solid rgba(100, 255, 218, 0.15); border-radius: 8px; padding: 15px;">
                <div style="font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--accent-default, #64ffda); margin-bottom: 8px; font-weight: 600;">Rendered Equation</div>
                <div id="drawer-preview-equation" style="font-size: 1.2rem; min-height: 40px; display: flex; align-items: center; justify-content: center; overflow-x: auto; color: #ffffff;">--</div>
            </div>

            <div style="background: rgba(3, 7, 18, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; padding: 15px;">
                <div style="font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--accent-default, #64ffda); margin-bottom: 8px; font-weight: 600;">Rendered Definition &amp; Summary</div>
                <div id="drawer-preview-definition" style="font-size: 0.9rem; line-height: 1.5; color: #cbd5e1;">--</div>
            </div>

            <div style="background: rgba(3, 7, 18, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; padding: 15px;">
                <div style="font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; color: #94a3b8; margin-bottom: 8px; font-weight: 600;">Rendered Limiting Cases &amp; Boundaries</div>
                <div id="drawer-preview-limits" style="font-size: 0.88rem; line-height: 1.5; color: #cbd5e1;">--</div>
            </div>
        </div>

        <!-- Tab 3: Staged Queue -->
        <div id="drawer-tab-content-reviews" class="drawer-tab-pane" style="display: none; flex-direction: column; gap: 14px;">
            <div id="drawer-reviews-container" style="display: flex; flex-direction: column; gap: 12px;">
                <div style="text-align: center; padding: 30px 10px; color: var(--text-muted, #94a3b8); font-size: 0.85rem;">
                    Loading review queue...
                </div>
            </div>
        </div>

    </div>

    <!-- Drawer Footer Actions -->
    <div style="padding: 16px 24px; border-top: 1px solid rgba(255, 255, 255, 0.08); background: rgba(15, 23, 42, 0.8); display: flex; flex-direction: column; gap: 10px;">
        <div id="drawer-status-alert" style="display: none; padding: 8px 12px; border-radius: 6px; font-size: 0.8rem;"></div>
        
        <div style="display: flex; align-items: center; justify-content: flex-end; gap: 10px;">
            <button id="drawer-btn-suggest" style="padding: 8px 16px; border-radius: 6px; font-size: 0.82rem; font-weight: 600; font-family: 'Space Grotesk', sans-serif; background: rgba(255, 255, 255, 0.05); color: #f1f5f9; border: 1px solid rgba(255, 255, 255, 0.15); cursor: pointer; transition: all 0.2s;">
                Submit for Review
            </button>
            <button id="drawer-btn-apply-direct" style="padding: 8px 16px; border-radius: 6px; font-size: 0.82rem; font-weight: 600; font-family: 'Space Grotesk', sans-serif; background: rgba(100, 255, 218, 0.15); color: var(--accent-default, #64ffda); border: 1px solid rgba(100, 255, 218, 0.4); cursor: pointer; transition: all 0.2s;">
                Apply &amp; Sync Directly
            </button>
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
<script nonce="<?= $nonce ?>">
document.addEventListener('DOMContentLoaded', () => {
    const heroCopyLink = document.getElementById('link-hero-copy-latex');
    if (heroCopyLink) {
        heroCopyLink.addEventListener('click', async (e) => {
            e.preventDefault();
            const input = document.getElementById('latex-input');
            const tex = (input && input.value.trim()) || (window.INITIAL_FORMULA && window.INITIAL_FORMULA.equation) || window.INITIAL_LATEX || '';
            if (!tex) return;
            try {
                await navigator.clipboard.writeText(tex);
                heroCopyLink.textContent = 'Copied';
                heroCopyLink.classList.add('is-copied');
                setTimeout(() => {
                    heroCopyLink.textContent = 'Copy LaTeX';
                    heroCopyLink.classList.remove('is-copied');
                }, 1400);
            } catch (err) {}
        });
    }

    const homeLink = document.getElementById('ee-home-link');
    if (homeLink) {
        homeLink.addEventListener('click', (e) => {
            const placeholder = document.getElementById('explainer-placeholder');
            if (placeholder && placeholder.style.display === 'none' && window.EquationExplainer) {
                e.preventDefault();
                window.EquationExplainer.currentId = null;
                window.EquationExplainer.currentLatex = '';
                window.EquationExplainer.navigationStack = [];
                if (window.EquationExplainer.latexInput) window.EquationExplainer.latexInput.value = '';
                window.EquationExplainer.resetExplanation();
                window.history.pushState({}, '', '/physics/equation-explainer');
            }
        });
    }
});
</script>

