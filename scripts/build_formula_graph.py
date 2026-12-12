#!/usr/bin/env python3
"""
Terra Physics Lab - Formula Lineage & Derivation Graph Builder
Extracts hierarchical parent-child relationships, subcomponents, boundary limits,
and mathematical lineage across all formulas in the 256 shards.
Outputs:
- app/config/formula_derivation_graph.json
- app/config/formula_derivation_graph.json.gz
"""

import os
import glob
import json
import gzip
from collections import Counter, defaultdict

META_DOMAINS = {"philosophy-of-physics"}

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT_DIR = os.path.join(ROOT_DIR, "app/config/content")
SHARDS_DIR = os.path.join(CONTENT_DIR, "formulas")
CATEGORIES_FILE = os.path.join(CONTENT_DIR, "categories.json")
OUTPUT_JSON = os.path.join(ROOT_DIR, "app/config/formula_derivation_graph.json")
OUTPUT_GZ = os.path.join(ROOT_DIR, "app/config/formula_derivation_graph.json.gz")


def load_canonical_domains():
    if not os.path.exists(CATEGORIES_FILE):
        raise FileNotFoundError(f"Missing categories file: {CATEGORIES_FILE}")
    with open(CATEGORIES_FILE, "r", encoding="utf-8") as f:
        raw = json.load(f)
    return {k: v.get("title", k) for k, v in raw.items()}


def _select_best_domain(domain_votes, cat_rank):
    """
    Selects the canonical primary physics domain from a Counter/dict of {domain: weight}.
    - Primary physics domains take precedence over cross-cutting meta-hubs (philosophy-of-physics).
    - Highest weighted citation count wins; exact ties break by foundational order in categories.json.
    """
    if not domain_votes:
        return None
    core_votes = {d: w for d, w in domain_votes.items() if d not in META_DOMAINS}
    pool = core_votes if core_votes else dict(domain_votes)
    return min(pool.items(), key=lambda kv: (-kv[1], cat_rank.get(kv[0], 999)))[0]


def build_ground_truth_domain_map(categories):
    """
    Scans the 12 canonical topic files in app/config/content/{domain}.json
    and maps every explicitly curated formula_id and subtopic to its authentic domain
    using Majority-Vote + Core-Domain Precedence (non-overview subtopics weighted 3x over -overview essays).
    """
    cat_order = list(categories.keys())
    cat_rank = {c: i for i, c in enumerate(cat_order)}
    formula_votes = defaultdict(Counter)
    subtopic_to_domain = {}

    for cat_id in cat_order:
        cat_path = os.path.join(CONTENT_DIR, f"{cat_id}.json")
        if not os.path.exists(cat_path):
            continue
        try:
            with open(cat_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            for subtopic_id, subtopic in data.items():
                subtopic_to_domain[subtopic_id] = cat_id
                if isinstance(subtopic, dict):
                    weight = 1 if subtopic_id.endswith("-overview") else 3
                    # Direct formula_ids
                    for fid in subtopic.get("formula_ids", []):
                        if isinstance(fid, str):
                            formula_votes[fid][cat_id] += weight
                    # Also inspect section formulas if present
                    for sec in subtopic.get("sections", []):
                        if isinstance(sec, dict):
                            for fid in sec.get("formulas", []):
                                if isinstance(fid, str):
                                    formula_votes[fid][cat_id] += weight
                                elif isinstance(fid, dict) and "id" in fid:
                                    formula_votes[fid["id"]][cat_id] += weight
        except Exception as e:
            print(f"[WARN] Error reading {cat_path}: {e}")

    formula_to_domain = {
        fid: _select_best_domain(votes, cat_rank)
        for fid, votes in formula_votes.items()
    }

    # Also map subtopics in legacy-orphans.json to their canonical parent domain
    legacy_path = os.path.join(CONTENT_DIR, "legacy-orphans.json")
    if os.path.exists(legacy_path):
        try:
            with open(legacy_path, "r", encoding="utf-8") as f:
                legacy_data = json.load(f)
            for _ in range(5):
                for subtopic_id, subtopic in legacy_data.items():
                    if subtopic_id in subtopic_to_domain or not isinstance(subtopic, dict):
                        continue
                    for parent_slug in subtopic.get("parents", []):
                        if parent_slug in categories:
                            subtopic_to_domain[subtopic_id] = parent_slug
                            break
                        elif parent_slug in subtopic_to_domain:
                            subtopic_to_domain[subtopic_id] = subtopic_to_domain[parent_slug]
                            break
            for subtopic_id, subtopic in legacy_data.items():
                if isinstance(subtopic, dict) and subtopic_id in subtopic_to_domain:
                    dom = subtopic_to_domain[subtopic_id]
                    for fid in subtopic.get("formula_ids", []):
                        if isinstance(fid, str) and fid not in formula_to_domain:
                            formula_to_domain[fid] = dom
        except Exception as e:
            print(f"[WARN] Error reading {legacy_path}: {e}")

    return formula_to_domain, subtopic_to_domain


def resolve_all_domains(formulas, formula_to_domain, subtopic_to_domain, categories=None):
    """
    Resolves domain for all formulas using:
    1. Direct ground-truth topic mapping (majority-vote + core-domain precedence).
    2. Multi-pass graph lineage inheritance (parents, subcomponents, prerequisites).
    3. Subtopic prefix resolution.
    4. Core-Subtree Refinement for philosophy-tagged equations deriving core physics subtrees.
    5. Controlled unmapped fallback (flagged explicitly).
    """
    resolved = dict(formula_to_domain)
    cat_rank = {cid: idx for idx, cid in enumerate((categories or {}).keys())}

    # 0. Direct subtopics list or category field on the formula record itself
    for fid, fval in formulas.items():
        if fid in resolved:
            continue
        for sub_id in fval.get("subtopics", []):
            if sub_id in subtopic_to_domain:
                resolved[fid] = subtopic_to_domain[sub_id]
                break
        if fid not in resolved:
            cat = fval.get("category", "")
            cat_slug = cat.lower().replace(" & ", "-").replace(" ", "-")
            if cat_slug in set(subtopic_to_domain.values()):
                resolved[fid] = cat_slug

    # 1. Multi-pass graph propagation
    changed = True
    passes = 0
    while changed and passes < 10:
        changed = False
        passes += 1
        for fid, fval in formulas.items():
            if fid in resolved:
                continue

            # Check parent_formula_id
            parent = fval.get("parent_formula_id")
            if parent and parent in resolved:
                resolved[fid] = resolved[parent]
                changed = True
                continue

            # Check subcomponents
            for sc in fval.get("subcomponents", []):
                sc_id = sc if isinstance(sc, str) else (sc.get("id") if isinstance(sc, dict) else None)
                if sc_id and sc_id in resolved:
                    resolved[fid] = resolved[sc_id]
                    changed = True
                    break
            if fid in resolved:
                continue

            # Check prerequisites
            for pr in fval.get("prerequisites", []):
                pr_id = pr if isinstance(pr, str) else (pr.get("id") if isinstance(pr, dict) else None)
                if pr_id and pr_id in resolved:
                    resolved[fid] = resolved[pr_id]
                    changed = True
                    break

    # 2. Subtopic prefix matching for newly ingested or derived identities
    prefix_matched = 0
    for fid in formulas.keys():
        if fid in resolved:
            continue
        for subtopic_id, dom in subtopic_to_domain.items():
            if fid == subtopic_id or fid.startswith(subtopic_id + "-"):
                resolved[fid] = dom
                prefix_matched += 1
                break

    # 3. Controlled fallback (explicitly marked 'unmapped', never dumped into a catch-all domain)
    orphan_count = 0
    for fid in formulas.keys():
        if fid not in resolved:
            orphan_count += 1
            resolved[fid] = "unmapped"

    if orphan_count > 0:
        print(f"[WARN] {orphan_count} orphan formulas could not be mapped and were marked as 'unmapped'.")

    # 4. Core-Subtree Domain Refinement for meta-domain ('philosophy-of-physics') nodes:
    #    Equations coined inside philosophy essays (e.g. Einstein Field Equations, First Friedmann,
    #    Classical Kinetic Energy, TDSE) that derive core-physics subtrees belong to their core domain.
    children_map = defaultdict(list)
    parents_map = defaultdict(list)
    for fid, f_data in formulas.items():
        p_id = f_data.get("parent_formula_id")
        if p_id and p_id in formulas and p_id != fid:
            children_map[p_id].append(fid)
            parents_map[fid].append(p_id)

    refined_count = 0
    for fid in list(resolved.keys()):
        if resolved[fid] not in META_DOMAINS:
            continue
        child_doms = [resolved.get(c) for c in children_map.get(fid, []) if resolved.get(c) and resolved.get(c) != "unmapped"]
        core_child_doms = [d for d in child_doms if d not in META_DOMAINS]
        meta_child_count = sum(1 for d in child_doms if d in META_DOMAINS)
        parent_doms = [resolved.get(p) for p in parents_map.get(fid, []) if resolved.get(p) and resolved.get(p) != "unmapped"]
        core_parent_doms = [d for d in parent_doms if d not in META_DOMAINS]

        candidates = None
        if len(core_child_doms) >= 2 and len(core_child_doms) > meta_child_count:
            candidates = core_child_doms
        elif len(core_child_doms) >= 1 and core_parent_doms and core_parent_doms[0] in core_child_doms:
            candidates = [core_parent_doms[0]]
        elif len(core_child_doms) == 1 and meta_child_count == 0 and core_parent_doms:
            candidates = core_child_doms + core_parent_doms

        if candidates:
            counts = Counter(candidates)
            best_dom = sorted(counts.keys(), key=lambda d: (-counts[d], cat_rank.get(d, 999), d))[0]
            resolved[fid] = best_dom
            refined_count += 1

    if refined_count > 0:
        print(f"[INFO] Core-subtree refinement re-homed {refined_count} philosophy-tagged physics equations to core domains.")

    return resolved


def main():
    print("=================================================================")
    print("Terra Physics Lab - Formula Lineage & Derivation Graph Builder")
    print("=================================================================")

    categories = load_canonical_domains()
    print(f"[INFO] Loaded {len(categories)} canonical physics domains from categories.json")

    formula_to_domain, subtopic_to_domain = build_ground_truth_domain_map(categories)
    print(f"[INFO] Ground truth: {len(formula_to_domain):,} formulas mapped directly from domain topic files.")

    shard_files = sorted(glob.glob(os.path.join(SHARDS_DIR, "*/shard_*.json")))
    print(f"[INFO] Scanning {len(shard_files)} shard files...")

    formulas = {}
    all_formula_ids = set()

    for sf in shard_files:
        try:
            with open(sf, "r", encoding="utf-8") as f:
                data = json.load(f)
                for fid, f_data in data.items():
                    if isinstance(f_data, dict):
                        f_data["id"] = fid
                        formulas[fid] = f_data
                        all_formula_ids.add(fid)
        except Exception as e:
            print(f"[WARN] Error reading {sf}: {e}")

    print(f"[INFO] Loaded {len(formulas):,} total formulas from shards.")

    resolved_domains = resolve_all_domains(formulas, formula_to_domain, subtopic_to_domain, categories)

    nodes = {}
    links = []
    seen_links = set()

    def add_link(source, target, link_type, label="", confidence=None):
        if not source or not target or source == target:
            return
        if source not in all_formula_ids or target not in all_formula_ids:
            return
        edge_key = f"{source}->{target}"
        if edge_key not in seen_links:
            seen_links.add(edge_key)
            edge_obj = {
                "source": source,
                "target": target,
                "type": link_type,
                "label": label
            }
            if confidence:
                edge_obj["confidence"] = confidence
            links.append(edge_obj)

    # Pass 1: Build all nodes & explicit Parent -> Child derivation links first
    # (so reciprocal subcomponents in earlier hex shards never shadow derivation_type & confidence)
    for fid, formula in formulas.items():
        title = formula.get("title", fid)
        eq = formula.get("equation", "")
        summary = formula.get("intuitive_summary", "")
        domain = resolved_domains.get(fid, "unmapped")
        cas_val = formula.get("cas_validation")
        cas_tier = cas_val.get("tier") if isinstance(cas_val, dict) else None
        if cas_tier is None and isinstance(cas_val, dict):
            st_legacy = cas_val.get("status")
            if st_legacy == "HOMOGENEOUS":
                cas_tier = "natural_unit_equation" if cas_val.get("framework") == "natural_units" else "strict_si_equation"
            elif st_legacy == "DIMENSIONAL_EXPRESSION":
                cas_tier = "dimensional_expression"
            elif st_legacy == "OPERATOR_OR_TENSOR":
                cas_tier = "operator_or_tensor"
        is_cas_verified = cas_tier in ("strict_si_equation", "natural_unit_equation")
        lineage_conf = formula.get("lineage_confidence", "heuristic")
        deriv_type = formula.get("derivation_type", "DERIVED_FROM")
        rec_type = formula.get("record_type", "equation")

        node_entry = {
            "id": fid,
            "title": title,
            "equation": eq,
            "summary": summary,
            "domain": domain,
            "domain_label": categories.get(domain, "Unmapped / General" if domain == "unmapped" else domain),
            "status": formula.get("status", "platinum"),
            "lineage_confidence": lineage_conf,
            "derivation_type": deriv_type,
            "record_type": rec_type,
            "cas_verified": is_cas_verified,
            "cas_tier": cas_tier,
        }
        raw_variants = formula.get("notation_variants")
        if isinstance(raw_variants, list) and raw_variants:
            v_list = [
                (v.get("latex", "") if isinstance(v, dict) else str(v)).strip()
                for v in raw_variants
            ]
            v_list = [v for v in v_list if v]
            if v_list:
                node_entry["notation_variants"] = v_list
        nodes[fid] = node_entry

        # 1. Explicit Parent Formula ID Link (Parent -> Child, with specific derivation_type label & provenance)
        parent_id = formula.get("parent_formula_id")
        if isinstance(parent_id, str) and parent_id in all_formula_ids:
            add_link(parent_id, fid, "derivation", deriv_type, lineage_conf)

    # Pass 2: Add reciprocal subcomponents, prerequisites, and related links without shadowing Pass 1
    for fid, formula in formulas.items():
        lineage_conf = formula.get("lineage_confidence", "heuristic")

        # 2. Subcomponents Link (Parent -> Child, reciprocal)
        subcomps = formula.get("subcomponents", [])
        if isinstance(subcomps, list):
            for sc in subcomps:
                if isinstance(sc, str) and sc in all_formula_ids:
                    add_link(fid, sc, "subcomponent", "Subcomponent")
                elif isinstance(sc, dict) and "id" in sc and sc["id"] in all_formula_ids:
                    add_link(fid, sc["id"], "subcomponent", sc.get("role", "Subcomponent"))

        # 3. Prerequisites / Parent Links (legacy fallback)
        prereqs = formula.get("prerequisites", [])
        if isinstance(prereqs, list):
            for pr in prereqs:
                if isinstance(pr, str) and pr in all_formula_ids:
                    add_link(pr, fid, "derivation", "Derives", lineage_conf)

        # 4. Related Formulas
        related = formula.get("related_formulas") or formula.get("related_formula_ids") or []
        if isinstance(related, list):
            for rf in related:
                if isinstance(rf, str) and rf in all_formula_ids:
                    add_link(fid, rf, "related", "Related")

    # Verify strict acyclicity across parent_formula_id derivation links before emitting graph
    visit_state = {}
    for start_id in all_formula_ids:
        if visit_state.get(start_id) == 2:
            continue
        trail = []
        trail_index = {}
        curr = start_id
        while curr and curr in formulas:
            st = visit_state.get(curr, 0)
            if st == 2:
                break
            if curr in trail_index:
                cycle = trail[trail_index[curr]:] + [curr]
                print(f"[FATAL] Circular derivation cycle detected in DAG: {' -> '.join(cycle)}")
                raise SystemExit(1)
            trail_index[curr] = len(trail)
            trail.append(curr)
            visit_state[curr] = 1
            parent_id = formulas[curr].get("parent_formula_id")
            if isinstance(parent_id, str) and parent_id in all_formula_ids:
                curr = parent_id
            else:
                curr = None
        for visited_node in trail:
            visit_state[visited_node] = 2

    # Build directed adjacency index for fast subgraph extraction (excluding symmetric 'related' links)
    upstream = {}   # node -> list of parents/prereqs
    downstream = {} # node -> list of children/applications

    for link in links:
        if link["type"] == "related":
            continue
        s = link["source"]
        t = link["target"]
        if t not in upstream:
            upstream[t] = []
        up_entry = {"id": s, "type": link["type"], "label": link["label"]}
        if "confidence" in link:
            up_entry["confidence"] = link["confidence"]
        upstream[t].append(up_entry)

        if s not in downstream:
            downstream[s] = []
        down_entry = {"id": t, "type": link["type"], "label": link["label"]}
        if "confidence" in link:
            down_entry["confidence"] = link["confidence"]
        downstream[s].append(down_entry)

    latest_shard_mtime = max((os.path.getmtime(sf) for sf in shard_files), default=os.path.getmtime(SHARDS_DIR))
    graph_payload = {
        "metadata": {
            "total_nodes": len(nodes),
            "total_links": len(links),
            "generated_at": int(latest_shard_mtime)
        },
        "domains": categories,
        "nodes": nodes,
        "links": links,
        "upstream": upstream,
        "downstream": downstream
    }

    # Save uncompressed and gzip compressed
    with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
        json.dump(graph_payload, f, indent=2, ensure_ascii=False)

    with gzip.open(OUTPUT_GZ, "wt", encoding="utf-8") as f:
        json.dump(graph_payload, f, ensure_ascii=False)

    json_size_mb = os.path.getsize(OUTPUT_JSON) / (1024 * 1024)
    gz_size_mb = os.path.getsize(OUTPUT_GZ) / (1024 * 1024)

    # Print domain breakdown
    print("\n--- Domain Distribution ---")
    domain_counts = Counter(node["domain"] for node in nodes.values())
    for dom, cnt in domain_counts.most_common():
        label = categories.get(dom, dom)
        pct = (cnt / len(nodes)) * 100
        print(f"  • {label:42s}: {cnt:5,d} ({pct:5.2f}%)")

    print(f"\n[OK] Graph generated successfully!")
    print(f"  • Total Nodes: {len(nodes):,}")
    print(f"  • Total Direct Links: {len(links):,}")
    print(f"  • Uncompressed: {OUTPUT_JSON} ({json_size_mb:.2f} MB)")
    print(f"  • Gzip Compressed: {OUTPUT_GZ} ({gz_size_mb:.2f} MB)")
    print("=================================================================")


if __name__ == "__main__":
    main()
