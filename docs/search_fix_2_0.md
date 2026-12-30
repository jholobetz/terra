# Physics Lab — Spotlight Search 2.0: Calm Focus, Relevance Tiering & Predictive Autocomplete (`search_fix_2_0.md`)

> **Document Status**: Active UX, Relevance & Predictive Search Plan (Steps 1–2 Completed)  
> **Created**: 2026-12-30  
> **Baseline Commit**: `e7de81494` (Track 4 Command Palette Upgrade)  
> **Target Form Factor**: Full-View Scientific Workstation, Laptop & Tablet (`≥ 768px` per [`docs/mandate.md`](mandate.md))  
> **Primary Files in Scope**:
> - [`app/views/physics/layout.php`](../app/views/physics/layout.php) (`#search-modal-trigger` & `#search-modal`)
> - [`public/js/search_engine.js`](../public/js/search_engine.js)
> - [`public/css/physics.css`](../public/css/physics.css) (`.search-modal-trigger` & `.search-modal` rules)
> - [`app/logic/PhysicsService.php`](../app/logic/PhysicsService.php) (`PhysicsService::searchContent()`)

---

## 1. Executive Summary & Live Audit Findings

Commit `e7de81494` (Track 4) established unified `⌘K` search coverage across all `14,571` Canonical Equations, `1,704` Subtopic Treatises, `12` Discipline Hubs, `17` Numerical Simulations, `8` Lab Workbenches, and Fundamental Constants & Symbols, along with live MathJax equation previews.

Live testing and UX review uncovered **six concrete refinements** needed to make `⌘K` feel calm, fast, and authoritative:

1. **Cognitive Mode Collision on Open (`0` Characters Typed)** *(Fixed in Step 1)*:
   - Opening `⌘K` previously dropped a ~500px menu containing 5 scope pills, 6 example chips, 6 two-line Quick Jump cards duplicating the top navbar, and a 4-shortcut footer (~22 interactive elements) before a single letter was typed.
2. **LaTeX Mid-Token Character Slicing Bug (`103` Long Equations)** *(Fixed in Step 1)*:
   - `sanitizePreviewTex()` in [`public/js/search_engine.js`](../public/js/search_engine.js) previously sliced equations longer than `180` characters via `str.slice(0, 177) + ' \\dots'`.
   - On the `222`-character Boyer–Lindquist Kerr metric (`Relativistic Kerr Black Hole Raytracer`), character `177` severed both an open `\left(` and an open `\frac{2Ma^2 r\sin` mid-command, causing MathJax to abort TeX compilation and display raw `\` escape characters (`101` canonical formulas + `2` simulations exceed `180` characters). Raw LaTeX must never be truncated by arbitrary byte index; `.sp-item-math` handles wide equations via CSS `overflow-x: auto`.
3. **Hardcoded Group Order Overriding Closer Matches (`"kerr metric"` Investigation)**:
   - Typing `"kerr metric"` placed **`Relativistic Kerr Black Hole Raytracer`** (which only matched `"Kerr Metric"` via a secondary tag) above **`The Kerr Metric`** (`/physics/subtopic/kerr-metric`, an exact slug and title match!) because `renderGroupedResults()` hardcoded `Simulations & Lab Workbenches` as Group #1 regardless of match quality.
4. **MariaDB Full-Text Body Frequency Outscoring Exact Subtopic Titles**:
   - Inside `Disciplines & Treatises`, querying `"kerr metric"` returned:
     1. `Black Holes` (`/physics/subtopic/black-hole`)
     2. `Nuclear Equation of State` (`/physics/subtopic/nuclear-eos`)
     3. `The Kerr Metric` (`/physics/subtopic/kerr-metric`)
   - Because `MATCH(title, content) AGAINST(? IN NATURAL LANGUAGE MODE)` weights `title` and a 900-word `content` body equally (`1x`), long articles repeating the word `"metric"` 14 times outscored the article literally titled **`The Kerr Metric`**.
   - Similarly, in `Canonical Equations`, auxiliary leaf definitions (`Kerr Metric Auxiliary Function Sigma`) outranked the foundational line element (`Frame-Dragging (Kerr Metric)`) because `"Kerr Metric"` appeared at character 0 of the auxiliary title rather than inside parentheses.
5. **Redundant Row Badges & Multi-Tier Visual Clutter**:
   - Section headers already label **`CANONICAL EQUATIONS`** and **`DISCIPLINES & TREATISES`**, yet every row inside them repeats a colored `[Canonical Equation]` or `[Treatise]` badge, while simulation/workbench rows wedge full display equations between titles and descriptions.
6. **Opportunity for Calm `0ms` Inline Predictive Autocomplete**:
   - Once Tier 0 / Tier 1 title ranking guarantees that typing `"kerr m"` places **`The Kerr Metric`** at `#1`, the input bar itself can render quiet inline ghost-text completion (`kerr m` + muted `etric`) at `0ms` keystroke latency.

---

## 2. Guiding Principle: Progressive Disclosure & Relevance First

> **"Open like Spotlight; rank exact concepts first; complete predictively without visual noise."**

- **State 0 — Calm Input Capsule (`0` characters typed)**: Single-row floating search capsule (`~56px` tall, `740px` wide) anchored at `11vh` with zero drawer or duplicate menus underneath.
- **State 1 — Relevance-Ranked Results + Inline Ghost Completion (`≥ 1` character typed)**: Instant inline prefix ghost text inside the input bar (`≥ 2` chars), while the grouped results drawer unfolds seamlessly as soon as matches arrive, led by the group containing the closest match.

---

## 3. Step-by-Step Implementation Roadmap

### Step 1 — Calm Spotlight Open State & LaTeX Integrity *(✅ COMPLETED — `59c5a0f97`)*
**Goal**: Eliminate the "confronted with a full menu" experience on open and fix long-equation MathJax rendering.

1. **Pure Spotlight Capsule on Open**:
   - Removed the 6-card **Quick Jump Instruments** grid and **Try Searching** chip cloud from [`public/js/search_engine.js`](../public/js/search_engine.js), simplified the input placeholder in [`app/views/physics/layout.php`](../app/views/physics/layout.php), and hid `.sp-scope-bar`, `.search-modal-body`, and `.sp-footer-bar` in [`public/css/physics.css`](../public/css/physics.css) until `.has-query` is active on result arrival.
2. **Intact LaTeX Rendering**:
   - Removed `str.slice(0, 177)` from `sanitizePreviewTex()` so all long equations (including the 222-char Kerr metric and 101 long canonical formulas) compile cleanly in MathJax.

---

### Step 2 — Unified Relevance Tiering & Result Row De-Cluttering *(✅ COMPLETED)*
**Goal**: Ensure a more specific query always brings the closest conceptual or mathematical match to `#1`, and make result rows calmer to scan.

1. **Unified Match-Closeness Tiers (`match_tier` `0`–`3`) in [`app/logic/PhysicsService.php`](../app/logic/PhysicsService.php)**:
   - Compute a deterministic integer `match_tier` (`0` = strongest, `3` = weakest) on every returned item across Subtopics, Topics, Formulas, Simulations, Workbenches, Constants, and Symbols:
     - **Tier 0 (Exact Concept / Title / Slug Match)**:
       - Exact slug (`kerr-metric`), exact normalized title ignoring leading `"The "` / `"A "` (`The Kerr Metric`), exact constant/symbol token (`ħ`, `\hbar`, `c`), direct LaTeX structural match, or canonical parenthesized title (`Frame-Dragging (Kerr Metric)` / `Twist Factor (The Kerr Metric)`).
     - **Tier 1 (Primary Title Prefix or Exact Multi-Word Title Phrase)**:
       - Title starts with the query or contains the exact multi-word phrase, with primary laws ranked ahead of `"Auxiliary Function"`, `"Term"`, `"Component"`, or `"Factor"` leaf definitions.
     - **Tier 2 (All Query Tokens Present in Title)**:
       - e.g., query `"kerr raytracer"` matching `"Relativistic Kerr Black Hole Raytracer"`.
     - **Tier 3 (Body Prose, Keyword, Tag, or Partial Token Match)**:
       - e.g., `"kerr metric"` matching `Relativistic Kerr Black Hole Raytracer` via `tags` or `Black Holes` via body prose.
   - **SQL Subtopic Title Boost**:
     - Upgrade the `FROM subtopics` query in `PhysicsService::searchContent()` (plus a `title LIKE` union/boost so short words or exact title phrases never miss MariaDB's full-text stopword/threshold quirks) to sort by **Title/Slug Tier ASC, `MATCH(title, content)` score DESC**—putting **`The Kerr Metric`** firmly at `#1` ahead of `Black Holes` and `Nuclear Equation of State`.
2. **Dynamic Relevance-Driven Group Ordering in [`public/js/search_engine.js`](../public/js/search_engine.js)**:
   - Sort non-empty result groups by each group's **best `match_tier`** (`min(item.match_tier)`), using the natural encyclopedia hierarchy as the tie-breaker:
     1. **`Disciplines & Treatises`**
     2. **`Canonical Equations`**
     3. **`Simulations & Lab Workbenches`**
     4. **`Constants & Symbols`**
   - Result:
     - `"kerr metric"` → **`Disciplines & Treatises` (`The Kerr Metric`)** appears at **#1** (`Enter` opens `/physics/subtopic/kerr-metric` immediately), followed by **`Canonical Equations`**, then **`Simulations & Lab Workbenches`**.
     - `"kerr raytracer"`, `"double pendulum"`, or `"legendre"` → **`Simulations & Lab Workbenches`** holds the Tier 0/1 match and automatically floats to **#1**.
     - `"ħ"` or `"planck constant"` → **`Constants & Symbols`** holds the Tier 0 match and floats to **#1**.
3. **De-Clutter Result Rows**:
   - Remove redundant `[Canonical Equation]` and `[Treatise]` pill badges (since group headers already identify the section).
   - Keep right-aligned metadata muted and strictly informative: `Discipline Hub` (only on the 12 hubs), solver/engine name on Simulations/Workbenches (`WebGL2 GLSL Raytracer`, `SymPy CAS`), and exact SI value/unit on Constants/Symbols (`1.054571817e-34 J·s`).
   - Omit display equations on Simulation & Workbench rows (`Title + 1-line summary + muted solver label`), and clamp prose snippets to 1 crisp line (`-webkit-line-clamp: 1`) so 7–9 hits scan effortlessly without scrolling.

---

### Step 3 — `0ms` Inline Predictive Ghost-Text Autocomplete *(✅ COMPLETED)*
**Goal**: Provide calm, instantaneous inline word/phrase completion synchronized with Relevance Tiering.

1. **Lazy Client-Side Canonical Title Dictionary (`0ms` Keystroke Latency)**:
   - Expose a compact, cacheable endpoint/payload (or reuse `/physics/search-index` enriched with the 12 Hubs, 17 Simulations, 8 Workbenches, Constants, and top named Equations, loaded lazily the first time `⌘K` opens) containing canonical display titles + leading-`"The "`-stripped aliases.
2. **Synchronized Ghost-Text Mirror Overlay**:
   - Layer `#modal-search-input` transparently over an identically styled `.sp-input-mirror` (`<span class="sp-mirror-typed"></span><span class="sp-mirror-ghost"></span>`).
   - Render the user's exact typed characters in `.sp-mirror-typed` (invisible) and append the untyped suffix in muted slate `.sp-mirror-ghost` (`color: rgba(148, 163, 184, 0.46)`), preventing any 1px horizontal shift on diacritics (`"schro"` + `"dinger's Equation"` → upgrades to `"Schrödinger's Equation"` upon acceptance).
3. **4 Calm-UX Guardrails**:
   - **Strict Prefix Match Only**: Only suggest when `query.length >= 2`, the caret is at the end of the input (`selectionStart === value.length`), and a canonical title (or `"The "`-stripped title) starts with the query (case- and diacritic-folded). Show nothing on raw LaTeX expressions (`\nabla \times`) or non-prefix queries.
   - **Concise Phrase Cap (`≤ 42` chars)**: Exclude overly long 10+ word technical sub-formula titles from ghost completion so suggestions stay crisp (`kerr metric`, `lagrangian mechanics`, `noether's theorem`, `double pendulum`).
   - **`Tab` & `→` Ergonomics (Autocomplete First, Scope Second)**:
     - When a ghost-text suffix is visible (and caret is at the end), pressing **`Tab`** or **`→` (Right Arrow)** accepts the completion and triggers search immediately.
     - When no ghost-text suffix is visible, **`Tab` / `Shift+Tab`** cycles the 5 Scope Filter Pills as before.
   - **Top-Hit Synchronization**: Prefer the prefix completion matching the active `#1` result row whenever available so `Enter` (open `#1` immediately) and `Tab`/`→` (complete text to keep refining) never disagree.

---

### Step 4 — Editorial Navbar Trigger Geometry & Deterministic `$0.00` Local Zero-Match Rescue *(✅ COMPLETED)*
**Goal**: Align the entire global header bar on `7px` editorial geometry and replace unprompted background embedding calls with a deterministic `$0.00` local typo & multi-token conceptual rescue pass that works identically on `localhost` and `https://physicslab.ca`.

1. **Unified `7px` Header Geometry (`4A`)**:
   - Updated `.search-modal-trigger` and `nav .btn` (`.nav-pillar-btn`) in [`public/css/physics.css`](../public/css/physics.css) and [`app/views/physics/layout.php`](../app/views/physics/layout.php) from legacy `20px–24px` bubble pills to `7px` editorial corners with matching slate fill, `rgba(255, 255, 255, 0.12)` hairline borders, neutral hover illumination, and OS-aware `⌘K` (macOS/iPadOS) vs. `Ctrl K` (Windows/Linux).
2. **`$0.00` Local Typo & Conceptual Multi-Token Rescue (`Rescue Option 1`)**:
   - Removed automatic `/physics/api/semantic-search` fetches from [`public/js/search_engine.js`](../public/js/search_engine.js) and added `PhysicsService::rescueZeroMatchSearch()` in [`app/logic/PhysicsService.php`](../app/logic/PhysicsService.php) (edit-distance spelling rescue against the `3,950`-phrase dictionary + stopword-stripped, singular-stemmed multi-token conceptual overlap).

---

## 4. Rollout Sequence

1. ~~**Step 1**~~ *(✅ Completed — `59c5a0f97`)* — Pure Spotlight capsule & intact long-equation LaTeX rendering.
2. ~~**Step 2**~~ *(✅ Completed — `fe6155164`)* — Relevance Tiering (`"kerr metric"` → `The Kerr Metric` `#1`), dynamic group ordering, multi-word simulation/workbench matching, and Option A badge-free rows.
3. ~~**Step 3**~~ *(✅ Completed — `1860b231d`)* — `0ms` Inline Predictive Ghost-Text Autocomplete (`/physics/api/search-prefixes`, `3,950` TeX-free phrases, `37.3 KB` gzipped, `Tab`/`→` completion & diacritic upgrade).
4. ~~**Step 4**~~ *(✅ Completed)* — Unified `7px` editorial navbar geometry (`4A`), OS-aware `⌘K`/`Ctrl K` badge, and deterministic `$0.00` local typo & conceptual rescue (`Rescue Option 1`).
