// "Due elsewhere" on work.'s Today page (his yes, 24 Dec 2026: Today is the
// one place he looks for anything he must do).
//
// Two other Workers are asked what is due, through service bindings with RPC,
// each on its own `Today` entrypoint (worker/today-rpc.ts, written on the
// CRM's side and copied here unchanged):
//
//   CLIENTS_DUE  the CRM (work-clients), Sigma-T4's
//   OHANA_DUE    Ohana, Homie's
//
// Read at request time and never stored: nothing of either list is written to
// D1, and nothing about it lands in this repository, which is public. Nothing
// is ticked off here either: each item links to its own app.
//
// A source that does not answer within the limit, throws, or answers in the
// wrong shape is SAID on the page ("The CRM didn't answer"), never shown as an
// empty list, because an empty list there would read as "nothing is due".
// (This is the one place Today breaks home/live.ts's quiet rule, by his word.)
//
// Each item is checked before it is passed on: its link must be https on that
// source's own host, its date a real YYYY-MM-DD or null, its words short. An
// item that fails is dropped and counted, so a bad row cannot put a link to
// somewhere else on his front page.

import type { D1Database } from './db';
import { daysLate, pcSilent } from '../lib/today';
import type { TodayResult, TodayRpc } from './today-rpc';

/** How long a source gets before Today says it didn't answer. */
export const DUE_TIMEOUT_MS = 3000;
/** The most items a source may put on the page. */
export const DUE_MAX = 20;

export interface DueItem {
  kind: string;
  title: string;
  due: string | null;
  url: string;
}

export interface DueSource {
  /** Which source: 'clients' or 'ohana'. */
  key: string;
  /** Its name on the page. */
  name: string;
  /** False when it was not bound, did not answer, or answered wrongly. */
  ok: boolean;
  /** Why not, in a few plain words, when ok is false. */
  error: string | null;
  items: DueItem[];
  /** How many it holds in all, for "and N more". */
  total: number;
  /**
   * The CRM's unpaid invoices, as counts and a link only (Sigma-T4's unpaid(),
   * 26 Dec 2026: what the CRM's own home showed, now that it is inside Work).
   * Absent when the source has no such method or its answer did not check.
   */
  unpaid?: { overdue: number; unpaid: number; url: string };
}

/**
 * Ohana's entrypoint adds one method to the shared contract: its web push, to
 * his phones only, returning how many it reached (0 = not delivered). Ohana
 * keeps quiet hours (21:30 to 06:00) and sends the same text at most once a day.
 */
export interface OhanaRpc extends TodayRpc {
  notify(text: string, url: string): Promise<number>;
}

/** One business the CRM's search found (outreach src/lib/today-rpc.ts, SearchHit). */
export interface ClientSearchHit {
  /** The business's own name, as entered in the CRM. */
  name: string;
  /** client: a client, current or former; lead: a prospect. */
  kind: 'client' | 'lead';
  /** The hash for the CRM's frame: "#/b/<id>/"; Work links /work/clients/<path>. */
  path: string;
}

/**
 * The CRM's entrypoint adds unpaid invoice counts (no names, no amounts), and
 * search for Work's search box (Sigma-T4's, 28 Dec 2026): the one call that
 * answers with names, because the name is what was typed. Own name, suburb or
 * phone digits; two characters at least; clients first; at most 10.
 */
export interface ClientsRpc extends TodayRpc {
  unpaid?(): Promise<{ overdue: number; unpaid: number; url: string }>;
  search?(q: string): Promise<ClientSearchHit[]>;
}

/**
 * The family tree's entrypoint (Homie's, engelbrecht `Today`, his ask of
 * 27 Dec 2026): how many relatives' answers wait to be looked at, and where.
 * A count and a link only, never a name.
 */
export interface FamilyRpc {
  familyAnswers(): Promise<{ waiting: number; url: string }>;
}

export interface DueEnv {
  CLIENTS_DUE?: ClientsRpc;
  OHANA_DUE?: OhanaRpc;
  FAMILY?: FamilyRpc;
}

const FAMILY_HOST = 'family.masterroachi.com';

/** What the family tree said: its answers waiting (null when none), and whether it answered at all. */
export interface FamilyRead {
  ok: boolean;
  answers: { waiting: number; url: string } | null;
}

/**
 * The family answers waiting. Not bound, a failed or slow call, or an answer
 * that doesn't check is not ok, which Today says. Never throws.
 */
export async function readFamily(rpc: FamilyRpc | undefined, ms: number = DUE_TIMEOUT_MS): Promise<FamilyRead> {
  const silent: FamilyRead = { ok: false, answers: null };
  if (!rpc) return silent;
  try {
    const got = await within(Promise.resolve().then(() => rpc.familyAnswers()), ms);
    const n = got?.waiting;
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n >= 100_000) return silent;
    if (n === 0) return { ok: true, answers: null };
    if (typeof got.url !== 'string') return silent;
    const link = new URL(got.url);
    if (link.protocol !== 'https:' || link.hostname !== FAMILY_HOST || link.username || link.password) return silent;
    return { ok: true, answers: { waiting: n, url: link.toString() } };
  } catch {
    return silent;
  }
}

const SOURCES: Array<{ key: string; name: string; binding: 'CLIENTS_DUE' | 'OHANA_DUE'; host: string; inside?: string }> = [
  { key: 'ohana', name: 'Ohana', binding: 'OHANA_DUE', host: 'ohana.masterroachi.com' },
  // Inside Work since 26 Dec 2026: its links may be to its own host, which
  // forwards, or to its folder on work.
  { key: 'clients', name: 'The CRM', binding: 'CLIENTS_DUE', host: 'clients.masterroachi.com', inside: '/work/clients/' },
];

/** Whether a link is a source's own: its host, or its folder on work. */
function ownLink(link: URL, host: string, inside?: string): boolean {
  if (link.hostname === host) return true;
  return !!inside && link.hostname === 'work.masterroachi.com' && link.pathname.startsWith(inside);
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** A real calendar day, not just the right shape. */
function isDay(s: string): boolean {
  if (!DAY.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** One item as the page may show it, or null when it is not fit to. */
export function cleanItem(raw: unknown, host: string, inside?: string): DueItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const { kind, title, due, url } = raw as Record<string, unknown>;
  if (typeof kind !== 'string' || typeof title !== 'string' || typeof url !== 'string') return null;
  if (due !== null && due !== undefined && (typeof due !== 'string' || !isDay(due))) return null;
  let link: URL;
  try {
    link = new URL(url);
  } catch {
    return null;
  }
  if (link.protocol !== 'https:' || !ownLink(link, host, inside) || link.username || link.password) return null;
  const k = kind.trim().slice(0, 40);
  const t = title.trim().slice(0, 140);
  if (!k || !t) return null;
  return { kind: k, title: t, due: typeof due === 'string' ? due : null, url: link.toString() };
}

/** Rejects after ms, so a source that hangs cannot hold the page. */
function within<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

/** One source, asked and checked. Never throws. */
export async function askSource(
  source: { key: string; name: string; host: string; inside?: string },
  rpc: TodayRpc | undefined,
  ms: number = DUE_TIMEOUT_MS,
): Promise<DueSource> {
  const base = { key: source.key, name: source.name };
  if (!rpc) return { ...base, ok: false, error: 'not connected yet', items: [], total: 0 };
  let result: TodayResult;
  try {
    result = await within(Promise.resolve().then(() => rpc.openTasks()), ms);
  } catch (error) {
    const late = error instanceof Error && error.message === 'timeout';
    return { ...base, ok: false, error: late ? 'didn’t answer in time' : 'didn’t answer', items: [], total: 0 };
  }
  if (!result || typeof result !== 'object' || !Array.isArray(result.tasks)) {
    return { ...base, ok: false, error: 'answered in a shape this page doesn’t read', items: [], total: 0 };
  }
  const items = result.tasks
    .slice(0, DUE_MAX)
    .map((t) => cleanItem(t, source.host, source.inside))
    .filter((i): i is DueItem => i !== null);
  const total = typeof result.total === 'number' && Number.isInteger(result.total) && result.total >= items.length ? result.total : items.length;
  const out: DueSource = { ...base, ok: true, error: null, items, total };
  const withUnpaid = rpc as ClientsRpc;
  if (typeof withUnpaid.unpaid === 'function') {
    try {
      const u = await within(Promise.resolve().then(() => withUnpaid.unpaid!()), ms);
      const count = (n: unknown) => (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 100_000 ? n : null);
      const overdue = count(u?.overdue);
      const unpaid = count(u?.unpaid);
      let link: URL | null = null;
      try {
        link = typeof u?.url === 'string' ? new URL(u.url) : null;
      } catch {
        link = null;
      }
      if (overdue !== null && unpaid !== null && link && link.protocol === 'https:' && ownLink(link, source.host, source.inside) && !link.username && !link.password) {
        out.unpaid = { overdue, unpaid, url: link.toString() };
      }
    } catch {
      // The counts are extra: without them the list still stands.
    }
  }
  return out;
}

/** Every source at once, in the page's order. */
export async function readDue(env: DueEnv, ms: number = DUE_TIMEOUT_MS): Promise<{ sources: DueSource[]; family: FamilyRead['answers']; familyOk: boolean }> {
  const [sources, family] = await Promise.all([Promise.all(SOURCES.map((s) => askSource(s, env[s.binding], ms))), readFamily(env.FAMILY, ms)]);
  return { sources, family: family.answers, familyOk: family.ok };
}

// --- the morning reminder ---------------------------------------------------
//
// One push a morning that covers all of it: "3 quick answers, 1 question that
// needs time, 2 things due and 16 older", linking to Today. What is due today
// or became late this week leads, so the number means something again; and it
// says when the PC has stopped reporting (30 Dec 2026). Counts only, never a title, because
// a lock screen is read over a shoulder. Sent through Ohana's web push (it has
// the phones), once a day by the cron below; a day already delivered is not
// sent again, and a day with nothing to say sends nothing.

/** The cron that sends it: 04:30 UTC is 06:30 in Johannesburg, after Ohana's quiet hours. */
export const MORNING_CRON = '30 4 * * *';
export const TODAY_URL = 'https://work.masterroachi.com/work/';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The day in Johannesburg (UTC+2, no daylight saving). */
export function sastDay(now: Date): string {
  return new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** How many days a thing counts as newly late in the reminder. */
export const NEWLY_LATE_DAYS = 7;

/**
 * What is due, in words, or null. The rest is "older" only when every one of
 * it is known to be: a source lists at most 20, and some are still ahead or
 * have no date, and then it is "more".
 */
function dueWords(due: DueSource[], today: string): string | null {
  let fresh = 0;
  let older = 0;
  let total = 0;
  for (const s of due) {
    if (!s.ok) continue;
    total += s.total;
    for (const i of s.items) {
      if (!i.due) continue;
      const days = daysLate(i.due, today);
      if (days > NEWLY_LATE_DAYS) older += 1;
      else if (days >= 0) fresh += 1;
    }
  }
  const rest = total - fresh;
  const allOlder = rest === older;
  if (fresh) return `${plural(fresh, 'thing due', 'things due')}${rest ? ` and ${rest} ${allOlder ? 'older' : 'more'}` : ''}`;
  if (rest) return allOlder ? plural(rest, 'older thing still due', 'older things still due') : plural(rest, 'thing on the due lists', 'things on the due lists');
  return null;
}

/** The line itself, or null when there is nothing to say. `pc` is the line about a silent PC, if it is. */
export function reminderText(quick: number, slow: number, due: DueSource[], today: string, pc: string | null = null): string | null {
  const parts: string[] = [];
  if (quick) parts.push(plural(quick, 'quick answer', 'quick answers'));
  if (slow) parts.push(plural(slow, 'question that needs time', 'questions that need time'));
  const things = dueWords(due, today);
  if (things) parts.push(things);
  const silent = due.filter((s) => !s.ok && s.error !== 'not connected yet').map((s) => `${s.name} didn’t answer`);
  if (pc) silent.push(pc);
  if (!parts.length && !silent.length) return null;
  return [parts.join(', '), ...silent].filter(Boolean).join(' · ').slice(0, 200);
}

/** Waiting on you, split by the needs-time label. */
export async function waitingCounts(db: D1Database): Promise<{ quick: number; slow: number }> {
  const rows = (await db.prepare("SELECT labels FROM work_items WHERE status = 'Waiting on you'").all<{ labels: string }>()).results;
  let slow = 0;
  for (const r of rows) {
    try {
      if ((JSON.parse(r.labels) as string[]).includes('needs-time')) slow += 1;
    } catch {
      /* unreadable labels count as quick */
    }
  }
  return { quick: rows.length - slow, slow };
}

/** The line about the PC when none of its nightly reports has come for 36 hours, else null. */
export async function pcLine(db: D1Database, now: Date): Promise<string | null> {
  try {
    const row = await db.prepare("SELECT MAX(generated_at) AS newest FROM feed_runs WHERE feed NOT IN ('ideas', 'briefing')").first<{ newest: string | null }>();
    return pcSilent(row?.newest ?? null, now.getTime());
  } catch {
    return null;
  }
}

/** The morning's run. Never throws; records what happened. */
export async function sendMorningReminder(db: D1Database, env: DueEnv, now: Date = new Date()): Promise<void> {
  const day = sastDay(now);
  const record = (text: string, reached: number | null, error: string | null) =>
    db
      .prepare(
        `INSERT INTO morning_reminders (day, sent_at, text, reached, error) VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT (day) DO UPDATE SET sent_at = ?2, text = ?3, reached = ?4, error = ?5`,
      )
      .bind(day, now.toISOString(), text, reached, error)
      .run()
      .catch(() => undefined);
  try {
    const done = await db.prepare('SELECT reached FROM morning_reminders WHERE day = ?1').bind(day).first<{ reached: number | null }>();
    if (done && (done.reached ?? 0) > 0) return;
    const [{ quick, slow }, { sources }, pc] = await Promise.all([waitingCounts(db), readDue(env), pcLine(db, now)]);
    const text = reminderText(quick, slow, sources, day, pc);
    if (!text) return void (await record('', null, 'nothing to say'));
    const ohana = env.OHANA_DUE;
    if (!ohana) return void (await record(text, null, 'Ohana is not connected'));
    let reached: number;
    try {
      reached = await within(Promise.resolve().then(() => ohana.notify(text, TODAY_URL)), DUE_TIMEOUT_MS * 2);
    } catch {
      return void (await record(text, null, 'Ohana didn’t answer'));
    }
    const n = typeof reached === 'number' && Number.isFinite(reached) ? Math.max(0, Math.floor(reached)) : 0;
    await record(text, n, n > 0 ? null : 'reached no phone (not reachable, notifications off, or already said today)');
  } catch {
    await record('', null, 'the reminder could not be put together');
  }
}

/** The latest reminder, for Today's line under the block. */
export async function lastReminder(db: D1Database): Promise<{ day: string; sent_at: string; text: string; reached: number | null; error: string | null } | null> {
  try {
    return await db.prepare('SELECT day, sent_at, text, reached, error FROM morning_reminders ORDER BY day DESC LIMIT 1').first();
  } catch {
    return null;
  }
}
