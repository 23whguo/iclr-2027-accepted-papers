import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDownWideNarrow,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpenText,
  Check,
  ChevronDown,
  ExternalLink,
  FileText,
  Filter,
  Github,
  Menu,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import "./style.css";
import "./conference.css";
import { ConferenceOverview } from "./ConferenceOverview";

const PAGE_SIZE = 24;
const AREAS = ["General", "Vision", "Language", "Video", "Audio", "Other"];
const AREA_COLORS = {
  General: "#587c6d",
  Vision: "#52759a",
  Language: "#a16d43",
  Video: "#8b6fa8",
  Audio: "#b66e71",
  Other: "#728078",
};

function App() {
  const [route, setRoute] = useState(readRoute);
  const isConference = route.path !== "/papers";
  const [conference, setConference] = useState(null);
  const [conferenceError, setConferenceError] = useState(false);
  const [conferenceLoading, setConferenceLoading] = useState(true);
  const [conferenceAttempt, setConferenceAttempt] = useState(0);
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paperError, setPaperError] = useState(false);
  const [paperAttempt, setPaperAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [activeArea, setActiveArea] = useState("All areas");
  const [activeTask, setActiveTask] = useState("All tasks");
  const [activeStatus, setActiveStatus] = useState("All papers");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [saved, setSaved] = useState(loadSaved);
  const [savedOnly, setSavedOnly] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  useEffect(() => {
    const update = () => { setRoute(readRoute()); setSelected(null); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  useEffect(() => {
    setConferenceLoading(true);
    setConferenceError(false);
    fetch(`${import.meta.env.BASE_URL}data/conference.json`)
      .then((response) => {
        if (!response.ok) throw new Error("Conference data unavailable");
        return response.json();
      })
      .then(setConference)
      .catch(() => setConferenceError(true))
      .finally(() => setConferenceLoading(false));
  }, [conferenceAttempt]);

  const taskDefinitions = useMemo(() => new Map((conference?.areas || []).flatMap((area) => area.tasks.map((task) => [task.slug, { ...task, catalogArea: area.name }]))), [conference]);

  useEffect(() => {
    const task = route.params.get("task");
    setActiveTask(taskDefinitions.get(task)?.name || "All tasks");
    setActiveArea("All areas");
    setActiveStatus(route.params.get("status") || "All papers");
    setSavedOnly(route.params.get("saved") === "true");
    setQuery(route.params.get("q") || "");
    setPage(1);
    setMobileFilters(false);
  }, [route, taskDefinitions]);

  useEffect(() => {
    if (isConference || papers.length) return;
    setLoading(true);
    setPaperError(false);
    fetch(`${import.meta.env.BASE_URL}data/accepted-papers.json`)
      .then((response) => {
        if (!response.ok) throw new Error(`Dataset request failed (${response.status})`);
        return response.json();
      })
      .then((data) => setPapers((data.papers || []).map((paper) => ({
        ...paper,
        search_text: [paper.title, ...(paper.authors || []), paper.abstract, paper.research_topic, paper.openreview_area, ...(paper.tasks || []).map((task) => task.name), ...(paper.keywords || [])].join(" ").toLowerCase(),
      }))))
      .catch(() => setPaperError(true))
      .finally(() => setLoading(false));
  }, [isConference, paperAttempt, papers.length]);

  const areasCount = useMemo(() => {
    const counts = Object.fromEntries(AREAS.map((area) => [area, 0]));
    papers.forEach((paper) => {
      if (counts[paper.research_area] !== undefined) counts[paper.research_area] += 1;
    });
    return counts;
  }, [papers]);

  const taskOptions = useMemo(() => {
    const counts = new Map();
    papers.forEach((paper) => {
      paper.tasks.forEach((task) => {
        counts.set(task.name, (counts.get(task.name) || 0) + 1);
      });
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [papers]);

  const filtered = useMemo(() => {
    let result = papers;
    if (deferredQuery) {
      result = result.filter((paper) =>
        paper.search_text.includes(deferredQuery),
      );
    }
    if (activeArea !== "All areas") result = result.filter((paper) => paper.research_area === activeArea);
    if (activeTask !== "All tasks") result = result.filter((paper) => paper.tasks.some((task) => task.name === activeTask));
    const routeTask = route.params.get("task");
    if (routeTask) result = result.filter((paper) => paper.tasks.some((task) => task.slug === routeTask));
    if (activeStatus === "Task classified") result = result.filter((paper) => paper.tasks.length > 0);
    if (activeStatus === "Area only") result = result.filter((paper) => paper.tasks.length === 0);
    if (activeStatus === "Needs review") result = result.filter((paper) => paper.classification_status === "review_required");
    const decision = route.params.get("decision");
    if (decision) result = result.filter((paper) => paper.decision === decision);
    const catalogArea = route.params.get("catalogArea");
    if (catalogArea) result = result.filter((paper) => paper.tasks.some((task) => taskDefinitions.get(task.slug)?.catalogArea === catalogArea));
    if (savedOnly) result = result.filter((paper) => saved.has(paper.id));
    if (sort === "submission") result = [...result].sort((a, b) => (a.number || 0) - (b.number || 0));
    if (sort === "title") result = [...result].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "tasks") result = [...result].sort((a, b) => b.tasks.length - a.tasks.length || a.title.localeCompare(b.title));
    return result;
  }, [papers, deferredQuery, activeArea, activeTask, activeStatus, savedOnly, saved, sort, route, taskDefinitions]);

  useEffect(() => setPage(1), [deferredQuery, activeArea, activeTask, activeStatus, savedOnly, sort]);
  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (event) => event.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [selected]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const start = filtered.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, filtered.length);

  function toggleSaved(id, event) {
    event?.stopPropagation();
    const next = new Set(saved);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSaved(next);
    try { localStorage.setItem("iclr27-saved", JSON.stringify([...next])); } catch { /* Saving remains available for this session. */ }
  }

  function resetFilters() {
    setQuery("");
    setActiveArea("All areas");
    setActiveTask("All tasks");
    setActiveStatus("All papers");
    setSavedOnly(false);
    if (window.location.hash !== "#/papers") window.location.hash = "/papers";
  }

  function updateListingFilter(key, value) {
    const params = new URLSearchParams(route.params);
    if (value) params.set(key, value);
    else params.delete(key);
    window.location.hash = `/papers${params.size ? `?${params.toString()}` : ""}`;
  }

  const taskTitle = taskDefinitions.get(route.params.get("task"))?.name;
  const listingTitle = taskTitle || (route.params.get("catalogArea") ? `${route.params.get("catalogArea")} task papers` : route.params.get("decision") === "Conditional Accept" ? "Conditional accept" : route.params.get("decision") === "Accept" ? "Accepted papers" : route.params.get("status") || "All papers");

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#/" aria-label="ICLR 2027 conference home">
          <span className="brand-mark">p.</span>
          <span className="brand-name">ICLR <span>paper index</span></span>
        </a>
        <nav className="top-links" aria-label="Main navigation">
          <a className={`top-link ${isConference ? "active" : ""}`} href="#/">Conference</a>
          <a className={`top-link ${!isConference ? "active" : ""}`} href="#/papers">All papers</a>
          <a className="top-link" href="#/papers?saved=true">Saved papers</a>
        </nav>
        <a className="conference-link" href="https://iclr.cc/Conferences/2027" target="_blank" rel="noreferrer">
          ICLR 2027 <ArrowUpRight size={14} />
        </a>
        <a className="mobile-menu" href={isConference ? "#/papers" : "#/"} aria-label={isConference ? "Browse all papers" : "Back to conference"}><BookOpenText size={19} /></a>
      </header>

      <main id="top">
        {isConference ? <ConferenceOverview conference={conference} loading={conferenceLoading} error={conferenceError} retry={() => setConferenceAttempt(conferenceAttempt + 1)} /> : <>
        <section className="index-section" id="papers">
          <nav className="listing-breadcrumb" aria-label="Breadcrumb"><a href="#/">Conferences</a><span>/</span><a href="#/">ICLR 2027</a><span>/</span><strong>{listingTitle}</strong></nav>
          <div className="section-heading">
            <div>
              <div className="section-kicker">ICLR 2027 · CONFERENCE PAPERS</div>
              <h2>{listingTitle}</h2>
            </div>
            <button className={`saved-toggle ${savedOnly ? "selected" : ""}`} onClick={() => setSavedOnly(!savedOnly)}>
              <Bookmark size={15} fill={savedOnly ? "currentColor" : "none"} /> Saved papers <span>{saved.size}</span>
            </button>
          </div>

          <div className="search-wrap">
            <Search size={19} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search titles, tasks, and abstracts…" aria-label="Search accepted papers" />
            {query && <button className="clear-search" onClick={() => setQuery("")} aria-label="Clear search"><X size={16} /></button>}
            <kbd>⌘ K</kbd>
          </div>

          <div className="mobile-filter-bar">
            <button onClick={() => setMobileFilters(!mobileFilters)}><SlidersHorizontal size={16} /> Filters {mobileFilters ? <X size={14} /> : <ChevronDown size={14} />}</button>
            <span>{filtered.length.toLocaleString()} results</span>
          </div>

          <div className="browse-layout">
            <aside className={`filters ${mobileFilters ? "open" : ""}`}>
              <div className="filter-title"><span><Filter size={15} /> FILTER BY</span><button onClick={resetFilters}>Reset</button></div>
              <div className="filter-group" id="areas">
                <h3>Research area</h3>
                <button className={`filter-option ${activeArea === "All areas" ? "chosen" : ""}`} onClick={() => setActiveArea("All areas")}><span>All areas</span><small>{papers.length.toLocaleString()}</small></button>
                {AREAS.map((area) => <button className={`filter-option ${activeArea === area ? "chosen" : ""}`} key={area} onClick={() => setActiveArea(area)}><span className="area-name"><i style={{ "--area": AREA_COLORS[area] }} />{area}</span><small>{(areasCount[area] || 0).toLocaleString()}</small></button>)}
              </div>
              <div className="filter-group">
                <h3>Classification</h3>
                {["All papers", "Task classified", "Area only", "Needs review"].map((status) => <button key={status} className={`filter-option ${activeStatus === status ? "chosen" : ""}`} onClick={() => updateListingFilter("status", status === "All papers" ? "" : status)}><span>{status}</span></button>)}
              </div>
              <div className="filter-group task-filter">
                <h3>Research task</h3>
                <label className="select-label">
                  <select value={activeTask} onChange={(event) => updateListingFilter("task", [...taskDefinitions.values()].find((task) => task.name === event.target.value)?.slug || "")} aria-label="Filter by research task">
                    <option>All tasks</option>
                    {taskOptions.map(([task, count]) => <option key={task} value={task}>{task} ({count})</option>)}
                  </select><ChevronDown size={14} />
                </label>
                <span className="task-note">Tasks follow the Papers with Code taxonomy.</span>
              </div>
              <div className="side-note"><Sparkles size={15} /><p>Task tags are an early research index. Papers without a fitting task are grouped by broad area.</p></div>
            </aside>

            <div className="results-column">
              <div className="results-toolbar">
                <div className="result-count"><strong>{loading ? "Loading papers…" : filtered.length.toLocaleString()}</strong><span> papers {query || activeArea !== "All areas" || activeTask !== "All tasks" || activeStatus !== "All papers" ? "found" : "in this collection"}</span></div>
                <label className="sort-label"><ArrowDownWideNarrow size={15} /><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort papers"><option value="recent">Accepted order</option><option value="submission">Submission number</option><option value="title">Title, A–Z</option><option value="tasks">Most task tags</option></select><ChevronDown size={13} /></label>
              </div>

              <div className="paper-list">
                {paperError && <div className="conference-error" role="alert"><strong>We couldn’t load the paper collection.</strong><p>The full collection may take a moment on slower connections.</p><button onClick={() => setPaperAttempt(paperAttempt + 1)}>Retry</button></div>}
                {loading && <div className="loading-state"><div className="loader" /><span>Loading the ICLR 2027 index…</span></div>}
                {!loading && visible.map((paper, index) => <PaperCard key={paper.id} paper={paper} index={start + index} saved={saved.has(paper.id)} onSave={toggleSaved} onOpen={setSelected} />)}
                {!loading && !paperError && visible.length === 0 && <div className="empty-state"><Search size={24} /><h3>No papers found</h3><p>Try another search or clear your filters.</p><button onClick={resetFilters}>Clear filters</button></div>}
              </div>

              {!loading && filtered.length > 0 && <div className="pagination">
                <span>Showing <b>{start}–{end}</b> of <b>{filtered.length.toLocaleString()}</b></span>
                <div className="page-controls"><button disabled={page === 1} onClick={() => { setPage(page - 1); document.getElementById("papers")?.scrollIntoView({ behavior: "smooth" }); }} aria-label="Previous page"><ArrowLeft size={16} /></button><span>{page} <i>/</i> {pageCount}</span><button disabled={page >= pageCount} onClick={() => { setPage(page + 1); document.getElementById("papers")?.scrollIntoView({ behavior: "smooth" }); }} aria-label="Next page"><ArrowRight size={16} /></button></div>
              </div>}
            </div>
          </div>
        </section>
        </>}

        <section className="about-strip" id="about">
          <div className="about-icon"><BookOpenText size={19} /></div>
          <div><strong>An independent research index</strong><p>Paper metadata and decisions link to OpenReview. Public records carry CC BY 4.0 attribution. Task tags and broad research areas are preliminary and may need review.</p></div>
          <a href="https://openreview.net/group?id=ICLR.cc/2027/Conference" target="_blank" rel="noreferrer">OpenReview source <ArrowUpRight size={14} /></a>
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#/"><span className="brand-mark">p.</span><span className="brand-name">ICLR <span>paper index</span></span></a>
        <span>ICLR 2027 <i>·</i> Independent paper browser</span>
        <a href="https://github.com/23whguo/iclr-2027-accepted-papers" target="_blank" rel="noreferrer"><Github size={15} /> Source on GitHub <ExternalLink size={12} /></a>
      </footer>

      {selected && <PaperDialog paper={selected} saved={saved.has(selected.id)} onClose={() => setSelected(null)} onSave={toggleSaved} />}
    </div>
  );
}

function readRoute() {
  const [path, query = ""] = window.location.hash.slice(1).split("?");
  return { path: path || "/", params: new URLSearchParams(query) };
}

function loadSaved() {
  try {
    const value = JSON.parse(localStorage.getItem("iclr27-saved") || "[]");
    return new Set(Array.isArray(value) ? value : []);
  } catch { return new Set(); }
}

function PaperCard({ paper, index, saved, onSave, onOpen }) {
  const areaColor = AREA_COLORS[paper.research_area] || AREA_COLORS.General;
  return (
    <article className="paper-card" onClick={() => onOpen(paper)}>
      <div className="paper-index">{String(index).padStart(4, "0")}</div>
      <div className="paper-main">
        <div className="paper-meta"><span className="area-tag" style={{ "--area": areaColor }}>{paper.research_area || "Research"}</span><span className="meta-dot">·</span><span>ICLR 2027</span><span className="meta-dot">·</span><span className={`classification-badge ${paper.classification_status === "review_required" ? "review-badge" : paper.tasks.length ? "has-task" : "area-only"}`}>{paper.classification_status === "review_required" ? "label to review" : paper.tasks.length ? <><Check size={11} /> task tagged</> : "area only"}</span></div>
        <button className="paper-title" onClick={(event) => { event.stopPropagation(); onOpen(paper); }}>{paper.title}</button>
        {paper.authors?.length > 0 && <div className="author-line">{paper.authors.slice(0, 5).join(", ")}{paper.authors.length > 5 ? `, +${paper.authors.length - 5} more` : ""}</div>}
        <p className="abstract-preview">{paper.abstract}</p>
        <div className="paper-bottom">
          <div className="task-chips">{paper.tasks.slice(0, 3).map((task) => <span className="task-chip" key={task.slug}>{task.name}</span>)}{paper.tasks.length > 3 && <span className="task-chip more-chip">+{paper.tasks.length - 3}</span>}{paper.tasks.length === 0 && <span className="topic-chip">{paper.research_topic}</span>}</div>
          <div className="paper-links"><a className="source-link" href={paper.pdf_url} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()} aria-label={`Read PDF for ${paper.title}`}>PDF <FileText size={12} /></a><a className="source-link" href={paper.forum_url} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>OpenReview <ArrowUpRight size={12} /></a></div>
        </div>
      </div>
      <button className={`save-paper ${saved ? "is-saved" : ""}`} onClick={(event) => onSave(paper.id, event)} aria-label={saved ? "Remove from saved papers" : "Save paper"}><Bookmark size={17} fill={saved ? "currentColor" : "none"} /></button>
    </article>
  );
}

function PaperDialog({ paper, saved, onClose, onSave }) {
  const areaColor = AREA_COLORS[paper.research_area] || AREA_COLORS.General;
  return <div className="dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="paper-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <div className="dialog-top"><span className="dialog-label"><i style={{ "--area": areaColor }} /> ICLR 2027 PAPER</span><button onClick={onClose} aria-label="Close details"><X size={20} /></button></div>
      <div className="dialog-scroll">
        <h2 id="dialog-title">{paper.title}</h2>
        {paper.authors?.length > 0 && <div className="dialog-authors">{paper.authors.join(", ")}</div>}
        <div className="dialog-tags"><span className="area-tag" style={{ "--area": areaColor }}>{paper.research_area}</span>{paper.tasks.map((task) => <span className="task-chip" key={task.slug}>{task.name}</span>)}<span className={`classification-badge ${paper.tasks.length ? "has-task" : "area-only"}`}>{paper.tasks.length ? "PWC task mapping" : "No matching task yet"}</span></div>
        <div className="dialog-section"><div className="dialog-section-label">ABSTRACT</div><p className="full-abstract">{paper.abstract}</p></div>
        <div className="dialog-section detail-grid"><div><div className="dialog-section-label">RESEARCH AREA</div><strong>{paper.research_area || "Unassigned"}</strong></div><div><div className="dialog-section-label">TOPIC</div><strong>{paper.research_topic || paper.openreview_area || "—"}</strong></div><div><div className="dialog-section-label">CLASSIFICATION</div><strong>{paper.classification_label}</strong></div><div><div className="dialog-section-label">OPENREVIEW DECISION</div><strong>{paper.decision}</strong></div></div>
        <div className="dialog-actions"><a className="primary-action" href={paper.forum_url} target="_blank" rel="noreferrer"><ExternalLink size={16} /> OpenReview paper</a><a className="secondary-action" href={paper.pdf_url} target="_blank" rel="noreferrer"><FileText size={16} /> Read PDF</a><button className={`secondary-action ${saved ? "is-saved" : ""}`} onClick={(event) => onSave(paper.id, event)}><Bookmark size={15} fill={saved ? "currentColor" : "none"} /> {saved ? "Saved" : "Save paper"}</button></div>
      </div>
      <div className="dialog-foot">OpenReview record <span>{paper.id}</span><button onClick={onClose}>Close</button></div>
    </section>
  </div>;
}

function initKeyboard() {
  window.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      document.querySelector(".search-wrap input, .topic-search input")?.focus();
    }
  });
}

initKeyboard();
createRoot(document.getElementById("root")).render(<React.StrictMode><App /></React.StrictMode>);
