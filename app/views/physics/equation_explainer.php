<?php
// Interactive LaTeX Equation Explainer view
$constantsJson = @file_get_contents(PROJECT_ROOT . '/app/config/content/constants.json') ?: '{}';
?>

<div class="explainer-container">
    <!-- Compact Cosmic Instrument Command Header -->
    <header class="ee-header">
        <div class="ee-header-left">
            <h1>Equation Explainer</h1>
            <p class="ee-tagline">Deconstruct physical identities into constituent variables, inspect step-by-step derivations, and trace the lineage graph.</p>
        </div>
        <div class="ee-header-actions">
            <button type="button" id="btn-header-launchpad" class="ee-action-btn" title="Browse flagship equations or enter a new expression">
                🔍 Launchpad
            </button>
            <button type="button" id="btn-header-random" class="ee-action-btn" title="Load a random verified formula with multi-step proof">
                🎲 Surprise Me
            </button>
            <a href="/physics/universe-graph" class="ee-action-btn ee-action-primary">
                🌌 Universe Graph
            </a>
        </div>
    </header>

    <!-- Math Rendering Box (Full-Width Top Panel with Integrated Title & Curation) -->
    <div id="math-preview-card" class="glass-card math-preview-fullwidth" style="<?= (!empty($formula) || !empty($latex)) ? 'display: block;' : 'display: none;' ?> margin-bottom: 25px; padding: 22px 24px;">
        <!-- Integrated Header: Title, Breadcrumbs, Compiler Status, and Curate Button -->
        <div id="explanation-header-wrapper" style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; flex-wrap: wrap; gap: 12px; border-bottom: 1px solid rgba(255, 255, 255, 0.06); padding-bottom: 14px;">
            <div style="display: flex; flex-direction: column; gap: 5px; min-width: 0; flex: 1;">
                <div id="explainer-breadcrumbs" style="display: none; font-size: 0.8rem; font-family: 'Space Grotesk', sans-serif; color: var(--text-muted, #94a3b8); align-items: center; gap: 6px;"></div>
                <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                    <h2 id="formula-title" style="margin: 0; font-size: 1.45rem; color: #ffffff; font-family: 'Space Grotesk', sans-serif; font-weight: 700;">
                        Selecting Equation...
                    </h2>
                    <span id="compiler-status" style="display: none; font-size: 0.76rem; color: #10b981; align-items: center; gap: 5px; font-family: 'Space Grotesk', sans-serif; font-weight: 500; background: rgba(16, 185, 129, 0.1); padding: 2px 8px; border-radius: 12px; border: 1px solid rgba(16, 185, 129, 0.25);">
                        <span style="width: 6px; height: 6px; background: currentColor; border-radius: 50%; display: inline-block;"></span>
                        Ready
                    </span>
                    <span id="cas-verified-badge" style="display: none; font-size: 0.75rem; color: #38bdf8; align-items: center; gap: 5px; font-family: 'Space Grotesk', sans-serif; font-weight: 600; background: rgba(56, 189, 248, 0.1); padding: 2px 10px; border-radius: 12px; border: 1px solid rgba(56, 189, 248, 0.3); transition: all 0.2s;" title="Symbolically certified for dimensional invariance">
                        <span style="font-size: 0.82rem; color: #38bdf8;">✓</span>
                        <span id="cas-verified-text">CAS Verified</span>
                    </span>
                    <span id="lineage-provenance-badge" style="display: none !important; font-size: 0.74rem; align-items: center; gap: 5px; font-family: 'Space Grotesk', sans-serif; font-weight: 600; padding: 2px 10px; border-radius: 12px; transition: all 0.2s;">
                        <span id="lineage-provenance-icon">✦</span>
                        <span id="lineage-provenance-text">Curated Lineage</span>
                    </span>
                    <span id="record-type-badge" style="display: none; font-size: 0.72rem; color: #c084fc; align-items: center; gap: 4px; font-family: 'Space Grotesk', sans-serif; font-weight: 600; background: rgba(192, 132, 252, 0.1); padding: 2px 9px; border-radius: 12px; border: 1px solid rgba(192, 132, 252, 0.28);" title="Standalone physical symbol, operator, or term definition">
                        <span>𝑆</span>
                        <span>Symbol / Term</span>
                    </span>
                </div>
                <p id="formula-description-subtitle" style="display: none; margin: 2px 0 0 0; font-size: 0.9rem; line-height: 1.45; color: #cbd5e1; max-width: 840px;"></p>
            </div>
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <button type="button" id="btn-hero-copy-latex" class="ee-copy-btn" title="Copy equation LaTeX to clipboard">
                    Copy LaTeX
                </button>
                <?php $canCurate = in_array($currentUser->role ?? 'guest', ['admin', 'curator'], true); ?>
                <button id="btn-open-curator-drawer" style="padding: 6px 14px; border-radius: 6px; font-size: 0.78rem; font-weight: 600; font-family: 'Space Grotesk', sans-serif; background: rgba(100, 255, 218, 0.08); color: var(--accent-default, #64ffda); border: 1px solid rgba(100, 255, 218, 0.3); cursor: pointer; transition: all 0.2s ease; display: <?= $canCurate ? 'inline-flex' : 'none' ?>; align-items: center; gap: 6px;">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    <span id="btn-curator-label">Curate / Suggest Fix</span>
                </button>
                <span id="formula-badge" style="display: none !important; padding: 4px 8px; border-radius: 4px; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; font-family: 'Space Grotesk', sans-serif;"></span>
            </div>
        </div>

        <div id="math-preview-box" 
             style="background: linear-gradient(135deg, rgba(15, 23, 42, 0.5) 0%, rgba(3, 7, 18, 0.8) 100%); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; padding: 36px 24px; min-height: 110px; display: flex; align-items: center; justify-content: center; box-sizing: border-box; position: relative; overflow: hidden; max-width: 100%; width: 100%; min-width: 0;">
            <div id="math-render-target" style="font-size: 1.8rem; color: #ffd700; transition: color 0.2s; margin: 0 auto; line-height: 1.4; width: 100%; max-width: 100%; min-width: 0; text-align: center;">
                <!-- LaTeX rendered here -->
            </div>
        </div>
    </div>

    <!-- Interactive Equation Launchpad (Displayed when no equation is loaded) -->
    <div id="explainer-placeholder" class="glass-card explainer-launchpad" style="<?= (!empty($formula) || !empty($latex)) ? 'display: none;' : 'display: flex;' ?> padding: 28px 28px 26px; margin-bottom: 25px; flex-direction: column; gap: 24px;">
        
        <!-- 1. Search or Compile Any LaTeX Equation Bar -->
        <div class="launchpad-search-section">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 10px;">
                <label for="launchpad-latex-input" style="font-family: 'Space Grotesk', sans-serif; font-size: 0.84rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent-default, #64ffda);">
                    Search Catalog or Paste LaTeX Expression
                </label>
                <span style="font-size: 0.78rem; color: var(--text-muted, #94a3b8);">
                    Search physical formulas by name or enter custom LaTeX
                </span>
            </div>
            <div style="position: relative; display: flex; gap: 10px; align-items: stretch; flex-wrap: wrap;">
                <div style="position: relative; flex: 1; min-width: 260px;">
                    <input type="text"
                           id="launchpad-latex-input"
                           placeholder="Search 'Schrödinger', 'Euler-Lagrange', 'Blackbody', or type LaTeX like E = mc^2..."
                           autocomplete="off"
                           style="width: 100%; height: 46px; padding: 0 16px; background: rgba(3, 7, 18, 0.85); border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 10px; color: #f8fafc; font-family: 'Fira Code', 'Space Grotesk', monospace; font-size: 0.94rem; box-sizing: border-box; outline: none; transition: border-color 0.2s, box-shadow 0.2s;" />
                    <div id="launchpad-autocomplete-dropdown" style="display: none; position: absolute; z-index: 120; left: 0; right: 0; top: calc(100% + 6px); background: rgba(15, 23, 42, 0.98); backdrop-filter: blur(16px); border: 1px solid rgba(100, 255, 218, 0.28); border-radius: 10px; max-height: 320px; overflow-y: auto; box-shadow: 0 14px 40px rgba(0, 0, 0, 0.7);"></div>
                </div>
                <button type="button" id="launchpad-compile-btn" class="launchpad-btn-primary">
                    <span>Analyze Equation</span>
                    <span>&rarr;</span>
                </button>
                <button type="button" id="launchpad-random-btn" class="launchpad-btn-secondary" title="Load a random verified formula with multi-step proof">
                    <span>🎲</span>
                    <span>Surprise Me</span>
                </button>
            </div>
        </div>

        <!-- 2. Curated Flagship Equations Quick-Load Grid -->
        <div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
                <span style="font-family: 'Space Grotesk', sans-serif; font-size: 0.8rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #cbd5e1;">
                    Flagship Identities — Click to Dissect
                </span>
                <span style="font-size: 0.75rem; color: #94a3b8; font-family: 'Space Grotesk', sans-serif;">
                    Includes Multi-Step Proofs &amp; Derivation Lineage
                </span>
            </div>

            <div class="launchpad-examples-grid">
                <button type="button" class="launchpad-example-card" data-formula-id="euler-lagrange-equations-dcda7a85">
                    <span class="launchpad-card-top">
                        <span class="launchpad-card-domain">Analytical Mechanics</span>
                        <span class="launchpad-card-badge">5-Step Proof</span>
                    </span>
                    <span class="launchpad-card-title">Euler–Lagrange Equations</span>
                    <span class="launchpad-card-math">\(\frac{d}{dt}\left(\frac{\partial L}{\partial \dot{q}_i}\right) - \frac{\partial L}{\partial q_i} = 0\)</span>
                </button>

                <button type="button" class="launchpad-example-card" data-formula-id="time-independent-schrodinger-53ae29ae">
                    <span class="launchpad-card-top">
                        <span class="launchpad-card-domain">Quantum Mechanics</span>
                        <span class="launchpad-card-badge">5-Step Proof</span>
                    </span>
                    <span class="launchpad-card-title">Time-Independent Schrödinger Equation</span>
                    <span class="launchpad-card-math">\(\hat{H}|\psi\rangle = E|\psi\rangle\)</span>
                </button>

                <button type="button" class="launchpad-example-card" data-formula-id="schwarzschild-metric">
                    <span class="launchpad-card-top">
                        <span class="launchpad-card-domain">General Relativity</span>
                        <span class="launchpad-card-badge">6-Step Proof</span>
                    </span>
                    <span class="launchpad-card-title">Schwarzschild Spacetime Metric</span>
                    <span class="launchpad-card-math">\(ds^2 = -\left(1 - \frac{2GM}{c^2 r}\right)c^2 dt^2 + \left(1 - \frac{2GM}{c^2 r}\right)^{-1} dr^2 + r^2 d\Omega^2\)</span>
                </button>

                <button type="button" class="launchpad-example-card" data-formula-id="dirac-equation-relativistic">
                    <span class="launchpad-card-top">
                        <span class="launchpad-card-domain">Quantum Field Theory</span>
                        <span class="launchpad-card-badge">Proof + CAS ✓</span>
                    </span>
                    <span class="launchpad-card-title">Relativistic Dirac Equation</span>
                    <span class="launchpad-card-math">\((i\gamma^\mu \partial_\mu - m)\psi = 0\)</span>
                </button>

                <button type="button" class="launchpad-example-card" data-formula-id="local-energy-conservation-in-electromagnetism-7fd769fd">
                    <span class="launchpad-card-top">
                        <span class="launchpad-card-domain">Electrodynamics</span>
                        <span class="launchpad-card-badge">Proof + CAS ✓</span>
                    </span>
                    <span class="launchpad-card-title">Poynting's Theorem (EM Energy Conservation)</span>
                    <span class="launchpad-card-math">\(\frac{\partial u}{\partial t} + \nabla \cdot \mathbf{S} = -\mathbf{J} \cdot \mathbf{E}\)</span>
                </button>

                <button type="button" class="launchpad-example-card" data-formula-id="plancks-law">
                    <span class="launchpad-card-top">
                        <span class="launchpad-card-domain">Thermodynamics &amp; Quantum</span>
                        <span class="launchpad-card-badge">5-Step Proof</span>
                    </span>
                    <span class="launchpad-card-title">Planck's Blackbody Radiation Law</span>
                    <span class="launchpad-card-math">\(B_\nu(\nu, T) = \frac{2h\nu^3}{c^2} \frac{1}{e^{h\nu / k_B T} - 1}\)</span>
                </button>
            </div>
        </div>
    </div>

    <!-- Full-Width Workbench Tab Navigation Bar (Translucent Glass Capsule Dock) -->
    <div style="width: 100%; margin-bottom: 22px;">
        <nav id="explainer-nav-tabs" class="explainer-tabs-dock" style="display: none;" aria-label="Explainer Workbench Stages">
            <button type="button" class="explainer-tab-btn active" data-target="stage-narrative">
                <span class="tab-icon">📖</span> Narrative &amp; Breakdown
            </button>
            <!-- Preserved for future expansion: Symbolic CAS & Limits Laboratory -->
            <button type="button" class="explainer-tab-btn" data-target="stage-cas" style="display: none;">
                <span class="tab-icon">⚙️</span> Symbolic CAS &amp; Limits
            </button>
            <button type="button" class="explainer-tab-btn" data-target="stage-lineage">
                <span class="tab-icon">🌌</span> Derivation Lineage Map
            </button>
        </nav>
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
                            <option value="thermodynamics">Thermodynamics</option>
                            <option value="electromagnetism">Electromagnetism</option>
                            <option value="quantum_mechanics">Quantum &amp; Particle Physics</option>
                            <option value="fluid_dynamics">Fluid Dynamics &amp; Continuum</option>
                            <option value="optics">Optics &amp; Wave Physics</option>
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
                                <span style="font-size: 1.05rem;">📐</span>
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
            <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
                <div>
                    <h3 style="font-size: 1.25rem; text-transform: uppercase; color: var(--accent-default, #64ffda); margin: 0 0 4px 0; letter-spacing: 0.08em; display: flex; align-items: center; gap: 10px; font-family: 'Space Grotesk', sans-serif;">
                        🌌 Mathematical Lineage &amp; Derivation Map
                    </h3>
                    <p style="margin: 0; font-size: 0.88rem; color: #94a3b8;">
                        Explore multi-hop mathematical ancestry, prerequisite foundational laws, and derived component sub-equations.
                    </p>
                </div>
                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                    <span class="ee-edge-key" aria-label="Edge Provenance Key">
                        <span class="ee-key-item" title="Curated or CAS-verified derivation"><span class="ee-line ee-line-solid"></span>Verified</span>
                        <span class="ee-key-item" title="Heuristic / inferred connection"><span class="ee-line ee-line-dashed"></span>Heuristic</span>
                    </span>
                    <button type="button" id="btn-lineage-verified-only" class="ee-action-btn ee-verified-toggle" aria-pressed="false" title="Show only curated and CAS-verified derivations">
                        <span class="ee-verified-dot"></span>
                        <span>Verified Only</span>
                    </button>
                    <a id="btn-lineage-open-universe" href="/physics/universe-graph" class="ee-action-btn">
                        <span>🌌 Open in Universe Graph</span>
                    </a>
                    <button type="button" id="btn-lineage-fullscreen" class="ee-action-btn ee-action-primary">
                        <span>⛶ Full Screen Map</span>
                    </button>
                </div>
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
            ✏️ Edit &amp; Reference
        </button>
        <button class="drawer-tab" data-tab="preview" style="flex: 1; padding: 10px 12px; background: transparent; border: none; border-bottom: 2px solid transparent; color: #94a3b8; font-family: 'Space Grotesk', sans-serif; font-size: 0.82rem; font-weight: 600; cursor: pointer; transition: all 0.2s;">
            👁️ Live Preview
        </button>
        <button class="drawer-tab" data-tab="reviews" style="flex: 1; padding: 10px 12px; background: transparent; border: none; border-bottom: 2px solid transparent; color: #94a3b8; font-family: 'Space Grotesk', sans-serif; font-size: 0.82rem; font-weight: 600; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 6px;">
            <span>📋 Staged Queue</span>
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
                ⚡ Apply &amp; Sync Directly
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
    const heroCopyBtn = document.getElementById('btn-hero-copy-latex');
    if (heroCopyBtn) {
        heroCopyBtn.addEventListener('click', async () => {
            const input = document.getElementById('latex-input');
            const tex = (input && input.value.trim()) || (window.INITIAL_FORMULA && window.INITIAL_FORMULA.equation) || window.INITIAL_LATEX || '';
            if (!tex) return;
            try {
                await navigator.clipboard.writeText(tex);
                heroCopyBtn.textContent = '✓ Copied';
                heroCopyBtn.classList.add('is-copied');
                setTimeout(() => {
                    heroCopyBtn.textContent = 'Copy LaTeX';
                    heroCopyBtn.classList.remove('is-copied');
                }, 1400);
            } catch (e) {}
        });
    }

    const headerRandomBtn = document.getElementById('btn-header-random');
    if (headerRandomBtn) {
        headerRandomBtn.addEventListener('click', () => {
            const launchpadRandom = document.getElementById('launchpad-random-btn');
            if (launchpadRandom) launchpadRandom.click();
        });
    }

    const headerLaunchpadBtn = document.getElementById('btn-header-launchpad');
    if (headerLaunchpadBtn) {
        headerLaunchpadBtn.addEventListener('click', () => {
            const placeholder = document.getElementById('explainer-placeholder');
            const previewCard = document.getElementById('math-preview-card');
            const navTabs = document.getElementById('explainer-nav-tabs');
            const stages = document.querySelectorAll('.explainer-tab-pane');
            if (placeholder) {
                const isHidden = placeholder.style.display === 'none';
                placeholder.style.display = isHidden ? 'flex' : 'none';
                if (isHidden) {
                    if (previewCard) previewCard.style.display = 'none';
                    if (navTabs) navTabs.style.display = 'none';
                    stages.forEach(s => { s.style.display = 'none'; });
                    const searchInput = document.getElementById('launchpad-latex-input');
                    if (searchInput) searchInput.focus();
                } else if (previewCard) {
                    previewCard.style.display = 'block';
                    if (navTabs) navTabs.style.display = 'inline-flex';
                    const activeStage = document.getElementById('stage-narrative');
                    if (activeStage) activeStage.style.display = 'grid';
                }
            }
        });
    }
});
</script>

