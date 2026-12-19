import site from '../../data/site.json';
import HeatTip from './HeatTip';

/* Activity heatmap from template-b-v15.html: a grid of block glyphs, one per day, month labels on top,
   Mon / Wed / Fri down the side. Data is the public contribution calendar, fetched on the server and
   cached for 12 hours, so there is no loading state and no layout shift. If the API is down or slow
   (5 s) during the build, the grid draws empty and the count line says so; the build never fails on it.
   If it fails during a later revalidation of the live site, the render throws on purpose: Next then
   keeps serving the last good page instead of caching an empty one, and tries again on the next request. The grid sizes
   its glyphs from the column width (container query, see activity.css), so no client script is needed. */

type Day = { date: string; count: number; level: number };
type Calendar = { days: Day[]; total: number };

const LOGIN = site.links.github.replace(/\/+$/, '').split('/').pop() ?? '';
const API = `https://github-contributions-api.jogruber.de/v4/${LOGIN}?y=last`;
const GLYPH = ['··', '░░', '▒▒', '▓▓', '██'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

async function load(): Promise<Calendar | null> {
  try {
    const res = await fetch(API, { next: { revalidate: 43200 }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const j = (await res.json()) as { total?: { lastYear?: number }; contributions?: Day[] };
    if (!Array.isArray(j.contributions) || !j.contributions.length) return null;
    const days = j.contributions.map((d) => ({ date: d.date, count: d.count, level: Math.min(4, Math.max(0, d.level | 0)) }));
    return { days, total: j.total?.lastYear ?? days.reduce((n, d) => n + d.count, 0) };
  } catch {
    return null;
  }
}

function emptyYear(): Day[] {
  const now = Date.now();
  return Array.from({ length: 365 }, (_, i) => ({
    date: new Date(now - (364 - i) * 864e5).toISOString().slice(0, 10),
    count: 0,
    level: 0,
  }));
}

const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ordinal = (n: number) => {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'}`;
};
/* GitHub-style hover text: "5 contributions on December 3rd." / "No contributions on ...". Dates are
   read as plain calendar days (no time zone), so the label matches the API's day. */
function tip(d: Day) {
  const [y, m, day] = d.date.split('-').map(Number);
  const when = `${FULL_MONTHS[m - 1]} ${ordinal(day)}, ${y}`;
  const what = d.count === 0 ? 'No contributions' : `${d.count} contribution${d.count === 1 ? '' : 's'}`;
  return `${what} on ${when}.`;
}

const dow = (iso: string) => new Date(`${iso}T00:00:00`).getDay();
const month = (iso: string) => new Date(`${iso}T00:00:00`).getMonth();

export default async function Activity() {
  const data = await load();
  /* Only the production build may fall back to the empty grid. A running production server throws, so
     the stale page stays; dev keeps the fallback so an offline laptop still renders. */
  if (!data && process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build') {
    throw new Error('Contribution calendar unavailable; keeping the last good page');
  }
  const ok = data !== null;
  const days = data ? data.days : emptyYear();
  const total = data ? data.total : 0;

  const cells: (Day | null)[] = Array<Day | null>(dow(days[0].date)).fill(null).concat(days);
  const weeks = Math.ceil(cells.length / 7);

  const labels: string[] = [];
  let last = -1;
  for (let w = 0; w < weeks; w++) {
    const d = cells[w * 7] || cells[w * 7 + 6];
    const m = d ? month(d.date) : -1;
    labels.push(m !== last && m >= 0 && w < weeks - 2 ? MONTHS[m] : '');
    if (m >= 0) last = m;
  }

  const count = `${total.toLocaleString('en-US')} contributions in the last year`;

  return (
    <div id="heat-root" className="rv">
      <div
        className="heat"
        tabIndex={0}
        role="img"
        aria-label={ok ? `${total} contributions in the last year` : 'Contribution data unavailable'}
      >
        <div className="heat__grid" style={{ '--weeks': weeks, gridTemplateColumns: `48px repeat(${weeks}, 2ch)` } as React.CSSProperties}>
          <span className="d" />
          {labels.map((l, w) => (
            <span className="mo" key={`m${w}`}>{l}</span>
          ))}
          {Array.from({ length: 7 }, (_, r) => [
            <span className="d" key={`d${r}`}>{r === 1 ? 'Mon' : r === 3 ? 'Wed' : r === 5 ? 'Fri' : ''}</span>,
            ...Array.from({ length: weeks }, (_, w) => {
              const c = cells[w * 7 + r];
              return c ? (
                <span key={`${r}-${w}`} className={`c${c.level}`} data-tip={ok ? tip(c) : undefined}>{GLYPH[c.level]}</span>
              ) : (
                <span key={`${r}-${w}`}>{'  '}</span>
              );
            }),
          ])}
        </div>
      </div>
      {ok && <HeatTip />}
      <div className="heat__foot">
        <span>{ok ? count : 'Contribution data could not load right now.'}</span>
        <span className="heat__key" aria-hidden="true">
          less{' '}
          {GLYPH.map((g, i) => (
            <span key={i} className={`c${i}`} style={{ color: `var(--heat-${i})` }}>{g}</span>
          ))}{' '}
          more
        </span>
      </div>
    </div>
  );
}
