'use client';

import { Fragment, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { appForPath, isFront, toolFor, toolHref, WORK_APPS, WORK_FRONT, WORK_FRONT_NAME, WORK_INSTALL, type ToolKey, type WorkApp, type WorkTool } from '@/lib/work-tools';
import { useFramedView } from '@/app/work/frame/view';
import DoorIcon, { AppIcon } from '@/app/work/DoorIcon';
import { COUNTS, gameList, onRelease, type GameEntry } from '@/app/work/home/sources';
import { useLive } from '@/app/work/home/live';
import styles from './WorkHeader.module.css';

// The backend's own header, and all the chrome it has.
//
// The site's nav and footer are hidden under /work (see the guard in both of
// them), because none of it applies here: the backend is not part of the site
// being navigated, it is the thing the site is edited from.
//
// A TITLE THAT OPENS THE MENU (his pick, 2026-11-10, "App frame: B" on the
// redesign page). The header is the page's title: the tool's icon and name, or
// Today's. Pressing it opens the menu: Today, then each section's tools.
// Nothing is fixed to the foot of the screen, so the page keeps the whole
// height, which Cards and the Sketchpad need. On a phone the menu slides up as
// a sheet; from 720px it drops down under the title.
//
// THE PHONE MENU MATCHES THE SIDEBAR (his pick, 16 Dec 2026, work review p16):
// the count of what is waiting beside each tool, each tool's one line under
// its name (a touch screen never shows a title tooltip), and masterroachi.com
// at the foot.
//
// Pages on work. are next/link; the outside tools (Clients, Ohana) are other
// origins, so a plain <a>, which next/link would try to prefetch from this
// one. Kame's four views are plain <a> too: each is /work/kame/#<view>, and on
// that page only the hash changes (app/work/kame/Kame.tsx).
//
// A SIDEBAR ON A COMPUTER (his call, 2026-11-10: "the dashboard like layout of
// the newest clients preview ... is the kind of layout i want for desktop").
// From 900px the title button and its menu give way to a fixed sidebar the
// way the CRM has one: Work's name, Today, each section's tools with the count
// of what is waiting behind each. The page's own title then sits above the
// page (DeskTitle below). The phone keeps the title button; the two are drawn
// from one component and CSS shows one of them.

export default function WorkHeader() {
  const path = usePathname();
  const app = appForPath(path) ?? WORK_APPS[0];
  const here = useHere(path);
  const front = isFront(path);
  const [open, setOpen] = useState(false);
  const counts = useCounts(ALL_TOOLS);
  // The games the Games section lists (g1): from what the rig sent, never written here.
  const [games] = useLive(gameList);
  const panelId = useId();
  const button = useRef<HTMLButtonElement>(null);

  // A new page closes the doors: the press that opened them was to go there.
  // Setting state during render on a changed key, React's own pattern for
  // resetting on a prop change, rather than an effect that paints twice.
  const [seen, setSeen] = useState(path);
  if (seen !== path) {
    setSeen(path);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
    <SideNav here={here?.key ?? null} front={front} counts={counts} games={games ?? []} />
    <header className={styles.header}>
      <button
        ref={button}
        type="button"
        className={styles.title}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((was) => !was)}
      >
        {/* The section's own mark leads the phone top bar (DESIGN.md, the
            frame): the keys, the book and candle, the compass. */}
        <AppMark app={app} className={styles.mark} />
        <span className={styles.name}>{here?.view ? app.name : (here?.name ?? WORK_FRONT_NAME)}</span>
        <span className={styles.caret} aria-hidden="true" />
      </button>

      {open && <div className={styles.backdrop} onClick={() => setOpen(false)} aria-hidden="true" />}

      {/* Everything on work., as the sidebar has it: Today, then each
          section's tools under its name, in its colour (his picks, 16 Dec
          2026, work review p2 and p16). */}
      <nav id={panelId} className={styles.panel} hidden={!open} aria-label="Work">
        <span className={styles.grab} aria-hidden="true" />
        <div className={styles.panelTop}>
          <Link href={WORK_FRONT} className={styles.panelLink} aria-current={front ? 'page' : undefined}>
            {WORK_FRONT_NAME}
          </Link>
        </div>
        {WORK_APPS.filter((section) => section.tools.length > 0).map((section) => (
          <div key={section.key} className={styles.panelSection} style={{ '--accent': section.accent } as CSSProperties}>
            <p className={styles.appHome}>{section.name}</p>
            <ul className={styles.doors}>
              {section.tools.map((tool) => {
                const n = counts[tool.key];
                const face = (
                  <>
                    <DoorIcon tool={tool.key} />
                    <span className={styles.doorText}>
                      <span className={styles.doorName}>
                        {tool.name}
                        {tool.outside ? ' ↗' : ''}
                      </span>
                      <span className={styles.doorWhat}>{tool.what}</span>
                    </span>
                    {n ? <span className={styles.panelCount}>{n}</span> : null}
                  </>
                );
                return (
                  <Fragment key={tool.key}>
                  <li>
                    {tool.outside ? (
                      <a className={styles.door} href={tool.href}>
                        {face}
                      </a>
                    ) : tool.view ? (
                      <a className={styles.door} href={toolHref(tool)} onClick={() => setOpen(false)} aria-current={here?.key === tool.key ? 'page' : undefined}>
                        {face}
                      </a>
                    ) : (
                      <Link className={styles.door} href={tool.href} onClick={() => setOpen(false)} aria-current={here?.key === tool.key ? 'page' : undefined}>
                        {face}
                      </Link>
                    )}
                  </li>
                  {/* Each game under Games (g1), from what the rig sent. */}
                  {tool.key === 'games' &&
                    (games ?? []).map((game) => (
                      <li key={game.key}>
                        <Link className={styles.door} href={gameHref(game)} onClick={() => setOpen(false)}>
                          <DoorIcon tool="games" />
                          <span className={styles.doorText}>
                            <span className={styles.doorName}>{game.name}</span>
                            {game.premise && <span className={styles.doorWhat}>{game.premise}</span>}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </Fragment>
                );
              })}
            </ul>
          </div>
        ))}
        <a className={styles.panelSite} href="https://masterroachi.com/">
          masterroachi.com ↗
        </a>
      </nav>
    </header>
    </>
  );
}

/**
 * The app's own mark (his picks, 2026-11-11, in the lantern's style): the
 * light lines only, on transparency, so it sits on any of the backend's
 * surfaces. Cut to 128px tall; Learn's book is wide. Decorative, since the
 * app's name is always beside it.
 */
function AppMark({ app, className }: { app: WorkApp; className: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a fixed local PNG; next/image needs a loader in a static export.
    <img src={`/app-icons/${app.mark}-mark.png`} alt="" className={className} decoding="async" />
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

/** Every tool on work., in the sidebar's order. */
const ALL_TOOLS = WORK_APPS.flatMap((section) => section.tools);

/**
 * The counts beside the tools, from home/sources.ts. Read on mount and read
 * again whenever something held is released, so a habit ticked in Today's
 * band shows in the menus at once.
 */
function useCounts(tools: WorkApp['tools']): Partial<Record<ToolKey, number>> {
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
 * The nav sheens, in DESIGN.md's order: each link in the sidebar lights in
 * its own colour, as the site's nav does (his ruling, 11 Nov). Decoration
 * only; state is the app's --accent and the meaning colours.
 */
const SHEENS = [
  'oklch(97% 0 0)',
  'oklch(86% 0.2 135)',
  'oklch(84% 0.16 92)',
  'oklch(72% 0.26 350)',
  'oklch(74% 0.15 250)',
  'oklch(80% 0.12 190)',
  'oklch(76% 0.17 55)',
];
const sheen = (at: number) => ({ '--sheen': SHEENS[at % SHEENS.length] }) as CSSProperties;

/** Where the pointer is over a link, for the sheen's light (Nav.tsx's way). */
function trackSheen(event: ReactPointerEvent<HTMLElement>) {
  const el = event.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${event.clientX - r.left}px`);
  el.style.setProperty('--my', `${event.clientY - r.top}px`);
}

/** A game's own page: the one Games page, told which game. */
const gameHref = (game: GameEntry) => `/work/games/?g=${encodeURIComponent(game.key)}`;

function SideNav({
  here,
  front,
  counts,
  games,
}: {
  here: ToolKey | null;
  front: boolean;
  counts: Partial<Record<ToolKey, number>>;
  games: GameEntry[];
}) {
  return (
    <aside className={styles.side}>
      {/* The brand block (DESIGN.md, the frame): the mark, the app's name in
          the wordmark face, and "Master Roachi ↗" under it, back to the
          public site. The same block as the CRM's and Kame's. Work wears
          Admin's keys (his pick, 16 Dec 2026). */}
      <a className={styles.brand} href="https://masterroachi.com/" title="masterroachi.com">
        <img src={`/app-icons/${WORK_INSTALL.icons}-mark.png`} alt="" className={styles.brandMark} decoding="async" />
        <span className={styles.brandText}>
          <span className={styles.wordmark}>{WORK_INSTALL.name}</span>
          <span className={styles.brandBack}>Master Roachi ↗</span>
        </span>
      </a>
      {/* Everything on work.: Today, then each section's tools under its
          name, in its colour (his picks, 16 Dec 2026, work review p1 and
          p2). A section has no home now, so its name is a label. */}
      <nav aria-label="Work" className={styles.sideNav}>
        <ul className={styles.sideList}>
          <li>
            <Link href={WORK_FRONT} aria-current={front ? 'page' : undefined} style={sheen(0)} onPointerMove={trackSheen}>
              <span className={styles.sheen}>{WORK_FRONT_NAME}</span>
            </Link>
          </li>
        </ul>
        {WORK_APPS.filter((section) => section.tools.length > 0).map((section) => (
          <div key={section.key} className={styles.sideSection} style={{ '--accent': section.accent } as CSSProperties}>
            <p className={styles.sideHead}>
              <AppIcon app={section.key} />
              <span>{section.name}</span>
            </p>
            <ul className={styles.sideList}>
              {section.tools.map((tool) => {
                const at = ALL_TOOLS.indexOf(tool) + 1;
                const n = counts[tool.key];
                const badge = n ? <span className={styles.count}>{n}</span> : null;
                return (
                  <Fragment key={tool.key}>
                  <li>
                    {tool.outside ? (
                      <a href={tool.href} style={sheen(at)} onPointerMove={trackSheen}>
                        <span className={styles.sheen}>{tool.name} ↗</span>
                      </a>
                    ) : tool.view ? (
                      <a href={toolHref(tool)} aria-current={here === tool.key ? 'page' : undefined} style={sheen(at)} onPointerMove={trackSheen}>
                        <span className={styles.sheen}>{tool.name}</span>
                        {badge}
                      </a>
                    ) : (
                      <Link
                        href={tool.href}
                        aria-current={here === tool.key ? 'page' : undefined}
                        style={sheen(at)}
                        onPointerMove={trackSheen}
                      >
                        <span className={styles.sheen}>{tool.name}</span>
                        {badge}
                      </Link>
                    )}
                  </li>
                  {tool.key === 'games' &&
                    games.map((game, n) => (
                      <li key={game.key} className={styles.sub}>
                        <Link href={gameHref(game)} style={sheen(ALL_TOOLS.length + 1 + n)} onPointerMove={trackSheen}>
                          <span className={styles.sheen}>{game.name}</span>
                        </Link>
                      </li>
                    ))}
                  </Fragment>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}

/**
 * The page's title on a computer, above the page: the site's page header,
 * with the date on the right as the CRM has it. On a tool, its name and what
 * it is for; on Today, Today (work review p2). "N need you now" went with the
 * section homes: what needs him is Today's Waiting on you band, so "needs
 * you" means one thing (work review p4). Hidden on a phone, where the header
 * is the title.
 */
export function DeskTitle() {
  const path = usePathname();
  const app = appForPath(path) ?? WORK_APPS[0];
  const here = toolFor(path);
  const kame = app.key === 'kame';
  const [today, setToday] = useState('');
  // The date is the browser's, so it is read after mount: the page is built
  // once, ahead of time, and a date baked into it would be the build's.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once, from the clock.
    setToday(new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }));
  }, []);
  // The page head (DESIGN.md, the frame): the eyebrow in the app's colour,
  // the title in heavy Archivo and a line under it, as the CRM and Kame
  // have it. No icon above, so the three read the same.
  // Kame's frame takes the whole height beside the sidebar, its own view names included.
  if (kame) return null;
  return (
    <div className={styles.desk}>
      <div>
        <p className={`eyebrow ${styles.deskEyebrow}`}>{here ? app.name : WORK_INSTALL.name}</p>
        <h1 className={styles.deskName}>{here?.name ?? WORK_FRONT_NAME}</h1>
        <p className={styles.deskLine}>{here ? here.what : 'What is waiting on you, and every group’s open work.'}</p>
      </div>
      <p className={styles.deskDate}>{today}</p>
    </div>
  );
}
