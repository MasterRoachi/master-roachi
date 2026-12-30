// Add → "A thought or task for a project" (28 Dec 2026, his ask: "one Add
// button on every page, landing a thought or task in the right project").
//
// The Worker files it as a GitHub issue in the project's own repository, in
// its Inbox: labelled with the project's group and status:inbox, the labels
// the board is read from (worker/work-board.ts). Today shows only what waits
// on him, so it is not there: the project's keeper finds it when next opened.
// Nothing else is written.
//
// WHERE IT CAN GO (30 Dec 2026): the registry's projects (feed_projects, which
// the rig sends each night), so one with no open work can be chosen too, and
// the three groups of the private `command` repository that are nobody's
// project. The page sends a place's key and nothing else; the repository and
// the group are looked up here, so the route cannot be pointed at any other
// repository or label. Left out: a repository that is not his, and this site's
// own, which is public with its issues off (the site's work is in command).
// The token is WORK_GITHUB_WRITE (worker/answer.ts): fine-grained, Issues read
// and write only.

import type { D1Database } from './db';
import { repoOf } from './games';
import { KEEPERS } from './work-board';

export const MAX_NOTE_TITLE = 200;
export const MAX_NOTE_BODY = 4000;

export interface NoteEnv {
  DB?: D1Database;
  WORK_GITHUB_WRITE?: string;
}

const reply = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export interface NotePlace {
  key: string;
  name: string;
  group: string;
  repo: string;
}

const COMMAND = 'MasterRoachi/command';
const PUBLIC_SITE = 'masterroachi/master-roachi';

/** command's groups that are no project's: the site's work, the rig's, and the helpers' kit and rules. */
const COMMAND_PLACES: NotePlace[] = [
  { key: 'command:site', name: 'Site', group: 'site', repo: COMMAND },
  { key: 'command:pc', name: 'The PC', group: 'pc', repo: COMMAND },
  { key: 'command:tools', name: 'How we work', group: 'tools', repo: COMMAND },
];

/** Everywhere a thought can go: the registry's projects by name, then command's own three. */
export async function notePlaces(db: D1Database): Promise<NotePlace[]> {
  const rows = (await db.prepare('SELECT key, name, grp, github FROM feed_projects ORDER BY name COLLATE NOCASE').all<{ key: string; name: string | null; grp: string | null; github: string | null }>()).results;
  const projects = rows.flatMap((r): NotePlace[] => {
    const repo = repoOf(r.github);
    if (!repo || !r.grp || !(r.grp in KEEPERS)) return [];
    if (!repo.toLowerCase().startsWith('masterroachi/') || repo.toLowerCase() === PUBLIC_SITE) return [];
    return [{ key: r.key, name: r.name || r.key, group: r.grp, repo }];
  });
  return [...projects, ...COMMAND_PLACES];
}

/** The body under his words, so the issue says where it came from. */
export function noteBody(text: string, now: Date): string {
  const stamp = now.toISOString().replace(/\.\d{3}Z$/, 'Z');
  return `${text ? `${text}\n\n` : ''}<sub>Added from Work, ${stamp}</sub>`;
}

/** GET /work/api/note: the places, by name. POST {project, title, text?}: files one. */
export async function handleNote(request: Request, env: NoteEnv, now: Date = new Date(), fetcher: typeof fetch = fetch): Promise<Response> {
  if (request.method !== 'POST' && request.method !== 'GET') return reply({ error: 'GET or POST only' }, 405);
  if (!env.DB) return reply({ error: 'No database' }, 503);
  if (request.method === 'GET') return reply({ places: (await notePlaces(env.DB)).map(({ key, name }) => ({ key, name })) }, 200);
  if (!env.WORK_GITHUB_WRITE) return reply({ error: 'Adding to a project is not set up yet' }, 503);
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return reply({ error: 'JSON only' }, 415);

  let input: { project?: unknown; title?: unknown; text?: unknown };
  try {
    input = (await request.json()) as typeof input;
  } catch {
    return reply({ error: 'Not JSON' }, 400);
  }
  const project = typeof input.project === 'string' ? input.project : '';
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const text = typeof input.text === 'string' ? input.text.trim() : '';
  if (!project) return reply({ error: 'Which project?' }, 400);
  if (!title) return reply({ error: 'Write what it is' }, 400);
  if (title.length > MAX_NOTE_TITLE) return reply({ error: `At most ${MAX_NOTE_TITLE} characters in the first line` }, 400);
  if (text.length > MAX_NOTE_BODY) return reply({ error: `At most ${MAX_NOTE_BODY} characters` }, 400);

  const place = (await notePlaces(env.DB)).find((p) => p.key === project);
  if (!place) return reply({ error: 'Not a project in the registry' }, 404);

  const created = await fetcher(`https://api.github.com/repos/${place.repo}/issues`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.WORK_GITHUB_WRITE}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': 'masterroachi-work',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ title, body: noteBody(text, now), labels: [`group:${place.group}`, 'status:inbox'] }),
  });
  if (!created.ok) {
    // A finished project's repository may be archived, and then takes nothing new.
    const why = ((await created.json().catch(() => null)) as { message?: unknown } | null)?.message;
    const archived = typeof why === 'string' && /archived/i.test(why);
    return reply({ error: archived ? `${place.name} is archived on GitHub, so nothing can be added to it` : `GitHub refused it (${created.status})` }, 502);
  }
  const issue = (await created.json().catch(() => ({}))) as { number?: number; html_url?: string };
  return reply({ added: true, number: issue.number ?? null, url: issue.html_url ?? null }, 200);
}
