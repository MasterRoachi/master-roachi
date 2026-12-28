import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { WORK_FRONT_NAME } from '@/lib/work-tools';
import Cockpit from './today/Cockpit';

// Today: the backend's front page, on work.masterroachi.com/work/ (his picks,
// 16 Dec 2026, work review p1 and p2). "/" and the installed app open it.
//
// Everything here is private, and all of it is covered by one Cloudflare
// Access application: its policy matches the path `work` as a PREFIX, so each
// tool added inherits the gate without a new rule. That is the reason every
// backend page and every backend endpoint lives under /work.
//
// Since 28 Dec 2026 it shows what Family, Work and Projects need from him,
// and one line when the PC needs a look; today/Cockpit.tsx says how. The
// Morning briefing is on /work/briefing/ and the rig on /work/pc/. The old
// addresses, /work/board/ among them, forward here (worker/apps.ts).
//
// Read only at build time: nothing of his work is built into the page, because
// this repository is public. It is all read at runtime from the Worker.

export const metadata: Metadata = pageMeta({
  path: '/work/',
  title: WORK_FRONT_NAME,
  description: 'What is waiting on you, the next steps, and Kame with the day.',
  noIndex: true,
});

export default function TodayPage() {
  return (
    <div className="shell">
      <Cockpit />
    </div>
  );
}
