# 🔬 Terra Physics Lab — Outside-In Evaluation Plan (`docs/carbon_eval.md`)

> **Status**: Proposed Evaluation Blueprint (Read-Only Audit Phase)  
> **Created**: 2026-11-28  
> **Platform North Star**: *"Describing How It All Connects"* ([`docs/mandate.md`](mandate.md))  
> **Core Principle**: **Exhaustive Deterministic Sweeps First $\to$ Focused Adversarial Agents Second** (Zero repo mutations until findings are reviewed and prioritized)

---

## 1. Why Built-In CI Alone Is Not Enough

Existing automated suites (`scripts/assess`, `composer test`, `pytest`, `integrity_shield.py`) enforce **internal structural shape** (valid JSON schemas, balanced LaTeX braces, topological link counts, shard hash sync). Because those tests were authored alongside the features they guard, they suffer from **author's blind-spot coupling**.

Recent issues caught *despite* 100% green CI prove why an independent outside-in evaluation is essential:
* `time-dependent-schrodinger-equation` tagged as **Philosophy of Physics** due to last-write-wins topic iteration.
* `cas_verified` evaluating to `0` across all `15,583` graph nodes due to a schema key mismatch (`overall_valid` vs `is_homogeneous`).
* `heisenberg-uncertainty-principle` listing unrelated laws (*Stefan–Boltzmann radiative cooling*, *Fine-Tuning*) as derived children.
* `/physics/correspondence-workspace` throwing `ReferenceError: simTime is not defined` and blanking its canvas at runtime.
* `PhysicsController::constants()` reading `notation.json` instead of `constants.json`.
* `/physics/equation-explainer` displaying `Proof + CAS ✓` badges on 4 Launchpad cards where `cas_verified` was `False`.

To catch physical falsehoods, silent frontend runtime bugs, convention clashes, and broken learner journeys without live human testers, we combine **100%-coverage local deterministic probes** with **4 isolated, blank-context specialist agents**.

---

## 2. Phase 1: Exhaustive Deterministic Sweeps (0 Subagents, 100% Coverage)

Agents are poor at scanning 15,583 formulas or 1,704 articles without sampling. Phase 1 uses local tools installed in `.venv` (`playwright 1.65.2` headless Chromium, `scipy 1.18.1`, `sympy 1.14.0`, `numpy 2.5.4`, `mpmath 1.3.0`) and system binaries (`node v24.18.0`, `php 8.6.0`, `curl`) to scan **100% of the repository** and emit exact anomaly lists for Phase 2:

### 1A. External Ground-Truth Cross-Check (`scipy.constants` & PDG)
* Cross-verify every numerical value, order of magnitude, and SI unit in `app/config/content/constants.json`, `constant`-typed entries in `app/config/content/notation.json`, and embedded `PHYSICS_CONSTANTS` usage against SciPy's built-in official NIST CODATA database (`scipy.constants`).

### 1B. Frontend JS Syntax & Headless Smoke Harness (`node v24.18.0`)
* Run `node --check` across every `.js` file in `public/js/` and `public/js/simulations/`.
* Execute a lightweight Node VM + DOM-stub smoke harness over all **17 simulation scripts** and **10 Lab Tool scripts** to detect undeclared globals (like `simTime`), unguarded `MathJax.typesetPromise` calls, `NaN`/`Infinity` state initialization, and missing DOM selector guards.

### 1C. Deep-Link, `#anchor`, & Query-Parameter Hydration Crawler (`PHP` + `Python`)
* Verify end-to-end contract parity for every URL emitted by [`app/logic/LabToolsLauncher.php`](../app/logic/LabToolsLauncher.php): confirm that every query parameter (`?preset=...`, `?regime=...`, `?law=...`, `?id=...`) is actually parsed and handled by the target view/JS controller.
* Crawl all internal `#anchor` links pointing into `/physics/constants`, `/physics/symbols`, and subtopic sections to ensure 0 dead fragment targets.

### 1D. Symbolic Proof & Lineage Anomaly Extractor (`sympy 1.14.0` + `Python`)
* Scan all **104** multi-step proofs (`derivation_steps`) to flag steps where symbols vanish/appear without explanation, LaTeX fails SymPy parsing, or LHS/RHS dimensions shift across steps.
* Extract the remaining suspect cross-domain heuristic edges in `app/config/formula_derivation_graph.json` (e.g., `philosophy-of-physics` $\to$ core physics, or zero-shared-symbol cross-domain `DERIVED_FROM` edges) into a concrete review manifest.

### 1E. Headless Chromium Runtime, Layout & Simulation Sweep (`playwright 1.65.2` in `.venv`)
* Visit **all 10 Lab Tools**, **all 17 Simulations**, the **12 Pillar Hubs**, and sampled subtopics in real headless Chromium at both desktop (`1440×900`) and mobile (`390×844`) viewports.
* Automatically capture uncaught `pageerror` exceptions, `console.error` logs, CSP violations, failed network assets (`4xx`/`5xx`), MathJax SVG render failures, blank/zero-size `<canvas>` or failed WebGL2 contexts, and horizontal viewport overflow (`scrollWidth > innerWidth`).

---

## 3. Phase 2: Four Orthogonal "Outside-In" Specialist Agents

Once Phase 1 produces deterministic anomaly manifests, **4 blank-context specialist subagents** (no shared authoring memory, zero overlap in scope) perform deep semantic, mathematical, and UX evaluation:

| Agent | Persona / Lens | Exact Scope & Deliverables |
| :--- | :--- | :--- |
| **Agent 1: Simulation & Workbench Physics Auditor** | *Computational Physicist & JS/WebGL Engineer* | Line-by-line review of **all 17** `public/js/simulations/*.js`, WebGL shaders, and the 6 interactive workbenches (`legendre_transformer.js`, `noethers_vault.js`, `correspondence_workspace.js`, `anthropic_tuner.js`, `notation_toggle.js`, `cosmic_arena.js`). Checks physical equations of motion, numerical integrators (symplectic/RK4 vs Euler energy drift), unit/parameter labels, canvas resize/lifecycle bugs, and Phase 1B warnings. |
| **Agent 2: Mathematical & Formula Referee** | *Skeptical Graduate Theorist* | Reviews **all 104** `derivation_steps` proofs, flagship hub equations across all 12 domains, and the Phase 1D lineage anomaly manifest. Hunts for subtle prefactor/sign errors ($1/2$, $2\pi$, $4\pi\epsilon_0$, $\pm$), metric signature clashes $(-,+,+,+)$ vs $(+,-,-,-)$, SI vs Gaussian unit mixing, inaccurate `limits_and_boundary` claims, and false `DERIVED_FROM` relationships. |
| **Agent 3: Learner Journey & Encyclopedia Referee** | *Undergraduate Student + Physics Professor* | Walks complete end-to-end learning paths across all 12 pillar hubs (`Hub` $\to$ `Orbital Menu` $\to$ `Subtopic` $\to$ clickable equation $\to$ `Equation Explainer` $\to$ `LabToolsLauncher` bridge). Flags undefined symbols, prose-vs-shard variable mismatches, missing regimes of validity, convention shifts across linked articles, and places where prose obscures rather than illuminates physical intuition. |
| **Agent 4: Unauthenticated Guest, Frontend & Systems Auditor** | *External Public Visitor & Web/Security Engineer* | Evaluates live routes strictly from a non-loopback public guest perspective (`AuthService` guest path, static HTML cache vs dynamic render, CSP/nonce compliance, mobile/narrow-viewport overflow, W3C heading/ARIA hygiene, search & Equation Explainer custom-LaTeX tokenizer edge cases, and shard-to-MariaDB parity). |

*(Optional Interactive Extension)*: Trigger Antigravity's **`/browser`** slash command after Phase 2 if live Chromium visual rendering or interactive canvas click-through verification is desired on specific flagged simulations.

---

## 4. Execution & Deliverable Protocol

1. **Strict Read-Only Evaluation**: Neither Phase 1 scripts (stored in temporary scratch space) nor Phase 2 agents modify any application, shard, or database state during the audit.
2. **Evidence-Backed Findings Only**: Every reported issue must cite an exact file path + line number (or formula ID / route URL), concrete reproduction or mathematical proof of the error, and severity (`P0 Broken / Physically False`, `P1 Misleading / Convention Clash / UX Defect`, `P2 Polish & Depth`).
3. **Consolidated Action Ledger**: Findings from Phase 1 and Phase 2 are deduplicated and synthesized into a single prioritized scorecard so fixes can be approved and executed methodically, one category or tool at a time.


---

# 5. Consolidated Evaluation Findings & Remediation Tracker (2026-11-28)

> **Audit Status**: Completed (100% Read-Only across Phase 1 `1A`–`1E` + Phase 2 Specialist Agents 1–4)  
> **Baseline Verified Clean**:
> * **External Constants (`1A`)**: `24 / 24` constants in [`app/config/content/constants.json`](../app/config/content/constants.json) match `scipy.constants` (NIST CODATA) with `0` numerical discrepancies.
> * **Page-Load Runtime & Mobile Layout (`1B`, `1E`)**: `0` JS syntax errors across `48` scripts; `0` `pageerror` exceptions, `0` `console.error` logs, `0` failed asset fetches, `0` zero-size canvases, and `0` mobile (`390×844`) horizontal overflows across `65` live routes in headless Chromium.
> * **Dual-Layer Row Counts & RBAC**: MariaDB matches disk shards (`15,583` formulas, `1,704` subtopics, `12` hubs, `17` simulations; `256/256` shard hashes synced); external IPs (`X-Forwarded-For`) receive `HTTP 403` on all Studio Admin endpoints; `double-pendulum.js` (RK4), `n-body-orbit.js` (Velocity Verlet), and `spacetime-relativity.js` are physically faithful; newer Phase 5 subtopics read at publication grade.

---

## 🚨 P0 — Critical Defects (Broken Routes, Physically False Engines, & Verification Inflation)

### Group A: Backend `HTTP 500` Crashes, Security Hardening & Search Starvation

- [x] **P0-A1 · Fatal `HTTP 500` on `/physics/api/cas-evaluate?nocache=1`**
  * **Location**: [`app/controllers/PhysicsController.php`](../app/controllers/PhysicsController.php) (`L913-L914`) vs. [`app/logic/AuthService.php`](../app/logic/AuthService.php) (`L66-L101`)
  * **Defect**: Calls undefined `$auth->isCuratorOrAdmin()` (actual method is `$auth->hasRole('curator')`), throwing a fatal `Error` and dropping CSP headers.
- [x] **P0-A2 · Fatal `HTTP 500` Instead of `404` on Mixed-Case / Invalid Topic & Subtopic URLs**
  * **Location**: [`app/controllers/PhysicsController.php`](../app/controllers/PhysicsController.php) (`L1376-L1379`, `L1575-L1578`)
  * **Defect**: `viewTopic()` and `viewSubtopic()` call undefined `$this->renderNotFoundPage(...)` instead of `$this->renderNotFound()`, throwing `BadMethodCallException` on e.g. `/physics/topic/Quantum-Physics`.
- [x] **P0-A3 · Fatal `HTTP 500` in Preview & MariaDB-Outage Fallback via `$this->physicsContent` Auto-Vivification**
  * **Location**: [`app/logic/PhysicsService.php`](../app/logic/PhysicsService.php) (`L87-L98`, `L178-L185`, `L726`, `L755`)
  * **Defect**: Calling `loadFormula()` before `getPhysicsContent()` populates `$this->physicsContent['formula_registry']`, causing `getPhysicsContent()` (`!== null`) to skip loading `topics`/`subtopics` and crash (`GET /physics/equation-explainer?id=euler-lagrange-equations-dcda7a85&preview=1` $\to$ `HTTP 500`).
- [x] **P0-A4 · Unescaped `.innerHTML` Sinks (DOM XSS Gadget via `?search=`) & `strip_tags()` Eating Math Inequalities**
  * **Location**: [`public/js/search_engine.js`](../public/js/search_engine.js) (`L161-L171`, `L222-L259`, `L293-L299`), [`public/js/equation_explainer.js`](../public/js/equation_explainer.js) (`L874-L884`), and [`app/logic/PhysicsService.php`](../app/logic/PhysicsService.php) (`L1649`, `L1706`, `L1734`)
  * **Defect**: Unescaped `title`, `url`, `snippet`, and `equation` injected into `.innerHTML`; server-side `strip_tags()` strips inline `<svg>` leaving broken sentences and eats math text between `$a < b$` and `$c > d$`.
- [x] **P0-A5 · Fail-Open `APP_ENV` Default Enables Tracy Debug Bar & Stack Traces for External XFF Visitors**
  * **Location**: [`app/config/services.php`](../app/config/services.php) (`L65-L75`), [`app/logic/AuthService.php`](../app/logic/AuthService.php) (`L35-L44`)
  * **Defect**: `Debugger::enable(Debugger::Development)` gates on `!$isProductionEnv` rather than `$auth->isLocalDevStudio()`, leaking Tracy Debug Bar and full 500 BlueScreens to external `X-Forwarded-For` IPs if `APP_ENV` is unset.
- [x] **P0-A6 · Formula Autocomplete Starvation (`0` Formulas for 9/10 Flagship Queries)**
  * **Location**: [`app/logic/PhysicsService.php`](../app/logic/PhysicsService.php) (`L1620-L1741`), [`app/views/physics/universe_graph.php`](../app/views/physics/universe_graph.php) (`L328-L331`), [`public/js/equation_explainer.js`](../public/js/equation_explainer.js) (`L843-L866`)
  * **Defect**: `searchContent()` fills `LIMIT 6` from `subtopics` before querying `formulas`. Client-side `type === 'formula'` filtering receives `0` formulas for `"Schrödinger"`, `"Lorentz"`, `"Dirac"`, `"Euler-Lagrange"`, `"Navier-Stokes"`, `"Noether"`, `"Planck"`, `"Schwarzschild"`, and `"Maxwell"`.

---

### Group B: Broken Navigation Bridges & Encyclopedia Symbol/Card Corruptions

- [x] **P0-B1 · Orbital Menu `"📐 Dissect Equation"` Broken on 582 / 648 (`89.8%`) Hub Nodes**
  * **Location**: [`public/js/topic_constellation.js`](../public/js/topic_constellation.js) (`L319`), [`app/views/physics/topic.php`](../app/views/physics/topic.php) (`L252`)
  * **Defect**: Links to `/physics/equation-explainer?id=${slug}` using the **subtopic slug** instead of a formula ID or `?latex=`, failing resolution on `89.8%` of hub nodes and misrouting collisions (e.g., Classical Mechanics `kinetic-energy` loads *Relativistic Kinetic Energy*).
- [ ] **P0-B2 · Systemic Short-String Collision Pollution Across 533 Subtopic Formula Cards**
  * **Location**: `formula_ids` across [`app/config/content/`](../app/config/content/) (`astrophysics.json`, `mathematical-methods.json`, `standard-model.json`, `theoretical-physics.json`, etc.)
  * **Defect**: Short TeX matches (`n=3`, `k=0`, `\gamma=5/3`, `\theta=0`, `d^2=0`, `T\to 0`, `s\to\infty`) attached unrelated domain cards: e.g., `lane-emden-equation` & `white-dwarfs` show *Refractive Index $n=3$* and two duplicate *Number of Fermion Generations* cards; `cmb-flatness` ($k=0$) shows *Zero Kinetic Energy* and *Vanishing Free Surface Current*; `ideal-gas-law` ($\gamma=5/3$) shows *Lorentz Factor for $v=0.8c$*; `superconductivity` shows 5 $T\to 0$ cards including *Hawking Temperature*.
- [x] **P0-B3 · Factual Sign Flip & Hallucinated Identities on Subtopic Formula Cards**
  * **Locations**:
    * `the-rip-clock-72740d3f` (`shard_c0.json:218-220` on `big-rip`): writes $\ddot{a}/a \propto \rho + 3P \to -\infty$ (missing minus sign, missing $1/c^2$, and diverging to $-\infty$ Big Crunch instead of $+\infty$ Big Rip).
    * `volume-dependence-relation` (`shard_1c.json:1024` on `bcs-theory`): mistakes BCS pairing potential $V$ for spatial volume, inventing `"Thermal Volume-Energy Sum Rule"`.
    * `critical-current-displacement-current` (`shard_1d.json:1969-1989` on `tensor-mapping`): labels moment-of-inertia symmetry $I_{jk}=I_{kj}$ as electrical current in Amperes (`"A"`).
    * `equation-motion-coupled-oscillator-2` (`shard_15.json:1433-1436` on `coupled-oscillators`): repeats Particle 1's equation $m\ddot{x}_1 = \dots$ on Particle 2's card.
    * `canonical-commutation-relation-position-momentum` (`shard_5b.json:1305`): labels classical Poisson bracket $\{x,p\}=1$ as a quantum commutator on philosophy articles.
    * `wave-speed-in-medium` (`shard_0e.json:1026` on `higgs-mechanism`): slug hijacked to store Higgs VEV $v = \sqrt{\mu^2/\lambda}$.
- [x] **P0-B4 · ASCII Control-Char Corruptions, Scrambled Symbols & 54 Raw Placeholders on `/physics/symbols`**
  * **Location**: [`app/config/content/notation.json`](../app/config/content/notation.json) (`L212`, `L528-L639`, `L787`, `L1001`, `L1204`)
  * **Defect**: Unescaped TAB/BEL bytes in `\theta_W` (`heta_W`), `\alpha_s` (`lpha_s`), `\alpha(x)` (`lpha(x)`); scrambled concept entries (`mathematical-realism` $\to$ `Stiffness Function p(x)` + *"non-reasonable effectiveness"*, `quarks` $\to$ `Pion Mass`, `gradient-operator` $\to$ `Divergence of Flux`, `electric-field` $\to$ *"source bit"*); and 54 entries rendering `"Aggregated reference variable from formula identities..."`.
- [x] **P0-B5 · Sitewide Hover-Tooltip Hijacking of `\kappa`, `g_{ij}`, and `k` (`k_B` Collision)**
  * **Location**: [`app/views/physics/subtopic.php`](../app/views/physics/subtopic.php) (`L337-L393`) and [`app/logic/VariableAggregator.php`](../app/logic/VariableAggregator.php) (`L29-L67`)
  * **Defect**: Labels **every** $\kappa$ sitewide as a *supergravity gravitino coupling* and every $g_{ij}$ as a *complex Kähler metric*, while `cleanSymbol('k_B')` strips `_B` so Boltzmann's $k_B$ overwrites wavenumber/curvature $k$ (and `T_c -> T`, `v_s -> v`).

---

### Group C: Simulation & Workbench Physics Errors

- [x] **P0-C1 · Maxwell's Demon Gate Is 100% Geometrically Inverted**
  * **Location**: [`public/js/simulations/maxwells-demon.js`](../public/js/simulations/maxwells-demon.js) (`L199`, `L209`, `L272-L303`, `L419-L427`)
  * **Defect**: `gateOpen = false` leaves the `100px` aperture `[160, 260]` wide open; `gateOpen = true` sets `currentOpenTop = currentOpenBottom = 210` (`0px`), slamming the door shut on target molecules while incrementing Landauer memory bits before bounce.
- [x] **P0-C2 · Newton's Orbital Cannon Displays `-Infinity km` Perigee & `SUB-ORBITAL IMPACT` on Hyperbolic Escape**
  * **Location**: [`public/js/simulations/projectile-motion.js`](../public/js/simulations/projectile-motion.js) (`L160-L193`)
  * **Defect**: `r_peri = Infinity * (1 - ecc) = -Infinity` for $e > 1$ (`NaN` at $e=1$), matching `peri_alt < 0` first and making `HYPERBOLIC ESCAPE` unreachable dead code.
- [ ] **P0-C3 · Gravitational Lensing Integrates $2\times$ Wrong GR Deflection ($8GM/c^2b$), $5M$ Photon Sphere, & Zero Einstein Rings**
  * **Location**: [`public/js/simulations/gravitational-lensing.js`](../public/js/simulations/gravitational-lensing.js) (`L218-L236`, `L285`, `L367-L393`, `L509-L528`)
  * **Defect**: Sums both $2M/r^3$ and $3ML^2/r^5$ ($\Delta\theta = 8M/b$, $r_{\text{ph}} = 5M$ vs drawn $3M$ ring) and draws aligned sources as two `6px` dots instead of an Einstein ring.
- [ ] **P0-C4 · Kerr Black Hole WebGL2 Raytracer: Photon Sphere Inside Horizon ($1.85M$), Wrong Bardeen Formula, $10\times$ Under-Scaled Disk $v_\phi$, & Double-$M$ HUD**
  * **Location**: [`public/js/simulations/relativistic-black-hole.js`](../public/js/simulations/relativistic-black-hole.js) (`L407`, `L440-L467`, `L518`, `L576-L625`)
  * **Defect**: Ad-hoc ray force puts $r_{\text{ph}} = 1.85M < 2M$ (faking photon ring via Gaussian glow); `rPhoton` misses factor `2.0` ($2.732M$ vs $3.0M$ at $a=0$); uses angular speed $\Omega_K$ as linear 3-velocity $v_\phi$; appends `" M"` to values already multiplied by `M`.
- [x] **P0-C5 · Noether's Vault Violates Conservation When Symmetry Is Unbroken ($A = 0$) & Renders `J^\mu = J^\mu =`**
  * **Location**: [`public/js/noethers_vault.js`](../public/js/noethers_vault.js) (`L120`, `L310`, `L577`, `L649`, `L740-L786`, `L960-L988`)
  * **Defect**: Drives an $e=0.25$ ellipse at constant $\dot{\theta}$ ($2.78\times$ $L$ oscillation at $A=0$), applies `0.9995` damping to $E$ and $p_x$ at $A=0$, plots static $s^2$ for Lorentz boost, and duplicates `J^\mu =`.
- [x] **P0-C6 · Unified Lab Cockpit (`/physics/lab-tools`): 4/6 Systems Fail SymPy CAS via `\class{scrub-token}`, Noether Gauge Always Broken, Frozen `q=1.0` Telemetry, & Unattenuated Quantum Barrier**
  * **Location**: [`public/js/lab_cockpit.js`](../public/js/lab_cockpit.js) (`L50`, `L118`, `L152`, `L220`, `L617-L621`, `L795`, `L884-L895`, `L1072`, `L1105-L1181`)
  * **Defect**: Sends raw `\class{scrub-token}` wrappers to `/physics/api/cas-evaluate` (`Inhomogeneous Sum` on 4/6 textbook laws); checks `paramSlider.value > 0.1` for Noether breaking (always true); `q = 1.0 || theta1` stuck at `1.00` with `0.5*k*q^2` spring energy across all regimes; Forward Euler on `chaos`; unattenuated Gaussian across quantum barrier.
- [x] **P0-C7 · Double Pendulum Formula in `simulations.json` Is Not a Lagrangian**
  * **Location**: [`app/config/simulations.json`](../app/config/simulations.json) (`L32`)
  * **Defect**: Displays static moment-of-inertia sum `[M L²]` omitting $\dot{\theta}_1, \dot{\theta}_2$, $\frac{1}{2}$, and $-V(\theta_1,\theta_2)$.

---

### Group D: Mathematical Proofs, CAS Verification & Lineage Epistemic Integrity

- [x] **P0-D1 · Canonical `schwarzschild-metric` Stores Flat Minkowski Metric ($M = 0$), Masked by a Hardcoded Bypass**
  * **Location**: `app/config/content/formulas/56/shard_56.json` (`L715`) & [`lib/cas/derivation_prover.py`](../lib/cas/derivation_prover.py) (`L154`)
  * **Defect**: Stores $ds^2 = -c^2dt^2 + dr^2 + r^2d\Omega^2$ ($r_s=0$), hidden by `if m_lhs == "ds2" and c_lhs in ("ds2", "g00", "rs"): return True`.
- [ ] **P0-D2 · Five Multi-Step Proofs Have Explicit Algebraic, Trig, ODE, or Sign Errors** *(Brewster, Hawking, First Friedmann, Gravitational Light Bending & Dirac/Klein-Gordon prose mojibake FIXED in Stage 3; metric-signature convention alignment on Dirac/4-Potential parked for Sign Charter)*
  * **Locations**:
    * **Brewster's Law** (`matrix-math-8b8a3af3`, `shard_ec.json:237` Steps 3–4): writes false $\tan\theta_1 = \tan\theta_2$ and $\sin(\theta_1+\theta_2)\cos(\theta_1-\theta_2)=0 \implies \theta_1+\theta_2=\pi/2$.
    * **Hawking Temperature** (`hawking-temperature-schwarzschild`, `shard_bb.json:1060` Steps 2, 4, 5): surface gravity $\kappa$ off by $c^2$ ($\frac{c^2}{4GM}$ vs $\frac{c^4}{4GM}$) + inhomogeneous near-horizon metric in Step 4.
    * **First Friedmann** (`expansion-clock-26a3aced`, `shard_56.json:2` Steps 5–6): wrong $T_{00}$ power of $c^2$, wrong $-\Lambda c^2 g_{00}$ sign/power, and mass-vs-energy density unit clash.
    * **Gravitational Light Bending** (`geometric-bending-32fd3f54`, `shard_26.json:47` Step 4): writes wrong ODE particular solution $1 + 2\cos^2\phi$.
    * **Dirac & 4-Potential Wave Equations** (`dirac-equation-relativistic` `shard_bb.json:1596`; `unified-wave-3e179f6c` `shard_57.json:264`; `klein-gordon-equation-mass` `shard_06.json:1517`): internal metric-signature sign flips + garbled Unicode in `limits_and_boundary`.
- [ ] **P0-D3 · `derivation_prover.py` Blanket-Passes Operators & Substring RHS Matches**
  * **Location**: [`lib/cas/derivation_prover.py`](../lib/cas/derivation_prover.py) (`L93-L97`, `L149-L154`, `L233`)
  * **Defect**: Forces `is_homogeneous = True` on any step matching `\partial|\nabla|\int|\sum|\hat` and certifies proofs via `or` gate + substring containment.
- [ ] **P0-D4 · `cas_verified` (`10,135` Records) Inflated by 6 Blind Spots (Only `3,478` / `34.3%` Strict-SI Two-Sided Equations)**
  * **Location**: [`lib/cas/cas_engine.py`](../lib/cas/cas_engine.py) (`L377-L403`, `L480-L486`, `L894-L901`, `L974`), [`lib/cas/latex_parser.py`](../lib/cas/latex_parser.py) (`L483`, `L546`, `L666`, `L719-L724`), [`scripts/batch_cas_prover.py`](../scripts/batch_cas_prover.py) (`L214-L246`)
  * **Defect**: `1,614` fail live CAS today (unrevoked tags); `3,065` are bare symbols/arrows (`DIMENSIONAL_EXPRESSION`); `499` pass only via `natural_units`; `428` rewrite `<, >, \propto` to `=`; `763` auto-pass `A=0`; `288` treat unmapped symbols as `1`; `599` drop 3rd+ chained `=` terms; `73` Kelvin/molar formulas labeled `"Dimensionless"`; $E = h\nu$ rejected as `h * n * u`.
- [ ] **P0-D5 · `0 / 5,833` `"cas_verified"` Lineage Edges Verify Parent $\to$ Child Reduction**
  * **Location**: [`scripts/maintenance/audit_lineage_health.py`](../scripts/maintenance/audit_lineage_health.py) (`L274-L280`), [`app/logic/FormulaGraphService.php`](../app/logic/FormulaGraphService.php) (`L80-L81`)
  * **Defect**: 100% were stamped solely from single-child `is_homogeneous == True` (`650` share zero symbols, `614` have `symbol_or_term` parents, Faraday $\leftarrow$ Ampère–Maxwell), bypassing LHI affinity checks and polluting `?verified=1` mode.

---

## ⚠️ P1 — Major Functional, Pedagogical, Convention & Simulation Defects

- [x] **P1-1 · Bell's Inequality** ([`public/js/simulations/bells-inequality.js`](../public/js/simulations/bells-inequality.js)): wraps $\Delta\theta \bmod 90^\circ$ (inverted sign for $[90^\circ, 180^\circ)$), omits $-2\sqrt{2}$ Tsirelson line, snaps `b` slider to `20°` instead of `22.5°`, caps pair rate at 60/s.
- [x] **P1-2 · Wavefunction Tunneling** ([`public/js/simulations/wavefunction-tunneling.js`](../public/js/simulations/wavefunction-tunneling.js)): default $E \approx 0.303 > 2V_0 = 0.30$ flies classically over barrier ($T>95\%$), sponge damper decays $R+T \to 0\%$, `simulations.json` mislabels FDTD leapfrog as Crank–Nicolson.
- [x] **P1-3 · Feynman Path Integral** ([`public/js/simulations/path-integral.js`](../public/js/simulations/path-integral.js)): normalizes by `activePathsCount` (1 surviving path = `100%` probability), re-randomizes on drag, real-time $-V_0$ cannot tunnel.
- [x] **P1-4 · Wave Superposition** ([`public/js/simulations/wave-superposition.js`](../public/js/simulations/wave-superposition.js)): uses identical $k_1 = k_2 = 0.04$ in 1D (zero spatial beats) and scales 2D `y` distance by `scaleX` ($3.5:1$ ellipses).
- [x] **P1-5 · Gauss's Law & Electric Field** ([`public/js/simulations/gauss-law.js`](../public/js/simulations/gauss-law.js), [`public/js/simulations/electric-field.js`](../public/js/simulations/electric-field.js)): Gauss double-counts backward rays & clips neutral dipoles; Electric Field draws zero lines for negative-only charges.
- [x] **P1-6 · Kerr Geodesic Tracer & Vortex Street** ([`public/js/simulations/geodesic-tracer.js`](../public/js/simulations/geodesic-tracer.js), [`public/js/simulations/vortex-street.js`](../public/js/simulations/vortex-street.js)): Geodesic drag unnormalized (`K >= 0` drops launches) & halts at $r_+$ claiming `"IN SINGULARITY"`; Vortex Street omits `x=0` inlet update & inverts Red/Blue vorticity caption.
- [x] **P1-7 · Brownian Motion & Chaotic Pendulum** ([`public/js/simulations/brownian-motion.js`](../public/js/simulations/brownian-motion.js), [`public/js/simulations/pendulum.js`](../public/js/simulations/pendulum.js)): `if (isPlaying = true)` global assignment bug + single-grain $r^2(t)$ labeled as ensemble MSD; `pendulum.js` `#wd-slider` `0.67` vs `0.667` collapses Period-2 attractor + pivot drag offset + missing CSS HiDPI height.
- [x] **P1-8 · Workbench Physics Gaps**:
  * **Legendre Transformer** ([`public/js/legendre_transformer.js`](../public/js/legendre_transformer.js)): `relativistic`, `em_field`, `central_force` pass $V, A_{\text{pot}}$ as scalar constants ($\dot{p}=0$, missing $-\partial V/\partial r$).
  * **Observatory Hero** ([`public/js/observatory_hero.js`](../public/js/observatory_hero.js)): leaves raw `$Re \approx 250$` unrendered on preset click.
  * **Correspondence Workspace** ([`public/js/correspondence_workspace.js`](../public/js/correspondence_workspace.js)): periodic classical wrap vs Dirichlet quantum walls; Liouville cloud ignores cat/squeeze sliders.
  * **Anthropic Tuner** ([`public/js/anthropic_tuner.js`](../public/js/anthropic_tuner.js)): omits $\hbar$ from stellar mass balance & freezes orbit radius over $30,000\times$ $G$ span.
  * **Rosetta Stone** ([`public/js/notation_toggle.js`](../public/js/notation_toggle.js)): Einstein `"Cartan Tetrad"` tab shows kinematic torsion/curvature definitions instead of Einstein's field equation.
- [ ] **P1-9 · Metric Signature & Unit Self-Contradictions Within Same Page**: `minkowski-spacetime` and `schwarzschild-metric` use $(-,+,+,+)$ in prose and $(+,-,-,-)$ in attached formula cards; `larmor-formula` mixes SI, cgs, and mis-titled *Bremsstrahlung* cards; `klein-gordon-equation` opens with spin-$1/2$ Dirac equation.
- [ ] **P1-10 · Off-Topic Boilerplate & Carpet-Bombed `formula_ids`**: `cno-cycle` derives Friedmann cosmology in 3 paragraphs with Friedmann `hero_math`; `early-universe-friedmann-equation` attached to 72 subtopics; `classical-limit` (163×) & `field-equations-bd49b95e` (154×) hijack Orbital Menu governing equations on `hawking-radiation` & `event-horizon`; colloquial titles (`"Energy Pie"`, `"Global Handshake"`) and duplicate cards (`6×` $\mathbf{p}=m\mathbf{v}$ on `four-momentum`).
- [x] **P1-11 · `LabToolsLauncher` Misses Domain Fallbacks on `73.4%` (`1,250 / 1,704`) of Subtopics + Reverse-Substring Bug + Zero Black Hole Raytracer Bridges** ([`app/controllers/PhysicsController.php`](../app/controllers/PhysicsController.php) `L1622`, [`app/logic/LabToolsLauncher.php`](../app/logic/LabToolsLauncher.php) `L449`).
- [x] **P1-12 · `854 / 855` `formula_aliases.json` Entries Return `0` Graph Nodes** ([`app/logic/FormulaGraphService.php`](../app/logic/FormulaGraphService.php) `L56-L74`) + missing `schrodinger-equation` alias.
- [x] **P1-13 · Search Blind Spots & Route Finder Name Resolution**: `1`-char symbols (`"c"`, `"G"`, `"ħ"`) locked out; `constants.json` & `notation.json` excluded from Spotlight search; `formulas.equation` omitted from SQL search; `findDerivationPath("Schrödinger", "Dirac")` picks leaf nodes and fails.
- [x] **P1-14 · Equation Explainer Custom-LaTeX Tokenizer Misclassifications** ([`public/js/explainer_tokenizer.js`](../public/js/explainer_tokenizer.js)): classifies Einstein Field Equations as `thermodynamics` (`R` = Molar Gas Constant, `g` = $9.81\text{ m/s}^2$, `T` = Temperature), strips `\dot|\ddot` before `dotRegex` (dead code), requires invalid `\k_B`, labels $e^{-x^2}$ as Elementary Charge.
- [ ] **P1-15 · Flagship Shard TeX Corruptions, `19` Truncated Equations, Stale DB Sim Titles & `349` `symbol_or_term` Parents** *(Shard TeX/control-char/mojibake corruptions, truncated equations, and stale DB sim titles FIXED in Stages 1 & 3; `349` `symbol_or_term` parents parked for Taxonomy Project)*: `\nu \to` newline+`u` on `amp-re-maxwell-identity-bf5142b0` (62×), stripped `\times`/`^2` on `mhd-induction-relation-fluids-50d163b6`, garbled `⁵B⁻` on `london-equation-8bf340c8`, `19` truncated `equation` fields with full TeX stranded in `latex_equation`/`latex`, stale DB titles on `pendulum`/`projectile-motion`/`n-body-orbit`, and `349` `symbol_or_term` derivation parents.
- [x] **P1-16 · Disk Cache Base-URL Poisoning (`localhost:8000`) & SEO / Soft-404 Gaps**: `public/cache/` lacks canonical host-mismatch invalidation; nonexistent `?id=` on Equation Explainer returns Soft-404 `200`; generic `<title>` across all 15,583 formula pages; non-canonical `/physics` in `sitemap.xml`; disclaimer copy used as homepage `<meta name="description">`.

---

## 🛠️ P2 — Polish, Accessibility & Hygiene

- [x] **P2-1 · 19 Live-DOM W3C Heading Hierarchy Skips (`1E`)**: `h1 → h3 ("Controls")` across all 17 simulation pages ([`app/views/physics/simulation_page.php`](../app/views/physics/simulation_page.php)), JS-injected `h2 → h4` in `noethers_vault.js`, and off-canvas `#curator-drawer` `h1 → h3` on Equation Explainer Launchpad.
- [x] **P2-2 · Orphaned Assets & Minor UI/Link Bugs**: Unused 984-line `public/js/cosmic_arena.js` (`?preset=double_pendulum`), unused 700KB `math.min.js` on `/physics/legendre-transformer`, raw `**...**` Markdown in `double-pendulum.js` & `wave-superposition.js`, `GET /physics/sync` Dev Studio link `404` (`POST`-only route), stale `"16 solvers / 14,666 formulas"` copy on `lab_tools.php`.
- [x] **P2-3 · Formatter, Loop & Taxonomy Polish**: `MathProseFormatter` wrapping years `(1905)` as math, unclamped `rAF` `dt` on `bells-inequality.js` & `spacetime-relativity.js`, unthrottled 60fps static redraws (`electric-field`, `gauss-law`, `path-integral`), double-pendulum bob drag partner sync, N-body slingshot CoM preview offset, `cryogenics-scanning-probe-microscopy` & `particle-detectors-bethe-bloch-calorimetry` filed under Mathematical Methods, and naive substring difficulty badges on hubs.

---

## 6. Proposed 4-Sprint Remediation Plan

| Sprint | Focus | Tracked Items |
| :--- | :--- | :--- |
| **Sprint 1: Backend Reliability, Security, Search, Aliases & Hub Bridges** | Fix all 3 `HTTP 500`s, XSS/Tracy guards, Formula Autocomplete + Search + Aliases, Orbital Menu `Dissect Equation`, `LabToolsLauncher` hub resolution + Kerr Black Hole bridges, cache/SEO/simulation-title parity, and W3C heading skips. | `P0-A1..A6`, `P0-B1`, `P1-11..13`, `P1-15` (sim titles & 19 truncated eqs), `P1-16`, `P2-1..2` |
| **Sprint 2: Proofs, CAS Engine & Lineage Epistemic Truthfulness** | Fix `schwarzschild-metric` + the 5 broken flagship proofs, repair `cas_engine.py` / `latex_parser.py` / `derivation_prover.py` (`h\nu`, `Theta` Kelvin, revoking stale tags, separating `DIMENSIONAL_EXPRESSION` from `HOMOGENEOUS_EQUATION`), separate single-equation homogeneity from parent$\to$child `lineage_confidence`, and reclassify the `349` `symbol_or_term` parents + flagship shard TeX corruptions. | `P0-D1..D5`, `P1-15` (shard TeX & symbol parents) |
| **Sprint 3: Workbench & Simulation Physics Repair + Cosmic Instrument UI** | Fix `lab_cockpit.js`, `noethers_vault.js`, `legendre_transformer.js`, `correspondence_workspace.js`, `anthropic_tuner.js`, `notation_toggle.js`, `explainer_tokenizer.js`, `observatory_hero.js`, then repair & UI-align `/physics/simulations` + each of the **17 simulations one at a time**. | `P0-C1..C7`, `P1-1..8`, `P1-14`, `P2-3` (sim loops) |
| **Sprint 4: Encyclopedia Card, Symbol & Convention Hygiene** | Sanitize `/physics/symbols` `notation.json` (paired with `/physics/symbols` UI upgrade), fix `VariableAggregator` / `subtopic.php` `\kappa`, `g_{ij}`, `k_B` hover collisions, purge the 533 string-collided/carpet-bombed `formula_ids` + 6 broken formula cards, align within-page metric signatures, and tidy taxonomy/prose. | `P0-B2..B5`, `P1-9..10`, `P2-3` (taxonomy/formatter) |

---

## 7. Staged Remediation Status (Stages 1–4B Completed)

- **Stage 1 (`2aeff23a1`)**: Backend `HTTP 500` fixes (`P0-A1..A3`), DOM XSS & Tracy hardening (`P0-A4..A5`), cache `baseUrl` poisoning + SEO/Soft-404/`sitemap.xml` (`P1-16`), 19 truncated shard equations + stray `latex_equation`/`latex` cleanup, DB simulation title sync, and `/physics/sync` POST form.
- **Stage 2 (`4628c92d1`)**: Formula Autocomplete starvation (`P0-A6`), `formula_aliases.json` graph resolution + landmark aliases (`P1-12`), Spotlight 1-char/constants/symbols/`formulas.equation` search + multi-candidate `findDerivationPath()` (`P1-13`), Orbital Menu `"📐 Dissect Equation"` across 633/648 hub nodes (`P0-B1`), `LabToolsLauncher` `$parentSlug` + reverse-substring + Kerr/Lensing bridges (`P1-11`), and Equation Explainer custom-LaTeX tokenizer (`P1-14`).
- **Stage 3 (`51e0c323d`)**: Canonical `schwarzschild-metric` + removing `ds2` prover bypass (`P0-D1`), 4 unambiguous multi-step proofs + Dirac/Klein-Gordon prose mojibake (`P0-D2`), 6 broken subtopic formula cards (`P0-B3`), 1,213 shard control-char TeX escapes + 5 mojibake equations (`P1-15`), `\kappa`/`g_{ij}`/`k_B` hover-tooltip disambiguation (`P0-B5`), and `/physics/symbols` `notation.json` cleanup (`P0-B4`).
- **Stage 4A (`592fdcf12`)**: All 7 workbenches (`P0-C5..C6`, `P1-8`), all unambiguous simulation physics repairs (`P0-C1..C2`, `P0-C7`, `P1-1..7`), W3C heading hierarchy (`P2-1`), orphaned asset cleanup (`P2-2`), and formatter/loop/taxonomy polish (`P2-3`).
- **Stage 4B (`954f1e2d0`)**: One-by-one Cosmic Instrument UI alignment (`docs/universal_ui_theme.md`) verified individually on `localhost:8000` across `/physics/symbols`, `/physics/simulations`, and all 17 individual simulations (`28 / 28` total interactive tools & simulations now `✅ Aligned`).
- **Parked Special-Attention Projects (Next Phase — Detailed in §8 Below)**:
  1. **Project A — Epistemic Verification Taxonomy** (`P0-D3`, `P0-D4`, `P0-D5`, and `349` `symbol_or_term` parents in `P1-15`)
  2. **Project B — Platform Sign & Metric Convention Charter** (`P1-9` and Dirac/4-Potential metric-signature alignment in `P0-D2`)
  3. **Project C — True Kerr & Schwarzschild Null-Geodesic Raytracing** (`P0-C3`, `P0-C4`)
  4. **Project D — Legacy GQS Formula-Card Collision & Carpet-Bombing Audit** (`P0-B2`, `P1-10`)

---

## 8. Special-Attention Projects Blueprint & Execution Order (`B → D → A → C`)

### Project A — Epistemic Verification Taxonomy (`P0-D3`, `P0-D4`, `P0-D5` + `349` `symbol_or_term` Parents)
* **Why It Needs Architectural Care**: `"Verified"` currently conflates four distinct epistemic claims under one green badge, while [`scripts/maintenance/run_project_assessment.py`](../scripts/maintenance/run_project_assessment.py) (`L522`) gates Phase 3 on a raw `cas_verified_count >= 5000` threshold. Tightening the prover without upgrading both the badge taxonomy and the assessment gate would either break CI ratchets or incentivize Goodhart inflation.
* **Live Code Touchpoints**:
  * **Formula CAS (`10,135` tagged)**: [`lib/cas/cas_engine.py`](../lib/cas/cas_engine.py), [`lib/cas/latex_parser.py`](../lib/cas/latex_parser.py), and [`scripts/batch_cas_prover.py`](../scripts/batch_cas_prover.py) (`L212-L254`) never revoke stale `cas_validation` blocks (`1,614` currently fail live CAS), stamp `3,065` bare symbols/arrows (`DIMENSIONAL_EXPRESSION`) as `"Verified"`, pass `A = 0` (`763`) and `<, >, \propto` (`428`) as equations, drop 3rd+ chained `=` segments (`599`), label `Theta` (Kelvin) / `N` (molar) as `"Dimensionless"`, and misparse $E = h\nu$ as `h * n * u`.
  * **Multi-Step Proofs (`104` proofs)**: [`lib/cas/derivation_prover.py`](../lib/cas/derivation_prover.py) (`L93-L154`) blanket-passes any step matching `\partial|\nabla|\int|\sum|\hat{` and accepts substring RHS matches.
  * **Lineage Edges (`5,833` `"cas_verified"` edges)**: [`scripts/maintenance/audit_lineage_health.py`](../scripts/maintenance/audit_lineage_health.py) stamped edges `"cas_verified"` whenever the *child alone* was dimensionally homogeneous (`0` edges test parent $\to$ child reduction; `349` parents are bare `symbol_or_term` entries like $c$ or $\hbar$, and `650` share zero symbols), polluting `?verified=1` in [`app/logic/FormulaGraphService.php`](../app/logic/FormulaGraphService.php) (`L98-L105`).
* **Design Specification**:
  1. **Repair genuine CAS parser blind spots first**: fix `h\nu` tokenization, `Theta` (Kelvin) and `mol` SI dimension reporting, multi-segment `A = B = C` pairwise verification, and stale-tag revocation in `batch_cas_prover.py` (recovering valid equations while stripping false positives).
  2. **Split `cas_validation.tier` into explicit, truthful badges**:
     * `strict_si_equation` (*"SI Equation Verified"* — two-sided `=`, all symbols mapped in SI)
     * `natural_unit_equation` (*"Natural-Units Equation Verified"* — $\hbar = c = k_B = 1$)
     * `dimensional_expression` (*"Dimensional Term Checked"* — well-typed expression or inequality bound, never badged as a verified equality)
     * `operator_or_tensor` (*"Symbolic Operator / Tensor Form"* — outside scalar dimensional algebra)
  3. **Separate child homogeneity from parent $\to$ child `lineage_confidence`**: demote `349` `symbol_or_term` nodes from `derived_from` parents to a non-derivation `uses_symbols` / `constants` relation (or re-parent children to true physical axioms), relabel child-only stamps to `heuristic_dim_checked`, and reserve `cas_verified` on lineage edges for verified symbolic substitution/limit reductions.
  4. **Align `run_project_assessment.py`**: replace the raw `>= 5000` count gate with a tiered truthfulness invariant (`0` unrevoked stale tags + explicit strict-SI equation count).

---

### Project B — Platform Sign & Metric Convention Charter (`P1-9` + `P0-D2` Dirac / 4-Potential)
* **Why It Needs Curatorial Design**: Both $(-,+,+,+)$ (MTW / Carroll / Wald — standard in GR) and $(+,-,-,-)$ (Peskin & Schroeder / Bjorken & Drell — standard in QFT/particle physics), as well as SI vs. Gaussian cgs in electrodynamics, are standard in physics—**what is broken is mixing them silently within the same page or proof**.
* **Live Code Touchpoints**:
  * `minkowski-spacetime` and `schwarzschild-metric` use $(-,+,+,+)$ in prose and $(+,-,-,-)$ in attached formula cards.
  * `dirac-equation-relativistic` (`shard_bb.json`), `unified-wave-3e179f6c` (`shard_57.json`), and `klein-gordon-equation-mass` (`shard_06.json`) flip metric signs mid-proof, and `klein-gordon-equation` opens with the spin-$1/2$ Dirac equation.
  * `larmor-formula` mixes SI and Gaussian cgs cards alongside a mis-titled *Bremsstrahlung* card.
* **Design Specification**:
  1. **Codify a two-rule Convention Charter** in `docs/conventions.md` (referenced from `GEMINI.md`):
     * **Domain Defaults**: GR, Cosmology & Astrophysics default to $(-,+,+,+)$; Relativistic QM, QFT & Standard Model default to $(+,-,-,-)$; Electrodynamics defaults to **SI** (Gaussian variants explicitly badged `[Gaussian cgs]`).
     * **Zero Intra-Page Silent Contradiction**: Every subtopic and every multi-step proof must maintain a single internal convention; cross-domain formula cards must either swap to the matching signature variant or render an explicit convention pill (`η = diag(−,+,+,+)` vs. `diag(+,−,−,−)`).
  2. Audit all relativity/QFT/EM subtopics and the 3 relativistic wave proofs against the charter.

---

### Project C — True Kerr & Schwarzschild Null-Geodesic Raytracing (`P0-C3`, `P0-C4`)
* **Why It Needs Dedicated Physics Engineering**: Self-contained GPU/2D numerical-relativity upgrade replacing ad-hoc central forces with true general-relativistic null geodesics while preserving 60fps performance in WebGL2 and HTML5 Canvas.
* **Live Code Touchpoints**:
  * **[`public/js/simulations/relativistic-black-hole.js`](../public/js/simulations/relativistic-black-hole.js) (`L407-L468`)**:
    * `L440`: `aGrav = -(0.35*M/r^3 + 1.5*M*L2/r^5)*rayPos` places the circular photon orbit at $r_{\text{ph}} \approx 1.85M < r_s = 2M$ (inside the horizon!), faking the photon ring via an artificial `exp(-pow(minR - rPhoton, 2))` glow.
    * `L407`: `rPhoton` misses factor `2.0` (`2.732M` at $a=0$ instead of Bardeen's $2M[1 + \cos(\frac{2}{3}\arccos(\mp |a|/M))] = 3.0M$).
    * `L467`: `vPhi = sqrt(M) / (pow(rHit, 1.5) + a*sqrt(M))` uses coordinate angular speed $\Omega_K$ as linear 3-velocity, under-scaling relativistic Doppler beaming $g^4$ by ~10×.
    * HUD appends `" M"` to values already multiplied by `M`.
  * **[`public/js/simulations/gravitational-lensing.js`](../public/js/simulations/gravitational-lensing.js) (`L225`)**:
    * Sums both Newtonian $2M/r^3$ and GR $3ML^2/r^5$ terms ($\Delta\theta = 8GM/c^2b$, twice Einstein's $4GM/c^2b$, and $r_{\text{ph}} = 5M$ vs. the drawn $3M$ ring), and renders on-axis lensed extended sources as two `6px` dots instead of tangential arcs merging into an Einstein ring.
* **Design Specification**:
  1. **Kerr / Schwarzschild WebGL2 Raytracer (`relativistic-black-hole.js`)**: Integrate exact null-geodesic effective acceleration $\mathbf{a} = -\frac{3ML^2}{r^5}\mathbf{r}$ (where $r_{\text{ph}} = 3M$ and critical impact parameter $b_c = 3\sqrt{3}M$ arise naturally from raymarching without synthetic glow hacks) + Lense–Thirring spin coupling calibrated to Bardeen's $r_{\text{ph}\pm}$, exact LNRF disk 3-velocity $v^{(\phi)}$ + total gravitational $\times$ kinematic redshift factor $g$, and dimensionless `/ M` HUD readouts.
  2. **Gravitational Lensing (`gravitational-lensing.js`)**: Remove the spurious $2M/r^3$ term on the side-view geodesic bundle so rays bend by $4GM/c^2b$ with $r_{\text{ph}} = 3M$, and render the sky-plane panel via inverse lens mapping ($\vec{\beta} = \vec{\theta} - \theta_E^2 \vec{\theta}/|\vec{\theta}|^2$) over a finite-radius source disk so approaching $\beta \to 0$ stretches twin images into tangential arcs and a complete Einstein ring.

---

### Project D — Legacy GQS Formula-Card Collision & Carpet-Bombing Audit (`P0-B2`, `P1-10`)
* **Why It Needs Guarded Execution**: Modifies `app/config/content/*.json` shards governed by `integrity_shield.py` OPS gates (word counts, MathJax density, topological link symmetry, and formula cardinality). Blindly deleting collided `formula_ids` without backfilling canonical domain formulas or re-authoring contaminated prose would trip OPS invariants.
* **Live Code Touchpoints**:
  * **`533` short-string TeX collisions (`P0-B2`)**: Short TeX matches (`n=3`, `k=0`, `\gamma=5/3`, `\theta=0`, `d^2=0`, `T\to 0`) attached cross-domain cards (*Refractive Index* and *3 Fermion Generations* on `white-dwarfs` & `lane-emden-equation`; *Zero Kinetic Energy* on `cmb-flatness`; *Lorentz Factor* on `ideal-gas-law`; *Hawking Temperature* on `superconductivity`).
  * **Carpet-bombed `formula_ids` & off-topic prose (`P1-10`)**: Over-attached generic IDs (`classical-limit` 163×, `field-equations-bd49b95e` 154×, `early-universe-friedmann-equation` 72×) occupy `formula_ids[0]`; duplicate cards (`6×` $\mathbf{p}=m\mathbf{v}$ on `four-momentum`); colloquial shard titles (`"Energy Pie"`, `"Global Handshake"`); and `cno-cycle` (`astrophysics.json`) contains 3 paragraphs deriving Friedmann cosmology instead of Bethe–Weizsäcker stellar nucleosynthesis.
* **Design Specification**:
  1. Run a deterministic cross-domain collision & over-attachment detector (checking subtopic hub/tags/prose symbols against each attached `formula_id`'s shard domain, TeX length, and attachment count $>25$) to generate a reviewable prune/backfill manifest.
  2. Strip collided/duplicate/carpet-bombed `formula_ids`, promote each subtopic's true governing equation to `formula_ids[0]`, rename colloquial shard titles to academic physics titles, backfill any subtopic dropping below OPS formula bounds with genuine domain formulas, and re-author `cno-cycle` (plus any sibling prose contamination found by the scan) in-session to full OPS Platinum compliance.

---

### Recommended Execution Dependency Chain

```mermaid
flowchart LR
    B["1. Project B<br/>Sign & Metric Charter"] --> D["2. Project D<br/>Subtopic Card & Prose Audit"]
    D --> A["3. Project A<br/>CAS & Lineage Taxonomy"]
    C["4. Project C<br/>Kerr & Lensing Raytracing<br/>(Independent — anytime)"]
```

1. **First — Project B (Sign & Metric Charter)**: locks in metric-signature and unit rules before swapping relativistic/EM cards or touching proofs.
2. **Second — Project D (Subtopic Card & Prose Audit)**: cleans `formula_ids`, shard titles, and `cno-cycle` prose so the formula catalog is clean prior to sitewide CAS/lineage re-tagging.
3. **Third — Project A (Epistemic Verification Taxonomy)**: runs the upgraded SymPy CAS prover and lineage confidence classifier **once** across the cleaned shards and updates `scripts/assess`.
4. **Fourth (or anytime in parallel) — Project C (Kerr & Lensing Null-Geodesic Raytracing)**: isolated inside `relativistic-black-hole.js`, `gravitational-lensing.js`, and `tests/test_webgl_simulations.py`.
