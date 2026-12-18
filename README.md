# ICLR 2027 Accepted Papers

A static research browser for the public ICLR 2027 accepted-paper list. It offers title/abstract search, research-area and PWC-task filters, saved papers, abstracts, and direct OpenReview/PDF links.

## Run locally

```sh
npm ci
npm run dev
```

Build the static site with `npm run build`. GitHub Actions deploys `dist/` to GitHub Pages on each push to `main`.

## Data and attribution

The paper records come from ICLR 2027 public decision and submission records on [OpenReview](https://openreview.net/group?id=ICLR.cc/2027/Conference). The public snapshot marks each row CC BY 4.0. Attribute each paper and its authors through the linked OpenReview forum. The site links each record to its forum and PDF.

Task labels use the Papers with Code task taxonomy. The index combines keyword-matched labels and preliminary semantic classifications. Classification labels are shown with their source where available. Some papers only have a broad research area because the current task list has no suitable category. These labels are an independent discovery aid and should be checked against the paper and official record.

## Citation

When reusing paper metadata, cite the corresponding OpenReview forum page. The export was prepared from the public dataset snapshot dated 2026-12-18.
