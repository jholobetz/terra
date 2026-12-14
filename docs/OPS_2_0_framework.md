# OPS 2.0 Framework — The Whole-Node Pedagogical & Scientific Standard

> **Document Status**: Draft v1 (Working Constitution for Review & Iteration)  
> **Scope**: Subtopic Treatises, Inline & Display Math, Attached Formula Decks, Canonical Formula Shards, and Derivation Lineage DAG  
> **Governing References**: [`docs/mandate.md`](mandate.md), [`docs/conventions.md`](conventions.md), [`docs/cost_governance.md`](cost_governance.md), [`docs/roadmap.md`](roadmap.md)

---

## 1. Purpose: From Formatting Compliance (`OPS 1.0`) to Authentic Physics Teaching (`OPS 2.0`)

The **Organic Platinum Standard 1.0 (`OPS 1.0`)** served as Physics Lab's initial structural shield during rapid catalog expansion (`1,704` subtopics and `14,571` canonical formulas). By enforcing valid HTML paragraphs, balanced MathJax/SVG rendering, zero broken links, and zero conversational bullet-point listicles via [`integrity_shield.py`](../integrity_shield.py) and [`scripts/lib/ops_validator.py`](../scripts/lib/ops_validator.py), OPS 1.0 eliminated superficial chatbot formatting.

However, a zero-bias **Blind Stratified Random Audit (`seed = 20261213`)** across all 12 domains demonstrated that mechanical syntactic proxies alone suffer from **Goodhart's Law**:

1. **The Cookie-Cutter Essay Mold**: Forcing every topic—whether a fundamental PDE, a laboratory cryostat, or an astronomical effect—into the exact same 6-paragraph, 750–900 word block with a mandatory 2–4 MathJax-per-paragraph metronome and a forced final "cross-hub / classical-limit" paragraph made articles feel stamped out of a factory.
2. **Bulk-Graduation Padding**: To satisfy rigid OPS 1.0 word-count and cross-hub link floors, ~11% of legacy articles (`182` treatises) accumulated copy-pasted pseudoscientific filler (*"'stiffens' the vacuum"*, *"Axiomatic Measurement of the vacuum"*, *"sectoral rungs"*, misused *"Semiclassically"* transitions) while still scoring `100% Platinum` on syntactic checks.
3. **Disconnected Prose, Card Decks & Lineage**: OPS 1.0 audited HTML prose in isolation from its attached `formula_ids` deck and formula shards—allowing homograph card misfires ($z \to 0$ cosmological redshift attaching $Z \to 0$ zero stellar metallicity; $\mathrm{Re} \to 0$ Reynolds number attaching $\operatorname{Re}(z) \to 0$), sign-inverted card attachments, bare token scraps (`q_2`, `j = k`) masquerading as governing formulas, phantom `semantic_variables`, and tautological `parent_formula_id` links.

### The Core Thesis of OPS 2.0

* **OPS 1.0** remains the permanent automated **structural safety floor** (valid HTML, balanced TeX, zero broken links, zero unmapped prose equations).
* **OPS 2.0** is the **Whole-Node Pedagogical & Scientific Standard**:
  > *Every OPS 2.0 node teaches like an authentic university physicist (in the spirit of Purcell, Feynman, Landau & Lifshitz, and David Tong), follows a narrative structure suited to its physical subject, and maintains 100% mathematical, dimensional, convention, and lineage truth across its prose, display equations, attached formula deck, and upstream derivation graph.*

---

## 2. The Four Treatise Archetypes (& Category Hub Overviews)

Not every physics subtopic is the same kind of subject. Under OPS 2.0, authors must choose the natural **Archetype** that fits the topic rather than forcing every page into a uniform template:

| Archetype | Typical Examples | Natural Narrative Arc | Target Stripped Word Band |
| :--- | :--- | :--- | :---: |
| **A. Governing Law / Equation** | *Navier–Stokes Equations*, *Dirac Equation*, *Noether's Theorem*, *Crooks Fluctuation Theorem* | Physical conservation or symmetry tension $\to$ term-by-term construction of the equation (explaining what each term *physically pushes against*) $\to$ behavior in extreme dimensionless regimes $\to$ deeper parent theory or emergent limit. | `650 – 1,100` words |
| **B. Physical Phenomenon / Effect** | *Aharonov–Bohm Effect*, *Fermi Surfaces*, *Cherenkov Radiation*, *Rayleigh–Bénard Convection* | Lead directly with the striking observable effect or physical paradox $\to$ why naive classical or intuition-first reasoning fails $\to$ governing mathematical mechanism $\to$ real experimental signatures, detectors, and orders of magnitude. | `450 – 950` words |
| **C. Experimental Milestone / Apparatus** | *LIGO Interferometry*, *Stern–Gerlach Experiment*, *Michelson–Morley*, *Dilution Refrigerators* | Physical question or competing hypothesis at stake $\to$ apparatus physics and dominant noise/sensitivity floor (with real numerical scales, e.g. $h \sim 10^{-21}$) $\to$ readout equation linking measurement to theory $\to$ what theories the result ruled out. | `450 – 900` words |
| **D. Conceptual / Mathematical Structure** | *Bell's Theorem*, *Gauge Fixing*, *Ehrenfest Paradox*, *Symplectic Manifolds* | State the exact conceptual puzzle, obstruction, or invariance requirement in plain English $\to$ formalize the precise mathematical structure or inequality $\to$ walk through one concrete model/example that makes it click $\to$ resolve the #1 student misconception. | `450 – 950` words |
| **E. Category Hub Overview (`-overview`)** | *Classical Mechanics Overview*, *Fluid Dynamics and Nonlinear Systems* | Architectural map of the discipline's governing principles, how its major regimes transition into one another across scales, and its genuine physical bridges to neighboring hubs. | `750 – 1,200` words |

**The Clean-Ending Mandate**: When an article has explained its physics clearly and completely, **it ends cleanly**. Never pad a focused 500-word topic with filler paragraphs just to hit an artificial higher word count.

---

## 3. Prose, Subheadings, Display Equations & Mathematical Pacing

### A. Natural Physical Leads (Replacing the First-15-Words Circumlocution Trap)
* **Lead With Physics**: Open immediately with a physical phenomenon, conservation balance, experimental tension, or mathematical principle.
* **Ban Throat-Clearing, Not the Subject's Name**:
  * *Strictly Forbidden*: Dictionary definitions and meta-talk (*"Fermi surfaces are defined as..."*, *"This concept refers to..."*, *"In this article, we explore..."*, *"is a fundamental concept in..."*).
  * *Explicitly Allowed under OPS 2.0*: Naming the physical subject naturally inside an active opening sentence (e.g., *"Cherenkov radiation emerges whenever a charged particle traverses a dielectric medium faster than the local phase velocity of light \(v > c/n(\omega)\)..."*). Authors must never write contorted circumlocutions just to avoid mentioning the topic's name in the opening 15 words.

### B. Topic-Specific `<h3>` Section Subheadings (`0`, `2`, or `3` — Never `1`)
To eliminate intimidating grey walls of text on longer derivations without creating a new cookie-cutter checklist:
* **Allowed Tag**: Only `<h3>` is permitted for internal section headings inside subtopic `content` (`<h1>` is reserved for the page title; `<h2>` is reserved for major page chrome sections; `<ul>`, `<ol>`, `<li>` remain forbidden in encyclopedia prose).
* **Cardinality Rule (`0`, `2`, or `3`)**:
  * Compact articles (`< 650` words) should normally use **`0` subheadings** so 3–4 tight paragraphs are not sliced into single-paragraph fragments.
  * Longer treatises (`>= 650` words) may use **`2` or `3` subtle `<h3>` subheadings** to organize major physical movements.
  * A lone single `<h3>` tag (`1`) is never allowed.
* **Strict Ban on Generic Meta-Headings**:
  * *Forbidden*: `<h3>Introduction</h3>`, `<h3>Overview</h3>`, `<h3>Mathematical Formulation</h3>`, `<h3>Derivation</h3>`, `<h3>Applications</h3>`, `<h3>Limiting Cases</h3>`, `<h3>Conclusion</h3>`, `<h3>Summary</h3>`.
  * *Required*: Every `<h3>` must name **concrete physics specific to that topic** (e.g., `<h3>Pauli Exclusion in Reciprocal Momentum Space</h3>`, `<h3>De Haas–van Alphen Quantum Oscillations</h3>`, `<h3>Viscous Creeping Flow vs. High-Reynolds Inertial Cascades</h3>`).

### C. Centered Display Equations (`1–3` Centerpieces) + Inline Symbol Coupling
Real physics textbooks distinguish centerpiece governing equations from inline symbol references. OPS 2.0 adopts that exact typographic hierarchy:
* **Centered Display Equations (`\[ ... \]` $\to$ `<div class="math-display">`)**:
  * Pull **`1` to `3` key governing laws or central derivation steps** out of dense paragraph lines as centered display blocks (`\displaystyle` MathJax SVGs).
  * **Grammatical Weaving**: Display equations are grammatical parts of the surrounding sentence. Formulaic colon throat-clearing (*"is given by the following equation:"*, *"can be written as follows:"*) remains strictly forbidden.
  * **Immediate Physical Unpacking**: Follow a display equation by explaining what its competing terms *physically do* (e.g., advection steepening gradients vs. viscosity diffusing shear), rather than mechanically reciting a bulleted glossary of variable names.
  * **100% Card-Deck Backing**: Every display equation in an OPS 2.0 treatise **must** resolve to a canonical formula card present in that subtopic's `formula_ids` deck, guaranteeing that clicking any centerpiece display equation opens a full, verified Equation Explainer entry.
  * **Round-Trip Compiler Preservation**: [`scripts/expand_hub.py`](../scripts/expand_hub.py) compiles `\[ ... \]` to `<div class="math-display"><svg data-display="1" data-tex="...">...</svg></div>` and decompiles `data-display="1"` blocks back to `\[ ... \]` under `--export-slugs`.
* **Inline Math (`\( ... \)`) & Explicit Variable Coupling**:
  * Use inline math for symbols, parameters, compact assumptions (\(T \ll T_F\), \(\nabla\cdot\mathbf{u} = 0\)), and orders of magnitude (\(\Delta L \sim 10^{-18}\text{ m}\)).
  * Always couple named physical fields, operators, and tensors to their standard symbols on introduction (e.g., *"stress-energy tensor \(T_{\mu\nu}\)"*).

### D. Intentional Mathematical Pacing (Ending Quota Math)
* OPS 2.0 replaces the rigid OPS 1.0 rule requiring 2–4 inline MathJax expressions in every single `<p>` tag:
  * A derivation movement may naturally carry 5–7 expressions; an experimental apparatus paragraph may carry 1–2 quantitative scales or detector relations.
  * **Anti-Filler Floor**: Overall mathematical density must remain substantive ($\ge 6$ math expressions across a compact article, $\ge 10$ across a longer treatise), and **consecutive math-free paragraphs are forbidden** (no multi-paragraph stretches of ungrounded prose).

### E. Proportional Link Topology & Physically Earned Cross-Hub Bridges
* **Proportional Outgoing Links (`3–10`)**:
  * Compact articles (`< 650` words): minimum **`3`** unique outgoing subtopic links.
  * Standard/long treatises (`>= 650` words): minimum **`5`** unique outgoing subtopic links.
  * Minimum **`2` incoming links** from neighboring subtopics so zero nodes are orphaned.
* **Earned Cross-Hub Bridges Only**:
  * Cross-discipline links must reflect **genuine physical mechanisms** (e.g., *Fermi Surfaces* $\to$ white-dwarf electron degeneracy pressure in *Astrophysics*; *Langevin Equation* $\to$ *Johnson–Nyquist Thermal Noise* in *Electromagnetism*).
  * `-overview` Hub pages must feature $\ge 2$ earned cross-hub bridges.
  * Narrow intra-domain technical subtopics **may omit a cross-hub link** rather than fabricate an artificial final paragraph about quantum gravity, cosmology, or classical ray limits.

### F. Direct Physicist Voice & Forbidden Contamination Lexicon
Write with crisp, active physical precision and natural sentence rhythm—alternating concise physical premises with deductive clauses. The following lexical patterns fail OPS 2.0 linting automatically:
* **Phase 1 Mad-Libs & Fourth-Wall Leaks**: *"stiffens the vacuum"*, *"Axiomatic Measurement of the vacuum"*, *"primary cross-hub bridge"*, *"sectoral rungs"*, *"energetical rungs"*, *"unitary rungs"*, *"contract into deterministic rays"*, *"symmetries of the vacuum remains"*.
* **Ornate AI Clichés**: *"unassailable pinnacle"*, *"unassailable proof"*, *"rich tapestry"*, *"intricate dance"*, *"testament to"*, *"crucial cornerstone"*, *"ontological bedrock"*.
* **Misused Regime Labels**: Using *"Semiclassically"* to describe purely classical continuum, thermodynamic, or observational limits (reserve *semiclassical* strictly for $\hbar$-dependent WKB, Bohr–Sommerfeld, Ehrenfest, or curved-spacetime QFT regimes).

---

## 4. Subtopic Card Decks & Symbol-Glossary Separation

An OPS 2.0 page is graded as one cohesive unit—the reader should never encounter contradictions or junk cards below the prose.

1. **Curated Governing Card Deck (`3–8` Canonical Equations)**:
   * Every OPS 2.0 subtopic attaches **`3` to `8` canonical formula cards** (`4` to `12` on `-overview` hubs) representing the topic's core governing identities, key limiting regimes, and measurable predictions (including 100% of the article's centered display equations and `hero_math`).
   * Zero duplicate equations on the same subtopic page.
2. **Strict Separation of `symbol_or_term` Glossary Entries**:
   * Records with `record_type: "symbol_or_term"` (or lacking any relational operator `=`, `\equiv`, `\approx`, `\sim`, `<`, `>`, `\le`, `\ge`, `\ll`, `\gg`, `\propto`, `\to`, `\implies`) serve strictly as **inline symbol glossary definitions** for hover/click lookup on individual variables.
   * `symbol_or_term` records **must never** be attached to a subtopic's `formula_ids` bottom card deck, ranked ahead of equations in Formula Search, or assigned as `parent_formula_id` parents in the Derivation Lineage DAG.
3. **Convention, Unit & Case-Sensitive Homograph Parity**:
   * Both inline/display subtopic SVGs **and** all attached formula cards must obey the global **East-Coast `(-, +, +, +)` and SI Convention Charter** ([`docs/conventions.md`](conventions.md))—including inequality signs ($ds^2 < 0$ timelike, $ds^2 > 0$ and $(x - y)^2 > 0$ spacelike/microcausality) and explicit SI factors ($\varepsilon_0$, $\mu_0$, $c$, $\hbar$) unless natural units ($c = \hbar = 1$) are explicitly declared in context.
   * Automated or semi-automated card attachment must enforce **case sensitivity and domain affinity** so `z \to 0` (redshift) never attaches `Z \to 0` (metallicity), `\mathrm{Re} \to 0` (Reynolds number) never attaches `\operatorname{Re}(z) \to 0`, and opposite-sign potential conventions ($\pm\mu^2|\Phi|^2$) are never mixed on the same page.

---

## 5. Canonical Formula Card & Lineage DAG Standards

To graduate a formula card (or any card attached to an OPS 2.0 subtopic) to OPS 2.0 quality, it must satisfy five mathematical and structural invariants:

1. **Title-to-Equation Mathematical Truth**:
   * The displayed `equation` must be mathematically and numerically exact (prefactors, signs, operators, indices, domain of validity) for its `title`—no lecture-note arrow shorthands (`\implies K_{\text{kin}} \uparrow`), no embedded prose annotations (`\quad (\text{...})`), and no misnamed laws.
2. **1-to-1 Symbol & `semantic_variables` Parity (Zero Phantom Keys)**:
   * Every physical variable, operator, or constant appearing in the primary `equation` must be defined accurately in `semantic_variables`, and **`semantic_variables` must contain zero phantom keys absent from the primary `equation`** (consolidation of `notation_variants` must never leak variant-only symbols onto the Master's primary variable dictionary).
3. **Dimensional & SI Unit Consistency**:
   * Units declared in `semantic_variables` must be dimensionally mutually consistent with `equation` under SymPy dimensional verification ([`lib/cas/cas_engine.py`](../lib/cas/cas_engine.py)). SI units are mandatory by default unless `unit_system` and `title` explicitly specify Gaussian/CGS or Natural Units.
4. **Compact `notation_variants` (`<= 4` Distinct Two-Sided Forms)**:
   * Equivalent textbook notations of the same law live on the single canonical Master card under `notation_variants` (`Forms:` chips), capped at `4` structurally distinct two-sided forms and indexed in both [`formulas_latex_index.json`](../app/config/formulas_latex_index.json) and the canonical AST lookup map.
5. **Truthful Derivation Lineage (`parent_formula_id`)**:
   * **Zero Tautological Parents**: `parent_formula_id` must never point to an unmerged duplicate with the same core equation (`norm_core(child) != norm_core(parent)`).
   * **Zero Symbol-Scrap Parents**: `parent_formula_id` must always reference a genuine mathematical relation (`record_type: "equation"` / `"inequality"`), never a bare `symbol_or_term`.
   * **Honest Roots**: `AXIOMATIC_FOUNDATION` / `POSTULATE` / `EMPIRICAL_LAW` root status (`parent_formula_id: null`) is reserved for genuine foundational postulates, definitions, and empirical axioms—never applied as a catch-all stamp on derived leaf kinematics.
   * **Deductive Direction & Domain Affinity**: `derivation_type` (`DERIVED_FROM`, `SPECIAL_CASE`, `LIMITING_CASE`, `APPROXIMATION`, `GENERALIZATION`) must reflect true mathematical deduction rather than coincidental symbol overlap across unrelated domains.

---

## 6. Non-Breaking Schema Coexistence & Honest Telemetry (`ops_version`)

Because OPS 2.0 is earned node-by-node rather than bulk-stamped overnight, OPS 1.0 and OPS 2.0 nodes coexist cleanly in Git shards and MariaDB without breaking pre-commit or pre-push CI hooks:

* **Preserved Legacy Field**: `"standard": "platinum"` remains set on all graduated OPS 1.0 subtopics for backward schema compatibility.
* **Explicit Version Field (`"ops_version"`)**:
  * `"1.0_flagged"` *(Quarantined Remediation Queue)*: Assigned by deterministic contamination triage to OPS 1.0 nodes exhibiting mad-libs boilerplate fingerprints, fourth-wall prompt leaks, or verified card-deck homograph errors. Still renders live, while [`scripts/assess`](../scripts/assess) reports the exact quarantine count honestly instead of claiming `100%` qualitative completion.
  * `"1.0"` *(Clean Structural Baseline — Default when omitted)*: Passes all legacy OPS 1.0 structural checks in [`ops_validator.py`](../scripts/lib/ops_validator.py) and [`integrity_shield.py`](../integrity_shield.py).
  * `"2.0"` *(Verified Whole-Node OPS 2.0)*: Unlocks OPS 2.0 validation rules (`0/2/3` topic-specific `<h3>` headings, `1–3` card-backed `<div class="math-display">` blocks, `450–1,100` archetype word band, proportional `3+` / `5+` links) AND enforces all OPS 2.0 whole-node gates (contamination blacklist, East-Coast prose/card inequality parity, zero `symbol_or_term` deck cards, zero phantom `semantic_variables`, and verified lineage).

---

## 7. Two-Stage OPS 2.0 Graduation Gate (`$0.00` Local-First Governance)

In accordance with [`docs/cost_governance.md`](cost_governance.md) (Pillar 0: zero external API calls) and [`docs/mandate.md`](mandate.md) (Anti-Goodhart Safeguards), no node may be marked `"ops_version": "2.0"` without passing **both** stages:

### Stage A — Deterministic Full-Node Linter & CAS Gate
Automated Python/PHP/SymPy validation verifying:
1. Archetype word band (`450–1,100` words; `750–1,200` for `-overview`), `<h3>` cardinality (`0`, `2`, or `3`) and generic-heading ban, zero consecutive math-free paragraphs, and zero forbidden mad-libs / AI-ism phrases.
2. Every `<div class="math-display">` and `hero_math` expression resolves to a card in `formula_ids`; every inline math expression resolves cleanly (`0` unmapped physical identities); and all prose SVGs + attached cards obey East-Coast `(-, +, +, +)` and SI conventions.
3. Zero `symbol_or_term` scraps or duplicate equations in `formula_ids`; zero phantom keys in attached cards' `semantic_variables`; SymPy dimensional consistency on attached SI equations; and zero tautological or symbol-scrap `parent_formula_id` links.

### Stage B — Independent Read-Only Physics Referee Review
An independent read-only referee check (distinct from the authoring pass) grades the complete node against standard university references on the **Blind-Audit Textbook Rubric**:
* **Treatise Criteria**: `physics_prose_rigor`, `math_convention_coherence`, `card_deck_relevance`.
* **Attached Formula Criteria**: `math_truth` (exact prefactors, signs, regime conditions), `variables_units`, `prose_accuracy`, `lineage_parent`, `engine_resolution`.

**Graduation Rule**: Any `FAIL` on any treatise or attached-formula criterion blocks `"ops_version": "2.0"` graduation until resolved. Periodic **Blind Stratified Random Audits** on fresh random seeds benchmark corpus-wide error rates empirically over time.
