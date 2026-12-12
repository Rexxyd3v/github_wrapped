import { describe, expect, it } from 'vitest';
import { metricChange, reportInsights } from '../src/lib/report-insights';
import { reportFixture } from './fixtures/report';

describe('report insights', () => {
  it('does not invent zeroes or infinite percentages for unavailable baselines', () => {
    expect(metricChange(null, 5)).toBe('Unavailable');
    expect(metricChange(8, null)).toBe('Unavailable');
    expect(metricChange(8, 0)).toBe('+8 from zero');
    expect(metricChange(0, 8)).toBe('−8 (−100%)');
    expect(metricChange(5, 5)).toBe('No change');
  });
  it('sorts dates and breaks streaks across missing days', () => {
    const result = reportInsights({
      ...reportFixture,
      calendar: [
        { date: '2025-01-05', count: 1 },
        { date: '2025-01-01', count: 2 },
        { date: '2025-01-02', count: 3 },
        { date: '2025-01-04', count: 0 },
      ],
    });
    expect(result.longest).toBe(2);
    expect(result.busiest).toBe('Thursday');
  });
  it('distinguishes a quiet calendar from an unavailable calendar', () => {
    expect(reportInsights({ ...reportFixture, calendar: [] }).longest).toBeNull();
    expect(
      reportInsights({ ...reportFixture, calendar: [{ date: '2025-01-01', count: 0 }] }).longest,
    ).toBe(0);
  });
  it('excludes the unfinished generation month from monthly increases', () => {
    const result = reportInsights({
      ...reportFixture,
      generatedAt: '2025-03-10T12:00:00Z',
      months: [
        { month: 'Jan', count: 10 },
        { month: 'Feb', count: 15 },
        { month: 'Mar', count: 200 },
      ],
    });
    expect(result.jump).toEqual({ from: 'Jan', to: 'Feb', delta: 5 });
  });
});
