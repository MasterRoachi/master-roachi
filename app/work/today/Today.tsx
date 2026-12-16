'use client';

import { useCallback, useMemo, useState } from 'react';
import { useLive } from '../home/live';
import { gameList } from '../home/sources';
import Briefing, { loadBriefing } from './Briefing';
import Dashboard from './Dashboard';
import { loadBoard, loadRig, ref, type Item, type Status } from './parts';
import { plansFrom } from './plans';
import Waiting from './Waiting';

// TODAY, work.'s front page (his picks, 16 Dec 2026, work review p1 to p7):
// the Morning Briefing on top (his ruling of 16 Dec), whose first section is
// Waiting on you; then the board, the rig and the poster wall.
//
// Each source is read once here and handed down, because the parts share
// them: the band's decision cards and the wall are the same board, an answer
// given in the band shows on the wall at once, a decision card's poster opens
// the wall's drawer, and the drawer shows the briefing's word on the project.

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
        .sort((a, b) => Number(a.status === 'Answered') - Number(b.status === 'Answered') || a.created_at.localeCompare(b.created_at)),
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

  const band = <Waiting waiting={waiting} loaded={!!board} onAnswered={onAnswered} onOpen={setOpenRepo} />;

  return (
    <>
      <Briefing read={read} band={band} />
      <Dashboard board={board} all={all} rig={rig} plans={plans} gamePages={gamePages} openRepo={openRepo} onOpen={setOpenRepo} />
    </>
  );
}
