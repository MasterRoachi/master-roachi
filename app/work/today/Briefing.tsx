'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { getJson } from '../home/live';
import { repoName } from '@/lib/work-posters';
import type { Board, Item } from './parts';
import styles from './briefing.module.css';
import t from './today.module.css';

// The Morning Briefing on Today, work.'s front page (command#28, 16 Dec
// 2026). His ruling: one page, the briefing on top, the live board below.
//
// The morning check-in builds the briefing (brief.js, then checkin-build) and
// POSTs checkin-build's window.BRIEFING to the Worker as the "briefing" feed
// (worker/feeds.ts). Today.tsx reads it back from /work/api/briefing and this
// draws it in the site's own dress.
//
// Since his ask of 21 Dec 2026 (the page was "a very long scroll") it is in
// two pieces: the HEADER, one strip with the day, the saint,
// the quote folded to a line, and the board's counts; and the DESK, a panel
// of tabs beside Waiting on you: the next steps as a run to tick through, one
// keeper at a time, worked out live from the issues since 25 Dec 2026; the week; the panels and the loose ends; and the rig.
//
// Left out, by his picks of 16 Dec 2026 (work review):
//   - the links row (p5): three of its five bounced back to this page, and
//     all five are in the menu;
//   - the agent cards and their project lists (p6): the cards became the
//     board's group chips, and each project's progress, now and left moved
//     into its poster's drawer (plans.ts);
//   - the "Behind and overdue" panel (p7): stale work is marked on its
//     poster instead, worked out from the live board.
// The briefing's own Waiting on you and current cards were never drawn: the
// band and the board have them live from GitHub, ten minutes old at most.
//
// The mail that needs him comes as rightCurrent, the kit's name for its right
// column, and is the Mail tab since 30 Dec 2026; until then it was never drawn.
//
// Read only, and nothing of it is built into the page, because this
// repository is public. Every string is text (React escapes it), a link is
// followed only when it is https, and a colour only when it is one.

type Obj = Record<string, unknown>;

export interface BriefingRead {
  date: string | null;
  generatedAt: string | null;
  stale: boolean;
  briefing: Obj | null;
}

export const loadBriefing = () => getJson<BriefingRead>('/work/api/briefing');

const list = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter((x): x is Obj => !!x && typeof x === 'object') : []);
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x) : []);
const text = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
const href = (v: unknown): string | undefined => (typeof v === 'string' && v.startsWith('https://') ? v : undefined);
const colour = (v: unknown): string | undefined =>
  typeof v === 'string' && /^(oklch|rgb|hsl)\([\d\s.,%/a-z-]+\)$|^#[0-9a-f]{3,8}$/i.test(v) ? v : undefined;

/** "Wednesday 16 December", from the briefing's YYYY-MM-DD. */
function dayLine(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
}

function builtAt(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
}

/** A link when the url is https, plain text otherwise. */
function Maybe({ url, children, className }: { url: unknown; children: React.ReactNode; className?: string }) {
  const to = href(url);
  return to ? (
    <a href={to} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <span className={className}>{children}</span>
  );
}

/** One list of plain rows, as the kit's panels are: a tab on the desk. */
function Rows({ rows }: { rows: Obj[] }) {
  return (
    <ul className={styles.rows}>
      {rows.map((r, n) => (
        <li key={n} className={r.quiet ? styles.quiet : r.warn ? styles.warn : undefined}>
          {text(r.who) && <b style={{ color: colour(r.colour) }}>{text(r.who)}</b>}
          <Maybe url={r.url}>{text(r.what)}</Maybe>
          {text(r.note) && <small>{text(r.note)}</small>}
        </li>
      ))}
    </ul>
  );
}

/** The panels the check-in sends that are not drawn: stale work is on the cards (work review p7). */
const DROPPED_PANELS = ['behind'];

export interface Stat {
  label: string;
  count: number;
}

/**
 * The header strip: the day and when the briefing was built,
 * the saint, the quote folded to its first words, and the board's counts.
 */
export function Header({ read, stats, asOf }: { read: BriefingRead | null; stats: Stat[]; asOf?: string }) {
  const b = read?.briefing;
  const saint = (b?.saint ?? {}) as Obj;
  const quote = (b?.quote ?? {}) as Obj;
  return (
    <header className={t.top}>
      <div className={t.hello}>
        {/* No greeting heading under the page's own title line (the frame,
            point 5): the briefing's day and build lead in plain letters. */}
        <p className={styles.eyebrow}>
          <b className={t.briefName}>Morning briefing</b>
          {read?.date ? ` · ${dayLine(read.date)}` : ''}
          {typeof b?.week === 'number' ? ` · week ${b.week}` : ''}
          {read?.generatedAt && (
            <span className={read.stale ? styles.stale : undefined}>
              {' · '}
              {read.stale ? 'not rebuilt since ' : 'built '}
              {builtAt(read.generatedAt)}
            </span>
          )}
          {read && !b && ' · no Morning Briefing has come in yet'}
        </p>
        {(text(saint.name) || text(quote.text)) && (
          <div className={t.sub}>
            {text(saint.name) && (
              <span>
                Today: <Maybe url={saint.url}>{text(saint.name)}</Maybe>
                {strings(saint.also).length > 0 && <small> · also {strings(saint.also).join(', ')}</small>}
              </span>
            )}
            {text(quote.text) && (
              <details className={t.quote}>
                <summary>“{text(quote.text)}”</summary>
                <blockquote>
                  <p>{text(quote.text)}</p>
                  {text(quote.source) && <cite>{text(quote.source)}</cite>}
                </blockquote>
              </details>
            )}
          </div>
        )}
      </div>
      {stats.length > 0 && (
        <ul className={t.stats}>
          {stats.map((s) => (
            <li key={s.label}>
              <b>{s.count}</b> {s.label}
            </li>
          ))}
          {asOf && <li className={t.asOf}>{asOf}</li>}
        </ul>
      )}
    </header>
  );
}

interface Step {
  key: string;
  who: string;
  what: string;
  note: string;
  url?: string;
}

/**
 * Today's steps, worked out live from the issues (the agreed changes of 25 Dec
 * 2026: "straight from your issues, not from the last morning check-in"):
 * what is Doing, then his answered questions to act on, then Up next, each
 * keeper's in turn. The board is read from GitHub every ten minutes, so a
 * closed issue leaves the run by itself.
 */
const STEP_ORDER: Partial<Record<Item['status'], number>> = { Doing: 0, Answered: 1, 'Up next': 2 };

function stepsFrom(board: Board | null): Step[] {
  const items = (board?.groups ?? []).flatMap((g) => g.items).filter((i) => STEP_ORDER[i.status] !== undefined);
  items.sort((a, b) => (STEP_ORDER[a.status] ?? 9) - (STEP_ORDER[b.status] ?? 9) || a.updated_at.localeCompare(b.updated_at));
  return items.map((i) => ({
    key: `${i.repo}#${i.number}`,
    who: i.keeper ?? i.group,
    what: i.title,
    note: `${repoName(i.repo)}#${i.number}${i.status === 'Up next' ? '' : ` · ${i.status === 'Answered' ? 'answered' : 'doing'}`}`,
    url: i.url,
  }));
}

/** Today's date in Johannesburg, for the day's ticks. */
const sastToday = () => new Date(Date.now() + 2 * 3_600_000).toISOString().slice(0, 10);

/** Ticks on Today's steps live in this browser, a day at a time: the briefing is rebuilt each morning. */
const TICKS = 'today-steps:';

function useTicks(date: string | null) {
  const [ticks, setTicks] = useState<string[]>([]);
  useEffect(() => {
    if (!date) return;
    try {
      const got = JSON.parse(localStorage.getItem(TICKS + date) ?? '[]') as unknown;
      // Read from the browser once the page is there; the server's page has none.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTicks(Array.isArray(got) ? got.filter((x): x is string => typeof x === 'string') : []);
      // Yesterday's ticks are no use: keep only today's.
      for (let k = localStorage.length - 1; k >= 0; k--) {
        const name = localStorage.key(k);
        if (name?.startsWith(TICKS) && name !== TICKS + date) localStorage.removeItem(name);
      }
    } catch {
      /* no storage: ticks last as long as the page */
    }
  }, [date]);
  const toggle = (key: string) =>
    setTicks((list) => {
      const next = list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
      try {
        if (date) localStorage.setItem(TICKS + date, JSON.stringify(next));
      } catch {
        /* as above */
      }
      return next;
    });
  return [ticks, toggle] as const;
}

/**
 * Today's steps as a run (his ask, 21 Dec 2026: "more easily accessible and
 * more fun to go through"): one project's steps at a time, chosen from a row
 * of chips, each ticked off for the day, with a bar for how far the day has
 * got. A project done is marked on its chip; Next goes on to the next one
 * with steps left.
 */
function Run({ steps, date }: { steps: Step[]; date: string | null }) {
  const [ticks, toggle] = useTicks(date);
  const whos = useMemo(() => [...new Set(steps.map((s) => s.who))], [steps]);
  const leftIn = (who: string) => steps.filter((s) => s.who === who && !ticks.includes(s.key)).length;
  const [picked, setPicked] = useState<string | null>(null);
  const who = picked && whos.includes(picked) ? picked : (whos.find((w) => leftIn(w) > 0) ?? whos[0]);
  const mine = steps.filter((s) => s.who === who);
  const done = steps.filter((s) => ticks.includes(s.key)).length;
  const next = whos.slice(whos.indexOf(who) + 1).concat(whos.slice(0, whos.indexOf(who))).find((w) => leftIn(w) > 0);

  return (
    <div className={t.run}>
      <div className={t.progress} title={`${done} of ${steps.length} done today`}>
        <i style={{ width: `${steps.length ? (done / steps.length) * 100 : 0}%` }} />
        <span>
          {done} of {steps.length} done
        </span>
      </div>
      <div className={t.whos} role="tablist" aria-label="Whose steps">
        {whos.map((w) => {
          const left = leftIn(w);
          return (
            <button
              key={w}
              type="button"
              role="tab"
              aria-selected={w === who}
              className={left === 0 ? `${t.who} ${t.whoDone}` : t.who}
              onClick={() => setPicked(w)}
            >
              {w || 'Other'} <span>{left === 0 ? '✓' : left}</span>
            </button>
          );
        })}
      </div>
      <ul className={t.steps}>
        {mine.map((s) => {
          const on = ticks.includes(s.key);
          return (
            <li key={s.key}>
              <label className={on ? `${t.step} ${t.stepDone}` : t.step}>
                <input type="checkbox" checked={on} onChange={() => toggle(s.key)} />
                <span>
                  {s.what}
                  {s.note && (
                    <small>
                      {s.url?.startsWith('https://') ? (
                        <a href={s.url} target="_blank" rel="noopener noreferrer">
                          {s.note}
                        </a>
                      ) : (
                        s.note
                      )}
                    </small>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {next && leftIn(who) === 0 && (
        <button type="button" className={t.next} onClick={() => setPicked(next)}>
          On to {next} →
        </button>
      )}
    </div>
  );
}

/**
 * The briefing's desk: the week, the mail, the panels and the loose ends, as tabs. Given
 * the board, it leads with the next steps; given the rig, it ends with it.
 * The briefing page (/work/briefing/) gives neither: the next steps are
 * agents' work, which is not his to read, and the rig is on PC.
 */
export function Desk({ read, board = null, rig, rigFlags = 0 }: { read: BriefingRead | null; board?: Board | null; rig?: ReactNode; rigFlags?: number }) {
  const b = read?.briefing ?? null;
  const steps = useMemo(() => stepsFrom(board), [board]);
  const days = list((b?.agenda as Obj | undefined)?.days);
  const panels = list(b?.panels).filter((p) => !DROPPED_PANELS.includes(text(p.id)) && list(p.rows).length);
  const findings = list(b?.findings);
  const mail = list((b?.rightCurrent as Obj | undefined)?.cards).filter((m) => text(m.title));

  const tabs: Array<{ id: string; label: string; count?: number | string; body: ReactNode }> = [];
  if (steps.length) tabs.push({ id: 'today', label: 'Next steps', count: steps.length, body: <Run steps={steps} date={sastToday()} /> });
  if (days.length) {
    tabs.push({
      id: 'week',
      label: text((b?.agenda as Obj).title) || 'This week',
      body: (
        <div className={styles.week}>
          {days.map((d) => (
            <div key={text(d.date) || text(d.label)} className={d.today ? styles.today : undefined}>
              <b>{text(d.label)}</b>
              <small className={styles.muted}>{text(d.date)}</small>
              {list(d.entries).map((e, n) => (
                <Maybe key={n} url={e.url} className={styles.entry}>
                  {text(e.time) && `${text(e.time)} `}
                  {text(e.what) || text(e.title)}
                </Maybe>
              ))}
            </div>
          ))}
        </div>
      ),
    });
  }
  if (mail.length) {
    tabs.push({ id: 'mail', label: 'Mail', count: mail.length, body: <Rows rows={mail.map((m) => ({ who: m.project, what: m.title, note: m.list, url: m.url }))} /> });
  }
  for (const p of panels) tabs.push({ id: text(p.id), label: text(p.title), count: list(p.rows).length, body: <Rows rows={list(p.rows)} /> });
  if (findings.length) {
    tabs.push({
      id: 'findings',
      label: 'Loose ends',
      count: findings.length,
      body: <Rows rows={findings.map((f) => ({ who: f.project, what: f.what, note: f.note }))} />,
    });
  }
  if (rig) tabs.push({ id: 'rig', label: 'Rig', count: rigFlags ? `${rigFlags} ●` : undefined, body: rig });

  const [tab, setTab] = useState<string | null>(null);
  const shown = tabs.find((x) => x.id === tab) ?? tabs[0];
  if (!shown) return null;

  return (
    <section className={`${t.panel} ${t.desk}`} aria-label="Today">
      <div className={t.tabs} role="tablist">
        {tabs.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={x === shown}
            className={x.id === 'rig' && rigFlags ? `${t.tab} ${t.tabBad}` : t.tab}
            onClick={() => setTab(x.id)}
          >
            {x.label} {x.count !== undefined && <span>{x.count}</span>}
          </button>
        ))}
      </div>
      <div className={t.tabBody} role="tabpanel">
        {shown.body}
      </div>
    </section>
  );
}
