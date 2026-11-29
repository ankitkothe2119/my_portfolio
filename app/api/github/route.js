import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const GH_USER = "ankitkothe2119";

async function githubFetch(url) {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "portfolio-app",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(url, {
    headers,
    cache: "no-store",
  });

  return response;
}

export async function GET() {
  try {
    const [profileRes, reposRes, eventsRes] = await Promise.all([
      githubFetch(`https://api.github.com/users/${GH_USER}`),
      githubFetch(`https://api.github.com/users/${GH_USER}/repos?sort=pushed&per_page=100`),
      githubFetch(`https://api.github.com/users/${GH_USER}/events/public?per_page=10`),
    ]);

    if (!profileRes.ok || !reposRes.ok) {
      const failed = !profileRes.ok ? profileRes : reposRes;
      const status = failed.status;

      let detail = "";
      try {
        detail = (await failed.json())?.message || "";
      } catch {}

      return NextResponse.json(
        {
          error: `GitHub request failed (${status})`,
          detail,
          tokenConfigured: Boolean(process.env.GITHUB_TOKEN),
        },
        {
          status: status === 403 || status === 429 ? 503 : 502,
          headers: { "Cache-Control": "no-store, max-age=0" },
        }
      );
    }

    const [profile, allRepos, events] = await Promise.all([
      profileRes.json(),
      reposRes.json(),
      eventsRes.ok ? eventsRes.json() : Promise.resolve([]),
    ]);

    return NextResponse.json(
      {
        profile,
        repos: Array.isArray(allRepos) ? allRepos.filter((repo) => !repo.fork) : [],
        events: Array.isArray(events) ? events : [],
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to contact GitHub API", tokenConfigured: Boolean(process.env.GITHUB_TOKEN) },
      { status: 502, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
