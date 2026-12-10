import { describe, it, expect, vi } from 'vitest';
import { buildReport } from '@/lib/server/github';
import type { Fetcher } from '@/lib/server/github';

const profile = (login = 'someone') => ({ login, name: 'Someone', avatar_url: '', type: 'User' });
function mockRest(login = 'someone', incomplete = false): Fetcher {
  return vi.fn(async (url: string | URL | Request) => {
    const path = String(url);
    if (path.includes('/search/'))
      return Response.json({ total_count: 7, incomplete_results: incomplete });
    if (path.includes('/repos?'))
      return Response.json([
        {
          name: 'old',
          created_at: '2020-01-01T00:00:00Z',
          language: 'Rust',
          fork: false,
          stargazers_count: 4,
          forks_count: 2,
        },
        {
          name: 'future',
          created_at: '2026-01-01T00:00:00Z',
          language: 'Python',
          fork: false,
          stargazers_count: 99,
          forks_count: 9,
        },
      ]);
    return Response.json(profile(login));
  }) as unknown as Fetcher;
}
describe('honest GitHub statistics', () => {
  it('keeps separate developers separate and preserves unavailable REST statistics', async () => {
    const a = await buildReport('alice', 2025, undefined, false, mockRest('alice'));
    const b = await buildReport('bob', 2025, undefined, false, mockRest('bob'));
    expect(a.username).toBe('alice');
    expect(b.username).toBe('bob');
    expect(a.id).not.toBe(b.id);
    expect(a.activeDays).toBeNull();
    expect(a.mostActiveRepo).toBeNull();
    expect(a.calendar).toEqual([]);
    expect(a.months).toEqual([]);
    expect(a.personality).toBeNull();
    expect(a.commits).toBe(7);
    expect(a.stars).toBe(4);
    expect(a.repositories).toBe(1);
    expect(a.languageBasis).toBe('repository-count');
    expect(a.languages[0].name).toBe('Rust');
  });
  it('marks incomplete GitHub search results unavailable', async () => {
    const r = await buildReport('someone', 2025, undefined, false, mockRest('someone', true));
    expect(r.commits).toBeNull();
    expect(r.issues).toBeNull();
    expect(r.notes.some((n) => n.includes('incomplete'))).toBe(true);
  });
  it('propagates rate limits with the API reset time', async () => {
    const fetcher = vi.fn(
      async () => new Response('', { status: 403, headers: { 'x-ratelimit-reset': '1800000000' } }),
    ) as unknown as Fetcher;
    await expect(buildReport('someone', 2025, undefined, false, fetcher)).rejects.toMatchObject({
      status: 429,
      code: 'GITHUB_RATE_LIMIT',
      retryAt: new Date(1800000000 * 1000).toISOString(),
    });
  });
  it('does not report private repository names from authorized GraphQL data', async () => {
    const fetcher = vi.fn(async (url: string | URL | Request) =>
      String(url).endsWith('/graphql')
        ? Response.json({
            data: {
              user: {
                contributionsCollection: {
                  totalCommitContributions: 2,
                  totalPullRequestContributions: 1,
                  totalIssueContributions: 0,
                  contributionCalendar: {
                    weeks: [{ contributionDays: [{ date: '2025-01-01', contributionCount: 2 }] }],
                  },
                  commitContributionsByRepository: [
                    {
                      repository: { nameWithOwner: 'someone/secret', isPrivate: true },
                      contributions: { totalCount: 90 },
                    },
                    {
                      repository: { nameWithOwner: 'someone/public', isPrivate: false },
                      contributions: { totalCount: 2 },
                    },
                  ],
                },
                repositories: { totalCount: 0, nodes: [] },
              },
            },
          })
        : Response.json(profile()),
    ) as unknown as Fetcher;
    const r = await buildReport('someone', 2025, 'test-token', true, fetcher);
    expect(r.source).toBe('oauth');
    expect(r.activeDays).toBe(1);
    expect(r.mostActiveRepo?.name).toBe('someone/public');
    expect(JSON.stringify(r)).not.toContain('someone/secret');
    expect(r.months[0].count).toBe(2);
  });
});
