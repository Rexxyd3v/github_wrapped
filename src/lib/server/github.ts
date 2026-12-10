import 'server-only';
import { randomUUID } from 'node:crypto';
import { AppError } from '../errors';
import type { WrappedReport } from '../types';
import { derivePersonality } from '../validation';
import { storageConfigured } from './database';
import { reportsRepository } from './repository';
import { decryptToken } from './security';

const API = 'https://api.github.com';
export type Fetcher = typeof fetch;
interface Profile {
  login: string;
  name: string | null;
  avatar_url: string;
  type: string;
}
interface Repo {
  name: string;
  full_name: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  created_at: string;
  fork: boolean;
}
interface SearchCount {
  total_count: number;
  incomplete_results: boolean;
}
interface GraphData {
  errors?: { message: string }[];
  data?: {
    user: null | {
      contributionsCollection: {
        totalCommitContributions: number;
        totalPullRequestContributions: number;
        totalIssueContributions: number;
        contributionCalendar: {
          weeks: { contributionDays: { date: string; contributionCount: number }[] }[];
        };
        commitContributionsByRepository: {
          repository: { nameWithOwner: string; isPrivate: boolean };
          contributions: { totalCount: number };
        }[];
      };
      repositories: {
        totalCount: number;
        nodes: {
          nameWithOwner: string;
          createdAt: string;
          isFork: boolean;
          stargazerCount: number;
          forkCount: number;
          languages: { edges: { size: number; node: { name: string } }[] };
        }[];
      };
    };
  };
}
const QUERY = `query Wrapped($login:String!,$from:DateTime!,$to:DateTime!) {
 user(login:$login) {
  contributionsCollection(from:$from,to:$to) {
   totalCommitContributions totalPullRequestContributions totalIssueContributions
   contributionCalendar { weeks { contributionDays { date contributionCount } } }
   commitContributionsByRepository(maxRepositories:100) { repository { nameWithOwner isPrivate } contributions { totalCount } }
  }
  repositories(first:100,privacy:PUBLIC,ownerAffiliations:[OWNER],orderBy:{field:UPDATED_AT,direction:DESC}) {
   totalCount nodes { nameWithOwner createdAt isFork stargazerCount forkCount languages(first:10,orderBy:{field:SIZE,direction:DESC}) { edges { size node { name } } } }
  }
 }
}`;

async function github<T>(
  path: string,
  token?: string,
  init?: RequestInit,
  fetcher: Fetcher = fetch,
): Promise<T> {
  const response = await fetcher(`${API}${path}`, {
    ...init,
    cache: 'no-store',
    signal: AbortSignal.timeout(18_000),
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'GitHub-Developer-Wrapped',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  if (response.status === 404)
    throw new AppError(
      'We couldn’t find that developer. Check the GitHub username.',
      404,
      'NOT_FOUND',
    );
  if (response.status === 403 || response.status === 429) {
    const reset = response.headers.get('x-ratelimit-reset');
    throw new AppError(
      'GitHub needs a moment. Its API limit was reached; try again after the limit resets.',
      429,
      'GITHUB_RATE_LIMIT',
      reset ? new Date(Number(reset) * 1000).toISOString() : undefined,
    );
  }
  if (response.status === 401)
    throw new AppError(
      'GitHub authorization has expired. Reconnect your account or use public data.',
      401,
      'GITHUB_AUTH',
    );
  if (!response.ok)
    throw new AppError(
      'GitHub could not complete this request. Please try again.',
      502,
      'GITHUB_UNAVAILABLE',
    );
  return response.json() as Promise<T>;
}

export async function authorizedToken(userId: string) {
  const encrypted = await reportsRepository().getCredential(userId);
  if (!encrypted)
    throw new AppError('Reconnect GitHub to generate an authorized report.', 401, 'GITHUB_AUTH');
  return decryptToken(encrypted);
}

function distribution(entries: Record<string, number>) {
  const total = Object.values(entries).reduce((a, b) => a + b, 0);
  return Object.entries(entries)
    .sort((a, b) => b[1] - a[1])
    .map(([name, bytes]) => ({
      name,
      bytes,
      percentage: total ? Math.round((bytes / total) * 1000) / 10 : 0,
    }));
}

export async function buildReport(
  username: string,
  year: number,
  token?: string,
  authorized = false,
  fetcher: Fetcher = fetch,
): Promise<WrappedReport> {
  const profile = await github<Profile>(
    `/users/${encodeURIComponent(username)}`,
    token,
    undefined,
    fetcher,
  );
  if (profile.type !== 'User')
    throw new AppError(
      'Enter an individual developer’s username. Organization reports are not supported yet.',
    );
  const start = `${year}-01-01T00:00:00Z`;
  const end = new Date(Math.min(Date.UTC(year + 1, 0, 1) - 1000, Date.now())).toISOString();
  const report: WrappedReport = {
    id: randomUUID(),
    version: 1,
    username: profile.login,
    name: profile.name || profile.login,
    avatarUrl: profile.avatar_url,
    year,
    generatedAt: new Date().toISOString(),
    source: authorized ? 'oauth' : 'public',
    commits: null,
    pullRequests: null,
    issues: null,
    activeDays: null,
    stars: null,
    forks: null,
    repositories: null,
    languages: [],
    languageBasis: 'bytes',
    mostActiveRepo: null,
    calendar: [],
    months: [],
    personality: null,
    notes: [],
  };
  if (token) {
    const graph = await github<GraphData>(
      '/graphql',
      token,
      {
        method: 'POST',
        body: JSON.stringify({
          query: QUERY,
          variables: { login: profile.login, from: start, to: end },
        }),
      },
      fetcher,
    );
    if (graph.errors?.length || !graph.data?.user)
      throw new AppError(
        'GitHub couldn’t return complete contribution data. Try again or generate a public-data report without authorization.',
        502,
        'GITHUB_GRAPHQL',
      );
    const { contributionsCollection: c, repositories } = graph.data.user;
    report.commits = c.totalCommitContributions;
    report.pullRequests = c.totalPullRequestContributions;
    report.issues = c.totalIssueContributions;
    report.calendar = c.contributionCalendar.weeks
      .flatMap((w) => w.contributionDays)
      .filter((d) => d.date >= start.slice(0, 10) && d.date <= end.slice(0, 10))
      .map((d) => ({ date: d.date, count: d.contributionCount }));
    report.activeDays = report.calendar.filter((d) => d.count > 0).length;
    const months = Array.from({ length: 12 }, (_, i) => ({
      month: new Date(Date.UTC(year, i, 1)).toLocaleString('en-US', {
        month: 'short',
        timeZone: 'UTC',
      }),
      count: 0,
    }));
    for (const day of report.calendar) months[Number(day.date.slice(5, 7)) - 1].count += day.count;
    report.months = months;
    const top = c.commitContributionsByRepository
      .filter((r) => !r.repository.isPrivate)
      .sort((a, b) => b.contributions.totalCount - a.contributions.totalCount)[0];
    report.mostActiveRepo = top
      ? { name: top.repository.nameWithOwner, contributions: top.contributions.totalCount }
      : null;
    const repos = repositories.nodes.filter((r) => r.createdAt <= end);
    report.repositories = repos.length;
    report.stars = repos.reduce((n, r) => n + r.stargazerCount, 0);
    report.forks = repos.reduce((n, r) => n + r.forkCount, 0);
    const langs: Record<string, number> = {};
    for (const repo of repos.filter((r) => !r.isFork))
      for (const edge of repo.languages.edges)
        langs[edge.node.name] = (langs[edge.node.name] || 0) + edge.size;
    report.languages = distribution(langs);
    report.notes.push(
      'Commits follow GitHub contribution rules, including default-branch and author-identity requirements. Contribution-calendar activity includes several contribution types; monthly totals are contributions, not commits.',
    );
    report.notes.push(
      'Repository count, stars, forks, and language sizes are current snapshots of up to 100 public owned repositories created by the selected year, not historical year-end totals. Languages include up to 10 per non-fork repository.',
    );
    if (repositories.totalCount > 100)
      report.notes.push(
        `This account has ${repositories.totalCount} public repositories. Repository summaries cover the 100 most recently updated repositories returned by GitHub, filtered by creation year.`,
      );
    if (authorized)
      report.notes.push(
        'OAuth-authorized report. Authorization uses identity scopes only; private repository content is not requested. Private repository names are excluded.',
      );
  } else {
    report.languageBasis = 'repository-count';
    report.notes.push(
      'Public REST report. Contribution calendars, active-day counts, monthly activity, and the most active repository need authenticated GraphQL access and are unavailable here.',
    );
    const range = `${year}-01-01..${end.slice(0, 10)}`;
    const searches = [
      {
        key: 'commits' as const,
        path: `/search/commits?q=${encodeURIComponent(`author:${profile.login} author-date:${range}`)}&per_page=1`,
      },
      {
        key: 'pullRequests' as const,
        path: `/search/issues?q=${encodeURIComponent(`author:${profile.login} type:pr created:${range}`)}&per_page=1`,
      },
      {
        key: 'issues' as const,
        path: `/search/issues?q=${encodeURIComponent(`author:${profile.login} type:issue created:${range}`)}&per_page=1`,
      },
    ];
    for (const search of searches) {
      try {
        const data = await github<SearchCount>(search.path, undefined, undefined, fetcher);
        if (data.incomplete_results)
          report.notes.push(
            `${search.key}: GitHub returned incomplete search results, so the metric is unavailable.`,
          );
        else report[search.key] = data.total_count;
      } catch (error) {
        if (error instanceof AppError && error.code === 'GITHUB_RATE_LIMIT') throw error;
        report.notes.push(`${search.key}: GitHub could not provide this metric.`);
      }
    }
    const all: Repo[] = [];
    for (let page = 1; page <= 3; page++) {
      const repos = await github<Repo[]>(
        `/users/${encodeURIComponent(profile.login)}/repos?per_page=100&page=${page}&sort=updated&type=owner`,
        undefined,
        undefined,
        fetcher,
      );
      all.push(...repos);
      if (repos.length < 100) break;
      if (page === 3)
        report.notes.push(
          'Repository summaries are limited to the 300 most recently updated public owned repositories.',
        );
    }
    const repos = all.filter((r) => r.created_at <= end);
    report.repositories = repos.length;
    report.stars = repos.reduce((n, r) => n + r.stargazers_count, 0);
    report.forks = repos.reduce((n, r) => n + r.forks_count, 0);
    const langs: Record<string, number> = {};
    for (const repo of repos.filter((r) => !r.fork && r.language))
      langs[repo.language!] = (langs[repo.language!] || 0) + 1;
    report.languages = distribution(langs);
    report.notes.push(
      'Commit totals use GitHub commit search by author date and may differ from the contribution graph. Repository, star, and fork counts are current snapshots filtered by repository creation year. Language percentages count non-fork repositories by primary language, not bytes or coding time.',
    );
  }
  report.personality = derivePersonality(report.activeDays, report.commits);
  if (year === new Date().getUTCFullYear())
    report.notes.push(
      'This year is still in progress. Statistics run from January 1 through the generation time, in UTC.',
    );
  return report;
}

const cache = new Map<string, { report: WrappedReport; expires: number }>();
export async function generateReport(
  username: string,
  year: number,
  token?: string,
  authorized = false,
  regenerate = false,
) {
  const key = `v1:${username.toLowerCase()}:${year}`;
  // OAuth reports never enter a shared cache.
  if (!authorized && !regenerate) {
    if (storageConfigured()) {
      const data = await reportsRepository().cached(key);
      if (data) return data;
    }
    const hit = cache.get(key);
    if (hit && hit.expires > Date.now()) return hit.report;
  }
  const report = await buildReport(username, year, token, authorized);
  if (!authorized) {
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(key, { report, expires: Date.now() + 3600_000 });
    if (storageConfigured()) await reportsRepository().cache(key, report);
  }
  return report;
}
