import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { collection, LIBRARY_NAME } from '@/lib/library';
import LibraryMount from '@/components/library/LibraryMount';
import type { Game } from '@/components/library/gamesroom';
import gamesData from '@/data/wyggzantium-games.json';
import styles from '../wyggzantium.module.css';

// The Library of Wyggzantium: lib/library.ts says what it is. It is meant for
// wigga.masterroachi.com, so it fills the whole window and covers the site's
// nav and footer rather than sitting between them.
//
// The hall is one door in from the index (his picks, 16 Dec 2026, w2):
// wigga.masterroachi.com opens on the index (../page.tsx), and its "Enter the
// library" door comes here. ?find=<id> opens the hall at that item's shelf
// (the scene's find:). The canonical and the share card name the library's
// own address, not the apex path pageMeta would give.
const ADDRESS = 'https://wigga.masterroachi.com/wyggzantium/hall/';
const meta = pageMeta({
  path: '/wyggzantium/hall/',
  title: LIBRARY_NAME,
  description:
    'A Byzantine hall of CDs, records and box sets. Take anything down, open it, play the music, the podcasts, the lectures and the debates.',
});
export const metadata: Metadata = {
  ...meta,
  alternates: { ...meta.alternates, canonical: ADDRESS },
  openGraph: { ...meta.openGraph, url: ADDRESS },
};

export default function WyggzantiumHallPage() {
  return (
    <section className={styles.stage} aria-label={LIBRARY_NAME}>
      <LibraryMount collection={collection} games={gamesData.games as Game[]} />
    </section>
  );
}
