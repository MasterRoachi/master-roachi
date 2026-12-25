import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Kame from './Kame';

// Kame, in Work's own frame since 26 Dec 2026: see Kame.tsx.

export const metadata: Metadata = pageMeta({
  path: '/work/kame/',
  title: 'Kame',
  description: 'Focus blocks: the day in timed stretches.',
  noIndex: true,
});

export default function WorkKamePage() {
  return <Kame />;
}
