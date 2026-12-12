'use client';
import { useRef, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import { toPng } from 'html-to-image';
import { Button, Notice } from './ui';
import { Heatmap } from './heatmap';
import { formatMetric } from '@/lib/validation';
import type { WrappedReport } from '@/lib/types';

const palettes = {
  Lime: ['#b2ff25', '#11150b'],
  Violet: ['#c6a3ff', '#20122c'],
  Paper: ['#f4f2e9', '#1b1e15'],
} as const;
type Layout = 'Poster' | 'Headline' | 'Tiles';
function CardArt({
  report,
  layout,
  palette,
  format,
}: {
  report: WrappedReport;
  layout: Layout;
  palette: keyof typeof palettes;
  format: 'Story' | 'Square';
}) {
  const [paper, ink] = palettes[palette];
  return (
    <div
      className={`studio-art studio-${layout.toLowerCase()} studio-${format.toLowerCase()}`}
      style={{ '--studio-paper': paper, '--studio-ink': ink } as CSSProperties}
    >
      <header>
        {report.avatarUrl && (
          <Image src={report.avatarUrl} alt="" width={48} height={48} unoptimized />
        )}
        <span>@{report.username}</span>
        <strong>{report.year}</strong>
      </header>
      <h3>
        {layout === 'Headline'
          ? 'A year of\nshowing up.'
          : layout === 'Tiles'
            ? 'My year.\nMy code.'
            : 'BUILT\nDIFFERENT.'}
      </h3>
      <dl>
        <div className="studio-main-stat">
          <dt>Commits</dt>
          <dd>{formatMetric(report.commits)}</dd>
        </div>
        <div>
          <dt>Active days</dt>
          <dd>{formatMetric(report.activeDays)}</dd>
        </div>
        <div>
          <dt>Top language</dt>
          <dd>{report.languages[0]?.name ?? 'Unavailable'}</dd>
        </div>
      </dl>
      <Heatmap calendar={report.calendar} dark />
      <footer>
        <span>Git Wrapped</span>
        <span>
          {report.year} / {report.source === 'oauth' ? 'Authorized data' : 'Public data'}
        </span>
      </footer>
    </div>
  );
}
export function CardStudio({ report }: { report: WrappedReport }) {
  const [layout, setLayout] = useState<Layout>('Poster');
  const [palette, setPalette] = useState<keyof typeof palettes>('Lime');
  const [format, setFormat] = useState<'Story' | 'Square'>('Story');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const art = useRef<HTMLDivElement>(null);
  async function download() {
    if (!art.current) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      await document.fonts.ready;
      const images = Array.from(art.current.querySelectorAll('img'));
      await Promise.all(
        images.map((img) =>
          img.decode().catch(() => {
            throw new Error('Your avatar could not load. Please retry the export.');
          }),
        ),
      );
      const data = await toPng(art.current, {
        width: 540,
        height: format === 'Story' ? 960 : 540,
        pixelRatio: 2,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.href = data;
      link.download = `git-wrapped-${report.username}-${report.year}-${layout.toLowerCase()}-${format.toLowerCase()}.png`;
      link.click();
      setStatus(`Downloaded ${format === 'Story' ? '1080 × 1920' : '1080 × 1080'} PNG.`);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Could not export this card. Please retry.',
      );
    } finally {
      setBusy(false);
    }
  }
  const props = { report, layout, palette, format };
  return (
    <section className="card-studio" aria-labelledby="studio-title">
      <div className="studio-controls">
        <span className="eyebrow">Your personal edition</span>
        <h2 id="studio-title">Make it yours.</h2>
        <p>Choose a layout and color, then export your card.</p>
        <label htmlFor="studio-layout">Layout</label>
        <select
          id="studio-layout"
          value={layout}
          onChange={(e) => setLayout(e.target.value as Layout)}
          disabled={busy}
        >
          {['Poster', 'Headline', 'Tiles'].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        <fieldset>
          <legend>Color</legend>
          <div className="studio-palettes">
            {(Object.keys(palettes) as (keyof typeof palettes)[]).map((value) => (
              <button
                type="button"
                key={value}
                aria-pressed={palette === value}
                onClick={() => setPalette(value)}
                disabled={busy}
                style={{ background: palettes[value][0], color: palettes[value][1] }}
              >
                {value}
              </button>
            ))}
          </div>
        </fieldset>
        <label htmlFor="studio-format">Export size</label>
        <select
          id="studio-format"
          value={format}
          onChange={(e) => setFormat(e.target.value as 'Story' | 'Square')}
          disabled={busy}
        >
          <option value="Story">Story · 1080 × 1920</option>
          <option value="Square">Square · 1080 × 1080</option>
        </select>
        <Button onClick={download} disabled={busy}>
          {busy ? 'Exporting…' : 'Download PNG ↗'}
        </Button>
        {error && <Notice error>{error}</Notice>}
        <p role="status">{status}</p>
      </div>
      <div className="studio-preview">
        <CardArt {...props} />
      </div>
      <div className="studio-export" aria-hidden="true">
        <div ref={art} style={{ width: 540, height: format === 'Story' ? 960 : 540 }}>
          <CardArt {...props} />
        </div>
      </div>
    </section>
  );
}
