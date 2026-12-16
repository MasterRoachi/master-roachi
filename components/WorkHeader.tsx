'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { appForPath, toolFor, WORK_APPS, WORK_FRONT, WORK_INSTALL, type ToolKey, type WorkApp } from '@/lib/work-tools';

/** Whether this is the work dashboard, which is the whole backend's page rather than a section's. */
const isFront = (path: string) => path.replace(/\/?$/, '/') === WORK_FRONT;
import DoorIcon, { AppIcon } from '@/app/work/DoorIcon';
import { COUNTS } from '@/app/work/home/sources';
import styles from './WorkHeader.module.css';

// The backend's own header, and all the chrome it has.
//
// The site's nav and footer are hidden under /work (see the guard in both of
// them), because none of it applies here: the backend is not part of the site
// being navigated, it is the thing the site is edited from.
//
// A TITLE THAT OPENS THE DOORS (his pick, 2026-11-10, "App frame: B" on the
// redesign page). The header is the page's title: the tool's icon and name, or
// the app's on its doors page. Pressing it opens this app's doors, with the
// other two apps under them. Nothing is fixed to the foot of the screen, so the
// page keeps the whole height, which Cards and the Sketchpad need. On a phone
// the doors slide up as a sheet; on a computer they drop down under the title.
//
// Moving to another app is a plain <a>: on the apps' own addresses that page
// belongs to another origin (worker/apps.ts forwards it), and next/link would
// try to prefetch it from this one.
//
// A SIDEBAR ON A COMPUTER (his call, 2026-11-10: "the dashboard like layout of
// the newest clients preview ... is the kind of layout i want for desktop").
// From 900px the title button and its doors give way to a fixed sidebar the
// way the CRM has one: the app's name, Dashboard, each tool with the count of
// what is waiting behind it, and the other apps at the foot. The page's own
// title then sits above the page (DeskTitle below). The phone keeps the title
// button; the two are drawn from one component and CSS shows one of them.

export default function WorkHeader() {
  const path = usePathname();
  const app = appForPath(path) ?? WORK_APPS[0];
  const here = toolFor(path);
  const front = isFront(path);
  const [open, setOpen] = useState(false);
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
    <SideNav here={here?.key ?? null} front={front} doors={!here && !front && path.replace(/\/?$/, '/') === '/work/'} />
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
        <span className={styles.name}>{here?.name ?? (front ? WORK_INSTALL.name : app.name)}</span>
        <span className={styles.caret} aria-hidden="true" />
      </button>

      {open && <div className={styles.backdrop} onClick={() => setOpen(false)} aria-hidden="true" />}

      {/* Everything on work., as the sidebar has it (his pick, 16 Dec 2026):
          the dashboard and the doors, then each section's tools under its
          name, in its colour. */}
      <nav id={panelId} className={styles.panel} hidden={!open} aria-label="Work">
        <span className={styles.grab} aria-hidden="true" />
        <div className={styles.panelTop}>
          <Link href={WORK_FRONT} className={styles.panelLink} aria-current={front ? 'page' : undefined}>
            Dashboard
          </Link>
          <Link href="/work/" className={styles.panelLink}>
            Doors
          </Link>
        </div>
        {WORK_APPS.map((section) => (
          <div key={section.key} className={styles.panelSection} style={{ '--accent': section.accent } as CSSProperties}>
            <Link href={section.home} className={styles.appHome}>
              {section.name}
            </Link>
            <ul className={styles.doors}>
              {section.tools.map((tool) => {
                const face = (
                  <>
                    <DoorIcon tool={tool.key} />
                    <span>{tool.name}</span>
                  </>
                );
                return (
                  <li key={tool.key}>
                    {tool.outside ? (
                      <a className={styles.door} href={tool.href} title={tool.what}>
                        {face}
                      </a>
                    ) : (
                      <Link
                        className={styles.door}
                        href={tool.href}
                        title={tool.what}
                        aria-current={here?.key === tool.key ? 'page' : undefined}
                      >
                        {face}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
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
    <img src={`/app-icons/${app.key}-mark.png`} alt="" className={className} decoding="async" />
  );
}

/** Every tool on work., in the sidebar's order. */
const ALL_TOOLS = WORK_APPS.flatMap((section) => section.tools);

/** The counts beside the tools, read once per page from home/sources.ts. */
function useCounts(tools: WorkApp['tools']): Partial<Record<ToolKey, number>> {
  const [counts, setCounts] = useState<Partial<Record<ToolKey, number>>>({});
  useEffect(() => {
    let alive = true;
    for (const tool of tools) {
      const count = COUNTS[tool.key];
      if (!count) continue;
      void count()
        .catch(() => null)
        .then((n) => {
          if (alive && n !== null) setCounts((was) => ({ ...was, [tool.key]: n }));
        });
    }
    return () => {
      alive = false;
    };
  }, [tools]);
  return counts;
}

/** Late is red, as the Boards page has it; every other count is plain. */
const RED: ToolKey[] = [];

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

function SideNav({ here, front, doors }: { here: ToolKey | null; front: boolean; doors: boolean }) {
  const counts = useCounts(ALL_TOOLS);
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
      {/* Everything on work. (his pick, 16 Dec 2026): the dashboard and the
          doors, then each section's tools under its name, in its colour. */}
      <nav aria-label="Work" className={styles.sideNav}>
        <ul className={styles.sideList}>
          <li>
            <Link href={WORK_FRONT} aria-current={front ? 'page' : undefined} style={sheen(0)} onPointerMove={trackSheen}>
              <span className={styles.sheen}>Dashboard</span>
            </Link>
          </li>
          <li>
            <Link href="/work/" aria-current={doors ? 'page' : undefined} style={sheen(1)} onPointerMove={trackSheen}>
              <span className={styles.sheen}>Doors</span>
            </Link>
          </li>
        </ul>
        {WORK_APPS.map((section) => (
          <div key={section.key} className={styles.sideSection} style={{ '--accent': section.accent } as CSSProperties}>
            <Link href={section.home} className={styles.sideHead}>
              <AppIcon app={section.key} />
              <span>{section.name}</span>
            </Link>
            <ul className={styles.sideList}>
              {section.tools.map((tool) => {
                const at = ALL_TOOLS.indexOf(tool) + 2;
                const n = counts[tool.key];
                const badge = n ? (
                  <span className={RED.includes(tool.key) ? styles.countBad : styles.count}>{n}</span>
                ) : null;
                return (
                  <li key={tool.key}>
                    {tool.outside ? (
                      <a href={tool.href} style={sheen(at)} onPointerMove={trackSheen}>
                        <span className={styles.sheen}>{tool.name} ↗</span>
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
 * The page's title on a computer, above the page: the site's page header
 * (see the return), with the date on the right as the CRM has it. On a dashboard the line is how much needs him across the app's
 * tools (the sidebar's counts added up); on a tool it is what the tool is for.
 * Hidden on a phone, where the header is the title.
 */
export function DeskTitle() {
  const path = usePathname();
  const app = appForPath(path) ?? WORK_APPS[0];
  const here = toolFor(path);
  const counts = useCounts(app.tools);
  const atDoors = !here && path.replace(/\/?$/, '/') === '/work/';
  const [today, setToday] = useState('');
  // The date is the browser's, so it is read after mount: the page is built
  // once, ahead of time, and a date baked into it would be the build's.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once, from the clock.
    setToday(new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }));
  }, []);
  const waiting = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
  // The work dashboard heads itself as Work, not as Admin, whose colour it
  // borrows: its list is every group's, not Admin's tools.
  if (isFront(path)) {
    return (
      <div className={styles.desk}>
        <div>
          <p className={`eyebrow ${styles.deskEyebrow}`}>{WORK_INSTALL.name}</p>
          <h1 className={styles.deskName}>Dashboard</h1>
          <p className={styles.deskLine}>What is waiting on you, and every group’s open work.</p>
        </div>
        <p className={styles.deskDate}>{today}</p>
      </div>
    );
  }
  // The page head (DESIGN.md, the frame): the eyebrow in the app's colour,
  // the title in heavy Archivo and a line under it, as the CRM and Kame
  // have it. No icon above, so the three read the same.
  return (
    <div className={styles.desk}>
      <div>
        {/* "Dashboard" is the work dashboard's alone since 16 Dec 2026: the
            doors page is titled Doors, and a section's home by its name. */}
        <p className={`eyebrow ${styles.deskEyebrow}`}>{atDoors ? WORK_INSTALL.name : app.name}</p>
        <h1 className={styles.deskName}>{here?.name ?? (atDoors ? 'Doors' : app.name)}</h1>
        {here ? (
          <p className={styles.deskLine}>{here.what}</p>
        ) : waiting > 0 ? (
          <p className={styles.deskWaiting}>{waiting} need you now</p>
        ) : (
          <p className={styles.deskLine}>{app.what}</p>
        )}
      </div>
      <p className={styles.deskDate}>{today}</p>
    </div>
  );
}
