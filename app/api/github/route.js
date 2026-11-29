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
      const status =
