import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const GH_USER = "ankitkothe2119";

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
      const status = reposRes.status || profileRes.status;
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

    return NextResponse.json({
      profile,
      repos: Array.isArray(allRepos) ? allRepos.filter((repo) => !repo.fork) : [],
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
