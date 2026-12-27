'use client';

import { useMemo, useState } from 'react';
import { useLive } from '../home/live';
import { gameList } from '../home/sources';
import { Desk, Header, loadBriefing } from './Briefing';
import { Drawer, ProjectRail, RigPanel, rigFlags } from './Dashboard';
import { loadBoard, loadRig, type Status } from './parts';
import { plansFrom } from './plans';
import t from './today.module.css';

// PROJECTS AND PC (/work/board/): what Today was from 16 to 27 Dec 2026,
// moved out of its way when he picked Cockpit for Today (command#78). Today
// now holds what waits, the next steps and Kame (Cockpit.tsx); this page
// keeps the rest as it was laid out on his ask of 21 Dec 2026:
//
//   - the HEADER strip: the day, the greeting, the saint, the quote folded,
//     and the board's counts (Briefing.tsx);
//   - the PROJECTS RAIL, one row of cards, each project's own art
//     (Dashboard.tsx);
//   - the DESK, tabs for Today's run, the week, the panels, the loose ends
//     and the rig (Briefing.tsx);
//   - the DRAWER for one project, over the page (Dashboard.tsx).
//
// Each source is read once here and handed down, because the parts share
// them: the band's decision cards and the wall are the same board, an answer
// given in the band shows on the wall at once, a decision card's poster opens
// the wall's drawer, and the drawer shows the briefing's word on the project.

/** When the list was read, in his time. */
function readAt(iso: string): string {
  return new Date(iso).toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function Board() {
  const [read] = useLive(loadBriefing);
  const [board] = useLive(loadBoard);
  const [rig] = useLive(loadRig);
  // A game's poster opens its page (his pick, 16 Dec 2026, g1): repo → key.
  const [games] = useLive(gameList);
  const gamePages = useMemo(() => {
    const out: Record<string, string> = {};
    for (const g of games ?? []) if (g.repo) out[g.repo.toLowerCase()] = g.key;
    return out;
  }, [games]);
  const [openRepo, setOpenRepo] = useState<string | null>(null);

  const all = useMemo(() => board?.groups.flatMap((g) => g.items) ?? [], [board]);

  // The rig's registry maps each project key to its repository (plans.ts).
  const plans = useMemo(() => {
    const repos: Record<string, string> = {};
    for (const c of rig?.checks ?? []) if (c.repo) repos[c.project] = c.repo;
    return plansFrom(read?.briefing?.projects, repos);
  }, [read, rig]);

  const count = (status: Status) => all.filter((i) => i.status === status).length;
  const stats = board
    ? [
        { label: 'doing', count: count('Doing') },
        { label: 'up next', count: count('Up next') },
        { label: 'inbox', count: count('Inbox') },
        { label: 'with no status', count: count('Open') },
        { label: 'waiting on others', count: count('Waiting on others') },
      ].filter((x) => x.count > 0 || x.label !== 'with no status')
    : [];

  return (
    <div className={t.today}>
      <Header
        read={read}
        stats={stats}
        asOf={board ? (board.goodAt ? `as of ${readAt(board.goodAt)}${board.ok ? '' : ' · the latest read failed'}` : 'not read from GitHub yet') : undefined}
      />
      <ProjectRail board={board} all={all} rig={rig} gamePages={gamePages} onOpen={setOpenRepo} />
      <Desk read={read} board={board} rig={<RigPanel rig={rig} />} rigFlags={rigFlags(rig)} />
      <Drawer board={board} all={all} rig={rig} plans={plans} openRepo={openRepo} onOpen={setOpenRepo} />
    </div>
  );
}
