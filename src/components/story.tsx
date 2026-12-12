'use client';
import { useEffect, useCallback, useState, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import Image from 'next/image';
import Link from 'next/link';
import { X, ArrowRight, ArrowLeft, FolderGit2, Code2, Trophy } from 'lucide-react';
import type { WrappedReport } from '@/lib/types';
import { Brand, ButtonLink } from './ui';
import { Heatmap } from './heatmap';
import { useMusicMotion } from './use-music-motion';
import { StickerCluster } from './page-sticker';
import { StarAccents } from './star-sticker';
import { formatMetric } from '@/lib/validation';

const chapterStickers = [
  ['discover', 'calendar'],
  ['pulse', 'build'],
  ['terminal', 'docs'],
  ['build', 'archive'],
  ['terminal', 'discover'],
  ['calendar', 'pulse'],
  ['pulse', 'calendar'],
  ['docs', 'share'],
  ['archive', 'share'],
] as const;

const chapterSeconds = 12;
const soundtracks = [
  { title: 'Turning Pages', src: '/audio/turning_pages-wrapped-in-wool-448306.mp3' },
  { title: 'Old School Groove', src: '/audio/alex-morgan-boom-bap-old-school-groove-573879.mp3' },
] as const;

function StoryAvatar({
  avatarUrl,
  username,
  prominent = false,
}: Pick<WrappedReport, 'avatarUrl' | 'username'> & { prominent?: boolean }) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const size = prominent ? 256 : 64;

  return (
    <span className="story-avatar">
      {avatarUrl && avatarUrl !== failedUrl ? (
        <Image
          src={avatarUrl}
          alt={prominent ? `GitHub avatar for @${username}` : ''}
          width={size}
          height={size}
          loading="eager"
          unoptimized
          onError={() => setFailedUrl(avatarUrl)}
        />
      ) : (
        <span aria-hidden="true">{username.slice(0, 2).toUpperCase()}</span>
      )}
    </span>
  );
}

export function Story({
  report,
  summaryHref,
  exitHref = '/',
}: {
  report: WrappedReport;
  summaryHref: string;
  exitHref?: string;
}) {
  const [{ chapter, direction }, setScene] = useState({ chapter: 0, direction: 'forward' });
  const changeChapter = useCallback((value: number) => {
    setScene((previous) =>
      value === previous.chapter
        ? previous
        : {
            chapter: value,
            direction: value < previous.chapter ? 'backward' : 'forward',
          },
    );
  }, []);
  const scope = useRef<HTMLElement>(null);
  const soundtrack = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(false);
  const [soundError, setSoundError] = useState(false);
  const [beatSync, setBeatSync] = useState(true);
  const { connect, lastBeat } = useMusicMotion(soundtrack, scope, sound && beatSync);
  const autoNext = playing && chapter < 8;
  const go = useCallback(
    (next: number) => {
      const value = Math.min(8, Math.max(0, next));
      changeChapter(value);
      const url = new URL(window.location.href);
      url.searchParams.set('chapter', String(value + 1));
      window.history.replaceState(null, '', url);
    },
    [changeChapter],
  );
  useEffect(() => {
    const readChapter = () => {
      const value = Number(new URLSearchParams(window.location.search).get('chapter'));
      changeChapter(Number.isInteger(value) && value >= 1 && value <= 9 ? value - 1 : 0);
    };
    readChapter();
    window.addEventListener('popstate', readChapter);
    return () => window.removeEventListener('popstate', readChapter);
  }, [changeChapter]);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPlaying(!preference.matches);
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    if (!autoNext) return;
    let beatTimer: ReturnType<typeof setInterval> | undefined;
    const timer = window.setTimeout(() => {
      if (!sound || !beatSync) {
        go(chapter + 1);
        return;
      }
      const readyAt = performance.now();
      beatTimer = setInterval(() => {
        if (lastBeat.current >= readyAt || performance.now() - readyAt >= 1200) {
          clearInterval(beatTimer);
          go(chapter + 1);
        }
      }, 50);
    }, chapterSeconds * 1000);
    const pauseWhenHidden = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () => {
      window.clearTimeout(timer);
      clearInterval(beatTimer);
      document.removeEventListener('visibilitychange', pauseWhenHidden);
    };
  }, [autoNext, chapter, go, sound, beatSync, lastBeat]);

  async function playSoundtrack(audio: HTMLAudioElement) {
    setSoundError(false);
    try {
      try {
        await connect();
      } catch {
        setBeatSync(false);
      }
      audio.volume = 0.45;
      await audio.play();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setSoundError(true);
    }
  }

  function toggleSound() {
    const audio = soundtrack.current;
    if (!audio) return;
    if (audio.paused) void playSoundtrack(audio);
    else audio.pause();
  }

  function changeSoundtrack(src: string) {
    const audio = soundtrack.current;
    if (!audio) return;
    const wasPlaying = !audio.paused;
    setSoundError(false);
    setSound(false);
    audio.src = src;
    if (wasPlaying) void playSoundtrack(audio);
  }
  useGSAP(
    () => {
      const number = scope.current?.querySelector('[data-story-counter]');
      const commits = report.commits;
      if (!number || commits === null) return;
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const counter = { value: 0 };
        gsap.to(counter, {
          value: commits,
          duration: 0.9,
          ease: 'power2.out',
          onUpdate: () => {
            number.textContent = formatMetric(Math.round(counter.value));
          },
        });
        return () => {
          number.textContent = formatMetric(commits);
        };
      });
      return () => media.revert();
    },
    { scope, dependencies: [chapter, report.commits], revertOnUpdate: true },
  );
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        /INPUT|SELECT|TEXTAREA/.test((event.target as HTMLElement).tagName)
      )
        return;
      if ((event.target as HTMLElement).closest('.heat-interactive')) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        go(chapter + 1);
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        go(chapter - 1);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chapter, go]);
  const peak = report.months.reduce<{ month: string; count: number } | null>(
    (best, m) => (m.count > (best?.count || 0) ? m : best),
    null,
  );
  const topLanguage = report.languages[0];
  const hasCalendar = report.calendar.length > 0;
  const chapters = [
    {
      eyebrow: 'Your year in code',
      title: `${report.year}.\nYou showed up.`,
      copy: 'A year of curiosity, commits, and things that finally worked.',
    },
    {
      eyebrow: 'Every commit counts',
      title: formatMetric(report.commits),
      copy:
        report.commits === null
          ? 'GitHub could not provide a reliable commit count for this report.'
          : report.commits === 0
            ? 'No available commits were found for this period. A quiet year is still a year.'
            : 'Small changes. A lasting impact.\nCommits available for the selected year.',
    },
    {
      eyebrow: 'Your coding palette',
      title: topLanguage?.name || 'No language data.',
      copy:
        report.languageBasis === 'bytes'
          ? 'Current repository language distribution by code size. Not time spent coding.'
          : 'Current primary languages by repository count. Not time spent coding.',
    },
    {
      eyebrow: 'Where you built',
      title: report.mostActiveRepo?.name.split('/').pop() || 'More to your story.',
      copy: report.mostActiveRepo
        ? `${report.mostActiveRepo.contributions.toLocaleString()} available commit contributions to ${report.mostActiveRepo.name}.`
        : 'The most active repository is unavailable for this data source or no commit contributions were found.',
    },
    {
      eyebrow: 'Your coding personality',
      title: report.personality?.title || 'Beyond the numbers.',
      copy:
        report.personality?.reason ||
        'There isn’t enough available activity to describe a contribution pattern. Your work is more than a number.',
    },
    {
      eyebrow: 'Your momentum peaked',
      title: peak?.month || (report.months.length ? 'A quiet year.' : 'The unseen work.'),
      copy: peak
        ? `${peak.count.toLocaleString()} contributions in your most active month. Calendar totals include several activity types.`
        : report.months.length
          ? 'No available contributions were recorded this year.'
          : 'Monthly activity isn’t available for this data source. The work behind the scenes still matters.',
    },
    {
      eyebrow: 'One day at a time',
      title: report.activeDays === null ? 'Every chapter counts.' : `${report.activeDays} days`,
      copy:
        report.activeDays === null
          ? 'A contribution calendar needs authenticated GitHub GraphQL access. This report uses public REST data.'
          : 'Days with at least one available contribution. You kept coming back to build.',
    },
    {
      eyebrow: 'The little wins add up',
      title: 'Built.\nReviewed.\nRepeated.',
      copy: 'Milestones based only on available activity.',
    },
    {
      eyebrow: 'That was your year',
      title: 'Keep\nbuilding.',
      copy: 'Your code made a mark. Here’s to what you create next.',
    },
  ];
  const current = chapters[chapter];
  const monthNames: Record<string, string> = {
    Jan: 'January',
    Feb: 'February',
    Mar: 'March',
    Apr: 'April',
    May: 'May',
    Jun: 'June',
    Jul: 'July',
    Aug: 'August',
    Sep: 'September',
    Oct: 'October',
    Nov: 'November',
    Dec: 'December',
  };
  return (
    <main
      ref={scope}
      id="main"
      className="story-page immersive-story"
      data-chapter={chapter + 1}
      onFocusCapture={(event) => {
        if (event.target.matches(':focus-visible') && !event.target.closest('.story-playback')) {
          setPlaying(false);
        }
      }}
    >
      <audio
        ref={soundtrack}
        src={soundtracks[0].src}
        preload="none"
        loop
        onPlay={() => setSound(true)}
        onPause={() => setSound(false)}
        onError={() => setSoundError(true)}
      />
      <StarAccents />
      <div className="story-outside">
        <Link href={exitHref}>← Back to Wrapped</Link>
        <span>Your year. Nine chapters.</span>
      </div>
      <article
        className={`story-card ${chapter % 2 ? 'violet-story' : ''}`}
        aria-label={`Chapter ${chapter + 1} of 9`}
      >
        <div className="story-header">
          <Brand />
          <div className="story-header-actions">
            <StickerCluster key={chapter} kinds={chapterStickers[chapter]} compact />
            <Link className="icon-button" href={exitHref} aria-label="Close story">
              <X size={20} />
            </Link>
          </div>
        </div>
        <div className="story-playback">
          {chapter < 8 && (
            <button type="button" onClick={() => setPlaying(!playing)}>
              {playing ? 'Pause auto-next' : 'Resume auto-next'}
            </button>
          )}
          <button type="button" aria-pressed={sound} onClick={toggleSound}>
            {sound ? 'Sound on' : 'Sound off'}
          </button>
          <select
            aria-label="Soundtrack"
            defaultValue={soundtracks[0].src}
            onChange={(event) => changeSoundtrack(event.target.value)}
          >
            {soundtracks.map(({ title, src }) => (
              <option value={src} key={src}>
                {title}
              </option>
            ))}
          </select>
          <button type="button" aria-pressed={beatSync} onClick={() => setBeatSync(!beatSync)}>
            Beat sync {beatSync ? 'on' : 'off'}
          </button>
          <span className="story-audio-meter" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} />
            ))}
          </span>
          {soundError && <span role="status">Soundtrack unavailable</span>}
        </div>
        <nav className="story-progress" aria-label="Story chapters">
          {chapters.map((c, i) => (
            <button
              key={c.eyebrow}
              className={i < chapter || (i === chapter && !autoNext) ? 'completed' : ''}
              onClick={() => go(i)}
              aria-label={`Chapter ${i + 1}: ${c.eyebrow}`}
              aria-current={i === chapter ? 'step' : undefined}
            >
              {i === chapter && autoNext && (
                <span
                  key={chapter}
                  className="story-timer"
                  style={{ animationDuration: `${chapterSeconds}s` }}
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
        </nav>
        <p className="story-account">
          {chapter !== 0 && <StoryAvatar avatarUrl={report.avatarUrl} username={report.username} />}
          <span>
            @{report.username} · {report.year}
          </span>
        </p>
        <div
          key={chapter}
          className="story-body"
          data-direction={direction}
          aria-live="polite"
          aria-atomic="true"
        >
          <div className="story-copy-column">
            <p className="story-eyebrow">{current.eyebrow}</p>
            <h1
              className={`story-title ${chapter === 1 && report.commits !== null ? 'numeric' : ''} ${chapter === 1 && report.commits === null ? 'unavailable' : ''}`}
              style={{ whiteSpace: 'pre-line' }}
            >
              {chapter === 1 && report.commits !== null ? (
                <>
                  <span className="sr-only">{current.title}</span>
                  <span className="story-title-ink" data-story-counter aria-hidden="true">
                    {current.title}
                  </span>
                </>
              ) : (
                <span className="story-title-ink">
                  {chapter === 5 && peak ? monthNames[peak.month] || peak.month : current.title}
                </span>
              )}
            </h1>
            <p className="story-copy">{current.copy}</p>
            <span className="story-chapter-label">
              Chapter {String(chapter + 1).padStart(2, '0')} <span>/</span> Your {report.year}{' '}
              Wrapped
            </span>
          </div>
          <div className={`story-visual story-visual-${chapter + 1}`}>
            {chapter === 0 && (
              <div className="story-cover">
                <div className="story-portrait">
                  <StoryAvatar avatarUrl={report.avatarUrl} username={report.username} prominent />
                </div>
                <section className="story-calendar" aria-labelledby="cover-calendar-title">
                  <div className="story-calendar-head">
                    <h2 id="cover-calendar-title">Contribution calendar</h2>
                    {hasCalendar && (
                      <button type="button" onClick={() => go(6)}>
                        View calendar <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <Heatmap calendar={report.calendar} dark />
                </section>
              </div>
            )}
            {chapter === 8 && (
              <div className="story-art-type" aria-hidden="true">
                <span className="story-art-line">
                  <span>git</span>
                </span>
                <span className="story-art-line">
                  <span>next.</span>
                </span>
                <small>YOUR NEXT CHAPTER IS UNWRITTEN</small>
              </div>
            )}
            {chapter === 1 && report.calendar.length > 0 && (
              <div className="story-commit-grid" aria-hidden="true">
                {report.calendar.slice(-108).map((day, i) => (
                  <i
                    key={i}
                    style={{ opacity: day.count ? Math.min(1, 0.2 + day.count / 12) : 0.1 }}
                  />
                ))}
              </div>
            )}
            {chapter === 3 && (
              <div className="story-repo-art">
                <FolderGit2 size={45} strokeWidth={1} aria-hidden="true" />
                <strong>{report.mostActiveRepo?.contributions.toLocaleString() ?? '—'}</strong>
                <span>available commit contributions</span>
                <p>{report.mostActiveRepo?.name ?? 'Repository data unavailable'}</p>
              </div>
            )}
            {chapter === 4 && (
              <div className="story-identity" aria-hidden="true">
                {report.personality?.title ?? 'Beyond the numbers.'}
              </div>
            )}
            {chapter === 2 && report.languages.length > 0 && (
              <div className="language-list">
                {report.languages.slice(0, 4).map((language, index) => (
                  <div key={language.name}>
                    <div className="language-row">
                      <span>{language.name}</span>
                      <span>{language.percentage}%</span>
                    </div>
                    <div className="language-track">
                      <div
                        className="language-fill"
                        style={{
                          width: `${language.percentage}%`,
                          animationDelay: `${index * 65}ms`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {chapter === 5 && peak && (
              <div
                className="month-chart"
                role="img"
                aria-label={`Monthly contributions. ${peak.month} was highest with ${peak.count}.`}
              >
                {report.months.map((month, index) => (
                  <div
                    className={`month-bar ${month.month === peak.month ? 'peak' : ''}`}
                    key={month.month}
                    title={`${month.month}: ${month.count}`}
                  >
                    <div
                      style={{
                        height: `${Math.max(2, (month.count / peak.count) * 100)}%`,
                        animationDelay: `${index * 33}ms`,
                      }}
                    />
                    <span>{month.month}</span>
                  </div>
                ))}
              </div>
            )}
            {chapter === 5 && report.months.length > 0 && (
              <table className="sr-only">
                <caption>Monthly contributions in {report.year}</caption>
                <thead>
                  <tr>
                    <th scope="col">Month</th>
                    <th scope="col">Contributions</th>
                  </tr>
                </thead>
                <tbody>
                  {report.months.map((month) => (
                    <tr key={month.month}>
                      <th scope="row">{month.month}</th>
                      <td>{month.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {chapter === 6 && (
              <section className="story-calendar" aria-labelledby="year-calendar-title">
                <div className="story-calendar-head">
                  <h2 id="year-calendar-title">{report.year} contribution calendar</h2>
                </div>
                <div
                  onPointerDown={() => setPlaying(false)}
                  onFocusCapture={() => setPlaying(false)}
                  onChangeCapture={() => setPlaying(false)}
                >
                  <Heatmap calendar={report.calendar} dark showMonths interactive />
                </div>
              </section>
            )}
            {chapter === 7 && (
              <div className="story-achievements">
                <Trophy
                  size={44}
                  strokeWidth={1.3}
                  className="achievement-trophy"
                  aria-hidden="true"
                />
                {report.pullRequests !== null && (
                  <span>{formatMetric(report.pullRequests)} pull requests</span>
                )}
                {report.issues !== null && <span>{formatMetric(report.issues)} issues opened</span>}
                {report.activeDays !== null && (
                  <span>{formatMetric(report.activeDays)} active days</span>
                )}
                {report.pullRequests === null &&
                  report.issues === null &&
                  report.activeDays === null && <span>More than a graph.</span>}
              </div>
            )}
            {chapter === 8 && (
              <div className="story-achievements">
                <span>
                  {formatMetric(report.commits)}{' '}
                  {report.commits === null ? 'commits' : 'commits made'}
                </span>
                {topLanguage && <span>{topLanguage.name} led the way.</span>}
              </div>
            )}
            {((chapter === 2 && !report.languages.length) || (chapter === 5 && !peak)) && (
              <div className="chapter-art unavailable-art">
                <Code2 size={88} strokeWidth={1.1} aria-hidden="true" />
                <p>Some work lives beyond the graph.</p>
              </div>
            )}
          </div>
        </div>
        <div className="story-footer">
          <p className="story-source">
            {report.source === 'oauth' ? 'OAuth-authorized report' : 'Public-data report'}
          </p>
          <div className="story-controls">
            {chapter > 0 ? (
              <button className="story-back" onClick={() => go(chapter - 1)}>
                <ArrowLeft size={15} aria-hidden="true" /> Back
              </button>
            ) : (
              <span className="story-start-label">Your story starts here</span>
            )}
            <span>{String(chapter + 1).padStart(2, '0')} / 09</span>
            {chapter === 8 ? (
              <ButtonLink href={summaryHref} secondary>
                Keep & share <ArrowRight size={16} />
              </ButtonLink>
            ) : (
              <button className="button secondary" onClick={() => go(chapter + 1)}>
                Next chapter <ArrowRight size={15} />
              </button>
            )}
          </div>
        </div>
      </article>
      <p className="story-keys">Use ← and → to explore. Take it at your own pace.</p>
    </main>
  );
}
