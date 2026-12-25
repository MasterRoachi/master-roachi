import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Ideas from './Ideas';

// One list of ideas: games, apps and Terrath pitches (the agreed changes of
// 25 Dec 2026). Live from D1; see worker/ideas.ts.

export const metadata: Metadata = pageMeta({
  path: '/work/ideas/',
  title: 'Ideas',
  description: 'Games, apps and Terrath pitches, kept in one list.',
  noIndex: true,
});

export default function WorkIdeasPage() {
  return (
    <div className="shell">
      <Ideas />
    </div>
  );
}
