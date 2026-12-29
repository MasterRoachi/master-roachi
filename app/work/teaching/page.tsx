import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Teaching from './Teaching';

// Teaching (his word, 29 Dec 2026): each student's lessons, exercises, notes
// and progress. Nothing about a student is in this build: it all comes from
// /work/api/teaching when the page opens (worker/teaching.ts).

export const metadata: Metadata = pageMeta({
  path: '/work/teaching/',
  title: 'Teaching',
  description: 'Each student’s lessons, exercises and progress.',
  noIndex: true,
});

export default function WorkTeachingPage() {
  return (
    <div className="shell">
      <Teaching />
    </div>
  );
}
