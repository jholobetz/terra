# Universal UI Theme — Editorial Instrument & Hairline Ledger Standard

> **Status**: Active Design System & Stylesheet Specification  
> **Shared Stylesheet**: [`public/css/workbench_theme.css`](../public/css/workbench_theme.css) *(single `.wb-*` namespace — opt-in via `'extra_css' => ['workbench_theme.css']`)*  
> **Companion Specifications**: [`docs/mandate.md`](mandate.md) *(Full-View `≥ 768px` Charter)*, [`docs/optics.md`](optics.md) *(Academic Credibility)*, [`docs/UX_and_more_cleanup.md`](UX_and_more_cleanup.md) *(Active Alignment Tracks)*

---

## 1. Architectural Principle: One Visual Theme, One `.wb-*` Namespace, Two Layout Modes

Every interactive workbench, simulation console, and reference registry in Physics Lab (and future Chemistry / Mathematics Lab manifolds) adheres to **one unified editorial visual theme** and **one shared `.wb-*` CSS namespace** in [`public/css/workbench_theme.css`](../public/css/workbench_theme.css).

> [!IMPORTANT]
> **Anti-Fragmentation Rule**: Do **not** introduce parallel theme files or competing layout prefixes (such as a separate `.el-*` / `editorial_ledger.css`). Both interactive split-rail instruments and open hairline reference ledgers share the same `.wb-container`, `.wb-header`, `.wb-btn-mini`, `.wb-tab`, and `#<slug>` `.is-target-highlight` primitives inside `workbench_theme.css`.

### Core Design Tenets
1. **Calm Academic Restraint**: Solid `#ffffff` / `#f8fafc` `Space Grotesk` headings, unboxed `1px` hairline dividers, muted `#94a3b8` / `#64748b` metadata, and zero decorative UI emojis, neon glow halos, gradient-fill page titles, or `20px–24px` bubble pills.
2. **Full-View Workstation & Tablet Precision (`≥ 768px`)**: Per [`docs/mandate.md`](mandate.md) (*Section 3*), layouts target desktop, laptop, and tablet displays (`≥ 768px`) with side-by-side instrumentation and multi-column numerical alignment; `< 768px` smartphone reflow is an explicit non-goal.
3. **Above-the-Fold Immediacy & Live-on-Load**: Keep command headers compact so live canvases, symbolic transformations, or reference rows appear immediately on load—never hide small reference catalogs inside collapsed 3D card stacks or empty placeholder walls.
4. **Overflow-Safe Mathematical Wells**: Every grid track uses `minmax(0, 1fr)` + `min-width: 0`, and every display-math well or wide table uses `overflow-x: auto` so long LaTeX expressions never clip or push horizontal scroll.

---

## 2. Modernized Editorial Design Tokens (`.wb-*`)

*Supersedes the November 2026 frosted-glass (`14px` blur cards), gradient-fill `<h1>`, and `20px` bubble-pill tokens.*

| Token / Element | Editorial Standard |
| :--- | :--- |
| **Outer Container (`.wb-container`)** | `max-width: 1180px` (`1100px–1260px` per instrument density), `padding: 6px 0 48px` |
| **Command Header (`.wb-header h1`)** | `1.65rem`, `Space Grotesk` `700`, `line-height: 1.15`, **solid `#ffffff`** (no gradient text fill) |
| **Header Tagline (`.wb-tagline`)** | `0.88rem`, `#94a3b8`, stacked cleanly under `<h1>` above a `1px solid rgba(255, 255, 255, 0.09)` hairline |
| **Control & Button Radii** | **`5px–7px` editorial corners** (`7px` global header & primary triggers, `6px` search inputs & `.wb-btn-mini`, `5px` filter pills & `.wb-count-pill` / `.wb-status-pill` — **zero `20px+` bubble pills**) |
| **Panel Surfaces (`.wb-card`)** | Restrained slate panel (`background: rgba(15, 23, 42, 0.45); border: 1px solid rgba(255, 255, 255, 0.09); border-radius: 8px;`) — reserved strictly for interactive instrument controls and canvas/CAS stages, never wrapped around open directories or reference tables |
| **Hairline Ledger Dividers** | `1px solid rgba(255, 255, 255, 0.085)` horizontal rules, transparent row background, `2px` left-edge accent bar (`--wb-accent` / `--row-accent`) + `rgba(255, 255, 255, 0.024)` hover wash |
| **Typography & Numerals** | `Space Grotesk` for headings, symbols, and numerical readouts (`font-variant-numeric: tabular-nums`); `Inter` for prose descriptions; `#ffd700` gold MathJax for canonical equations and physical symbols |
| **Spotlight `#<slug>` Arrival (`.is-target-highlight`)** | `scroll-margin-top: 96px` (clears sticky navbar), `2px` left accent border, and calm highlight wash triggered on initial `#hash` load and in-page `hashchange` |

---

## 3. Two Structural Layout Modes Inside `.wb-*`

Both layouts sit beneath the same `.wb-container` and `.wb-header`, and can be combined (for example, placing a `.wb-ledger` inside `.wb-stage`).

### Mode A — Split-Rail Instrument / Categorized Registry (`.wb-grid`)
Use when a user manipulates multi-parameter controls, presets, or high-cardinality category filters (`300+` items) on a sticky left rail while inspecting a live right-hand stage (*Legendre Transformer*, *Noether's Vault*, *Rosetta Stone*, *Correspondence Workspace*, *Anthropic Tuner*, *Universe Graph*, *Symbols & Manifold Lexicon*).

```html
<article class="wb-container" style="--theme-color: #38bdf8; --theme-bg-color: rgba(56, 189, 248, 0.10); --theme-border-color: rgba(56, 189, 248, 0.35);">
    <header class="wb-header wb-header--split">
        <div class="wb-header-copy">
            <h1>Instrument or Registry Title</h1>
            <p class="wb-tagline">Concise one-line physical purpose.</p>
        </div>
        <div class="wb-header-actions">
            <a href="/physics/lab-tools" class="wb-btn-mini">Lab Tools</a>
        </div>
    </header>

    <div class="wb-grid">
        <aside class="wb-rail" aria-label="Controls">
            <div class="wb-card wb-rail-card">
                <div class="wb-card-head">
                    <h2>Parameters</h2>
                    <button type="button" class="wb-btn-mini">Reset</button>
                </div>
                <!-- Presets, dials, or category filter stack -->
                <div class="wb-context-bar" aria-live="polite">
                    Hover or adjust any parameter to inspect its physical role.
                </div>
            </div>
        </aside>

        <div class="wb-stage">
            <!-- Live canvas, symbolic transformation panes, or symbol grid -->
        </div>
    </div>
</article>
```

### Mode B — Open Hairline Reference Ledger (`.wb-toolbar` + `.wb-section` + `.wb-ledger`)
Use for reference catalogs, numerical lookup tables, and open directories where all entries should be scannable at a glance without a permanent `290px` sidebar (*Fundamental Physical Constants*, and harmonized visually with *Simulations Directory*, *Lab Tools Directory*, and *Subtopic Governing Identities*).

- **`.wb-ledger`** *(default)*: Full-width horizontal hairline rows — ideal for aligned multi-column numerical/equation reference tables (`/physics/constants` 4-column CODATA 2022 ledger: *Symbol · Name & Physical Role · Tabular SI Value & Provenance · Copy Value / Copy TeX*).
- **`.wb-ledger.wb-ledger--2col`**: Open 2-column hairline directory grid (`grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 38px;`) — ideal for tool/simulation directories.

```html
<article class="wb-container" style="--theme-color: #38bdf8;">
    <header class="wb-header wb-header--split">
        <div class="wb-header-copy">
            <h1>Fundamental Physical Constants</h1>
            <p class="wb-tagline">NIST CODATA 2022 recommended values across four physical regimes.</p>
        </div>
        <div class="wb-header-actions">
            <a href="/physics/symbols" class="wb-btn-mini">Symbols Lexicon</a>
        </div>
    </header>

    <div class="wb-toolbar">
        <div class="wb-search-wrap">
            <input type="text" class="wb-search-input" placeholder="Filter by name, symbol, unit, or value..." autocomplete="off">
        </div>
        <div class="wb-tabs" role="tablist">
            <button type="button" class="wb-tab active" data-regime="all">All <span class="wb-count-pill">24</span></button>
            <!-- Regime filter pills -->
        </div>
    </div>

    <section class="wb-section" style="--section-accent: #38bdf8;">
        <div class="wb-section-head">
            <div class="wb-section-title-wrap">
                <span class="wb-section-num">01</span>
                <h2 class="wb-section-title">Spacetime &amp; Planck Scale</h2>
            </div>
            <span class="wb-section-caption">Relativistic causality, gravity, and quantum-gravity limits</span>
        </div>

        <div class="wb-ledger">
            <div class="wb-ledger-row" id="c">
                <!-- Aligned columns: Gold MathJax symbol | Name + 1-line role | Scientific value + unit + Exact SI / CODATA 2022 | Copy Value / Copy TeX -->
            </div>
        </div>
    </section>
</article>
```

---

## 4. Scoped MathJax & `#<slug>` Deep-Link Helpers

### A. Scoped MathJax Typesetting
Never call `MathJax.typesetPromise()` without target elements (which re-scans the entire `document.body`), and fall back safely to `window.ensureMathJax()` on deferred loads:

```js
function typesetWorkbenchMath(elements) {
    const targets = (Array.isArray(elements) ? elements : [elements]).filter(Boolean);
    if (!targets.length) return;
    if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
        window.MathJax.typesetPromise(targets).catch(err => console.warn('MathJax typeset error:', err));
    } else if (typeof window.ensureMathJax === 'function') {
        window.ensureMathJax()
            .then(mj => mj && mj.typesetPromise && mj.typesetPromise(targets))
            .catch(() => {});
    }
}
```

### B. Spotlight `#<slug>` Arrival Contract
Any registry anchored by `⌘K` Spotlight Search (`/physics/constants#<slug>`, `/physics/symbols#<slug>`) must:
1. Listen on both `DOMContentLoaded` and `window.addEventListener('hashchange', ...)` (supporting in-page `⌘K` jumps when already viewing the registry).
2. Clear or widen any active category/text filter if the targeted `#<slug>` element is currently hidden.
3. Scroll the target element smoothly into view (respecting `scroll-margin-top: 96px`) and apply `.is-target-highlight`.

---

## 5. Code-Reality Stylesheet & Adoption Map

*(Audited January 2027 — reflects actual stylesheet bindings in `PhysicsController.php` and `app/views/physics/*.php`, with `0` inline `<style>` blocks remaining across all public physics views.)*

### A. Dedicated Core Editorial Surfaces (`100%` Editorial Standard Live)
| Surface | Route(s) | Active Stylesheet(s) | Status |
| :--- | :--- | :--- | :--- |
| **Global Header, Colophon & `⌘K` Spotlight 2.0** | All routes (`layout.php`) | [`public/css/physics.css`](../public/css/physics.css) | ✅ Live (`7px` header bar, colophon, `0ms` ghost text) |
| **Encyclopedia Homepage Atlas** | `/physics` | [`public/css/home_atlas.css`](../public/css/home_atlas.css) | ✅ Live (Powers-of-Ten bar & 12-discipline atlas) |
| **12 Topic Hub Constellations & Axiom Stages** | `/physics/topic/@slug` | [`public/css/topic_constellation.css`](../public/css/topic_constellation.css) | ✅ Live (`12/12` Dual-Lens `60fps` Axiom Stages) |
| **1,704 Subtopic Treatises & Identity Ledgers** | `/physics/subtopic/@slug` | [`public/css/subtopic_editorial.css`](../public/css/subtopic_editorial.css), [`public/css/equations_ledger.css`](../public/css/equations_ledger.css) | ✅ Live (Unboxed prose + Governing Identities ledger) |
| **Simulations Observatory & 17 Sandboxes** | `/physics/simulations`, `/physics/simulations/@slug` | [`public/css/simulations_observatory.css`](../public/css/simulations_observatory.css), [`public/css/equations_ledger.css`](../public/css/equations_ledger.css) | ✅ Live (unused `'workbench_theme.css'` link removed) |
| **Unified Lab Tools Cockpit & Directory** | `/physics/lab-tools` | [`public/css/lab_tools.css`](../public/css/lab_tools.css) | ✅ Live (Uncovered `60fps` Cosmic Arena + open 2-col ledger) |
| **Physics Universe Derivation Graph** | `/physics/universe-graph` | [`public/css/universe_graph.css`](../public/css/universe_graph.css) | ✅ Live |

### B. `.wb-*` (`workbench_theme.css`) & Remaining View Hygiene Ledger
Tracked in [`docs/UX_and_more_cleanup.md`](UX_and_more_cleanup.md):

| Route | Template | Current CSS State in Code | Target in `UX_and_more_cleanup.md` |
| :--- | :--- | :--- | :--- |
| `/physics/constants` | `constants.php` | Loads modernized `workbench_theme.css` (`.wb-*` Mode B) + `constants_reference.css` / `.js` (`191` lines; `0` inline `<style>`/`<script>`) | ✅ **Track 1 Completed** (Open 4-regime CODATA 2022 ledger, `× 10ⁿ` notation, `#<slug>` arrival) |
| `/physics/symbols` | `symbols.php` | Loads modernized `workbench_theme.css` (`.wb-*` Mode A) + `symbols_lexicon.css` / `.js` (`194` lines; `0` inline `<style>`/`<script>`) | ✅ **Track 1 Completed** (Deduplicated `.wb-*` header/search, `#<slug>` arrival) |
| `/physics/equation-explainer` | `equation_explainer.php` | Loads `equation_explainer.css` (`0` presentation inline `style=` attributes; handler `<script>` merged into `equation_explainer.js`) | ✅ **Track 2 Completed** (Unboxed Hero Stage, flat `8px` panels, hairline right-column narrative) |
| `/physics/legendre-transformer` | `legendre_transformer.php` | Loads `workbench_theme.css` (`.wb-*` Mode A) + `analytical_workbenches.css` (`.legendre-wb`, `195` lines; `0` inline `<style>` / `style=`) | ✅ **Track 3 Completed** (Editorial split-rail SymPy CAS workbench, `0` UI emojis) |
| `/physics/notation-toggle` | `notation_toggle.php` | Loads `workbench_theme.css` (`.wb-*` Mode A) + `analytical_workbenches.css` (`.rosetta-wb`, `121` lines; `0` inline `<style>` / `style=`) | ✅ **Track 3 Completed** (Dynamic per-law `--wb-accent` binding, side-by-side compare stage) |
| `/physics/noethers-vault` | `noethers_vault.php` | Loads `workbench_theme.css` (`.wb-*` Mode A) + `analytical_workbenches.css` (`.noether-wb`, `115` lines; `0` inline `<style>` / `style=`) | ✅ **Track 3 Completed** (Shared `.playground-section`, dynamic symmetry `--wb-accent` binding) |
| `/physics/correspondence-workspace` | `correspondence_workspace.php` | Loads `workbench_theme.css` (`.wb-*` Mode A) + `analytical_workbenches.css` (`.correspondence-wb`, `126` lines; `0` inline `<style>` / `style=`) | ✅ **Track 3 Completed** (Shared `.playground-section`, Ehrenfest & Wigner phase-space console) |
| `/physics/anthropic-tuner` | `anthropic_tuner.php` | Loads `workbench_theme.css` (`.wb-*` Mode A) + `analytical_workbenches.css` (`.tuner-wb`, `93` lines; `0` inline `<style>` / `style=`) | ✅ **Track 3 Completed** (3-tile multi-scale solver, recalculated metrics table & boundaries console) |
