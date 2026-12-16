import fs from 'node:fs';
import path from 'node:path';
import data from '@/data/wyggzantium-catalogue.json';

// The index page's rows (his picks, 16 Dec 2026, w3), read at build time from
// data/wyggzantium-catalogue.json, the same file the shelves are made from
// (scripts/wyggzantium-catalogue.py), so the index and the hall cannot
// disagree. The descriptions are most of that file, so they are left out of
// the rows and served beside them as descriptions.json, fetched only when a
// reader opens one or searches.

interface Raw {
  id: string;
  title: string;
  channel: string;
  channel_url: string;
  url: string;
  date?: string;
  duration?: string;
  description?: string;
  cat?: string;
  kind?: string;
  series?: string;
  also?: { channel: string; url: string }[];
}

interface RawBook {
  id: string;
  set: string;
  volume: number;
  title: string;
  contents?: string;
  editors?: string;
  pages?: number;
  link?: string;
  licence?: string;
}

export interface MediaRow {
  id: string;
  title: string;
  channel: string;
  channelUrl: string;
  url: string;
  date: string | null;
  duration: string | null;
  /** Audio: own, friends, dyerwave, podcast, fan. Video: lecture or debate. */
  kind: string;
  /** What the row is filed under: the channel (audio) or the series (video). */
  group: string;
  cover: boolean;
  described: boolean;
  also: { channel: string; url: string }[];
}

export interface BookRow {
  id: string;
  set: string;
  volume: number;
  title: string;
  contents: string | null;
  editors: string | null;
  pages: number | null;
  link: string | null;
  licence: string | null;
  /** Whether it has a text to read: ANF X is page scans only. */
  text: boolean;
}

const catalogue = data as unknown as { audio: Raw[]; video: Raw[]; books: RawBook[] };
const COVERS = path.join(process.cwd(), 'public', 'wyggzantium', 'covers');
const hasCover = (id: string) => fs.existsSync(path.join(COVERS, `${id}.jpg`));

function media(x: Raw, kind: string, group: string): MediaRow {
  return {
    id: x.id,
    title: x.title,
    channel: x.channel,
    channelUrl: x.channel_url,
    url: x.url,
    date: x.date ?? null,
    duration: x.duration ?? null,
    kind,
    group,
    cover: hasCover(x.id),
    described: !!x.description,
    also: x.also ?? [],
  };
}

export function audioRows(): MediaRow[] {
  return catalogue.audio.map((x) => media(x, x.cat ?? 'fan', x.cat === 'podcast' ? `The Lord of Spirits · ${x.channel}` : x.channel));
}

export function videoRows(): MediaRow[] {
  return catalogue.video.map((x) => media(x, x.kind ?? 'lecture', x.series ?? (x.kind === 'debate' ? 'Debates' : 'Lectures')));
}

// A book's row leaves out the catalogue's `source` (whose copy it was): the
// text is CCEL's, and his own holdings stay off the page (Orthobot).
export function bookRows(): BookRow[] {
  // The shelves' books carry the text, when there is one (data/library.json).
  const shelved = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'library.json'), 'utf8')) as { books: { id: string; text?: string }[] };
  const withText = new Set(shelved.books.filter((b) => b.text).map((b) => b.id));
  return catalogue.books.map((b) => ({
    id: b.id,
    set: b.set,
    volume: b.volume,
    title: b.title,
    contents: b.contents ?? null,
    editors: b.editors ?? null,
    pages: b.pages ?? null,
    link: b.link ?? null,
    licence: b.licence ?? null,
    text: withText.has(b.id),
  }));
}

/** Every description, by id, for descriptions.json. */
export function descriptions(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const x of [...catalogue.audio, ...catalogue.video]) if (x.description && !(x.id in out)) out[x.id] = x.description;
  return out;
}
