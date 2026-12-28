// Each game's design documents on work.'s Games (command#47/#48, his ruling of
// 17 Dec 2026: the guide's Workshop moves in).
//
// The rig's game-page tool (Omega's kit) reads every .md in a game's repo,
// arranges them on the shelves the repo's shelf map names, and POSTs the whole
// set as the feed "game_docs" (worker/feeds.ts): one game a POST, and the POST
// is the complete set, so a document missing from it is gone. Newer
// generated_at wins, per game. The rig does the arranging; this only keeps it,
// and the page (app/work/games/) only draws it.
//
// THE ONE CONTRACT (agreed with Omega, 17 Dec 2026): a document's `outline`
// lists every heading in order with its anchor id, and the reader gives the
// n-th heading it draws outline[n].id, so the shelves' links land.
//
// PUBLIC REPOSITORY. Nothing about any game or document is written here, in
// the tests or anywhere in this repository: it is read at runtime only.

import type { D1Database, D1Statement } from './db';
import { inRegistry } from './games';

type Row = Record<string, unknown>;

const GAME_KEY = /^[a-z0-9][a-z0-9-]{0,62}$/;
/** A document's slug, as the guide makes them: its folder and file name, lower-cased. */
export const DOC_SLUG = /^[a-z0-9][a-z0-9._-]{0,199}$/;
const MAX_DOCS = 1000;

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** One heading of a document's outline, or null when it is not one. */
function heading(v: unknown): { level: number; text: string; id: string } | null {
  if (!v || typeof v !== 'object') return null;
  const h = v as Row;
  const level = Number(h.level);
  if (!Number.isInteger(level) || level < 1 || level > 6 || typeof h.text !== 'string' || typeof h.id !== 'string') return null;
  return { level, text: h.text, id: h.id };
}

/** A document's pictures: relative path -> the picture's hash, as the page's pictures are named. */
function mediaOf(v: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [path, hash] of Object.entries(v as Row)) if (typeof hash === 'string' && /^[0-9a-f]{16}$/.test(hash)) out[path] = hash;
  return out;
}

/**
 * One game's set of documents: replace them whole (newer per game wins), and
 * record the run for the feed's age. `answer` is the ingest's own reply.
 */
export async function ingestGameDocs(
  db: D1Database,
  items: unknown[],
  generatedAt: string,
  now: Date,
  answer: (body: unknown, status: number) => Response,
  keepRuns: number,
): Promise<Response> {
  if (items.length !== 1) return answer({ error: 'One game a POST' }, 400);
  const item = items[0];
  if (!item || typeof item !== 'object' || Array.isArray(item)) return answer({ error: 'The set must be an object' }, 400);
  const set = item as Row;
  const game = set.key;
  if (typeof game !== 'string' || !GAME_KEY.test(game)) return answer({ error: 'The set needs a key' }, 400);
  // {key, remove: true}: the game's documents go, as a removed game's page does.
  const remove = set.remove === true;
  if (remove) set.docs = [];
  if (!Array.isArray(set.docs)) return answer({ error: 'docs must be a list' }, 400);
  if (set.docs.length > MAX_DOCS) return answer({ error: `At most ${MAX_DOCS} documents` }, 400);

  const docs: Array<{ slug: string; file: string; folder: string; title: string; opener: string; says: string; outline: string; markdown: string; media: string }> = [];
  const seen = new Set<string>();
  for (const raw of set.docs) {
    if (!raw || typeof raw !== 'object') return answer({ error: 'Each document must be an object' }, 400);
    const d = raw as Row;
    if (typeof d.slug !== 'string' || !DOC_SLUG.test(d.slug)) return answer({ error: 'A document needs a slug', slug: d.slug }, 400);
    if (seen.has(d.slug)) return answer({ error: 'Two documents share a slug', slug: d.slug }, 400);
    if (typeof d.markdown !== 'string' || typeof d.title !== 'string') return answer({ error: 'A document needs a title and its markdown', slug: d.slug }, 400);
    seen.add(d.slug);
    docs.push({
      slug: d.slug,
      file: str(d.file),
      folder: str(d.folder),
      title: d.title,
      opener: str(d.opener),
      says: str(d.says),
      outline: JSON.stringify(list(d.outline).map(heading).filter(Boolean)),
      markdown: d.markdown,
      media: JSON.stringify(mediaOf(d.media)),
    });
  }

  const shelves = list(set.shelves).flatMap((raw) => {
    if (!raw || typeof raw !== 'object') return [];
    const s = raw as Row;
    const entries = list(s.entries).flatMap((e) => {
      if (!e || typeof e !== 'object') return [];
      const entry = e as Row;
      return typeof entry.doc === 'string' && seen.has(entry.doc) ? [{ name: str(entry.name) || entry.doc, doc: entry.doc, anchor: str(entry.anchor) }] : [];
    });
    return [{ name: str(s.name), says: str(s.says), entries }];
  });
  const unsorted = list(set.unsorted).filter((slug): slug is string => typeof slug === 'string' && seen.has(slug));
  const problems = list(set.problems).filter((p): p is string => typeof p === 'string');

  const stored = await db.prepare('SELECT generated_at FROM game_doc_sets WHERE game = ?1').bind(game).first<{ generated_at: string }>();
  if (stored?.generated_at === generatedAt) return answer({ duplicate: true }, 200);
  if (stored && Date.parse(stored.generated_at) > Date.parse(generatedAt)) {
    return answer({ error: 'Older than the stored set', stored: stored.generated_at }, 409);
  }

  const received = now.toISOString();
  // A removed game keeps its set's row, with nothing on it: its generated_at
  // still answers a repeat as a duplicate and refuses an older set, so a late
  // retry cannot bring the documents back. The reads treat no documents as none.
  const statements: D1Statement[] = [
    db.prepare('DELETE FROM game_docs WHERE game = ?1').bind(game),
    ...docs.map((d) =>
      db
        .prepare(
          `INSERT INTO game_docs (game, slug, file, folder, title, opener, says, outline, markdown, media)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`,
        )
        .bind(game, d.slug, d.file, d.folder, d.title, d.opener, d.says, d.outline, d.markdown, d.media),
    ),
    db
      .prepare(
        `INSERT INTO game_doc_sets (game, generated_at, received_at, source, shelves, unsorted, problems) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
         ON CONFLICT (game) DO UPDATE SET generated_at = excluded.generated_at, received_at = excluded.received_at, source = excluded.source,
           shelves = excluded.shelves, unsorted = excluded.unsorted, problems = excluded.problems`,
      )
      .bind(
        game,
        generatedAt,
        received,
        JSON.stringify({ commit: str(set.commit) || null, dirty: set.dirty === true }),
        JSON.stringify(shelves),
        JSON.stringify(unsorted),
        JSON.stringify(problems),
      ),
    db
      .prepare('INSERT OR REPLACE INTO feed_runs (feed, generated_at, received_at, host, items) VALUES (?1, ?2, ?3, ?4, ?5)')
      .bind('game_docs', generatedAt, received, 'rig', docs.length),
    db.prepare(
      `DELETE FROM feed_runs WHERE feed = 'game_docs' AND generated_at NOT IN
         (SELECT generated_at FROM feed_runs WHERE feed = 'game_docs' ORDER BY generated_at DESC LIMIT ${keepRuns})`,
    ),
  ];
  await db.batch(statements);
  return answer(remove ? { removed: game, generated_at: generatedAt } : { stored: docs.length, key: game, generated_at: generatedAt }, 200);
}

/* --- the reads ------------------------------------------------------------- */

export interface DocEntry {
  slug: string;
  file: string;
  folder: string;
  title: string;
  says: string;
}

export interface DocShelf {
  name: string;
  says: string;
  entries: Array<{ name: string; doc: string; anchor: string }>;
}

export interface DocSet {
  generatedAt: string;
  source: { commit: string | null; dirty: boolean };
  shelves: DocShelf[];
  unsorted: string[];
  problems: string[];
  docs: DocEntry[];
}

function parse<T>(text: string, fallback: T): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

/** A game's shelves and its documents' titles, without their text. Null when the rig has sent none. */
export async function readDocSet(db: D1Database, game: string): Promise<DocSet | null> {
  const set = await db
    .prepare('SELECT generated_at, source, shelves, unsorted, problems FROM game_doc_sets WHERE game = ?1')
    .bind(game)
    .first<{ generated_at: string; source: string; shelves: string; unsorted: string; problems: string }>();
  if (!set) return null;
  const { results } = await db
    .prepare('SELECT slug, file, folder, title, says FROM game_docs WHERE game = ?1 ORDER BY folder, slug')
    .bind(game)
    .all<DocEntry>();
  // A removed game's set has no documents left: the same as none.
  if (!results?.length) return null;
  return {
    generatedAt: set.generated_at,
    source: parse(set.source, { commit: null, dirty: false }),
    shelves: parse(set.shelves, []),
    unsorted: parse(set.unsorted, []),
    problems: parse(set.problems, []),
    docs: results ?? [],
  };
}

export interface DocRead extends DocEntry {
  opener: string;
  outline: Array<{ level: number; text: string; id: string }>;
  markdown: string;
  media: Record<string, string>;
}

/** One document whole. Null when there is no such document. */
export async function readDoc(db: D1Database, game: string, slug: string): Promise<DocRead | null> {
  const row = await db
    .prepare('SELECT slug, file, folder, title, opener, says, outline, markdown, media FROM game_docs WHERE game = ?1 AND slug = ?2')
    .bind(game, slug)
    .first<DocEntry & { opener: string; outline: string; markdown: string; media: string }>();
  if (!row) return null;
  return { ...row, outline: parse(row.outline, []), media: parse(row.media, {}) };
}

/** Which games have documents, as key -> how many. */
export async function docCounts(db: D1Database): Promise<Record<string, number>> {
  const { results } = await db
    .prepare(`SELECT game, COUNT(*) AS n FROM game_docs WHERE ${inRegistry('game')} GROUP BY game`)
    .all<{ game: string; n: number }>();
  return Object.fromEntries((results ?? []).map((r) => [r.game, r.n]));
}
