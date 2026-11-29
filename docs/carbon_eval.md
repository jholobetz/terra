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
