'use client';

import { isDraft } from '@/lib/collections';
import { fieldsFor, warningsFor } from '@/lib/editor-fields';
import { readScalar, splitFile } from '@/lib/frontmatter';
import { isOklch } from '@/lib/oklch';
import { orderWaiting, type OrderState } from '@/lib/order-waiting';
import type { ToolKey } from '@/lib/work-tools';
import { getJson } from './live';

// What Today's Waiting on you panel (today/Cockpit.tsx) and the menus' counts
// read: one loader per thing that can be waiting, each worked out exactly as
// the tool behind it works it out, so the band, the count and the page it
// opens never disagree.
//
// SHARED, AND HELD FOR A MINUTE. The menus are on every page and Today reads
// the same things, so each loader's promise is kept for 60 seconds: Today and
// the menus make one request between them, and moving between pages does not
// ask GitHub again for every count. A failed read is not kept.

const HOLD_MS = 60_000;
const held = new Map<string, { at: number; promise: Promise<unknown> }>();

function hold<T>(key: string, load: () => Promise<T | null>): () => Promise<T | null> {
  return () => {
    const kept = held.get(key);
    if (kept && Date.now() - kept.at < HOLD_MS) return kept.promise as Promise<T | null>;
    const promise = load().then((value) => {
      if (value === null) held.delete(key);
      return value;
    });
    held.set(key, { at: Date.now(), promise });
    return promise;
  };
}

/** Forget what is held, after a change made from Today (a habit ticked). */
export function release(key: string) {
  held.delete(key);
  for (const listener of listeners) listener();
}

const listeners = new Set<() => void>();

/** Be told when something held is released, to read again (the menus' counts). */
export function onRelease(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/* --- Admin ---------------------------------------------------------------- */

export interface WaitingOrder extends OrderState {
  ref: string;
  created_at: string;
  product: string;
  size: string;
  name: string;
}

/** The orders waiting on him: the gold rows on the Shop page. */
export const waitingOrders = hold('orders', async () => {
  const data = await getJson<{ configured: boolean; orders: WaitingOrder[] }>('/work/api/orders');
  if (!data?.configured) return null;
  return data.orders.filter(orderWaiting);
});

export interface Entry {
  path: string;
  title: string;
  /** How many things the editor would flag on it. */
  warnings: number;
  draft: boolean;
}

/** A collection's entries, read in one call (?texts=1). */
async function entries(collection: string, images?: string[]): Promise<Entry[] | null> {
  const list = await getJson<{ configured: boolean; files: { path: string; text: string }[] }>(
    `/work/api/content?collection=${collection}&texts=1`,
  );
  if (!list?.configured) return null;
  const fields = fieldsFor(collection);
  return (list.files ?? []).map((file) => {
    const lines = splitFile(file.text)?.frontmatter ?? [];
    const values = Object.fromEntries(fields.map((field) => [field.key, readScalar(lines, field.key) ?? '']));
    return {
      path: file.path,
      title: readScalar(lines, 'title') || file.path.split('/').pop() || file.path,
      warnings: images ? warningsFor(collection, values, { images, isOklch }).length : 0,
      draft: isDraft(file.text),
    };
  });
}

/**
 * Projects with something the editor would flag: the "N to fix" on a shut
 * card there. The same warningsFor(), fed the same image list; Projects
 * passes no `projects` list to its editor, so neither does this.
 */
export const projectsToFix = hold('projects', async () => {
  const art = await getJson<{ files?: { path: string }[] }>('/work/api/content?collection=project-art');
  if (!art) return null;
  const images = (art.files ?? []).map((file) => file.path.replace(/^public/, ''));
  const all = await entries('projects', images);
  return all ? all.filter((entry) => entry.warnings > 0) : null;
});

export const writingDrafts = hold('writing', async () => {
  const all = await entries('writing');
  return all ? all.filter((entry) => entry.draft) : null;
});

/* --- Games ---------------------------------------------------------------- */

/** One game with a page, as /work/api/games lists it (worker/games.ts). */
export interface GameEntry {
  key: string;
  name: string;
  state: string | null;
  group: string | null;
  repo: string | null;
  premise: string | null;
  poster: string | null;
  generatedAt: string;
}

/** Every game with a page: the menus list them, and Today's posters open them. */
export const gameList = hold('games', async () => (await getJson<{ games: GameEntry[] }>('/work/api/games'))?.games ?? null);

/* --- the menus' counts ---------------------------------------------------- */

/**
 * The number beside a tool in the sidebar and the phone menu: what is waiting
 * behind it, or null for nothing to show. Only tools with a "needs you" number
 * have one.
 */
export const COUNTS: Partial<Record<ToolKey, () => Promise<number | null>>> = {
  shop: async () => (await waitingOrders())?.length ?? null,
  projects: async () => (await projectsToFix())?.length ?? null,
  writing: async () => (await writingDrafts())?.length ?? null,
};
