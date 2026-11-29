import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const GH_USER = "ankitkothe2119";
const IGNORED_HOSTS = ["github.com", "linkedin.com", "npmjs.com", "nodejs.org", "shields.io", "docs.", "developer."];

function findHostedLinks(markdown) {
  if (!markdown) return [];
  const urls = markdown.match(/https?:\/\/[^\s<>)\]"']+/gi) || [];
  return [...new Set(urls.map((url) => url.replace(/[.,;!?]+$/, "")).filter((url) => {
    const value = url.toLowerCase();
    return /^https?:\/\//i.test(value) && !IGNORED_HOSTS.some((part) => value.includes(part));
  }))];
}

export async function GET() {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "portfolio-app",
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const [profileRes, reposRes, eventsRes] = await Promise.all([
      fetch(`https://api.github.com/users/${GH_USER}`, { headers, cache: "no-store" }),
      fetch(`https://api.github.com/users/${GH_USER}/repos?sort=pushed&per_page=100`, { headers, cache: "no-store" }),
      fetch(`https://api.github.com/users/${GH_USER}/events/public?per_page=10`, { headers, cache: "no-store" }),
    ]);

    if (!profileRes.ok || !reposRes.ok) {
      const status = reposRes.ok ? profileRes.status : reposRes.status;
      return NextResponse.json(
        { error: `GitHub request failed (${status})` },
        { status: status === 403 || status === 429 ? 503 : 502 }
      );
    }

    const [profile, allRepos, events] = await Promise.all([
      profileRes.json(),
      reposRes.json(),
      eventsRes.ok ? eventsRes.json() : Promise.resolve([]),
    ]);

    const publicRepos = Array.isArray(allRepos) ? allRepos.filter((repo) => !repo.fork) : [];

    // READMEs are read on the server so the token is used and the browser never calls GitHub directly.
    const repos = await Promise.all(publicRepos.map(async (repo) => {
      const links = [];
      if (typeof repo.homepage === "string" && /^https?:\/\//i.test(repo.homepage.trim())) {
        links.push(repo.homepage.trim());
      }
      try {
        const readmeRes = await fetch(`https://api.github.com/repos/${GH_USER}/${repo.name}/readme`, { headers, cache: "no-store" });
        if (readmeRes.ok) {
          const readme = await readmeRes.json();
          const content = Buffer.from((readme.content || "").replace(/\n/g, ""), "base64").toString("utf8");
          links.push(...findHostedLinks(content));
        }
      } catch {
        // Keep the homepage link if the README cannot be read.
      }
      const hostedLinks = [...new Set(links)].filter((url) => /^https?:\/\//i.test(url));
      return hostedLinks.length ? { ...repo, hostedLinks } : repo;
    }));

    return NextResponse.json({
      profile,
      repos,
      events: Array.isArray(events) ? events : [],
    }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Unable to contact GitHub API" },
      { status: 502 }
    );
  }
}
