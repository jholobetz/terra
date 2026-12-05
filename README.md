# 🌌 Physics Lab: Senior-Undergraduate & Graduate Digital Physics Encyclopedia

Physics Lab is a university-level digital physics encyclopedia and computational manifold designed to deliver mathematically rigorous, topologically dense academic articles and formula derivations. 

The web frontend is built on a streamlined **FlightPHP** MVC framework, while the underlying data layer is partitioned across a **256-shard deterministic mathematical formula manifold** and **13 thematic subtopic prose shards** on disk, synchronized with a **MariaDB** query engine. Content transitions and mathematical rigor are governed by the **Organic Platinum Standard (OPS)**, automated derivation graph audits (Lineage Health Index), and pre-push integrity shields.

> [!NOTE]
> **Project Terra Blueprint & Deployment Model:** Physics Lab is the flagship domain module of **Project Terra**, an overarching scientific laboratory and reference ecosystem. The project is developed locally on macOS (`http://localhost:8000`), tracked via Git, and deployed live at [`https://physicslab.ca`](https://physicslab.ca) on a hardened Debian 13 + Apache 2.4 + MariaDB stack. For details, see [`docs/architecture.md`](docs/architecture.md) and [`docs/roadmap.md`](docs/roadmap.md).

---

## 📊 Quantitative Scale & System Metrics

<!-- TELEMETRY:START -->
| Metric | Current Status | Description |
| :--- | :---: | :--- |
| **Cataloged Formulas** | **15,584** | Fully indexed, with semantic variables, symmetry origins, and limits |
| **Formula Data Shards** | **256** (`00`–`ff`) | Deterministic $O(1)$ hex-hashed flat-file JSON shards (`shard_xx.json`) |
| **Lineage Health Index (LHI)** | **99.9 / 100** | Derivation density score across parent-child mathematical DAG (`0` isolated nodes, `14,996` edges) |
| **Multi-Step Proofs** | **104** | Verified step-by-step mathematical derivations across all 12 pillar domains |
| **Manifold Closure** | **100.0%** | Zero unmapped physical identities detected in encyclopedia prose |
| **Subtopic Articles** | **1,704 / 1,704 (100% OPS)** | High-density university-level articles across 12 primary domains |
| **Production Target** | **[`https://physicslab.ca`](https://physicslab.ca)** | Debian 13, Apache 2.4, PHP 8.4, MariaDB, Let's Encrypt TLS, `/healthz` & Git deploy pipeline |
| **Automated Test Suite** | **Pytest + Native PHP Unit Suites (100% Passing)** | Full-stack regression net covering schemas, math delimiters, PHP services, production hardening, and syntax |
<!-- TELEMETRY:END -->

---

## 🚀 1. Quickstart & Commands

All Python-based data maintenance, content generation, and quality compilation operations must run using the project's local virtual environment (`.venv/`).

### 🌐 Web Server (FlightPHP Frontend)
The frontend serves the encyclopedia, manages URL routing to subtopics, renders dynamic MathJax 3.x vector equations, and hosts the interactive Equation Explainer workbench.
* **Prerequisites**: PHP 8.0+ and Composer.
* **Launch Local Server & Run PHP Tests**:
  ```bash
  composer install
  composer test
  composer start
  ```
  The local development studio is served at `http://localhost:8000`.

### 🐍 Pipeline & Content CLI (Python Backend)
* **Check Status & Quality Metrics**:
  ```bash
  .venv/bin/python3 gqs.py status
  ```
* **Run Lineage Health Index (LHI) Audit**:
  ```bash
  scripts/fixlineage --summary
  ```
* **Repair / Decorrupt Equation via URL or ID (`fixlatex`)**:
  ```bash
  scripts/fixlatex "http://localhost:8000/physics/equation-explainer?id=<formula-id>"
  ```
* **Run Pytest Regression Suite**:
  ```bash
  .venv/bin/python3 -m pytest tests/
  ```
* **Run Unified Platform Assessment (`scripts/assess`)**:
  ```bash
  scripts/assess          # Core test & health scorecard
  scripts/assess --all    # Full hybrid pass (Tests + Docs + LHI + CAS)
  scripts/assess --prompt # Generate prompt for AI to produce narrative report
  ```
* **Run Sitewide Integrity Shield Audit**:
  ```bash
  .venv/bin/python3 integrity_shield.py
  ```

---

## 🏛️ 2. Key Architectural Systems

### 🧮 1. The Mathematical Formula Manifold (256 Hex Shards)
Rather than maintaining an unwieldy single JSON file, all cataloged formulas are distributed across 256 deterministic hex shards located in `app/config/content/formulas/[00-ff]/shard_[00-ff].json`. 
- Target shard paths are computed mathematically in $O(1)$ time via `md5($id)[0:2]`.
- Eliminates file-locking bottlenecks, enables parallel asynchronous batch read/writes, and synchronizes seamlessly with MariaDB tables.

### 🌳 2. The Derivation Lineage Graph (DAG)
Formulas in the encyclopedia are not isolated mathematical expressions; they form an interconnected directed acyclic graph (DAG) of physical lineage:
- **Parent Master Equations**: Foundational axioms (e.g. Einstein Field Equations, Dirac Equation, $SO(10)$ Grand Unification).
- **Derivation Classifications**: `DERIVED_FROM`, `SPECIAL_CASE`, `APPROXIMATION`, `LIMITING_CASE`, `DEFINITION`, `AXIOMATIC_FOUNDATION`.
- **Subcomponents**: Phenomological branching terms and irreducible representations.
- **Graph Storage**: Serialized in `app/config/formula_derivation_graph.json` and gzip-compressed for fast client delivery.

### 🔬 3. Equation Explainer & Dissection Suite
An interactive laboratory workbench accessible at `/physics/equation-explainer`:
- **Symbolic Breakdown**: Isolates base physical parameters from operational subscripts, superscripts, and tensor indices.
- **Dynamic MathJax 3.x Engine**: Full vector zooming, interactive term inspection, and real-time AST synthesis.
- **Curator Drawer**: In-browser curation suite allowing physicists to draft, inspect, verify, and graduate mathematical formulas with instant shard synchronization.

### 🎨 4. Dual-Engine Math Pipeline
- **Static Reading (Encyclopedia Hubs)**: Pre-rendered SVG sprites (`math_sprites.svg`) allow instant First Contentful Paint (FCP) without client-side parsing lag.
- **Dynamic Exploration (Explainer Workbench)**: MathJax 3.x vector rendering directly from raw TeX sources, providing dynamic symbol tooltips, term highlighting, and copy-ready LaTeX.

---

## 🏛️ 3. The Organic Platinum Standard (OPS)

Every subtopic article in the encyclopedia is validated against strict quality gates enforced by `integrity_shield.py`:

### ✍️ Qualitative Prose Mandates
1. **The "In Media Res" Lead**: The opening sentence must lead directly with a physical principle, identity, or derivation. Introductory filler (e.g., *"This article covers..."* or *"The [Topic] is..."*) is strictly forbidden. The subtopic title must not appear in the first 15 words.
2. **Zero-Artifact Continuous Prose**: Only high-density, university-level academic HTML paragraphs wrapped in `<p>` are allowed. Lists (`<ul>`, `<ol>`), fragmented headers (`<h2>`, `<h3>`), and markdown formatting (such as `**` or `__`) inside content strings are strictly prohibited.
3. **Anti-Formulaic Integration**: Standard glossary introductions (e.g., *"This is defined by the following equation:"* or *"...where x is mass"* immediately following an equation) are forbidden. Equations and variable symbols must be woven organically as grammatical continuations of physical sentences.
4. **Visual Texture & Math Density**: Every paragraph in every node—including conceptual or philosophical articles—must contain at least **2 to 4 distinct inline MathJax expressions** (e.g., \( g_{\mu\nu} \), \( |\Psi\rangle \)).
5. **Explicit Variable Coupling**: Physical variables, operators, or spaces must be coupled directly with their mathematical representations on first mention (e.g., writing "metric tensor \( g_{\mu\nu} \)" instead of just "metric tensor").
6. **Word Count Cushion**: Standard subtopics must contain **650 to 1,000 words** of stripped prose (~800-950 raw words). Category Hub Overviews (`-overview` slugs) are targeted at **800 to 1,000 words**.

### 🕸️ Topological Connectivity Symmetries
* **Outgoing Links**: A minimum of **5 outgoing links** to neighboring concepts.
* **Incoming Links**: A minimum of **2 incoming links** from other concepts.
* **Cross-Hub Bridge**: A minimum of **1 bridge link** connecting to a completely different primary pillar category.

---

## 📂 4. Repository Directory Structure

```
physics-lab/
│
├── app/                              # FlightPHP MVC Application
│   ├── controllers/                  # Route controllers (PhysicsController.php)
│   ├── logic/                        # Core service layer (PhysicsService.php)
│   ├── config/                       # Application configuration & content
│   │   ├── content/                  # The Sharded Data Manifold
│   │   │   ├── formulas/             # 256 Deterministic Formula Shards (00/ to ff/)
│   │   │   │   ├── 00/shard_00.json
│   │   │   │   └── ...
│   │   │   ├── astrophysics.json     # Thematic subtopic prose shards
│   │   │   ├── relativity.json       # ... (13 Total Subtopic Shards)
│   │   │   ├── formulas_latex_index.json # High-performance canonical TeX trie
│   │   │   ├── formula_derivation_graph.json.gz # Lineage DAG
│   │   │   ├── search_index.json     # Global content index mapping
│   │   │   └── math_sprites.svg      # Consolidated vector MathJax glyphs
│   │   ├── routes.php                # Frontend URL routing
│   │   └── services.php              # Dependency injection configuration
│   └── views/                        # UI Layouts & HTML Templates
│       └── physics/
│           ├── layout.php            # Base HTML template containing SVG sprite sheet
│           ├── subtopic.php          # Single subtopic rendering template
│           └── equation_explainer.php# Flagship interactive formula workbench
│
├── scripts/                          # Maintenance, Assessment & Deploy Tooling
│   ├── assess                        # Unified Platform Assessment & Health CLI
│   ├── expand_hub.py                 # Transactional subtopic & formula hub compiler
│   ├── update_prod.sh                # Zero-downtime production Git rollout & /healthz verifier
│   ├── fixlatex                      # CLI tool: URL & formula TeX decorruptor
│   ├── fixlineage                    # CLI tool: Derivation graph health auditor
│   ├── cascheck                      # CLI tool: Multi-core SymPy CAS invariance prover
│   └── maintenance/                  # Automation & Telemetry Scripts
│       ├── run_project_assessment.py # Assessment engine & telemetry scorecard
│       ├── generate_system_health.py # OPS health & cluster map builder
│       ├── lineage_resolver.py       # Derivation graph lineage inference
│       └── ...
│
├── deploy/                           # Production Apache 2.4 & MariaDB Templates
├── tests/                            # Automated Test Suite (Pytest + Native PHP unit suites)
├── docs/                             # Architecture Reports, Runbooks & Governance
├── orchestrator.py                   # TF-IDF Context-Affinity Engine
├── integrity_shield.py               # Sitewide Quality Assurance & Manifold Gate
├── gqs.py                            # Graduation Queue Stack CLI
└── README.md                         # Project documentation
```

---

## 🛡️ 5. AI Cost Governance & Token Safety Standard

Since Gemini API keys (`GEMINI_FREE_API_KEY` / `GEMINI_API_KEY`) are metered, all AI automation scripts and runtime services adhere to the **6-Pillar Deterministic Token Governance Standard** detailed in [`docs/cost_governance.md`](docs/cost_governance.md):
1. **Local-First & Zero External API Default**: Deterministic engines (`lib/cas/cas_engine.py`, `scripts/fixlineage`, LaTeX AST parsing) run locally with zero external network calls; generative CLI scripts require an explicit `--allow-external-api` flag, and production disables live embedding API calls (`SemanticSearchService.php`).
2. **Pre-Flight Token Counting**: Input payloads are measured via `client.models.count_tokens()` prior to dispatching any authorized external calls.
3. **Hard-Capped Worst-Case Outputs**: Both `max_output_tokens` and `thinking_budget` are strictly bounded.
4. **Mandatory Budget Ceilings & Confirmation**: Authorized external runs enforce pre-dispatch dollar ceilings (`--max-cost-dollars`, defaulting to `$0.50`), explicit `[y/N]` cost confirmation, canary calibration, and persistent local embedding caches.
