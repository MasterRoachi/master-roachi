'use client';

import { useEffect, useState } from 'react';

// Which of Kame's views is showing on /work/kame/, for the sidebar's "you are
// here". The address's hash says it (/work/kame/#tasks); the page keeps the
// hash in step with the frame and says so with a `kame-view` event, because
// history.replaceState fires no hashchange.

export const KAME_VIEWS = ['now', 'tasks', 'review', 'rule'] as const;
export type KameView = (typeof KAME_VIEWS)[number];

/** The view a hash names, or Now. */
export function viewOf(hash: string): KameView {
  const v = hash.replace(/^#/, '');
  return (KAME_VIEWS as readonly string[]).includes(v) ? (v as KameView) : 'now';
}

export const VIEW_EVENT = 'kame-view';

export function useKameView(): KameView {
  const [view, setView] = useState<KameView>('now');
  useEffect(() => {
    const read = () => setView(viewOf(window.location.hash));
    read();
    window.addEventListener('hashchange', read);
    window.addEventListener(VIEW_EVENT, read);
    return () => {
      window.removeEventListener('hashchange', read);
      window.removeEventListener(VIEW_EVENT, read);
    };
  }, []);
  return view;
}
