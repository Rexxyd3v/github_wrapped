import type { WrappedReport } from './types';

export function metricChange(current: number | null, previous: number | null) {
  if (current === null || previous === null) return 'Unavailable';
  const delta = current - previous;
  if (!delta) return 'No change';
  const sign = delta > 0 ? '+' : '−';
  return previous === 0
    ? `${sign}${Math.abs(delta).toLocaleString()} from zero`
    : `${sign}${Math.abs(delta).toLocaleString()} (${sign}${Math.round(Math.abs(delta / previous) * 100)}%)`;
}

export function reportInsights(report: WrappedReport) {
  const days = [...report.calendar].sort((a, b) => a.date.localeCompare(b.date));
  let streak = 0,
    longest = 0,
    last = '';
  const weekdays = Array<number>(7).fill(0);
  for (const day of days) {
    const time = Date.parse(`${day.date}T00:00:00Z`);
    if (!Number.isFinite(time)) continue;
    if (day.count > 0) {
      streak = last && time - Date.parse(`${last}T00:00:00Z`) === 86400000 ? streak + 1 : 1;
      longest = Math.max(longest, streak);
    } else streak = 0;
    last = day.date;
    weekdays[new Date(time).getUTCDay()] += day.count;
  }
  const max = Math.max(...weekdays);
  const weekday = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const busiest = max
    ? weekdays.flatMap((count, i) => (count === max ? [weekday[i]] : [])).join(' / ')
    : 'No activity';
  let jump: { from: string; to: string; delta: number } | null = null;
  const cutoff = new Date(report.generatedAt);
  const completeMonths = report.months.filter(
    (_, i) => report.year < cutoff.getUTCFullYear() || i < cutoff.getUTCMonth(),
  );
  for (let i = 1; i < completeMonths.length; i++) {
    const delta = completeMonths[i].count - completeMonths[i - 1].count;
    if (delta > (jump?.delta ?? 0))
      jump = { from: completeMonths[i - 1].month, to: completeMonths[i].month, delta };
  }
  return {
    longest: days.length ? longest : null,
    busiest: days.length ? busiest : 'Unavailable',
    jump,
  };
}
