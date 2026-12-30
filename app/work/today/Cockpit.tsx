'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { projectName } from '@/lib/work-posters';
import { OUTSIDE_APPS } from '@/lib/work-tools';
import { briefingOld, dueLines, pcTrouble, silence, SOURCE_GROUP, type Group } from '@/lib/today';
import { useLive, useRead } from '../home/live';
import { waitingOrders } from '../home/sources';
import { age, Answer, loadBoard, loadDue, loadRig, needsTime, ref, type Due, type Item, type Rig } from './parts';
import c from './cockpit.module.css';

// TODAY (his ask of 28 Dec 2026): what Family, Work and Projects need from
// him, and nothing else. Three groups side by side (swiped between on the
// phone), each a short list, the most pressing first, the rest behind "Show
// all". Only what needs HIM: the decisions on GitHub (answered right here,
// command#30), the shop's orders to send, and what the CRM, Ohana and the
// family tree say is due (worker/due.ts). What agents will do next is not his
// to read, so the Next steps list went, and so did the Kame panel.
//
// The PC shows only when something is wrong, as one line above the groups, in
// words. Beside it, a line for each source that is silent: a list that may be
// missing things says so, and never that nothing needs him (lib/today.ts).
//
// On the phone his other apps are a row of doors at the foot (30 Dec 2026): the
// bar has no room for them, and the PC has them in its menu.
//
// NO SCROLLBARS (the frame, point 9): a list shows the rows that fit its box,
// then turns like pages.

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
function Paged<T>({ list, render, empty, short }: { list: T[]; render: (item: T) => ReactNode; empty: ReactNode; short?: boolean }) {
  const [box, measured] = useFit<HTMLDivElement>();
  // A short list is already cut to size: it shows whole, with no pages.
  const fit = short ? Math.max(1, list.length) : measured;
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(list.length / fit));
  const at = Math.min(page, pages - 1);
  return (
    <>
      <div ref={box} className={short ? `${c.rows} ${c.rowsShort}` : c.rows}>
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
  group: Group;
  /** Lower is more pressing: late, due today, quick decisions, those needing time, later dates. */
  rank: number;
  /** Ties within a rank: oldest decision or soonest date first. */
  order: string;
}

/** Which of the three an issue belongs to, by its group on GitHub. */
function groupOf(item: Item): Group {
  if (item.group === 'family') return 'family';
  if (item.group === 'work') return 'work';
  return 'projects';
}

function waits(decisions: Item[], orders: Awaited<ReturnType<typeof waitingOrders>>, due: Due | null): Wait[] {
  const out: Wait[] = [];
  for (const s of due?.sources ?? []) {
    if (!s.ok) continue;
    const group = SOURCE_GROUP[s.key] ?? 'work';
    const u = s.unpaid;
    if (u && u.unpaid > 0) {
      out.push({
        key: `${s.key}:unpaid`,
        title: u.unpaid === 1 ? '1 invoice unpaid' : `${u.unpaid} invoices unpaid`,
        sub: s.name,
        right: u.overdue > 0 ? `${u.overdue} overdue` : '',
        late: u.overdue > 0,
        href: u.url,
        group,
        rank: u.overdue > 0 ? 0 : 2,
        order: '',
      });
    }
    for (const line of dueLines(s, due!.today)) out.push({ ...line, sub: s.name, group });
  }
  for (const i of decisions) {
    out.push({
      key: ref(i),
      title: i.title,
      sub: `${projectName(i.repo)}${needsTime(i) ? ', needs time' : ''}`,
      right: i.status === 'Answered' ? 'answered' : age(i.created_at),
      item: i,
      group: groupOf(i),
      // Quick answers first, then those that need time (his yes, 24 Dec 2026).
      rank: needsTime(i) ? 3 : 2,
      order: i.created_at,
    });
  }
  for (const o of orders ?? []) {
    out.push({
      key: `order:${o.ref}`,
      title: 'Order to send',
      sub: `Store: ${o.product}${o.size ? `, ${o.size}` : ''}`,
      right: '',
      href: `/work/shop/?order=${encodeURIComponent(o.ref)}`,
      group: 'projects',
      rank: 1,
      order: '',
    });
  }
  // The family tree's answers (Homie's, his ask of 27 Dec 2026): a count, never a name.
  const f = due?.family;
  if (f && f.waiting > 0) {
    out.push({ key: 'family:answers', title: f.waiting === 1 ? '1 family answer to look at' : `${f.waiting} family answers to look at`, sub: 'Family tree', right: '', href: f.url, group: 'family', rank: 2, order: '' });
  }
  return out.sort((x, y) => x.rank - y.rank || x.order.localeCompare(y.order));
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

/** How many a group shows before "Show all". */
const SHORT = 5;

function GroupPanel({ id, name, list, loaded, empty, onAnswered }: { id: Group; name: string; list: Wait[]; loaded: boolean; empty: string; onAnswered: (i: Item) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const opened = list.find((w) => w.key === open)?.item;
  const count = list.filter((w) => w.item?.status !== 'Answered').length;
  const shown = all ? list : list.slice(0, SHORT);
  return (
    <section className={c.panel} aria-label={name} id={id}>
      <h2>
        {name} <em>{loaded && count ? count : ''}</em>
      </h2>
      {opened ? (
        <Decision item={opened} onBack={() => setOpen(null)} onAnswered={() => onAnswered(opened)} />
      ) : (
        <>
          <Paged key={all ? 'all' : 'short'} short={!all} list={shown} render={(w) => <WaitRow key={w.key} w={w} onOpen={(x) => setOpen(x.key)} />} empty={loaded ? empty : ''} />
          {list.length > SHORT && (
            <button type="button" className={c.more} onClick={() => setAll(!all)}>
              {all ? 'Show fewer' : `Show all ${list.length}`}
            </button>
          )}
        </>
      )}
    </section>
  );
}

/** One line when the PC needs a look, and one when the briefing has stopped; nothing when all is well. */
function PcLine({ rig, now }: { rig: Rig | null; now: number }) {
  const wrong = pcTrouble(rig, now);
  const briefing = briefingOld(rig, now);
  return (
    <>
      {wrong.length > 0 && (
        <a className={c.pcLine} href="/work/pc/">
          <i aria-hidden="true" />
          <span>{wrong.join('. ')}</span>
        </a>
      )}
      {briefing && (
        <a className={c.pcLine} href="/work/briefing/">
          <i aria-hidden="true" />
          <span>{briefing}</span>
        </a>
      )}
    </>
  );
}

/* --- the page ---------------------------------------------------------------------- */

function useBoard() {
  const [board, failed, reload] = useRead(loadBoard);
  const all = useMemo(() => board?.groups.flatMap((g) => g.items) ?? [], [board]);
  return { board, failed, all, reload };
}

/** How often an open page reads again; the server's own poll of GitHub is as often. */
const REREAD_MS = 10 * 60_000;

/**
 * The clock the ages are counted by. It moves when the page reads again: every
 * ten minutes while it shows, and when it is come back to, so a page left open
 * neither goes quietly old nor calls its own age a fault.
 */
function useReread(read: () => Promise<unknown>): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let alive = true;
    const again = () => {
      if (document.visibilityState !== 'visible') return;
      void read().then(() => alive && setNow(Date.now()));
    };
    const timer = window.setInterval(again, REREAD_MS);
    document.addEventListener('visibilitychange', again);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', again);
    };
  }, [read]);
  return now;
}

const PANELS: Array<{ id: Group; name: string; empty: string }> = [
  { id: 'family', name: 'Family', empty: 'Nothing for the family needs you.' },
  { id: 'work', name: 'Work', empty: 'Nothing at work needs you.' },
  { id: 'projects', name: 'Projects', empty: 'No project needs you.' },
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

  const [orders] = useLive(waitingOrders);
  const [due, dueFailed, rereadDue] = useRead(loadDue);
  const [rig, rereadRig] = useLive(loadRig);
  const rereadBoard = board.reload;
  const now = useReread(useCallback(() => Promise.all([rereadBoard(), rereadDue(), rereadRig()]), [rereadBoard, rereadDue, rereadRig]));
  const decisions = useMemo(
    () =>
      board.all
        .filter((i) => i.status === 'Waiting on you')
        .map((i) => (answered.includes(ref(i)) ? { ...i, status: 'Answered' as const } : i)),
    [board.all, answered],
  );
  const grouped = useMemo(() => {
    const list = waits(decisions, orders, due);
    return {
      family: list.filter((w) => w.group === 'family'),
      work: list.filter((w) => w.group === 'work'),
      projects: list.filter((w) => w.group === 'projects'),
    };
  }, [decisions, orders, due]);

  // Empty is said only once every source has been asked.
  const loaded = (!!board.board || board.failed) && (!!due || dueFailed);
  const { lines, silent } = silence({ board: board.board, boardFailed: board.failed, due, dueFailed }, now);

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
      <PcLine rig={rig} now={now} />
      {lines.length > 0 && (
        <div className={c.silent} role="status">
          {lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
      <nav className={c.swipeTabs} aria-label="Today">
        {PANELS.map((p, n) => (
          <button key={p.id} type="button" className={n === shown ? c.swipeOn : undefined} onClick={() => show(n)}>
            {p.name}
          </button>
        ))}
      </nav>
      <div ref={strip} className={c.three} onScroll={onScroll}>
        {PANELS.map((p) => (
          <GroupPanel key={p.id} id={p.id} name={p.name} empty={silent[p.id] ? 'Not everything could be read.' : p.empty} list={grouped[p.id]} loaded={loaded} onAnswered={onAnswered} />
        ))}
      </div>
      <nav className={c.doors} aria-label="Your other apps">
        {OUTSIDE_APPS.map((app) => (
          <a key={app.key} href={app.href}>
            {app.name === 'Family tree' ? 'Tree' : app.name}
          </a>
        ))}
      </nav>
    </div>
  );
}
