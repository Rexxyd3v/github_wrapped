import { Badge, ButtonLink, MetricCard } from './ui';
import { Heatmap } from './heatmap';
import type { WrappedReport } from '@/lib/types';
import { formatMetric } from '@/lib/validation';
export function PublicReport({ report, shareId }: { report: WrappedReport; shareId: string }) {
  return (
    <>
      <div className="page-heading public-heading">
        <div className="pill-row">
          <Badge>Public report</Badge>
          <Badge>{report.source === 'oauth' ? 'OAuth-authorized' : 'Public data'}</Badge>
        </div>
        <h1>
          A year of turning ideas
          <br />
          into pull requests.
        </h1>
        <p className="public-user">
          @{report.username} / {report.year}
        </p>
      </div>
      <div className="four-grid">
        <MetricCard
          label="Commits"
          value={formatMetric(report.commits)}
          note="Available in selected year"
        />
        <MetricCard
          label="Pull requests"
          value={formatMetric(report.pullRequests)}
          note="Opened in selected year"
        />
        <MetricCard
          label="Issues opened"
          value={formatMetric(report.issues)}
          note="In selected year"
        />
        <MetricCard
          label="Active days"
          value={formatMetric(report.activeDays)}
          note="From contribution calendar"
        />
      </div>
      <section className="card contribution-card">
        <h2>The contribution journey</h2>
        <Heatmap calendar={report.calendar} />
        <p className="field-help">
          {report.calendar.length
            ? `${report.year} · Available contribution activity`
            : 'Unavailable for this report’s data source.'}
        </p>
      </section>
      <div className="actions">
        <ButtonLink href={`/w/${shareId}/story`} arrow>
          Play the full story
        </ButtonLink>
        <ButtonLink href="/generate" secondary>
          Generate your own
        </ButtonLink>
      </div>
      <p className="field-help" style={{ marginTop: 24 }}>
        Shared by this developer. No private repository names or account credentials are displayed.
      </p>
      <details className="card source-notes">
        <summary>About this data</summary>
        <ul>
          {report.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </details>
    </>
  );
}
