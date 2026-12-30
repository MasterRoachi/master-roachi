// The index behind Work's one search box (28 Dec 2026, his ask: "one search
// box that finds any project, client, document or command"). Read once when
// the box opens; the page filters it as he types (components/WorkSearch.tsx).
//
// What is here is what only D1 holds in one place: every game's documents,
// every command, every idea, and every project with an address of its own. The projects and their issues come from the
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
  /** The projects that can be opened, from the registry: name and address. */
  apps: Array<{ key: string; name: string; url: string }>;
}

/**
 * The first whole address in a project's hosts, which the registry writes
 * loosely: "a.example.com (open)", "a.example.com, www", "admin. learn. ->
 * work.example.com". Null when none is written out in full.
 */
export function firstAddress(hosts: string | null): string | null {
  let list: unknown;
  try {
    list = JSON.parse(hosts ?? '[]');
  } catch {
    return null;
  }
  for (const line of Array.isArray(list) ? list : []) {
    if (typeof line !== 'string') continue;
    // What stands in brackets is a remark on who may open it, not an address.
    for (const word of line.replace(/\([^)]*\)?/g, ' ').split(/[\s,;]+/)) {
      const m = /^((?:[a-z0-9-]+\.)+[a-z]{2,})(\/[\w\-./]*)?$/i.exec(word);
      if (m) return `https://${m[1].toLowerCase()}${m[2] ?? '/'}`;
    }
  }
  return null;
}

const SAYS = 160;

export async function readSearchIndex(db: D1Database): Promise<SearchIndex> {
  const [docs, commands, ideas, projects] = await Promise.all([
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
    db
      .prepare('SELECT key, name, hosts FROM feed_projects ORDER BY name COLLATE NOCASE')
      .all<{ key: string; name: string | null; hosts: string | null }>()
      .then((r) => r.results)
      .catch(() => []),
  ]);
  return {
    docs: docs.map((d) => ({ ...d, says: d.says.length > SAYS ? `${d.says.slice(0, SAYS - 1).trimEnd()}…` : d.says })),
    commands,
    ideas: ideas.map(({ checked, ...i }) => ({ ...i, what: i.kind === 'terrath' && checked !== 1 ? null : i.what })),
    apps: projects.flatMap((p) => {
      const url = firstAddress(p.hosts);
      return url ? [{ key: p.key, name: p.name || p.key, url }] : [];
    }),
  };
}
