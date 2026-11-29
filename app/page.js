"use client";

import { useEffect, useMemo, useState } from "react";
import cv from "../data/cv.json";

const GH_USER = "ankitkothe2119";
const GH_AVATAR = "https://avatars.githubusercontent.com/u/135228960?v=4";

const links = {
  linkedin:
    "https://www.linkedin.com/in/ankiitkothe?utm_source=share_via&utm_content=profile&utm_medium=member_android",
  github: `https://github.com/${GH_USER}`,
  email: "mailto:ankiitkothe@gmail.com",
};

const projects = [
  {
    title: "CI/CD & GitOps Deployment Lab",
    description: "Customized GitHub Actions, Docker, Kubernetes/Minikube, Helm and Argo CD workflows, with documented deployment tests.",
    tags: ["GitHub Actions", "Docker", "Kubernetes", "Helm", "Argo CD"],
    source: "Adapted from axthithya/devops-starter-kit (MIT)",
    color: "pink",
  },
  {
    title: "OpenTelemetry Observability Demo",
    description: "Deployed locally, explored telemetry, built a service dashboard and tested alert scenarios.",
    tags: ["OpenTelemetry", "Observability", "Dashboards"],
    source: "Adapted from open-telemetry/opentelemetry-demo (Apache 2.0)",
    color: "cyan",
  },
  {
    title: "Document Intelligence API",
    description: "Document ingestion, knowledge-base APIs, access control and automated tests.",
    tags: ["APIs", "Access control", "Testing"],
    source: "Adapted from RedHatInsights/tangerine-backend (Apache 2.0)",
    color: "amber",
  },
  {
    title: "RAG Knowledge Assistant",
    description: "Focused document Q&A with retrieval evaluation and source-grounded answers.",
    tags: ["RAG", "Retrieval", "LLM"],
    source: "Adapted from infiniflow/ragflow (Apache 2.0)",
    color: "violet",
  },
  {
    title: "Full-Stack API & Web Application",
    description: "Customized API and React UI, added role-based functionality, validation and tests.",
    tags: ["FastAPI", "React", "Role-based access"],
    source: "Adapted from fastapi/full-stack-fastapi-template (MIT)",
    color: "green",
  },
];

const experience = cv.experience;
const skills = cv.skills;

const EVENT_TEXT = {
  PushEvent: "Pushed commits to",
  CreateEvent: "Created",
  WatchEvent: "Starred",
  ForkEvent: "Forked",
  IssuesEvent: "Issue activity in",
  PullRequestEvent: "Pull request in",
};

const LANG_COLORS = ["#f472b6", "#22d3ee", "#fbbf24", "#a78bfa", "#34d399", "#fb7185", "#60a5fa"];

function decodeGitHubContent(data) {
  if (!data?.content) return "";
  try {
    return atob(data.content.replace(/\n/g, ""));
  } catch {
    return "";
  }
}

function extractHostedLink(readme, homepage) {
  const urls = [];
  if (typeof homepage === "string" && /^https?:\/\//i.test(homepage.trim())) {
    urls.push(homepage.trim());
  }
  if (readme) {
    const matches = readme.match(/https?:\/\/[^\s<>)\]"']+/gi) || [];
    urls.push(...matches.map((url) => url.replace(/[.,;!?]+$/, "")));
  }

  return urls.find((url) => {
    const value = url.toLowerCase();
    return !value.includes("github.com/")
      && !value.includes("linkedin.com/")
      && !value.includes("npmjs.com/")
      && !value.includes("nodejs.org/")
      && !value.includes("docs.")
      && !value.includes("developer.");
  }) || null;
}

function useGithub() {
  const [profile, setProfile] = useState(null);
  const [repos, setRepos] = useState([]);
  const [events, setEvents] = useState([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [u, r, e] = await Promise.all([
          fetch(`https://api.github.com/users/${GH_USER}`).then((res) => res.json()),
          fetch(`https://api.github.com/users/${GH_USER}/repos?sort=pushed&per_page=100`).then((res) => res.json()),
          fetch(`https://api.github.com/users/${GH_USER}/events/public?per_page=10`).then((res) => res.json()),
        ]);

        if (cancelled) return;
        const publicRepos = Array.isArray(r) ? r.filter((repo) => !repo.fork) : [];
        setProfile(u);
        setRepos(publicRepos);
        setEvents(Array.isArray(e) ? e : []);

        const detailedRepos = await Promise.all(publicRepos.map(async (repo) => {
          try {
            const response = await fetch(
              `https://api.github.com/repos/${GH_USER}/${repo.name}/readme`,
              { headers: { Accept: "application/vnd.github+json" } }
            );
            if (!response.ok) return repo;

            const readmeData = await response.json();
            const readme = decodeGitHubContent(readmeData);
            const hostedUrl = extractHostedLink(readme, repo.homepage);
            return hostedUrl ? { ...repo, homepage: hostedUrl } : repo;
          } catch {
            return repo;
          }
        }));

        if (!cancelled) setRepos(detailedRepos);
      } catch {
        /* offline or rate-limited: static content still renders */
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  return { profile, repos, events };
}

export default function Home() {
  const { profile, repos, events } = useGithub();
  const year = new Date().getFullYear();

  const topRepos = useMemo(
    () => [...repos]
      .sort((a, b) => b.stargazers_count - a.stargazers_count || new Date(b.pushed_at) - new Date(a.pushed_at))
      .slice(0, 6),
    [repos]
  );

  const hostedRepos = useMemo(
    () => repos
      .filter((repo) => typeof repo.homepage === "string" && /^https?:\/\//i.test(repo.homepage.trim()))
      .sort((a, b) => a.name.localeCompare(b.name)),
    [repos]
  );

  const langBreakdown = useMemo(() => {
    const counts = {};
    repos.forEach((repo) => {
      if (repo.language) counts[repo.language] = (counts[repo.language] || 0) + 1;
    });
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([name, count], i) => ({
        name,
        pct: total ? Math.round((count / total) * 100) : 0,
        color: LANG_COLORS[i],
      }));
  }, [repos]);

  return (
    <>
      <div className="bg-blobs" aria-hidden="true">
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
      </div>

      <header className="nav">
        <div className="container nav-inner">
          <a href="#top" className="logo">AK<span>.</span></a>
          <nav>
            <a href="#about">About</a>
            <a href="#projects">Projects</a>
            <a href="#github">GitHub</a>
            <a href="#experience">Experience</a>
            <a href="#skills">Skills</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="hero container">
          <div className="hero-grid">
            <div>
              <p className="eyebrow">DevOps &amp; Cloud Engineer (entry level)</p>
              <h1>
                Hi, I&apos;m <span className="grad-text">{profile?.name || "Ankit Kothe"}</span>.
                <br />
                I build and automate reliable cloud infrastructure.
              </h1>
              <p className="lead">
                {profile?.bio || "MCA candidate at DAVV, Indore (CGPA 9.00). CI/CD, GitOps, containers and observability, plus hands-on troubleshooting of hardware, networks and operating systems."}
              </p>
              {profile?.location && <p className="muted small">📍 {profile.location}</p>}
              <div className="actions">
                <a className="btn" href="#projects">View projects</a>
                <a className="btn btn-ghost" href={links.github} target="_blank" rel="noopener noreferrer">GitHub</a>
                <a className="btn btn-ghost" href={links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
              </div>
            </div>
            <div className="photo-wrap">
              <div className="photo-ring">
                <img src={profile?.avatar_url || GH_AVATAR} alt="Ankit Kothe" />
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="section container">
          <h2><span className="grad-text">About</span></h2>
          <p className="muted">
            I&apos;m focused on DevOps, cloud infrastructure and backend engineering. I learn by building:
            I take open-source projects, customize their pipelines and infrastructure, and document the results.
            Looking for an entry-level DevOps or Cloud Engineer role where I can keep growing.
          </p>
        </section>

        <section id="projects" className="section container">
          <h2><span className="grad-text">Projects</span></h2>

          <div className="grid">
            {projects.map((project) => (
              <article className={`card glow-${project.color}`} key={project.title}>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <div className="tags">
                  {project.tags.map((tag) => <span key={tag} className={`tag tag-${project.color}`}>{tag}</span>)}
                </div>
                <p className="source">{project.source}</p>
              </article>
            ))}
          </div>

          {hostedRepos.length > 0 && (
            <div className="hosted-projects">
              <h2><span className="grad-text">Hosted projects</span></h2>
              <p className="muted small">Links are fetched from repository README files or GitHub homepage settings.</p>
              <div className="grid">
                {hostedRepos.map((repo, i) => (
                  <a
                    key={repo.id}
                    className={`card glow-${["pink", "cyan", "amber", "violet", "green"][i % 5]}`}
                    href={repo.homepage.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit live website for ${repo.name}`}
                  >
                    <h3>{repo.name}</h3>
                    <p>{repo.description || "Visit the live project website."}</p>
                    <div className="tags">
                      {repo.language && <span className="tag">{repo.language}</span>}
                      <span className="tag tag-cyan">↗ Visit live project</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>

        <section id="github" className="section container">
          <h2><span className="grad-text">GitHub</span> live</h2>

          {profile && (
            <div className="gh-stats">
              <div className="stat"><b>{profile.public_repos}</b><span>Public repos</span></div>
              <div className="stat"><b>{profile.followers}</b><span>Followers</span></div>
              <div className="stat"><b>{profile.following}</b><span>Following</span></div>
              <div className="stat"><b>{repos.reduce((sum, repo) => sum + repo.stargazers_count, 0)}</b><span>Total stars</span></div>
            </div>
          )}

          {langBreakdown.length > 0 && (
            <div className="panel">
              <h3>Languages across repos</h3>
              <div className="lang-bar">
                {langBreakdown.map((language) => (
                  <span key={language.name} style={{ width: `${language.pct}%`, background: language.color }} title={`${language.name} ${language.pct}%`} />
                ))}
              </div>
              <div className="lang-legend">
                {langBreakdown.map((language) => (
                  <span key={language.name}><i style={{ background: language.color }} />{language.name} {language.pct}%</span>
                ))}
              </div>
            </div>
          )}

          <div className="grid">
            {topRepos.length === 0 && <p className="muted">Loading repositories from GitHub…</p>}
            {topRepos.map((repo, i) => (
              <a key={repo.id} href={repo.html_url} target="_blank" rel="noopener noreferrer" className={`card repo glow-${["pink", "cyan", "amber", "violet", "green", "pink"][i % 6]}`}>
                <h3>{repo.name}</h3>
                <p>{repo.description || "No description provided."}</p>
                <div className="tags">
                  {repo.language && <span className="tag">{repo.language}</span>}
                  <span className="tag">★ {repo.stargazers_count}</span>
                  <span className="tag">Updated {new Date(repo.pushed_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
                  {(repo.topics || []).slice(0, 3).map((topic) => <span key={topic} className="tag tag-cyan">{topic}</span>)}
                </div>
              </a>
            ))}
          </div>

          {events.length > 0 && (
            <div className="panel">
              <h3>Recent activity</h3>
              <ul className="activity">
                {events.map((event) => (
                  <li key={event.id}>
                    <span className="ev-type">{EVENT_TEXT[event.type] || "Activity in"}</span>{" "}
                    <a href={`https://github.com/${event.repo.name}`} target="_blank" rel="noopener noreferrer">{event.repo.name}</a>
                    <span className="period"> · {new Date(event.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section id="experience" className="section container">
          <h2><span className="grad-text">Experience</span></h2>
          {experience.map((item) => (
            <div className="job" key={item.role + item.period}>
              <div className="job-head">
                <h3>{item.role}</h3>
                <span className="period">{item.period}</span>
              </div>
              <p className="org">{item.org}</p>
              <ul>{item.points.map((point) => <li key={point}>{point}</li>)}</ul>
            </div>
          ))}
        </section>

        <section id="education" className="section container">
          <h2><span className="grad-text">Education</span></h2>
          {cv.education.map((education) => (
            <div className="job" key={education.degree}>
              <div className="job-head"><h3>{education.degree}</h3><span className="period">{education.period}</span></div>
              <p className="org">{education.school}</p>
            </div>
          ))}
        </section>

        <section id="skills" className="section container">
          <h2><span className="grad-text">Skills</span> &amp; certifications</h2>
          {Object.entries(skills).map(([group, items]) => (
            <div className="skill-group" key={group}>
              <h3>{group}</h3>
              <div className="tags">
                {items.map((skill, i) => <span key={skill} className={`tag tag-${["pink", "cyan", "amber", "violet", "green"][i % 5]}`}>{skill}</span>)}
              </div>
            </div>
          ))}
          <p className="muted certs">Certifications: UX/UI (Google) · GenAI (Infosys) · Data Analytics (Deloitte)</p>
        </section>

        <section id="contact" className="section container contact">
          <h2><span className="grad-text">Let&apos;s connect</span></h2>
          <p className="muted">Open to entry-level DevOps, Cloud and related roles.</p>
          <a className="mail" href={links.email}>ankiitkothe@gmail.com</a>
          <div className="actions">
            <a className="btn btn-ghost" href={links.github} target="_blank" rel="noopener noreferrer">GitHub</a>
            <a className="btn btn-ghost" href={links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container">© {year} Ankit Kothe · Built with Next.js</div>
      </footer>
    </>
  );
}
