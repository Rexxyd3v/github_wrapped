import { formatMetric } from '@/lib/validation';
import type { WrappedReport } from '@/lib/types';
export function Showcase({
  report,
  summary = false,
  downloadable = false,
}: {
  report: WrappedReport;
  summary?: boolean;
  downloadable?: boolean;
}) {
  return (
    <div
      className={`showcase ${summary ? 'violet-showcase' : ''} ${downloadable ? 'download-showcase' : ''}`}
    >
      <div className="showcase-top">
        <strong>{report.year}</strong>
        <span>{report.source === 'oauth' ? 'OAUTH-AUTHORIZED' : 'PUBLIC DATA'}</span>
      </div>
      <h2>
        {summary ? (
          report.personality?.title || 'Your year. Your code.'
        ) : (
          <>
            A year of
            <br />
            shipping.
          </>
        )}
      </h2>
      {summary && <p className="showcase-username">@{report.username}</p>}
      <div className={`showcase-number ${report.commits === null ? 'small-value' : ''}`}>
        {formatMetric(report.commits)}
      </div>
      <p className="showcase-kicker">
        {summary ? 'COMMITS IN YOUR YEAR' : 'COMMITS. COUNTLESS POSSIBILITIES.'}
      </p>
      <div className="showcase-language">
        <strong>{report.languages[0]?.name || 'Language data unavailable'}</strong>
        <strong>{report.languages[0] ? `${report.languages[0].percentage}%` : '—'}</strong>
      </div>
      <small>
        @{report.username} · Generated{' '}
        {new Date(report.generatedAt).toLocaleDateString('en-US', { timeZone: 'UTC' })}
      </small>
      {downloadable && (
        <div className="showcase-credit">
          <span className="brand-mark" /> Git Wrapped · Your year in code
        </div>
      )}
    </div>
  );
}
