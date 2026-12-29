// Unpublished posts, kept in D1 (his yes, 29 Dec 2026).
//
// A draft used to be a file in content/writing with `draft: true`. The
// repository is public, so its words could be read there, and the build made
// it a page nobody had listed but anybody could open. Now a draft is a row in
// `drafts` (migration 0047) and reaches GitHub only when it is published.
//
// The content API keeps its shapes: a list of { path, sha }, a file of
// { path, sha, text }, { saved, path } on a save. The path is the one the file
// has once published, so an open editor or a deep link survives publishing.
//
//   a draft saved          → its row
//   a draft published      → its file is committed, then its row goes
//   a published post hidden → its row is written, then its file is deleted
//
// In both moves the new copy is written before the old one goes, so a failure
// half-way leaves the words in two places rather than in none.

import { isDraft } from '../lib/collections';
import { deleteFile, statFile, writeFile, type GitPost } from './github';
import type { D1Database } from './db';

/** The one collection whose drafts are private. */
export const DRAFTED = 'writing';

async function hash(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function listDrafts(db: D1Database): Promise<(GitPost & { updated: string })[]> {
  const { results } = await db
    .prepare('select path, sha, text, updated_at from drafts order by path')
    .all<{ path: string; sha: string; text: string; updated_at: string }>();
  return results.map((row) => ({ path: row.path, sha: row.sha, text: row.text, updated: row.updated_at }));
}

export async function readDraft(db: D1Database, path: string): Promise<GitPost | null> {
  return db.prepare('select path, sha, text from drafts where path = ?1').bind(path).first<GitPost>();
}

/** The drafts in with the published files; a draft wins its path. */
export function withDrafts<T extends { path: string }>(files: T[], drafts: T[]): T[] {
  const taken = new Set(drafts.map((draft) => draft.path));
  return [...files.filter((file) => !taken.has(file.path)), ...drafts].sort((a, b) => a.path.localeCompare(b.path));
}

const CONFLICT = 'conflict: the file changed since it was loaded';

/**
 * Save a post where its draft flag says it belongs.
 *
 * `sha` is whichever version the editor loaded: the row's hash for a draft,
 * the blob's for a published post. Throws a message starting "conflict" when
 * that is no longer the stored version, which the caller answers with 409.
 */
export async function savePost(
  db: D1Database,
  token: string,
  path: string,
  text: string,
  sha: string | undefined,
): Promise<{ commit: string; draft: boolean }> {
  const name = path.split('/').pop();
  const stored = await readDraft(db, path);
  if (stored && stored.sha !== sha) throw new Error(CONFLICT);

  if (!isDraft(text)) {
    // From a row, the file is new to GitHub, which refuses it if one is there.
    const { commit } = await writeFile(token, path, text, stored || !sha ? `Add ${name}` : `Update ${name}`, stored ? undefined : sha);
    if (stored) await db.prepare('delete from drafts where path = ?1').bind(path).run();
    return { commit, draft: false };
  }

  // Not a row yet: either brand new, or a published post being hidden. The
  // published version must be the one that was loaded.
  const published = stored ? null : await statFile(token, path);
  if (!stored && (published ?? undefined) !== sha) throw new Error(CONFLICT);

  const now = new Date().toISOString();
  await db
    .prepare(
      `insert into drafts (path, text, sha, created_at, updated_at) values (?1, ?2, ?3, ?4, ?4)
       on conflict(path) do update set text = ?2, sha = ?3, updated_at = ?4`,
    )
    .bind(path, text, await hash(text), now)
    .run();
  if (!published) return { commit: '', draft: true };

  try {
    const { commit } = await deleteFile(token, path, `Hide ${name}`, published);
    return { commit, draft: true };
  } catch (error) {
    // Still published, so it is not a draft: take the row back out.
    await db.prepare('delete from drafts where path = ?1').bind(path).run();
    throw error;
  }
}
