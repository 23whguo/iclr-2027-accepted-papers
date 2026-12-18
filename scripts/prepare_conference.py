"""Build the lightweight conference landing-page index from published data."""

import json
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"


def main():
    papers = json.loads((DATA / "accepted-papers.json").read_text(encoding="utf-8"))["papers"]
    taxonomy = json.loads((DATA / "task-taxonomy.json").read_text(encoding="utf-8"))
    task_definitions = {task["slug"]: task for task in taxonomy}
    task_papers = defaultdict(set)
    area_papers = defaultdict(set)
    area_only = Counter()
    decisions = Counter()
    for paper in papers:
        decisions[paper["decision"]] += 1
        if not paper["tasks"]:
            area_only[paper["research_area"]] += 1
        for task in paper["tasks"]:
            assert task["slug"] in task_definitions, task["slug"]
            task_papers[task["slug"]].add(paper["id"])
            area = task_definitions[task["slug"]]["area"] or "Unassigned"
            area_papers[area].add(paper["id"])

    groups = []
    for area in ("General", "Vision", "Video", "Language", "Audio", "Other", "Unassigned"):
        tasks = []
        for slug, ids in task_papers.items():
            definition = task_definitions[slug]
            if (definition["area"] or "Unassigned") == area:
                tasks.append({**definition, "paper_count": len(ids)})
        groups.append({"name": area, "paper_count": len(area_papers[area]), "tasks": sorted(tasks, key=lambda task: task["name"].casefold())})

    result = {
        "name": "ICLR 2027",
        "paper_count": len(papers),
        "task_count": len(task_papers),
        "decisions": decisions,
        "area_only_count": sum(area_only.values()),
        "area_only_by_area": area_only,
        "review_required_count": sum(p["classification_status"] == "review_required" for p in papers),
        "snapshot_date": "2026-12-18",
        "areas": groups,
    }
    output = DATA / "conference.json"
    output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(json.dumps({"papers": len(papers), "tasks": len(task_papers), "manifest_bytes": output.stat().st_size, "area_only": result["area_only_count"]}))


if __name__ == "__main__":
    main()
