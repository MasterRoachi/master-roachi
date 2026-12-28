// Each game's page on work. (command#40, his picks of 16 Dec 2026, g1-g6).
//
// The rig sends each game's page through the ingest as the "games" feed
// (worker/feeds.ts); this reads them back for /work/games/. The page holds
// only what lasts (milestones, rulings, how it plays, art, where things
// live). Name, group and state come from the registry (feed_projects); the
// page itself joins the live parts it already loads for Today: the board's
// issues, the rig's check and the check-in's plan (app/work/games/).
//
// Pictures are in the private R2 bucket work-game-media, which has no public
// address and never gets one (g5). /work/api/game-media serves them, behind
// Access and privateAllowed(), by the content hash the rig's tool named them
// with: <16 hex>.s.webp (480 px, the grid) or <16 hex>.l.webp (up to 1600 px).
//
// PUBLIC REPOSITORY. Nothing about any game is written here, in the tests or
// anywhere in this repository: it is read at runtime only.

import type { D1Database } from './db';

type Row = Record<string, unknown>;

export interface GameEntry {
  key: string;
  name: string;
  /** The registry's state: active, paused... null when the registry has no row for it. */
  state: string | null;
  group: string | null;
  /** owner/name, from the rig's repos feed, or null. */
  repo: string | null;
  premise: string | null;
  poster: string | null;
  generatedAt: string;
}

export interface GameRead extends GameEntry {
  page: Row;
}

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);

interface Joined {
  key: string;
  generated_at: string;
  body: string;
  name: string | null;
  grp: string | null;
  state: string | null;
  github: string | null;
  repo: string | null;
  /** The site's own cover for the game (game_covers), used before the page's poster. */
  cover: string | null;
}

/**
 * A game shows only while the registry still lists its key (his ask, 28 Dec
 * 2026). The registry (feed_projects) is replaced whole on every send, so a
 * renamed or retired game drops out of it, and so off Work, by itself; before,
 * a renamed game's old key stayed on Work beside the new one, because the
 * games feed sends one game at a time and never says the old one is gone.
 * Nothing is deleted, so a game that comes back shows again. An empty
 * registry (a send that failed) hides nothing. The SQL for a key column.
 */
export const inRegistry = (column: string) => `(${column} IN (SELECT key FROM feed_projects) OR NOT EXISTS (SELECT 1 FROM feed_projects))`;

const SELECT = `SELECT g.key, g.generated_at, g.body, p.name, p.grp, p.state, p.github, r.repo, c.hash AS cover
  FROM feed_games g LEFT JOIN feed_projects p ON p.key = g.key LEFT JOIN feed_repos r ON r.project = g.key
  LEFT JOIN game_covers c ON c.game = g.key`;

/** owner/name from the registry's github field: owner/name as it writes it, or a github.com address. */
export function repoOf(github: string | null): string | null {
  if (!github) return null;
  const bare = /^([\w.-]+)\/([\w.-]+)$/.exec(github.trim());
  if (bare) return `${bare[1]}/${bare[2]}`;
  const m = /github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#]|$)/.exec(github);
  return m ? `${m[1]}/${m[2]}` : null;
}

/** A picture's hash, as the rig's tool names them, or null. */
const media = (v: unknown): string | null => (typeof v === 'string' && /^[0-9a-f]{16}$/.test(v) ? v : null);

function entry(row: Joined, page: Row): GameEntry {
  return {
    key: row.key,
    name: row.name ?? row.key,
    state: row.state,
    group: row.grp,
    repo: row.repo ?? repoOf(row.github),
    premise: text(page.premise),
    // The site's cover first (his ask, 17 Dec 2026), then the page's own poster.
    poster: media(row.cover) ?? media(page.poster),
    generatedAt: row.generated_at,
  };
}

function parse(body: string): Row | null {
  try {
    const page = JSON.parse(body) as unknown;
    return page && typeof page === 'object' && !Array.isArray(page) ? (page as Row) : null;
  } catch {
    return null;
  }
}

/**
 * Every game with a page, by name. The menus read this on every page, so it
 * takes only the premise and poster out of each page (json_extract), never the
 * whole page.
 */
export async function readGames(db: D1Database): Promise<GameEntry[]> {
  const { results } = await db
    .prepare(
      `SELECT g.key, g.generated_at, json_object('premise', json_extract(g.body, '$.premise'), 'poster', json_extract(g.body, '$.poster')) AS body,
         p.name, p.grp, p.state, p.github, r.repo, c.hash AS cover
       FROM feed_games g LEFT JOIN feed_projects p ON p.key = g.key LEFT JOIN feed_repos r ON r.project = g.key
       LEFT JOIN game_covers c ON c.game = g.key
       WHERE json_valid(g.body) AND ${inRegistry('g.key')}
       ORDER BY COALESCE(p.name, g.key)`,
    )
    .all<Joined>();
  const out: GameEntry[] = [];
  for (const row of results ?? []) {
    const page = parse(row.body);
    if (page) out.push(entry(row, page));
  }
  return out;
}

/** One game's page, or null when there is none. */
export async function readGame(db: D1Database, key: string): Promise<GameRead | null> {
  const row = await db.prepare(`${SELECT} WHERE g.key = ?1 AND ${inRegistry('g.key')}`).bind(key).first<Joined>();
  const page = row ? parse(row.body) : null;
  return row && page ? { ...entry(row, page), page } : null;
}

/** The only names a picture may have (agreed with Omega, 16 Dec 2026). */
export const MEDIA_KEY = /^[0-9a-f]{16}\.(s|l)\.webp$/;

export interface MediaBucket {
  get(key: string): Promise<{ body: ReadableStream; size: number; httpEtag: string } | null>;
}

/**
 * A game's picture from the private bucket. `signedIn` is privateAllowed():
 * Access guards the path, and this checks again, so a path Access somehow
 * missed still refuses.
 */
export async function serveGameMedia(key: string, bucket: MediaBucket | undefined, signedIn: () => Promise<boolean>): Promise<Response> {
  const headers = {
    'cache-control': 'private, no-store',
    'content-type': 'text/plain; charset=utf-8',
  };
  if (!(await signedIn())) return new Response('Not found.', { status: 404, headers });
  if (!MEDIA_KEY.test(key)) return new Response('Not found.', { status: 404, headers });
  if (!bucket)
    return new Response('The picture store is not set up.', {
      status: 503,
      headers,
    });
  const object = await bucket.get(key);
  if (!object) return new Response('Not found.', { status: 404, headers });
  return new Response(object.body, {
    headers: {
      'content-type': 'image/webp',
      'content-length': String(object.size),
      etag: object.httpEtag,
      // Named by its content, so it never changes: kept in his browser, never in a shared cache.
      'cache-control': 'private, max-age=31536000, immutable',
      'cross-origin-resource-policy': 'same-origin',
      'x-content-type-options': 'nosniff',
    },
  });
}
