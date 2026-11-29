"use client";

import { useEffect, useMemo, useState } from "react";
import cv from "../data/cv.json";

const GH_USER = "ankitkothe2119";
const GH_AVATAR = "https://avatars.githubusercontent.com/u/135228960?v=4";
const REFRESH_MS = 10 * 60 * 1000;
const HOSTED_INITIAL_COUNT = 5;
const links = {
  linkedin: "https://www.linkedin.com/in/ankiitkothe?utm_source=share_via&utm_content=profile&utm_medium=member_android",
  github: `https://github.com/${GH_USER}`,
  email: "mailto:ankiitkothe@gmail.com",
};

const projects = [
  { title: "CI/CD & GitOps Deployment Lab", description: "Customized GitHub Actions, Docker, Kubernetes/Minikube, Helm and Argo CD workflows, with documented deployment tests.", tags: ["GitHub Actions", "Docker", "Kubernetes", "Helm", "Argo CD"], source: "Adapted from axthithya/devops-starter-kit (MIT)", color: "pink" },
  { title: "OpenTelemetry Observability Demo", description: "Deployed locally, explored telemetry, built a service dashboard and tested alert scenarios.", tags: ["OpenTelemetry", "Observability", "Dashboards"], source: "Adapted from open-telemetry/opentelemetry-demo (Apache 2.0)", color: "cyan" },
  { title: "Document Intelligence API", description: "Document ingestion, knowledge-base APIs, access control and automated tests.", tags: ["APIs", "Access control", "Testing"], source: "Adapted from RedHatInsights/tangerine-backend (Apache 2.0)", color: "amber" },
  { title: "RAG Knowledge Assistant", description: "Focused document Q&A with retrieval evaluation and source-grounded answers.", tags: ["RAG", "Retrieval", "LLM"], source: "Adapted from infiniflow/ragflow (Apache 2.0)", color: "violet" },
  { title: "Full-Stack API & Web Application", description: "Customized API and React UI, added role-based functionality, validation and tests.", tags: ["FastAPI", "React", "Role-based access"], source: "Adapted from fastapi/full-stack-fastapi-template (MIT)", color: "green" },
];

const EVENT_TEXT = { PushEvent: "Pushed commits to", CreateEvent: "Created", WatchEvent: "Starred", ForkEvent: "Forked", IssuesEvent: "Issue activity in", PullRequestEvent: "Pull request in" };
const LANG_COLORS = ["#f472b6", "#22d3ee", "#fbbf24", "#a78bfa", "#34d399", "#fb7185", "#60a5fa"];
const GLOW_COLORS = ["pink", "cyan", "amber", "violet", "green"];

// Web hosting platforms. A link on these domains is treated as a real deployed website and gets priority.
const HOSTING_DOMAINS = [
  "netlify.app", "vercel.app", "onrender.com", "render.com", "github.io", "web.app",
  "firebaseapp.com", "pages.dev", "herokuapp.com", "railway.app", "fly.dev", "surge.sh",
  "streamlit.app", "hf.space", "glitch.me", "replit.app", "pythonanywhere.com",
  "azurewebsites.net", "run.app",
];

// Docs, tools and non-portfolio sites. These are never shown as live projects.
const NON_LIVE_HOSTS = [
  "github.com", "linkedin.com", "npmjs.com", "nodejs.org", "shields.io", "google.com",
  "nextjs.org", "vercel.com", "netlify.com", "react.dev", "reactjs.org", "tailwindcss.com",
  "typescriptlang.org", "firebase.google.com", "mongodb.com", "python.org", "pypi.org",
  "docker.com", "kubernetes.io", "helm.sh", "argoproj.io", "opentelemetry.io",
  "fastapi.tiangolo.com", "swc.rs", "developer.mozilla.org", "medium.com",
];

function matchesDomain(host, domain) {
  return host === domain || host.endsWith(`.${domain}`);
}

function isLiveUrl(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    if (host === "localhost" || host.startsWith("127.") || !host.includes(".")) return false;
    if (host.startsWith("docs.") || host.startsWith("developer.")) return false;
    return !NON_LIVE_HOSTS.some((blocked) => matchesDomain(host, blocked));
  } catch {
    return false;
  }
}

// Hosting links come first (rank 0), other live links after (rank 1).
function hostingRank(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    return HOSTING_DOMAINS.some((domain) => matchesDomain(host, domain)) ? 0 : 1;
  } catch {
    return 1;
  }
}

function useGithub() {
  const [profile, setProfile] = useState(null);
  const [repos, setRepos] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/github", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || `GitHub request failed (${response.status})`);
        if (cancelled) return;
        setProfile(data.profile);
        setRepos(Array.isArray(data.repos) ? data.repos : []);
        setEvents(Array.isArray(data.events) ? data.events : []);
        setError("");
      } catch (err) {
        if (!cancelled) setError(err.message || "GitHub data could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return { profile, repos, events, loading, error };
}

export default function Home() {
  const { profile, repos, events, loading, error } = useGithub();
  const [showAllHosted, setShowAllHosted] = useState(false);
  const year = new Date().getFullYear();

  const topRepos = useMemo(() => [...repos]
    .sort((a, b) => b.stargazers_count - a.stargazers_count || new Date(b.pushed_at) - new Date(a.pushed_at))
    .slice(0, 6), [repos]);

  // One card per repository. Web hosting links are preferred over other live links.
  const hostedProjects = useMemo(() => repos
    .map((repo) => {
      const candidates = [repo.homepage, ...(repo.hostedLinks || [])]
        .filter((url) => typeof url === "string" && isLiveUrl(url.trim()))
        .map((url) => url.trim())
        .sort((a, b) => hostingRank(a) - hostingRank(b));
      const url = candidates[0];
      if (!url) return null;
      return {
        id: repo.id,
        name: repo.name,
        description: repo.description || "Live project website.",
        language: repo.language,
        url,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name)), [repos]);

  const visibleHosted = showAllHosted ? hostedProjects : hostedProjects.slice(0, HOSTED_INITIAL_COUNT);
  const hiddenCount = hostedProjects.length - HOSTED_INITIAL_COUNT;

  const langBreakdown = useMemo(() => {
    const counts = {};
    repos.forEach((repo) => { if (repo.language) counts[repo.language] = (counts[repo.language] || 0) + 1; });
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 7)
      .map(([name, count], i) => ({ name, pct: total ? Math.round((count / total) * 100) : 0, color: LANG_COLORS[i] }));
  }, [repos]);

  return (
    <>
      <div className="bg-blobs" aria-hidden="true"><span className="blob b1" /><span className="blob b2" /><span className="blob b3" /></div>
      <header className="nav"><div className="container nav-inner">
        <a href="#top" className="logo">AK<span>.</span></a>
        <nav><a href="#about">About</a><a href="#projects">Projects</a><a href="#hosted">Live projects</a><a href="#github">GitHub</a><a href="#experience">Experience</a><a href="#skills">Skills</a><a href="#contact">Contact</a></nav>
      </div></header>

      <main id="top">
        <section className="hero container"><div className="hero-grid"><div>
          <p className="eyebrow">DevOps &amp; Cloud Engineer (entry level)</p>
          <h1>Hi, I&apos;m <span className="grad-text">{profile?.name || "Ankit Kothe"}</span>.<br />I build and automate reliable cloud infrastructure.</h1>
          <p className="lead">{profile?.bio || "MCA candidate at DAVV, Indore (CGPA 9.00). CI/CD, GitOps, containers and observability, plus hands-on troubleshooting of hardware, networks and operating systems."}</p>
          {profile?.location && <p className="muted small">📍 {profile.location}</p>}
          <div className="actions"><a className="btn" href="#projects">View projects</a><a className="btn btn-ghost" href="#hosted">Live projects</a><a className="btn btn-ghost" href={links.github} target="_blank" rel="noopener noreferrer">GitHub</a><a className="btn btn-ghost" href={links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></div>
        </div><div className="photo-wrap"><div className="photo-ring"><img src={profile?.avatar_url || GH_AVATAR} alt="Ankit Kothe" /></div></div></div></section>

        <section id="about" className="section container"><h2><span className="grad-text">About</span></h2>
          <p className="muted">I&apos;m focused on DevOps, cloud infrastructure and backend engineering. I learn by building: I take open-source projects, customize their pipelines and infrastructure, and document the results. Looking for an entry-level DevOps or Cloud Engineer role where I can keep growing.</p>
        </section>

        <section id="projects" className="section container"><h2><span className="grad-text">Projects</span></h2>
          <div className="grid">{projects.map((project) => <article className={`card glow-${project.color}`} key={project.title}>
            <h3>{project.title}</h3><p>{project.description}</p>
            <div className="tags">{project.tags.map((tag) => <span key={tag} className={`tag tag-${project.color}`}>{tag}</span>)}</div>
            <p className="source">{project.source}</p>
          </article>)}</div>
        </section>

        <section id="hosted" className="section container"><h2><span className="grad-text">Live</span> projects</h2>
          {hostedProjects.length > 0 ? <>
            <div className="grid">{visibleHosted.map((project, i) => <a key={project.id} className={`card glow-${GLOW_COLORS[i % GLOW_COLORS.length]}`} href={project.url} target="_blank" rel="noopener noreferrer" aria-label={`Open live project ${project.name}`}>
              <h3 style={{ overflowWrap: "anywhere", wordBreak: "break-word" }} title={project.name}>{project.name}</h3><p>{project.description}</p>
              <div className="tags">{project.language && <span className="tag">{project.language}</span>}<span className="tag tag-cyan">↗ Open live site</span></div>
            </a>)}</div>
            {hiddenCount > 0 && <div style={{ display: "flex", justifyContent: "center", marginTop: "24px" }}>
              <button type="button" className="btn btn-ghost" onClick={() => setShowAllHosted((value) => !value)} aria-expanded={showAllHosted}>
                {showAllHosted ? "Show less" : `Show more (${hiddenCount} more)`}
              </button>
            </div>}
          </> : <p className="muted">{loading ? "Loading live projects…" : "No live projects found yet."}</p>}
        </section>

        <section id="github" className="section container"><h2><span className="grad-text">GitHub</span> live</h2>
          {error && <p className="muted" role="status">{error}</p>}
          {profile && <div className="gh-stats">
            <div className="stat"><b>{profile.public_repos}</b><span>Public repos</span></div><div className="stat"><b>{profile.followers}</b><span>Followers</span></div>
            <div className="stat"><b>{profile.following}</b><span>Following</span></div><div className="stat"><b>{repos.reduce((sum, repo) => sum + repo.stargazers_count, 0)}</b><span>Total stars</span></div>
          </div>}
          {langBreakdown.length > 0 && <div className="panel"><h3>Languages across repos</h3>
            <div className="lang-bar">{langBreakdown.map((language) => <span key={language.name} style={{ width: `${language.pct}%`, background: language.color }} title={`${language.name} ${language.pct}%`} />)}</div>
            <div className="lang-legend">{langBreakdown.map((language) => <span key={language.name}><i style={{ background: language.color }} />{language.name} {language.pct}%</span>)}</div>
          </div>}
          <div className="grid">
            {loading && repos.length === 0 && <p className="muted">Loading repositories from GitHub…</p>}
            {!loading && !error && repos.length === 0 && <p className="muted">No public repositories were returned by GitHub.</p>}
            {topRepos.map((repo, i) => <a key={repo.id} href={repo.html_url} target="_blank" rel="noopener noreferrer" className={`card repo glow-${["pink", "cyan", "amber", "violet", "green", "pink"][i % 6]}`}>
              <h3>{repo.name}</h3><p>{repo.description || "No description provided."}</p>
              <div className="tags">{repo.language && <span className="tag">{repo.language}</span>}<span className="tag">★ {repo.stargazers_count}</span>
                <span className="tag">Updated {new Date(repo.pushed_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
                {(repo.topics || []).slice(0, 3).map((topic) => <span key={topic} className="tag tag-cyan">{topic}</span>)}
              </div>
            </a>)}
          </div>
          {events.length > 0 && <div className="panel"><h3>Recent activity</h3><ul className="activity">{events.map((event) => <li key={event.id}>
            <span className="ev-type">{EVENT_TEXT[event.type] || "Activity in"}</span>{" "}<a href={`https://github.com/${event.repo.name}`} target="_blank" rel="noopener noreferrer">{event.repo.name}</a>
            <span className="period"> · {new Date(event.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
          </li>)}</ul></div>}
        </section>

        <section id="experience" className="section container"><h2><span className="grad-text">Experience</span></h2>
          {cv.experience.map((item) => <div className="job" key={item.role + item.period}><div className="job-head"><h3>{item.role}</h3><span className="period">{item.period}</span></div>
            <p className="org">{item.org}</p><ul>{item.points.map((point) => <li key={point}>{point}</li>)}</ul>
          </div>)}
        </section>
        <section id="education" className="section container"><h2><span className="grad-text">Education</span></h2>
          {cv.education.map((education) => <div className="job" key={education.degree}><div className="job-head"><h3>{education.degree}</h3><span className="period">{education.period}</span></div><p className="org">{education.school}</p></div>)}
        </section>
        <section id="skills" className="section container"><h2><span className="grad-text">Skills</span> &amp; certifications</h2>
          {Object.entries(cv.skills).map(([group, items]) => <div className="skill-group" key={group}><h3>{group}</h3><div className="tags">{items.map((skill, i) => <span key={skill} className={`tag tag-${["pink", "cyan", "amber", "violet", "green"][i % 5]}`}>{skill}</span>)}</div></div>)}
          <p className="muted certs">Certifications: UX/UI (Google) · GenAI (Infosys) · Data Analytics (Deloitte)</p>
        </section>
        <section id="contact" className="section container contact"><h2><span className="grad-text">Let&apos;s connect</span></h2>
          <p className="muted">Open to entry-level DevOps, Cloud and related roles.</p><a className="mail" href={links.email}>ankiitkothe@gmail.com</a>
          <div className="actions"><a className="btn btn-ghost" href={links.github} target="_blank" rel="noopener noreferrer">GitHub</a><a className="btn btn-ghost" href={links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></div>
        </section>
      </main>
      <footer className="footer"><div className="container">© {year} Ankit Kothe · Built with Next.js</div></footer>
    </>
  );
}
