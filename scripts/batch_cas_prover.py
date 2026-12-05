#!/usr/bin/env python3
"""
🔬 Terra Physics Lab - Database-Wide SymPy CAS Prover & Invariance Harness
Executes multi-core batch dimensional and algebraic invariance audits across
all 14,613 formulas in the 256 Git shards.
"""

import sys
import os
import json
import re
import time
import signal
import hashlib
import argparse
import warnings
from typing import Dict, Any, List, Optional, Tuple
from multiprocessing import Pool, cpu_count

# Suppress internal SymPy unit dimension deprecation warnings
warnings.filterwarnings("ignore", message=".*Using non-Expr arguments in Pow is deprecated.*")

# Ensure project root is in sys.path
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application
from sympy.physics.units.systems.si import dimsys_SI
from sympy.physics.units import length, mass, time as sympy_time, current, temperature

from lib.cas.cas_engine import (
    TimeoutException,
    STANDARD_PHYSICS_DIMENSIONS,
    RESERVED_MATH_TOKENS,
    latex_to_sympy_str,
    _extract_dim_powers,
    _format_dim_latex,
    _identify_physical_quantity,
    clean_equation_for_cas,
    infer_symbol_dimension,
    build_entry_dimensions,
    _evaluate_natural_units,
    evaluate_formula_invariance
)
from lib.cas.unit_parser import (
    parse_unit_string,
    get_dimension_signature,
    parse_unit_string_natural,
    get_natural_dimension_power,
    DIM_NATURAL_ENERGY
)


SHARDS_BASE_DIR = os.path.join(PROJECT_ROOT, "app", "config", "content", "formulas")
DEFAULT_REPORT_PATH = os.path.join(PROJECT_ROOT, "app", "config", "cas_validation_report.json")


def _formula_timeout_handler(signum, frame):
    raise TimeoutException("Per-formula CAS evaluation timeout")


def _worker_wrapper(item: Tuple[str, Dict[str, Any], str, float]) -> Tuple[Dict[str, Any], str]:
    warnings.filterwarnings("ignore")
    formula_id, entry, shard_path, timeout_sec = item
    use_alarm = hasattr(signal, "SIGALRM") and hasattr(signal, "setitimer") and timeout_sec > 0
    if use_alarm:
        signal.signal(signal.SIGALRM, _formula_timeout_handler)
        signal.setitimer(signal.ITIMER_REAL, timeout_sec)
    try:
        res = evaluate_formula_invariance(formula_id, entry)
    except TimeoutException:
        res = {
            "id": formula_id,
            "title": entry.get("title", ""),
            "raw_equation": entry.get("equation", ""),
            "status": "TIMEOUT",
            "is_homogeneous": False,
            "error": f"Exceeded {timeout_sec:.1f}s per-formula CAS timeout",
        }
    finally:
        if use_alarm:
            signal.setitimer(signal.ITIMER_REAL, 0)
    return res, shard_path


def load_shard_formulas(
    shard_hex: Optional[str] = None,
    limit: Optional[int] = None,
    only_unverified: bool = False,
) -> List[Tuple[str, Dict[str, Any], str]]:
    """
    Loads formula items from one or all 256 Git shards with their shard paths.
    """
    items = []
    shards_to_load = []

    if shard_hex:
        shards_to_load = [f"shard_{shard_hex.lower()}.json"]
    else:
        for i in range(256):
            h = f"{i:02x}"
            shards_to_load.append(f"shard_{h}.json")

    for shard_file in shards_to_load:
        shard_hex_code = shard_file.replace("shard_", "").replace(".json", "")
        shard_path = os.path.join(SHARDS_BASE_DIR, shard_hex_code, shard_file)
        if not os.path.exists(shard_path):
            continue

        try:
            with open(shard_path, "r", encoding="utf-8") as f:
                data = json.load(f)
                for fid, entry in data.items():
                    if only_unverified:
                        cv = entry.get("cas_validation")
                        if isinstance(cv, dict) and cv.get("is_homogeneous") is True:
                            continue
                    items.append((fid, entry, shard_path))
                    if limit and len(items) >= limit:
                        return items
        except Exception as e:
            print(f"⚠️ Error reading {shard_path}: {e}", file=sys.stderr)

    return items


def run_batch_prover(
    shard_hex: Optional[str] = None,
    limit: Optional[int] = None,
    target_id: Optional[str] = None,
    num_workers: Optional[int] = None,
    report_path: Optional[str] = None,
    tag: bool = False,
    verbose: bool = False,
    only_unverified: bool = False,
    per_formula_timeout: float = 1.5,
) -> Dict[str, Any]:
    """
    Executes the batch CAS invariance audit across formula shards, optionally tagging verified formulas.
    """
    start_time = time.time()

    if target_id:
        # O(1) direct shard lookup via md5(target_id)[:2], with linear fallback only if misplaced
        items = []
        found = False
        direct_hex = hashlib.md5(target_id.encode("utf-8")).hexdigest()[:2]
        candidate_hexes = [direct_hex] + [f"{i:02x}" for i in range(256) if f"{i:02x}" != direct_hex]
        for h in candidate_hexes:
            p = os.path.join(SHARDS_BASE_DIR, h, f"shard_{h}.json")
            if os.path.exists(p):
                with open(p, "r", encoding="utf-8") as f:
                    d = json.load(f)
                    if target_id in d:
                        items = [(target_id, d[target_id], p)]
                        found = True
                        break
        if not found:
            print(f"❌ Formula ID '{target_id}' not found in any shard.", file=sys.stderr)
            return {"error": "Target ID not found"}
    else:
        items = load_shard_formulas(shard_hex=shard_hex, limit=limit, only_unverified=only_unverified)

    total_formulas = len(items)
    if total_formulas == 0:
        print("No formulas found matching criteria.", file=sys.stderr)
        return {}

    work_items = [(fid, entry, sp, per_formula_timeout) for fid, entry, sp in items]
    workers = num_workers or max(1, cpu_count() - 1)
    if total_formulas <= 5 or workers == 1:
        raw_results = [_worker_wrapper(item) for item in work_items]
    else:
        raw_results = []
        chunksize = max(1, min(32, total_formulas // (workers * 4) or 1))
        show_progress = total_formulas > 200
        with Pool(processes=workers) as pool:
            for idx, res_tuple in enumerate(pool.imap_unordered(_worker_wrapper, work_items, chunksize=chunksize), 1):
                raw_results.append(res_tuple)
                if show_progress and (idx % 1000 == 0 or idx == total_formulas):
                    elapsed_so_far = time.time() - start_time
                    print(
                        f"  [CAS Sweep] {idx:,} / {total_formulas:,} ({idx/total_formulas*100:.1f}%) — {elapsed_so_far:.1f}s",
                        file=sys.stderr,
                        flush=True,
                    )

    results = [r[0] for r in raw_results]

    elapsed_time = time.time() - start_time
    avg_latency_ms = (elapsed_time / total_formulas) * 1000 if total_formulas > 0 else 0

    # Aggregate Statistics
    status_counts: Dict[str, int] = {}
    tier_counts: Dict[str, int] = {}
    quantity_counts: Dict[str, int] = {}
    homogeneous_count = 0

    for r in results:
        st = r.get("status", "UNKNOWN")
        status_counts[st] = status_counts.get(st, 0) + 1
        tier = r.get("tier")
        if tier:
            tier_counts[tier] = tier_counts.get(tier, 0) + 1
        if r.get("is_homogeneous") is True:
            homogeneous_count += 1
        qty = r.get("quantity")
        if qty:
            quantity_counts[qty] = quantity_counts.get(qty, 0) + 1

    homogeneous_rate = (homogeneous_count / total_formulas * 100) if total_formulas > 0 else 0.0

    # Apply tagging (and stale-tag revocation!) to shards if requested
    tagged_count = 0
    revoked_count = 0
    if tag:
        shards_to_update: Dict[str, Dict[str, Optional[Dict[str, Any]]]] = {}
        now_ts = int(time.time())
        for r, shard_path in raw_results:
            if not shard_path:
                continue
            fid = r.get("id")
            if not fid:
                continue
            st = r.get("status", "UNKNOWN")
            tier = r.get("tier")
            if r.get("is_homogeneous") is True or st == "OPERATOR_OR_TENSOR":
                shards_to_update.setdefault(shard_path, {})[fid] = {
                    "status": st,
                    "tier": tier or ("operator_or_tensor" if st == "OPERATOR_OR_TENSOR" else "dimensional_expression"),
                    "framework": r.get("framework"),
                    "is_homogeneous": r.get("is_homogeneous"),
                    "quantity": r.get("quantity"),
                    "dimension_latex": r.get("dimension_latex"),
                    "verified_at": now_ts,
                }
                tagged_count += 1
            else:
                # Explicitly revoke any stale cas_validation block on failed/unverified formulas
                shards_to_update.setdefault(shard_path, {})[fid] = None

        modified_shard_paths: List[str] = []
        for s_path, updates in shards_to_update.items():
            try:
                with open(s_path, "r", encoding="utf-8") as f:
                    s_data = json.load(f)
                changed = False
                for fid, meta in updates.items():
                    if fid not in s_data:
                        continue
                    old_cas = s_data[fid].get("cas_validation")
                    if meta is None:
                        if "cas_validation" in s_data[fid]:
                            s_data[fid].pop("cas_validation", None)
                            revoked_count += 1
                            changed = True
                        continue
                    if (
                        isinstance(old_cas, dict)
                        and old_cas.get("is_homogeneous") == meta["is_homogeneous"]
                        and old_cas.get("status") == meta["status"]
                        and old_cas.get("tier") == meta["tier"]
                        and old_cas.get("framework") == meta["framework"]
                        and old_cas.get("quantity") == meta["quantity"]
                        and old_cas.get("dimension_latex") == meta["dimension_latex"]
                    ):
                        continue
                    s_data[fid]["cas_validation"] = meta
                    changed = True
                if changed:
                    tmp_s_path = s_path + ".tmp"
                    with open(tmp_s_path, "w", encoding="utf-8") as f:
                        json.dump(s_data, f, indent=2, ensure_ascii=False)
                        f.write("\n")
                    os.replace(tmp_s_path, s_path)
                    modified_shard_paths.append(s_path)
            except Exception as e:
                print(f"⚠️ Failed to tag shard {s_path}: {e}", file=sys.stderr)

        if modified_shard_paths:
            hash_reg_path = os.path.join(PROJECT_ROOT, "app", "config", "formulas_hash_registry.json")
            if os.path.exists(hash_reg_path):
                try:
                    with open(hash_reg_path, "r", encoding="utf-8") as f:
                        hash_reg = json.load(f)
                    for mod_path in modified_shard_paths:
                        rel_key = os.path.relpath(mod_path, PROJECT_ROOT)
                        with open(mod_path, "rb") as fb:
                            hash_reg[rel_key] = hashlib.sha256(fb.read()).hexdigest()
                    tmp_reg = hash_reg_path + ".tmp"
                    with open(tmp_reg, "w", encoding="utf-8") as f:
                        json.dump(hash_reg, f, indent=4)
                        f.write("\n")
                    os.replace(tmp_reg, hash_reg_path)
                except Exception as e:
                    print(f"⚠️ Failed to update formulas_hash_registry.json: {e}", file=sys.stderr)

    summary = {
        "metadata": {
            "timestamp": int(time.time()),
            "total_audited": total_formulas,
            "workers": workers,
            "elapsed_seconds": round(elapsed_time, 2),
            "avg_latency_ms": round(avg_latency_ms, 2),
            "homogeneous_count": homogeneous_count,
            "homogeneous_rate_pct": round(homogeneous_rate, 2),
            "strict_si_equation_count": tier_counts.get("strict_si_equation", 0),
            "natural_unit_equation_count": tier_counts.get("natural_unit_equation", 0),
            "dimensional_expression_count": tier_counts.get("dimensional_expression", 0),
            "operator_or_tensor_count": tier_counts.get("operator_or_tensor", 0),
            "tagged_count": tagged_count,
            "revoked_count": revoked_count,
        },
        "status_distribution": status_counts,
        "tier_distribution": tier_counts,
        "top_physical_quantities": dict(sorted(quantity_counts.items(), key=lambda x: x[1], reverse=True)[:10]),
        "results": results if total_formulas <= 100 else results[:100]
    }

    # Save validation report only when explicitly requested via --report or during --tag
    if report_path or (tag and not target_id and not shard_hex and not limit):
        out_path = report_path or DEFAULT_REPORT_PATH
        try:
            os.makedirs(os.path.dirname(out_path), exist_ok=True)
            tmp_out_path = out_path + ".tmp"
            with open(tmp_out_path, "w", encoding="utf-8") as f:
                json.dump(summary, f, indent=2, ensure_ascii=False)
            os.replace(tmp_out_path, out_path)
            summary["report_file"] = out_path
        except Exception as e:
            if report_path:
                print(f"⚠️ Failed to write report to {out_path}: {e}", file=sys.stderr)

    return summary


def print_summary_scorecard(summary: Dict[str, Any]):
    """
    Prints a publication-grade CLI scorecard.
    """
    meta = summary.get("metadata", {})
    total = meta.get("total_audited", 0)
    homo = meta.get("homogeneous_count", 0)
    rate = meta.get("homogeneous_rate_pct", 0.0)
    elapsed = meta.get("elapsed_seconds", 0.0)
    lat = meta.get("avg_latency_ms", 0.0)

    print("\n" + "=" * 70)
    print("🔬 TERRA PHYSICS LAB - SYMPY CAS PROVER SCORECARD")
    print("=" * 70)
    print(f" Total Formulas Audited  : {total:,}")
    print(f" Homogeneous Certified   : {homo:,} ({rate:.1f}%)")
    tagged = meta.get("tagged_count", 0)
    if tagged > 0:
        print(f" Tagged into Git Shards  : {tagged:,}")
    print(f" Multi-core Throughput   : {elapsed:.2f}s total ({lat:.1f}ms / formula)")
    print("-" * 70)
    print(" Status Breakdown:")
    for st, count in summary.get("status_distribution", {}).items():
        pct = (count / total * 100) if total > 0 else 0
        print(f"   • {st:22s}: {count:5d} ({pct:5.1f}%)")
    print("-" * 70)
    print(" Top Identified Physical Invariants:")
    for q, count in summary.get("top_physical_quantities", {}).items():
        print(f"   • {q:32s}: {count:4d}")
    print("=" * 70)
    if "report_file" in summary:
        print(f"📄 Validation report written to: {summary['report_file']}\n")


def main():
    parser = argparse.ArgumentParser(description="Terra Physics Lab - Database-Wide SymPy CAS Prover CLI")
    parser.add_argument("--all", action="store_true", help="Audit all 256 shards across the encyclopedia")
    parser.add_argument("--derivations", action="store_true", help="Audit all 102 multi-step derivation proofs sitewide")
    parser.add_argument("--tag", action="store_true", help="Tag verified formulas directly into shard files with cas_validation metadata")
    parser.add_argument("--shard", type=str, help="Specific formula shard hex (e.g. 00, 4f, ff)")
    parser.add_argument("--limit", type=int, help="Limit number of formulas to process")
    parser.add_argument("--target-id", type=str, help="Audit a single specific formula by ID")
    parser.add_argument("--workers", type=int, help="Number of worker processes")
    parser.add_argument("--report", type=str, help="Output JSON report file path")
    parser.add_argument("--only-unverified", action="store_true", help="Skip formulas already tagged as homogeneous")
    parser.add_argument("--timeout", type=float, default=1.5, help="Per-formula SymPy timeout in seconds (default: 1.5)")
    parser.add_argument("--summary", action="store_true", help="Print scorecard summary")
    parser.add_argument("--verbose", action="store_true", help="Print detailed formula outputs")

    args = parser.parse_args()

    if args.derivations:
        from lib.cas.derivation_prover import run_derivation_audit, print_derivation_scorecard
        d_summary = run_derivation_audit(report_path=args.report)
        print_derivation_scorecard(d_summary)
        return

    summary = run_batch_prover(
        shard_hex=args.shard,
        limit=args.limit,
        target_id=args.target_id,
        num_workers=args.workers,
        report_path=args.report,
        tag=args.tag,
        verbose=args.verbose,
        only_unverified=args.only_unverified,
        per_formula_timeout=args.timeout,
    )

    if "error" in summary:
        sys.exit(1)

    if args.summary or not args.target_id:
        print_summary_scorecard(summary)
    elif args.target_id and "results" in summary and summary["results"]:
        print(json.dumps(summary["results"][0], indent=2))


if __name__ == "__main__":
    main()
