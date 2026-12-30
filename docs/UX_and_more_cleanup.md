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

### Track 1 — `/physics/constants` Open CODATA 2022 Reference Ledger & `#<slug>` Spotlight Arrival
* **Audit Findings**:
  - [`app/views/physics/constants.php`](../app/views/physics/constants.php) (`745` lines, `1` inline `<style>` block, `1` inline `<script>` block) currently hides NIST CODATA 2022 constants inside collapsed **"3D perspective card stacks"** (`.c3d-card-list`) where cards `#2–#9` sit tucked behind card `#1` until hovered or manually pinned open.
  - When a reader selects a constant in `⌘K` Spotlight Search (e.g., `/physics/constants#h` or `/physics/constants#alpha`), the target page loads with its 3D deck **still collapsed** (hiding `h` underneath `ħ`) and applies no arrival highlight.
  - [`app/views/physics/symbols.php`](../app/views/physics/symbols.php) (`548` lines, `1` inline `<style>` block, `1` inline `<script>` block) renders `id="<slug>"` anchors on cards, but lacks `:target` / `#hash` arrival highlighting and still embeds inline CSS/JS.
* **Proposed Implementation**:
  1. Replace the overlapping 3D card stacks in [`app/views/physics/constants.php`](../app/views/physics/constants.php) with an open, scannable **CODATA 2022 Academic Reference Ledger** grouped by the 4 physical regimes (*Spacetime & Planck Scale*, *Quantum & Atomic*, *Electromagnetism*, *Thermodynamics & Matter*) where every constant's symbol, name, exact SI numerical value, unit, and one-click `Copy Value` / `Copy TeX` actions are visible immediately on load.
  2. Add smooth `#<slug>` deep-link arrival handling (scroll-into-view with sticky-header offset + subtle gold/cyan focus highlight ring, plus auto-clearing any incompatible filter) on both `/physics/constants#<slug>` and `/physics/symbols#<slug>`.
  3. Extract inline `<style>` and `<script>` blocks from `constants.php` and `symbols.php` into external cache-busted assets (`public/css/constants_reference.css`, `public/js/constants_reference.js`, `public/css/symbols_lexicon.css`, `public/js/symbols_lexicon.js`).

---

### Track 2 — Equation Explainer Editorial Polish & Inline-Style Extraction (`/physics/equation-explainer`)
* **Audit Findings**:
  - The Equation Explainer's client-side AST tokenizer (`public/js/equation_explainer.js`, `public/js/explainer_tokenizer.js`, `public/js/explainer_dictionary.js`) and sandboxed SymPy CAS backend (`lib/cas/cas_engine.py`) are operational and hardened (`0` ambiguous variable/modifier fallbacks across all `14,571` sharded formulas).
  - However, [`app/views/physics/equation_explainer.php`](../app/views/physics/equation_explainer.php) (`718` lines) still carries **158 inline `style="..."` attributes** and `2` inline `<script>` blocks from early iterations (hardcoded dark boxes, inline typography, and mixed card borders).
* **Proposed Implementation**:
  1. Extract the `158` inline `style="..."` declarations from [`app/views/physics/equation_explainer.php`](../app/views/physics/equation_explainer.php) into a dedicated stylesheet (`public/css/equation_explainer.css`) registered via `'extra_css'` in `PhysicsController::equationExplainer()`.
  2. Harmonize the Explainer's masthead, hero equation display stage, notation-variant pills, 3-panel variable/operator/modifier breakdown, and step-by-step derivation accordions with the clean editorial hierarchy of `subtopic.php` and `simulation_page.php`, without altering any DOM IDs or JS hooks relied upon by `equation_explainer.js` and `explainer_curator.js`.

---

### Track 3 — Externalize Inline `<style>` Blocks Across the 5 Standalone Analytical Workbenches
* **Audit Findings**:
  - While all 5 standalone analytical workbenches are functionally complete and wired to URL state hydration (`LabToolsLauncher.php`), each view still embeds `300–500` lines of inline `<style>` directly inside its PHP template rather than serving cacheable static stylesheets:
    - [`app/views/physics/legendre_transformer.php`](../app/views/physics/legendre_transformer.php) (`754` lines, `1` `<style>` block)
    - [`app/views/physics/notation_toggle.php`](../app/views/physics/notation_toggle.php) (`746` lines, `1` `<style>` block)
    - [`app/views/physics/noethers_vault.php`](../app/views/physics/noethers_vault.php) (`669` lines, `1` `<style>` block)
    - [`app/views/physics/correspondence_workspace.php`](../app/views/physics/correspondence_workspace.php) (`632` lines, `1` `<style>` block)
    - [`app/views/physics/anthropic_tuner.php`](../app/views/physics/anthropic_tuner.php) (`471` lines, `1` `<style>` block)
* **Proposed Implementation**:
  1. Extract each workbench's inline `<style>` block into dedicated `public/css/<workbench>.css` files loaded via `'extra_css'` (sharing common `.wb-*` tokens from [`public/css/workbench_theme.css`](../public/css/workbench_theme.css) per [`docs/universal_ui_theme.md`](universal_ui_theme.md)).
  2. Extend `tests/test_view_asset_hygiene.py` to lock `0` inline `<style>` blocks across all primary public physics views.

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

1. **Track 1** — `/physics/constants` Open CODATA 2022 Reference Ledger + `#<slug>` Spotlight arrival highlighting on Constants & Symbols (+ CSS/JS extraction).
2. **Track 2** — `/physics/equation-explainer` inline-style extraction (`158` `style=` attributes → `equation_explainer.css`) & editorial polish.
3. **Track 4** — Step-by-step derivation proofs across the ~`30` Homepage, Topic Hub Axiom, and Simulation primary flagship equations.
4. **Track 3** — Externalize inline `<style>` blocks across the `5` standalone analytical workbenches + lock `test_view_asset_hygiene.py`.
5. **Track 5** — Curated physical regime presets on selected classic simulations.
