'use client';

import { useLive } from '../home/live';
import { Desk, Header, loadBriefing } from './Briefing';
import ui from '../ui.module.css';
import t from './today.module.css';

// The Morning briefing's page (/work/briefing/): the header strip (the day,
// the greeting, the saint, the quote folded), then the desk with the week, the
// briefing's panels and the loose ends. No next steps and no agents' work:
// those are not his to read (28 Dec 2026).

export default function BriefingPage() {
  const [read] = useLive(loadBriefing);
  if (!read) return <p className={ui.empty}>Reading the briefing…</p>;
  if (!read.briefing) return <p className={ui.empty}>No briefing has been sent yet. The morning check-in sends it.</p>;
  return (
    <div className={t.today}>
      <Header read={read} stats={[]} />
      <Desk read={read} />
    </div>
  );
}
