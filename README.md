# Master Roachi

Personal site for Master Roachi — software engineer, occasional writer. Built
with [Next.js](https://nextjs.org) (App Router) and React, statically exported,
served by a Cloudflare Worker.

Two halves, and the split is worth knowing before reading anything else:

- **The public site** is static. MDX on disk, read at build time, exported to
  `out/`. No CMS and no server runtime.
- **A private backend at `/work`**, behind Cloudflare Access. It keeps its
  state in D1 and edits this repository's content through the GitHub API, so
  an edit made in the browser becomes a commit, and the commit rebuilds the
  site. See `SPEC.md` for the constraints that are not obvious from the code.

`SPEC.md` is the current state in under 150 lines: what the site is, where it
stands, what's next and its gates. The decision log before 16 Dec 2026
(content, structure, visual direction, and why each choice was made) is word
for word in `archive/SPEC-to-2026-12-16.md`. `DEPLOY.md` is how it gets to masterroachi.com, and how
to reach D1.

## Setup

```
npm install
npm run dev
```

Then open http://localhost:3000. Drafts are visible in dev and excluded from a
build.

`/work` needs more than the dev server — it needs Access in front of it and
the bindings behind it, so it is worked on against the deployed Worker. The
one part that runs locally is the database, via `--local` (see `DEPLOY.md`).

## Scripts

- `npm run dev` — dev server with hot reload (drafts visible)
- `npm run build` — static export to `out/` (drafts excluded)
- `npm run preview` — serve the built `out/` directory locally
- `npm run typecheck` — TypeScript, no emit
- `npm run test:worker` — the Worker suite, which is where the backend's
  routing, the Access gate and the content allow-list are actually tested
- `npm run github-auth` — check and store the backend's GitHub token. Run it
  in your own terminal, not through an agent session: it asks for a token.

`prebuild` runs a row of generators before every build — Steam,
RetroAchievements, YouTube, Printful, store art, achievements, covers, OG
images and the version stamp. Each is also its own script (`npm run steam`,
`npm run og`, …) for running one on its own.

## Structure

```
app/                    routes (App Router)
  page.tsx              home
  projects/             projects index + [slug] pages
  writing/              posts index + [slug] pages
  store/                store, [slug], thank-you
  gaming/ orthodoxy/    standalone pages
  about/ policies/      static pages
  work/                 THE PRIVATE BACKEND — Today, shop, writing,
                        projects, ideas, Kame's frame, games
  rss.xml/route.ts      RSS feed
  sitemap.ts robots.ts  generated at build
components/             shared UI (Sigil, Nav, cards, MDX renderer)
worker/
  index.ts              the Worker: store, votes, and all of /work's API
  db.ts                 D1 helpers, and the fixed-timezone local day
  github.ts             committing to this repo from the backend
  work-board.ts         the work dashboard's GitHub poll
lib/
  site.ts               contact details, nav, metadata — edit this first
  content.ts            reads content/ at build time
  collections.ts        what the backend may edit. The whole write boundary
content/
  projects/*.mdx        project entries
  writing/*.mdx         posts
  store/copy.json       per-design copy, keyed by Printful id
migrations/             D1 schema, applied in order
scripts/               build-time and one-off scripts
```

## Writing content

Every entry is an `.mdx` file with YAML frontmatter. Add a file, and the page
and its listing appear on the next build — there is no CMS.

```yaml
---
title: The title
summary: One or two sentences, used on index pages and in the RSS feed.
date: 2026-09-02
draft: true        # optional
---
```

Project entries take `status` (`live`, `in-progress`, `planned`), plus optional
`link` and `stack`.

`/work/writing` and `/work/projects` edit these same files through the GitHub
API, which means the browser and the working tree are two ways into one set of
files. Pull before editing locally if something was written from the backend.

### Drafts

**A draft post is private and is not in this repository** (29 Dec 2026). Work
keeps it in D1 (`worker/drafts.ts`); Publish commits its file, Hide page takes
the file out again. Never commit a draft to `content/writing/`: this repository
is public. What follows applies to a draft project.

`draft: true` keeps an entry out of every listing — index pages, the sitemap,
and the RSS feed — and marks its page `noindex`. It still shows normally in
`npm run dev` so it can be previewed while being written.

A draft project's page is still generated at its URL. A draft post's is not:
Work previews it in the empty page at `/writing/draft-preview/`.
