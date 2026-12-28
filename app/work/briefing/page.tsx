import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import BriefingPage from '../today/BriefingPage';

// The Morning briefing (28 Dec 2026, his yes to retiring Projects and PC):
// the day, the saint, the quote, the week, the briefing's panels and the loose
// ends. Today's Briefing button opens it. Read at runtime from the Worker.

export const metadata: Metadata = pageMeta({
  path: '/work/briefing/',
  title: 'Morning briefing',
  description: 'The day, the saint, the week and the loose ends.',
  noIndex: true,
});

export default function Page() {
  return (
    <div className="shell">
      <BriefingPage />
    </div>
  );
}
