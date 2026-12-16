'use client';

import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { iconFor } from '@/lib/habit-icons';
import { projectName } from '@/lib/work-posters';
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
import { age, Answer, Art, ref, type Item } from './parts';
import board from './dashboard.module.css';
import styles from './waiting.module.css';

// WAITING ON YOU, the briefing's first section (his pick, 16 Dec 2026, work
// review p4). One band for everything that needs him, so "needs you" means
// one thing on the site:
//
//   - the GitHub decision cards, oldest first, each with its project's poster,
//     the issue's **Recommended:** line and the decision buttons (command#30);
//   - one line for each tool with something waiting: orders, drafts, project
//     pages to fix, cards due, the next lesson, habits left today (ticked
//     right here) and the books open. Each line's items open the exact item
//     (work review p8): an order, a draft, a page, a lesson, a book.
//
// A tool with nothing waiting draws no line, and A HOME NEVER SHOWS AN ERROR
// (home/live.ts, his rule of 10 Nov): a source that cannot be read is left
// out quietly. Each line reads the same loader as the sidebar's count beside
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

/** One tool's line: its icon in its section's colour, what is waiting, and the items. */
function Line({ tool, label, children }: { tool: ToolKey; label: ReactNode; children?: ReactNode }) {
  return (
    <li className={styles.line} style={{ '--tool': accentOf(tool) } as CSSProperties}>
      <span className={styles.icon}>
        <DoorIcon tool={tool} />
      </span>
      <span className={styles.label}>{label}</span>
      {children && <span className={styles.items}>{children}</span>}
    </li>
  );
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

function ToolLines() {
  const [orders] = useLive(waitingOrders);
  const [drafts] = useLive(writingDrafts);
  const [toFix] = useLive(projectsToFix);
  const [deckList] = useLive(decks);
  const [steps] = useLive(nextLessons);
  const [habitData, reloadHabits] = useLive(habits);
  const [books] = useLive(openBooks);
  const [busy, setBusy] = useState<number | null>(null);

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

  const lines: ReactNode[] = [];
  if (orders?.length) {
    lines.push(
      <Line key="shop" tool="shop" label={plural(orders.length, 'order waiting', 'orders waiting')}>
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
      </Line>,
    );
  }
  if (drafts?.length) {
    lines.push(
      <Line key="writing" tool="writing" label={plural(drafts.length, 'draft', 'drafts')}>
        <Items
          tool="writing"
          list={drafts}
          render={(d) => (
            <Link key={d.path} href={`/work/writing/?open=${encodeURIComponent(d.path)}`}>
              {d.title}
            </Link>
          )}
        />
      </Line>,
    );
  }
  if (toFix?.length) {
    lines.push(
      <Line key="projects" tool="projects" label={plural(toFix.length, 'project page to fix', 'project pages to fix')}>
        <Items
          tool="projects"
          list={toFix}
          render={(p) => (
            <Link key={p.path} href={`/work/projects/?open=${encodeURIComponent(p.path)}`} title={plural(p.warnings, 'thing to fix', 'things to fix')}>
              {p.title}
            </Link>
          )}
        />
      </Line>,
    );
  }
  if (due > 0) {
    lines.push(
      <Line key="cards" tool="cards" label={plural(due, 'card due', 'cards due')}>
        <Link href="/work/cards/?deck=all">Review</Link>
      </Line>,
    );
  }
  if (step) {
    lines.push(
      <Line key="curriculums" tool="curriculums" label="Next lesson">
        <Link href={`/work/curriculums/?open=${step.curriculum.id}`}>
          {step.curriculum.name}: {step.lesson.name}
        </Link>
      </Line>,
    );
  }
  if (habitData && left.length) {
    lines.push(
      <Line key="habits" tool="habits" label={`${plural(left.length, 'habit', 'habits')} left today`}>
        {left.map((h) => (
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
        ))}
      </Line>,
    );
  }
  if (books?.length) {
    lines.push(
      <Line key="reading" tool="reading" label={plural(books.length, 'book open', 'books open')}>
        <Items
          tool="reading"
          list={books}
          render={(b) => (
            <Link key={b.id} href={`/work/reading/?book=${b.id}`}>
              {b.title}
            </Link>
          )}
        />
      </Line>,
    );
  }

  return lines.length ? <ul className={styles.lines}>{lines}</ul> : null;
}

export default function Waiting({
  waiting,
  loaded,
  onAnswered,
  onOpen,
}: {
  /** Waiting on you and just answered, oldest first (Today.tsx). */
  waiting: Item[];
  /** Whether the board has been read, so "nothing" can be said. */
  loaded: boolean;
  onAnswered: (item: Item) => void;
  onOpen: (repo: string) => void;
}) {
  const row = useRef<HTMLUListElement>(null);
  const step = (dir: 1 | -1) => {
    const el = row.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' });
  };
  const decisions = waiting.filter((i) => i.status === 'Waiting on you').length;

  return (
    <section className={styles.band} aria-label="Waiting on you">
      <div className={board.sectionHead}>
        <h2>
          Waiting on you <span>{decisions || ''}</span>
        </h2>
        {waiting.length > 1 && (
          <div className={board.arrows}>
            <button type="button" onClick={() => step(-1)} aria-label="Back">
              ‹
            </button>
            <button type="button" onClick={() => step(1)} aria-label="On">
              ›
            </button>
          </div>
        )}
      </div>
      {waiting.length > 0 ? (
        <ul className={board.row} ref={row}>
          {waiting.map((item) => (
            <li
              key={`${item.repo}#${item.number}`}
              className={item.status === 'Answered' ? `${board.decision} ${board.decisionDone}` : board.decision}
            >
              <button type="button" className={board.decisionArt} onClick={() => onOpen(item.repo)} title={`${projectName(item.repo)}: all its work`}>
                <Art repo={item.repo} group={item.group} className={board.art} />
                <span className={board.decisionProject}>{projectName(item.repo)}</span>
              </button>
              <a className={`${board.decisionBody} card-link`} href={item.url}>
                <b>{item.title}</b>
                {item.recommended ? (
                  <span className={board.recommended}>
                    <i>Recommended</i> {item.recommended}
                  </span>
                ) : (
                  <span className={board.noRec}>No recommendation written.</span>
                )}
                <span className={board.meta}>
                  {ref(item)} · {age(item.created_at)} <em>GitHub ↗</em>
                </span>
              </a>
              {item.status === 'Answered' ? (
                <p className={board.answeredNote}>Answered, moving…</p>
              ) : (
                <Answer item={item} onAnswered={() => onAnswered(item)} />
              )}
            </li>
          ))}
        </ul>
      ) : (
        loaded && <p className={board.empty}>No decisions are waiting on you.</p>
      )}
      <ToolLines />
    </section>
  );
}
