# ICLR 2027 Accepted Papers

A static research browser for the public ICLR 2027 accepted-paper list, with a conference overview following the Papers with Code conference navigation pattern.

The homepage shows conference information, accepted-paper entry points, and task cards grouped by their PWC catalog research area. Each task links to a searchable paper list with abstracts, PDF/OpenReview links, and saved papers. The page shows 294 tasks represented in this collection from the 325-task source taxonomy. Cross-domain tasks whose catalog area is unspecified are displayed separately.

Live site at https://23whguo.github.io/iclr-2027-accepted-papers/.

![Conference overview with research-area sections and task cards](docs/conference-preview.png)

## Run locally

```sh
npm ci
npm run dev
```

Build the static site with `npm run build`. GitHub Actions deploys `dist/` to GitHub Pages on each push to `main`.

Routes use URL fragments, such as `#/papers?task=deepfake-detection`, so direct links and browser navigation work on GitHub Pages. The homepage loads a small conference summary. Full paper data is fetched when opening a paper list.

Run `python scripts/prepare_conference.py` after updating `public/data/accepted-papers.json` or `public/data/task-taxonomy.json`. This regenerates task counts and deduplicated area counts. A paper can appear in multiple tasks and areas. Broad paper research areas are independent from the catalog area assigned to a task.

The browsing categories reflect the available decision records. Oral, spotlight, and award categories require corresponding source records before they can be displayed.

## Data and attribution

The paper records come from ICLR 2027 public decision and submission records on [OpenReview](https://openreview.net/group?id=ICLR.cc/2027/Conference). The public snapshot marks each row CC BY 4.0. Attribute each paper and its authors through the linked OpenReview forum. The site links each record to its forum and PDF.

Task labels use the Papers with Code task taxonomy. The index combines keyword-matched labels and preliminary semantic classifications. Classification labels are shown with their source where available. Some papers only have a broad research area because the current task list has no suitable category. These labels are an independent discovery aid and should be checked against the paper and official record.

## Citation

When reusing paper metadata, cite the corresponding OpenReview forum page. The export was prepared from the public dataset snapshot dated 2026-12-18.
