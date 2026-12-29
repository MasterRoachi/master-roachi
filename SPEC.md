# Master Roachi: the site, as it stands

The current state of masterroachi.com and work.masterroachi.com: what they
are, where they stand, what's next and how to check them. It is kept under
150 lines. Everything before 16 Dec 2026, every ruling, design note and
reason, is word for word in
[`archive/SPEC-to-2026-12-16.md`](archive/SPEC-to-2026-12-16.md). That file is
still the reference for anything this head only names. Where the two
disagree, this head wins.

Kept by Fjord alone since the split of 16 Dec 2026; Master Roachi leads. Work is tracked as
GitHub issues in the private `MasterRoachi/command` repo with `group:site`
(`work-issue list --keeper Fjord`). This repository is public and has Issues
off.

## What it is

- **masterroachi.com** is his personal site and public record: what he builds,
  plays and studies. It is a personal brand, not a job-hunting portfolio
  (archive, "Who / What"). Pages: home, `/projects` (with `/hire` and
  `/hire/software` as the Work tabs), `/gaming`, `/orthodoxy`, `/writing`,
  `/about`, `/store`, `/policies`, plus rss, sitemap and robots (archive,
  "Site Map").
- **work.masterroachi.com** is his private back office behind Cloudflare
  Access. The menu, his yes of 26 Dec 2026: Today; Kame (Now, Tasks,
  Review, Rule, framed at /work/kame/); Work (Clients, Leads and Invoices,
  the CRM framed at /work/clients/, Shop and Teaching); Family (Ohana, the Library and
  the family tree, their own apps); Projects (Games with each game, Ideas, Site pages,
  Writing). Issues group the same way: work, family, then Projects' games,
  terrath, orthodox, site, tools and pc. admin., learn. and tools. 301 to
  it. Learn, Cards, Reading and Habits left on 25 Dec 2026 (the library and Ohana have them), and their
  tables were dropped on 26 Dec (migration 0045, exported first). The
  Sketchpad, Commands, Tools and the Notebook's door went the same days.
- **Today** (`/work/`, where `/` and the installed app open) shows, since
  28 Dec 2026, what Family, Work and Projects each need from him: three
  columns of five, the late first, with Show all, decisions answered in
  place, orders under Projects, and what the CRM and Ohana say is due. One
  line shows when the PC needs a look. The title line's
  Morning briefing button opens **the briefing** (`/work/briefing/`): its
  header, the week, the panels and the loose ends. The rig, Rebuild and the
  Dependabot round are on **PC** (`/work/pc/`), which Today's one line opens
  when something is wrong. Projects and PC (`/work/board/`) went on 28 Dec
  2026 with its rail and drawers; it and the other old addresses forward to
  Today (`worker/apps.ts`).
- **Teaching** (`/work/teaching/`, his word, 29 Dec 2026): each student's
  next lesson with timed steps, exercises that go full screen, the full plan,
  a note a class, and progress. Lessons, notes and exercises are in D1 (0048),
  loaded from outside this repo; names, held classes and payments are Ohana's,
  read live (`worker/teaching.ts`), and a class marked held there moves the
  lesson on. No student is ever named in this repo.
- **Search** (28 Dec 2026): one box, from the menu's button, the phone's
  title line, `/` or Ctrl+K (`components/WorkSearch.tsx`). It finds pages,
  projects, open issues, game documents, ideas and commands
  (`/work/api/search`), and clients through the CRM's own search on its
  Today entrypoint (`/work/api/client-search`, Sigma-T4's), falling back to
  one "Look in Clients" line. **Add** gains "A thought or task", filed as an
  issue in the chosen project's Inbox (`/work/api/note`, worker/note.ts),
  and "A quote".
- **The frame** (agreed with Homie, 27 Dec 2026, on command#78; Ohana and
  the library build the same): phone below 820px; a 236px menu on the PC
  that never scrolls (games only on the Games page), "+ Add" and the Family
  doors in its foot; a bar of five on the phone (Today, Kame, Add, Work,
  Projects), 62px; one title line in Cormorant; Back by a depth counter
  (`app/work/frame/back.ts`); no scrollbars; Work's gold on a gold nebula (fb6e57f).
- **Games** (`/work/games/`, command#40, his picks of 16 Dec 2026, g1-g6) is
  a section of its own: the menus list each game, and a game's poster on
  Today opens its page. One page draws every game on one template, the twelve
  fixed sections then the game's own views (`?g=<key>&v=<id>`), from what the
  rig sends: Omega's game-page tool posts each game's page through the
  ingest as the feed `games` (one game a POST, `feed_games`), and its
  pictures go to the private R2 bucket `work-game-media`, served only by
  `/work/api/game-media` behind Access. What changes by the day (waiting,
  now, checks) is read live, never kept in the page. Nothing about any game
  is in this repository. Since command#48 (17 Dec 2026) Games also holds
  what came from the guide's Workshop: each game's checklists with their
  ticks (`?g=<key>&c=<list>`) and the shared files, in D1 and R2, loaded by
  `npm run workshop -- <folder> --local|--remote` from a folder outside the
  repo (worker/workshop.ts). The design documents come from the rig as the
  feed `game_docs`, one game's whole set a POST (8 MB cap, its own), and are
  read at `?g=<key>&doc=` (worker/game-docs.ts, command#47).
  Each game's cover is the site's own (17 Dec 2026): `npm run game-covers --
  <folder> --local|--remote` puts `<key>/cover.png` in R2 at both sizes and
  names it in `game_covers`, used before a page's own poster.
  Since 28 Dec 2026 Games and Ideas are decks of cards (`app/work/frame/Deck.tsx`);
  each idea has a picture in the private bucket (`ideas.picture`, none for
  an unchecked Terrath pitch). The shared files stay stored but no page
  shows them. A game shows only while the registry (`feed_projects`) still
  lists its key, so a renamed or retired game leaves Work by itself
  (`inRegistry`, worker/games.ts); nothing is deleted.

## How it is built

- Next.js 16 (App Router), statically exported to `out/`, served by one
  Cloudflare Worker (`worker/entry.ts` → `worker/index.ts`) with D1, KV and
  the assets binding. **Read `AGENTS.md` first: this Next.js is not the one in
  training data.**
- Content is MDX on disk (`lib/content.ts`), with no CMS. Private data (the
  work list, the briefing, the rig feeds, the library index, curriculums) is
  in D1 and read at runtime, **never committed: the repo is public.**
- The Worker's own routes: the store's orders and Printful sync, the vote, `/work/api/*` (Access-checked), the Ohana share and the
  feeds. Crons: daily at 02:10 (redaction, scheduled posts) and every 10
  minutes (the GitHub poll).
- **Pushing `main` deploys** through `.github/workflows/deploy.yml`: lint, the
  worker tests, the build, D1 migrations, then `wrangler deploy`. Every push
  is live; get his word first. DEPLOY.md is the truth on deploys and secrets.

## Where it stands (16 Dec 2026)

- **Work dashboard: phase 3 done.** All six issues, command#26 to #31, are
  closed: the merged work. host; the GitHub poll every 10 minutes with
  Omega's status labels; the rig feeds (hosts, repos, projects) into
  `/work/api/ingest`; the Morning Briefing as its front page; the decision
  buttons (comment plus `answered` label; Omega's timer moves the issue to Up
  next); and the Trello reader removed. A comment headed "Answered on the
  work dashboard:" is his ruling. Each project's poster shows its last check
  (command#34) from `state.json`, carried by the repos feed; since gate-ci
  (command#35) that is the rig's own run on the latest pushed commit.
- **Store:** live, with checkout at the one till (pay.masterroachi.com),
  Printful sync and orders redacted after 30 days. A real order works
  end to end (Master Roachi, 27 Dec 2026; command#24, closed).
- **Public pages:** live. Writing is scaffolding only (four articles are
  command#20). Since 28 Dec 2026: Foundations opens with a door to
  Orthobro, /projects leads with three (Shepherds, Terrath, Fabled Threads),
  and About has his five proud things where the tool logos were
  (command#92). Project pages' new copy (command#23) is 2027 work.
- **Curriculums** moved to the library (Homie's) on 25 Dec 2026 and are no
  longer kept here: the scripts, `npm run curriculum` and the D1 tables are
  gone (migration 0045, after an export). The old piano pictures went on
  28 Dec 2026 (library#5).

## What's next (Fjord's issues, in order)

The store (command#18, #19, #86), the games and Terrath wait until 1 Jan
2027 by his word (28 Dec 2026).

1. command#20: outlines for the four articles (two theology, two gaming). He
   picks before anything is drafted.
2. command#18: the store's stage and gallery follow the chosen colour, shown
   as a preview, no push until he says yes.
3. command#19: the first live press of the store's Sync button.
4. command#78: Work's redesign is live (87e9ac5 to 6cb6bbd, 27 Dec): the
   frame, Cockpit, Add (an idea written in the sheet; task, client or lead,
   invoice and post open their apps), and Today's family answers (FAMILY,
   Homie's engelbrecht). The CRM took the frame and clients. forwards each
   page to /work/clients/#/<path> (Sigma-T4's, live 27 Dec, seen signed out
   only). Left: whatever he finds signed in.
5. command#102: on the phone, the row of Work pages opens at the page you're
   on (`components/WorkHeader.tsx`). Committed 30 Dec 2026; the overseer
   pushes it.

## Waiting on him

- His alone: `npm run github-auth` when that token lapses.

## Not ours, kept here until it moves

- **The Library of Wyggzantium** left on 17 Dec 2026 and was taken down on
  26 Dec 2026 (Orthobot, on his yes): wigga. and orthobro's /wyggzantium/ no
  longer answer, so the apex's forward (`worker/library.ts`) went too, and
  /wyggzantium/ is a plain 404 here.
- Outreach, the CRM at clients., pay. and notes. are Sigma-T4's (the 2027
  rebuild); their doors on work. stay.

## Open items carried from the archive

- Cultus Botanicus: engine and stack undecided (its project page).
- `lib/pursuits.ts` is seeded from July 2026 and needs confirming.
- Gaming: finished games, the tier list, the RetroAchievements URL.
- FSRS stays unoptimised until there is review history (`card_reviews`).

## Rules that hold

- **Public repo.** Nothing private in code, fixtures, commits or docs:
  never the work list, briefing, feeds, books or client data. Nothing from the walled-off
  day job either, not even its name: the ingest block list is a secret for
  that reason.
- Secrets are named, never printed. DEPLOY.md lists them.
- No worktrees or side copies. Commit rarely, in batches. Never preview on
  port 3000; use 8788 for `wrangler dev` (below).
- `@next/next/no-img-element` stays a warning, and three React Compiler rules
  are warnings until `reactCompiler` is switched on. The reasons are in
  `eslint.config.mjs`.
- Site copy is for general readers: games told as stories, plain words, no
  jargon in prose.

## Gates

Last check: see `state.json` (run `gate`). The check is `npm run check`:
lint (0 errors), typecheck, the Worker's tests (D1 on node:sqlite, all must
pass) and `next build`. It needs no secret and never deploys or touches D1.
It calls `next build` directly so the `prebuild` fetches (Steam, Printful,
YouTube, keys in `.env.local`) don't run, and it builds from the committed
data, leaving the tree clean. The worker tests write their count to
`.gate-figures.json`. A full `npm run build` is what the deploy runs.

After a full `npm run build`, `git checkout -- data/ public/projects/.generated.json`
and delete the generated Elrean covers in `public/projects/` and
`public/og/projects/`. Those come from the play-data workflow, not from us.

Local preview of the Worker with D1:
`npx wrangler dev --port 8788 --local --local-upstream localhost:8788`
(`--test-scheduled` to fire crons at `/__scheduled?cron=…`). Without
`--local-upstream`, the private APIs refuse it.
