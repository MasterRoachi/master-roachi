import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import WorkHeader, { DeskTitle } from '@/components/WorkHeader';
import WorkShell from './WorkShell';
import styles from './work.module.css';

// Everything under /work gets the backend's own header, and the viewport.
//
// The site's nav and footer hide themselves on these paths rather than being
// lifted out into a route group. A route group — moving every public page into
// app/(site)/ — is the tidier Next answer and it would mean moving every page
// in the repository to change the chrome on nine of them. The guard is two
// lines in each component and says why it is there.
//
// THE SHELL IS EXACTLY THE VIEWPORT and does not scroll. `main` is unstyled
// and `body` is a flex column with min-height 100dvh, so a wrapper of exactly
// 100dvh fills it and leaves nothing to scroll. Anything inside that holds
// more than fits scrolls in its own pane — see work.module.css.
// Installable: work. answers /manifest.webmanifest, /icon.png and
// /apple-icon.png with Work's own name and icon (worker/apps.ts), one installed
// app since 16 Dec 2026. On masterroachi.com itself the manifest is not there,
// and nothing installs.
//
// THE MANIFEST IS FETCHED WITH THE SIGN-IN COOKIE. A browser asks for a
// manifest without cookies unless its link says crossorigin="use-credentials",
// and every path on work. is behind Access, so the uncredentialed
// ask got Access's login redirect instead and the phone offered no install.
// Next's `metadata.manifest` sets that attribute only on Vercel previews, so
// the link is written here instead; React puts a <link> in the head.
export const metadata: Metadata = {
  appleWebApp: { capable: true, statusBarStyle: 'black' },
};

// viewport-fit=cover (his note of 27 Dec 2026, "the bottom nav has a big
// gap"): the page reaches the very foot of the screen, so the phone's bar is
// drawn behind the home indicator instead of above an empty strip, and its
// own padding (env(safe-area-inset-bottom)) keeps the words clear of it.
export const viewport: Viewport = {
  themeColor: '#000000',
  viewportFit: 'cover',
};

// THE FRAME'S LETTERING (the shared frame, point 6, agreed with Homie on
// 27 Dec 2026): Cormorant Garamond for titles, EB Garamond for big figures,
// whose numerals line up, and the site's Archivo for everything read or
// pressed. Local files with their OFL licences, as the root layout's.
const book = localFont({
  src: '../fonts/cormorant-garamond-700-latin.woff2',
  weight: '700',
  style: 'normal',
  variable: '--font-book',
  display: 'swap',
});

const figure = localFont({
  src: '../fonts/eb-garamond-700-latin.woff2',
  weight: '700',
  style: 'normal',
  variable: '--font-figure',
  display: 'swap',
});

export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkShell className={`${book.variable} ${figure.variable}`}>
      <link rel="manifest" href="/manifest.webmanifest" crossOrigin="use-credentials" />
      <WorkHeader />
      {/* The page's column: the title line, then the page. On the PC the
          menu is beside it; on the phone the bar is under it. */}
      <div className={styles.main}>
        <DeskTitle />
        <div className={styles.content}>{children}</div>
      </div>
    </WorkShell>
  );
}
