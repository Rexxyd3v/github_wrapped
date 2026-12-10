import type { CSSProperties } from 'react';
import type { WrappedReport } from '@/lib/types';

export function Heatmap({
  calendar,
  dark = false,
  showMonths = false,
}: {
  calendar: WrappedReport['calendar'];
  dark?: boolean;
  showMonths?: boolean;
}) {
  if (!calendar.length)
    return <p className="muted">Contribution calendar unavailable for this data source.</p>;
  const offset = new Date(`${calendar[0].date}T00:00:00Z`).getUTCDay();
  const weeks = Math.max(53, Math.ceil((offset + calendar.length) / 7));
  const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
  return (
    <div
      className={`heatmap-wrap ${dark ? 'heatmap-dark' : ''}`}
      style={{ '--calendar-weeks': weeks } as CSSProperties}
    >
      {showMonths && (
        <div className="heat-months" aria-hidden="true">
          {calendar.map(({ date }, index) =>
            date.endsWith('-01') ? (
              <span key={date} style={{ gridColumn: Math.floor((offset + index) / 7) + 1 }}>
                {monthFormat.format(new Date(`${date}T00:00:00Z`))}
              </span>
            ) : null,
          )}
        </div>
      )}
      <div
        className="heatmap"
        role="img"
        aria-label={`Contribution calendar with ${calendar.filter((d) => d.count > 0).length} active days`}
      >
        {Array.from({ length: offset }, (_, i) => (
          <span key={`blank-${i}`} className="heat-empty" />
        ))}
        {calendar.map((day) => (
          <span
            key={day.date}
            className={`heat-day heat-${day.count === 0 ? 0 : day.count < 3 ? 1 : day.count < 7 ? 2 : day.count < 12 ? 3 : 4}`}
            title={`${day.date}: ${day.count} contributions`}
          />
        ))}
      </div>
      <div className="heat-legend">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={`heat-day heat-${i}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
