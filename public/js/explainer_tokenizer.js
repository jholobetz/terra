/**
 * 🔬 PHYSICS LAB: Equation Explainer Tokenizer & AST Heuristics
 *
 * Extracted from equation_explainer.js to isolate pure LaTeX tokenization,
 * semantic clustering, domain detection, and AST heuristic synthesis from DOM controllers.
 */

const ExplainerTokenizer = {
    getDynamicOverrides(latex) {
        const overrides = {};
        if (!latex) return overrides;

        // Layer 3: Subscript and Syntactic Grammar checks
        if (/T\^([a-d])|T\_([a-d])|T\^\{([a-d])\}|T\_\{([a-d])\}/.test(latex)) {
            overrides['T'] = { 
                name: 'SU(3) Gauge Generator', 
                type: 'variable', 
                unit: 'dimensionless', 
                description: 'Generators of the SU(3) color gauge group in quantum chromodynamics, typically represented by the Gell-Mann matrices.' 
            };
        }
        
        if (/T\_[0if]|T\_\{[0if]\}/.test(latex)) {
            overrides['T'] = { 
                name: 'Temperature', 
                type: 'variable', 
                unit: 'K', 
                description: 'Thermodynamic temperature scale measuring the average kinetic energy of the particles.' 
            };
        }

        if (/Y\_[lL]\^([mM])|Y\_\{[lL]\}\^\{([mM])\}/.test(latex)) {
            overrides['Y'] = { 
                name: 'Spherical Harmonic', 
                type: 'variable', 
                unit: 'dimensionless', 
                description: 'Angular wavefunction solutions to Laplace\'s equation in spherical coordinates.' 
            };
        }
        
        if (/Y\s*\/\s*2|\\frac\{\s*Y\s*\}\{\s*2\s*\}/.test(latex)) {
            overrides['Y'] = { 
                name: 'Weak Hypercharge', 
                type: 'variable', 
                unit: 'dimensionless', 
                description: 'The generator of the U(1) weak hypercharge gauge group.' 
            };
        }

        // Distinguish Euler's natural exponential base e^{...} from Elementary Charge e (e.g. e^{-x^2}, e^{i\theta}, e^{h\nu/k_B T})
        if (/(?<![a-zA-Z\\])e\s*\^(?!\{?[0-9]+\}?(?![a-zA-Z0-9\\]))/.test(latex)) {
            overrides['e'] = {
                name: "Euler's Number (Natural Exponential Base)",
                type: 'constant',
                unit: 'dimensionless',
                description: 'The mathematical constant e ≈ 2.71828 serving as the base of natural logarithms and exponential functions.'
            };
        }

        // Complex phase exponential e^{\pm i ...} or \exp(\pm i ...) locks i to Imaginary Unit across all domains
        if (/(?<![a-zA-Z\\])e\s*\^\s*\{\s*[+\-]?\s*i(?![a-zA-Z])|\\exp\s*[\(\[\{]\s*[+\-]?\s*i(?![a-zA-Z])/.test(latex)) {
            overrides['i'] = {
                name: 'Imaginary Unit',
                type: 'constant',
                unit: 'dimensionless',
                description: 'The fundamental imaginary unit satisfying i² = -1 governing complex phase oscillations.'
            };
        }

        // Cosmological FLRW scale factor a(t), \dot{a}, \ddot{a} & Hubble rate H = \dot{a}/a
        if (/\\(?:dot|ddot)\{a\}|\ba\(t\)|\\frac\{\\dot\{a\}\}\{a\}/.test(latex)) {
            overrides['a'] = {
                name: 'Cosmological Scale Factor',
                type: 'variable',
                unit: 'dimensionless',
                description: 'Dimensionless FLRW expansion parameter a(t) relating proper cosmic distances to comoving coordinates.'
            };
            if (/\bH\b/.test(latex)) {
                overrides['H'] = {
                    name: 'Hubble Parameter',
                    type: 'variable',
                    unit: 's⁻¹',
                    description: 'Cosmic expansion rate H(t) = ȧ/a measuring the fractional rate of growth of the scale factor.'
                };
            }
        }

        // Probability measure P(A|B), P(X = x), P(E \mid H)
        if (/\bP\s*\(\s*[^()]*?(?:\\mid|\||\\cap|\\cup|,|=|\\le|\\ge|<|>)/.test(latex)) {
            overrides['P'] = {
                name: 'Probability Measure',
                type: 'variable',
                unit: 'dimensionless',
                description: 'Probability assigned to an event, proposition, or random-variable outcome on a sample space.'
            };
        }

        // Unitary operator U^\dagger U = I or \hat{U}
        if (/\bU\s*\^\s*\{?\\dagger\}?|\\hat\{U\}/.test(latex)) {
            overrides['U'] = {
                name: 'Unitary Operator',
                type: 'operator',
                unit: 'dimensionless',
                description: 'Norm-preserving linear transformation satisfying U†U = UU† = I on Hilbert space.'
            };
        }

        // Action functional S = \int ... L dt or \delta S = 0
        if (/\\delta\s*S\s*=|\bS\s*=\s*\\int/.test(latex)) {
            overrides['S'] = {
                name: 'Action Functional',
                type: 'variable',
                unit: 'J·s',
                description: 'Time or spacetime integral of the Lagrangian governing extremal trajectories via δS = 0.'
            };
        }

        // Density operator \operatorname{Tr}(\rho ...) or \hat{\rho}, plus Quantum State Purity \gamma = \operatorname{Tr}(\rho^2)
        if (/\\hat\{\\rho\}|(?:\\operatorname\{Tr\}|\\mathrm\{Tr\}|\\Tr|\bTr)\s*[\(\[\{]?\s*(?:\\hat\{\\rho\}|\\rho)/.test(latex)) {
            overrides['\\rho'] = {
                name: 'Statistical Density Operator',
                type: 'operator',
                unit: 'dimensionless',
                description: 'Positive-semidefinite unit-trace operator ρ describing pure or mixed quantum ensembles.'
            };
            if (/\\gamma\s*=[\s\S]*?(?:\\operatorname\{Tr\}|\\mathrm\{Tr\}|\\Tr|\bTr)\s*[\(\[\{]\s*(?:\\hat\{\\rho\}|\\rho)\s*\^\s*\{?2\}?/.test(latex)) {
                overrides['\\gamma'] = {
                    name: 'Quantum State Purity',
                    type: 'variable',
                    unit: 'dimensionless',
                    description: 'Scalar purity invariant γ = Tr(ρ²) ∈ [1/d, 1], equal to 1 for pure quantum states and < 1 for mixed statistical ensembles.'
                };
            }
        }

        // Wavefunction / spinor bilinear density pairing: \rho = \psi^\dagger \psi, \rho(x) = \psi^*(x)\psi(x), \rho = |\psi|^2
        if (/\\[pP]si(?:_[a-zA-Z0-9]+|\{[^{}]*\})?\s*\^\s*(?:\{\s*(?:\\dagger|\*|\\ast)\s*\}|\\dagger|\*|\\ast)(?:\s*\([^()]+\))?\s*\\[pP]si|\|\s*\\[pP]si(?:\s*\([^()]+\))?\s*\|\s*\^\s*\{?2\}?/.test(latex)) {
            const hasChargePrefactor = /(?:=|[+\-])\s*[+\-]?\s*(?:e|q|Z\s*e)\s*(?:\\[pP]si|\|\s*\\[pP]si)/.test(latex);
            if (/\\rho(?![a-zA-Z])/.test(latex) && !overrides['\\rho']) {
                overrides['\\rho'] = hasChargePrefactor
                    ? {
                        name: 'Electric Charge Density',
                        type: 'variable',
                        unit: 'C/m³',
                        description: 'Local electric charge per unit volume ρ = q ψ†ψ carried by the charged quantum matter field.'
                    }
                    : {
                        name: 'Probability Density',
                        type: 'variable',
                        unit: 'm⁻³',
                        description: 'Spatial probability per unit volume ρ(x) = ψ†(x)ψ(x) = |ψ(x)|² of detecting the quantum particle at position x.'
                    };
            }
            const wfDef = {
                name: 'Quantum Wavefunction',
                type: 'variable',
                unit: 'm⁻³/²',
                description: 'Complex-valued quantum state amplitude ψ(x) normalized so ∫ ψ†(x)ψ(x) d³x = 1.'
            };
            const adjDef = {
                name: 'Hermitian Conjugate Wavefunction',
                type: 'variable',
                unit: 'm⁻³/²',
                description: 'Hermitian conjugate (dual) matter field amplitude pairing with ψ(x) to form a real, positive-semidefinite scalar density.'
            };
            overrides['\\psi'] = wfDef;
            overrides['\\Psi'] = wfDef;
            overrides['\\psi^\\dagger'] = adjDef;
            overrides['\\Psi^\\dagger'] = adjDef;
            overrides['\\psi^*'] = adjDef;
            overrides['\\Psi^*'] = adjDef;
        }

        // Hamilton-Jacobi Principal Function S: p = \nabla S, \partial S / \partial q, \partial S / \partial t
        if (/\\nabla\s*S(?![a-zA-Z])|\\frac\{\s*\\partial\s*S\s*\}\{\s*\\partial\s*(?:q|x|t|\\mathbf\{[rxq]\})/.test(latex)) {
            overrides['S'] = {
                name: "Hamilton's Principal Function (Action)",
                type: 'variable',
                unit: 'J·s',
                description: 'Classical action functional S(q, t) whose spatial/configuration gradient yields canonical momentum (p = ∂S/∂q) and negative time derivative yields energy.'
            };
        }

        // Analytical Mechanics Phase-Space & Tangent-Bundle Signatures:
        // H(q, p, t), L(q, \dot{q}, t), \dot{q}, \ddot{q}, \partial L / \partial \dot{q}, \partial H / \partial p
        const hasAnalyticalMechanicsCoords =
            /\b[HL]\s*\(\s*q(?:_[a-zA-Z0-9]+)?\s*,/.test(latex) ||
            /\\(?:dot|ddot)\{q\}|\\(?:dot|ddot)\s*q(?![a-zA-Z])/.test(latex) ||
            /\\partial\s*[HL]\s*\}\s*\{\s*\\partial\s*(?:\\dot\{q\}|q|p)/.test(latex);
        if (hasAnalyticalMechanicsCoords && !/4\s*\\pi\s*\\(?:varepsilon|epsilon)_0/.test(latex)) {
            overrides['q'] = {
                name: 'Generalized Coordinates',
                type: 'variable',
                unit: 'varies',
                description: 'Configuration-space generalized coordinate(s) q = (q₁, …, qₙ) parameterizing the mechanical degrees of freedom.'
            };
            overrides['q_i'] = {
                name: 'Generalized Coordinate',
                type: 'variable',
                unit: 'varies',
                description: 'Configuration-space coordinate q_i indexing the i-th degree of freedom.'
            };
            overrides['\\dot{q}'] = {
                name: 'Generalized Velocities',
                type: 'variable',
                unit: 'varies',
                description: 'Time derivative q̇ = dq/dt of the generalized coordinates on the configuration tangent bundle.'
            };
            overrides['\\dot{q}_i'] = {
                name: 'Generalized Velocity',
                type: 'variable',
                unit: 'varies',
                description: 'Time derivative q̇_i = dq_i/dt of the i-th generalized coordinate.'
            };
            if (/(?<![a-zA-Z\\])p(?:_[ijknm]|\b)/.test(latex)) {
                overrides['p'] = {
                    name: 'Canonical Conjugate Momentum',
                    type: 'variable',
                    unit: 'varies (kg·m/s)',
                    description: 'Phase-space canonical momentum p = ∂L/∂q̇ conjugate to the generalized coordinates q.'
                };
                overrides['p_i'] = {
                    name: 'Canonical Conjugate Momentum',
                    type: 'variable',
                    unit: 'varies (kg·m/s)',
                    description: 'Canonical conjugate momentum p_i = ∂L/∂q̇_i associated with generalized coordinate q_i.'
                };
            }
            if (/\bH\s*\(|(?<![a-zA-Z\\])H\s*=/.test(latex)) {
                overrides['H'] = {
                    name: 'Hamiltonian Function',
                    type: 'variable',
                    unit: 'J',
                    description: 'Total energy and phase-space generator of time evolution obtained via Legendre transformation of L.'
                };
            }
            if (/\bL\s*\(|(?<![a-zA-Z\\])L\s*=|-?\s*L\s*\(/.test(latex)) {
                overrides['L'] = {
                    name: 'Lagrangian Function',
                    type: 'variable',
                    unit: 'J',
                    description: 'Action integrand L(q, q̇, t) = T - V defined on configuration tangent space.'
                };
            }
        }

        // Electrodynamic Radiation & Larmor / Liénard-Wiechert Field Signatures:
        // \mathbf{E}_{rad}, \mathbf{B}_{rad}, \hat{\mathbf{r}} \times (\hat{\mathbf{r}} \times \mathbf{a}), q^2 a^2 / (6 \pi \varepsilon_0 c^3)
        const hasRadiationAcceleration =
            /(?:E|B)_(?:\{\s*(?:\\text\{|\\mathrm\{)?rad\}?|rad)\b/.test(latex) ||
            /(?:\\hat\{\\mathbf\{[rn]\}\}|\\mathbf\{\\hat\{[rn]\}\})\s*\\times\s*\([\s\S]*?\\times\s*(?:\\mathbf\{a\}|\\vec\{a\}|\\dot\{\\boldsymbol\{\\beta\}\}|\ba\b)/.test(latex) ||
            /q\^2\s*(?:\\mathbf\{a\}|a)\^2[\s\S]*?6\s*\\pi\s*\\(?:varepsilon|epsilon)_0\s*c\^3/.test(latex);
        if (hasRadiationAcceleration) {
            const radDistDef = {
                name: 'Source-to-Observer Radial Distance',
                type: 'variable',
                unit: 'm',
                description: 'Spatial separation distance r = |r - r₀| from the radiating charge to the observation point.'
            };
            const obsPosDef = {
                name: 'Field Observation Position Vector',
                type: 'variable',
                unit: 'm',
                description: 'Spatial position vector r at which the radiated electromagnetic field is evaluated.'
            };
            const unitRadDef = {
                name: 'Radiation Propagation Unit Vector',
                type: 'variable',
                unit: 'dimensionless',
                description: 'Dimensionless line-of-sight unit vector r̂ = r/r pointing from the retarded charge position toward the observer.'
            };
            const retAccDef = {
                name: 'Retarded Charge Acceleration',
                type: 'variable',
                unit: 'm/s²',
                description: 'Instantaneous acceleration vector a of the charged particle evaluated at the retarded time t_r = t - r/c.'
            };
            overrides['r'] = radDistDef;
            overrides['\\mathbf{r}'] = obsPosDef;
            overrides['\\hat{\\mathbf{r}}'] = unitRadDef;
            overrides['a'] = retAccDef;
            overrides['\\mathbf{a}'] = retAccDef;
        }

        // Canonical Symplectic Two-Form: \omega = \sum dq_i \wedge dp_i (or dp \wedge dq)
        if (/d[qp](?:_[a-zA-Z0-9]+|\{[^{}]*\})?\s*\\wedge\s*d[pq]/.test(latex) && /\\omega(?![a-zA-Z])/.test(latex)) {
            overrides['\\omega'] = {
                name: 'Canonical Symplectic Two-Form',
                type: 'variable',
                unit: 'J·s',
                description: 'Closed, non-degenerate exterior two-form ω = ∑ dq_i ∧ dp_i endowing classical phase space with Hamiltonian symplectic geometry.'
            };
        }

        // Magnetic Flux Surface Integral: \Phi_B = \int \mathbf{B} \cdot d\mathbf{A} (or d\mathbf{S}, d\mathbf{a})
        if (/\\Phi(?:_B|_\{B\})?(?![a-zA-Z])/.test(latex) && /\\(?:int|iint|oint)[\s\S]*?(?:\\mathbf\{B\}|\\vec\{B\}|\bB\b)\s*\\cdot\s*d\s*(?:\\mathbf\{[ASa]\}|\\vec\{[ASa]\}|[ASa])/.test(latex)) {
            const magFluxDef = {
                name: 'Magnetic Flux',
                type: 'variable',
                unit: 'Wb',
                description: 'Total magnetic flux Φ_B = ∫_S B · dA threading an oriented two-dimensional surface S (1 Wb = 1 T·m² = 1 V·s).'
            };
            overrides['\\Phi'] = magFluxDef;
            overrides['\\Phi_B'] = magFluxDef;
            overrides['\\Phi_{B}'] = magFluxDef;
        }

        // Non-Abelian Lie-Algebra Gauge Potential Expansion: A_\mu = A_\mu^a T^a
        if (/A_\{?\\mu\}?\s*=\s*A[_^][\s\S]*?T\s*[\^_]\s*\{?[abc]\}?/.test(latex)) {
            const gaugePotDef = {
                name: 'Non-Abelian Gauge Potential',
                type: 'variable',
                unit: 'V·s/m (or GeV)',
                description: 'Lie-algebra-valued gauge connection one-form A_μ = A_μ^a T^a mediating non-Abelian Yang-Mills interactions.'
            };
            const genDef = {
                name: 'Lie Algebra Generator',
                type: 'operator',
                unit: 'dimensionless',
                description: 'Hermitian matrix generator T^a of the internal gauge symmetry group satisfying [T^a, T^b] = i f^{abc} T^c.'
            };
            overrides['A'] = gaugePotDef;
            overrides['A_\\mu'] = gaugePotDef;
            overrides['A_{\\mu}'] = gaugePotDef;
            overrides['T^a'] = genDef;
            overrides['T_a'] = genDef;
            overrides['T'] = genDef;
        }

        // Proper time interval d\tau^2 or four-velocity dx^\mu / d\tau
        if (/d\\tau(?:\^2|\b)/.test(latex)) {
            overrides['\\tau'] = {
                name: 'Proper Time',
                type: 'variable',
                unit: 's',
                description: 'Lorentz-invariant time interval measured by an ideal clock moving along a timelike worldline.'
            };
        }

        // Contravariant / covariant four-velocity U^\mu or U_\mu
        if (/\bU\s*[\^_]\s*\{?\s*\\(?:mu|nu|alpha|beta|rho|sigma|0|1|2|3|i|j)/.test(latex)) {
            overrides['U'] = {
                name: 'Four-Velocity',
                type: 'variable',
                unit: 'm/s',
                description: 'Relativistic spacetime velocity four-vector U^μ = dx^μ/dτ = γ(c, v) normalized to U^μ U_μ = -c².'
            };
        }

        // Contravariant / covariant four-momentum P^\mu or P^0
        if (/\bP\s*[\^_]\s*\{?\s*(?:\\(?:mu|nu|alpha|beta|rho|sigma)|0)\b/.test(latex)) {
            overrides['P'] = {
                name: 'Four-Momentum',
                type: 'variable',
                unit: 'kg·m/s',
                description: 'Relativistic energy-momentum four-vector P^μ = (E/c, p) = m U^μ.'
            };
        }

        // Asymptotic Big-O Landau notation O(\epsilon^2), \mathcal{O}(\beta^6)
        if (/\bO\s*\(/.test(latex)) {
            overrides['O'] = {
                name: 'Asymptotic Order (Big-O Notation)',
                type: 'operator',
                unit: 'dimensionless',
                description: 'Landau asymptotic upper-bound notation indicating the scaling order of neglected higher-order terms.'
            };
        }

        // Lie derivative \mathcal{L}_X, \mathcal{L}_\xi, \mathcal{L}_{\mathbf{v}}
        if (/\\mathcal\{L\}\s*_\s*(?:\{\s*(?:\\mathbf\{)?[XvuK]|\\xi|\s*[XvuK])/.test(latex)) {
            overrides['\\mathcal{L}'] = {
                name: 'Lie Derivative Operator',
                type: 'operator',
                unit: 'operator',
                description: 'Coordinate-independent directional rate of change of a tensor field along the flow of a vector field.'
            };
        }

        // Boltzmann thermal energy pairing k_B T (locks T to Thermodynamic Temperature in all domains)
        if (/k_(?:B|\{\s*(?:\\mathrm\{B\}|\\text\{B\}|B)\s*\})\s*T(?![a-zA-Z])/.test(latex)) {
            overrides['T'] = {
                name: 'Thermodynamic Temperature',
                type: 'variable',
                unit: 'K',
                description: 'Absolute temperature of the system in thermal equilibrium, scaling thermal energy k_B T.'
            };
            overrides['k_B'] = {
                name: 'Boltzmann Constant',
                type: 'constant',
                unit: 'J/K',
                description: 'Fundamental physical constant (1.380649 × 10⁻²³ J/K) relating absolute temperature to thermal energy.'
            };
        }

        // Planck photon quantum pairing h\nu (locks \nu to Radiation / Photon Frequency, never viscosity or stoichiometry)
        if (/(?<![a-zA-Z\\])h\s*\\nu(?![a-zA-Z])/.test(latex)) {
            overrides['\\nu'] = {
                name: 'Photon Radiation Frequency',
                type: 'variable',
                unit: 'Hz',
                description: 'Electromagnetic wave or photon oscillation frequency entering the quantum energy hν.'
            };
            overrides['h'] = {
                name: 'Planck Constant',
                type: 'constant',
                unit: 'J·s',
                description: 'Fundamental quantum of action (6.62607015 × 10⁻³⁴ J·s) relating photon energy to frequency.'
            };
        }

        // Reduced Planck angular quantum pairing \hbar\omega
        if (/\\hbar\s*\\omega(?![a-zA-Z])/.test(latex)) {
            overrides['\\omega'] = {
                name: 'Angular Frequency',
                type: 'variable',
                unit: 'rad/s',
                description: 'Angular oscillation or mode frequency entering the quantum energy ℏω.'
            };
        }

        // Canonical Boltzmann weight e^{-\beta ...} or \partial \beta
        if (/e\s*\^\s*\{\s*-\s*\\beta(?![a-zA-Z])|\\partial\s*\\beta(?![a-zA-Z])/.test(latex)) {
            overrides['\\beta'] = {
                name: 'Inverse Thermal Energy (1 / k_B T)',
                type: 'variable',
                unit: 'J⁻¹',
                description: 'Thermodynamic coldness parameter β = 1/(k_B T) weighting canonical Boltzmann factors.'
            };
        }

        // Planck spectral radiance B_\nu(\nu, T) / B_{\nu}(T) when paired with h or k_B
        if (/\bB_(?:\\nu|\{\\nu\})(?:\s*\(|\s*=)/.test(latex) && (/(?<![a-zA-Z\\])h(?![a-zA-Z])/.test(latex) || /k_/.test(latex))) {
            const spectralRadianceDef = {
                name: 'Spectral Radiance',
                type: 'variable',
                unit: 'W·sr⁻¹·m⁻²·Hz⁻¹',
                description: 'Electromagnetic radiant power emitted per unit projected area, per unit solid angle, per unit frequency interval.'
            };
            overrides['B_\\nu'] = spectralRadianceDef;
            overrides['B_{\\nu}'] = spectralRadianceDef;
        }

        // Bloch bold-wavevector dispersion E_{\mathbf{k}} / \epsilon_{\mathbf{k}} (distinct from scalar kinetic energy E_k)
        if (/(?:E|\\epsilon|\\varepsilon)_\{\s*\\(?:mathbf|boldsymbol|vec)\{k\}\s*\}/.test(latex)) {
            const bandEnergyDef = {
                name: 'Electronic Band Dispersion Energy',
                type: 'variable',
                unit: 'J',
                description: 'Bloch quasiparticle or electronic energy eigenvalue indexed by crystal wavevector k in reciprocal space.'
            };
            overrides['E_k'] = bandEnergyDef;
            overrides['E_{k}'] = bandEnergyDef;
            overrides['\\epsilon_k'] = bandEnergyDef;
            overrides['\\epsilon_{k}'] = bandEnergyDef;
        }

        // Layer 2: Heuristic Token Co-occurrence (Semantic Clustering)
        const tokens = this.extractAllMathTokens(latex).map(t => t.symbol);
        
        const SEMANTIC_CLUSTERS = [
            {
                domain: 'relativity',
                indicators: ['G_{\\mu\\nu}', 'R_{\\mu\\nu}', 'g_{\\mu\\nu}', 'T_{\\mu\\nu}', '\\Lambda', 'ds^2', 'r_s', '\\Gamma^\\lambda_{\\mu\\nu}'],
                overrides: {
                    'R': { name: 'Ricci Scalar Curvature', type: 'variable', unit: 'm⁻²', description: 'Trace R = g^μν R_μν of the Ricci curvature tensor measuring intrinsic scalar spacetime curvature.' },
                    'g': { name: 'Metric Tensor Determinant', type: 'variable', unit: 'dimensionless', description: 'Determinant det(g_μν) of the spacetime metric tensor.' },
                    'T': { name: 'Trace of Stress-Energy Tensor', type: 'variable', unit: 'J/m³', description: 'Lorentz-invariant scalar trace T = g^μν T_μν of the stress-energy-momentum tensor.' },
                    'G': { name: 'Gravitational Constant', type: 'constant', unit: 'm³/(kg·s²)', description: 'Universal Newtonian gravitational coupling constant entering Einstein\'s field equations.' }
                }
            },
            {
                domain: 'thermodynamics',
                indicators: ['P', 'V', 'n', 'R', 'S', 'Q', 'U', '\\Delta', 'k_B'],
                overrides: {
                    'T': { name: 'Temperature', type: 'variable', unit: 'K', description: 'Thermodynamic temperature scale measuring the average kinetic energy of the particles.' },
                    'k': { name: 'Boltzmann Constant', type: 'constant', unit: 'J/K', description: 'A physical constant relating the average kinetic energy of particles in a gas with the thermodynamic temperature.' },
                    'P': { name: 'Pressure', type: 'variable', unit: 'Pa', description: 'Force applied perpendicular to the surface of an object per unit area.' },
                    'S': { name: 'Entropy', type: 'variable', unit: 'J/K', description: 'A thermodynamic quantity representing the degree of disorder or randomness in a system.' }
                }
            },
            {
                domain: 'harmonic_motion',
                indicators: ['f', '\\omega', '\\nu', '\\lambda', '\\sin', '\\cos', 'A'],
                overrides: {
                    'T': { name: 'Time Period', type: 'variable', unit: 's', description: 'The time taken for one complete cycle of a repeating wave or oscillation.' }
                }
            },
            {
                domain: 'dynamics',
                indicators: ['F', 'm', 'a', '\\theta', '\\mu_s', 'g', 'N'],
                overrides: {
                    'T': { name: 'Tension', type: 'variable', unit: 'N', description: 'The pulling force transmitted axially by means of a string, cable, or chain.' },
                    'k': { name: 'Spring Constant', type: 'variable', unit: 'N/m', description: 'The force constant representing the stiffness of a spring (Hooke\'s Law).' }
                }
            },
            {
                domain: 'gauge_theory',
                indicators: ['D_\\mu', 'g_s', 'W_\\mu', 'B_\\mu', '\\tau^a', 'G_\\mu^a', 'T^a', '\\tau', 'Y', 'g', 'g\''],
                overrides: {
                    'T': { name: 'SU(3) Gauge Generator', type: 'variable', unit: 'dimensionless', description: 'Generators of the SU(3) color gauge group in quantum chromodynamics, typically represented by the Gell-Mann matrices.' },
                    'Y': { name: 'Weak Hypercharge', type: 'variable', unit: 'dimensionless', description: 'The generator of the U(1) weak hypercharge gauge group.' }
                }
            }
        ];

        let bestDomain = null;
        let maxOverlap = 0;

        SEMANTIC_CLUSTERS.forEach(cluster => {
            const overlap = cluster.indicators.filter(ind => tokens.includes(ind) || this.latexContainsSymbol(latex, ind)).length;
            if (overlap >= 2 && overlap > maxOverlap) {
                maxOverlap = overlap;
                bestDomain = cluster;
            }
        });

        const effectiveDomain = this.activeDomain || this.detectDomainFromLatex(latex) || 'classical_mechanics';
        const activeCluster = SEMANTIC_CLUSTERS.find(c => c.domain === effectiveDomain);
        if (activeCluster) {
            Object.entries(activeCluster.overrides).forEach(([sym, val]) => {
                if (!overrides[sym]) {
                    overrides[sym] = val;
                }
            });
        }

        if (bestDomain) {
            Object.entries(bestDomain.overrides).forEach(([sym, val]) => {
                if (!overrides[sym]) {
                    overrides[sym] = val;
                }
            });
        }

        // Rotational & Centrifugal Kinematics Signature: r^2 \Omega, \Omega(r), \boldsymbol{\Omega} \times, I \Omega
        if (/r\^2\s*\\Omega|\\Omega\s*\(\s*r\s*\)|\\(?:boldsymbol|mathbf|vec)\{\\Omega\}\s*\\times|\bI\s*\\Omega(?:\^2|\b)|\\Omega\^2\s*r\b/.test(latex) && !/\\Omega_[mrk\Lambda0]/.test(latex)) {
            overrides['\\Omega'] = {
                name: 'Angular Velocity',
                type: 'variable',
                unit: 'rad/s',
                description: 'Rotational angular velocity Ω measuring the rate of azimuthal rotation about the axis.'
            };
            if (/(?<![a-zA-Z\\])r(?![a-zA-Z])/.test(latex)) {
                overrides['r'] = {
                    name: 'Cylindrical or Orbital Radius',
                    type: 'variable',
                    unit: 'm',
                    description: 'Perpendicular radial distance r measured from the axis of rotation.'
                };
            }
            if (/\bL(?:\^2|\b)[\s\S]*?r\^2\s*\\Omega|r\^2\s*\\Omega[\s\S]*?\bL(?:\^2|\b)/.test(latex)) {
                overrides['L'] = {
                    name: 'Specific Angular Momentum',
                    type: 'variable',
                    unit: 'm²/s',
                    description: 'Angular momentum per unit mass L = r²Ω conserved along axisymmetric inviscid fluid rings or orbits.'
                };
            } else if (/\bL\s*=\s*I\s*\\Omega|\bL\^2\s*\/\s*\(\s*2\s*I\s*\)/.test(latex)) {
                overrides['L'] = {
                    name: 'Angular Momentum',
                    type: 'variable',
                    unit: 'kg·m²/s',
                    description: 'Total rotational angular momentum L = IΩ of the rotating body.'
                };
            }
        }

        // Quantum operator signatures for bare H, a, \delta, \mathcal{F}, plus Hubble / Shannon / Hankel / Magnetic H disambiguation
        if (/\bH\s*\||\langle[^|]+\|\s*H\s*\||\[\s*H\s*,/.test(latex)) {
            overrides['H'] = { name: 'Hamiltonian Operator', type: 'operator', unit: 'J', description: 'Hermitian total-energy operator generating unitary quantum time evolution.' };
        } else if (/\b3\s*H\b|\\frac\{\s*(?:\\mathrm\{d\}|d)a\s*\}\{\s*(?:\\mathrm\{d\}|d)t\s*\}\s*=\s*H|\ba\s*H\^2/.test(latex)) {
            overrides['H'] = { name: 'Hubble Expansion Parameter', type: 'variable', unit: 's⁻¹', description: 'Cosmological expansion rate H(t) = ȧ/a governing dilution and Hubble flow.' };
        } else if (/H\s*(?:\([^()]*\))?\s*=\s*-\s*\\sum[^=]*\\(?:log|ln)/.test(latex)) {
            overrides['H'] = { name: 'Shannon Information Entropy', type: 'variable', unit: 'bits (or nats)', description: 'Information-theoretic entropy H = -∑ p_i log p_i quantifying uncertainty.' };
        } else if (/\bM\s*\/\s*H\b|\bB\s*=\s*\\mu_0\s*\(\s*H\s*\+\s*M/.test(latex)) {
            overrides['H'] = { name: 'Auxiliary Magnetic Field Strength', type: 'variable', unit: 'A/m', description: 'Macroscopic magnetizing field H = B/μ₀ - M inside magnetic media.' };
        } else if (/\bH_\{?\\nu\}?\^\{\([12]\)\}/.test(latex)) {
            overrides['H'] = { name: 'Hankel Cylindrical Function', type: 'variable', unit: 'dimensionless', description: 'Complex cylindrical Bessel wave solution H_ν^{(1,2)}(x) = J_ν(x) ± i Y_ν(x).' };
        }
        if (/(?<![a-zA-Z\\])a(?:_\{[^{}]+\}|_[a-zA-Z0-9])?\s*\^\s*\{?\\dagger\}?/.test(latex)) {
            overrides['a'] = { name: 'Bosonic Annihilation Operator', type: 'operator', unit: 'dimensionless', description: 'Ladder operator destroying one quantum excitation in the mode.' };
        }
        if (/\\delta\s*(?:\^\{?[0-9dD]+\}?)?\s*\(/.test(latex)) {
            overrides['\\delta'] = { name: 'Dirac Delta Distribution', type: 'operator', unit: 'operator', description: 'Generalized point-localization distribution satisfying ∫ δ(x - x₀) f(x) dx = f(x₀).' };
        } else if (/\\delta\s*(?:S|\\mathcal\{S\}|L|\\mathcal\{L\}|\\tau|I|F|E|\\Psi|\\phi|g_\{\\mu\\nu\}|x|q|\\mathbf\{r\})(?![a-zA-Z])/.test(latex)) {
            overrides['\\delta'] = { name: 'Variational Operator', type: 'operator', unit: 'operator', description: 'First-order functional or coordinate variation δ used in stationary-action and virtual-work principles.' };
        } else if (/\\delta\s*[QW](?![a-zA-Z])/.test(latex)) {
            overrides['\\delta'] = { name: 'Inexact Differential Operator', type: 'operator', unit: 'operator', description: 'Path-dependent infinitesimal transfer (such as heat δQ or work δW).' };
        }
        if (/\\mathcal\{F\}\s*[\{\(\[]/.test(latex) && /\\omega|\\xi|e\^\{\s*[+\-]?\s*i/.test(latex)) {
            overrides['\\mathcal{F}'] = { name: 'Fourier Transform Operator', type: 'operator', unit: 'operator', description: 'Integral transform mapping a time or spatial signal into its spectral frequency representation.' };
        }

        // Quantum / Many-Body Operator Hamiltonian signature (\hat{H} with \hat{p} or |\psi\rangle)
        if (/\\hat\{H\}/.test(latex)) {
            overrides['H'] = {
                name: 'Hamiltonian Operator',
                type: 'operator',
                unit: 'J',
                description: 'Total energy operator governing quantum state evolution and stationary eigenstates.'
            };
            overrides['\\hat{H}'] = overrides['H'];
            if (/\bV\s*\(/.test(latex)) {
                overrides['V'] = {
                    name: 'Interaction Potential Energy',
                    type: 'variable',
                    unit: 'J',
                    description: 'Position-dependent interaction potential energy.'
                };
            }
        }
        // Line-integral circulation & Faraday electromagnetic induction signatures
        if (/\\(?:oint|int)[^=]*\\(?:mathbf|vec|boldsymbol)?\{?E\}?\s*\\cdot\s*d\\(?:mathbf|vec|boldsymbol)?\{?l\}?/.test(latex)) {
            overrides['E'] = {
                name: 'Electric Field Strength',
                type: 'variable',
                unit: 'V/m',
                description: 'Vector electric field integrated tangentially along the contour.'
            };
            overrides['l'] = {
                name: 'Contour Path Element',
                type: 'variable',
                unit: 'm',
                description: 'Directed spatial displacement coordinate along the integration contour.'
            };
            if (latex.includes('\\mathcal{E}')) {
                overrides['\\mathcal{E}'] = {
                    name: 'Electromotive Force (EMF)',
                    type: 'variable',
                    unit: 'V',
                    description: 'Induced closed-loop electromotive voltage ∮ E · dl.'
                };
            }
        }
        if (/d\\Phi_m|\b\\Phi_m\b/.test(latex) && !/-\s*\\nabla\s*\\Phi_m/.test(latex)) {
            overrides['\\Phi_m'] = {
                name: 'Magnetic Flux',
                type: 'variable',
                unit: 'Wb',
                description: 'Total magnetic flux Φ_m = ∫ B · dA threading the bounded surface.'
            };
        }

        // Relativistic String Worldsheet / Polyakov / Sigma-Model Signature (\alpha', d^2\sigma, \sqrt{-h}, X^\mu)
        const isWorldsheetString = /\\alpha'/.test(latex) && (/d\^2\s*\\sigma|X\^\\mu|\\sqrt\{-h\}/.test(latex));
        if (/\\alpha'/.test(latex)) {
            overrides["\\alpha'"] = {
                name: 'Regge Slope Parameter',
                type: 'constant',
                unit: 'm² (or GeV⁻²)',
                description: 'Fundamental string slope parameter α\' = ℓ_s² = 1/(2π T_s) setting the squared string length scale.'
            };
        }
        if (isWorldsheetString) {
            overrides['I_\\sigma'] = {
                name: 'Polyakov Worldsheet Action',
                type: 'variable',
                unit: 'J·s (or ℏ)',
                description: 'Two-dimensional worldsheet action functional governing string propagation in background target-space fields.'
            };
            overrides['\\sigma'] = {
                name: 'Worldsheet Coordinates',
                type: 'variable',
                unit: 'dimensionless',
                description: 'Two-dimensional worldsheet parameters σ^a = (τ, σ) parametrizing the string trajectory.'
            };
            overrides['h'] = {
                name: 'Worldsheet Metric Determinant',
                type: 'variable',
                unit: 'dimensionless',
                description: 'Determinant h = det(h_{ab}) of the auxiliary intrinsic worldsheet metric tensor.'
            };
            overrides['X'] = {
                name: 'Target-Space String Embedding Coordinate',
                type: 'variable',
                unit: 'm',
                description: 'Worldsheet scalar fields X^μ(τ, σ) embedding the string into D-dimensional target spacetime.'
            };
            overrides['X^\\mu'] = overrides['X'];
            overrides['B_{\\mu\\nu}'] = {
                name: 'Kalb–Ramond Antisymmetric Tensor Field',
                type: 'variable',
                unit: 'dimensionless',
                description: 'Antisymmetric two-form gauge field B_{μν} in target spacetime coupling topologically to the string worldsheet.'
            };
            if (/R\^\{\(2\)\}\s*\\Phi/.test(latex)) {
                overrides['\\Phi'] = {
                    name: 'Dilaton Scalar Field',
                    type: 'variable',
                    unit: 'dimensionless',
                    description: 'Target-space scalar dilaton field Φ coupling to worldsheet scalar curvature R^{(2)} and setting the string coupling g_s = e^{⟨Φ⟩}.'
                };
            }
        } else if (/B_\{?\\mu\\nu\}?/.test(latex)) {
            overrides['B_{\\mu\\nu}'] = {
                name: 'U(1) Weak Hypercharge Field Strength Tensor',
                type: 'variable',
                unit: 'T (or GeV²)',
                description: 'Abelian U(1)_Y gauge field strength two-form B_{μν} = ∂_μ B_ν - ∂_ν B_μ in electroweak theory.'
            };
        }

        return overrides;
    },

    /**
     * Extracts variable disambiguation hints directly from a loaded formula's Explanation prose
     * (`interpretation`, `conceptual_definition`, `description`, `limits_and_boundary`),
     * matching explicit OPS prose-symbol couplings such as "temperature $T$" or "$T$ is the thermodynamic temperature".
     */
    extractProseVariableHints(formula) {
        const hints = {};
        if (!formula || typeof formula !== 'object') return hints;

        const proseBlocks = [
            formula.interpretation,
            formula.conceptual_definition,
            formula.description,
            formula.limits_and_boundary
        ].filter(s => typeof s === 'string' && s.trim().length > 0);

        if (proseBlocks.length === 0) return hints;
        const corpus = proseBlocks.join(' ');

        const normalizeSym = (raw) => {
            if (!raw) return '';
            let s = raw.trim()
                .replace(/^[,.;:\s]+|[,.;:\s]+$/g, '')
                .replace(/\([a-zA-Z0-9\\,\s]+\)$/, '')
                .trim();
            if (/^([a-zA-Z]|\\[a-zA-Z]+)_\{([a-zA-Z0-9\\]+)\}$/.test(s)) {
                s = s.replace(/^([a-zA-Z]|\\[a-zA-Z]+)_\{([a-zA-Z0-9\\]+)\}$/, '$1_$2');
            }
            return s;
        };

        const stopWords = new Set([
            'the', 'and', 'for', 'with', 'from', 'into', 'over', 'under', 'that', 'this', 'these', 'those',
            'where', 'when', 'while', 'here', 'given', 'defined', 'denotes', 'represents', 'equals',
            'equation', 'formula', 'expression', 'relation', 'identity', 'term', 'factor', 'value',
            'quantity', 'variable', 'parameter', 'symbol', 'limit', 'approaches', 'constant', 'unit'
        ]);

        const symPhrases = {};
        const recordPhrase = (rawSym, rawPhrase, isDefinitional = false) => {
            const sym = normalizeSym(rawSym);
            if (!sym || sym.length > 20 || /[=<>]/.test(sym)) return;
            const cleanPhrase = (rawPhrase || '').replace(/\s+/g, ' ').trim();
            if (!cleanPhrase || cleanPhrase.length < 3) return;
            const words = cleanPhrase.toLowerCase().match(/[a-z]{3,}/g) || [];
            const meaningful = words.filter(w => !stopWords.has(w));
            if (meaningful.length === 0) return;
            if (!symPhrases[sym]) symPhrases[sym] = [];
            symPhrases[sym].push({ phrase: cleanPhrase, words: meaningful, isDefinitional });
        };

        // Pattern A: "$T$ is [the] thermodynamic temperature" / "$\nu$ denotes the radiation frequency"
        const defRegex = /(?:\$|\\\()\s*([^\$()\n]{1,22}?)\s*(?:\$|\\\))\s*,?\s*(?:is|denotes|represents|measures|signifies|gives)\s+(?:the\s+|an?\s+)?([a-zA-Z][a-zA-Z0-9\s\-']{2,55}?)(?=[,.;:(\n]|$|\s+(?:in|of|for|at|with|per|where|and|which|that|evaluated|measured|taken|defined|calculated|computed)\b)/gi;
        let m;
        while ((m = defRegex.exec(corpus)) !== null) {
            recordPhrase(m[1], m[2], true);
        }

        // Pattern B: "at temperature $T$" / "radiation frequency $\nu$" / "metric tensor ($g_{\mu\nu}$)"
        const preRegex = /\b([a-zA-Z][a-zA-Z\-']{2,}(?:\s+[a-zA-Z][a-zA-Z\-']{2,}){0,2})\s+\(?\s*(?:\$|\\\()\s*([^\$()\n]{1,22}?)\s*(?:\$|\\\))\s*\)?/g;
        while ((m = preRegex.exec(corpus)) !== null) {
            recordPhrase(m[2], m[1], false);
        }

        const physDict = this.physicsDictionary || {};
        const toTitleCase = (str) => str.replace(/\b([a-z])([a-z']*)\b/gi, (full, c1, rest, offset) => {
            const lower = full.toLowerCase();
            if (offset > 0 && ['of', 'in', 'on', 'at', 'to', 'for', 'per', 'and', 'or', 'the', 'a', 'an'].includes(lower)) {
                return lower;
            }
            return c1.toUpperCase() + rest;
        });

        for (const [sym, entries] of Object.entries(symPhrases)) {
            const aliasSym = typeof this.normalizeTokenAlias === 'function' ? this.normalizeTokenAlias(sym) : sym;
            const dictEntry = physDict[sym] || (aliasSym ? physDict[aliasSym] : null);
            const allWords = entries.flatMap(e => e.words);

            if (dictEntry) {
                const candidates = [
                    {
                        name: dictEntry.name,
                        type: dictEntry.type || 'variable',
                        unit: dictEntry.unit || 'dimensionless',
                        description: dictEntry.desc || dictEntry.description || ''
                    },
                    ...(Array.isArray(dictEntry.alternatives) ? dictEntry.alternatives.map(alt => ({
                        name: alt.name,
                        type: alt.type || dictEntry.type || 'variable',
                        unit: alt.unit || dictEntry.unit || 'dimensionless',
                        description: alt.desc || alt.description || ''
                    })) : [])
                ];

                let bestCand = null;
                let bestScore = 0;
                for (const cand of candidates) {
                    const nameLower = (cand.name || '').toLowerCase();
                    const descLower = (cand.description || '').toLowerCase();
                    let score = 0;
                    for (const w of allWords) {
                        const stem = w.length >= 5 ? w.slice(0, -1) : w;
                        if (nameLower.includes(w) || (stem.length >= 4 && nameLower.includes(stem))) {
                            score += 4;
                        } else if (descLower.includes(w)) {
                            score += 1;
                        }
                    }
                    if (score > bestScore) {
                        bestScore = score;
                        bestCand = cand;
                    }
                }

                // Require at least one direct keyword hit on a candidate name (score >= 4)
                if (bestCand && bestScore >= 4) {
                    const hintObj = {
                        name: bestCand.name,
                        type: bestCand.type,
                        unit: bestCand.unit,
                        description: bestCand.description,
                        source: 'prose'
                    };
                    hints[sym] = hintObj;
                    if (aliasSym && !hints[aliasSym]) {
                        hints[aliasSym] = hintObj;
                    }
                }
            } else {
                const defEntry = entries.find(e => e.isDefinitional && e.phrase.length <= 42);
                if (defEntry) {
                    const hintObj = {
                        name: toTitleCase(defEntry.phrase),
                        type: 'variable',
                        unit: 'dimensionless',
                        description: `Defined in the formula explanation as the ${defEntry.phrase.toLowerCase()}.`,
                        source: 'prose'
                    };
                    hints[sym] = hintObj;
                    if (aliasSym && !hints[aliasSym]) {
                        hints[aliasSym] = hintObj;
                    }
                }
            }
        }

        return hints;
    },

    isSingleSymbol(latex) {
        const cleaned = latex.trim().replace(/^\\\[/, '').replace(/\\\]$/, '').replace(/^\$\$/, '').replace(/\$\$/, '').replace(/^\$/, '').replace(/\$/, '').trim();
        if (/^(?:\\hat\{\s*\\(?:mathbf|boldsymbol|vec)\{\s*(?:[a-zA-Z]|\\[a-zA-Z]+)\s*\}\s*\}|\\(?:mathbf|boldsymbol|vec)\{\s*\\hat\{\s*(?:[a-zA-Z]|\\[a-zA-Z]+)\s*\}\s*\})$/.test(cleaned)) {
            return true;
        }
        const innerMatch = cleaned.match(/^\\(mathbf|vec|hat|bar|dot|ddot|tilde|boldsymbol)\{([a-zA-Z\\]+)\}$/);
        if (innerMatch) {
            return innerMatch[2].length <= 10;
        }
        const simpleCleaned = cleaned.replace(/\\(mathbf|vec|hat|bar|dot|ddot|tilde|boldsymbol|mathrm|mathsf)/g, '').replace(/[\{\}]/g, '');
        return simpleCleaned.length <= 4 && !/[=+\-*\/<>|]/.test(simpleCleaned);
    },

    resolveSymbolInfo(symbol, type = null) {
        const normUnitVec = typeof this.normalizeTokenAlias === 'function' ? this.normalizeTokenAlias(symbol) : '';
        const isSpatialUnitVec = normUnitVec.startsWith('\\hat{\\mathbf{') || normUnitVec.startsWith('\\hat{\\boldsymbol{');
        let cleanSymbol = isSpatialUnitVec
            ? normUnitVec
            : symbol.trim().replace(/^\\(mathbf|vec|hat|bar|dot|ddot|tilde|boldsymbol)\{([a-zA-Z\\]+)\}$/, '$2').replace(/[\{\}]/g, '');
        const effectiveDomain = this.activeDomain || (this.currentLatex ? this.detectDomainFromLatex(this.currentLatex) : null) || 'classical_mechanics';

        if (type === 'modifier' && this.modifierGlossary && this.modifierGlossary[symbol]) {
            const g = this.modifierGlossary[symbol];
            return {
                name: g.name,
                type: 'modifier',
                description: g.desc,
                unit: 'dimensionless',
                featuredEquations: []
            };
        }
        
        // 0. Check active fallback binder overrides
        if (this.activeBinder && this.activeBinder.variableOverrides) {
            const override = this.activeBinder.variableOverrides[symbol] || this.activeBinder.variableOverrides[cleanSymbol];
            if (override) {
                return {
                    name: override.name,
                    type: override.type || 'variable',
                    description: override.desc || override.description,
                    unit: override.unit || 'dimensionless',
                    featuredEquations: []
                };
            }
        }

        // 1. Check integration boundary overrides
        if (type === 'integration_boundary') {
            if (symbol === 'C') {
                return {
                    name: 'Integration Curve / Path Contour',
                    type: 'operator',
                    description: 'The closed or open boundary path over which the line integral is evaluated.',
                    unit: 'dimensionless'
                };
            } else if (symbol === 'S') {
                return {
                    name: 'Integration Surface',
                    type: 'operator',
                    description: 'The two-dimensional surface over which the surface integral is evaluated.',
                    unit: 'dimensionless'
                };
            } else if (symbol === 'V') {
                return {
                    name: 'Integration Volume',
                    type: 'operator',
                    description: 'The three-dimensional volume region over which the volume integral is evaluated.',
                    unit: 'dimensionless'
                };
            }
        }

        // 1.5 Check dynamic AST overrides (e.g. Euler's e^{...}, Ricci R in GR, SU(3) T^a, plus bare function head a(t) -> a)
        const dynOverrides = this.currentLatex ? this.getDynamicOverrides(this.currentLatex) : {};
        const bareFnHead = symbol.replace(/\s*\([^()]+\)$/, '').trim().replace(/_\{([a-zA-Z0-9\\]+)\}$/, '_$1');
        const dynHit = dynOverrides[symbol] || dynOverrides[cleanSymbol] || dynOverrides[bareFnHead];
        if (dynHit) {
            return {
                name: dynHit.name,
                type: dynHit.type || 'variable',
                description: dynHit.description || dynHit.desc || 'Contextual physical quantity.',
                unit: dynHit.unit || 'dimensionless',
                featuredEquations: []
            };
        }

        // 2. Check unambiguous fundamental constants first (avoid single-letter collisions like R, F, g, e, k, N)
        const ambiguousConstants = new Set(['R', 'F', 'g', 'e', 'k', 'N']);
        const constants = (typeof window !== 'undefined' && window.PHYSICS_CONSTANTS) || {};
        const constantEquations = {
            'c': [{ name: "Mass-Energy Equivalence", latex: "E = mc^2" }, { name: "Speed of Light Relation", latex: "c = \\frac{1}{\\sqrt{\\epsilon_0 \\mu_0}}" }],
            'hbar': [{ name: "Schrödinger Equation", latex: "i \\hbar \\frac{\\partial}{\\partial t}\\Psi = \\hat{H}\\Psi" }, { name: "Heisenberg Uncertainty Principle", latex: "\\Delta x \\Delta p \\ge \\frac{\\hbar}{2}" }],
            'G': [{ name: "Universal Gravitation", latex: "F = G \\frac{m_1 m_2}{r^2}" }, { name: "Einstein Field Equations", latex: "G_{\\mu\\nu} = \\frac{8\\pi G}{c^4} T_{\\mu\\nu}" }],
            'k_B': [{ name: "Boltzmann Entropy Formula", latex: "S = k_B \\ln \\Omega" }, { name: "Ideal Gas Law", latex: "P V = N k_B T" }],
            'epsilon_0': [{ name: "Gauss's Law", latex: "\\nabla \\cdot \\mathbf{E} = \\frac{\\rho}{\\epsilon_0}" }, { name: "Speed of Light Relation", latex: "c = \\frac{1}{\\sqrt{\\epsilon_0 \\mu_0}}" }],
            'mu_0': [{ name: "Ampere's Law", latex: "\\nabla \\times \\mathbf{B} = \\mu_0 \\mathbf{J} + \\mu_0 \\epsilon_0 \\frac{\\partial \\mathbf{E}}{\\partial t}" }, { name: "Speed of Light Relation", latex: "c = \\frac{1}{\\sqrt{\\epsilon_0 \\mu_0}}" }]
        };

        const allowAmbiguousConstant = (sym) => {
            if (!ambiguousConstants.has(sym)) return true;
            if (sym === 'R') return effectiveDomain === 'thermodynamics';
            if (sym === 'e') return effectiveDomain === 'electromagnetism' || effectiveDomain === 'quantum_mechanics';
            return false;
        };

        for (const [key, details] of Object.entries(constants)) {
            if ((details.symbol === symbol || details.symbol === cleanSymbol) && allowAmbiguousConstant(details.symbol)) {
                return {
                    name: details.name,
                    type: 'constant',
                    description: details.description || details.desc || 'Fundamental physical constant.',
                    value: details.value,
                    unit: details.unit,
                    featuredEquations: constantEquations[key] || []
                };
            }
        }
        
        // 3. Check variable dictionary with context override
        const varDict = this.variableDictionary || {};
        const dictEntry = varDict[cleanSymbol] || varDict[symbol];
        if (dictEntry) {
            let activeCtx = null;
            if (effectiveDomain && dictEntry.contexts && dictEntry.contexts[effectiveDomain]) {
                activeCtx = dictEntry.contexts[effectiveDomain];
            } else if (dictEntry.contexts) {
                const firstCtxKey = Object.keys(dictEntry.contexts)[0];
                activeCtx = dictEntry.contexts[firstCtxKey];
            }
            
            return {
                name: activeCtx ? activeCtx.name : dictEntry.name,
                type: 'variable',
                description: activeCtx ? activeCtx.description : dictEntry.description,
                unit: activeCtx ? (activeCtx.unit || dictEntry.defaultUnit) : dictEntry.defaultUnit,
                featuredEquations: dictEntry.featuredEquations || []
            };
        }

        // 4. Check legacy physicsDictionary with active domain override support
        const physDict = this.physicsDictionary || {};
        const legacyEntry = physDict[cleanSymbol] || physDict[symbol];
        if (legacyEntry) {
            let activeLegacy = legacyEntry;
            let match = null;
            if (legacyEntry.alternatives) {
                match = legacyEntry.alternatives.find(alt => alt.domain === effectiveDomain);
            }
            if (match) {
                activeLegacy = {
                    name: match.name,
                    type: match.type || legacyEntry.type,
                    unit: match.unit || legacyEntry.unit,
                    desc: match.desc || legacyEntry.desc
                };
            } else if (legacyEntry.domain === effectiveDomain) {
                activeLegacy = legacyEntry;
            }
            
            return {
                name: activeLegacy.name,
                type: activeLegacy.type || 'variable',
                description: activeLegacy.desc || activeLegacy.description || 'Physics variable.',
                unit: activeLegacy.unit || 'dimensionless',
                featuredEquations: []
            };
        }

        // 4.5. Compositional Base + Subscript Grammar & Time-Derivative Unwrapping
        const dotMatch = symbol.trim().match(/^\\(dot|ddot)\{([a-zA-Z\\]+)\}(?:_(?:\{([^{}]+)\}|([a-zA-Z0-9\\]+)))?$/);
        if (dotMatch) {
            const isSecond = dotMatch[1] === 'ddot';
            const baseSym = dotMatch[2] + (dotMatch[3] || dotMatch[4] ? `_${dotMatch[3] || dotMatch[4]}` : '');
            const baseInfo = this.resolveSymbolInfo(baseSym);
            const bLabel = (baseInfo && baseInfo.name) ? baseInfo.name.replace(/\s*\(\$[^$]+\$\)$/, '') : baseSym;
            return {
                name: `${isSecond ? 'Second' : 'First'} Time Derivative of ${bLabel}`,
                type: 'variable',
                description: `Instantaneous ${isSecond ? 'second' : 'first'} derivative of ${bLabel.toLowerCase()} with respect to time.`,
                unit: 'varies',
                featuredEquations: []
            };
        }
        const compSym = (normUnitVec && !isSpatialUnitVec) ? normUnitVec : symbol;
        const compInfo = this.resolveCompositionalVariable(symbol, effectiveDomain, this.currentLatex || '')
            || (compSym !== symbol ? this.resolveCompositionalVariable(compSym, effectiveDomain, this.currentLatex || '') : null);
        if (compInfo) {
            return {
                name: compInfo.name,
                type: compInfo.type || 'variable',
                description: compInfo.description,
                unit: compInfo.unit || 'dimensionless',
                featuredEquations: []
            };
        }
        
        // 5. Fallback
        const cleanName = symbol.replace(/^\\/, '');
        const formattedName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
        return {
            name: formattedName + ' Variable',
            type: 'variable',
            description: 'This symbol represents a variable or quantity within the current physical equation.',
            unit: 'dimensionless',
            featuredEquations: []
        };
    },

    /**
     * Normalizes style macros and single-token braces on a math variable token for deduplication & alias matching
     * (e.g., `\mathbf{v}_0` -> `v_0`, `\hat{P}_n` -> `P_n`, `H_{\text{eff}}` -> `H_{eff}`, `k_{B}` -> `k_B`).
     */
    normalizeTokenAlias(sym) {
        if (!sym || typeof sym !== 'string') return '';
        let s = sym.trim()
            .replace(/^\\\(|\\\)$|^\\\[|\\\]$|^\$\$|\$\$$|^\$|\$$/g, '')
            .replace(/\\(?:varepsilon)(?![a-zA-Z])/g, '\\epsilon')
            .replace(/\\(?:vartheta)(?![a-zA-Z])/g, '\\theta')
            .replace(/\\(?:varphi)(?![a-zA-Z])/g, '\\phi')
            .replace(/\\(?:varrho)(?![a-zA-Z])/g, '\\rho');
        // Preserve bold spatial unit vectors (\hat{\mathbf{r}}, \mathbf{\hat{r}}, \hat{\boldsymbol{\theta}}) distinct from scalar r, n, \theta
        const unitVecMatch = s.match(/^(?:\\hat\{\s*\\(?:mathbf|boldsymbol|vec)\{\s*([rnxzyk]|\\theta|\\phi)\s*\}\s*\}|\\(?:mathbf|boldsymbol|vec)\{\s*\\hat\{\s*([rnxzyk]|\\theta|\\phi)\s*\}\s*\})$/);
        if (unitVecMatch) {
            const uInner = unitVecMatch[1] || unitVecMatch[2];
            return uInner.startsWith('\\') ? `\\hat{\\boldsymbol{${uInner}}}` : `\\hat{\\mathbf{${uInner}}}`;
        }
        let prev = '';
        while (prev !== s) {
            prev = s;
            s = s.replace(/\\(?:mathbf|mathsf|mathrm|text|textbf|textit|textrm|boldsymbol|vec|hat|underline|overline)\{([^{}]*)\}/g, '$1');
        }
        s = s.replace(/\\(?:mathbf|mathsf|mathrm|text|boldsymbol|vec|hat|underline|overline)\s*(\\[a-zA-Z]+|[a-zA-Z0-9])/g, '$1');
        s = s.replace(/_\{([a-zA-Z0-9]|\\[a-zA-Z]+)\}$/, '_$1');
        s = s.replace(/\s+/g, '');
        if (/^\\Gamma\^/.test(s)) return '\\Gamma^\\lambda_{\\mu\\nu}';
        if (/^(?:\\eta|G|R|g|T|F)([_^])\{(?:\\(?:alpha|beta|gamma|delta|mu|nu|rho|sigma|lambda|kappa|tau)){2}\}$/.test(s)) {
            return s.replace(/([_^])\{[^}]+\}$/, '$1{\\mu\\nu}');
        }
        return s;
    },

    /**
     * Resolves subscripted physical variables (`v_0`, `E_k`, `H_0`, `r_i`, `F_{ext}`, `V_{ud}`, `\delta_{ij}`, `\rho_A`, etc.)
     * using a 2-tier architecture:
     *   Tier 1: Domain-guarded canonical compound physics symbols (preventing collisions like Bloch E_{\mathbf{k}} vs kinetic E_k, cosmic H_0 vs quantum \hat{H}_0).
     *   Tier 2: Productive (Base Symbol in Effective Domain) + (Subscript Role) composition.
     */
    resolveCompositionalVariable(symbol, effectiveDomain = 'classical_mechanics', latex = '') {
        if (!symbol || typeof symbol !== 'string') return null;
        const m = symbol.trim().match(/^(\\[a-zA-Z]+|[a-zA-Z])_(?:\{([^{}]+)\}|([a-zA-Z0-9\\]+))$/);
        if (!m) return null;

        const base = m[1];
        const rawSub = (m[2] || m[3] || '').trim();
        if (!rawSub) return null;
        const sub = rawSub.replace(/^\\(?:mathrm|mathsf|text)\{([^{}]+)\}$/, '$1').trim();
        const normKey = `${base}_${sub}`;

        // --- TIER 1: Domain-Guarded Canonical Compound Symbols ---
        if (normKey === 'H_0') {
            if (effectiveDomain === 'astrophysics' || effectiveDomain === 'relativity' || /\b(?:Mpc|z)\b|\\Omega_|d_L|\ba\(t\)/.test(latex)) {
                return { name: 'Hubble Constant', type: 'constant', unit: 's⁻¹', description: 'Present-epoch cosmic expansion rate H₀ measuring recession velocity per unit proper distance.' };
            }
            if (effectiveDomain === 'electromagnetism' && /\\mathbf\{[BM]\}|\\mu_0|\\chi/.test(latex)) {
                return { name: 'Applied Reference Auxiliary Magnetic Field', type: 'variable', unit: 'A/m', description: 'Peak amplitude or uniform background auxiliary magnetic field strength H₀.' };
            }
            return { name: 'Unperturbed Hamiltonian', type: 'operator', unit: 'J', description: ' solvable baseline or free-system Hamiltonian H₀ prior to adding interaction perturbations.' };
        }

        if (normKey === 'E_k' || normKey === '\\epsilon_k') {
            if (/(?:E|\\epsilon|\\varepsilon)_\{\s*\\(?:mathbf|boldsymbol|vec)\{k\}\s*\}/.test(latex) || effectiveDomain === 'condensed_matter') {
                return { name: 'Electronic Band Dispersion Energy', type: 'variable', unit: 'J', description: 'Quasiparticle or Bloch band energy eigenvalue indexed by crystal wavevector k.' };
            }
            if (effectiveDomain === 'quantum_mechanics' && /\\sum_\{?k/.test(latex)) {
                return { name: 'Mode Energy Eigenvalue ($k$-th State)', type: 'variable', unit: 'J', description: 'Discrete single-particle or field-mode energy eigenvalue indexed by state k.' };
            }
            return { name: 'Kinetic Energy', type: 'variable', unit: 'J', description: 'Translational or mechanical energy possessed by a body due to its motion.' };
        }

        if (base === 'V' && /^(?:ud|us|ub|cd|cs|cb|td|ts|tb)$/.test(sub)) {
            return {
                name: `CKM Quark-Mixing Matrix Element ($V_{${sub}}$)`,
                type: 'constant',
                unit: 'dimensionless',
                description: `Cabibbo-Kobayashi-Maskawa weak charged-current flavour-mixing amplitude coupling ${sub[0]}-type and ${sub[1]}-type quarks.`
            };
        }

        if (base === '\\delta' && /^(?:ij|ji|jk|kj|kl|ik|mn|nm|ab|ba|rs|sr|12)$/.test(sub)) {
            return {
                name: 'Kronecker Delta',
                type: 'operator',
                unit: 'dimensionless',
                description: `Discrete identity tensor δ_{${sub}} equal to 1 when indices coincide and 0 otherwise.`
            };
        }

        if ((base === '\\epsilon' || base === '\\varepsilon') && /^(?:ijk|jik|kij|abc|bcd|123)$/.test(sub)) {
            return {
                name: 'Levi-Civita Antisymmetric Symbol',
                type: 'operator',
                unit: 'dimensionless',
                description: `Totally antisymmetric permutation tensor ε_{${sub}} (+1 for even permutations, -1 for odd, 0 for repeated indices).`
            };
        }

        if (base === 'e' && /^(?:i|j|k|1|2|3|x|y|z|r|\\theta|\\phi|n|t|\+|\\pm)$/.test(sub) && !/valence/.test(latex)) {
            return {
                name: `Basis Unit Vector ($\\hat{e}_{${sub}}$)`,
                type: 'variable',
                unit: 'dimensionless',
                description: `Unit directional basis vector along the ${sub}-coordinate axis.`
            };
        }

        if (base === 'q' && /^(?:i|j|k|l|m|n|1|2|3|\alpha|\beta)$/.test(sub)) {
            if (effectiveDomain === 'electromagnetism' || /\\varepsilon_0|\\epsilon_0|4\\pi/.test(latex)) {
                return { name: `Point Electric Charge ($q_{${sub}}$)`, type: 'variable', unit: 'C', description: `Electric charge carried by particle or source ${sub}.` };
            }
            return { name: `Generalized Coordinate ($q_{${sub}}$)`, type: 'variable', unit: 'varies', description: `Configuration-space generalized coordinate indexing degree of freedom ${sub}.` };
        }

        if (base === 'Q' && /^(?:i|j|k|m|n|1|2)$/.test(sub)) {
            if (/\\dot\{q\}|\\delta\s*q|\\partial\s*q|\\mathcal\{R\}/.test(latex)) {
                return { name: `Generalized Force ($Q_{${sub}}$)`, type: 'variable', unit: 'varies', description: `Non-conservative or applied generalized force conjugate to coordinate q_{${sub}}.` };
            }
            if (effectiveDomain === 'thermodynamics') {
                return { name: `Heat Transfer ($Q_{${sub}}$)`, type: 'variable', unit: 'J', description: `Thermal energy exchanged with reservoir or stage ${sub}.` };
            }
            return { name: `Electric Charge ($Q_{${sub}}$)`, type: 'variable', unit: 'C', description: `Electric charge associated with conductor or component ${sub}.` };
        }

        if (base === 'R' && sub === 'I' && (/\\(?:mathbf|vec)\{R\}_I|\br_i\b|\\mathbf\{r\}_i/.test(latex))) {
            return {
                name: 'Nuclear Position Vector ($\\mathbf{R}_{I}$)',
                type: 'variable',
                unit: 'm',
                description: 'Spatial position vector of the I-th atomic nucleus or lattice ion core.'
            };
        }

        const CANONICAL_COMPOUNDS = {
            'k_B': { name: 'Boltzmann Constant', type: 'constant', unit: 'J/K', description: 'Fundamental constant (1.380649 × 10⁻²³ J/K) linking microscopic thermal energy to temperature.' },
            '\\epsilon_0': { name: 'Vacuum Electric Permittivity', type: 'constant', unit: 'F/m', description: 'Fundamental electromagnetic constant characterizing free-space electric flux capacity.' },
            '\\mu_0': { name: 'Vacuum Magnetic Permeability', type: 'constant', unit: 'H/m', description: 'Fundamental electromagnetic constant governing magnetic field generation in vacuum.' },
            '\\mu_B': { name: 'Bohr Magneton', type: 'constant', unit: 'J/T', description: 'Natural quantum unit of electron orbital and spin magnetic dipole moment μ_B = eℏ/(2m_e).' },
            '\\mu_N': { name: 'Nuclear Magneton', type: 'constant', unit: 'J/T', description: 'Natural scale for nucleon and nuclear magnetic moments μ_N = eℏ/(2m_p).' },
            'N_A': { name: 'Avogadro Constant', type: 'constant', unit: 'mol⁻¹', description: 'Exact number of constituent particles (6.02214076 × 10²³) per mole of substance.' },
            'E_F': { name: 'Fermi Energy', type: 'variable', unit: 'J', description: 'Highest occupied single-particle quantum state energy of a degenerate fermion system at T = 0.' },
            '\\epsilon_F': { name: 'Fermi Energy', type: 'variable', unit: 'J', description: 'Chemical potential of a degenerate Fermi gas at absolute zero.' },
            'k_F': { name: 'Fermi Wavevector', type: 'variable', unit: 'rad/m', description: 'Radius of the Fermi sphere in reciprocal momentum space separating occupied and unoccupied states.' },
            'v_F': { name: 'Fermi Velocity', type: 'variable', unit: 'm/s', description: 'Group velocity v_F = ℏk_F/m* of quasiparticles at the Fermi surface.' },
            'p_F': { name: 'Fermi Momentum', type: 'variable', unit: 'kg·m/s', description: 'Maximum momentum magnitude p_F = ℏk_F of fermions in a zero-temperature Fermi sea.' },
            'T_F': { name: 'Fermi Temperature', type: 'variable', unit: 'K', description: 'Characteristic degeneracy temperature scale T_F = E_F / k_B.' },
            'T_c': { name: 'Critical Transition Temperature', type: 'variable', unit: 'K', description: 'Phase-transition threshold temperature (e.g., superconducting, Curie, or Bose-Einstein condensation temperature).' },
            'B_c': { name: 'Critical Magnetic Field', type: 'variable', unit: 'T', description: 'Threshold magnetic flux density destroying superconductivity or triggering quantum effects.' },
            'J_c': { name: 'Critical Current Density', type: 'variable', unit: 'A/m²', description: 'Maximum dissipationless supercurrent density sustainable before phase slip or resistive transition.' },
            '\\rho_c': { name: 'Critical Cosmological Density', type: 'variable', unit: 'kg/m³', description: 'Threshold cosmic mass-energy density ρ_c = 3H²/(8πG) yielding a spatially flat universe.' },
            '\\Omega_m': { name: 'Matter Density Parameter', type: 'variable', unit: 'dimensionless', description: 'Cosmological ratio ρ_m / ρ_c of total baryonic and dark matter density to critical density.' },
            '\\Omega_r': { name: 'Radiation Density Parameter', type: 'variable', unit: 'dimensionless', description: 'Cosmological ratio ρ_r / ρ_c of relativistic photon and neutrino density to critical density.' },
            '\\Omega_b': { name: 'Baryon Density Parameter', type: 'variable', unit: 'dimensionless', description: 'Cosmological fraction ρ_b / ρ_c of ordinary baryonic matter relative to critical density.' },
            '\\Omega_k': { name: 'Spatial Curvature Density Parameter', type: 'variable', unit: 'dimensionless', description: 'Effective FLRW curvature parameter Ω_k = -kc²/(a²H²).' },
            '\\Omega_\\Lambda': { name: 'Dark Energy Density Parameter', type: 'variable', unit: 'dimensionless', description: 'Cosmological fraction ρ_Λ / ρ_c contributed by vacuum dark energy / cosmological constant.' },
            '\\Omega_0': { name: 'Total Cosmological Density Parameter', type: 'variable', unit: 'dimensionless', description: 'Present-day ratio ρ_tot / ρ_c determining overall cosmic spatial geometry.' },
            'c_s': { name: 'Speed of Sound', type: 'variable', unit: 'm/s', description: 'Acoustic wave propagation speed c_s = √(∂P/∂ρ)_S in a compressible medium.' },
            'c_p': { name: 'Isobaric Specific Heat Capacity', type: 'variable', unit: 'J/(kg·K)', description: 'Heat energy required per unit mass to raise temperature by 1 K at constant pressure.' },
            'c_v': { name: 'Isochoric Specific Heat Capacity', type: 'variable', unit: 'J/(kg·K)', description: 'Heat energy required per unit mass to raise temperature by 1 K at constant volume.' },
            'C_P': { name: 'Heat Capacity at Constant Pressure', type: 'variable', unit: 'J/K', description: 'Thermal derivative (∂H/∂T)_P measuring heat capacity under isobaric conditions.' },
            'C_V': { name: 'Heat Capacity at Constant Volume', type: 'variable', unit: 'J/K', description: 'Thermal derivative (∂U/∂T)_V measuring heat capacity under isochoric conditions.' },
            'C_p': { name: 'Heat Capacity at Constant Pressure', type: 'variable', unit: 'J/K', description: 'Heat capacity measured at constant pressure.' },
            'C_v': { name: 'Heat Capacity at Constant Volume', type: 'variable', unit: 'J/K', description: 'Heat capacity measured at constant volume.' },
            '\\omega_p': { name: 'Plasma Frequency', type: 'variable', unit: 'rad/s', description: 'Natural collective electrostatic oscillation frequency ω_p = √(n_e e² / m_e ε₀) of free charge carriers.' },
            '\\omega_c': { name: 'Cyclotron or Cutoff Angular Frequency', type: 'variable', unit: 'rad/s', description: 'Magnetic gyration frequency ω_c = |q|B/m or characteristic spectral cutoff frequency.' },
            '\\omega_0': { name: 'Natural Resonant Angular Frequency', type: 'variable', unit: 'rad/s', description: 'Undamped fundamental angular oscillation frequency of a resonator or transition.' },
            '\\lambda_D': { name: 'Debye Screening Length', type: 'variable', unit: 'm', description: 'Characteristic electrostatic charge-screening scale in a plasma or electrolyte.' },
            '\\lambda_C': { name: 'Compton Wavelength', type: 'constant', unit: 'm', description: 'Quantum relativistic length scale λ_C = h/(mc) of a massive particle.' },
            '\\lambda_L': { name: 'London Penetration Depth', type: 'variable', unit: 'm', description: 'Exponential decay length of an external magnetic field inside a superconductor.' },
            'v_d': { name: 'Drift Velocity', type: 'variable', unit: 'm/s', description: 'Net average Guiding-Center or charge-carrier drift velocity in an external field.' },
            'v_g': { name: 'Group Velocity', type: 'variable', unit: 'm/s', description: 'Wave-packet envelope velocity v_g = ∂ω/∂k governing energy and information transport.' },
            'v_p': { name: 'Phase Velocity', type: 'variable', unit: 'm/s', description: 'Propagation speed v_p = ω/k of individual constant-phase wavefronts.' },
            '\\epsilon_r': { name: 'Relative Permittivity (Dielectric Constant)', type: 'variable', unit: 'dimensionless', description: 'Ratio ε / ε₀ of material electric permittivity to vacuum permittivity.' },
            '\\mu_r': { name: 'Relative Magnetic Permeability', type: 'variable', unit: 'dimensionless', description: 'Ratio μ / μ₀ of material magnetic permeability to vacuum permeability.' },
            'M_\\odot': { name: 'Solar Mass', type: 'constant', unit: 'kg', description: 'Standard astronomical mass unit M_☉ ≈ 1.98847 × 10³⁰ kg equal to the mass of the Sun.' },
            'L_\\odot': { name: 'Solar Luminosity', type: 'constant', unit: 'W', description: 'Standard bolometric luminosity unit L_☉ ≈ 3.828 × 10²⁶ W emitted by the Sun.' },
            'R_\\odot': { name: 'Solar Radius', type: 'constant', unit: 'm', description: 'Nominal photospheric radius of the Sun R_☉ ≈ 6.957 × 10⁸ m.' },
            'M_W': { name: 'W Boson Mass', type: 'constant', unit: 'GeV/c²', description: 'Rest mass M_W ≈ 80.377 GeV/c² of the charged electroweak gauge boson.' },
            'M_Z': { name: 'Z Boson Mass', type: 'constant', unit: 'GeV/c²', description: 'Rest mass M_Z ≈ 91.1876 GeV/c² of the neutral electroweak gauge boson.' },
            'M_H': { name: 'Higgs Boson Mass', type: 'constant', unit: 'GeV/c²', description: 'Rest mass M_H ≈ 125.25 GeV/c² of the Standard Model scalar Higgs boson.' },
            'G_F': { name: 'Fermi Coupling Constant', type: 'constant', unit: 'GeV⁻²', description: 'Low-energy effective four-fermion weak interaction constant G_F/(ℏc)³ ≈ 1.166 × 10⁻⁵ GeV⁻².' },
            'G_N': { name: 'Newtonian Gravitational Constant', type: 'constant', unit: 'm³/(kg·s²)', description: 'Universal gravitational coupling constant G_N ≈ 6.6743 × 10⁻¹¹ m³/(kg·s²).' },
            '\\alpha_s': { name: 'Strong Coupling Constant', type: 'variable', unit: 'dimensionless', description: 'Running QCD gauge coupling parameter α_s(Q²) = g_s²/(4π) governing quark-gluon interactions.' },
            '\\alpha_w': { name: 'Weak Coupling Constant', type: 'variable', unit: 'dimensionless', description: 'Dimensionless SU(2)_L electroweak gauge coupling α_w = g²/(4π).' },
            '\\alpha_W': { name: 'Weak Coupling Constant', type: 'variable', unit: 'dimensionless', description: 'Dimensionless SU(2)_L electroweak gauge coupling α_W = g²/(4π).' },
            '\\theta_W': { name: 'Weak Mixing (Weinberg) Angle', type: 'constant', unit: 'rad', description: 'Electroweak rotation angle relating neutral SU(2)_L and U(1)_Y gauge bosons to the photon and Z⁰.' },
            '\\ell_P': { name: 'Planck Length', type: 'constant', unit: 'm', description: 'Quantum-gravitational length scale ℓ_P = √(ℏG/c³) ≈ 1.616 × 10⁻³⁵ m.' },
            'l_P': { name: 'Planck Length', type: 'constant', unit: 'm', description: 'Quantum-gravitational length scale l_P = √(ℏG/c³) ≈ 1.616 × 10⁻³⁵ m.' },
            'm_P': { name: 'Planck Mass', type: 'constant', unit: 'kg', description: 'Quantum-gravitational mass scale m_P = √(ℏc/G) ≈ 2.176 × 10⁻⁸ kg.' },
            'M_P': { name: 'Planck Mass', type: 'constant', unit: 'kg', description: 'Quantum-gravitational mass scale M_P = √(ℏc/G) (or reduced Planck mass √(ℏc/8πG)).' },
            't_P': { name: 'Planck Time', type: 'constant', unit: 's', description: 'Quantum-gravitational time scale t_P = √(ℏG/c⁵) ≈ 5.391 × 10⁻⁴⁴ s.' },
            'T_P': { name: 'Planck Temperature', type: 'constant', unit: 'K', description: 'Quantum-gravitational temperature scale T_P = √(ℏc⁵/G)/k_B ≈ 1.417 × 10³² K.' },
            'r_e': { name: 'Classical Electron Radius', type: 'constant', unit: 'm', description: 'Electrostatic self-energy length scale r_e = e²/(4πε₀ m_e c²) ≈ 2.818 × 10⁻¹⁵ m.' },
            'a_0': { name: 'Bohr Radius', type: 'constant', unit: 'm', description: 'Characteristic atomic ground-state orbital radius a₀ = 4πε₀ℏ²/(m_e e²) ≈ 5.292 × 10⁻¹¹ m.' },
            'r_s': { name: 'Schwarzschild Radius', type: 'variable', unit: 'm', description: 'Gravitational event-horizon radius r_s = 2GM/c² (or sound-horizon / Wigner-Seitz scale in medium).' },
            'n_B': { name: 'Baryon Number Density', type: 'variable', unit: 'm⁻³ or dimensionless', description: 'Net cosmological baryon number density n_B, or Bose-Einstein thermal occupation factor.' },
            'n_e': { name: 'Electron Number Density', type: 'variable', unit: 'm⁻³', description: 'Local concentration of free or conduction electrons per unit volume.' },
            'n_i': { name: 'Ion or Mode Number Density', type: 'variable', unit: 'm⁻³ or dimensionless', description: 'Ion species number density or occupation number of quantum state i.' },
            'J_f': { name: 'Free Current Density', type: 'variable', unit: 'A/m²', description: 'Macroscopic conduction current density carried by unbound mobile charges.' },
            '\\rho_f': { name: 'Free Charge Density', type: 'variable', unit: 'C/m³', description: 'Volume density of unbound electric charge excluding polarization bound charge.' },
            '\\rho_b': { name: 'Bound Charge Density', type: 'variable', unit: 'C/m³ or kg/m³', description: 'Polarization bound charge density -∇·P, or cosmological baryon mass density.' },
            'D_\\mu': { name: 'Gauge Covariant Derivative', type: 'operator', unit: 'm⁻¹', description: 'Gauge-covariant spacetime derivative operator preserving local gauge invariance.' },
            'D_u': { name: 'Directional Derivative Operator', type: 'operator', unit: 'operator', description: 'Rate of change of a scalar or tensor field along direction vector u.' },
            'R_{CM}': { name: 'Center-of-Mass Position Vector', type: 'variable', unit: 'm', description: 'Mass-weighted mean position vector R_CM = (∑ m_i r_i) / M of a multi-body system.' },
            'V_{CM}': { name: 'Center-of-Mass Velocity', type: 'variable', unit: 'm/s', description: 'Translational velocity vector of the system center of mass.' },
            '\\sigma_T': { name: 'Thomson Scattering Cross-Section', type: 'constant', unit: 'm²', description: 'Classical low-energy photon-electron elastic scattering cross-section σ_T = (8π/3) r_e² ≈ 6.652 × 10⁻²⁹ m².' },
            'L_{Edd}': { name: 'Eddington Luminosity', type: 'variable', unit: 'W', description: 'Hydrostatic radiative luminosity limit L_Edd = 4πGMm_p c / σ_T balancing outward radiation pressure against gravity.' },
            'M_{BH}': { name: 'Black Hole Mass', type: 'variable', unit: 'kg', description: 'Gravitational mass M_BH of the black hole.' },
            'S_{BH}': { name: 'Bekenstein-Hawking Black Hole Entropy', type: 'variable', unit: 'J/K', description: 'Thermodynamic black hole horizon entropy S_BH = k_B A c³ / (4Gℏ).' },
            'M_{Ch}': { name: 'Chandrasekhar Mass Limit', type: 'constant', unit: 'kg', description: 'Maximum stable mass M_Ch ≈ 1.44 M_☉ of a relativistic electron-degenerate white dwarf.' },
            '\\chi_m': { name: 'Magnetic Susceptibility', type: 'variable', unit: 'dimensionless', description: 'Dimensionless proportionality factor χ_m = M/H = μ_r - 1 characterizing magnetization response.' },
            '\\chi_e': { name: 'Electric Susceptibility', type: 'variable', unit: 'dimensionless', description: 'Dimensionless proportionality factor χ_e = P/(ε₀E) = ε_r - 1 characterizing dielectric polarization response.' },
            '\\Phi_m': /-\s*\\nabla\s*\\Phi_m/.test(latex || '')
                ? { name: 'Magnetic Scalar Potential', type: 'variable', unit: 'A', description: 'Magnetostatic scalar potential Φ_m satisfying H = -∇Φ_m in current-free regions.' }
                : { name: 'Magnetic Flux', type: 'variable', unit: 'Wb', description: 'Total magnetic flux Φ_m = ∫ B · dA passing through a surface.' },
            'D_{KL}': { name: 'Kullback–Leibler Divergence', type: 'variable', unit: 'nats (or bits)', description: 'Relative entropy D_KL(P ∥ Q) measuring information lost when distribution Q approximates P.' },
            'D_{LS}': { name: 'Lens-to-Source Angular Distance', type: 'variable', unit: 'm (or Mpc)', description: 'Angular-diameter distance separating foreground gravitational lens and background source.' },
            'D_{ls}': { name: 'Lens-to-Source Angular Distance', type: 'variable', unit: 'm (or Mpc)', description: 'Angular-diameter distance separating foreground gravitational lens and background source.' },
            'F_{HK}': { name: 'Hohenberg–Kohn Universal Functional', type: 'variable', unit: 'J', description: 'Universal kinetic-plus-interaction electron density functional F_HK[n] in DFT.' },
            '\\rho_{vac}': { name: 'Vacuum Energy Density', type: 'variable', unit: 'J/m³ or kg/m³', description: 'Lorentz-invariant zero-point energy or mass density of the quantum vacuum.' },
            'P_{vac}': { name: 'Vacuum Pressure', type: 'variable', unit: 'Pa', description: 'Negative isotropic vacuum equation-of-state pressure P_vac = -ρ_vac c².' },
            'S_{EH}': { name: 'Einstein–Hilbert Action', type: 'variable', unit: 'J·s', description: 'Covariant gravitational action functional generating Einstein\'s field equations.' },
            '\\mathcal{L}_{YM}': { name: 'Yang–Mills Lagrangian Density', type: 'variable', unit: 'J/m³', description: 'Non-Abelian gauge-field Lagrangian density -(1/4) F^a_μν F^{aμν}.' },
            'E_{xc}': { name: 'Exchange–Correlation Energy', type: 'variable', unit: 'J (or eV)', description: 'Kohn–Sham DFT functional capturing quantum exchange and many-body correlation energy.' },
            'V_{xc}': { name: 'Exchange–Correlation Potential', type: 'variable', unit: 'V (or J)', description: 'Functional derivative δE_xc[n]/δn(r) entering the single-particle Kohn–Sham equations.' },
        };
        if (CANONICAL_COMPOUNDS[normKey]) return CANONICAL_COMPOUNDS[normKey];
        if (CANONICAL_COMPOUNDS[symbol]) return CANONICAL_COMPOUNDS[symbol];

        // --- TIER 2: Productive (Base Symbol in Effective Domain) + (Subscript Role) Grammar ---
        const physDict = this.physicsDictionary || {};
        const constants = (typeof window !== 'undefined' && window.PHYSICS_CONSTANTS) || {};

        let baseInfo = null;
        if (physDict[base]) {
            const dEntry = physDict[base];
            let matchedAlt = null;
            if (Array.isArray(dEntry.alternatives)) {
                matchedAlt = dEntry.alternatives.find(alt => alt.domain === effectiveDomain);
            }
            const chosen = matchedAlt || dEntry;
            const orParts = String(chosen.name || base).split(/\s*(?:\/|\bor\b)\s*/).map(p => p.trim()).filter(Boolean);
            const cleanHeadName = (orParts.length > 1 && !orParts[0].includes(' ') && orParts[1].includes(' '))
                ? orParts[1]
                : (orParts[0] || base);
            baseInfo = {
                name: cleanHeadName,
                type: chosen.type || dEntry.type || 'variable',
                unit: chosen.unit || dEntry.unit || 'dimensionless',
            };
            if (baseInfo.type === 'modifier') baseInfo.type = 'variable';
        } else {
            for (const details of Object.values(constants)) {
                if (details.symbol === base) {
                    baseInfo = { name: details.name, type: 'variable', unit: details.unit || 'dimensionless' };
                    break;
                }
            }
        }

        if (!baseInfo) return null;
        const bName = baseInfo.name;
        const bUnit = baseInfo.unit;

        // Special domain-aware overrides for _0
        if (sub === '0') {
            if (base === 'E') {
                if (effectiveDomain === 'electromagnetism' || effectiveDomain === 'optics') {
                    return { name: 'Electric Field Amplitude', type: 'variable', unit: 'V/m', description: 'Peak electric field vector amplitude E₀ of a wave or uniform background field.' };
                }
                if (effectiveDomain === 'relativity') {
                    return { name: 'Rest Energy', type: 'variable', unit: 'J', description: 'Invariant rest-mass energy E₀ = mc² measured in the particle rest frame.' };
                }
                return { name: 'Ground-State or Reference Energy', type: 'variable', unit: 'J', description: 'Lowest-lying unperturbed quantum ground-state energy or reference energy E₀.' };
            }
            if (base === 'B' && (effectiveDomain === 'electromagnetism' || effectiveDomain === 'optics' || effectiveDomain === 'fluid_dynamics' || effectiveDomain === 'astrophysics')) {
                return { name: 'Magnetic Field Amplitude', type: 'variable', unit: 'T', description: 'Peak wave magnetic flux density or uniform background magnetic field B₀.' };
            }
            if (base === 'p' && (effectiveDomain === 'fluid_dynamics' || effectiveDomain === 'thermodynamics')) {
                return { name: 'Reference Stagnation Pressure', type: 'variable', unit: 'Pa', description: 'Ambient reference or total isentropic stagnation pressure p₀.' };
            }
            return {
                name: `Initial or Reference ${bName}`,
                type: 'variable',
                unit: bUnit,
                description: `Baseline, equilibrium, or initial value (t = 0) of ${bName.toLowerCase()}.`
            };
        }

        // Word / Glossary Modifiers (ext, int, net, eff, tot, total, max, min, obs, emit, ret, adv, crit, eq, rel, CM, enc, rad, ad, cl, etc.)
        const WORD_PREFIX_MAP = {
            'ext': 'External', 'int': 'Internal', 'net': 'Net', 'eff': 'Effective',
            'tot': 'Total', 'total': 'Total', 'max': 'Maximum', 'min': 'Minimum',
            'init': 'Initial', 'initial': 'Initial', 'fin': 'Final', 'final': 'Final',
            'in': 'Incident', 'out': 'Outgoing', 'sys': 'System', 'surr': 'Surroundings',
            'avg': 'Average', 'rms': 'RMS', 'obs': 'Observed', 'emit': 'Emitted',
            'ret': 'Retarded', 'adv': 'Advanced', 'crit': 'Critical', 'eq': 'Equilibrium',
            'rel': 'Relative', 'CM': 'Center-of-Mass', 'cm': 'Center-of-Mass', 'enc': 'Enclosed',
            'rad': 'Radiative', 'ad': 'Adiabatic', 'cl': 'Classical', 'kin': 'Kinetic',
            'pot': 'Potential', 'th': 'Thermal', 'mag': 'Magnetic', 'grav': 'Gravitational',
            'esc': 'Escape', 'orb': 'Orbital', 'res': 'Resonant', 'sph': 'Sphaleron',
            'f': 'Final', 'c': 'Critical'
        };
        const CONTEXT_SPLIT_MODS = new Set(['rec', 'rel', 'eq', 'sph', 'in', 'out', 'LS', 'rev', 'red', 'cf', 'sym', 'BC', 'AC', 'Li', 'Rj']);
        if (!CONTEXT_SPLIT_MODS.has(sub) && (WORD_PREFIX_MAP[sub] || WORD_PREFIX_MAP[sub.toLowerCase()])) {
            const prefix = WORD_PREFIX_MAP[sub] || WORD_PREFIX_MAP[sub.toLowerCase()];
            return {
                name: `${prefix} ${bName}`,
                type: baseInfo.type === 'operator' ? 'operator' : 'variable',
                unit: bUnit,
                description: `${prefix} contribution or evaluated value of ${bName.toLowerCase()}.`
            };
        }
        const glossHit = !CONTEXT_SPLIT_MODS.has(sub) && this.modifierGlossary && (this.modifierGlossary[sub] || this.modifierGlossary[sub.toLowerCase()]);
        if (glossHit && /^[A-Za-z]{2,}$/.test(sub)) {
            const cleanGName = glossHit.name.replace(/\s+(?:Label|Sector|Component|Term|Quantity|Bound|Threshold|State|Frame)$/i, '').trim();
            return {
                name: `${cleanGName} ${bName}`,
                type: baseInfo.type === 'operator' ? 'operator' : 'variable',
                unit: bUnit,
                description: `${bName} qualified by ${glossHit.name.toLowerCase()}: ${glossHit.desc}`
            };
        }

        // Pairwise / Two-Index Tensor or Matrix Elements (ij, ji, jk, mn, nm, ab, 12, 21, fi)
        if (/^(?:ij|ji|jk|kj|kl|ik|mn|nm|ab|ba|rs|12|21|fi|if)$/.test(sub)) {
            if (base === 'F') {
                return { name: `Pairwise Interaction Force ($F_{${sub}}$)`, type: 'variable', unit: 'N', description: `Force vector exerted between interacting bodies or components (${sub}).` };
            }
            if (base === 'r' || base === 'd') {
                return { name: `Pairwise Separation Distance ($${base}_{${sub}}$)`, type: 'variable', unit: 'm', description: `Relative spatial vector or distance separating particles (${sub}).` };
            }
            return {
                name: `${bName} Tensor Element ($${base}_{${sub}}$)`,
                type: baseInfo.type === 'operator' ? 'operator' : 'variable',
                unit: bUnit,
                description: `Indexed component (${sub}) of ${bName.toLowerCase()}.`
            };
        }

        // Spatial Coordinate Components (x, y, z, r, \theta, \phi, xx, yy, zz, xy, xz, yz, \parallel, \perp)
        if (/^(?:x|y|z|r|\\theta|\\phi|xx|yy|zz|xy|xz|yz|\\parallel|\\perp)$/.test(sub)) {
            return {
                name: `${bName} ($${sub}$-Component)`,
                type: baseInfo.type === 'operator' ? 'operator' : 'variable',
                unit: bUnit,
                description: `Projection or tensor component of ${bName.toLowerCase()} along the ${sub}-direction.`
            };
        }

        // Subsystem / Bipartite Quantum-Thermodynamic Labels (A, B, AB, C)
        if (/^(?:A|B|AB|BC|C)$/.test(sub) && (base === '\\rho' || base === 'S' || base === 'H' || base === '\\mathcal{H}')) {
            if (base === '\\rho') {
                return { name: `Reduced Density Matrix ($\\rho_{${sub}}$)`, type: 'operator', unit: 'dimensionless', description: `Marginal quantum state operator obtained by partial trace onto subsystem ${sub}.` };
            }
            if (base === 'S') {
                return { name: `Subsystem Entanglement Entropy ($S_{${sub}}$)`, type: 'variable', unit: 'J/K or dimensionless', description: `Von Neumann or thermodynamic entropy associated with subsystem ${sub}.` };
            }
        }

        // Discrete Enumeration Indices (i, j, k, l, m, n, s)
        if (/^(?:i|j|k|l|m|n|s)$/.test(sub)) {
            return {
                name: `${bName} ($${sub}$-th Component)`,
                type: baseInfo.type === 'operator' ? 'operator' : 'variable',
                unit: bUnit,
                description: `Indexed ${bName.toLowerCase()} corresponding to particle, mode, or coordinate index ${sub}.`
            };
        }

        // Numeric State / Stage / Body Labels (1, 2, 3, 4, ...)
        if (/^[1-9][0-9]*$/.test(sub)) {
            return {
                name: `${bName} (State ${sub})`,
                type: baseInfo.type === 'operator' ? 'operator' : 'variable',
                unit: bUnit,
                description: `Value of ${bName.toLowerCase()} evaluated for body, port, or stage ${sub}.`
            };
        }

        // General clean alphanumeric / Greek subscript on known base variable
        return {
            name: `${bName} ($${base}_{${sub}}$)`,
            type: baseInfo.type === 'operator' ? 'operator' : 'variable',
            unit: bUnit,
            description: `Contextual ${bName.toLowerCase()} qualified by subscript ${sub}.`,
            isGenericCompoundEcho: true
        };
    },

    detectDomainFromLatex(latex) {
        if (!latex) return null;
        latex = latex.replace(/\\par\b/g, ' ')
                     .replace(/\\(?:h|v)?phantom\{[^{}]*\}/g, '')
                     .replace(/\\varepsilon(?![a-zA-Z])/g, '\\epsilon')
                     .replace(/\\vartheta(?![a-zA-Z])/g, '\\theta')
                     .replace(/\\varphi(?![a-zA-Z])/g, '\\phi')
                     .replace(/\\varrho(?![a-zA-Z])/g, '\\rho')
                     .replace(/\\varpi(?![a-zA-Z])/g, '\\pi')
                     .replace(/\\varsigma(?![a-zA-Z])/g, '\\sigma');
        
        // 1. Syntactic / Structural Anchor Detection (Rule-Based overrides)
        if (/(?:G|R|g|T|\\eta)_(?:\{?\s*(?:\\mu|\\nu|\\alpha|\\beta|\\rho|\\sigma)\s*(?:\\mu|\\nu|\\alpha|\\beta|\\rho|\\sigma)\s*\}?)|\\Gamma\^|ds\^2\s*=|\\Lambda\s*g_|\br_s\b/.test(latex)) {
            return 'relativity';
        }
        if (/F_(?:\{?\s*(?:\\mu|\\nu|\\alpha|\\beta)\s*(?:\\mu|\\nu|\\alpha|\\beta)\s*\}?)|F\^(?:\{?\s*(?:\\mu|\\nu|\\alpha|\\beta)\s*(?:\\mu|\\nu|\\alpha|\\beta)\s*\}?)/.test(latex)) {
            return 'electromagnetism';
        }
        if (/(?:D|\\gamma|W|B)_(?:\{?(?:\\mu|\\nu|\\alpha|\\beta)\}?)|(?:D|\\gamma|W|B)\^(?:\{?(?:\\mu|\\nu|\\alpha|\\beta)\}?)|\\bar\{\\psi\}/.test(latex)) {
            return 'quantum_mechanics';
        }
        if (/\\frac\{D\\mathbf\{u\}\}\{Dt\}|\\nabla\^2\s*\\mathbf\{u\}|\bRe\b/.test(latex)) {
            return 'fluid_dynamics';
        }
        
        // Vector calculus / Stokes' / Curl / Circulation: \oint_C, \iint_S, \nabla \times
        if (/\\(oint|iint|iiint|int)_\{?[CSV]\}?/.test(latex) || /\\nabla\s*\\times/.test(latex)) {
            if (/(?:\\mathbf\{E\}|\\mathbf\{B\}|\\mathbf\{J\}|\\epsilon_0|\\mu_0|q|e|\\Phi)/.test(latex)) {
                return 'electromagnetism';
            }
            return 'classical_mechanics';
        }

        // Poisson brackets: \{ A, B \} or \{ \rho, H \}
        if (/\\\{\s*[a-zA-Z0-9\\]+(?:_[a-zA-Z0-9]+|\{[^\}]+\})*\s*,\s*[a-zA-Z0-9\\]+(?:_[a-zA-Z0-9]+|\{[^\}]+\})*\s*\\\}/.test(latex)) {
            return 'classical_mechanics';
        }
        
        // Bra-ket notation: \langle ... \rangle or \mid
        if (/\\langle|\\rangle|\\mid/.test(latex)) {
            return 'quantum_mechanics';
        }
        
        // Mathematical Logic & Philosophy of Physics notation
        if (/\\(forall|exists|nexists|vdash|dashv|models|vDash|Vdash|nVdash|nvdash|iff|implies|impliedby|subset|subseteq|supset|supseteq|cap|cup|in|notin|ni|setminus|emptyset|varnothing)\b/.test(latex)) {
            return 'philosophy_of_physics';
        }

        // Thermodynamic differentials: dU, dS, dV, dH, dG, dQ
        if (/\b(dU|dS|dV|dH|dG|dQ|dW)\b/.test(latex)) {
            return 'thermodynamics';
        }
        
        const hasSymbol = (sym) => {
            if (sym.startsWith('\\')) {
                const escaped = sym.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                return new RegExp(escaped + '(?![a-zA-Z])').test(latex);
            }
            return new RegExp('(?<![a-zA-Z\\\\])' + sym + '(?![a-zA-Z])').test(latex);
        };

        const counts = {
            classical_mechanics: 0,
            thermodynamics: 0,
            electromagnetism: 0,
            quantum_mechanics: 0,
            optics: 0,
            philosophy_of_physics: 0
        };
        
        const ANCHORS = {
            philosophy_of_physics: [
                '\\forall', '\\exists', '\\vdash', '\\models', '\\iff', '\\implies', '\\subset', '\\subseteq', '\\cup', '\\cap', '\\equiv'
            ],
            thermodynamics: [
                'T', 'S', 'Q', 'U', 'H', '\\Omega', '\\ln', 'k_B', 'R', 'P', 'V',
                '\\beta', '\\mu', 'N_A'
            ],
            electromagnetism: [
                '\\mathbf{E}', '\\mathbf{B}', '\\mathbf{J}', '\\rho', '\\epsilon_0',
                '\\mu_0', '\\Phi', '\\mathbf{A}', 'q', 'e', 'E_x', 'E_y', 'E_z',
                'B_x', 'B_y', 'B_z', '\\nabla'
            ],
            quantum_mechanics: [
                '\\hbar', '\\Psi', '\\psi', '\\hat{H}', '\\phi', '\\hat{p}', '\\hat{x}',
                '\\mid', '\\rangle', '\\langle', 'i', '\\hat{A}',
                '\\hat{B}', '\\dagger'
            ],
            optics: [
                'n', '\\lambda', 'f', '\\theta', '\\omega', 'k', 'I', 'I_0',
                '\\sin', '\\cos', '\\nu'
            ],
            classical_mechanics: [
                'x', 'v', 'a', 'F', 'm', 'p', 't', '\\tau', 'g', 'r', 'L', 'K'
            ]
        };

        for (const [domain, symbols] of Object.entries(ANCHORS)) {
            symbols.forEach(sym => {
                if (hasSymbol(sym)) {
                    counts[domain] = (counts[domain] || 0) + 1;
                }
            });
        }
        
        if (hasSymbol('T') && hasSymbol('V') && (hasSymbol('L') || hasSymbol('\\mathcal{L}'))) {
            counts.classical_mechanics += 4.0;
        }
        if (hasSymbol('F') && hasSymbol('m') && hasSymbol('a')) {
            counts.classical_mechanics += 4.0;
        }
        if (hasSymbol('P') && hasSymbol('V') && hasSymbol('T')) {
            counts.thermodynamics += 4.0;
        }
        if (hasSymbol('k_B') && hasSymbol('T')) {
            counts.thermodynamics += 3.0;
        }
        if (hasSymbol('\\epsilon_0') || hasSymbol('\\mu_0')) {
            counts.electromagnetism += 4.0;
        }
        if (hasSymbol('\\mathbf{E}') && hasSymbol('\\mathbf{B}')) {
            counts.electromagnetism += 4.0;
        }
        if (hasSymbol('\\hbar') && (hasSymbol('\\psi') || hasSymbol('\\Psi'))) {
            counts.quantum_mechanics += 5.0;
        }
        if (/\\hat\{H\}/.test(latex) && /\\hat\{[pxH]\}/.test(latex)) {
            counts.quantum_mechanics = (counts.quantum_mechanics || 0) + 6.0;
        }
        if (hasSymbol('n') && hasSymbol('\\lambda')) {
            counts.optics += 3.0;
        }

        let bestDomain = null;
        let maxCount = 0;
        for (const [domain, count] of Object.entries(counts)) {
            if (count > maxCount) {
                maxCount = count;
                bestDomain = domain;
            }
        }
        
        return bestDomain || 'classical_mechanics';
    },

    extractAllMathTokens(latex, officialVariables = {}) {
        if (!latex) return [];

        let hasHtmlMacros = true;
        while (hasHtmlMacros) {
            const nextLatex = latex.replace(/\\(class|cssId|style|href)\{[^{}]*\}\{((?:[^{}]|\{[^{}]*\})*)\}/g, '$2');
            if (nextLatex === latex) {
                hasHtmlMacros = false;
            } else {
                latex = nextLatex;
            }
        }
        latex = latex.replace(/\\(class|cssId|style|href)\b/g, ' ').trim();
        if (!latex) return [];

        latex = latex.replace(/\\par\b/g, ' ')
                     .replace(/\\(?:h|v)?phantom\{[^{}]*\}/g, '')
                     .replace(/\\varepsilon(?![a-zA-Z])/g, '\\epsilon')
                     .replace(/\\vartheta(?![a-zA-Z])/g, '\\theta')
                     .replace(/\\varphi(?![a-zA-Z])/g, '\\phi')
                     .replace(/\\varrho(?![a-zA-Z])/g, '\\rho')
                     .replace(/\\varpi(?![a-zA-Z])/g, '\\pi')
                     .replace(/\\varsigma(?![a-zA-Z])/g, '\\sigma');

        const found = [];
        const modifierMap = new Map();
        const seen = new Set();
        const seenNormalizedVars = new Set();
        const consumedSubtokens = new Set();
        const modGlossary = this.modifierGlossary || {};
        const physDict = this.physicsDictionary || {};

        const cleanParentBase = (rawParent) => {
            if (!rawParent) return '';
            let p = rawParent.trim();
            let prev = '';
            while (prev !== p) {
                prev = p;
                p = p.replace(/\\(?:mathbf|mathsf|mathrm|text|textbf|textit|textrm|boldsymbol|vec|hat|bar|tilde|underline|overline)\{([^{}]*)\}/g, '$1');
            }
            p = p.replace(/[\^_](?:\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z0-9+\-\*]+)$/, '');
            if (!p.startsWith('\\')) {
                p = p.replace(/^[\{\(\[\s]+|[\}\)\]\s]+$/g, '');
            }
            return p.trim();
        };

        const addModifier = (symbol, pos = null, rawParent = '') => {
            if (!symbol) return;
            if (symbol !== '+' && symbol !== '-' && consumedSubtokens.has(symbol)) return;
            const parentClean = cleanParentBase(rawParent);
            let existing = modifierMap.get(symbol);
            if (!existing) {
                if (seen.has(symbol)) return;
                seen.add(symbol);
                existing = { symbol, type: 'modifier', positions: [], parents: [] };
                modifierMap.set(symbol, existing);
                found.push(existing);
            }
            if (pos && !existing.positions.includes(pos)) {
                existing.positions.push(pos);
            }
            if (parentClean && !existing.parents.includes(parentClean)) {
                existing.parents.push(parentClean);
            }
        };

        const addToken = (symbol, type, allowDistinctOfficial = false) => {
            if (!symbol) return;
            if (type === 'modifier') {
                addModifier(symbol);
                return;
            }
            if (seen.has(symbol)) return;
            const isVarLike = type !== 'modifier' && type !== 'integration_boundary' && type !== 'differential_operator';
            const normAlias = isVarLike ? this.normalizeTokenAlias(symbol) : '';
            if (!allowDistinctOfficial && isVarLike && normAlias && seenNormalizedVars.has(normAlias)) return;
            seen.add(symbol);
            if (isVarLike && normAlias) {
                seenNormalizedVars.add(normAlias);
            }
            found.push({ symbol, type });
        };

        const pureSyntaxDelimiters = [
            '\\rangle', '\\langle', '\\mid', '|', '(', ')', '[', ']', '{', '}', '+', '-', '=', '/', 
            '\\cdot', '\\times', '\\div', '\\left', '\\right', '\\text', '\\mathrm', '\\mathsf',
            '\\colon', '\\quad', '\\qquad', '\\dots', '\\cdots', '\\ldots', '\\ddots', '\\vdots',
            '\\circ', '\\bullet', '\\class', '\\cssId', '\\style', '\\href', '\\color'
        ];
        pureSyntaxDelimiters.forEach(d => {
            consumedSubtokens.add(d);
            consumedSubtokens.add(d.replace(/^\\/, ''));
        });

        // Priority 1: Match against officialVariables from formula database (boundary-aware so single letters never match inside \Phi, \cdot, \text{...})
        const matchedCompoundTextKeys = [];
        const matchedFunctionReplacements = [];
        if (officialVariables && typeof officialVariables === 'object') {
            let remainingOfficialLatex = latex;
            const stripIndexScripts = (src) => src
                .replace(/\\Gamma\^\{?[^{}\s_]+\}?_\{?[^{}\s]+\}?/g, ' ')
                .replace(/([_^])\{[^{}]*\}/g, ' ')
                .replace(/([_^])(\\[a-zA-Z]+|[a-zA-Z0-9])/g, ' ');
            const makeSingleCharCheckStr = (src) => stripIndexScripts(src)
                .replace(/\\(?:text|textbf|textit|textrm|operatorname)\{(?:[^{}]|\{[^{}]*\})*\}/g, ' ')
                .replace(/\\(?:mathrm|mathsf)\{[a-zA-Z\s\-\.]{2,}\}/g, ' ')
                .replace(/\b(?:True|False|Outcome|Area|Vol|Max|Min|Ret|Adv|GHZ)\b/g, ' ')
                .replace(/\\[a-zA-Z]+/g, ' ');

            const sortedOfficialKeys = Object.keys(officialVariables).sort((a, b) => b.length - a.length);
            sortedOfficialKeys.forEach(key => {
                if (!key || consumedSubtokens.has(key) || consumedSubtokens.has(key.replace(/^\\/, ''))) return;
                let present = false;
                let matchedFnRegex = null;
                let matchedFnArgs = null;

                const fnKeyMatch = key.match(/^(.+?)\s*\(([^()]+)\)$/);
                if (fnKeyMatch && !/^(?:\\(?:sin|cos|tan|cot|sec|csc|sinh|cosh|tanh|ln|log|exp|lim|min|max|sup|inf))$/.test(fnKeyMatch[1].trim())) {
                    const rawHead = fnKeyMatch[1].trim();
                    const rawArgs = fnKeyMatch[2].trim();
                    const escHead = rawHead.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                    const escArgs = rawArgs.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&').replace(/\s+/g, '\\s*');
                    const leftBound = /^[a-zA-Z]/.test(rawHead) ? '(?<![a-zA-Z\\\\])' : '';
                    matchedFnRegex = new RegExp(
                        leftBound + escHead + '(?:\\^(?:\\{[^{}]+\\}|[a-zA-Z0-9\\\\*+\\-]+))?\\s*(?:\\\\left)?\\(\\s*' + escArgs + '\\s*(?:\\\\right)?\\)'
                    );
                    matchedFnArgs = rawArgs;
                    present = matchedFnRegex.test(remainingOfficialLatex);
                }

                if (!present) {
                    if (/^[a-zA-Z]$/.test(key)) {
                        present = makeSingleCharCheckStr(remainingOfficialLatex).includes(key);
                    } else if (/^\\[a-zA-Z]+$/.test(key)) {
                        const escaped = key.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                        const offObjCheck = officialVariables[key];
                        const looksLikeIndexDef = offObjCheck && typeof offObjCheck === 'object' && (offObjCheck.type === 'modifier' || /\bIndex\b/i.test(offObjCheck.name || ''));
                        const targetStr = looksLikeIndexDef ? remainingOfficialLatex : stripIndexScripts(remainingOfficialLatex);
                        present = new RegExp(escaped + '(?![a-zA-Z])').test(targetStr);
                    } else {
                        const escaped = key.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                        present = new RegExp(escaped).test(remainingOfficialLatex);
                    }
                }

                if (present) {
                    const offObj = officialVariables[key];
                    const isPureIndexEntry = /^(?:[a-zA-Z]|\\[a-zA-Z]+)$/.test(key)
                        && offObj
                        && typeof offObj === 'object'
                        && /\b(?:Spacetime|Tensor|Lorentz|Summation|Coordinate)\b.*\bIndex\b/i.test(offObj.name || '')
                        && !new RegExp((key.startsWith('\\') ? key.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '(?![a-zA-Z])' : '\\b' + key + '\\b')).test(stripIndexScripts(remainingOfficialLatex));
                    const type = isPureIndexEntry
                        ? 'modifier'
                        : ((offObj && typeof offObj === 'object' && offObj.type) ? offObj.type : ((typeof offObj === 'string' && /operator/i.test(offObj)) || (key.startsWith('\\hat') && !this.normalizeTokenAlias(key).startsWith('\\hat{\\mathbf{') && !this.normalizeTokenAlias(key).startsWith('\\hat{\\boldsymbol{')) || key.includes('\\partial') || key.includes('\\nabla') ? 'operator' : 'variable'));
                    const normKeyAlias = this.normalizeTokenAlias(key);
                    const hasCoexistingOfficial = Boolean(normKeyAlias && normKeyAlias !== key && officialVariables[normKeyAlias])
                        || Boolean(Object.keys(officialVariables).some(k => k !== key && this.normalizeTokenAlias(k) === key));
                    addToken(key, type, hasCoexistingOfficial);
                    if (matchedFnRegex) {
                        const globalFnRegex = new RegExp(matchedFnRegex.source, 'g');
                        remainingOfficialLatex = remainingOfficialLatex.replace(globalFnRegex, ` (${matchedFnArgs}) `);
                        matchedFunctionReplacements.push({ regex: globalFnRegex, args: matchedFnArgs });
                    } else if (key.length > 1 && /[\^_]/.test(key) && !key.startsWith('\\partial') && !key.startsWith('\\nabla')) {
                        const escComp = key.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                        remainingOfficialLatex = remainingOfficialLatex.replace(new RegExp(escComp, 'g'), ' ');
                        const greekVecMatch = key.match(/^(\\(?:dot|ddot|bar|tilde|hat|vec|mathbf|boldsymbol)\{[A-Za-z\\]+\}|\\[a-zA-Z]+|[A-Za-z])(\^|_)\{?(\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau))\}?$/);
                        if (greekVecMatch && greekVecMatch[1] !== 'e' && !officialVariables[greekVecMatch[1]]) {
                            const gBase = greekVecMatch[1];
                            const escGBase = gBase.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                            const sibRe = new RegExp((/^[A-Za-z]$/.test(gBase) ? '(?<![a-zA-Z\\\\])' : '') + escGBase + '([\\^_])\\{?(\\\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau))\\}?(?![a-zA-Z])', 'g');
                            remainingOfficialLatex = remainingOfficialLatex.replace(sibRe, (mSib, sOp, sG) => {
                                const bareForm = gBase + sOp + sG;
                                const bracedForm = gBase + sOp + '{' + sG + '}';
                                if (officialVariables[mSib] || officialVariables[bareForm] || officialVariables[bracedForm]) {
                                    return mSib;
                                }
                                return ' ';
                            });
                        }
                    }
                    if (/\\(?:text|mathrm|mathsf|textbf|textrm)\{/.test(key)) {
                        matchedCompoundTextKeys.push(key);
                    }
                    // Only block bare subtokens when key is a pure style wrapper on a single symbol (e.g. \mathbf{E}) AND bare E does not appear separately
                    const styleOnlyMatch = key.match(/^\\(?:mathbf|boldsymbol|vec|hat)\{([a-zA-Z]|\\[a-zA-Z]+)\}$/);
                    if (styleOnlyMatch) {
                        const innerSym = styleOnlyMatch[1];
                        const withoutStyled = remainingOfficialLatex.replace(new RegExp(key.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), 'g'), ' ');
                        if (!this.latexContainsSymbol(withoutStyled, innerSym)) {
                            const cleanInner = innerSym.replace(/^\\/, '');
                            consumedSubtokens.add(cleanInner);
                            consumedSubtokens.add(innerSym);
                            consumedSubtokens.add('\\' + cleanInner);
                        }
                    }
                }
            });
        }

        // Pre-scrub standalone prose annotations, nested text subscripts/superscripts vs prose words, integral/limit bounds,
        // summation upper bounds, leading isotope pre-scripts, and indivisible atomic constants before scanning modifiers
        const modScanLatex = latex
            .replace(/(?:\\quad|\\qquad|\s+)*\(\s*\\(?:text|mathrm)\{[^{}]*\}[^()]*\)/g, ' ')
            .replace(/([_^])\{\s*\\(?:text|mathrm|mathsf)\{\s*([A-Za-z0-9]+)\s*\}\s*\}/g, '$1{$2}')
            .replace(/\\(?:text|textbf|textit|textrm|operatorname)\{(?:[^{}]|\{[^{}]*\})*\}/g, ' ')
            .replace(/\\(?:int|oint|iint|iiint|lim)(?:\s*\\limits)?(?:\s*[_^](?:\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z0-9+\-]+)){1,2}/g, ' ')
            .replace(/(\\(?:sum|prod))(?:\s*\\limits)?\s*_\{\s*([a-zA-Z\\]+)\s*=[^}]*\}(?:\s*\^(?:\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z0-9+\-]+))?/g, '$1_{$2}')
            .replace(/(\\(?:sum|prod))(?:\s*\\limits)?(\s*_(?:\{[^{}]*\}|[a-zA-Z\\]+))\s*\^(?:\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z0-9+\-]+)/g, '$1$2')
            .replace(/(?:^|[\s(+\-=<>]|\\to|\\rightarrow)\{\}?(?:[_^](?:\{[^{}]*\}|[0-9A-Za-z]+)){1,2}(?=\s*(?:\\mathrm\{|\\text\{)?[A-Z])/g, ' ')
            .replace(/(?:\\(?:varepsilon|epsilon|mu)_(?:0|\{0\})(?![a-zA-Z])|(?<![\\a-zA-Z])n?k_(?:B(?![a-z])|\{B\})|\bN_(?:A|\{A\})(?![a-zA-Z])|\ba_(?:0|\{0\})(?![a-zA-Z])|\bR_(?:\\infty|\{\\infty\}))/g, ' ');

        // Extract multi-symbol summation/product subscripts (\sum_{i, I}, \sum_{i \neq j}, \sum_{\langle i, j \rangle}) before single-token scan
        const multiSumRegex = /(\\(?:sum|prod))(?:\s*\\limits)?\s*_\{([^{}]+)\}/g;
        let mSum;
        while ((mSum = multiSumRegex.exec(modScanLatex)) !== null) {
            const sumOp = mSum[1];
            const rawSumSub = mSum[2]
                .replace(/\\(?:neq|ne|lt|gt|le|ge|leq|geq|sim|approx|in|notin|langle|rangle|subset)\b/g, ',')
                .replace(/[<>]/g, ',');
            if (rawSumSub.includes(',')) {
                for (const part of rawSumSub.split(',')) {
                    const idxTok = part.replace(/=.*$/, '').trim();
                    if (/^(?:[ijklnmpqrsIJK]|\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|tau|ell))$/.test(idxTok)) {
                        addModifier(idxTok, 'sub', sumOp);
                    }
                }
            }
        }

        // Extract subscripts as modifiers with structural parent provenance (unbraced _ takes exactly one TeX token so k_BT -> _B, E_nt -> _n, C_vT -> _v)
        const subscriptModRegex = /(?:(\\(?:mathbf|boldsymbol|vec|hat|bar|tilde|dot|ddot|mathcal|mathbb)\{[^{}]+\}(?:\^(?:\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z0-9+\-\*]+))?|\\[a-zA-Z]+(?:\^(?:\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z0-9+\-\*]+))?|[a-zA-Z0-9\}\)](?:\^(?:\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z0-9+\-\*]+))?)\s*)?(?:_\{([^\}]+)\}|_(\\[a-zA-Z]+|[a-zA-Z0-9]))/g;
        let subModMatch;
        while ((subModMatch = subscriptModRegex.exec(modScanLatex)) !== null) {
            const rawParent = subModMatch[1] || '';
            let content = subModMatch[2] || subModMatch[3];
            content = content.replace(/\\(text|mathrm|mathsf)\{([^\}]+)\}/g, '$2').trim();
            const greekInSub = content.match(/\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau)(?![a-zA-Z])/g) || [];
            if (greekInSub.length >= 2 && !content.includes('\\to') && !content.includes('\\rightarrow')) {
                greekInSub.forEach(g => addModifier(g, 'sub', rawParent));
            } else if (content.includes(',') && cleanParentBase(rawParent) !== '\\sum' && cleanParentBase(rawParent) !== '\\prod') {
                const compactComma = content.replace(/\s+/g, '');
                if (compactComma === 'q,p' || compactComma === 'p,q') {
                    addModifier(compactComma.replace(',', ''), 'sub', rawParent);
                } else {
                    for (const part of content.split(',')) {
                        const cTok = part.trim();
                        if (/^(?:[VNPTLRijkmnpq]|\\(?:mu|nu|alpha|beta|rho|sigma))$/.test(cTok)) {
                            addModifier(cTok, 'sub', rawParent || ')');
                        }
                    }
                }
            } else if ((/^[a-zA-Z]{2,}$/.test(content) || modGlossary[content] || modGlossary[content.toLowerCase()] || (content === 'I' && cleanParentBase(rawParent) === 'R')) && !consumedSubtokens.has(content)) {
                addModifier(content, 'sub', rawParent);
            }
        }

        // Extract superscripts as modifiers (restricting single letters to genuine postfix ops & contravariant indices so exponents like x^n stay variables)
        const SUPERSCRIPT_WORD_MODIFIERS = new Set([
            'int', 'ext', 'ret', 'adv', 'eff', 'tot', 'total', 'cl', 'eq', 'min', 'max',
            'obs', 'emit', 'rad', 'ad', 'crit', 'rel', 'in', 'out', 'sys', 'surr', 'avg', 'rms', 'CM', 'cm'
        ]);
        const superscriptModRegex = /(?:(\\(?:mathbf|boldsymbol|vec|hat|bar|tilde|dot|ddot|mathcal|mathbb)\{[^{}]+\}(?:_(?:\{[^{}]*\}|[a-zA-Z0-9\\]+))?|\\[a-zA-Z]+(?:_(?:\{[^{}]*\}|[a-zA-Z0-9\\]+))?|[a-zA-Z0-9\}\)](?:_(?:\{[^{}]*\}|[a-zA-Z0-9\\]+))?)\s*)?(?:\^\{([^\}]+)\}|\^([a-zA-Z0-9+\-\*\\/]+|\*|\+|0|\-|\\dagger|\\circ|\\prime|\\top))/g;
        let superModMatch;
        while ((superModMatch = superscriptModRegex.exec(modScanLatex)) !== null) {
            const baseCtx = (superModMatch[1] || '').trim();
            const cleanBase = cleanParentBase(baseCtx);
            if (cleanBase === 'e') continue;
            let content = superModMatch[2] || superModMatch[3];
            content = content.trim().replace(/^\\(?:text|mathrm|mathsf)\{([^{}]+)\}$/, '$1').trim();
            const isPostfixOpOrMarker =
                content === '\'' ||
                content === '\\prime' ||
                /^(T|\\top|\\dagger|\\circ|\*|\\ast|\+|-|0|\(0\)|\(1\)|\(2\))$/.test(content) ||
                SUPERSCRIPT_WORD_MODIFIERS.has(content);
            const isContravariantIndex =
                content === 'i' ||
                content === 'j' ||
                (content === 'k' && !baseCtx.endsWith(')') && cleanBase !== 'M') ||
                (/^(?:a|b|c|d|m|A|B|C)$/.test(content) && (/_/.test(baseCtx) || /^(?:Y|\\psi|\\nu|q|d|u|e|T|\\lambda|\\tau|\\sigma|\\gamma|F|A|g|\\eta|R|\\Gamma)$/.test(cleanBase))) ||
                /^\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau)$/.test(content) ||
                /^(?:ij|ji|jk|kl|ik|mn|nm|ab|abc|ijk)$/.test(content);
            const greekInSup = cleanBase !== 'e' ? (content.match(/\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau)(?![a-zA-Z])/g) || []) : [];
            if (greekInSup.length >= 2) {
                greekInSup.forEach(g => addModifier(g, 'sup', baseCtx));
            } else if (isPostfixOpOrMarker || isContravariantIndex) {
                addModifier(content, 'sup', baseCtx);
            } else if (/\\(dagger|circ|prime|top)\b/.test(content)) {
                const cmdMatch = content.match(/\\(dagger|circ|prime|top)/);
                if (cmdMatch) {
                    addModifier('\\' + cmdMatch[1], 'sup', baseCtx);
                }
            }
        }

        let text = latex.trim();
        for (const fnRep of matchedFunctionReplacements) {
            text = text.replace(fnRep.regex, ` (${fnRep.args}) `);
        }
        for (const tKey of matchedCompoundTextKeys) {
            const esc = tKey.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            text = text.replace(new RegExp(esc, 'g'), ' ');
        }

        const constantSubscriptRegex = /(?:\\(epsilon|mu)_(?:0|\{0\})(?![a-zA-Z])|(?<![\\a-zA-Z])(k)_(?:B(?![a-z])|\{B\})|\b(m)_(?:e|\{e\}|p|\{p\}|n|\{n\})(?![a-zA-Z])|\b(a)_(?:0|\{0\})(?![a-zA-Z])|\b(N)_(?:A|\{A\})(?![a-zA-Z])|\b(R)_(?:\\infty|\{\\infty\})|\b(r)_(?:s|\{s\})(?![a-zA-Z]))/g;
        let constMatch;
        while ((constMatch = constantSubscriptRegex.exec(text)) !== null) {
            const fullMatch = constMatch[0];
            const normalizedSymbol = fullMatch.replace(/_\{([^\}]+)\}/, '_$1');
            addToken(normalizedSymbol, 'variable');
            const escaped = fullMatch.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            const regex = new RegExp(escaped, 'g');
            text = text.replace(regex, ' ');
        }

        // Extract primed fundamental constants (\alpha' Regge slope), worldsheet I_\sigma, and intrinsic d-dimensional Ricci scalars R^{(2)}, R^{(3)}, R^{(4)}
        if (/\\alpha'/.test(text)) {
            addToken("\\alpha'", 'constant');
            text = text.replace(/\\alpha'/g, ' ');
        }
        if (/\bI_\\sigma(?![a-zA-Z])/.test(text) && /\\alpha'|d\^2\s*\\sigma/.test(latex)) {
            addToken('I_\\sigma', 'variable');
            text = text.replace(/\bI_\\sigma(?![a-zA-Z])/g, ' ');
        }
        const dimRicciMatches = [...text.matchAll(/\bR\^\{\(([234])\)\}/g)];
        for (const drm of dimRicciMatches) {
            addToken(drm[0], 'variable');
            addModifier('(' + drm[1] + ')', 'sup', 'R');
            text = text.replace(new RegExp(drm[0].replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), 'g'), ' ');
        }
        const worldsheetTensorMatches = [...text.matchAll(/(?:\\epsilon|\\varepsilon)\^\{ab\}|\bh(?:\^|_)\{ab\}|\bB_\{\\mu\\nu\}/g)];
        for (const wtm of worldsheetTensorMatches) {
            const rawWt = wtm[0].replace(/^\\varepsilon/, '\\epsilon');
            if (rawWt.includes('{ab}')) {
                addModifier('ab', rawWt.includes('^') ? 'sup' : 'sub', rawWt.startsWith('\\') ? '\\epsilon' : 'h');
            } else {
                addModifier('\\mu', 'sub', 'B');
                addModifier('\\nu', 'sub', 'B');
            }
            addToken(rawWt, rawWt.startsWith('\\epsilon') ? 'constant' : 'variable');
            text = text.replace(new RegExp(wtm[0].replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), 'g'), ' ');
        }

        // Extract canonical relativistic & field-theory indexed tensors BEFORE generic subscript stripping
        const tensorRegex = /\\Gamma\^\{?\\[a-zA-Z]+\}?_\{[^}]+\}|\\gamma\^\{?\\(?:mu|nu|alpha|beta)\}?\b|(?:\\eta|\b(?:G|R|g|T|F))(_|\^)\{\s*\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau)\s*\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau)\s*\}/g;
        const tensorMatches = [...text.matchAll(tensorRegex)];
        for (const tMatch of tensorMatches) {
            const rawTensor = tMatch[0];
            const tensorHead = rawTensor.startsWith('\\Gamma') ? '\\Gamma' : (rawTensor.startsWith('\\gamma') ? '\\gamma' : (rawTensor.startsWith('\\eta') ? '\\eta' : rawTensor[0]));
            const supPart = rawTensor.match(/\^(\{[^{}]+\}|\\[a-zA-Z]+)/);
            if (supPart) {
                (supPart[1].match(/\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau)/g) || []).forEach(g => addModifier(g, 'sup', tensorHead));
            }
            const subPart = rawTensor.match(/_(\{[^{}]+\}|\\[a-zA-Z]+)/);
            if (subPart) {
                (subPart[1].match(/\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau)/g) || []).forEach(g => addModifier(g, 'sub', tensorHead));
            }
            let canonicalTensor = rawTensor.replace(/\s+/g, '');
            if (canonicalTensor.startsWith('\\Gamma^')) {
                canonicalTensor = '\\Gamma^\\lambda_{\\mu\\nu}';
            } else if (canonicalTensor.startsWith('\\gamma^')) {
                canonicalTensor = '\\gamma^\\mu';
            } else {
                canonicalTensor = canonicalTensor
                    .replace(/([_^])\{\\(?:alpha|beta|gamma|delta|mu|nu|rho|sigma|lambda|kappa|tau)\\(?:alpha|beta|gamma|delta|mu|nu|rho|sigma|lambda|kappa|tau)\}/, '$1{\\mu\\nu}');
            }
            addToken(canonicalTensor, canonicalTensor === '\\gamma^\\mu' ? 'operator' : 'variable');
            const escaped = rawTensor.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            text = text.replace(new RegExp(escaped, 'g'), ' ');
        }

        // Handle paired single-letter uppercase integral endpoints (e.g. \int_A^B \mathbf{E}\cdot d\mathbf{l}) so B is not misread as Magnetic Field
        const pairedEndpointIntRegex = /\\(int|oint|iint|iiint)(?:\s*\\limits)?\s*_\{?([A-Z])\}?\s*\^\{?([A-Z])\}?(?![a-zA-Z])/g;
        let pairedMatch;
        while ((pairedMatch = pairedEndpointIntRegex.exec(text)) !== null) {
            addToken(pairedMatch[2], 'integration_boundary');
            addToken(pairedMatch[3], 'integration_boundary');
        }
        text = text.replace(pairedEndpointIntRegex, '\\$1 ');

        const integralBoundaryRegex = /\\(int|oint|iint|iiint)_\{?([a-zA-Z0-9]+)\}?/g;
        let boundaryMatch;
        while ((boundaryMatch = integralBoundaryRegex.exec(text)) !== null) {
            const boundaryVar = boundaryMatch[2];
            if (boundaryVar && /^[a-zA-Z]$/.test(boundaryVar)) {
                addToken(boundaryVar, 'integration_boundary');
            }
        }

        text = text.replace(/\\begin\{[a-zA-Z]+\}/g, ' ').replace(/\\end\{[a-zA-Z]+\}/g, ' ');

        // Strip SI micro-prefixed units (e.g. 2.2 \mu\text{s}, 20 \mu\text{as}, \mu\mathrm{m}) before \text stripping
        text = text.replace(/\\mu\s*\\(?:text|mathrm|mathsf)\{\s*(?:s|ms|as|m|g|A|V|W|F|H|T|J|N|Pa|Hz|mol|K|eV|bar|Jy)\b[^}]*\}/g, ' ');

        // Strip nuclear isotope mass-number tokens (e.g. ^4He, ^7Li, ^{209}Bi, ^{210}Po, ^{206}Pb, {}^{56}\text{Fe}) before style unwrapping
        text = text.replace(/(?:\{\})?\^(?:\{[0-9]+\}|[0-9])\s*(?:\\mathrm\{|\\text\{)?[A-Z][a-z]?(?:\})?(?![a-zA-Z])/g, ' ');

        // Strip annotated reaction arrows \xrightarrow{...} and \xleftarrow{...}
        text = text.replace(/\\x(?:right|left)arrow(?:\[[^\]]*\])?\{(?:[^{}]|\{[^{}]*\})*\}/g, ' ');

        // Extract operator words inside \operatorname{...} / \mathrm{...} / \mathsf{...} / \text{...} before stripping
        if (/\\(?:operatorname|mathrm|mathsf|text)\{\s*Tr\s*\}/.test(text)) {
            addToken('\\Tr', 'operator');
        }
        const namedFnMap = {
            'Im': '\\Im', 'det': '\\det', 'diag': '\\operatorname{diag}',
            'erf': '\\operatorname{erf}', 'erfc': '\\operatorname{erfc}',
            'sgn': '\\operatorname{sgn}', 'sinc': '\\operatorname{sinc}',
            'sech': '\\sech', 'csch': '\\csch', 'coth': '\\coth',
            'arsinh': '\\arsinh', 'arcosh': '\\arcosh', 'artanh': '\\artanh',
            'Var': '\\operatorname{Var}', 'Cov': '\\operatorname{Cov}',
            'Res': '\\operatorname{Res}', 'arg': '\\arg',
            'sup': '\\sup', 'inf': '\\inf', 'max': '\\max', 'min': '\\min',
            'lim': '\\lim', 'ln': '\\ln', 'log': '\\log', 'exp': '\\exp',
            'sin': '\\sin', 'cos': '\\cos', 'tan': '\\tan', 'cot': '\\cot',
            'sec': '\\sec', 'csc': '\\csc', 'sinh': '\\sinh', 'cosh': '\\cosh', 'tanh': '\\tanh'
        };
        for (const mFn of text.matchAll(/\\(operatorname|mathrm|mathsf)\{\s*([A-Za-z]+)\s*\}/g)) {
            const wrapper = mFn[1];
            const fnWord = mFn[2];
            if (fnWord === 'Re') {
                const afterSlice = text.slice(mFn.index + mFn[0].length).trim();
                if (wrapper === 'operatorname' || /^(?:[\[\(\{]|\\left|\\?[a-zA-Z])/.test(afterSlice)) {
                    addToken('\\Re', 'operator');
                } else {
                    addToken('Re', 'variable');
                }
            } else if (namedFnMap[fnWord]) {
                addToken(namedFnMap[fnWord], 'operator');
            }
        }
        text = text.replace(/\\(?:mathrm|mathsf)\{\s*(?:Tr|Re|Im|det|diag|const|erf|erfc|sgn|sinc|sech|csch|arsinh|arcosh|artanh|max|min|sup|inf|lim|log|ln|exp|sin|cos|tan|cot|sec|csc|sinh|cosh|tanh|c\.c\.|h\.c\.)\s*\}/g, ' ');
        text = text.replace(/\\(?:mathrm|mathsf)\{\s*(?:kg|mg|ug|cm|mm|nm|pm|fm|km|Hz|kHz|MHz|GHz|THz|Pa|kPa|MPa|GPa|eV|meV|keV|MeV|GeV|TeV|PeV|sr|yr|kyr|Myr|Gyr|pc|kpc|Mpc|Gpc|au|AU|mol|cd|lm|lx|Wb|Bq|Gy|Sv|kat|rad|deg|dB|bar|atm|cal|erg|dyn|Jy)\s*\}/g, ' ');

        // Extract calligraphic & blackboard-bold symbols (\mathcal{L}, \mathcal{H}, \mathbb{E}, \mathbb{R}) BEFORE style unwrapping
        const specialFontRegex = /\\(?:mathcal|mathbb)\{([a-zA-Z])\}/g;
        const specialMatches = [...text.matchAll(specialFontRegex)];
        for (const sfMatch of specialMatches) {
            const fullMatch = sfMatch[0];
            addToken(fullMatch, fullMatch === '\\mathbb{E}' ? 'operator' : 'variable');
            const escaped = fullMatch.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            text = text.replace(new RegExp(escaped, 'g'), ' ');
        }

        // Extract bold spatial unit vectors (\hat{\mathbf{r}}, \mathbf{\hat{r}}, \hat{\mathbf{n}}, \hat{\boldsymbol{\theta}}) BEFORE style unwrapping
        // so unit direction vectors are never collapsed into scalar radial distance r or integer n
        const unitVecRegex = /(?:\\hat\{\s*\\(?:mathbf|boldsymbol|vec)\{\s*([rnxzyk]|\\theta|\\phi)\s*\}\s*\}|\\(?:mathbf|boldsymbol|vec)\{\s*\\hat\{\s*([rnxzyk]|\\theta|\\phi)\s*\}\s*\})(?!\s*_)/g;
        const unitVecMatches = [...text.matchAll(unitVecRegex)];
        for (const uvMatch of unitVecMatches) {
            const rawUv = uvMatch[0];
            const uvInner = uvMatch[1] || uvMatch[2];
            const canonUv = uvInner.startsWith('\\') ? `\\hat{\\boldsymbol{${uvInner}}}` : `\\hat{\\mathbf{${uvInner}}}`;
            addToken(canonUv, 'variable');
            const escaped = rawUv.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            text = text.replace(new RegExp(escaped, 'g'), ' ');
        }

        // Extract Laplacian \nabla^2 before style/exponent stripping so \nabla^2 is recognized as Laplacian Operator
        if (/\\nabla\s*\^\s*\{?2\}?(?![0-9])/.test(text)) {
            addToken('\\nabla^2', 'operator');
            text = text.replace(/\\nabla\s*\^\s*\{?2\}?(?![0-9])/g, ' ');
        }

        // Extract Quantum Hat Operators (\hat{H}, \hat{p}, \hat{x}, \hat{A}, \hat{L}_k, \hat{\mathbf{S}}, \hat{\rho}_A) before style unwrapping
        const qHatRegex = /\\hat\{\s*(\\(?:mathbf|boldsymbol|vec)\{\s*(?:[a-zA-Z]|\\[a-zA-Z]+)\s*\}|[a-zA-Z]|\\[a-zA-Z]+)\s*\}(?:_(?:\{([^{}]+)\}|([a-zA-Z0-9]|\\[a-zA-Z]+)))?/g;
        const qHatMatches = [...text.matchAll(qHatRegex)];
        for (const qhm of qHatMatches) {
            const rawHat = qhm[0];
            const innerCore = qhm[1].trim();
            const bareInner = innerCore.replace(/^\\(?:mathbf|boldsymbol|vec)\{\s*([^{}]+?)\s*\}$/, '$1').trim();
            if (/^\\(?:mathbf|boldsymbol|vec)\{/.test(innerCore) && /^(?:[rnijkxyz]|\\theta|\\phi|\\rho|e)$/.test(bareInner)) {
                continue;
            }
            if (/^(?:e|i|j|k|n|r)$/.test(bareInner) && !/\\hbar|\||\\psi|\\Psi|\\langle|\[\s*\\hat/.test(latex)) {
                continue;
            }
            const subPart = (qhm[2] || qhm[3] || '').trim().replace(/^\\(?:text|mathrm|mathsf)\{([^{}]+)\}$/, '$1');
            const canonHat = subPart
                ? ((subPart.length === 1 || subPart.startsWith('\\')) ? ('\\hat{' + innerCore + '}_' + subPart) : ('\\hat{' + innerCore + '}_{' + subPart + '}'))
                : ('\\hat{' + innerCore + '}');
            addToken(canonHat, 'operator');
            const escHat = rawHat.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            text = text.replace(new RegExp(escHat, 'g'), ' ');
        }

        // Preserve canonical physics subscript qualifiers written inside \text{...} / \mathrm{...} (e.g. L_{\text{Edd}}, M_{\text{BH}})
        // while leaving arbitrary prose words like S_{\mathrm{future}} or P_{\text{Outcome}} to be stripped below
        const CANONICAL_SUBSCRIPT_TEXT_TAGS = new Set([
            'Edd', 'BH', 'Ch', 'Pl', 'eff', 'ext', 'int', 'net', 'tot', 'total', 'max', 'min',
            'init', 'initial', 'final', 'fin', 'obs', 'emit', 'ret', 'adv', 'rad', 'ad', 'crit',
            'rec', 'rel', 'enc', 'eq', 'CM', 'cm', 'cl', 'sph', 'QCD', 'QED', 'EW', 'GUT', 'SM',
            'CP', 'kin', 'pot', 'th', 'rms', 'avg', 'esc', 'orb', 'rot', 'vib', 'deg', 'free',
            'bound', 'pec', 'fict', 'cf', 'cor', 'QM', 'NR', 'UR', 'recoil', 'hot', 'cold'
        ]);
        const NON_VAR_PROSE_SUB_TAGS = new Set(['True', 'False', 'Outcome', 'if', 'const', 'and', 'or']);
        text = text.replace(/_\{\s*\\(?:text|mathrm|mathsf)\{\s*([A-Za-z0-9]{1,14})\s*\}\s*\}/g, (m, tag) => {
            return NON_VAR_PROSE_SUB_TAGS.has(tag) ? m : `_{${tag}}`;
        });

        // Strip standalone prose \text{...} / \operatorname{...} and 3+-letter \mathrm{...} words before unwrapping style wrappers
        // so English annotations like \text{constant} or \text{if } are never shredded into single-letter physics variables
        text = text.replace(/\\(text|textbf|textit|textrm|operatorname)\{(?:[^{}]|\{[^{}]*\})*\}/g, ' ');
        text = text.replace(/\\(mathrm|mathsf)\{[a-zA-Z\s\-\.]{3,}\}/g, ' ');
        // Collapse any subscripts/superscripts hollowed out by prose stripping (e.g. S_{\mathrm{future}} -> S_{ } -> S)
        text = text.replace(/[_^]\{\s*\}/g, '');

        // Preserve \mathrm{d}/\mathsf{d} and \mathrm{D}/\mathsf{D} inside derivatives/differentials before general style unwrapping
        text = text.replace(/\\(?:mathrm|mathsf)\{d\}/g, 'd');
        text = text.replace(/\\(?:mathrm|mathsf)\{D\}/g, 'D');

        // Unwrap style wrappers (\mathbf{v}_F -> v_F, \vec{r}_0 -> r_0, \hat{a}_k -> a_k) BEFORE subscript extraction
        // Insert a leading space when preceded by a backslash command so \cdot\mathbf{r} never fuses into \cdotr
        // Preserve \dot and \ddot so dotRegex extracts generalized velocities/accelerations cleanly
        let hasStyles = true;
        while (hasStyles) {
            const nextText = text.replace(/\\(mathbf|mathsf|mathrm|text|boldsymbol|mathcal|mathbb|vec|hat|bar|tilde|underline|overline)\{((?:[^{}]|\{[^{}]*\})*)\}/g, (m, _cmd, inner, offset, full) => {
                const prevSlice = full.slice(0, offset);
                const needsSpace = /\\[a-zA-Z]+$/.test(prevSlice);
                return (needsSpace ? ' ' : '') + inner;
            });
            if (nextText === text) {
                hasStyles = false;
            } else {
                text = nextText;
            }
        }
        text = text.replace(/\\(mathbf|mathsf|mathrm|text|boldsymbol|mathcal|mathbb|vec|hat|bar|tilde|underline|overline)\s*(\\[a-zA-Z]+|[a-zA-Z0-9])/g, ' $2');
        // Collapse any remaining empty subscript/superscript braces, strip prose words in superscripts (e.g. H_0^{Local}), and space-separate [ ] / ( ) brackets inside index groups
        text = text.replace(/\^\{[a-zA-Z]{3,}\}/g, ' ');
        text = text.replace(/([_^])\{([^{}]*)\}/g, (m, op, inner) => {
            if (op === '^' && /^\([0-9a-zA-Z+\-]+\)$/.test(inner.trim())) {
                return `^{${inner.trim()}}`;
            }
            const cleaned = inner.replace(/[\[\]\(\)]/g, ' ').replace(/\s+/g, ' ').trim();
            return cleaned ? `${op}{${cleaned}}` : '';
        });

        // Extract spacetime & gauge-covariant derivatives (\partial_\mu, D_\mu, \nabla_\mu)
        const spacetimeDerivRegex = /(?:\\partial|\\nabla|\bD)_(?:\{(\\mu|\\nu|\\alpha|\\beta|\\rho|\\sigma|\\lambda|[0-9])\}|(\\mu|\\nu|\\alpha|\\beta|\\rho|\\sigma|\\lambda))|(?:\\partial|\\nabla|\bD)\^(?:\{(\\mu|\\nu|\\alpha|\\beta|\\rho|\\sigma|\\lambda|[0-9])\}|(\\mu|\\nu|\\alpha|\\beta|\\rho|\\sigma|\\lambda))/g;
        const spaceMatches = [...text.matchAll(spacetimeDerivRegex)];
        for (const spaceMatch of spaceMatches) {
            const fullMatch = spaceMatch[0];
            const derivType = fullMatch.startsWith('\\partial')
                ? 'spacetime_derivative'
                : (fullMatch.startsWith('\\nabla') ? 'covariant_derivative' : 'operator');
            const derivHead = fullMatch.startsWith('\\partial') ? '\\partial' : (fullMatch.startsWith('\\nabla') ? '\\nabla' : 'D');
            const derivPos = fullMatch.includes('^') ? 'sup' : 'sub';
            addToken(fullMatch.startsWith('D') ? 'D_\\mu' : fullMatch.replace(/[\{\}]/g, ''), derivType);
            const idxVar = spaceMatch[1] || spaceMatch[2] || spaceMatch[3] || spaceMatch[4];
            if (idxVar && idxVar.startsWith('\\')) {
                addModifier(idxVar, derivPos, derivHead);
            }
        }
        text = text.replace(spacetimeDerivRegex, ' ');
        const hasCompoundTangentDerivKey = officialVariables && Object.keys(officialVariables).some(k => /\\partial_(?:\{?[ab]\}?)\s*[A-Za-z\\]/.test(k));
        if (!hasCompoundTangentDerivKey && /(?:h|g|\\eta|\\epsilon|\\varepsilon|\\gamma)[_^]\{ab\}|\\partial_a\s*X\^/.test(latex)) {
            const tangentDerivRegex = /\\partial_(?:\{([ab])\}|([ab]))(?![a-zA-Z])/g;
            for (const tdm of text.matchAll(tangentDerivRegex)) {
                const tIdx = tdm[1] || tdm[2];
                addToken('\\partial_' + tIdx, 'spacetime_derivative');
            }
            text = text.replace(tangentDerivRegex, ' ');
        }

        const partialRegex = /\\frac\{\\(?:partial|delta)\^?[0-9]*\s*([a-zA-Z\\]+(?:_(?:\{[^{}]+\}|[a-zA-Z0-9]))?(?:\^(?:\{[^{}]+\}|[a-zA-Z0-9]))?)?\}\{\\(?:partial|delta)\s*([a-zA-Z\\]+)(?:\([^()]+\))?(?:\^[0-9]+)?\}/g;
        const partMatches = [...text.matchAll(partialRegex)];
        for (const partMatch of partMatches) {
            const fullMatch = partMatch[0];
            const numVar = partMatch[1];
            const denVar = partMatch[2];
            addToken(fullMatch, 'operator');
            if (numVar) {
                const cleanNum = numVar.replace(/\^(?:\{[^{}]+\}|[a-zA-Z0-9])$/, '').trim();
                if (/^\\[a-zA-Z]+$|^[a-zA-Z]$/.test(cleanNum)) {
                    addToken(cleanNum, 'variable');
                }
            }
            if (denVar) {
                const cleanDen = denVar.replace(/\^[0-9]+$/, '').trim();
                if (/^\\[a-zA-Z]+$|^[a-zA-Z]$/.test(cleanDen)) {
                    addToken(cleanDen, 'variable');
                }
            }
            const escaped = fullMatch.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            text = text.replace(new RegExp(escaped, 'g'), ' ');
        }

        // Material / convective & covariant curve derivatives: \frac{D u}{D t}, \frac{D^2 \xi^\mu}{d\tau^2}, D^2 \xi^\mu / ds^2, Dv/Dt
        const materialDerivRegex = /\\frac\{D(?:\^(?:\{[0-9]+\}|[0-9]+))?\s*([a-zA-Z\\]+(?:_(?:\{[^{}]+\}|[a-zA-Z0-9]))?(?:\^(?:\{[^{}]+\}|[a-zA-Z0-9\\]+))?)?\}\{(?:D|d)\s*([a-zA-Z\\]+)(?:\^(?:\{[0-9]+\}|[0-9]+))?\}|\bD(?:\^2)?\s*([a-zA-Z\\]+(?:\^(?:\{[^{}]+\}|[a-zA-Z0-9\\]+))?)\s*\/\s*(?:D|d)(t|s|\\tau)(?:\^2)?\b/g;
        const matMatches = [...text.matchAll(materialDerivRegex)];
        for (const matMatch of matMatches) {
            const fullMatch = matMatch[0];
            const numVar = matMatch[1] || matMatch[3];
            const denVar = matMatch[2] || matMatch[4];
            addToken(fullMatch, 'operator');
            if (numVar) {
                const cleanNum = numVar.replace(/\^(?:\{[^{}]+\}|[a-zA-Z0-9\\]+)$/, '').trim();
                if (/^\\[a-zA-Z]+$|^[a-zA-Z]$/.test(cleanNum)) {
                    addToken(cleanNum, 'variable');
                }
            }
            if (denVar && (/^\\[a-zA-Z]+$|^[a-zA-Z]$/.test(denVar.trim()))) {
                addToken(denVar.trim(), 'variable');
            }
            const escaped = fullMatch.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            text = text.replace(new RegExp(escaped, 'g'), ' ');
        }

        const totalDerivRegex = /\\frac\{d(?:\^(?:\{[0-9]+\}|[0-9]+))?\s*([a-zA-Z\\]+(?:_(?:\{[^{}]+\}|[a-zA-Z0-9]))?(?:\^(?:\{[^{}]+\}|[a-zA-Z0-9\\]+))?)?\}\{d\s*([a-zA-Z\\]+(?:_(?:\{[^{}]+\}|[a-zA-Z0-9]))?)(?:\^(?:\{[0-9]+\}|[0-9]+))?\}/g;
        const totMatches = [...text.matchAll(totalDerivRegex)];
        for (const totMatch of totMatches) {
            const fullMatch = totMatch[0];
            const numVar = totMatch[1];
            const denVar = totMatch[2];
            addToken(fullMatch, 'operator');
            if (numVar) {
                const hasGreekSup = /\^\{?\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau)\}?$/.test(numVar.trim());
                const cleanNum = numVar.replace(/\^(?:\{[^{}]+\}|[a-zA-Z0-9\\]+)$/, '').trim();
                const hasOfficialGreekVec = hasGreekSup && officialVariables && Object.keys(officialVariables).some(k => k.startsWith(cleanNum + '^'));
                if (!hasOfficialGreekVec && /^(?:\\[a-zA-Z]+|[a-zA-Z])(?:_(?:\{[^{}]+\}|[a-zA-Z0-9]))?$/.test(cleanNum)) {
                    addToken(cleanNum, 'variable');
                }
            }
            if (denVar) {
                const cleanDen = denVar.trim();
                if (/^(?:\\[a-zA-Z]+|[a-zA-Z])(?:_(?:\{[^{}]+\}|[a-zA-Z0-9]))?$/.test(cleanDen)) {
                    addToken(cleanDen, 'variable');
                }
            }
            const escaped = fullMatch.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            text = text.replace(new RegExp(escaped, 'g'), ' ');
        }

        // Infinitesimal differentials: dx, d^3 r, d^4 x, dx^\mu, dx^i, d\tau, d\Omega, dt', dq_i, d\tau_\nu, d\mu_i
        const differentialRegex = /\bd(?:\^(?:\{[0-9a-zA-Z]+\}|[0-9a-zA-Z])\s*|\s*)((?:\\[a-zA-Z]+|[a-zA-Z])(?![a-zA-Z])(?:_(?:\{[^{}]+\}|[a-zA-Z0-9]))?)(?:\^(?:\{\\[a-zA-Z]+\}|\\[a-zA-Z]+|\{[ijklmabc]\}|[ijklmabc]|[0-9]+)|'+)?/g;
        const diffMatches = [...text.matchAll(differentialRegex)];
        for (const diffMatch of diffMatches) {
            const fullMatch = diffMatch[0];
            const baseVar = diffMatch[1];
            if (/^d(?:et|im|iv|eg|iag)$/.test(fullMatch)) continue;
            addToken('d', 'differential_operator');
            if (baseVar && (/^(?:\\[a-zA-Z]+|[a-zA-Z])(?:_(?:\{[^{}]+\}|[a-zA-Z0-9]))?$/.test(baseVar))) {
                addToken(baseVar, 'variable');
            }
            const escaped = fullMatch.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            text = text.replace(new RegExp(escaped, 'g'), ' ');
        }

        const dotRegex = /\\(dot|ddot)\{([a-zA-Z\\]+)\}|\\(dot|ddot)\s*([a-zA-Z])/g;
        const dotMatches = [...text.matchAll(dotRegex)];
        for (const dotMatch of dotMatches) {
            const fullMatch = dotMatch[0];
            addToken(fullMatch, 'variable');
            const escaped = fullMatch.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            text = text.replace(new RegExp(escaped, 'g'), ' ');
        }

        // Remove officialVariables AFTER derivative & differential extraction so t, \theta, \tau, \omega never hollow out \frac{d\theta}{d\tau} or dt
        if (officialVariables) {
            const sortedOfficialKeys = Object.keys(officialVariables).sort((a, b) => b.length - a.length);
            for (const sym of sortedOfficialKeys) {
                const candidatesToStrip = [sym];
                const normSym = this.normalizeTokenAlias(sym);
                if (normSym && normSym !== sym) candidatesToStrip.push(normSym);
                for (const cand of candidatesToStrip) {
                    const textNoScripts = /^(?:[a-zA-Z]|\\[a-zA-Z]+)$/.test(cand)
                        ? text.replace(/([_^])\{[^{}]*\}/g, ' ').replace(/([_^])(\\[a-zA-Z]+|[a-zA-Z0-9])/g, ' ')
                        : text;
                    if (this.latexContainsSymbol(textNoScripts, cand)) {
                        if (cand === sym) {
                            const isOperator = physDict[sym] && physDict[sym].type === 'operator';
                            addToken(sym, isOperator ? 'operator' : 'variable');
                        }
                        let pattern;
                        const escaped = cand.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                        if (cand.startsWith('\\')) {
                            pattern = escaped + '(?![a-zA-Z])';
                        } else if (/^[a-zA-Z0-9_\{\}\^\dagger]+$/.test(cand)) {
                            pattern = '\\b' + escaped + '\\b';
                        } else {
                            pattern = escaped;
                        }
                        text = text.replace(new RegExp(pattern, 'g'), ' ');
                    }
                }
                const greekVecMatch = sym.match(/^(\\(?:dot|ddot|bar|tilde|hat|vec|mathbf|boldsymbol)\{[A-Za-z\\]+\}|\\[a-zA-Z]+|[A-Za-z])(\^|_)\{?(\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau))\}?$/);
                if (greekVecMatch && greekVecMatch[1] !== 'e' && !officialVariables[greekVecMatch[1]] && !sym.startsWith('\\partial') && !sym.startsWith('\\nabla') && greekVecMatch[1] !== 'D') {
                    const gBase = greekVecMatch[1];
                    const normGBase = this.normalizeTokenAlias(gBase);
                    for (const bCand of new Set([gBase, normGBase].filter(Boolean))) {
                        const escB = bCand.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                        const sibRegex = new RegExp((/^[A-Za-z]$/.test(bCand) ? '(?<![a-zA-Z\\\\_])' : '') + escB + '(\\^|_)\\{?(\\\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau))\\}?(?![a-zA-Z])', 'g');
                        text = text.replace(sibRegex, (mSib, posOp, gSym) => {
                            const bareForm = gBase + posOp + gSym;
                            const bracedForm = gBase + posOp + '{' + gSym + '}';
                            if (officialVariables[mSib] || officialVariables[bareForm] || officialVariables[bracedForm]) {
                                return mSib;
                            }
                            addModifier(gSym, posOp === '^' ? 'sup' : 'sub', bCand);
                            return ' ';
                        });
                    }
                }
            }
        }
        // Unwrap any remaining parenthesized superscript order/dimension markers (e.g. E_n^{(1)} -> E_n) now that officialVariables have matched
        text = text.replace(/\^\{\([0-9a-zA-Z+\-]+\)\}/g, ' ');

        // Strip contravariant Lorentz / gauge / tensor indices (e.g. R^\mu_{\nu\rho\sigma}, R^{\alpha\beta\gamma\delta}, A^a_\mu, f^{abc}, q^i),
        // skipping complex phase exponentials like e^{i\delta} or E_{0y}e^{i\delta}
        text = text.replace(/(\\[a-zA-Z]+|[a-zA-Z0-9])?\s*(?<!\be)\^\{([^{}]+)\}/g, (match, baseBefore, content) => {
            if ((baseBefore === 'e' && /[+\-\s]*i\b/.test(content)) || /^\s*[+\-]?\s*i\s*\\/.test(content)) {
                return match;
            }
            const greekMatches = content.match(/\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau)/g) || [];
            if (greekMatches.length > 0) {
                greekMatches.forEach(g => addModifier(g, 'sup', baseBefore || ''));
                return (baseBefore || '') + ' ';
            }
            if (/^[a-e,\s\\mu\\nu\\alpha\\beta\\rho\\sigma]{2,}$/.test(content.trim())) {
                return (baseBefore || '') + ' ';
            }
            return match;
        });
        text = text.replace(/(\\[a-zA-Z]+|[a-zA-Z0-9])?\s*(?<!\be)\^(\\(?:mu|nu|alpha|beta|rho|sigma|lambda|kappa))(?![a-zA-Z])/g, (match, baseBefore, g) => {
            addModifier(g, 'sup', baseBefore || '');
            return (baseBefore || '') + ' ';
        });
        text = text.replace(/(?<!\be)\^(?:\{[ij]\}|[ij])(?![a-zA-Z])/g, ' ');
        text = text.replace(/([A-Za-z])\^([a-e])(?=_(?:\{[^{}]+\}|\\[a-zA-Z]+|[a-zA-Z0-9]))/g, '$1');

        // Extract subscripted variables (v_F, m_D, p_F, \ell_P, V_{ud}, B_2) BEFORE stripping remaining subscripts
        const subMatches = [...text.matchAll(/(\\[a-zA-Z]+|[a-zA-Z])_(?:\{([^{}]+)\}|([a-zA-Z0-9]))/g)];
        for (const sMatch of subMatches) {
            const fullMatch = sMatch[0];
            const baseSym = sMatch[1];
            const subBody = (sMatch[2] || sMatch[3] || '').trim();
            if (!subBody || /[\s\[\]\(\)=+\-*\/,]/.test(subBody)) {
                continue;
            }
            // Let multi-index Greek tensor subscripts (e.g. F_{\nu\lambda}, A_{\mu}) pass to the Greek index modifier extractor below
            if (/\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau)\b/.test(subBody)) {
                continue;
            }
            if (['\\int', '\\oint', '\\iint', '\\iiint', '\\sum', '\\prod', '\\lim', '\\sup', '\\inf', '\\max', '\\min', '\\log', '\\ln', '\\exp', '\\partial', '\\nabla', '\\rangle', '\\langle', '\\dagger', '\\right', '\\left', '\\Big', '\\bigg', '\\bigr', '\\Bigr'].includes(baseSym)) {
                continue;
            }
            const canonicalSubToken = /^([a-zA-Z0-9]|\\[a-zA-Z]+)$/.test(subBody) ? `${baseSym}_${subBody}` : fullMatch;
            addToken(canonicalSubToken, 'variable');
            const escaped = fullMatch.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            text = text.replace(new RegExp(escaped, 'g'), ' ');
        }

        // Strip any remaining subscripts on operators/brackets, keeping only Greek tensor indices as modifiers
        text = text.replace(/(\\[a-zA-Z]+|[a-zA-Z0-9])?\s*_\{([^\}]+)\}/g, (match, baseBefore, content) => {
            const greekMatches = content.match(/\\(?:mu|nu|alpha|beta|gamma|delta|rho|sigma|lambda|kappa|tau)/g) || [];
            greekMatches.forEach(g => addModifier(g, 'sub', baseBefore || ''));
            return (baseBefore || '') + ' ';
        });
        text = text.replace(/_([a-zA-Z0-9])/g, ' ');

        // Strip multi-letter English/state labels inside unwrapped expressions (True, False, Outcome, Area, Vol, Max, Min, Ret, Adv, GHZ, out, in)
        text = text.replace(/\b(?:True|False|Outcome|Area|Vol|Max|Min|Ret|Adv|GHZ)\b/g, ' ');
        text = text.replace(/(\langle|\|)\s*([^|\\rangle]*?)\s*(\||\\rangle)/g, (m, l, inner, r) => {
            const cleanedInner = inner.replace(/\b(?:in|out|up|down|vac|phys|eff|init|fin)\b/g, ' ');
            return `${l} ${cleanedInner} ${r}`;
        });

        // Extract standard 2-letter dimensionless numbers (Re, Rm, Pr, Ra, Ma, Nu, Pe, Kn, St, We, Fr, Ek, Ro, Sc, Le, Bi, Fo, Gr, Da)
        const dimlessMatches = [...text.matchAll(/\b(Re|Rm|Pr|Ra|Ma|Nu|Pe|Kn|St|We|Fr|Ek|Ro|Sc|Le|Bi|Fo|Gr|Da)\b/g)];
        for (const dm of dimlessMatches) {
            addToken(dm[1], 'variable');
            text = text.replace(new RegExp('\\b' + dm[1] + '\\b', 'g'), ' ');
        }

        // Only auto-consume unambiguous physical constants here so single letters (R, F, g, e, k, N) remain contextual variables
        const ambiguousExtractConstants = new Set(['R', 'F', 'g', 'e', 'k', 'N']);
        const constants = (typeof window !== 'undefined' && window.PHYSICS_CONSTANTS) || {};
        for (const [key, details] of Object.entries(constants)) {
            const sym = details.symbol;
            if (ambiguousExtractConstants.has(sym)) continue;
            if (this.latexContainsSymbol(text, sym)) {
                addToken(sym, 'constant');
                let pattern;
                const escaped = sym.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                if (sym.startsWith('\\')) {
                    pattern = escaped + '(?![a-zA-Z])';
                } else if (/^[a-zA-Z0-9_\{\}]+$/.test(sym)) {
                    pattern = '\\b' + escaped + '\\b';
                } else {
                    pattern = escaped;
                }
                const regex = new RegExp(pattern, 'g');
                text = text.replace(regex, ' ');
            }
        }

        text = text.replace(/[\{\}:;,]/g, ' ');

        text = text.replace(/(\\[a-zA-Z]+)|([a-zA-Z]+)/g, (match, latexCmd, plainWord) => {
            if (latexCmd) {
                return latexCmd;
            }
            if (plainWord && plainWord.length > 1) {
                return plainWord.split('').join(' ');
            }
            return plainWord;
        });

        const standardOperators = [
            '\\forall', '\\exists', '\\nexists', '\\in', '\\notin', '\\ni', '\\owns',
            '\\subset', '\\subseteq', '\\supset', '\\supseteq', '\\cap', '\\cup', '\\setminus',
            '\\vdash', '\\dashv', '\\models', '\\vDash', '\\Vdash', '\\nVdash', '\\nvdash',
            '\\iff', '\\implies', '\\impliedby', '\\Rightarrow', '\\Leftarrow', '\\Leftrightarrow',
            '\\land', '\\lor', '\\neg', '\\lnot', '\\top', '\\bot',
            '\\int', '\\oint', '\\iint', '\\iiint', '\\sum', '\\prod', '\\partial', '\\nabla', '\\Delta',
            '\\sqrt', '\\Tr', '\\det', '\\ln', '\\log', '\\exp', '\\sin', '\\cos', '\\tan', '\\cot', '\\sec', '\\csc', '\\arcsin', '\\arccos', '\\arctan', '\\sinh', '\\cosh', '\\tanh', '\\coth', '\\sech', '\\csch', '\\arsinh', '\\arcosh', '\\artanh', '\\Re', '\\Im', '\\lim', '\\min', '\\max', '\\sup', '\\inf',
            '\\approx', '\\equiv', '\\sim', '\\simeq', '\\cong', '\\propto', '\\asymp', '\\doteq',
            '\\le', '\\ge', '\\leq', '\\geq', '\\ne', '\\neq', '\\ll', '\\gg', '\\pm', '\\mp', '\\to', '\\mapsto'
        ];

        standardOperators.forEach(op => {
            if (!consumedSubtokens.has(op) && this.latexContainsSymbol(text, op)) {
                addToken(op, 'operator');
                consumedSubtokens.add(op);
                consumedSubtokens.add(op.replace(/^\\/, ''));
            }
        });
        if (this.latexContainsSymbol(text, '\\lfloor') || this.latexContainsSymbol(text, '\\rfloor')) {
            addToken('\\lfloor', 'operator');
            consumedSubtokens.add('\\lfloor'); consumedSubtokens.add('\\rfloor');
            consumedSubtokens.add('lfloor'); consumedSubtokens.add('rfloor');
        }
        if (this.latexContainsSymbol(text, '\\lceil') || this.latexContainsSymbol(text, '\\rceil')) {
            addToken('\\lceil', 'operator');
            consumedSubtokens.add('\\lceil'); consumedSubtokens.add('\\rceil');
            consumedSubtokens.add('lceil'); consumedSubtokens.add('rceil');
        }

        const greekPattern = /\\[a-zA-Z]+/g;
        let match;
        while ((match = greekPattern.exec(text)) !== null) {
            const sym = match[0];
            const ignoredCmds = new Set([
                '\\frac', '\\dfrac', '\\tfrac', '\\binom', '\\left', '\\right',
                '\\big', '\\Big', '\\bigg', '\\Bigg', '\\bigl', '\\bigr', '\\Bigl', '\\Bigr', '\\biggl', '\\biggr',
                '\\cdot', '\\times', '\\div', '\\otimes', '\\oplus', '\\wedge',
                '\\colon', '\\quad', '\\qquad', '\\dots', '\\cdots', '\\ldots', '\\ddots', '\\vdots',
                '\\circ', '\\bullet', '\\ast', '\\star', '\\prime', '\\dagger', '\\top',
                '\\rightarrow', '\\leftarrow', '\\leftrightarrow', '\\xrightarrow', '\\xleftarrow', '\\uparrow', '\\downarrow',
                '\\boldsymbol', '\\mathbf', '\\mathsf', '\\mathrm', '\\text', '\\textbf', '\\textit', '\\textrm', '\\operatorname', '\\mathcal',
                '\\vec', '\\hat', '\\bar', '\\tilde', '\\dot', '\\ddot', '\\underline', '\\overline', '\\widehat', '\\widetilde', '\\mathring',
                '\\underset', '\\overset', '\\tensor', '\\langle', '\\rangle',
                '\\class', '\\cssId', '\\style', '\\href', '\\color', '\\not', '\\limits', '\\nolimits', '\\displaystyle', '\\textstyle'
            ]);
            if (ignoredCmds.has(sym) || consumedSubtokens.has(sym) || consumedSubtokens.has(sym.replace(/^\\/, ''))) continue;
            
            const isOperator = physDict[sym] && physDict[sym].type === 'operator';
            addToken(sym, isOperator ? 'operator' : 'variable');
        }

        text = text.replace(/\\[a-zA-Z]+/g, ' ');
        const romanPattern = /[a-zA-Z]/g;
        while ((match = romanPattern.exec(text)) !== null) {
            const sym = match[0];
            if (!consumedSubtokens.has(sym) && this.latexContainsSymbol(text, sym)) {
                addToken(sym, 'variable');
            }
        }

        // Build equal-length masked search strings so non-backslash tokens (e.g. i, x, e, Re) never match inside \psi, \alpha, \frac, or \text{...}
        const latexMaskedProse = latex
            .replace(/\\(?:text|textbf|textit|textrm|operatorname)\{(?:[^{}]|\{[^{}]*\})*\}/g, match => ' '.repeat(match.length))
            .replace(/\\(?:mathrm|mathsf)\{[a-zA-Z\s\-\.]{3,}\}/g, match => ' '.repeat(match.length))
            .replace(/_\{[a-zA-Z]{3,}\}/g, match => ' '.repeat(match.length))
            .replace(/_[a-zA-Z]{3,}/g, match => ' '.repeat(match.length));
        const plainNonCmdSearch = latexMaskedProse.replace(/\\[a-zA-Z]+/g, match => ' '.repeat(match.length));

        const cleanStylesForSorting = (str) => {
            let res = str;
            let hasStyles = true;
            while (hasStyles) {
                const next = res.replace(/\\(mathbf|mathsf|mathrm|text|boldsymbol|mathcal|vec|hat|bar|tilde|dot|ddot|underline|class|cssId|style|href)\{((?:[^{}]|\{[^{}]*\})*)\}/g, '$2');
                if (next === res) {
                    hasStyles = false;
                } else {
                    res = next;
                }
            }
            res = res.replace(/\\(mathbf|mathsf|mathrm|text|boldsymbol|mathcal|vec|hat|bar|tilde|dot|ddot|underline|class|cssId|style|href)\s*(\\[a-zA-Z]+|[a-zA-Z0-9])/g, '$2');
            return res;
        };

        const cleanLatex = cleanStylesForSorting(latex);

        const getTokenFirstIndex = (tok) => {
            const sym = tok.symbol;
            const escaped = sym.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');

            if (tok.type === 'modifier') {
                const trail = /[a-zA-Z]$/.test(sym) ? '(?![a-zA-Z])' : '';
                const lead = /^[a-zA-Z0-9]$/.test(sym) ? '(?<![\\\\a-zA-Z])' : '';
                const innerModRe = new RegExp(lead + escaped + trail);
                const scriptBlockRe = /[_^](?:\{(?:[^{}]|\{[^{}]*\})*\}|\\[a-zA-Z]+|[a-zA-Z0-9+\-\*'])/g;
                let sb;
                while ((sb = scriptBlockRe.exec(latex)) !== null) {
                    const innerHit = innerModRe.exec(sb[0]);
                    if (innerHit) return sb.index + innerHit.index;
                }
                const plainModIdx = sym.startsWith('\\') ? latex.indexOf(sym) : plainNonCmdSearch.indexOf(sym);
                return plainModIdx !== -1 ? plainModIdx : 999999;
            }

            // Function-form symbols (e.g. \psi(x), \psi'(x), a(t), S_k(\chi), \boldsymbol{\Omega}_{\pm}(\mathbf{q}))
            const fnSymMatch = sym.match(/^(.+?)\s*\(([^()]+)\)$/);
            if (fnSymMatch) {
                const rawHead = fnSymMatch[1].trim();
                const rawArgs = fnSymMatch[2].trim();
                const escHead = rawHead.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                const escArgs = rawArgs.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&').replace(/\s+/g, '\\s*');
                const leftBound = /^[a-zA-Z]/.test(rawHead) ? '(?<![a-zA-Z\\\\])' : '';
                const fnMatch = latexMaskedProse.match(
                    new RegExp(leftBound + escHead + '(?:\\^(?:\\{[^{}]+\\}|[a-zA-Z0-9\\\\*+\\-]+))?\\s*(?:\\\\left)?\\(\\s*' + escArgs + '\\s*(?:\\\\right)?\\)')
                );
                if (fnMatch) return fnMatch.index;
            }

            // Pure non-backslash identifiers (single letters like i, x, e or 2-letter dimensionless groups like Re, Ma)
            if (/^[a-zA-Z0-9']+$/.test(sym)) {
                const wordMatch = plainNonCmdSearch.match(new RegExp('(?<![a-zA-Z])' + escaped + '(?![a-zA-Z])'));
                if (wordMatch) return wordMatch.index;
                const fallbackIdx = plainNonCmdSearch.indexOf(sym);
                return fallbackIdx !== -1 ? fallbackIdx : 999999;
            }

            // Non-backslash subscripted/superscripted tokens (e.g. k_B, r_s, v_F, V_{ud})
            if (!sym.includes('\\')) {
                const directMatch = plainNonCmdSearch.match(new RegExp('(?<![a-zA-Z])' + escaped + '(?![a-zA-Z])'));
                if (directMatch) return directMatch.index;
                const subParts = sym.match(/^([a-zA-Z])_\{?([a-zA-Z0-9]+)\}?$/);
                if (subParts) {
                    const braceTolerant = latexMaskedProse.match(
                        new RegExp('(?<![a-zA-Z\\\\])' + subParts[1] + '(?:\\})?_\\{?' + subParts[2] + '\\}?(?![a-zA-Z])')
                    );
                    if (braceTolerant) return braceTolerant.index;
                }
                const cleanIdx = cleanLatex.indexOf(sym);
                return cleanIdx !== -1 ? cleanIdx : 999999;
            }

            // Backslash commands, Greek symbols, derivatives, and tensors (\psi, \alpha, \to, \hbar, \frac{dx}{dt}, g_{\mu\nu})
            const cmdTrail = /[a-zA-Z]$/.test(sym) ? '(?![a-zA-Z])' : '';
            const directCmdMatch = latex.match(new RegExp(escaped + cmdTrail));
            if (directCmdMatch) return directCmdMatch.index;
            if (sym === '\\Tr') {
                const trM = latex.match(/\\(?:operatorname|mathrm|mathsf|text)\{\s*Tr\s*\}|\\Tr\b/);
                if (trM) return trM.index;
            }
            const opNameM = sym.match(/^\\(?:operatorname\{([A-Za-z]+)\}|(Re|Im|det|sech|csch|coth|arsinh|arcosh|artanh))$/);
            if (opNameM) {
                const fnW = opNameM[1] || opNameM[2];
                const fnPos = latex.match(new RegExp('\\\\(?:operatorname|mathrm|mathsf)\\{\\s*' + fnW + '\\s*\\}|\\\\' + fnW + '(?![a-zA-Z])'));
                if (fnPos) return fnPos.index;
            }

            // Brace-tolerant lookup for normalized constants/subscripts (e.g. \epsilon_0 matching \epsilon_{0})
            const cmdSubParts = sym.match(/^(\\[a-zA-Z]+)_\{?([a-zA-Z0-9\\]+)\}?$/);
            if (cmdSubParts) {
                const escBase = cmdSubParts[1].replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                const escSub = cmdSubParts[2].replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                const btMatch = latex.match(new RegExp(escBase + '(?:\\})?_\\{?\\s*' + escSub + '\\s*\\}?'));
                if (btMatch) return btMatch.index;
            }

            // Canonicalized tensor heads (e.g. g_{\alpha\beta} -> g_{\mu\nu}, \Gamma^\mu_{\alpha\beta} -> \Gamma^\lambda_{\mu\nu})
            const tensorHeadMatch = sym.match(/^(\\[a-zA-Z]+|[A-Za-z])([_^])/);
            if (tensorHeadMatch) {
                const escTHead = tensorHeadMatch[1].replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                const escTOp = tensorHeadMatch[2].replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                const tMatch = latex.match(new RegExp((/^[A-Za-z]$/.test(tensorHeadMatch[1]) ? '(?<![a-zA-Z\\\\])' : '') + escTHead + escTOp));
                if (tMatch) return tMatch.index;
            }

            const cleanIdx = cleanLatex.indexOf(sym);
            return cleanIdx !== -1 ? cleanIdx : 999999;
        };

        found.sort((a, b) => getTokenFirstIndex(a) - getTokenFirstIndex(b));

        return found;
    },

    tokenizeLatexSymbols(latex) {
        return [];
    },

    latexContainsSymbol(latex, sym) {
        const escaped = sym.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        let regexStr = escaped;
        
        if (sym.startsWith('\\')) {
            regexStr = escaped + '(?![a-zA-Z])';
        } else {
            regexStr = '(?<![a-zA-Z\\\\_])' + escaped + '(?![a-zA-Z])';
        }

        const regex = new RegExp(regexStr);
        return regex.test(latex);
    },

    latexToPlainText(latex) {
        if (!latex) return '';
        
        let text = latex.trim().replace(/\\par\b/g, ' ');

        text = text.replace(/^\\\(/, '').replace(/\\\)$/, '');
        text = text.replace(/^\\\[/, '').replace(/\\\]$/, '');
        text = text.replace(/^\$\$/, '').replace(/\$\$$/, '');
        text = text.replace(/^\$/, '').replace(/\$/, '');

        text = text.replace(/\\frac\{d\}\{d([a-zA-Z])\}/g, 'd/d$1');
        text = text.replace(/\\frac\{\\partial\}\{\\partial\s*([a-zA-Z])\}/g, 'partial/partial $1');
        
        let hasFraction = true;
        while (hasFraction) {
            const nextText = text.replace(/\\frac\{((?:[^{}]|\{[^{}]*\})*)\}\{((?:[^{}]|\{[^{}]*\})*)\}/g, '($1)/($2)');
            if (nextText === text) {
                hasFraction = false;
            } else {
                text = nextText;
            }
        }

        let hasStyles = true;
        while (hasStyles) {
            const nextText = text.replace(/\\(mathbf|mathsf|mathrm|text|boldsymbol|mathcal|vec|hat|bar|tilde|dot|ddot|underline)\{((?:[^{}]|\{[^{}]*\})*)\}/g, '$2');
            if (nextText === text) {
                hasStyles = false;
            } else {
                text = nextText;
            }
        }
        
        text = text.replace(/\\(mathbf|mathsf|mathrm|text|boldsymbol|mathcal|vec|hat|bar|tilde|dot|ddot|underline)\s+([a-zA-Z0-9])/g, '$2');

        text = text.replace(/_\{([^}]+)\}/g, '_$1');
        text = text.replace(/\^\{([^}]+)\}/g, '^$1');

        const greekMap = {
            '\\hbar': 'hbar',
            '\\epsilon_0': 'eps0',
            '\\epsilon': 'epsilon',
            '\\mu_0': 'mu0',
            '\\mu': 'mu',
            '\\pi': 'pi',
            '\\omega': 'omega',
            '\\rho': 'rho',
            '\\sigma': 'sigma',
            '\\lambda': 'lambda',
            '\\nu': 'nu',
            '\\theta': 'theta',
            '\\xi': 'xi',
            '\\eta': 'eta',
            '\\partial': 'partial',
            '\\delta': 'delta',
            '\\Delta': 'Delta',
            '\\alpha': 'alpha',
            '\\beta': 'beta',
            '\\gamma': 'gamma',
            '\\tau': 'tau',
            '\\phi': 'phi',
            '\\psi': 'psi',
            '\\chi': 'chi',
            '\\zeta': 'zeta',
            '\\dots': '...',
            '\\infty': 'inf'
        };
        
        for (const [latexSym, plainSym] of Object.entries(greekMap)) {
            const escapedSym = latexSym.replace(/\\/g, '\\\\');
            const reg = new RegExp(escapedSym, 'g');
            text = text.replace(reg, plainSym);
        }

        text = text.replace(/\\cdot/g, ' * ');
        text = text.replace(/\\times/g, ' * ');
        text = text.replace(/\\ast/g, ' * ');
        text = text.replace(/\\star/g, ' * ');
        text = text.replace(/\\div/g, ' / ');

        text = text.replace(/\\left\(/g, '(').replace(/\\right\)/g, ')');
        text = text.replace(/\\left\[/g, '[').replace(/\\right\]/g, ']');
        text = text.replace(/\\left\\\{/g, '{').replace(/\\right\\\}/g, '}');

        text = text.replace(/\\begin\{[a-zA-Z]+\}/g, '[').replace(/\\end\{[a-zA-Z]+\}/g, ']');
        text = text.replace(/&/g, ', ').replace(/\\\\/g, ', ');

        text = text.replace(/\\([a-zA-Z]+)/g, '$1');
        text = text.replace(/\s+/g, ' ');
        text = text.replace(/\*\s*\*/g, '*');
        text = text.trim();

        return text;
    },

    wrapTextMathDelimiters(text) {
        if (typeof window !== 'undefined' && window.MathProseFormatter && typeof window.MathProseFormatter.format === 'function') {
            return window.MathProseFormatter.format(text);
        }
        if (typeof text !== 'string' || !text) return text;
        
        const placeholders = [];
        let tempText = text.replace(/\r\n/g, '\n');
        tempText = tempText.replace(/\\n(?=\s*(?:\d+\.|\*|-))/g, '\n');
        tempText = tempText.replace(/\\par\b/g, ' ');
        
        function protect(match) {
            placeholders.push(match);
            return `\uE000MATH_${placeholders.length - 1}\uE000`;
        }

        const greekMap = {
            'Γ': '\\Gamma', 'α': '\\alpha', 'β': '\\beta', 'γ': '\\gamma', 'δ': '\\delta',
            'ε': '\\epsilon', 'θ': '\\theta', 'λ': '\\lambda', 'μ': '\\mu', 'ν': '\\nu',
            'π': '\\pi', 'ρ': '\\rho', 'σ': '\\sigma', 'τ': '\\tau', 'φ': '\\phi',
            'ψ': '\\psi', 'ω': '\\omega', 'Ω': '\\Omega', 'Δ': '\\Delta'
        };

        tempText = tempText.replace(/\\\[[\s\S]*?\\\]/g, protect);
        tempText = tempText.replace(/\\\([\s\S]*?\\\)/g, protect);
        tempText = tempText.replace(/\$\$[\s\S]*?\$\$/g, protect);
        tempText = tempText.replace(/\$([^\$\n]+?)\$/g, protect);
        tempText = tempText.replace(/\$([^\$]+?)\$/g, (m, inner) => protect(`$${inner.replace(/\s*\n\s*/g, ' ')}$`));

        tempText = tempText.replace(/([A-Za-z\u0370-\u03FF]+)\s*=\s*(\\[a-zA-Z]+(?:\{[^{}]*\}|\([^)]*\)|\[[^\]]*\]|[a-zA-Z0-9_\^\/\*\+\-])+)/g, (match, lhs, rhs) => {
            if (match.includes('\uE000')) return match;
            let cleanLhs = lhs.trim();
            if (greekMap[cleanLhs]) cleanLhs = greekMap[cleanLhs];
            return protect(`\\(${cleanLhs} = ${rhs.trim()}\\)`);
        });

        tempText = tempText.replace(/(\([a-zA-Z0-9_\^ ]+\)|[A-Za-z\u0370-\u03FF]+)\s+approaches\s+(zero|infinity|0|\\infty)/gi, (match, sym, target) => {
            if (match.includes('\uE000')) return match;
            let cleanSym = sym.replace(/^\(|\)$/g, '').trim();
            if (greekMap[cleanSym]) cleanSym = greekMap[cleanSym];
            const texTarget = (target.toLowerCase() === 'infinity') ? '\\infty' : '0';
            return protect(`\\(${cleanSym} \\to ${texTarget}\\)`);
        });

        function isMathParen(innerStr) {
            const s = innerStr.trim();
            if (!s) return false;
            if (s.includes(',') || s.includes(';')) return false;
            if (/\b(or|in|and|of|for|at|to|is|with|where|if|not|by|on|the|an|e\.g\.|i\.e\.|eigenfunctions?|eigenvalues?)\b/i.test(s)) return false;
            if (/^[a-zA-Z]{3,}$/.test(s)) return false;
            const units = ['C', 'J', 'K', 's', 'V', 'W', 'Pa', 'Hz', 'N', 'rad', 'mol'];
            if (units.includes(s)) return false;
            const words = s.split(/\s+/);
            if (words.length > 1) {
                const allMath = words.every(w => /^[a-zA-Z0-9_\^\\]+$/.test(w) && !/^[a-zA-Z]{3,}$/.test(w));
                if (!allMath) return false;
            }
            return true;
        }

        tempText = tempText.replace(/\((?:[a-zA-Z0-9_\^\s]|\\_[a-zA-Z0-9]+)+\)(?:\^[0-9a-zA-Z{}]+)?/g, (match) => {
            if (match.includes('\uE000')) return match;
            const innerStr = match.slice(1, match.indexOf(')')).trim();
            if (!isMathParen(innerStr)) return match;
            if (match.includes('^')) {
                const exp = match.slice(match.indexOf(')') + 1);
                return protect(`\\((${innerStr})${exp}\\)`);
            } else {
                return protect(`\\(${innerStr}\\)`);
            }
        });

        tempText = tempText.replace(/([ΓαβγδεθλμνπρστφψωΩΔ])/g, (match) => {
            if (match.includes('\uE000')) return match;
            const tex = greekMap[match] || match;
            return protect(`\\(${tex}\\)`);
        });

        tempText = tempText.replace(/\b([A-Za-z](?:_[a-zA-Z0-9]+|\^[a-zA-Z0-9]+)(?:\s*[-+><=]\s*[A-Za-z](?:_[a-zA-Z0-9]+|\^[a-zA-Z0-9]+))*(?:\s+[A-Za-z](?:_[a-zA-Z0-9]+|\^[a-zA-Z0-9]+))?)\b/g, (match) => {
            if (match.includes('\uE000')) return match;
            if (/^[a-zA-Z]{3,}$/.test(match)) return match;
            return protect(`\\(${match}\\)`);
        });

        tempText = tempText.replace(/\\(?:frac|sqrt)\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})*|(?:[a-zA-Z]*\\(?:hat|vec|mathbf|mathrm|text|tilde|bar)\{[^}]+\}[a-zA-Z0-9_\^']*(?:\([^)]+\))?|[a-zA-Z]+\(\\[a-zA-Z]+\{[^}]+\}[^)]*\)|\|(?:\\[a-zA-Z]+\{[^}]+\}|[a-zA-Z0-9_\^'\s\-\+\\to\format])+\|)/g, match => {
            if (match.includes('\uE000')) return match;
            return protect(`\\(${match.trim()}\\)`);
        });

        tempText = tempText.replace(/(?:(?<!\\)\\([a-zA-Z]+)(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|\([^)]*\)|\[[^\]]*\]|[a-zA-Z0-9_\^])*)/g, match => {
            if (match.includes('\uE000')) return match;
            let trimmed = match.trim();
            if (!trimmed || trimmed === '\\' || trimmed === '\\n' || trimmed === '\\r' || trimmed === '\\t') return match;
            let trailingPunct = '';
            const punctMatch = trimmed.match(/[,.;:\)]+$/);
            if (punctMatch) {
                trailingPunct = punctMatch[0];
                trimmed = trimmed.substring(0, trimmed.length - trailingPunct.length);
            }
            const wrapped = `\\(${trimmed}\\)${trailingPunct}`;
            return protect(wrapped);
        });

        tempText = tempText.replace(/(?:^|\n)\s*[\*\-]\s+(.+)/g, (m, line) => '\n<div style="margin: 4px 0 4px 12px;">• ' + line + '</div>');
        tempText = tempText.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        tempText = tempText.replace(/(?<!\*)\*(\S[^*]*?\S|\S)\*(?!\*)/g, '<em>$1</em>');
        tempText = tempText.replace(/(?:\r?\n)+(?=\d+\.\s+)/g, '<br><br>');
        tempText = tempText.replace(/\r?\n/g, '<br>');

        for (let i = 0; i < placeholders.length; i++) {
            let p = placeholders[i];
            if (p.startsWith('$') && !p.startsWith('$$') && p.endsWith('$')) {
                p = `\\(${p.slice(1, -1).trim()}\\)`;
            }
            p = p.replace(/</g, '&lt;').replace(/>/g, '&gt;');
            tempText = tempText.replace(`\uE000MATH_${i}\uE000`, () => p);
        }

        // Strip any residual unmatched single '$' so MathJax never suffers cross-element delimiter corruption
        tempText = tempText.replace(/(?<!\$)\$(?!\$)/g, '');

        return tempText;
    },

    synthesizeCustomOverview(latex) {
        let title = "Custom Physics Relation";
        let intro = "This mathematical expression represents a physical relation between variables.";
        let summary = "It is used to calculate the relative dynamics of the physical system.";
        let scenarios = [];

        if ((latex.includes('\\nabla \\times') || latex.includes('curl')) && (latex.includes('\\to 0') || latex.includes('=0') || latex.includes('\\to\\mathbf{0}')) && (latex.includes('\\mathbf{B}') || latex.includes('B'))) {
            title = "Static Limits of Maxwell's Equations";
            intro = "The steady-state or static limits of Maxwell's equations govern electromagnetic phenomena when charge distributions and currents are non-varying in time.";
            summary = "Under static conditions where fields do not change over time, the electric field is irrotational (curl-free), while magnetic fields are generated purely by steady electric current density.";
            scenarios = [
                {
                    condition: "Interpretation (Local Identity)",
                    implication: "In the static limit, the induced electric field from changing magnetic fields vanishes (\\nabla \\times \\mathbf{E} = 0), allowing the electric field to be represented as the gradient of a scalar electrostatic potential (\\mathbf{E} = -\\nabla V). Simultaneously, the displacement current term vanishes, causing the curl of the magnetic field to depend exclusively on static current density (\\nabla \\times \\mathbf{B} = \\mu_0 \\mathbf{J})."
                },
                {
                    condition: "Symmetry & Coordinate Invariance",
                    implication: "Originates from time-translation invariance (\\partial / \\partial t = 0) and local gauge symmetry under steady current distributions."
                },
                {
                    condition: "Limiting Cases & Boundaries",
                    implication: "Valid in non-radiating, low-frequency, or zero-frequency steady-state electrodynamics where inductive and displacement currents are negligible."
                }
            ];
        }
        else if (latex.includes('\\nabla \\cdot') || latex.includes('\\text{div}')) {
            title = "Vector Field Divergence Relation";
            let fieldSymbol = 'E';
            const match = latex.match(/\\nabla\s*\\cdot\s*(\\mathbf\{[A-Z]\}|[A-Za-z])/);
            if (match) {
                fieldSymbol = match[1];
            }
            intro = `The mathematical statement represents the <strong>Divergence</strong> of the vector field $${fieldSymbol}$. This is a foundational relation in field theory, measuring whether a given point in space acts as a source or a sink for the field lines.`;
            summary = `It states that the net flux of the field exiting an infinitesimal volume around a point is determined by the local source density.`;
            scenarios = [
                {
                    condition: `Positive Divergence (\\( \\nabla \\cdot ${fieldSymbol} > 0 \\))`,
                    implication: "The point acts as a source. Field lines diverge outward from this region (e.g., positive charges acting as sources of electric fields)."
                },
                {
                    condition: `Negative Divergence (\\( \\nabla \\cdot ${fieldSymbol} < 0 \\))`,
                    implication: "The point acts as a sink. Field lines converge inward toward this region (e.g., negative charges acting as sinks of electric fields)."
                },
                {
                    condition: `Zero Divergence (\\( \\nabla \\cdot ${fieldSymbol} = 0 \\))`,
                    implication: "The field is solenoidal. Field lines pass through the volume continuously without starting or stopping (e.g., magnetic fields, where the absence of magnetic monopoles guarantees zero divergence)."
                }
            ];
        }
        else if (latex.includes('\\nabla \\times') || latex.includes('\\text{curl}')) {
            title = "Vector Field Curl Relation";
            let fieldSymbol = 'E';
            const match = latex.match(/\\nabla\s*\\times\s*(\\mathbf\{[A-Z]\}|[A-Za-z])/);
            if (match) {
                fieldSymbol = match[1];
            }
            intro = `The mathematical statement defines the <strong>Curl</strong> of the vector field $${fieldSymbol}$. This operator measures the rotational intensity, vorticity, or circulation of the field around a point.`;
            summary = `It quantifies the tendency of the vector field lines to curl or rotate around a given axis.`;
            scenarios = [
                {
                    condition: `Non-Zero Curl (\\( \\nabla \\times ${fieldSymbol} \\neq 0 \\))`,
                    implication: "The field possesses circulation or rotational eddies, indicating the presence of vortex sources (e.g., induced electric fields resulting from changing magnetic flux)."
                },
                {
                    condition: `Zero Curl (\\( \\nabla \\times ${fieldSymbol} = 0 \\))`,
                    implication: "The field is conservative or irrotational. Its line integral around any closed loop is zero, allowing it to be represented as the gradient of a scalar potential."
                }
            ];
        }
        else if (latex.includes('\\partial') && latex.includes('\\partial t') || latex.includes('\\dot') || latex.includes('\\frac{d}{dt}') || latex.includes('\\ddot')) {
            title = "Time-Dependent Evolution Relation";
            intro = "This formula defines the <strong>temporal evolution</strong> (dynamics) of a physical system. It establishes how the state vector or physical quantities change with time.";
            summary = "It maps the rate of change of the system variables directly to the governing operator forces or energies.";
            scenarios = [
                {
                    condition: "Positive Time Derivative (\\( d/dt > 0 \\))",
                    implication: "The physical quantity or state magnitude is increasing or accumulating over time."
                },
                {
                    condition: "Negative Time Derivative (\\( d/dt < 0 \\))",
                    implication: "The physical quantity is decreasing, decaying, or dissipating over time."
                },
                {
                    condition: "Zero Time Derivative (\\( d/dt = 0 \\))",
                    implication: "The system is in a stationary state, steady-state configuration, or thermal equilibrium."
                }
            ];
        }
        else if (latex.includes('\\int') || latex.includes('\\oint')) {
            intro = "This formula represents an <strong>integral accumulation</strong> of physical quantities across a specific mathematical domain (boundary path, surface area, or volume space).";
            summary = "It summates local densities to calculate a global macroscopic quantity (such as total energy, mass, charge, or action).";
            scenarios = [
                {
                    condition: "Closed Loop Integration (\\( \\oint \\))",
                    implication: "Accumulates quantities along a closed path or boundary. If the result is zero, the system is conservative; if non-zero, it represents net circulation or enclosed sources."
                },
                {
                    condition: "Infinite Bounds (\\( -\\infty \\) to \\( \\infty \\))",
                    implication: "Accumulates the quantity across all space (e.g., probability normalization in quantum mechanics summing to exactly 1)."
                }
            ];
        }
        else if (latex.includes('SU(') || latex.includes('U(1)') || latex.includes('SO(')) {
            intro = "This formula defines the <strong>Gauge Symmetry Group</strong> governing the interactions of a field theory. Product groups of this type specify the mathematical structure of force-carrying fields and charge conservation.";
            summary = "Each factor in the symmetry group dictates a specific type of charge conservation and its corresponding gauge bosons.";
            scenarios = [];
            
            if (latex.includes('SU(3)')) {
                scenarios.push({
                    condition: "SU(3) Color Symmetry",
                    implication: "Dictates the strong nuclear force (Quantum Chromodynamics). Governs color-charged interactions mediated by 8 gluons, exhibiting confinement and asymptotic freedom."
                });
            }
            if (latex.includes('SU(2)')) {
                scenarios.push({
                    condition: "SU(2) Weak Isospin Symmetry",
                    implication: "Governs the electroweak weak isospin sector. Acts on left-handed chirality states and is mediated by 3 gauge bosons."
                });
            }
            if (latex.includes('U(1)')) {
                scenarios.push({
                    condition: "U(1) Symmetries",
                    implication: "Governs abelian phase transformations. Often represents Weak Hypercharge (U(1)_Y) in electroweak theory, or Electromagnetism (U(1)_em) mediated by a single massless boson (photon)."
                });
            }
            if (latex.includes('\\times')) {
                scenarios.push({
                    condition: "Electroweak Symmetry Breaking",
                    implication: "At low energy scales, the Higgs mechanism breaks the electroweak SU(2)_L x U(1)_Y symmetry down to electromagnetic U(1)_em, mixing gauge fields into physical W+, W-, Z bosons and the photon."
                });
            }
        } else if (latex.includes('\\frac') || latex.includes('/')) {
            scenarios = [
                {
                    condition: "Direct Numerator Scaling",
                    implication: "Increasing multiplicative factors in the numerator scales the expression proportionally."
                },
                {
                    condition: "Inverse Denominator Scaling",
                    implication: "Increasing non-zero denominator factors reduces the magnitude inversely, while vanishing denominators mark singular regimes."
                }
            ];
        } else if (latex.includes('=')) {
            scenarios = [
                {
                    condition: "Interpretation (Local Identity)",
                    implication: "Enforces dimensional and algebraic equality between both sides across all coupled factors."
                },
                {
                    condition: "Zero-Amplitude Limit",
                    implication: "Vanishes whenever an uncompensated multiplicative factor in a product term approaches zero."
                }
            ];
        } else {
            scenarios = [
                {
                    condition: "Structural Evaluation",
                    implication: "Combines the constituent symbols and operators according to their algebraic precedence and physical units."
                }
            ];
        }

        return { title, intro, summary, scenarios };
    },

    /**
     * Deterministically resolves subscript, superscript, and tensor-index modifiers using
     * structural provenance (positions: ['sub'|'sup'], parents: [...]), equation context, and domain.
     */
    resolveContextualOperator(symbol, latex, effectiveDomain = '', rawOfficialName = '') {
        const mk = (name, description, unit = 'operator') => ({
            name,
            type: 'operator',
            description,
            unit,
            source: 'contextual_operator'
        });

        if (symbol === '\\oint') {
            if (/d\\mathbf\{[ASa]\}|d\\vec\{[ASa]\}|\\cdot\s*\\hat\{\\mathbf\{n\}\}\s*d[ASa]/.test(latex)) {
                return mk('Closed-Surface Integral', 'Integrates flux across a closed two-dimensional boundary surface ∂V.', 'operator');
            }
            return mk('Closed-Contour Line Integral', 'Integrates circulation or field components around a closed loop C.', 'operator');
        }
        if (symbol === '\\iint') {
            return mk('Double Surface Integral', 'Accumulates a multivariable integrand across a two-dimensional surface or area domain.', 'operator');
        }
        if (symbol === '\\iiint') {
            return mk('Triple Volume Integral', 'Accumulates a density over a three-dimensional spatial volume region.', 'operator');
        }
        if (symbol === '\\int') {
            if (/\\int(?:\s*\\limits)?\s*[_^]/.test(latex)) {
                return mk('Definite Integral Operator', 'Accumulates a continuous integrand over the specified domain or boundary limits.', 'operator');
            }
            return mk('Integral Operator', 'Continuous integration operator accumulating infinitesimal contributions over the manifold.', 'operator');
        }
        if (symbol === '\\nabla^2') {
            return mk('Laplacian Operator', 'Second-order spatial differential operator ∇² = ∇·∇ measuring local field curvature.', 'm⁻²');
        }
        if (symbol === '\\nabla') {
            if (/\\nabla\s*\\cdot/.test(latex) && !/\\nabla\s*\\times/.test(latex)) {
                return mk('Divergence Operator', 'Vector differential operator ∇· measuring net outward flux density from an infinitesimal volume.', 'm⁻¹');
            }
            if (/\\nabla\s*\\times/.test(latex) && !/\\nabla\s*\\cdot/.test(latex)) {
                return mk('Curl Operator', 'Vector differential operator ∇× measuring local rotational circulation density of a vector field.', 'm⁻¹');
            }
            if (/\([^()]*\\cdot\s*\\nabla\s*\)/.test(latex)) {
                return mk('Advective Directional Derivative', 'Directional convective derivative (u·∇) measuring spatial transport along a flow field.', 'm⁻¹');
            }
            if (/\\nabla\s*\^\s*\{?2\}?/.test(latex) && !/\\nabla(?![\s^]*2)/.test(latex)) {
                return mk('Laplacian Operator', 'Second-order spatial differential operator ∇² measuring local scalar or vector curvature.', 'm⁻²');
            }
            return mk('Spatial Gradient Operator', 'Vector differential operator ∇ mapping a scalar potential or field to its direction of steepest ascent.', 'm⁻¹');
        }
        if (symbol === '\\Delta') {
            const isLaplacian = /\\Delta\s*(?:\\phi|\\psi|\\Psi|\\Phi|u|v|f|g|V|A|h)(?:\s*\([^()]*\))?\s*[=+\-]/.test(latex)
                && !/\\Delta\s*[xptEBLUVSTQ]\s*(?:\\Delta|[><=\\ge\\le\\approx])/.test(latex)
                && (effectiveDomain === 'mathematics' || effectiveDomain === 'fluid_dynamics' || effectiveDomain === 'relativity' || (/Laplacian/i.test(rawOfficialName) && !/Change/i.test(rawOfficialName)));
            if (isLaplacian) {
                return mk('Laplacian Operator', 'Second-order spatial differential operator Δ = ∇² acting on a smooth field.', 'm⁻²');
            }
            if (/\\Delta\s*[A-Za-z\\]+\s*\\cdot?\s*\\Delta\s*[A-Za-z\\]+\s*(?:\\ge|\\geq|>|\\approx)/.test(latex)) {
                return mk('Quantum Uncertainty Dispersion', 'Root-mean-square standard deviation ΔA = √(⟨A²⟩ - ⟨A⟩²) in an uncertainty relation.', 'operator');
            }
            return mk('Finite Difference Operator', 'Denotes a discrete net change, interval increment, or difference between final and initial states.', 'operator');
        }
        if (symbol === '\\to') {
            if (/\\lim_/.test(latex) || /\\to\s*(?:[+\-]?\\infty|0\b)/.test(latex)) {
                return mk('Asymptotic Limit Arrow', 'Indicates convergence as an independent parameter approaches a limiting value.', 'operator');
            }
            if (/(?:\^\{[+\-0]\}|_[e\\mu\\tau]|\\gamma|\\pi|\\nu|\\bar\{[a-zA-Z]+\}).*\\to/.test(latex)) {
                return mk('Particle Decay or Reaction Arrow', 'Denotes a physical state transition, scattering channel, or particle decay process.', 'operator');
            }
            if (/\b[A-Za-z\\]+\s*:\s*[^=]+\\to/.test(latex)) {
                return mk('Function Domain Mapping Arrow', 'Maps elements from a source domain space into a target codomain space.', 'operator');
            }
            return mk('State Transformation Arrow', 'Denotes a gauge transformation, symmetry replacement, or asymptotic state transition.', 'operator');
        }

        const hatMatch = symbol.match(/^\\hat\{\s*(?:\\(?:mathbf|boldsymbol|vec)\{\s*([^{}]+?)\s*\}|([^{}]+?))\s*\}(?:_\{?([^{}]+)\}?)?$/);
        if (hatMatch) {
            const core = (hatMatch[1] || hatMatch[2] || '').trim();
            const sub = (hatMatch[3] || '').trim();
            const HAT_CORE_MAP = {
                'H': ['Hamiltonian Operator', 'J', 'Hermitian total-energy operator generating quantum time evolution.'],
                'p': ['Momentum Operator', 'kg·m/s', 'Canonical quantum linear momentum operator p̂ = -iℏ∇.'],
                'x': ['Position Operator', 'm', 'Canonical quantum position observable x̂ acting on configuration space.'],
                'r': ['Position Vector Operator', 'm', 'Three-dimensional quantum position operator r̂.'],
                'V': ['Potential Energy Operator', 'J', 'Quantum interaction potential operator V̂(r̂).'],
                'T': ['Kinetic Energy Operator', 'J', 'Quantum kinetic energy operator T̂ = p̂²/(2m).'],
                'U': ['Unitary Evolution Operator', 'operator', 'Norm-preserving unitary transformation operator Û on Hilbert space.'],
                'S': ['Spin Operator', 'J·s', 'Quantum intrinsic spin angular momentum operator Ŝ.'],
                'L': sub ? ['Lindblad Jump Operator', 'operator', 'Open-system quantum jump / Kraus dissipation operator L̂ acting on the density matrix.'] : ['Orbital Angular Momentum Operator', 'J·s', 'Quantum orbital angular momentum vector operator L̂ = r̂ × p̂.'],
                'J': ['Total Angular Momentum Operator', 'J·s', 'Quantum total angular momentum or current operator Ĵ.'],
                'a': ['Bosonic Annihilation Operator', 'operator', 'Second-quantized ladder operator â annihilating a single mode quantum.'],
                'b': ['Mode Annihilation Operator', 'operator', 'Second-quantized annihilation operator b̂ for excitations or antiparticles.'],
                'c': ['Fermionic Annihilation Operator', 'operator', 'Anticommuting lattice or band electron annihilation operator ĉ.'],
                'N': ['Number Operator', 'operator', 'Hermitian particle/excitation number operator N̂ = â†â.'],
                'P': ['Projection or Parity Operator', 'operator', 'Orthogonal Hilbert-space projector P̂² = P̂ or spatial parity operator.'],
                '\\rho': ['Density Matrix Operator', 'operator', 'Positive-semidefinite unit-trace quantum statistical operator ρ̂.'],
                '\\sigma': ['Pauli Spin Operator', 'operator', 'Dimensionless SU(2) Pauli spin operator σ̂.'],
                '\\pi': ['Conjugate Field Momentum Operator', 'operator', 'Canonical field momentum density operator π̂(x).'],
                '\\Pi': ['Conjugate Momentum Operator', 'operator', 'Canonical conjugate momentum operator Π̂.'],
                '\\phi': ['Quantum Scalar Field Operator', 'operator', 'Operator-valued scalar quantum field φ̂(x).'],
                '\\Phi': ['Quantum Field Operator', 'operator', 'Operator-valued quantum field Φ̂(x).'],
                '\\psi': ['Quantum Field Annihilation Operator', 'operator', 'Second-quantized matter field operator ψ̂(x).'],
                'I': ['Identity Operator', 'operator', 'Unit Hilbert-space identity operator Î.'],
                '\\mathbb{I}': ['Identity Operator', 'operator', 'Unit Hilbert-space identity operator.']
            };
            const hit = HAT_CORE_MAP[core];
            if (hit) {
                const subQual = sub === 'eff' ? 'Effective ' : '';
                return mk(subQual + hit[0], hit[2], hit[1]);
            }
            return mk('Quantum Observable Operator ($\\hat{' + core + '}' + (sub ? '_' + sub : '') + '$)', 'Linear operator acting on quantum state vectors in Hilbert space.', 'operator');
        }

        if (/^\[[\s.,\\cdotA-Za-z\\hat]*\]$/.test(symbol)) {
            return mk('Commutator Bracket', 'Bilinear Lie bracket [A, B] = AB - BA measuring non-commutativity of two operators.', 'operator');
        }
        if (/^\|\|.*\|\|$/.test(symbol)) {
            return mk('Vector or Operator Norm', 'Non-negative length functional ‖x‖ on a normed vector or Hilbert space.', 'operator');
        }
        if (/^\|.*\|$/.test(symbol)) {
            return mk('Absolute Magnitude', 'Non-negative modulus or Euclidean magnitude |x| of a scalar, complex amplitude, or vector.', 'operator');
        }
        if (symbol === '!') {
            return mk('Factorial Operator', 'Discrete product n! = n(n-1)⋯1 counting permutations of n elements.', 'operator');
        }
        if (symbol === '\\dim') {
            return mk('Vector-Space Dimension', 'Counts independent basis vectors spanning a vector space or manifold tangent space.', 'operator');
        }
        return null;
    },

    resolveContextualModifier(tok, latex = '', effectiveDomain = 'classical_mechanics') {
        if (!tok || !tok.symbol) return null;
        const sym = tok.symbol;
        const positions = Array.isArray(tok.positions) ? tok.positions : [];
        const rawParents = Array.isArray(tok.parents) ? tok.parents : [];
        const parents = rawParents.map(raw => {
            if (!raw) return '';
            let s = raw.trim();
            s = s.replace(/[\^_](?:\{[^{}]*\}|\\[a-zA-Z]+|[a-zA-Z0-9+\-\*]+)$/, '');
            s = s.replace(/^\\(?:mathbf|boldsymbol|vec|hat|bar|tilde)\{([^{}]+)\}?$/, '$1');
            s = s.replace(/^\\(mathcal|mathbb|dot|ddot)\{([^{}]+)\}?$/, '\\$1{$2}');
            return s.trim();
        }).filter(Boolean);

        const hasSub = positions.includes('sub');
        const hasSup = positions.includes('sup');
        const isSupOnly = hasSup && !hasSub;
        const isSubOnly = hasSub && !hasSup;
        const escSym = sym.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const hasSumOrProd =
            parents.includes('\\sum') ||
            parents.includes('\\prod') ||
            (/\\(?:sum|prod)\s*_/.test(latex) && new RegExp(`\\\\(?:sum|prod)(?:\\s*\\\\limits)?\\s*_\\{?[^}^=]*${escSym}(?![a-zA-Z])`).test(latex));

        const mk = (name, description) => ({
            name,
            type: 'modifier',
            description,
            unit: 'modifier',
            source: 'contextual_modifier'
        });

        // 1. Strict Subscript vs. Superscript Partition for 'T' / '\top'
        if (sym === '\\top') {
            return mk('Matrix Transpose', 'Denotes the transpose operation exchanging rows and columns of a matrix, vector, or spinor.');
        }
        if (sym === 'T') {
            if (isSupOnly) {
                return mk('Matrix Transpose', 'Denotes the transpose operation on a matrix, vector, or multi-component spinor.');
            }
            if (parents.includes('\\nabla')) {
                return mk('Thermal Gradient Subscript', 'Denotes the actual logarithmic temperature gradient ∇_T = (d ln T / d ln P) in radiative/convective transport.');
            }
            if (parents.includes('\\partial') && /\\partial_X|\\partial_Y/.test(latex)) {
                return mk('Slow-Time Envelope Scale', 'Denotes differentiation with respect to the slow macroscopic time modulation variable T.');
            }
            if (parents.some(p => ['p', 'E', 'k', 'q', 'P'].includes(p)) || /miss|vis/i.test(latex)) {
                return mk('Transverse Component', 'Component projected perpendicular to the collider beam axis or propagation direction (e.g., p_T, E_T).');
            }
            if (parents.includes('\\sigma')) {
                return mk('Thomson Scattering Label', 'Identifies the classical low-energy Thomson electromagnetic scattering cross-section σ_T.');
            }
            if (parents.includes('D') && effectiveDomain === 'fluid_dynamics') {
                return mk('Transverse Diffusion Label', 'Identifies diffusion or transport perpendicular to the local alignment or flow direction.');
            }
            return mk('Isothermal (Constant Temperature)', 'Indicates a thermodynamic derivative or response coefficient evaluated at constant temperature T.');
        }

        // 2. Postfix Superscript Operators (*, \ast, \dagger, \circ, ', \prime)
        if (sym === '*' || sym === '\\ast') {
            if (parents.includes('m') && !parents.includes('\\psi') && !parents.includes('\\phi') && effectiveDomain === 'condensed_matter') {
                return mk('Effective Mass Marker', 'Denotes band-structure renormalization of carrier inertia (effective mass m*) inside a crystal.');
            }
            return mk('Complex Conjugate', 'Denotes complex conjugation reversing the sign of the imaginary part (i → -i).');
        }
        if (sym === '\\dagger') {
            return mk('Hermitian Adjoint', 'Denotes the conjugate transpose (Hermitian adjoint) operator or creation ladder operator.');
        }
        if (sym === '\\circ') {
            return mk('Standard Reference State', 'Plimsoll superscript denoting evaluation at standard thermodynamic reference conditions (e.g., 1 bar).');
        }
        if (sym === '\'' || sym === '\\prime') {
            if (parents.includes('g') && /B_\mu|W_\mu|Y/.test(latex)) {
                return mk('Hypercharge Coupling Label', 'Distinguishes the U(1)_Y weak hypercharge gauge coupling g′ from the SU(2)_L coupling g.');
            }
            return mk('Primed Reference Frame', 'Denotes coordinates, states, or post-transition quantities evaluated in a transformed or primed frame.');
        }

        // 3. '0' Disambiguation (Temporal 4-Vector Component vs. Neutral Particle vs. Zeroth-Order vs. Baseline Reference)
        if (sym === '0') {
            if (/\\omega_3\^0/.test(latex)) {
                return mk('Lane–Emden Zero-Boundary Constant', 'Identifies the canonical n = 3 Lane–Emden polytropic derivative invariant ω₃⁰ ≈ 2.01824.');
            }
            if (/\(a\^\\dagger\)\^0/.test(latex)) {
                return mk('Zeroth Operator Power', 'Zero exponent mapping an operator to the identity operator (Â⁰ = Î).');
            }
            if (isSubOnly) {
                if (/\\oplus/.test(latex) && /_\{1\/6\}|_\{-2\/3\}/.test(latex)) {
                    return mk('Zero Weak Hypercharge', 'Denotes vanishing U(1)_Y weak hypercharge quantum number (Y = 0) for a singlet representation.');
                }
                return mk('Initial or Ground-State Reference', 'Denotes baseline evaluation at initial time, rest configuration, vacuum, or ground state.');
            }
            const isNeutralParticle =
                parents.some(p => ['\\pi', 'Z', 'D', 'n'].includes(p)) ||
                (parents.includes('K') && /\\to|\\rightarrow|\\bar\{K\}|K_L|K_S|\|K\^0/.test(latex) && effectiveDomain !== 'relativity');
            if (isNeutralParticle) {
                return mk('Electrically Neutral State', 'Indicates zero net electric charge (Q = 0) on the hadron or gauge boson.');
            }
            if (parents.some(p => ['H', '\\mathcal{L}', 'G', 'S'].includes(p)) && !/d\^3x|d\^4x|\\eta_\{00\}/.test(latex)) {
                return mk('Unperturbed Zeroth-Order Term', 'Denotes the baseline non-interacting (zeroth-order) operator prior to perturbation corrections.');
            }
            return mk('Temporal Four-Vector Component', 'Zeroth contravariant spacetime index (μ = 0) representing the timelike component (e.g., x⁰ = ct, P⁰ = E/c, J⁰ = cρ).');
        }

        // 4. '+' and '-' Disambiguation (Causal Cones, Parity, One-Sided Limits, Bell States, Horizons/Ladders, Electric Charge)
        if (sym === '+' || sym === '-') {
            const isPlus = sym === '+';
            if (isSubOnly) {
                if (parents.includes('r')) {
                    return mk(
                        isPlus ? 'Outer Event Horizon' : 'Inner Cauchy Horizon',
                        isPlus ? 'Identifies the outer black hole event horizon radius r_+.' : 'Identifies the inner Kerr / Reissner–Nordström Cauchy horizon radius r_-.'
                    );
                }
                return mk(
                    isPlus ? 'Raising Ladder Label' : 'Lowering Ladder Label',
                    isPlus ? 'Identifies a spin, angular-momentum, or helicity raising operator.' : 'Identifies a spin, angular-momentum, or helicity lowering operator.'
                );
            }
            if (parents.some(p => ['I', 'J', '\\dot{J}'].includes(p)) || /\\(?:prec|ll)\b|J\^\+\(|I\^\+\(|J\^-\(|I\^-\(/.test(latex)) {
                return mk(
                    isPlus ? 'Causal Future Cone' : 'Causal Past Cone',
                    isPlus
                        ? 'Denotes the chronological (I⁺) or causal (J⁺) future domain of influence of a spacetime event.'
                        : 'Denotes the chronological (I⁻) or causal (J⁻) past domain of dependence of a spacetime event.'
                );
            }
            if (/J\^\{?P/.test(latex)) {
                return mk(
                    isPlus ? 'Even Intrinsic Parity' : 'Odd Intrinsic Parity',
                    isPlus ? 'Indicates positive spatial inversion parity eigenvalue (P = +1).' : 'Indicates negative spatial inversion parity eigenvalue (P = -1).'
                );
            }
            const isNumericOneSided = /\b[01]\^\s*\{?[+\-]\}?/.test(latex);
            const limitArrowMatch = latex.match(/([A-Za-z\\]+)\s*\\(?:to|rightarrow)\s*([A-Za-z0-9\\]+)(?:_(?:\{[^{}]+\}|[A-Za-z0-9\\]+))?\^\s*\{?[+\-]\}?/);
            const isMatchedVarLimit = Boolean(
                limitArrowMatch &&
                !['\\pi', '\\mu', '\\tau', 'e', 'W'].includes(limitArrowMatch[2]) &&
                (limitArrowMatch[1] === limitArrowMatch[2] || /^[01]$/.test(limitArrowMatch[2]))
            );
            if (isNumericOneSided || isMatchedVarLimit) {
                return mk(
                    isPlus ? 'Upper One-Sided Limit' : 'Lower One-Sided Limit',
                    isPlus ? 'Indicates asymptotic approach from above (positive side, ε → 0⁺).' : 'Indicates asymptotic approach from below (negative side, ε → 0⁻).'
                );
            }
            if (parents.some(p => ['\\Phi', '\\Psi'].includes(p)) || /\|\s*\\(?:Psi|Phi)\^[+\-]/.test(latex)) {
                return mk(
                    isPlus ? 'Symmetric Bell State' : 'Antisymmetric Bell State',
                    isPlus ? 'Selects the even-relative-phase maximally entangled Bell basis state.' : 'Selects the odd-relative-phase singlet/entangled Bell basis state.'
                );
            }
            return mk(
                isPlus ? 'Positive Electric Charge' : 'Negative Electric Charge',
                isPlus ? 'Denotes positive elementary electric charge (+e) carried by a particle or ion.' : 'Denotes negative elementary electric charge (-e) carried by a particle or ion.'
            );
        }

        // 5. 'B' Disambiguation
        if (sym === 'B') {
            if (
                /_A(?![a-zA-Z])|_\{A\}|\^A(?![a-zA-Z])|\^\{A\}|_\{AB\}|\(A,\s*B\)|\[A,\s*B\]/.test(latex) ||
                /(?:\\text|\\mathrm|\\operatorname)?\{?Tr\}?\s*_\{?B\}?/.test(latex) ||
                parents.includes('\\mathcal{H}')
            ) {
                return mk('Subsystem or Endpoint B', 'Labels component subsystem B in a quantum Hilbert space or terminal endpoint B paired with A.');
            }
            if (parents.some(p => ['J', 'j', 'Y', 'n', '\\rho', 'Q'].includes(p)) || /\\bar\{B\}|J\^\\mu_B|j\^\\mu_B|J\^0_B|Baryon|baryon/.test(latex)) {
                return mk('Baryon Number Label', 'Identifies conserved or anomalous baryon-number density, current (J_B^μ), or abundance ratio (Y_B).');
            }
            if (parents.some(p => ['U', '\\Phi', '\\theta', '\\mu', '\\omega'].includes(p)) || /d\\Phi_B|\\Phi_B/.test(latex)) {
                return mk('Magnetic Field Label', 'Associates magnetic energy density (U_B), flux (Φ_B), Bohr magneton, or cyclotron frequency with B.');
            }
            if ((effectiveDomain === 'astrophysics' && /m_B|M_B|A_B/.test(latex)) || (/m_B|M_B/.test(latex) && /\\log_\{?10\}?|d_L|Mpc|\bpc\b|-\s*19\./.test(latex))) {
                return mk('Photometric B-Band Filter', 'Denotes apparent or absolute astronomical magnitude measured in the blue (B) optical passband.');
            }
            if (parents.includes('m') && /m_f/.test(latex)) {
                return mk('Bosonic Sector Label', 'Identifies bosonic mass contributions (m_B) contrasted against fermionic contributions (m_f).');
            }
            if (parents.includes('D') && (effectiveDomain === 'fluid_dynamics' || /D_T|\\nabla\s*\\cdot\s*\\mathbf\{v\}/.test(latex))) {
                return mk('Bulk Longitudinal Mode', 'Identifies compressional bulk diffusion (D_B) along the velocity/polarization divergence.');
            }
            if (parents.includes('k') || /(?<![a-zA-Z\\])k_(?:B(?![a-z])|\{B\}|\{\\(?:text|mathrm)\{B\}\})|Boltzmann/i.test(latex)) {
                return mk('Boltzmann Thermal Label', 'Associates the quantity with Ludwig Boltzmann and microscopic thermal scaling.');
            }
            if (parents.includes('r')) {
                return effectiveDomain === 'astrophysics' || /G\s*M|c_s/.test(latex)
                    ? mk('Bondi Accretion Label', 'Identifies the gravitational Bondi sonic capture radius r_B = 2GM/c_s².')
                    : mk('Bohr Atomic Label', 'Identifies the characteristic atomic Bohr orbital scale.');
            }
            if (parents.some(p => ['F', 'u', 'P', 'p', 'v', 'V', 'E', 'l', '\\ell', '\\tau', 'B'].includes(p))) {
                return mk('Magnetic Field Label', 'Associates force (F_B), energy density (u_B), pressure (P_B), or length scale (ℓ_B) with a magnetic field B.');
            }
            return mk('Subsystem or Regime Label (B)', 'Identifies sector, reservoir, band, or boundary state B.');
        }

        // 6. 'p' Disambiguation
        if (sym === 'p') {
            if (/g_s/.test(latex) && parents.some(p => ['M', 'T', 'V'].includes(p))) {
                return mk('p-Brane Spatial Dimension', 'Specifies the spatial dimensionality p of an extended Dp-brane or p-brane object in string theory.');
            }
            if (parents.some(p => ['l', '\\ell', 't', 'V'].includes(p)) && (/\\hbar/.test(latex) || /l_p/.test(latex))) {
                return mk('Planck Scale Label', 'Evaluates characteristic length, time, or four-volume at the quantum-gravitational Planck scale.');
            }
            if (parents.some(p => ['c', 'C', 'H'].includes(p)) && (/C_v|c_v|F_\{?\\mathrm\{conv\}\}?|\\nabla_T|H_p/.test(latex) || parents.includes('H'))) {
                return mk('Isobaric Pressure Label', 'Denotes heat capacity at constant pressure (C_p, c_p) or pressure scale height (H_p).');
            }
            if (parents.includes('\\omega')) {
                return mk('Plasma Frequency Label', 'Identifies collective electrostatic plasma oscillation frequency ω_p.');
            }
            if (parents.includes('v')) {
                return mk('Phase Velocity Label', 'Identifies constant-phase wavefront propagation speed v_p = ω/k.');
            }
            if (parents.some(p => ['\\sigma', '\\partial', 'a', 'P'].includes(p)) && /\\sigma_x|\\partial_q|a_k|d\^4p/.test(latex)) {
                return mk('Momentum Space Label', 'Indexes conjugate momentum uncertainty (σ_p), symplectic momentum derivative (∂_p), or mode momentum.');
            }
            if (parents.includes('d') && /\\int.*\\frac\{c\}\{H\}/.test(latex)) {
                return mk('Proper Distance Label', 'Identifies cosmological proper radial distance d_p evaluated on a constant-time hypersurface.');
            }
            if (/X_p.*Y_p/.test(latex)) {
                return mk('Primordial Nucleosynthesis Label', 'Denotes primordial Big Bang Nucleosynthesis mass fractions (X_p, Y_p) prior to stellar processing.');
            }
            if (/\\epsilon_\{ipk\}|\\epsilon_\{jpk\}/.test(latex)) {
                return mk('Spatial Tensor Index', 'Dummy spatial coordinate index summed over three-dimensional axes {1, 2, 3}.');
            }
            if (parents.includes('\\Delta') && effectiveDomain === 'astrophysics') {
                return mk('Perturbation Amplitude Label', 'Labels the dimensionless primordial curvature or density perturbation spectrum Δ_p.');
            }
            return mk('Proton Subscript', 'Associates mass (m_p), number density (n_p), lifetime (τ_p), or g-factor with the proton.');
        }

        // 7. 'e' Disambiguation
        if (sym === 'e') {
            if (/\\nu_\{?\\text\{obs\}\}?|a_e\s*\/\s*a_d/.test(latex)) {
                return mk('Emission Epoch Label', 'Denotes source-frame photon frequency or cosmic scale factor at the instant of emission.');
            }
            if (/p_a.*A_e|\\dot\{m\}/.test(latex) && parents.includes('v')) {
                return mk('Nozzle Exit Label', 'Evaluates rocket exhaust velocity (v_e), pressure (p_e), and area (A_e) at the nozzle exit plane.');
            }
            if (/\\omega_e\s*x_e/.test(latex)) {
                return mk('Equilibrium Potential Minimum', 'Evaluates harmonic vibrational frequency (ω_e) and anharmonicity (x_e) about the molecular bond minimum.');
            }
            if (/R_e.*I_e/.test(latex)) {
                return mk('Effective Half-Light Scale', 'Denotes galactic effective half-light radius (R_e) and surface brightness (I_e).');
            }
            if (/\\prod_f.*\\prod_e.*\\prod_v/.test(latex)) {
                return mk('2-Complex Edge Index', 'Enumerates 1-dimensional internal edges (e) of a spin-foam 2-complex.');
            }
            return mk('Electron Subscript', 'Associates mass (m_e), density (n_e), degeneracy pressure (P_e), or lepton number (L_e) with the electron.');
        }

        // 8. 'm', 'l', 'i', 'j', 'k', 'n' Disambiguation
        if (sym === 'm') {
            if (isSupOnly && parents.includes('Y')) {
                return mk('Magnetic Quantum Number', 'Azimuthal angular-momentum projection integer m ∈ {-ℓ, ..., +ℓ} indexing spherical harmonics Y_ℓ^m.');
            }
            if (parents.some(p => ['\\chi', '\\Phi'].includes(p)) && effectiveDomain === 'electromagnetism') {
                return mk('Magnetic Label', 'Identifies magnetic susceptibility (χ_m) or magnetic flux (Φ_m).');
            }
            if (parents.some(p => ['\\rho', '\\dot{\\rho}', '\\Omega'].includes(p)) && effectiveDomain === 'astrophysics') {
                return mk('Matter Component Label', 'Identifies non-relativistic baryonic plus cold dark matter density (ρ_m, Ω_m).');
            }
            if (/\\lambda_m|\\tau_m|R_m|V_m|C_m/.test(latex) && effectiveDomain === 'thermodynamics') {
                return mk('Membrane Label', 'Associates electrotonic length (λ_m), time constant (τ_m), or potential (V_m) with a cell membrane.');
            }
            if (hasSumOrProd) {
                return mk('Summation Index', 'Dummy discrete summation index enumerating eigenstates or microstates.');
            }
            return mk('Discrete Eigenstate Index', 'Integer index enumerating stationary quantum eigenstates, modes, or Markov states.');
        }
        if (sym === 'l') {
            if (/D_\{ls\}|z_l/.test(latex)) {
                return mk('Gravitational Lens Label', 'Evaluates angular-diameter distance (D_l) or cosmological redshift (z_l) at the foreground gravitational lens.');
            }
            if (effectiveDomain === 'quantum_mechanics' && parents.some(p => ['a', 'g', 'm', 'y'].includes(p))) {
                return mk('Charged Lepton Label', 'Indexes properties (mass m_l, Yukawa coupling y_l, magnetic anomaly a_l) of a charged lepton.');
            }
            return mk('Spatial Tensor Index', 'Coordinate index enumerating manifold or metric tensor components.');
        }
        if (sym === 'I') {
            if (hasSumOrProd || parents.includes('R') || parents.includes('Z') || parents.includes('M')) {
                return mk('Nuclear or Ion Center Index', 'Uppercase summation index (I) enumerating nuclei, lattice ions, or subsystem centers.');
            }
            return mk('Subsystem or Block Index (I)', 'Uppercase index enumerating composite blocks or nuclear sites.');
        }
        if (sym === 'i') {
            if (isSubOnly && parents.includes('m') && /m_g/.test(latex)) {
                return mk('Inertial Mass Label', 'Distinguishes inertial resistance to acceleration (m_i) from gravitational mass (m_g).');
            }
            if (isSubOnly && !hasSumOrProd && /_f\b|_\{f\}|_\{fi\}|_\{if\}/.test(latex)) {
                return mk('Initial State Label', 'Evaluates the quantity in the initial pre-transition or incoming state (paired with final state f).');
            }
        }
        if (sym === 'i' || sym === 'j') {
            if (isSupOnly) {
                return mk('Contravariant Spatial Index', `Contravariant coordinate or tangent-space component index (${sym} ∈ {1, 2, 3} or {1, ..., n}).`);
            }
            if (hasSumOrProd) {
                return mk('Summation Index', `Discrete summation index (${sym}) running over degrees of freedom, particles, or basis states.`);
            }
            return mk('Component or Particle Index', `Discrete index (${sym}) enumerating vector/tensor components, generalized coordinates, or particles.`);
        }
        if (sym === 'k') {
            if (isSupOnly) {
                return mk('Contravariant Coordinate Index', 'Contravariant coordinate or tensor index enumerating manifold components.');
            }
            if (hasSumOrProd) {
                return mk('Summation Index', 'Dummy summation index running over modes, Kraus/Lindblad channels, or degrees of freedom.');
            }
            if (parents.some(p => ['\\epsilon', 'n', 'a', 'c', 'u', '\\omega'].includes(p)) && !parents.includes('q') && !parents.includes('\\dot{q}')) {
                return mk('Wavevector or Mode Index', 'Labels discrete eigenmodes, Bloch/quasiparticle momentum states, or principal axes.');
            }
            return mk('Generalized Coordinate Index', 'Discrete index enumerating generalized coordinates, momenta, or coupled degrees of freedom.');
        }
        if (sym === 'n') {
            if (/p_\{n\+1\}|\\theta_\{n\+1\}|x_\{n\+1\}/.test(latex)) {
                return mk('Discrete Iteration Step', 'Integer step index enumerating successive iterations of a discrete dynamical map.');
            }
            if (hasSumOrProd) {
                return mk('Summation Index', 'Dummy summation index enumerating discrete energy eigenstates, perturbative orders, or modes.');
            }
            return mk('Quantum Eigenstate Index', 'Principal or discrete state quantum number enumerating stationary eigenstates and energy levels.');
        }

        // 9. Greek Modifiers (\mu, \nu, \alpha, \beta, \gamma, \delta, \rho, \sigma, \lambda, \kappa, \tau)
        if (sym === '\\gamma') {
            if (parents.some(p => ['m', 'n', '\\rho', 'E', '\\Gamma'].includes(p))) {
                return mk('Photon Subscript', 'Associates mass bound (m_γ), cosmological number density (n_γ), or energy density with photons.');
            }
            return mk('Spacetime Tensor Index', 'Covariant or contravariant coordinate index enumerating 4D spacetime dimensions (0, 1, 2, 3).');
        }
        if (sym === '\\delta') {
            if (parents.includes('\\mu') && effectiveDomain === 'astrophysics') {
                return mk('Declination Coordinate Label', 'Denotes astrometric proper motion (μ_δ) projected along celestial declination δ.');
            }
            return mk('Spacetime Tensor Index', 'Coordinate index enumerating four-dimensional spacetime curvature or tensor components.');
        }
        if (sym === '\\tau') {
            if (/\\ell\s*=|L_\{?\\tau\}?|\\nu_\\tau/.test(latex) || parents.includes('L')) {
                return mk('Tau Lepton Flavour', 'Identifies the third-generation tau lepton flavour sector (τ).');
            }
            return mk('Spacetime Tensor Index', 'Covariant or contravariant coordinate index enumerating spacetime tensor components.');
        }
        if (sym === '\\sigma') {
            if (/c_\{i\\sigma\}|c_\{j\\sigma\}|\\uparrow|\\downarrow/.test(latex) || effectiveDomain === 'condensed_matter') {
                return mk('Spin Projection Index', 'Discrete electronic spin index (σ ∈ {↑, ↓}) enumerating spin-up and spin-down states.');
            }
            return mk('Spacetime Tensor Index', 'Lorentz or Riemannian coordinate index enumerating spacetime dimensions (0, 1, 2, 3).');
        }
        if (sym === '\\mu' || sym === '\\nu') {
            if (/\\Delta L_\{?\\mu\}?|\\nu_\\mu/.test(latex) && !parents.includes('\\partial') && !parents.includes('D')) {
                return mk('Muon Lepton Flavour', 'Identifies the second-generation muon lepton flavour sector (μ).');
            }
            return mk('Lorentz Spacetime Index', `Four-dimensional spacetime coordinate index (${sym} ∈ {0, 1, 2, 3}) summed under the Einstein convention.`);
        }
        if (sym === '\\alpha' || sym === '\\beta') {
            if (sym === '\\alpha' && parents.includes('H') && effectiveDomain === 'astrophysics') {
                return mk('Balmer-Alpha Line Label', 'Identifies the n = 3 → 2 hydrogen Balmer-α optical spectral transition (656.28 nm).');
            }
            if (parents.includes('h') && /e\^\{2\\omega\}/.test(latex)) {
                return mk('Worldsheet Coordinate Index', `Two-dimensional string worldsheet tangent coordinate index (${sym} ∈ {0, 1}).`);
            }
            if (hasSumOrProd && sym === '\\alpha') {
                return mk('Discrete Species or Label Index', 'Summation index enumerating constituent particle species, subsystems, or basis generators.');
            }
            return mk('Spacetime Tensor Index', `Covariant or contravariant coordinate index (${sym} ∈ {0, 1, 2, 3}) in tensor calculus and relativity.`);
        }
        if (sym === '\\rho' || sym === '\\lambda' || sym === '\\kappa') {
            return mk('Spacetime Tensor Index', `Lorentz or affine-connection coordinate index (${sym} ∈ {0, 1, 2, 3}) enumerating spacetime dimensions.`);
        }

        // 10. Single-letter internal/fermion superscripts & subsystem labels (a, b, c, d, r, s, A, C, M, N)
        if (sym === 'c' || sym === 'C') {
            if (sym === 'C' || parents.some(p => ['u', 'd', 'e', '\\psi', '\\nu', 'q', 'l'].includes(p))) {
                return mk('Charge Conjugation Marker', 'Denotes the charge-conjugated spinor field mapping particles to antiparticles (ψ^c = C ψ̄^T).');
            }
            return mk('Adjoint Gauge Index', 'Internal Lie-algebra generator index (e.g., c ∈ {1, ..., 8} for SU(3) gluons) in non-Abelian gauge theory.');
        }
        if (sym === 'a' || sym === 'b') {
            if (parents.some(p => ['A', 'F', 'G', 'W', 'T', '\\lambda', '\\tau', 'X'].includes(p)) || /f\^\{abc\}/.test(latex)) {
                return mk('Adjoint Gauge Index', `Internal Lie-algebra generator or color index (${sym}) enumerating non-Abelian gauge fields.`);
            }
            return mk('Internal Tensor Index', `Tangent-space, frame, or internal symmetry index (${sym}).`);
        }
        if (sym === 'd') {
            if (parents.includes('Y') || /Y\^u|Y_\{ij\}\^d/.test(latex)) {
                return mk('Down-Quark Sector Label', 'Identifies the Yukawa coupling matrix (Y^d) governing down-type quark masses.');
            }
            return mk('Adjoint Gauge Index', 'Internal Lie-algebra generator index in non-Abelian gauge interactions.');
        }
        if (sym === 'A') {
            if (/_B|\^B/.test(latex)) {
                return mk('Subsystem A Label', 'Labels component subsystem A in a composite bipartite quantum state or initial endpoint A.');
            }
            return mk('Internal Subsystem Label', 'Indexes subsystem or representation sector A.');
        }
        if (sym === 'V' && isSubOnly) {
            return mk('Isochoric (Constant Volume)', 'Indicates a thermodynamic partial derivative or heat capacity evaluated at constant volume V.');
        }
        if (sym === 'P' && isSubOnly) {
            if (/\\omega_\{R,P\}|B_1\s*[+\-]\s*B_0/.test(latex)) {
                return mk('Spectroscopic P-Branch Label', 'Identifies rotational-vibrational transitions with angular-momentum change ΔJ = -1.');
            }
            return mk('Isobaric (Constant Pressure)', 'Indicates a thermodynamic partial derivative or heat capacity evaluated at constant pressure P.');
        }
        if (sym === 'N' && isSubOnly && (parents.includes(')') || /\)\s*_\{[^}]*\bN\b/.test(latex))) {
            return mk('Constant Particle Number', 'Indicates a thermodynamic derivative evaluated at fixed total particle number N.');
        }
        if (sym === 'L' && isSubOnly && (/P_\{L,R\}|\\psi_\{L,R\}|\\gamma[\^_]5|_[LR],|,[LR]\}/i.test(latex) || effectiveDomain === 'quantum_mechanics')) {
            return mk('Left-Handed Chirality Label', 'Projects onto the left-handed Weyl spinor chirality eigenspace.');
        }
        if (sym === 'R') {
            if (/P_\{L,R\}|\\psi_\{L,R\}|\\gamma[\^_]5|Yukawa|_[LR],|,[LR]\}/i.test(latex)) {
                return mk('Right-Handed Chirality Label', 'Projects onto the right-handed Weyl spinor chirality eigenspace.');
            }
            if (/\\omega_\{R,P\}|B_1\s*[+\-]\s*B_0/.test(latex)) {
                return mk('Spectroscopic R-Branch Label', 'Identifies rotational-vibrational transitions with angular-momentum change ΔJ = +1.');
            }
            if (/COP|T_C|T_H/.test(latex)) {
                return mk('Refrigerator Cycle Label', 'Identifies coefficient of performance evaluated for heat removal from the cold reservoir.');
            }
            return mk('Reference or Right-Sector Label (R)', 'Qualifies the parent quantity with reference scale, right-moving mode, or radial sector R.');
        }
        if (/^[rsMN]$/.test(sym)) {
            return mk(`Internal Mode or Sector Index (${sym})`, `Discrete index (${sym}) enumerating normal modes, helicity states, or internal symmetry sectors.`);
        }

        // 11. Parenthesized superscripts (0), (1), (2), ...
        if (/^\(([0-9]+)\)$/.test(sym)) {
            const ord = sym.slice(1, -1);
            if (ord === '0') {
                return mk('Unperturbed Zeroth-Order Label', 'Denotes the baseline unperturbed reference quantity prior to interaction corrections.');
            }
            if (parents.includes('R') && (ord === '2' || ord === '3' || ord === '4')) {
                return mk(`Intrinsic Manifold Dimension (${ord})`, `Specifies the ${ord}-dimensional worldsheet, hypersurface, or spacetime manifold on which the intrinsic Ricci curvature R^(${ord}) is evaluated.`);
            }
            if (parents.includes('g') && /\\tau|\(0\)/.test(latex)) {
                return mk(`${ord === '1' ? 'First' : 'Second'}-Order Coherence Degree`, `Specifies the ${ord}-photon intensity/field correlation order g^(${ord})(τ) in quantum optics.`);
            }
            if (parents.includes('H') && /\(x\)/.test(latex)) {
                return mk(`Hankel Function Kind (${ord})`, `Selects the Hankel cylindrical wave function of the ${ord === '1' ? 'first' : 'second'} kind H_ν^(${ord})(x).`);
            }
            if (parents.includes('\\sigma') || /GHZ|\\sigma_/.test(latex)) {
                return mk(`Qubit Subsystem Label (${ord})`, `Identifies the ${ord}-th spin-½ particle or qubit register on which the Pauli operator acts.`);
            }
            return mk(`Perturbation Order (${ord})`, `Labels the ${ord}-th order term in a perturbative or nonlinear susceptibility expansion.`);
        }

        // 12. Multi-letter hedged qualifiers & homogeneous tensor index tuples
        if (sym === 'rec') {
            if (parents.some(p => ['v', 'u'].includes(p))) {
                return mk('Cosmological Recession', 'Denotes Hubble-flow recession velocity v_rec = H₀ d of an extragalactic source.');
            }
            if (/I_\{sf\}/.test(latex)) {
                return mk('Post-Glitch Recovery', 'Denotes pulsar crust-superfluid relaxation recovery timescale τ_rec.');
            }
            return mk('Cosmic Recombination', 'Evaluated at the cosmological recombination epoch (z_rec ≈ 1100) when neutral hydrogen formed.');
        }
        if (sym === 'rel') {
            if (/\\tanh|c\^2|\\gamma/.test(latex)) {
                return mk('Relativistic Regime', 'Includes special-relativistic Lorentz invariance (v/c comparable to unity).');
            }
            return mk('Relative Motion', 'Evaluated between two interacting bodies or frames (e.g., v_rel = v₁ - v₂).');
        }
        if (sym === 'eq') {
            if (/\\Omega_m|\\Omega_r|z_\{?eq\}?/.test(latex)) {
                return mk('Matter–Radiation Equality', 'Evaluated at the cosmological epoch z_eq where matter and radiation energy densities were equal.');
            }
            return mk('Thermal or Chemical Equilibrium', 'Evaluated in detailed-balance thermodynamic, mechanical, or chemical equilibrium.');
        }
        if (sym === 'sph') {
            if (/\\Gamma|M_W|\\alpha_w|T/.test(latex) && effectiveDomain === 'quantum_mechanics') {
                return mk('Electroweak Sphaleron', 'Identifies non-perturbative SU(2)_L electroweak sphaleron barrier transitions.');
            }
            return mk('Spherical Geometry', 'Evaluated for a spherically symmetric volume, radius, or harmonic configuration.');
        }
        if (sym === 'in') {
            if (/\(d\/dt\)_\{in\}|\(d\/dt\)_\{rot\}/.test(latex)) {
                return mk('Inertial Reference Frame', 'Evaluates time derivatives or forces with respect to a non-rotating inertial frame.');
            }
            return mk('Input or Incoming State', 'Denotes incoming asymptotic scattering states or input work/flux entering a system.');
        }
        if (sym === 'out') {
            return mk('Outgoing or Output State', 'Denotes outgoing asymptotic scattering states or output power leaving a system.');
        }
        if (sym === 'LS') {
            if (parents.includes('D') || /D_L\s*D_S/.test(latex)) {
                return mk('Lens-to-Source Angular Distance', 'Cosmological angular-diameter distance D_LS separating foreground gravitational lens and background source.');
            }
            return mk('Spin–Orbit Coupling', 'Relativistic or nuclear interaction coupling orbital angular momentum L to intrinsic spin S (L · S).');
        }
        if (sym === 'rev') {
            if (/\\gamma\^4|\\epsilon_0\s*R|\\varepsilon_0\s*R/.test(latex) && parents.includes('E')) {
                return mk('Per Orbital Revolution', 'Evaluates radiative synchrotron energy loss ΔE_rev per complete circular turn.');
            }
            return mk('Reversible Thermodynamic Transfer', 'Quasi-static equilibrium heat transfer δQ_rev = T dS with zero internal entropy generation.');
        }
        if (sym === 'red') {
            if (parents.includes('\\chi') || /\\chi\^2/.test(latex)) {
                return mk('Reduced Chi-Squared (Per DOF)', 'Goodness-of-fit statistic normalized by degrees of freedom ν.');
            }
            return mk('Reduced Subsystem State', 'Obtained by tracing out environmental degrees of freedom or quotienting by a symmetry group.');
        }
        if (sym === 'cf') {
            if (/\\tilde\{\\Phi\}|\\mathbf\{g\}_\{cf\}|\\Phi_\{cf\}/.test(latex) && !/\\omega\s*\\times/.test(latex)) {
                return mk('Conformal Metric Sector', 'Evaluates rescaled gravitational potential or field in conformal geometry.');
            }
            return mk('Centrifugal Frame Term', 'Identifies outward inertial force or potential in a rotating reference frame.');
        }
        if (sym === 'sym') {
            if (parents.includes('S') && /\\delta\^2/.test(latex)) {
                return mk('Nuclear Symmetry Energy', 'Isospin-asymmetry energy cost S_sym(ρ) penalizing neutron–proton imbalance δ = (N - Z)/A.');
            }
            return mk('Symmetric Unbroken Sector', 'Identifies the symmetry-preserving part of a Lagrangian, state, or tensor.');
        }
        if (sym === 'BC' || sym === 'AC') {
            if (parents.some(p => ['d', '\\tau', 's', 'L'].includes(p)) && /_\{AB\}/.test(latex)) {
                return mk(`Endpoint Interval (${sym})`, `Evaluates metric distance or proper-time interval along the segment connecting ${sym[0]} and ${sym[1]}.`);
            }
            if (sym === 'AC' && effectiveDomain === 'electromagnetism' && !/_\{AB\}|_\{BC\}/.test(latex)) {
                return mk('Alternating Current (AC)', 'Time-periodic sinusoidal steady-state electrical regime.');
            }
            return mk(`Bipartite Subsystem Pair (${sym})`, `Joint Hilbert space or quantum correlation shared between subsystems ${sym[0]} and ${sym[1]}.`);
        }
        if (/^(?:Li|Rj|Lj|Ri|iL|jR|iR|jL)$/.test(sym)) {
            const isLeft = sym.includes('L');
            const genIdx = sym.replace(/[LR]/, '');
            if (sym === 'Li' && !/\\psi|\\bar|Rj|y_\{ij\}/.test(latex) && /X_\{Li\}|He|H/.test(latex)) {
                return mk('Lithium Isotope Label', 'Associates abundance or nuclear cross-section with lithium (Z = 3).');
            }
            return mk(
                `${isLeft ? 'Left' : 'Right'}-Handed Generation Index (${sym})`,
                `Composite chiral (${isLeft ? 'L' : 'R'}) and fermion family index (${genIdx}) in Yukawa interactions.`
            );
        }
        if (sym === 'ij' || sym === 'ji' || sym === 'jk' || sym === 'kl' || sym === 'ik') {
            if (parents.some(p => ['r', 'd', 'V', 'W'].includes(p)) && !parents.includes('\\delta') && !parents.includes('g')) {
                return mk(`Pairwise Particle Indices (${sym})`, `Enumerates interacting particle or state pairs (${sym[0]}, ${sym[1]}).`);
            }
            if (parents.some(p => ['Y', 'V', 'U'].includes(p)) && effectiveDomain === 'quantum_mechanics') {
                return mk(`Flavour Matrix Indices (${sym})`, `Enumerates generation row and column entries (${sym[0]}, ${sym[1]}) of a Yukawa or mixing matrix.`);
            }
            return mk(`Rank-2 Tensor Indices (${sym})`, `Enumerates matrix or rank-2 spatial tensor components (${sym[0]}, ${sym[1]}).`);
        }
        if (sym === 'mn' || sym === 'nm') {
            return mk(`State Transition Indices (${sym})`, `Enumerates discrete quantum eigenstates or Markov transition rates between state ${sym[0]} and state ${sym[1]}.`);
        }
        if (sym === 'ab') {
            if (/f\^\{a|\\delta\^\{ab\}|D_\\mu\^\{ab\}/.test(latex)) {
                return mk('Adjoint Lie-Algebra Indices (ab)', 'Enumerates internal non-Abelian gauge-group generator components (a, b).');
            }
            if (/\\omega_\\mu\^\{ab\}|\\gamma_a\\gamma_b/.test(latex)) {
                return mk('Local Lorentz Frame Indices (ab)', 'Enumerates orthonormal tetrad / tangent-space spinor frame components (a, b).');
            }
            return mk('Induced Manifold Tensor Indices (ab)', 'Enumerates tangent-space or worldsheet metric/field components (a, b).');
        }
        if (sym === 'ijk') {
            if (/\\epsilon|\\varepsilon/.test(latex)) {
                return mk('Levi-Civita Permutation Indices (ijk)', 'Three-dimensional antisymmetric permutation indices (i, j, k ∈ {1, 2, 3}).');
            }
            return mk('Rank-3 Tensor Indices (ijk)', 'Enumerates third-rank tensor or nonlinear susceptibility components (i, j, k).');
        }
        if (sym === 'lm') {
            return mk('Spherical Harmonic Indices (lm)', 'Degree l and azimuthal order m indexing spherical harmonic multipole modes Y_lm(θ, φ).');
        }
        if (sym === 'qp' || sym === 'pq') {
            return mk(`Phase-Space Coordinates (${sym})`, 'Canonical configuration (q) and conjugate momentum (p) phase-space variables.');
        }
        const REAL_TENSOR_INDEX_TUPLES = new Set([
            'ij', 'ji', 'ik', 'ki', 'jk', 'kj', 'kl', 'lk', 'il', 'li', 'jl', 'lj',
            'ii', 'jj', 'kk', 'll', 'mm', 'nn', 'pp', 'qq', 'rr', 'ss',
            'lm', 'ml', 'mn', 'nm', 'pq', 'qp', 'rs', 'sr', 'kq', 'qk',
            'ab', 'ba', 'bc', 'cb', 'ac', 'ca', 'cd', 'dc', 'ad', 'da', 'bd', 'db',
            'ijk', 'jki', 'kij', 'ikj', 'jik', 'kji', 'jpk', 'ipk', 'ijkl', 'abcd', 'ade'
        ]);
        if (REAL_TENSOR_INDEX_TUPLES.has(sym)) {
            if (/^([ijklmnpqrsabcd])\1$/.test(sym)) {
                return mk(`Contracted Diagonal Indices (${sym})`, `Repeated index pair (${sym[0]}, ${sym[0]}) denoting diagonal elements or Einstein trace summation.`);
            }
            return mk(`Tensor Component Indices (${sym})`, `Composite index tuple (${sym.split('').join(', ')}) enumerating tensor, spinor, or matrix components.`);
        }

        return null;
    }
};

if (typeof window !== 'undefined') {
    window.ExplainerTokenizer = ExplainerTokenizer;
    if (window.EquationExplainer) {
        Object.assign(window.EquationExplainer, ExplainerTokenizer);
    }
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ExplainerTokenizer;
}
