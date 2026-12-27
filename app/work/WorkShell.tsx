'use client';

import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { WORK_ACCENT } from '@/lib/work-tools';
import styles from './work.module.css';

// The backend's ground: the public site's, applied here (his call,
// 2026-11-10: "look at the site masterroachi.com ... use its fonts, colors,
// and background etc").
//
// ONE COLOUR AND ONE SKY (the shared frame, point 10, agreed with Homie on
// 27 Dec 2026, command#78): Work is gold on a gold nebula, on every page,
// whatever its section (his note, 27 Dec: each app's nebula matches its
// accent). --accent, --accent-a and --accent-dim carry it, so
// every page (all written against --accent) takes it without a change. The
// nebula is strong at the right edge and faint behind the words; it replaces
// the starfield.
//
// THE CARD HOVER (DESIGN.md, .card-link): the site's project cards tilt toward
// the cursor and carry a light that follows it (components/ProjectCard). Here
// one handler on the shell does it for every card that is a link or a button:
// it finds the .card-link under the pointer and sets the same four custom
// properties the site's cards use. Panels that hold forms or lists do not
// move. The styles are in work.module.css.

/** Maximum tilt, in degrees, as the site's cards. */
const TILT = 5;

let lit: HTMLElement | null = null;

function unlight() {
  if (!lit) return;
  for (const p of ['--mx', '--my', '--rx', '--ry']) lit.style.removeProperty(p);
  lit = null;
}

function light(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== 'mouse') return;
  const card = (event.target as HTMLElement).closest<HTMLElement>('.card-link');
  if (card !== lit) unlight();
  if (!card) return;
  lit = card;
  const r = card.getBoundingClientRect();
  const px = (event.clientX - r.left) / r.width;
  const py = (event.clientY - r.top) / r.height;
  card.style.setProperty('--mx', `${event.clientX - r.left}px`);
  card.style.setProperty('--my', `${event.clientY - r.top}px`);
  card.style.setProperty('--ry', `${(px - 0.5) * TILT * 2}deg`);
  card.style.setProperty('--rx', `${(0.5 - py) * TILT * 2}deg`);
}

const STYLE = {
  '--accent': WORK_ACCENT,
  '--accent-a': WORK_ACCENT,
  '--accent-dim': `color-mix(in oklch, ${WORK_ACCENT} 14%, transparent)`,
} as CSSProperties;

export default function WorkShell({ children, className }: { children: ReactNode; className?: string }) {
  // The live gold sky (frame/sky.ts), loaded after the page is up; the still
  // picture shows until it draws, and stays where WebGL is missing.
  const sky = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    void import('./frame/sky').then(({ startSky }) => {
      if (!gone && sky.current) stop = startSky(sky.current);
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, []);
  return (
    <div className={`${styles.shell} ${className ?? ''}`} style={STYLE} onPointerMove={light} onPointerLeave={unlight}>
      <div ref={sky} className={styles.sky} aria-hidden="true" />
      {children}
    </div>
  );
}
