'use client';

import { useEffect, useRef, useState } from 'react';
import { announceView, viewOf } from './view';
import styles from './framed.module.css';

// Another of his apps inside Work (his word, 26 Dec 2026: Kame, then
// Clients, "in the same place as the other content on work"), in a frame, in
// the place every other page of Work has, with its views in the sidebar.
//
// The frame is <base>app/<hash>, which the Worker hands to the app's Inside
// binding (worker/index.ts, framedRoute). Shown in a frame the app leaves out
// its own menu and sky, and on a phone shows its views along its top, so this
// page adds no title.
//
// BOTH WAYS. A sidebar link changes this page's hash (/work/kame/#tasks), and
// the page passes the whole hash to the frame with location.replace, which
// moves it there without a history entry: a view's name, or a deep link such
// as #/b/12/ (Clients). The app posts { <key>: { view } } when its view changes,
// which becomes the hash if the hash named a view; { <key>: { title } } becomes
// the tab's title. Messages are taken only from this frame, on this origin.
//
// color-scheme: dark keeps the frame's transparent ground from turning grey.

export default function Framed({
  base,
  appKey,
  title,
  views,
  aliases = {},
  fallback,
}: {
  /** The app's folder on work., e.g. /work/kame/. */
  base: string;
  /** The key its messages come under, e.g. 'kame'. */
  appKey: string;
  title: string;
  views: readonly string[];
  /** Views the app has that the menu does not, and the menu entry each belongs under. */
  aliases?: Record<string, string>;
  /** The view to open when the address names none. */
  fallback: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  // Set after mount: the hash is the browser's, never the build's.
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash.length > 1 ? window.location.hash : `#${fallback}`;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once, from the address.
    setSrc(`${base}app/${hash}`);

    const onHash = () => {
      const win = frame.current?.contentWindow;
      if (!win || window.location.hash.length <= 1) return;
      // Resolved against the FRAME's address: a bare "#money" given to another
      // window's location resolves against the caller's, which sent the frame
      // to this page (/work/clients/#money) and drew Work inside Work. Seen
      // signed in on 26 Dec 2026.
      win.location.replace(new URL(window.location.hash, win.location.href).href);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const said = (event.data as Record<string, { view?: unknown; title?: unknown } | undefined> | null)?.[appKey];
      if (!said) return;
      const shown = typeof said.view === 'string' ? (views.includes(said.view) ? said.view : aliases[said.view]) : undefined;
      if (shown && views.includes(shown)) {
        const named = viewOf(window.location.hash, views);
        // A hash naming another view follows the app; a deep link is left as it is.
        if ((named || window.location.hash.length <= 1) && named !== shown) history.replaceState(history.state, '', `#${shown}`);
        announceView(shown);
      }
      if (typeof said.title === 'string' && said.title) document.title = said.title.slice(0, 120);
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('message', onMessage);
    };
  }, [base, appKey, views, aliases, fallback]);

  return (
    <div className={styles.pane}>
      {src && (
        <iframe
          ref={frame}
          src={src}
          title={title}
          className={styles.frame}
          allow="autoplay; fullscreen; notifications; screen-wake-lock"
        />
      )}
    </div>
  );
}
