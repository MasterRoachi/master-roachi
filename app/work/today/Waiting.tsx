'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { iconFor } from '@/lib/habit-icons';
import { projectName, repoName } from '@/lib/work-posters';
import { WORK_APPS, type ToolKey } from '@/lib/work-tools';
import DoorIcon from '../DoorIcon';
import { useLive } from '../home/live';
import {
  decks,
  habits,
  nextLessons,
  openBooks,
  projectsToFix,
  release,
  waitingIn,
  waitingOrders,
  writingDrafts,
  type Habit,
} from '../home/sources';
import { age, Answer, Art, loadDue, needsTime, ref, type DueSource, type Item } from './parts';
import board from './dashboard.module.css';
import styles from './waiting.module.css';
import t from './today.module.css';

// WAITING ON YOU (his pick, 16 Dec 2026, work review p4; made a deck on his
// ask of 21 Dec 2026). One panel for everything that needs him, so "needs
// you" means one thing on the site:
//
//   - the GitHub decisions as a deck, one at a time, oldest first, each with
//     its project's card, the issue's **Recommended:** line folded to three
//     lines and the decision buttons (command#30);
//   - one tile for each tool with something waiting: orders, habits left
//     today (ticked right in its tray), cards due, the next lessons, drafts,
//     project pages to fix and the books open. A tile opens its items under
//     the tiles, and each item opens the exact thing (work review p8).
//
// A tool with nothing waiting draws no tile, and A HOME NEVER SHOWS AN ERROR
// (home/live.ts, his rule of 10 Nov): a source that cannot be read is left
// out quietly. Each tile reads the same loader as the sidebar's count beside
// that tool (home/sources.ts), so the two never disagree.
//
// Ticking a habit here follows the Habits page's rules, which are the
// server's: the tick goes with the server's own `today`, and nothing shows as
// ticked until the server says it is. Ticking in two places stays, by his word.

/** How many of a tool's items a line names before "and N more". */
const SHOWN = 4;

const accentOf = (tool: ToolKey) => WORK_APPS.find((s) => s.tools.some((t) => t.key === tool))?.accent ?? 'var(--accent)';
const hrefOf = (tool: ToolKey) => WORK_APPS.flatMap((s) => s.tools).find((t) => t.key === tool)?.href ?? '/work/';
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** One tool's tile: its icon in its section's colour, how many, and what. */
interface Tile {
  key: string;
  tool: ToolKey;
  count: number;
  label: string;
  /** Where the tile goes, when it has no tray of items to open. */
  href?: string;
  /** The items, opened under the tiles when the tile is pressed. */
  tray?: ReactNode;
}

/** Up to SHOWN item links, then "and N more" to the tool's own list. */
function Items<T>({ tool, list, render }: { tool: ToolKey; list: T[]; render: (item: T) => ReactNode }) {
  return (
    <>
      {list.slice(0, SHOWN).map(render)}
      {list.length > SHOWN && (
        <Link href={hrefOf(tool)} className={styles.more}>
          and {list.length - SHOWN} more
        </Link>
      )}
    </>
  );
}

/** The habit's icon, or the Habits page's plain circle for one without. */
function Glyph({ name }: { name: string | null }) {
  const icon = iconFor(name);
  return (
    <svg className={styles.glyph} viewBox="0 0 24 24" aria-hidden="true">
      {icon ? <path d={icon.d} /> : <circle cx="12" cy="12" r="4" />}
    </svg>
  );
}

function ToolTiles() {
  const [orders] = useLive(waitingOrders);
  const [drafts] = useLive(writingDrafts);
  const [toFix] = useLive(projectsToFix);
  const [deckList] = useLive(decks);
  const [steps] = useLive(nextLessons);
  const [habitData, reloadHabits] = useLive(habits);
  const [books] = useLive(openBooks);
  const [busy, setBusy] = useState<number | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  async function tick(habit: Habit, today: string) {
    if (busy !== null) return;
    setBusy(habit.id);
    try {
      const response = await fetch('/work/api/habits', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'toggle', id: habit.id, day: today }),
      });
      if (response.ok) {
        // The held answer is now wrong: forget it, so the sidebar reads the tick too.
        release('habits');
        await reloadHabits();
      }
    } catch {
      /* the habit stays as it was, which is the truth */
    } finally {
      setBusy(null);
    }
  }

  const due = (deckList ?? []).reduce((sum, deck) => sum + waitingIn(deck), 0);
  const step = steps?.[0] ?? null;
  // The daily habits not yet ticked today: the sidebar's count beside Habits.
  const left = (habitData?.habits ?? []).filter(
    (h) => h.cadence === 'daily' && !(habitData?.history[String(h.id)] ?? []).includes(habitData?.today ?? ''),
  );

  const tiles: Tile[] = [];
  if (orders?.length) {
    tiles.push({
      key: 'shop',
      tool: 'shop',
      count: orders.length,
      label: orders.length === 1 ? 'order' : 'orders',
      tray: (
        <Items
          tool="shop"
          list={orders}
          render={(o) => (
            <Link key={o.ref} href={`/work/shop/?order=${encodeURIComponent(o.ref)}`}>
              {o.product}
              {o.size ? `, ${o.size}` : ''}
            </Link>
          )}
        />
      ),
    });
  }
  if (habitData && left.length) {
    tiles.push({
      key: 'habits',
      tool: 'habits',
      count: left.length,
      label: 'habits left',
      tray: left.map((h) => (
        <button
          key={h.id}
          type="button"
          className={styles.habit}
          aria-busy={busy === h.id}
          disabled={busy !== null}
          onClick={() => void tick(h, habitData.today)}
          title="Tick it for today"
        >
          <Glyph name={h.icon} />
          {busy === h.id ? 'Saving…' : h.name}
        </button>
      )),
    });
  }
  if (due > 0) tiles.push({ key: 'cards', tool: 'cards', count: due, label: due === 1 ? 'card due' : 'cards due', href: '/work/cards/?deck=all' });
  if (step) {
    tiles.push({
      key: 'curriculums',
      tool: 'curriculums',
      count: steps?.length ?? 1,
      label: (steps?.length ?? 1) === 1 ? 'next lesson' : 'lessons next',
      tray: (
        <Link href={`/work/curriculums/?open=${step.curriculum.id}`}>
          {step.curriculum.name}: {step.lesson.name}
        </Link>
      ),
    });
  }
  if (drafts?.length) {
    tiles.push({
      key: 'writing',
      tool: 'writing',
      count: drafts.length,
      label: drafts.length === 1 ? 'draft' : 'drafts',
      tray: (
        <Items
          tool="writing"
          list={drafts}
          render={(d) => (
            <Link key={d.path} href={`/work/writing/?open=${encodeURIComponent(d.path)}`}>
              {d.title}
            </Link>
          )}
        />
      ),
    });
  }
  if (toFix?.length) {
    tiles.push({
      key: 'projects',
      tool: 'projects',
      count: toFix.length,
      label: 'pages to fix',
      tray: (
        <Items
          tool="projects"
          list={toFix}
          render={(p) => (
            <Link key={p.path} href={`/work/projects/?open=${encodeURIComponent(p.path)}`} title={plural(p.warnings, 'thing to fix', 'things to fix')}>
              {p.title}
            </Link>
          )}
        />
      ),
    });
  }
  if (books?.length) {
    tiles.push({
      key: 'reading',
      tool: 'reading',
      count: books.length,
      label: books.length === 1 ? 'book open' : 'books open',
      tray: (
        <Items
          tool="reading"
          list={books}
          render={(b) => (
            <Link key={b.id} href={`/work/reading/?book=${b.id}`}>
              {b.title}
            </Link>
          )}
        />
      ),
    });
  }

  if (!tiles.length) return null;
  const shownTray = tiles.find((x) => x.key === open && x.tray);
  return (
    <div className={t.tilesWrap}>
      <ul className={t.tiles}>
        {tiles.map((x) => {
          const inner = (
            <>
              <span className={styles.icon}>
                <DoorIcon tool={x.tool} />
              </span>
              <b>{x.count}</b>
              <span>{x.label}</span>
            </>
          );
          return (
            <li key={x.key} style={{ '--tool': accentOf(x.tool) } as CSSProperties}>
              {x.tray ? (
                <button type="button" className={t.tile} aria-expanded={open === x.key} onClick={() => setOpen(open === x.key ? null : x.key)}>
                  {inner}
                </button>
              ) : (
                <Link href={x.href ?? hrefOf(x.tool)} className={t.tile}>
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      {shownTray && (
        <div className={`${t.tray} ${styles.items}`} style={{ '--tool': accentOf(shownTray.tool) } as CSSProperties}>
          {shownTray.tray}
          <Link href={hrefOf(shownTray.tool)} className={styles.more}>
            open {shownTray.label.replace(/ (left|due|open|to fix)$/, '')} →
          </Link>
        </div>
      )}
    </div>
  );
}

// DUE ELSEWHERE (his yes, 24 Dec 2026): what the CRM and Ohana say is due,
// read by the Worker at request time (worker/due.ts) and never stored. Each
// item links to its own app; nothing is ticked off here. Unlike the tiles, a
// source that did not answer is SAID, because leaving it out would read as
// "nothing is due there". Under it, one line on the morning reminder, so it
// can be seen to work before Ohana's own morning pushes are turned off.

/** "today", "yesterday", "3 days late", or the date ahead. */
function dueWhen(due: string | null, today: string): string {
  if (!due) return 'no date';
  const days = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${due}T00:00:00Z`)) / 86400000);
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days > 1) return `${days} days late`;
  return new Date(`${due}T00:00:00Z`).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

function DueSourceList({ source, today }: { source: DueSource; today: string }) {
  if (!source.ok) {
    return (
      <li className={styles.dueSource}>
        <b>{source.name}</b> <span className={styles.dueSilent}>{source.error === 'not connected yet' ? 'not connected yet' : `didn’t answer`}</span>
      </li>
    );
  }
  if (!source.items.length) return null;
  return (
    <li className={styles.dueSource}>
      <b>{source.name}</b>
      <ul>
        {source.items.slice(0, SHOWN).map((i, k) => (
          <li key={k}>
            <a href={i.url}>{i.title}</a> <span className={dueWhen(i.due, today).endsWith('late') ? styles.dueLate : styles.dueWhen}>{dueWhen(i.due, today)}</span>
          </li>
        ))}
        {source.total > Math.min(SHOWN, source.items.length) && (
          <li className={styles.dueWhen}>and {source.total - Math.min(SHOWN, source.items.length)} more</li>
        )}
      </ul>
    </li>
  );
}

function DueElsewhere() {
  const [due] = useLive(loadDue);
  if (!due) return null;
  const today = due.today;
  const shown = due.sources.filter((s) => !s.ok || s.items.length);
  const r = due.reminder;
  return (
    <div className={styles.due} aria-label="Due elsewhere">
      <h3>Due elsewhere</h3>
      {shown.length ? <ul className={styles.dueList}>{shown.map((s) => <DueSourceList key={s.key} source={s} today={today} />)}</ul> : <p className={styles.dueWhen}>Nothing due in the CRM or Ohana.</p>}
      {r && (
        <p className={styles.reminder}>
          Morning reminder, {r.day === today ? 'today' : r.day}:{' '}
          {r.reached && r.reached > 0 ? `reached ${r.reached === 1 ? 'a phone' : `${r.reached} phones`}` : r.error ?? 'not sent'}
          {r.text ? ` · “${r.text}”` : ''}
        </p>
      )}
    </div>
  );
}

export default function Waiting({
  waiting,
  loaded,
  cards,
  onAnswered,
  onOpen,
}: {
  /** Waiting on you and just answered, oldest first (Today.tsx). */
  waiting: Item[];
  /** Whether the board has been read, so "nothing" can be said. */
  loaded: boolean;
  /** Each project's card hash, by short repo name in lower case. */
  cards?: Record<string, string>;
  onAnswered: (item: Item) => void;
  onOpen: (repo: string) => void;
}) {
  // A deck, one decision at a time (his ask, 21 Dec 2026: the cards were too
  // large, with a boring scroll). The arrows and the dots move through it,
  // and an answer moves on to the next one still waiting.
  const [at, setAt] = useState(0);
  const [full, setFull] = useState(false);
  const open = waiting.filter((i) => i.status === 'Waiting on you');
  const decisions = open.length;
  // Quick answers first, then the questions that need time (Today.tsx sorts
  // them so); the header says how many of each once there are any of the second.
  const slow = open.filter(needsTime).length;
  const n = waiting.length;
  const index = n ? Math.min(at, n - 1) : 0;
  const item = waiting[index];
  const go = (to: number) => {
    setAt(((to % n) + n) % n);
    setFull(false);
  };
  const answered = (done: Item) => {
    onAnswered(done);
    const next = waiting.findIndex((i, k) => k > index && i.status === 'Waiting on you');
    if (next >= 0) go(next);
  };

  return (
    <section
      className={`${t.panel} ${t.deck}`}
      aria-label="Waiting on you"
      tabIndex={-1}
      onKeyDown={(event) => {
        if ((event.target as HTMLElement).closest('textarea')) return;
        if (event.key === 'ArrowRight' && n > 1) go(index + 1);
        if (event.key === 'ArrowLeft' && n > 1) go(index - 1);
      }}
    >
      <div className={t.panelHead}>
        <h2>
          Waiting on you <span>{decisions || ''}</span>
          {slow > 0 && (
            <small className={styles.split}>
              {decisions - slow} quick · {slow} {slow === 1 ? 'needs' : 'need'} time
            </small>
          )}
        </h2>
        {n > 1 && (
          <div className={t.pager}>
            <span>
              {index + 1} of {n}
            </span>
            <div className={board.arrows}>
              <button type="button" onClick={() => go(index - 1)} aria-label="Back">
                ‹
              </button>
              <button type="button" onClick={() => go(index + 1)} aria-label="On">
                ›
              </button>
            </div>
          </div>
        )}
      </div>
      {item ? (
        <article key={`${item.repo}#${item.number}`} className={item.status === 'Answered' ? `${t.decision} ${t.decisionDone}` : t.decision}>
          <button type="button" className={t.decisionArt} onClick={() => onOpen(item.repo)} title={`${projectName(item.repo)}: all its work`}>
            <Art repo={item.repo} group={item.group} card={cards?.[repoName(item.repo).toLowerCase()]} className={t.decisionPic} />
          </button>
          <div className={t.decisionBody}>
            <p className={t.decisionMeta}>
              <button type="button" onClick={() => onOpen(item.repo)}>
                {projectName(item.repo)}
              </button>{' '}
              · <a href={item.url}>{ref(item)} ↗</a> · {age(item.created_at)}
              {needsTime(item) && <span className={styles.slow}> · needs time</span>}
            </p>
            <h3>{item.title}</h3>
            {item.recommended ? (
              <p className={full ? t.rec : `${t.rec} ${t.recShort}`} onClick={() => setFull(true)} title={full ? undefined : 'Show it all'}>
                <i>Recommended</i> {item.recommended}
              </p>
            ) : (
              <p className={board.noRec}>No recommendation written.</p>
            )}
            {item.status === 'Answered' ? (
              <p className={board.answeredNote}>Answered, moving…</p>
            ) : (
              <div className={t.answerWrap}>
                <Answer item={item} onAnswered={() => answered(item)} />
              </div>
            )}
          </div>
        </article>
      ) : (
        loaded && <p className={board.empty}>No decisions are waiting on you.</p>
      )}
      {n > 1 && (
        <div className={t.dots} role="group" aria-label="Decisions">
          {waiting.map((w, k) => (
            <button
              key={`${w.repo}#${w.number}`}
              type="button"
              className={[t.dot, k === index ? t.dotOn : '', w.status === 'Answered' ? t.dotDone : '', needsTime(w) ? styles.dotSlow : ''].join(' ')}
              onClick={() => go(k)}
              aria-label={`${ref(w)}: ${w.title}`}
              aria-current={k === index}
            />
          ))}
        </div>
      )}
      <ToolTiles />
      <DueElsewhere />
    </section>
  );
}
