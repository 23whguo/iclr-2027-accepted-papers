"""Create the compact, browser-ready data file from the working paper index."""

import json
import re
from collections import Counter
from pathlib import Path


HERE = Path(__file__).resolve().parents[1]
SOURCE = HERE.parent / "data" / "conferences" / "iclr-2027" / "accepted_papers.json"
DESTINATION = HERE / "public" / "data" / "accepted-papers.json"
AREAS = {"General", "Vision", "Video", "Audio", "Language", "Other"}


def broad_area(primary_area):
    value = (primary_area or "").casefold()
    if any(word in value for word in ("vision", "image", "computer vision", "visual")):
        return "Vision"
    if "video" in value:
        return "Video"
    if any(word in value for word in ("audio", "speech", "music", "voice")):
        return "Audio"
    if any(word in value for word in ("language", "nlp", "linguistic", "translation")):
        return "Language"
    if any(word in value for word in ("biology", "bio", "medical", "health", "neuroscience")):
        return "Other"
    return "General"


def main():
    source = json.loads(SOURCE.read_text(encoding="utf-8"))
    records = []
    area_counts = Counter()
    task_counts = Counter()
    classified = 0
    review_required = 0

    for paper in source["papers"]:
        tasks = []
        for task in paper.get("matched_tasks") or []:
            slug = task.get("slug")
            name = task.get("name")
            if slug and name and slug not in {item["slug"] for item in tasks}:
                tasks.append({"slug": slug, "name": name})
                task_counts[name] += 1

        area = paper.get("research_area")
        if area not in AREAS:
            area = next((a for a in paper.get("matched_areas") or [] if a in AREAS), None)
        if area not in AREAS:
            area = next((t.get("area") for t in paper.get("matched_tasks") or [] if t.get("area") in AREAS), None)
        if area not in AREAS:
            area = broad_area(paper.get("primary_area"))
        area_counts[area] += 1

        method = paper.get("classification_method") or ""
        status = paper.get("classification_status") or "unclassified"
        if method == "pwc_task_keyword_matcher":
            classification_label = "PWC keyword match"
        elif method == "codex_direct_semantic_review":
            classification_label = "Codex review"
        elif method.startswith("deepseek"):
            classification_label = "AI suggested · review"
        elif tasks:
            classification_label = "PWC taxonomy tag"
        else:
            classification_label = "Area only"

        if tasks:
            classified += 1
        if status == "review_required":
            review_required += 1

        authors = paper.get("authors") or []
        if isinstance(authors, str):
            authors = [author.strip() for author in authors.split(";") if author.strip()]
        else:
            authors = [str(author) for author in authors if author]

        abstract = re.sub(r"\s+", " ", paper.get("abstract") or "").strip()
        keywords = paper.get("keywords") or []
        if isinstance(keywords, str):
            keywords = [word.strip() for word in keywords.split(";") if word.strip()]

        records.append(
            {
                "id": paper["openreview_id"],
                "number": paper.get("submission_number"),
                "title": paper.get("title") or "Untitled paper",
                "authors": authors,
                "abstract": abstract,
                "pdf_url": paper.get("pdf_url") or "",
                "forum_url": paper.get("forum_url") or "https://openreview.net/forum?id=" + paper["openreview_id"],
                "decision_url": paper.get("decision_url") or "",
                "decision": paper.get("decision") or "Accept",
                "decision_modified_at": paper.get("decision_modified_at") or "",
                "keywords": keywords,
                "openreview_area": paper.get("primary_area") or "",
                "research_area": area,
                "research_topic": paper.get("research_topic") or "",
                "tasks": tasks,
                "classification_status": status,
                "classification_label": classification_label,
                "classification_confidence": paper.get("classification_confidence"),
            }
        )

    DESTINATION.parent.mkdir(parents=True, exist_ok=True)
    temporary = DESTINATION.with_suffix(".json.tmp")
    temporary.write_text(json.dumps({"papers": records}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    temporary.replace(DESTINATION)
    print(
        json.dumps(
            {
                "source_papers": len(source["papers"]),
                "exported_papers": len(records),
                "with_task_tags": classified,
                "review_required": review_required,
                "area_counts": area_counts,
                "task_count": len(task_counts),
                "dataset_bytes": DESTINATION.stat().st_size,
                "output": str(DESTINATION),
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
