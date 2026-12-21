<?php
/**
 * Topic Hub — Unified Homepage-Aligned Theme Blueprint
 * 1. Clean Masthead (title only, zero eyebrow/link/intro clutter).
 * 2. 100% Full-Width Playable Axiom Canvas + Sleek 2-Row Horizontal Control Deck Underneath.
 * 3. Independent Up-Down Stackable Chapter Accordions (01 open by default, 2-column treatise grids).
 * 4. Domain-Tailored Computational Lab Gallery (matching Homepage Section 04 hover-to-ignite plates).
 */

require_once __DIR__ . '/_topic_icons.php';

$meta = get_topic_icon_and_class($slug);
$theme = $meta['theme'] ?? 'default';

$playableConfigs = [
    'relativity' => [
        'axiom_title' => 'Einstein Light-Clock, Lorentz Contraction & Minkowski Cone',
        'formula_id' => 'lorentz-factor-exact',
        'latex' => 'ds^2 = -c^2 dt^2 + dx^2, \\quad \\gamma = \\frac{1}{\\sqrt{1 - v^2/c^2}}',
        'param_label' => 'Relative Frame Velocity',
        'param_symbol' => 'v / c',
        'min' => '0.00',
        'max' => '0.99',
        'step' => '0.005',
        'default' => '0.60',
        'default_display' => '0.600 c (γ = 1.25)',
        'hint' => 'Drag worldline ct\' or vessel to boost v/c, click vessel for Bow/Stern simultaneity flash, or drag event E(x, ct)',
        'prompt' => 'Because light speed c is invariant, the moving ship’s photon traces a longer diagonal sawtooth path—slowing its ticks (Δt = γΔτ) while its hull Lorentz-contracts (L = L₀/γ); fire a Bow/Stern simultaneity flash or drag event E(x, ct) across the 45° Minkowski light cone.',
        'stops' => [
            ['val' => '0.00', 'label' => '0.00 Rest Frame (γ = 1.00)'],
            ['val' => '0.60', 'label' => '0.60 Relativistic (γ = 1.25)'],
            ['val' => '0.866', 'label' => '0.866 Half-Scale (γ = 2.00)'],
            ['val' => '0.985', 'label' => '0.985 Ultra-Relativistic (γ = 5.80)'],
        ],
    ],
    'fluids-nonlinear' => [
        'axiom_title' => 'Navier–Stokes Wake & Hopf Vortex Bifurcation',
        'formula_id' => 'navier-stokes-momentum-viscous-form-7b93eee6',
        'latex' => '\\rho \\frac{D\\mathbf{u}}{Dt} = -\\nabla p + \\mu \\nabla^2 \\mathbf{u}, \\quad \\mathrm{Re} = \\frac{\\rho U D}{\\mu}',
        'param_label' => 'Reynolds Number',
        'param_symbol' => 'Re',
        'min' => '5',
        'max' => '280',
        'step' => '1',
        'default' => '155',
        'hint' => 'Drag cylinder obstacle or click/drag in flow to inject tracer dye',
        'prompt' => 'Sweep Re across the critical Hopf bifurcation (Re ≈ 47) to watch attached Föppl eddies destabilize into a von Kármán vortex street and birth a nonlinear lift limit cycle; drag the cylinder or inject dye anywhere in the stream.',
        'stops' => [
            ['val' => '8', 'label' => 'Re 8 Creeping Laminar'],
            ['val' => '32', 'label' => 'Re 32 Twin Standing Eddies'],
            ['val' => '55', 'label' => 'Re 55 Hopf Onset (Re_c ≈ 47)'],
            ['val' => '185', 'label' => 'Re 185 Von Kármán Street'],
        ],
    ],
    'quantum-physics' => [
        'axiom_title' => 'Single-Quantum Double-Slit & Which-Way Collapse',
        'formula_id' => 'quantum-interference-law-99264ac0',
        'latex' => 'P(x) = |\\psi_1 + \\psi_2|^2 = P_1 + P_2 + 2\\text{Re}(\\psi_1^* \\psi_2)',
        'param_label' => 'Which-Way Path Detector',
        'param_symbol' => 'D (0% → 100%)',
        'min' => '0.00',
        'max' => '1.00',
        'step' => '0.01',
        'default' => '0.00',
        'default_display' => '0% (Unobserved)',
        'hint' => 'Drag slit jaws to vary spacing d, click which-way sensor at slits, or click source to burst quanta',
        'prompt' => 'Individual electrons hit the phosphor screen one pinpoint dot at a time yet assemble into 2 Re(ψ₁*ψ₂) interference fringes; dial up which-way path measurement D (or click the slit sensor) to collapse fringes into two classical P₁ + P₂ piles.',
        'stops' => [
            ['val' => '0.00', 'label' => '0% Pure Superposition'],
            ['val' => '0.45', 'label' => '45% Weak Measurement'],
            ['val' => '0.80', 'label' => '80% Strong Decoherence'],
            ['val' => '1.00', 'label' => '100% Which-Way Collapse'],
        ],
    ],
    'classical-mechanics' => [
        'axiom_title' => 'Symplectic Phase Manifold & Separatrix',
        'formula_id' => 'nonlinear-pendulum-hamiltonian',
        'latex' => 'H(\\theta, p) = \\frac{p^2}{2m\\ell^2} - mg\\ell\\cos\\theta',
        'param_label' => 'Normalized Energy',
        'param_symbol' => 'E / mgℓ',
        'min' => '-1.00',
        'max' => '1.80',
        'step' => '0.005',
        'default' => '0.985',
        'default_display' => '+0.985',
        'hint' => 'Drag pendulum bob or click anywhere in (θ, p) phase space',
        'prompt' => 'Drag the pendulum bob or click any (θ, p) state to launch an orbit and watch a Liouville phase droplet shear across the E = mgℓ separatrix while conserving phase-space area.',
        'stops' => [
            ['val' => '-0.85', 'label' => '−0.85 Harmonic Limit'],
            ['val' => '0.35', 'label' => '+0.35 Large Anharmonic'],
            ['val' => '0.995', 'label' => '+0.995 Knife-Edge Separatrix'],
            ['val' => '1.45', 'label' => '+1.45 Over-the-Top Rotation'],
        ],
    ],
    'electromagnetism' => [
        'axiom_title' => 'Topological Gauss Flux & Superposition Field',
        'formula_id' => 'gausss-law',
        'latex' => '\\nabla \\cdot \\mathbf{E} = \\frac{\\rho}{\\varepsilon_0}, \\quad \\mathbf{E}(\\mathbf{r}) = \\sum_i \\frac{q_i}{4\\pi\\varepsilon_0 r_i^2}\\hat{\\mathbf{r}}_i',
        'param_label' => 'Companion Charge Ratio',
        'param_symbol' => 'q₂ / q₁',
        'min' => '-1.00',
        'max' => '1.00',
        'step' => '0.01',
        'default' => '-1.00',
        'hint' => 'Drag charges (+q₁, q₂) or Gaussian surface ∂Ω anywhere in 2D',
        'prompt' => 'Drag +q₁, q₂, or the closed Gaussian surface ∂Ω across the field: boundary normal vectors E·n̂ warp dramatically while the net enclosed flux ∮ E·dA stays topologically locked to Q_enc / ε₀.',
        'stops' => [
            ['val' => '-1.00', 'label' => '−1.00 Symmetric Dipole'],
            ['val' => '-0.45', 'label' => '−0.45 Asymmetric Sink'],
            ['val' => '0.00', 'label' => '0.00 Coulomb Monopole'],
            ['val' => '1.00', 'label' => '+1.00 Repulsive Saddle'],
        ],
    ],
    'thermodynamics-statistical-mechanics' => [
        'axiom_title' => 'Maxwell–Boltzmann Ensemble & Near-Zero Quantum Crossover',
        'formula_id' => 'maxwell-boltzmann-speed-distribution',
        'latex' => 'f(v) = 4\\pi\\left(\\frac{m}{2\\pi k_B T}\\right)^{3/2} v^2 e^{-mv^2 / 2k_B T}',
        'param_label' => 'Ensemble Temperature',
        'param_symbol' => 'T (0.5 – 1200 K, √T scale)',
        'min' => '0.7071',
        'max' => '34.6410',
        'step' => '0.02',
        'default' => '17.3205',
        'default_display' => '300 K',
        'hint' => 'Drag adiabatic piston, click chamber for H-theorem pulse, or chill to 0.5 K for BEC overlap',
        'prompt' => 'Chill toward 0.5 K to watch Heisenberg de Broglie wavepackets (λ_th ∝ 1/√T) swell and condense into a coherent ground-state spire, drag the adiabatic piston for PdV work, or click the chamber for an H-theorem pulse.',
        'stops' => [
            ['val' => '0.8944', 'label' => '0.8 K BEC'],
            ['val' => '4.6904', 'label' => '22 K de Broglie'],
            ['val' => '17.3205', 'label' => '300 K Room Equilibrium'],
            ['val' => '32.4037', 'label' => '1050 K High-Entropy Tail'],
        ],
    ],
    'astrophysics' => [
        'axiom_title' => 'FLRW Cosmic Web, Supernova Redshift & Friedmann Fate',
        'formula_id' => 'expansion-clock-26a3aced',
        'latex' => 'H^2 = \\left(\\frac{\\dot{a}}{a}\\right)^2 = H_0^2\\left(\\Omega_m a^{-3} + \\Omega_\\Lambda\\right)',
        'param_label' => 'Dark Energy Density',
        'param_symbol' => 'Ω_Λ (Ω_m = 1 − Ω_Λ)',
        'min' => '-0.35',
        'max' => '0.95',
        'step' => '0.01',
        'default' => '0.69',
        'default_display' => '0.69 (ΛCDM, 13.8 Gyr)',
        'hint' => 'Click any galaxy to detonate a Type Ia supernova redshift pulse, or drag the cosmic epoch bead along a(t)',
        'prompt' => 'Sweep Ω_Λ across −0.30 (Big Crunch turnaround), 0.00 (decelerating matter), and 0.69 (our accelerating ΛCDM universe): click any comoving galaxy to watch its photon wavelength stretch by 1 + z = a_obs / a_emit, or scrub cosmic time along a(t).',
        'stops' => [
            ['val' => '-0.30', 'label' => '−0.30 Recollapsing Big Crunch'],
            ['val' => '0.00', 'label' => '0.00 Matter-Only (Ω_m = 1)'],
            ['val' => '0.69', 'label' => '0.69 Our ΛCDM (13.8 Gyr)'],
            ['val' => '0.94', 'label' => '0.94 Runaway de Sitter'],
        ],
    ],
    'condensed-matter' => [
        'axiom_title' => 'Bloch Crystal Lattice, Bragg Standing Waves & Band Gap',
        'formula_id' => 'two-band-peierls-bloch-dispersion',
        'latex' => 'E_{\\pm}(k) = \\pm\\sqrt{4t^2\\cos^2(ka/2) + \\Delta^2}',
        'param_label' => 'Periodic Crystal Potential',
        'param_symbol' => 'Δ / t',
        'min' => '0.00',
        'max' => '1.25',
        'step' => '0.01',
        'default' => '0.42',
        'default_display' => '0.42 (E_g = 0.84 t)',
        'hint' => 'Drag crystal sublattice ions to tune Δ/t, or click crystal / band gap to fire hν ≥ E_g photon pulse',
        'prompt' => 'Modulate periodic crystal potential Δ/t (or drag the crystal dimer ions directly) to open a forbidden Bragg band gap E_g = 2Δ at k = ±π/a, turning a delocalized metal into an e⁻/h⁺ semiconductor or pinned insulator; click to shine an hν ≥ E_g photon burst.',
        'stops' => [
            ['val' => '0.00', 'label' => '0.00 Gapless Metal (E_g = 0)'],
            ['val' => '0.18', 'label' => '0.18 Narrow-Gap Semimetal'],
            ['val' => '0.42', 'label' => '0.42 Semiconductor (e⁻/h⁺)'],
            ['val' => '1.10', 'label' => '1.10 Wide-Gap Insulator'],
        ],
    ],
    'standard-model' => [
        'axiom_title' => '3D Mexican-Hat Higgs Vacuum & Electroweak Mass Generation',
        'formula_id' => 'quartic-scalar-symmetry-breaking-potential',
        'latex' => 'V(\\phi) = \\frac{1}{2}\\mu^2\\phi^2 + \\frac{1}{4}\\lambda\\phi^4',
        'param_label' => 'Quadratic Higgs Mass Parameter',
        'param_symbol' => 'μ²',
        'min' => '-1.40',
        'max' => '0.90',
        'step' => '0.01',
        'default' => '-0.90',
        'default_display' => '−0.90 (v = 246 GeV)',
        'hint' => 'Drag/flick vacuum state on 3D Mexican Hat (or perch on φ = 0 peak), or click particle chamber for c-race',
        'prompt' => 'Drive μ² negative through the electroweak phase transition to raise the 3D Mexican-Hat false vacuum (φ = 0) and condense v = 246 GeV: drag the field ball onto the central peak to watch spontaneous symmetry breaking, or click the right chamber to race γ, τ, W/Z, and t through the Higgs condensate.',
        'stops' => [
            ['val' => '-1.35', 'label' => '−1.35 Hyper-Condensed VEV'],
            ['val' => '-0.90', 'label' => '−0.90 Our Universe (v = 246 GeV)'],
            ['val' => '0.00', 'label' => '0.00 Critical Transition (T_EW)'],
            ['val' => '0.75', 'label' => '+0.75 Massless Symmetric Era'],
        ],
    ],
    'theoretical-physics' => [
        'axiom_title' => 'Feynman Sum-Over-Histories, Stationary Action & Cornu Spiral',
        'formula_id' => 'path-integral-propagator',
        'latex' => 'K(b,a) = \\int \\mathcal{D}[x(t)]\\,\\exp\\!\\left(\\frac{i}{\\hbar}S[x(t)]\\right)',
        'param_label' => 'Quantum Action Scale',
        'param_symbol' => 'ℏ / S₀',
        'min' => '0.05',
        'max' => '1.50',
        'step' => '0.01',
        'default' => '0.55',
        'default_display' => '0.55 S₀ (Crossover)',
        'hint' => 'Drag trial path handle η or endpoint B(t_B, x_B) to test δS = 0 and trace its Cornu spiral phasor',
        'prompt' => 'Every history carries equal unit amplitude |exp(iS/ℏ)| = 1: bend the variational trial path or dial ℏ/S₀ → 0 to watch non-classical trajectories wind into self-canceling Cornu spiral whorls while the Fresnel tube collapses onto the Euler–Lagrange parabola δS = 0.',
        'stops' => [
            ['val' => '0.06', 'label' => '0.06 Classical Limit (δS = 0)'],
            ['val' => '0.26', 'label' => '0.26 Semiclassical WKB'],
            ['val' => '0.55', 'label' => '0.55 Stationary-Phase Crossover'],
            ['val' => '1.35', 'label' => '1.35 Deep Quantum Fluctuations'],
        ],
    ],
    'mathematical-methods' => [
        'axiom_title' => 'Fourier Epicycle Phasors, Gibbs Ringing & Hilbert Spectrum',
        'formula_id' => 'square-wave-fourier-partial-sum',
        'latex' => 'f_N(x) = \\frac{4}{\\pi}\\sum_{n=1}^{N}\\frac{\\sin((2n-1)x)}{2n-1}',
        'param_label' => 'Orthogonal Basis Truncation',
        'param_symbol' => 'N modes',
        'min' => '1',
        'max' => '35',
        'step' => '1',
        'default' => '5',
        'default_display' => 'N = 5 (up to 9ω₀)',
        'hint' => 'Sketch any custom wave f(x) on the trace, drag spectral bars |c_k|, or dial N → 35 to inspect Gibbs ringing',
        'prompt' => 'Spinning orthogonal phasors project horizontally to synthesize discontinuous waveforms: dial N → 35 to watch L² Parseval energy approach 100% while the universal ~8.95% Gibbs overshoot persists, or sketch any custom periodic wave f(x) directly on the plot.',
        'stops' => [
            ['val' => '1', 'label' => 'N = 1 Fundamental Sine'],
            ['val' => '5', 'label' => 'N = 5 Square Synthesis'],
            ['val' => '13', 'label' => 'N = 13 Sharp Harmonics'],
            ['val' => '35', 'label' => 'N = 35 Gibbs Limit (~8.95%)'],
        ],
    ],
    'philosophy-of-physics' => [
        'axiom_title' => 'EPR–Bell Nonlocality Bench & Local-Realism Bound',
        'formula_id' => 'ontology-identity-1-8fc2010b',
        'latex' => '|S(\\theta)| = |3\\cos(2\\theta) - \\cos(6\\theta)| \\le 2\\sqrt{2}',
        'param_label' => 'Analyzer Angle Separation',
        'param_symbol' => 'θ (°)',
        'min' => '0',
        'max' => '90',
        'step' => '0.5',
        'default' => '22.5',
        'default_display' => '22.5° (|S| = 2.83)',
        'hint' => 'Rotate Bob’s polarizer dial θ, toggle Entangled Bell |Φ⁺⟩ ↔ Local Hidden Variables λ, or click EPR source',
        'prompt' => 'Rotate Bob’s spacelike-separated polarizer θ or toggle between Quantum Entanglement and Einstein’s pre-stamped Local Hidden Variables (λ): classical instruction cards press flat against Bell’s |S| ≤ 2 ceiling while quantum correlations breach Tsirelson’s 2√2 ≈ 2.828 bound.',
        'stops' => [
            ['val' => '0', 'label' => '0.0° Classical Limit (|S| = 2.00)'],
            ['val' => '22.5', 'label' => '22.5° Tsirelson Peak (2√2 ≈ 2.83)'],
            ['val' => '45', 'label' => '45.0° Orthogonal Cancel (|S| = 0.00)'],
            ['val' => '67.5', 'label' => '67.5° Mirror Violation (2√2 ≈ 2.83)'],
        ],
    ],
];

$playCfg = $playableConfigs[$slug] ?? $playableConfigs['classical-mechanics'];
$playFormulaId = (string)($playCfg['formula_id'] ?? ($formulas[0]['id'] ?? ''));
$flagshipExplainUrl = $playFormulaId !== ''
    ? ('/physics/equation-explainer?id=' . rawurlencode($playFormulaId) . '&domain=' . rawurlencode($slug))
    : ('/physics/equation-explainer?latex=' . rawurlencode($playCfg['latex']) . '&domain=' . rawurlencode($slug));

// Catalog of Computational Lab instruments mapped per Topic Hub (3 per hub, matching Homepage 04)
$labCatalog = [
    'kerr' => [
        'href' => '/physics/simulations/relativistic-black-hole',
        'plate' => 'kerr',
        'accent' => '#fbbf24',
        'kicker' => 'WEBGL2 GPU RAYTRACER',
        'name' => 'Relativistic Kerr Black Hole',
        'desc' => 'Null-geodesic raymarching in Boyer–Lindquist coordinates (a ≤ 0.998), Doppler beaming (g⁴), and Einstein-ring lensing.',
    ],
    'pendulum' => [
        'href' => '/physics/simulations/pendulum',
        'plate' => 'pendulum',
        'accent' => '#f472b6',
        'kicker' => 'RK4 PHASE PORTRAIT',
        'name' => 'Chaotic Driven Pendulum',
        'desc' => 'Fourth-order Runge–Kutta solver with live stroboscopic Poincaré sections and period-doubling bifurcation cascades.',
    ],
    'legendre' => [
        'href' => '/physics/legendre-transformer',
        'plate' => 'legendre',
        'accent' => '#a78bfa',
        'kicker' => 'SYMPY CAS WORKBENCH',
        'name' => 'Analytical Mechanics Legendre',
        'desc' => 'Symbolic velocity inversion q̇ᵢ(q, p), Hessian regularity Wᵢⱼ, constraint detection, and live L ↔ H duality across 10 presets.',
    ],
    'nbody' => [
        'href' => '/physics/simulations/n-body-orbit',
        'plate' => 'nbody',
        'accent' => '#38bdf8',
        'kicker' => 'SYMPLECTIC VERLET SOLVER',
        'name' => 'N-Body Figure-8 Choreography',
        'desc' => 'Multi-body gravitational choreography, Lagrange L₄/L₅ equilateral equilibria, and energy-preserving symplectic integration.',
    ],
    'explainer' => [
        'href' => '/physics/equation-explainer?domain=' . rawurlencode($slug),
        'plate' => 'explainer',
        'accent' => '#38bdf8',
        'kicker' => 'AST & LINEAGE DISSECTOR',
        'name' => 'Equation Explainer Suite',
        'desc' => 'Deconstruct canonical equations into dimensional signatures, variable semantics, parent axioms, and multi-step proofs.',
    ],
    'universe_graph' => [
        'href' => '/physics/universe-graph',
        'plate' => 'universe_graph',
        'accent' => '#34d399',
        'kicker' => 'DERIVATION LINEAGE DAG',
        'name' => 'Physics Universe Graph',
        'desc' => 'Traverse the loop-free ' . number_format((int)($total_formulas ?? 14571)) . '-formula derivation lattice and compute shortest-path proof chains from axioms to phenomena.',
    ],
    'quantum_tunneling' => [
        'href' => '/physics/simulations/wavefunction-tunneling',
        'plate' => 'quantum_tunneling',
        'accent' => '#64ffda',
        'kicker' => 'SYMPLECTIC FDTD PDE',
        'name' => 'Quantum Tunneling & Well',
        'desc' => 'Time-dependent Schrödinger wavepacket scattering across a potential barrier V₀ > E with evanescent decay and transmission.',
    ],
    'correspondence' => [
        'href' => '/physics/correspondence-workspace',
        'plate' => 'correspondence',
        'accent' => '#64ffda',
        'kicker' => 'ASYMPTOTIC BOUNDARIES',
        'name' => 'Correspondence Workspace',
        'desc' => 'Verify how relativistic and quantum laws continuously reduce to classical mechanics under v/c → 0 and ħ → 0 limits.',
    ],
    'noether' => [
        'href' => '/physics/noethers-vault',
        'plate' => 'noether',
        'accent' => '#34d399',
        'kicker' => 'CONTINUOUS INVARIANCE',
        'name' => "Noether's Symmetry Vault",
        'desc' => 'Trace conservation of energy, momentum, angular momentum, and U(1) gauge charge directly to continuous action symmetries.',
    ],
    'vortex' => [
        'href' => '/physics/simulations/vortex-street',
        'plate' => 'vortex',
        'accent' => '#2dd4bf',
        'kicker' => 'NAVIER–STOKES LATTICE',
        'name' => 'Kármán Vortex Street',
        'desc' => 'Unsteady boundary-layer separation and alternating vortex shedding behind a bluff cylinder across Reynolds regimes.',
    ],
    'notation' => [
        'href' => '/physics/notation-toggle',
        'plate' => 'notation',
        'accent' => '#38bdf8',
        'kicker' => 'MULTI-FORMALISM ROSETTA',
        'name' => 'Notation Toggle Workbench',
        'desc' => 'Translate Maxwell, Einstein, Schrödinger, and Dirac equations live across vector calculus, tensor index, and differential forms.',
    ],
    'bell' => [
        'href' => '/physics/simulations/bells-inequality',
        'plate' => 'bell',
        'accent' => '#c084fc',
        'kicker' => 'EPR ENTANGLEMENT TEST',
        'name' => "Bell's Inequality Locality Lab",
        'desc' => 'Measure singlet polarization correlations across analyzer angles to test local hidden variables against Tsirelson’s 2√2 bound.',
    ],
    'maxwell_demon' => [
        'href' => '/physics/simulations/maxwells-demon',
        'plate' => 'maxwell_demon',
        'accent' => '#fb923c',
        'kicker' => 'INFORMATION THERMODYNAMICS',
        'name' => "Maxwell's Demon & Landauer",
        'desc' => 'Sort thermal ensembles across a chamber partition and reconcile apparent Second-Law decrease with bit-erasure entropy.',
    ],
    'path_integral' => [
        'href' => '/physics/simulations/path-integral',
        'plate' => 'path_integral',
        'accent' => '#c084fc',
        'kicker' => 'SUM-OVER-HISTORIES',
        'name' => 'Feynman Path Integral',
        'desc' => 'Accumulate complex phase phasors exp(iS/ħ) over competing trajectories to observe stationary-phase constructive interference.',
    ],
    'anthropic' => [
        'href' => '/physics/anthropic-tuner',
        'plate' => 'anthropic',
        'accent' => '#fbbf24',
        'kicker' => 'COSMOLOGICAL CONSTANTS',
        'name' => 'Anthropic Constant Tuner',
        'desc' => 'Perturb G, c, ħ, and fine-structure α to test stellar fusion windows, atomic stability, and cosmic structure formation.',
    ],
    'em_field' => [
        'href' => '/physics/simulations/electric-field',
        'plate' => 'em_field',
        'accent' => '#38bdf8',
        'kicker' => 'VECTOR FIELD & EQUIPOTENTIALS',
        'name' => 'Electric Field & Gauss Flux',
        'desc' => 'Superpose multi-charge vector fields, field lines, and equipotential contours in real time.',
    ],
];

$domainLabMap = [
    'classical-mechanics' => ['pendulum', 'legendre', 'nbody'],
    'electromagnetism' => ['em_field', 'notation', 'explainer'],
    'relativity' => ['kerr', 'notation', 'correspondence'],
    'quantum-physics' => ['quantum_tunneling', 'correspondence', 'bell'],
    'thermodynamics-statistical-mechanics' => ['maxwell_demon', 'explainer', 'universe_graph'],
    'fluids-nonlinear' => ['vortex', 'pendulum', 'explainer'],
    'astrophysics' => ['kerr', 'nbody', 'anthropic'],
    'condensed-matter' => ['quantum_tunneling', 'explainer', 'universe_graph'],
    'standard-model' => ['noether', 'path_integral', 'notation'],
    'theoretical-physics' => ['noether', 'path_integral', 'legendre'],
    'mathematical-methods' => ['explainer', 'universe_graph', 'notation'],
    'philosophy-of-physics' => ['bell', 'anthropic', 'maxwell_demon'],
];

$activeLabKeys = $domainLabMap[$slug] ?? ['explainer', 'universe_graph', 'legendre'];
$domainLabs = [];
foreach ($activeLabKeys as $lk) {
    if (isset($labCatalog[$lk])) {
        $domainLabs[] = $labCatalog[$lk];
    }
}

$totalPillars = !empty($pillars) && is_array($pillars) ? count($pillars) : 1;
$resolveTrackTier = static function (int $idx, int $count): array {
    $ratio = ($idx + 1) / max(1, $count);
    if ($ratio <= 0.36) {
        return ['label' => 'Foundations', 'key' => 'foundational'];
    }
    if ($ratio <= 0.74) {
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
        $peekNames = [];

        if (!empty($p['slugs']) && is_array($p['slugs'])) {
            foreach ($p['slugs'] as $s) {
                $sub = $subtopics_map[$s] ?? null;
                if (!$sub) continue;
                $totalConcepts++;
                $code = ($pIdx + 1) . '.' . (count($items) + 1);
                $cleanSubTitle = str_replace('\\\\', '\\', (string)$sub['title']);
                if (count($peekNames) < 4) {
                    $peekNames[] = trim(strip_tags($cleanSubTitle));
                }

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
                    'title' => $cleanSubTitle,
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
                'num' => sprintf('%02d', count($cleanPillars) + 1),
                'anchor' => 'chapter-' . sprintf('%02d', count($cleanPillars) + 1),
                'title' => $cleanPillarTitle,
                'narrative' => (string)($p['narrative'] ?? ''),
                'tier_label' => $tierInfo['label'],
                'tier_key' => $tierInfo['key'],
                'peek_summary' => implode(' · ', $peekNames),
                'items' => $items,
            ];
        }
    }
}

$labSectionNum = sprintf('%02d', count($cleanPillars) + 1);
$totalFormulas = !empty($formulas) && is_array($formulas) ? count($formulas) : 0;
?>

<article class="topic-content playable-syllabus-view" style="--accent-color: var(--accent-<?= htmlspecialchars($theme) ?>);" data-domain-slug="<?= htmlspecialchars($slug) ?>">

    <!-- 1. CLEAN MASTHEAD -->
    <header class="ps-header">
        <div class="ps-title-bar">
            <h1 class="ps-title">
                <a href="/physics/subtopic/<?= htmlspecialchars($slug) ?>-overview" class="ps-title-link" title="Read the <?= htmlspecialchars($title ?? 'Physics Hub') ?> Overview Treatise">
                    <?= htmlspecialchars($title ?? 'Physics Hub') ?>
                </a>
            </h1>
        </div>
    </header>

    <!-- 2. 100% FULL-WIDTH PLAYABLE AXIOM STAGE & HORIZONTAL CONTROL DECK -->
    <section class="ps-playable-stage" aria-label="Interactive Governing Principle">
        <div class="ps-playable-visual">
            <canvas id="playable-axiom-canvas"
                    class="playable-axiom-canvas"
                    data-domain="<?= htmlspecialchars($slug) ?>"
                    width="1312"
                    height="304"></canvas>
        </div>
        <?php if (!empty($playCfg['hint'])): ?>
            <div class="ps-canvas-hint-bar">
                <span class="ps-canvas-hint" id="playable-canvas-hint"><?= htmlspecialchars((string)$playCfg['hint']) ?></span>
            </div>
        <?php endif; ?>

        <div class="ps-playable-controls">
            <div class="ps-slider-block">
                <div class="ps-slider-labels">
                    <div class="ps-slider-left-meta">
                        <span class="ps-axiom-kicker">INTERACTIVE AXIOM &middot; <?= htmlspecialchars(strtoupper($playCfg['axiom_title'])) ?></span>
                        <span class="ps-meta-sep" aria-hidden="true">&mdash;</span>
                        <label for="playable-axiom-slider" class="ps-slider-name">
                            <?= htmlspecialchars($playCfg['param_label']) ?> (<span><?= htmlspecialchars($playCfg['param_symbol']) ?></span>)
                        </label>
                    </div>
                    <div class="ps-slider-right-meta">
                        <div id="playable-telemetry-strip" class="ps-telemetry-strip" aria-live="polite"></div>
                        <output id="playable-param-readout" for="playable-axiom-slider" class="ps-slider-val"><?= htmlspecialchars((string)($playCfg['default_display'] ?? $playCfg['default'])) ?></output>
                    </div>
                </div>

                <?php
                $hasStops = !empty($playCfg['stops']) && is_array($playCfg['stops']);
                $sMin = (float)$playCfg['min'];
                $sMax = (float)$playCfg['max'];
                $sSpan = max(1e-6, $sMax - $sMin);
                $sDef = (float)$playCfg['default'];
                ?>
                <div class="ps-slider-track-wrap">
                    <input type="range"
                           id="playable-axiom-slider"
                           class="ps-range-input"
                           min="<?= htmlspecialchars($playCfg['min']) ?>"
                           max="<?= htmlspecialchars($playCfg['max']) ?>"
                           step="<?= htmlspecialchars($playCfg['step']) ?>"
                           value="<?= htmlspecialchars($playCfg['default']) ?>" />
                    <?php if ($hasStops): ?>
                        <div class="ps-slider-ticks" aria-hidden="true">
                            <?php foreach ($playCfg['stops'] as $st):
                                $stVal = (float)($st['val'] ?? 0);
                                $pct = max(0.0, min(100.0, (($stVal - $sMin) / $sSpan) * 100.0));
                                $isStopActive = abs($stVal - $sDef) <= ($sSpan * 0.035);
                            ?>
                                <span class="ps-slider-tick<?= $isStopActive ? ' is-active' : '' ?>"
                                      style="--stop-num: <?= number_format($pct, 2, '.', '') ?>;"
                                      data-stop-val="<?= htmlspecialchars((string)$st['val']) ?>"></span>
                            <?php endforeach; ?>
                        </div>
                    <?php endif; ?>
                </div>

                <?php if ($hasStops): ?>
                    <div class="ps-scale-stops" role="group" aria-label="Physical Regime Landmarks">
                        <?php foreach ($playCfg['stops'] as $st):
                            $stVal = (float)($st['val'] ?? 0);
                            $pct = max(0.0, min(100.0, (($stVal - $sMin) / $sSpan) * 100.0));
                            $isStopActive = abs($stVal - $sDef) <= ($sSpan * 0.035);
                        ?>
                            <button type="button"
                                    class="ps-scale-stop<?= $isStopActive ? ' is-active' : '' ?>"
                                    style="--stop-pct: <?= number_format($pct, 2, '.', '') ?>%;"
                                    data-stop-val="<?= htmlspecialchars((string)$st['val']) ?>">
                                <?= htmlspecialchars((string)$st['label']) ?>
                            </button>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
            </div>

            <div class="ps-axiom-bar">
                <p class="ps-axiom-prompt"><?= htmlspecialchars($playCfg['prompt']) ?></p>

                <a href="<?= htmlspecialchars($flagshipExplainUrl) ?>"
                   class="ps-axiom-equation"<?= $playFormulaId !== '' ? ' data-formula-id="' . htmlspecialchars($playFormulaId) . '"' : '' ?>
                   title="Dissect governing equation in Equation Explainer">
                    \( <?= $playCfg['latex'] ?> \)
                </a>
            </div>
        </div>
    </section>

    <!-- 3. SLIM FILTER BAR + INDEPENDENT STACKABLE CHAPTER ACCORDIONS (01 OPEN BY DEFAULT) -->
    <div class="ps-filter-bar">
        <div class="ps-filter-box">
            <svg class="ps-filter-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" id="directory-filter-input" placeholder="Filter <?= $totalConcepts ?> treatises in <?= htmlspecialchars($title ?? 'this discipline') ?>..." autocomplete="off" aria-label="Filter treatises" />
            <span id="directory-match-counter" class="ps-match-counter"></span>
        </div>
    </div>

    <section class="ps-syllabus-stream" id="ps-syllabus-stream" aria-label="Chapter Syllabus">
        <?php foreach ($cleanPillars as $cIdx => $cp):
            $isOpen = ($cIdx === 0);
            $panelId = 'ps-chapter-panel-' . htmlspecialchars($cp['num']);
            $triggerId = 'ps-chapter-trigger-' . htmlspecialchars($cp['num']);
        ?>
            <div class="ps-chapter-section ps-accordion-section<?= $isOpen ? ' is-open' : '' ?>"
                 id="<?= htmlspecialchars($cp['anchor']) ?>"
                 data-pillar-idx="<?= $cp['idx'] ?>"
                 data-default-open="<?= $isOpen ? '1' : '0' ?>">

                <h2 class="ps-accordion-heading">
                    <button type="button"
                            class="ps-accordion-trigger"
                            id="<?= $triggerId ?>"
                            aria-expanded="<?= $isOpen ? 'true' : 'false' ?>"
                            aria-controls="<?= $panelId ?>">
                        <span class="ps-accordion-title-wrap">
                            <span class="ps-chapter-num"><?= $cp['num'] ?></span>
                            <span class="ps-chapter-title"><?= htmlspecialchars($cp['title']) ?></span>
                            <span class="ps-tier-label ps-tier-<?= $cp['tier_key'] ?>"><?= $cp['tier_label'] ?></span>
                        </span>

                        <span class="ps-accordion-right">
                            <?php if ($cp['peek_summary'] !== ''): ?>
                                <span class="ps-accordion-peek"><?= htmlspecialchars($cp['peek_summary']) ?></span>
                            <?php endif; ?>
                            <span class="ps-accordion-chevron" aria-hidden="true">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="6 9 12 15 18 9"></polyline>
                                </svg>
                            </span>
                        </span>
                    </button>
                </h2>

                <div class="ps-accordion-body-wrap"
                     id="<?= $panelId ?>"
                     role="region"
                     aria-labelledby="<?= $triggerId ?>">
                    <div class="ps-accordion-inner"<?= $isOpen ? '' : ' inert' ?>>
                        <?php if ($cp['narrative'] !== ''): ?>
                            <p class="ps-chapter-narrative"><?= htmlspecialchars($cp['narrative']) ?></p>
                        <?php endif; ?>

                        <div class="ps-treatise-grid">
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
                </div>
            </div>
        <?php endforeach; ?>
    </section>

    <!-- 4. DOMAIN COMPUTATIONAL LAB (MATCHING HOMEPAGE SECTION 04 HOVER-TO-IGNITE GALLERY) -->
    <?php if (!empty($domainLabs)): ?>
        <section class="ps-living-lab" aria-label="Domain Interactive Simulations and Workbenches">
            <div class="ps-lab-header">
                <div class="ps-lab-title-wrap">
                    <span class="ps-chapter-num"><?= $labSectionNum ?></span>
                    <h2 class="ps-lab-heading">Real-Time Solvers &amp; CAS Workbenches</h2>
                    <span class="ps-tier-label">Computational Lab</span>
                </div>
                <div class="ps-lab-all-links">
                    <a href="/physics/simulations" class="ps-text-link">All Simulations &rarr;</a>
                    <a href="/physics/lab-tools" class="ps-text-link">Lab Cockpit &rarr;</a>
                </div>
            </div>

            <p class="ps-lab-intro">
                Perturb governing parameters in real time across interactive solvers and symbolic workbenches connected to <?= htmlspecialchars($title ?? 'this discipline') ?>.
            </p>

            <div class="ps-lab-grid">
                <?php foreach ($domainLabs as $lab): ?>
                    <a href="<?= htmlspecialchars($lab['href']) ?>" class="ps-lab-item" style="--lab-accent: <?= htmlspecialchars($lab['accent']) ?>;">
                        <div class="ps-lab-plate" aria-hidden="true">
                            <canvas class="ps-lab-canvas" data-lab-plate="<?= htmlspecialchars($lab['plate']) ?>" width="380" height="92"></canvas>
                        </div>
                        <span class="ps-lab-kicker"><?= htmlspecialchars($lab['kicker']) ?></span>
                        <strong class="ps-lab-name"><?= htmlspecialchars($lab['name']) ?> &rarr;</strong>
                        <span class="ps-lab-desc"><?= htmlspecialchars($lab['desc']) ?></span>
                    </a>
                <?php endforeach; ?>
            </div>
        </section>
    <?php endif; ?>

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
