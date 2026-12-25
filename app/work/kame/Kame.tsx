'use client';

import { useEffect, useRef, useState } from 'react';
import { VIEW_EVENT, viewOf } from './view';
import styles from './kame.module.css';

// Kame inside Work (his word, 26 Dec 2026): Kame's own page in a frame, in
// the place every other page of Work has, with its views in the sidebar.
//
// The frame is /work/kame/app/#<view>, which the Worker hands to Kame's
// Inside binding (worker/index.ts, kameRoute). Shown in a frame Kame leaves
// out its own menu and sky; on a phone it shows its four views as a row at
// its top, so this page adds no title.
//
// BOTH WAYS. A sidebar link changes this page's hash (/work/kame/#tasks), and
// the page tells the frame with location.replace, which moves it to the view
// without a history entry. Kame posts { kame: { view } } when its own view
// changes, and the page takes the hash from it; { kame: { title } } becomes the
// tab's title. Messages are taken only from this frame, on this origin.
//
// color-scheme: dark is what keeps the frame's transparent ground from turning
// grey (Homie's note). The frame scrolls inside itself.

export default function Kame() {
  const frame = useRef<HTMLIFrameElement>(null);
  // Set after mount: the hash is the browser's, never the build's.
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once, from the address.
    setSrc(`/work/kame/app/#${viewOf(window.location.hash)}`);

    const onHash = () => {
      const win = frame.current?.contentWindow;
      if (win) win.location.replace(`#${viewOf(window.location.hash)}`);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const said = (event.data as { kame?: { view?: unknown; title?: unknown } } | null)?.kame;
      if (!said) return;
      if (typeof said.view === 'string' && viewOf(said.view) === said.view && viewOf(window.location.hash) !== said.view) {
        history.replaceState(history.state, '', `#${said.view}`);
        window.dispatchEvent(new Event(VIEW_EVENT));
      }
      if (typeof said.title === 'string' && said.title) document.title = said.title.slice(0, 120);
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('message', onMessage);
    };
  }, []);

  return (
    <div className={styles.pane}>
      {src && (
        <iframe
          ref={frame}
          src={src}
          title="Kame"
          className={styles.frame}
          allow="autoplay; fullscreen; notifications; screen-wake-lock"
        />
      )}
    </div>
  );
}
