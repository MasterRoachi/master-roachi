import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { WORK_FRONT_NAME } from '@/lib/work-tools';
import Today from './today/Today';

// Today: the backend's front page, on work.masterroachi.com/work/ (his picks,
// 16 Dec 2026, work review p1 and p2). "/" and the installed app open it.
//
// Everything here is private, and all of it is covered by one Cloudflare
// Access application: its policy matches the path `work` as a PREFIX, so each
// tool added inherits the gate without a new rule. That is the reason every
// backend page and every backend endpoint lives under /work.
//
// It replaces four pages: the doors page that was here (and was Admin's
// home), Learn's and Tools' homes, and the work dashboard at /work/dashboard/.
// What was worth keeping on the three homes is in Today's Waiting on you band;
// the rest is on each tool's own page. The old addresses forward here
// (worker/apps.ts). today/Today.tsx says how the page is put together.
//
// Read only at build time: nothing of his work is built into the page, because
// this repository is public. It is all read at runtime from the Worker.

export const metadata: Metadata = pageMeta({
  path: '/work/',
  title: WORK_FRONT_NAME,
  description: 'The Morning Briefing, what is waiting on you, and every group’s open work.',
  noIndex: true,
});

export default function TodayPage() {
  return (
    <div className="shell">
      <Today />
    </div>
  );
}
