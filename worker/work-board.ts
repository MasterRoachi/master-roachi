// The work dashboard's poller and reader (command#26, 16 Dec 2026).
//
// HOW IT READS HIS WORK. The Work project on GitHub is a user-owned Projects
// v2 board, and GitHub offers fine-grained tokens no permission for those; a
// classic read:project token sees every item as REDACTED, because the issues
// sit in private repositories. So, his ruling of 16 Dec: a fine-grained token,
// all repositories, Issues read-only (WORK_GITHUB_TOKEN), and the board read
// from the issues' labels, which work-issue keeps in step:
//
//   group:<g>        the group, and from it the keeper (work-issue's KEEPER)
//   needs-decision   Waiting on you
//   waiting          Waiting on others
//   status:inbox     Inbox       } Omega's labels (command#29), written by
//   status:up-next   Up next     } work-issue and backfilled 16 Dec; checkin-work
//   status:doing     Doing       } puts back a Status moved by hand each morning
//   none of these    Open, which a label written late can briefly leave
//
//   answered         Answered, moving: a decision answered on the dashboard
//                    (command#30), until Omega's timer moves it to Up next
//
// answered wins over everything, then the two waiting labels over any
// status:* label.
//
// Only issues with a group: label are work; anything else is skipped.
//
// The poller writes nothing back to GitHub (the decision buttons do, in
// worker/answer.ts, with their own token). A good poll replaces work_items in one D1
// batch; a failed one keeps the last good copy and records why.
//
// PUBLIC REPOSITORY. The work list itself is never written into this file or
// anything else in the repository: it is read from GitHub at runtime only.

import type { D1Database } from './db';

const OWNER = 'MasterRoachi';

/**
 * Who keeps each group, as work-issue files it (~/.local/bin/work-issue,
 * KEEPER). The groups follow his categories of 26 Dec 2026, Work, Family and
 * Projects: work and family are their own; the rest are Projects' sub-levels.
 */
export const KEEPERS: Record<string, string> = {
  work: 'Sigma-T4',
  family: 'Homie',
  games: 'Aeowyn & Theodyn',
  terrath: 'Bjorn',
  orthodox: 'Orthobot',
  site: 'Fjord',
  tools: 'Omega',
  pc: 'Claude',
};

/** The groups in the order the page lists them (the Work project's own order). */
export const GROUP_ORDER = ['work', 'family', 'games', 'terrath', 'orthodox', 'site', 'tools', 'pc'];

/**
 * The labels from before 26 Dec 2026, read as their new names, so nothing
 * drops off the board while the rig renames them.
 */
export const OLD_GROUPS: Record<string, string> = {
  clients: 'work',
  home: 'family',
  world: 'terrath',
  overseer: 'pc',
};

/**
 * A keeper:<name> label wins over the group's keeper (Kame is Tools' but
 * Homie's). The name is shown as the keeper list spells it when it is one of
 * them, else with a capital.
 */
function keeperFrom(labels: string[], group: string): string | null {
  const named = labels.find((l) => l.toLowerCase().startsWith('keeper:'))?.slice('keeper:'.length).trim();
  if (!named) return KEEPERS[group] ?? null;
  const known = Object.values(KEEPERS)
    .flatMap((k) => k.split(' & '))
    .find((k) => k.toLowerCase() === named.toLowerCase());
  return (known ?? named.charAt(0).toUpperCase() + named.slice(1)).slice(0, 40);
}

export type WorkStatus = 'Waiting on you' | 'Answered' | 'Doing' | 'Up next' | 'Inbox' | 'Open' | 'Waiting on others';

export interface WorkItem {
  repo: string;
  number: number;
  title: string;
  url: string;
  status: WorkStatus;
  group: string;
  keeper: string | null;
  labels: string[];
  recommended: string | null;
  created_at: string;
  updated_at: string;
}

/** The parts of a GitHub search result this reads. */
interface GitHubIssue {
  number: number;
  title: string;
  html_url: string;
  repository_url: string;
  body: string | null;
  labels: Array<{ name?: string } | string>;
  created_at: string;
  updated_at: string;
  pull_request?: unknown;
}

/** The body's recommendation: its first line starting **Recommended:**, without the marker. */
export function recommendation(body: string | null): string | null {
  if (!body) return null;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith('**Recommended:**')) {
      const text = line.slice('**Recommended:**'.length).trim();
      return text ? text.slice(0, 500) : null;
    }
  }
  return null;
}

/** One search result as a board item, or null when it is not work. */
export function toItem(issue: GitHubIssue): WorkItem | null {
  if (issue.pull_request) return null;
  const repo = issue.repository_url.replace(/^https:\/\/api\.github\.com\/repos\//, '');
  const labels = issue.labels.map((l) => (typeof l === 'string' ? l : l.name ?? '')).filter(Boolean);
  const label = labels.find((l) => l.startsWith('group:'))?.slice('group:'.length).toLowerCase();
  if (!label) return null;
  const group = OLD_GROUPS[label] ?? label;
  const status: WorkStatus = labels.includes('answered')
    ? 'Answered'
    : labels.includes('needs-decision')
    ? 'Waiting on you'
    : labels.includes('waiting')
      ? 'Waiting on others'
      : labels.includes('status:doing')
        ? 'Doing'
        : labels.includes('status:up-next')
          ? 'Up next'
          : labels.includes('status:inbox')
            ? 'Inbox'
            : 'Open';
  return {
    repo,
    number: issue.number,
    title: issue.title.slice(0, 300),
    url: issue.html_url,
    status,
    group,
    keeper: keeperFrom(labels, group),
    labels,
    recommended: recommendation(issue.body),
    created_at: issue.created_at,
    updated_at: issue.updated_at,
  };
}

/**
 * Every open issue the token can see, through the search API: two requests for
 * a few hundred issues, where listing them repository by repository would be
 * one or more per repository. Search caps a query at 1,000 results; past that
 * it throws rather than return a board with work silently missing.
 */
export async function fetchOpenIssues(token: string, fetcher: typeof fetch = fetch): Promise<GitHubIssue[]> {
  const out: GitHubIssue[] = [];
  for (let page = 1; page <= 10; page += 1) {
    const q = encodeURIComponent(`user:${OWNER} is:issue is:open`);
    const response = await fetcher(
      `https://api.github.com/search/issues?q=${q}&sort=created&order=asc&per_page=100&page=${page}`,
      {
        headers: {
          authorization: `Bearer ${token}`,
          accept: 'application/vnd.github+json',
          'x-github-api-version': '2022-11-28',
          'user-agent': 'masterroachi-work-board',
        },
      },
    );
    if (!response.ok) throw new Error(`GitHub search: ${response.status}`);
    const body = (await response.json()) as { total_count: number; incomplete_results: boolean; items: GitHubIssue[] };
    // An incomplete answer is a board with work missing from it: refuse it.
    if (body.incomplete_results) throw new Error('GitHub search: incomplete results');
    if (body.total_count > 1000) throw new Error(`GitHub search: ${body.total_count} open issues, past the 1,000 a search returns`);
    out.push(...body.items);
    if (out.length >= body.total_count || body.items.length < 100) return out;
  }
  return out;
}

/** One poll: read GitHub, replace the table, record how it went. Never throws. */
export async function pollWork(db: D1Database, token: string | undefined, now: Date = new Date(), fetcher: typeof fetch = fetch): Promise<void> {
  const at = now.toISOString();
  const record = (ok: boolean, items: number | null, error: string | null) =>
    db
      .prepare(
        `INSERT INTO work_polls (id, polled_at, ok, items, error, good_at) VALUES (1, ?1, ?2, ?3, ?4, CASE WHEN ?2 = 1 THEN ?1 END)
         ON CONFLICT (id) DO UPDATE SET polled_at = ?1, ok = ?2, items = ?3, error = ?4,
           good_at = CASE WHEN ?2 = 1 THEN ?1 ELSE work_polls.good_at END`,
      )
      .bind(at, ok ? 1 : 0, items, error);

  if (!token) {
    await record(false, null, 'WORK_GITHUB_TOKEN is not set').run().catch(() => undefined);
    return;
  }
  try {
    const items = (await fetchOpenIssues(token, fetcher)).map(toItem).filter((i): i is WorkItem => i !== null);
    const insert = `INSERT INTO work_items (repo, number, title, url, status, grp, keeper, labels, recommended, created_at, updated_at)
                    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`;
    await db.batch([
      db.prepare('DELETE FROM work_items'),
      ...items.map((i) =>
        db
          .prepare(insert)
          .bind(i.repo, i.number, i.title, i.url, i.status, i.group, i.keeper, JSON.stringify(i.labels), i.recommended, i.created_at, i.updated_at),
      ),
      record(true, items.length, null),
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown';
    await record(false, null, message.slice(0, 200)).run().catch(() => undefined);
  }
}

export interface Board {
  /** When the table was last filled by a good poll, or null if never. */
  goodAt: string | null;
  /** The last poll, good or not. */
  polledAt: string | null;
  ok: boolean;
  error: string | null;
  /** Waiting on you, oldest first. */
  waiting: WorkItem[];
  /** Every group in GROUP_ORDER (others after), each with its items by status. */
  groups: Array<{ group: string; keeper: string | null; items: WorkItem[] }>;
  /** Each project's card on Today's rail (project_cards): short repo name in lower case → picture hash. */
  cards: Record<string, string>;
}

const STATUS_ORDER: Record<WorkStatus, number> = { 'Waiting on you': 0, Answered: 1, Doing: 2, 'Up next': 3, Inbox: 4, Open: 5, 'Waiting on others': 6 };

/** The board as the page draws it. */
export async function readBoard(db: D1Database): Promise<Board> {
  const poll = await db
    .prepare('SELECT polled_at, ok, error, good_at FROM work_polls WHERE id = 1')
    .first<{ polled_at: string; ok: number; error: string | null; good_at: string | null }>();
  const rows = (
    await db
      .prepare('SELECT repo, number, title, url, status, grp, keeper, labels, recommended, created_at, updated_at FROM work_items')
      .all<Omit<WorkItem, 'group' | 'labels'> & { grp: string; labels: string }>()
  ).results;
  const items: WorkItem[] = rows.map(({ grp, labels, ...rest }) => ({ ...rest, group: grp, labels: JSON.parse(labels) as string[] }));

  const oldest = (a: WorkItem, b: WorkItem) => a.created_at.localeCompare(b.created_at);
  const waiting = items.filter((i) => i.status === 'Waiting on you').sort(oldest);

  const names = [...GROUP_ORDER, ...[...new Set(items.map((i) => i.group))].filter((g) => !GROUP_ORDER.includes(g)).sort()];
  const groups = names
    .map((group) => ({
      group,
      keeper: KEEPERS[group] ?? null,
      items: items
        .filter((i) => i.group === group)
        .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || oldest(a, b)),
    }))
    .filter((g) => g.items.length > 0);

  // A card table not yet migrated is no reason to lose the board.
  const cards: Record<string, string> = {};
  try {
    for (const c of (await db.prepare('SELECT repo, hash FROM project_cards').all<{ repo: string; hash: string }>()).results) cards[c.repo] = c.hash;
  } catch {
    /* no cards yet: the rail draws tiles */
  }

  return {
    goodAt: poll?.good_at ?? null,
    polledAt: poll?.polled_at ?? null,
    ok: poll ? poll.ok === 1 : false,
    error: poll?.error ?? null,
    waiting,
    groups,
    cards,
  };
}
