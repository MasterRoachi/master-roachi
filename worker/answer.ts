// The decision buttons (command#30, his ruling of 16 Dec 2026: "Narrow + rig
// moves it").
//
// A Waiting-on-you card on the dashboard can be answered from the page: take
// the issue's **Recommended:** line, or type his own answer. The Worker then
// writes two things to GitHub, in this order, and nothing else:
//
//   1. a comment, in the format agreed with Omega:
//        **Answered on the work dashboard:** Take the recommendation | My answer
//        <blank>
//        > the Recommended line          (or his own words)
//        <blank>
//        <sub>work dashboard, 2026-12-16T14:05:00Z</sub>
//   2. one labels edit: the issue's labels, read fresh, less needs-decision,
//      plus answered.
//
// A failed comment writes nothing; a failed label edit leaves the comment and
// says so. No Status, no closing: Omega's rig timer moves an answered issue to
// Up next and takes the label off. Until it does, the board shows it as
// "Answered, moving…".
//
// The token is WORK_GITHUB_WRITE, fine-grained, all repositories, Issues read
// and write only, kept apart from the poller's read-only WORK_GITHUB_TOKEN.
// Only an item the board itself holds as Waiting on you can be answered, so
// the route cannot be pointed at any other issue.

import type { D1Database } from './db';

export const MAX_ANSWER = 4000;

export interface AnswerEnv {
  DB?: D1Database;
  WORK_GITHUB_WRITE?: string;
}

const answer = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

/** The comment, as agreed with Omega. */
export function answerComment(kind: 'recommended' | 'own', text: string, now: Date): string {
  const stamp = now.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const body =
    kind === 'recommended'
      ? text
          .split('\n')
          .map((line) => `> ${line}`)
          .join('\n')
      : text;
  const choice = kind === 'recommended' ? 'Take the recommendation' : 'My answer';
  return `**Answered on the work dashboard:** ${choice}\n\n${body}\n\n<sub>work dashboard, ${stamp}</sub>`;
}

/** POST /work/api/answer {repo, number, kind: "recommended" | "own", text?}. */
export async function handleAnswer(request: Request, env: AnswerEnv, now: Date = new Date(), fetcher: typeof fetch = fetch): Promise<Response> {
  if (request.method !== 'POST') return answer({ error: 'POST only' }, 405);
  if (!env.DB) return answer({ error: 'No database' }, 503);
  if (!env.WORK_GITHUB_WRITE) return answer({ error: 'Answering is not set up yet' }, 503);
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return answer({ error: 'JSON only' }, 415);

  let input: { repo?: unknown; number?: unknown; kind?: unknown; text?: unknown };
  try {
    input = (await request.json()) as typeof input;
  } catch {
    return answer({ error: 'Not JSON' }, 400);
  }
  const { repo, number, kind } = input;
  if (typeof repo !== 'string' || typeof number !== 'number' || !Number.isInteger(number)) return answer({ error: 'Which issue?' }, 400);
  if (kind !== 'recommended' && kind !== 'own') return answer({ error: 'kind is recommended or own' }, 400);

  const item = await env.DB.prepare('SELECT status, recommended FROM work_items WHERE repo = ?1 AND number = ?2')
    .bind(repo, number)
    .first<{ status: string; recommended: string | null }>();
  if (!item) return answer({ error: 'Not on the board' }, 404);
  if (item.status !== 'Waiting on you') return answer({ error: 'Not waiting on you', status: item.status }, 409);

  let text: string;
  if (kind === 'recommended') {
    if (!item.recommended) return answer({ error: 'This one has no recommendation' }, 400);
    text = item.recommended;
  } else {
    text = typeof input.text === 'string' ? input.text.trim() : '';
    if (!text) return answer({ error: 'Write an answer' }, 400);
    if (text.length > MAX_ANSWER) return answer({ error: `At most ${MAX_ANSWER} characters` }, 400);
  }

  const api = `https://api.github.com/repos/${repo}/issues/${number}`;
  const headers = {
    authorization: `Bearer ${env.WORK_GITHUB_WRITE}`,
    accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
    'user-agent': 'masterroachi-work',
    'content-type': 'application/json',
  };

  const posted = await fetcher(`${api}/comments`, { method: 'POST', headers, body: JSON.stringify({ body: answerComment(kind, text, now) }) });
  if (!posted.ok) return answer({ error: `GitHub refused the comment (${posted.status})` }, 502);
  const comment = (await posted.json().catch(() => ({}))) as { html_url?: string };

  // One labels edit, from the labels as they are now, not as last polled.
  const issue = await fetcher(api, { headers });
  let labelled = false;
  if (issue.ok) {
    const current = ((await issue.json()) as { labels?: Array<{ name?: string } | string> }).labels ?? [];
    const names = current.map((l) => (typeof l === 'string' ? l : l.name ?? '')).filter((l) => l && l !== 'needs-decision');
    const set = await fetcher(`${api}/labels`, { method: 'PUT', headers, body: JSON.stringify({ labels: [...new Set([...names, 'answered'])] }) });
    labelled = set.ok;
  }
  if (!labelled) {
    return answer({ error: 'The answer is posted, but the labels could not be changed: move it by hand', comment: comment.html_url ?? null }, 502);
  }

  // The board shows it answered at once; the next poll agrees while the label is on.
  const row = await env.DB.prepare('SELECT labels FROM work_items WHERE repo = ?1 AND number = ?2').bind(repo, number).first<{ labels: string }>();
  const labels = (JSON.parse(row?.labels ?? '[]') as string[]).filter((l) => l !== 'needs-decision');
  await env.DB.prepare("UPDATE work_items SET status = 'Answered', labels = ?3 WHERE repo = ?1 AND number = ?2")
    .bind(repo, number, JSON.stringify([...new Set([...labels, 'answered'])]))
    .run();

  return answer({ answered: true, comment: comment.html_url ?? null }, 200);
}
