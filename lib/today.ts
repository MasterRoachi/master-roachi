import type { Board, Due, DueSource, Rig } from '@/app/work/today/parts';

// What Today says, worked out (app/work/today/Cockpit.tsx draws it): the lines
// a due source gives, which sources are silent, and what is wrong with the PC.
// Pure, so scripts/worker-test.mjs can hold it to its word. The morning
// reminder (worker/due.ts) shares the parts about lateness and the PC.

export type Group = 'family' | 'work' | 'projects';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** The rig's reports come nightly: past this, one was missed (worker/feeds.ts, STALE_HOURS). */
export const REPORT_HOURS = 36;
/** The poll of GitHub runs every ten minutes: past this, three were missed. */
export const BOARD_MINUTES = 30;
/** The check-in runs Monday to Saturday, so a briefing may be two days old. */
export const BRIEFING_DAYS = 3;

/** Whole days from a due date to today; negative when it is still ahead. */
export function daysLate(due: string, today: string): number {
  return Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${due}T00:00:00Z`)) / DAY);
}

/** "today", "yesterday", "3 days late", or the date ahead. */
export function dueWhen(due: string | null, today: string): string {
  if (!due) return '';
  const days = daysLate(due, today);
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days > 1) return `${days} days late`;
  return new Date(`${due}T00:00:00Z`).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/* --- lines from one source ------------------------------------------------- */

/** "16 follow-ups" from "A follow-up"; "3 invoices to send" from "An invoice to send". */
export function countedTitle(title: string, n: number): string {
  const m = /^An?\s+(.+)$/.exec(title);
  if (!m) return `${title} (${n})`;
  // The thing counted is what stands before "to send", "for Ohana" and the like.
  const at = m[1].search(/ (?:to|for|of|from|in|on|with|is) /);
  const thing = at < 0 ? m[1] : m[1].slice(0, at);
  const rest = at < 0 ? '' : m[1].slice(at);
  const many = /[^aeiou]y$/.test(thing) ? `${thing.slice(0, -1)}ies` : /(?:s|x|z|ch|sh)$/.test(thing) ? `${thing}es` : `${thing}s`;
  return `${n} ${many}${rest.replace(/^ is /, ' are ')}`;
}

/** Where several of one source's items are handled together, when they don't share a link. */
function placeFor(source: string, kind: string): string {
  if (source !== 'clients') return 'https://ohana.masterroachi.com/';
  return `/work/clients/#${kind === 'follow_up' ? 'pipeline' : kind === 'billing' ? 'money' : 'accounts'}`;
}

export interface DueLine {
  key: string;
  title: string;
  right: string;
  late: boolean;
  href: string;
  /** Lower is more pressing: 0 late, 1 today, 4 ahead or undated. */
  rank: number;
  /** The date it is ordered by: the oldest of those it stands for. */
  order: string;
}

/** A source's items as Today's lines: those with the same title become one, counted. */
export function dueLines(source: DueSource, today: string): DueLine[] {
  const byTitle = new Map<string, DueSource['items']>();
  for (const i of source.items) byTitle.set(i.title, [...(byTitle.get(i.title) ?? []), i]);
  return [...byTitle.values()].map((items, n) => {
    const oldest = items.reduce((a, b) => ((b.due ?? '9999') < (a.due ?? '9999') ? b : a));
    const days = oldest.due ? daysLate(oldest.due, today) : null;
    const late = days !== null && days > 0;
    const when = dueWhen(oldest.due, today);
    const many = items.length > 1;
    return {
      key: `${source.key}:${n}`,
      title: many ? countedTitle(oldest.title, items.length) : oldest.title,
      right: many && late ? `the oldest ${days === 1 ? '1 day late' : when}` : when,
      late,
      href: items.every((i) => i.url === oldest.url) ? oldest.url : placeFor(source.key, oldest.kind),
      rank: late ? 0 : days === 0 ? 1 : 4,
      order: oldest.due ?? '9999',
    };
  });
}

/* --- who didn't answer ------------------------------------------------------- */

/** Which of the three a due source belongs to (worker/due.ts). */
export const SOURCE_GROUP: Record<string, Group> = { ohana: 'family', clients: 'work' };
const GROUP_WORD: Record<Group, string> = { family: 'Family', work: 'Work', projects: 'Projects' };

/** "14:20", or "29 Dec, 14:20" when it was another day, in Johannesburg. */
function clock(iso: string, now: number): string {
  const zone = { timeZone: 'Africa/Johannesburg' } as const;
  const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { ...zone, day: 'numeric', month: 'short' });
  const at = Date.parse(iso);
  const time = new Date(at).toLocaleTimeString('en-GB', { ...zone, hour: '2-digit', minute: '2-digit' });
  return day(at) === day(now) ? time : `${day(at)}, ${time}`;
}

/**
 * A silent source is said, never shown as nothing due (his word, 24 Dec 2026):
 * one line for each, and which lists may not say that nothing needs him.
 */
export function silence(
  read: { board: Board | null; boardFailed: boolean; due: Due | null; dueFailed: boolean },
  now: number,
): { lines: string[]; silent: Record<Group, boolean> } {
  const lines: string[] = [];
  const silent: Record<Group, boolean> = { family: false, work: false, projects: false };
  const everywhere = () => {
    silent.family = silent.work = silent.projects = true;
  };

  if (!read.board && read.boardFailed) {
    lines.push('The questions didn’t load, so all three lists may be missing things.');
    everywhere();
  } else if (read.board) {
    const good = read.board.goodAt;
    if (!good) lines.push('The questions haven’t been read from GitHub yet.');
    else if (now - Date.parse(good) > BOARD_MINUTES * 60_000) lines.push(`Questions as of ${clock(good, now)}`);
    if (!good || now - Date.parse(good) > BOARD_MINUTES * 60_000) everywhere();
  }

  const missing = (name: string, group: Group) => {
    lines.push(`${name} didn’t answer, so ${GROUP_WORD[group]} may be missing things.`);
    silent[group] = true;
  };
  if (read.dueFailed) {
    lines.push('Ohana, the CRM and the family tree couldn’t be asked, so Family and Work may be missing things.');
    silent.family = silent.work = true;
  } else {
    for (const s of read.due?.sources ?? []) if (!s.ok) missing(s.name, SOURCE_GROUP[s.key] ?? 'work');
    if (read.due?.familyOk === false) missing('The family tree', 'family');
  }
  return { lines, silent };
}

/* --- the PC ------------------------------------------------------------------- */

/** "40 hours" or "2 days", since a time. */
export function sinceWords(iso: string, now: number): string {
  const hours = Math.floor((now - Date.parse(iso)) / HOUR);
  return hours < 48 ? `${hours} hours` : `${Math.floor(hours / 24)} days`;
}

/** "The PC last reported 2 days ago", or null while its newest report is recent (or none ever came). */
export function pcSilent(newest: string | null, now: number): string | null {
  return newest && now - Date.parse(newest) > REPORT_HOURS * HOUR ? `The PC last reported ${sinceWords(newest, now)} ago` : null;
}

const FEED_WORDS: Record<string, string> = {
  hosts: 'check of the web addresses',
  repos: 'report on the projects',
  projects: 'list of projects',
  games: 'game pages',
  game_docs: 'game documents',
  agents: 'list of commands',
  reading_now: 'reading list',
};

/**
 * What is wrong with the PC, in words, or nothing: addresses not as they
 * should be, failed checks, failed fetches and old reports. A check that ran
 * out of time is slow, not failed. Work not yet committed or sent is the
 * helpers' day going on, so only the PC page shows it.
 */
export function pcTrouble(rig: Rig | null, now: number): string[] {
  if (!rig) return [];
  // The ideas are sent once, and the briefing has a line of its own.
  const feeds = rig.feeds.filter((f) => f.generatedAt && f.feed !== 'ideas' && f.feed !== 'briefing') as Array<{ feed: string; generatedAt: string }>;
  if (!feeds.length) return [];
  const out: string[] = [];
  const quiet = pcSilent(feeds.map((f) => f.generatedAt).reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a)), now);
  if (quiet) out.push(quiet);
  else {
    for (const f of feeds) {
      if (now - Date.parse(f.generatedAt) > REPORT_HOURS * HOUR) out.push(`The last ${FEED_WORDS[f.feed] ?? f.feed} came ${sinceWords(f.generatedAt, now)} ago`);
    }
  }
  if (rig.hosts.length) out.push(rig.hosts.length === 1 ? `${rig.hosts[0].hostname} isn’t as it should be` : `${rig.hosts.length} web addresses aren’t as they should be`);
  const failed = (rig.checks ?? []).filter((c) => c.state === 'failed' && !c.timedOut).length;
  if (failed) out.push(failed === 1 ? '1 check failed' : `${failed} checks failed`);
  const unfetched = rig.repos.filter((r) => !r.fetch_ok).length;
  if (unfetched) out.push(`${unfetched === 1 ? '1 project' : `${unfetched} projects`} couldn’t be fetched from GitHub`);
  return out;
}

/** "No morning briefing since 21 December", once it is more than three days old. */
export function briefingOld(rig: Rig | null, now: number): string | null {
  const at = rig?.feeds.find((f) => f.feed === 'briefing')?.generatedAt;
  if (!at || now - Date.parse(at) <= BRIEFING_DAYS * DAY) return null;
  return `No morning briefing since ${new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Johannesburg' })}`;
}
