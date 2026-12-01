# Platform Sign, Metric & Unit Convention Charter

This document defines the **canonical mathematical conventions** across all 14 curriculum hubs, 256 formula shards, multi-step derivations, symbolic CAS validators, and interactive workbenches in **Terra Physics Lab**.

Because Terra is a single connected mathematical manifold (*"Describing How It All Connects"* — [`docs/mandate.md`](mandate.md)) wired together by a unified Derivation Lineage DAG (`app/config/formula_derivation_graph.json`), symbols such as $\eta_{\mu\nu}$, $ds^2$, $p^\mu p_\mu$, $\Box$, and $F^{\mu\nu}$ must carry **one unambiguous algebraic meaning** across Special Relativity, General Relativity, Cosmology, Covariant Electrodynamics, and Quantum Field Theory.

---

## 1. Global Metric Signature: East Coast `(-, +, +, +)`

Terra adopts the **spacelike ("mostly-plus" / East Coast) Lorentzian signature** globally across all domains (following Misner–Thorne–Wheeler, Wald, Carroll, Griffiths *Introduction to Electrodynamics* 4th ed. §12.3, Weinberg, and Srednicki *Quantum Field Theory*):

$$\eta_{\mu\nu} = \eta^{\mu\nu} = \operatorname{diag}(-1, +1, +1, +1)$$

### Spacetime Line Elements & Causal Classification
* **Minkowski Line Element**:
  $$ds^2 = \eta_{\mu\nu}\,dx^\mu dx^\nu = -c^2 dt^2 + dx^2 + dy^2 + dz^2 = -c^2 dt^2 + d\mathbf{x}^2$$
* **Proper Time Along Timelike Worldlines** ($ds^2 = -c^2 d\tau^2$):
  $$c^2 d\tau^2 = -ds^2 = c^2 dt^2 - d\mathbf{x}^2 > 0$$
  *(Note: $c^2 d\tau^2 = c^2 dt^2 - d\mathbf{x}^2$ is signature-invariant because proper time $\tau$ is real for physical clocks; only the sign of $ds^2$ depends on signature.)*
* **Causal Intervals**:
  * **Timelike**: $ds^2 < 0$
  * **Lightlike (Null)**: $ds^2 = 0$
  * **Spacelike**: $ds^2 > 0$
* **Curved Spacetime Benchmarks**:
  * **Schwarzschild Metric** ($r_s = 2GM/c^2$):
    $$ds^2 = -\left(1 - \frac{r_s}{r}\right)c^2 dt^2 + \left(1 - \frac{r_s}{r}\right)^{-1} dr^2 + r^2 d\Omega^2$$
  * **FLRW Cosmological Metric**:
    $$ds^2 = -c^2 dt^2 + a^2(t)\left[\frac{dr^2}{1 - kr^2} + r^2 d\Omega^2\right]$$

---

## 2. Four-Vectors, Contractions & Differential Operators

With contravariant spacetime coordinates $x^\mu = (ct, \mathbf{x})$:

| Quantity | Contravariant ($V^\mu$) | Covariant ($V_\mu = \eta_{\mu\nu}V^\nu$) | Lorentz Invariant Norm |
| :--- | :--- | :--- | :--- |
| **Four-Position** | $x^\mu = (ct, \mathbf{x})$ | $x_\mu = (-ct, \mathbf{x})$ | $x^\mu x_\mu = -c^2 t^2 + |\mathbf{x}|^2$ |
| **Four-Velocity** | $U^\mu = \gamma(c, \mathbf{v})$ | $U_\mu = \gamma(-c, \mathbf{v})$ | $U^\mu U_\mu = -c^2$ |
| **Four-Momentum** | $p^\mu = (E/c, \mathbf{p})$ | $p_\mu = (-E/c, \mathbf{p})$ | $p^\mu p_\mu = -(E/c)^2 + |\mathbf{p}|^2 = -m^2 c^2$ |
| **Four-Current** | $J^\mu = (c\rho, \mathbf{J})$ | $J_\mu = (-c\rho, \mathbf{J})$ | $\partial_\mu J^\mu = \partial_t \rho + \nabla\cdot\mathbf{J} = 0$ |
| **Four-Potential** | $A^\mu = (\Phi/c, \mathbf{A})$ | $A_\mu = (-\Phi/c, \mathbf{A})$ | $\partial_\mu A^\mu = \frac{1}{c^2}\partial_t\Phi + \nabla\cdot\mathbf{A} = 0$ *(Lorenz gauge)* |
| **Four-Gradient** | $\partial^\mu = \left(-\frac{1}{c}\partial_t, \nabla\right)$ | $\partial_\mu = \left(+\frac{1}{c}\partial_t, \nabla\right)$ | $\Box \equiv \partial_\mu \partial^\mu = -\frac{1}{c^2}\partial_t^2 + \nabla^2$ |

> [!IMPORTANT]
> Note that the discrete **Parity Operator** as a mixed $(1,1)$ linear transformation on coordinates $x'^\mu = P^\mu{}_\nu x^\nu = (+ct, -\mathbf{x})$ has matrix $P^\mu{}_\nu = \operatorname{diag}(+1, -1, -1, -1)$ independent of the metric signature.

---

## 3. Electromagnetic Units & Covariant Electrodynamics

1. **SI Units ($\varepsilon_0, \mu_0$) by Default**:
   * All electrodynamics, optics, plasma, and relativistic field equations use **SI units** ($\nabla\cdot\mathbf{E} = \rho/\varepsilon_0$, $c^2 = 1/(\varepsilon_0\mu_0)$, Larmor power $P = \frac{\mu_0 q^2 a^2}{6\pi c} = \frac{q^2 a^2}{6\pi\varepsilon_0 c^3}$, magnetic pressure $P_{\mathrm{mag}} = \frac{B^2}{2\mu_0}$).
   * Historical **CGS-Gaussian** equivalents (such as $P = \frac{2 q^2 a^2}{3 c^3}$ or $P_{\mathrm{mag}} = \frac{B^2}{8\pi}$ in high-energy astrophysics) may appear **only** when explicitly labeled `(Gaussian Units)` or `(CGS-Gaussian Units)` in their formula title and equation annotation, and never as an unlabeled substitute for the SI card.

2. **Covariant Maxwell & Potential Equations under `(-, +, +, +)`** *(Griffiths 4th ed. §12.3)*:
   * **Field Strength Tensor**:
     $$F_{\mu\nu} = \partial_\mu A_\nu - \partial_\nu A_\mu, \qquad F^{\mu\nu} = \partial^\mu A^\nu - \partial^\nu A^\mu = \begin{pmatrix} 0 & E_x/c & E_y/c & E_z/c \\ -E_x/c & 0 & B_z & -B_y \\ -E_y/c & -B_z & 0 & B_x \\ -E_z/c & B_y & -B_x & 0 \end{pmatrix}$$
     giving $F^{0i} = +E^i/c$, $F_{0i} = -E^i/c$, and $F_{\mu\nu}F^{\mu\nu} = 2\left(\mathbf{B}^2 - \mathbf{E}^2/c^2\right)$.
   * **Covariant Inhomogeneous Maxwell Equation** *(watch index order!)*:
     $$\partial_\nu F^{\mu\nu} = \mu_0 J^\mu \qquad \Longleftrightarrow \qquad \partial_\mu F^{\mu\nu} = -\mu_0 J^\nu$$
     *(Verification for $\mu=0$: $\partial_i F^{0i} = \frac{1}{c}\nabla\cdot\mathbf{E} = \frac{\rho}{c\varepsilon_0} = \mu_0 c\rho = \mu_0 J^0$.)*
   * **Lorenz-Gauge Wave Equation for $A^\mu$**:
     $$\Box A^\mu = -\mu_0 J^\mu \qquad \left(\Box \equiv \partial_\nu\partial^\nu = -\frac{1}{c^2}\partial_t^2 + \nabla^2\right)$$
     *(Static limit $\partial_t = 0$: $\nabla^2(\Phi/c) = -\mu_0(c\rho) \implies \nabla^2\Phi = -\rho/\varepsilon_0$, recovering repulsive Coulomb electrostatics.)*
   * **Maxwell Lagrangian Density with Sources**:
     $$\mathcal{L}_{\mathrm{EM}} = -\frac{1}{4\mu_0} F_{\mu\nu}F^{\mu\nu} + J^\mu A_\mu = \frac{\varepsilon_0}{2}\mathbf{E}^2 - \frac{1}{2\mu_0}\mathbf{B}^2 - \rho\Phi + \mathbf{J}\cdot\mathbf{A}$$
   * **Covariant Lorentz Four-Force**:
     $$f^\mu = \frac{dp^\mu}{d\tau} = q F^{\mu\nu} U_\nu$$

---

## 4. Relativistic Quantum Mechanics, QFT & Standard Model *(Srednicki Convention)*

Under `(-, +, +, +)` (with natural units $\hbar = c = 1$ noted explicitly where used):

* **Real & Complex Scalar Fields (Klein–Gordon)**:
  $$\mathcal{L} = -\frac{1}{2}\eta^{\mu\nu}\partial_\mu\phi\,\partial_\nu\phi - \frac{1}{2}m^2\phi^2 = +\frac{1}{2}\dot{\phi}^2 - \frac{1}{2}|\nabla\phi|^2 - \frac{1}{2}m^2\phi^2$$
  $$\left(\Box - m^2\right)\phi = 0 \quad (\text{natural units}), \qquad \left(\Box - \frac{m^2 c^2}{\hbar^2}\right)\phi = 0 \quad (\text{SI})$$
  *Feynman propagator Green's function*: $(-\Box + m^2 - i\epsilon) D_F(x - y) = \delta^4(x - y)$, equivalently $(\Box - m^2 + i\epsilon) D_F(x - y) = -\delta^4(x - y)$ (depending on $D_F$ prefactor convention; kinetic operator is always $\Box - m^2$).
* **Massive Vector Bosons (Proca) & Abelian Higgs**:
  $$\mathcal{L} = -\frac{1}{4}F_{\mu\nu}F^{\mu\nu} - (D_\mu\phi)^\dagger(D^\mu\phi) - V(\phi), \qquad \left(\Box - m_A^2\right)A^\mu = 0$$
  where $-(D_\mu\phi)^\dagger(D^\mu\phi) = +|D_0\phi|^2 - |\mathbf{D}\phi|^2$ ensures positive kinetic energy and generates the canonical Proca mass term $-\frac{1}{2}m_A^2 A_\mu A^\mu = +\frac{1}{2}m_A^2 A_0^2 - \frac{1}{2}m_A^2|\mathbf{A}|^2$.
* **Clifford Algebra & Dirac Spinors** *(Hermitian $\gamma^0$, $(\gamma^0)^2 = +I_4$, $(\gamma^i)^2 = -I_4$)*:
  $$\{\gamma^\mu, \gamma^\nu\} = -2\eta^{\mu\nu} I_4$$
  $$\mathcal{L}_{\mathrm{Dirac}} = \bar{\psi}\left(i\gamma^\mu \partial_\mu - m\right)\psi, \qquad \left(i\gamma^\mu \partial_\mu - m\right)\psi = 0 \quad \text{or} \quad \left(i\hbar\gamma^\mu \partial_\mu - mc\right)\psi = 0$$
  *(Squaring verification: $(i\hbar\gamma^\mu\partial_\mu + mc)(i\hbar\gamma^\nu\partial_\nu - mc)\psi = \left[-\frac{\hbar^2}{2}\{\gamma^\mu,\gamma^\nu\}\partial_\mu\partial_\nu - m^2c^2\right]\psi = \hbar^2\left(\Box - \frac{m^2c^2}{\hbar^2}\right)\psi = 0$.)*

---

## 5. Intra-Page Coherence & Literature Bridge Rule

1. **Zero Silent Flips**: Every subtopic's `hero_math`, inline HTML `<svg data-tex="...">` prose, attached `formula_ids`, and multi-step `derivation_steps` MUST adhere strictly to `(-, +, +, +)` and SI units from top to bottom.
2. **Pedagogical Comparison Notes Allowed When Explicit**: Gateway articles (`minkowski-metric`, `klein-gordon-equation`, `dirac-equation`, `index-lowering-operation`) may explicitly mention the West-Coast `(+,-,-,-)` convention used in particle-physics texts (e.g., Peskin & Schroeder, PDG) provided it is explicitly contrasted in prose and never silently mixed into unmarked formulas or derivations.
3. **Automated CI Enforcement**: Enforced continuously by `tests/test_convention_charter.py`.
