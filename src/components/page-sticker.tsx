type StickerKind =
  'build' | 'discover' | 'archive' | 'lock' | 'docs' | 'share' | 'terminal' | 'calendar' | 'pulse';
type Finish = 'wire' | 'ink' | 'violet';

const cutouts: Record<StickerKind, string> = {
  build: 'M7 6H42L57 19V38L49 46H6L2 38V12Z',
  discover: 'M5 17 16 6 37 3 55 12 60 26 50 42 29 47 9 42 2 29Z',
  archive: 'M4 12H16L22 5H43L47 12H55L60 18V43L55 47H7L2 42V18Z',
  lock: 'M19 4H43L54 13V29L45 42 31 48 15 41 6 30V13Z',
  docs: 'M7 3H38L53 17V44L48 48H7L3 42V8Z',
  share: 'M3 11 8 6H52L58 12V36L52 42H38L33 48 26 42H8L3 37Z',
  terminal: 'M2 13 9 6H53L59 12V36L52 44H9L2 37Z',
  calendar: 'M8 10H15V4H22V10H40V4H47V10H54L58 15V43L53 48H9L4 43V15Z',
  pulse:
    'M31 1 38 7 48 5 51 13 60 17 58 26 60 35 51 38 46 46 36 45 29 49 22 44 12 45 9 37 1 31 4 22 2 14 12 11 16 5 24 7Z',
};

const drawings: Record<StickerKind, React.ReactNode> = {
  build: (
    <>
      <path d="M13 18h10v-6m0 17h13l8-8h5M13 29h4m9 9h21" />
      <path d="M9 14h8v8H9zm10 11h8v8h-8zm25-8h8v8h-8z" fill="var(--sticker-paper)" />
      <path d="M13 38h6m20-26h8" opacity=".5" />
    </>
  ),
  discover: (
    <>
      <path d="M11 32c3-15 14-20 25-17 7 1 11 5 13 11M15 35c6-10 10-13 18-12 5 0 9 3 12 8M21 37c3-6 7-9 12-8 3 1 5 2 7 6" />
      <path d="m46 9 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="currentColor" />
      <circle cx="32" cy="36" r="2" fill="currentColor" />
    </>
  ),
  archive: (
    <>
      <path d="M11 19h40v20H11zM12 24h38M17 29h13m-13 5h8M27 12h12" />
      <path d="M39 28h7v7h-7z" fill="currentColor" />
    </>
  ),
  lock: (
    <>
      <path d="M23 22v-4a7 7 0 0 1 14 0v4M19 22h22v13H19zM30 28v3" />
      <path d="m12 14 2-2m33 0 2 2M28 42h4" opacity=".6" />
    </>
  ),
  docs: (
    <>
      <path d="M17 10h18l9 9v19H17zM35 10v9h9M22 23h14m-14 5h16m-16 5h11" />
      <path d="M12 20v21h24" opacity=".55" />
    </>
  ),
  share: (
    <>
      <path d="M12 14h20v19H12zM15 30l6-6 8 6m-10-9h1M35 24l13-11m-9 0h9v9" />
      <path d="M37 32h10" opacity=".5" />
    </>
  ),
  terminal: (
    <>
      <path d="M8 13h44v24H8zm0 6h44M15 25l5 3-5 3m19-6h7m-7 5h7" />
      <path className="sticker-cursor" d="M25 32h7" />
      <path d="M13 16h1m4 0h1m4 0h1" strokeWidth="2" />
    </>
  ),
  calendar: (
    <>
      <path d="M10 15h42v26H10zm0 7h42m-30 0v19m15-19v19m-27-10h42M18 8v8m26-8v8" />
      <path d="M25 25h9v4h-9zm15 9h9v4h-9zM13 34h6v4h-6z" fill="currentColor" stroke="none" />
    </>
  ),
  pulse: (
    <>
      <circle cx="30" cy="25" r="16" opacity=".45" />
      <path d="M11 26h8l4-8 5 16 6-19 4 11h12M30 5v4m0 32v4" />
      <path d="M13 13l3 3m28 19 3 3M47 13l-3 3M16 35l-3 3" opacity=".65" />
    </>
  ),
};

function PageSticker({ kind, finish }: { kind: StickerKind; finish: Finish }) {
  return (
    <span className="page-sticker" data-sticker={kind} data-finish={finish}>
      <svg viewBox="0 0 62 50" fill="none">
        <path
          className="sticker-cutout"
          d={cutouts[kind]}
          fill="var(--sticker-paper)"
          stroke="var(--sticker-edge)"
          strokeWidth="1.5"
        />
        <path
          className="sticker-seam"
          d={cutouts[kind]}
          transform="translate(3.72 3) scale(.88)"
          stroke="currentColor"
          strokeWidth=".7"
          strokeDasharray="1 2.2"
          opacity=".43"
        />
        <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {drawings[kind]}
        </g>
      </svg>
    </span>
  );
}

const finishes = ['wire', 'violet', 'ink'] as const;

export function StickerCluster({
  kinds,
  compact = false,
}: {
  kinds: readonly [StickerKind, StickerKind, StickerKind?];
  compact?: boolean;
}) {
  return (
    <span
      className={compact ? 'sticker-cluster sticker-cluster-compact' : 'sticker-cluster'}
      aria-hidden="true"
    >
      {kinds.map(
        (kind, index) => kind && <PageSticker key={kind} kind={kind} finish={finishes[index]} />,
      )}
    </span>
  );
}
