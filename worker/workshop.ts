// The Workshop on work.'s Games (command#48, his ruling of 17 Dec 2026): each
// game's checklists with their ticks, and the files once shared on
// the guide's Workshop. His alone, like the rest of work.
//
// scripts/workshop.mjs loads them into D1 (and the files into the private R2
// bucket work-game-media, under files/) from a folder outside this
// repository; this reads them back and keeps the ticks.
//
// PUBLIC REPOSITORY. Nothing about any game, list, item or file is written
// here, in the tests or anywhere in this repository: it is read at runtime only.

import type { D1Database } from './db';

export interface ChecklistEntry {
  id: string;
  title: string;
  total: number;
  done: number;
}

export interface ChecklistSection {
  id: string;
  title: string;
  note: string | null;
  /** Items in it, and how many of them are ticked. */
  total: number;
  done: number;
}

export interface ChecklistGroup {
  id: string;
  title: string;
  note?: string;
  status?: string;
  items: Array<{ id: string; label: string; brief?: string }>;
}

/** A game's lists, in order, with how far each has got. */
export async function readChecklists(db: D1Database, game: string): Promise<ChecklistEntry[]> {
  const { results } = await db
    .prepare(
      `SELECT c.id, c.title, c.total, (SELECT COUNT(*) FROM game_checklist_ticks t WHERE t.checklist_id = c.id) AS done
       FROM game_checklists c WHERE c.game = ?1 ORDER BY c.position, c.id`,
    )
    .bind(game)
    .all<ChecklistEntry>();
  return results ?? [];
}

/** Every game that has lists, as key -> how many. Games' list page reads it. */
export async function checklistCounts(db: D1Database): Promise<Record<string, number>> {
  const { results } = await db.prepare('SELECT game, COUNT(*) AS n FROM game_checklists GROUP BY game').all<{ game: string; n: number }>();
  return Object.fromEntries((results ?? []).map((r) => [r.game, r.n]));
}

/** Parse a slice's groups; a slice that will not read is empty, not a failure. */
function groupsOf(body: string): ChecklistGroup[] {
  try {
    const got = JSON.parse(body) as unknown;
    return Array.isArray(got) ? (got as ChecklistGroup[]) : [];
  } catch {
    return [];
  }
}

/** A list's sections with their counts, without their items. Null when there is no such list. */
export async function readChecklist(
  db: D1Database,
  id: string,
): Promise<{ id: string; game: string; title: string; total: number; sections: ChecklistSection[] } | null> {
  const list = await db.prepare('SELECT id, game, title, total FROM game_checklists WHERE id = ?1').bind(id).first<{ id: string; game: string; title: string; total: number }>();
  if (!list) return null;
  const [parts, ticks] = await Promise.all([
    db
      .prepare('SELECT section_id, section_title, section_note, body FROM game_checklist_parts WHERE checklist_id = ?1 ORDER BY position')
      .bind(id)
      .all<{ section_id: string; section_title: string; section_note: string | null; body: string }>(),
    db.prepare('SELECT item_id FROM game_checklist_ticks WHERE checklist_id = ?1').bind(id).all<{ item_id: string }>(),
  ]);
  const ticked = new Set((ticks.results ?? []).map((t) => t.item_id));
  const sections: ChecklistSection[] = [];
  for (const part of parts.results ?? []) {
    let section = sections.find((s) => s.id === part.section_id);
    if (!section) {
      section = { id: part.section_id, title: part.section_title, note: part.section_note, total: 0, done: 0 };
      sections.push(section);
    }
    for (const group of groupsOf(part.body)) {
      for (const item of group.items ?? []) {
        section.total++;
        if (ticked.has(itemKey(part.section_id, group.id, item.id))) section.done++;
      }
    }
  }
  return { ...list, sections };
}

/** An item's key, the Workshop's own: <section>.<group>.<item>. */
export const itemKey = (section: string, group: string, item: string): string => `${section}.${group}.${item}`;

/** One section of a list, whole, with what is ticked in it. Null when there is none. */
export async function readSection(
  db: D1Database,
  id: string,
  section: string,
): Promise<{ groups: ChecklistGroup[]; ticked: string[] } | null> {
  const [parts, ticks] = await Promise.all([
    db
      .prepare('SELECT body FROM game_checklist_parts WHERE checklist_id = ?1 AND section_id = ?2 ORDER BY position')
      .bind(id, section)
      .all<{ body: string }>(),
    db
      .prepare("SELECT item_id FROM game_checklist_ticks WHERE checklist_id = ?1 AND item_id LIKE ?2 ESCAPE '\\'")
      .bind(id, `${section.replace(/[\\%_]/g, (c) => `\\${c}`)}.%`)
      .all<{ item_id: string }>(),
  ]);
  const rows = parts.results ?? [];
  if (!rows.length) return null;
  return { groups: rows.flatMap((r) => groupsOf(r.body)), ticked: (ticks.results ?? []).map((t) => t.item_id) };
}

/** A key the lists could hold: three dot-joined parts of a sane length. */
export const ITEM_KEY = /^[^.\s]{1,200}\.[^.\s]{1,200}\.[^\s]{1,200}$/;

/**
 * Tick or untick one item. Refuses a list that does not exist or a key that
 * is not an item's shape; does not check the item is in the list, since an
 * untick of an item a reload has dropped must still go through.
 */
export async function setTick(db: D1Database, id: string, item: string, checked: boolean, now: string): Promise<boolean> {
  if (!ITEM_KEY.test(item)) return false;
  const list = await db.prepare('SELECT 1 AS ok FROM game_checklists WHERE id = ?1').bind(id).first<{ ok: number }>();
  if (!list) return false;
  if (checked) {
    await db
      .prepare('INSERT INTO game_checklist_ticks (checklist_id, item_id, ticked_at) VALUES (?1, ?2, ?3) ON CONFLICT (checklist_id, item_id) DO NOTHING')
      .bind(id, item, now)
      .run();
  } else {
    await db.prepare('DELETE FROM game_checklist_ticks WHERE checklist_id = ?1 AND item_id = ?2').bind(id, item).run();
  }
  return true;
}

/* --- the shared files ------------------------------------------------------ */

export interface SharedFile {
  id: string;
  name: string;
  size: number;
  mime: string;
  note: string | null;
  sharedAt: string;
  sharedBy: string | null;
}

export async function readFiles(db: D1Database): Promise<SharedFile[]> {
  const { results } = await db
    .prepare('SELECT id, name, size, mime, note, shared_at AS sharedAt, shared_by AS sharedBy FROM game_files ORDER BY shared_at DESC, name')
    .all<SharedFile>();
  return results ?? [];
}

/** A file's id as the Workshop gave them: a UUID. */
export const FILE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export interface FileBucket {
  get(key: string): Promise<{ body: ReadableStream; size: number; httpEtag: string } | null>;
}

/** The types a shared file may be served as; anything else goes as a download of bytes. */
const INLINE = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

/**
 * One shared file from the private bucket. `signedIn` is privateAllowed():
 * Access guards the path, and this checks again.
 */
export async function serveFile(db: D1Database | undefined, id: string, bucket: FileBucket | undefined, signedIn: () => Promise<boolean>): Promise<Response> {
  const headers = { 'cache-control': 'private, no-store', 'content-type': 'text/plain; charset=utf-8' };
  if (!(await signedIn())) return new Response('Not found.', { status: 404, headers });
  if (!FILE_ID.test(id)) return new Response('Not found.', { status: 404, headers });
  if (!db || !bucket) return new Response('The file store is not set up.', { status: 503, headers });
  const row = await db.prepare('SELECT name, mime FROM game_files WHERE id = ?1').bind(id).first<{ name: string; mime: string }>();
  if (!row) return new Response('Not found.', { status: 404, headers });
  const object = await bucket.get(`files/${id}`);
  if (!object) return new Response('Not found.', { status: 404, headers });
  const inline = INLINE.has(row.mime);
  const ascii = row.name.replace(/[^\x20-\x7e]|["\\]/g, '_');
  return new Response(object.body, {
    headers: {
      'content-type': inline ? row.mime : 'application/octet-stream',
      'content-length': String(object.size),
      'content-disposition': `${inline ? 'inline' : 'attachment'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(row.name)}`,
      etag: object.httpEtag,
      'cache-control': 'private, max-age=86400',
      'cross-origin-resource-policy': 'same-origin',
      'x-content-type-options': 'nosniff',
    },
  });
}
