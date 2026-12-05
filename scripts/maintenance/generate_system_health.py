import json
import re
import os
import sys
sys.path.append(os.getcwd())
from datetime import datetime
from collections import defaultdict

from scripts.lib.ops_validator import (
    TECH_TERMS,
    is_node_subjective,
    score_subtopic,
)


class HealthDashboard:
    def __init__(self, content_dir="app/config/content"):
        self.content_dir = content_dir
        self.tech_terms = TECH_TERMS
        self.health_data = {
            "last_updated": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "global_stats": {
                "total_subtopics": 0,
                "total_words": 0,
                "total_formula_refs": 0,
                "total_links": 0,
                "average_word_count": 0,
                "average_density_score": 0,
            },
            "platinum_scorecard": {
                "flagged_platinum_count": 0,
                "flagged_platinum_percentage": 0,
                "organic_platinum_count": 0,
                "organic_platinum_percentage": 0,
                "full_platinum_count": 0,
                "low_depth_count": 0,
                "non_technical_count": 0,
            },
            "integrity_summary": {
                "broken_links": 0,
                "broken_formulas": 0,
                "orphans_count": 0,
                "low_incoming_links_count": 0,
            },
            "shard_health": {},
            "cluster_map": {},
        }
        self.all_subtopics = {}
        self.all_slugs = set()
        self.aliases = {}
        self.incoming_links = defaultdict(int)
        self.incoming_sources = defaultdict(set)
        self.subtopic_incoming_sources = defaultdict(set)
        self.slug_to_cat = {}
        self.link_matrix = defaultdict(lambda: defaultdict(int))

    def load_data(self):
        from orchestrator import PhysicsOrchestrator

        self.orch = PhysicsOrchestrator(content_dir=self.content_dir, read_only=True)
        self.all_subtopics = self.orch.data["subtopics"]
        self.formula_registry = self.orch.data["formula_registry"]
        self.topics = self.orch.data["topics"]
        self.all_slugs = set(self.all_subtopics.keys()).union(set(self.topics.keys()))

        aliases_path = os.path.join(self.content_dir, "formula_aliases.json")
        if os.path.exists(aliases_path):
            with open(aliases_path, "r", encoding="utf-8") as f:
                self.aliases = json.load(f)

        for cat_slug in self.topics:
            shard_name = f"{cat_slug}.json"
            if shard_name in self.orch.shards:
                for sub_slug in self.orch.shards[shard_name]:
                    self.slug_to_cat[sub_slug] = cat_slug
            self.slug_to_cat[cat_slug] = cat_slug

    def analyze(self):
        total_score = 0
        link_pattern = re.compile(r'href=[\\"]+/physics/(subtopic|topic)/([^\\"]+)[\\"]+')

        self.health_data["platinum_scorecard"].update(
            {
                "pseudo_platinum_count": 0,
                "lead_violations": 0,
                "artifact_violations": 0,
                "flag_violations": 0,
            }
        )

        for shard_name, shard_data in self.orch.shards.items():
            shard_stats = {"count": 0, "platinum": 0, "avg_words": 0, "avg_density": 0, "violations": 0}
            shard_words = 0
            shard_density = 0

            for slug, sub in shard_data.items():
                if not isinstance(sub, dict) or "content" not in sub:
                    continue

                content = sub["content"]
                source_cat = self.slug_to_cat.get(slug, shard_name.replace(".json", ""))
                s = score_subtopic(slug, sub, category=source_cat)

                if s["has_lead_violation"]:
                    self.health_data["platinum_scorecard"]["lead_violations"] += 1
                if s["has_artifact_violation"]:
                    self.health_data["platinum_scorecard"]["artifact_violations"] += 1

                if s["is_flagged"]:
                    self.health_data["platinum_scorecard"]["flagged_platinum_count"] += 1

                if s["has_flag_violation"]:
                    self.health_data["platinum_scorecard"]["flag_violations"] += 1
                    shard_stats["violations"] += 1

                if s["is_organic_platinum"]:
                    shard_stats["platinum"] += 1
                    self.health_data["platinum_scorecard"]["organic_platinum_count"] += 1
                elif s["is_pseudo_platinum"]:
                    self.health_data["platinum_scorecard"]["pseudo_platinum_count"] += 1

                if s.get("is_full_platinum"):
                    self.health_data["platinum_scorecard"]["full_platinum_count"] += 1

                shard_stats["count"] += 1
                shard_words += s["words"]
                shard_density += s["density_score"]

                if s["words"] < s["word_target"]:
                    self.health_data["platinum_scorecard"]["low_depth_count"] += 1
                if s["density_score"] < s["density_target"]:
                    self.health_data["platinum_scorecard"]["non_technical_count"] += 1

                matches = link_pattern.findall(content)
                for _, target in matches:
                    self.health_data["global_stats"]["total_links"] += 1
                    self.incoming_links[target] += 1
                    if target != slug:
                        self.incoming_sources[target].add(slug)
                        self.subtopic_incoming_sources[target].add(slug)

                    target_cat = self.slug_to_cat.get(target)
                    if target_cat:
                        self.link_matrix[source_cat][target_cat] += 1

                    if target not in self.all_slugs:
                        self.health_data["integrity_summary"]["broken_links"] += 1

                for f_id in sub.get("formula_ids", []):
                    self.health_data["global_stats"]["total_formula_refs"] += 1
                    resolved_id = self.aliases.get(f_id, f_id)
                    if f_id not in self.formula_registry and resolved_id not in self.formula_registry:
                        self.health_data["integrity_summary"]["broken_formulas"] += 1

                self.health_data["global_stats"]["total_subtopics"] += 1
                self.health_data["global_stats"]["total_words"] += s["words"]
                total_score += s["density_score"]

            if shard_stats["count"] > 0:
                shard_stats["avg_words"] = round(shard_words / shard_stats["count"], 1)
                shard_stats["avg_density"] = round(shard_density / shard_stats["count"], 1)
                self.health_data["shard_health"][shard_name] = shard_stats

        for cat_slug, topic in self.topics.items():
            t_content = topic.get("content", "")
            for _, target in link_pattern.findall(t_content):
                if target != cat_slug:
                    self.incoming_sources[target].add(cat_slug)

        count = self.health_data["global_stats"]["total_subtopics"]
        if count > 0:
            self.health_data["global_stats"]["average_word_count"] = round(
                self.health_data["global_stats"]["total_words"] / count, 1
            )
            self.health_data["global_stats"]["average_density_score"] = round(total_score / count, 1)
            flagged = self.health_data["platinum_scorecard"]["flagged_platinum_count"]
            organic = self.health_data["platinum_scorecard"]["organic_platinum_count"]
            self.health_data["platinum_scorecard"]["flagged_platinum_percentage"] = round((flagged / count) * 100, 2)
            self.health_data["platinum_scorecard"]["organic_platinum_percentage"] = round((organic / count) * 100, 2)

        self.health_data["integrity_summary"]["orphans_count"] = sum(
            1
            for s in self.all_subtopics
            if "content" in self.all_subtopics[s] and len(self.incoming_sources[s]) == 0
        )
        self.health_data["integrity_summary"]["low_incoming_links_count"] = sum(
            1
            for s in self.all_subtopics
            if "content" in self.all_subtopics[s] and len(self.subtopic_incoming_sources[s]) < 2
        )

        for cat in self.topics:
            matrix = self.link_matrix[cat]
            total_out = sum(matrix.values())
            internal = matrix.get(cat, 0)
            external = total_out - internal

            self.health_data["cluster_map"][cat] = {
                "title": self.topics[cat]["title"],
                "silo_factor": round(internal / total_out, 2) if total_out > 0 else 1.0,
                "bridge_ratio": round(external / total_out, 2) if total_out > 0 else 0.0,
                "top_partner": max({k: v for k, v in matrix.items() if k != cat}, key=matrix.get, default="None"),
            }

    def save(self):
        with open("system_health.json", "w", encoding="utf-8") as f:
            json.dump(self.health_data, f, indent=4)
        print("SUCCESS: System Health Dashboard updated with Cluster Map.")


if __name__ == "__main__":
    dashboard = HealthDashboard()
    dashboard.load_data()
    dashboard.analyze()
    dashboard.save()
