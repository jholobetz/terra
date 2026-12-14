# OPS 2.0 Framework — The Whole-Node Pedagogical & Scientific Standard

> **Document Status**: Draft v4 (Unified Working Constitution for Review & Implementation Planning)  
> **Scope**: Corpus Curation, Subtopic Treatises, Inline & Display Math, Vector Schematics, Textbook References, Attached Formula Decks, Canonical Formula Shards, and Derivation Lineage DAG  
> **Governing References**: [`docs/mandate.md`](mandate.md), [`docs/conventions.md`](conventions.md), [`docs/cost_governance.md`](cost_governance.md), [`docs/roadmap.md`](roadmap.md)

---

## 1. Purpose: From Formatting Compliance (`OPS 1.0`) to Authentic Physics Teaching (`OPS 2.0`)

The **Organic Platinum Standard 1.0 (`OPS 1.0`)** served as Physics Lab's initial structural shield during rapid catalog expansion (`1,704` subtopics and `14,571` canonical formulas). By enforcing valid HTML paragraphs, balanced MathJax/SVG rendering, zero broken links, and zero conversational bullet-point listicles via [`integrity_shield.py`](../integrity_shield.py) and [`scripts/lib/ops_validator.py`](../scripts/lib/ops_validator.py), OPS 1.0 eliminated superficial chatbot formatting.

However, a zero-bias **Blind Stratified Random Audit (`seed = 20261213`)** and a full **12-Discipline Undergraduate Syllabus Audit** demonstrated four fundamental limitations that mechanical syntactic proxies alone could not catch:

1. **The Cookie-Cutter Essay Mold**: Forcing every topic—whether a fundamental PDE, a laboratory cryostat, or an astronomical effect—into the exact same 6-paragraph, 750–900 word block with a mandatory 2–4 MathJax-per-paragraph metronome and a forced final "cross-hub / classical-limit" paragraph made articles feel stamped out of a factory.
2. **Bulk-Graduation Padding**: To satisfy rigid OPS 1.0 word-count and cross-hub link floors, ~11% of legacy articles (`182` treatises) accumulated copy-pasted pseudoscientific filler (*"'stiffens' the vacuum"*, *"Axiomatic Measurement of the vacuum"*, *"sectoral rungs"*, misused *"Semiclassically"* transitions) while still scoring `100% Platinum` on syntactic checks.
3. **Disconnected Prose, Card Decks & Lineage**: OPS 1.0 audited HTML prose in isolation from its attached `formula_ids` deck and formula shards—allowing homograph card misfires ($z \to 0$ cosmological redshift attaching $Z \to 0$ zero stellar metallicity; $\mathrm{Re} \to 0$ Reynolds number attaching $\operatorname{Re}(z) \to 0$), sign-inverted card attachments, bare token scraps (`q_2`, `j = k`) masquerading as governing formulas, phantom `semantic_variables`, and tautological `parent_formula_id` links.
4. **The Inverted Curriculum Pyramid & Pedagogical Gaps**: Early recursive link-expansion spawned hundreds of standalone 700-word essays from generic bolded phrases (`the-bridge`, `total-dynamics`, separate pages for `ontology` and `ontological`), inflating `theoretical-physics` (`294`) and `philosophy-of-physics` (`258`) while leaving glaring Year-1/Year-2 undergraduate holes (no treatises on *The Hydrogen Atom*, *Particle in a Box*, *Kinematics*, *Ohm's Law & Circuits*, *Snell's Law & Lenses*, or the *First Law of Thermodynamics*), pitching introductory topics in needlessly abstract differential-geometry jargon, and leaving the corpus with `0` vector diagrams, almost zero numerical physical scales (`30 / 1,704`), and `0` structured textbook citations.

### The Core Thesis of OPS 2.0

* **OPS 1.0** remains the permanent automated **structural safety floor** (valid HTML, balanced TeX, zero broken links, zero unmapped prose equations).
* **OPS 2.0** is the **Whole-Node Pedagogical & Scientific Standard**:
  > *Centered on a complete 4-year Undergraduate Physics Backbone with rigorous bridges into graduate foundations, every OPS 2.0 node represents an authentic physical subject, teaches at the right pedagogical pitch with concrete physical scales, clean vector schematics where geometry matters, and canonical textbook anchors, and maintains 100% mathematical, dimensional, convention, and lineage truth across its prose, display equations, attached formula deck, and upstream derivation graph.*

---

## 2. Target Audience Calibration & Corpus Curation

### A. The 4-Year Undergraduate Physics Backbone ("Accessible Entry, Rigorous Ceiling")
Physics Lab's primary audience center-of-gravity is a **complete, end-to-end 4-year university physics curriculum**, extending naturally upward into first-year graduate and frontier specializations. Every OPS 2.0 article must calibrate its entry pitch to the natural curriculum level of its subject rather than defaulting to abstract manifold jargon:

| Curriculum Stratum | Representative Subjects | Pedagogical Pitch & Reference Standard |
| :--- | :--- | :--- |
| **Tier 1: Year 1–2 Foundations** | Kinematics, Newton's Laws, Collisions, Oscillations, Hydrostatics, Laws of Thermodynamics & Heat Engines, DC/AC Circuits, Ray & Wave Optics, Special Relativity Kinematics, Blackbody/Compton, Bohr & Square Well | **Halliday & Resnick / Purcell & Morin / Taylor**: Open with concrete physical geometry, clear calculus and vector derivations, and tangible SI numbers. Connect upward to deeper symmetries (e.g., Noether or covariant form) at the close—never bury a Year-1 topic in fiber-bundle jargon in paragraph one. |
| **Tier 2: Year 3–4 Core Major Pillars** | Lagrangian & Hamiltonian Mechanics, Maxwell Electrodynamics & Radiation, Quantum Mechanics (Hydrogen Atom, Spin, Perturbation Theory, Scattering), Statistical Ensembles & Phase Transitions, Solid-State Band/Fermi Physics, Fluid Dynamics, Intro GR & Nuclear/Particle Physics | **Taylor / Griffiths (E&M, QM) / Schroeder / Kittel / Hartle**: Full vector, operator, PDE, and tensor rigor; explicit statement of physical approximations and boundary conditions; characteristic energy/length scales and dimensionless regime numbers. |
| **Tier 3: Graduate & Frontier Bridges** | Quantum Field Theory, Non-Abelian Gauge Theories, Relativistic Astrophysics & Cosmology, Topological Condensed Matter, Foundations & Philosophy of Physics | **Carroll / Peskin & Schroeder / Ashcroft & Mermin / David Tong**: Full graduate theoretical rigor, explicitly anchored to and bridged from the Tier-1/Tier-2 undergraduate pillar it generalizes rather than floating in isolation. |

### B. The "3-Gate Derivation Tether" (Scope & Inclusion Boundary)
Anchored in [`docs/mandate.md`](mandate.md) (*Pillar 1: The Derivation Lattice*), a legacy or newly proposed subject earns a standalone subtopic URL in Physics Lab **only if it passes all three gates**:

1. **Gate 1 — The Governing Equation Gate (Principles, Not Biographies or Hardware Catalogs)**:
   * Every standalone treatise must be governed by at least one quantitative physical law, operator, variational functional, or mathematical theorem.
   * Pure historical/philosophical biographies (`immanuel-kant`, `gottfried-leibniz`, `isaac-newton-philosophy`), individual spacecraft or telescope catalog entries (`hipparcos`, `gaia`, `jwst-astrometry`, `planck-mission` vs. `planck-satellite`), and non-mathematical speculation (`consciousness-collapse`) fail Gate 1 and are absorbed as historical or experimental callouts inside their governing physical-principle treatise.
2. **Gate 2 — The "1-Hop Backbone Tether" & Phase 7 Cross-Science Bridgeheads**:
   * For branching or interdisciplinary topics (quantum information, solid-state devices, chemical physics, biophysics, geophysics), the topic's governing equation must derive in **one direct conceptual step** from a core physics pillar (Newton/Lagrange, Maxwell, Navier–Stokes, Boltzmann/Gibbs, Schrödinger/Dirac, or Einstein) without requiring another discipline's empirical domain machinery (organic synthesis tables, molecular biology pathways, or industrial VLSI layout).
   * **Cross-Science Bridgehead Policy (*Refined Option B*)**: Quantitative 1-hop interdisciplinary nodes and their verified formulas (`born-oppenheimer-molecular-structure`, `hartree-fock-density-functional-theory`, `chemical-potential-phase-equilibria`, `hodgkin-huxley-excitable-membranes`, `helfrich-biomembrane-elasticity`, `polymer-physics-flory-huggins`, `turing-patterns-reaction-diffusion`, `rossby-waves-geophysical-fluids`, `pn-junction-diode-physics`) are **retained in Tier 3 and tagged with `"bridge_to"` metadata** (`"chemistry"`, `"biology"`, `"earth-science"`) as pre-built mathematical docking ports for **Phase 7 Multi-Science Expansion** ([`docs/roadmap.md §9`](roadmap.md)).
   * **1-Hop Expansion Freeze**: Until Physics Lab's own 4-year Undergraduate Backbone (Wave 2) is complete, **zero new pure-chemistry, pure-biology, or pure-engineering chapters** may be authored beyond this 1-hop physical perimeter.
3. **Gate 3 — Epistemic & Speculation Discipline ($\le 5\text{–}8\%$ Corpus Cap)**:
   * Unconfirmed theoretical programs (String Theory / AdS-CFT, Loop Quantum Gravity, Cosmic Inflation, Dark-Matter Candidate Models) and Philosophy of Physics are bounded as compact gateway nodes ($\le 5\text{–}8\%$ of total active treatises), restricted to mathematical results taught in mainstream graduate physics seminars (e.g., Bell/Kochen–Specker theorems, decoherence master equations, Noether/gauge symmetry, holographic entropy bounds).
   * Every treatise on an unconfirmed theoretical framework or foundational interpretation must **explicitly state its epistemic status** (*empirically established*, *candidate theoretical model*, or *foundational interpretation*).

### C. Legacy Outlier Dispositions & Subtopic Consolidation (`subtopic_aliases.json`)
Applying the 3-Gate Derivation Tether across legacy nodes yields four non-destructive dispositions (targeting a focused, high-signal corpus of ~`1,150–1,300` treatises balanced at **~75–80% Tier 1–2 Undergraduate Backbone**, **~15–20% Tier 3 Graduate & Cross-Science Bridgeheads**, and **$\le 5\%$ Mathematical Foundations & Candidate Frontier Models**):
1. **Retain in Tier 3 (& Tag Cross-Science Bridgeheads)**: Keep legitimate graduate electives and 1-hop quantitative cross-science bridgeheads live (tagging `"bridge_to"` where applicable) for Wave 3 elevation and future Phase 7 multi-science linking.
2. **Absorb Instances & Biographies into Governing Principles (`subtopic_aliases.json`)**: Fold individual satellite/mission pages (`hipparcos`, `gaia`, `hubble-telescope-astrometry`, `jwst-astrometry`, duplicate `planck-mission`) and thinker biographies (`immanuel-kant`, `gottfried-leibniz`) into their governing physical-principle treatises, redirecting retired URLs cleanly.
3. **Fold Recursive Phrase-Stubs & Duplicates (`subtopic_aliases.json`)**: Retire artificial bolded-phrase fragments (`the-bridge`, `total-dynamics`, `the-history-of-a-system`, `the-variational-rule`) and exact/near duplicates (`coupled-oscillations` $\to$ `coupled-oscillators`, `ontology` $\to$ `ontological`, `transverse-doppler` $\to$ `transverse-doppler-shift`, `schrodinger-equation-motion` $\to$ `schrodinger-equation`, `extremely-low-entropy` $\to$ `low-entropy-state`) via `app/config/content/subtopic_aliases.json` (301/router redirects + internal `<a href>` canonicalization so zero links break).
4. **Native OPS 2.0 Authoring for Missing Fundamentals**: Author missing Tier-1 and Tier-2 undergraduate syllabus chapters—together with any missing canonical equations (e.g., parallel-plate capacitance $C = \varepsilon_0 A/d$, Compton wavelength shift $\Delta\lambda = \frac{h}{m_e c}(1-\cos\theta)$)—**natively at `"ops_version": "2.0"`**.

---

## 3. The Four Treatise Archetypes (& Category Hub Overviews)

Not every physics subtopic is the same kind of subject. Under OPS 2.0, authors choose the natural **Archetype** that fits the topic rather than forcing every page into a uniform template:

| Archetype | Typical Examples | Natural Narrative Arc | Target Stripped Word Band |
| :--- | :--- | :--- | :---: |
| **A. Governing Law / Equation** | *Navier–Stokes Equations*, *First Law of Thermodynamics*, *Ohm's Law*, *Dirac Equation*, *Noether's Theorem* | Physical conservation or symmetry tension $\to$ term-by-term construction of the equation (explaining what each term *physically pushes against*) $\to$ behavior in extreme dimensionless or numerical regimes $\to$ deeper parent theory or emergent limit. | `650 – 1,100` words |
| **B. Physical Phenomenon / Effect** | *The Hydrogen Atom*, *Young's Double-Slit Interference*, *Aharonov–Bohm Effect*, *Fermi Surfaces*, *Cherenkov Radiation* | Lead directly with the observable effect, spectrum, or physical puzzle $\to$ why naive intuition fails $\to$ governing mathematical mechanism & concrete physical scales $\to$ experimental signatures and real-world manifestations. | `450 – 950` words |
| **C. Experimental Milestone / Apparatus** | *LIGO Interferometry*, *Stern–Gerlach Experiment*, *RC & RLC Resonant Circuits*, *Dilution Refrigerators* | Physical question or competing hypothesis at stake $\to$ apparatus/circuit schematic physics and dominant sensitivity or dissipation scale $\to$ readout equation linking measurement to theory $\to$ physical implications. | `450 – 900` words |
| **D. Conceptual / Mathematical Structure** | *Bell's Theorem*, *Green's Functions*, *Gauge Fixing*, *Ehrenfest Paradox*, *Symplectic Manifolds* | State the exact conceptual puzzle, boundary-value problem, or invariance requirement in plain English $\to$ formalize the precise mathematical structure $\to$ walk through one concrete model/example that makes it click $\to$ resolve the #1 student misconception. | `450 – 950` words |
| **E. Category Hub Overview (`-overview`)** | *Classical Mechanics Overview*, *Fluid Dynamics and Nonlinear Systems* | Architectural map of the discipline's governing principles, how its major regimes transition across physical scales, and its genuine physical bridges to neighboring hubs. | `750 – 1,200` words |

**The Clean-Ending Mandate**: When an article has explained its physics clearly and completely, **it ends cleanly**. Never pad a focused 500-word topic with filler paragraphs just to hit an artificial higher word count.

---

## 4. Prose, Subheadings, Display Equations, Schematics & References

### A. Natural Physical Leads (Replacing the First-15-Words Circumlocution Trap)
* **Lead With Physics**: Open immediately with a physical phenomenon, conservation balance, experimental tension, or mathematical principle calibrated to the topic's curriculum tier.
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
  * *Required*: Every `<h3>` must name **concrete physics specific to that topic** (e.g., `<h3>Coulomb Central Potential and Radial Quantization</h3>`, `<h3>Fine-Structure Relativistic Corrections</h3>`, `<h3>Viscous Creeping Flow vs. High-Reynolds Inertial Cascades</h3>`).

### C. Centered Display Equations (`1–3` Centerpieces) + Inline Symbol Coupling
Real physics textbooks distinguish centerpiece governing equations from inline symbol references. OPS 2.0 adopts that exact typographic hierarchy:
* **Centered Display Equations (`\[ ... \]` $\to$ `<div class="math-display">`)**:
  * Pull **`1` to `3` key governing laws or central derivation steps** out of dense paragraph lines as centered display blocks (`\displaystyle` MathJax SVGs).
  * **Grammatical Weaving**: Display equations are grammatical parts of the surrounding sentence. Formulaic colon throat-clearing (*"is given by the following equation:"*, *"can be written as follows:"*) remains strictly forbidden.
  * **Immediate Physical Unpacking**: Follow a display equation by explaining what its competing terms *physically do* (e.g., advection steepening gradients vs. viscosity diffusing shear), rather than mechanically reciting a glossary of variable names.
  * **100% Card-Deck Backing**: Every display equation in an OPS 2.0 treatise **must** resolve to a canonical formula card present in that subtopic's `formula_ids` deck, guaranteeing that clicking any centerpiece display equation opens a full, verified Equation Explainer entry.
  * **Round-Trip Compiler Preservation**: [`scripts/expand_hub.py`](../scripts/expand_hub.py) compiles `\[ ... \]` to `<div class="math-display"><svg data-display="1" data-tex="...">...</svg></div>` and decompiles `data-display="1"` blocks back to `\[ ... \]` under `--export-slugs`.
* **Inline Math (`\( ... \)`) & Explicit Variable Coupling**:
  * Use inline math for symbols, parameters, compact assumptions (\(T \ll T_F\), \(\nabla\cdot\mathbf{u} = 0\)), and orders of magnitude (\(\Delta L \sim 10^{-18}\text{ m}\)).
  * Always couple named physical fields, operators, and tensors to their standard symbols on introduction (e.g., *"stress-energy tensor \(T_{\mu\nu}\)"*).

### D. Intentional Mathematical Pacing & Quantitative Scale Grounding
* **Ending Per-Paragraph Quota Math**: OPS 2.0 replaces the rigid OPS 1.0 rule requiring 2–4 inline MathJax expressions in every single `<p>` tag. Overall mathematical density must remain substantive ($\ge 6$ math expressions across a compact article, $\ge 10$ across a longer treatise), and **consecutive math-free paragraphs are forbidden**.
* **Quantitative Scale & Order-of-Magnitude Grounding**: Physical treatises in **Archetypes A, B, and C** must anchor abstract equations in **at least one concrete physical scale, benchmark value, or dimensionless regime number** (e.g., hydrogen ground-state binding $13.6\text{ eV}$ and Bohr radius $a_0 \approx 0.529\text{ Å}$; room-temperature thermal energy $k_B T \approx 25.7\text{ meV}$ at $300\text{ K}$ vs. copper Fermi energy $E_F \approx 7.0\text{ eV}$; fine-structure constant $\alpha \approx 1/137.036$; LIGO strain $h \sim 10^{-21}$). Checking real physical orders of magnitude both builds student intuition and acts as a sanity check against qualitative regime errors.

### E. Optional Vector Physics Schematics (`<figure class="physics-diagram">`, `0–2` Figures)
Physics is deeply geometric; explaining ray optics, circuits, free-body mechanics, potential wells, $P\text{–}V$ thermodynamic cycles, or spacetime light cones without a schematic forces unnatural verbal contortions.
* **Optional, Never Quota-Driven (`0–2` per treatise)**: Under `"ops_version": "2.0"`, validators and [`scripts/expand_hub.py`](../scripts/expand_hub.py) permit **`0` to `2` clean inline SVG figures** wrapped in `<figure class="physics-diagram">...<figcaption>...</figcaption></figure>`. Abstract mathematical or philosophical articles should use `0` figures rather than decorative filler; geometric, experimental, circuit, optical, and wave-mechanics articles are strongly encouraged to include a sharp schematic.
* **Technical & Visual Standards**:
  * Pure self-contained vector `<svg>` (`viewBox` scaled, accessible `role="img"` and `aria-label`, `data-diagram="1"` attribute so MathJax decompilers never mistake a physics schematic for a `data-tex` equation glyph, zero external image URLs or raster blobs).
  * Styled in the platform's dark-manifold palette (crisp high-contrast strokes, labeled vectors/axes/potentials, concise `<figcaption>` explaining the physical geometry).

### F. Structured Canonical Literature Anchors (`"references"`, `2–4` Citations)
Every `"ops_version": "2.0"` subtopic JSON record must include a structured `"references"` array containing **`2` to `4` authoritative textbook chapters/sections or landmark primary papers**:
```json
"references": [
  {
    "author": "D. J. Griffiths & D. F. Schroeter",
    "work": "Introduction to Quantum Mechanics (3rd ed., Cambridge University Press, 2018)",
    "section": "§4.2 The Hydrogen Atom & Radial Wavefunctions"
  },
  {
    "author": "R. Shankar",
    "work": "Principles of Quantum Mechanics (2nd ed., Springer, 1994)",
    "section": "Ch. 13: The Hydrogen Atom"
  }
]
```
* **Dual Pedagogical & Verification Role**: Rendered cleanly as a compact *Canonical References* footer on the subtopic view so students know exactly where to find problem sets and full textbook chapters, while giving Stage B Referees an explicit ground-truth reference to verify prefactors, sign conventions, and boundary conditions.
* **Retirement of Inflated Legacy Accreditation UI**: The legacy *"Scientific Accreditation & Literature Consensus (`100%` / `LiteratureCritic-v2.0`)"* panel in [`app/views/physics/subtopic.php`](../app/views/physics/subtopic.php) is retired sitewide. Scraped `"Wikipedia Contributors"` entries (`1,290` legacy records) and uncurated keyword-matched Semantic Scholar links are purged, while authentic DOI/textbook citations (such as Phase 5 landmark papers) are salvaged cleanly into `"references"`.

### G. Proportional Link Topology & Physically Earned Cross-Hub Bridges
* **Proportional Outgoing Links (`3–10`)**:
  * Compact articles (`< 650` words): minimum **`3`** unique outgoing subtopic links.
  * Standard/long treatises (`>= 650` words): minimum **`5`** unique outgoing subtopic links.
  * Minimum **`2` incoming links** from neighboring subtopics so zero nodes are orphaned.
* **Earned Cross-Hub Bridges Only**:
  * Cross-discipline links must reflect **genuine physical mechanisms** (e.g., *Fermi Surfaces* $\to$ white-dwarf electron degeneracy pressure in *Astrophysics*; *Langevin Dynamics* $\to$ *Johnson–Nyquist Thermal Noise* in *Electromagnetism*).
  * `-overview` Hub pages must feature $\ge 2$ earned cross-hub bridges.
  * Narrow intra-domain technical subtopics **may omit a cross-hub link** rather than fabricate an artificial final paragraph about quantum gravity, cosmology, or classical ray limits.

### H. Direct Physicist Voice & Forbidden Contamination Lexicon
Write with crisp, active physical precision and natural sentence rhythm—alternating concise physical premises with deductive clauses. The following lexical patterns fail OPS 2.0 linting automatically:
* **Phase 1 Mad-Libs & Fourth-Wall Schema Leaks**: *"stiffens the vacuum"*, *"Axiomatic Measurement of the vacuum"*, *"primary cross-hub bridge"*, *"cross-hub bridge"*, *"Hero Formula"* (`28` legacy pages), *"subtopic node"*, *"pillar hub"*, *"sectoral rungs"*, *"energetical rungs"*, *"unitary rungs"*, *"contract into deterministic rays"*, *"symmetries of the vacuum remains"*, as well as raw `<details>` accordions embedded inside `content` HTML.
* **Ornate AI Clichés**: *"unassailable pinnacle"*, *"unassailable proof"*, *"rich tapestry"*, *"intricate dance"*, *"testament to"*, *"crucial cornerstone"*, *"ontological bedrock"*.
* **Misused Regime Labels**: Using *"Semiclassically"* to describe purely classical continuum, thermodynamic, or observational limits (reserve *semiclassical* strictly for $\hbar$-dependent WKB, Bohr–Sommerfeld, Ehrenfest, or curved-spacetime QFT regimes).

---

## 5. Subtopic Card Decks, Interactive Bridges & Editorial UI Presentation

An OPS 2.0 page is graded and presented as one cohesive editorial unit—the reader should never encounter contradictions, mismatched simulations, performative badges, or junk cards below the prose.

1. **Curated Governing Card Deck (`3–8` Canonical Equations)**:
   * Every OPS 2.0 subtopic attaches **`3` to `8` canonical formula cards** (`4` to `12` on `-overview` hubs) representing the topic's core governing identities, key limiting regimes, and measurable predictions (including 100% of the article's centered display equations and `hero_math`).
   * Zero duplicate equations on the same subtopic page.
2. **Strict Separation of `symbol_or_term` Glossary Entries**:
   * Records with `record_type: "symbol_or_term"` (or lacking any relational operator `=`, `\equiv`, `\approx`, `\sim`, `<`, `>`, `\le`, `\ge`, `\ll`, `\gg`, `\propto`, `\to`, `\implies`) serve strictly as **inline symbol glossary definitions** for hover/click lookup on individual variables.
   * `symbol_or_term` records **must never** be attached to a subtopic's `formula_ids` bottom card deck, ranked ahead of equations in Formula Search, or assigned as `parent_formula_id` parents in the Derivation Lineage DAG.
3. **Convention, Unit & Case-Sensitive Homograph Parity**:
   * Both inline/display subtopic SVGs **and** all attached formula cards must obey the global **East-Coast `(-, +, +, +)` and SI Convention Charter** ([`docs/conventions.md`](conventions.md))—including inequality signs ($ds^2 < 0$ timelike, $ds^2 > 0$ and $(x - y)^2 > 0$ spacelike/microcausality) and explicit SI factors ($\varepsilon_0$, $\mu_0$, $c$, $\hbar$) unless natural units ($c = \hbar = 1$) are explicitly declared in context.
   * Card attachment must enforce **case sensitivity and domain affinity** so `z \to 0` (redshift) never attaches `Z \to 0` (metallicity), `\mathrm{Re} \to 0` (Reynolds number) never attaches `\operatorname{Re}(z) \to 0`, and opposite-sign potential conventions ($\pm\mu^2|\Phi|^2$) are never mixed on the same page.
4. **Curated-Only Interactive Lab Tool Bridges (Zero Catch-All Fallbacks)**:
   * In accordance with [`docs/mandate.md`](mandate.md) Anti-Goodhart Safeguard #2 (*Ban Silent Catch-All Fallbacks*), [`app/logic/LabToolsLauncher.php`](../app/logic/LabToolsLauncher.php) renders an interactive workbench or simulation launcher on [`subtopic.php`](../app/views/physics/subtopic.php) **only** when a curated, physically authentic match exists for that specific topic (`null` otherwise—eliminating generic domain fallbacks).
5. **Editorial `subtopic.php` UI Homogenization, Display-Math Responsiveness & SVG Accessibility**:
   * [`app/views/physics/subtopic.php`](../app/views/physics/subtopic.php) adopts the clean editorial layout language established across the Home Page, Topic Hubs, and Equation Explainer—removing legacy glassmorphic badge/counter clutter, the inflated `100%` accreditation box, and footer button noise.
   * Typography and spacing explicitly support OPS 2.0 `<h3>` section headings, `<figure class="physics-diagram">` schematics, horizontal mobile scroll containment (`overflow-x: auto`) on wide `<div class="math-display">` blocks, accessible `aria-label` LaTeX attributes on compiled MathJax SVGs, and a restrained *Canonical References* footer.

---

## 6. Canonical Formula Card, Step-by-Step Proof & Lineage DAG Standards

To graduate a formula card (or any card attached to an OPS 2.0 subtopic) to OPS 2.0 quality, it must satisfy six mathematical and structural invariants:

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
6. **Backbone Step-by-Step Derivation Coverage**:
   * Every Tier-1 and Tier-2 Undergraduate Backbone treatise in **Archetype A** (and centerpiece equations in **Archetype B**) should carry at least one verified multi-step `derivation_steps` proof on its primary governing card, expanding sitewide step-by-step proof coverage systematically across the core undergraduate syllabus.

---

## 7. Non-Breaking Schema Coexistence & Honest Telemetry (`ops_version`)

Because OPS 2.0 is earned node-by-node rather than bulk-stamped overnight, OPS 1.0 and OPS 2.0 nodes coexist cleanly in Git shards and MariaDB without breaking pre-commit or pre-push CI hooks:

* **Preserved Legacy Field**: `"standard": "platinum"` remains set on all active subtopics for backward schema compatibility.
* **Canonical Subtopic Redirect Registry (`app/config/content/subtopic_aliases.json`)**: Maps retired phrase-stub, biography, hardware-instance, and duplicate slugs cleanly to their surviving canonical subtopic slug (`old_slug -> canonical_slug`) with zero broken URLs.
* **Optional Multi-Science Bridgehead Tag (`"bridge_to"`)**: Marks 1-hop quantitative cross-science nodes (`"chemistry"`, `"biology"`, `"earth-science"`, `"mathematics"`) retained in Tier 3 as future Phase 7 multi-science docking ports.
* **Explicit Version Field (`"ops_version"`)**:
  * `"1.0_flagged"` *(Quarantined Remediation Queue)*: Assigned by deterministic contamination triage to OPS 1.0 nodes exhibiting mad-libs boilerplate fingerprints, fourth-wall prompt leaks, or verified card-deck homograph errors. Still renders live, while [`scripts/assess`](../scripts/assess) reports the exact quarantine count honestly instead of claiming `100%` qualitative completion.
  * `"1.0"` *(Clean Structural Baseline — Default when omitted)*: Passes all legacy OPS 1.0 structural checks in [`ops_validator.py`](../scripts/lib/ops_validator.py) and [`integrity_shield.py`](../integrity_shield.py).
  * `"2.0"` *(Verified Whole-Node OPS 2.0)*: Unlocks OPS 2.0 layout capabilities (`0/2/3` topic-specific `<h3>` headings, `1–3` card-backed `<div class="math-display">` blocks, `0–2` `<figure class="physics-diagram">` SVG schematics, `450–1,100` archetype word band, proportional `3+` / `5+` links, structured `"references"` footer) AND enforces all OPS 2.0 whole-node gates.

---

## 8. Two-Stage OPS 2.0 Graduation Gate & Wave-Prioritized Rollout

In accordance with [`docs/cost_governance.md`](cost_governance.md) (Pillar 0: `$0.00` local-first execution, zero external API calls) and [`docs/mandate.md`](mandate.md) (Anti-Goodhart Safeguards), no node may be marked `"ops_version": "2.0"` without passing **both** stages:

### Stage A — Deterministic Full-Node Linter & CAS Gate
Automated Python/PHP/SymPy validation verifying:
1. Node worthiness (non-aliased canonical topic), archetype word band (`450–1,100` words; `750–1,200` for `-overview`), `<h3>` cardinality (`0`, `2`, or `3`) and generic-heading ban, zero consecutive math-free paragraphs, quantitative scale presence on Archetypes A/B/C, valid `2–4` structured `"references"`, well-formed optional `<figure class="physics-diagram">` SVGs (`0–2`), and zero forbidden mad-libs / AI-ism phrases.
2. Every `<div class="math-display">` and `hero_math` expression resolves to a card in `formula_ids`; every inline math expression resolves cleanly (`0` unmapped physical identities); and all prose SVGs + attached cards obey East-Coast `(-, +, +, +)` and SI conventions.
3. Zero `symbol_or_term` scraps or duplicate equations in `formula_ids`; zero phantom keys in attached cards' `semantic_variables`; SymPy dimensional consistency on attached SI equations; and zero tautological or symbol-scrap `parent_formula_id` links.

### Stage B — Independent Read-Only Physics Referee Review
An independent read-only referee check (distinct from the authoring pass) grades the complete node against its cited `"references"` on the **Blind-Audit Textbook Rubric**:
* **Treatise Criteria**: `physics_prose_rigor` (including curriculum-appropriate pitch and scale accuracy), `math_convention_coherence`, `card_deck_relevance`.
* **Attached Formula Criteria**: `math_truth` (exact prefactors, signs, regime conditions), `variables_units`, `prose_accuracy`, `lineage_parent`, `engine_resolution`.
* **Graduation Rule**: Any `FAIL` on any treatise or attached-formula criterion blocks `"ops_version": "2.0"` graduation until resolved. Periodic **Blind Stratified Random Audits** on fresh random seeds benchmark corpus-wide error rates empirically over time.

### Wave-Prioritized Rollout Order (Curriculum Value First)
Rather than touching pages alphabetically, OPS 2.0 executes in four high-leverage waves:
1. **Wave 0 — Engine, Schema, UI & Manifold Plumbing**: Homogenize [`subtopic.php`](../app/views/physics/subtopic.php) UI (retiring the inflated `100%` accreditation box, removing generic catch-all fallbacks in [`LabToolsLauncher.php`](../app/logic/LabToolsLauncher.php), and styling `<h3>`, `.math-display`, `.physics-diagram`, and *Canonical References*); harden SymPy CAS multi-arg/tuple parsing + Adversarial Engine Torture Suite; demote `symbol_or_term` scraps out of decks/search/DAG parents; heal tautological and scrap-parented DAG edges; wire `"ops_version": "2.0"` and `subtopic_aliases.json` into validators, compilers, and routes.
2. **Wave 1 — Active-Harm Remediation & Phrase-Stub Consolidation**: Fold recursive phrase-stubs and duplicate subtopics into `subtopic_aliases.json`, and rewrite the `182` `"1.0_flagged"` mad-libs nodes so zero pseudoscientific filler remains live.
3. **Wave 2 — The 4-Year Undergraduate Physics Backbone (~150–200 Tier-1 & Tier-2 Pillar Slices)**: Author the ~60–80 missing undergraduate fundamentals natively at OPS 2.0 and elevate the ~100–120 existing syllabus pillars across all 12 hubs as complete vertical slices (prose + display math + SVG schematics + scale benchmarks + textbook references + verified formula decks + step-by-step derivations).
4. **Wave 3 — Upper-Division & Frontier Specializations**: Incrementally elevate the remaining clean Tier-3 upper-division and frontier treatises.
