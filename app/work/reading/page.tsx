import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Reading from './Reading';

// The reading tracker, as a bookcase. On D1, beside the habits, for the same
// reason: moving a bookmark is not worth a commit.
//
// A book's notes were once to become a post on the site (makePost and the
// API's `post` action). Dropped on his word, 16 Dec 2026 (work review p11):
// the open book had no notes box by then, so there was nothing to post.

export const metadata: Metadata = pageMeta({
  path: '/work/reading/',
  title: 'Reading',
  description: 'What is open, what is next, and what was put down.',
  noIndex: true,
});

export default function WorkReadingPage() {
  return (
    <div className="shell">
      <Reading />
    </div>
  );
}
