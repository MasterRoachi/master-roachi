'use client';

import { Fragment, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { isFront, toolFor, toolHref, WORK_APPS, WORK_FRONT, WORK_FRONT_NAME, WORK_INSTALL, type ToolKey, type WorkApp, type WorkTool } from '@/lib/work-tools';
import { useFramedView } from '@/app/work/frame/view';
import { goBack, useDepth } from '@/app/work/frame/back';
import { COUNTS, gameList, onRelease } from '@/app/work/home/sources';
import { useLive } from '@/app/work/home/live';
import WorkSearch, { SEARCH_OPEN, openSearch } from './WorkSearch';
import { loadBoard } from '@/app/work/today/parts';
import { projectName } from '@/lib/work-posters';
import styles from './WorkHeader.module.css';

// Work's frame: the menu, the phone's bar, Add, and the title line.
//
// THE SHARED FRAME (agreed with Homie on 27 Dec 2026, command#78, from the
// looks page's "The same in all three apps"; his pick for Work is Cockpit).
// Work, Ohana and the library each build it in their own code and match:
//
//   1. a phone below 820px wide, a PC from 820px;
//   2. on the PC a menu down the left, 236px, that always fits the screen and
//      never scrolls: the app's name, plain-word groups under small headings
//      in the accent, counts on the right, the open row filled. Anything long
//      gets a page of its own (Work's games are on the Games page now);
//   3. on the phone a bar of five at the foot, 62px and the safe area, an icon
//      over a word in each, Add raised in the middle. No floating +, and no
//      title that opens a list (which replaces his pick of 10 Nov 2026);
//   4. one Add: "+ Add" in the menu's foot on the PC, the middle of the bar on
//      the phone;
//   5. one title line: the title left, the date or the page's tools right;
//   6. book lettering for titles, plain letters for everything else;
//   7. a word on every tab and button;
//   8. Back to where you came from, inside the app (frame/back.ts);
//   9. no scrollbar ever drawn;
//  10. the nebula in the app's own sky: Work's is blue, its accent amber.
//
// Pages on work. are next/link; the outside tools (Ohana, the library, the
// tree) are other origins, so a plain <a>. A framed app's views (Kame,
// Clients) are plain <a> too: each is <page>#<view>, and on that page only the
// hash changes (app/work/frame/Framed.tsx).

/** Every tool on work., in the menu's order. */
const ALL_TOOLS = WORK_APPS.flatMap((section) => section.tools);
/** A section's tools as the menus show them: without the unlisted pages. */
const listed = (s: WorkApp) => s.tools.filter((t) => !t.unlisted);
/** The sections the menu shows: those with tools, Family apart (its doors are in the foot). */
const SECTIONS = WORK_APPS.filter((s) => listed(s).length > 0 && s.key !== 'family');
const FAMILY = WORK_APPS.find((s) => s.key === 'family')?.tools ?? [];

/** What Add offers: Work's own things to make, each on the page that makes it. */
const ADDS: Array<{ name: string; what: string; href: string; plain?: boolean }> = [
  { name: 'A task', what: 'In Kame, for a block to be spent on', href: '/work/kame/#tasks', plain: true },
  // The CRM opens its add sheet from this address, then takes ?add off it
  // (Sigma-T4's, live 27 Dec 2026 with the CRM in Work's frame).
  { name: 'A client or lead', what: 'In Clients, a business to add', href: '/work/clients/#/accounts/?add=business', plain: true },
  // The CRM opens a new quote or invoice from these (Sigma-T4's, 28 Dec 2026).
  { name: 'A quote', what: 'In Clients, a new quote', href: '/work/clients/#/money/?quote=new', plain: true },
  { name: 'An invoice', what: 'In Clients, a new invoice', href: '/work/clients/#/money/?invoice=new', plain: true },
  { name: 'A post', what: 'A draft in Writing', href: '/work/writing/' },
];

export default function WorkHeader() {
  const path = usePathname();
  const here = useHere(path);
  const front = isFront(path);
  const counts = useCounts(ALL_TOOLS);
  const [adding, setAdding] = useState(false);
  const [searching, setSearching] = useState(false);

  // A new page closes Add and Search: the press that opened it was to go there.
  const [seen, setSeen] = useState(path);
  if (seen !== path) {
    setSeen(path);
    setAdding(false);
    setSearching(false);
  }

  // Search opens from its buttons (WorkSearch's event), and from / or Ctrl+K
  // anywhere a field does not have the focus.
  useEffect(() => {
    const open = () => setSearching(true);
    const onKey = (event: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if ((event.key === 'k' && (event.ctrlKey || event.metaKey)) || (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey)) {
        event.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener(SEARCH_OPEN, open);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener(SEARCH_OPEN, open);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <>
      <Suspense fallback={null}>
        <Depth />
      </Suspense>
      <SideNav here={here?.key ?? null} front={front} counts={counts} onAdd={() => setAdding(true)} />
      <PhoneBar here={here} front={front} onAdd={() => setAdding(true)} />
      {adding && <AddSheet onClose={() => setAdding(false)} />}
      {searching && <WorkSearch onClose={() => setSearching(false)} />}
    </>
  );
}

/** Counts the app's own navigations, for Back (frame/back.ts). */
function Depth() {
  useDepth();
  return null;
}

/** The section a tool is in. */
const sectionOf = (tool: WorkTool | null): WorkApp | null => (tool ? (WORK_APPS.find((s) => s.tools.includes(tool)) ?? null) : null);

/** A tool's link, by kind: another origin, a framed view, or a page of ours. */
function ToolLink({ tool, current, className, children }: { tool: WorkTool; current?: boolean; className?: string; children: React.ReactNode }) {
  const aria = current ? ('page' as const) : undefined;
  if (tool.outside) return <a className={className} href={tool.href}>{children}</a>;
  if (tool.view) return <a className={className} href={toolHref(tool)} aria-current={aria}>{children}</a>;
  return <Link className={className} href={tool.href} aria-current={aria}>{children}</Link>;
}

function SideNav({ here, front, counts, onAdd }: { here: ToolKey | null; front: boolean; counts: Partial<Record<ToolKey, number>>; onAdd: () => void }) {
  return (
    <aside className={styles.side}>
      <a className={styles.brand} href="https://masterroachi.com/" title="masterroachi.com">
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed local PNG; next/image needs a loader in a static export. */}
        <img src={`/app-icons/${WORK_INSTALL.icons}-mark.png`} alt="" className={styles.brandMark} decoding="async" />
        <span className={styles.wordmark}>{WORK_INSTALL.name}</span>
      </a>
      <button type="button" className={styles.search} onClick={openSearch}>
        <SearchMark />
        <span>Search</span>
        <kbd>/</kbd>
      </button>
      <nav aria-label="Work" className={styles.groups}>
        <div className={styles.group}>
          <Link href={WORK_FRONT} className={styles.row} aria-current={front ? 'page' : undefined}>
            <span>{WORK_FRONT_NAME}</span>
          </Link>
        </div>
        {SECTIONS.map((section) => (
          <div key={section.key} className={styles.group}>
            <p className={styles.head}>{section.name}</p>
            {listed(section).map((tool) => (
              <ToolLink key={tool.key} tool={tool} current={here === tool.key} className={styles.row}>
                <span>{tool.name}</span>
                {counts[tool.key] ? <em>{counts[tool.key]}</em> : null}
              </ToolLink>
            ))}
          </div>
        ))}
      </nav>
      <div className={styles.foot}>
        <button type="button" className={styles.add} onClick={onAdd}>
          + Add
        </button>
        <nav className={styles.family} aria-label="Family">
          {FAMILY.map((tool) => (
            <a key={tool.key} href={tool.href}>
              {tool.name === 'Family tree' ? 'Tree' : tool.name}
            </a>
          ))}
        </nav>
      </div>
    </aside>
  );
}

/** The bar's marks, on the 24-unit grid, in currentColor. */
const MARKS = {
  today: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  kame: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v5l3 2',
  add: 'M12 5v14M5 12h14',
  work: 'M4 8h16v12H4zM9 8V5h6v3',
  projects: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
} as const;

/** A magnifying glass, in the frame's line style. */
function SearchMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={styles.searchMark}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </svg>
  );
}

function Mark({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}

function PhoneBar({ here, front, onAdd }: { here: WorkTool | null; front: boolean; onAdd: () => void }) {
  const at = front ? 'today' : (sectionOf(here)?.key ?? null);
  const first = (key: string) => WORK_APPS.find((s) => s.key === key)!.tools[0];
  const slot = (key: 'kame' | 'work' | 'projects', name: string) => (
    <ToolLink tool={first(key)} className={at === key ? styles.on : undefined}>
      <Mark d={MARKS[key]} />
      <span>{name}</span>
    </ToolLink>
  );
  return (
    <nav className={styles.bar} aria-label="Work">
      <Link href={WORK_FRONT} className={at === 'today' ? styles.on : undefined} aria-current={front ? 'page' : undefined}>
        <Mark d={MARKS.today} />
        <span>{WORK_FRONT_NAME}</span>
      </Link>
      {slot('kame', 'Kame')}
      <button type="button" className={styles.barAdd} onClick={onAdd}>
        <Mark d={MARKS.add} />
        <span>Add</span>
      </button>
      {slot('work', 'Work')}
      {slot('projects', 'Projects')}
    </nav>
  );
}

function AddSheet({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={styles.sheet}
      aria-label="Add"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) ref.current?.close();
      }}
    >
      <div className={styles.sheetIn}>
        <div className={styles.sheetHead}>
          <h2>Add</h2>
          <button type="button" onClick={() => ref.current?.close()}>
            Close
          </button>
        </div>
        <ul>
          {/* An idea is written here, in the sheet: Work's own API takes it
              (worker/ideas.ts). The rest live in apps that make them. */}
          <li>
            <NoteQuick onDone={() => ref.current?.close()} />
          </li>
          <li>
            <IdeaQuick onDone={() => ref.current?.close()} />
          </li>
          {ADDS.map((a) => (
            <li key={a.name}>
              {a.plain ? (
                <a href={a.href} onClick={() => ref.current?.close()}>
                  <b>{a.name}</b>
                  <small>{a.what}</small>
                </a>
              ) : (
                <Link href={a.href} onClick={() => ref.current?.close()}>
                  <b>{a.name}</b>
                  <small>{a.what}</small>
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}

/**
 * "A thought or task for a project" (28 Dec 2026): a line, and the project
 * it belongs to, filed as an issue in that project's Inbox (worker/note.ts).
 * The projects are the board's; on a game's page its own comes first.
 */
function NoteQuick({ onDone }: { onDone: () => void }) {
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [board] = useLive(loadBoard);
  const [games] = useLive(gameList);
  const [repo, setRepo] = useState('');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const repos = useMemo(() => {
    const seen = [...new Set((board?.groups ?? []).flatMap((g) => g.items.map((i) => i.repo)))];
    return seen.sort((a, b) => projectName(a).localeCompare(projectName(b)));
  }, [board]);
  const here = games?.find((g) => g.key === params.get('g'))?.repo ?? '';
  const chosen = repo || (repos.includes(here) ? here : '');

  if (!open) {
    return (
      <button type="button" className={styles.sheetRow} onClick={() => setOpen(true)}>
        <b>A thought or task</b>
        <small>For a project, into its Inbox</small>
      </button>
    );
  }
  if (done) {
    return (
      <div className={styles.quick}>
        <b>Added to {projectName(done)}</b>
        <small>It is in the project&rsquo;s Inbox, and on Today after the next read.</small>
        <div className={styles.quickRow}>
          <button type="button" onClick={onDone}>
            Close
          </button>
        </div>
      </div>
    );
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !chosen) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch('/work/api/note', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ repo: chosen, title: title.trim(), text: text.trim() || undefined }),
      });
      if (!r.ok) {
        const d = (await r.json().catch(() => null)) as { error?: string } | null;
        throw new Error(d?.error ?? `Not added (${r.status})`);
      }
      setDone(chosen);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not added');
    }
    setBusy(false);
  };

  return (
    <form className={styles.quick} onSubmit={(event) => void save(event)}>
      <b>A thought or task</b>
      <select value={chosen} onChange={(e) => setRepo(e.target.value)} aria-label="Which project" required>
        <option value="" disabled>
          {board ? 'Which project?' : 'Reading the projects…'}
        </option>
        {repos.map((r) => (
          <option key={r} value={r}>
            {projectName(r)}
          </option>
        ))}
      </select>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What is it?" aria-label="What it is" maxLength={200} autoFocus />
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="More on it (you can leave this)" aria-label="More on it" rows={2} maxLength={4000} />
      {error && <p className={styles.quickError}>{error}</p>}
      <div className={styles.quickRow}>
        <button type="submit" disabled={busy || !title.trim() || !chosen}>
          {busy ? 'Adding…' : 'Add it'}
        </button>
        <button type="button" onClick={() => setOpen(false)} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}

const IDEA_KINDS = [
  { kind: 'game', name: 'Game' },
  { kind: 'app', name: 'App' },
  { kind: 'terrath', name: 'Terrath' },
] as const;

/** Said when an idea is added from the sheet, so an open Ideas page reads its list again. */
export const IDEAS_CHANGED = 'work-ideas-changed';

/** "An idea": a title, its kind and a line, saved straight to Ideas. */
function IdeaQuick({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<(typeof IDEA_KINDS)[number]['kind']>('game');
  const [what, setWhat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <button type="button" className={styles.sheetRow} onClick={() => setOpen(true)}>
        <b>An idea</b>
        <small>A game, an app or a Terrath pitch, saved to Ideas</small>
      </button>
    );
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch('/work/api/ideas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'add', title: title.trim(), kind, what: what.trim() || undefined }),
      });
      if (!r.ok) {
        const d = (await r.json().catch(() => null)) as { error?: string } | null;
        throw new Error(d?.error ?? `Not saved (${r.status})`);
      }
      window.dispatchEvent(new Event(IDEAS_CHANGED));
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not saved');
      setBusy(false);
    }
  };

  return (
    <form className={styles.quick} onSubmit={(event) => void save(event)}>
      <b>An idea</b>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What is it called?" aria-label="The idea’s title" maxLength={200} autoFocus />
      <div className={styles.kinds} role="group" aria-label="Kind">
        {IDEA_KINDS.map((k) => (
          <button key={k.kind} type="button" className={kind === k.kind ? styles.kindOn : undefined} aria-pressed={kind === k.kind} onClick={() => setKind(k.kind)}>
            {k.name}
          </button>
        ))}
      </div>
      <textarea value={what} onChange={(e) => setWhat(e.target.value)} placeholder="A line on it (you can leave this)" aria-label="A line on it" rows={2} maxLength={1000} />
      {error && <p className={styles.quickError}>{error}</p>}
      <div className={styles.quickRow}>
        <button type="submit" className={styles.quickSave} disabled={busy || !title.trim()}>
          {busy ? 'Saving…' : 'Save to Ideas'}
        </button>
        <button type="button" onClick={() => setOpen(false)} disabled={busy}>
          Back
        </button>
      </div>
    </form>
  );
}

/**
 * The tool this page is: on a framed app's page (Kame, Clients), the view
 * showing; anywhere else, the page's own.
 */
function useHere(path: string): WorkTool | null {
  const tool = toolFor(path);
  const siblings = useMemo(() => (tool?.view ? ALL_TOOLS.filter((t) => t.href === tool.href) : []), [tool]);
  const views = useMemo(() => siblings.flatMap((t) => (t.view ? [t.view] : [])), [siblings]);
  const view = useFramedView(views);
  if (!tool?.view) return tool;
  return siblings.find((t) => t.view === view) ?? tool;
}

/**
 * The counts beside the tools, from home/sources.ts. Read on mount and read
 * again whenever something held is released, so a change made on a page shows
 * in the menu at once.
 */
function useCounts(tools: WorkTool[]): Partial<Record<ToolKey, number>> {
  const [counts, setCounts] = useState<Partial<Record<ToolKey, number>>>({});
  useEffect(() => {
    let alive = true;
    const read = () => {
      for (const tool of tools) {
        const count = COUNTS[tool.key];
        if (!count) continue;
        void count()
          .catch(() => null)
          .then((n) => {
            if (alive && n !== null) setCounts((was) => ({ ...was, [tool.key]: n }));
          });
      }
    };
    read();
    const stop = onRelease(read);
    return () => {
      alive = false;
      stop();
    };
  }, [tools]);
  return counts;
}

/**
 * THE TITLE LINE (the frame, point 5): the page's title on the left, the date
 * or the page's tools on the right, one line, no label above it and nothing
 * under it. On Today the title is the day itself, and no other page repeats
 * the date (the looks page: "Today gives the date three times"). On a page inside another
 * (a game, inside Games) Back leads it. On the phone the section's other
 * pages follow it as word tabs, since the bar names only the sections.
 * A framed app (Kame, Clients) draws its own title, so there only the tabs.
 */
export function DeskTitle() {
  return (
    <Suspense fallback={null}>
      <TitleLine />
    </Suspense>
  );
}

function TitleLine() {
  const path = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const front = isFront(path);
  const here = useHere(path);
  const section = sectionOf(here);
  const framed = !!here?.view;
  const [games] = useLive(gameList);
  const [today, setToday] = useState('');
  const [short, setShort] = useState('');
  // The date is the browser's, read after mount: the page is built ahead of
  // time, and a date baked into it would be the build's.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once, from the clock.
    setToday(new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }));
    // The phone's, short enough to stay on one line beside Briefing.
    setShort(new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }));
  }, []);

  // A page inside another: a game inside Games, and a game's view inside the game.
  const game = here?.key === 'games' ? params.get('g') : null;
  const inner = game && (params.get('v') || params.get('c') || params.get('doc') !== null);
  const parent = game ? (inner ? `/work/games/?g=${encodeURIComponent(game)}` : '/work/games/') : null;
  const gameName = game ? (games?.find((g) => g.key === game)?.name ?? 'Game') : null;

  const title = front ? today || WORK_FRONT_NAME : (gameName ?? here?.name ?? WORK_FRONT_NAME);
  const tabs = section && listed(section).length > 1 ? listed(section) : null;

  // The row of tabs opens with this page's in the middle, so the last one is
  // never off the side (command#102). Only the row moves, never the page.
  const row = useRef<HTMLElement>(null);
  const tab = here?.key;
  useEffect(() => {
    const nav = row.current;
    const on = nav?.querySelector<HTMLElement>('[aria-current]');
    if (!nav || !on) return;
    const a = nav.getBoundingClientRect();
    const b = on.getBoundingClientRect();
    nav.scrollLeft += b.left + b.width / 2 - (a.left + a.width / 2);
  }, [tab]);

  return (
    <div className={styles.titleWrap}>
      {!framed && (
        <div className={styles.title}>
          {parent && (
            <button type="button" className={styles.back} onClick={() => goBack(parent, router.push)}>
              ‹ Back
            </button>
          )}
          {front && today ? (
            <h1>
              <span className={styles.wide}>{today}</span>
              <span className={styles.narrow}>{short}</span>
            </h1>
          ) : (
            <h1>{title}</h1>
          )}
          {/* The page's tool on the right: the Morning Briefing, on a page of
              its own since 28 Dec 2026. */}
          <div className={styles.titleRight}>
            {front && (
              <Link href="/work/briefing/" className={styles.titleTool}>
                <span className={styles.wide}>Morning briefing</span>
                <span className={styles.narrow}>Briefing</span>
              </Link>
            )}
            {/* The phone's way to Search; the PC's is in the menu. */}
            <button type="button" className={styles.searchIcon} onClick={openSearch} aria-label="Search">
              <SearchMark />
            </button>
          </div>
        </div>
      )}
      {tabs && (
        <nav ref={row} className={styles.tabs} aria-label={section!.name}>
          {tabs.map((tool) => (
            <Fragment key={tool.key}>
              <ToolLink tool={tool} current={here?.key === tool.key} className={here?.key === tool.key ? styles.tabOn : undefined}>
                {tool.name}
              </ToolLink>
            </Fragment>
          ))}
        </nav>
      )}
    </div>
  );
}
