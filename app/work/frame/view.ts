'use client';

import { useEffect, useState } from 'react';

// Which view of a framed app (Kame, Clients) is showing, for the sidebar's
// "you are here". A sidebar link sets the page's hash (/work/kame/#tasks); the
// app itself says when its view changes, and the page passes that on with a
// `framed-view` event, because a deep link (#/b/12/) is not a view's name and
// history.replaceState fires no hashchange.

export const VIEW_EVENT = 'framed-view';

/** The view a hash names, when it is one of the app's; null for a deep link or none. */
export function viewOf(hash: string, views: readonly string[]): string | null {
  const v = hash.replace(/^#/, '');
  return views.includes(v) ? v : null;
}

let current: string | null = null;

/** Called by the frame's page when the app says which view it shows. */
export function announceView(view: string | null): void {
  current = view;
  window.dispatchEvent(new Event(VIEW_EVENT));
}

/** The view showing: what the app last said, else what the hash names. */
export function useFramedView(views: readonly string[]): string | null {
  const [view, setView] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setView(viewOf(window.location.hash, views) ?? (current && views.includes(current) ? current : null));
    read();
    window.addEventListener('hashchange', read);
    window.addEventListener(VIEW_EVENT, read);
    return () => {
      window.removeEventListener('hashchange', read);
      window.removeEventListener(VIEW_EVENT, read);
    };
  }, [views]);
  return view;
}
