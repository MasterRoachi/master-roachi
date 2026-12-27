import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Board from '../today/Board';

// Projects and PC (his pick of Cockpit for Work, 27 Dec 2026, command#78):
// what was on Today before, moved out of its way. The briefing's header,
// every project's rail and drawer, and the desk with the week, the panels,
// the loose ends and the rig. Read at runtime from the Worker, as Today is.

export const metadata: Metadata = pageMeta({
  path: '/work/board/',
  title: 'Projects and PC',
  description: 'Every project’s open work, the week and the rig.',
  noIndex: true,
});

export default function BoardPage() {
  return (
    <div className="shell">
      <Board />
    </div>
  );
}
