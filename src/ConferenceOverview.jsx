import React, { useMemo, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Search, X } from "lucide-react";

const DESCRIPTIONS = {
  General: "Learning, reasoning, agents, robotics, and the foundations of AI.",
  Vision: "Images, geometry, perception, generation, and visual understanding.",
  Video: "Motion, video generation, tracking, and understanding over time.",
  Language: "Language understanding, generation, retrieval, and code.",
  Audio: "Speech, music, sound, and audio generation.",
  Other: "Biology, science, forecasting, graphs, and interdisciplinary research.",
  Unassigned: "Tasks whose research area is not yet specified in the PWC catalog.",
};

export function ConferenceOverview({ conference, loading, error, retry }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const query = search.trim().toLowerCase();
  const groups = useMemo(() => (conference?.areas || []).map((area) => ({
    ...area,
    tasks: area.tasks.filter((task) => `${task.name} ${task.description}`.toLowerCase().includes(query))
      .sort((a, b) => sort === "count" ? b.paper_count - a.paper_count || a.name.localeCompare(b.name) : a.name.localeCompare(b.name)),
  })).filter((area) => area.tasks.length), [conference, query, sort]);

  return <div className="conference-page">
    <div className="conference-breadcrumb"><span>Conferences</span><span>/</span><strong>ICLR 2027</strong></div>
    <section className="conference-intro">
      <div className="conference-intro-copy">
        <div className="section-kicker">CONFERENCE</div>
        <h1>ICLR 2027</h1>
        <p className="conference-full-name">International Conference on Learning Representations</p>
        <div className="conference-source-links">
          <a href="https://iclr.cc/Conferences/2027" target="_blank" rel="noreferrer">iclr.cc <ArrowUpRight size={13} /></a>
          <a href="https://openreview.net/group?id=ICLR.cc/2027/Conference" target="_blank" rel="noreferrer">OpenReview <ArrowUpRight size={13} /></a>
          <span>2027 edition</span>
        </div>
        <p className="conference-description">Browse accepted ICLR 2027 papers, grouped by research area and task. Explore a topic to read the papers, their abstracts, and the original OpenReview records.</p>
        <div className="conference-facts"><span><strong>{conference?.paper_count.toLocaleString() || "—"}</strong> papers</span><i /><span><strong>{conference?.task_count || "—"}</strong> tasks</span><i /><span><strong>6</strong> research areas</span></div>
      </div>
      <figure className="conference-art" aria-label="ICLR 2027 conference identity graphic">
        <div className="art-lines" aria-hidden="true" />
        <span className="art-eyebrow">LEARNING REPRESENTATIONS</span>
        <strong>ICLR<span>2027</span></strong>
        <span className="art-caption">RESEARCH · IDEAS · DISCOVERY</span>
        <figcaption>Independent paper collection</figcaption>
      </figure>
    </section>

    {error && <div className="conference-error" role="alert"><strong>We couldn’t load the conference index.</strong><p>Check your connection and try again.</p><button onClick={retry}>Retry</button></div>}
    {loading && <div className="conference-loading" role="status"><div className="loader" />Loading conference topics…</div>}
    {!loading && conference && <>
      <section className="conference-section">
        <div className="conference-section-heading"><div><h2>Browse papers</h2><p>All accepted papers, plus categories for decisions and classification review.</p></div><span>{conference.paper_count.toLocaleString()} papers</span></div>
        <div className="conference-tag-grid browse-entry-grid">
          <BrowseTile label="All papers" count={conference.paper_count} href="#/papers" color="#315e49" />
          <BrowseTile label="Accepted" count={conference.decisions.Accept || 0} href="#/papers?decision=Accept" color="#77917d" />
          {!!conference.decisions["Conditional Accept"] && <BrowseTile label="Conditional accept" count={conference.decisions["Conditional Accept"]} href="#/papers?decision=Conditional%20Accept" color="#ba9651" />}
          <BrowseTile label="Area only" count={conference.area_only_count} href="#/papers?status=Area%20only" color="#9b8873" />
          <BrowseTile label="Labels to review" count={conference.review_required_count} href="#/papers?status=Needs%20review" color="#aa7471" />
        </div>
      </section>

      <section className="conference-topics" id="topics">
        <div className="topics-toolbar"><label className="topic-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a research task…" aria-label="Find research tasks" />{search && <button onClick={() => setSearch("")} aria-label="Clear task search"><X size={14} /></button>}</label><label className="topic-sort">Sort tasks<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="name">A–Z</option><option value="count">Most papers</option></select></label></div>
        <nav className="area-jump-links" aria-label="Jump to research area">{groups.map((area) => <a key={area.name} href={`#area-${area.name}`} onClick={(event) => { event.preventDefault(); document.getElementById(`area-${area.name}`)?.scrollIntoView({ behavior: "smooth" }); }}>{area.name === "Unassigned" ? "Cross-domain" : area.name}<ArrowDown size={11} /></a>)}</nav>
        {groups.map((area) => <section className="conference-section research-area-section" key={area.name} id={`area-${area.name}`}>
          <div className="conference-section-heading"><div><h2>{area.name === "Unassigned" ? "Cross-domain tasks" : area.name}</h2><p>{DESCRIPTIONS[area.name]}</p></div><span>{area.tasks.length} tasks · {area.paper_count.toLocaleString()} unique papers</span></div>
          <div className="conference-tag-grid">{area.tasks.map((task) => <a className="conference-tag" href={`#/papers?task=${encodeURIComponent(task.slug)}`} key={task.slug} title={task.description}>
            <div className="conference-tag-name"><i style={{ background: taskColor(task.slug) }} /><span>{task.name}</span><ArrowUpRight size={13} /></div><span className="conference-tag-count">{task.paper_count.toLocaleString()} papers</span>
          </a>)}</div>
          {!query && <a className="area-browse-link" href={`#/papers?catalogArea=${encodeURIComponent(area.name)}`}>Browse all {area.name === "Unassigned" ? "cross-domain" : area.name} task papers <ArrowRight size={13} /></a>}
        </section>)}
        {groups.length === 0 && <div className="empty-state"><Search size={24} /><h3>No matching tasks</h3><p>Try another task name, or search across the papers.</p><a href={`#/papers?q=${encodeURIComponent(search)}`} className="secondary-action">Search paper titles and abstracts <ArrowRight size={14} /></a></div>}
      </section>
      <div className="conference-index-note"><BookOpen size={16} /><p>{conference.task_count} tasks in this conference. A paper may appear under several tasks and areas. Counts within each task and area are deduplicated. Cross-domain tasks have no assigned PWC area. Tags are preliminary. Snapshot from {conference.snapshot_date}.</p></div>
    </>}
  </div>;
}

function BrowseTile({ label, count, href, color }) {
  return <a className="conference-tag browse-entry" href={href}><div className="conference-tag-name"><i style={{ background: color }} /><span>{label}</span><ArrowUpRight size={13} /></div><span className="conference-tag-count">{count.toLocaleString()} papers</span></a>;
}

function taskColor(slug) {
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return `hsl(${Math.abs(hash) % 360} 30% 47%)`;
}
