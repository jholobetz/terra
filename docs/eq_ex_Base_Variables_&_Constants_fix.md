# 🔬 Equation Explainer — Base Variables, Constants & Modifiers Disambiguation Specification

> **Document Status**: Active Architectural Audit & Remediation Specification  
> **Document Reference**: `docs/eq_ex_Base_Variables_&_Constants_fix.md`  
> **Related References**: [`CLAUDE.md`](../CLAUDE.md), [`docs/roadmap.md`](roadmap.md), [`docs/conventions.md`](conventions.md), [`public/js/equation_explainer.js`](../public/js/equation_explainer.js), [`public/js/explainer_tokenizer.js`](../public/js/explainer_tokenizer.js), [`public/js/explainer_dictionary.js`](../public/js/explainer_dictionary.js), [`scripts/maintenance/audit_ambiguity.js`](../scripts/maintenance/audit_ambiguity.js)

---

## 1. Executive Summary & What Is Already Operational

The Equation Explainer (`/physics/equation-explainer`) deconstructs mathematical expressions into three left-column panels in [`app/views/physics/equation_explainer.php`](../app/views/physics/equation_explainer.php):
1. **Base Variables & Constants** (`#symbols-list`) — **Hardened & Live (`0` ambiguous fallbacks across `15,614` sharded formulas)**
2. **Mathematical & Logical Operators** (`#operators-list`) — **Operational**
3. **Subscripts, Superscripts & Modifiers** (`#modifiers-list`) — **Next Target for Context-Aware Disambiguation (`4,466` formulas / `6,158` modifier rows)**

### Summary of Completed Base Variables & Constants Hardening (`commits 889920f71` $\to$ `62fcf2397`)
Before addressing Modifiers, the **Base Variables & Constants** pipeline was upgraded from a flat symbol dictionary into a multi-tier contextual resolver backed by [`scripts/maintenance/audit_ambiguity.js`](../scripts/maintenance/audit_ambiguity.js):
* **4-Layer Formula & Prose Manifold Closure (`15,614` total formulas)**:
  * **Layer 1**: Repaired `620+` corrupted TeX/MathML/invisible-Unicode shard formulas and aligned `122` Relativity/QFT cards to East-Coast `(-, +, +, +)` conventions.
  * **Layer 2**: Added collision-guarded secondary AST normalization (`buildSecondaryLatexCandidates()`, `isSafeFlippedMatch()`, and memoized `getCanonicalLatexIndex()`) in [`LatexSanitizer.php`](../app/logic/LatexSanitizer.php) and [`PhysicsService.php`](../app/logic/PhysicsService.php).
  * **Layer 3**: Upgraded `synthesizeFormulaExplanation()` across 12 AST operator families, added bare function-head inheritance (`a(t) \to a`, `\rho(x) \to \rho`), and added algebraic variable-pairing overrides (`\psi^\dagger\psi`, `\operatorname{Tr}(\rho^2)`, `\nabla S`, `dq \wedge dp`, `\Phi_B`, `A_\mu^a T^a`).
  * **Layer 4**: Resolved `19` notation variants directly to existing canonical cards and authored `30` curated Platinum textbook cards (`15,584 \to 15,614`, `100.0%` Rich & Complete in `fixlineage`).
* **Unit-Vector Preservation, Tuple Inheritance & Single-Symbol Guards (`commit 62fcf2397`)**:
  * Preserved bold spatial unit vectors (`\hat{\mathbf{r}}`, `\hat{\mathbf{n}}`, `\hat{\mathbf{x}}`, `\hat{\mathbf{y}}`, `\hat{\mathbf{z}}`, `\hat{\mathbf{k}}`, `\hat{\boldsymbol{\theta}}`, `\hat{\boldsymbol{\phi}}`) distinct from scalar magnitudes (`r`, `n`, `\theta`) and allowed co-existing vector/scalar `officialVariables` (`\mathbf{r}` + `r`).
  * Added indexed-to-tuple family inheritance (`q_i \to q`, `p_i \to p`, `\dot{q}_i \to \dot{q}`) and analytical-mechanics / electrodynamic-radiation dynamic overrides so $H(q, p, t)$ and $L(q, \dot{q}, t)$ never mislabel $q$ as *Electric Charge* or leave $p$ unlocked.
  * Added `LatexSanitizer::isStandaloneSingleSymbol()` so standalone symbol URLs (`?latex=r`, `a`, `p`, `q`, `\hat{\mathbf{r}}`) route to `renderSymbolExplanation()` rather than colliding with `r_-`, `A^\mu`, or `\ell_P`.

---

## 2. Empirical Audit of `Subscripts, Superscripts & Modifiers` (`15,614` Sharded Formulas)

Executing the live Equation Explainer dissector across all `15,614` sharded formulas reveals **`4,466` formulas** producing **`6,158` modifier rows** (`5,371` from `modifierGlossary`, `769` from `compositional_modifier`, `11` from `dictionary`, `7` from `database`). Four concrete structural flaws currently degrade this panel:

### Flaw 1 — Position-Blind & Parent-Blind Collisions (`_X` vs. `^X`, Wrong Parent Variable)
In [`explainer_tokenizer.js`](../public/js/explainer_tokenizer.js) (`subscriptModRegex` and `superscriptModRegex`), `_` and `^` are stripped into bare strings and looked up in a flat, context-free `modifierGlossary[symbol]` in [`explainer_dictionary.js`](../public/js/explainer_dictionary.js). Subscript and superscript meanings collide across domains:

| Modifier Token | Current Hardcoded Label | Live Misclassified Examples in Shards | True Contextual Meaning |
| :--- | :--- | :--- | :--- |
| **`T`** | `"Matrix Transpose"` | $L_{\text{Edd}} = \frac{4\pi G M_{\text{BH}} m_p c}{\sigma_T}$ (`_T` subscript)<br/>$m_{\text{eff}} = \sum \|p_T\| + E_T^{\text{miss}}$ (`_T` subscript)<br/>$\kappa_T = -\frac{1}{V}\left(\frac{\partial V}{\partial P}\right)_T$ (`_T` subscript) | **Thomson** ($\sigma_T$), **Transverse** ($p_T, E_T$), or **Isothermal** ($\kappa_T, \chi_T$) — *only* superscript `^T` / `^\top` is **Matrix Transpose**! |
| **`0`** | `"Neutral Charge"` (*"carries no electric charge"*) | $V^\mu = (V^0, \mathbf{V})$, $\eta_{00}A^0 B^0$<br/>$r_s = \int_0^{t_{rec}} c_s(t)\,dt / a(t)$<br/>$E_n^{(0)}, \hat{H}^0$ | **Temporal (Zeroth) Spacetime Component** ($V^0, A^0$), **Lower Integration Bound** ($\int_0$, should not be a modifier!), or **Unperturbed / Zeroth-Order** — *only* particle species ($K^0, Z^0, \pi^0, B^0, D^0, n^0$) denote **Neutral Electric Charge**. |
| **`+` / `-`** | `"Positive / Negative Charge"` | $S_\pm, J_\pm, L_\pm$<br/>$r_\pm = M \pm \sqrt{M^2 - a^2}$<br/>$\|\Psi^\pm\rangle, \|\Phi^\pm\rangle$<br/>$x \to 0^+$ | **Raising / Lowering Ladder**, **Outer / Inner Horizon** ($r_\pm$), **Even / Odd Parity / Bell State**, or **One-Sided Limit** (charge applies to particles/ions $e^\pm, \pi^\pm, W^\pm, \mu^\pm$). |
| **`p`** | `"Planck / Proton Subscript"` | $C_p, H_p$<br/>$\omega_p$<br/>$v_p$ | **Constant Pressure / Isobaric** ($C_p, c_p, H_p$), **Plasma** ($\omega_p$), **Phase** ($v_p$), **Proton** ($m_p, \mu_p$), or **Planck** ($\ell_p, M_p, t_p$). |
| **`m`** | `"Summation Index"` | $\chi_m = M/H$, $\mathbf{B} = -\nabla\Phi_m$<br/>$\Omega_m, \rho_m$<br/>$\psi_{nlm}, Y_\ell^m$ | **Magnetic** ($\chi_m, \Phi_m$), **Matter** ($\Omega_m, \rho_m$), or **Magnetic Quantum Number** ($Y_\ell^m, \psi_{nlm}$). |
| **`i`** | `"Summation Index"` | $m_i = m_g$ (equivalence principle)<br/>$E_i \to E_f$, $\theta_i = \theta_r$ | **Inertial** ($m_i$ paired with $m_g$), **Initial / Incident** ($E_i, \theta_i$ paired with $f$ or $r$), vs. **Summation / Enumeration Index** ($\sum_i, q_i, p_i$). |
| **`\gamma`, `\alpha`** | `"Spacetime Index / Tensor Index"` | $m_\gamma < 10^{-18}\text{ eV}$, $n_\gamma, \rho_\gamma$<br/>$F(H_\alpha)$ | **Photon** ($m_\gamma, n_\gamma, \rho_\gamma$) and **Balmer-$\alpha$ Spectral Transition** ($H_\alpha$) vs. **Lorentz / Tensor Index** ($\partial_\gamma, \Gamma^\alpha_{\mu\nu}$). |

### Flaw 2 — Redundant "Double-Explaining" of Atomic Compound Symbols
`subscriptModRegex` currently scans the **raw unstripped `latex` string** *before* atomic constants (`k_B`, `m_e`, `\varepsilon_0`, `\mu_0`, `N_A`), integral limits (`\int_0^t`), or resolved compound variables (`E_k`, `V_{ud}`) are consumed:
* In $E_k \approx k_B T$, **Base Variables & Constants** already renders `E_k` (*Kinetic Energy*) and `k_B` (*Boltzmann Constant*), yet **Modifiers** also emits `k` (*"Summation Index / State Index"* — wrong!) and `B` (*"Boltzmann Subscript"* — redundant!).

### Flaw 3 — Hedged `"A / B"` Slash Definitions (`2,000+` Rows Across `21` Glossary Entries)
Instead of determining which meaning applies in the active equation, `21` entries in `modifierGlossary` return ambiguous two-way slash labels:
* `rec` (`"Recombination / Recession"` — $19\times$): $t_{rec}, z_{rec}$ (*Cosmic Recombination*) vs. $v_{rec}$ (*Cosmological Recession*).
* `rel` (`"Relative / Relativistic"` — $19\times$): $\mathbf{u}_{rel}, \mathbf{v}_{rel}, \mathbf{r}_{rel}$ (*Relative*) vs. $E_{rel}, \gamma_{rel}, T_{rel}$ (*Relativistic*).
* `eq` (`"Equilibrium / Equality"` — $17\times$): $1 + z_{eq} = \Omega_m/\Omega_r$ (*Matter–Radiation Equality*) vs. $T_{eq}, x_{eq}, r_{eq}$ (*Thermodynamic / Mechanical Equilibrium*).
* `sph` (`"Sphaleron / Spherical"` — $11\times$): $E_{sph} \approx 2M_W/\alpha_w$ (*Electroweak Sphaleron*) vs. $V_{sph}, R_{sph}$ (*Spherical*).
* `k` ($136\times$) & `n` ($201\times$) (`"Summation Index / State Index"`): `\sum_k, \sum_n` (*Summation Dummy Index*) vs. $\psi_n(x), E_n, \epsilon_k$ (*Quantum / Mode Eigenstate Index*) vs. $p_{n+1} = p_n$ (*Discrete Iteration Step*).
* `ij` ($251\times$) (`"Pairwise / Rank-2 Tensor Indices"`): $\gamma_{ij} dx^i dx^j, \sigma_{ij}, I_{ij}$ (*Rank-2 Tensor / Metric Component Indices*) vs. $r_{ij}, V(r_{ij})$ (*Pairwise Particle Indices*).
* `ab` ($50\times$) (`"Internal / Worldsheet Tensor Indices"`): $g_{ab} = \partial_a X^\mu \partial_b X^\nu \eta_{\mu\nu}$ (*Induced Worldsheet / Manifold Tangent Indices*) vs. $\delta^{ab}, f^{abc}, T^a$ (*Lie-Algebra Adjoint Indices*).

### Flaw 4 — `769` Robotic `"X Subscript Qualifier"` Tautologies
Any 2+-letter subscript absent from `modifierGlossary` hits lines `1843–1851` of [`equation_explainer.js`](../public/js/equation_explainer.js) and renders as `"Rot Subscript Qualifier"`, `"BH Subscript Qualifier"`, `"Ch Subscript Qualifier"`, `"Deg Subscript Qualifier"`, `"Free Subscript Qualifier"`, `"Pec Subscript Qualifier"`, `"Fict Subscript Qualifier"`, `"Pl Subscript Qualifier"`, etc.:
* Top occurrences across shards: `rot` ($10$), `info` ($9$), `frame` ($9$), `new`/`old` ($9$), `red` ($9$), `BH` ($9$), `fict` ($7$), `off` ($7$), `Ch` ($7$), `jet` ($6$), `inertial` ($6$), `conf` ($6$), `deg` ($6$), `em` ($6$), `cf` ($6$), `gen` ($5$), `cold`/`hot` ($5$), `NR` ($5$), `recoil` ($5$), `QM` ($5$), `pec` ($5$), `free` ($5$), `Pl` ($5$).

---

## 3. Proposed 4-Part Cleanup Architecture

Mirroring the multi-tier contextual pipeline that cleaned up **Base Variables & Constants**, the **Modifiers** section should be upgraded across four coordinated layers:

### Part 1 — Structural Provenance Tracking (`position` + `parents`) & Pre-Consumption Hygiene
1. **Strip Non-Modifier Bounds & Atomic Constants First**:
   * Exclude `\int_{a}^{b}`, `\oint_C`, `\lim_{x \to 0}`, and `\sum_{i=0}^{N}` numeric bounds (`0`, `1`, `\infty`) so integration/summation limits never leak into Modifiers as `"Neutral Charge"`.
   * Consume atomic physical constants (`k_B`, `\varepsilon_0`, `\mu_0`, `N_A`, `\mu_B`, `\mu_N`, `a_0`) before extracting modifiers.
2. **Attach Provenance Metadata to Every Modifier Token**:
   * Track `{ symbol, type: 'modifier', positions: Set<'sub'|'sup'>, parents: Set<string> }` during tokenization (e.g., `T` in `\sigma_T` carries `positions: {'sub'}, parents: {'\\sigma'}`, while `T` in `\mathbf{R}^T` carries `positions: {'sup'}, parents: {'R'}`).
3. **Deduplicate Against Resolved Base-Variable Compounds**:
   * **Design Option A (Recommended — Crisp Non-Redundant Panel)**: Suppress redundant modifier rows (`B`, `0`, `k`, `rad`) when every occurrence of that subscript/superscript in the equation belongs to a compound variable/constant *already* rendered as its own row in **Base Variables & Constants** (`k_B`, `\varepsilon_0`, `E_k`, `\mathbf{E}_{rad}`), while keeping genuine shared indices (`i` in `\sum_i p_i \dot{q}_i`, `\mu` in `\partial_\mu A^\mu`), tensor indices, and operator/frame superscripts (`\dagger`, `*`, `'`, `^T`).
   * **Design Option B (Educational Qualifier Breakdown)**: Suppress atomic constant subscripts (`B` in `k_B`, `0` in `\varepsilon_0, \mu_0, a_0`, `A` in `N_A`) and operator bounds (`\int_0`), while keeping word qualifiers like `rad` visible in Modifiers as a notation glossary.

### Part 2 — Context-Disambiguated Modifier Resolver (`resolveContextualModifier(tok, latex, domain)`)
Replace flat `modifierGlossary[symbol]` lookup with deterministic `(positions, parents, latex, domain)` disambiguation rules:
1. **Strict Subscript vs. Superscript Partition**:
   * Superscript-only meanings (`^T, ^\top` $\to$ *Matrix Transpose*; `^* , ^\ast` $\to$ *Complex Conjugate*; `^\dagger` $\to$ *Hermitian Adjoint*; `^\circ` $\to$ *Standard Thermodynamic State*; `^\prime, '` $\to$ *Transformed / Primed Frame or Coordinate*) never fire on subscripts (`_T`).
   * Subscript `_T` resolves via `(parents, latex, domain)` to *Thomson Scattering* ($\sigma_T$), *Transverse Component* ($p_T, E_T, k_T$), or *Isothermal (Constant-Temperature)* ($\kappa_T, \chi_T, C_T$).
2. **Disambiguate `0`, `+`, `-` by Attachment Class**:
   * `^0`: 4-vector/tensor parents ($x^0, V^0, A^0, P^0, J^0, U^0, p^0$) $\to$ *Temporal (Zeroth) Contravariant Component*; perturbation/Hamiltonian parents ($\hat{H}^0, E_n^{(0)}, \psi_n^{(0)}$) $\to$ *Unperturbed (Zeroth-Order) Term*; neutral hadrons/bosons ($K^0, \bar{K}^0, Z^0, \pi^0, B^0, D^0, n^0$) $\to$ *Electrically Neutral State*.
   * `^\pm` vs. `_\pm`: subatomic particles/ions ($e^\pm, \mu^\pm, \tau^\pm, \pi^\pm, K^\pm, W^\pm, H^\pm$) $\to$ *Positive / Negative Electric Charge*; angular-momentum/spin/ladder operators ($S_\pm, J_\pm, L_\pm, I_\pm, \sigma_\pm, a_\pm$) $\to$ *Raising / Lowering Ladder*; Kerr/Reissner–Nordström radii ($r_\pm$) $\to$ *Outer / Inner Horizon*; quantum kets ($|\Psi^\pm\rangle, |\Phi^\pm\rangle$) $\to$ *Symmetric / Antisymmetric Parity State*.
3. **Disambiguate Single-Letter & Greek Subscripts (`p, m, e, i, k, n, \gamma, \alpha, \beta`)**:
   * Check explicit summation/product binding (`\sum_i, \sum_k, \sum_n, \sum_m`) $\to$ *Summation Dummy Index* vs. free state/mode index (*Quantum / Mode Eigenstate Index*).
   * Check canonical physical parent pairings: `m_i` (with $m_g$) $\to$ *Inertial*, $X_i \leftrightarrow X_f$ $\to$ *Initial*, $\chi_m / \Phi_m \to$ *Magnetic*, $\Omega_m / \rho_m \to$ *Matter*, $C_p / H_p \to$ *Isobaric (Constant Pressure)*, $\omega_p \to$ *Plasma*, $v_p \to$ *Phase*, $m_\gamma / n_\gamma / \rho_\gamma \to$ *Photon*, $H_\alpha \to$ *Balmer-$\alpha$ Line*.
4. **Un-Slash All `21` Hedged `"A / B"` Glossary Entries**:
   * Resolve `rec`, `rel`, `eq`, `sph`, `in`, `out`, `ij`, `ji`, `ab`, `\mu`, `\nu`, `\alpha`, `\beta`, `\gamma`, `\delta` into single, unambiguous contextual labels.

### Part 3 — Expand Domain Qualifier Vocabulary (Eliminating the `769` `"Subscript Qualifier"` Tautologies)
Add curated physics definitions for multi-letter qualifiers across all 12 hubs (`rot`, `vib`, `trans`, `BH`, `Ch`, `Edd`, `Pl`, `deg`, `free`, `bound`, `fict`, `cf`, `cor`, `pec`, `QM`, `NR`, `UR`, `recoil`, `hot`, `cold`, `frame`, `info`, `red`, `gen`, `em`, `jet`, `inertial`, `new`, `old`, `off`, `conf`, `bi`, `erase`, `miss`, etc.).

### Part 4 — Permanent Zero-Ambiguity Enforcement in `audit_ambiguity.js`
Extend [`scripts/maintenance/audit_ambiguity.js`](../scripts/maintenance/audit_ambiguity.js) and [`tests/test_cas_badging.py`](../tests/test_cas_badging.py) to audit modifier rows across all `15,614` sharded formulas, hard-failing on:
1. Any subscript resolved to a superscript-only operation (e.g., `_T` $\to$ `"Matrix Transpose"`),
2. Any `0`, `+`, or `-` resolved to `"Neutral / Positive / Negative Charge"` outside particle/ion contexts,
3. Any un-resolved `"A / B"` hedged slash label or raw `"X Modifier"` fallback.
