import type { Metadata } from 'next';
import { Suspense } from 'react';
import { pageMeta } from '@/lib/seo';
import Games from './Games';

// The Games section (command#40, his picks of 16 Dec 2026, g1-g6): every
// game's page, drawn from what the rig sent (worker/games.ts). One static
// page: ?g=<key> picks the game and &v=<id> one of its extra views. Nothing
// about any game is built into it, since this repository is public.
//
// Suspense because the page reads its query string, which a static export
// only has in the browser.

export const metadata: Metadata = pageMeta({
  path: '/work/games/',
  title: 'Games',
  description: 'Every game: where it stands, and what is waiting.',
  noIndex: true,
});

export default function WorkGamesPage() {
  return (
    <div className="shell">
      <Suspense fallback={null}>
        <Games />
      </Suspense>
    </div>
  );
}
