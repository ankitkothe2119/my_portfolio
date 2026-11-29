import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const GH_USER = "ankitkothe2119";
const HOSTED_SUFFIXES = [
  ".netlify.app", ".vercel.app", ".pages.dev", ".github.io", ".onrender.com",
  ".render.com", ".fly.dev", ".railway.app", ".herokuapp.com", ".surge.sh",
  ".firebaseapp.com", ".web.app", ".azurewebsites.net", ".cloudfront.net",
  ".gitlab.io", ".streamlit.app", ".pythonanywhere.com", ".replit.app",
  ".repl.co", ".amplifyapp.com", ".appspot.com", ".glitch.me",
];

function cleanUrl(value) {
  try {
    const url = new URL(value.trim().replace(/[.,;!?]+$/, ""));
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (["localhost", "127.0.0.1", "0.0.0.0"].includes(url.hostname)) return null;
    return url.href;
  } catch {
    return null;
  }
}

function extractHostedUrl(markdown) {
  if (!markdown) return null;
  const candidates = [];
  const markdownLinks = /\[([^\]]{1,160})\]\(<?(https?:\/\/[^\s)>]+)>?(?:\s+[^)]*)?\)/gi;
  let match;
  while ((match = markdownLinks.exec(markdown)) !== null) {
    const url = cleanUrl(match[2]);
    if (!url) continue;
    const label = match[1].toLowerCase();
    const host = new URL(url).hostname.toLowerCase();
    const looksHosted = HOSTED_SUFFIXES.some((suffix) => host.endsWith(suffix));
    const looksLive = /live|demo|deploy|hosted|website|visit|web.?app|production|preview|open app|view app|site/i.test(label);
    if (looksHosted || looksLive) candidates.push({ url, score: looksLive ? 0 : 1 });
  }

  const referenceLinks = /^\s*\[([^\]]{1,160})\]:\s*<?(https?:\/\/\S+)>?/gim;
  while ((match = referenceLinks.exec(markdown)) !== null) {
    const url = cleanUrl(match[2]);
    if (!url) continue;
    const label = match[1].toLowerCase();
    const host = new URL(url).hostname.toLowerCase();
    const looksHosted = HOSTED_SUFFIXES.some((suffix) => host.endsWith(suffix));
    const looksLive = /live|demo|deploy|hosted|website|visit|web.?app|production|preview|app|site/i.test(label);
    if (looksHosted || looksLive) candidates.push({ url, score: looksLive ? 0 : 1 });
  }

  candidates.sort((a, b) => a.score - b.score);
  return candidates[0]?.url || null;
}

async function getReadmeHostedUrl(repo) {
  for (const filename of ["README.md", "readme.md", "README.MD"]) {
    try {
      const response = await fetch(
        `https://raw.githubusercontent.com/${GH_USER}/${encodeURIComponent(repo.name)}/${encodeURIComponent(repo.default_branch || "main")}/${filename}`,
        { next: { revalidate: 300 } }
      );
      if (response.ok) {
        const hostedUrl = extractHostedUrl(await response.text());
        if (hostedUrl) return hostedUrl;
        return null;
      }
    } catch {
      // Try the next common README filename.
    }
  }
  return null;
}

async function addHostedUrl(repo) {
  const homepage = typeof repo.homepage === "string" ? cleanUrl(repo.homepage) : null;
  const hostedUrl = homepage || await getReadmeHostedUrl(repo);
  return hostedUrl ? { ...repo, hostedUrl } : repo;
}

export async function GET() {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "portfolio-app",
  };

  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  try {
    const [profileRes, reposRes, eventsRes] = await Promise.all([
      fetch(`https://api.github.com/users/${GH_USER}`, { headers, cache: "no-store" }),
      fetch(`https://api.github.com/users/${GH_USER}/repos?sort=pushed&per_page=100`, { headers, cache: "no-store" }),
      fetch(`https://api.github.com/users/${GH_USER}/events/public?per_page=10`, { headers, cache: "no-store" }),
    ]);

    if (!profileRes.ok || !reposRes.ok) {
      const status = !reposRes.ok ? reposRes.status : profileRes.status;
      return NextResponse.json(
        { error: `GitHub API request failed (${status})` },
        { status: status === 403 || status === 429 ? 503 : 502 }
      );
    }

    const [profile, allRepos, events] = await Promise.all([
      profileRes.json(),
      reposRes.json(),
      eventsRes.ok ? eventsRes.json() : Promise.resolve([]),
    ]);

    const publicRepos = Array.isArray(allRepos) ? allRepos.filter((repo) => !repo.fork) : [];
    const repos = await Promise.all(publicRepos.map(addHostedUrl));

    return NextResponse.json({
      profile,
      repos,
      events: Array.isArray(events) ? events : [],
    }, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60" },
    });
  } catch {
    return NextResponse.json({ error: "Unable to contact GitHub API" }, { status: 502 });
  }
}
