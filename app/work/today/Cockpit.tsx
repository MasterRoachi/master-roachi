'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { projectName } from '@/lib/work-posters';
import { getJson, useLive } from '../home/live';
import { waitingOrders } from '../home/sources';
import { age, Answer, loadBoard, loadDue, needsTime, ref, type Due, type Item } from './parts';
import c from './cockpit.module.css';

// TODAY AS A COCKPIT (his pick for Work, 27 Dec 2026, command#78, from the
// looks page): one fixed screen of three, and nothing on it moves.
//
//   - WAITING ON YOU: every single thing that needs him, in one list. The
//     GitHub decisions (answered right here, command#30), the shop's orders,
//     and what the CRM and Ohana say is due (worker/due.ts), the late first;
//   - NEXT STEPS: the open work in Doing and Up next, each ticked off for the
//     day (the ticks are kept in this browser, for today only);
//   - KAME, with the day down the side: the block running now on the dial,
//     then the protected hours and lights out.
//
// NO SCROLLBARS (the frame, point 9): each list shows the rows that fit its
// box, then turns like pages, with how many there are in its heading. On the
// phone the three are panels you swipe between, named by word tabs above.
//
// What was on Today before (the briefing, the projects' rail and drawer, the
// week and the rig) is on Projects and PC (/work/board/, Board.tsx).

/** One row's height: two lines, cut to one each. The lists are paged by it. */
const ROW = 58;

/** How many rows of ROW fit the box, measured as the screen changes. */
function useFit<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const box = useRef<T>(null);
  const [fit, setFit] = useState(6);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setFit(Math.max(1, Math.floor(el.clientHeight / ROW)));
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [box, fit];
}

/** A list cut to what fits, with Back and Next when there is more. */
function Paged<T>({ list, render, empty }: { list: T[]; render: (item: T) => ReactNode; empty: ReactNode }) {
  const [box, fit] = useFit<HTMLDivElement>();
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(list.length / fit));
  const at = Math.min(page, pages - 1);
  return (
    <>
      <div ref={box} className={c.rows}>
        {list.length ? list.slice(at * fit, at * fit + fit).map(render) : <p className={c.empty}>{empty}</p>}
      </div>
      {pages > 1 && (
        <div className={c.pager}>
          <button type="button" onClick={() => setPage(Math.max(0, at - 1))} disabled={at === 0}>
            Back
          </button>
          <span>
            {at + 1} of {pages}
          </span>
          <button type="button" onClick={() => setPage(Math.min(pages - 1, at + 1))} disabled={at === pages - 1}>
            Next
          </button>
        </div>
      )}
    </>
  );
}

/* --- waiting on you ----------------------------------------------------------- */

interface Wait {
  key: string;
  title: string;
  sub: string;
  right: string;
  late?: boolean;
  href?: string;
  item?: Item;
}

/** "today", "yesterday", "3 days late", or the date ahead. */
function dueWhen(due: string | null, today: string): string {
  if (!due) return '';
  const days = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${due}T00:00:00Z`)) / 86400000);
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days > 1) return `${days} days late`;
  return new Date(`${due}T00:00:00Z`).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

function waits(decisions: Item[], orders: Awaited<ReturnType<typeof waitingOrders>>, due: Due | null): Wait[] {
  const late: Wait[] = [];
  const rest: Wait[] = [];
  for (const s of due?.sources ?? []) {
    if (!s.ok) continue;
    const u = s.unpaid;
    if (u && u.unpaid > 0) {
      (u.overdue > 0 ? late : rest).push({
        key: `${s.key}:unpaid`,
        title: u.unpaid === 1 ? '1 invoice unpaid' : `${u.unpaid} invoices unpaid`,
        sub: s.name,
        right: u.overdue > 0 ? `${u.overdue} overdue` : '',
        late: u.overdue > 0,
        href: u.url,
      });
    }
    s.items.forEach((i, n) => {
      const when = dueWhen(i.due, due!.today);
      const isLate = when.endsWith('late');
      (isLate ? late : rest).push({ key: `${s.key}:${n}`, title: i.title, sub: s.name, right: when, late: isLate, href: i.url });
    });
  }
  const asked = decisions.map<Wait>((i) => ({
    key: ref(i),
    title: i.title,
    sub: `${projectName(i.repo)}${needsTime(i) ? ', needs time' : ''}`,
    right: i.status === 'Answered' ? 'answered' : age(i.created_at),
    item: i,
  }));
  const sends = (orders ?? []).map<Wait>((o) => ({
    key: `order:${o.ref}`,
    title: 'Order to send',
    sub: `${o.product}${o.size ? `, ${o.size}` : ''}`,
    right: '',
    href: `/work/shop/?order=${encodeURIComponent(o.ref)}`,
  }));
  // The family tree's answers (Homie's, his ask of 27 Dec 2026): a count, never a name.
  const f = due?.family;
  if (f && f.waiting > 0) {
    rest.unshift({ key: 'family:answers', title: f.waiting === 1 ? '1 family answer to look at' : `${f.waiting} family answers to look at`, sub: 'Family tree', right: '', href: f.url });
  }
  return [...late, ...asked, ...sends, ...rest];
}

function WaitRow({ w, onOpen }: { w: Wait; onOpen: (w: Wait) => void }) {
  const body = (
    <>
      <span className={c.rowText}>
        <b>{w.title}</b>
        <small>{w.sub}</small>
      </span>
      {w.right && <i>{w.right}</i>}
    </>
  );
  const cls = `${c.row} ${w.late ? c.late : ''} ${w.item?.status === 'Answered' ? c.done : ''}`;
  if (w.item) {
    return (
      <button type="button" className={cls} onClick={() => onOpen(w)}>
        {body}
      </button>
    );
  }
  return (
    <a className={cls} href={w.href}>
      {body}
    </a>
  );
}

/** One decision, opened in the panel: the recommendation and the buttons. */
function Decision({ item, onBack, onAnswered }: { item: Item; onBack: () => void; onAnswered: () => void }) {
  return (
    <div className={c.decision}>
      <button type="button" className={c.backLink} onClick={onBack}>
        ‹ All that waits
      </button>
      <p className={c.meta}>
        {projectName(item.repo)} · <a href={item.url}>{ref(item)} ↗</a> · {age(item.created_at)}
      </p>
      <h3>{item.title}</h3>
      {item.recommended ? (
        <p className={c.rec}>
          <b>Recommended:</b> {item.recommended}
        </p>
      ) : (
        <p className={c.rec}>No recommendation written.</p>
      )}
      {item.status === 'Answered' ? <p className={c.rec}>Answered, moving…</p> : <Answer item={item} onAnswered={onAnswered} />}
    </div>
  );
}

function WaitingPanel({ board, answered, onAnswered }: { board: ReturnType<typeof useBoard>; answered: string[]; onAnswered: (i: Item) => void }) {
  const [orders] = useLive(waitingOrders);
  const [due] = useLive(loadDue);
  const [open, setOpen] = useState<string | null>(null);
  const decisions = useMemo(
    () =>
      board.all
        .filter((i) => i.status === 'Waiting on you')
        .map((i) => (answered.includes(ref(i)) ? { ...i, status: 'Answered' as const } : i))
        // Quick answers first, then those that need time (his yes, 24 Dec 2026); oldest first.
        .sort((a, b) => Number(needsTime(a)) - Number(needsTime(b)) || a.created_at.localeCompare(b.created_at)),
    [board.all, answered],
  );
  const list = useMemo(() => waits(decisions, orders, due), [decisions, orders, due]);
  const opened = list.find((w) => w.key === open)?.item;
  const count = list.filter((w) => w.item?.status !== 'Answered').length;
  return (
    <section className={c.panel} aria-label="Waiting on you" id="waiting">
      <h2>
        Waiting on you <em>{board.loaded ? count : ''}</em>
      </h2>
      {opened ? (
        <Decision item={opened} onBack={() => setOpen(null)} onAnswered={() => onAnswered(opened)} />
      ) : (
        <Paged list={list} render={(w) => <WaitRow key={w.key} w={w} onOpen={(x) => setOpen(x.key)} />} empty={board.loaded ? 'Nothing is waiting on you.' : ''} />
      )}
    </section>
  );
}

/* --- next steps ------------------------------------------------------------------ */

const tickKey = () => `work-next-${new Date().toLocaleDateString('en-CA')}`;

function useTicks(): [string[], (key: string) => void] {
  const [ticks, setTicks] = useState<string[]>([]);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once, from this browser's storage.
      setTicks(JSON.parse(localStorage.getItem(tickKey()) ?? '[]') as string[]);
    } catch {
      // Storage off: ticks last until the page closes.
    }
  }, []);
  const toggle = useCallback((key: string) => {
    setTicks((was) => {
      const now = was.includes(key) ? was.filter((k) => k !== key) : [...was, key];
      try {
        localStorage.setItem(tickKey(), JSON.stringify(now));
      } catch {
        // As above.
      }
      return now;
    });
  }, []);
  return [ticks, toggle];
}

function NextPanel({ board }: { board: ReturnType<typeof useBoard> }) {
  const [ticks, toggle] = useTicks();
  const list = useMemo(
    () =>
      board.all
        .filter((i) => i.status === 'Doing' || i.status === 'Up next')
        .sort((a, b) => Number(a.status !== 'Doing') - Number(b.status !== 'Doing') || a.created_at.localeCompare(b.created_at)),
    [board.all],
  );
  return (
    <section className={c.panel} aria-label="Next steps" id="next">
      <h2>
        Next steps <em>{board.loaded ? list.length : ''}</em>
      </h2>
      <Paged
        list={list}
        empty={board.loaded ? 'No next steps.' : ''}
        render={(i) => {
          const k = ref(i);
          const on = ticks.includes(k);
          return (
            <div key={k} className={`${c.row} ${c.tick} ${on ? c.done : ''}`}>
              <input type="checkbox" checked={on} onChange={() => toggle(k)} aria-label={`Done today: ${i.title}`} />
              <a className={c.rowText} href={i.url}>
                <b>{i.title}</b>
                <small>
                  {projectName(i.repo)}
                  {i.status === 'Doing' ? ', doing' : ''}
                </small>
              </a>
            </div>
          );
        }}
      />
    </section>
  );
}

/* --- Kame, with the day down the side ------------------------------------------- */

/** What Kame says now (/work/api/kame, Kame's Today entrypoint). */
interface KameNow {
  connected: boolean;
  error?: string;
  running?: { project: string; task: string; phase: string; startedAt: number; chimeAt: number | null; held: boolean } | null;
  lightsOut?: string;
  protected?: Array<{ name: string; start: string; end: string }>;
}

const loadKame = () => getJson<KameNow>('/work/api/kame');

const PHASE: Record<string, string> = {
  focus: 'Focusing',
  breakPending: 'Break due',
  break: 'On a break',
  focusPending: 'Back to focus',
  paused: 'Paused',
};

/** The clock, once a second while a block runs. */
function useNow(on: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [on]);
  return now;
}

function KamePanel() {
  const [kame] = useLive(loadKame);
  const r = kame?.running ?? null;
  const timing = !!(r?.chimeAt && !r.held);
  const now = useNow(timing);
  let face = '—';
  let part = 0;
  if (r && r.chimeAt && !r.held) {
    const left = Math.max(0, r.chimeAt - now);
    face = `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}`;
    const span = r.chimeAt - r.startedAt;
    part = span > 0 ? Math.min(100, Math.max(0, ((now - r.startedAt) / span) * 100)) : 0;
  }
  const label = !kame ? '' : !kame.connected ? 'Kame is not connected' : kame.error ? kame.error : r ? (r.task || r.project) : 'Nothing running';
  const day = [...(kame?.protected ?? []).map((p) => ({ name: p.name, at: p.start, to: p.end })), ...(kame?.lightsOut ? [{ name: 'Lights out', at: kame.lightsOut, to: '' }] : [])].sort((a, b) => a.at.localeCompare(b.at));
  return (
    <section className={`${c.panel} ${c.kame}`} aria-label="Kame" id="kame">
      <h2>
        Kame <em>{r ? (PHASE[r.phase] ?? r.phase) : ''}</em>
      </h2>
      <div className={c.dial}>
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="88" />
          {part > 0 && <circle className={c.dialOn} cx="100" cy="100" r="88" pathLength="100" strokeDasharray={`${part} 100`} />}
        </svg>
        <div>
          <strong>{face}</strong>
          <small>{label}</small>
        </div>
      </div>
      <a className={c.button} href="/work/kame/#now">
        Open Kame
      </a>
      <h2 className={c.dayHead}>Your day</h2>
      <div className={c.day}>
        {day.length ? (
          day.map((d) => (
            <div key={`${d.name}${d.at}`} className={c.dayRow}>
              <b>{d.name}</b>
              <i>{d.to ? `${d.at}–${d.to}` : d.at}</i>
            </div>
          ))
        ) : (
          <p className={c.empty}>{kame?.connected ? 'No hours set in Kame’s Rule.' : ''}</p>
        )}
      </div>
    </section>
  );
}

/* --- the page ---------------------------------------------------------------------- */

function useBoard() {
  const [board, reload] = useLive(loadBoard);
  const all = useMemo(() => board?.groups.flatMap((g) => g.items) ?? [], [board]);
  return { all, loaded: !!board, reload };
}

const PANELS = [
  { id: 'waiting', name: 'Waiting on you' },
  { id: 'next', name: 'Next steps' },
  { id: 'kame', name: 'Kame' },
];

export default function Cockpit() {
  const board = useBoard();
  const [answered, setAnswered] = useState<string[]>([]);
  const onAnswered = useCallback(
    (item: Item) => {
      setAnswered((list) => [...list, ref(item)]);
      void board.reload();
    },
    [board],
  );

  // The phone's word tabs follow the swipe, and a tab swipes to its panel.
  const strip = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  const onScroll = () => {
    const el = strip.current;
    if (el) setShown(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
  };
  const show = (n: number) => strip.current?.scrollTo({ left: n * strip.current.clientWidth, behavior: 'smooth' });

  return (
    <div className={c.cockpit}>
      <nav className={c.swipeTabs} aria-label="Today">
        {PANELS.map((p, n) => (
          <button key={p.id} type="button" className={n === shown ? c.swipeOn : undefined} onClick={() => show(n)}>
            {p.name}
          </button>
        ))}
      </nav>
      <div ref={strip} className={c.three} onScroll={onScroll}>
        <WaitingPanel board={board} answered={answered} onAnswered={onAnswered} />
        <NextPanel board={board} />
        <KamePanel />
      </div>
    </div>
  );
}
