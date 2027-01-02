# Physics Lab — Remaining View Continuity, Asset Hygiene & Interactive Depth (`UX_and_more_cleanup.md`)

> **Status**: Active Planning & Audit Specification  
> **Scope**: Targeted follow-up tracks after completing [`archive/cleanup_tracks.md`](../archive/cleanup_tracks.md) (Tracks 1–5) and [`archive/search_fix_2_0.md`](../archive/search_fix_2_0.md) (Steps 1–4)  
> **Charter Alignment**: Full-View Workstation & Tablet (`≥ 768px`), East-Coast Lorentzian `(-, +, +, +)`, SI Defaults, `$0.00` External API Cost Governance

---

## 1. Executive Context & Audit Baseline

With the Homepage, 12 Topic Hubs, 1,704 Subtopic Treatises, Simulations Observatory, Lab Tools Directory, Global Navbar (`7px` editorial geometry), Restrained Colophon Footer, and `⌘K` Spotlight Search 2.0 now unified under a calm academic aesthetic, an empirical audit of `app/views/physics/*.php`, `app/config/simulations.json`, and the `256` formula shards identifies **five remaining high-leverage tracks** across two categories:

1. **Immediate UX & Editorial Continuity** (Tracks 1–3: finishing the last legacy view templates and inline CSS/JS monoliths).
2. **Mathematical & Interactive Physics Depth** (Tracks 4–5: step-by-step derivation coverage on flagship Hub/Simulation equations and curated landmark presets on classic simulations).

---

## 2. Category 1 — Immediate UX & Editorial Continuity (Finishing the Last Legacy Views)

### Track 1 — Modernize `workbench_theme.css` (`.wb-*`), Rebuild `/physics/constants` as an Open CODATA 2022 Ledger & Wire `#<slug>` Spotlight Arrival *(✅ COMPLETED)*
* **Audit Findings**:
  - **`.wb-*` Codebase Reality**: Across the entire repository, [`app/views/physics/symbols.php`](../app/views/physics/symbols.php) is currently the **only** view template actually using `.wb-*` classes from [`public/css/workbench_theme.css`](../public/css/workbench_theme.css) (`simulations.php` and `simulation_page.php` still load `workbench_theme.css` in `PhysicsController.php` as unused dead weight with `0` `.wb-*` classes in HTML). Furthermore, `workbench_theme.css` (`Nov 26`) still encodes the retired glassmorphic tokens (gradient-fill `<h1>`, `14px` frosted-glass `.wb-card` wrappers, and `10px–20px` bubble pills) and lacks an open hairline ledger layout mode.
  - **Anti-Fragmentation Decision**: Rather than creating a competing `.el-*` / `editorial_ledger.css` namespace, modernize [`public/css/workbench_theme.css`](../public/css/workbench_theme.css) itself as the single shared `.wb-*` theme covering **both** Split-Rail Instruments (`.wb-grid`) and Open Hairline Reference Ledgers (`.wb-toolbar`, `.wb-section`, `.wb-ledger`, `.wb-ledger-row`), documented in [`docs/universal_ui_theme.md`](universal_ui_theme.md).
  - [`app/views/physics/constants.php`](../app/views/physics/constants.php) (`745` lines, `1` inline `<style>` block, `1` inline `<script>` block) hides 20 of the 24 NIST CODATA 2022 constants inside collapsed **"3D perspective card stacks"** (`.c3d-card-list`) and displays raw ASCII float strings (`1.054571817e-34`). Selecting `/physics/constants#h` or `/physics/constants#alpha` from `⌘K` Spotlight Search lands on a collapsed 3D deck with the target constant hidden underneath card `#1` and zero arrival highlight.
  - [`app/views/physics/symbols.php`](../app/views/physics/symbols.php) (`548` lines, `1` inline `<style>` block, `1` inline `<script>` block) renders `id="<slug>"` anchors on cards, but lacks `:target` / `#hash` arrival highlighting and still embeds inline CSS/JS.
* **Proposed Implementation**:
  1. **Modernize [`public/css/workbench_theme.css`](../public/css/workbench_theme.css) (`.wb-*`)**: Upgrade headers to solid `#ffffff` `Space Grotesk`, align control/pill radii to `5px–7px`, add Mode B Open Hairline Ledger primitives (`.wb-toolbar`, `.wb-search-wrap`, `.wb-section`, `.wb-ledger`, `.wb-ledger-row`, `.wb-ledger--2col`) and shared `#<slug>` arrival styling (`.is-target-highlight`, `scroll-margin-top: 96px`), and remove the unused `'workbench_theme.css'` entry from `simulations()` and `viewSimulation()` in [`app/controllers/PhysicsController.php`](../app/controllers/PhysicsController.php).
  2. **Rebuild [`app/views/physics/constants.php`](../app/views/physics/constants.php) (Option A — Open 4-Regime CODATA 2022 Reference Ledger)**: Built directly on `.wb-*` Mode B with all `24` constants visible at a glance across the 4 numbered physical regimes (*01 Spacetime & Planck Scale*, *02 Quantum & Atomic*, *03 Electromagnetism*, *04 Thermodynamics & Matter*) in aligned 4-column horizontal hairline rows (*Gold MathJax Symbol · Name & Physical Role · Formatted `× 10ⁿ` Tabular SI Value & `Exact SI` / `CODATA 2022` Provenance · Quiet `Value` & `TeX` Copy Buttons*).
  3. **Seamless `#<slug>` Spotlight Arrival & Asset Extraction (Both Pages)**: Support initial `#hash` load and in-page `hashchange` (auto-clearing hiding filters, scrolling with sticky-header clearance, and illuminating `.is-target-highlight`), and extract all inline `<style>` and `<script>` blocks from `constants.php` and `symbols.php` into cache-busted external assets (`public/css/constants_reference.css` [thin column overrides], `public/js/constants_reference.js`, `public/css/symbols_lexicon.css`, `public/js/symbols_lexicon.js`).

---

### Track 2 — Equation Explainer Editorial Polish & Inline-Style Extraction (`/physics/equation-explainer`) *(✅ COMPLETED)*
* **Audit Findings**:
  - The Equation Explainer's client-side AST tokenizer (`public/js/equation_explainer.js`, `public/js/explainer_tokenizer.js`, `public/js/explainer_dictionary.js`) and sandboxed SymPy CAS backend (`lib/cas/cas_engine.py`) are operational and hardened (`0` ambiguous variable/modifier fallbacks across all `14,571` sharded formulas).
  - However, [`app/views/physics/equation_explainer.php`](../app/views/physics/equation_explainer.php) (`718` lines) still carries **158 inline `style="..."` attributes** and `2` inline `<script>` blocks from early iterations (hardcoded dark boxes, inline typography, and mixed card borders).
* **Proposed Implementation**:
  1. Extract the `158` inline `style="..."` declarations from [`app/views/physics/equation_explainer.php`](../app/views/physics/equation_explainer.php) into a dedicated stylesheet (`public/css/equation_explainer.css`) registered via `'extra_css'` in `PhysicsController::equationExplainer()`.
  2. Harmonize the Explainer's masthead, hero equation display stage, notation-variant pills, 3-panel variable/operator/modifier breakdown, and step-by-step derivation accordions with the clean editorial hierarchy of `subtopic.php` and `simulation_page.php`, without altering any DOM IDs or JS hooks relied upon by `equation_explainer.js` and `explainer_curator.js`.

---

### Track 3 — Externalize Inline `<style>` Blocks Across the 5 Standalone Analytical Workbenches onto Modernized `workbench_theme.css` *(✅ COMPLETED)*
* **Audit Findings**:
  - While all 5 standalone analytical workbenches were functionally complete and wired to URL state hydration (`LabToolsLauncher.php`), none of them loaded [`public/css/workbench_theme.css`](../public/css/workbench_theme.css)—each embedded `350–560` lines of duplicate November glassmorphic inline `<style>` directly inside its PHP template (`legendre_transformer.php`: `753` lines; `notation_toggle.php`: `745` lines; `noethers_vault.php`: `668` lines; `correspondence_workspace.php`: `631` lines; `anthropic_tuner.php`: `470` lines).
* **Delivered Implementation (`Option 1 — 3A → 3B`)**:
  1. Unified all 5 workbenches onto [`public/css/workbench_theme.css`](../public/css/workbench_theme.css) (`.wb-*` Layout Mode A) paired with a single shared, namespaced companion stylesheet [`public/css/analytical_workbenches.css`](../public/css/analytical_workbenches.css) (`.legendre-wb`, `.rosetta-wb`, `.noether-wb`, `.correspondence-wb`, `.tuner-wb` + deduplicated `.playground-section` / `.playground-layout` / `.controls-sidebar`), cutting total PHP template volume from `3,267 → 650` lines (`0` inline `<style>` blocks, `0` inline `style="..."` attributes, and `0` UI emojis).
  2. Upgraded [`tests/test_view_asset_hygiene.py`](../tests/test_view_asset_hygiene.py) to enforce **`0` inline `<style>` blocks across every public `app/views/physics/**/*.php` template** (outside `admin/`) and `0` presentation inline `style="..."` attributes across `equation_explainer.php` and all 5 standalone workbenches.

---

## 3. Category 2 — Mathematical & Interactive Physics Depth

### Track 4 — Step-by-Step Derivation Proofs on High-Centrality Flagship Equations
* **Audit Findings**:
  - The Multi-Step Derivations engine (`derivation_steps` accordion + SymPy CAS terminal-equation verification in `tests/test_derivation_steps.py`) is operational across `105` canonical formulas (`≥ 8` per domain).
  - However, cross-checking the platform's **highest-visibility clickable equations** against the `256` formula shards reveals a clear high-value gap:
    - **17 / 17 Simulation Primary Governing Equations** (`45 / 45` distinct simulation `equation_ids` in [`app/config/simulations.json`](../app/config/simulations.json)) currently lack `derivation_steps` (e.g., `nonlinear-pendulum-hamiltonian`, `euler-lagrange-equation`, `keplerian-velocity-relation-33395bbd`, `wave-equation`, `einstein-diffusive-mean-squared-displacement`, `gausss-law-electricity`, `geodesic-equation`, `frame-dragging-5aecf094`).
    - **8 / 12 Topic Hub Playable Axiom Equations** currently lack `derivation_steps` (`lorentz-factor-exact`, `quantum-interference-law-99264ac0`, `nonlinear-pendulum-hamiltonian`, `gausss-law`, `two-band-peierls-bloch-dispersion`, `quartic-scalar-symmetry-breaking-potential`, `path-integral-propagator`, `square-wave-fourier-partial-sum`).
    - **7 / 12 Homepage Discipline Flagship Equations** (`HOMEPAGE_FLAGSHIP_FORMULAS` in `PhysicsController.php`) currently lack `derivation_steps` (`hydrodynamic-stability-identity-1-2331b432-0e706a9a`, `statistical-entropy-bcb2d134`, `standard-model-lagrangian-f2947c97`, `path-integral-7abe0d1c`, `einstein-field-equations-cosmological-constant`, `s-matrix-basis-identity-1-b99f66de-20172664`, `bell-chsh-inequality-a9d6c165`).
* **Proposed Implementation**:
  1. Author rigorous, East-Coast `(-, +, +, +)` and SI-compliant `derivation_steps` (`4–6` sequential steps each, verified by `tests/test_derivation_steps.py` and `scripts/cascheck`) across these ~`30` unique flagship Homepage, Topic Hub Axiom, and Simulation `primary_formula_id` cards first (with an optional second wave covering the remaining `28` secondary simulation `equation_ids`).
  2. Synchronize shard hashes (`formulas_hash_registry.json`) and MariaDB (`cli_sync.php`) so every equation clicked from the Homepage, a Topic Hub Axiom Stage, or a Simulation Sandbox opens a complete step-by-step mathematical proof.

---

### Track 5 — Curated Physical Landmark Presets on Classic Simulations
* **Audit Findings**:
  - `3` of the `17` simulations (`relativistic-black-hole`, `pendulum`, `projectile-motion`) and all `12` Topic Hub Dual-Lens Axiom Stages feature one-click physical regime presets and live quantitative readouts.
  - Several classic `60fps` sandboxes in `public/js/simulations/` (such as `double-pendulum`, `vortex-street`, `wavefunction-tunneling`, `spacetime-relativity`, and `geodesic-tracer`) currently expose raw sliders without named physical regime stops.
* **Proposed Implementation**:
  1. Add `3–4` physically grounded one-click landmark presets per selected classic simulation (e.g., *Small-Angle Normal Mode*, *Near-Integrable Quasi-Periodic Torus*, and *High-Energy Lyapunov Chaos* on `double-pendulum`; *Stokes Creeping Flow*, * Von Kármán Vortex SheddingThreshold ($\mathrm{Re} \approx 47$)*, and *Fully Developed Wake* on `vortex-street`; *Resonant Fabry–Pérot Transmission*, *WKB Evanescent Decay*, and *Over-Barrier Ramsauer Scattering* on `wavefunction-tunneling`).
  2. Keep controls uncluttered above the fold (`≥ 768px` Full-View mandate) and preserve `60fps` zero-allocation animation loops.

---

## 4. Recommended Step-by-Step Rollout Order

1. ~~**Track 1**~~ *(✅ Completed — `f5bdced62`)* — Modernized `workbench_theme.css` (`.wb-*`), rebuilt `/physics/constants` as an open 4-regime CODATA 2022 reference ledger, wired `#<slug>` Spotlight arrival highlighting on Constants & Symbols, and extracted external CSS/JS.
2. ~~**Track 2**~~ *(✅ Completed — `24310d9d6`)* — `/physics/equation-explainer` inline-style extraction (`158` → `0` presentation `style=` attributes in `equation_explainer.php`), unboxed Hero Stage, flat `8px` panels, and open hairline right-column narrative.
3. ~~**Track 3**~~ *(✅ Completed)* — Unified all `5` standalone analytical workbenches onto `workbench_theme.css` + `analytical_workbenches.css` (`3,267 → 650` lines across the 5 PHP templates; `0` inline `<style>` blocks across 100% of public physics views, locked in `test_view_asset_hygiene.py`).
4. **Track 4** *(Next)* — Step-by-step derivation proofs across the ~`30` Homepage, Topic Hub Axiom, and Simulation primary flagship equations.
5. **Track 5** — Curated physical regime presets on selected classic simulations.
