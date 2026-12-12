'use client';
import { useId, useState, type CSSProperties } from 'react';
import type { WrappedReport } from '@/lib/types';

export function Heatmap({
  calendar,
  dark = false,
  showMonths = false,
  interactive = false,
}: {
  calendar: WrappedReport['calendar'];
  dark?: boolean;
  showMonths?: boolean;
  interactive?: boolean;
}) {
  const id = useId();
  const [month, setMonth] = useState('all');
  const [selected, setSelected] = useState('');
  const [focused, setFocused] = useState(0);
  if (!calendar.length)
    return <p className="muted">Contribution calendar unavailable for this data source.</p>;
  const months = [...new Set(calendar.map((day) => day.date.slice(0, 7)))];
  const visible = month === 'all' ? calendar : calendar.filter((day) => day.date.startsWith(month));
  const offset = new Date(`${visible[0].date}T00:00:00Z`).getUTCDay();
  const weeks = month === 'all' ? Math.ceil((offset + visible.length) / 7) : 6;
  const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
  const day = calendar.find((day) => day.date === selected);
  const level = (count: number) =>
    count === 0 ? 0 : count < 3 ? 1 : count < 7 ? 2 : count < 12 ? 3 : 4;
  return (
    <div
      className={`heatmap-wrap ${dark ? 'heatmap-dark' : ''} ${interactive ? 'heat-interactive' : ''}`}
      style={{ '--calendar-weeks': weeks } as CSSProperties}
    >
      {interactive && (
        <div className="heat-toolbar">
          <label htmlFor={id}>View month</label>
          <select
            id={id}
            value={month}
            onChange={(event) => {
              setMonth(event.target.value);
              setFocused(0);
              setSelected('');
            }}
          >
            <option value="all">Full year</option>
            {months.map((value) => (
              <option key={value} value={value}>
                {new Date(`${value}-01T00:00:00Z`).toLocaleDateString('en-US', {
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'UTC',
                })}
              </option>
            ))}
          </select>
        </div>
      )}
      {showMonths && (
        <div className="heat-months" aria-hidden="true">
          {visible.map(({ date }, index) =>
            date.endsWith('-01') ? (
              <span key={date} style={{ gridColumn: Math.floor((offset + index) / 7) + 1 }}>
                {monthFormat.format(new Date(`${date}T00:00:00Z`))}
              </span>
            ) : null,
          )}
        </div>
      )}
      <div className="heat-scroll">
        <div
          className="heatmap"
          role={interactive ? 'group' : 'img'}
          aria-label={`Contribution calendar with ${visible.filter((day) => day.count > 0).length} active days`}
        >
          {Array.from({ length: offset }, (_, i) => (
            <span key={`blank-${i}`} className="heat-empty" />
          ))}
          {visible.map((item, index) =>
            interactive ? (
              <button
                key={item.date}
                type="button"
                className={`heat-day heat-${level(item.count)}`}
                title={`${item.date}: ${item.count} contributions`}
                aria-label={`${item.date}: ${item.count} contributions`}
                aria-pressed={selected === item.date}
                tabIndex={index === Math.min(focused, visible.length - 1) ? 0 : -1}
                onFocus={() => setFocused(index)}
                onClick={() => setSelected(item.date)}
                onKeyDown={(event) => {
                  const shifts: Record<string, number> = {
                    ArrowRight: 7,
                    ArrowLeft: -7,
                    ArrowDown: 1,
                    ArrowUp: -1,
                  };
                  if (!(event.key in shifts) && event.key !== 'Home' && event.key !== 'End') return;
                  event.preventDefault();
                  event.stopPropagation();
                  const next =
                    event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? visible.length - 1
                        : Math.max(0, Math.min(visible.length - 1, index + shifts[event.key]));
                  (
                    event.currentTarget.parentElement?.querySelectorAll('button')[
                      next
                    ] as HTMLButtonElement
                  )?.focus();
                }}
              />
            ) : (
              <span
                key={item.date}
                className={`heat-day heat-${level(item.count)}`}
                title={`${item.date}: ${item.count} contributions`}
              />
            ),
          )}
        </div>
      </div>
      <div className="heat-legend">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={`heat-day heat-${i}`} />
        ))}
        <span>More</span>
      </div>
      {interactive && (
        <p className="heat-detail" aria-live="polite">
          {day
            ? `${day.date} · ${day.count.toLocaleString()} contributions`
            : 'Select a day. Use arrow keys to explore; Enter to select.'}
        </p>
      )}
    </div>
  );
}
