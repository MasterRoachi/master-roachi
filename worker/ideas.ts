// The ideas page's data (the agreed changes of 25 Dec 2026): games, apps and
// Terrath pitches, in the `ideas` table (migration 0044).
//
// Seeded once from the rig: the ingest's "ideas" feed adds only keys that are
// not here yet and never changes or removes one (ingestIdeas). After that he
// keeps them on the page: GET lists what is not dropped; POST adds, edits,
// drops and brings back. Dropping keeps the row, so no seed revives it.
// Nothing about an idea has a date, by his word.

import type { D1Database } from './db';

export const IDEA_KINDS = ['game', 'app', 'terrath'] as const;
export type IdeaKind = (typeof IDEA_KINDS)[number];

export interface Idea {
  key: string;
  title: string;
  kind: IdeaKind;
  what: string | null;
  by: string | null;
  checked: boolean;
  /** The picture's key in the private media bucket, or null (migration 0046). */
  picture: string | null;
}

const MAX_SEED = 500;

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

const text = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string') return null;
  const t = v.trim().slice(0, max);
  return t || null;
};
const kindOf = (v: unknown): IdeaKind | null => ((IDEA_KINDS as readonly string[]).includes(v as string) ? (v as IdeaKind) : null);

/** A key from a title: lower case, dashes, and a short random tail so two of the same name differ. */
function newKey(title: string): string {
  const base = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'idea';
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

/**
 * The seed's rows, checked, or an error. Each item needs a key, a title and a
 * kind; what and by are optional.
 */
export function seedRows(items: unknown[]): { rows: Array<[string, string, IdeaKind, string | null, string | null]> } | { error: string } {
  if (items.length > MAX_SEED) return { error: `At most ${MAX_SEED} ideas` };
  const rows: Array<[string, string, IdeaKind, string | null, string | null]> = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (!item || typeof item !== 'object') return { error: 'Each item must be an object' };
    const i = item as Record<string, unknown>;
    const key = text(i.key, 120);
    const title = text(i.title, 200);
    const kind = kindOf(i.kind);
    if (!key || !title || !kind) return { error: 'Each idea needs a key, a title and a kind (game, app or terrath)' };
    if (seen.has(key)) return { error: 'Duplicate key' };
    seen.add(key);
    rows.push([key, title, kind, text(i.what, 1000), text(i.by, 60)]);
  }
  return { rows };
}

/** The seed: only keys not already here, after the last one, in the order sent. */
export async function ingestIdeas(db: D1Database, rows: Array<[string, string, IdeaKind, string | null, string | null]>): Promise<number> {
  const before = await db.prepare('SELECT COUNT(*) AS n FROM ideas').first<{ n: number }>();
  const last = await db.prepare('SELECT COALESCE(MAX(position), -1) AS p FROM ideas').first<{ p: number }>();
  const start = (last?.p ?? -1) + 1;
  if (rows.length) {
    await db.batch(
      rows.map(([key, title, kind, what, by], n) =>
        db
          .prepare('INSERT OR IGNORE INTO ideas (key, title, kind, what, by, position) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
          .bind(key, title, kind, what, by, start + n),
      ),
    );
  }
  const after = await db.prepare('SELECT COUNT(*) AS n FROM ideas').first<{ n: number }>();
  return (after?.n ?? 0) - (before?.n ?? 0);
}

/** GET and POST /work/api/ideas. The caller has already checked Access. */
export async function ideasApi(request: Request, db: D1Database | undefined): Promise<Response> {
  if (!db) return json({ configured: false, ideas: [] }, 200);
  if (request.method === 'GET') {
    const { results } = await db
      .prepare('SELECT key, title, kind, what, by, checked, picture FROM ideas WHERE dropped = 0 ORDER BY position, key')
      .all<{ key: string; title: string; kind: IdeaKind; what: string | null; by: string | null; checked: number; picture: string | null }>();
    const dropped = await db.prepare('SELECT COUNT(*) AS n FROM ideas WHERE dropped = 1').first<{ n: number }>();
    return json({ ideas: results.map((r) => ({ ...r, checked: r.checked === 1 })), dropped: dropped?.n ?? 0 }, 200);
  }
  if (request.method !== 'POST') return json({ error: 'GET or POST' }, 405);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const action = body?.action;
  if (action === 'add') {
    const title = text(body?.title, 200);
    const kind = kindOf(body?.kind);
    if (!title || !kind) return json({ error: 'An idea needs a title and a kind' }, 400);
    const key = newKey(title);
    const last = await db.prepare('SELECT COALESCE(MAX(position), -1) AS p FROM ideas').first<{ p: number }>();
    await db
      .prepare('INSERT INTO ideas (key, title, kind, what, by, checked, position) VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6)')
      .bind(key, title, kind, text(body?.what, 1000), 'you', (last?.p ?? -1) + 1)
      .run();
    return json({ added: key }, 200);
  }
  const key = text(body?.key, 120);
  if (!key) return json({ error: 'Which idea?' }, 400);
  const exists = await db.prepare('SELECT 1 AS hit FROM ideas WHERE key = ?1').bind(key).first();
  if (!exists) return json({ error: 'No such idea' }, 404);
  if (action === 'edit') {
    const title = text(body?.title, 200);
    const kind = kindOf(body?.kind);
    if (!title || !kind) return json({ error: 'An idea needs a title and a kind' }, 400);
    await db
      .prepare('UPDATE ideas SET title = ?2, kind = ?3, what = ?4, checked = ?5 WHERE key = ?1')
      .bind(key, title, kind, text(body?.what, 1000), body?.checked === true ? 1 : 0)
      .run();
    return json({ saved: key }, 200);
  }
  if (action === 'drop' || action === 'restore') {
    await db.prepare('UPDATE ideas SET dropped = ?2 WHERE key = ?1').bind(key, action === 'drop' ? 1 : 0).run();
    return json({ [action === 'drop' ? 'dropped' : 'restored']: key }, 200);
  }
  return json({ error: 'Unknown action' }, 400);
}
