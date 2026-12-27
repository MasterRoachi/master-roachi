'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

// BACK, the same in Work, Ohana and the library (the shared frame, point 8,
// agreed with Homie on 27 Dec 2026, command#78): Back goes to where you came
// from, but only if that was inside the app. A deep link (a notification, a
// door from another app) has nothing of ours behind it, and history.back()
// would leave the app, so then Back goes to the page's parent instead.
//
// How "came from inside" is known: a depth counter in sessionStorage. Each
// navigation inside the app adds one; the browser's own back takes one off; a
// fresh load starts at nought (a reload keeps it, since the history it counts
// is still there).

const KEY = 'work-depth';

function read(): number {
  try {
    return Math.max(0, Number(sessionStorage.getItem(KEY)) || 0);
  } catch {
    return 0;
  }
}

function write(n: number) {
  try {
    sessionStorage.setItem(KEY, String(Math.max(0, n)));
  } catch {
    // Private mode with storage off: Back always goes to the parent.
  }
}

let popped = false;
let seen: string | null = null;

/** Count the app's own navigations. Called once, from the shell. */
export function useDepth() {
  const path = usePathname();
  const search = useSearchParams();
  const here = `${path}?${search.toString()}`;

  useEffect(() => {
    const onPop = () => {
      popped = true;
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (seen === null) {
      // The first page of this load.
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      if (nav?.type !== 'reload' && nav?.type !== 'back_forward') write(0);
    } else if (seen !== here) {
      write(popped ? read() - 1 : read() + 1);
    }
    popped = false;
    seen = here;
  }, [here]);
}

/** Go back: through history if we came from inside the app, else to `parent`. */
export function goBack(parent: string, push: (href: string) => void) {
  if (read() > 0) {
    history.back();
  } else {
    push(parent);
  }
}
