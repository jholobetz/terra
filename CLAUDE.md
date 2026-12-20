# Physics Lab Co-Developer Guide — Universal CLAUDE.md

This document is the **Supreme Authority** for all architectural, stylistic, and procedural decisions in the Physics Lab project. All AI systems and human developers MUST adhere to these mandates to maintain the "Organic Platinum Standard" (OPS) of a university-level digital physics encyclopedia and mathematical manifold. All development is guided by the platform's overarching North Star: **"Describing How It All Connects"** (detailed in [`docs/mandate.md`](docs/mandate.md), with unconstrained concepts explored in [`docs/ideas.md`](docs/ideas.md)).

---

## 🚀 1. Quick Reference Commands

All Python operations must be executed using the project's local virtual environment (`.venv/`). The system interpreter should never be used for maintenance tasks.

### 🎛️ Unified Session Controller & Transactional Hub Compiler
Our developer CLIs manage encyclopedia health dashboards, single-slug OPS audits, and transactional subtopic/formula compilation (with automatic rollback, SVG compilation, search-index sync, and zero-undefined-click verification):
```bash
# Check current encyclopedia health metrics and OPS scorecard
.venv/bin/python3 gqs.py status

# Run a structural, topological, and formula validation audit (site-wide or single slug)
.venv/bin/python3 gqs.py audit [slug]

# Inspect domain slugs and low-fanout parent formulas before authoring a manifest
.venv/bin/python3 scripts/expand_hub.py --context <domain>

# Validate and compile a subtopic/formula manifest (dry-run first, then transactional apply)
.venv/bin/python3 scripts/expand_hub.py --manifest <path.json> --dry-run
.venv/bin/python3 scripts/expand_hub.py --manifest <path.json> --apply

# Export existing live subtopics to a round-trip editable LaTeX manifest
.venv/bin/python3 scripts/expand_hub.py --export-slugs <slug1> [slug2 ...]
```

### 🧮 Direct Equation & Lineage Repair Tooling
* **Direct URL Equation Repair (`fixlatex`)**: Audits, decorrupts, and repairs LaTeX equations, resets dynamic MathJax rendering, and syncs shard definitions:
  ```bash
  scripts/fixlatex "<URL|ID|LaTeX>" ["<optional hint>"]
  # Examples:
  # scripts/fixlatex "http://localhost:8000/physics/equation-explainer?id=schrodinger-equation"
  # scripts/fixlatex "\mathbf{F} = m \mathbf{a}" "Newton's Second Law"
  ```
* **Lineage Health Index (LHI) & Graph Audit (`fixlineage`)**: Audits the mathematical derivation tree (DAG), detects circular loops, and reports LHI metrics across the formula manifold:
  ```bash
  # Check overall encyclopedia lineage score and distribution:
  scripts/fixlineage --summary

  # Audit a specific formula or heal isolated nodes:
  scripts/fixlineage --target-id <formula-id>
  scripts/fixlineage --heal
  ```
* **Symbolic CAS Invariance & Dimensional Prover (`cascheck`)**: Audits formulas and derivations for dimensional homogeneity, algebraic consistency, and physical invariant signatures:
  ```bash
  # Audit a specific formula by ID:
  scripts/cascheck --target-id <formula-id>

  # Audit a single shard (e.g. shard 00) with scorecard summary:
  scripts/cascheck --shard 00 --summary

  # Audit all 256 shards across multi-core workers:
  scripts/cascheck --all --summary
  ```

### 🛡️ Validation & Test Suite
* **Unified Platform Health & Assessment Auditor (`scripts/assess`)**:
  Runs a modular health assessment across tests, documentation, and diagnostics:
  ```bash
  # Core assessment (Pytest + platform scorecard)
  scripts/assess

  # Quick scorecard: diagnostics + docs + roadmap (~3s, strict by default, exits 1 on failure)
  scripts/assess -q

  # Rapid incremental audit of uncommitted/staged files (<100ms)
  scripts/assess -c

  # Silent pre-commit gate (zero output, exits code 0 on pass or 1 on failure)
  scripts/assess -q -s

  # Advisory mode: suppress non-zero exit code during exploratory WIP refactoring
  scripts/assess --permissive

  # Autonomous healing: syncs shard hashes, heals DAG, purges stale cache
  scripts/assess --heal

  # Scoped domain telemetry scorecard (e.g. quantum, relativity, fluids)
  scripts/assess --domain "Quantum Physics"

  # Scoped hex shard partition scorecard (00 to ff)
  scripts/assess --shard 00

  # Telemetry diff comparison against baseline (latest.json or custom report)
  scripts/assess --diff

  # Tabular execution history from timeline.jsonl
  scripts/assess --history

  # Platform progression velocity and sprint trajectory
  scripts/assess --trends

  # Sitewide integrity shield deep scan
  scripts/assess -i

  # Install 3-second zero-tolerance git pre-commit hook
  scripts/assess --install-hook

  # Hybrid deep assessment (Tests + Docs review + Lineage LHI + CAS latency)
  scripts/assess --all

  # Display CLI options and usage
  scripts/assess -h

  # Output an AI Agent Prompt with live telemetry for narrative report generation (~3s, skips pytest)
  scripts/assess --prompt
  # (Optional: add -t / --with-tests to include pytest in the prompt payload)
  ```
* **Web GUI Assessment Console**: Live interactive telemetry, strict monotonic ratchets, shard partition auditing, and one-click autonomous self-healing available in the browser at [`http://localhost:8000/physics/admin/assess`](http://localhost:8000/physics/admin/assess).
* **Automated Pytest & PHP Unit Suite**: Runs the full regression net (Pytest + native PHP unit suites covering all formula shards, schemas, invariants, delimiters, PHP services, production hardening, and syntax; see [`README.md`](README.md) and `scripts/assess` for live counts):
  ```bash
  .venv/bin/python3 -m pytest tests/
  composer test
  ```
* **Sitewide Integrity Shield Audit**: Scans all 13 primary content shards, 256 formula shards, 100% OPS gates, 100% manifold closure, and MathJax renderings:
  ```bash
  .venv/bin/python3 integrity_shield.py
  ```
* **Prose Equation Manifold Audit**: Checks whether every LaTeX equation in prose resolves to a canonical identity:
  ```bash
  php scripts/audit_prose_equations.php
  ```

### 🚀 Production Deployment (`https://physicslab.ca` — `/srv/www/terra`)
```bash
# Standard deploy: git pull --ff-only, DB migrations, delta shard sync, HTML cache warm, OPcache reload & /healthz check
bash scripts/update_prod.sh

# Fast content/equation push (~2-5s): git pull --ff-only + cli_sync.php --warm-cache
bash scripts/update_prod.sh --quick

# Emergency rollback to prior deployed SHA (or explicit ref) + cache/DB resync & /healthz check
bash scripts/update_prod.sh --rollback
```
* **Production Guardrails**: Keep `/srv/www/terra` git working tree clean so `git pull --ff-only` never hits split-brain conflicts; `app/config/config.php` (`640`, group `www-data`), `app/log/`, and `public/cache/` (`2775`, group `www-data`) are `.gitignore`d server-local state.

---

## 🧮 2. Direct URL Equation Repair Protocol (AI Agent Directive)

Whenever the user provides a local `equation-explainer` URL (matching `http://localhost:8000/physics/equation-explainer...`) or a formula ID/LaTeX snippet in the prompt, with or without an accompanying hint or reference text:

1. **Automatic Intent Recognition**: Classify the input immediately as an Equation Repair / TeX Decorruption task.
2. **Execute Repair Engine (Single-Pass Protocol)**:
   - Run the repair tool in **exactly one** terminal invocation:
     ```bash
     scripts/fixlatex "<URL|ID|LaTeX>" ["<hint or reference text>"]
     ```
   - **Zero-Interruption Mandate (No Repetitive Modals)**:
     - **Strict Ban on Terminal Inspection Commands**: Never run `git diff`, `git status`, or shell file inspections via `run_command`. The agent's file tools already track changes in memory.
     - **Strict Ban on Ad-Hoc Terminal Scripts**: Never run one-off `python3 -c` or `php -r` patch commands via `run_command`.
     - **Use Sandboxed Editor for Manual Touch-ups**: If shard prose requires additional manual editing beyond what `fixlatex` handles, edit the shard file directly using the agent's built-in file editing tool (`replace_file_content`), which runs safely inside the sandbox with 0 user prompts.
3. **Verify Integrity**: Confirm that:
   - The formula definition in `app/config/content/formulas/[xx]/shard_[xx].json` is updated.
   - TeX corruptions in prose fields (`description`, `interpretation`, etc.) are sanitized.
   - MariaDB record is updated with `equation_svg = NULL` to trigger clean dynamic MathJax rendering.
   - `app/config/formulas_latex_index.json` mapping is synchronized.
4. **Synthesize Output**: Return a concise summary detailing:
   - Resolved Formula ID
   - Target Shard Path
   - Cleaned LaTeX equation
   - Summary of applied prose decorruptions and hint updates

---

## 🏛️ 3. The Organic Platinum Standard (OPS) Quality Gates

To graduate a subtopic from standard "legacy" to "platinum," it must pass these strict guidelines enforced by `integrity_shield.py`:

### A. Qualitative Prose Mandates
* **The "In Media Res" Lead**: The first sentence of the first paragraph must lead directly with a physical principle, identity, or derivation.
  * *Forbidden*: Starting with "The [Topic] is..." or "This concept refers to...".
  * *Forbidden*: Mentioning the subtopic's title inside the first 15 words of the opening paragraph.
  * *Forbidden*: Self-referential meta-talk ("In this article...", "This summary covers...").
  * *Example*: *"The invariance of the spacetime interval under Lorentz transformations necessitates a pseudo-Riemannian metric..."*
* **Zero-Artifact Continuous Prose**: Only high-density technical HTML prose is allowed.
  * *Forbidden*: Lists, bullets, or numbered elements (`<ul>`, `<li>`, `<ol>`).
  * *Forbidden*: Fragmented headers or summaries inside content strings.
  * *Syntax Purity*: Wrap all paragraphs in `<p>` tags. Bold key terms using `<strong>` tags only. **Strict ban on markdown double asterisks (`**`) or underscores (`__`) inside JSON content strings.**
* **The Anti-Formulaic Integration Rule**: Formulaic introductory phrases for mathematical equations (e.g., *"This is defined by the following equation..."*, *"The formula for this is..."*) are strictly forbidden. Mathematical equations must be woven organically as grammatical continuations of physical sentences.
* **MathJax Frequency & Rich Variable Density**: Every single paragraph of every graduated subtopic node—including purely conceptual, interpretive, or philosophical nodes—MUST contain at least **2 to 4 distinct inline MathJax expressions** (e.g. \( g_{\mu\nu} \), \( |\Psi^+\rangle \), \( \hat{H} \)) to eliminate visual "walls of text."
* **Explicit Variable Coupling**: Never reference a physics field, parameter, coordinate, or concept purely by name if it has a standard symbol representation; couple it immediately to its mathematical symbol (e.g., writing "metric tensor \( g_{\mu\nu} \)" instead of just "the metric tensor").
* **Word Count Cushion**: Standard subtopics must contain **650 to 1,000 words** of stripped prose (~800-950 raw words). Category Hub Overviews (`-overview` slugs) are targeted at **800 to 1,000 words**.
* **Organic Cardinality (No Fixed-Count Templating)**: Never collapse OPS ranges into rigid, identical per-article quotas in batch or subagent authoring prompts (e.g., forcing every article in a batch to have *exactly* 7 formulas, 6 paragraphs, 10 links, or 6 citations). Let each subtopic's physical depth and mathematical structure determine its natural counts within the organic OPS bands (typically **4 to 10 canonical formulas**, **5 to 7 `<p>` paragraphs**, **6 to 12 outgoing links**, and **4 to 7 citations**).

### B. Topological Symmetries
* Minimum of **5 outgoing links** to neighboring subtopics.
* Minimum of **2 incoming links** from other subtopics.
* Minimum of **1 cross-hub bridge** connecting to a completely different primary Pillar Hub.

---

## 🏛️ 4. Core Platform Architecture

### A. The Fundamental Data Model: Production MariaDB vs. Development Shards
The platform maintains a deliberate dual-layer operational model:
1. **Production Operational Engine (MariaDB)**:
   * In production, live queries run against the **MariaDB** relational store (`formulas`, `subtopics`, `topics`, `reviews`).
   * When `PhysicsService::loadFormula()` or `fetchAndPrepare()` is called, it queries indexed MariaDB tables directly (leveraging InnoDB memory buffer pools).
   * Static subtopic views are served via the high-performance disk cache (`public/cache/subtopic/{slug}.html`), bypassing database load on repeat visits.
   * **The 256 JSON shards are NOT an operational bottleneck in production.**
2. **Development & Offline Source of Truth (Git JSON Shards)**:
   * The **256 hex shards** (`app/config/content/formulas/[00-ff]/shard_[00-ff].json`) and **13 subtopic files** (`app/config/content/*.json`) serve as the **version-controlled source of truth in Git**.
   * They enable offline development, Git branching/diffs, preview mode (`?preview=1`), and automated CI test suites (`pytest`, `integrity_shield.py`, `gqs.py`) without requiring a live, running database daemon.
   * Shard file reads on disk are strictly an offline development, preview, or database-unavailable fallback mechanism.
3. **The Service Synchronization Bridge (`PhysicsService.php`)**:
   * Bridges the two layers: `PhysicsService::saveFormula()` serves as the single write funnel, atomically updating the Git JSON shard, MariaDB record, and reverse LaTeX trie (`formulas_latex_index.json`).
   * Deployment synchronization (`syncFormulasToDatabase()`) uses SHA-256 hash registries (`formulas_hash_registry.json`) to detect changed shards and update MariaDB in batch.
4. **Canonical Production Target (`https://physicslab.ca`)**:
   * Runs on **Debian 13 (Trixie)** with **Apache 2.4**, **PHP 8** (`php8.4-fpm` + OPcache), **MariaDB**, and local `.venv` (`sympy`).
   * Git working tree lives at `/srv/www/terra` while Apache `DocumentRoot` is strictly `/srv/www/terra/public` (keeping `.git/`, `app/`, `vendor/`, `lib/`, and `tests/` outside the web root; deployed via [`scripts/update_prod.sh`](scripts/update_prod.sh)).

### B. Mathematical Derivation Lineage Graph (DAG)
* Lineage is tracked as an acyclic graph in `app/config/formula_derivation_graph.json` (and `.gz`).
* Formulas connect hierarchically from foundational axioms down to phenomenological identities.
* The **Lineage Health Index (LHI)** continuously benchmarks derivation density on a 0–100 scale (currently at **99.9 / 100**, with **0 isolated nodes**).

### C. Equation Explainer & Dissection Suite
* Located at `/physics/equation-explainer`.
* Deconstructs raw LaTeX into base variables and parameter modifiers.
* Uses dynamic MathJax 3.x vector rendering for interactive exploration and SVG sprites for static encyclopedia hubs.

### D. Centralized Math Delimiter Architecture
* Delimiter parsing, sanitization, and presentation flow through a unified pipeline (`docs/delimiters.md`):
  * **Backend Write Funnel**: `PhysicsService::saveFormula()` canonicalizes prose math to `$ ... $`, strips HTML tags, and sanitizes escapes before committing to shards or MariaDB.
  * **Shared Test Helper**: Tests and CI gates import `scripts.lib.delimiters` (`strip_math_blocks`, `validate_narrative_delimiters`) for unified, delimiter-agnostic verification.
  * **Frontend Formatter**: `public/js/math_prose_formatter.js` formats math prose dynamically for the Equation Explainer, Formula Inspector, and Graph Tooltips.

### E. Global Sign, Metric & Unit Convention Charter
* Governed by [`docs/conventions.md`](docs/conventions.md) and enforced by [`tests/test_convention_charter.py`](tests/test_convention_charter.py):
  * **East-Coast Lorentzian Signature `(-, +, +, +)` Globally**: $\eta_{\mu\nu} = \operatorname{diag}(-1, +1, +1, +1)$, $ds^2 = -c^2 dt^2 + d\mathbf{x}^2$, $p^\mu p_\mu = -m^2 c^2$, $U^\mu U_\mu = -c^2$, and $\Box \equiv \partial_\mu\partial^\mu = -\frac{1}{c^2}\partial_t^2 + \nabla^2$ across all 14 hubs, 256 shards, and multi-step proofs.
  * **SI Units & Covariant Field Equations**: Electrodynamics defaults to SI ($\partial_\nu F^{\mu\nu} = \mu_0 J^\mu$, $\Box A^\mu = -\mu_0 J^\mu$, with any historical Gaussian/CGS card explicitly labeled in its title); QFT & Standard Model follow Srednicki `(-, +, +, +)` conventions ($(\Box - m^2)\phi = 0$, $\{\gamma^\mu, \gamma^\nu\} = -2\eta^{\mu\nu}I_4$, $(i\gamma^\mu\partial_\mu - m)\psi = 0$).

### F. Full-View Scientific Workstation & Tablet Mandate (`≥ 768px` — Non-Mobile)
* Governed by [`docs/mandate.md`](docs/mandate.md) (*Section 3: Form-Factor & Target Viewport Charter*):
  * **Target Viewports (`Desktop, Laptop & Tablet ≥ 768px`)**: Physics Lab is built strictly for **Full-View scientific exploration** on desktop, laptop, and tablet displays (`≥ 768px`), preserving full mathematical notation, Dual-Lens `60fps` physical canvases, and side-by-side analytical instrumentation.
  * **Explicit Non-Goal (`< 768px` Smartphones)**: Mobile/smartphone viewing (`< 768px`) is **not** a supported target. Do not spend engineering cycles or audit flags on `< 768px` phone layout reflows, stacked mobile canvas splits, or phone-width label truncations, and never dilute desktop/tablet information density to accommodate phone screens.


---

## 🛠️ 5. Live Platform Capability Matrix & Audit-First Protocol

### A. The Mandatory "Audit-First" Engineering Protocol
To eliminate counter-productive amnesia, glossing over existing features, or reinventing existing code:
1. **Pre-Flight Asset Audit**: Before proposing, architecting, or discussing any roadmap phase or feature, all AI assistants and developers MUST inspect existing repository files (`lib/`, `app/logic/`, `public/js/`, `scripts/`) to identify already implemented components.
2. **Grounding in Code Reality**: Always state what is **already operational** before outlining incremental deltas. Never assume an engine or tool is unbuilt simply because an overall roadmap phase is not yet marked 100%.
3. **Execution vs. Tooling Distinction**: Distinguish clearly between an **Engine/Tool** (software that exists and runs) and a **Data Sweep/Campaign** (applying that engine across the full formula and subtopic catalog).

### B. Live Platform Capability Matrix (Do NOT Reinvent or Re-propose)
| Capability / System | Implementation Path | Live Status & Capabilities | Verification Command |
| :--- | :--- | :--- | :--- |
| **Symbolic CAS Engine** | [`lib/cas/cas_engine.py`](lib/cas/cas_engine.py)<br/>[`/physics/api/cas-evaluate`](app/controllers/PhysicsController.php#L298) | **Operational (168ms latency)**. Performs symbolic velocity inversions $\dot{q}_i(q, p)$, velocity Hessian matrices $W_{ij}$, singular constraint detection, Legendre transformations to Hamiltonians $H = \sum p\dot{q} - L$, asymptotic limits ($x \to 0, \infty$), Taylor expansions, and SI dimensional homogeneity checks. | `.venv/bin/python3 -m pytest tests/test_cas_engine.py` |
| **Analytical Mechanics Workbench** | [`public/js/legendre_transformer.js`](public/js/legendre_transformer.js)<br/>[`app/views/physics/legendre_transformer.php`](app/views/physics/legendre_transformer.php) | **Operational**. 10 publication-grade classical & relativistic presets (Harmonic, Pendulum, Duffing, Relativistic, EM Vector Potential, Rotating Frame, Central Force, Kepler, 3D Spherical, Singular Constrained). | Browser at `/physics/legendre-transformer` |
| **WebGL Raytracing Harness** | [`public/js/lib/webgl_physics_harness.js`](public/js/lib/webgl_physics_harness.js)<br/>[`public/js/simulations/relativistic-black-hole.js`](public/js/simulations/relativistic-black-hole.js) | **Operational (60fps GPU)**. Zero-dependency WebGL2/GLSL raytracer. Null geodesic raymarching in Boyer-Lindquist coordinates for Kerr ($a \le 0.998$) & Schwarzschild black holes, Doppler beaming ($g^4$), gravitational redshift, accretion disk temperature models, and Einstein ring lensing. | `.venv/bin/python3 -m pytest tests/test_webgl_simulations.py` |
| **Elevated Dynamic Simulations** | [`public/js/simulations/pendulum.js`](public/js/simulations/pendulum.js)<br/>[`public/js/simulations/projectile-motion.js`](public/js/simulations/projectile-motion.js) | **Operational**. RK4 chaotic damped-driven pendulum with real-time Poincaré sections and period-doubling cascades; Newton's orbital cannon with circular, elliptical, and hyperbolic escape trajectories. | Browser at `/physics/simulations` |
| **Hero Stage Cosmic Arena** | [`public/js/lab_cockpit.js`](public/js/lab_cockpit.js) | **Operational**. 60fps high-DPI canvas engine on `/physics/lab-tools`. 4 physical regimes, Web Audio harmonic frequency synthesis, color-coupled telemetry HUD, and interactive What-If micro-challenges. | Browser at `/physics/lab-tools` |
| **Cross-Encyclopedia Lab Hydration** | [`app/logic/LabToolsLauncher.php`](app/logic/LabToolsLauncher.php)<br/>[`app/views/physics/subtopic.php`](app/views/physics/subtopic.php) | **Operational**. 100% of subtopics mapped to deep-linked interactive instruments, duality workbenches, and simulations with URL state pre-hydration and in-prose cockpit bridge cards. | `.venv/bin/python3 -m pytest tests/test_lab_tools_hydration.py` |
| **Multi-Step Derivations Engine** | `equation_explainer.php`<br/>[`tests/test_derivation_steps.py`](tests/test_derivation_steps.py) | **Operational (104+ verified proofs sitewide)**. Collapsible derivation accordions with MathJax typesetting, sequential step schema, TeX brace balance, and universal Domain Parity ($\ge 8$ proofs across all 12 platform domains). | `.venv/bin/python3 -m pytest tests/test_derivation_steps.py` |
| **Lineage DAG & LHI** | `scripts/fixlineage`<br/>`formula_derivation_graph.json` | **Operational**. Lineage Health Index of 99.9/100, 0 isolated nodes, loop-free DAG across all 256 shards. | `scripts/fixlineage --summary` |
| **Dual-Layer Hash Synchronizer** | `app/config/formulas_hash_registry.json`<br/>`PhysicsService.php` | **Operational**. 256/256 formula shards synchronized with zero hash drift. | `scripts/assess --roadmap --no-tests` |
| **Production Cutover & Deploy Pipeline** | [`scripts/update_prod.sh`](scripts/update_prod.sh)<br/>[`cli_sync.php`](cli_sync.php) | **Operational (`https://physicslab.ca`)**. Hardened Debian 13 + Apache 2.4 + MariaDB deployment (`/srv/www/terra`), `/healthz` probe, in-process HTML cache warmer, and DB-backed `shard_sync_state`. | `composer test` |

---

## 🛡️ 6. AI Cost Governance & Deterministic Token Safety Policy

Since the upgrade to **Gemini 4 Argon**, Google AI Studio and Gemini API keys (`GEMINI_FREE_API_KEY` / `GEMINI_API_KEY`) are metered and **must never be assumed to be a $0.00 unbillable free tier**. All AI automation scripts, batch runners, and runtime services MUST adhere to the **6-Pillar Deterministic Token Governance Standard** detailed in [`docs/cost_governance.md`](docs/cost_governance.md):

1. **Pillar 0 — Local-First & In-Session Execution Mandate (Zero External API Calls)**:
   * Never invoke external `google.genai` network API calls for tasks that can be solved deterministically (local SymPy CAS `lib/cas/cas_engine.py`, LaTeX AST parsing, cross-shard lookup, `scripts/fixlineage`) or directly in-session by the active Antigravity coding agent.
   * CLI scripts that support external Gemini API calls (`gqs.py seed`, `gqs.py formula-auto-seed`, `scripts/maintenance/generate_gemini_formula.py`) are locked behind an explicit `--allow-external-api` flag.
2. **Pillar 1 — Deterministic Pre-Flight Token Counting**:
   * Whenever `--allow-external-api` is authorized, never guess input tokens. Exact sizing must be measured using `client.models.count_tokens()` prior to dispatching any generative calls.
3. **Pillar 2 — Hard-Capped Worst-Case Outputs**:
   * Every external generation request must strictly bound both `max_output_tokens` (e.g., 800) and `thinking_config=types.ThinkingConfig(thinking_budget=512)`. Unbounded reasoning budgets are strictly prohibited.
4. **Pillar 3 — Pre-Dispatch Budget Ceilings**:
   * Every external API run requires an explicit `--max-cost-dollars` ceiling (defaulting to `$0.50`, NEVER `0.0` / unlimited), evaluated **pre-dispatch** before network requests are fired.
5. **Pillar 4 — Mandatory Cost Confirmation & Canary Calibration**:
   * External API scripts must display measured input tokens and worst-case USD cost and require explicit `[y/N]` user confirmation before firing. Batch runs exceeding 10 items must execute a 5-item canary sample first.
6. **Pillar 5 — Persistent Runtime Embedding Cache**:
   * [`SemanticSearchService::embedQuery()`](app/logic/SemanticSearchService.php) caches normalized query vectors on disk (`public/cache/embeddings_query_cache.json`) so repeated search queries never trigger redundant external API calls.

---

## 🛡️ 7. Structural Anti-Goodhart & Data Integrity Safeguards

To uphold our guiding ethos of **Intellectual Honesty and Structural Rigor** ([`docs/mandate.md`](docs/mandate.md)) and prevent automated scripts from gaming coverage metrics at the expense of physical truth:

1. **Pair Every Completeness Metric with a Structural Shape Constraint**:
   * Never measure or gate solely on a raw coverage percentage (e.g., *"100% of formulas have a parent"*). Every completeness metric MUST be paired with a distribution/shape invariant (e.g., maximum direct children per node $\le 25$, plus shared physical symbol or subtopic affinity between parent and child) so catch-all buckets cannot pass the gate.
2. **Strict Ban on Silent Catch-All Fallbacks in Data-Mutating Scripts**:
   * Batch enrichment and healing scripts MUST NEVER use a default/fallback catch-all parent or category (e.g., dumping unmatched formulas onto `stationary-action-principle-8836edf7` or `theoretical-physics`) to reach 100% completion. If an item cannot be matched with high structural confidence, it must remain explicitly marked as `UNMAPPED` / `UNVERIFIED` or as an honest root (`DEFINITION`, `AXIOMATIC_FOUNDATION`, `EMPIRICAL_LAW`).
3. **Separate "Coverage" from "Verified Truth" (`lineage_confidence`)**:
   * Automated heuristic assignments must never be conflated with human-curated or CAS-verified ground truth. Diagnostics and scorecards must distinguish between `curated` / `cas_verified` links and `heuristic` / `unverified` links.
4. **Mandatory Extreme-Tail & Random Spot Check Before Committing Batch Scripts**:
   * Whenever any batch script modifies $> 50$ records across the shards, the developer/agent MUST inspect and report the **top 5 most-affected nodes** (e.g., parents that gained the most children) alongside **5 random samples** before committing, ensuring star-hub packing or regex false positives are caught immediately.
5. **Honest Baseline Recalibration Over Synthetic Ratchets**:
   * Monotonic quality ratchets in `scripts/assess` (`docs/reports/latest.json`) exist to catch accidental regressions during normal work—they must NEVER lock in synthetic or regex-inflated data. When purging false or heuristic edges, `latest.json` must be explicitly recalibrated to the honest baseline.
