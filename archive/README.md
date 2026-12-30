# 🗄️ Project Terra / Physics Lab — Historical Archive

> **Directory Status**: Historical & Deprecated Documentation Archive  
> **Active Specifications**: All authoritative, living documentation is maintained in [`docs/`](../docs/).

---

## 📖 Overview

This directory preserves historical planning documents, superseded technical designs, early prototype explorations, and post-incident reviews from prior development cycles (July–September 2026). 

These files are retained strictly for historical context, Git lineage, and technical retrospective. They do **not** govern active system architecture or CI quality gates.

---

## 🗂️ Categorized Archive Index

### 1. Superseded Milestones & Prototype Specifications
* `rollout_fixes.md`, `final_stages.md` & `post_cutover.md`: Stages 1–4 development-to-production hardening, Debian 13 provisioning, `physicslab.ca` cutover, and `8/8` post-cutover burn-in verification blueprints (completed and codified as Phase 4 in `docs/roadmap.md` and `CLAUDE.md`).
* `sim_fixes.md`: Simulations Observatory modernization blueprint (Phases 1 & 2 completed in `simulations.php`; Phase 3 elevation tracked in `docs/roadmap.md`).
* `Lab_Tools_UI_design_ideas.md`: Next-gen UI design ideas (Unified Cockpit, Legendre Transformer presets, and CAS coupling completed in Phase 2).
* `add_new_subtopics_hypothetical.md`: Hypothetical ingestion guide for thin shards (commands and workflow formalized in `CLAUDE.md` and `docs/roadmap.md`).
* `_eq_ex_modularization.md`: Early deconstruction plan for `equation_explainer.js` (Completed in Phase 1.1).
* `_lab_tools_revamp.md` & `_lab_tools_update_ideas.md`: Early exploratory notes for the Analytical Mechanics Cockpit.
* `lab_tool_chest_2026-09-22.md`: Initial 100-in-1 toolchest brainstorm superseded by `docs/Lab_Tools_UI_design_ideas.md`.
* `fix_equation_by_url_update_v2.md` & `fixlatex_button.md`: Early specifications for the `fixlatex` single-pass engine.
* `batch_auto_remediation_architecture.md`: Retrospective design for one-off equation remediation.
* `genealogy_explorer/`: Prototype predecessor to the Lineage DAG and Universe Graph (`/physics/universe-graph`).

### 2. Early Derivation Graph & Lineage Notes
* `Formula_Lineage_Definition.md`: Initial schema formulation for mathematical parent-child derivation edges.
* `populating_parent-child_derivation_edges.md`: Early sprint notes for connecting isolated formula nodes.
* `update_Mathematical_Lineage_Map.md`: Initial graph compilation scripts (superseded by `scripts/fixlineage`).
* `merge_auto_draft_lineage.md`: Retrospective notes on automated derivation inference.

### 3. Historical Explorations & Retrospectives
* `search_fix_2_0.md`: Spotlight Search 2.0 (`⌘K`) calm progressive-disclosure UX, `match_tier` (`0..3`) relevance tiering, `0ms` inline predictive ghost-text autocomplete (`/physics/api/search-prefixes`, `3,950` TeX-free phrases, `37.3 KB` gzipped), unified `7px` header bar, and deterministic `$0.00` local typo & multi-token rescue (`100%` completed in `commits 59c5a0f97..1c945abe3`).
* `cleanup_tracks.md`: 5-Track platform editorial polish & asset hygiene rollout across pre-clean asset hygiene & automated CSS/JS test guards (Track 5), restrained global colophon footer & zero-emoji UI sweep (Track 1), uncovered hero consoles & open 2-column ledgers across `/physics/simulations` and `/physics/lab-tools` (Tracks 2A–2C), direct Equation Explainer links & `subtopic.php` CSS/JS extraction (Track 3), and initial grouped `⌘K` Command Palette foundation (Track 4) (`100%` completed through `commit e7de81494`).
* `12_Dual-Lens_Interactive_Axiom_stages_cleanup.md`: Post-rollout line-by-line physics, quadrature, layout, and pointer-interaction audit & remediation ledger across all 12 Topic Hub Dual-Lens Interactive Axiom stages (`100%` resolved in `commits d90215329..cb423e36f`; Full-View `≥ 768px` charter codified in `docs/mandate.md` and `CLAUDE.md`).
* `high_carbon_qa_eval.md`: Forensic audit of all 36 quality-check scripts, CLI wrappers, web admin views/controllers, `/healthz` probes, and Git hooks (`100%` remediated across Stages A–D in `commits 926bf0e61`, `4d436e702`, and `7f8baf5a8`).
* `carbon_eval-2026-12-03.md`: Outside-in platform evaluation ledger across Projects A–D (`42/42` findings resolved across curriculum expansion, CAS & lineage topology, WebGL geodesic simulations, and UI/UX polish).
* `new_expansion_phase_5.md` & `new_ideas_phase_5-2026-11-25.md`: Phase 5 curriculum expansion planning and batch execution ledger (`Batches 1–24`, `+120` Platinum subtopics, `1,584 → 1,704` total).
* `post_launch_eval-2026-11-19.md`: Post-launch evaluation ledger (`58/58` findings resolved).
* `subfiles/`: Historical May–July 2026 GQS queue stacks, batch drafting payloads, orphan scans, and unlinked term frequency dumps superseded by `scripts/expand_hub.py` and `subfiles/expansion_batches/`.
* `phase_4_analysis.md`: Codebase & tooling architectural audit (100% of actionable findings remediated across `ShardSyncService.php` / `PhysicsService.php` dual-layer sync & atomic locking, `lib/cas/latex_parser.py` unified balanced-brace CAS pipeline, view monolith decomposition & CSP nonce hardening across `topic.php` / `equation_explainer.php` / `lab_tools.php` / `simulations.php`, and `scripts/` call-graph pruning).
* `argon_first_report.md`: External architectural, security, content, and telemetry audit report (100% of actionable findings remediated across `AuthService.php`, `ShardSyncService.php`, `LatexSanitizer.php`, `fixlineage`, and `tests/php/run_php_tests.php`).
* `incident_report_google_billing.md`: Root-cause analysis of early LLM token overruns that led to `docs/cost_governance.md`.
* `_gem_3_8_report.md` & `_report_2026-08-08.md`: Mid-sprint development progress logs.
* `_5_sciences.md`, `_beyond_5_sciences.md`, `_non_terra_sciences.md`: Conceptual vision for Project Terra multi-science expansion.
* `shard_scalability-2026-07-24.md`: Early performance analysis preceding the 256-shard partitioning.

---

## 🏛️ Active Documentation Map

For current architectural rules, development guidelines, and active roadmaps, refer to:
* [`CLAUDE.md`](../CLAUDE.md): Supreme developer guide & commands.
* [`README.md`](../README.md): System overview and metrics.
* [`docs/architecture.md`](../docs/architecture.md): FlightPHP, 256-shard data model, and SymPy CAS.
* [`docs/roadmap.md`](../docs/roadmap.md): Active development roadmap (2026–2027).
* [`docs/cost_governance.md`](../docs/cost_governance.md): Token estimation & spending ceilings.
* [`docs/delimiters.md`](../docs/delimiters.md): Math prose delimiter standards.
* [`docs/OPS 2.0 (The Qualitative Rubric).md`](../docs/OPS%202.0%20%28The%20Qualitative%20Rubric%29.md): Pedagogical quality gates.
