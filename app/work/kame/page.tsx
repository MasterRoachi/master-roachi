import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { viewsAt } from '@/lib/work-tools';
import Framed from '../frame/Framed';

// Kame, in Work's own frame since 26 Dec 2026: see ../frame/Framed.tsx.

export const metadata: Metadata = pageMeta({
  path: '/work/kame/',
  title: 'Kame',
  description: 'Focus blocks: the day in timed stretches.',
  noIndex: true,
});

export default function WorkKamePage() {
  return <Framed base="/work/kame/" appKey="kame" title="Kame" views={viewsAt('/work/kame/')} fallback="now" />;
}
