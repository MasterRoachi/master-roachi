'use client';

import { useCallback, useMemo, useState } from 'react';
import { useLive } from '../home/live';
import { gameList } from '../home/sources';
import { Desk, Header, loadBriefing } from './Briefing';
import { Drawer, ProjectRail, RigPanel, rigFlags } from './Dashboard';
import { loadBoard, loadRig, needsTime, ref, type Item, type Status } from './parts';
import { plansFrom } from './plans';
import Waiting from './Waiting';
import t from './today.module.css';

// TODAY, work.'s front page (his picks, 16 Dec 2026, work review p1 to p7),
// laid out again on his ask of 21 Dec 2026: "a very long scroll, which is
// not great… find a better way to lay out so much information in a fun and
// easy to navigate way". It fits on about one screen, and things are opened
// rather than scrolled to:
//
//   - the HEADER strip: the day, the greeting, the saint, the quote folded,
//     and the board's counts (Briefing.tsx);
//   - the PROJECTS RAIL, one row of cards, each project's own art
//     (Dashboard.tsx);
//   - side by side, WAITING ON YOU as a deck of one decision at a time with
//     the tools' tiles under it (Waiting.tsx), and the DESK, tabs for
//     Today's run, the week, the panels, the loose ends and the rig
//     (Briefing.tsx);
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

export default function Today() {
  const [read] = useLive(loadBriefing);
  const [board, reloadBoard] = useLive(loadBoard);
  const [rig] = useLive(loadRig);
  // A game's poster opens its page (his pick, 16 Dec 2026, g1): repo → key.
  const [games] = useLive(gameList);
  const gamePages = useMemo(() => {
    const out: Record<string, string> = {};
    for (const g of games ?? []) if (g.repo) out[g.repo.toLowerCase()] = g.key;
    return out;
  }, [games]);
  const [answered, setAnswered] = useState<string[]>([]);
  const [openRepo, setOpenRepo] = useState<string | null>(null);

  // An answer shows at once; the board agrees from the Worker's next read.
  const all = useMemo(
    () =>
      (board?.groups.flatMap((g) => g.items) ?? []).map((item) =>
        item.status === 'Waiting on you' && answered.includes(ref(item)) ? { ...item, status: 'Answered' as Status } : item,
      ),
    [board, answered],
  );

  const waiting = useMemo(
    () =>
      all
        .filter((i) => i.status === 'Waiting on you' || i.status === 'Answered')
        .sort(
          // Quick answers first, then the questions that need time (his yes,
          // 24 Dec 2026), the answered last; oldest first within each.
          (a, b) =>
            Number(a.status === 'Answered') - Number(b.status === 'Answered') ||
            Number(needsTime(a)) - Number(needsTime(b)) ||
            a.created_at.localeCompare(b.created_at),
        ),
    [all],
  );

  // The rig's registry maps each project key to its repository (plans.ts).
  const plans = useMemo(() => {
    const repos: Record<string, string> = {};
    for (const c of rig?.checks ?? []) if (c.repo) repos[c.project] = c.repo;
    return plansFrom(read?.briefing?.projects, repos);
  }, [read, rig]);

  const onAnswered = useCallback(
    (item: Item) => {
      setAnswered((list) => [...list, ref(item)]);
      void reloadBoard();
    },
    [reloadBoard],
  );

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
      <div className={t.split}>
        <Waiting waiting={waiting} loaded={!!board} cards={board?.cards} onAnswered={onAnswered} onOpen={setOpenRepo} />
        <Desk read={read} board={board} rig={<RigPanel rig={rig} />} rigFlags={rigFlags(rig)} />
      </div>
      <Drawer board={board} all={all} rig={rig} plans={plans} openRepo={openRepo} onOpen={setOpenRepo} />
    </div>
  );
}
