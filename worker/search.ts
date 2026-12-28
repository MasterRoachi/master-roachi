// The index behind Work's one search box (28 Dec 2026, his ask: "one search
// box that finds any project, client, document or command"). Read once when
// the box opens; the page filters it as he types (components/WorkSearch.tsx).
//
// What is here is what only D1 holds in one place: every game's documents,
// every command, every idea. The projects and their issues come from the
// board, the games from their list and the pages from the menu, all of which
// the page reads already. Clients are the CRM's (Sigma-T4's), not here.
//
// Read only. A Terrath pitch not yet checked with Bjorn gives its title only,
// as the Ideas page shows it.

import type { D1Database } from './db';
import { inRegistry } from './games';

export interface SearchIndex {
  docs: Array<{ game: string; slug: string; title: string; says: string }>;
  commands: Array<{ kind: string; name: string; does: string }>;
  ideas: Array<{ key: string; title: string; kind: string; what: string | null }>;
}

const SAYS = 160;

export async function readSearchIndex(db: D1Database): Promise<SearchIndex> {
  const [docs, commands, ideas] = await Promise.all([
    db
      .prepare(`SELECT game, slug, title, says FROM game_docs WHERE ${inRegistry('game')} ORDER BY game, folder, slug`)
      .all<{ game: string; slug: string; title: string; says: string }>()
      .then((r) => r.results)
      .catch(() => []),
    db
      .prepare('SELECT kind, name, does FROM feed_agents ORDER BY name COLLATE NOCASE')
      .all<{ kind: string; name: string; does: string }>()
      .then((r) => r.results)
      .catch(() => []),
    db
      .prepare('SELECT key, title, kind, what, checked FROM ideas WHERE dropped = 0 ORDER BY position, key')
      .all<{ key: string; title: string; kind: string; what: string | null; checked: number }>()
      .then((r) => r.results)
      .catch(() => []),
  ]);
  return {
    docs: docs.map((d) => ({ ...d, says: d.says.length > SAYS ? `${d.says.slice(0, SAYS - 1).trimEnd()}…` : d.says })),
    commands,
    ideas: ideas.map(({ checked, ...i }) => ({ ...i, what: i.kind === 'terrath' && checked !== 1 ? null : i.what })),
  };
}
