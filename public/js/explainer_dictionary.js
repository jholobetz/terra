/**
 * 🪐 Physics Lab: Equation Explainer - Physical Variable & Symbol Dictionary
 * Canonical catalog of physical variables, constants, Greek letter symbols,
 * default SI units, physical descriptions, and fallback binders.
 */

const ExplainerDictionary = {
    fallbackBinders: [
        {
            signature: 'electrostatic_field_energy',
            // Matches electrostatic field energy equations, e.g., W = \frac{\epsilon_0}{2} \int_V | \mathbf{E} |^2 d\tau or similar variants
            matchPattern: /\\int_?(\{?V\}?)?.*E.*\^2.*d\\tau|\\int_?(\{?V\}?)?.*\\mathbf\{E\}.*\^2.*d\\tau|u_E/,
            name: 'Electrostatic Field Energy',
            domain: 'electromagnetism',
            variableOverrides: {
                'W': { name: 'Electrostatic Energy', unit: 'J', desc: 'The potential energy stored in the electric field of a distribution of charges.' },
                'u_E': { name: 'Electric Field Energy Density', unit: 'J/m³', desc: 'The energy stored per unit volume in the electric field.' },
                'E': { name: 'Electric Field Strength', unit: 'V/m', desc: 'The magnitude of the electric field vector.' },
                '\\tau': { name: 'Infinitesimal Volume Element', unit: 'm³', desc: 'An infinitesimal region of space over which the volume integration is performed.' }
            }
        },
        {
            signature: 'general_relativity_geodesic',
            // Matches geodesic equations, e.g., \frac{d^2 x^\mu}{d\tau^2} + \Gamma^\mu_{\alpha\beta} U^\alpha U^\beta = 0
            matchPattern: /\\frac\{d\^?2\s*[a-zA-Z]+\^?\{?\\mu\}\?\}\{d\\tau\^?2\}|\\Gamma\^?\\mu_\{?\\alpha\\beta\}\?/,
            name: 'Geodesic Equation',
            domain: 'quantum_mechanics', // (relativistic physics domain is mapped here)
            variableOverrides: {
                '\\tau': { name: 'Proper Time', unit: 's', desc: 'The time interval elapsed on a clock carried along the worldline of the particle.' },
                's': { name: 'Spacetime Interval', unit: 'm', desc: 'The invariant distance between two events in spacetime.' }
            }
        }
    ],

    variableDictionary: {
        'm': {
            name: 'Mass',
            defaultUnit: 'kg',
            description: 'A fundamental measure of the amount of matter in an object, which acts as a quantitative measure of inertia (resistance to acceleration) and determines the strength of its gravitational attraction.',
            featuredEquations: [
                { name: "Newton's Second Law", latex: "\\mathbf{F} = m \\mathbf{a}" },
                { name: "Kinetic Energy", latex: "E_k = \\frac{1}{2} m v^2" }
            ]
        },
        't': {
            name: 'Time',
            defaultUnit: 's',
            description: 'The continuous, progressive sequence of events in which change occurs. It acts as the independent variable in dynamical equations of motion.',
            featuredEquations: [
                { name: "Schrödinger Equation", latex: "i \\hbar \\frac{\\partial}{\\partial t}\\Psi = \\hat{H}\\Psi" },
                { name: "Newton's Second Law", latex: "\\mathbf{F} = m \\frac{d\\mathbf{v}}{dt}" }
            ]
        },
        'x': {
            name: 'Position or Displacement',
            defaultUnit: 'm',
            description: 'A coordinate representing the location of a particle along a specific axis, or the displacement from an equilibrium position.',
            featuredEquations: [
                { name: "Simple Harmonic Oscillator", latex: "\\ddot{x} + \\omega^2 x = 0" }
            ]
        },
        'y': {
            name: 'Position Coordinate',
            defaultUnit: 'm',
            description: 'A coordinate representing the vertical or transverse location of a particle in space.',
            featuredEquations: []
        },
        'z': {
            name: 'Position Coordinate',
            defaultUnit: 'm',
            description: 'A coordinate representing the longitudinal or altitude location of a particle in space.',
            featuredEquations: []
        },
        'r': {
            name: 'Radial Distance',
            defaultUnit: 'm',
            description: 'The radial distance from a central source or origin, typically used in spherical or cylindrical coordinate systems.',
            featuredEquations: [
                { name: "Universal Gravitation", latex: "\\mathbf{F}_g = -G \\frac{m_1 m_2}{r^2} \\hat{\\mathbf{r}}" },
                { name: "Coulomb's Law", latex: "F_e = \\frac{1}{4\\pi\\epsilon_0} \\frac{q_1 q_2}{r^2}" }
            ]
        },
        '\\mathbf{r}': {
            name: 'Position Vector',
            defaultUnit: 'm',
            description: 'A vector pointing from the coordinate origin to the current spatial location of a particle.',
            featuredEquations: [
                { name: "Torque Definition", latex: "\\boldsymbol{\\tau} = \\mathbf{r} \\times \\mathbf{F}" }
            ]
        },
        '\\hat{\\mathbf{r}}': {
            name: 'Radial Unit Vector',
            defaultUnit: 'dimensionless',
            description: 'Dimensionless unit vector r̂ = r/r pointing radially outward from the source or coordinate origin toward the observation point.',
            featuredEquations: [
                { name: "Coulomb's Law (Vector Form)", latex: "\\mathbf{E}(\\mathbf{r}) = \\frac{q}{4\\pi\\varepsilon_0 r^2}\\hat{\\mathbf{r}}" },
                { name: "Radiation Electric Field", latex: "\\mathbf{E}_{rad}(\\mathbf{r}, t) = \\frac{q}{4\\pi\\varepsilon_0 c^2 r}[\\hat{\\mathbf{r}} \\times (\\hat{\\mathbf{r}} \\times \\mathbf{a})]" }
            ]
        },
        '\\hat{\\mathbf{n}}': {
            name: 'Unit Normal Vector',
            defaultUnit: 'dimensionless',
            description: 'Dimensionless unit vector n̂ specifying surface normal orientation or wave/radiation propagation direction.',
            featuredEquations: []
        },
        'v': {
            name: 'Speed or Velocity Magnitude',
            defaultUnit: 'm/s',
            description: 'The rate of change of position with respect to time, representing the speed of a particle.',
            featuredEquations: [
                { name: "Kinetic Energy", latex: "E_k = \\frac{1}{2} m v^2" }
            ]
        },
        '\\mathbf{v}': {
            name: 'Velocity Vector',
            defaultUnit: 'm/s',
            description: 'The vector rate of change of position, describing both the speed and direction of motion.',
            featuredEquations: [
                { name: "Linear Momentum", latex: "\\mathbf{p} = m \\mathbf{v}" }
            ]
        },
        'a': {
            name: 'Acceleration Magnitude',
            defaultUnit: 'm/s²',
            description: 'The rate of change of speed or velocity magnitude with respect to time.',
            featuredEquations: []
        },
        '\\mathbf{a}': {
            name: 'Acceleration Vector',
            defaultUnit: 'm/s²',
            description: 'The vector rate of change of velocity: \\mathbf{a} = \\frac{d\\mathbf{v}}{dt}.',
            featuredEquations: [
                { name: "Newton's Second Law", latex: "\\mathbf{F} = m \\mathbf{a}" }
            ]
        },
        'p': {
            name: 'Linear Momentum or Pressure',
            defaultUnit: 'kg·m/s or Pa',
            description: 'A symbol representing momentum or pressure depending on context.',
            contexts: {
                'classical_mechanics': {
                    name: 'Linear Momentum ($p$)',
                    unit: 'kg·m/s',
                    description: 'The magnitude of linear momentum, representing the quantity of motion of a particle.'
                },
                'fluid_dynamics': {
                    name: 'Fluid Pressure ($p$)',
                    unit: 'Pa',
                    description: 'Isotropic normal stress exerted by a fluid element per unit area.'
                },
                'thermodynamics': {
                    name: 'Pressure ($p$ or $P$)',
                    unit: 'Pa (Pascals)',
                    description: 'The force applied perpendicular to the surface of an object per unit area, emerging from gas particle collisions.'
                }
            },
            featuredEquations: [
                { name: "Ideal Gas Law", latex: "P V = N k_B T" }
            ]
        },
        '\\mathbf{p}': {
            name: 'Linear Momentum Vector',
            defaultUnit: 'kg·m/s',
            description: 'The product of mass and velocity vector: \\mathbf{p} = m\\mathbf{v}. A conserved quantity in translationally invariant systems.',
            featuredEquations: [
                { name: "Linear Momentum", latex: "\\mathbf{p} = m \\mathbf{v}" },
                { name: "De Broglie Wave Relation", latex: "\\mathbf{p} = \\hbar \\mathbf{k}" }
            ]
        },
        'F': {
            name: 'Force Magnitude',
            defaultUnit: 'N',
            description: 'The magnitude of an interaction that causes an object with mass to accelerate.',
            featuredEquations: []
        },
        '\\mathbf{F}': {
            name: 'Force Vector',
            defaultUnit: 'N',
            description: 'The vector representation of any interaction that, when unopposed, will change the motion of an object.',
            featuredEquations: [
                { name: "Newton's Second Law", latex: "\\mathbf{F} = m \\mathbf{a}" }
            ]
        },
        'E': {
            name: 'Total Energy',
            defaultUnit: 'J',
            description: 'The total conserved energy of a system, encompassing kinetic, potential, and internal forms.',
            contexts: {
                'classical_mechanics': {
                    name: 'Total Energy',
                    unit: 'J',
                    description: 'The total mechanical energy of a system, equal to kinetic plus potential energy.'
                },
                'electromagnetism': {
                    name: 'Electric Field Strength',
                    unit: 'V/m or N/C',
                    description: 'The magnitude of the electric field vector, representing the force per unit charge at a point in space.'
                },
                'thermodynamics': {
                    name: 'Internal Energy',
                    unit: 'J',
                    description: 'The total microscopic energy of a thermodynamic system, including kinetic and potential energies of its particles.'
                }
            },
            featuredEquations: [
                { name: "Mass-Energy Equivalence", latex: "E = m c^2" }
            ]
        },
        'W': {
            name: 'Mechanical Work or Field Energy',
            defaultUnit: 'J',
            description: 'Work done on a system, or potential energy stored within a system depending on context.',
            contexts: {
                'classical_mechanics': {
                    name: 'Work Done',
                    unit: 'J',
                    description: 'The energy transferred to or from an object via the application of force along a displacement.'
                },
                'electromagnetism': {
                    name: 'Electrostatic Energy',
                    unit: 'J',
                    description: 'The potential energy stored in the electric field of a distribution of charges, or the total work required to assemble the charges.'
                }
            },
            featuredEquations: []
        },
        'V': {
            name: 'Volume or Electric Potential',
            defaultUnit: 'm³ or V',
            description: 'The amount of three-dimensional space enclosed, or electrostatic voltage.',
            contexts: {
                'classical_mechanics': {
                    name: 'Volume',
                    unit: 'm³',
                    description: 'The amount of three-dimensional space enclosed by a closed surface or boundary.'
                },
                'thermodynamics': {
                    name: 'Volume',
                    unit: 'm³',
                    description: 'The volume occupied by a thermodynamic system, acting as an extensive state variable.'
                },
                'electromagnetism': {
                    name: 'Electric Potential',
                    unit: 'V',
                    description: 'The amount of work energy needed to move a unit of electric charge from a reference point to a specific point in an electric field.'
                }
            },
            featuredEquations: []
        },
        'L': {
            name: 'Angular Momentum Magnitude',
            defaultUnit: 'kg·m²/s',
            description: 'The rotational analog of linear momentum.',
            featuredEquations: []
        },
        '\\mathbf{L}': {
            name: 'Angular Momentum Vector',
            defaultUnit: 'kg·m²/s',
            description: 'The vector rotational momentum, defined as \\mathbf{L} = \\mathbf{r} \\times \\mathbf{p}. Angular momentum is conserved in systems with rotational symmetry.',
            featuredEquations: [
                { name: "Rotational Dynamics", latex: "\\boldsymbol{\\tau} = \\frac{d\\mathbf{L}}{dt}" }
            ]
        },
        'k': {
            name: 'Spring Stiffness or Wave Number',
            defaultUnit: 'N/m or J/K or rad/m',
            description: 'A physical parameter representing stiffness, the Boltzmann constant, or wave number depending on context.',
            contexts: {
                'classical_mechanics': {
                    name: 'Spring Stiffness (Hooke\'s Constant)',
                    unit: 'N/m',
                    description: 'The rigidity of a spring or elastic medium, defining restoring force per unit of displacement: $F = -kx$.'
                },
                'condensed_matter': {
                    name: 'Crystal Wavevector Magnitude ($k$)',
                    unit: 'rad/m',
                    description: 'Magnitude of the Bloch wavevector indexing electronic or phononic dispersion states in reciprocal space.'
                },
                'quantum_mechanics': {
                    name: 'Wave Number ($k$)',
                    unit: 'rad/m',
                    description: 'Spatial phase frequency $k = p/\\hbar = 2\\pi/\\lambda$ of a matter wave or radiation mode.'
                },
                'thermodynamics': {
                    name: 'Boltzmann Constant ($k_B$)',
                    unit: 'J/K',
                    description: 'A physical constant relating average gas kinetic energy with thermodynamic temperature: $E = \\frac{3}{2} k_B T$.'
                }
            },
            featuredEquations: [
                { name: "Ideal Gas Law", latex: "P V = N k_B T" },
                { name: "Simple Harmonic Oscillator", latex: "\\ddot{x} + \\omega^2 x = 0" }
            ]
        },
        'T': {
            name: 'Temperature or Oscillation Period',
            defaultUnit: 'K or N or s',
            description: 'A symbol representing temperature, tension, or period depending on context.',
            contexts: {
                'classical_mechanics': {
                    name: 'Kinetic Energy, Tension, or Period',
                    unit: 'J, N, or s',
                    description: 'Kinetic energy $T$ in Lagrangian mechanics ($L = T - V$), axial string tension, or oscillation period.'
                },
                'astrophysics': {
                    name: 'Temperature',
                    unit: 'K',
                    description: 'Absolute thermodynamic or effective radiation temperature of a stellar, nebular, or cosmological plasma.'
                },
                'condensed_matter': {
                    name: 'Absolute Temperature',
                    unit: 'K',
                    description: 'Thermodynamic lattice or electronic temperature governing Fermi-Dirac and Bose-Einstein occupations.'
                },
                'thermodynamics': {
                    name: 'Absolute Temperature',
                    unit: 'K (Kelvin)',
                    description: 'A measure of the average kinetic energy of the particles in a system, starting from absolute zero (0 K).'
                }
            },
            featuredEquations: [
                { name: "Ideal Gas Law", latex: "P V = N k_B T" }
            ]
        },
        '\\omega': {
            name: 'Angular Frequency',
            defaultUnit: 'rad/s',
            description: 'A scalar measure of rotation rate or oscillation frequency, representing $2\\pi f$.',
            featuredEquations: [
                { name: "Simple Harmonic Oscillator", latex: "\\ddot{x} + \\omega^2 x = 0" }
            ]
        },
        '\\tau': {
            name: 'Torque or Shear Stress',
            defaultUnit: 'N·m or Pa',
            contexts: {
                'classical_mechanics': {
                    name: 'Torque',
                    unit: 'N·m',
                    description: 'The rotational equivalent of force, representing the tendency of a force to rotate an object about an axis.'
                },
                'relativity': {
                    name: 'Proper Time',
                    unit: 's',
                    description: 'Invariant wristwatch time elapsed along a timelike worldline.'
                },
                'electromagnetism': {
                    name: 'Infinitesimal Volume Element',
                    unit: 'm³',
                    description: 'An infinitesimal region of space over which a volume integration is performed.'
                }
            },
            featuredEquations: []
        },
        '\\boldsymbol{\\tau}': {
            name: 'Torque Vector',
            defaultUnit: 'N·m',
            description: 'The vector representation of torque, defined as \\boldsymbol{\\tau} = \\mathbf{r} \\times \\mathbf{F}.',
            featuredEquations: [
                { name: "Torque Definition", latex: "\\boldsymbol{\\tau} = \\mathbf{r} \\times \\mathbf{F}" },
                { name: "Rotational Dynamics", latex: "\\boldsymbol{\\tau} = \\frac{d\\mathbf{L}}{dt}" }
            ]
        },
        '\\psi': {
            name: 'Quantum Wavefunction',
            defaultUnit: 'probability amplitude',
            description: 'A complex wavefunction describing the probability amplitude of a quantum state.',
            featuredEquations: []
        },
        '\\Psi': {
            name: 'Wavefunction (Time-Dependent)',
            defaultUnit: 'probability amplitude',
            description: 'The time-dependent quantum state wave function satisfying the Schrödinger equation.',
            featuredEquations: [
                { name: "Schrödinger Equation", latex: "i \\hbar \\frac{\\partial}{\\partial t}\\Psi = \\hat{H}\\Psi" }
            ]
        }
    },
    
    // User customizations storage (loaded from localStorage)
    userCustomizations: {},
    
    // DOM Elements
    latexInput: null,
    clearBtn: null,
    mathRenderTarget: null,
    compilerStatus: null,
    formulaTitle: null,
    formulaBadge: null,
    conceptualIntroCard: null,
    
    aiScenariosSection: null,
    aiScenariosList: null,
    aiSimulationCard: null,
    sandboxCanvas: null,
    sandboxSliders: null,
    sonifyToggleBtn: null,
    
    officialBreakdown: null,
    symbolsBreakdown: null,
    symbolsList: null,
    topologicalBridges: null,
    bridgesContainer: null,
    explainerPlaceholder: null,
    solverRedirectContainer: null,
    solverRedirectLink: null,
    
    // Debounce timer
    debounceTimer: null,
    
    // Sandbox State
    sandboxCtx: null,
    sandboxAnimationId: null,
    sandboxType: 'scaling', // 'divergence', 'curl', 'wave', 'scaling'
    sandboxParams: {},      // variable -> numericValue
    
    // Audio State
    audioCtx: null,
    audioOscillator: null,
    audioGain: null,
    isSonifying: false,
    
    // Glossary of standard subscripts and superscripts as modifiers
    modifierGlossary: {
        // Subscripts
        'ext': { name: 'External Applied Field', desc: 'Indicates a quantity exerted on the system by external sources, loads, or reservoirs.' },
        'abs': { name: 'Absorption or Absolute Label', desc: 'Associates the quantity with radiative/particle absorption or an absolute reference frame.' },
        'int': { name: 'Internal or Interaction Sector', desc: 'Indicates internal thermodynamic energy or interaction Hamiltonian/Lagrangian terms.' },
        'net': { name: 'Net Resultant Quantity', desc: 'The vector or algebraic sum remaining after opposing contributions cancel.' },
        'eff': { name: 'Effective Renormalized Value', desc: 'The macroscopically averaged, screened, or dressed effective parameter.' },
        'max': { name: 'Maximum Peak Bound', desc: 'The upper extremum, cutoff, or peak amplitude of a physical quantity.' },
        'min': { name: 'Minimum Threshold Bound', desc: 'The lower extremum, threshold, or minimum value of a physical quantity.' },
        'init': { name: 'Initial Boundary State', desc: 'The starting state of a variable before a process or transformation.' },
        'final': { name: 'Final Asymptotic State', desc: 'The ending state of a variable at the conclusion of a process.' },
        'tot': { name: 'Total System Quantity', desc: 'The accumulated sum over all constituent components, channels, or modes.' },
        'in': { name: 'Input or Incoming State', desc: 'Indicates an incoming asymptotic state, input flux, or inertial-frame quantity.' },
        'out': { name: 'Output or Outgoing State', desc: 'Indicates an outgoing asymptotic state or output flux leaving a boundary.' },
        'sys': { name: 'Thermodynamic System Label', desc: 'Refers to the primary thermodynamic or open quantum system under study.' },
        'surr': { name: 'Thermal Surroundings Label', desc: 'Refers to the external heat bath or environment outside the system boundaries.' },
        'avg': { name: 'Statistical Average Value', desc: 'The mean value of a parameter evaluated over an ensemble, spatial, or temporal interval.' },
        'total': { name: 'Total System Quantity', desc: 'The accumulated sum over all constituent components, particles, or modes.' },
        'initial': { name: 'Initial Boundary State', desc: 'Evaluated at the starting state or initial boundary condition (t = t₀).' },
        'obs': { name: 'Observer Reception Frame', desc: 'Quantity measured in the rest frame of the receiving observer or detector.' },
        'emit': { name: 'Source Emission Frame', desc: 'Quantity evaluated in the rest frame of the emitting source.' },
        'ret': { name: 'Retarded Time Label', desc: 'Evaluated at the causal retarded time t_r = t - |r - r\'|/c along the past light cone.' },
        'adv': { name: 'Advanced Time Label', desc: 'Evaluated at the advanced time t_a = t + |r - r\'|/c along the future light cone.' },
        'rad': { name: 'Radiative Process Label', desc: 'Associated with electromagnetic or gravitational radiation transport and emission.' },
        'ad': { name: 'Adiabatic Process Label', desc: 'Evaluated under reversible constant-entropy (zero heat-exchange) conditions.' },
        'crit': { name: 'Critical Phase Threshold', desc: 'Threshold value marking a phase transition, instability, or relativistic quantum regime.' },
        'rec': { name: 'Cosmic Recombination', desc: 'Evaluated at the cosmological recombination epoch or pulsar relaxation recovery.' },
        'rel': { name: 'Relative Motion', desc: 'Measured between two interacting bodies or frames, or including relativistic kinematics.' },
        'enc': { name: 'Enclosed Source Quantity', desc: 'Net charge, mass, or current enclosed within a Gaussian surface or Ampèrian loop.' },
        'eq': { name: 'Equilibrium State', desc: 'Evaluated at thermal, mechanical, chemical, or matter–radiation equilibrium.' },
        'CM': { name: 'Center of Mass', desc: 'Evaluated in or tracking the system center-of-mass frame.' },
        'cm': { name: 'Center of Mass', desc: 'Evaluated in or tracking the system center-of-mass frame.' },
        'cl': { name: 'Classical Limit Label', desc: 'Evaluated along the classical extremal trajectory or WKB limit (ℏ → 0).' },
        'sph': { name: 'Spherical Geometry', desc: 'Associated with spherically symmetric geometry or electroweak sphaleron transitions.' },
        'QCD': { name: 'Quantum Chromodynamics Scale', desc: 'Characteristic non-perturbative confinement scale of the strong interaction.' },
        'QED': { name: 'Quantum Electrodynamics', desc: 'Associated with radiative quantum electrodynamic corrections.' },
        'EW': { name: 'Electroweak Sector', desc: 'Associated with the unified SU(2)_L × U(1)_Y electroweak sector.' },
        'GUT': { name: 'Grand Unification', desc: 'Evaluated at the Grand Unified Theory gauge-coupling convergence scale.' },
        'SM': { name: 'Standard Model', desc: 'Predicted within the Standard Model of particle physics.' },
        'CP': { name: 'Charge-Parity Symmetry', desc: 'Associated with combined charge-conjugation (C) and parity (P) transformation.' },
        'kin': { name: 'Kinetic Energy Term', desc: 'Associated with translational or rotational motion.' },
        'pot': { name: 'Potential Energy Term', desc: 'Associated with configuration-dependent interaction energy.' },
        'th': { name: 'Thermal Equilibrium Label', desc: 'Driven by microscopic thermal agitation (k_B T) or evaluated at threshold.' },
        'rms': { name: 'Root-Mean-Square Value', desc: 'Square root of the statistical mean of the squared quantity.' },
        'esc': { name: 'Gravitational Escape Bound', desc: 'Minimum threshold required to escape a gravitational potential well to infinity.' },
        'orb': { name: 'Bound Orbital Motion', desc: 'Associated with a closed or bound orbital trajectory.' },
        'ud': { name: 'Up–Down Quark Flavour', desc: 'CKM weak charged-current transition index coupling up (u) and down (d) quarks.' },
        'us': { name: 'Up–Strange Quark Flavour', desc: 'CKM weak charged-current transition index coupling up (u) and strange (s) quarks.' },
        'ub': { name: 'Up–Bottom Quark Flavour', desc: 'CKM weak charged-current transition index coupling up (u) and bottom (b) quarks.' },
        'cd': { name: 'Charm–Down Quark Flavour', desc: 'CKM weak charged-current transition index coupling charm (c) and down (d) quarks.' },
        'cs': { name: 'Charm–Strange Quark Flavour', desc: 'CKM weak charged-current transition index coupling charm (c) and strange (s) quarks.' },
        'cb': { name: 'Charm–Bottom Quark Flavour', desc: 'CKM weak charged-current transition index coupling charm (c) and bottom (b) quarks.' },
        'td': { name: 'Top–Down Quark Flavour', desc: 'CKM weak charged-current transition index coupling top (t) and down (d) quarks.' },
        'ts': { name: 'Top–Strange Quark Flavour', desc: 'CKM weak charged-current transition index coupling top (t) and strange (s) quarks.' },
        'tb': { name: 'Top–Bottom Quark Flavour', desc: 'CKM weak charged-current transition index coupling top (t) and bottom (b) quarks.' },
        'ij': { name: 'Rank-2 Tensor Indices (ij)', desc: 'Enumerates matrix elements, spatial tensor components, or interacting particle pairs (i, j).' },
        'ji': { name: 'Transposed Tensor Indices (ji)', desc: 'Enumerates transposed matrix elements or reversed particle-pair interactions (j, i).' },
        'jk': { name: 'Rank-2 Tensor Indices (jk)', desc: 'Enumerates spatial tensor or matrix components (j, k).' },
        'kl': { name: 'Rank-2 Tensor Indices (kl)', desc: 'Enumerates spatial tensor or matrix components (k, l).' },
        'ik': { name: 'Rank-2 Tensor Indices (ik)', desc: 'Enumerates spatial tensor or matrix components (i, k).' },
        'mn': { name: 'State Transition Indices (mn)', desc: 'Enumerates quantum eigenstates, modes, or matrix elements (m, n).' },
        'nm': { name: 'State Transition Indices (nm)', desc: 'Enumerates quantum eigenstates, modes, or matrix elements (n, m).' },
        'ab': { name: 'Internal Manifold Indices (ab)', desc: 'Enumerates Lie-algebra, spinor frame, or induced manifold tangent indices (a, b).' },
        'ijk': { name: 'Levi-Civita Permutation Indices (ijk)', desc: 'Three-dimensional spatial permutation or rank-3 tensor component indices (i, j, k).' },
        'abc': { name: 'Lie Algebra Structure Indices', desc: 'Adjoint gauge-group generator indices (e.g., SU(N) structure constants f^{abc}).' },
        'AB': { name: 'Composite Bipartite System', desc: 'Denotes the joint Hilbert space or state space of coupled subsystems A and B.' },
        'fi': { name: 'Initial-to-Final Transition', desc: 'Denotes a transition amplitude or matrix element from initial state i to final state f.' },
        'xx': { name: 'Normal x–x Tensor Component', desc: 'Diagonal tensor component along the x-axis.' },
        'yy': { name: 'Normal y–y Tensor Component', desc: 'Diagonal tensor component along the y-axis.' },
        'zz': { name: 'Normal z–z Tensor Component', desc: 'Diagonal tensor component along the z-axis.' },
        'xy': { name: 'Off-Diagonal x–y Component', desc: 'Transverse/shear or Hall tensor component in the x–y plane.' },
        'B': { name: 'Boltzmann Thermal Label', desc: 'Indicates the quantity is scaled or associated with Ludwig Boltzmann.' },
        'e': { name: 'Electron Subscript', desc: 'Indicates properties associated with an electron (e.g. m_e).' },
        'p': { name: 'Proton Subscript', desc: 'Indicates a quantity associated with a proton or evaluated at constant pressure / Planck scale.' },

        // Analytical Mechanics, Brackets, Geometry & Frames
        'PB': { name: 'Poisson Bracket', desc: 'Evaluates the canonical phase-space Poisson bracket {A, B}_PB = ∑ (∂A/∂q_i ∂B/∂p_i - ∂A/∂p_i ∂B/∂q_i).' },
        'Poisson': { name: 'Poisson Bracket', desc: 'Evaluates the classical canonical phase-space Poisson bracket.' },
        'nc': { name: 'Non-Cyclic (or Non-Conservative)', desc: 'Identifies non-cyclic coordinates retained in a Routhian reduction or non-conservative generalized forces.' },
        'cyclic': { name: 'Cyclic Ignorable Coordinates', desc: 'Sums over cyclic coordinates whose conjugate canonical momenta are conserved.' },
        'paths': { name: 'Feynman Path Histories', desc: 'Sums or integrates coherently over all possible spacetime trajectories connecting initial and final states.' },
        'applied': { name: 'Applied External Force', desc: 'Denotes virtual work or force exerted by active external loads rather than constraint reactions.' },
        'inertial': { name: 'Inertial d\'Alembert Term', desc: 'Associates virtual work or force with inertial mass-acceleration reactions (-m a) or an inertial frame.' },
        'constraint': { name: 'Holonomic Constraint Reaction', desc: 'Virtual work or reaction forces maintaining geometric constraints.' },
        'fict': { name: 'Fictitious Non-Inertial Potential', desc: 'Identifies centrifugal, Coriolis, or Euler inertial forces/potentials arising in an accelerating frame.' },
        'cor': { name: 'Coriolis Deflection', desc: 'Identifies velocity-dependent Coriolis acceleration (-2 ω × v) in a rotating reference frame.' },
        'rot': { name: 'Rotational Motion or Frame', desc: 'Associates kinetic energy, angular dynamics, or time derivatives with rigid rotation or a rotating frame.' },
        'vib': { name: 'Vibrational Mode', desc: 'Associates energy levels, partition functions, or normal coordinates with oscillatory bond vibrations.' },
        'trans': { name: 'Translational Motion', desc: 'Associates center-of-mass kinetic energy or partition functions with spatial translation.' },
        'space': { name: 'Inertial Space-Fixed Frame', desc: 'Evaluates rotational time derivatives relative to fixed inertial laboratory axes.' },
        'body': { name: 'Co-Rotating Body-Fixed Frame', desc: 'Evaluates rotational time derivatives relative to principal axes fixed in the rigid body.' },
        'cons': { name: 'Conservative Field', desc: 'Restricts forces or work integrals to path-independent conservative interactions.' },
        'mech': { name: 'Mechanical Work or Energy', desc: 'Identifies macroscopic mechanical work or kinetic-plus-potential mechanical energy.' },
        'power': { name: 'Mechanical Rate of Work', desc: 'Instantaneous mechanical power P = F · v delivered to the particle.' },
        'peri': { name: 'Periapsis (Closest Approach)', desc: 'Evaluates orbital speed or radial distance at perihelion/pericenter.' },
        'aph': { name: 'Apoapsis (Farthest Point)', desc: 'Evaluates orbital speed or radial distance at aphelion/apocenter.' },
        'apo': { name: 'Apoapsis (Farthest Point)', desc: 'Evaluates orbital speed or radial distance at apocenter.' },
        'parallel': { name: 'Parallel Component', desc: 'Projects a vector quantity parallel to a reference surface, incline, or magnetic field.' },
        'perp': { name: 'Perpendicular Component', desc: 'Projects a vector quantity transverse/perpendicular to a reference axis or field.' },
        'perpendicular': { name: 'Perpendicular Lever-Arm Component', desc: 'Component orthogonal to the radial moment arm.' },
        'tan': { name: 'Tangential Component', desc: 'Projects a field vector tangential to an interface boundary or curve.' },
        'ang': { name: 'Angular Differential', desc: 'Restricts differential or curl operations to angular spherical coordinates.' },
        'shear': { name: 'Transverse Elastic Shear', desc: 'Rigidity modulus μ_shear governing transverse acoustic shear waves.' },
        'Boat': { name: 'Moving Frame (Boat)', desc: 'Labels velocity relative to the moving carrier frame in Galilean/relativistic velocity addition.' },
        'Shore': { name: 'Stationary Lab Frame (Shore)', desc: 'Labels velocity measured relative to the stationary bank/laboratory frame.' },

        // Quantum Mechanics, QFT, Standard Model & Condensed Matter
        'QM': { name: 'Quantum Mechanical', desc: 'Evaluates the bound, expectation value, or correlation within full Hilbert-space quantum mechanics.' },
        'classical': { name: 'Classical Local-Hidden-Variable', desc: 'Evaluates a Bell correlation bound or dynamical limit within classical deterministic physics.' },
        'WKB': { name: 'WKB Semiclassical Approximation', desc: 'Identifies Wentzel–Kramers–Brillouin asymptotic semiclassical wavefunctions (ℏ → 0).' },
        'GHZ': { name: 'Greenberger–Horne–Zeilinger State', desc: 'Identifies a maximally entangled multipartite GHZ cat state.' },
        'cat': { name: 'Macroscopic Superposition (Cat) State', desc: 'Schrödinger macroscopic quantum superposition state.' },
        'SAO': { name: 'System–Apparatus–Observer Composite', desc: 'Labels the tripartite entangled quantum state spanning system, measuring apparatus, and observer.' },
        'SE': { name: 'System–Environment Composite', desc: 'Labels the joint bipartite Hilbert space of an open quantum system coupled to its environment.' },
        'post': { name: 'Post-Measurement State', desc: 'Evaluates the collapsed or updated quantum state immediately following projective measurement.' },
        'un': { name: 'Unnormalized Wavefunction', desc: 'Indicates a state vector or density prior to dividing by its Hilbert-space norm ⟨Ψ|Ψ⟩.' },
        'phys': { name: 'Gauge-Invariant Physical Hilbert Space', desc: 'States annihilated by Gauss-law or first-class gauge constraints.' },
        'SO': { name: 'Spin–Orbit Coupling', desc: 'Identifies relativistic Thomas–Frenkel spin–orbit interaction proportional to L · S.' },
        'hf': { name: 'Hyperfine Spin–Spin Splitting', desc: 'Magnetic dipole interaction between nuclear spin and electronic angular momentum (e.g., 21 cm line).' },
        'Lamb': { name: 'QED Vacuum Lamb Shift', desc: 'Radiative quantum-electrodynamic energy splitting lifting hydrogenic orbital degeneracy.' },
        'CS': { name: 'Chern–Simons Topological Number', desc: 'Identifies topological gauge winding number N_CS governing anomalous baryon/lepton transitions.' },
        'YM': { name: 'Yang–Mills Non-Abelian Gauge', desc: 'Identifies the non-Abelian gauge-field Lagrangian or curvature sector.' },
        'gauge': { name: 'Covariant Gauge Sector', desc: 'Kinetic and minimal-coupling terms governed by local gauge invariance.' },
        'Higgs': { name: 'Higgs Scalar Boson', desc: 'Associates mass or coupling parameters with the electroweak Higgs scalar boson.' },
        'Hff': { name: 'Higgs–Fermion–Antifermion Vertex', desc: 'Identifies the Yukawa interaction coupling constant g_Hff between the Higgs boson and a fermion pair.' },
        'SUSY': { name: 'Supersymmetric Sector', desc: 'Identifies radiative corrections or partner states arising from boson–fermion supersymmetry.' },
        'bare': { name: 'Unrenormalized Bare Parameter', desc: 'Denotes UV-divergent Lagrangian parameters prior to loop counterterm renormalization.' },
        'ren': { name: 'Renormalized Physical Parameter', desc: 'Denotes finite measurable parameters after absorbing ultraviolet loop divergences.' },
        'vac': { name: 'Quantum Vacuum State', desc: 'Associates zero-point energy density, cosmological pressure, or expectation value with the vacuum.' },
        'bosons': { name: 'Bosonic Field Modes', desc: 'Sums zero-point or thermal contributions over integer-spin bosonic modes.' },
        'fermions': { name: 'Fermionic Field Modes', desc: 'Sums zero-point or thermal contributions over half-integer-spin fermionic modes.' },
        'EM': { name: 'Electromagnetic U(1) Gauge', desc: 'Identifies the unbroken U(1)_EM gauge symmetry or electromagnetic field sector.' },
        'em': { name: 'Electromagnetic Sector', desc: 'Associates energy, momentum, or coupling terms with the electromagnetic interaction.' },
        'weak': { name: 'Weak V–A Gauge Current', desc: 'Identifies chiral V - A electroweak currents or weak interaction amplitudes.' },
        'anti': { name: 'Antimatter Sector', desc: 'Associates particle currents or densities with antiparticles.' },
        'matter': { name: 'Non-Relativistic Matter Sector', desc: 'Associates stress-energy, currents, or densities with baryonic and dark matter fields.' },
        'mon': { name: 'Magnetic Monopole', desc: 'Associates cosmological density (Ω_mon) or mass (M_mon) with topological GUT magnetic monopoles.' },
        'xc': { name: 'Exchange–Correlation Functional', desc: 'Kohn–Sham Density Functional Theory term capturing Pauli exchange and many-body Coulomb correlation.' },
        'HK': { name: 'Hohenberg–Kohn Universal Functional', desc: 'Universal kinetic-plus-interaction density functional F_HK[n] independent of external potential.' },
        'ee': { name: 'Electron–Electron Coulomb Repulsion', desc: 'Identifies the mutual two-body Coulomb interaction operator V_ee among electrons.' },
        'gap': { name: 'Spectral Energy Gap', desc: 'Minimum excitation energy gap separating ground/native state from excited/misfolded states.' },
        'deg': { name: 'Quantum Degeneracy', desc: 'Evaluates Fermi/Bose gas pressure or density in the degenerate quantum statistical regime.' },
        'free': { name: 'Non-Interacting Free Regime', desc: 'Evaluates dispersion, Hamiltonian, or Green\'s function in the absence of interactions.' },
        'bound': { name: 'Bound State', desc: 'Restricts states or energies to discrete spatially localized negative-energy eigenstates.' },
        'NR': { name: 'Non-Relativistic Limit', desc: 'Evaluates kinematics or dynamics in the low-velocity limit (v ≪ c).' },
        'UR': { name: 'Ultra-Relativistic Limit', desc: 'Evaluates kinematics or equations of state in the extreme relativistic limit (E ≫ mc²).' },
        'recoil': { name: 'Momentum Recoil', desc: 'Associates kinetic energy or frequency shift with photon/nuclear emission recoil.' },
        'ST': { name: 'Schawlow–Townes Quantum Linewidth', desc: 'Fundamental spontaneous-emission phase-diffusion laser linewidth limit.' },
        'FSR': { name: 'Free Spectral Range', desc: 'Longitudinal axial mode frequency spacing Δν_FSR = c/(2nL) of an optical resonator.' },

        // Relativity, Astrophysics & Cosmology
        'EH': { name: 'Einstein–Hilbert Gravitational Action', desc: 'Identifies the covariant general-relativistic gravitational action S_EH = (c⁴/16πG) ∫ R √(-g) d⁴x.' },
        'GR': { name: 'General Relativistic', desc: 'Identifies gravitational time-dilation or curvature contributions from General Relativity.' },
        'SR': { name: 'Special Relativistic', desc: 'Identifies kinematic Lorentz time-dilation contributions from Special Relativity.' },
        'GPS': { name: 'Global Positioning System Clock', desc: 'Identifies net satellite-to-ground atomic clock synchronization offset.' },
        'MN': { name: 'Higher-Dimensional Spacetime Indices', desc: 'Bulk D-dimensional Lorentz indices (M, N ∈ {0, ..., D-1}) in Kaluza–Klein, string, or M-theory.' },
        'CFT': { name: 'Boundary Conformal Field Theory', desc: 'Evaluates dual generating functionals or correlators on the conformal boundary in AdS/CFT.' },
        'bulk': { name: 'Higher-Dimensional Anti-de Sitter Bulk', desc: 'Evaluates gravitational partition functions or fields inside the higher-dimensional bulk spacetime.' },
        'boundary': { name: 'Asymptotic Conformal Boundary', desc: 'Evaluates fields or correlators on the lower-dimensional spacetime boundary ∂M.' },
        'proper': { name: 'Comoving Proper Frame', desc: 'Evaluates four-acceleration, length, or time in the instantaneous rest frame of the observer.' },
        'rest': { name: 'Laboratory Rest Frame', desc: 'Unshifted transition wavelength or mass measured at zero relative velocity.' },
        'orbit': { name: 'Bound Geodesic Orbit', desc: 'Evaluates spacetime interval or energy along an orbital trajectory.' },
        'straight': { name: 'Inertial Straight Worldline', desc: 'Unaccelerated geodesic trajectory maximizing proper time in flat spacetime.' },
        'tidal': { name: 'Gravitational Tidal Geodesic Deviation', desc: 'Identifies differential gravitational acceleration across finite spatial separation.' },
        'grav': { name: 'Gravitational Interaction', desc: 'Associates binding potential energy or Weyl/Bekenstein entropy with the gravitational field.' },
        'Pl': { name: 'Planck Quantum-Gravity Scale', desc: 'Evaluated at the fundamental Planck scale built from ℏ, G, and c.' },
        'pl': { name: 'Planck Quantum-Gravity Scale', desc: 'Evaluated at the fundamental Planck length, mass, or energy scale.' },
        'Plank': { name: 'Planck Quantum-Gravity Scale', desc: 'Evaluated at the fundamental Planck density/length scale built from ℏ, G, and c.' },
        'Planck': { name: 'Planck Quantum-Gravity Scale', desc: 'Evaluated at the fundamental Planck scale built from ℏ, G, and c.' },
        'BH': { name: 'Black Hole Horizon', desc: 'Associates mass, Bekenstein–Hawking entropy, or Hawking temperature with a black hole.' },
        'Ch': { name: 'Chandrasekhar White-Dwarf Limit', desc: 'Identifies the maximum relativistic electron-degeneracy mass M_Ch ≈ 1.4 M_☉.' },
        'Edd': { name: 'Eddington Radiative Limit', desc: 'Identifies maximum luminosity where outward Thomson radiation pressure balances inward gravity.' },
        'WD': { name: 'White Dwarf Remnant', desc: 'Associates mass, radius, or cooling luminosity with an electron-degenerate white dwarf.' },
        'ls': { name: 'Lens-to-Source Angular Distance', desc: 'Cosmological angular-diameter distance D_ls separating gravitational lens and background source.' },
        'WDM': { name: 'Warm Dark Matter', desc: 'Cosmological dark-matter species with non-negligible free-streaming thermal velocity.' },
        'CDM': { name: 'Cold Dark Matter', desc: 'Collisionless non-relativistic dark-matter component with negligible free-streaming suppression.' },
        'bar': { name: 'Baryonic Luminous Matter', desc: 'Associates mass or Newtonian acceleration with visible stars and gas (excluding dark matter).' },
        'radiation': { name: 'Relativistic Radiation Sector', desc: 'Stress-energy or density of massless/relativistic species (w = 1/3).' },
        'cmb': { name: 'Cosmic Microwave Background', desc: 'Relic blackbody photon radiation field from cosmic recombination (T_CMB ≈ 2.725 K).' },
        'CMB': { name: 'Cosmic Microwave Background', desc: 'Relic blackbody photon radiation field from cosmic recombination (T_CMB ≈ 2.725 K).' },
        'CNO': { name: 'Carbon–Nitrogen–Oxygen Cycle', desc: 'Catalytic stellar hydrogen-burning fusion cycle dominant in stars heavier than ~1.3 M_☉.' },
        'fus': { name: 'Thermonuclear Fusion Power', desc: 'Thermal power generated by exothermic nuclear fusion reactions.' },
        'MS': { name: 'Stellar Main Sequence', desc: 'Core hydrogen-burning equilibrium phase on the Hertzsprung–Russell diagram.' },
        'NIR': { name: 'Near-Infrared Photometric Band', desc: 'Astronomical magnitude or flux measured in the near-infrared wavelength passband.' },
        'VI': { name: 'Wesenheit V–I Color Band', desc: 'Extinction-free astronomical Wesenheit index combining visual (V) and infrared (I) magnitudes.' },
        'HeIII': { name: 'Doubly Ionized Helium (He²⁺)', desc: 'Fully stripped helium-3/4 nuclei in Saha ionization equilibrium.' },
        'HeII': { name: 'Singly Ionized Helium (He⁺)', desc: 'Hydrogenic singly ionized helium ions in stellar or cosmological plasma.' },
        'Ni': { name: 'Nickel-56 Radioisotope (⁵⁶Ni)', desc: 'Identifies radioactive nickel-56 synthesized in supernova nucleosynthesis.' },
        'Co': { name: 'Cobalt-56 Radioisotope (⁵⁶Co)', desc: 'Identifies radioactive cobalt-56 daughter nuclei powering supernova light-curve tails.' },
        'star': { name: 'Stellar Photospheric Abundance', desc: 'Elemental ratio measured in the target star relative to solar abundance.' },
        'cool': { name: 'Radiative Cooling Timescale', desc: 'Characteristic time t_cool for a plasma or gas halo to radiate its thermal energy.' },
        'ff': { name: 'Gravitational Free-Fall', desc: 'Characteristic pressureless collapse timescale t_ff = √(3π / 32Gρ).' },
        'dyn': { name: 'Orbital Dynamical Scale', desc: 'Characteristic gravitational orbital timescale t_dyn or virial dynamical mass M_dyn.' },
        'es': { name: 'Thomson Electron Scattering', desc: 'Continuum radiative opacity κ_es arising from free-electron Thomson scattering.' },
        'exp': { name: 'Ejecta Expansion', desc: 'Outward Doppler expansion speed of supernova or shell ejecta.' },
        'collapse': { name: 'Gravitational Core Collapse', desc: 'Infall velocity or timescale of a collapsing stellar core.' },
        'pec': { name: 'Peculiar Non-Hubble Motion', desc: 'Local gravitational velocity or Doppler redshift component departing from smooth Hubble expansion.' },
        'now': { name: 'Present Cosmic Epoch (t₀)', desc: 'Evaluates cosmological scale factor or observables at the current epoch (z = 0).' },
        'then': { name: 'Past Emission Epoch', desc: 'Evaluates cosmological scale factor at the historical epoch when light was emitted.' },
        'ob': { name: 'Observation Reception Epoch', desc: 'Evaluated at the observer\'s reception time t_ob.' },
        'res': { name: 'Nuclear Resonance Peak', desc: 'Evaluates thermonuclear cross-section reactivity ⟨σv⟩ through a narrow compound-nucleus resonance.' },
        'Wall': { name: 'Topological Wall Boundary', desc: 'Associates stress-energy or surface tension with a thin domain wall or wormhole throat.' },
        'ent': { name: 'Quantum Entanglement', desc: 'Identifies von Neumann or holographic entanglement entropy across a bipartition.' },
        'light': { name: 'Null Light-Ray Deflection', desc: 'Associates phase shift or deflection angle with null photon trajectories.' },
        'neg': { name: 'Negative-Energy Flux', desc: 'Identifies quantum negative-energy excitations (e.g. ingoing Hawking partner modes).' },
        'vir': { name: 'Virial Equilibrium', desc: 'Evaluated at gravitational virial equilibrium (2K + U = 0).' },
        'jet': { name: 'Relativistic Astrophysical Jet', desc: 'Associates collimated outflow power, Lorentz factor, or magnetic flux with a jet.' },

        // Thermodynamics, Fluids, Electromagnetism, Information & Foundations
        'AA': { name: 'Observable Autocorrelation', desc: 'Diagonal self-correlation spectral density S_AA(ω) or response susceptibility χ_AA(ω) of observable A.' },
        'KL': { name: 'Kullback–Leibler Relative Entropy', desc: 'Information-theoretic divergence D_KL(P ∥ Q) measuring distinguishability between probability distributions.' },
        'ensemble': { name: 'Statistical Ensemble Average', desc: 'Averages over microstates in phase space weighted by the equilibrium probability density.' },
        'time': { name: 'Long-Time Trajectory Average', desc: 'Temporal mean evaluated along a single dynamical trajectory as T → ∞.' },
        'irr': { name: 'Irreversible Entropy Production', desc: 'Non-negative internal entropy generated by dissipative non-equilibrium processes.' },
        'mix': { name: 'Thermodynamic Mixing', desc: 'Free-energy or entropy change upon combining distinct chemical or polymer components.' },
        'system': { name: 'Thermodynamic System', desc: 'Refers to internal energy or state variables inside the chosen control boundary.' },
        'env': { name: 'Coupled Environment Bath', desc: 'Refers to external environmental degrees of freedom traced out in open-system decoherence or entropy balance.' },
        'univ': { name: 'Universal Total System', desc: 'Refers to the Wheeler–DeWitt universal wavefunction or total thermodynamic universe (system + surroundings).' },
        'universe': { name: 'Cosmological Horizon Total', desc: 'Evaluates total thermodynamic plus horizon entropy of the observable universe.' },
        'heat': { name: 'Thermal Heat Transfer', desc: 'Identifies energy exchanged microscopically across a boundary due to temperature gradients.' },
        'gas': { name: 'Gaseous Phase', desc: 'Evaluates thermodynamic entropy, pressure, or chemical potential of the gas phase.' },
        'latent': { name: 'First-Order Latent Heat', desc: 'Enthalpy absorbed or released isothermally during a first-order phase transition.' },
        'actual': { name: 'Ambient Environmental Gradient', desc: 'Measured temperature lapse rate prior to adiabatic parcel comparison.' },
        'brain': { name: 'Boltzmann Brain Fluctuation', desc: 'Rare spontaneous low-entropy thermal/vacuum fluctuation observer in de Sitter/equilibrium cosmology.' },
        'cycle': { name: 'Thermodynamic or Cosmic Cycle', desc: 'Net change accumulated across one complete cyclic evolution.' },
        'coll': { name: 'Boltzmann Collision Integral', desc: 'Rate of phase-space distribution change (∂f/∂t)_coll due to binary particle scattering.' },
        'diff': { name: 'Diffusive Transport', desc: 'Characteristic timescale or flux governed by molecular, viscous, or thermal diffusion.' },
        'conv': { name: 'Convective Advection', desc: 'Characteristic timescale or heat flux governed by bulk fluid velocity transport.' },
        'ph': { name: 'Phase Perturbation Mode', desc: 'Long-wavelength phase diffusion coefficient D_ph governing Eckhaus/Benjamin–Feir stability.' },
        'Na': { name: 'Sodium Ion Channel (Na⁺)', desc: 'Identifies Hodgkin–Huxley membrane conductance (g_Na) and Nernst reversal potential (E_Na) for sodium ions.' },
        'gyro': { name: 'Cyclotron Gyroradius (Larmor)', desc: 'Circular magnetic orbit radius R_gyro = mv_⊥ / (|q|B) of a charged particle.' },
        'elec': { name: 'Electrostatic Potential Energy', desc: 'Associates stored energy or work with electric fields and charge configurations.' },
        'field': { name: 'Continuous Field Configuration', desc: 'Evaluates stress, momentum, or torque carried by the field.' },
        'inside': { name: 'Conductor Cavity Interior', desc: 'Evaluates the field strictly inside a closed conducting shell or dielectric region.' },
        'ref': { name: 'Reference Datum Point', desc: 'Zero-potential spatial reference coordinate r_ref for potential energy integration.' },
        'lag': { name: 'Causal Propagation Delay', desc: 'Retarded light-travel time delay Δt = d/c across separation distance d.' },
        'phase': { name: 'Phase Space (or Wave Phase)', desc: 'Associates Liouville volume with 2n-dimensional canonical phase space or wave phase velocity.' },
        'new': { name: 'Shifted Transformed State', desc: 'Evaluates the field or potential after applying a gauge, coordinate, or constant shift.' },
        'New': { name: 'Successor Theory Structure', desc: 'Identifies the encompassing post-paradigm theory in structural continuity comparisons.' },
        'old': { name: 'Original Unshifted State', desc: 'Evaluates the baseline potential or field prior to applying a shift transformation.' },
        'Old': { name: 'Predecessor Theory Structure', desc: 'Identifies the limiting predecessor theory recovered at low energy or speed.' },
        'off': { name: 'Offer Wave (Retarded)', desc: 'Transactional offer amplitude ψ_off propagating forward in time from emitter.' },
        'conf': { name: 'Confirmation Wave (Advanced)', desc: 'Transactional confirmation amplitude ψ_conf propagating backward in time from absorber.' },
        'source': { name: 'Radiating Emitter Source', desc: 'Evaluates Wheeler–Feynman half-retarded/half-advanced fields generated by the source charge.' },
        'src': { name: 'Time-Symmetric Source Field', desc: 'Half-retarded plus half-advanced field tied directly to the source charge.' },
        'absorber': { name: 'Distant Absorber Response', desc: 'Evaluates radiative reaction fields returned by surrounding absorber charges.' },
        'observed': { name: 'Net Observed Field', desc: 'Total measurable field combining retarded and absorber contributions.' },
        'switch': { name: 'Analyzer Detector Switching', desc: 'Timescale for toggling measurement settings between spacelike-separated Bell wings.' },
        'particle': { name: 'Local Particle State', desc: 'Associates hidden-variable or phase parameters with an individual localized particle.' },
        'whole': { name: 'Global Pure Composite State', desc: 'Evaluates density matrix or von Neumann entropy of the undivided total system.' },
        'known': { name: 'Epistemic Known Information', desc: 'Quantifies Shannon/pragmatic information bits possessed about macrostate constraints.' },
        'info': { name: 'Information-Theoretic Entropy', desc: 'Associates entropy or bit count with Shannon/Landauer information content.' },
        'true': { name: 'True Underlying Hypothesis', desc: 'Conditioned on the hypothesis holding true in Bayesian inference.' },
        'false': { name: 'False Complement Hypothesis', desc: 'Conditioned on the hypothesis being false in Bayesian inference.' },
        'Success': { name: 'Empirically Successful Regime', desc: 'Restricts scope to empirically corroborated predictive theories.' },
        'Tech': { name: 'Technological Control Return', desc: 'Labels operational engineering return-on-complexity in applied physical instrumentation.' },
        'hot': { name: 'High-Temperature Reservoir', desc: 'Evaluated at the hot thermal source reservoir temperature T_hot.' },
        'cold': { name: 'Low-Temperature Sink', desc: 'Evaluated at the cold heat-sink reservoir temperature T_cold.' },
        'frame': { name: 'Reference Coordinate Frame', desc: 'Associates coordinates or velocities with a chosen observer frame.' },
        'gen': { name: 'Fermion Generation Count', desc: 'Counts chiral quark–lepton families (n_gen = 3 in the Standard Model) or generalized coordinates.' },
        'miss': { name: 'Missing Transverse Momentum', desc: 'Unobserved momentum imbalance carried away by neutrinos or dark-matter candidates.' },
        'vis': { name: 'Visible Detected Particles', desc: 'Sums over electromagnetically or hadronically detected final-state particles.' },
        'visible': { name: 'Visible Detected Particles', desc: 'Sums over detected Standard Model final-state particles in a collider event.' },
        'Yukawa': { name: 'Yukawa Fermion–Scalar Sector', desc: 'Couples chiral fermion bilinears to scalar Higgs fields to generate fermion masses.' },
        'Fermion': { name: 'Fermionic Matter Sector', desc: 'Dirac or Weyl spin-½ matter-field terms in the action.' },
        'CKM': { name: 'CKM Quark-Mixing Matrix', desc: 'Cabibbo–Kobayashi–Maskawa unitary matrix governing weak charged-current quark transitions.' },
        'PMNS': { name: 'PMNS Neutrino-Mixing Matrix', desc: 'Pontecorvo–Maki–Nakagawa–Sakata unitary matrix relating neutrino mass and flavor eigenstates.' },
        'KH': { name: 'Kelvin–Helmholtz Timescale', desc: 'Gravitational thermal contraction timescale GM²/(RL) (or shear instability mode).' },
        'DM': { name: 'Dark Matter Component', desc: 'Non-baryonic collisionless dark matter density or halo contribution.' },
        'DE': { name: 'Dark Energy Component', desc: 'Cosmological vacuum or dark-energy density driving accelerated expansion.' },
        'de': { name: 'Dark Energy Component', desc: 'Cosmological dark-energy density component.' },
        'MOT': { name: 'Magneto-Optical Trap Force', desc: 'Laser-cooling and Zeeman-shifted restoring radiation force in a magneto-optical trap.' },
        'ox': { name: 'Gate Oxide Dielectric Layer', desc: 'Insulating oxide capacitance layer (C_ox) in a MOSFET semiconductor channel.' },
        'sat': { name: 'Saturation Intensity Threshold', desc: 'Optical or magnetic level where stimulated transitions or alignment saturate.' },
        'ind': { name: 'Induced Field Quantity', desc: 'Electromagnetically or polarization-induced field, EMF, or current.' },
        'acc': { name: 'Mass Accretion Rate', desc: 'Gravitational infall mass capture rate onto a compact object or protostar.' },
        'app': { name: 'Apparent Transverse Motion', desc: 'Projected apparent sky-plane speed (e.g., superluminal jet motion v_app).' },
        'dip': { name: 'Dipole Interaction Potential', desc: 'Electric, magnetic, or optical AC-Stark dipole coupling term.' },
        'bi': { name: 'Built-In Junction Potential', desc: 'Equilibrium contact potential barrier across a p–n semiconductor depletion layer.' },
        'cond': { name: 'Conductive Transport Flux', desc: 'Thermal or electrical conduction transport contribution.' },
        'erase': { name: 'Bit Erasure Operation', desc: 'Irreversible logical bit reset bounded by Landauer minimum heat dissipation k_B T ln 2.' },
        'nuc': { name: 'Nuclear Reaction Heating', desc: 'Thermonuclear fusion or radioactive decay energy generation rate.' },
        'fs': { name: 'Free-Streaming Scale', desc: 'Collisionless particle horizon damping length scale λ_fs in structure formation.' },
        'pe': { name: 'Electron Plasma Oscillation', desc: 'Langmuir electron plasma oscillation mode ω_pe.' },
        'fwd': { name: 'Forward Propagation Channel', desc: 'Forward-directed wave, reaction, or scattering trajectory.' },
        'bwd': { name: 'Backward Scattering Channel', desc: 'Time-reversed or back-scattered trajectory.' },
        'stop': { name: 'Photoelectric Stopping Potential', desc: 'Retarding voltage V_stop extinguishing the fastest photoelectrons.' },
        'lab': { name: 'Laboratory Rest Frame', desc: 'Evaluated in the stationary experimental laboratory reference frame.' },
        'core': { name: 'Stellar or Planetary Core', desc: 'Central high-density core region of a star, white dwarf, or planet.' },
        'age': { name: 'Cosmic or System Age', desc: 'Total elapsed proper time since formation or the Big Bang.' },
        'flat': { name: 'Asymptotic Flat Rotation Curve', desc: 'Constant outer galactic circular velocity v_flat.' },
        'load': { name: 'External Mechanical Load', desc: 'Opposing external load force or impedance attached to the system.' },
        'rip': { name: 'Phantom Big-Rip Singularity', desc: 'Finite-time future divergence epoch t_rip in phantom dark-energy (w < -1) cosmology.' },
        'top': { name: 'Topological Invariant Sector', desc: 'Pontryagin, Chern–Simons, or winding topological charge sector (or top quark).' },
        'ion': { name: 'Ionic Species Label', desc: 'Pertaining to ionized atoms or transmembrane ionic species.' },
        'ast': { name: 'Astrometric Centroid Uncertainty', desc: 'Angular astrometric measurement precision limit σ_ast.' },
        'ir': { name: 'Infrared Spectral Band', desc: 'Low-energy, long-wavelength infrared regime.' },
        'UV': { name: 'Ultraviolet Cutoff Scale', desc: 'High-energy, short-distance ultraviolet regularization scale.' },
        'mfp': { name: 'Mean Free Path', desc: 'Average distance traveled between successive scattering collisions.' },
        'bdry': { name: 'Manifold Boundary Term', desc: 'Evaluated on the spatial or spacetime boundary ∂M (e.g., Gibbons–Hawking–York term).' },
        'gw': { name: 'Gravitational-Wave Strain', desc: 'Quadrupolar tensor metric perturbation radiation sector.' },
        'vN': { name: 'Von Neumann Entropy', desc: 'Quantum information entropy S_vN = -Tr(ρ ln ρ).' },
        'FDT': { name: 'Fluctuation–Dissipation Relation', desc: 'Links linear dissipative response to thermal equilibrium noise.' },
        'DBI': { name: 'Dirac–Born–Infeld Action', desc: 'Nonlinear relativistic brane or electrodynamics worldvolume action.' },
        'ZAMS': { name: 'Zero-Age Main Sequence', desc: 'Epoch at which stable core hydrogen fusion ignites in a star.' },
        'IQE': { name: 'Internal Quantum Efficiency', desc: 'Fraction of absorbed photons or injected carriers converted internally.' },
        'TFIM': { name: 'Transverse-Field Ising Model', desc: 'Archetypal quantum spin-chain Hamiltonian with transverse magnetic field.' },
        'HOM': { name: 'Hong–Ou–Mandel Interference', desc: 'Two-photon quantum bunching visibility dip at a beam splitter.' },
        'ex': { name: 'Exchange or Excitation Energy', desc: 'Quantum exchange interaction or bound quasiparticle excitation energy.' },
        'test': { name: 'Infinitesimal Test Probe', desc: 'Evaluated on an idealized test charge or test mass that does not perturb background fields.' },
        'op': { name: 'Operational Definition', desc: 'Defined directly via an idealized measurement procedure.' },
        
        // Summation and Spacetime Indices
        'i': { name: 'Summation Index', desc: 'A subscript index used to enumerate particles, states, or components (e.g. r_i).' },
        'j': { name: 'Summation Index', desc: 'A subscript index used to enumerate particles, states, or components.' },
        'k': { name: 'Mode or Summation Index', desc: 'A subscript index used to enumerate modes, states, particles, or generalized coordinates.' },
        'l': { name: 'Summation Index', desc: 'A subscript index used to enumerate particles, states, or components.' },
        'm': { name: 'Discrete Eigenstate Index', desc: 'An integer index used to enumerate eigenstates, modes, or components.' },
        'n': { name: 'Quantum Eigenstate Index', desc: 'A discrete index representing principal quantum state number, mode order, or iteration step.' },
        '\\alpha': { name: 'Spacetime Tensor Index', desc: 'A coordinate index in tensor calculus representing dimensions (e.g., 0 to 3 in spacetime).' },
        '\\beta': { name: 'Spacetime Tensor Index', desc: 'A coordinate index in tensor calculus representing dimensions (e.g., 0 to 3 in spacetime).' },
        '\\gamma': { name: 'Spacetime Tensor Index', desc: 'A coordinate index in tensor calculus representing dimensions (e.g., 0 to 3 in spacetime).' },
        '\\delta': { name: 'Spacetime Tensor Index', desc: 'A coordinate index in tensor calculus representing dimensions (e.g., 0 to 3 in spacetime).' },
        '\\mu': { name: 'Lorentz Spacetime Index', desc: 'A coordinate index in relativity representing dimensions 0, 1, 2, 3 in spacetime.' },
        '\\nu': { name: 'Lorentz Spacetime Index', desc: 'A coordinate index in relativity representing dimensions 0, 1, 2, 3 in spacetime.' },
        '\\rho': { name: 'Spacetime Tensor Index', desc: 'A Lorentz or Riemannian coordinate index enumerating spacetime dimensions (0, 1, 2, 3).' },
        '\\sigma': { name: 'Spacetime Tensor Index', desc: 'A Lorentz or Riemannian coordinate index enumerating spacetime dimensions (0, 1, 2, 3).' },
        '\\lambda': { name: 'Spacetime Tensor Index', desc: 'A Lorentz or affine connection coordinate index enumerating spacetime dimensions (0, 1, 2, 3).' },
        '\\kappa': { name: 'Spacetime Tensor Index', desc: 'A coordinate or curvature tensor index enumerating manifold dimensions.' },
        '\\tau': { name: 'Spacetime Tensor Index', desc: 'A covariant spacetime coordinate index or third-generation tau-lepton flavour label.' },
        
        // Superscripts
        '\\circ': { name: 'Standard State', desc: 'Plimsoll symbol indicating the quantity is evaluated under standard thermodynamic reference conditions (e.g. 1 bar).' },
        '\\dagger': { name: 'Hermitian Adjoint', desc: 'Represents the conjugate transpose of an operator in quantum mechanics.' },
        'T': { name: 'Matrix Transpose', desc: 'Represents the transpose operation on a matrix or vector.' },
        '\\top': { name: 'Matrix Transpose', desc: 'Represents the transpose operation on a matrix or vector.' },
        '*': { name: 'Complex Conjugate', desc: 'Represents the complex conjugate of a complex quantity.' },
        '\\ast': { name: 'Complex Conjugate', desc: 'Represents the complex conjugate of a complex quantity.' },
        '\'': { name: 'Primed Reference Frame', desc: 'Denotes coordinates, states, or derivatives evaluated in a primed or transformed frame.' },
        '\\prime': { name: 'Primed Reference Frame', desc: 'Denotes coordinates or quantities measured in a moving reference frame.' },
        '+': { name: 'Positive Charge', desc: 'Denotes that the particle or state carries a positive elementary electric charge.' },
        '-': { name: 'Negative Charge', desc: 'Denotes that the particle or state carries a negative elementary electric charge.' },
        '0': { name: 'Neutral Charge', desc: 'Denotes that the particle or state carries no electric charge.' }
    },
    
    // Comprehensive physics dictionary mapping standard variables, constants, and operators
    physicsDictionary: {
        // Core Operators & Differentials
        '\\partial': { name: 'Partial Derivative Operator', type: 'operator', unit: 'operator', desc: 'Represents differentiation with respect to a single variable while holding independent coordinates fixed.' },
        '\\nabla': { name: 'Vector Differential Operator', type: 'operator', unit: 'm⁻¹', desc: 'Spatial vector differential operator acting via gradient (∇φ), divergence (∇·F), or curl (∇×F).' },
        '\\nabla^2': { name: 'Laplacian Operator', type: 'operator', unit: 'm⁻²', desc: 'Second-order isotropic spatial differential operator ∇² = ∇·∇ measuring local field curvature.' },
        '\\Delta': { name: 'Finite Difference Operator', type: 'operator', unit: 'operator', desc: 'Denotes a discrete increment, interval difference, or root-mean-square dispersion ΔX.' },
        '\\int': { name: 'Integral Operator', type: 'operator', unit: 'operator', desc: 'Represents continuous summation or the area under a curve.' },
        '\\oint': { name: 'Closed Loop Integral', type: 'operator', unit: 'operator', desc: 'Represents line or surface integration over a closed boundary.' },
        '\\sum': { name: 'Summation Operator', type: 'operator', unit: 'operator', desc: 'Represents discrete addition of a sequence of terms.' },
        '\\prod': { name: 'Product Operator', type: 'operator', unit: 'operator', desc: 'Represents discrete multiplication of a sequence of terms.' },
        '\\sqrt': { name: 'Square Root Operator', type: 'operator', unit: 'operator', desc: 'Represents the principal square root function, returning a number that, when multiplied by itself, yields the operand.' },
        '+': { name: 'Addition Operator', type: 'operator', unit: 'operator', desc: 'Adds mathematical values together.' },
        '-': { name: 'Subtraction Operator', type: 'operator', unit: 'operator', desc: 'Subtracts one mathematical value from another.' },
        '=': { name: 'Equality Relation', type: 'operator', unit: 'operator', desc: 'Asserts that two expressions have the exact same value.' },
        '/': { name: 'Division Operator', type: 'operator', unit: 'operator', desc: 'Denotes division or ratio between two values.' },

        // Logical & Set-Theoretic Operators
        '\\forall': { name: 'Universal Quantifier', type: 'operator', unit: 'logic', desc: 'Asserts that a predicate holds for all elements of a specified domain or set.' },
        '\\exists': { name: 'Existential Quantifier', type: 'operator', unit: 'logic', desc: 'Asserts that there exists at least one element in the domain satisfying the given predicate.' },
        '\\nexists': { name: 'Non-Existence Quantifier', type: 'operator', unit: 'logic', desc: 'Asserts that no element exists in the domain satisfying the given predicate.' },
        '\\in': { name: 'Set Membership', type: 'operator', unit: 'logic', desc: 'Denotes that an element belongs to or is contained within a specified set.' },
        '\\notin': { name: 'Set Non-Membership', type: 'operator', unit: 'logic', desc: 'Denotes that an element does not belong to a specified set.' },
        '\\ni': { name: 'Contains as Member', type: 'operator', unit: 'logic', desc: 'Denotes that a set contains a given element (reversed set membership).' },
        '\\subset': { name: 'Strict Subset', type: 'operator', unit: 'logic', desc: 'Denotes that a set is strictly contained within another set without being identical.' },
        '\\subseteq': { name: 'Subset or Equal', type: 'operator', unit: 'logic', desc: 'Denotes that a set is a subset of or equal to another set.' },
        '\\supset': { name: 'Strict Superset', type: 'operator', unit: 'logic', desc: 'Denotes that a set strictly contains another set.' },
        '\\supseteq': { name: 'Superset or Equal', type: 'operator', unit: 'logic', desc: 'Denotes that a set is a superset of or equal to another set.' },
        '\\cup': { name: 'Set Union', type: 'operator', unit: 'logic', desc: 'Combines all elements belonging to either or both sets.' },
        '\\cap': { name: 'Set Intersection', type: 'operator', unit: 'logic', desc: 'Selects elements that belong simultaneously to both sets.' },
        '\\setminus': { name: 'Set Difference', type: 'operator', unit: 'logic', desc: 'Removes all elements of one set from another set.' },
        '\\emptyset': { name: 'Empty Set', type: 'constant', unit: 'dimensionless', desc: 'The unique set containing no elements, denoted by ∅.' },
        '\\varnothing': { name: 'Empty Set', type: 'constant', unit: 'dimensionless', desc: 'The unique set containing no elements, denoted by ∅.' },
        '\\vdash': { name: 'Syntactic Turnstile (Provability)', type: 'operator', unit: 'operator', desc: 'Denotes that a proposition is syntactically derivable from a formal axiom set.' },
        '\\Vdash': { name: 'Forcing Turnstile (Truthmaking)', type: 'operator', unit: 'operator', desc: 'Denotes modal forcing, ontological truthmaking, or strong satisfaction.' },
        '\\nvdash': { name: 'Syntactic Non-Provability', type: 'operator', unit: 'operator', desc: 'Asserts that a statement cannot be derived syntactically from the given premises.' },
        '\\nVdash': { name: 'Non-Forcing Relation', type: 'operator', unit: 'operator', desc: 'Asserts failure of forcing or strong semantic satisfaction.' },
        '\\dashv': { name: 'Dual Turnstile', type: 'operator', unit: 'operator', desc: 'Relational logic turnstile representing reverse entailment or adjoint derivation.' },
        '\\models': { name: 'Semantic Entailment Relation', type: 'operator', unit: 'operator', desc: 'Denotes that every interpretation or model satisfying the premise also satisfies the conclusion.' },
        '\\vDash': { name: 'Model Satisfaction Turnstile', type: 'operator', unit: 'operator', desc: 'Denotes semantic entailment where a model satisfies a formal proposition.' },
        '\\iff': { name: 'Material Biconditional (If and Only If)', type: 'operator', unit: 'logic', desc: 'Logical equivalence asserting that both propositions share the exact same truth value.' },
        '\\implies': { name: 'Material Implication', type: 'operator', unit: 'logic', desc: 'Logical conditional asserting that the truth of the antecedent entails the truth of the consequent.' },
        '\\Rightarrow': { name: 'Implication Arrow', type: 'operator', unit: 'logic', desc: 'Symbolic implication connecting antecedent and consequent.' },
        '\\Leftarrow': { name: 'Left Implication Arrow', type: 'operator', unit: 'logic', desc: 'Symbolic implication from right to left.' },
        '\\Leftrightarrow': { name: 'Equivalence Arrow', type: 'operator', unit: 'logic', desc: 'Symbolic biconditional connecting logically equivalent statements.' },
        '\\land': { name: 'Logical Conjunction (AND)', type: 'operator', unit: 'logic', desc: 'Logical operation that evaluates to true only if both operands are true.' },
        '\\lor': { name: 'Logical Disjunction (OR)', type: 'operator', unit: 'logic', desc: 'Logical operation that evaluates to true if at least one operand is true.' },
        '\\neg': { name: 'Logical Negation (NOT)', type: 'operator', unit: 'logic', desc: 'Inverts the truth value of a proposition.' },
        '\\lnot': { name: 'Logical Negation (NOT)', type: 'operator', unit: 'logic', desc: 'Inverts the truth value of a proposition.' },
        '\\equiv': { name: 'Definitional Equivalence Relation', type: 'operator', unit: 'operator', desc: 'Asserts identical mathematical equivalence, congruency, or definitional equality.' },
        '\\approx': { name: 'Approximation Relation', type: 'operator', unit: 'operator', desc: 'Denotes that two physical or mathematical quantities are approximately equal within acceptable tolerance.' },
        '\\propto': { name: 'Proportionality Relation', type: 'operator', unit: 'operator', desc: 'Denotes that two quantities vary in direct proportion to one another.' },
        '\\sim': { name: 'Asymptotic Scaling Relation', type: 'operator', unit: 'operator', desc: 'Indicates asymptotic similarity, order-of-magnitude equivalence, or equivalence relation.' },
        '\\simeq': { name: 'Asymptotically Equal', type: 'operator', unit: 'operator', desc: 'Denotes asymptotic equality or isomorphism between mathematical objects.' },
        '\\cong': { name: 'Algebraic Isomorphism Relation', type: 'operator', unit: 'operator', desc: 'Asserts geometric congruence or algebraic isomorphism.' },
        '\\le': { name: 'Less Than or Equal', type: 'operator', unit: 'operator', desc: 'Inequality relation asserting that the left operand is less than or equal to the right operand.' },
        '\\ge': { name: 'Greater Than or Equal', type: 'operator', unit: 'operator', desc: 'Inequality relation asserting that the left operand is greater than or equal to the right operand.' },
        '\\leq': { name: 'Less Than or Equal', type: 'operator', unit: 'operator', desc: 'Inequality relation asserting that the left operand is less than or equal to the right operand.' },
        '\\geq': { name: 'Greater Than or Equal', type: 'operator', unit: 'operator', desc: 'Inequality relation asserting that the left operand is greater than or equal to the right operand.' },
        '\\ne': { name: 'Inequality (Not Equal)', type: 'operator', unit: 'operator', desc: 'Asserts that two expressions are not equal.' },
        '\\neq': { name: 'Inequality (Not Equal)', type: 'operator', unit: 'operator', desc: 'Asserts that two expressions are not equal.' },
        '\\ll': { name: 'Much Less Than', type: 'operator', unit: 'operator', desc: 'Asymptotic inequality asserting that the left quantity is negligibly small compared to the right.' },
        '\\gg': { name: 'Much Greater Than', type: 'operator', unit: 'operator', desc: 'Asymptotic inequality asserting that the left quantity is orders of magnitude larger than the right.' },
        '\\lesssim': { name: 'Less Than or Order Of', type: 'operator', unit: 'operator', desc: 'Approximate inequality denoting that the left quantity is less than or of the same order of magnitude as the right.' },
        '\\gtrsim': { name: 'Greater Than or Order Of', type: 'operator', unit: 'operator', desc: 'Approximate inequality denoting that the left quantity is greater than or of the same order of magnitude as the right.' },
        '\\pm': { name: 'Plus-Minus Operator', type: 'operator', unit: 'operator', desc: 'Indicates a dual solution or statistical uncertainty interval.' },
        '\\mp': { name: 'Minus-Plus Operator', type: 'operator', unit: 'operator', desc: 'Complementary dual solution symbol paired with plus-minus.' },
        '\\to': { name: 'Transition or Limit Arrow', type: 'operator', unit: 'operator', desc: 'Denotes function mapping, state transition, or limiting convergence.' },
        '\\mapsto': { name: 'Maps To Element Relation', type: 'operator', unit: 'operator', desc: 'Denotes rule-based assignment from an element to its image.' },
        '\\Box': { name: "d'Alembertian Wave Operator", type: 'operator', unit: 'm⁻²', desc: 'Lorentz-invariant four-dimensional spacetime wave operator □ = ∂_μ ∂^μ = -(1/c²)∂_t² + ∇².' },
        '\\square': { name: "d'Alembertian Wave Operator", type: 'operator', unit: 'm⁻²', desc: 'Lorentz-invariant four-dimensional spacetime wave operator □ = ∂_μ ∂^μ = -(1/c²)∂_t² + ∇².' },
        '\\Tr': { name: 'Trace Operator', type: 'operator', unit: 'operator', desc: 'The sum of the diagonal elements of a linear operator or density matrix.' },
        '\\det': { name: 'Matrix Determinant', type: 'operator', unit: 'operator', desc: 'A scalar value representing the scaling factor of the transformation described by a matrix.' },
        '\\ln': { name: 'Natural Logarithm', type: 'operator', unit: 'operator', desc: 'Logarithm to the natural base e (≈ 2.71828), inverse of the exponential function.' },
        '\\log': { name: 'Logarithm Operator', type: 'operator', unit: 'operator', desc: 'Logarithmic function mapping multiplicative scaling into additive intervals.' },
        '\\exp': { name: 'Exponential Function', type: 'operator', unit: 'operator', desc: 'Raises Euler\'s number e to the power of the argument: exp(x) = e^x.' },
        '\\sin': { name: 'Sine Function', type: 'operator', unit: 'operator', desc: 'Periodic trigonometric function giving the vertical projection on the unit circle.' },
        '\\cos': { name: 'Cosine Function', type: 'operator', unit: 'operator', desc: 'Periodic trigonometric function giving the horizontal projection on the unit circle.' },
        '\\tan': { name: 'Tangent Function', type: 'operator', unit: 'operator', desc: 'Trigonometric ratio sin(θ)/cos(θ) representing slope angle.' },
        '\\cot': { name: 'Cotangent Function', type: 'operator', unit: 'operator', desc: 'Reciprocal trigonometric ratio cos(θ)/sin(θ).' },
        '\\sec': { name: 'Secant Function', type: 'operator', unit: 'operator', desc: 'Reciprocal trigonometric function 1/cos(θ).' },
        '\\csc': { name: 'Cosecant Function', type: 'operator', unit: 'operator', desc: 'Reciprocal trigonometric function 1/sin(θ).' },
        '\\arcsin': { name: 'Inverse Sine Function', type: 'operator', unit: 'rad', desc: 'Principal inverse sine function returning the angle whose sine equals the argument.' },
        '\\arccos': { name: 'Inverse Cosine Function', type: 'operator', unit: 'rad', desc: 'Principal inverse cosine function returning the angle whose cosine equals the argument.' },
        '\\arctan': { name: 'Inverse Tangent Function', type: 'operator', unit: 'rad', desc: 'Principal inverse tangent function returning the angle whose tangent equals the argument.' },
        '\\sinh': { name: 'Hyperbolic Sine', type: 'operator', unit: 'operator', desc: 'Hyperbolic sine function sinh(x) = ½(e^x - e^{-x}), appearing in Lorentz boosts and catenary profiles.' },
        '\\cosh': { name: 'Hyperbolic Cosine', type: 'operator', unit: 'operator', desc: 'Hyperbolic cosine function cosh(x) = ½(e^x + e^{-x}), relating Lorentz factor γ to rapidity.' },
        '\\tanh': { name: 'Hyperbolic Tangent', type: 'operator', unit: 'operator', desc: 'Hyperbolic tangent function tanh(x) = sinh(x)/cosh(x), governing paramagnetism, solitons, and relativistic velocity β = tanh(φ).' },
        '\\coth': { name: 'Hyperbolic Cotangent', type: 'operator', unit: 'operator', desc: 'Hyperbolic cotangent function coth(x) = cosh(x)/sinh(x), appearing in Brillouin and quantum oscillator thermal averages.' },
        '\\sech': { name: 'Hyperbolic Secant', type: 'operator', unit: 'operator', desc: 'Hyperbolic secant function sech(x) = 1/cosh(x), characterizing KdV/NLS soliton and Pöschl-Teller profiles.' },
        '\\csch': { name: 'Hyperbolic Cosecant', type: 'operator', unit: 'operator', desc: 'Hyperbolic cosecant function csch(x) = 1/sinh(x).' },
        '\\lim': { name: 'Limit Operator', type: 'operator', unit: 'operator', desc: 'Evaluates the asymptotic value approached as a variable tends toward a target bound.' },
        '\\min': { name: 'Minimum Operator', type: 'operator', unit: 'operator', desc: 'Returns the smallest value among its arguments or over a specified domain.' },
        '\\max': { name: 'Maximum Operator', type: 'operator', unit: 'operator', desc: 'Returns the largest value among its arguments or over a specified domain.' },
        '\\sup': { name: 'Supremum (Least Upper Bound)', type: 'operator', unit: 'operator', desc: 'Returns the least upper bound of a set or function.' },
        '\\inf': { name: 'Infimum (Greatest Lower Bound)', type: 'operator', unit: 'operator', desc: 'Returns the greatest lower bound of a set or function.' },
        '\\Re': { name: 'Real Part Operator', type: 'operator', unit: 'operator', desc: 'Extracts the real component Re(z) of a complex quantity.' },
        '\\Im': { name: 'Imaginary Part Operator', type: 'operator', unit: 'operator', desc: 'Extracts the imaginary component Im(z) of a complex quantity.' },
        '\\infty': { name: 'Infinity', type: 'constant', unit: 'dimensionless', desc: 'Unbounded asymptotic limit exceeding any finite real magnitude.' },

        // Canonical Covariant Tensors & Compound Constants
        'k_B': { name: 'Boltzmann Constant', type: 'constant', unit: 'J/K', desc: 'Exact SI defining constant (1.380649 × 10⁻²³ J/K) linking microscopic thermal energy to temperature.' },
        'r_s': { name: 'Schwarzschild Radius', type: 'variable', unit: 'm', desc: 'Gravitational event-horizon radius r_s = 2GM/c² of a non-rotating mass M.' },
        'g_{\\mu\\nu}': { name: 'Spacetime Metric Tensor', type: 'variable', unit: 'dimensionless', desc: 'Symmetric rank-2 tensor defining invariant causal intervals ds² = g_μν dx^μ dx^ν on a Lorentzian manifold.' },
        'g^{\\mu\\nu}': { name: 'Inverse Metric Tensor', type: 'variable', unit: 'dimensionless', desc: 'Contravariant inverse of the spacetime metric tensor satisfying g^μα g_αν = δ^μ_ν.' },
        '\\eta_{\\mu\\nu}': { name: 'Minkowski Metric Tensor', type: 'constant', unit: 'dimensionless', desc: 'Flat-spacetime metric tensor of special relativity.' },
        '\\eta^{\\mu\\nu}': { name: 'Inverse Minkowski Metric Tensor', type: 'constant', unit: 'dimensionless', desc: 'Contravariant flat-spacetime metric tensor η^μν = diag(-1, +1, +1, +1).' },
        'R_{\\mu\\nu}': { name: 'Ricci Curvature Tensor', type: 'variable', unit: 'm⁻²', desc: 'Symmetric contraction of the Riemann curvature tensor measuring local volume distortion of geodesic bundles.' },
        'R^{\\mu\\nu}': { name: 'Contravariant Ricci Tensor', type: 'variable', unit: 'm⁻²', desc: 'Contravariant Ricci curvature tensor obtained by raising indices with the inverse metric.' },
        'G_{\\mu\\nu}': { name: 'Einstein Tensor', type: 'variable', unit: 'm⁻²', desc: 'Divergence-free trace-reversed curvature tensor G_μν = R_μν - ½ R g_μν governing spacetime geometry.' },
        'G^{\\mu\\nu}': { name: 'Contravariant Einstein Tensor', type: 'variable', unit: 'm⁻²', desc: 'Contravariant divergence-free curvature tensor G^μν = (8πG/c⁴) T^μν.' },
        'D_\\mu': { name: 'Gauge Covariant Derivative', type: 'operator', unit: 'm⁻¹', desc: 'Gauge-covariant spacetime derivative operator preserving local gauge invariance.' },
        'T_{\\mu\\nu}': { name: 'Stress-Energy-Momentum Tensor', type: 'variable', unit: 'J/m³', desc: 'Symmetric rank-2 tensor encoding energy density, momentum flux, pressure, and shear stress.' },
        'T^{\\mu\\nu}': { name: 'Contravariant Stress-Energy Tensor', type: 'variable', unit: 'J/m³', desc: 'Contravariant density and flux of four-momentum acting as the source of spacetime curvature.' },
        'F_{\\mu\\nu}': { name: 'Electromagnetic Field Strength Tensor', type: 'variable', unit: 'T or V/m', desc: 'Antisymmetric rank-2 Faraday tensor unifying electric and magnetic fields: F_μν = ∂_μ A_ν - ∂_ν A_μ.' },
        'F^{\\mu\\nu}': { name: 'Contravariant Faraday Tensor', type: 'variable', unit: 'T or V/m', desc: 'Contravariant electromagnetic field tensor entering the Maxwell Lagrangian density -¼ F_μν F^μν.' },
        '\\gamma^\\mu': { name: 'Dirac Gamma Matrices', type: 'operator', unit: 'dimensionless', desc: '4×4 Clifford-algebra matrices satisfying {γ^μ, γ^ν} = -2η^μν I₄ under the (-, +, +, +) metric convention.' },
        '\\Gamma^\\lambda_{\\mu\\nu}': { name: 'Christoffel Connection Symbols', type: 'variable', unit: 'm⁻¹', desc: 'Levi-Civita affine connection coefficients encoding parallel transport and gravitational tidal acceleration.' },

        // Lowercase Roman Letters
        'a': {
            name: 'Acceleration',
            type: 'variable',
            unit: 'm/s²',
            desc: 'The rate of change of velocity of an object with respect to time.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Linear Acceleration', type: 'variable', unit: 'm/s²', desc: 'Instantaneous charge or frame acceleration entering radiation and kinematic laws.', domain: 'electromagnetism' },
                { name: 'Proper or Frame Acceleration', type: 'variable', unit: 'm/s²', desc: 'Coordinate or proper acceleration magnitude in relativistic kinematics.', domain: 'relativity' },
                { name: 'Fluid Parcel Acceleration', type: 'variable', unit: 'm/s²', desc: 'Lagrangian or diffusive acceleration scale of a fluid element.', domain: 'fluid_dynamics' },
                { name: 'Lattice Constant', type: 'variable', unit: 'm', desc: 'Equilibrium Bravais unit-cell spacing in a crystalline solid.', domain: 'condensed_matter' },
                { name: 'Cosmic Scale Factor or Semi-Major Axis', type: 'variable', unit: 'dimensionless or m', desc: 'Cosmological FLRW expansion factor a(t) or Keplerian orbital semi-major axis.', domain: 'astrophysics' },
                { name: 'Expansion Parameter or Lie Index', type: 'variable', unit: 'dimensionless', desc: 'Expansion parameter, interval endpoint, or Lie algebra generator index.', domain: 'mathematics' },
                { name: 'Structural Scale Parameter', type: 'variable', unit: 'dimensionless', desc: 'Structural or cosmological scale parameter in a physical model.', domain: 'philosophy_of_physics' },
                { name: 'Thermodynamic Activity or Attraction Parameter', type: 'variable', unit: 'varies', desc: 'Intermolecular attraction parameter a, thermodynamic activity, or cosmic scale factor.', domain: 'thermodynamics' },
                { name: 'Characteristic Quantum Scale', type: 'variable', unit: 'm', desc: 'Characteristic quantum length scale, scattering length, or potential-well width.', domain: 'quantum_mechanics' }
            ]
        },
        'b': { name: 'Impact Parameter', type: 'variable', unit: 'm', desc: 'Perpendicular distance between the path of a projectile and the center of a potential field.' },
        'c': { name: 'Speed of Light', type: 'constant', unit: 'm/s', desc: 'The maximum speed at which all conventional matter and information in the universe can travel.' },
        'd': {
            name: 'Spatial Separation Distance',
            type: 'variable',
            unit: 'm',
            desc: 'Physical distance, lattice spacing, or proper spatial separation between two points.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Proper or Luminosity Distance', type: 'variable', unit: 'm (or Mpc)', desc: 'Cosmological or astrometric distance separating source and observer.', domain: 'astrophysics' },
                { name: 'Proper Spatial Separation', type: 'variable', unit: 'm or dimensionless', desc: 'Proper spatial distance or spacetime manifold dimension.', domain: 'relativity' },
                { name: 'Conductor or Plate Separation', type: 'variable', unit: 'm', desc: 'Characteristic separation distance between charges, plates, or slits.', domain: 'electromagnetism' },
                { name: 'Interplanar Crystal Spacing', type: 'variable', unit: 'm', desc: 'Bragg interplanar spacing or sublattice displacement vector in a crystal.', domain: 'condensed_matter' },
                { name: 'Manifold Dimension or Metric Distance', type: 'variable', unit: 'dimensionless or m', desc: 'Topological/manifold dimension or metric space distance function.', domain: 'mathematics' },
                { name: 'Down-Quark Spinor or Dipole Moment', type: 'variable', unit: 'varies', desc: 'Down-type quark spinor field d or particle electric dipole moment.', domain: 'quantum_mechanics' },
                { name: 'Conduit Diameter or Separation', type: 'variable', unit: 'm', desc: 'Characteristic separation distance or hydraulic diameter.', domain: 'fluid_dynamics' },
                { name: 'Inter-Body Relational Distance', type: 'variable', unit: 'm', desc: 'Relational spatial separation distance between bodies or events (e.g. d_αβ = |x_α - x_β|).', domain: 'philosophy_of_physics' }
            ]
        },
        'e': { name: 'Elementary Charge or Euler\'s Base', type: 'constant', unit: 'C', desc: 'The electric charge carried by a single proton, or the mathematical base of natural logarithms.' },
        'f': { name: 'Frequency', type: 'variable', unit: 'Hz', desc: 'The number of occurrences of a repeating event per unit of time.' },
        'g': {
            name: 'Gravitational Acceleration',
            type: 'constant',
            unit: 'm/s²',
            desc: 'The local acceleration imparted to objects due to gravity (approx. 9.81 m/s² on Earth).',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Surface Gravity', type: 'variable', unit: 'm/s²', desc: 'Local gravitational acceleration g = GM/R² at a stellar or planetary surface.', domain: 'astrophysics' },
                { name: 'Gravitational Body Acceleration', type: 'variable', unit: 'm/s²', desc: 'Gravitational acceleration field driving buoyancy and hydrostatic pressure gradients.', domain: 'fluid_dynamics' },
                { name: 'Metric Tensor Determinant', type: 'variable', unit: 'dimensionless', desc: 'Determinant det(g_μν) or Riemannian metric tensor defining manifold geometry.', domain: 'relativity' },
                { name: 'Riemannian Metric Tensor', type: 'variable', unit: 'dimensionless', desc: 'Smooth symmetric bilinear metric tensor on a differentiable manifold.', domain: 'mathematics' },
                { name: 'Interaction Coupling or Landé Factor', type: 'variable', unit: 'dimensionless or J·m³', desc: 'Electron-phonon/mean-field coupling constant or magnetic gyromagnetic factor.', domain: 'condensed_matter' },
                { name: 'Statistical Degeneracy Factor', type: 'variable', unit: 'dimensionless', desc: 'Number of microscopic quantum states sharing the same energy level.', domain: 'thermodynamics' },
                { name: 'Electromagnetic Momentum Density', type: 'variable', unit: 'kg/(m²·s) or Wb', desc: 'Electromagnetic momentum density g = S/c² or Dirac magnetic monopole charge.', domain: 'electromagnetism' },
                { name: 'Spacetime Metric Field', type: 'variable', unit: 'dimensionless', desc: 'Dynamical Riemannian or Lorentzian spacetime metric configuration g.', domain: 'philosophy_of_physics' },
                { name: 'Gauge Coupling Constant', type: 'variable', unit: 'dimensionless', desc: 'A parameter determining the strength of a gauge interaction (e.g. strong, weak, or electromagnetic coupling).', domain: 'quantum_mechanics' }
            ]
        },
        'h': { name: 'Planck Constant', type: 'constant', unit: 'J·s', desc: 'The quantum of electromagnetic action relating photon energy to frequency.' },
        'i': {
            name: 'Imaginary Unit',
            type: 'constant',
            unit: 'dimensionless',
            desc: 'Complex unit satisfying i² = -1, or discrete particle/coordinate index.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Imaginary Unit', type: 'constant', unit: 'dimensionless', desc: 'The mathematical constant defined by the property i² = -1.', domain: 'quantum_mechanics' },
                { name: 'Imaginary Unit', type: 'constant', unit: 'dimensionless', desc: 'The mathematical constant defined by the property i² = -1.', domain: 'electromagnetism' },
                { name: 'Imaginary Unit', type: 'constant', unit: 'dimensionless', desc: 'The complex unit satisfying i² = -1 in complex analysis and Fourier theory.', domain: 'mathematics' },
                { name: 'Imaginary Unit', type: 'constant', unit: 'dimensionless', desc: 'The complex unit i² = -1 entering Bloch phases and Green\'s functions.', domain: 'condensed_matter' },
                { name: 'Imaginary Unit', type: 'constant', unit: 'dimensionless', desc: 'The complex unit i² = -1 in wave envelopes and linear stability eigenmodes.', domain: 'fluid_dynamics' },
                { name: 'Imaginary Unit', type: 'constant', unit: 'dimensionless', desc: 'The complex unit i² = -1 in optical phasors and transfer matrices.', domain: 'optics' },
                { name: 'Imaginary Unit or Orbital Inclination', type: 'constant', unit: 'dimensionless or rad', desc: 'Complex unit i² = -1 in radiative wave expansions or orbital inclination angle.', domain: 'astrophysics' },
                { name: 'Imaginary Unit', type: 'constant', unit: 'dimensionless', desc: 'Complex unit satisfying i² = -1 in quantum and foundational state evolutions.', domain: 'philosophy_of_physics' },
                { name: 'Imaginary Unit', type: 'constant', unit: 'dimensionless', desc: 'Complex unit satisfying i² = -1 in relativistic wave and spinor equations.', domain: 'relativity' },
                { name: 'Imaginary Unit or Microstate Index', type: 'constant', unit: 'dimensionless', desc: 'Complex unit i² = -1 or discrete microstate index.', domain: 'thermodynamics' }
            ]
        },
        'j': { name: 'Electric Current Density', type: 'variable', unit: 'A/m²', desc: 'The flow of electric current per unit cross-sectional area.' },
        'k': {
            name: 'Wave Number or Spring Stiffness',
            type: 'variable',
            unit: 'rad/m or J/K',
            desc: 'Spatial wave number k = 2π/λ, spring stiffness, or Boltzmann constant depending on domain.',
            domain: 'thermodynamics',
            alternatives: [
                { name: 'Spring Constant', type: 'variable', unit: 'N/m', desc: 'The force constant representing the stiffness of a spring (Hooke\'s Law).', domain: 'classical_mechanics' },
                { name: 'Wave Number', type: 'variable', unit: 'rad/m', desc: 'Spatial phase frequency k = 2π/λ = p/ℏ of a quantum state or field mode.', domain: 'quantum_mechanics' },
                { name: 'Wave Number', type: 'variable', unit: 'rad/m', desc: 'Electromagnetic propagation wave number k = ω/c = 2π/λ.', domain: 'electromagnetism' },
                { name: 'Crystal Wavevector Magnitude', type: 'variable', unit: 'rad/m', desc: 'Reciprocal-space Bloch wavevector magnitude within the Brillouin zone.', domain: 'condensed_matter' },
                { name: 'Perturbation Wave Number', type: 'variable', unit: 'rad/m', desc: 'Spatial wave number indexing hydrodynamic modes or turbulent energy spectra E(k).', domain: 'fluid_dynamics' },
                { name: 'Comoving Wavenumber or Spatial Curvature', type: 'variable', unit: 'dimensionless or Mpc⁻¹', desc: 'FLRW spatial curvature sign k ∈ {-1, 0, +1} or comoving perturbation wavenumber.', domain: 'astrophysics' },
                { name: 'Spatial Curvature Parameter', type: 'variable', unit: 'dimensionless', desc: 'Gaussian/FLRW spatial curvature index k ∈ {-1, 0, +1}.', domain: 'relativity' },
                { name: 'Fourier Wavenumber', type: 'variable', unit: 'rad/m or integer', desc: 'Spectral frequency variable or discrete summation index.', domain: 'mathematics' },
                { name: 'Spatial Curvature or Wave Number', type: 'variable', unit: 'dimensionless or rad/m', desc: 'Cosmological spatial curvature sign k or wave number.', domain: 'philosophy_of_physics' },
                { name: 'Wave Vector', type: 'variable', unit: 'rad/m', desc: 'A vector indicating the direction and rate of space-phase variation of a wave.', domain: 'optics' }
            ]
        },
        'l': { name: 'Characteristic Length or Orbital Quantum Number', type: 'variable', unit: 'm', desc: 'The physical size of an object, or orbital angular momentum quantum number.' },
        'm': { name: 'Mass', type: 'variable', unit: 'kg', desc: 'A fundamental measure of the amount of matter in a body and its resistance to acceleration.' },
        'n': { name: 'Refractive Index or Number Density', type: 'variable', unit: 'dimensionless or m⁻³', desc: 'The ratio of speed of light in vacuum to that in a medium, or particles per unit volume.' },
        'o': {
            name: 'Coordinate Origin',
            type: 'variable',
            unit: 'dimensionless',
            desc: 'The starting point of a coordinate system, or baseline shift.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Empirical Observation Statement', type: 'variable', unit: 'event', desc: 'An individual observational sentence, proposition, or experimental measurement outcome.', domain: 'philosophy_of_physics' }
            ]
        },
        'p': {
            name: 'Linear Momentum',
            type: 'variable',
            unit: 'kg·m/s',
            desc: 'The product of the mass and velocity of a body, representing its quantity of motion.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Canonical Particle Momentum', type: 'variable', unit: 'kg·m/s', desc: 'Relativistic or quantum momentum p = ℏk governing matter-wave dispersion.', domain: 'quantum_mechanics' },
                { name: 'Relativistic Momentum', type: 'variable', unit: 'kg·m/s', desc: 'Spatial or four-momentum magnitude p = γmv in relativistic dynamics.', domain: 'relativity' },
                { name: 'Fluid Pressure', type: 'variable', unit: 'Pa', desc: 'Isotropic thermodynamic or hydrodynamic pressure field in a continuum fluid.', domain: 'fluid_dynamics' },
                { name: 'Radiation or Degeneracy Pressure', type: 'variable', unit: 'Pa or kg·m/s', desc: 'Isotropic stellar/cosmological pressure or relativistic Fermi momentum.', domain: 'astrophysics' },
                { name: 'Crystal Quasiparticle Momentum', type: 'variable', unit: 'kg·m/s', desc: 'Momentum of charge carriers or quasiparticle excitations.', domain: 'condensed_matter' },
                { name: 'Symplectic Momentum or Norm Exponent', type: 'variable', unit: 'dimensionless', desc: 'Dual symplectic momentum coordinate or Lp norm exponent.', domain: 'mathematics' },
                { name: 'Pressure', type: 'variable', unit: 'Pa', desc: 'The perpendicular force applied per unit area on a boundary.', domain: 'thermodynamics' },
                { name: 'Electric Dipole Moment', type: 'variable', unit: 'C·m', desc: 'A measure of the separation of positive and negative electrical charges in a system.', domain: 'electromagnetism' },
                { name: 'Epistemic Probability Density', type: 'variable', unit: 'dimensionless or kg·m/s', desc: 'Ontic/epistemic probability distribution p(λ|ψ) or canonical phase-space momentum.', domain: 'philosophy_of_physics' }
            ]
        },
        'q': { name: 'Electric Charge', type: 'variable', unit: 'C', desc: 'A physical property of matter that causes it to experience a force when placed in an electromagnetic field.' },
        'r': {
            name: 'Radial Distance',
            type: 'variable',
            unit: 'm',
            desc: 'The coordinate representing spatial position or radial distance from a central origin.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Position Vector Magnitude', type: 'variable', unit: 'm', desc: 'The radial coordinate or magnitude of the position vector from an origin.', domain: 'quantum_mechanics' },
                { name: 'Radial Distance', type: 'variable', unit: 'm', desc: 'The distance from a central charge, current element, or multipole origin.', domain: 'electromagnetism' },
                { name: 'Radial Coordinate (Schwarzschild or Boyer-Lindquist)', type: 'variable', unit: 'm', desc: 'Areal or radial coordinate parameterizing curved spacetime around a central mass.', domain: 'relativity' },
                { name: 'Radial Stellar Coordinate', type: 'variable', unit: 'm', desc: 'Radial distance from the center of a star, galaxy, or gravitating mass.', domain: 'astrophysics' },
                { name: 'Interparticle Separation Distance', type: 'variable', unit: 'm', desc: 'Spatial separation r = |r₁ - r₂| entering pair correlation and interaction potentials.', domain: 'condensed_matter' },
                { name: 'Radial Coordinate', type: 'variable', unit: 'm', desc: 'Cylindrical or spherical radial coordinate in a flow field.', domain: 'fluid_dynamics' },
                { name: 'Interparticle Distance', type: 'variable', unit: 'm', desc: 'Microscopic separation distance between interacting particles.', domain: 'thermodynamics' },
                { name: 'Radial Spherical Coordinate', type: 'variable', unit: 'm', desc: 'Euclidean radial distance r = √(x² + y² + z²) from the coordinate origin.', domain: 'mathematics' },
                { name: 'Relational Spatial Distance', type: 'variable', unit: 'm', desc: 'Spatial position coordinate or inter-body relational separation distance.', domain: 'philosophy_of_physics' }
            ]
        },
        's': { name: 'Spacetime Interval or Arc Length', type: 'variable', unit: 's', desc: 'The SI unit of time, or the invariant interval traversed by a clock.' },
        't': { name: 'Time', type: 'variable', unit: 's', desc: 'The progress of existence and events in the past, present, and future.' },
        'u': { name: 'Flow Velocity or Specific Internal Energy', type: 'variable', unit: 'm/s or J/kg', desc: 'Speed along a particular coordinate direction, or internal energy per unit mass.' },
        'v': { name: 'Velocity', type: 'variable', unit: 'm/s', desc: 'The rate of change of position of an object with respect to time.' },
        'w': { name: 'Equation-of-State Parameter or Width', type: 'variable', unit: 'm or rad/s', desc: 'Horizontal size, or rate of rotation along a particular axis.' },
        'x': { name: 'Cartesian Coordinate X', type: 'variable', unit: 'm', desc: 'The spatial displacement along the horizontal coordinate dimension.' },
        'y': { name: 'Cartesian Coordinate Y', type: 'variable', unit: 'm', desc: 'The spatial displacement along the vertical coordinate dimension.' },
        'z': { name: 'Cartesian Coordinate Z', type: 'variable', unit: 'm', desc: 'The spatial displacement along the depth coordinate dimension.' },

        // Uppercase Roman Letters
        'A': { name: 'Surface Area or Vector Potential', type: 'variable', unit: 'm² or V·s/m', desc: 'The measure of a 2D surface, or the electrodynamic magnetic vector potential.' },
        'B': {
            name: 'Magnetic Field Strength',
            type: 'variable',
            unit: 'T',
            desc: 'The magnetic flux density representing electromagnetic field induction.',
            domain: 'electromagnetism',
            alternatives: [
                { name: 'Magnetic Flux Density', type: 'variable', unit: 'T', desc: 'Stellar, pulsar, or interstellar magnetic field strength.', domain: 'astrophysics' },
                { name: 'Magnetic Flux Density', type: 'variable', unit: 'T', desc: 'Applied or internal magnetic induction governing Zeeman, Landau, and Hall phenomena.', domain: 'condensed_matter' },
                { name: 'Magnetic Field (MHD)', type: 'variable', unit: 'T', desc: 'Magnetohydrodynamic magnetic induction field frozen into or diffusing through a conducting fluid.', domain: 'fluid_dynamics' },
                { name: 'Magnetic Field or Second Virial Coefficient', type: 'variable', unit: 'T or m³/mol', desc: 'External magnetic field or second virial expansion coefficient B(T).', domain: 'thermodynamics' },
                { name: 'Magnetic Flux Density', type: 'variable', unit: 'T or varies', desc: 'Magnetic field vector or second spatial/spacetime vector in an inner product.', domain: 'relativity' },
                { name: 'Magnetic Flux Density', type: 'variable', unit: 'T or varies', desc: 'Magnetic field strength or second dynamical observable in a commutator/product.', domain: 'classical_mechanics' },
                { name: 'Magnetic Field Observable', type: 'variable', unit: 'T', desc: 'Magnetic field operator or field observable in foundational uncertainty relations.', domain: 'philosophy_of_physics' },
                { name: 'Linear Operator or Matrix Operand', type: 'variable', unit: 'varies', desc: 'Second matrix, tensor, or bilinear form operand B.', domain: 'mathematics' },
                { name: 'Weak Hypercharge Gauge Field', type: 'variable', unit: 'varies', desc: 'U(1)_Y weak hypercharge gauge field or quantum observable operator.', domain: 'quantum_mechanics' }
            ]
        },
        'C': { name: 'Electrical Capacitance or Heat Capacity', type: 'variable', unit: 'F or J/K', desc: 'The ability of a body to store electrical charge, or thermal energy needed to change temperature.' },
        'D': {
            name: 'Electric Displacement Field',
            type: 'variable',
            unit: 'C/m²',
            desc: 'The displacement flux density representing electric charge polarization in media.',
            domain: 'electromagnetism',
            alternatives: [
                { name: 'Gauge Covariant Derivative', type: 'operator', unit: 'operator', desc: 'A generalization of the derivative that preserves gauge invariance in field theories.', domain: 'quantum_mechanics' },
                { name: 'Relativistic Doppler Factor', type: 'variable', unit: 'dimensionless or m⁻¹', desc: 'Relativistic beaming Doppler factor D = [γ(1 - β cos θ)]⁻¹ or covariant derivative.', domain: 'relativity' },
                { name: 'Diffusion Coefficient', type: 'variable', unit: 'm²/s', desc: 'Molecular or thermal mass diffusivity governing Fickian transport.', domain: 'thermodynamics' },
                { name: 'Molecular Diffusivity or Conduit Diameter', type: 'variable', unit: 'm²/s or m', desc: 'Scalar diffusion coefficient or characteristic hydraulic diameter.', domain: 'fluid_dynamics' },
                { name: 'Carrier Diffusion Coefficient', type: 'variable', unit: 'm²/s or J·m²', desc: 'Carrier diffusion coefficient or spin-wave/bending stiffness.', domain: 'condensed_matter' },
                { name: 'Cosmological Angular-Diameter Distance', type: 'variable', unit: 'm (or Mpc)', desc: 'Cosmological distance measure or aperture diameter.', domain: 'astrophysics' },
                { name: 'Differential Operator or Integration Domain', type: 'variable', unit: 'varies', desc: 'Differential operator D, observed dataset D in Bayesian inference, or integration domain.', domain: 'mathematics' },
                { name: 'Empirical Data Set', type: 'variable', unit: 'empirical_space', desc: 'Observed empirical dataset conditioning Bayesian or hypothetico-deductive inference.', domain: 'philosophy_of_physics' }
            ]
        },
        'E': {
            name: 'Total Energy',
            type: 'variable',
            unit: 'J',
            desc: 'The total kinetic and potential capacity of a physical system.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Empirical Evidence Set', type: 'variable', unit: 'empirical_space', desc: 'The collection of verified empirical observations and experimental data supporting or falsifying a theoretical model.', domain: 'philosophy_of_physics' },
                { name: 'Electric Field Strength', type: 'variable', unit: 'V/m', desc: 'The force per unit charge exerted on a test charge in an electric field.', domain: 'electromagnetism' },
                { name: 'Optical Electric Field Amplitude', type: 'variable', unit: 'V/m', desc: 'Electric field vector of a propagating electromagnetic wave.', domain: 'optics' },
                { name: 'Total Energy', type: 'variable', unit: 'J', desc: 'The energy eigenvalue or total energy of a quantum state.', domain: 'quantum_mechanics' },
                { name: 'Relativistic Total Energy', type: 'variable', unit: 'J', desc: 'Total relativistic energy E = γmc² combining rest-mass and kinetic energy.', domain: 'relativity' },
                { name: 'Particle or Photon Energy', type: 'variable', unit: 'J (or eV)', desc: 'Total particle, radiative, or orbital energy in an astrophysical system.', domain: 'astrophysics' },
                { name: 'Microstate or Internal Energy', type: 'variable', unit: 'J', desc: 'Energy of a microscopic configuration or thermodynamic ensemble.', domain: 'thermodynamics' },
                { name: 'Electronic Band Energy', type: 'variable', unit: 'J (or eV)', desc: 'Electronic band energy E(k) or excitation energy.', domain: 'condensed_matter' },
                { name: 'Turbulent or Wave Energy', type: 'variable', unit: 'J or m³⋅s⁻²', desc: 'Flow energy or turbulent spectral energy density E(k).', domain: 'fluid_dynamics' },
                { name: 'System Energy or Expected Value', type: 'variable', unit: 'J or dimensionless', desc: 'System energy variable or mathematical expectation value.', domain: 'mathematics' }
            ]
        },
        'F': {
            name: 'Force',
            type: 'variable',
            unit: 'N',
            desc: 'An interaction that causes an object to undergo a change in velocity.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Helmholtz Free Energy', type: 'variable', unit: 'J', desc: 'A thermodynamic potential F = U - TS measuring isothermal useful work.', domain: 'thermodynamics' },
                { name: 'Helmholtz Free Energy or Structure Factor', type: 'variable', unit: 'J or dimensionless', desc: 'Landau/Helmholtz free energy functional or X-ray atomic structure factor.', domain: 'condensed_matter' },
                { name: 'Lorentz Force or Field Strength', type: 'variable', unit: 'N or T', desc: 'Electromagnetic Lorentz force vector or field-strength tensor component.', domain: 'electromagnetism' },
                { name: 'Relativistic Force Vector', type: 'variable', unit: 'N', desc: 'Spatial three-force or Minkowski force acting on a relativistic particle.', domain: 'relativity' },
                { name: 'Gauge Field-Strength Tensor', type: 'variable', unit: 'varies', desc: 'Gauge field-strength tensor F_μν or scattering form factor.', domain: 'quantum_mechanics' },
                { name: 'Radiative Flux', type: 'variable', unit: 'W/m²', desc: 'Bolometric or monochromatic radiative energy flux across unit area.', domain: 'astrophysics' },
                { name: 'Hydrodynamic Body Force', type: 'variable', unit: 'N', desc: 'Hydrodynamic force or conserved flux vector.', domain: 'fluid_dynamics' },
                { name: 'Force Law Functional', type: 'variable', unit: 'N', desc: 'Dynamical force vector governing Newtonian or causal trajectories.', domain: 'philosophy_of_physics' }
            ]
        },
        'G': {
            name: 'Gravitational Constant',
            type: 'constant',
            unit: 'm³/(kg·s²)',
            desc: 'Empirical physical constant in Newton\'s law of universal gravitation.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Gravitational Constant', type: 'constant', unit: 'm³/(kg·s²)', desc: 'Universal Newtonian gravitational constant G ≈ 6.674×10⁻¹¹ m³/(kg·s²).', domain: 'astrophysics' },
                { name: 'Gravitational Constant', type: 'constant', unit: 'm³/(kg·s²)', desc: 'Universal gravitational coupling constant entering κ = 8πG/c⁴ in Einstein\'s equations.', domain: 'relativity' },
                { name: 'Gravitational Constant', type: 'constant', unit: 'm³/(kg·s²)', desc: 'Universal gravitational constant entering Planck-scale and holographic bounds.', domain: 'philosophy_of_physics' },
                { name: 'Gibbs Free Energy', type: 'variable', unit: 'J', desc: 'A thermodynamic potential G = H - TS measuring maximum non-expansion work at fixed T and P.', domain: 'thermodynamics' },
                { name: 'Electrical Conductance or Reciprocal Lattice Vector', type: 'variable', unit: 'S or m⁻¹', desc: 'Quantum/electrical conductance G = I/V or reciprocal lattice vector.', domain: 'condensed_matter' },
                { name: 'Green\'s Propagator or Gluon Field', type: 'variable', unit: 'varies', desc: 'SU(3) gluon gauge field or two-point Green\'s function propagator.', domain: 'quantum_mechanics' },
                { name: 'Electrostatic Green\'s Function', type: 'variable', unit: 'm⁻¹', desc: 'Point-source impulse-response Green\'s function G(r, r\') solving Poisson or Helmholtz field equations.', domain: 'electromagnetism' },
                { name: 'Green\'s Function or Symmetry Group', type: 'variable', unit: 'varies', desc: 'Integral kernel Green\'s function or Lie/symmetry group G.', domain: 'mathematics' }
            ]
        },
        'H': {
            name: 'Hamiltonian Function',
            type: 'variable',
            unit: 'J',
            desc: 'The operator or function representing the total energy of a physical system.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Enthalpy or Boltzmann H-Functional', type: 'variable', unit: 'J', desc: 'Thermodynamic enthalpy H = U + PV or Boltzmann kinetic H-functional.', domain: 'thermodynamics' },
                { name: 'System Hamiltonian', type: 'variable', unit: 'J', desc: 'The Hermitian operator generating unitary time evolution and representing total energy.', domain: 'quantum_mechanics' },
                { name: 'Many-Body Lattice Hamiltonian', type: 'variable', unit: 'J', desc: 'Many-body or spin Hamiltonian governing collective excitations.', domain: 'condensed_matter' },
                { name: 'Auxiliary Magnetic Field Strength', type: 'variable', unit: 'A/m', desc: 'The auxiliary magnetic field vector H = B/μ₀ - M in magnetized media.', domain: 'electromagnetism' },
                { name: 'Hubble Parameter or Scale Height', type: 'variable', unit: 's⁻¹ (or km·s⁻¹·Mpc⁻¹) or m', desc: 'Cosmological expansion rate H(z) = ȧ/a or hydrostatic pressure scale height.', domain: 'astrophysics' },
                { name: 'Hubble Expansion Rate or Hamiltonian', type: 'variable', unit: 's⁻¹ or J', desc: 'FLRW expansion rate H = ȧ/a or ADM gravitational Hamiltonian.', domain: 'relativity' },
                { name: 'Hydraulic Head or Layer Depth', type: 'variable', unit: 'm', desc: 'Total Bernoulli hydraulic head or undisturbed fluid layer depth.', domain: 'fluid_dynamics' },
                { name: 'Theoretical Hypothesis or Hamiltonian', type: 'variable', unit: 'theoretical_structure or J', desc: 'Scientific hypothesis H under Bayesian evaluation or system Hamiltonian.', domain: 'philosophy_of_physics' },
                { name: 'Hamiltonian Function or Hilbert Space', type: 'variable', unit: 'varies', desc: 'Smooth symplectic Hamiltonian function H on phase space or Hilbert space.', domain: 'mathematics' }
            ]
        },
        '\\mathcal{H}': {
            name: 'Hamiltonian Density',
            type: 'variable',
            unit: 'J/m³',
            desc: 'The Hamiltonian per unit volume in field theories.',
            domain: 'quantum_mechanics'
        },
        'I': { name: 'Electric Current or Moment of Inertia', type: 'variable', unit: 'A or kg·m²', desc: 'The rate of flow of electric charge, or resistance to rotational acceleration.' },
        'J': { name: 'Current Density or Total Angular Momentum', type: 'variable', unit: 'kg·m²/s or A/m²', desc: 'Rotational momentum vector, or flow of electric charge per unit area.' },
        'K': { name: 'Kinetic Energy or Bulk Modulus', type: 'variable', unit: 'J or Pa', desc: 'Energy possessed by an object due to its motion, or resistance to uniform compression.' },
        'L': {
            name: 'Lagrangian or Angular Momentum',
            type: 'variable',
            unit: 'J or kg·m²/s',
            desc: 'The dynamical Lagrangian L = T - V or orbital angular momentum of a mechanical system.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Self-Inductance', type: 'variable', unit: 'H', desc: 'The property of a conductor by which a change in current induces an electromotive force.', domain: 'electromagnetism' },
                { name: 'Optical Cavity Length or Luminosity', type: 'variable', unit: 'W or m', desc: 'Total radiant power emitted by a source, or optical path/cavity length.', domain: 'optics' },
                { name: 'Bolometric Stellar Luminosity', type: 'variable', unit: 'W (or erg/s)', desc: 'Total electromagnetic or neutrino radiant power emitted by an astronomical body.', domain: 'astrophysics' },
                { name: 'System Length or Radiant Power', type: 'variable', unit: 'W or m', desc: 'Radiant thermal power or macroscopic box length.', domain: 'thermodynamics' },
                { name: 'Relativistic Lagrangian or Angular Momentum', type: 'variable', unit: 'J or kg·m²/s', desc: 'Worldline Lagrangian generating geodesic equations, or conserved angular momentum.', domain: 'relativity' },
                { name: 'System Lagrangian or Confinement Length', type: 'variable', unit: 'J or m', desc: 'Feynman path-integral Lagrangian L(x, ẋ) or spatial confinement length.', domain: 'quantum_mechanics' },
                { name: 'Characteristic Flow Length Scale', type: 'variable', unit: 'm', desc: 'Integral length scale or obstacle dimension entering Reynolds and Mach numbers.', domain: 'fluid_dynamics' },
                { name: 'Conductor Length or Lorenz Number', type: 'variable', unit: 'm or W·Ω/K²', desc: 'Mesoscopic conductor length or Wiedemann-Franz Lorenz ratio.', domain: 'condensed_matter' },
                { name: 'Dynamical Lagrangian Function', type: 'variable', unit: 'J or formal_language', desc: 'Action integrand L(x, ẋ, t) or formal syntactic language of a theory.', domain: 'philosophy_of_physics' },
                { name: 'Linear Differential Operator', type: 'operator', unit: 'operator', desc: 'Sturm-Liouville differential operator or curve arc-length functional.', domain: 'mathematics' }
            ]
        },
        '\\mathcal{L}': {
            name: 'Lagrangian',
            type: 'variable',
            unit: 'J',
            desc: 'A function describing the state of a dynamic system, equal to kinetic energy minus potential energy (L = T - V).',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Lagrangian Density', type: 'variable', unit: 'J/m³', desc: 'Relativistic local field Lagrangian density whose four-volume integral gives the action.', domain: 'quantum_mechanics' },
                { name: 'Covariant Lagrangian Density', type: 'variable', unit: 'J/m³', desc: 'Scalar-density integrand (e.g. Einstein-Hilbert or matter Lagrangian density) in curved spacetime.', domain: 'relativity' },
                { name: 'Electromagnetic Lagrangian Density', type: 'variable', unit: 'J/m³', desc: 'Maxwell field Lagrangian density L = -¼ μ₀⁻¹ F_μν F^μν + J^μ A_μ.', domain: 'electromagnetism' },
                { name: 'Cosmological Field Lagrangian Density', type: 'variable', unit: 'J/m³', desc: 'Scalar-field or dark-matter Lagrangian density in cosmological dynamics.', domain: 'astrophysics' },
                { name: 'Effective Field Lagrangian Density', type: 'variable', unit: 'J/m³', desc: 'Effective continuum Lagrangian density for collective condensed-matter fields.', domain: 'condensed_matter' },
                { name: 'Field Lagrangian Density', type: 'variable', unit: 'J/m³ or dimensionless', desc: 'Field-theoretic Lagrangian density or statistical likelihood function.', domain: 'philosophy_of_physics' },
                { name: 'Laplace Transform Operator', type: 'operator', unit: 'operator', desc: 'Laplace integral transform, log-likelihood functional, or differential operator.', domain: 'mathematics' }
            ]
        },
        'M': { name: 'System Mass or Magnetization', type: 'variable', unit: 'kg or A/m', desc: 'The total inertial mass of a system, or net magnetic dipole moment density.' },
        'N': { name: 'Particle Count or Normal Force', type: 'variable', unit: 'dimensionless or N', desc: 'The total count of atoms/molecules, or perpendicular contact force.' },
        'O': {
            name: 'Asymptotic Order or Observable',
            type: 'variable',
            unit: 'dimensionless',
            desc: 'A mathematical action performed on a state vector, or asymptotic growth boundary.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Empirical Observation Space', type: 'variable', unit: 'empirical_space', desc: 'The set of all possible empirical observation sentences or observable events.', domain: 'philosophy_of_physics' },
                { name: 'Observable Operator', type: 'operator', unit: 'varies', desc: 'Hermitian operator representing a measurable physical quantity on Hilbert space.', domain: 'quantum_mechanics' },
                { name: 'Asymptotic Order Notation', type: 'operator', unit: 'operator', desc: 'Big-O asymptotic order notation or orthogonal transformation group O(n).', domain: 'mathematics' },
                { name: 'Scaling Order Operator', type: 'variable', unit: 'varies', desc: 'Renormalization-group scaling operator or asymptotic expansion order.', domain: 'condensed_matter' }
            ]
        },
        'P': {
            name: 'Pressure',
            type: 'variable',
            unit: 'Pa',
            desc: 'The perpendicular force exerted per unit area on the boundary of a system.',
            domain: 'thermodynamics',
            alternatives: [
                { name: 'Mechanical Power or Total Momentum', type: 'variable', unit: 'W or kg·m/s', desc: 'Instantaneous mechanical power dW/dt or total system linear momentum.', domain: 'classical_mechanics' },
                { name: 'Measurement Probability or Projector', type: 'variable', unit: 'dimensionless', desc: 'Born-rule measurement probability or orthogonal Hilbert-space projector.', domain: 'quantum_mechanics' },
                { name: 'Radiated Power or Electric Polarization', type: 'variable', unit: 'W or C/m²', desc: 'Electromagnetic radiated power (Larmor/synchrotron) or dipole polarization density.', domain: 'electromagnetism' },
                { name: 'Fluid Pressure', type: 'variable', unit: 'Pa', desc: 'Isotropic hydrodynamic pressure field driving momentum transport.', domain: 'fluid_dynamics' },
                { name: 'Hydrostatic or Cosmological Pressure', type: 'variable', unit: 'Pa (or dyn/cm²)', desc: 'Thermal, radiation, or degenerate pressure supporting hydrostatic or cosmic evolution.', domain: 'astrophysics' },
                { name: 'Isotropic Fluid Pressure', type: 'variable', unit: 'Pa or W', desc: 'Isotropic rest-frame fluid pressure in T_μν or relativistic radiated power.', domain: 'relativity' },
                { name: 'Electric Polarization or Pressure', type: 'variable', unit: 'C/m² or Pa', desc: 'Macroscopic electric polarization density or hydrostatic pressure.', domain: 'condensed_matter' },
                { name: 'Probability Measure or Legendre Polynomial', type: 'variable', unit: 'dimensionless', desc: 'Probability measure on an event algebra or Legendre polynomial P_l(x).', domain: 'mathematics' },
                { name: 'Epistemic or Objective Probability', type: 'variable', unit: 'dimensionless', desc: 'Credence or physical propensity assigned to a proposition or quantum event.', domain: 'philosophy_of_physics' }
            ]
        },
        'Q': {
            name: 'Total Charge',
            type: 'variable',
            unit: 'C',
            desc: 'The net electrical charge of a system.',
            domain: 'electromagnetism',
            alternatives: [
                { name: 'Heat', type: 'variable', unit: 'J', desc: 'Thermal energy transferred between systems due to a temperature difference.', domain: 'thermodynamics' },
                { name: 'Generalized Coordinate or Quality Factor', type: 'variable', unit: 'varies', desc: 'Canonical coordinate after transformation or oscillator quality factor.', domain: 'classical_mechanics' },
                { name: 'Nuclear Reaction Energy Release', type: 'variable', unit: 'J (or MeV) or W', desc: 'Net rest-mass energy released in a nuclear reaction or radioactive heating rate.', domain: 'astrophysics' },
                { name: 'Volumetric Flow Rate', type: 'variable', unit: 'm³/s', desc: 'Volume of fluid passing through a cross-section per unit time.', domain: 'fluid_dynamics' },
                { name: 'Conserved Noether Charge', type: 'variable', unit: 'C or dimensionless', desc: 'Conserved quantum generator or electric charge eigenvalue.', domain: 'quantum_mechanics' },
                { name: 'Black Hole Electric Charge', type: 'variable', unit: 'C', desc: 'Total electric charge parameter of an electrovacuum spacetime.', domain: 'relativity' },
                { name: 'Momentum Transfer Vector (Scattering Wavevector)', type: 'variable', unit: 'rad/m', desc: 'Wavevector transfer Q = k_i - k_f probing dynamic structure factors S(Q, ω) in scattering.', domain: 'condensed_matter' },
                { name: 'Optical Cavity Quality Factor', type: 'variable', unit: 'dimensionless', desc: 'Ratio of stored electromagnetic energy to energy dissipated per radian cycle.', domain: 'optics' }
            ]
        },
        'R': {
            name: 'Characteristic Radius',
            type: 'variable',
            unit: 'm',
            desc: 'Macroscopic radius of curvature, orbital radius, or spherical boundary radius.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Ricci Scalar Curvature', type: 'variable', unit: 'm⁻²', desc: 'Trace R = g^μν R_μν of the Ricci curvature tensor measuring intrinsic scalar spacetime curvature.', domain: 'relativity' },
                { name: 'Molar Gas Constant', type: 'constant', unit: 'J/(mol·K)', desc: 'Universal ideal-gas constant R = N_A k_B ≈ 8.314 J/(mol·K).', domain: 'thermodynamics' },
                { name: 'Electrical Resistance', type: 'variable', unit: 'Ω', desc: 'Opposition of a conductor to electric current (V = I R).', domain: 'electromagnetism' },
                { name: 'Stellar or Cosmological Radius', type: 'variable', unit: 'm or dimensionless', desc: 'Macroscopic stellar/halo radius R or baryon-to-photon momentum density ratio.', domain: 'astrophysics' },
                { name: 'Electrical Resistance or Lattice Vector', type: 'variable', unit: 'Ω or m', desc: 'Sample resistance or direct crystal lattice translation vector R.', domain: 'condensed_matter' },
                { name: 'Conduit or Vortex Radius', type: 'variable', unit: 'm or J/(kg·K)', desc: 'Conduit radius or specific gas constant.', domain: 'fluid_dynamics' },
                { name: 'Optical Reflectance or Curvature Radius', type: 'variable', unit: 'dimensionless or m', desc: 'Fraction of incident optical intensity reflected at an interface.', domain: 'optics' },
                { name: 'Radial Wavefunction', type: 'variable', unit: 'm⁻³/² or s⁻¹', desc: 'Hydrogenic radial wavefunction R_{nl}(r) or transition rate.', domain: 'quantum_mechanics' },
                { name: 'Curvature Tensor', type: 'variable', unit: 'm⁻²', desc: 'Riemannian or spacetime curvature tensor measuring geometric non-flatness.', domain: 'philosophy_of_physics' },
                { name: 'Radius of Convergence or Curvature', type: 'variable', unit: 'm or dimensionless', desc: 'Power-series radius of convergence or geometric curvature.', domain: 'mathematics' }
            ]
        },
        'S': {
            name: 'Entropy',
            type: 'variable',
            unit: 'J/K',
            desc: 'A thermodynamic quantity representing the degree of disorder or randomness in a system.',
            domain: 'thermodynamics',
            alternatives: [
                { name: 'Action Functional', type: 'variable', unit: 'J·s', desc: 'Time integral of the Lagrangian S = ∫ L dt whose stationarity yields the equations of motion.', domain: 'classical_mechanics' },
                { name: 'Relativistic Action Functional', type: 'variable', unit: 'J·s', desc: 'Lorentz-invariant worldline or spacetime action functional.', domain: 'relativity' },
                { name: 'Quantum Action or Entanglement Entropy', type: 'variable', unit: 'J·s or dimensionless', desc: 'Quantum phase action S, von Neumann entanglement entropy -Tr(ρ ln ρ), or scattering S-matrix.', domain: 'quantum_mechanics' },
                { name: 'Poynting Vector', type: 'variable', unit: 'W/m²', desc: 'The directional energy flux density S = (1/μ₀) E × B of an electromagnetic field.', domain: 'electromagnetism' },
                { name: 'Horizon or Gas Entropy', type: 'variable', unit: 'J/K or dimensionless', desc: 'Bekenstein-Hawking horizon entropy or astrophysical gas entropy.', domain: 'astrophysics' },
                { name: 'Thermodynamic Entropy or Total Spin', type: 'variable', unit: 'J/K or ℏ', desc: 'Thermodynamic/entanglement entropy or collective spin quantum number.', domain: 'condensed_matter' },
                { name: 'Strain-Rate Tensor or Cross-Sectional Area', type: 'variable', unit: 's⁻¹ or m²', desc: 'Symmetric velocity-gradient rate-of-strain tensor or conduit area.', domain: 'fluid_dynamics' },
                { name: 'Dynamical Action or Entropy', type: 'variable', unit: 'varies', desc: 'Dynamical action functional, entropy, or axiomatic simplicity in foundational physics.', domain: 'philosophy_of_physics' },
                { name: 'Topological Sphere or Integration Surface', type: 'variable', unit: 'dimensionless or m²', desc: 'Topological n-sphere S^n (e.g. circle S¹) or integration surface.', domain: 'mathematics' }
            ]
        },
        'T': {
            name: 'Temperature',
            type: 'variable',
            unit: 'K',
            desc: 'Thermodynamic temperature scale measuring the average kinetic energy of the particles.',
            domain: 'thermodynamics',
            alternatives: [
                { name: 'Formal Theoretical Axiom System', type: 'variable', unit: 'theoretical_structure', desc: 'A formal set of physical axioms and theoretical laws representing a physical paradigm.', domain: 'philosophy_of_physics' },
                { name: 'Wave Period or Optical Transmittance', type: 'variable', unit: 's or dimensionless', desc: 'Duration of one wave cycle or optical power transmission coefficient.', domain: 'optics' },
                { name: 'Kinetic Energy, Tension, or Period', type: 'variable', unit: 'J, N, or s', desc: 'Lagrangian kinetic energy T, string tension, or oscillation period.', domain: 'classical_mechanics' },
                { name: 'Stress-Energy Trace or Hawking Temperature', type: 'variable', unit: 'J/m³ or K', desc: 'Lorentz-invariant scalar trace T = g^μν T_μν or horizon temperature.', domain: 'relativity' },
                { name: 'Effective Stellar or Gas Temperature', type: 'variable', unit: 'K', desc: 'Effective photospheric, virial, or plasma kinetic temperature.', domain: 'astrophysics' },
                { name: 'Absolute Temperature', type: 'variable', unit: 'K', desc: 'Crystal lattice or electronic Fermi-Dirac temperature.', domain: 'condensed_matter' },
                { name: 'Fluid Temperature or Wave Period', type: 'variable', unit: 'K or s', desc: 'Local thermodynamic fluid temperature or wave period.', domain: 'fluid_dynamics' },
                { name: 'Gauge Lie Generator', type: 'variable', unit: 'dimensionless', desc: 'Lie algebra generator T^a of a non-Abelian gauge group or kinetic operator.', domain: 'quantum_mechanics' },
                { name: 'Electromagnetic Stress Tensor', type: 'variable', unit: 'J/m³ or Pa', desc: 'Electromagnetic stress-energy tensor T^μν or wave period / transmission coefficient.', domain: 'electromagnetism' },
                { name: 'Linear Transformation Operator', type: 'operator', unit: 'operator', desc: 'Linear transformation, distribution T_d, or multilinear tensor.', domain: 'mathematics' }
            ]
        },
        'U': {
            name: 'Potential Energy',
            type: 'variable',
            unit: 'J',
            desc: 'Position-dependent stored energy of a system.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Internal Energy', type: 'variable', unit: 'J', desc: 'The total microscopic kinetic and interaction energy stored within a thermodynamic system.', domain: 'thermodynamics' },
                { name: 'Stored Electromagnetic Field Energy', type: 'variable', unit: 'J', desc: 'Stored electrostatic potential energy or field energy.', domain: 'electromagnetism' },
                { name: 'Relativistic Four-Velocity', type: 'variable', unit: 'm/s or m²/s²', desc: 'Relativistic four-velocity U^μ = dx^μ/dτ or Newtonian potential.', domain: 'relativity' },
                { name: 'Gravitational Potential Energy', type: 'variable', unit: 'J', desc: 'Total gravitational binding energy or thermodynamic internal energy.', domain: 'astrophysics' },
                { name: 'Unitary Transformation Matrix', type: 'variable', unit: 'dimensionless', desc: 'Unitary Hilbert-space operator U(t) or unitary Lie group U(N).', domain: 'quantum_mechanics' },
                { name: 'Unitary Transformation Matrix', type: 'variable', unit: 'dimensionless', desc: 'Unitary state-evolution operator preserving inner products and total probability.', domain: 'philosophy_of_physics' },
                { name: 'On-Site Hubbard Coulomb Energy', type: 'variable', unit: 'J (or eV)', desc: 'Local Coulomb repulsion energy U in Hubbard/Anderson lattice models.', domain: 'condensed_matter' },
                { name: 'Characteristic Flow Velocity', type: 'variable', unit: 'm/s', desc: 'Mean advective or free-stream background velocity scale.', domain: 'fluid_dynamics' }
            ]
        },
        'V': {
            name: 'Potential Energy or Volume',
            type: 'variable',
            unit: 'J or m³',
            desc: 'Configuration-space potential energy function V(x) or three-dimensional spatial volume.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Volume', type: 'variable', unit: 'm³', desc: 'Extensive three-dimensional volume occupied by a thermodynamic system.', domain: 'thermodynamics' },
                { name: 'Electric Potential (Voltage)', type: 'variable', unit: 'V', desc: 'Electrostatic scalar potential energy per unit charge (E = -∇V).', domain: 'electromagnetism' },
                { name: 'Quantum Potential Energy', type: 'variable', unit: 'J or dimensionless', desc: 'Quantum potential energy landscape V(x) or CKM quark-mixing matrix.', domain: 'quantum_mechanics' },
                { name: 'Effective Gravitational Potential', type: 'variable', unit: 'J or m²/s²', desc: 'Gravitational effective potential V_eff(r) or covariant scalar potential V(φ).', domain: 'relativity' },
                { name: 'Scalar Field or Gravitational Potential', type: 'variable', unit: 'J/m³ or m³', desc: 'Inflaton/dark-energy potential density V(φ), gravitational potential, or system volume.', domain: 'astrophysics' },
                { name: 'Control Volume or Flow Speed', type: 'variable', unit: 'm³ or m/s', desc: 'Eulerian fluid control volume or characteristic bulk flow speed.', domain: 'fluid_dynamics' },
                { name: 'Crystal Volume or Periodic Potential', type: 'variable', unit: 'm³ or eV', desc: 'Sample volume or periodic crystal ion-core potential V(r).', domain: 'condensed_matter' },
                { name: 'Interferometric Fringe Visibility', type: 'variable', unit: 'dimensionless or V', desc: 'Interferometric contrast visibility V = (I_max - I_min)/(I_max + I_min).', domain: 'optics' },
                { name: 'Vector Space or Domain Volume', type: 'variable', unit: 'varies', desc: 'Linear vector space V or n-dimensional integration region.', domain: 'mathematics' },
                { name: 'Interaction Potential or Spacetime Volume', type: 'variable', unit: 'J or m⁴', desc: 'Dynamical interaction potential or causal spacetime volume.', domain: 'philosophy_of_physics' }
            ]
        },
        'W': {
            name: 'Work Done',
            type: 'variable',
            unit: 'J',
            desc: 'Mechanical energy transferred by a force acting along a displacement (W = ∫ F·dr).',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Thermodynamic Work or Microstate Multiplicity', type: 'variable', unit: 'J or dimensionless', desc: 'Macroscopic boundary work δW or Boltzmann microstate multiplicity W.', domain: 'thermodynamics' },
                { name: 'Electromagnetic Field Energy', type: 'variable', unit: 'J', desc: 'Total electrostatic/magnetostatic stored energy or work required to assemble charges.', domain: 'electromagnetism' },
                { name: 'Weak W Boson or Transition Rate', type: 'variable', unit: 'GeV or s⁻¹', desc: 'Charged SU(2)_L electroweak gauge boson W^± or radiative transition probability rate.', domain: 'quantum_mechanics' },
                { name: 'Weyl Conformal Curvature Tensor', type: 'variable', unit: 'm⁻² or J', desc: 'Conformal Weyl curvature tensor or relativistic work.', domain: 'relativity' },
                { name: 'Gravitational Potential Energy', type: 'variable', unit: 'J or m', desc: 'Total stellar gravitational potential energy W or spectral-line equivalent width.', domain: 'astrophysics' },
                { name: 'Fluid Shaft Work', type: 'variable', unit: 'J or m/s', desc: 'Shaft/pressure work done on a fluid parcel or axial velocity scale.', domain: 'fluid_dynamics' },
                { name: 'Electronic Bandwidth or Work Function', type: 'variable', unit: 'eV', desc: 'Tight-binding energy bandwidth W or surface photoelectric work function.', domain: 'condensed_matter' },
                { name: 'Gaussian Beam Waist', type: 'variable', unit: 'm or J', desc: 'Gaussian beam radius W(z) or integrated optical pulse energy.', domain: 'optics' },
                { name: 'Wronskian Determinant or Wiener Process', type: 'variable', unit: 'varies', desc: 'Wronskian determinant W(y₁, y₂), Brownian Wiener process W_t, or Lambert W function.', domain: 'mathematics' },
                { name: 'Modal Possible-World State', type: 'variable', unit: 'dimensionless', desc: 'Objective propensity measure or modal possible-world state.', domain: 'philosophy_of_physics' }
            ]
        },

        'X': { name: 'Electrical Reactance or Random Variable', type: 'variable', unit: 'Ω or m', desc: 'Opposition of a circuit element to alternating current, or generic coordinate.' },
        'Y': {
            name: 'Young\'s Modulus',
            type: 'variable',
            unit: 'Pa',
            desc: 'The measure of tensile elasticity or stiffness of a solid material.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Weak Hypercharge or Spherical Harmonic', type: 'variable', unit: 'dimensionless', desc: 'Generator Y of U(1)_Y weak hypercharge or spherical harmonic Y_l^m(θ, φ).', domain: 'quantum_mechanics' },
                { name: 'Helium Mass Fraction', type: 'variable', unit: 'dimensionless', desc: 'Astrophysical helium mass fraction Y or daughter nuclide in nuclear transmutation.', domain: 'astrophysics' },
                { name: 'Macroscopic Thermodynamic Observable', type: 'variable', unit: 'varies', desc: 'Secondary random variable or macroscopic thermodynamic observable Y in joint ensembles.', domain: 'thermodynamics' },
                { name: 'Target Explanandum Proposition', type: 'variable', unit: 'dimensionless', desc: 'Target proposition, phenomenon, or theoretical statement Y in formal explanation chains.', domain: 'philosophy_of_physics' },
                { name: 'Spherical Harmonic Function', type: 'variable', unit: 'dimensionless', desc: 'Angular eigenfunction Y_l^m(θ, φ) or Neumann function Y_n(x).', domain: 'mathematics' }
            ]
        },
        'Z': { name: 'Partition Function or Atomic Number', type: 'variable', unit: 'dimensionless', desc: 'Protons in a nucleus, or the statistical sum over microstates.' },

        // Lowercase Greek Letters
        '\\alpha': {
            name: 'Fine-structure Constant',
            type: 'constant',
            unit: 'dimensionless',
            desc: 'The fine-structure constant α = e²/(4πε₀ℏc) ≈ 1/137.036 measuring electromagnetic coupling strength.',
            domain: 'electromagnetism',
            alternatives: [
                { name: 'Angular Acceleration', type: 'variable', unit: 'rad/s²', desc: 'The rate of change of angular velocity over time.', domain: 'classical_mechanics' },
                { name: 'Fine-Structure Coupling Constant', type: 'constant', unit: 'dimensionless', desc: 'Dimensionless gauge coupling constant α = g²/(4πℏc) or Lorentz index.', domain: 'quantum_mechanics' },
                { name: 'Radiative Absorption Coefficient or Fine-Structure Constant', type: 'variable', unit: 'dimensionless or m⁻¹', desc: 'Electromagnetic fine-structure constant, ⁴He alpha nucleus, or radiative absorption coefficient.', domain: 'astrophysics' },
                { name: 'Thermal Expansion Coefficient', type: 'variable', unit: 'K⁻¹ or dimensionless', desc: 'Isobaric volume expansion coefficient, critical exponent α, or μ/(k_B T).', domain: 'thermodynamics' },
                { name: 'Thermal Diffusivity or Angle of Attack', type: 'variable', unit: 'm²/s or rad', desc: 'Thermal diffusivity α = κ/(ρ c_p) or aerodynamic angle of attack.', domain: 'fluid_dynamics' },
                { name: 'Atomic Polarizability or Critical Exponent', type: 'variable', unit: 'C·m²/V or dimensionless', desc: 'Atomic polarizability or specific-heat critical exponent.', domain: 'condensed_matter' },
                { name: 'ADM Lapse Function or Gauge Parameter', type: 'variable', unit: 'dimensionless', desc: 'Local gauge phase α(x), ADM lapse function, or spacetime index.', domain: 'relativity' },
                { name: 'Optical Absorption Coefficient', type: 'variable', unit: 'm⁻¹', desc: 'Beer-Lambert intensity attenuation coefficient.', domain: 'optics' },
                { name: 'Continuous Group Parameter', type: 'variable', unit: 'dimensionless', desc: 'Continuous group parameter α, multi-index, or angular parameter.', domain: 'mathematics' },
                { name: 'Superposition Amplitude or Coupling', type: 'variable', unit: 'dimensionless', desc: 'Complex quantum superposition amplitude α or dimensionless physical coupling parameter.', domain: 'philosophy_of_physics' }
            ]
        },
        '\\beta': {
            name: 'Phase Constant',
            type: 'variable',
            unit: 'rad/m',
            desc: 'The phase shift per unit distance of a wave propagating along a path.',
            domain: 'optics',
            alternatives: [
                { name: 'Relativistic Velocity Ratio', type: 'variable', unit: 'dimensionless', desc: 'Dimensionless velocity ratio β = v/c relative to the speed of light.', domain: 'classical_mechanics' },
                { name: 'Relativistic Velocity Ratio', type: 'variable', unit: 'dimensionless', desc: 'Dimensionless speed parameter β = v/c ∈ [0, 1) entering Lorentz transformations.', domain: 'relativity' },
                { name: 'Relativistic Velocity Ratio', type: 'variable', unit: 'dimensionless', desc: 'Charged-particle velocity ratio β = v/c in Liénard-Wiechert and Larmor radiation.', domain: 'electromagnetism' },
                { name: 'Inverse Thermal Energy', type: 'variable', unit: 'J⁻¹', desc: 'Thermodynamic coldness parameter β = 1/(k_B T) weighting Boltzmann factors exp(-βE).', domain: 'thermodynamics' },
                { name: 'Inverse Temperature or Critical Exponent', type: 'variable', unit: 'J⁻¹ or dimensionless', desc: 'Inverse thermal energy β = 1/(k_B T) or critical exponent β.', domain: 'condensed_matter' },
                { name: 'Eddington Gas-Pressure Ratio', type: 'variable', unit: 'dimensionless', desc: 'Eddington gas pressure fraction β = P_gas/P_tot, relativistic v/c, or β-decay electron.', domain: 'astrophysics' },
                { name: 'Planetary Vorticity Gradient (Rossby Beta)', type: 'variable', unit: 'm⁻¹·s⁻¹ or K⁻¹', desc: 'Meridional gradient of planetary vorticity ∂f/∂y or Boussinesq expansion coefficient.', domain: 'fluid_dynamics' },
                { name: 'Renormalization-Group Beta Function', type: 'variable', unit: 'dimensionless', desc: 'Renormalization-group running coupling function β(g) or spacetime index.', domain: 'quantum_mechanics' },
                { name: 'Exterior Differential Form or Parameter', type: 'variable', unit: 'dimensionless', desc: 'Exterior differential form or Euler beta parameter.', domain: 'mathematics' },
                { name: 'Superposition Amplitude or Inverse Temperature', type: 'variable', unit: 'dimensionless or J⁻¹', desc: 'Complex quantum superposition amplitude β or inverse thermal parameter 1/(k_B T).', domain: 'philosophy_of_physics' }
            ]
        },
        '\\gamma': {
            name: 'Lorentz Factor',
            type: 'variable',
            unit: 'dimensionless',
            desc: 'The relativistic scale factor γ = (1 - v²/c²)⁻¹/² describing time dilation and length contraction.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Lorentz Factor', type: 'variable', unit: 'dimensionless', desc: 'Relativistic dilation factor γ = (1 - β²)⁻¹/² governing proper time and four-momentum.', domain: 'relativity' },
                { name: 'Lorentz Factor', type: 'variable', unit: 'dimensionless', desc: 'Relativistic boost factor γ entering synchrotron, cyclotron, and Larmor radiation.', domain: 'electromagnetism' },
                { name: 'Adiabatic Index or Lorentz Factor', type: 'variable', unit: 'dimensionless', desc: 'Ratio of specific heats γ = c_P/c_V, relativistic Lorentz factor, or gamma-ray photon.', domain: 'astrophysics' },
                { name: 'Adiabatic Index (Heat Capacity Ratio)', type: 'variable', unit: 'dimensionless', desc: 'Ratio of isobaric to isochoric heat capacities γ = C_P/C_V.', domain: 'thermodynamics' },
                { name: 'Adiabatic Heat-Capacity Ratio', type: 'variable', unit: 'dimensionless or N/m', desc: 'Compressible-gas ratio of specific heats γ = c_p/c_v or interfacial surface tension.', domain: 'fluid_dynamics' },
                { name: 'Electronic Sommerfeld Coefficient', type: 'variable', unit: 'J/(mol·K²) or rad/(s·T)', desc: 'Linear electronic specific-heat coefficient or magnetic gyromagnetic ratio.', domain: 'condensed_matter' },
                { name: 'Linewidth Damping Rate', type: 'variable', unit: 'dimensionless or s⁻¹', desc: 'High-energy electromagnetic photon or linewidth damping rate.', domain: 'optics' },
                { name: 'Dirac Matrix or Gauge Photon', type: 'variable', unit: 'dimensionless', desc: 'Dirac gamma matrix, gauge photon γ, or scaling dimension.', domain: 'quantum_mechanics' },
                { name: 'Integration Contour or Euler Constant', type: 'variable', unit: 'dimensionless', desc: 'Smooth contour/path γ in line integrals or Euler constant γ ≈ 0.5772.', domain: 'mathematics' }
            ]
        },
        '\\delta': {
            name: 'Small Increment or Variation',
            type: 'variable',
            unit: 'dimensionless',
            desc: 'An infinitesimal variation, functional increment, or Kronecker delta.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Dirac Delta or Phase Shift', type: 'variable', unit: 'dimensionless', desc: 'Generalized point-source distribution δ(x) or scattering phase shift.', domain: 'quantum_mechanics' },
                { name: 'Variational Increment', type: 'variable', unit: 'dimensionless', desc: 'First variation δ in extremal geodesic principles (δτ = 0, δS = 0).', domain: 'relativity' },
                { name: 'Dirac Delta or Skin Depth', type: 'variable', unit: 'varies', desc: 'Point-charge Dirac delta δ³(r), polarization phase offset δ, or electromagnetic skin depth.', domain: 'electromagnetism' },
                { name: 'Density Contrast Perturbation', type: 'variable', unit: 'dimensionless', desc: 'Cosmological fractional perturbation (e.g. δρ/ρ, δT/T) or astrometric offset.', domain: 'astrophysics' },
                { name: 'Inexact Differential Increment', type: 'variable', unit: 'varies', desc: 'Path-dependent inexact differential (δQ, δW) or microcanonical energy delta function.', domain: 'thermodynamics' },
                { name: 'Dirac or Kronecker Delta', type: 'variable', unit: 'dimensionless', desc: 'Sifting distribution ∫ δ(x - x₀) φ(x) dx = φ(x₀) or functional variation.', domain: 'mathematics' },
                { name: 'Infinitesimal Perturbation Variation', type: 'variable', unit: 'varies', desc: 'Localized Dirac distribution or infinitesimal field perturbation.', domain: 'philosophy_of_physics' },
                { name: 'Boundary Layer Thickness', type: 'variable', unit: 'm', desc: 'Prandtl viscous or thermal boundary-layer thickness.', domain: 'fluid_dynamics' },
                { name: 'Critical Exponent or Shift', type: 'variable', unit: 'dimensionless', desc: 'Critical isotherm exponent δ or small lattice displacement.', domain: 'condensed_matter' }
            ]
        },
        '\\epsilon': { name: 'Electric Permittivity or Energy Scale', type: 'variable', unit: 'F/m or dimensionless', desc: 'The measure of a medium\'s resistance to an electric field.' },
        '\\zeta': { name: 'Damping Ratio or Riemann Zeta Function', type: 'variable', unit: 'dimensionless', desc: 'A complex analytical function, or rate at which oscillations decay.' },
        '\\eta': { name: 'Dynamic Viscosity or Efficiency', type: 'variable', unit: 'dimensionless or Pa·s', desc: 'Ratio of useful work output to input energy, fluid shear resistance, or flat spacetime metric.' },
        '\\theta': { name: 'Polar or Angular Coordinate', type: 'variable', unit: 'rad', desc: 'The angle displacement, or polar coordinate angle in spherical geometry.' },
        '\\iota': { name: 'Unit Vector Index', type: 'variable', unit: 'dimensionless', desc: 'A general vector component index.' },
        '\\kappa': { name: 'Thermal Conductivity or Curvature', type: 'variable', unit: 'm⁻¹ or W/(m·K)', desc: 'The rate of deviation from a straight line, or heat transmission coefficient.' },
        '\\lambda': { name: 'Wavelength or Eigenvalue', type: 'variable', unit: 'm or kg/m', desc: 'The distance between consecutive identical crests of a wave, or mass per unit length.' },
        '\\mu': {
            name: 'Reduced Mass or Friction Coefficient',
            type: 'variable',
            unit: 'kg or dimensionless',
            desc: 'Effective two-body reduced mass μ = m₁m₂/(m₁+m₂) or coefficient of friction.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Chemical Potential', type: 'variable', unit: 'J (or J/mol)', desc: 'Free energy change ∂G/∂N upon adding one particle at constant temperature and pressure.', domain: 'thermodynamics' },
                { name: 'Magnetic Permeability or Dipole Moment', type: 'variable', unit: 'H/m or J/T', desc: 'Magnetic permeability μ of a medium or magnetic dipole moment vector μ.', domain: 'electromagnetism' },
                { name: 'Dynamic Shear Viscosity', type: 'variable', unit: 'Pa·s', desc: 'Dynamic viscosity relating viscous shear stress to velocity strain rate (or Lamé shear modulus).', domain: 'fluid_dynamics' },
                { name: 'Mean Molecular Weight', type: 'variable', unit: 'dimensionless or mag', desc: 'Mean mass per gas particle in atomic mass units, or astronomical distance modulus m - M.', domain: 'astrophysics' },
                { name: 'Chemical Potential or Carrier Mobility', type: 'variable', unit: 'eV or m²/(V·s)', desc: 'Electronic Fermi chemical potential or drift mobility μ = v_d/E.', domain: 'condensed_matter' },
                { name: 'Renormalization Mass Scale', type: 'variable', unit: 'GeV or modifier', desc: 'Dimensional regularization mass scale μ or Minkowski spacetime index.', domain: 'quantum_mechanics' },
                { name: 'Reduced Mass Parameter', type: 'variable', unit: 'kg or dimensionless', desc: 'Reduced mass or invariant mass parameter μ in relativistic mechanics.', domain: 'relativity' }
            ]
        },
        '\\nu': {
            name: 'Kinematic Viscosity',
            type: 'variable',
            unit: 'm²/s',
            desc: 'The ratio of dynamic viscosity to density ν = μ/ρ governing momentum diffusion.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Kinematic Viscosity', type: 'variable', unit: 'm²/s', desc: 'Momentum diffusivity ν = μ/ρ entering the Navier-Stokes equations and Reynolds number.', domain: 'fluid_dynamics' },
                { name: 'Photon Frequency or Neutrino Field', type: 'variable', unit: 'Hz or varies', desc: 'Photon/de Broglie oscillation frequency ν = E/h or relativistic neutrino spinor field.', domain: 'quantum_mechanics' },
                { name: 'Frequency', type: 'variable', unit: 'Hz', desc: 'The number of electromagnetic wave cycles passing a point per unit time.', domain: 'optics' },
                { name: 'Radiation Frequency or Stoichiometric Number', type: 'variable', unit: 'Hz or dimensionless', desc: 'Thermal radiation mode frequency (hν) or stoichiometric reaction number.', domain: 'thermodynamics' },
                { name: 'Photon Frequency', type: 'variable', unit: 'Hz', desc: 'Monochromatic radiation frequency entering radiative transfer and Doppler shifts.', domain: 'astrophysics' },
                { name: 'Radiation Signal Frequency', type: 'variable', unit: 'Hz or modifier', desc: 'Signal frequency in gravitational redshift Δν/ν or Lorentz tensor index.', domain: 'relativity' },
                { name: 'Electromagnetic Wave Frequency', type: 'variable', unit: 'Hz', desc: 'Oscillation frequency ν = ω/(2π) of an electromagnetic field or optical gain transition.', domain: 'electromagnetism' },
                { name: 'Landau Filling Factor or Critical Exponent', type: 'variable', unit: 'dimensionless', desc: 'Landau-level filling fraction ν = nh/(eB) or correlation-length critical exponent.', domain: 'condensed_matter' },
                { name: 'Frequency or Degrees-of-Freedom Parameter', type: 'variable', unit: 'varies', desc: 'Continuous frequency parameter, Bessel order, or statistical degrees-of-freedom index ν.', domain: 'mathematics' }
            ]
        },
        '\\xi': { name: 'Correlation Length or Scaled Coordinate', type: 'variable', unit: 'dimensionless', desc: 'General scaled displacement, or grand canonical partition function.' },
        '\\pi': { name: 'Pi constant', type: 'constant', unit: 'dimensionless', desc: 'The ratio of a circle\'s circumference to its diameter (approx. 3.14159).' },
        '\\rho': {
            name: 'Mass Density',
            type: 'variable',
            unit: 'kg/m³',
            desc: 'The mass per unit volume of a substance.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Fluid Mass Density', type: 'variable', unit: 'kg/m³', desc: 'Continuum mass per unit volume ρ(x, t) governed by mass conservation.', domain: 'fluid_dynamics' },
                { name: 'Cosmic or Stellar Mass Density', type: 'variable', unit: 'kg/m³ or J/m³', desc: 'Stellar gas mass density or cosmological matter/radiation density.', domain: 'astrophysics' },
                { name: 'Proper Mass-Energy Density', type: 'variable', unit: 'kg/m³ or J/m³', desc: 'Comoving energy/mass density ρ = T_μν U^μ U^ν / c².', domain: 'relativity' },
                { name: 'Volume Electric Charge Density', type: 'variable', unit: 'C/m³ or Ω·m', desc: 'Volume electric charge density ρ (∇·E = ρ/ε₀) or electrical resistivity.', domain: 'electromagnetism' },
                { name: 'Ensemble Density Matrix or Number Density', type: 'variable', unit: 'dimensionless or m⁻³', desc: 'Ensemble phase-space/quantum density ρ or particle density.', domain: 'thermodynamics' },
                { name: 'Probability or Charge Density', type: 'variable', unit: 'm⁻³ or C/m³', desc: 'Quantum state density ρ or covariant charge density.', domain: 'quantum_mechanics' },
                { name: 'Electrical Resistivity or Charge Density', type: 'variable', unit: 'Ω·m or m⁻³', desc: 'Bulk electrical resistivity or spatial charge/carrier density.', domain: 'condensed_matter' },
                { name: 'Radial Coordinate or Spectral Radius', type: 'variable', unit: 'varies', desc: 'Spherical/cylindrical radial coordinate, covariant tensor index ρ, or matrix spectral radius.', domain: 'mathematics' },
                { name: 'Quantum Density State or Mass Density', type: 'variable', unit: 'kg/m³ or dimensionless', desc: 'Cosmological mass-energy density or quantum density state ρ.', domain: 'philosophy_of_physics' }
            ]
        },
        '\\sigma': { name: 'Cross-Section, Surface Density, or Pauli Spin', type: 'constant', unit: 'W/(m²·K⁴) or C/m² or operator', desc: 'Blackbody radiation rate constant, charge per unit area, or quantum spin matrices.' },
        '\\tau': {
            name: 'Torque or Proper Time',
            type: 'variable',
            unit: 'N·m or s or Pa',
            desc: 'Rotational force, relativistic invariant proper duration, or sliding drag force.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Proper Time', type: 'variable', unit: 's', desc: 'Lorentz-invariant wrist-watch time dτ = √(-ds²)/c elapsed along a timelike worldline.', domain: 'relativity' },
                { name: 'Viscous Shear Stress', type: 'variable', unit: 'Pa or dimensionless', desc: 'Deviatoric viscous shear stress τ or radiative optical depth.', domain: 'fluid_dynamics' },
                { name: 'Radiative Optical Depth', type: 'variable', unit: 'dimensionless or s', desc: 'Integrated radiative optical depth τ = ∫ α ds or dynamical relaxation time.', domain: 'astrophysics' },
                { name: 'Relaxation Time', type: 'variable', unit: 's', desc: 'Mean collision or thermal equilibration relaxation time.', domain: 'thermodynamics' },
                { name: 'Carrier Scattering Relaxation Time', type: 'variable', unit: 's', desc: 'Mean free scattering time between carrier collisions.', domain: 'condensed_matter' },
                { name: 'Relaxation Time Constant or Volume Element', type: 'variable', unit: 'm³ or s', desc: 'Infinitesimal integration volume dτ or circuit relaxation constant τ = RC.', domain: 'electromagnetism' },
                { name: 'Mean State Lifetime', type: 'variable', unit: 's', desc: 'Mean exponential decay lifetime τ = ℏ/Γ or SU(2) isospin generator.', domain: 'quantum_mechanics' }
            ]
        },
        '\\upsilon': { name: 'Upsilon Meson', type: 'variable', unit: 'dimensionless', desc: 'A bottom-antibottom quark state.' },
        '\\phi': {
            name: 'Azimuthal Angle or Scalar Potential',
            type: 'variable',
            unit: 'rad or m²/s²',
            desc: 'Spherical/cylindrical azimuthal angle coordinate or scalar potential.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Scalar Field', type: 'variable', unit: 'varies', desc: 'Relativistic spin-0 quantum or classical scalar field φ(x).', domain: 'quantum_mechanics' },
                { name: 'Electrostatic Scalar Potential', type: 'variable', unit: 'V or rad', desc: 'Electric scalar potential φ (E = -∇φ - ∂A/∂t), wave phase, or cylindrical/spherical azimuth.', domain: 'electromagnetism' },
                { name: 'Covariant Scalar Field or Azimuth', type: 'variable', unit: 'varies or rad', desc: 'Covariant scalar field φ(x^μ) or Boyer-Lindquist/spherical azimuthal angle.', domain: 'relativity' },
                { name: 'Cosmological Scalar Field or Gravitational Potential', type: 'variable', unit: 'varies or m²/s²', desc: 'Cosmological scalar field φ(t) driving inflation/dark energy or Newtonian gravitational potential.', domain: 'astrophysics' },
                { name: 'Condensate Phase or Order Parameter', type: 'variable', unit: 'rad or varies', desc: 'Macroscopic condensate/Josephson phase φ or Ginzburg-Landau order parameter.', domain: 'condensed_matter' },
                { name: 'Order-Parameter Field', type: 'variable', unit: 'varies', desc: 'Coarse-grained statistical field configuration φ(x) in a partition functional.', domain: 'thermodynamics' },
                { name: 'Velocity Potential', type: 'variable', unit: 'm²/s', desc: 'Irrotational flow scalar potential satisfying u = ∇φ.', domain: 'fluid_dynamics' },
                { name: 'Optical Phase', type: 'variable', unit: 'rad', desc: 'Wavefront phase delay φ = k·r - ωt + φ₀.', domain: 'optics' },
                { name: 'Smooth Test Function or Azimuthal Angle', type: 'variable', unit: 'dimensionless or rad', desc: 'Compactly supported Schwartz test function φ(x) or azimuthal angle.', domain: 'mathematics' },
                { name: 'Scalar Field or Formal Proposition', type: 'variable', unit: 'varies', desc: 'Relativistic scalar field configuration or formal proposition φ.', domain: 'philosophy_of_physics' }
            ]
        },
        '\\chi': { name: 'Magnetic or Electric Susceptibility', type: 'variable', unit: 'dimensionless', desc: 'The degree of polarization or magnetization in response to an applied field.' },
        '\\psi': { name: 'Quantum Wavefunction', type: 'variable', unit: 'dimensionless', desc: 'The complex probability amplitude vector representing a quantum state.' },
        '\\omega': { name: 'Angular Frequency', type: 'variable', unit: 'rad/s', desc: 'Phase progression rate, or speed of rotation.' },

        // Uppercase Greek Letters
        '\\Gamma': {
            name: 'Circulation',
            type: 'variable',
            unit: 'm²/s',
            desc: 'The line integral of fluid velocity around a closed curve, measuring local rotation.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Vortex Circulation', type: 'variable', unit: 'm²/s', desc: 'Closed-loop vortex circulation Γ = ∮ u·dl or scalar transport diffusivity.', domain: 'fluid_dynamics' },
                { name: 'Resonance Decay Width', type: 'variable', unit: 'GeV or s⁻¹', desc: 'Quantum resonance decay width Γ = ℏ/τ or Fermi Golden Rule rate.', domain: 'quantum_mechanics' },
                { name: 'Christoffel Connection', type: 'variable', unit: 'm⁻¹', desc: 'Affine Levi-Civita connection coefficients encoding spacetime curvature and parallel transport.', domain: 'relativity' },
                { name: 'Bulk Lorentz Factor or Plasma Coupling', type: 'variable', unit: 'dimensionless', desc: 'Dimensionless plasma coupling parameter Γ = (Ze)²/(a k_B T) or relativistic jet bulk Lorentz factor.', domain: 'astrophysics' },
                { name: 'Accessible Phase-Space Volume', type: 'variable', unit: 'dimensionless or (J·s)^N', desc: 'Euler Gamma function Γ(z) or accessible microcanonical phase-space volume.', domain: 'thermodynamics' },
                { name: 'Canonical Phase-Space Manifold', type: 'variable', unit: 'phase_space', desc: 'Classical 6N-dimensional phase space Γ or deductive premise set.', domain: 'philosophy_of_physics' },
                { name: 'Euler Gamma Function', type: 'variable', unit: 'dimensionless', desc: 'Analytic continuation Γ(z) = ∫₀^∞ t^{z-1} e^{-t} dt of the factorial.', domain: 'mathematics' }
            ]
        },
        '\\Delta': { name: 'Finite Difference Operator', type: 'operator', unit: 'operator', desc: 'Denotes a discrete increment, interval difference, or root-mean-square dispersion ΔX.' },
        '\\Theta': { name: 'Heaviside Step Function or Characteristic Temperature', type: 'variable', unit: 'dimensionless or K', desc: 'Heaviside unit step function, or bulk temperature parameter.' },
        '\\Lambda': { name: 'Cosmological Constant or Cutoff Scale', type: 'constant', unit: 'm⁻² or GeV', desc: 'Energy density of space causing cosmic acceleration, or hyperon state.' },
        '\\Xi': { name: 'Grand Partition Function or Cascade Baryon', type: 'variable', unit: 'dimensionless', desc: 'Baryon state with strangeness -2, or generic axis coordinate.' },
        '\\Pi': { name: 'Canonical Momentum Density', type: 'variable', unit: 'kg/(m²·s)', desc: 'Conjugate field momentum density Π = ∂L/∂φ̇, momentum flux tensor, or polarization self-energy.' },
        '\\Sigma': { name: 'Hypersurface or Surface Density', type: 'variable', unit: 'm² or kg/m²', desc: 'Spacelike Cauchy hypersurface Σ, projected surface mass density, or self-energy.' },
        '\\Phi': { name: 'Magnetic Flux or Scalar Potential', type: 'variable', unit: 'Wb or V', desc: 'Total magnetic field lines through a surface, or general field potential.' },
        '\\Psi': { name: 'Quantum Wavefunction', type: 'variable', unit: 'dimensionless', desc: 'The complex probability amplitude vector representing a quantum state.' },
        '\\Omega': {
            name: 'Angular Velocity',
            type: 'variable',
            unit: 'rad/s',
            desc: 'Macroscopic rotational angular speed Ω about an axis, solid angle, or cosmological density parameter.',
            domain: 'classical_mechanics',
            alternatives: [
                { name: 'Angular Velocity (Rotation Rate)', type: 'variable', unit: 'rad/s', desc: 'Local or frame rotational angular velocity Ω(r) governing centrifugal and Coriolis dynamics.', domain: 'fluid_dynamics' },
                { name: 'Cosmological Density Parameter', type: 'variable', unit: 'dimensionless', desc: 'Dimensionless cosmic density ratio Ω = ρ/ρ_c or orbital angular velocity.', domain: 'astrophysics' },
                { name: 'Cosmic Density or Frame-Dragging Rate', type: 'variable', unit: 'dimensionless or rad/s', desc: 'FLRW density parameter Ω_i or Kerr horizon/frame-dragging angular velocity Ω_H.', domain: 'relativity' },
                { name: 'Statistical Multiplicity or Grand Potential', type: 'variable', unit: 'dimensionless or J', desc: 'Accessible microstate multiplicity Ω(E, V, N) in S = k_B ln Ω or grand potential Φ_G.', domain: 'thermodynamics' },
                { name: 'Rabi Oscillation Frequency', type: 'variable', unit: 'rad/s', desc: 'Coherent two-level Rabi transition frequency Ω_R or solid-angle element dΩ.', domain: 'quantum_mechanics' },
                { name: 'Solid Angle or Cyclotron Frequency', type: 'variable', unit: 'sr or rad/s', desc: 'Three-dimensional solid angle Ω (steradians) or gyrofrequency.', domain: 'electromagnetism' },
                { name: 'Solid Angle', type: 'variable', unit: 'sr', desc: 'Two-dimensional angular aperture projected onto the unit sphere (0 to 4π sr).', domain: 'optics' },
                { name: 'Unit-Cell or Crystal Volume', type: 'variable', unit: 'm³', desc: 'Primitive Bravais unit-cell volume Ω_0 or sample volume.', domain: 'condensed_matter' },
                { name: 'Bounded Integration Domain', type: 'variable', unit: 'varies', desc: 'Open connected spatial or manifold integration domain Ω ⊂ ℝⁿ (with boundary ∂Ω).', domain: 'mathematics' },
                { name: 'Sample Space of Outcomes', type: 'variable', unit: 'dimensionless', desc: 'Exhaustive set Ω of elementary outcomes in a Kolmogorov probability space.', domain: 'philosophy_of_physics' }
            ]
        },

        // Calligraphic, Script & Blackboard-Bold Symbols
        '\\ell': { name: 'Characteristic Length or Orbital Quantum Number', type: 'variable', unit: 'm or dimensionless', desc: 'Characteristic spatial scale (e.g., mixing length, mean free path, Planck length) or orbital angular momentum quantum number ℓ.' },
        '\\mathcal{D}': { name: 'Path-Integral Functional Measure', type: 'operator', unit: 'operator', desc: 'Feynman functional integration measure D[φ] summing over all field or trajectory configurations.' },
        '\\mathcal{O}': { name: 'Asymptotic Order or Local Observable', type: 'operator', unit: 'operator', desc: 'Quantum field observable operator O(x) or Landau Big-O asymptotic scaling bound.' },
        '\\mathcal{E}': { name: 'Electromotive Force or Calligraphic Energy', type: 'variable', unit: 'V or J', desc: 'Induced electromotive voltage ∮ E·dl around a circuit loop, or calligraphic system energy.' },
        '\\mathcal{M}': { name: 'Invariant Scattering Amplitude', type: 'variable', unit: 'varies', desc: 'Lorentz-invariant Feynman matrix element M governing scattering cross sections, spacetime manifold, or binary chirp mass.' },
        '\\mathcal{Z}': { name: 'Generating Partition Functional', type: 'variable', unit: 'dimensionless', desc: 'Path-integral or grand-canonical partition functional Z[J] generating correlation functions.' },
        '\\mathcal{F}': { name: 'Fourier Transform or Helmholtz Functional', type: 'variable', unit: 'J', desc: 'Free-energy functional F, radiation flux, or continuous Fourier transform.' },
        '\\mathcal{N}': { name: 'Normalization Factor or Gaussian Distribution', type: 'variable', unit: 'varies', desc: 'State normalization factor, normal probability density N(μ, σ²), or extended supersymmetry generator count.' },
        '\\mathcal{A}': { name: 'Transition Amplitude or Observable Algebra', type: 'variable', unit: 'varies', desc: 'Transition amplitude, non-Abelian gauge potential, or observable C*-algebra.' },
        '\\mathcal{B}': { name: 'Calligraphic Magnetic Field or Basis', type: 'variable', unit: 'varies', desc: 'Calligraphic magnetic field density, Bell-state basis, or branching ratio.' },
        '\\mathcal{C}': { name: 'Complex Integration Contour', type: 'variable', unit: 'varies', desc: 'Complex-plane integration contour or symmetry/conservation structure.' },
        '\\mathcal{G}': { name: 'Lie Symmetry Group or Green\'s Propagator', type: 'variable', unit: 'varies', desc: 'Continuous Lie transformation group G or calligraphic Green\'s operator.' },
        '\\mathcal{I}': { name: 'Fisher Information or Phase-Space Invariant', type: 'variable', unit: 'varies', desc: 'Fisher information metric I(θ) bounding estimator variance, or phase-space invariant.' },
        '\\mathcal{J}': { name: 'Transformation Jacobian or Source Current', type: 'variable', unit: 'varies', desc: 'Coordinate transformation Jacobian determinant or generalized source current.' },
        '\\mathcal{K}': { name: 'Propagator Integral Kernel', type: 'variable', unit: 'varies', desc: 'Propagator/integral kernel K(x, y) or Gaussian curvature.' },
        '\\mathcal{P}': { name: 'Projection or Principal-Value Operator', type: 'operator', unit: 'operator', desc: 'Projection superoperator, Cauchy principal value P, or parity transformation.' },
        '\\mathcal{R}': { name: 'Rayleigh Dissipation or Curvature Perturbation', type: 'variable', unit: 'varies', desc: 'Rayleigh viscous dissipation function R = ½ ∑ b_ij q̇_i q̇_j or comoving curvature perturbation.' },
        '\\mathcal{S}': { name: 'Action Functional or Scattering Matrix', type: 'variable', unit: 'J·s or dimensionless', desc: 'Calligraphic action functional or unitary scattering operator.' },
        '\\mathcal{T}': { name: 'Chronological Time-Ordering Operator', type: 'operator', unit: 'operator', desc: 'Dyson chronological time-ordering operator T ordering field operators by time argument.' },
        '\\mathcal{U}': { name: 'Quantum Evolution Superoperator', type: 'operator', unit: 'operator', desc: 'Quantum channel or unitary time-evolution superoperator U(t, t₀).' },
        '\\mathcal{V}': { name: 'Integration Volume or Fringe Visibility', type: 'variable', unit: 'm³ or dimensionless', desc: 'Integration three-volume V or interferometric fringe visibility.' },
        '\\mathbb{E}': { name: 'Expectation Value Operator', type: 'operator', unit: 'operator', desc: 'Statistical expected value E[X] = ∫ x p(x) dx over a probability measure.' },
        '\\mathbb{P}': { name: 'Probability Measure', type: 'operator', unit: 'dimensionless', desc: 'Kolmogorov probability measure P(A) on an event space.' },
        '\\mathbb{R}': { name: 'Set of Real Numbers', type: 'constant', unit: 'dimensionless', desc: 'Complete ordered continuum field ℝ of real numbers.' },
        '\\mathbb{C}': { name: 'Set of Complex Numbers', type: 'constant', unit: 'dimensionless', desc: 'Algebraically closed field ℂ of complex numbers z = x + iy.' },
        '\\mathbb{Z}': { name: 'Set of Integers', type: 'constant', unit: 'dimensionless', desc: 'Discrete ring ℤ = {..., -2, -1, 0, 1, 2, ...} of integers (e.g., topological winding numbers).' },
        '\\mathbb{N}': { name: 'Set of Natural Numbers', type: 'constant', unit: 'dimensionless', desc: 'Discrete set ℕ of non-negative counting integers.' },
        '\\mathbb{I}': { name: 'Identity Operator', type: 'operator', unit: 'dimensionless', desc: 'Unit identity matrix or Hilbert-space identity operator leaving every state invariant.' },
        '\\mathbb{L}': { name: 'Lorentzian Vector Space or Line Bundle', type: 'variable', unit: 'varies', desc: 'Lorentzian vector space, Lagrangian submanifold, or line bundle.' },
        '\\mathcal{Q}': { name: 'Generalized Charge or Quadrupole Moment', type: 'variable', unit: 'varies', desc: 'Conserved Noether/topological charge, generalized coordinate set, or quadrupole tensor.' },
        '\\varPhi': { name: 'Scalar Field or Magnetic Flux', type: 'variable', unit: 'varies', desc: 'Slanted uppercase Phi denoting a quantum scalar field, potential, or magnetic flux.' },
        '\\perp': { name: 'Orthogonality Relation', type: 'operator', unit: 'operator', desc: 'Indicates orthogonality or projection perpendicular to a reference axis or field.' },
        '\\parallel': { name: 'Parallel Alignment Relation', type: 'operator', unit: 'operator', desc: 'Indicates alignment or projection parallel to a reference axis or field.' },
        '\\odot': { name: 'Solar Reference Unit', type: 'modifier', unit: 'solar', desc: 'Astronomical solar reference symbol (☉) indexing mass M_☉, luminosity L_☉, or radius R_☉ relative to the Sun.' },
        '\\bigoplus': { name: 'Direct Sum Operator', type: 'operator', unit: 'operator', desc: 'Decomposes a Hilbert space or representation into an orthogonal direct sum of subspaces.' },
        '\\otimes': { name: 'Tensor Product Operator', type: 'operator', unit: 'operator', desc: 'Combines vector or Hilbert spaces into a composite tensor-product space.' },
        '\\lfloor': { name: 'Floor Function Bracket', type: 'operator', unit: 'operator', desc: 'Greatest-integer floor delimiter ⌊x⌋.' },
        '\\rfloor': { name: 'Floor Function Bracket', type: 'operator', unit: 'operator', desc: 'Greatest-integer floor delimiter ⌊x⌋.' },
        '\\lceil': { name: 'Ceiling Function Bracket', type: 'operator', unit: 'operator', desc: 'Least-integer ceiling function ⌈x⌉ returning the smallest integer ≥ x.' },
        '\\rceil': { name: 'Ceiling Function Bracket', type: 'operator', unit: 'operator', desc: 'Least-integer ceiling function ⌈x⌉ returning the smallest integer ≥ x.' },
        '\\iint': { name: 'Double Surface Integral', type: 'operator', unit: 'operator', desc: 'Integrates a multivariable field over a two-dimensional area or surface domain.' },
        '\\iiint': { name: 'Triple Volume Integral', type: 'operator', unit: 'operator', desc: 'Integrates a scalar or vector density over a three-dimensional spatial volume.' },
        '\\operatorname{diag}': { name: 'Diagonal Matrix Constructor', type: 'operator', unit: 'operator', desc: 'Constructs a diagonal matrix from its listed eigenvalues or diagonal entries.' },
        '\\operatorname{sgn}': { name: 'Signum (Sign) Function', type: 'operator', unit: 'operator', desc: 'Piecewise sign function returning +1 for positive, -1 for negative, and 0 at zero.' },
        '\\operatorname{sinc}': { name: 'Normalized Sinc Function', type: 'operator', unit: 'operator', desc: 'Diffraction and spectral envelope function sinc(x) = sin(x)/x.' },
        '\\operatorname{erf}': { name: 'Gaussian Error Function', type: 'operator', unit: 'operator', desc: 'Cumulative Gaussian probability integral erf(x) = (2/√π) ∫₀ˣ e^{-t²} dt.' },
        '\\operatorname{erfc}': { name: 'Complementary Error Function', type: 'operator', unit: 'operator', desc: 'Tail Gaussian integral erfc(x) = 1 - erf(x).' },
        '\\operatorname{Var}': { name: 'Statistical Variance Operator', type: 'operator', unit: 'operator', desc: 'Second central moment Var(X) = ⟨(X - ⟨X⟩)²⟩ measuring dispersion.' },
        '\\operatorname{Cov}': { name: 'Statistical Covariance Operator', type: 'operator', unit: 'operator', desc: 'Joint second central moment Cov(X, Y) = ⟨(X - ⟨X⟩)(Y - ⟨Y⟩)⟩.' },
        '\\operatorname{Res}': { name: 'Complex Residue Operator', type: 'operator', unit: 'operator', desc: 'Extracts the Laurent-series (z - z₀)^{-1} coefficient at an isolated pole.' },
        '\\arsinh': { name: 'Inverse Hyperbolic Sine', type: 'operator', unit: 'operator', desc: 'Area hyperbolic sine arsinh(x) = ln(x + √(x² + 1)).' },
        '\\arcosh': { name: 'Inverse Hyperbolic Cosine', type: 'operator', unit: 'operator', desc: 'Area hyperbolic cosine arcosh(x) = ln(x + √(x² - 1)).' },
        '\\artanh': { name: 'Inverse Hyperbolic Tangent', type: 'operator', unit: 'operator', desc: 'Area hyperbolic tangent artanh(x) = ½ ln((1+x)/(1-x)), mapping velocity β to rapidity.' },
        '\\arg': { name: 'Complex Argument (Phase Angle)', type: 'operator', unit: 'rad', desc: 'Principal phase angle arg(z) of a complex number or phasor.' },
        '\\gt': { name: 'Strictly Greater Than', type: 'operator', unit: 'operator', desc: 'Inequality relation asserting the left quantity exceeds the right.' },
        '\\lt': { name: 'Strictly Less Than', type: 'operator', unit: 'operator', desc: 'Inequality relation asserting the left quantity is smaller than the right.' },
        '\\longleftrightarrow': { name: 'Bidirectional Duality Arrow', type: 'operator', unit: 'operator', desc: 'Denotes mutual correspondence, asymptotic matching, or duality between two regimes.' },

        // Dimensionless Fluid, Transport & Continuum Similarity Numbers
        'Re': { name: 'Reynolds Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Re = ρuL/μ = uL/ν of inertial advection forces to viscous shear forces in fluid flow.' },
        'Rm': { name: 'Magnetic Reynolds Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Rm = uL/η of magnetic field advection (flux freezing) to Ohmic magnetic diffusion in MHD.' },
        'Pr': { name: 'Prandtl Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Pr = ν/α of momentum diffusivity (kinematic viscosity) to thermal diffusivity.' },
        'Ra': { name: 'Rayleigh Number', type: 'variable', unit: 'dimensionless', desc: 'Dimensionless buoyancy-to-dissipation ratio governing the onset of thermal convection.' },
        'Ma': { name: 'Mach Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Ma = u/c_s of local flow speed to the adiabatic speed of sound.' },
        'Nu': { name: 'Nusselt Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Nu = hL/k of convective to conductive heat transfer across a boundary.' },
        'Pe': { name: 'Péclet Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Pe = uL/D of advective transport rate to molecular diffusive transport rate.' },
        'Kn': { name: 'Knudsen Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Kn = λ/L of molecular mean free path to macroscopic length scale, separating continuum from rarefied flow.' },
        'St': { name: 'Strouhal Number', type: 'variable', unit: 'dimensionless', desc: 'Dimensionless vortex-shedding or oscillation frequency St = fL/u.' },
        'We': { name: 'Weber Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio We = ρu²L/γ of fluid inertial kinetic energy to interfacial surface tension.' },
        'Fr': { name: 'Froude Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Fr = u/√(gL) of flow inertia to external gravitational wave propagation.' },
        'Ek': { name: 'Ekman Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Ek = ν/(2ΩL²) of viscous forces to planetary Coriolis forces in rotating fluids.' },
        'Ro': { name: 'Rossby Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Ro = U/(fL) of inertial advection to Coriolis acceleration in geophysical and astrophysical flows.' },
        'Sc': { name: 'Schmidt Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Sc = ν/D of viscous momentum diffusivity to mass diffusivity.' },
        'Le': { name: 'Lewis Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Le = α/D of thermal diffusivity to molecular mass diffusivity.' },
        'Bi': { name: 'Biot Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio Bi = hL/k_s of internal conductive thermal resistance to surface convective transfer.' },
        'Fo': { name: 'Fourier Number', type: 'variable', unit: 'dimensionless', desc: 'Dimensionless transient conduction time Fo = αt/L².' },
        'Gr': { name: 'Grashof Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio of thermal buoyancy force to viscous force acting on a fluid.' },
        'Da': { name: 'Damköhler Number', type: 'variable', unit: 'dimensionless', desc: 'Ratio of chemical/nuclear reaction rate to convective or diffusive transport rate.' },

        // Dimensionless Spatial Unit Vectors (preserved distinct from scalar magnitudes r, n, x, y, z, k)
        '\\hat{\\mathbf{r}}': { name: 'Radial Unit Vector', type: 'variable', unit: 'dimensionless', desc: 'Unit direction vector r̂ = r/r pointing radially from the source or origin toward the observation point.' },
        '\\hat{\\mathbf{n}}': { name: 'Unit Normal Vector', type: 'variable', unit: 'dimensionless', desc: 'Dimensionless unit vector n̂ specifying surface normal orientation or wave propagation direction.' },
        '\\hat{\\mathbf{x}}': { name: 'Cartesian x-Axis Unit Vector', type: 'variable', unit: 'dimensionless', desc: 'Orthonormal unit basis vector pointing along the positive x-axis.' },
        '\\hat{\\mathbf{y}}': { name: 'Cartesian y-Axis Unit Vector', type: 'variable', unit: 'dimensionless', desc: 'Orthonormal unit basis vector pointing along the positive y-axis.' },
        '\\hat{\\mathbf{z}}': { name: 'Cartesian z-Axis Unit Vector', type: 'variable', unit: 'dimensionless', desc: 'Orthonormal unit basis vector pointing along the positive z-axis.' },
        '\\hat{\\mathbf{k}}': { name: 'Axial or Wavevector Unit Vector', type: 'variable', unit: 'dimensionless', desc: 'Dimensionless unit vector k̂ along the z-axis or wave propagation vector k/|k|.' },
        '\\hat{\\boldsymbol{\\theta}}': { name: 'Polar Unit Vector', type: 'variable', unit: 'dimensionless', desc: 'Orthonormal curvilinear unit vector θ̂ pointing in the direction of increasing polar angle θ.' },
        '\\hat{\\boldsymbol{\\phi}}': { name: 'Azimuthal Unit Vector', type: 'variable', unit: 'dimensionless', desc: 'Orthonormal curvilinear unit vector φ̂ pointing in the direction of increasing azimuthal angle φ.' },

        // String Worldsheet & Intrinsic Manifold Curvature Scalars
        '\\alpha\'': {
            name: 'Regge Slope Parameter',
            type: 'constant',
            unit: 'm² (or GeV⁻²)',
            domain: 'quantum_mechanics',
            desc: 'Fundamental string-theory slope parameter α\' = ℓ_s² = 1/(2π T_s) setting the squared string length scale and inverse string tension.'
        },
        'R^{(2)}': {
            name: 'Two-Dimensional Ricci Scalar Curvature',
            type: 'variable',
            unit: 'm⁻²',
            domain: 'relativity',
            desc: 'Intrinsic scalar curvature R^{(2)} of a two-dimensional worldsheet or surface metric.'
        },
        'R^{(3)}': {
            name: 'Three-Dimensional Spatial Ricci Scalar',
            type: 'variable',
            unit: 'm⁻²',
            domain: 'relativity',
            desc: 'Intrinsic scalar curvature R^{(3)} of a three-dimensional spatial hypersurface.'
        },
        'R^{(4)}': {
            name: 'Four-Dimensional Spacetime Ricci Scalar',
            type: 'variable',
            unit: 'm⁻²',
            domain: 'relativity',
            desc: 'Intrinsic four-dimensional Lorentzian spacetime scalar curvature R^{(4)}.'
        },
        'h^{ab}': {
            name: 'Inverse Worldsheet Metric Tensor',
            type: 'variable',
            unit: 'dimensionless',
            domain: 'relativity',
            desc: 'Contravariant inverse h^{ab} of the intrinsic metric tensor on a worldsheet or embedded submanifold.'
        },
        'h_{ab}': {
            name: 'Worldsheet Induced Metric Tensor',
            type: 'variable',
            unit: 'dimensionless',
            domain: 'relativity',
            desc: 'Intrinsic metric tensor h_{ab} measuring proper intervals on a worldsheet or submanifold.'
        },
        '\\epsilon^{ab}': {
            name: 'Two-Dimensional Levi-Civita Tensor Density',
            type: 'constant',
            unit: 'dimensionless',
            domain: 'relativity',
            desc: 'Antisymmetric 2D Levi-Civita symbol ε^{ab} on the worldsheet or tangent plane.'
        }
    },
};

if (typeof window !== 'undefined') {
    window.ExplainerDictionary = ExplainerDictionary;
    if (window.EquationExplainer) {
        Object.assign(window.EquationExplainer, ExplainerDictionary);
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ExplainerDictionary;
}
