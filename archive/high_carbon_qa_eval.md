# 🔍 High-Carbon QA & Auditor Evaluation (`archive/high_carbon_qa_eval.md`)

> **Status**: Completed & Archived — All Stages (`A`, `B`, `C1–C3`, `D`) Remediated & Deployed (`commits 926bf0e61`, `4d436e702`, `7f8baf5a8`)  
> **Created**: 2026-12-03 | **Completed**: 2026-12-05  
> **Scope**: 100% Read-Only line-by-line inspection and empirical CLI execution across **36 quality-check scripts, CLI wrappers, web admin views/controllers, `/healthz` probes, and Git hooks** (`0` repository files modified during audit).  
> **Core Conclusion**: While the core physics engine, formula shards, and automated Pytest/PHP unit suites are strong, **nearly every standalone CLI auditor and admin health dashboard contains false-green blind spots, schema drift, or pre-256-shard assumptions** that mask real defects or mutate state unexpectedly.

---

## 1. Master Truth Table (All 36 Quality & Maintenance Tools)

| Tool / Endpoint | Group | Verdict | Live Behavior vs. Claimed Behavior |
| :--- | :---: | :---: | :--- |
| [`app/views/physics/admin/assess.php`](../app/views/physics/admin/assess.php) (`/physics/admin/assess`) | 1 | 🔴 **Broken (Fix)** | Reads dead pre-v1.0 JSON keys (`lineage_graph`, `meta.total_formulas`, `cas_engine`, `timestamp`). Displays fake fallback defaults (`95.2` LHI, `44,558` edges, `14,671` formulas, `102` proofs, `1,584` subtopics, flat `95.0` chart) and green `✓ Invariants Passed` even on failure. |
| [`scripts/maintenance/run_project_assessment.py`](../scripts/maintenance/run_project_assessment.py) (`scripts/assess`) | 1 | 🔴 **Broken (Fix)** | Overwrites `latest.json` **before** `--diff` (erasing diff baseline on first run) and **before** `exit(1)` on failed runs (poisoning monotonic ratchets!). `core` clobbers `doc_words` to `13,182`; `-q` clobbers `passed` to `null`; `--heal` runs lineage healing in **dry-run no-op** mode and crashes unpacking `(code, out, duration)`; `ai_cliches_found` is computed (`L487`) then discarded; `--domain` reads non-existent `domain` key (`0` formulas); `-p` hardcodes `102` proofs & inflated test counts. |
| [`app/controllers/AdminController.php`](../app/controllers/AdminController.php) | 1 | 🔴 **Broken (Fix/Prune)** | Zero CSRF/`Origin` check on loopback auto-admin `POST`s; 8 unused legacy endpoints still routed; `apiUpdateVerification` (`L400`) omits `JSON_UNESCAPED_SLASHES` (corrupting HTML `/` to `\/`) and writes stale DB rows back over new citations in production; `action: 'integrity'` runs full 55s Pytest + 60s Shield synchronously. |
| `PhysicsController::healthz()` ([`app/controllers/PhysicsController.php`](../app/controllers/PhysicsController.php)) | 1 | 🟠 **False Green (Fix)** | Reports `cas_runtime: true` if `.venv` is missing and system `/usr/bin/python3` lacks `sympy`; reports `database: true` via `SELECT 1` even on an empty 0-table DB; checks `public/cache` writability but not `subtopic/`, `topic/`, or `cas/` subdirs. |
| [`.githooks/pre-commit`](../.githooks/pre-commit) & `.git/hooks/pre-commit` | 1 | 🟠 **Drifted (Fix)** | `core.hooksPath` unset; `.githooks/pre-commit` lacks October formula-shard check; `assess --install-hook` (`L1280`) overwrites `.git/hooks/pre-commit` with `assess -q -s`, deleting `php -l` checks and mutating `latest.json` inside `git commit`. |
| [`integrity_shield.py`](../integrity_shield.py) | 2 | 🔴 **False Green (Fix)** | **Missing OPS gates** (`0` checks for *In Media Res* lead, `<ul>`/`<ol>`/`<li>`, `**`, `2–4` MathJax/`<p>`, or link minimums); **forgets to strip HTML tags** before word count (+90–375 tag words!); treats Low Depth as non-blocking warning (`exit 0` despite flagging `dirac-equation` & `klein-gordon-equation`); runs 0-equation `audit_ambiguity.js`; single-slug mode broken on all 120 Phase 5 slugs. |
| [`scripts/maintenance/generate_system_health.py`](../scripts/maintenance/generate_system_health.py) (`system_health.json`) | 2 | 🔴 **Broken (Fix)** | Skips `formula_aliases.json` (`broken_formulas: 14`); computes `meets_quant` then omits it from `is_organic_platinum` (reporting `100.0%` Organic Platinum alongside `low_depth_count: 5`); `content[:150]` lead check is blinded by `<svg>` tags. |
| [`scripts/maintenance/semantic_prose_verifier.py`](../scripts/maintenance/semantic_prose_verifier.py) | 2 | 🟠 **Circular (Fix)** | Grades articles against `semantic_references.json`, where `expand_hub.py:1177` copies the article's **own first 320 chars** as `reference_prose`; silently returns `True` for slugs missing from `slug_shard_map.json`. |
| [`gqs.py`](../gqs.py) | 2 | 🔴 **Broken (Fix/Prune)** | `gqs.py audit` swallows non-zero exit codes (`always exit 0`); `ingest` wipes `batch_payload.json` even on 100% failure and triggers flat-shard corruption; `create_formula_entry` mangles LaTeX via `clean_latex()`; `seed` & `formula-auto-seed` skip `count_tokens()` and discard `--max-cost-dollars`. |
| [`scripts/maintenance/audit_ambiguity.js`](../scripts/maintenance/audit_ambiguity.js) | 3 | 🔴 **100% Zombie (Fix/Retire)** | 4 stacked bugs (`fs.readdirSync` non-recursive, `formula_latex` vs `equation`, missing VM globals, `physicsDictionary` vs `variableDictionary`). Loads **`0` of `15,584` formulas** and prints `✅ SHIELD SECURE` (`exit 0`). |
| [`scripts/audit_prose_equations.php`](../scripts/audit_prose_equations.php) | 3 | 🟠 **Misleading (Fix)** | Always exits `0` (no `exit(1)`); classifies non-relational clickable math as ignored `unmapped_fragments` (`closure_percent` is `75.33%`, while relational `unmapped_equations_count` is `0`). |
| [`scripts/audit_clickable_equations.php`](../scripts/audit_clickable_equations.php) | 3 | 🟢 **Mostly Sound (Polish)** | Mirrors `mathjax_inspector.js` clickability (`0` undefined clicks across all 120 Phase 5 articles; `2,016` across 898 legacy articles, mostly formatted single symbols missed by `isSingleVariableToken()`). |
| [`scripts/expand_hub.py`](../scripts/expand_hub.py) | 3 | 🔴 **Broken (Fix)** | Wrote **120 Phase 5 entries to `search_index.json` with wrong schema** (`{title, category, snippet}` missing `"s"`), breaking `?preview=1` shard lookup & `integrity_shield.py <slug>`; fails to compile `\( ... \)` in `incoming_links` sentences; drops cross-domain `incoming_links` on write; omits `formulas_hash_registry.json` from rollback snapshot. |
| [`scripts/fixlineage`](../scripts/fixlineage) & [`scripts/maintenance/audit_lineage_health.py`](../scripts/maintenance/audit_lineage_health.py) | 3 | 🟠 **Minor Bugs (Fix)** | Documented `--target-id` flag crashes (`unrecognized arguments`); single-formula printout shows `Quality Score: 30 / 15` (stale `/35, /35, /15, /15` denominators); `type_score` accepts any 4-char string. |
| [`scripts/build_formula_graph.py`](../scripts/build_formula_graph.py) | 3 | 🟠 **Broken (Fix)** | Zero cycle detection (despite skill docs claiming cycle checks); copies symmetric `"related"` links into `upstream` & `downstream`; greedy `startswith(subtopic_id)` without `"-"`. |
| [`scripts/cascheck`](../scripts/cascheck) & [`scripts/batch_cas_prover.py`](../scripts/batch_cas_prover.py) | 3 | 🟠 **Minor Bugs (Fix)** | `--tag` mutates shards **without** updating `formulas_hash_registry.json` (causing immediate hash drift); `--target-id nonexistent` exits `0`; `--all` & `--verbose` flags are dead no-ops. |
| [`scripts/fixlatex`](../scripts/fixlatex) & [`scripts/fix_equation_by_url.php`](../scripts/fix_equation_by_url.php) | 3 | 🔴 **Dangerous (Fix)** | PHP `getopt()` silently drops flags after target (`scripts/fixlatex "id" --dry-run` **executes a live write**!); `?id=...&latex=...` overwrites canonical shard `equation` with raw `$targetLatex`; unmasked `m_e` / `$$` regexes corrupt valid math blocks; always exits `0`. |
| [`scripts/maintenance/nist_constants_verifier.py`](../scripts/maintenance/nist_constants_verifier.py) & [`scripts/maintenance/pdg_particle_verifier.py`](../scripts/maintenance/pdg_particle_verifier.py) | 4 | 🟡 **Partial (Tighten)** | Verify all `24` CODATA & `20` PDG items today, **but** silently `continue` (`exit 0`) on unmapped/missing entries, ignore units & experimental uncertainties, and allow up to `1 eV` photon/gluon mass. |
| [`app/logic/ShardSyncService.php`](../app/logic/ShardSyncService.php) & [`cli_sync.php`](../cli_sync.php) | 4 | 🔴 **Dangerous Edge Case (Fix)** | If a shard file has malformed JSON during sync, `ShardSyncService` skips upserting it and **executes `DELETE FROM formulas` for all IDs in that shard**! `cli_sync.php` ignores unknown flags like `--dry-run` and runs live sync; `sync_formulas_to_mariadb.php` exits `0` when `shards_failed > 0`. |
| [`scripts/update_prod.sh`](../scripts/update_prod.sh) | 4 | 🟡 **Edge Case (Fix)** | Re-running after a mid-deploy `cli_sync.php` failure hits `PRE_SHA == REMOTE_SHA` early exit, skipping `composer install` and `reload_web_workers` (stale OPcache); `--rollback` vs standard mode check different `requirements*.txt` files. |
| [`lib/pipeline/formula_pipeline.py`](../lib/pipeline/formula_pipeline.py) & [`scripts/maintenance/generate_gemini_formula.py`](../scripts/maintenance/generate_gemini_formula.py) | 4 | 🔴 **Broken (Fix)** | `stage1_validate_and_prepare()` strips mandatory `category`, `record_type`, `lineage_confidence`, `description` (producing schema-invalid shards); `generate_gemini_formula.py` lacks Pillar 4 `[y/N]` prompt and uses invalid `LIMIT_CASE` / `EQUIVALENT_FORM` enums. |
| [`scripts/maintenance/lineage_resolver.py`](../scripts/maintenance/lineage_resolver.py) & [`scripts/maintenance/enrich_lineage_families.py`](../scripts/maintenance/enrich_lineage_families.py) | 4 | 🟠 **Minor Bugs (Fix)** | `lineage_resolver.py:190` has unescaped quotes (`NameError` on CLI run) and emits invalid `"LIMIT_CASE"`; `enrich_lineage_families.py` writes `indent=4` instead of `indent=2`. |
| [`orchestrator.py`](../orchestrator.py) | 2/4 | 🔴 **Landmine (Fix)** | `save_formula_registry()` (`L1031`) writes flat `formulas/shard_xx.json` instead of nested `formulas/xx/shard_xx.json`, and `__init__` silently mutates cache files during read-only audits. |
| [`scripts/link_lineage`](../scripts/link_lineage) | 4 | 🚨 **Security / Archive** | **Hardcodes local MariaDB credentials (`'doc'`, `<REDACTED_LOCAL_DB_PASSWORD>`)** at `L90` (also present in [`archive/fix_equation_by_url_update_v2.md`](../archive/fix_equation_by_url_update_v2.md)), interpolates `fid` into `php -r`, uses invalid schema enums, and skips hash registry. **Scrub credentials & archive immediately.** |
| **15 Obsolete June–August Scripts** (`link_lineage`, `ingest_unmapped_prose_equations.php`, `bundle_js.js`, `compile_notation.py`, `init_sprint.py`, `hallucination_shield.py`, `run_gqs_sprint.py`, `count_unlinked.py`, `auto_linker.py`, `run_critic.py`, `commit_node.py`, `batch_ingest.py`, `generate_sprint_queue.py`, `sync_node.php`, `latex_sanitizer.py`) | 2/4 | 🗄️ **Obsolete / Dangerous (Archive)** | Pre-256-shard / pre-`expand_hub.py` scripts that either crash immediately (`count_unlinked.py`), do 0 work (`compile_notation.py`, `hallucination_shield.py`), wipe uncommitted git work (`run_gqs_sprint.py`), corrupt matrix `\\c` (`latex_sanitizer.py`), or inject banned boilerplate (`ingest_unmapped_prose_equations.php`). Move to `scripts/archive/`. |

---

## 2. Deep Forensic Findings by Tool Group

### Group 1 — Unified Assessment Engine, Web Console, `/healthz` & Git Hooks

1. **100% Schema Mismatch Between `latest.json` / `timeline.jsonl` and `assess.php` (`/physics/admin/assess`)**
   - `run_project_assessment.py` (`L780-L884`) writes Schema v1.0 keys (`mathematical_manifold`, `knowledge_web`, `roadmap_progress`, `infrastructure`, `regression_tests`, and timeline `ts` / `lhi`).
   - `app/views/physics/admin/assess.php` (`L3-L24`, `L252-L253`, `L330`, `L397-L451`) reads obsolete keys (`lineage_graph`, `meta.total_formulas`, `cas_engine`, `shards`, `cache`, `ratchets`, `timestamp`, `lhi_score`).
   - **Impact**: Every stat card on `/physics/admin/assess` renders stale fallback constants (`95.2` LHI, `44,558` edges, `14,671` formulas, `102` proofs, `1,584` subtopics, `168ms` CAS), plots a flat horizontal `95.0` SVG line with blank dates, never updates after clicking audit triggers, and shows green `✓ Invariants Passed` even when `latest.json` fails.

2. **Unconditional State Mutation in `run_project_assessment.py` (`L2358-L2381`)**
   - `save_standard_assessment()` executes **unconditionally before `--diff`, `--prompt`, `--json`, and before `sys.exit(1)` on strict failures**:
     - **Ratchet Self-Poisoning**: A failed/regressed run overwrites `latest.json` with the regressed numbers before exiting `1`, causing the very next run to compare against the broken numbers and report `[MONOTONIC] ✓`.
     - **`--diff` Self-Erasure**: Running `scripts/assess --diff` overwrites `latest.json` before computing/displaying deltas, so a second `--diff` always reports `0 (stable)`.
     - **Cross-Mode Clobbering**: `core` mode (`include_docs = False`) overwrites `doc_words` (`27,930` $\rightarrow$ fallback `13,182`), while `-q` mode (`include_tests = False`) overwrites `regression_tests.passed` to `null`.

3. **`assess --heal` (`heal_all()`, `L1653-L1671`) Is a Dry-Run No-Op With a Crash Bug**
   - Calls `enrich_lineage_families.py` **without `--apply`** (running in dry-run mode and modifying `0` shards), matches stdout against non-existent `"Newly Enriched Parent Connections:"`, prints `(0 isolated)` unconditionally, unpacks `(returncode, stdout, duration_float)` into `err` (raising `AttributeError: 'float' object has no attribute 'strip'` on non-zero exit), and returns before honoring `--quick`.

4. **Additional Assessment, Admin & `/healthz` Blind Spots**
   - `audit_roadmap_realization()` (`L464-L487`) computes `total_cliches_found` and discards it (`ai_cliches_found` is permanently `0`).
   - `audit_domain_scope()` (`L1796`) checks `fdata.get("domain")` instead of `"category"`, always reporting `0` domain formulas.
   - `audit_tests()` (`L78-L98`) misses Pytest collection `errors` (`failed = 0` with `exit_code = 2` prints `0 Passing` + `A+` in scorecard/markdown).
   - `cas_benchmark` (`L288-L295`) hardcodes `"status": "HEALTHY"` even when `evaluation_success` is `False`.
   - `AdminController.php` lacks `Origin` / `X-Requested-With` CSRF protection on loopback `POST` endpoints, keeps 8 orphaned routes live, omits `JSON_UNESCAPED_SLASHES` at `L400`, and re-reads stale MariaDB rows in `apiUpdateVerification` under `APP_ENV=production`.
   - `PhysicsController::evaluateHealthChecks()` (`L54-L101`) allows `/healthz` to return `200 OK` if `.venv` is missing (falling back to system `/usr/bin/python3` without `sympy`) or if MariaDB has `0` tables (`SELECT 1`).

---

### Group 2 — Encyclopedia Prose, Health, Backlog, Semantic & Shield Auditors

1. **Six Contradictory Definitions of OPS Quality Gates Across Scripts**
   - `integrity_shield.py` (`L253-L552`) **never checks** the *In Media Res* lead rule, `<ul>`/`<ol>`/`<li>` lists, `**`/`__` markdown, `2–4` MathJax expressions per `<p>`, or topological link floors (`>=5` out, `>=2` in, `>=1` cross-hub).
   - Worse, `integrity_shield.py` (`L260-L263`) strips `<svg>...</svg>` **without stripping HTML tags** (`<p>`, `<a href="/physics/subtopic/...">`, `class="subtopic-link"`), inflating word counts by **+90 to +375 tag words** and treating Low Depth as a non-blocking warning (`exit 0`).
   - `generate_system_health.py` (`L81-L82`) computes `meets_quant` (`words >= word_target and density_score >= density_target`) and **omits it from `is_organic_platinum`**, reporting `100.0%` Organic Platinum in `system_health.json` alongside `low_depth_count: 5`, while checking `content[:150]` raw HTML (blinded by leading `<svg>` tags) and skipping `formula_aliases.json` (`broken_formulas: 14`).

2. **Circular Self-Grading in `semantic_prose_verifier.py`**
   - `expand_hub.py:1177` populates `semantic_references.json`'s `reference_prose` from **the first 320 characters of the article's own prose**, and `semantic_prose_verifier.py` scores TF-IDF cosine similarity (`>= 0.08`) against that self-excerpt while silently returning `True` for any slug missing from `slug_shard_map.json`.

---

### Group 3 & 4 — Equation, Lineage, CAS, Ground-Truth, Sync & Legacy Scripts

1. **`audit_ambiguity.js` (`L68-L134`) Audits `0` of `15,584` Formulas**
   - Uses non-recursive `fs.readdirSync('app/config/content/formulas')` (seeing only `00..ff` directories, `0` `.json` files), reads SQL column name `formula_latex` instead of shard key `equation`, runs `equation_explainer.js` without `ExplainerDictionary`/`ExplainerTokenizer`, and reads `physicsDictionary` instead of `variableDictionary`—printing `Loaded 0 equations... ✅ SHIELD SECURE` (`exit 0`) on every `integrity_shield.py` run.

2. **`expand_hub.py` Split `search_index.json` Schema & `incoming_links` Gaps**
   - Wrote `120` Phase 5 entries to `app/config/content/search_index.json` (`L51500-L51804`) as `{"title", "category", "snippet"}` instead of canonical `{"t", "p", "s", "k", "w", "pl"}` (missing `"s"` shard filename), breaking `?preview=1` `PhysicsService::loadShardForSlug()`, `getRelatedTopics()`, and single-slug `integrity_shield.py <slug>`, and left `slug_shard_map.json` un-updated.
   - Splices `incoming_links[].sentence` without compiling `\( ... \)` to `<svg>`, counts cross-domain `incoming_links` in Gate 4 while silently dropping them on write (`L1120`), and omits `formulas_hash_registry.json` from rollback backups.

3. **Destructive Sync & CLI Traps (`ShardSyncService.php`, `fixlatex`, `formula_pipeline.py`)**
   - **`ShardSyncService.php` (`L274-L426`)**: If a shard file on disk has malformed JSON during sync, it skips upserting that shard and then omits its IDs from `$diskFormulaIds`—executing **`DELETE FROM formulas WHERE id IN (...)`** for every formula in that shard.
   - **`fix_equation_by_url.php` (`fixlatex`, `L31, L58-L60, L562`)**: PHP `getopt()` halts at the first positional argument while `$positionals` strips `--*` tokens, so `scripts/fixlatex "poisson-equation" --dry-run` **silently drops `--dry-run` and executes a live write**; URLs with both `?id=...&latex=...` overwrite the canonical shard `equation` with raw `$targetLatex`; unmasked `m_e` / `$$` regexes corrupt existing math blocks.
   - **`formula_pipeline.py` (`L342-L362`)**: `stage1_validate_and_prepare()` rebuilds a 14-key dict that strips `category`, `record_type`, `lineage_confidence`, and `description`, violating `formula.schema.json`.
   - **`build_formula_graph.py` (`L360-L385`)**: Lacks DAG cycle detection and copies symmetric `"related"` links into `upstream` and `downstream`.
   - **`cascheck` (`batch_cas_prover.py`)**: `--tag` updates shards without updating `formulas_hash_registry.json`, and missing `--target-id` exits `0`.
   - **NIST / PDG Verifiers**: Silently `continue` (`exit 0`) on unmapped/missing keys, ignore units and experimental uncertainties, and allow up to `1 eV` mass on massless gauge bosons.

---

## 3. Live Data Discrepancies Exposed on Disk

1. **`120` Split-Schema Entries in `app/config/content/search_index.json`** (missing `"s"`, `"t"`, `"p"`, `"k"`) + stale `slug_shard_map.json`.
2. **`5` Subtopics Slightly Below True Stripped Word-Count Floors** (previously hidden by HTML-tag word inflation in `integrity_shield.py`):
   - `dirac-equation` (`524` vs `650`), `klein-gordon-equation` (`538` vs `650`), `holonomic-constraints` (`637` vs `650`), `routhian-reduction` (`649` vs `650`), `thermodynamics-statistical-mechanics-overview` (`799` vs `800`).
3. **`14` Legacy Alias `formula_ids` (`"broken_formulas": 14` in `system_health.json`) — Including `2` Corrupt Cross-Domain Aliases**:
   - `reynolds-number` $\rightarrow$ `reynolds-timescale-ratio-ident-15ee27b4` $\rightarrow$ aliased to `magnetic-reynolds-number-from-timescale-ratio-a800331d` (MHD instead of hydrodynamic Reynolds number).
   - `fundamental-representation-gut` $\rightarrow$ `charge-balance-e84361b9` $\rightarrow$ aliased to `gut-energy-d605c479`.
4. **Formatted Single Symbols Misclassified as Clickable Equations (`2,016` Legacy Fragments)**:
   - `0` relational equations (`=`, `<`, `>`, `\to`, `\approx`) are unmapped across all `1,704` subtopics (`100%` equation closure), and `0` clickable items are undefined across all `120` Phase 5 subtopics. Sampling the `2,016` legacy non-relational items (`\hat{\mathbf{p}}`, `\phi(\mathbf{r})`, `U(\mathbf{r})`, `|i\rangle`, `\langle\phi|`, `\hat{N}_{\mathbf{k},s}`) shows the majority are formatted single variables/operators missed by `isSingleVariableToken()`.

---

## 4. Confirmed Decisions & Staged Remediation Plan (`Stages A–D`)

### Confirmed Architectural Decisions
1. **Credential Scrub**: Scrub the leaked local dev DB password from `scripts/link_lineage` and `archive/fix_equation_by_url_update_v2.md`, archive `link_lineage`, and enforce a Pytest secret-leak check against `app/config/config.php` values.
2. **Prose Math Clickability & Closure**: Tighten `isSingleVariableToken()` across `public/js/mathjax_inspector.js`, `scripts/audit_clickable_equations.php`, and `scripts/expand_hub.py` (covering nested macros `\hat{\mathbf{p}}`, vector-argument functions `\phi(\mathbf{r})`, Dirac bras/kets, and operator subscripts), and enforce hard `exit(1)` on unmapped relational equations in `scripts/audit_prose_equations.php` without minting junk shard cards for trivial inline fragments like `3N`.
3. **Retire Legacy `gqs.py` Subcommands**: Retire pre-`expand_hub.py` subcommands (`template`, `ingest`, `refill`, `seed`, `formula-auto-seed`, `formula-create`, `formula-ingest`) from `gqs.py`, keeping `gqs.py status` and `gqs.py audit [slug]` clean and exit-code-accurate in favor of `scripts/expand_hub.py` and `FormulaIngestionPipeline`.

---

### Stage A — Credential Scrub & Legacy Archival (`archive/` + `scripts/archive/`) — ✅ COMPLETED (`926bf0e61`)
1. Scrub the hardcoded local MariaDB password from `scripts/link_lineage` and `archive/fix_equation_by_url_update_v2.md`, and add a secret-leak guard to `tests/test_audit_and_path_safety.py`.
2. Move the 15 dead/dangerous June–August scripts (`link_lineage`, `ingest_unmapped_prose_equations.php`, `bundle_js.js`, `compile_notation.py`, `init_sprint.py`, `hallucination_shield.py`, `run_gqs_sprint.py`, `count_unlinked.py`, `auto_linker.py`, `run_critic.py`, `commit_node.py`, `batch_ingest.py`, `generate_sprint_queue.py`, `sync_node.php`, `latex_sanitizer.py`) and stale June–July `subfiles/` JSON dumps into `scripts/archive/`, updating or archiving coupled legacy tests.
3. Streamline `gqs.py` to `status` + `audit [slug]` (with proper non-zero exit codes), fix `orchestrator.py:1031` to write nested `formulas/[xx]/shard_[xx].json`, and prevent read-only `PhysicsOrchestrator` loads from mutating disk caches.
4. Archive completed sprint trackers (`docs/carbon_eval.md`, `docs/new_ideas_phase_5.md`, `docs/new_expansion_phase_5.md`) into `archive/` and update `archive/README.md`.

### Stage B — Repair Active Write Funnels, Sync Safety & Index Integrity — ✅ COMPLETED
1. **`ShardSyncService.php`, `cli_sync.php`, `sync_formulas_to_mariadb.php` & `update_prod.sh`**: Abort formula sync on malformed shard JSON instead of deleting DB rows; reject unknown CLI flags in `cli_sync.php`; exit `1` on `shards_failed > 0`; ensure `update_prod.sh` reloads PHP-FPM/OPcache on partial-failure recovery.
2. **`fix_equation_by_url.php` (`fixlatex`)**: Parse `--dry-run`, `--hint`, and `--ref-file` across all `$argv` positions; prevent `?id=...&latex=...` from overwriting canonical shard equations; mask `$mathBlocks` prior to symbol regexes; exit non-zero on failure.
3. **`expand_hub.py` & `search_index.json`**: Normalize all `120` Phase 5 entries in `app/config/content/search_index.json` to canonical `{"t", "p", "s", "k", "w", "pl"}` + sync `slug_shard_map.json`; compile `\( ... \)` inside `incoming_links` sentences to `<svg>`; write cross-domain `incoming_links` across domain shards; include `formulas_hash_registry.json` and graph files in rollback snapshots.
4. **`formula_pipeline.py` & `generate_gemini_formula.py`**: Preserve `category`, `record_type`, `lineage_confidence`, and `description` in Stage 1; fix `LIMIT_CASE` / `EQUIVALENT_FORM` enum strings; enforce `[y/N]` + cumulative spend ceiling on `--allow-external-api`.

### Stage C — Unify & Fix All Active Auditors + Heal the 5 Low-Depth / 14 Alias Discrepancies
1. **Unified OPS Validator (`scripts/lib/ops_validator.py`)**: Shared across `integrity_shield.py`, `generate_system_health.py`, `run_project_assessment.py`, and `expand_hub.py` (`<svg>` + `<[^>]+>` tag stripping, *In Media Res* leads, `<ul>/<ol>/<li>/<h1-h6>/**/__` bans, per-paragraph MathJax density, topological link minimums, and `meets_quant` in `is_organic_platinum`).
2. **Heal the 5 Low-Depth Articles & 14 Aliased `formula_ids`**: Expand `dirac-equation`, `klein-gordon-equation`, `holonomic-constraints`, `routhian-reduction`, and `thermodynamics-statistical-mechanics-overview` cleanly above their true stripped word floors (`650` / `800`) and resolve the 14 legacy alias `formula_ids` directly to true canonical IDs (fixing `reynolds-number` and `fundamental-representation-gut`) so `low_depth_count = 0` and `broken_formulas = 0` everywhere.
3. **Assessment Engine, Web Console & `/healthz`**: Make `--diff`, `--prompt`, `--json`, and failed strict runs strictly read-only in `run_project_assessment.py`; carry forward `regression_tests` and `docs` counts across `-q` / `core` modes; fix `assess --heal` (`--apply` + graph rebuild + tuple unpacking + `README.md` telemetry sync); wire `assess.php` (SSR + JS + SVG chart) to Schema v1.0 keys; add Origin/CSRF checks and prune dead routes in `AdminController.php`; verify `sympy` + core tables in `/healthz`.
4. **Equation, Lineage, CAS, Ground-Truth & Hook Auditors**: Upgrade `isSingleVariableToken()` in JS/PHP/Python and add `exit(1)` to `audit_prose_equations.php`; support `--target-id` and `25/15/30/30` score printout in `fixlineage`; add DAG cycle detection and exclude `"related"` links from `upstream`/`downstream` in `build_formula_graph.py`; update `formulas_hash_registry.json` on `cascheck --tag` and exit `1` on missing ID; fail on unmapped/missing items in NIST/PDG verifiers; fix nested shard + `equation` reading in `audit_ambiguity.js`; sync `.githooks/pre-commit` with `.git/hooks/pre-commit`.

### Stage D — Documentation Metric Sync (Housekeeping Wrap-Up)
1. Wrap the single metrics table in `README.md` in `<!-- TELEMETRY:START --> ... <!-- TELEMETRY:END -->` (updated only on `assess --heal` / `expand_hub.py --apply`, verified by Pytest).
2. Remove stale hardcoded counts from `CLAUDE.md` (and update §1 commands), `docs/architecture.md`, `docs/roadmap.md`, `docs/optics.md`, `docs/OPS 2.0 (The Qualitative Rubric).md`, and `PhysicsController.php:1990`, then verify 100% pass across Pytest, `composer test`, `integrity_shield.py`, and `scripts/assess`.

---

## 4. Post-Remediation Telemetry & Phase 6 Metrics Strategy

Once Stages B–D complete, platform telemetry will follow a strict **two-tier separation** between engineering time-series telemetry ([`docs/reports/latest.json`](reports/latest.json) + `/physics/admin/assess`), binary test/hook invariants, and calibrated Phase 6 qualitative metrics:

### 4.1 Zero-Overhead Epistemic & Coupling Telemetry (`latest.json`)
Persist high-signal metrics that [`scripts/maintenance/run_project_assessment.py`](../scripts/maintenance/run_project_assessment.py) already computes during its shard and graph pass (`+0 ms` runtime cost), rather than discarding them after printing the CLI banner:

1. **4-Tier CAS Taxonomy Breakdown**:
   - `strict_si_equations` (`4,111`), `natural_unit_equations` (`811`), `dimensional_expressions` (`4,285`), `operators_and_tensors` (`1,640`), and `stale_cas_count` (`0`).
2. **Epistemic Lineage Provenance (Non-Goodharted Successor to Maxed-Out `99.9` LHI)**:
   - Because `lhi_score: 99.9` treats heuristic dimensional guesses identically to formal SymPy proofs, track `lineage_provenance`: `cas_verified_edges` (`786`), `curated_edges` (`724`), `heuristic_edges` (`3,557+`), and **`verified_derivation_pct`**. This gives an honest North Star metric that rises monotonically as heuristic edges are upgraded into verified proofs.
3. **Formula–Encyclopedia Coupling ("Dark Matter" & Fanout Guards)**:
   - `subtopic_bridged_formulas_pct`: Percentage of the `15,584` formulas attached to or cited in at least one subtopic (surfacing unreachable "dark matter" shard entries).
   - `max_card_attachment_fanout`: Maximum subtopics any single formula card is attached to (currently `17`, ratcheted $\le 25$ to prevent card carpet-bombing).
   - `undefined_clickable_equations`: Count of relational prose equations lacking canonical resolution (`0`).
4. **Curriculum & Gateway Surface Completeness**:
   - `phase_5_curriculum_pct` (`100`) and `hub_gateway_cards` (`648` curated roadmap cards across all `12` Pillar Hubs).

### 4.2 Architectural Guardrails ("No Telemetry Theater")
To prevent schema bloat, brittle tests, and Goodhart distortion:

1. **Binary Invariants Belong in Pytest & Pre-Commit Hooks, Not Time-Series JSON**:
   - Static pass/fail invariants—such as NIST CODATA 2022 (`24/24`), PDG 2024 (`20/20`), PHP view line ceilings (`< 1,000` lines), CSP nonce compliance, and `node --check` on staged `.js` files—rarely change unless broken. Enforce them as hard gates in `pytest` and `.githooks/pre-commit`, rather than recording static constants in `latest.json` and `timeline.jsonl` on every run.
2. **Offline `assess -q` vs. Live MariaDB Parity**:
   - Keep `scripts/assess -q` 100% offline- and sandbox-safe (per [`CLAUDE.md`](../CLAUDE.md) §4.A). Enforce live MariaDB $\leftrightarrow$ shard parity in `cli_sync.php`, `/healthz`, and `tests/test_formula_latex_integrity.py` rather than inside offline shard assessments.
3. **Two-Level Presentation (`latest.json` vs. `README.md`)**:
   - Store full diagnostic breakdowns in `docs/reports/latest.json` (and `/physics/admin/assess`), while rendering only the ~10 headline metrics inside `README.md`'s `<!-- TELEMETRY:START --> ... <!-- TELEMETRY:END -->` block—updated **only** by explicit write commands (`assess --heal`, `expand_hub.py --apply`) and never by read-only audit runs.
   - Public production PHP routes must never read `docs/reports/latest.json` at request time; use durable phrasing (`"15,500+ formulas"`) for SEO metadata and static marketing copy.

### 4.3 Deferred to Phase 6 Step 1 ([`docs/OPS 2.0 (The Qualitative Rubric).md`](OPS%202.0%20%28The%20Qualitative%20Rubric%29.md)) — Calibrated Qualitative Prose Telemetry
Do **not** rush uncalibrated prose regex heuristics into housekeeping or `assess -q` (which would slow down the 3-second pre-commit gate across `1.32M` words and penalize pure mathematical formalism articles). Instead, implement and calibrate these three deterministic signals at the start of **Phase 6 (OPS 2.0)** against curated exemplar vs. weak physics articles:

1. **`ai_cliche_count` & `mechanical_transition_count`**:
   - Replace the dead `ai_cliches_found: 0` placeholder with calibrated corpus counts of LLM tropes (*"rich tapestry"*, *"unassailable"*, *"testament to"*) and mechanical paragraph-opening transitions (*"Furthermore,"*, *"Moreover,"*, *"Additionally,"*).
2. **`low_burstiness_articles`**:
   - Measure sentence-length standard deviation ($\sigma_{\text{len}}$) per article to flag flat, robotic AI cadence for editorial rewriting.
3. **`experimental_anchor_pct` (with Formalism Exemptions)**:
   - Track the percentage of empirical physics articles anchored to concrete physical units, orders of magnitude, or experimental apparatus (OPS 2.0 Dimension 2), with explicit domain exemptions for pure mathematical-methods and axiomatic formalism subtopics (e.g., *Symplectic Manifolds*, *Noether's Theorem*).

