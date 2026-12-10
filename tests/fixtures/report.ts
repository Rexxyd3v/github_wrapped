import type { WrappedReport } from '../../src/lib/types';

// Test fixture. This module is never imported by the application.
export const reportFixture: WrappedReport = {
  id: '00000000-0000-4000-8000-000000000001',
  version: 1,
  username: 'test-developer',
  name: 'Test Developer',
  avatarUrl: '',
  year: 2025,
  generatedAt: '2025-12-31T00:00:00Z',
  source: 'public',
  commits: 1284,
  pullRequests: 86,
  issues: 42,
  activeDays: 217,
  stars: 128,
  forks: 24,
  repositories: 18,
  languages: [
    { name: 'TypeScript', bytes: 64000, percentage: 64 },
    { name: 'Python', bytes: 24000, percentage: 24 },
    { name: 'Other', bytes: 12000, percentage: 12 },
  ],
  languageBasis: 'bytes',
  mostActiveRepo: { name: 'test-developer/test-api', contributions: 386 },
  calendar: Array.from({ length: 365 }, (_, i) => ({
    date: new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10),
    count: i % 7 < 4 ? ((i * 7) % 12) + 1 : 0,
  })),
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(
    (month, i) => ({ month, count: [76, 83, 110, 96, 124, 87, 105, 92, 119, 186, 108, 98][i] }),
  ),
  personality: {
    title: 'The steady shipper.',
    reason: 'Based on available activity patterns.',
  },
  notes: ['Public GitHub data can be incomplete.'],
};
