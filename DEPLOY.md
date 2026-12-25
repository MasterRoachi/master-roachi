# Deploying masterroachi.com

**Cloudflare Workers static assets**, deployed from `main`. DNS is on
Cloudflare, mail is Cloudflare Email Routing, state is D1 and KV, and the
private backend at `/work` sits behind Cloudflare Access.

Not Pages. This said "Cloudflare Pages" until October 2026 and that had been
wrong since the Worker started answering for the store.

```
npm run build && npx wrangler deploy --dry-run
```

is the check to run before deploying anything that touches `wrangler.jsonc`. It
should report reading files from `out` and exit without mentioning OpenNext.

## Pushing `main` deploys

His ruling, 2026-10-19. `.github/workflows/deploy.yml` runs on every push to
`main`: lint, the worker tests, `npm run build` (which is also the typecheck),
then `wrangler d1 migrations apply --remote`, then `wrangler deploy`. One run at
a time, never cancelled half-way.

**It needs two repository secrets**, under GitHub → Settings → Secrets and
variables → Actions:

| | |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare → My Profile → API Tokens → *Edit Cloudflare Workers* template, **plus Account → D1 → Edit** for the migrations |
| `CLOUDFLARE_ACCOUNT_ID` | the account id `npx wrangler whoami` prints |

Without the token the workflow still checks and builds, then skips the deploy
with a notice — so until both exist, **pushing does not deploy**, as before.

What it means, said plainly:

- **Pushing is deploying.** From the rig, from an agent session, from the
  backend's own commits. That last is the point: Save in the editors, Rebuild
  the site, Sync Printful and the daily scheduled-post check all commit and
  were written expecting a deploy to follow.
- **Migrations go out with the code**, before it. A migration is now applied
  by pushing it; write one as if it were being run against live, because it
  is.
- **A broken commit is not deployed** if lint, the tests or the build catch
  it. The live site stays on the last good deploy and the run goes red.
- **What deploys is what is committed.** The build has no Steam,
  RetroAchievements or Printful keys, so each fetch script keeps the committed
  `data/*.json`. Fresh data arrives by commit: `play-data.yml` nightly, which
  starts this workflow after it pushes (a `GITHUB_TOKEN` push fires no other
  workflow by itself), or Sync Printful.

By hand still works, and is the fallback when Actions is down:

```
npm run build && npx wrangler deploy
```

run from this directory. Wrangler is authenticated on the rig. It has twice
answered a D1 call with `7403 The given account is not valid or is not
authorized` and then succeeded on the next try; `npx wrangler login` refreshes
it if that stops being occasional.

**History.** Until 2026-10-19 this was by hand only, and for a stretch before
that this file claimed pushing deployed when nothing did: eight commits sat on
`main` from 13–15 October 2026 while the live site served none of them.

---

## What is deployed

| | |
| --- | --- |
| Worker | `master-roachi`, entry `worker/index.ts` |
| Static assets | `out/`, bound as `ASSETS`, served first for anything the Worker does not handle |
| Hostnames | `masterroachi.com` and `www.masterroachi.com`, both custom domains |
| `workers.dev` | **off** — verified returning 404 |
| D1 | `master-roachi`, bound as `DB`, migrations in `migrations/` |
| KV | one namespace, bound twice as `VOTES` and `ORDERS` under different key prefixes |
| Access | one application covering `/work`, by path prefix |

`wrangler.jsonc` is load-bearing and its comments carry the reasoning for each
of those. Read it before changing any of them.

**Security headers come from two places.** `public/_headers` covers the static
assets, and `worker/security-headers.ts` covers everything the Worker answers
itself. Each page's inline scripts are pinned by hash in a `<meta>` policy that
`scripts/csp.mjs` writes into `out/` as `postbuild`. `npm run build` runs it
on its own, but a bare `next build` skips it. **Deploy only an `out/` built
with `npm run build`**, or the pages go out with only the header's
`'unsafe-inline'` standing guard.

Without it, `wrangler deploy` runs its own framework detection, sees Next.js,
assumes a server-rendered app, and hits an interactive prompt it answers on
your behalf:

```
? Proceed with setup?
🤖 Using fallback value in non-interactive context: yes
```

It then installs OpenNext, rewrites the project config, and fails looking for
`.next/standalone/` — a directory that only exists for non-static builds. Those
edits happen inside the throwaway build container, so the repository is
unharmed, but the deploy fails every time.

### Other names on the zone

Since 2026-11-03 the zone also carries names that are not the site. They belong
to other projects, which are deliberately not named in this public repository;
the dashboard shows them. Leave them alone when working on this one.

| Kind | Record | Rule |
| --- | --- | --- |
| Two A records | another project's own server, **DNS only** | **never proxy them**: the service needs UDP and issues its own certificates |
| A Worker custom domain | made by another Worker, behind its own Access app | never add a record for it by hand; a custom domain fails if one exists |
| `clients` | Custom Domain on another Worker, behind its own Access app | the `/work` Clients door links here; never add a record by hand |
| `pay` | Custom Domain on another Worker (public, no Access) | never add a record by hand |
| A third Worker custom domain (2026-11-11) | made by another Worker, behind its own Access app, made before the domain so it was never open | the tools app links to it; never add a record by hand |
| A fourth Worker custom domain (2026-12-25) | made by another Worker, behind its own Access app (emailed code, two people), made before the domain so it was never open; no public bucket URL | never add a record by hand |
| A tunnel hostname (2026-12-24) | proxied CNAME to a Cloudflare tunnel on the rig, behind its own Access app, made before the hostname | the tunnel owns the record: never edit it by hand while the tunnel exists |

**Mail**, as public DNS answered on 2026-12-24. Email Routing receives
(`route1–3.mx.cloudflare.net`, its DKIM key at `cf2024-1._domainkey`), and its
routes are made in the dashboard: besides the site's own there is one personal
forwarding rule (24 Dec 2026), which changed no record. Another project sends
through **Resend**: `resend._domainkey` (TXT) and a `send` subdomain with its
own MX and SPF TXT; leave them alone. Brevo is gone: its DKIM CNAMEs, its
`brevo-code:` TXT and its SPF include no longer answer. The apex SPF is
`include:_spf.mx.cloudflare.net ~all` and DMARC is `p=none`. There is **one SPF
record** at the apex; whatever a sender needs is merged into it, never added as
a second `v=spf1`.

Zone changes (DNS, Access) have been made **by hand in the dashboard**.
Wrangler's login on the rig has no DNS or Access scope. Since 24 Dec 2026 the
rig's `cf` command is signed in with DNS, Access and tunnel rights; whether an
agent may use it for a zone change is his to say, change by change (command#65).

### Cloudflare's own Git connection is disconnected

`deploy.yml` is the deploy path. Cloudflare's **Workers Builds** connection
turned out to be live after all: on 2026-10-19 every push carried a "Workers
Builds: master-roachi" check beside the Action, so each push deployed twice —
and Workers Builds deploys without applying migrations first, so new code
could go live ahead of the column it reads. He disconnected it the same day.
If it is ever reconnected, the two will both deploy every push again.

**What the build fetches is all committed**, so nothing is lost with it:
`play-data.yml` refreshes `data/steam.json`, `data/retro.json` and, since
2026-10-19, the achievement grids (`data/achievements/`,
`public/achievements/`) nightly and commits them; `data/store.json` comes by
Sync Printful; `data/shared-games.json` is hand-kept. A Cloudflare build that
had the keys refreshed these for that one deploy and committed nothing.

`wrangler.jsonc` declares `./out/`, and that is what governs. Routing is
declared there too, deliberately: **a deploy overwrites the dashboard**, which
is how `workers.dev` kept coming back on after being switched off by hand.

### Netlify is gone too

A Netlify project ("jocular-sprite-004509") was still connected to this
repository through Netlify's GitHub app, and built every push to `main`
alongside `deploy.yml`, naming masterroachi.com as its domain. It never
served the site, because DNS points at the Worker, and its own address
answered "Page not found". But it spent build minutes, it would have been a
second public copy of the site the day a build succeeded, and its app could
open branches on the repository. He deleted the project and removed the
repository from Netlify's GitHub app on 2026-11-10. GitHub Pages is off too
(its last deployment was 2026-09-02). **`deploy.yml` is the only deploy
path.**

### The daily cron

`wrangler.jsonc` declares one trigger, `10 2 * * *`, and `worker/index.ts`
answers it in `scheduled()`. It exists for one job: a post dated in the future
is withheld by whichever build ran, so something has to make a build happen on
the day it is due. The handler reads `/scheduled.json` — written by the build,
naming the earliest date it withheld something for — and calls `rebuild()` only
when that date has arrived.

So it costs one empty commit on the day a post is due and nothing on every
other day. The nightly `play-data.yml` Action is not a substitute: it pushes
only when play data actually changed.

Without `GITHUB_TOKEN` the handler returns silently, which is the same
fail-closed behaviour as everything else here.

### Secrets

None of them in the repo. `npx wrangler secret list` names them:

| | What it is for | Set it with |
| --- | --- | --- |
| `GITHUB_TOKEN` | the backend committing to this repo | `npm run github-auth` |
| `WORK_GITHUB_TOKEN` | the work dashboard's ten-minute poll of his open issues (command#26). A **fine-grained** token, all repositories, **Issues read-only** and nothing else; made and held by him. Unset, the poll records that and the board stays as it was | from his own terminal: `npx wrangler secret put WORK_GITHUB_TOKEN` |
| `WORK_GITHUB_WRITE` | the decision buttons (command#30): a **second** fine-grained token, all repositories, **Issues: Read and write** only (Metadata read-only comes with it). The Worker uses it only to post an answer's comment and swap `needs-decision` for `answered`; the poller keeps the read-only `WORK_GITHUB_TOKEN`. Unset, answering is refused | `npx wrangler secret put WORK_GITHUB_WRITE` |
| `WORK_INGEST_AUD` | the Audience tag of the path-scoped Access app on `work.masterroachi.com/work/api/ingest`, which admits only the rig's service token (command#27). Only that route checks it, and the human app's Audience does not pass there. Unset, the route refuses everything | `npx wrangler secret put WORK_INGEST_AUD` (the tag from Omega) |
| `WORK_INGEST_BLOCK` | the comma-separated words no rig feed may carry; a POST containing one, in any case, is refused with nothing stored. A secret, because this repository is public and must not name what it keeps out. Unset, every POST is refused | from his own terminal: `npx wrangler secret put WORK_INGEST_BLOCK` |
| `PRINTFUL_TOKEN` | Sync Printful, and sending orders to Printful as drafts. A single-store private token from developers.printful.com/tokens, scopes `orders`, `sync_products` and `file_library` (widened 12 Nov 2026 so the products for Timon's art can be created by script; the same token is in `.env.local` for the scripts) | `npx wrangler secret put PRINTFUL_TOKEN` |
| `VOTE_SALT` | salting the voter hash, which is guessable without it | `npx wrangler secret put VOTE_SALT` |
| `OHANA_ACCESS_TEAM`, `OHANA_ACCESS_AUD` | **retired 25 Dec 2026**: /share/ohana is gone and nothing reads them; delete them when he says (`npx wrangler secret delete …`) | — |
| `WORK_ACCESS_TEAM`, `WORK_ACCESS_AUD` | verifying his Access token on every private API, on work. (and the old admin, learn and tools) — see "work.masterroachi.com" below | piped on stdin, e.g. `printf %s "$TAG" \| npx wrangler secret put WORK_ACCESS_AUD` |
| `TURNSTILE_SECRET` | the contact form's spam check — see "The contact form" below | from his own terminal: `npx wrangler secret put TURNSTILE_SECRET` |

Every one of them **fails closed**: a missing secret makes its endpoint serve
the 404 page rather than answer. `GITHUB_TOKEN` expires — when the backend's
editor starts reporting a failure to list files, rotate it with
`npm run github-auth`, and run that in your own terminal rather than through an
agent session, since it asks for a token.

`ORDERS_KEY` was another. It guarded the public `/api/orders` list, which was
removed on 2026-10-19 when orders moved into D1 and `/work/shop/`; by
2026-11-04 it was gone from `wrangler secret list`. The four `PAYFAST_*`
secrets went on 2026-11-10 with the store's own checkout: the PayFast
credentials live on pay now (see "One till").

**Setting a secret through an agent's shell uploads an empty value** unless
the value is piped in on stdin: `wrangler secret put` reads nothing from a
shell with no terminal. That happened to `TURNSTILE_SECRET` once.

### The store's own PayFast checkout (history)

From 2026-10-21 the store signed its own PayFast form, with `PAYFAST_*`
secrets, a `PAYFAST_SANDBOX` switch and `/api/payfast/notify`. Before that,
from the start, it used fixed PayFast payment links with delivery built into
the price, and `/api/order` to take the address. All of it was removed on
2026-11-10, his word, with no form or payment outstanding. The store now pays
only through pay: see "One till". Prices are the item alone, and delivery is
quoted live from Printful on top.

### One till

His ruling, 2026-11-10: **pay.masterroachi.com takes every payment, for every
project.** That Worker lives in another repository. The store keeps its
prices, quotes and orders in this Worker's D1. Only the payment goes through
pay. Built 2026-11-10 and **switched on the same day**, at his word.

- **Out:** `/api/checkout` stores the order, then asks pay's `Till`
  entrypoint, through the `TILL` Service Binding, for the signed form, in
  cents. The browser is sent only to PayFast's live process page; any other
  `action`, the sandbox's included, is refused. PayFast then
  notifies pay, not this site.
- **Back:** pay calls this Worker's `Orders.markPaid` (`worker/entry.ts`,
  logic in `worker/orders.ts`). The gross must equal the order's own total,
  checked again here, and the update is the same received→paid one
  `/api/payfast/notify` runs.
- **Contract:** `worker/till-rpc.ts`, copied unchanged from pay's side. The
  project id is `store`, and pay's binding back to here is `ORDERS_STORE`.

Switching on, in this order, each step on his word, after pay's first live
payment has passed:

1. Deploy this Worker as it is. `Orders` then exists, with the flag off.
2. pay creates its till database and deploys with its `ORDERS_STORE` binding.
   That deploy fails if step 1 hasn't happened.
3. In `wrangler.jsonc`, uncomment the `TILL` service and set `TILL_CHECKOUT`
   to `"on"`, in one commit. Then make one small real order, end to end.

Done 2026-11-10, steps 1 to 3, and then the old way was removed the same day
(no form was outstanding): `TILL_CHECKOUT`, the store's signing code,
`/api/payfast/notify`, the sandbox and the `PAYFAST_*` secrets. There is no
switch back. Without the `TILL` binding, `/api/checkout` answers that checkout
is not switched on. pay's form may send the browser only to PayFast's live
process page.

### The contact form

His ruling, 2026-11-10: the form on `/hire` sends each enquiry to the
CRM's `Leads` entrypoint (Worker `work-clients`) over a Service Binding, and
**this site keeps nothing personal**. Built and **switched on 2026-11-10**.

- **Contract:** `worker/enquiry-rpc.ts`, copied unchanged from the CRM's
  side. The handler is `worker/enquiry.ts`, the form
  `components/EnquiryForm.tsx`.
- **Spam:** Cloudflare Turnstile is checked here before anything is sent on,
  plus a hidden field. `public/_headers` and `scripts/csp.mjs` allow
  `challenges.cloudflare.com` for it.
- **Consent:** the form shows a notice and an optional, unticked box for
  later marketing email (version `web-v1`, wording held by the CRM). An
  enquiry goes through without the box.
- **While off,** `GET /api/enquiry` answers `configured: false`, and the page
  shows the email address instead of the form.

Switching on, in this order, each step on his word:

1. The CRM is deployed with `Leads` (its own `ENQUIRIES` still off).
2. Here: uncomment the `LEADS` service in `wrangler.jsonc` and deploy. The
   form stays off.
3. The privacy notice goes live at `/privacy`.
4. Create a Turnstile widget for masterroachi.com in the Cloudflare
   dashboard. Put its site key in `TURNSTILE_SITE_KEY` and run
   `npx wrangler secret put TURNSTILE_SECRET`. Set `ENQUIRIES` to `"on"`,
   with the CRM's flag switched on at the same time.

---

## The database

Database `master-roachi`, id in `wrangler.jsonc`. An id is an identifier and
not a credential, so it belongs in the repo; reaching it still needs the
account's own auth.

**Schema changes are migrations.** Add a numbered `.sql` to `migrations/` and
apply it from this directory, because that is where the config and
`migrations_dir` are:

```
npx wrangler d1 migrations apply master-roachi --remote     # live
npx wrangler d1 migrations apply master-roachi --local      # the dev database
```

`migrations apply` takes no `--yes`; it skips its own confirmation when it is
not attached to a terminal.

Reading it, which is how most questions about the backend get answered:

```
npx wrangler d1 execute master-roachi --remote --json \
  --command "select name, position from curriculums order by position"
```

A SQL error comes back on **stdout** as `{"error":{"text":…}}` with exit code 1
and an empty stderr, so anything wrapping this command needs to report stdout
or it reports nothing at all.

### Applying a curriculum

This is the step that used to exist only in Master Roachi's head, and the cost
showed up in the data: Odin sat finished in the repo and absent from the site,
and Drawing's 64 lessons were live with every `detail` null, a week after the
detail was written.

```
npm run curriculum piano              # the live database
npm run curriculum all
npm run curriculum godot -- --dry-run # compose the SQL, execute nothing
npm run curriculum godot -- --local   # the wrangler dev database
```

**Never apply a curriculum's printed SQL by hand.** Each
`scripts/curriculums/<name>.mjs` prints SQL and executes nothing, which is
right — the SQL is worth reading first — but a rebuild is `delete from lessons`
+ `delete from modules` + re-insert, so running it through
`wrangler d1 execute --file` destroys everything the dashboard wrote and the
script cannot know: completion dates, route changes, detail typed into the
editor, modules and lessons added by hand.

`scripts/curriculums/apply.mjs` is what makes it safe:

1. runs the curriculum script and **rehearses its SQL** against a throwaway
   SQLite database built from `migrations/`, so bad SQL fails before the
   remote is touched — and so the new lesson set is known exactly rather than
   parsed back out of the script's own output;
2. reads `done_on`, `on_route` and any dashboard-written `detail` out of D1,
   matched on module name + lesson name, the only identity that survives a
   rebuild;
3. rebuilds, then writes all of that back;
4. names anything that exists only in the database and is about to be deleted,
   and writes the SQL that would re-create it to a file beside the apply;
5. reads the row counts back afterwards and complains if they are not what was
   built.

Detail is the one field the repo wins: `<name>-detail.json` is the source of
truth, so editing it has to be able to change a lesson. Where the script
supplies no detail — Greek, Japanese and Odin, the transcribed curriculums, by
the rule in `migrations/0007` — anything typed at the dashboard is kept. A
dashboard edit that differs from the script is named before it is overwritten.

It is not atomic and cannot be: D1 rejects an explicit `BEGIN` inside
`execute`. The composed SQL is left on disk, so a half-applied rebuild can be
re-run.

---

## The private backend

Everything under `/work` is covered by **one Cloudflare Access application**,
matched by path prefix. Two consequences worth knowing:

- **An endpoint cannot go live before its policy covers it.** That is why the
  content API is at `/work/api/content` rather than `/api/content` — moving it
  out from under the prefix would move it out from under Access.
- **A page under `/work` redirects an unauthenticated visitor** (302, to the
  Access login) because Access answers before the Worker does. The Worker's
  own gate is the second line: it checks for `cf-access-jwt-assertion` and,
  failing, hands the request to `env.ASSETS.fetch`, so a protected endpoint
  reached without Access looks like a 404 rather than a locked door. Nothing
  announces that there is something there.

Writes are confined by `lib/collections.ts`, which is the whole write
boundary — the backend commits to a repository that deploys itself, so
anything not listed there must be unreachable. `.github/workflows` above all,
where a write would turn a stolen Access session into arbitrary CI.

`npm run test:worker` is where the routing, the Access gate and that
allow-list are actually tested. Run it before deploying a change to
`worker/`.

---

### Ohana's way in (retired 25 Dec 2026)

Removed with Learn, Cards, Reading and Habits: Ohana keeps its own habits and
reads lessons from the library now. learn.'s /share/ohana forwards like the
rest of learn. What follows is history.


Built 2026-11-04. Ohana, the household app, reads the curriculums marked his,
hers or both (`curriculums.audience`, migration 0021; set from the dashboard's
curriculum card) and ticks lessons and answers cards there, through
`/share/ohana/*` (`worker/share-ohana.ts`). It changes his study history, so
the Worker **verifies** the Access token there — signature against the team's
keys, audience, issuer, expiry — unlike `/work`, which only checks the header
is present. Until the steps below are done it answers with the 404 page.

Done by hand in the Zero Trust dashboard, since Wrangler has no Access scope:

1. **Access → Service Auth → Service Tokens**: create one for Ohana. Its
   Client ID and Client Secret go to Ohana, never into this repo.
2. **Access → Applications → Add → Self-hosted**: domain `masterroachi.com`,
   path `share/ohana`. One policy, action **Service Auth**, include that
   service token and nothing else.
3. Copy the application's **Audience (AUD) tag**, and the team domain
   (`<team>.cloudflareaccess.com`), then:

```
npx wrangler secret put OHANA_ACCESS_TEAM   # <team>.cloudflareaccess.com
npx wrangler secret put OHANA_ACCESS_AUD    # the AUD tag
```

Ohana then sends `CF-Access-Client-Id` and `CF-Access-Client-Secret`; Access
swaps them for the token the Worker checks.

### Due elsewhere, and the morning reminder

Built 24 Dec 2026 (his yes: Today is the one place he looks). Today's "Due
elsewhere" block asks two other Workers what is due, through service bindings
with RPC, each on a `Today` entrypoint whose contract is `worker/today-rpc.ts`
(written on the CRM's side, copied here unchanged):

| Binding | Worker | Keeper |
| --- | --- | --- |
| `CLIENTS_DUE` | `work-clients` | Sigma-T4 |
| `OHANA_DUE` | `ohana` (also `notify(text, url)`, its web push) | Homie |
| `KAME` | `kame`, entrypoint `Inside`: everything under work.'s /work/kame/ but Work's own page there, the framed app at /work/kame/app/ above all | Homie |
| `KAME_TODAY` | `kame`, entrypoint `Today`: `now()`, the running block and today's protected hours, read by `/work/api/kame` | Homie |

- **Deploy order:** both Workers go out with their `Today` entrypoint
  **before** this one. A binding to a Worker that does not exist fails this
  deploy; one to a missing entrypoint fails only at the call, which Today
  shows as "didn't answer".
- Read at request time by `/work/api/due` and never stored; nothing of either
  list reaches D1 or this repository. Each item's link must be https on its
  own source's host, or it is dropped. A source that throws, hangs past 3
  seconds or answers in the wrong shape is said on the page.
- **Ideas (feed `ideas`, 26 Dec 2026):** the ideas page's seed, sent once
  over the ingest like any feed: `{key, title, kind: game|app|terrath, what,
  by}`. It only adds keys not already in `ideas` (migration 0044) and never
  edits or removes one, so it cannot undo his edits or drops on the page.
- **Kame inside Work:** /work/kame/ is Work's own page (app/work/kame/),
  holding Kame in a frame at /work/kame/app/#<view>, with Kame's four views in
  the sidebar (26 Dec 2026). `kameRoute()` in worker/index.ts hands every
  other path under /work/kame/ on work. (`isKamePath`) to `KAME` before
  anything else, with
  `X-Work-Email` set from the verified Access token and any browser copy
  dropped; an unverified request never reaches it. Its responses go back
  untouched (its own headers, its service worker at /work/kame/sw.js). Kame
  answers 401 to anyone but him.
- **The morning reminder:** the `30 4 * * *` cron (06:30 in Johannesburg,
  after Ohana's quiet hours, 21:30 to 06:00) sends one line of counts, no
  titles, through Ohana's `notify`, linking to Today. Each day's run is a row
  in `morning_reminders` (migration 0041), shown under the block. `notify`
  returning 0 means it reached no phone (none reachable, notifications off,
  or already said today), and is recorded as not delivered; a delivered day is not sent again. Ohana's own morning
  pushes stay on until this one has been seen to arrive.
- **Waiting on you, split:** the `needs-time` label marks a question that
  needs time. The deck shows the quick ones first; the answer route keeps the
  label, because it takes off only `needs-decision`.

### work.masterroachi.com: the backend's one address

His go on command#26, 16 Dec 2026: admin., learn. and tools. merge into one
installed app, **Work**, at `work.masterroachi.com`, wearing Admin's ring of
keys. Its three sections keep their colours and tools. Since his work review
of 16 Dec 2026 the front page is **Today**, at `/work/`, and `/` forwards
(302) there; the section homes and the work dashboard folded into it. One
`/manifest.webmanifest` (`start_url: '/'`), and the icons at `/icon.png` and
`/apple-icon.png` are Admin's. See `worker/apps.ts`.

- **Old addresses forward** (301, `MOVED` in `worker/apps.ts`, work review
  p9): `/work/dashboard/`, `/work/learn/`, `/work/tools/` and `/work/boards/`
  to Today, `/work/scratchpad/` to `/work/sketchpad/`, `/work/store/` to
  `/work/shop/`. An installed Learn or Tools icon from before 16 Dec opens its
  old home, so lands on Today.
- **Deep links** Today's band uses (work review p8): `/work/shop/?order=<ref>`,
  `/work/writing/?open=<path>` and `/work/projects/?open=<path>`, alongside
  Curriculums' `?open=<id>`, Cards' `?deck=all` and Reading's `?book=<id>`.
  Each is read once and taken out of the address.
- **Games** (command#40): `/work/games/` and `?g=<key>`. The pages come from
  the rig through `/work/api/ingest` as feed `games` (migration 0032,
  `feed_games`; contract in `worker/feeds.ts`). Pictures are in the R2 bucket
  **work-game-media**, bound as `GAME_MEDIA` in `wrangler.jsonc`, created on
  his yes on 16 Dec. It must never get an r2.dev or custom-domain address
  (`npx wrangler r2 bucket dev-url get work-game-media` says it is
  disabled). Only `/work/api/game-media?k=<16 hex>.<s|l>.webp` reads it,
  behind Access and `privateAllowed()`.

- **Access:** he added `work.masterroachi.com` to the Access application that
  covers admin., learn. and tools. on 16 Dec, before its route was declared,
  so it never answered without Access. Same application, so the same
  `WORK_ACCESS_AUD`.
- **The old addresses** stay as `custom_domain` routes and forward (301) to
  the same path on work., **except `learn.masterroachi.com/share/ohana` and
  everything under it**, which answers there exactly as before: Ohana's
  Worker fetches it with `redirect: "manual"` and reads any 3xx as Access
  refusing its token (agreed with Homie, 16 Dec). If learn. is ever retired,
  Homie moves Ohana's `CURRICULUM_URL` first, on his yes.
- **`masterroachi.com/work/...`** forwards (301) to work.
- **The work dashboard** reads his open issues from GitHub's search with
  `WORK_GITHUB_TOKEN` every ten minutes (the `*/10 * * * *` cron in
  `wrangler.jsonc`; `scheduled()` tells it from the daily one by its string)
  into D1 (`work_items`, `work_polls`, migration 0026), and serves them at
  `/work/api/board` behind Access. It writes nothing to GitHub. Fine-grained
  tokens have no permission for a user-owned Project, and a classic
  `read:project` token sees every item REDACTED (tested 16 Dec), so the board
  is built from the labels work-issue keeps: `group:*`, `needs-decision`
  (Waiting on you), `waiting` (Waiting on others), and `status:inbox`,
  `status:up-next` and `status:doing` (Omega's, command#29, from 16 Dec).
  The two waiting labels win; an issue with none shows as Open. **The work list is never written into this
  public repository**: the page reads it at runtime only.
- **The rig's feeds** (command#27, from 16 Dec): Omega's timers POST
  snapshots of three feeds, `hosts`, `repos` and `projects`, to
  `/work/api/ingest`, in the envelope `{feed, version: 1, generated_at,
  host: "rig", items}`. A **separate, path-scoped Access app** on exactly
  that path, with one Service Auth policy for the rig's token and no human
  policy, sits in front; the Worker verifies the JWT against
  `WORK_INGEST_AUD` on that route only. Over 1 MB is a 413; a word from
  `WORK_INGEST_BLOCK` is a 400; a repeat of a snapshot is a 200
  `{duplicate: true}`; an older one is a 409. Each good POST replaces its
  table (`feed_hosts`, `feed_repos`, `feed_projects`, migration 0027) and
  records the run in `feed_runs` (the last 30 kept). The dashboard reads it
  at `/work/api/feeds`: host alerts, repos to push, pull or commit, and each
  feed's age, stale past 36 hours. See `worker/feeds.ts`. Each repos item
  also carries its `state.json` from `gate` under `check` (command#34,
  migration 0029); a project whose registry `check` is null shows no check.
  Since gate-ci (command#35, migration 0030) the rig runs `gate` on each
  pushed commit in its own clone: the item's `check` then has `source: "ci"`
  and the item carries `pushed_sha`, the remote head. A check is current
  when it ran on `pushed_sha` (on `last_commit_sha` when that is absent),
  on a clean tree, with the command the registry names now. A project the
  registry doesn't know shows no check either.
  The repos item also carries `dependabot` (migration 0031): gate-ci's
  result on the head of each open Dependabot PR. The poster shows one line
  ("Dependabot: #13 ✓ · #14 ✗ · #15 …") and the project's drawer links each
  PR. It never touches the check cell, which stays the default branch's.
- **The Morning Briefing** (command#28, from 16 Dec): a fourth feed,
  `briefing`, on the same route and token. The morning check-in POSTs
  checkin-build's `window.BRIEFING` as the one item (with its `date`,
  YYYY-MM-DD); it replaces `feed_briefing` (migration 0028), and
  `/work/api/briefing` serves it to Today, above the board. Not drawn, by
  his work review: its links row, its agent cards (now the board's group
  chips; each project's progress, now and left sit in its poster's drawer,
  matched by the project's GitHub link) and its "Behind and overdue" panel
  (stale work is marked on the posters instead). A blocked word anywhere refuses the whole morning, and the page
  keeps the last one, marked stale past 36 hours, so the check-in blanks
  such rows before sending.
- **The decision buttons** (command#30, his ruling "Narrow + rig moves it"):
  `POST /work/api/answer` takes `{repo, number, kind: "recommended" |
  "own", text}` for an item the board holds as Waiting on you. It needs the
  Access token verified for real (no header-presence fallback) and work.'s
  own Origin. It posts one comment (`**Answered on the work dashboard:**
  …`, then the answer, then a `<sub>` timestamp), then sets the issue's
  labels, read fresh, less `needs-decision`, plus `answered`. Nothing else:
  Omega's `work-issue-answered` timer on the rig moves the issue to Up next
  and removes `answered` within ten minutes. Until then the board shows
  "Answered, moving…". See `worker/answer.ts`.
- **Locally:** put the token in `.dev.vars` (gitignored) as
  `WORK_GITHUB_TOKEN=…`, apply `migrations/0026_work_items.sql` to the local
  D1, run `npx wrangler dev --port 8788 --test-scheduled --local
  --local-upstream localhost:8788` (without `--local-upstream` wrangler dev
  presents requests as the apex and the private APIs refuse them), and fire a
  poll with `curl "http://localhost:8788/__scheduled?cron=*/10+*+*+*+*"`.

### The three apps: admin, learn, tools (2026-11-10 to 16 Dec 2026)

Superseded by work.masterroachi.com above; kept for how the Access
application and Ohana's link came to be.

His ruling, 2026-11-10: the backend becomes three apps on their own
addresses, each installed on his phone with its own icon, and each opening on
its own page of doors. One Worker and one build serve all three.
`lib/work-tools.ts` lists what each app holds. `worker/apps.ts` gives each
address only its own pages and APIs, its own `/manifest.webmanifest`, and its
own icon at `/icon.png` and `/apple-icon.png` (from `public/app-icons/`, cut
from `design/app-icons/`). A page belonging to another app forwards there.

**Live 2026-11-10.** The steps, as they went:

1. **Access application:** one, covering `admin.masterroachi.com`,
   `learn.masterroachi.com` and `tools.masterroachi.com`, allowing only him,
   with a session of one month. Set from his own terminal (not through `!`,
   which uploads empty values):
   `npx wrangler secret put WORK_ACCESS_TEAM` (the team domain) and
   `npx wrangler secret put WORK_ACCESS_AUD` (the new app's Audience tag and
   the old `/work` app's, comma-separated). From then on every private API
   verifies the token. See `privateAllowed()` in `worker/index.ts`.
2. **The addresses:** add the three as `custom_domain` routes in
   `wrangler.jsonc` and push. Only after step 1, so no address ever answers
   without Access in front.
3. **Done 2026-11-10:** the apps are live and installed, and
   `masterroachi.com/work/...` forwards (301) each page to its app
   (`routeApexWork` in `worker/apps.ts`). The private APIs no longer answer
   on the apex, and the `masterroachi.com/work` hostname is off the Access
   application.
4. **Done 2026-11-10:** Ohana's link is `learn.masterroachi.com/share/ohana`,
   guarded by its own service-token Access application, and Ohana points
   there (Sigma-T4's side). The apex `/share/ohana` is retired and answers
   not found.


## Afterwards

- Confirm `/rss.xml`, `/sitemap.xml` and `/robots.txt` resolve.
- Send a test mail to `roachi@masterroachi.com` and confirm it arrives.
  The site itself sends nothing; replies come from the destination inbox's
  own address. (Another project sends from the domain, through Resend as it
  moves off Brevo — see "Other names on the zone".)
- Submit the sitemap in Google Search Console.

---

## History: the move off domains.co.za

Done in September 2026, kept here because `DNS-SNAPSHOT.md` refers to it.

`masterroachi.com` was registered through domains.co.za with live mail — MX,
SPF and a DKIM key. **Those addresses were stale and were dropped rather than
migrated**, so nothing from the old zone needed preserving; the pre-migration
records are in `DNS-SNAPSHOT.md` purely as a record. Cloudflare Email Routing
forwards `roachi@masterroachi.com` to an existing inbox instead, and
`contactEmail` in `lib/site.ts` expects exactly that spelling.

The one record carried over was the OpenAI domain verification TXT, which is
unrelated to mail:

```
TXT  @  openai-domain-verification=dv-J9mcphUlvkvKb8AgoBQfeIWa
```

Keep it unless you know what it verified and no longer need it.

The steps were: add the site to Cloudflare on the Free plan; delete every
imported record pointing at `41.222.32.24`, the old host (`@`, `www`, `mail`,
`webmail`, `ftp`, and any wildcard); replace all four domains.co.za
nameservers (`ns1.tld-ns.net`, `ns2.tld-ns.com`, `ns3.tld-ns.net`,
`ns4.tld-ns.com`) with the two Cloudflare issues; wait for the zone-active
email, because both Email Routing and the custom domains need the zone live;
then set up Email Routing and let Cloudflare add the MX and SPF records
itself.

The old hand-written HTML version of the site is preserved on the
`archive/html-site` branch. GitHub Pages has been disabled on the repo —
verified returning 404.
