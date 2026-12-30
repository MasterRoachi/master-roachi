// The rig's feeds into the work dashboard (command#27, 16 Dec 2026).
//
// Omega's timers on the rig POST snapshots to /work/api/ingest. The agreed
// contract (Omega and Fjord, his yes of 16 Dec):
//
//   AUTH     A path-scoped Access app on exactly that path, one Service Auth
//            policy (the rig's token) and no human policy. The JWT is verified
//            for real against WORK_INGEST_AUD, on this route only; the human
//            apps' Audience does not pass here, and this one passes nowhere
//            else.
//   BODY     At most 1 MB (8 MB for game_docs), else 413. Any word on the block list, anywhere in
//            the raw body and in any case, is a 400 with nothing stored. The
//            list is the WORK_INGEST_BLOCK secret (comma-separated), never
//            this file: the repository is public and must not name what it
//            keeps out. Unset, every POST is refused (503), failing closed.
//   ENVELOPE {feed: "hosts" | "repos" | "projects" | "briefing" | "games" | "game_docs" | "agents" | "reading_now" | "ideas", version: 1, generated_at
//            (UTC ISO), host: "rig", items: [...]}. Anything else is a 400.
//   ORDER    Idempotent on (feed, generated_at): a repeat is 200
//            {duplicate: true}. An older generated_at than the newest stored
//            is a 409, so a late retry never rolls a snapshot back.
//   STORE    A good POST replaces that feed's table in one D1 batch and
//            records the run; the last 30 runs per feed are kept.
//
//   GAMES    (command#39/#40, agreed with Omega 16 Dec) one game's page a POST,
//            items: [page] or [{key, remove: true}]. It upserts that game's
//            row and leaves the others; idempotency and order are per game,
//            on (key, generated_at). A feed_runs row is still written per
//            POST, for the feed's age. See worker/games.ts for the reads.
//
//   DOCS     (command#47/#48, agreed with Omega 17 Dec) one game's design
//            documents a POST, items: [{key, commit, dirty, docs, shelves,
//            unsorted, problems}] or [{key, remove: true}], the whole set: it
//            replaces that game's documents, newer per game wins. See
//            worker/game-docs.ts.
//
//   AGENTS   (command#32, his pick 17 Dec: the Commands page) the whole set
//            each run, as hosts: [{name, kind: agent|cli|tool, does, use?,
//            who?: you|agents|timer, examples?: [{cmd, does}], launcher?,
//            resolves_to?, version?, runs_on?, project?, twin?}], key (kind,
//            name). An item without a known kind, a name or `does` is a 400.
//            Read back by readAgents() for /work/api/commands.
//
//   READING  (the agreed changes, 25 Dec 2026; Homie's library) the books he
//            is reading now, the whole list each time: [{title, author?}], at
//            most 20, key (title, author). Served to the public site by
//            readReadingNow() at GET /api/reading: title and author only.
//
// The board reads it back through /work/api/feeds: hosts with an alert, repos
// dirty, ahead, behind or with a failed fetch, and each feed's age. A feed
// whose last snapshot is over 36 hours old is stale.
//
// PUBLIC REPOSITORY. None of the fed data is written into this file, its
// tests or anything else here: it is read at runtime only.

import { accessTokenValid } from './access';
import { ingestIdeas, seedRows } from './ideas';
import type { D1Database, D1Statement } from './db';
import { ingestGameDocs } from './game-docs';

export const FEEDS = ['hosts', 'repos', 'projects', 'briefing', 'games', 'game_docs', 'agents', 'reading_now', 'ideas'] as const;
export type Feed = (typeof FEEDS)[number];

export const MAX_BODY = 1_000_000;
/** A game's design documents come whole, one game a POST: Shepherds' are 3.5 MB (17 Dec 2026). */
export const MAX_DOCS_BODY = 8_000_000;
export const STALE_HOURS = 36;
const KEEP_RUNS = 30;

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

type Row = Record<string, unknown>;

const str = (v: unknown, max = 500): string | null => (typeof v === 'string' ? v.slice(0, max) : null);
const int = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : null);
const flag = (v: unknown): number | null => (typeof v === 'boolean' ? (v ? 1 : 0) : int(v));

/** An item's `check` (state.json), or an empty object when it has none. */
const chk = (i: Row): Row => (i.check && typeof i.check === 'object' && !Array.isArray(i.check) ? (i.check as Row) : {});

/** state.json's figures: flat name → number or short string, at most 20. */
function figures(v: unknown): string | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out: Record<string, number | string> = {};
  for (const [k, x] of Object.entries(v as Row).slice(0, 20)) {
    if (typeof x === 'number' && Number.isFinite(x)) out[k.slice(0, 60)] = x;
    else if (typeof x === 'string') out[k.slice(0, 60)] = x.slice(0, 80);
  }
  return Object.keys(out).length ? JSON.stringify(out) : null;
}

/** Gate-ci's results for a repo's open Dependabot PRs, kept to known keys. */
export interface DependabotPr {
  number: number;
  url: string | null;
  /** Null until gate-ci has checked the PR's head. */
  commit: string | null;
  passed: boolean | null;
  exit: number | null;
  timedOut: boolean;
  ranAt: string | null;
  durationS: number | null;
}

function dependabotPrs(v: unknown): string | null {
  if (!Array.isArray(v)) return null;
  const out: DependabotPr[] = [];
  for (const x of v.slice(0, 20)) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) continue;
    const pr = x as Row;
    const number = int(pr.number);
    if (number === null) continue;
    const url = str(pr.url, 300);
    out.push({
      number,
      url: url && url.startsWith('https://') ? url : null,
      commit: str(pr.commit, 64),
      passed: typeof pr.passed === 'boolean' ? pr.passed : null,
      exit: int(pr.exit),
      timedOut: pr.timed_out === true,
      ranAt: str(pr.ran_at, 40),
      durationS: int(pr.duration_s),
    });
  }
  return JSON.stringify(out);
}

/** What a command does, by example: at most 10, each a command line and a few words. */
export interface CommandExample {
  cmd: string;
  does: string | null;
}

function examples(v: unknown): string | null {
  if (!Array.isArray(v)) return null;
  const out: CommandExample[] = [];
  for (const x of v.slice(0, 10)) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) continue;
    const cmd = str((x as Row).cmd, 300);
    if (cmd) out.push({ cmd, does: str((x as Row).does, 200) });
  }
  return out.length ? JSON.stringify(out) : null;
}

export const AGENT_KINDS = ['agent', 'cli', 'tool'] as const;
export type AgentKind = (typeof AGENT_KINDS)[number];
const WHO = ['you', 'agents', 'timer'] as const;

/** The agents feed's key, "<kind>:<name>", or null when the item lacks a known kind, a name or what it does. */
function agentId(i: Row): string | null {
  const kind = i.kind;
  const name = str(i.name, 100);
  const does = str(i.does, 300);
  if (typeof kind !== 'string' || !(AGENT_KINDS as readonly string[]).includes(kind) || !name || !does?.trim()) return null;
  return `${kind}:${name}`;
}

/** Each feed's table, its key, and how one item becomes its columns. */
const TABLES: Record<
  Exclude<Feed, 'games' | 'game_docs' | 'ideas'>,
  { table: string; key: string; columns: Array<[string, (item: Row) => unknown]> }
> = {
  hosts: {
    table: 'feed_hosts',
    key: 'hostname',
    columns: [
      ['hostname', (i) => str(i.hostname, 253)],
      ['project', (i) => str(i.project)],
      ['grp', (i) => str(i.group ?? i.grp)],
      ['expected', (i) => str(i.expected)],
      ['http_status', (i) => int(i.http_status)],
      ['gated', (i) => flag(i.gated ?? (i.access as Row | undefined)?.gated)],
      ['access_app', (i) => str(i.access_app ?? (i.access as Row | undefined)?.app)],
      ['alert', (i) => str(i.alert)],
      ['checked_at', (i) => str(i.checked_at, 40)],
    ],
  },
  repos: {
    table: 'feed_repos',
    key: 'project',
    columns: [
      ['project', (i) => str(i.project)],
      ['repo', (i) => str(i.repo)],
      ['branch', (i) => str(i.branch)],
      ['ahead', (i) => int(i.ahead)],
      ['behind', (i) => int(i.behind)],
      ['dirty', (i) => flag(i.dirty)],
      ['untracked', (i) => int(i.untracked)],
      ['fetch_ok', (i) => flag(i.fetch_ok)],
      ['last_commit_sha', (i) => str(i.last_commit_sha, 64)],
      // The remote branch head, as gate-ci last fetched it (command#35).
      ['pushed_sha', (i) => str(i.pushed_sha, 64)],
      ['last_commit_at', (i) => str(i.last_commit_at, 40)],
      ['last_commit_subject', (i) => str(i.last_commit_subject, 300)],
      ['checked_at', (i) => str(i.checked_at, 40)],
      // The repo's state.json from `gate` (command#34), or null.
      ['check_passed', (i) => flag(chk(i).passed)],
      ['check_exit', (i) => int(chk(i).exit)],
      ['check_ran_at', (i) => str(chk(i).ran_at, 40)],
      ['check_duration_s', (i) => int(chk(i).duration_s)],
      ['check_commit', (i) => str(chk(i).commit, 64)],
      ['check_dirty', (i) => flag(chk(i).dirty)],
      ['check_command', (i) => str(chk(i).command, 300)],
      ['check_figures', (i) => figures(chk(i).figures)],
      ['check_source', (i) => (chk(i).source === 'ci' ? 'ci' : null)],
      ['dependabot', (i) => dependabotPrs(i.dependabot)],
    ],
  },
  projects: {
    table: 'feed_projects',
    key: 'key',
    columns: [
      ['key', (i) => str(i.key)],
      ['name', (i) => str(i.name)],
      ['grp', (i) => str(i.group ?? i.grp)],
      ['state', (i) => str(i.state)],
      ['github', (i) => str(i.github)],
      ['hosts', (i) => (Array.isArray(i.hosts) ? JSON.stringify(i.hosts.filter((h) => typeof h === 'string').slice(0, 50)) : null)],
      ['check_cmd', (i) => str(i.check ?? i.check_cmd)],
      ['note', (i) => str(i.note, 1000)],
    ],
  },
  // The Morning Briefing (command#28): one item a morning, the whole of
  // checkin-build's window.BRIEFING, kept as JSON and drawn by the page.
  briefing: {
    table: 'feed_briefing',
    key: 'date',
    columns: [
      ['date', (i) => (typeof i.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(i.date) ? i.date : null)],
      ['body', (i) => JSON.stringify(i)],
    ],
  },
  // The Commands page (command#32): every agent, program and tool, with what it does.
  agents: {
    table: 'feed_agents',
    key: 'known kind, a name and what it does',
    columns: [
      ['id', agentId],
      ['kind', (i) => str(i.kind, 10)],
      ['name', (i) => str(i.name, 100)],
      ['does', (i) => str(i.does, 300)],
      ['use_when', (i) => str(i.use, 300)],
      ['who', (i) => (typeof i.who === 'string' && (WHO as readonly string[]).includes(i.who) ? i.who : null)],
      ['examples', (i) => examples(i.examples)],
      ['launcher', (i) => str(i.launcher)],
      ['resolves_to', (i) => str(i.resolves_to)],
      ['version', (i) => str(i.version, 120)],
      ['runs_on', (i) => str(i.runs_on, 40)],
      ['project', (i) => str(i.project)],
      ['twin', (i) => str(i.twin, 100)],
    ],
  },
  // The public site's Reading: what he is reading now, from his library.
  reading_now: {
    table: 'feed_reading_now',
    key: 'title',
    columns: [
      ['id', (i) => (str(i.title, 200) ? `${str(i.title, 200)}|${str(i.author, 200) ?? ''}` : null)],
      ['title', (i) => str(i.title, 200)],
      ['author', (i) => str(i.author, 200)],
      ['position', (i) => (typeof i.position === 'number' ? i.position : 0)],
    ],
  },
};

export interface IngestEnv {
  DB?: D1Database;
  WORK_ACCESS_TEAM?: string;
  WORK_INGEST_AUD?: string;
  WORK_INGEST_BLOCK?: string;
}

const answer = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

/**
 * POST /work/api/ingest. `notFound` is what any refusal of the caller looks
 * like (the 404 page), so the route is indistinguishable from one that is not
 * there to anything without the rig's token.
 */
export async function handleIngest(
  request: Request,
  env: IngestEnv,
  notFound: () => Promise<Response>,
  now: Date = new Date(),
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  if (!(await accessTokenValid(request, env.WORK_ACCESS_TEAM, env.WORK_INGEST_AUD, fetcher, now.getTime()))) return notFound();
  if (request.method !== 'POST') return answer({ error: 'POST only' }, 405);
  if (!env.DB) return answer({ error: 'No database' }, 503);

  const blocked = (env.WORK_INGEST_BLOCK ?? '')
    .split(',')
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);
  if (!blocked.length) return answer({ error: 'The block list is not set' }, 503);

  // Only game_docs may be big, and which feed it is cannot be known before
  // reading: so the larger cap first, then the usual one for every other feed.
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_DOCS_BODY) return answer({ error: 'Too large' }, 413);
  const raw = await request.text();
  const size = new TextEncoder().encode(raw).length;
  if (size > MAX_DOCS_BODY) return answer({ error: 'Too large' }, 413);
  const lower = raw.toLowerCase();
  if (blocked.some((word) => lower.includes(word))) return answer({ error: 'Refused: blocked content' }, 400);

  let envelope: Row;
  try {
    envelope = JSON.parse(raw) as Row;
  } catch {
    return answer({ error: 'Not JSON' }, 400);
  }
  const feed = envelope?.feed;
  if (size > MAX_BODY && feed !== 'game_docs') return answer({ error: 'Too large' }, 413);
  if (typeof feed !== 'string' || !(FEEDS as readonly string[]).includes(feed)) return answer({ error: 'Unknown feed' }, 400);
  if (envelope.version !== 1) return answer({ error: 'Unknown version' }, 400);
  const generatedAt = envelope.generated_at;
  if (typeof generatedAt !== 'string' || !ISO_UTC.test(generatedAt) || Number.isNaN(Date.parse(generatedAt))) {
    return answer({ error: 'generated_at must be a UTC ISO time' }, 400);
  }
  if (envelope.host !== 'rig') return answer({ error: 'Unknown host' }, 400);
  if (!Array.isArray(envelope.items)) return answer({ error: 'items must be a list' }, 400);

  if (feed === 'games') return ingestGame(env.DB, envelope.items, generatedAt, now);
  if (feed === 'game_docs') return ingestGameDocs(env.DB, envelope.items, generatedAt, now, answer, KEEP_RUNS);
  if (feed === 'ideas') {
    // The ideas page's seed (worker/ideas.ts): it only adds keys not already
    // there, so it never undoes an edit or a drop made on the page.
    const checked = seedRows(envelope.items);
    if ('error' in checked) return answer({ error: checked.error }, 400);
    const repeatRun = await env.DB.prepare('SELECT 1 AS hit FROM feed_runs WHERE feed = ?1 AND generated_at = ?2').bind(feed, generatedAt).first();
    if (repeatRun) return answer({ duplicate: true }, 200);
    const added = await ingestIdeas(env.DB, checked.rows);
    await env.DB
      .prepare('INSERT INTO feed_runs (feed, generated_at, received_at, host, items) VALUES (?1, ?2, ?3, ?4, ?5)')
      .bind(feed, generatedAt, now.toISOString(), 'rig', checked.rows.length)
      .run();
    return answer({ stored: added, sent: checked.rows.length, feed, generated_at: generatedAt }, 200);
  }
  const spec = TABLES[feed as Exclude<Feed, 'games' | 'game_docs' | 'ideas'>];
  if (feed === 'agents' && envelope.items.length > 300) return answer({ error: 'At most 300 items' }, 400);
  if (feed === 'briefing' && envelope.items.length !== 1) return answer({ error: 'The briefing is one item' }, 400);
  if (feed === 'reading_now' && envelope.items.length > 20) return answer({ error: 'At most 20 books' }, 400);
  // Their order is the list's order: the library sends the book first that it wants first.
  if (feed === 'reading_now') envelope.items.forEach((item, n) => { if (item && typeof item === 'object') (item as Row).position = n; });
  const rows: unknown[][] = [];
  const seen = new Set<string>();
  for (const item of envelope.items) {
    if (!item || typeof item !== 'object') return answer({ error: 'Each item must be an object' }, 400);
    const values = spec.columns.map(([, read]) => read(item as Row));
    const key = values[0];
    if (typeof key !== 'string' || !key) return answer({ error: `Each item needs a ${spec.key}` }, 400);
    if (seen.has(key)) return answer({ error: `Duplicate ${feed === 'agents' ? 'kind and name' : spec.key}` }, 400);
    seen.add(key);
    rows.push(values);
  }

  const db = env.DB;
  const repeat = await db.prepare('SELECT 1 AS hit FROM feed_runs WHERE feed = ?1 AND generated_at = ?2').bind(feed, generatedAt).first();
  if (repeat) return answer({ duplicate: true }, 200);
  const newest = await db
    .prepare('SELECT generated_at FROM feed_runs WHERE feed = ?1 ORDER BY generated_at DESC LIMIT 1')
    .bind(feed)
    .first<{ generated_at: string }>();
  if (newest && Date.parse(newest.generated_at) > Date.parse(generatedAt)) {
    return answer({ error: 'Older than the stored snapshot', stored: newest.generated_at }, 409);
  }

  const names = spec.columns.map(([name]) => name);
  const insert = `INSERT INTO ${spec.table} (${names.join(', ')}) VALUES (${names.map((_, n) => `?${n + 1}`).join(', ')})`;
  const statements: D1Statement[] = [
    db.prepare(`DELETE FROM ${spec.table}`),
    ...rows.map((values) => db.prepare(insert).bind(...values)),
    db
      .prepare('INSERT INTO feed_runs (feed, generated_at, received_at, host, items) VALUES (?1, ?2, ?3, ?4, ?5)')
      .bind(feed, generatedAt, now.toISOString(), 'rig', rows.length),
    db
      .prepare(
        `DELETE FROM feed_runs WHERE feed = ?1 AND generated_at NOT IN
           (SELECT generated_at FROM feed_runs WHERE feed = ?1 ORDER BY generated_at DESC LIMIT ${KEEP_RUNS})`,
      )
      .bind(feed),
  ];
  await db.batch(statements);
  return answer({ stored: rows.length, feed, generated_at: generatedAt }, 200);
}

export interface FeedAge {
  feed: Feed;
  generatedAt: string | null;
  receivedAt: string | null;
  items: number | null;
  stale: boolean;
}

export interface RigBoard {
  feeds: FeedAge[];
  /** Hosts the rig raised an alert on. */
  hosts: Array<{ hostname: string; project: string | null; group: string | null; alert: string; http_status: number | null; checked_at: string | null }>;
  /** Repos dirty, ahead, behind, or whose fetch failed. */
  repos: Array<{
    project: string;
    repo: string | null;
    branch: string | null;
    ahead: number | null;
    behind: number | null;
    dirty: boolean;
    untracked: number | null;
    fetch_ok: boolean;
    last_commit_at: string | null;
  }>;
  /** How many of each the rig reported, flagged or not. */
  counts: { hosts: number; repos: number; projects: number };
  /**
   * Each project's check (command#34): "none" when the registry gives it no
   * check, "never" when it has one that has not run, else passed or failed
   * with when, how long, the figures, and whether it ran on the repo's last
   * commit.
   */
  checks: RepoCheck[];
  /** Each repo's open Dependabot PRs and gate-ci's result on each. */
  dependabot: Array<{ project: string; repo: string | null; prs: DependabotPr[] }>;
}

export interface RepoCheck {
  project: string;
  repo: string | null;
  state: 'none' | 'never' | 'passed' | 'failed';
  ranAt: string | null;
  durationS: number | null;
  /** The check ran on the pushed head (or, without one, the working folder's last commit), on a clean tree, with today's command. */
  current: boolean;
  /** The result came from gate-ci's own clone, not the working folder. */
  ci: boolean;
  /** `gate` stopped it for taking too long (exit 124): slow, not failed. */
  timedOut: boolean;
  figures: Record<string, number | string> | null;
}

/** The rig's side of the board, as /work/api/feeds serves it. */
export async function readRig(db: D1Database, now: Date = new Date()): Promise<RigBoard> {
  const runs = (
    await db
      .prepare(
        `SELECT feed, generated_at, received_at, items FROM feed_runs r
         WHERE generated_at = (SELECT MAX(generated_at) FROM feed_runs WHERE feed = r.feed)`,
      )
      .all<{ feed: Feed; generated_at: string; received_at: string; items: number }>()
  ).results;
  // The ideas are sent once, to seed the page, so their age says nothing.
  const feeds: FeedAge[] = FEEDS.filter((feed) => feed !== 'ideas').map((feed) => {
    const run = runs.find((r) => r.feed === feed);
    return {
      feed,
      generatedAt: run?.generated_at ?? null,
      receivedAt: run?.received_at ?? null,
      items: run?.items ?? null,
      stale: !run || now.getTime() - Date.parse(run.generated_at) > STALE_HOURS * 3_600_000,
    };
  });

  const hosts = (
    await db
      .prepare('SELECT hostname, project, grp, alert, http_status, checked_at FROM feed_hosts WHERE alert IS NOT NULL AND alert <> \'\' ORDER BY hostname')
      .all<{ hostname: string; project: string | null; grp: string | null; alert: string; http_status: number | null; checked_at: string | null }>()
  ).results.map(({ grp, ...rest }) => ({ ...rest, group: grp }));

  const repos = (
    await db
      .prepare(
        `SELECT project, repo, branch, ahead, behind, dirty, untracked, fetch_ok, last_commit_at FROM feed_repos
         WHERE dirty = 1 OR COALESCE(ahead, 0) > 0 OR COALESCE(behind, 0) > 0 OR fetch_ok = 0
         ORDER BY project`,
      )
      .all<{ project: string; repo: string | null; branch: string | null; ahead: number | null; behind: number | null; dirty: number | null; untracked: number | null; fetch_ok: number | null; last_commit_at: string | null }>()
  ).results.map((r) => ({ ...r, dirty: r.dirty === 1, fetch_ok: r.fetch_ok !== 0 }));

  const count = async (table: string) =>
    (await db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>())?.n ?? 0;

  const checkRows = (
    await db
      .prepare(
        `SELECT r.project, r.repo, r.last_commit_sha, r.pushed_sha, r.check_source, r.check_passed, r.check_exit, r.check_ran_at, r.check_duration_s, r.check_commit, r.check_dirty, r.check_command, r.check_figures,
                p.key AS registered, p.check_cmd
         FROM feed_repos r LEFT JOIN feed_projects p ON p.key = r.project
         ORDER BY r.project`,
      )
      .all<{
        project: string;
        repo: string | null;
        last_commit_sha: string | null;
        pushed_sha: string | null;
        check_source: string | null;
        check_passed: number | null;
        check_exit: number | null;
        check_ran_at: string | null;
        check_duration_s: number | null;
        check_commit: string | null;
        check_dirty: number | null;
        check_command: string | null;
        check_figures: string | null;
        registered: string | null;
        check_cmd: string | null;
      }>()
  ).results;
  const checks: RepoCheck[] = checkRows.map((r) => {
    // A project the registry doesn't know, or one whose registry check is
    // null, shows no check, even if an old state.json is still in the repo.
    if (!r.registered || !r.check_cmd) {
      return { project: r.project, repo: r.repo, state: 'none', ranAt: null, durationS: null, current: false, ci: false, timedOut: false, figures: null };
    }
    const ran = r.check_passed !== null && r.check_ran_at !== null;
    let figs: RepoCheck['figures'] = null;
    try {
      figs = r.check_figures ? (JSON.parse(r.check_figures) as RepoCheck['figures']) : null;
    } catch {
      figs = null;
    }
    const head = r.pushed_sha ?? r.last_commit_sha;
    // Current: run on the head, on a clean tree, with the check the registry
    // names now (a changed command makes an old pass stale).
    const sameCommand = !r.check_command || r.check_command.trim() === r.check_cmd.trim();
    return {
      project: r.project,
      repo: r.repo,
      state: ran ? (r.check_passed === 1 ? 'passed' : 'failed') : 'never',
      ranAt: ran ? r.check_ran_at : null,
      durationS: ran ? r.check_duration_s : null,
      current: ran && !!r.check_commit && !!head && r.check_commit === head && r.check_dirty !== 1 && sameCommand,
      ci: ran && r.check_source === 'ci',
      timedOut: ran && r.check_passed !== 1 && r.check_exit === 124,
      figures: ran ? figs : null,
    };
  });

  const dependabot = (
    await db
      .prepare("SELECT project, repo, dependabot FROM feed_repos WHERE dependabot IS NOT NULL AND dependabot <> '[]' ORDER BY project")
      .all<{ project: string; repo: string | null; dependabot: string }>()
  ).results.flatMap((r) => {
    try {
      return [{ project: r.project, repo: r.repo, prs: JSON.parse(r.dependabot) as DependabotPr[] }];
    } catch {
      return [];
    }
  });

  return {
    feeds,
    hosts,
    repos,
    checks,
    dependabot,
    counts: { hosts: await count('feed_hosts'), repos: await count('feed_repos'), projects: await count('feed_projects') },
  };
}

/** The registry key a game's page is filed under: a slug, as the registry writes it. */
const GAME_KEY = /^[a-z0-9][a-z0-9-]{0,62}$/;

/**
 * One game's page: upsert it (or remove it) by key, newer per game wins.
 * The page is kept whole as JSON; the reader (worker/games.ts) draws only what
 * it knows, so the format can grow on the rig's side first.
 */
async function ingestGame(db: D1Database, items: unknown[], generatedAt: string, now: Date): Promise<Response> {
  if (items.length !== 1) return answer({ error: 'One game a POST' }, 400);
  const item = items[0];
  if (!item || typeof item !== 'object' || Array.isArray(item)) return answer({ error: 'The page must be an object' }, 400);
  const page = item as Row;
  const key = page.key;
  if (typeof key !== 'string' || !GAME_KEY.test(key)) return answer({ error: 'The page needs a key' }, 400);
  const remove = page.remove === true;
  if (!remove && (page.schema !== 1 || typeof page.premise !== 'string' || !Array.isArray(page.milestones))) {
    return answer({ error: 'Not a page: schema 1, premise and milestones are needed' }, 400);
  }

  const stored = await db.prepare('SELECT generated_at FROM feed_games WHERE key = ?1').bind(key).first<{ generated_at: string }>();
  if (stored?.generated_at === generatedAt) return answer({ duplicate: true }, 200);
  if (stored && Date.parse(stored.generated_at) > Date.parse(generatedAt)) {
    return answer({ error: 'Older than the stored page', stored: stored.generated_at }, 409);
  }

  const received = now.toISOString();
  const statements: D1Statement[] = [
    // A removed game keeps its row with an empty body: its generated_at still
    // answers a repeat as a duplicate and refuses an older page, so a late
    // retry cannot bring it back. The reads leave empty bodies out.
    db
      .prepare(
        `INSERT INTO feed_games (key, generated_at, received_at, body) VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT (key) DO UPDATE SET generated_at = excluded.generated_at, received_at = excluded.received_at, body = excluded.body`,
      )
      .bind(key, generatedAt, received, remove ? '' : JSON.stringify(page)),
    // Two games sent in the same second share a generated_at: the run is the feed's age, so one row will do.
    db
      .prepare('INSERT OR REPLACE INTO feed_runs (feed, generated_at, received_at, host, items) VALUES (?1, ?2, ?3, ?4, ?5)')
      .bind('games', generatedAt, received, 'rig', remove ? 0 : 1),
    db
      .prepare(
        `DELETE FROM feed_runs WHERE feed = 'games' AND generated_at NOT IN
           (SELECT generated_at FROM feed_runs WHERE feed = 'games' ORDER BY generated_at DESC LIMIT ${KEEP_RUNS})`,
      ),
  ];
  await db.batch(statements);
  return answer(remove ? { removed: key, generated_at: generatedAt } : { stored: 1, key, generated_at: generatedAt }, 200);
}

export interface BriefingRead {
  /** The morning it is for, and when the check-in built it. */
  date: string | null;
  generatedAt: string | null;
  /** Past 36 hours since it was built. */
  stale: boolean;
  /** The briefing as checkin-build wrote it, or null when none has come. */
  briefing: Record<string, unknown> | null;
}

/** The latest Morning Briefing, as /work/api/briefing serves it. */
export async function readBriefing(db: D1Database, now: Date = new Date()): Promise<BriefingRead> {
  const row = await db.prepare('SELECT date, body FROM feed_briefing ORDER BY date DESC LIMIT 1').first<{ date: string; body: string }>();
  const run = await db
    .prepare("SELECT generated_at FROM feed_runs WHERE feed = 'briefing' ORDER BY generated_at DESC LIMIT 1")
    .first<{ generated_at: string }>();
  let briefing: Record<string, unknown> | null = null;
  try {
    briefing = row ? (JSON.parse(row.body) as Record<string, unknown>) : null;
  } catch {
    briefing = null;
  }
  return {
    date: row?.date ?? null,
    generatedAt: run?.generated_at ?? null,
    stale: !run || now.getTime() - Date.parse(run.generated_at) > STALE_HOURS * 3_600_000,
    briefing,
  };
}

export interface Command {
  kind: AgentKind;
  name: string;
  does: string;
  use: string | null;
  who: (typeof WHO)[number] | null;
  examples: CommandExample[];
  launcher: string | null;
  resolvesTo: string | null;
  version: string | null;
  runsOn: string | null;
  project: string | null;
  twin: string | null;
}

export interface CommandsRead {
  /** When the rig built the list, or null when none has come. */
  generatedAt: string | null;
  /** Past 36 hours since it was built. */
  stale: boolean;
  commands: Command[];
}

/** The Commands page's list, as /work/api/commands serves it: by kind, then name. */
export async function readAgents(db: D1Database, now: Date = new Date()): Promise<CommandsRead> {
  const run = await db
    .prepare("SELECT generated_at FROM feed_runs WHERE feed = 'agents' ORDER BY generated_at DESC LIMIT 1")
    .first<{ generated_at: string }>();
  const rows = (
    await db
      .prepare(
        `SELECT kind, name, does, use_when, who, examples, launcher, resolves_to, version, runs_on, project, twin FROM feed_agents
         ORDER BY CASE kind WHEN 'tool' THEN 0 WHEN 'agent' THEN 1 ELSE 2 END, name COLLATE NOCASE`,
      )
      .all<{
        kind: AgentKind;
        name: string;
        does: string;
        use_when: string | null;
        who: Command['who'];
        examples: string | null;
        launcher: string | null;
        resolves_to: string | null;
        version: string | null;
        runs_on: string | null;
        project: string | null;
        twin: string | null;
      }>()
  ).results;
  const commands = rows.map((r) => {
    let ex: CommandExample[] = [];
    try {
      ex = r.examples ? (JSON.parse(r.examples) as CommandExample[]) : [];
    } catch {
      ex = [];
    }
    return {
      kind: r.kind,
      name: r.name,
      does: r.does,
      use: r.use_when,
      who: r.who,
      examples: ex,
      launcher: r.launcher,
      resolvesTo: r.resolves_to,
      version: r.version,
      runsOn: r.runs_on,
      project: r.project,
      twin: r.twin,
    };
  });
  return {
    generatedAt: run?.generated_at ?? null,
    stale: !run || now.getTime() - Date.parse(run.generated_at) > STALE_HOURS * 3_600_000,
    commands,
  };
}

/** The public site's Reading list, as GET /api/reading serves it. */
export async function readReadingNow(db: D1Database): Promise<{ books: Array<{ title: string; author: string | null }>; generatedAt: string | null }> {
  const rows = await db
    .prepare('SELECT title, author FROM feed_reading_now ORDER BY position, title')
    .all<{ title: string; author: string | null }>();
  const run = await db
    .prepare("SELECT generated_at FROM feed_runs WHERE feed = 'reading_now' ORDER BY generated_at DESC LIMIT 1")
    .first<{ generated_at: string }>();
  return { books: rows.results.map((r) => ({ title: r.title, author: r.author })), generatedAt: run?.generated_at ?? null };
}
