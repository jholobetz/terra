<?php
// Lab Tools Landing Page view — Unified Physics Laboratory & Analytical Directory
$formattedFormulas = number_format((int)($total_formulas ?? 14571));
?>

<div class="lt-page lab-tools-container">
    <!-- 1. OPEN EDITORIAL MASTHEAD -->
    <header class="lt-masthead lab-command-header">
        <div class="lt-masthead-copy">
            <span class="lt-kicker">Symbolic CAS &middot; Multi-Formalism Workbenches</span>
            <h1 class="lt-title lab-command-title">The Unified Physics Laboratory</h1>
            <p class="lt-subtitle lab-command-tagline">
                Real-time symplectic and quantum solvers coupled to live SymPy Computer Algebra proofs, continuous Noether symmetries, and tensor-form dualities.
            </p>
        </div>
        <div class="lt-masthead-actions">
            <a href="/physics/simulations" class="lt-nav-link">Simulations Observatory &rarr;</a>
            <a href="/physics/universe-graph" class="lt-nav-link lt-nav-link--accent">Universe Graph &rarr;</a>
        </div>
    </header>

    <!-- 2. SPLIT-RAIL PHYSICS COCKPIT & UNCOVERED COSMIC ARENA -->
    <section class="cockpit-crucible-section" aria-label="Interactive Multi-Prism Physics Cockpit">
        <div class="cockpit-split-layout">
            <!-- Left Rail: Crucible Active Physical System Selector -->
            <aside class="crucible-bar" aria-label="Physical System Selector">
                <div class="crucible-label-group">
                    <span class="crucible-badge">System Crucible</span>
                    <span class="crucible-hint">6 Systems</span>
                </div>
                <div class="crucible-systems-container">
                    <button type="button" class="crucible-system-pill active" data-system="sho">
                        <span class="pill-icon" aria-hidden="true">q</span>
                        <span class="pill-body">
                            <span class="pill-text">Harmonic Oscillator</span>
                            <span class="pill-sub">Quadratic V(q)</span>
                        </span>
                    </button>
                    <button type="button" class="crucible-system-pill" data-system="relativistic">
                        <span class="pill-icon" aria-hidden="true">&gamma;</span>
                        <span class="pill-body">
                            <span class="pill-text">Relativistic Particle</span>
                            <span class="pill-sub">Lorentz Boost</span>
                        </span>
                    </button>
                    <button type="button" class="crucible-system-pill" data-system="chaos">
                        <span class="pill-icon" aria-hidden="true">&theta;</span>
                        <span class="pill-body">
                            <span class="pill-text">Double Pendulum</span>
                            <span class="pill-sub">RK4 Chaos</span>
                        </span>
                    </button>
                    <button type="button" class="crucible-system-pill" data-system="em_field">
                        <span class="pill-icon" aria-hidden="true">A</span>
                        <span class="pill-body">
                            <span class="pill-text">Charged Particle</span>
                            <span class="pill-sub">Gauge Vector A</span>
                        </span>
                    </button>
                    <button type="button" class="crucible-system-pill" data-system="quantum_barrier">
                        <span class="pill-icon" aria-hidden="true">&psi;</span>
                        <span class="pill-body">
                            <span class="pill-text">Quantum Tunneling</span>
                            <span class="pill-sub">Wave Packet</span>
                        </span>
                    </button>
                    <button type="button" class="crucible-system-pill" data-system="central_force">
                        <span class="pill-icon" aria-hidden="true">r</span>
                        <span class="pill-body">
                            <span class="pill-text">Schwarzschild Orbit</span>
                            <span class="pill-sub">ISCO Collapse</span>
                        </span>
                    </button>
                </div>
            </aside>

            <!-- Right Stage: Multi-Prism Tabs + 100% Uncovered Canvas + Docked Console -->
            <div class="cockpit-stage-col">
                <div class="prism-selector-bar">
                    <div class="prism-tabs" role="tablist" aria-label="Theoretical Formalism Prisms">
                        <button type="button" class="prism-tab active" data-prism="variational">
                            <span class="prism-title">Variational &amp; Phase</span>
                            <span class="prism-sub">Lagrangian &harr; Hamiltonian</span>
                        </button>
                        <button type="button" class="prism-tab" data-prism="noether">
                            <span class="prism-title">Symmetries &amp; Currents</span>
                            <span class="prism-sub">Noether Invariants</span>
                        </button>
                        <button type="button" class="prism-tab" data-prism="quantum">
                            <span class="prism-title">Quantum Correspondence</span>
                            <span class="prism-sub">Ehrenfest Transition</span>
                        </button>
                        <button type="button" class="prism-tab" data-prism="rosetta">
                            <span class="prism-title">Rosetta Formalisms</span>
                            <span class="prism-sub">Vectors &harr; Tensors &harr; Forms</span>
                        </button>
                        <button type="button" class="prism-tab" data-prism="dimensions">
                            <span class="prism-title">Dimensional Homogeneity</span>
                            <span class="prism-sub">SI Balance &amp; Units</span>
                        </button>
                    </div>
                </div>

                <!-- Pure Uncovered Canvas Viewport (0 floating overlays) -->
                <div class="cosmic-stage-card cockpit-stage-card">
                    <div class="arena-canvas-container">
                        <canvas id="cosmic-arena-canvas"></canvas>
                    </div>

                    <!-- Docked Uncovered Status & Live Telemetry Strip -->
                    <div class="arena-telemetry-strip">
                        <div class="arena-status-cluster">
                            <span id="arena-live-dot" class="arena-live-dot" aria-hidden="true"></span>
                            <span id="arena-status-badge" class="arena-status-badge">HAMILTONIAN CONSERVED</span>
                        </div>

                        <div class="arena-telemetry-right">
                            <div class="arena-telemetry-hud" aria-live="polite">
                                <span class="telemetry-cell">
                                    <span class="telem-label telem-label--q">Coordinate q</span>
                                    <strong class="telem-val" id="telem-q">0.00</strong>
                                </span>
                                <span class="telemetry-cell">
                                    <span class="telem-label telem-label--p">Momentum p</span>
                                    <strong class="telem-val" id="telem-p">0.00</strong>
                                </span>
                                <span class="telemetry-cell">
                                    <span class="telem-label telem-label--v">Potential V</span>
                                    <strong class="telem-val" id="telem-v">0.00</strong>
                                </span>
                                <span class="telemetry-cell">
                                    <span class="telem-label telem-label--e">Total Energy E</span>
                                    <strong class="telem-val" id="telem-e">0.00</strong>
                                </span>
                            </div>

                            <button type="button" id="arena-sound-toggle" class="arena-icon-btn" title="Toggle Harmonic Tone Audio" aria-label="Toggle Harmonic Tone Audio">
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                                    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
                                </svg>
                                <span>Audio</span>
                            </button>
                        </div>
                    </div>

                    <!-- Mathematical Scaffolding, SymPy CAS & Live Control Console -->
                    <div class="arena-console-bar">
                        <div class="arena-math-col">
                            <div class="math-banner-header">
                                <span class="console-label">Governing Physical Manifold</span>
                                <span class="color-legend">
                                    <span><i class="dot-q"></i> q: Coord</span>
                                    <span><i class="dot-p"></i> p: Momentum</span>
                                    <span><i class="dot-v"></i> V: Field</span>
                                </span>
                            </div>
                            <div id="arena-equation-display" class="arena-equation-display">
                                <!-- MathJax typeset dynamically -->
                            </div>

                            <!-- SymPy CAS Integrated Console Inset -->
                            <div id="cockpit-cas-console" class="cockpit-cas-console">
                                <!-- Loaded dynamically via SymPy CAS REST API -->
                            </div>
                        </div>

                        <div class="arena-controls-col">
                            <div class="arena-slider-wrapper">
                                <div class="slider-header-line">
                                    <label for="arena-param-slider" id="arena-param-label" class="param-title">Parameter Dial</label>
                                    <span id="arena-param-val" class="param-value">1.00</span>
                                </div>
                                <input type="range" id="arena-param-slider" class="arena-range-slider" min="0.2" max="2.0" step="0.05" value="1.0">
                            </div>

                            <div class="arena-action-buttons">
                                <button type="button" id="arena-play-pause" class="arena-btn">
                                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>
                                    Pause
                                </button>
                                <button type="button" id="arena-reset" class="arena-btn">
                                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg>
                                    Reset
                                </button>
                                <a id="arena-deep-link" href="/physics/legendre-transformer" class="arena-launch-btn">
                                    Inspect in Analytical Mechanics Workbench &rarr;
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Integrated 3-Column "What-If?" Cockpit Regime Strip -->
        <div class="lt-challenges-strip" aria-label="Interactive Physical Extreme Presets">
            <div class="lt-challenges-head">
                <span class="lt-kicker">Interactive Cockpit Regimes</span>
                <span class="lt-challenges-sub">Load extreme boundary regimes directly into the live arena above</span>
            </div>
            <div class="challenges-grid">
                <div class="challenge-card lt-challenge-row" data-regime="symmetry">
                    <div class="lt-challenge-top">
                        <span class="challenge-badge challenge-badge--amber">01 &middot; Symmetry &amp; Invariance</span>
                        <button type="button" class="challenge-action-btn" data-target-mode="noether" data-target-val="0.55">
                            Load Regime &rarr;
                        </button>
                    </div>
                    <h3>The Symmetry Thief</h3>
                    <p>Perturb time-translation invariance in the oscillator potential to trigger non-vanishing \(\partial \mathcal{L}/\partial t \neq 0\) and watch Noether energy conservation break live.</p>
                </div>

                <div class="challenge-card lt-challenge-row" data-regime="quantum">
                    <div class="lt-challenge-top">
                        <span class="challenge-badge challenge-badge--cyan">02 &middot; Quantum Transitions</span>
                        <button type="button" class="challenge-action-btn" data-target-mode="quantum" data-target-val="1.8">
                            Load Regime &rarr;
                        </button>
                    </div>
                    <h3>The Quantum Escape</h3>
                    <p>Lower the potential barrier \(V_0\) until an incident Gaussian wave packet splits into a reflected standing fringe and an evanescent tunneling wave with \(&gt;25\%\) transmission.</p>
                </div>

                <div class="challenge-card lt-challenge-row" data-regime="relativity">
                    <div class="lt-challenge-top">
                        <span class="challenge-badge challenge-badge--rose">03 &middot; Relativistic Limits</span>
                        <button type="button" class="challenge-action-btn" data-target-mode="collapse" data-target-val="3.2">
                            Load Regime &rarr;
                        </button>
                    </div>
                    <h3>The Gravitational Crunch</h3>
                    <p>Increase gravitational coupling \(G / G_0\) past the innermost stable circular orbit (\(r_{\text{ISCO}} = 6GM/c^2\)) where the effective potential barrier vanishes.</p>
                </div>
            </div>
        </div>
    </section>

    <!-- 3. OPEN 2-COLUMN EDITORIAL DIRECTORY: FLAGSHIP ANALYTICAL ENGINES -->
    <section class="lt-directory-section" aria-labelledby="lt-engines-heading">
        <div class="lt-section-head">
            <div class="lt-section-title-wrap">
                <span class="lt-section-num">01</span>
                <h2 id="lt-engines-heading" class="lt-section-title">Flagship Analytical Engines</h2>
            </div>
            <span class="lt-section-caption">SymPy CAS solvers, continuous Lie symmetries, and derivation manifold mappers</span>
        </div>

        <div class="lt-ledger-grid">
            <a href="/physics/legendre-transformer" class="lt-ledger-row" data-accent="theoretical">
                <div class="lt-row-head">
                    <div class="lt-row-title-wrap">
                        <span class="lt-row-icon" aria-hidden="true">
                            <svg viewBox="0 0 100 100">
                                <path d="M 20 80 L 80 20" stroke="currentColor" stroke-width="1.4" opacity="0.35"/>
                                <path d="M 20 20 L 80 80" stroke="currentColor" stroke-width="1.4" opacity="0.35"/>
                                <circle cx="50" cy="50" r="16" fill="none" stroke="currentColor" stroke-width="2.2"/>
                                <line x1="50" y1="18" x2="50" y2="82" stroke="currentColor" stroke-width="1.6"/>
                                <line x1="18" y1="50" x2="82" y2="50" stroke="currentColor" stroke-width="1.6"/>
                            </svg>
                        </span>
                        <h3 class="lt-row-title">The Analytical Mechanics Workbench</h3>
                    </div>
                    <span class="lt-row-meta">SymPy CAS &middot; Legendre Duality</span>
                </div>
                <p class="lt-row-desc">Compute canonical momenta \(p_i = \partial L/\partial \dot{q}_i\), verify Hessian non-singularity \(\det(W_{ij}) \neq 0\), invert generalized velocities symbolically, and derive Hamilton's equations across 10 presets.</p>
            </a>

            <a href="/physics/noethers-vault" class="lt-ledger-row" data-accent="theoretical">
                <div class="lt-row-head">
                    <div class="lt-row-title-wrap">
                        <span class="lt-row-icon" aria-hidden="true">
                            <svg viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="32" fill="none" stroke="currentColor" stroke-dasharray="4 4" stroke-width="1.4" opacity="0.45"/>
                                <path d="M 50 16 A 34 34 0 0 1 84 50" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.4"/>
                                <circle cx="50" cy="50" r="5" fill="currentColor"/>
                            </svg>
                        </span>
                        <h3 class="lt-row-title">The Symmetry Playground (Noether's Vault)</h3>
                    </div>
                    <span class="lt-row-meta">Lie Groups &middot; Conserved Currents</span>
                </div>
                <p class="lt-row-desc">Trace continuous Lie group invariances directly to conserved Noether currents \(\partial_\mu J^\mu = 0\), mapping spacetime translations, \(SO(3)\) rotations, Lorentz boosts, and \(U(1)\) gauge phase.</p>
            </a>

            <a href="/physics/correspondence-workspace" class="lt-ledger-row" data-accent="quantum">
                <div class="lt-row-head">
                    <div class="lt-row-title-wrap">
                        <span class="lt-row-icon" aria-hidden="true">
                            <svg viewBox="0 0 100 100">
                                <path d="M 14 50 Q 25 20, 36 50 T 58 50 T 86 50" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                                <circle cx="50" cy="50" r="32" fill="none" stroke="currentColor" stroke-dasharray="3 3" stroke-width="1.2" opacity="0.4"/>
                            </svg>
                        </span>
                        <h3 class="lt-row-title">The Quantum-to-Classical Bridge</h3>
                    </div>
                    <span class="lt-row-meta">Ehrenfest &middot; Wigner Phase Flow</span>
                </div>
                <p class="lt-row-desc">Cross the semiclassical boundary \(\hbar \to 0\) via Ehrenfest's theorem \(d\langle p\rangle/dt = -\langle \nabla V\rangle\), contrasting classical trajectories against dispersive wave packets and Wigner quasi-probabilities.</p>
            </a>

            <a href="/physics/anthropic-tuner" class="lt-ledger-row" data-accent="astrophysics">
                <div class="lt-row-head">
                    <div class="lt-row-title-wrap">
                        <span class="lt-row-icon" aria-hidden="true">
                            <svg viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="11" fill="none" stroke="currentColor" stroke-width="2"/>
                                <circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" stroke-dasharray="4 4" stroke-width="1.2" opacity="0.45"/>
                                <ellipse cx="50" cy="50" rx="36" ry="13" fill="none" stroke="currentColor" stroke-width="1.4" transform="rotate(-28 50 50)"/>
                            </svg>
                        </span>
                        <h3 class="lt-row-title">The Multiverse Creator (Anthropic Tuner)</h3>
                    </div>
                    <span class="lt-row-meta">Fundamental Constants &middot; Stability</span>
                </div>
                <p class="lt-row-desc">Perturb dimensionless couplings and fundamental constants (\(G, c, \hbar, \alpha\)) to benchmark Bohr radii, triple-alpha nucleosynthesis windows, stellar lifetimes, and cosmic horizon bounds.</p>
            </a>

            <a href="/physics/notation-toggle" class="lt-ledger-row" data-accent="relativity">
                <div class="lt-row-head">
                    <div class="lt-row-title-wrap">
                        <span class="lt-row-icon" aria-hidden="true">
                            <svg viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" stroke-width="1.3" opacity="0.4"/>
                                <line x1="50" y1="50" x2="50" y2="20" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"/>
                                <line x1="50" y1="50" x2="80" y2="50" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"/>
                                <path d="M 50 50 Q 65 35, 72 22" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.2"/>
                            </svg>
                        </span>
                        <h3 class="lt-row-title">The Rosetta Stone of Physics</h3>
                    </div>
                    <span class="lt-row-meta">Vectors &middot; Tensors &middot; Differential Forms</span>
                </div>
                <p class="lt-row-desc">Translate Maxwell, Einstein, Schrödinger, and Dirac field equations seamlessly across 3D Gibbs vector calculus, 4D covariant spacetime tensors (\(\partial_\nu F^{\mu\nu} = \mu_0 J^\mu\)), and Cartan exterior forms (\(dF = 0\)).</p>
            </a>

            <a href="/physics/universe-graph" class="lt-ledger-row" data-accent="math">
                <div class="lt-row-head">
                    <div class="lt-row-title-wrap">
                        <span class="lt-row-icon" aria-hidden="true">
                            <svg viewBox="0 0 100 100">
                                <line x1="28" y1="28" x2="50" y2="54" stroke="currentColor" stroke-width="1.8" opacity="0.5"/>
                                <line x1="72" y1="28" x2="50" y2="54" stroke="currentColor" stroke-width="1.8" opacity="0.5"/>
                                <line x1="50" y1="54" x2="32" y2="80" stroke="currentColor" stroke-width="1.8" opacity="0.5"/>
                                <line x1="50" y1="54" x2="68" y2="80" stroke="currentColor" stroke-width="1.8" opacity="0.5"/>
                                <circle cx="28" cy="28" r="6" fill="currentColor"/>
                                <circle cx="72" cy="28" r="6" fill="currentColor"/>
                                <circle cx="50" cy="54" r="8" fill="none" stroke="currentColor" stroke-width="2.2"/>
                            </svg>
                        </span>
                        <h3 class="lt-row-title">Physics Universe Graph</h3>
                    </div>
                    <span class="lt-row-meta"><?= $formattedFormulas ?> Formulas &middot; Derivation DAG</span>
                </div>
                <p class="lt-row-desc">Navigate the loop-free mathematical derivation Directed Acyclic Graph across <?= $formattedFormulas ?> canonical identities with Dijkstra shortest-path lineage tracing between foundational axioms and emergent laws.</p>
            </a>

            <a href="/physics/equation-explainer" class="lt-ledger-row" data-accent="quantum">
                <div class="lt-row-head">
                    <div class="lt-row-title-wrap">
                        <span class="lt-row-icon" aria-hidden="true">
                            <svg viewBox="0 0 100 100">
                                <circle cx="44" cy="44" r="22" fill="none" stroke="currentColor" stroke-width="2"/>
                                <line x1="60" y1="60" x2="84" y2="84" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
                            </svg>
                        </span>
                        <h3 class="lt-row-title">The Equation Explainer</h3>
                    </div>
                    <span class="lt-row-meta">LaTeX AST &middot; Dimensional Prover</span>
                </div>
                <p class="lt-row-desc">Dissect any canonical formula or raw LaTeX expression into base variables, SI dimensional homogeneity signatures, asymptotic boundary limits, multi-step proofs, and parent-child derivation links.</p>
            </a>

            <a href="/physics/simulations" class="lt-ledger-row" data-accent="classical">
                <div class="lt-row-head">
                    <div class="lt-row-title-wrap">
                        <span class="lt-row-icon" aria-hidden="true">
                            <svg viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" stroke-dasharray="4 4" stroke-width="1.3" opacity="0.4"/>
                                <ellipse cx="50" cy="50" rx="36" ry="15" fill="none" stroke="currentColor" stroke-width="1.8" transform="rotate(-18 50 50)"/>
                                <circle cx="17" cy="41" r="5" fill="currentColor"/>
                            </svg>
                        </span>
                        <h3 class="lt-row-title">The Simulations Observatory</h3>
                    </div>
                    <span class="lt-row-meta">17 Solvers &middot; RK4 &amp; WebGL2 GPU</span>
                </div>
                <p class="lt-row-desc">Launch 17 interactive numerical solvers including a 60fps WebGL2 Kerr black hole null-geodesic raytracer, symplectic N-body choreographies, FDTD Schrödinger tunneling, and Navier–Stokes vortex wakes.</p>
            </a>
        </div>
    </section>

    <!-- 4. OPEN 2-COLUMN EDITORIAL DIRECTORY: PHYSICAL REGISTERS & REFERENCE STANDARDS -->
    <section class="lt-directory-section" aria-labelledby="lt-registers-heading">
        <div class="lt-section-head">
            <div class="lt-section-title-wrap">
                <span class="lt-section-num">02</span>
                <h2 id="lt-registers-heading" class="lt-section-title">Physical Registers &amp; Reference Standards</h2>
            </div>
            <span class="lt-section-caption">Exact SI constants, dimensional groupings, and covariant notation lexicons</span>
        </div>

        <div class="lt-ledger-grid">
            <a href="/physics/constants" class="lt-ledger-row" data-accent="thermodynamics">
                <div class="lt-row-head">
                    <div class="lt-row-title-wrap">
                        <span class="lt-row-icon" aria-hidden="true">
                            <svg viewBox="0 0 100 100">
                                <rect x="20" y="20" width="60" height="60" rx="8" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.45"/>
                                <path d="M 38 28 L 38 72 M 30 40 L 52 40 M 38 52 Q 56 42, 58 60 L 58 72" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                            </svg>
                        </span>
                        <h3 class="lt-row-title">Fundamental Physical Constants</h3>
                    </div>
                    <span class="lt-row-meta">CODATA &middot; Exact SI Definitions</span>
                </div>
                <p class="lt-row-desc">Reference exact 2019 SI defining constants (\(c, h, e, k_B, N_A\)), measured gravitational and electroweak couplings (\(G, \alpha, G_F\)), relative uncertainties, and Planck-scale natural units.</p>
            </a>

            <a href="/physics/symbols" class="lt-ledger-row" data-accent="philosophy">
                <div class="lt-row-head">
                    <div class="lt-row-title-wrap">
                        <span class="lt-row-icon" aria-hidden="true">
                            <svg viewBox="0 0 100 100">
                                <polygon points="50,22 23,72 77,72" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                                <circle cx="50" cy="22" r="3.5" fill="currentColor"/>
                            </svg>
                        </span>
                        <h3 class="lt-row-title">Symbols &amp; Manifold Lexicon</h3>
                    </div>
                    <span class="lt-row-meta">Tensor Indices &middot; Differential Operators</span>
                </div>
                <p class="lt-row-desc">Consult standard symbol conventions across all 14 domains, including East-Coast Lorentzian metric indices (\(\eta_{\mu\nu}\)), d'Alembertian wave operators (\(\Box\)), Christoffel connections (\(\Gamma^\mu_{\alpha\beta}\)), and Lie commutators.</p>
            </a>
        </div>
    </section>
</div>

<script src="/js/scrubbable_math.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/scrubbable_math.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
<script src="/js/lab_cockpit.js?v=<?= @filemtime(PROJECT_ROOT . '/public/js/lab_cockpit.js') ?: 1 ?>" nonce="<?= $nonce ?>" defer></script>
