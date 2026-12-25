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
  the CRM framed at /work/clients/, and Shop); Family (Ohana, the Library and
  the family tree, their own apps); Projects (Games with each game, Ideas, Site pages,
  Writing). Issues group the same way: work, family, then Projects' games,
  terrath, orthodox, site, tools and pc. admin., learn. and tools. 301 to
  it. Learn, Cards, Reading and Habits left on 25 Dec 2026 (the library and Ohana have them), and their
  tables were dropped on 26 Dec (migration 0045, exported first). The
  Sketchpad, Commands, Tools and the Notebook's door went the same days.
- **Today** (`/work/`, where `/` and the installed app open) is the one front
  page since his work review of 16 Dec 2026, which folded the doors page, the
  Learn and Tools homes and the work dashboard into it. Laid out again on
  his ask of 21 Dec 2026 ("a very long scroll") to fit about one screen: a
  header strip (day, greeting, saint, the quote folded, the board's counts);
  the **projects rail**, one row of cards, each project's own art from Codex
  (`npm run project-cards -- <folder> --local|--remote`, private R2 and
  `project_cards`; the cards' folder is ~/Work/Site/project-cards), with
  group chips, search, badges and red edges for failed checks and stale work;
  then side by side **Waiting on you** as a deck, one decision at a time with
  Take the recommendation / Answer…, quick answers first and the
  `needs-time` questions after, the tools' tiles and **Due elsewhere** (the
  CRM's and Ohana's `Today` entrypoints, read live, never stored, with the
  06:30 morning reminder's last run; DEPLOY.md) under it, and the
  **desk**, tabs for Today's steps (a run ticked off per project, ticks kept
  in the browser for the day), the week, the panels, loose ends and the rig
  with the site card. A card opens the drawer (the check-in's progress, now
  and left, the check, Dependabot, the issues) or a game's page. The old addresses
  forward to Today (`worker/apps.ts`, MOVED). Reading's "note becomes a
  post" was dropped on his word the same day (work review p11).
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
  Printful sync and orders redacted after 30 days. No real order has gone
  through end to end yet (command#24).
- **Public pages:** live. Writing is scaffolding only (four articles are
  command#20). Project pages are his to rewrite (command#23).
- **Curriculums** moved to the library (Homie's) on 25 Dec 2026 and are no
  longer kept here: the scripts, `npm run curriculum` and the D1 tables are
  gone (migration 0045, after an export). `public/learn/piano/` stays until
  Homie says the pictures are all copied.

## What's next (Fjord's issues, in order)

1. command#20: outlines for the four articles (two theology, two gaming). He
   picks before anything is drafted.
2. command#18: the store's stage and gallery follow the chosen colour, shown
   as a preview, no push until he says yes.
3. command#19: the first live press of the store's Sync button.
4. Clients inside Work: once he has seen it working signed in, Sigma-T4
   switches on clients.'s forwarding (FOLD_INTO_WORK). The black ground
   behind framed Clients is the CRM's own (Sigma-T4).
5. command#67: the 06:30 morning reminder reached no phone before Ohana's
   fix of 25 Dec; check what the next run records.
6. command#78: the running list for the redesign of Work (Homie's design
   review, 26 Dec, comes first).

## Waiting on him

- command#21: Timon's store calls and the R2 public URL.
- command#22: the site audit's findings 11, 12 and 13.
- command#23: project pages, new copy for each with images in the body.
- command#24: the first real order, end to end.
- command#77's last part: delete learn.'s old path-scoped Access app for
  /share/ohana in Zero Trust (until then it answers 403).
- Also his alone: `npm run github-auth` when that token lapses.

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
