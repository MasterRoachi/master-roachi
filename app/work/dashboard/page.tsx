import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Briefing from './Briefing';
import Dashboard from './Dashboard';

// The Morning Briefing on top, the live dashboard below (command#28, his
// ruling of 16 Dec: one page). The briefing is the check-in's, posted to the
// Worker each morning and read from /work/api/briefing (Briefing.tsx).
//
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
  description: 'The Morning Briefing, what is waiting on you, and every group’s open work.',
  noIndex: true,
});

export default function DashboardPage() {
  return (
    <div className="shell">
      <Briefing />
      <Dashboard />
    </div>
  );
}
