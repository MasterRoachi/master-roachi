import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Dashboard from './Dashboard';

// The work dashboard, work.masterroachi.com's front page (command#26, first
// slice, 16 Dec 2026): "/" on work. opens here. What is waiting on him first,
// oldest first, each with its recommendation; then one list per group.
//
// Read only. The list is GitHub's, polled every ten minutes into D1 by the
// Worker (worker/work-board.ts) and read at runtime from /work/api/board.
// Nothing of it is built into this page, because this repository is public.

export const metadata: Metadata = pageMeta({
  path: '/work/dashboard/',
  title: 'Work',
  description: 'What is waiting on you, and every group’s open work.',
  noIndex: true,
});

export default function DashboardPage() {
  return (
    <div className="shell">
      <Dashboard />
    </div>
  );
}
