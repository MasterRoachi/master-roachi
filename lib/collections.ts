// What the backend is allowed to edit.
//
// This is the allow-list, and it is the whole security boundary on writes.
// The endpoint commits to a repository that deploys itself, so anything not
// described here must be unreachable — most of all .github/workflows, where a
// write would turn a stolen Access session into arbitrary CI.
//
// Adding a collection is adding an entry. Nothing else in the Worker knows
// the names of any directories.

export interface Collection {
  /** URL key, and what the page asks for. */
  key: string;
  /** What it is called on screen. */
  label: string;
  /** Repo-relative directory, no trailing slash. */
  dir: string;
  /**
   * Every extension that may be read or written in it. An array and not one
   * string because a collection may hold more than one kind of file — the
   * sketchpad held .md and .png before it became one .svg, and a registry
   * that cannot say that is the wrong registry.
   *
   * The first is what a new file gets named with.
   */
  exts: readonly string[];
  /**
   * A single file rather than a directory of them.
   *
   * content/store/copy.json is one object keyed by Printful id, so there is
   * nothing to list — the collection is that file and only that file.
   */
  singleFile?: string;
  /** Starting text for something new. Absent for single-file collections. */
  template?: (today: string) => string;
  /**
   * Written as bytes rather than as text.
   *
   * The content API base64-encodes a UTF-8 string, which is right for MDX and
   * JSON and destroys a WebP. A binary collection is sent already-encoded by
   * the browser and is never read back as text, so nothing can mangle it by
   * round-tripping it through a string.
   */
  binary?: boolean;
}

export const COLLECTIONS: Collection[] = [
  {
    key: 'writing',
    label: 'Writing',
    dir: 'content/writing',
    exts: ['.mdx'],
    template: (today) => `---
title: ""
summary:
date: ${today}
track:
draft: true
---

`,
  },
  {
    key: 'projects',
    label: 'Projects',
    dir: 'content/projects',
    exts: ['.mdx'],
    // Matches what the existing project pages carry. weight orders the grid and
    // the accents drive each card's colour, so a project with neither looks
    // broken rather than plain — they are in the template for that reason.
    template: (today) => `---
title: ""
summary:
date: ${today}
status: building
kind: Game
weight: 50
accent: "oklch(82% 0.16 85)"
accent2: "oklch(70% 0.14 95)"
stack: []
cover:
---

`,
  },
  {
    key: 'store-copy',
    label: 'Product copy',
    dir: 'content/store',
    exts: ['.json'],
    // Since 2026-11-12 it also holds each product's shelf, artwork, artist and
    // artist's share, and the shelves and artworks themselves ($categories,
    // $pieces). Still this one file, so the allow-list did not widen.
    singleFile: 'content/store/copy.json',
  },
  {
    key: 'store-art',
    label: 'Product art',
    // public/ and not content/, because this is what the site serves rather
    // than what it reads — the store page loads /store/<id>-art.webp directly.
    //
    // A SEPARATE FILENAME from store-art.mjs's own output, which is the whole
    // point. That script rewrites public/store/<id>.webp from Printful's
    // mockup on every build, so an upload saved over it would survive exactly
    // until the next deploy and then vanish with nothing to explain why.
    // `-art` is never generated, so an upload is never overwritten, and the
    // store page prefers it where it exists.
    dir: 'public/store',
    exts: ['.webp'],
    binary: true,
  },
  {
    key: 'project-art',
    label: 'Project images',
    // Flat, like everything else in public/projects/ — the generated cards
    // already live here as <slug>.webp and <slug>-a.webp. Keeping uploads flat
    // means pathAllowed's one-level pattern covers them with no change to the
    // guard, which is not a corner worth loosening for tidier folders.
    //
    // covers.mjs owns exactly three names per project — <slug>.webp,
    // <slug>-a.webp and <slug>-b.webp — and regenerates them on every build.
    // An upload saved over one of those would survive until the next deploy
    // and then vanish, which is the mistake that was nearly made with the
    // product art, so GENERATED_COVER_NAMES below is what the editor refuses.
    // A hero is <slug>-hero.webp; anything else is <slug>-<name>.webp.
    dir: 'public/projects',
    exts: ['.webp'],
    binary: true,
  },
  {
    key: 'curriculum-detail',
    label: 'Lesson detail',
    // Written by the curriculums dashboard, not by a file editor.
    //
    // A lesson's `detail` lives in D1, which is what the page reads — but for
    // a DESIGNED curriculum the repo owns it: scripts/curriculums/
    // <name>-detail.json is the source of truth and apply.mjs lets the repo
    // win, so anything typed at the dashboard was overwritten by the next
    // rebuild. The fix is to write both, and this is what lets the Worker
    // write the second one through the same guard as everything else rather
    // than reaching around it.
    //
    // Transcribed curriculums — Greek, Japanese, Odin — have no detail file,
    // and need none: apply.mjs already preserves dashboard-written detail
    // wherever the script supplies none.
    dir: 'scripts/curriculums',
    exts: ['.json'],
  },
  {
    key: 'writing-art',
    label: 'Post images',
    // FLAT, where the covers already on disk are nested — /writing/bioshock/
    // cover.webp and /writing/diablo-2/cover.webp. Those stay where they are
    // and still render; new ones are <slug>-cover.webp beside them, because
    // the one-level path guard is the write boundary and loosening it to allow
    // a nested path is not a trade worth making for tidier folders.
    dir: 'public/writing',
    exts: ['.webp'],
    binary: true,
  },
  {
    key: 'store-data',
    label: 'Store catalogue',
    // Written by the Sync button, which fetches Printful from the Worker and
    // commits the result. Widening the allow-list to a generated file is worth
    // being deliberate about: the blast radius of a stolen Access session here
    // is a wrong product list for one deploy, recoverable by syncing again —
    // not arbitrary CI, which is why .github/ is and stays unreachable.
    dir: 'data',
    exts: ['.json'],
    singleFile: 'data/store.json',
  },
  {
    key: 'notes',
    label: 'Notes',
    // The Sketchpad's sketches. NOT IN THE REPO since 2026-11-11: the repo
    // is public, so a sketch saved here was published, and they now live in
    // D1 (worker/sketches.ts, migration 0022). This entry stays because the
    // API still names sketches by path (notes/<slug>.svg) and pathAllowed()
    // is the guard on those paths. Nothing is written to notes/ any more.
    dir: 'notes',
    // One file per sketch. It was .md plus a .png at first, which was two
    // tools sharing a page rather than a sketchpad — writing in one place,
    // drawing in another, saved as a document and a picture that only this app
    // knew were related. An SVG holds both at the positions they were put.
    exts: ['.svg'],
  },
];

/**
 * The three image names per project that scripts/covers.mjs regenerates.
 *
 * Exported so the editor can refuse an upload that would be overwritten by the
 * next build rather than letting it look like it worked. A generated card is
 * recreated from the project's accents on every deploy; a file sitting at one
 * of these paths is temporary and nothing says so.
 */
export function generatedCoverNames(slug: string): string[] {
  return [`${slug}.webp`, `${slug}-a.webp`, `${slug}-b.webp`];
}

/** What a new file in this collection is called. */
export function newPath(collection: Collection, slug: string): string {
  return `${collection.dir}/${slug}${collection.exts[0]}`;
}

export function collectionFor(key: unknown): Collection | null {
  if (typeof key !== 'string') return null;
  return COLLECTIONS.find((c) => c.key === key) ?? null;
}

/**
 * Whether a path is one this collection may touch.
 *
 * Built from the collection rather than hardcoded, and matched WHOLE: one
 * directory, one flat level, a restricted filename, one extension. No amount
 * of `../` or percent-encoding widens it, because nothing about the candidate
 * is interpreted — it either matches the shape exactly or it is refused.
 */
export function pathAllowed(collection: Collection, candidate: unknown): string | null {
  if (typeof candidate !== 'string') return null;

  if (collection.singleFile) {
    return candidate === collection.singleFile ? candidate : null;
  }

  const dir = collection.dir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exts = collection.exts.map((ext) => ext.replace('.', '\\.')).join('|');
  const pattern = new RegExp(`^${dir}/[a-z0-9-]+(${exts})$`);
  return pattern.test(candidate) ? candidate : null;
}

/**
 * The frontmatter line that decides whether a post is published. Quoted or
 * not: the editor's own setScalar() writes `draft: "true"`, and reading that
 * as published would commit a draft to the public repository.
 */
const DRAFT_LINE = /^draft:\s*["']?(true|false)["']?\s*$/m;

/** Whether the text in front of us is a draft. Absent means published. */
export function isDraft(text: string): boolean {
  return DRAFT_LINE.exec(text)?.[1] === 'true';
}

/**
 * Flip the draft flag in a file's own text.
 *
 * Rewriting the text rather than keeping the flag somewhere beside it, so the
 * editor stays honest: what is stored is what is shown, and he can see the
 * line change. A file with no draft line gets one, inserted inside the
 * frontmatter rather than appended — appending would put it in the body,
 * where it is prose rather than metadata.
 */
export function setDraft(text: string, draft: boolean): string {
  if (DRAFT_LINE.test(text)) {
    return text.replace(DRAFT_LINE, `draft: ${draft}`);
  }

  const fence = text.match(/^---\n([\s\S]*?)\n---/);
  if (!fence) return text;
  return text.replace(fence[0], `---\n${fence[1]}\ndraft: ${draft}\n---`);
}
