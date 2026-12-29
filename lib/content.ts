import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import readingTime from 'reading-time';
import type { Track, Status, EntrySummary } from './format';
export type { Status };

// Filesystem-backed content collections. Every entry is an .mdx file under
// content/<collection>/, with YAML frontmatter. Read at build time only —
// these functions run in server components during prerender and never reach
// the browser.

export interface Frontmatter {
  title: string;
  summary: string;
  date: string;

  // Writing only.
  track?: Track;
  /**
   * What kind of post it is, beyond which track it sits in.
   *
   * `track` answers the subject — Gaming, Orthodoxy, Code — and a post has
   * exactly one. These answer the form, and a post can have several: a
   * BioShock piece is a Walkthrough and an Achievement guide at once, and
   * neither of those is a subject.
   */
  tags?: string[];
  /** Slug of a project this post belongs to, e.g. a devlog entry. */
  project?: string;

  // Projects only.
  status?: Status;
  /** What the thing is, in a couple of words: "Game", "Store", "World". */
  kind?: string;
  /** Outbound links. `link` is the primary one; `repo` is source. */
  link?: string;
  repo?: string;
  stack?: string[];
  /** Ordering on the projects index — higher floats to the top. */
  weight?: number;
  /** Per-project hover colour, and its second stop. Any CSS colour. */
  accent?: string;
  accent2?: string;
  /**
   * Cover art, as a path under public/ — screenshot, key art, a map. Absent
   * is a supported state: the card simply has no picture rather than a broken
   * one or a placeholder standing in for work that does not exist yet.
   */
  cover?: string;
  /** What the cover shows, for anyone who cannot see it. */
  coverAlt?: string;
  /**
   * The image leading the project's own page, as a path under public/.
   *
   * Distinct from `cover`, which is the card in the grid and the face in the
   * homepage deck. A card wants something that reads at thumbnail size; the
   * top of a page wants something wide. They were one field until the page
   * grew a hero, and sharing one would have meant choosing which of the two
   * jobs to do badly.
   */
  hero?: string;
  /** What the hero shows, for anyone who cannot see it. */
  heroAlt?: string;
  /**
   * Where this card goes, when the project already lives on another page.
   * Fabled Threads is the Store, so it has no second home under /projects/.
   */
  href?: string;
  /**
   * Individual pieces making up a project — the Odin exercises, and anything
   * else that is a collection rather than a single thing.
   */
  pieces?: {
    title: string;
    summary: string;
    /** Live demo. */
    demo?: string;
    /** Source, if it differs from the project's own repo. */
    source?: string;
    tags?: string[];
  }[];

  /**
   * Built for someone else — a client's shop or app. Listed under "For
   * others" on /projects/, after his own work, and never counted as what he
   * is building: the homepage, the About tally and the pager skip it.
   */
  client?: boolean;

  /** Hidden from listings and marked noindex; still visible in `next dev`. */
  draft?: boolean;
}

export interface Entry {
  slug: string;
  body: string;
  readingMinutes: number;
  frontmatter: Frontmatter;
}

const CONTENT_ROOT = path.join(process.cwd(), 'content');

function readCollection(collection: string): Entry[] {
  const dir = path.join(CONTENT_ROOT, collection);
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => {
      const raw = fs.readFileSync(path.join(dir, file), 'utf8');
      const { data, content } = matter(raw);
      return {
        slug: file.replace(/\.mdx$/, ''),
        body: content,
        readingMinutes: Math.max(1, Math.round(readingTime(content).minutes)),
        // The date as 'YYYY-MM-DD' here, once: YAML hands an unquoted date
        // over as a Date, which reached the page as article:published_time
        // "[object Object]" and as a <time datetime> no parser reads (the
        // audit's tenth finding, 11 Nov). See dayOf below.
        frontmatter: { ...data, date: dayOf(data.date) ?? data.date } as Frontmatter,
      };
    });
}

// A draft file in the repo is withheld from the deployed site. Posts are
// drafted in Work's database instead, so only a project should ever be one.
const showDrafts = process.env.NODE_ENV === 'development';

/**
 * Today, as the BUILD sees it.
 *
 * Which is the whole subtlety of scheduling on a static site: there is no
 * "now" at read time, only the moment the export ran. A post dated tomorrow is
 * therefore withheld by today's build and included by any build that happens
 * tomorrow or later — see the Worker's scheduled handler, which exists to make
 * sure such a build actually happens.
 *
 * Africa/Johannesburg, fixed, for the same reason the habit ticks are: a date
 * compared against a different zone's idea of today publishes a post a few
 * hours early or late with nothing explaining why.
 */
function buildDay(): string {
  return new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * A frontmatter date as 'YYYY-MM-DD', whatever YAML turned it into.
 *
 * THIS IS THE WHOLE REASON SCHEDULING DID NOT WORK FIRST TIME. An unquoted
 * `date: 2027-01-15` is parsed by js-yaml, through gray-matter, into a
 * JavaScript Date — not a string. A `typeof date === 'string'` guard
 * therefore matched nothing, the comparison never ran, and a post dated next
 * year published immediately. Found by dating a real post into 2027 and
 * watching it appear in the feed anyway.
 *
 * The rest of this file gets away with it because `Date.parse()` coerces
 * either one. A text comparison does not.
 */
function dayOf(value: unknown): string | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  return null;
}

function publishable(entries: Entry[]): Entry[] {
  const today = buildDay();
  return entries.filter((e) => {
    if (!showDrafts && e.frontmatter.draft) return false;
    // A date in the future is a scheduled post. A missing or unreadable date
    // is not treated as scheduled — it publishes, which is how every entry
    // behaved before scheduling existed.
    const day = dayOf(e.frontmatter.date);
    if (!showDrafts && day && day > today) return false;
    return true;
  });
}

/**
 * Whether an entry is dated in the future, and so not published yet.
 *
 * Exported because the page still has to be GENERATED — static export refuses
 * a dynamic route that produces zero pages, so a withheld post keeps its URL
 * exactly as a draft does. Which means it also needs marking noindex, or a
 * crawler that guesses the URL can index a post before its date. Linked from
 * nowhere is not the same as not published.
 */
export function isScheduled(frontmatter: { date?: unknown }): boolean {
  const day = dayOf(frontmatter.date);
  return day !== null && day > buildDay();
}

/**
 * The next date on which something currently withheld would go live.
 *
 * Read by the Worker's daily check, so a scheduled post triggers exactly one
 * rebuild on the day it is due rather than a commit a day forever.
 */
export function nextScheduled(): string | null {
  const today = buildDay();
  const dates = readCollection('writing')
    .filter((e) => !e.frontmatter.draft)
    .map((e) => dayOf(e.frontmatter.date))
    .filter((date): date is string => date !== null && date > today)
    .sort();
  return dates[0] ?? null;
}

function byNewest(a: Entry, b: Entry): number {
  return Date.parse(b.frontmatter.date) - Date.parse(a.frontmatter.date);
}

/** Projects sort by explicit weight first, then by date. */
function byWeightThenNewest(a: Entry, b: Entry): number {
  const wa = a.frontmatter.weight ?? 0;
  const wb = b.frontmatter.weight ?? 0;
  if (wa !== wb) return wb - wa;
  return byNewest(a, b);
}

export function getProjects(): Entry[] {
  return publishable(readCollection('projects')).sort(byWeightThenNewest);
}

/** Work done for a client rather than his own — see `client` above. */
export function isClient(entry: Entry): boolean {
  return entry.frontmatter.client === true;
}

/** His own projects: what the homepage and About mean by "projects". */
export function getOwnProjects(): Entry[] {
  return getProjects().filter((e) => !isClient(e));
}

/** Client work, in the same weight order. */
export function getClientProjects(): Entry[] {
  return getProjects().filter(isClient);
}

export function getWriting(track?: Track): Entry[] {
  const all = publishable(readCollection('writing')).sort(byNewest);
  return track ? all.filter((e) => e.frontmatter.track === track) : all;
}

/** Posts attached to a project — devlog entries, write-ups, postmortems. */
export function getWritingForProject(slug: string): Entry[] {
  return getWriting().filter((e) => e.frontmatter.project === slug);
}

export function getCollection(collection: string): Entry[] {
  return publishable(readCollection(collection)).sort(byNewest);
}

/** Strip the MDX body so a list can be handed to a client component. */
export function toSummary(entry: Entry): EntrySummary {
  return {
    slug: entry.slug,
    title: entry.frontmatter.title,
    summary: entry.frontmatter.summary,
    date: entry.frontmatter.date,
    readingMinutes: entry.readingMinutes,
    track: entry.frontmatter.track,
    tags: entry.frontmatter.tags,
    project: entry.frontmatter.project,
    draft: entry.frontmatter.draft,
    cover: entry.frontmatter.cover,
    coverAlt: entry.frontmatter.coverAlt,
  };
}

// ---------------------------------------------------------------------------
// Route generation
//
// A draft post gets no page and is not in the repo at all: it is private, in
// D1 (his yes, 29 Dec 2026; worker/drafts.ts). A draft PROJECT still gets one,
// marked noindex by the route's generateMetadata.
// ---------------------------------------------------------------------------

export function getAllEntries(collection: string): Entry[] {
  return readCollection(collection).sort(byNewest);
}

export function getAnyEntry(
  collection: string,
  slug: string,
): Entry | undefined {
  return getAllEntries(collection).find((e) => e.slug === slug);
}

export function getAllSlugs(collection: string): { slug: string }[] {
  return hasOwnPage(getAllEntries(collection)).map((e) => ({ slug: e.slug }));
}

/**
 * The posts that get a page. A draft file that finds its way into
 * content/writing gets none; a scheduled post still does, marked noindex.
 */
export function getPostSlugs(): { slug: string }[] {
  return hasOwnPage(getAllEntries('writing'))
    .filter((e) => showDrafts || !e.frontmatter.draft)
    .map((e) => ({ slug: e.slug }));
}

/**
 * Entries that actually get a page generated for them.
 *
 * An entry whose card points elsewhere has no page of its own — Fabled Threads
 * sets `href: /store/` because the catalogue and the checkout already live
 * there, so generating a second, unlinked copy under /projects/ would be a page
 * nothing points to.
 *
 * This is exported because generateStaticParams was not the only place that
 * needed to know. The sitemap listed /projects/fabled-threads/ and the pager on
 * the neighbouring project linked to it, both from the unfiltered list, so the
 * site advertised and linked a URL that had deliberately never been built. One
 * function now, used by all three.
 */
export function hasOwnPage(entries: Entry[]): Entry[] {
  return entries.filter((e) => !e.frontmatter.href);
}

/** Projects with a page of their own, in the order the index shows them. */
export function getProjectPages(): Entry[] {
  return hasOwnPage(getProjects());
}

/**
 * A project reduced to what a card renders. The card is interactive, so it is
 * a client component — passing whole entries would serialise every MDX body
 * into the payload for text no card ever shows.
 */
export interface ProjectSummary {
  slug: string;
  title: string;
  summary: string;
  status: Status;
  kind?: string;
  stack?: string[];
  accent?: string;
  accent2?: string;
  cover?: string;
  coverAlt?: string;
  href?: string;
}

export function toProjectSummary(entry: Entry): ProjectSummary {
  return {
    slug: entry.slug,
    title: entry.frontmatter.title,
    summary: entry.frontmatter.summary,
    status: entry.frontmatter.status ?? 'building',
    kind: entry.frontmatter.kind,
    stack: entry.frontmatter.stack,
    accent: entry.frontmatter.accent,
    accent2: entry.frontmatter.accent2,
    cover: entry.frontmatter.cover,
    coverAlt: entry.frontmatter.coverAlt,
    href: entry.frontmatter.href,
  };
}
