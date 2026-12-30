# Physics Lab — Platform Polish & Professional Cleanup Tracks

> **Document Status**: Completed (All 5 Platform Cleanup Tracks Shipped)  
> **Created**: 2026-12-20  
> **Form-Factor Mandate**: Full-View Scientific Workstation, Laptop & Tablet (`≥ 768px`; `< 768px` mobile is an explicit non-goal per [`docs/mandate.md`](mandate.md))  
> **Governing References**: [`CLAUDE.md`](../CLAUDE.md), [`docs/mandate.md`](mandate.md), [`docs/universal_ui_theme.md`](universal_ui_theme.md), [`docs/conventions.md`](conventions.md), [`archive/12_Dual-Lens_Interactive_Axiom_stages_cleanup.md`](../archive/12_Dual-Lens_Interactive_Axiom_stages_cleanup.md)

---

## 1. Context & Design Baseline

The **Homepage** ([`app/views/physics/home.php`](../app/views/physics/home.php)), the **12 Topic Hubs** ([`app/views/physics/topic.php`](../app/views/physics/topic.php)), and the **Subtopic Treatises** ([`app/views/physics/subtopic.php`](../app/views/physics/subtopic.php)) now share a unified, authoritative **"Editorial Treatise + Precision Scientific Instrument"** aesthetic:
- Borderless Space Grotesk mastheads and open hairline ledgers instead of heavy boxed watermark cards.
- Zero casual emoji clutter across primary editorial surfaces.
- Uncovered `60fps` Dual-Lens and Powers-of-Ten interactive stages with dedicated telemetry/hint bars and hover-to-ignite preview plates.
- Direct, verified `1:1` deep-links into the Equation Explainer (`?id=<canonical-formula-id>`).

Several surrounding global chrome, simulation, lab-cockpit, and repository surfaces still carry earlier UI conventions. The five tracks below bring the rest of the platform to the same publication-grade standard, designed to be rolled out deliberately one track (or one page) at a time.

---

## Track 1 — Global Frame, De-Emojification & Dynamic Telemetry Parity *(✅ COMPLETED)*

Polishes every route simultaneously by upgrading the global shell and removing hardcoded stale counts.

1. **Retire Decorative System Emojis in Navigation & Tool Chrome**:
   - Replace casual emojis in [`app/views/physics/layout.php`](../app/views/physics/layout.php) mega-menus (`🎲 Random Subtopic`, `🌌 View All 12 Pillars`, `🔭 The Simulations Observatory`, `🌌`, `⏳`, `🚀`, `⚡`), [`app/views/physics/equation_explainer.php`](../app/views/physics/equation_explainer.php) tabs (`📖 Breakdown`, `🌌 Lineage Map`, `⚙️ CAS`), [`app/views/physics/universe_graph.php`](../app/views/physics/universe_graph.php) (`🔬 Equation Explainer`), and [`app/views/physics/lab_tools.php`](../app/views/physics/lab_tools.php) Crucible/Prism tabs (`🌀`, `🪐`, `⏳`, `⚡`, `👻`, `🌌`, `🧮`, `🏛️`, `⚛️`, `📐`, `📏`) with clean monochromatic inline SVG glyphs and domain accent dots.
2. **Harmonize Top-Right Primary Navigation Pills ([`app/views/physics/layout.php`](../app/views/physics/layout.php))**:
   - Currently `Topics`, `Simulations`, and `Lab Tools` use three disparate button classes (`btn-secondary`, `btn-simulations-nav`, and filled `btn-primary`), causing `Lab Tools` to appear permanently highlighted even when browsing a Topic Hub or Simulation.
   - Unify all three top-level pillar buttons into a consistent editorial nav style where `.nav-pillar-active` truthfully highlights only the active section.
3. **Add a Restrained Global Editorial Colophon Footer ([`app/views/physics/layout.php`](../app/views/physics/layout.php) & [`public/css/physics.css`](../public/css/physics.css))**:
   - `layout.php` currently terminates immediately after `<main class="container">` with no global site footer.
   - Add a minimal, hairline-ruled colophon footer across all routes with quick index links (`12 Disciplines`, `Simulations`, `Lab Cockpit`, `Equation Explainer`, `Universe Graph`, `Constants`, `Symbols`) and the platform's global convention stamp (`SI Units · Lorentzian Signature (−, +, +, +) · NIST CODATA 2022`).
4. **Eliminate Hardcoded Stale Formula Counts Across Views**:
   - Replace disparate hardcoded strings (`15,614` fallback in [`app/views/physics/home.php`](../app/views/physics/home.php), `"Search 15,600+ equations..."` in [`app/views/physics/equation_explainer.php`](../app/views/physics/equation_explainer.php), and `"15,584 Formulas"` in [`app/views/physics/universe_graph.php`](../app/views/physics/universe_graph.php)) with a single dynamic catalog count wired from the live canonical registry (`14,571` formulas, `1,704` subtopics).

---

## Track 2 — Bring `/physics/simulations` & `/physics/lab-tools` Into the New Editorial Standard *(✅ COMPLETED)*

Aligns the two interactive computational hubs with the Homepage and 12 Topic Hubs.

1. **Simulations Observatory Redesign ([`app/views/physics/simulations.php`](../app/views/physics/simulations.php))**:
   - Retire the legacy `min-height: 380px` boxed `.topic-card` watermark grid, inline `style="..."` blocks, and emoji domain filter pills (`🪐 Mechanics`, `🔥 Thermodynamics`, `🔍`).
   - Move the floating bottom telemetry gradient off `#observatory-hero-canvas` into an uncovered instrument console bar below the canvas (matching the `0`-occlusion rule from the 12 Topic Hub Axiom stages).
   - Present the 17 simulations in an open, scannable hairline/plate directory grouped cleanly by physical regime, engine badge (`WebGL2 GPU`, `RK4 Symplectic`, `FDTD PDE`), and governing identity.
2. **Canonical Formula ID Deep-Links on Individual Simulation Pages ([`app/views/physics/simulation_page.php`](../app/views/physics/simulation_page.php))**:
   - Resolve `"Dissect Equation →"` and bottom governing equation cards to canonical `?id=<formula_id>` URLs whenever mapped (rather than raw `?latex=...` query strings), guaranteeing 1:1 parity with curated Platinum cards and derivation trees in the Equation Explainer.
3. **Unified Physics Cockpit Polish ([`app/views/physics/lab_tools.php`](../app/views/physics/lab_tools.php))**:
   - Clean up floating HUD/badge overlays over `#cosmic-arena-canvas`, migrate inline `style="..."` attributes into dedicated stylesheet rules, and replace emoji system/prism pills with sharp scientific instrument controls.

---

## Track 3 — Subtopic Treatise Flow & External Asset Extraction *(✅ COMPLETED)*

Sharpens the reader journey from subtopic prose to equation lineage while shrinking cached HTML payloads.

1. **Direct `"Equation Explainer & Lineage →"` Action in Governing Identities ([`app/views/physics/_equations_partial.php`](../app/views/physics/_equations_partial.php))**:
   - When a reader expands any Governing Identity (`Breakdown +`) on a Subtopic page or Topic Hub drawer, include an explicit, one-click `Equation Explainer & Lineage →` link (`/physics/equation-explainer?id=<id>&domain=<domain>`) alongside the 3-column physical breakdown and variable tags.
2. **Extract Inline `<style>` & `<script>` From [`app/views/physics/subtopic.php`](../app/views/physics/subtopic.php) (`1,072` Lines → `~350` Lines)**:
   - Move the ~700 lines of inline CSS and variable-hover-glossary JS embedded at the bottom of `subtopic.php` (and inline `<style>` in `_equations_partial.php`) into dedicated, cache-busted external assets in `public/css/` and `public/js/`.
   - Benefits: eliminates ~24 KB of duplicated inline CSS/JS from every one of the 1,704 cached subtopic HTML files, leverages browser asset caching across page navigations, and brings `subtopic.php` cleanly back under the `< 1,000`-line view hygiene gate.

---

## Track 4 — `⌘K` Spotlight Search Upgrade *(✅ COMPLETED)*

Elevates the global `⌘K` search modal ([`app/views/physics/layout.php`](../app/views/physics/layout.php)) into a true scientific command palette.

1. **Categorized Result Groups & Typeset Math Previews**:
   - Group live results cleanly by entity class (`Disciplines & Subtopics`, `Canonical Equations`, `Simulations & CAS Workbenches`, `Constants & Symbols`) with subtle domain color accents and compact MathJax previews for matching formulas.
2. **Keyboard & Deep-Link Ergonomics**:
   - Ensure arrow-key selection (`↑` / `↓`), `Enter` navigation, and direct TeX/symbol token queries feel instantaneous on desktop and tablet (`≥ 768px`).

---

## Track 5 — Working-Tree & Automated Regression Suite Hygiene *(✅ COMPLETED — `7491d2884`)*

Restores a spotless Git working tree and `100%` pass rate across both Python and PHP test suites.

1. **Audit & Clean Local Working-Tree Drift**:
   - Inspect uncommitted JSON key-order / telemetry diffs across local formula shards, `formula_derivation_graph.json`, `formulas_hash_registry.json`, and `README.md`—either reverting pure formatting noise or committing intentional telemetry updates so `git status` is completely clean.
2. **Align 9 Drifted `pytest` Assertions (`297/306` → `306/306`)**:
   - Reconcile the 9 older Python test assertions that drifted after duplicate-alias consolidation (`15,614` → `14,571` canonical formulas, `103` → `105` multi-step proofs, `subtopic.php` line count, 2 shard taxonomy/lineage checks, and 4 mock assessment telemetry fixture tests) so `.venv/bin/python3 -m pytest tests/` and `composer test` both pass `100%`.

---

## Suggested Rollout Sequence

1. ~~**Track 5**~~ *(✅ Completed — `7491d2884`)*: Spotless `git status`, `100%` green `pytest` + `composer test`, extracted `subtopic_editorial.css`, and zero-drift hooks.
2. ~~**Track 1**~~ *(✅ Completed — `21ec441c7`)*: Unified global navbar pills, added the editorial colophon footer (with project disclaimer), removed all decorative UI emojis across 32 views/scripts, and wired single-source live catalog counts (`14,571` formulas / `1,704` subtopics).
3. ~~**Track 2**~~ *(✅ Completed — `d2ce887d4`..`fdceaa76a`)*: Modernized `/physics/simulations` (`d2ce887d4`), wired canonical `?id=` equation deep-links + elevated legacy narratives across all 17 individual simulation sandboxes (`76c17257a`), and uncovered `#cosmic-arena-canvas` + rebuilt `/physics/lab-tools` into open hairline editorial ledgers (`fdceaa76a`).
4. ~~**Track 3**~~ *(✅ Completed — `fd57472d2`)*: Wired Option 1 direct Equation Explainer clicks + in-drawer `Open in Equation Explainer & Lineage →` links across all `1,704` subtopics and `12` Topic Hub drawers, and extracted `equations_ledger.css` + `subtopic_glossary.js` (`0` inline `<style>` or executable `<script>` blocks remaining across all `1,716` cached pages).
5. ~~**Track 4**~~ *(✅ Completed)*: Upgraded the `⌘K` Spotlight Search command palette with 4 hairline-grouped entity sections, typeset MathJax equation previews, full indexing of all 17 Simulations & 8 Lab Workbenches, balanced constant/symbol quotas with `#<slug>` deep-links, scope filter pills (`Tab` cycling), and a zero-query Quick Jump & Example Chips state.
