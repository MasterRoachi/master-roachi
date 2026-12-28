// Add → "A thought or task for a project" (28 Dec 2026, his ask: "one Add
// button on every page, landing a thought or task in the right project").
//
// The Worker files it as a GitHub issue in the project's own repository, in
// its Inbox: labelled with the project's group and status:inbox, the labels
// the board is read from (worker/work-board.ts), so it shows on Today and in
// the project's list on the next poll, and at once here. Nothing else is
// written.
//
// Only a repository the board already holds work for can be chosen, and its
// group is taken from the board, never from the page: so the route cannot be
// pointed at any other repository or label. The token is WORK_GITHUB_WRITE
// (worker/answer.ts): fine-grained, Issues read and write only.

import type { D1Database } from './db';

export const MAX_NOTE_TITLE = 200;
export const MAX_NOTE_BODY = 4000;

export interface NoteEnv {
  DB?: D1Database;
  WORK_GITHUB_WRITE?: string;
}

const reply = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

/** The body under his words, so the issue says where it came from. */
export function noteBody(text: string, now: Date): string {
  const stamp = now.toISOString().replace(/\.\d{3}Z$/, 'Z');
  return `${text ? `${text}\n\n` : ''}<sub>Added from Work, ${stamp}</sub>`;
}

/** POST /work/api/note {repo, title, text?}. */
export async function handleNote(request: Request, env: NoteEnv, now: Date = new Date(), fetcher: typeof fetch = fetch): Promise<Response> {
  if (request.method !== 'POST') return reply({ error: 'POST only' }, 405);
  if (!env.DB) return reply({ error: 'No database' }, 503);
  if (!env.WORK_GITHUB_WRITE) return reply({ error: 'Adding to a project is not set up yet' }, 503);
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return reply({ error: 'JSON only' }, 415);

  let input: { repo?: unknown; title?: unknown; text?: unknown };
  try {
    input = (await request.json()) as typeof input;
  } catch {
    return reply({ error: 'Not JSON' }, 400);
  }
  const repo = typeof input.repo === 'string' ? input.repo : '';
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const text = typeof input.text === 'string' ? input.text.trim() : '';
  if (!repo) return reply({ error: 'Which project?' }, 400);
  if (!title) return reply({ error: 'Write what it is' }, 400);
  if (title.length > MAX_NOTE_TITLE) return reply({ error: `At most ${MAX_NOTE_TITLE} characters in the first line` }, 400);
  if (text.length > MAX_NOTE_BODY) return reply({ error: `At most ${MAX_NOTE_BODY} characters` }, 400);

  // The project's group, from the board: the same label every issue of it carries.
  const row = await env.DB.prepare("SELECT grp FROM work_items WHERE repo = ?1 AND grp != '' GROUP BY grp ORDER BY COUNT(*) DESC LIMIT 1")
    .bind(repo)
    .first<{ grp: string }>();
  if (!row) return reply({ error: 'Not a project on the board' }, 404);

  const created = await fetcher(`https://api.github.com/repos/${repo}/issues`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.WORK_GITHUB_WRITE}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': 'masterroachi-work',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ title, body: noteBody(text, now), labels: [`group:${row.grp}`, 'status:inbox'] }),
  });
  if (!created.ok) return reply({ error: `GitHub refused it (${created.status})` }, 502);
  const issue = (await created.json().catch(() => ({}))) as { number?: number; html_url?: string };
  return reply({ added: true, number: issue.number ?? null, url: issue.html_url ?? null }, 200);
}
