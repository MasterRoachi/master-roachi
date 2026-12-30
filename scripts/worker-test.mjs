// Exercises worker/index.ts against a fake KV, without wrangler dev — which
// holds a lock on out/ and is a nuisance to kill cleanly.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';

// Run from the repo root: node scripts/worker-test.mjs

// os.tmpdir() rather than process.env.TMP, which is a Windows variable and is
// unset on Linux — the path then fell back to '.', and 'file://' + a relative
// path produced file://worker-bundle.mjs/, where Node reads the filename as a
// URL host and refuses it. An absolute path through pathToFileURL is correct
// on both, and also keeps the bundle out of the working tree.
const bundle = path.join(os.tmpdir(), 'master-roachi-worker-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'worker/index.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${bundle}`],
  { stdio: 'pipe', shell: true },
);

const { default: worker } = await import(pathToFileURL(bundle).href);

// The sketch format is pure and lives in lib/, but it is the one piece here
// whose breakage is invisible: a file that round-trips wrongly looks fine
// until a sketch is reopened and is not what was left. Bundled and tested in
// the same run so there is one command to trust.
const sketchBundle = path.join(os.tmpdir(), 'master-roachi-sketch-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'lib/sketch.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${sketchBundle}`],
  { stdio: 'pipe', shell: true },
);
const sketch = await import(pathToFileURL(sketchBundle).href);

// Which orders are his to act on, and their gold button: a refunded order must
// never be sent to print or sit on Today as work.
const waitingBundle = path.join(os.tmpdir(), 'master-roachi-order-waiting-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'lib/order-waiting.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${waitingBundle}`],
  { stdio: 'pipe', shell: true },
);
const orderWaitingLib = await import(pathToFileURL(waitingBundle).href);


// The Teaching page's exercises and which lesson a class has (lib/teaching.ts).
const teachingBundle = path.join(os.tmpdir(), 'master-roachi-teaching-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'lib/teaching.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${teachingBundle}`],
  { stdio: 'pipe', shell: true },
);
const teachingLib = await import(pathToFileURL(teachingBundle).href);


// monthDays decides how many columns a month has, and gets February wrong once
// every four years if it is done with a table of month lengths.
const dbBundle = path.join(os.tmpdir(), 'master-roachi-db-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'worker/db.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${dbBundle}`],
  { stdio: 'pipe', shell: true },
);
const dbLib = await import(pathToFileURL(dbBundle).href);

// Product copy's file shape grew from an array to an object on 2026-10-19,
// and the old shape has to keep reading — the live file was not converted.
const productCopyBundle = path.join(os.tmpdir(), 'master-roachi-product-copy-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'lib/product-copy.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${productCopyBundle}`],
  { stdio: 'pipe', shell: true },
);
const productCopy = await import(pathToFileURL(productCopyBundle).href);

// The body as sections: the promise is that an untouched body saves as the
// identical string, so it is tested against every real body in the repo.
const sectionsBundle = path.join(os.tmpdir(), 'master-roachi-sections-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'lib/body-sections.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${sectionsBundle}`],
  { stdio: 'pipe', shell: true },
);
const bodySections = await import(pathToFileURL(sectionsBundle).href);







// The Printful shaping is now shared between this Worker and
// scripts/printful.mjs, and the merge is the part that can lose data: a sync
// that forgot to carry `art` and `artwork` across would silently strip the
// artwork off every product in the catalogue.
const printfulBundle = path.join(os.tmpdir(), 'master-roachi-printful-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'lib/printful.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${printfulBundle}`],
  { stdio: 'pipe', shell: true },
);
const printful = await import(pathToFileURL(printfulBundle).href);

// The meta description is composed in two places that must agree exactly — the
// product page at build time and the editor on every keystroke — so a change
// to it that only one of them makes is the failure to catch.
const metaBundle = path.join(os.tmpdir(), 'master-roachi-meta-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'lib/product-meta.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${metaBundle}`],
  { stdio: 'pipe', shell: true },
);
const meta = await import(pathToFileURL(metaBundle).href);

// The SEO checklist, which is scored arithmetic over strings: a weight that
// stops counting, or a skipped check that quietly costs marks, would move the
// number with nothing on screen explaining why.
const seoBundle = path.join(os.tmpdir(), 'master-roachi-seo-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'lib/seo-score.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${seoBundle}`],
  { stdio: 'pipe', shell: true },
);
const seo = await import(pathToFileURL(seoBundle).href);

// Frontmatter surgery is THE module here that can lose work: it is what the
// projects editor writes every field through, and the failure it exists to
// prevent — a key the form does not model being dropped on save — is quiet,
// committed and self-deploying.
const fmBundle = path.join(os.tmpdir(), 'master-roachi-fm-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'lib/frontmatter.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${fmBundle}`],
  { stdio: 'pipe', shell: true },
);
const fmLib = await import(pathToFileURL(fmBundle).href);

// The colour conversion moved out of scripts/oklch.mjs so the editor's pickers
// and the card generators share one copy. A drift here recolours every
// generated card on the next build.
const colourBundle = path.join(os.tmpdir(), 'master-roachi-colour-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'lib/oklch.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${colourBundle}`],
  { stdio: 'pipe', shell: true },
);
const colour = await import(pathToFileURL(colourBundle).href);

// And what the editor warns about, which is pure and worth pinning: a warning
// that stops firing is indistinguishable from a file that is fine.
const fieldsBundle = path.join(os.tmpdir(), 'master-roachi-fields-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'lib/editor-fields.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${fieldsBundle}`],
  { stdio: 'pipe', shell: true },
);
const fields = await import(pathToFileURL(fieldsBundle).href);

// The style and grammar checks. The rules are easy; not firing on code is the
// hard part, and it was wrong in five ways at once on real posts before the
// masking used a sentinel instead of spaces.
const proseBundle = path.join(os.tmpdir(), 'master-roachi-prose-bundle.mjs');
execFileSync(
  'npx',
  ['esbuild', 'lib/prose-check.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${proseBundle}`],
  { stdio: 'pipe', shell: true },
);
const proseLib = await import(pathToFileURL(proseBundle).href);


/** Just enough KV for these paths. */
function fakeKV() {
  const map = new Map();
  /** The expirationTtl of every put, in order. */
  const ttl = [];
  return {
    _map: map,
    _ttl: ttl,
    async get(k) {
      return map.has(k) ? map.get(k) : null;
    },
    async put(k, v, options) {
      map.set(k, v);
      ttl.push(options?.expirationTtl);
    },
    async delete(k) {
      map.delete(k);
    },
    async list({ prefix = '', limit = 1000 } = {}) {
      const keys = [...map.keys()]
        .filter((k) => k.startsWith(prefix))
        .sort()
        .slice(0, limit)
        .map((name) => ({ name }));
      return { keys, list_complete: true };
    },
  };
}

const ORDERS = fakeKV();
const env = {
  ASSETS: { fetch: async () => new Response('404 page', { status: 404 }) },
  ORDERS,
};

const get = (url) =>
  new Request(url, { headers: { 'cf-visitor': '{"scheme":"https"}' } });

const results = [];
const check = (label, pass, detail = '') =>
  results.push({ label, pass, detail });

// Off sale (lib/withdrawn.ts, 27 Dec 2026): the old addresses answer 410 and
// lead back to the store; the store itself and other products are untouched.
{
  const gone = async (url) => worker.fetch(get(url), env);
  let r = await gone('https://masterroachi.com/store/iroh-s-house-poster/');
  check('a withdrawn product page answers 410', r.status === 410, String(r.status));
  check('and links back to the store', (await r.text()).includes('href="/store/"'));
  r = await gone('https://masterroachi.com/store/artwork/irohs-house/');
  check('a withdrawn artwork page answers 410', r.status === 410, String(r.status));
  for (const pic of ['/store/493058227.webp', '/store/493058227-print.webp', '/store/gallery/493058227-0.webp', '/store/og/iroh-s-house-poster.png', '/store/pieces/irohs-house.webp', '/store/pieces/thumb/irohs-house.webp']) {
    r = await gone(`https://masterroachi.com${pic}`);
    check(`a withdrawn picture answers 410: ${pic}`, r.status === 410, String(r.status));
  }
  r = await gone('https://masterroachi.com/store/iroh-s-house-teapot-new/');
  check('a later Iroh product the sync brings in is also gone', r.status === 410, String(r.status));
  r = await gone('https://masterroachi.com/store/');
  check('the store itself is not withdrawn', r.status !== 410, String(r.status));
  r = await gone('https://masterroachi.com/store/a-house-on-stillmere-poster/');
  check('another product is not withdrawn', r.status !== 410, String(r.status));
}

// A Worker response carries the security headers: _headers reaches static
// assets only, and what the Worker writes itself went out bare before
// worker/security-headers.ts.
let res = await worker.fetch(get('https://masterroachi.com/api/checkout'), env);
let body = await res.json();
check('GET /api/checkout refused', res.status === 405, String(res.status));
check(
  'a Worker response carries the security headers',
  res.headers.get('x-content-type-options') === 'nosniff' &&
    res.headers.get('strict-transport-security')?.startsWith('max-age=') &&
    /default-src 'none'/.test(res.headers.get('content-security-policy') ?? ''),
  res.headers.get('content-security-policy'),
);

// --- the keyed list is gone ------------------------------------------------
//
// /api/orders?key= was the whole admin until 2026-10-19. It is removed, not
// just unlinked: the path now falls through to the site like any other.
res = await worker.fetch(get('https://masterroachi.com/api/orders?key=s3cret'), { ...env, ORDERS_KEY: 's3cret' });
check('the old keyed order list serves the 404 page', (await res.text()) === '404 page', String(res.status));

// --- orders in D1 ------------------------------------------------------------
//
// Against real SQLite with the real migration rather than a string-matching
// fake: the status marks are SQL (coalesce, clearing on undo), and a fake that
// pattern-matched the statements would test the fake.

/** Enough of the D1 API over node:sqlite, with the orders migrations applied. */
function sqliteD1() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(fs.readFileSync('migrations/0015_orders.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0016_order_retention.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0017_order_fulfilment.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0018_order_address.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0019_order_checkout.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0020_store_syncs.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0023_order_artist.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0024_order_color.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0025_store_sync_parts.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0026_work_items.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0027_rig_feeds.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0028_briefing_feed.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0029_repo_checks.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0030_repo_ci.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0031_repo_dependabot.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0032_game_pages.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0033_game_workshop.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0034_game_docs.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0035_game_covers.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0036_agents_feed.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0037_project_cards.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0041_morning_reminders.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0042_reading_now.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0043_order_sale_reports.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0044_ideas.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0046_idea_pictures.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0047_drafts.sql', 'utf8'));
  sqlite.exec(fs.readFileSync('migrations/0048_teaching.sql', 'utf8'));
  const d1 = {
    sqlite,
    broken: false,
    prepare(sql) {
      if (d1.broken) throw new Error('D1 is down');
      let values = [];
      const statement = {
        bind(...bound) {
          values = bound;
          return statement;
        },
        async all() {
          return { results: sqlite.prepare(sql).all(...values) };
        },
        async first() {
          return sqlite.prepare(sql).get(...values) ?? null;
        },
        async run() {
          return sqlite.prepare(sql).run(...values);
        },
      };
      return statement;
    },
    async batch(statements) {
      for (const statement of statements) await statement.run();
    },
  };
  return d1;
}

{
  const ordersDb = sqliteD1();
  const kv = fakeKV();
  const shopEnv = { ...env, ORDERS: kv, DB: ordersDb };
  // viaAccess is declared further down the file; this block runs before it.
  const access = (url) => new Request(url, { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } });
  const rows = () => ordersDb.sqlite.prepare('select * from orders order by id').all();
  const buyer = { product: 'Roachi Shirt', size: 'L', name: 'D1 Buyer', email: 'd1@example.com', address: '2 Test Road' };

  // Orders arrive through /api/checkout (tested with the till below); these
  // are written straight into the table, as insertOrder writes them.
  let seeded = 0;
  const seed = (o = {}) => {
    const ref = o.ref ?? `SEED${String(++seeded).padStart(4, '0')}`;
    ordersDb.sqlite
      .prepare(
        `insert into orders (ref, created_at, product, product_id, size, price, name, email, phone, address, note)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(ref, o.at ?? new Date().toISOString(), o.product ?? 'Roachi Shirt', o.productId ?? '464722916', o.size ?? 'L',
        o.price ?? 'R500', o.name ?? 'D1 Buyer', o.email ?? 'd1@example.com', o.phone ?? '', o.address ?? '2 Test Road', o.note ?? '');
    return ref;
  };
  const d1Ref = seed();
  check('a new order is Received', rows()[0]?.status === 'received', rows()[0]?.status);
  // An order saved to KV during a D1 outage, as the old order route wrote it.
  const fallbackRef = 'FALLBK23';
  await kv.put(
    `order:${new Date().toISOString()}:${fallbackRef}`,
    JSON.stringify({ product: 'Roachi Shirt', productId: '464722916', size: 'L', price: 'R500', name: 'Fallback Buyer',
      email: 'd1@example.com', phone: '', address: '2 Test Road', note: '', ref: fallbackRef, at: new Date().toISOString() }),
  );

  // An order from before D1, as the old code wrote it.
  await kv.put(
    'order:2026-09-01T10:00:00.000Z:OLDREF22',
    JSON.stringify({ product: 'Roachi Shirt', productId: '1', size: 'M', price: 'R500', name: 'Old Buyer',
      email: 'old@example.com', phone: '', address: '3 Old Road', note: '', ref: 'OLDREF22', at: '2026-09-01T10:00:00.000Z' }),
  );
  await kv.put('order:junk', 'not json');

  res = await worker.fetch(get('https://work.masterroachi.com/work/api/orders'), shopEnv);
  check('orders without Access serve the 404 page', (await res.text()) === '404 page', String(res.status));

  res = await worker.fetch(access('https://work.masterroachi.com/work/api/orders'), { ...shopEnv, DB: undefined });
  body = await res.json();
  check('orders with no database answer configured:false', body.configured === false, JSON.stringify(body));

  res = await worker.fetch(access('https://work.masterroachi.com/work/api/orders'), shopEnv);
  body = await res.json();
  check('reading sweeps KV into D1', body.orders.length === 3 && body.swept === 2, JSON.stringify({ n: body.orders.length, swept: body.swept }));
  check(
    'the fallback and the pre-D1 order are both carried across',
    [d1Ref, fallbackRef, 'OLDREF22'].every((ref) => body.orders.some((o) => o.ref === ref)),
    body.orders.map((o) => o.ref).join(','),
  );
  check('newest first', body.orders.at(-1)?.ref === 'OLDREF22', body.orders.map((o) => o.ref).join(','));

  res = await worker.fetch(access('https://work.masterroachi.com/work/api/orders'), shopEnv);
  body = await res.json();
  check('sweeping twice does not duplicate', body.orders.length === 3, String(body.orders.length));

  const mark = async (ref, status) => {
    const response = await worker.fetch(
      new Request('https://work.masterroachi.com/work/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-access-jwt-assertion': 'stub-jwt' },
        body: JSON.stringify({ action: 'status', ref, status }),
      }),
      shopEnv,
    );
    return { status: response.status, body: await response.json() };
  };

  let marked = await mark(d1Ref, 'paid');
  check('mark paid', marked.body.order?.status === 'paid' && !!marked.body.order?.paid_at, JSON.stringify(marked.body));
  const paidAt = marked.body.order?.paid_at;

  marked = await mark(d1Ref, 'fulfilled');
  check(
    'fulfilled keeps the time it was paid',
    marked.body.order?.status === 'fulfilled' && marked.body.order?.paid_at === paidAt && !!marked.body.order?.fulfilled_at,
    JSON.stringify(marked.body.order),
  );

  marked = await mark(d1Ref, 'received');
  check(
    'stepping back to received clears the marks',
    marked.body.order?.status === 'received' && marked.body.order?.paid_at === null && marked.body.order?.fulfilled_at === null,
    JSON.stringify(marked.body.order),
  );

  marked = await mark(fallbackRef, 'fulfilled');
  check('fulfilled straight from received implies paid', !!marked.body.order?.paid_at, JSON.stringify(marked.body.order));

  marked = await mark('OLDREF22', 'dismissed');
  check('dismiss', marked.body.order?.status === 'dismissed' && !!marked.body.order?.dismissed_at, JSON.stringify(marked.body.order));

  marked = await mark(d1Ref, 'shipped');
  check('an unknown status is refused', marked.status === 400, String(marked.status));

  marked = await mark('NOSUCHRF', 'paid');
  check('an unknown order is a 404', marked.status === 404, String(marked.status));

  // --- thirty days ---------------------------------------------------------
  //
  // His ruling, 2026-10-19: personal details go 30 days after submission,
  // whatever the status; the sale stays. OLDREF22 was submitted 2026-09-01,
  // so the reads above have already redacted it — this checks what they left.
  res = await worker.fetch(access('https://work.masterroachi.com/work/api/orders'), shopEnv);
  body = await res.json();
  const redacted = body.orders.find((o) => o.ref === 'OLDREF22');
  check(
    'an order over 30 days old loses its personal details',
    redacted?.name === '' && redacted?.email === '' && redacted?.address === '' && redacted?.phone === '' &&
      redacted?.address1 === null && redacted?.zip === null && !!redacted?.redacted_at,
    JSON.stringify(redacted),
  );
  check(
    'and keeps the sale',
    redacted?.product === 'Roachi Shirt' && redacted?.size === 'M' && redacted?.price === 'R500' && redacted?.status === 'dismissed',
    JSON.stringify(redacted),
  );
  check(
    'a recent order keeps its details',
    body.orders.find((o) => o.ref === d1Ref)?.name === 'D1 Buyer',
    JSON.stringify(body.orders.find((o) => o.ref === d1Ref)),
  );

  // The cron does the same on its own, without GITHUB_TOKEN.
  ordersDb.sqlite.prepare(
    "update orders set created_at = '2026-01-01T00:00:00.000Z' where ref = ?",
  ).run(d1Ref);
  const waited = [];
  await worker.scheduled({ scheduledTime: Date.now(), cron: '10 2 * * *' }, shopEnv, {
    waitUntil: (promise) => waited.push(promise),
    passThroughOnException: () => {},
  });
  await Promise.all(waited);
  const cronned = ordersDb.sqlite.prepare('select * from orders where ref = ?').get(d1Ref);
  check('the daily cron redacts too', cronned.name === '' && !!cronned.redacted_at, JSON.stringify(cronned));


  // --- sending to Printful -------------------------------------------------
  //
  // Printful faked at the fetch boundary. What matters: a draft is created
  // once and only for a Paid order, the variant is found by size and refused
  // when colour would be a guess, and the status comes back on the next read.
  const realFetch = globalThis.fetch;
  const printfulCalls = [];
  let variants = [
    { id: 555, variant_id: 4012, size: 'L', color: 'Black Heather' },
    { id: 556, variant_id: 4011, size: 'M', color: 'Black Heather' },
  ];
  let remote = { id: 9001, status: 'draft', shipments: [] };
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    if (!url.startsWith('https://api.printful.com')) return realFetch(input, init);
    printfulCalls.push({ url, method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body) : null });
    const reply = (result) => new Response(JSON.stringify({ code: 200, result }), { status: 200 });
    if (url.includes('/store/products/')) return reply({ sync_variants: variants });
    if (url.endsWith('/shipping/rates')) {
      return reply([
        { id: 'STANDARD', name: 'Flat Rate (Estimated delivery: 7–14 business days)', rate: '12.49', currency: 'USD', minDeliveryDays: 7, maxDeliveryDays: 14 },
        { id: 'EXPRESS', name: 'Express', rate: '31.20', currency: 'USD' },
      ]);
    }
    if (url.endsWith('/orders') && init.method === 'POST') return reply(remote);
    if (url.includes('/orders/9001')) return reply(remote);
    return new Response(JSON.stringify({ code: 404, error: { message: 'Not found' } }), { status: 404 });
  };

  const printfulEnv = { ...shopEnv, PRINTFUL_TOKEN: 'pf-test' };
  const sendIt = async (ref, recipient, useEnv = printfulEnv) => {
    const response = await worker.fetch(
      new Request('https://work.masterroachi.com/work/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-access-jwt-assertion': 'stub-jwt' },
        body: JSON.stringify({ action: 'send', ref, recipient }),
      }),
      useEnv,
    );
    return { status: response.status, body: await response.json() };
  };
  const markIn = async (ref, status) => {
    const response = await worker.fetch(
      new Request('https://work.masterroachi.com/work/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-access-jwt-assertion': 'stub-jwt' },
        body: JSON.stringify({ action: 'status', ref, status }),
      }),
      printfulEnv,
    );
    return { status: response.status, body: await response.json() };
  };
  const address = { name: 'Send Buyer', address1: '4 Test Road', city: 'Cape Town', zip: '8001', country_code: 'za' };

  const sendRef = seed({ name: 'Send Buyer', size: 'L' });

  let sent = await sendIt(sendRef, address, shopEnv);
  check('sending without PRINTFUL_TOKEN is refused', sent.status === 503, JSON.stringify(sent));
  sent = await sendIt(sendRef, address);
  check('a Received order cannot be sent', sent.status === 409 && printfulCalls.length === 0, JSON.stringify(sent));

  await markIn(sendRef, 'paid');
  sent = await sendIt(sendRef, { ...address, city: '' });
  check('an incomplete address is refused before Printful is asked', sent.status === 400 && printfulCalls.length === 0, JSON.stringify(sent));

  sent = await sendIt(sendRef, address);
  const created = printfulCalls.find((c) => c.method === 'POST');
  check('a Paid order is sent', sent.status === 200 && sent.body.order?.printful_id === 9001, JSON.stringify(sent));
  check('as a draft — no confirm', created && !('confirm' in created.body) && !created.url.includes('confirm'), JSON.stringify(created));
  check(
    'with the variant for its size, our reference, and the country upper-cased',
    created?.body.items[0].sync_variant_id === 555 && created?.body.external_id === sendRef &&
      created?.body.recipient.country_code === 'ZA',
    JSON.stringify(created?.body),
  );
  check('and the status is recorded', sent.body.order?.printful_status === 'draft' && !!sent.body.order?.sent_at, JSON.stringify(sent.body.order));

  sent = await sendIt(sendRef, address);
  check('sending twice is refused', sent.status === 409 && printfulCalls.filter((c) => c.method === 'POST').length === 1, JSON.stringify(sent));

  const back = await markIn(sendRef, 'received');
  check('an order in Printful cannot go back to Received', back.status === 409, JSON.stringify(back));

  remote = { id: 9001, status: 'fulfilled', shipments: [{ carrier: 'DHL', tracking_number: 'TRK1', tracking_url: 'https://track/TRK1' }] };
  res = await worker.fetch(access('https://work.masterroachi.com/work/api/orders'), printfulEnv);
  body = await res.json();
  const shipped = body.orders.find((o) => o.ref === sendRef);
  check(
    'reading the page brings back status and tracking, and marks it fulfilled',
    shipped?.status === 'fulfilled' && shipped?.tracking_number === 'TRK1' && shipped?.carrier === 'DHL' && !!shipped?.fulfilled_at,
    JSON.stringify(shipped),
  );
  const asked = printfulCalls.length;
  await worker.fetch(access('https://work.masterroachi.com/work/api/orders'), printfulEnv);
  check('a settled order is not asked about again', printfulCalls.length === asked, String(printfulCalls.length - asked));

  // Two colours in one size: the order cannot say which, so nothing is sent.
  variants = [{ id: 701, size: 'M', color: 'Black' }, { id: 702, size: 'M', color: 'White' }];
  const colourRef = seed({ name: 'Colour Buyer', size: 'M' });
  await markIn(colourRef, 'paid');
  sent = await sendIt(colourRef, address);
  check(
    'a size in two colours is refused rather than guessed',
    sent.status === 502 && /more than one colour/.test(sent.body.error ?? '') &&
      ordersDb.sqlite.prepare('select printful_id from orders where ref = ?').get(colourRef).printful_id === null,
    JSON.stringify(sent),
  );
  // With its colour on the order (migration 0024, 17 Nov 2026), it is sent as that colour.
  ordersDb.sqlite.prepare('update orders set color = ? where ref = ?').run('White', colourRef);
  sent = await sendIt(colourRef, address);
  check(
    'an order that names its colour is sent as that colour',
    sent.status === 200 && printfulCalls.filter((c) => c.method === 'POST').at(-1)?.body.items[0].sync_variant_id === 702,
    JSON.stringify(sent),
  );
  ordersDb.sqlite.prepare('update orders set color = ? where ref = ?').run('Oyster', seed({ ref: 'NOCOLOUR', name: 'Odd Colour', size: 'M' }));
  await markIn('NOCOLOUR', 'paid');
  sent = await sendIt('NOCOLOUR', address);
  check('a colour Printful does not make in that size is refused', sent.status === 502 && /in Oyster/.test(sent.body.error ?? ''), JSON.stringify(sent));

  // --- the sale's costs reach the till (25 Dec 2026) ----------------------
  //
  // Once Printful's draft says what it costs, the till is told the printing
  // cost and the artist's share in cents, for Ohana. A till that throws, or one
  // without the method yet, holds up nothing.
  const costCalls = [];
  const costTill = (saleCosts) => ({ ...printfulEnv, TILL: { createPayment: async () => ({ ok: false, error: 'unused' }), saleCosts } });
  remote = { id: 9001, status: 'draft', shipments: [], costs: { currency: 'ZAR', total: '300.00', shipping: '100.00' } };
  const costRef = seed({ ref: 'COSTART', name: 'Cost Buyer', size: 'M' });
  ordersDb.sqlite.prepare('update orders set color = ?, item_amount = 400, artist_share = 0.5 where ref = ?').run('White', costRef);
  await markIn(costRef, 'paid');
  sent = await sendIt(costRef, address, costTill(async (r) => { costCalls.push(r); return { ok: true }; }));
  check(
    'sale costs: after the draft the till hears the printing cost and the artist\'s half of the profit, in cents',
    sent.status === 200 && costCalls.length === 1 && JSON.stringify(costCalls[0]) === JSON.stringify({ project: 'store', ref: costRef, artistCents: 10000, printingCents: 20000, currency: 'ZAR' }),
    JSON.stringify(costCalls),
  );
  const ownRef = seed({ ref: 'COSTOWN', name: 'Own Buyer', size: 'M' });
  ordersDb.sqlite.prepare('update orders set color = ?, item_amount = 400, artist_share = null where ref = ?').run('White', ownRef);
  await markIn(ownRef, 'paid');
  sent = await sendIt(ownRef, address, costTill(async (r) => { costCalls.push(r); return { ok: true }; }));
  check('sale costs: his own work owes the artist a known nothing, 0 and not null', sent.status === 200 && costCalls.at(-1)?.artistCents === 0 && costCalls.at(-1)?.printingCents === 20000, JSON.stringify(costCalls.at(-1)));
  const throwRef = seed({ ref: 'COSTTHROW', name: 'Throw Buyer', size: 'M' });
  ordersDb.sqlite.prepare('update orders set color = ? where ref = ?').run('White', throwRef);
  await markIn(throwRef, 'paid');
  sent = await sendIt(throwRef, address, costTill(async () => { throw new Error('till down'); }));
  check('sale costs: a till that throws does not stop the order being sent', sent.status === 200 && sent.body.order?.printful_id === 9001, JSON.stringify(sent));
  const sentAt = (ref) => ordersDb.sqlite.prepare('select costs_sent_at c from orders where ref = ?').get(ref).c;
  check('sale costs: a yes from the till marks it sent, a throw leaves it unsent', !!sentAt(costRef) && !!sentAt(ownRef) && sentAt(throwRef) === null, '');
  const refuseRef = seed({ ref: 'COSTREFUSE', name: 'Refuse Buyer', size: 'M' });
  ordersDb.sqlite.prepare('update orders set color = ? where ref = ?').run('White', refuseRef);
  await markIn(refuseRef, 'paid');
  sent = await sendIt(refuseRef, address, costTill(async () => ({ ok: false, error: 'no payment for this order' })));
  check('sale costs: a refusal leaves it unsent, and keeps the till\'s answer', sent.status === 200 && sentAt(refuseRef) === null && ordersDb.sqlite.prepare('select sale_refused r from orders where ref = ?').get(refuseRef).r === 'no payment for this order', '');
  // Paid through the till: these have PayFast's payment id. A hand-marked one has none.
  const handRef = seed({ ref: 'COSTHAND', name: 'Hand Buyer', size: 'M' });
  ordersDb.sqlite.prepare("update orders set status = 'paid', item_cost = 200 where ref = ?").run(handRef);
  for (const r of [costRef, ownRef, throwRef, refuseRef]) ordersDb.sqlite.prepare('update orders set pf_payment_id = ? where ref = ?').run(`pf-${r}`, r);
  // The orders page sends again whatever the till has not said yes to.
  const resent = [];
  res = await worker.fetch(access('https://work.masterroachi.com/work/api/orders'), costTill(async (r) => { resent.push(r.ref); return { ok: true }; }));
  check(
    'sale costs: the orders page resends the unsent ones, never a refused or a hand-paid one',
    res.status === 200 && JSON.stringify(resent) === JSON.stringify([throwRef]) && sentAt(throwRef) && sentAt(refuseRef) === null && sentAt(handRef) === null,
    JSON.stringify(resent),
  );
  // A full refund, marked by him.
  const refunds = [];
  const refundTill = { ...printfulEnv, TILL: { createPayment: async () => ({ ok: false, error: 'unused' }), saleCosts: async () => ({ ok: true }), saleRefunded: async (r) => { refunds.push(r); return { ok: true }; } } };
  const refundIt = async (ref, useEnv = refundTill) => {
    const response = await worker.fetch(
      new Request('https://work.masterroachi.com/work/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-access-jwt-assertion': 'stub-jwt' },
        body: JSON.stringify({ action: 'refund', ref }),
      }),
      useEnv,
    );
    return { status: response.status, body: await response.json() };
  };
  const unpaidRef = seed({ ref: 'COSTUNPAID', name: 'Unpaid Buyer', size: 'M' });
  let refunded = await refundIt(unpaidRef);
  check('refund: an unpaid order cannot be refunded', refunded.status === 409 && refunds.length === 0, JSON.stringify(refunded));
  refunded = await refundIt(costRef);
  check(
    'refund: a paid order is marked refunded today and the till told',
    refunded.status === 200 && /^\d{4}-\d{2}-\d{2}$/.test(refunded.body.order?.refunded_on ?? '') &&
      refunds.length === 1 && refunds[0].ref === costRef && refunds[0].refundedOn === refunded.body.order.refunded_on && refunds[0].project === 'store',
    JSON.stringify({ refunded, refunds }),
  );
  ordersDb.sqlite.prepare("update orders set refunded_on = '2026-01-01', refund_sent_at = null where ref = ?").run(costRef);
  refunded = await refundIt(costRef, printfulEnv);
  check('refund: the first day stands, and with no till it stays unsent', refunded.body.order?.refunded_on === '2026-01-01' && ordersDb.sqlite.prepare('select refund_sent_at r from orders where ref = ?').get(costRef).r === null, JSON.stringify(refunded));
  const noSendRef = seed({ ref: 'COSTNOSEND', name: 'No Send Buyer', size: 'M' });
  ordersDb.sqlite.prepare('update orders set color = ? where ref = ?').run('White', noSendRef);
  await markIn(noSendRef, 'paid');
  await refundIt(noSendRef);
  const postsBefore = printfulCalls.filter((c) => c.method === 'POST').length;
  sent = await sendIt(noSendRef, address);
  check('refund: a refunded order cannot be sent to Printful', sent.status === 409 && printfulCalls.filter((c) => c.method === 'POST').length === postsBefore, JSON.stringify(sent));
  res = await worker.fetch(access('https://work.masterroachi.com/work/api/orders'), refundTill);
  check('refund: the orders page resends an unsent refund', refunds.at(-1)?.refundedOn === '2026-01-01' && !!ordersDb.sqlite.prepare('select refund_sent_at r from orders where ref = ?').get(costRef).r, JSON.stringify(refunds.at(-1)));
  remote = { id: 9001, status: 'draft', shipments: [] };

  // --- quote, checkout, and PayFast's notification ------------------------
  //
  // His ruling, 2026-10-19: delivery quoted live, paid at PayFast's checkout.
  // The amounts are the Worker's own — L is $16, so R280 at 17.5 rounded up
  // to R10; Printful's cheapest rate, $12.49, is R220; R500 in all.
  variants = [
    { id: 555, variant_id: 4012, size: 'L', color: 'Black Heather' },
    { id: 556, variant_id: 4011, size: 'M', color: 'Black Heather' },
  ];
  const where = { address1: '5 Long St', city: 'Cape Town', zip: '8001', country_code: 'ZA' };
  const postTo = (route, payload, useEnv) =>
    worker.fetch(
      new Request(`https://masterroachi.com${route}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-visitor': '{"scheme":"https"}' },
        body: JSON.stringify(payload),
      }),
      useEnv,
    );

  res = await postTo('/api/quote', { productId: '464722916', size: 'L', address: where }, printfulEnv);
  body = await res.json();
  check(
    'a quote is the item, the cheapest delivery, and their sum',
    body.quote?.item === 280 && body.quote?.delivery === 220 && body.quote?.total === 500 && body.quote?.method.id === 'STANDARD',
    JSON.stringify(body),
  );
  const ratesCall = printfulCalls.filter((c) => c.url.endsWith('/shipping/rates')).at(-1);
  check(
    'asked of Printful in USD, by catalogue variant',
    ratesCall?.body.currency === 'USD' && ratesCall?.body.items[0].variant_id === 4012 && ratesCall?.body.recipient.country_code === 'ZA',
    JSON.stringify(ratesCall?.body),
  );
  res = await postTo('/api/quote', { productId: '464722916', size: 'L', address: { ...where, zip: '' } }, printfulEnv);
  check('a quote without a postal code is refused', res.status === 400, String(res.status));
  res = await postTo('/api/quote', { productId: '999', size: 'L', address: where }, printfulEnv);
  check('a quote for no such product is a 404', res.status === 404, String(res.status));
  // Taken off sale (content/store/withdrawn.json, 27 Dec 2026): still in the
  // catalogue, refused at the till.
  res = await postTo('/api/quote', { productId: '493058227', size: 'A2 (42×59.4 cm)', address: where }, printfulEnv);
  check('a quote for a product taken off sale is refused as gone', res.status === 410, String(res.status));
  res = await postTo('/api/checkout', { productId: '493058227', size: 'A2 (42×59.4 cm)', address: where }, printfulEnv);
  check('checkout refuses a product taken off sale', res.status >= 400 && res.status !== 500, String(res.status));

  // A product in two colours (the Marci Tee, black and white): the quote needs
  // the colour, and finds the variant by it. Until 17 Nov 2026 every quote for
  // one of these failed, because the size alone matched two variants.
  variants = [
    { id: 801, variant_id: 5011, size: 'M', color: 'Black' },
    { id: 802, variant_id: 5012, size: 'M', color: 'White' },
  ];
  res = await postTo('/api/quote', { productId: '493062186', size: 'M', address: where }, printfulEnv);
  body = await res.json();
  check('a two-colour quote without a colour asks which', res.status === 400 && /colour/i.test(body.error ?? ''), JSON.stringify(body));
  res = await postTo('/api/quote', { productId: '493062186', size: 'M', color: 'White', address: where }, printfulEnv);
  body = await res.json();
  check(
    'with the colour, it is quoted for that variant',
    res.status === 200 && !!body.quote && printfulCalls.filter((c) => c.url.endsWith('/shipping/rates')).at(-1)?.body.items[0].variant_id === 5012,
    JSON.stringify(body),
  );
  res = await postTo('/api/quote', { productId: '493062186', size: 'M', color: 'Mauve', address: where }, printfulEnv);
  check('a colour the product does not come in is a 404', res.status === 404, String(res.status));
  variants = [
    { id: 555, variant_id: 4012, size: 'L', color: 'Black Heather' },
    { id: 556, variant_id: 4011, size: 'M', color: 'Black Heather' },
  ];

  const buyerPay = { product: 'Roachi Shirt', productId: '464722916', size: 'L', name: 'Pay Buyer Smith', email: 'pay@example.com', address: where, page: '/store/roachi-shirt/' };
  res = await postTo('/api/checkout', buyerPay, printfulEnv);
  check('checkout without the till is not switched on', res.status === 503, String(res.status));

  // --- the one till: checkout through pay.masterroachi.com ------------------
  //
  // pay signs the form and owns the notify address. The store still works out
  // every amount and stores the order first; pay is told the amount, never
  // asked for it.
  const tillCalls = [];
  let tillAnswer = { ok: true, action: 'https://www.payfast.co.za/eng/process', fields: [['merchant_id', '1'], ['m_payment_id', 'o.X'], ['signature', 'abc']] };
  const fakeTill = { async createPayment(req) { tillCalls.push(req); if (tillAnswer instanceof Error) throw tillAnswer; return tillAnswer; } };
  const tillEnv = { ...printfulEnv, TILL: fakeTill };

  res = await postTo('/api/checkout', { ...buyerPay, total: 1 }, tillEnv);
  body = await res.json();
  const tillRef = body.ref;
  const tillReq = tillCalls.at(-1);
  check('through the till, no PayFast secrets are needed here', res.status === 200, String(res.status));
  check(
    'pay is asked for the Worker\'s amount, in cents, for the stored order',
    tillReq?.project === 'store' && tillReq?.ref === tillRef && tillReq?.amountCents === 50000 &&
      ordersDb.sqlite.prepare('select total from orders where ref = ?').get(tillRef)?.total === 500,
    JSON.stringify(tillReq),
  );
  check(
    'with the way back and the buyer, and no notify address of ours',
    tillReq?.returnUrl === `https://masterroachi.com/store/thank-you/?ref=${tillRef}` && tillReq?.cancelUrl === 'https://masterroachi.com/store/roachi-shirt/' &&
      tillReq?.email === 'pay@example.com' && tillReq?.nameFirst === 'Pay' && tillReq?.nameLast === 'Buyer Smith' && !('notifyUrl' in tillReq),
    JSON.stringify(tillReq),
  );
  check('and the browser gets pay\'s form as it is', body.action === 'https://www.payfast.co.za/eng/process' && body.fields?.at(-1)?.[0] === 'signature', JSON.stringify(body));

  const tillRow = () => ordersDb.sqlite.prepare('select * from orders where ref = ?').get(tillRef);
  check(
    'the order is stored before pay, with every amount and the address in fields',
    tillRow()?.total === 500 && tillRow()?.item_amount === 280 && tillRow()?.shipping_amount === 220 &&
      tillRow()?.shipping_method === 'STANDARD' && tillRow()?.status === 'received' && tillRow()?.zip === '8001',
    JSON.stringify(tillRow()),
  );

  // The colour is stored with the order and named to pay.
  variants = [
    { id: 801, variant_id: 5011, size: 'M', color: 'Black' },
    { id: 802, variant_id: 5012, size: 'M', color: 'White' },
  ];
  res = await postTo('/api/checkout', { ...buyerPay, product: 'Marci Tee', productId: '493062186', size: 'M', color: 'White', page: '/store/marci-tee/' }, tillEnv);
  body = await res.json();
  check(
    'a two-colour checkout stores its colour and names it to pay',
    res.status === 200 && ordersDb.sqlite.prepare('select color from orders where ref = ?').get(body.ref)?.color === 'White' &&
      tillCalls.at(-1)?.itemName === 'Marci Tee (M, White)',
    JSON.stringify({ body, itemName: tillCalls.at(-1)?.itemName }),
  );
  res = await postTo('/api/checkout', { ...buyerPay, product: 'Marci Tee', productId: '493062186', size: 'M' }, tillEnv);
  check('and without a colour it is refused before anything is stored', res.status === 400, String(res.status));
  variants = [
    { id: 555, variant_id: 4012, size: 'L', color: 'Black Heather' },
    { id: 556, variant_id: 4011, size: 'M', color: 'Black Heather' },
  ];

  tillAnswer = { ok: true, action: 'https://sandbox.payfast.co.za/eng/process', fields: [] };
  res = await postTo('/api/checkout', { ...buyerPay, total: 1 }, tillEnv);
  check('a form pointed at PayFast\'s sandbox is refused: live only', res.status === 502, String(res.status));
  tillAnswer = { ok: true, action: 'https://evil.example/eng/process', fields: [] };
  res = await postTo('/api/checkout', { ...buyerPay, total: 1 }, tillEnv);
  check('a form pointed anywhere but PayFast is refused', res.status === 502, String(res.status));
  tillAnswer = { ok: false, error: 'refused' };
  res = await postTo('/api/checkout', { ...buyerPay, total: 1 }, tillEnv);
  check('a refusal from pay is a 502, not a form', res.status === 502, String(res.status));
  tillAnswer = new Error('binding down');
  res = await postTo('/api/checkout', { ...buyerPay, total: 1 }, tillEnv);
  check('pay being unreachable is a 502, not a crash', res.status === 502, String(res.status));

  // --- pay's word that it was paid: Orders.markPaid -------------------------
  const ordersRpcBundle = path.join(os.tmpdir(), 'master-roachi-orders-rpc-bundle.mjs');
  execFileSync(
    'npx',
    ['esbuild', 'worker/orders.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${ordersRpcBundle}`],
    { stdio: 'pipe', shell: true },
  );
  const { markOrderPaid } = await import(pathToFileURL(ordersRpcBundle).href);
  const notice = (over = {}) => ({ ref: tillRef, pfPaymentId: '2200011', grossCents: 50000, feeCents: 1150, paidAt: '2026-11-10T10:00:00.000Z', ...over });

  let paidResult = await markOrderPaid(ordersDb, notice({ ref: 'NOSUCHREF' }));
  check('an unknown order is refused, not retried', paidResult.ok === false && paidResult.retry === false, JSON.stringify(paidResult));
  paidResult = await markOrderPaid(ordersDb, notice({ grossCents: 49999 }));
  check('a gross that is not the order\'s total is refused, not retried', paidResult.ok === false && paidResult.retry === false && tillRow().status === 'received', JSON.stringify(paidResult));
  paidResult = await markOrderPaid(ordersDb, notice({ ref: 'bad ref!' }));
  check('a malformed notice is refused', paidResult.ok === false && paidResult.retry === false, JSON.stringify(paidResult));
  paidResult = await markOrderPaid(ordersDb, notice());
  check(
    'pay\'s notice marks the order Paid',
    paidResult.ok === true && tillRow().status === 'paid' && tillRow().pf_payment_id === '2200011' && tillRow().paid_at === '2026-11-10T10:00:00.000Z',
    JSON.stringify(tillRow()),
  );
  paidResult = await markOrderPaid(ordersDb, notice({ paidAt: '2026-11-11T00:00:00.000Z' }));
  check('the same notice again is recorded already, and changes nothing', paidResult.ok === true && tillRow().paid_at === '2026-11-10T10:00:00.000Z', JSON.stringify(tillRow()));
  paidResult = await markOrderPaid(ordersDb, notice({ pfPaymentId: '9999999' }));
  check('a second payment for a paid order is his to sort out', paidResult.ok === false && paidResult.retry === false && tillRow().pf_payment_id === '2200011', JSON.stringify(paidResult));
  ordersDb.sqlite.prepare("update orders set status = 'fulfilled' where ref = ?").run(tillRef);
  await markOrderPaid(ordersDb, notice());
  check('a repeated notice does not move a fulfilled order back', tillRow().status === 'fulfilled', tillRow().status);
  paidResult = await markOrderPaid(undefined, notice());
  check('no database is retried', paidResult.ok === false && paidResult.retry === true, JSON.stringify(paidResult));
  ordersDb.broken = true;
  let threw = false;
  try { await markOrderPaid(ordersDb, notice()); } catch { threw = true; }
  ordersDb.broken = false;
  check('a D1 failure throws, so pay answers PayFast 5xx and it retries', threw, String(threw));
  fs.rmSync(ordersRpcBundle, { force: true });

  // --- the contact form: /api/enquiry -----------------------------------------
  //
  // Checked here, handed to the CRM's Leads entrypoint, and nothing kept.
  {
    const leadCalls = [];
    let leadAnswer = { ok: true };
    const fakeLeads = { async createEnquiry(e) { leadCalls.push(e); if (leadAnswer instanceof Error) throw leadAnswer; return leadAnswer; } };
    const enqEnv = { ENQUIRIES: 'on', LEADS: fakeLeads, TURNSTILE_SECRET: 'ts-secret', TURNSTILE_SITE_KEY: 'ts-key' };
    let human = true;
    const verifyCalls = [];
    const before = globalThis.fetch;
    globalThis.fetch = async (input, init = {}) => {
      if (String(input).startsWith('https://challenges.cloudflare.com/turnstile/v0/siteverify')) {
        verifyCalls.push(String(init.body));
        return new Response(JSON.stringify({ success: human }), { status: 200 });
      }
      return before(input, init);
    };
    const enq = (payload, useEnv = enqEnv, method = 'POST') =>
      worker.fetch(
        new Request('https://masterroachi.com/api/enquiry', {
          method,
          headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9' },
          ...(method === 'POST' ? { body: JSON.stringify(payload) } : {}),
        }),
        useEnv,
      );
    const good = {
      enquiryId: '0b8f3c1e-2a4d-4f6b-9c7e-1d2e3f4a5b6c',
      name: 'Thandi Ndlovu', business: 'Ndlovu Bakery', email: 'thandi@example.com',
      phone: '082 123 4567', website: 'https://example.com', message: 'A one-page site, please.',
      marketing: false, token: 'tok',
    };

    let r = await enq(null, {}, 'GET');
    let b = await r.json();
    check('enquiries: off by default, and says so without a key', b.configured === false && !('siteKey' in b), JSON.stringify(b));
    r = await enq(null, { ...enqEnv, ENQUIRIES: 'off' }, 'GET');
    check('enquiries: the flag off is off, even with everything bound', (await r.json()).configured === false, '');
    r = await enq(null, enqEnv, 'GET');
    b = await r.json();
    check('enquiries: on, it gives the form its public key', b.configured === true && b.siteKey === 'ts-key', JSON.stringify(b));
    r = await enq(good, { ...enqEnv, LEADS: undefined });
    check('enquiries: a post while off is refused, nothing sent', r.status === 503 && leadCalls.length === 0, String(r.status));

    r = await enq(good);
    b = await r.json();
    const sent = leadCalls.at(-1);
    check('enquiries: a good enquiry goes to the CRM', r.status === 200 && b.sent === true && leadCalls.length === 1, JSON.stringify(b));
    check(
      'enquiries: with its id, its fields, and consent not given',
      sent?.enquiryId === good.enquiryId && sent?.business === 'Ndlovu Bakery' && sent?.phone === '082 123 4567' &&
        sent?.consent?.version === 'web-v1' && sent?.consent?.given === false && !!sent?.consent?.at && sent?.source === 'masterroachi.com/hire',
      JSON.stringify(sent),
    );
    check('enquiries: Turnstile is asked, with the secret and the sender', verifyCalls.at(-1)?.includes('secret=ts-secret') && verifyCalls.at(-1)?.includes('remoteip=203.0.113.9'), verifyCalls.at(-1));
    await enq({ ...good, marketing: true });
    check('enquiries: the box ticked is consent given', leadCalls.at(-1)?.consent?.given === true, '');
    await enq({ ...good, phone: '', website: '' });
    check('enquiries: empty optional fields are left out', !('phone' in leadCalls.at(-1)) && !('website' in leadCalls.at(-1)), JSON.stringify(leadCalls.at(-1)));

    const n = leadCalls.length;
    for (const [label, payload] of [
      ['no message', { ...good, message: '' }],
      ['a bad email', { ...good, email: 'not-an-email' }],
      ['a website that is not http', { ...good, website: 'javascript:alert(1)' }],
      ['a message over 2,000 characters', { ...good, message: 'x'.repeat(2001) }],
      ['no id', { ...good, enquiryId: '' }],
      ['an id that is not a lowercase UUID', { ...good, enquiryId: 'ABC' }],
      ['no Turnstile token', { ...good, token: '' }],
    ]) {
      r = await enq(payload);
      check(`enquiries: ${label} is refused`, r.status === 400, String(r.status));
    }
    human = false;
    r = await enq(good);
    check('enquiries: a failed Turnstile check is refused', r.status === 400, String(r.status));
    human = true;
    check('enquiries: nothing refused reached the CRM', leadCalls.length === n, String(leadCalls.length));

    r = await enq({ ...good, nickname: 'bot' });
    check('enquiries: the hidden field filled is thanked and dropped', r.status === 200 && leadCalls.length === n, String(leadCalls.length));

    leadAnswer = { ok: false, retry: true, error: 'dnc down' };
    r = await enq(good);
    check('enquiries: the CRM asking for a retry is a 502', r.status === 502, String(r.status));
    leadAnswer = { ok: false, retry: false, error: 'refused' };
    r = await enq(good);
    check('enquiries: the CRM refusing is a 400', r.status === 400, String(r.status));
    leadAnswer = new Error('D1 down');
    r = await enq(good);
    check('enquiries: the CRM throwing is a 502, not a crash', r.status === 502, String(r.status));
    globalThis.fetch = before;
  }

  globalThis.fetch = realFetch;

  // --- when the store was last checked --------------------------------------
  //
  // A sync that finds nothing new commits nothing, so the catalogue's own date
  // never moved and the stale warning never cleared. The last check is in D1.
  res = await worker.fetch(access('https://work.masterroachi.com/work/api/store-sync'), shopEnv);
  body = await res.json();
  check('with no sync yet, nothing has been checked', body.checkedAt === null, JSON.stringify(body));
  ordersDb.sqlite.prepare("insert into store_syncs (synced_at, changed, products) values ('2026-10-19T10:00:00.000Z', 0, 1)").run();
  ordersDb.sqlite.prepare("insert into store_syncs (synced_at, changed, products) values ('2026-10-19T12:00:00.000Z', 0, 1)").run();
  res = await worker.fetch(access('https://work.masterroachi.com/work/api/store-sync'), shopEnv);
  body = await res.json();
  check('the last check is the latest sync, changed or not', body.checkedAt === '2026-10-19T12:00:00.000Z', JSON.stringify(body));

  res = await worker.fetch(get('https://masterroachi.com/work/store/'), env);
  check(
    '/work/store redirects to Shop, on work.',
    res.status === 301 && res.headers.get('location') === 'https://work.masterroachi.com/work/shop/',
    `${res.status} ${res.headers.get('location')}`,
  );
}

// --- a refunded order is no one's work -----------------------------------
{
  const paidUnsent = { status: 'paid', printful_id: null, printful_status: null, redacted_at: null };
  const draft = { status: 'paid', printful_id: 7, printful_status: 'draft', redacted_at: null };
  check('waiting: paid and unsent is waiting, refunded is not', orderWaitingLib.orderWaiting(paidUnsent) && !orderWaitingLib.orderWaiting({ ...paidUnsent, refunded_on: '2026-12-25' }), '');
  check('waiting: a refunded Printful draft is not waiting', orderWaitingLib.orderWaiting(draft) && !orderWaitingLib.orderWaiting({ ...draft, refunded_on: '2026-12-25' }), '');
  check('primary: paid and unsent offers Send, refunded offers nothing', orderWaitingLib.orderPrimary(paidUnsent, true)?.kind === 'send' && orderWaitingLib.orderPrimary({ ...paidUnsent, refunded_on: '2026-12-25' }, true) === null, '');
}

// --- retired public pages forward to their index ---------------------------
for (const u of ['https://masterroachi.com/projects/the-prospector/', 'https://masterroachi.com/projects/the-prospector', 'https://masterroachi.com/projects/the-prospector/index.html']) {
  res = await worker.fetch(get(u), env);
  check(`retired: ${u} forwards to /projects/`, res.status === 301 && res.headers.get('location') === 'https://masterroachi.com/projects/', `${res.status} ${res.headers.get('location')}`);
}
res = await worker.fetch(get('https://masterroachi.com/projects/the-prospectorx/'), env);
check('retired: a near miss is not forwarded', res.status !== 301, String(res.status));

// --- the poll still works --------------------------------------------------
res = await worker.fetch(get('https://masterroachi.com/api/vote'), { ...env, VOTES: undefined });
body = await res.json();
check('poll endpoint unaffected', res.status === 200 && body.configured === false, JSON.stringify(body));

// A request that came through Access: the header Cloudflare adds.
const viaAccess = (url) =>
  new Request(url, { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } });

// --- the content API -------------------------------------------------------
//
// This one commits to a repository that deploys itself, so the tests that
// matter are the ones about what it REFUSES.

const ghEnv = { ...env, GITHUB_TOKEN: 'ghtok' };
const commits = [];

const ghFetch = async (input, init = {}) => {
  const url = String(input);
  const reply = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { 'content-type': 'application/json' },
    });

  if (url.includes('/contents/notes?')) {
    // A missing directory, which is what notes/ is until the first note. The
    // listing must read as empty rather than failing the whole collection.
    return new Response('{"message":"Not Found"}', {
      status: 404,
      headers: { 'content-type': 'application/json' },
    });
  }
  if (url.includes('/contents/content/writing?')) {
    return reply([
      { name: 'the-road-in.mdx', path: 'content/writing/the-road-in.mdx', sha: 's1', type: 'file' },
      { name: 'notes.txt', path: 'content/writing/notes.txt', sha: 's2', type: 'file' },
    ]);
  }
  if (init.method === 'PUT') {
    const body = JSON.parse(init.body);
    commits.push({ url, ...body });
    return reply({ commit: { sha: 'abc123' } });
  }
  if (url.includes('/contents/content/writing/')) {
    // "Fróm — the road" round-tripped through UTF-8 base64.
    const text = '---\ntitle: Fróm — the road\n---\n\nIt’s a test.';
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    for (const b of bytes) binary += String.fromCharCode(b);
    return reply({ content: btoa(binary), sha: 's1' });
  }
  return new Response('nope', { status: 404 });
};

const preGh = globalThis.fetch;
globalThis.fetch = ghFetch;

res = await worker.fetch(get('https://work.masterroachi.com/work/api/content'), ghEnv);
check(
  'content API without Access serves the 404 page',
  (await res.text()) === '404 page',
  String(res.status),
);

res = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/content?collection=writing'), env);
body = await res.json();
check(
  'no GitHub token answers configured:false',
  res.status === 200 && body.configured === false,
  JSON.stringify(body),
);

res = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/content?collection=writing'), ghEnv);
body = await res.json();
check(
  'listing returns only .mdx posts',
  body.files?.length === 1 && body.files[0].path === 'content/writing/the-road-in.mdx',
  JSON.stringify(body.files),
);

// --- the path guard, which is the whole security story here ---------------
for (const bad of [
  '.github/workflows/play-data.yml',
  'content/writing/../../.github/workflows/x.mdx',
  'content/writing/UPPER.mdx',
  'content/writing/post.md',
  'wrangler.jsonc',
  'content/writing/nested/post.mdx',
]) {
  res = await worker.fetch(
    viaAccess(`https://work.masterroachi.com/work/api/content?collection=writing&path=${encodeURIComponent(bad)}`),
    ghEnv,
  );
  check(`read refuses ${bad}`, res.status === 400, String(res.status));
}

res = await worker.fetch(
  viaAccess(
    'https://work.masterroachi.com/work/api/content?collection=writing&path=content/writing/the-road-in.mdx',
  ),
  ghEnv,
);
body = await res.json();
check(
  'a post round-trips non-ASCII intact',
  body.file?.text.includes('Fróm — the road') && body.file.text.includes('It’s a test.'),
  JSON.stringify(body.file?.text),
);

// --- writing ---------------------------------------------------------------
const postContent = (payload, url = 'https://work.masterroachi.com/work/api/content') =>
  new Request(url, {
    method: 'POST',
    headers: { 'cf-access-jwt-assertion': 'stub-jwt', 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });

res = await worker.fetch(
postContent(
  { collection: 'writing', path: '.github/workflows/evil.yml', text: 'jobs:' }),
  ghEnv,
);
check('write refuses a workflow path', res.status === 400, String(res.status));

res = await worker.fetch(
postContent({ collection: 'writing', text: '   ' }), ghEnv);
check('write refuses an empty body', res.status === 400, String(res.status));

res = await worker.fetch(
postContent({ collection: 'writing', title: '!!!', text: 'something' }), ghEnv);
check('write refuses a title that slugifies to nothing', res.status === 400, String(res.status));

commits.length = 0;
res = await worker.fetch(
postContent({
    collection: 'writing',
    title: 'A Néw Post — part [skip ci] two',
    text: '---\ntitle: x\n---\n\nBody.',
  }),
  ghEnv,
);
body = await res.json();
check(
  'a new post is named from its title',
  body.saved === true && body.path === 'content/writing/a-new-post-part-skip-ci-two.mdx',
  JSON.stringify(body),
);
check(
  'the commit message cannot skip its own deploy',
  commits.length === 1 && !/\[skip ci\]|\[ci skip\]/i.test(commits[0].message),
  JSON.stringify(commits[0]?.message),
);
check(
  'a new post is sent without a sha',
  commits[0].sha === undefined,
  JSON.stringify(Object.keys(commits[0])),
);

commits.length = 0;
res = await worker.fetch(
postContent({
    collection: 'writing',
    path: 'content/writing/the-road-in.mdx',
    text: 'edited',
    sha: 's1',
  }),
  ghEnv,
);
check(
  'an edit carries the sha it was loaded with',
  commits[0]?.sha === 's1' && commits[0].message === 'Update the-road-in.mdx',
  JSON.stringify(commits[0]),
);

globalThis.fetch = async (input, init = {}) =>
  init.method === 'PUT'
    ? new Response('{}', { status: 409 })
    : ghFetch(input, init);
res = await worker.fetch(
postContent({
    collection: 'writing',
    path: 'content/writing/the-road-in.mdx',
    text: 'x',
    sha: 'stale',
  }),
  ghEnv,
);
check('a stale sha reports a conflict, not a 500', res.status === 409, String(res.status));

// --- drafts, which must never reach the public repository ------------------
{
  const draftDb = sqliteD1();
  const draftEnv = { ...ghEnv, DB: draftDb };
  const url = 'https://work.masterroachi.com/work/api/content?collection=writing';
  const rows = () => draftDb.sqlite.prepare('select path, text, sha from drafts').all();
  const calls = [];
  let live = {}; // what GitHub holds: path → sha
  let failDelete = false;
  globalThis.fetch = async (input, init = {}) => {
    const reply = (data, status = 200) => new Response(JSON.stringify(data), { status });
    const file = decodeURI(String(input).split('/contents/')[1] ?? '').split('?')[0];
    const method = init.method ?? 'GET';
    if (method !== 'GET') calls.push({ method, file, ...JSON.parse(init.body) });
    if (method === 'PUT') {
      const { sha } = JSON.parse(init.body);
      if ((live[file] ?? undefined) !== sha) return reply({}, 422);
      live[file] = 'blob-new';
      return reply({ commit: { sha: 'c1' } });
    }
    if (method === 'DELETE') {
      if (failDelete) return reply({}, 409);
      delete live[file];
      return reply({ commit: { sha: 'c2' } });
    }
    if (file === 'content/writing') return reply(Object.entries(live).map(([path, sha]) => ({ name: path.split('/').pop(), path, sha, type: 'file' })));
    return live[file] ? reply({ content: btoa('---\ntitle: x\n---\n'), sha: live[file] }) : reply({}, 404);
  };
  const save = async (payload) => {
    const response = await worker.fetch(postContent({ collection: 'writing', ...payload }), draftEnv);
    return { status: response.status, ...(await response.json()) };
  };
  const path = 'content/writing/secret.mdx';
  const DRAFT = '---\ntitle: Secret\ndraft: true\n---\n\nPrivate wörds.';
  const LIVE = '---\ntitle: Secret\n---\n\nPrivate wörds.';

  let r = await save({ title: 'Secret', text: DRAFT });
  check('a new draft is a row and nothing is sent to GitHub', r.saved && r.draft && r.path === path && rows().length === 1 && calls.length === 0, JSON.stringify({ r, calls }));

  r = await save({ path, text: DRAFT.replace('true', '"true"') + ' More.', sha: rows()[0].sha });
  check('a quoted draft flag is still a draft', r.saved && r.draft && calls.length === 0 && rows()[0].text.endsWith('More.'), JSON.stringify({ r, calls }));

  r = await save({ path, text: DRAFT, sha: 'old' });
  check('a stale draft save is a conflict', r.status === 409 && rows()[0].text.endsWith('More.'), JSON.stringify(r));
  r = await save({ title: 'Secret', text: DRAFT });
  check('a new draft never lands on an old one', r.status === 409, JSON.stringify(r));

  let got = await (await worker.fetch(viaAccess(url), draftEnv)).json();
  check('the list has the draft, without its words', got.files.length === 1 && got.files[0].path === path && got.files[0].text === undefined, JSON.stringify(got));
  got = await (await worker.fetch(viaAccess(`${url}&path=${path}`), draftEnv)).json();
  check('a draft reads back whole', got.file.text.includes('wörds') && got.file.sha === rows()[0].sha, JSON.stringify(got));
  got = await worker.fetch(get(`${url}&path=${path}`), draftEnv);
  check('a draft without Access is the 404 page', (await got.text()) === '404 page');

  live[path] = 'someone-elses';
  r = await save({ path, text: LIVE, sha: rows()[0].sha });
  check('a refused publish keeps the draft', r.status === 409 && rows().length === 1, JSON.stringify(r));
  live = {};
  calls.length = 0;
  r = await save({ path, text: LIVE, sha: rows()[0].sha });
  check('publishing commits the file and takes the row out', r.saved && !r.draft && rows().length === 0 && calls.length === 1 && calls[0].method === 'PUT' && calls[0].sha === undefined, JSON.stringify({ r, calls }));

  failDelete = true;
  r = await save({ path, text: DRAFT, sha: 'blob-new' });
  check('a refused hide leaves it published and no row', r.status === 409 && rows().length === 0 && live[path] === 'blob-new', JSON.stringify(r));
  failDelete = false;
  calls.length = 0;
  r = await save({ path, text: DRAFT, sha: 'blob-new' });
  check('hiding keeps the words and deletes the file', r.saved && r.draft && r.commit && rows().length === 1 && !live[path] && calls.length === 1 && calls[0].method === 'DELETE', JSON.stringify({ r, calls }));

  calls.length = 0;
  res = await worker.fetch(postContent({ collection: 'writing', title: 'No database', text: DRAFT }), ghEnv);
  check('with no database a draft is refused, not committed', res.status === 502 && calls.length === 0, String(res.status));
}

globalThis.fetch = preGh;

// --- the rebuild button ----------------------------------------------------
//
// It changes what is deployed, so the tests are about who may fire it and
// what it must not do to the history.

const rebuildCalls = [];
globalThis.fetch = async (input, init = {}) => {
  const url = String(input);
  const reply = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { 'content-type': 'application/json' },
    });

  if (url.endsWith('/git/ref/heads/main')) return reply({ object: { sha: 'parent-sha' } });
  if (url.includes('/git/commits/parent-sha')) return reply({ tree: { sha: 'tree-sha' } });
  if (url.endsWith('/git/commits') && init.method === 'POST') {
    rebuildCalls.push({ step: 'commit', ...JSON.parse(init.body) });
    return reply({ sha: 'new-sha' });
  }
  if (url.endsWith('/git/refs/heads/main') && init.method === 'PATCH') {
    rebuildCalls.push({ step: 'ref', ...JSON.parse(init.body) });
    return reply({});
  }
  return new Response('nope', { status: 404 });
};

res = await worker.fetch(
  new Request('https://work.masterroachi.com/work/api/rebuild', { method: 'POST' }),
  ghEnv,
);
check(
  'rebuild without Access serves the 404 page',
  (await res.text()) === '404 page',
  String(res.status),
);

res = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/rebuild'), ghEnv);
check('rebuild refuses GET', res.status === 405, String(res.status));

res = await worker.fetch(
  new Request('https://work.masterroachi.com/work/api/rebuild', {
    method: 'POST',
    headers: { 'cf-access-jwt-assertion': 'stub-jwt' },
  }),
  env,
);
body = await res.json();
check(
  'rebuild with no GitHub token answers configured:false',
  res.status === 200 && body.configured === false,
  JSON.stringify(body),
);

rebuildCalls.length = 0;
res = await worker.fetch(
  new Request('https://work.masterroachi.com/work/api/rebuild', {
    method: 'POST',
    headers: { 'cf-access-jwt-assertion': 'stub-jwt' },
  }),
  ghEnv,
);
body = await res.json();
const made = rebuildCalls.find((c) => c.step === 'commit');
const moved = rebuildCalls.find((c) => c.step === 'ref');

check('rebuild reports the new commit', body.started === true && body.commit === 'new-sha', JSON.stringify(body));
check(
  'the commit reuses the parent tree, so nothing is changed',
  made?.tree === 'tree-sha' && JSON.stringify(made.parents) === JSON.stringify(['parent-sha']),
  JSON.stringify(made),
);
check(
  'the ref is moved without force, so history cannot be rewritten',
  moved?.sha === 'new-sha' && moved.force === false,
  JSON.stringify(moved),
);
check(
  'the rebuild message cannot skip its own build',
  !/\[skip ci\]|\[ci skip\]/i.test(made?.message ?? ''),
  JSON.stringify(made?.message),
);

globalThis.fetch = preGh;

// --- collections, drafts and the version stamp -----------------------------

// The rebuild block restored the real fetch, so the GitHub stub goes back on.
globalThis.fetch = ghFetch;

// Unknown collections cannot be read or written, so a new directory is only
// reachable once lib/collections.ts says so.
res = await worker.fetch(
  viaAccess('https://work.masterroachi.com/work/api/content?collection=secrets'),
  ghEnv,
);
check('an unknown collection is refused', res.status === 400, String(res.status));

res = await worker.fetch(postContent({ collection: 'secrets', text: 'x' }), ghEnv);
check('writing to an unknown collection is refused', res.status === 400, String(res.status));

// The guard is per collection: a projects path is not a writing path.
res = await worker.fetch(
  viaAccess(
    'https://work.masterroachi.com/work/api/content?collection=writing&path=content/projects/terrath.mdx',
  ),
  ghEnv,
);
check(
  'a path from another collection is refused',
  res.status === 400,
  String(res.status),
);

// The single-file collection may touch exactly one path, and nothing else in
// its own directory either.
res = await worker.fetch(
  postContent({
    collection: 'store-copy',
    path: 'content/store/other.json',
    text: '{}',
  }),
  ghEnv,
);
check(
  'the single-file collection refuses a sibling file',
  res.status === 400,
  String(res.status),
);

res = await worker.fetch(
  postContent({
    collection: 'store-copy',
    path: 'content/store/copy.json',
    text: '{ "464722916": ["One." ',
    sha: 's1',
  }),
  ghEnv,
);
check(
  'malformed JSON is refused before it can fail a build',
  res.status === 400,
  String(res.status),
);

commits.length = 0;
res = await worker.fetch(
  postContent({
    collection: 'store-copy',
    path: 'content/store/copy.json',
    text: '{"464722916":["One."]}',
    sha: 's1',
  }),
  ghEnv,
);
body = await res.json();
check('valid JSON saves', body.saved === true, JSON.stringify(body));

// --- uploading art, which is the first thing the backend writes as bytes ----
//
// The whole risk here is confusing the two write paths. A base64 string handed
// to the text path gets encoded a second time and commits something that looks
// like a successful upload and is not an image — so the test that matters is
// that what arrives at GitHub is byte-identical to what the browser sent.
const tinyWebp =
  'UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAQAcJaQAA3AA/v3AgAA=';

for (const bad of [
  'public/store/../../.github/workflows/x.webp',
  'public/store/nested/art.webp',
  'public/store/UPPER-art.webp',
  'public/store/art.png',
  'content/writing/the-road-in.mdx',
]) {
  res = await worker.fetch(
    postContent({ collection: 'store-art', path: bad, content: tinyWebp }),
    ghEnv,
  );
  check(`upload refuses ${bad}`, res.status === 400, String(res.status));
}

res = await worker.fetch(
  postContent({
    collection: 'store-art',
    path: 'public/store/464722916-art.webp',
    content: 'not base64 at all!!',
  }),
  ghEnv,
);
check('upload refuses content that is not base64', res.status === 400, String(res.status));

res = await worker.fetch(
  postContent({
    collection: 'store-art',
    path: 'public/store/464722916-art.webp',
    // 4 base64 chars per 3 bytes, so this is about 3MB — over the 2MB cap.
    content: 'A'.repeat(4_000_000),
  }),
  ghEnv,
);
body = await res.json();
check(
  'upload refuses anything over the size cap',
  res.status === 400 && /too big/.test(body.error ?? ''),
  JSON.stringify(body),
);

res = await worker.fetch(
  postContent({ collection: 'store-art', path: 'public/store/464722916-art.webp', content: '' }),
  ghEnv,
);
check('upload refuses an empty body', res.status === 400, String(res.status));

commits.length = 0;
res = await worker.fetch(
  postContent({
    collection: 'store-art',
    path: 'public/store/464722916-art.webp',
    content: tinyWebp,
  }),
  ghEnv,
);
body = await res.json();
check('an upload saves', res.status === 200 && body.saved === true, JSON.stringify(body));
check(
  'the bytes reach GitHub exactly as sent, not re-encoded',
  commits.length === 1 && commits[0].content === tinyWebp,
  commits[0]?.content?.slice(0, 40),
);
check(
  'the upload lands on its own filename, never store-art.mjs’s',
  commits[0]?.url.includes('public/store/464722916-art.webp'),
  commits[0]?.url,
);

// A binary read reports existence and version, never contents: pushing a WebP
// through a TextDecoder hands back a mangled string nothing can use.
res = await worker.fetch(
  viaAccess(
    'https://work.masterroachi.com/work/api/content?collection=store-art&path=public/store/missing-art.webp',
  ),
  ghEnv,
);
body = await res.json();
check(
  'a binary read of a missing file is null, not an error',
  res.status === 200 && body.file === null,
  JSON.stringify(body),
);


// --- the draft flag --------------------------------------------------------
commits.length = 0;
res = await worker.fetch(
  postContent({
    collection: 'writing',
    path: 'content/writing/the-road-in.mdx',
    sha: 's1',
    text: '---\ntitle: x\ndraft: true\n---\n\nBody.',
    draft: false,
  }),
  ghEnv,
);
let saved = Buffer.from(commits[0].content, 'base64').toString('utf8');
check(
  'publishing clears draft: true in the file itself',
  saved.includes('draft: false') && !saved.includes('draft: true'),
  JSON.stringify(saved),
);

commits.length = 0;
res = await worker.fetch(
  postContent({
    // A project: a draft post is never committed (see the drafts tests above).
    collection: 'projects',
    path: 'content/projects/terrath.mdx',
    sha: 's1',
    text: '---\ntitle: x\nsummary: y\n---\n\nBody.',
    draft: true,
  }),
  ghEnv,
);
saved = Buffer.from(commits[0].content, 'base64').toString('utf8');
check(
  'a file with no draft line gets one inside the frontmatter',
  /^---\n[\s\S]*draft: true\n---/.test(saved) && saved.endsWith('Body.'),
  JSON.stringify(saved),
);

commits.length = 0;
res = await worker.fetch(
  postContent({
    collection: 'store-copy',
    path: 'content/store/copy.json',
    text: '{"a":["b"]}',
    sha: 's1',
    draft: true,
  }),
  ghEnv,
);
saved = Buffer.from(commits[0].content, 'base64').toString('utf8');
check(
  'a draft flag is never injected into JSON',
  saved === '{"a":["b"]}',
  JSON.stringify(saved),
);

// --- the version stamp -----------------------------------------------------
//
// Reads the deployment's own asset rather than the public URL, so a cache
// cannot answer for it.
const stampEnv = (commit) => ({
  ...ghEnv,
  ASSETS: {
    fetch: async (request) =>
      String(request.url).endsWith('/version.json') && commit
        ? new Response(JSON.stringify({ commit }), {
            headers: { 'content-type': 'application/json' },
          })
        : new Response('404 page', { status: 404 }),
  },
});

globalThis.fetch = async (input) =>
  String(input).endsWith('/git/ref/heads/main')
    ? new Response(JSON.stringify({ object: { sha: 'head-sha' } }), {
        headers: { 'content-type': 'application/json' },
      })
    : new Response('nope', { status: 404 });

res = await worker.fetch(
  viaAccess('https://work.masterroachi.com/work/api/version'),
  stampEnv('head-sha'),
);
body = await res.json();
check('a matching stamp reads as current', body.current === true, JSON.stringify(body));

res = await worker.fetch(
  viaAccess('https://work.masterroachi.com/work/api/version'),
  stampEnv('older-sha'),
);
body = await res.json();
check(
  'an older stamp reads as not current',
  body.current === false && body.live === 'older-sha' && body.head === 'head-sha',
  JSON.stringify(body),
);

res = await worker.fetch(
  viaAccess('https://work.masterroachi.com/work/api/version'),
  stampEnv(null),
);
body = await res.json();
check(
  'no stamp reads as unknown, not as out of date',
  body.current === null && body.live === null,
  JSON.stringify(body),
);

res = await worker.fetch(get('https://work.masterroachi.com/work/api/version'), stampEnv('x'));
check(
  'version without Access serves the 404 page',
  (await res.text()) === '404 page',
  String(res.status),
);

globalThis.fetch = preGh;

// --- the scratchpad --------------------------------------------------------
//
// A note is Markdown and its drawing is a PNG beside it, so this is the first
// collection holding two kinds of file — and the first thing writing binary.

globalThis.fetch = ghFetch;

// Sketches answer from D1 since 2026-11-11 (worker/sketches.ts), through the
// whole Worker here: the same guards on the path, and never a commit.
const sketchDb = new DatabaseSync(':memory:');
sketchDb.exec(fs.readFileSync('migrations/0022_sketches.sql', 'utf8'));
const sketchEnv = {
  ...ghEnv,
  DB: {
    prepare(sql) {
      let values = [];
      const st = {
        bind: (...v) => ((values = v), st),
        all: async () => ({ results: sketchDb.prepare(sql).all(...values) }),
        first: async () => sketchDb.prepare(sql).get(...values) ?? null,
        run: async () => sketchDb.prepare(sql).run(...values),
      };
      return st;
    },
  },
};

res = await worker.fetch(
  viaAccess('https://work.masterroachi.com/work/api/content?collection=notes'),
  sketchEnv,
);
body = await res.json();
check(
  'no sketches yet lists as empty',
  res.status === 200 && body.configured === true && body.files.length === 0,
  JSON.stringify(body),
);

// A sketch is one .svg, and nothing else is allowed in notes/.
commits.length = 0;
res = await worker.fetch(
  postContent({ collection: 'notes', path: 'notes/a-sketch.svg', text: '<svg/>' }),
  sketchEnv,
);
check('notes accepts a .svg', res.status === 200, String(res.status));
check('and a sketch is never committed to the public repo', commits.length === 0, JSON.stringify(commits.map((c) => c.path ?? c)));

for (const bad of [
  'notes/a-sketch.md',
  'notes/a-sketch.png',
  'notes/a-sketch.mdx',
  'notes/nested/a.svg',
  'content/writing/a.svg',
  'notes/../worker/index.ts',
]) {
  res = await worker.fetch(postContent({ collection: 'notes', path: bad, text: 'x' }), sketchEnv);
  check(`notes refuses ${bad}`, res.status === 400, String(res.status));
}

// A sketch is text, not a published post, so the draft rewriting must not
// reach into it, though it shares the endpoint with the writing collection.
res = await worker.fetch(
  postContent({ collection: 'notes', path: 'notes/drafty.svg', text: '<svg><metadata/></svg>', draft: true }),
  sketchEnv,
);
const written = sketchDb.prepare("select svg from sketches where path = 'notes/drafty.svg'").get()?.svg ?? '';
check(
  'a sketch never has a draft flag injected into it',
  !written.includes('draft:') && written === '<svg><metadata/></svg>',
  JSON.stringify(written),
);

res = await worker.fetch(
  postContent({ collection: 'notes', title: 'Thoughts on Mondays', text: '<svg/>' }),
  sketchEnv,
);
body = await res.json();
check(
  'a new sketch is named from its title, as .svg',
  body.path === 'notes/thoughts-on-mondays.svg',
  JSON.stringify(body),
);

globalThis.fetch = preGh;

// --- the sketch file format ------------------------------------------------
//
// One file holding ink and text, which has to come back exactly. A format that
// loses something on the round trip fails silently: the file renders, and the
// loss only shows when a sketch is reopened and is not what was left.

{
  const scene = {
    version: 1,
    background: '#16181d',
    items: [
      { kind: 'stroke', id: 'a', colour: '#f5f5f5', width: 4, points: [[10, 10], [20, 25]] },
      { kind: 'stroke', id: 'b', colour: '#d9a13b', width: 9, points: [[5, 5]] },
      {
        kind: 'text',
        id: 'c',
        x: 100,
        y: 200,
        size: 32,
        colour: '#9ece6a',
        // Every character that breaks XML, plus the one sequence CDATA cannot
        // carry — all three have been real bugs in formats like this.
        text: 'Tom & Jerry <3\n"quoted" line\nends with ]]> oddly',
      },
    ],
  };

  const svg = sketch.toSvg(scene);

  check(
    'the svg is a standalone document',
    svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"') && svg.includes('viewBox="0 0 1600 1200"'),
    svg.slice(0, 60),
  );
  check(
    'ampersands and angle brackets are escaped outside the metadata',
    !/&(?!amp;|quot;|lt;|gt;)/.test(svg.replace(/<!\[CDATA\[[\s\S]*?]]>/, '')),
    'unescaped character in the rendered svg',
  );
  check(
    'a single tap renders as a dot rather than nothing',
    svg.includes('<circle'),
    svg,
  );
  check(
    'each line of text is its own tspan',
    (svg.match(/<tspan/g) || []).length === 3,
    String((svg.match(/<tspan/g) || []).length),
  );

  const back = sketch.fromSvg(svg);
  // `pages` arrived on 2026-10-14 as an optional field, and fromSvg fills in
  // one page for a file written before it — so a scene without it comes back
  // with it. That is the format working, not a loss.
  // Compared with sorted keys: fromSvg rebuilds the object, so its key order
  // is its own and says nothing about whether anything was lost.
  const canonical = (value) =>
    JSON.stringify(value, (_key, v) =>
      v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
        : v,
    );
  check(
    'a sketch round-trips exactly',
    canonical(back) === canonical({ ...scene, pages: 1 }),
    JSON.stringify(back),
  );
  check(
    'a two-page sketch keeps both pages',
    sketch.fromSvg(sketch.toSvg({ ...scene, pages: 2 }))?.pages === 2,
    String(sketch.fromSvg(sketch.toSvg({ ...scene, pages: 2 }))?.pages),
  );
  check(
    'text with ]]> in it survives the CDATA boundary',
    back?.items[2].text === scene.items[2].text,
    JSON.stringify(back?.items[2]?.text),
  );

  // An SVG from somewhere else has no scene to restore. Returning an empty
  // one would invite saving that emptiness over a real file.
  check(
    'a foreign svg yields no scene',
    sketch.fromSvg('<svg><path d="M0 0"/></svg>') === null,
    'expected null',
  );
  check(
    'broken metadata yields no scene',
    sketch.fromSvg('<svg><metadata><sketch><![CDATA[{not json]]></sketch></metadata></svg>') === null,
    'expected null',
  );
  check(
    'a future version yields no scene',
    sketch.fromSvg('<svg><metadata><sketch><![CDATA[{"version":2,"items":[]}]]></sketch></metadata></svg>') === null,
    'expected null',
  );

  check(
    'an empty page and a page of blank text both count as blank',
    sketch.isBlank(sketch.emptyScene()) &&
      sketch.isBlank({ version: 1, background: '#000', items: [{ kind: 'text', id: 'x', x: 0, y: 0, size: 10, colour: '#fff', text: '   ' }] }),
    'expected both blank',
  );
  check(
    'a page with a stroke is not blank',
    !sketch.isBlank({ version: 1, background: '#000', items: [{ kind: 'stroke', id: 'x', colour: '#fff', width: 1, points: [[0, 0]] }] }),
    'expected not blank',
  );
}

// --- every migration, in order ----------------------------------------------
//
// The migrations run on D1 in this order on every deploy. 0045 drops the
// tables Learn, Cards, Reading and Habits used (26 Dec 2026, command#77):
// with rows in them and foreign keys on, children before parents.
{
  const all = fs.readdirSync('migrations').filter((f) => f.endsWith('.sql')).sort();
  const fresh = new DatabaseSync(':memory:');
  fresh.exec('PRAGMA foreign_keys = ON');
  let failed = null;
  for (const f of all) {
    if (f === '0045_drop_learn.sql') {
      try {
        fresh.exec("INSERT INTO curriculums (name, created_at) VALUES ('Made-up', '2026-12-26')");
        const c = fresh.prepare('SELECT id FROM curriculums').get().id;
        fresh.exec(`INSERT INTO modules (curriculum_id, name, position) VALUES (${c}, 'M', 0)`);
        fresh.exec("INSERT INTO lessons (module_id, name) VALUES ((SELECT id FROM modules), 'L')");
        fresh.exec("INSERT INTO habits (name, created_at) VALUES ('Made-up habit', '2026-12-26')");
      } catch (e) {
        failed = `seeding before 0045: ${e.message}`;
      }
    }
    try {
      fresh.exec(fs.readFileSync(`migrations/${f}`, 'utf8'));
    } catch (e) {
      failed = failed ?? `${f}: ${e.message}`;
    }
  }
  const tables = fresh.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((r) => r.name);
  check('migrations: every one applies, in order, with foreign keys on', failed === null, String(failed));
  check(
    'migrations: Learn, Cards, Reading and Habits\' tables are gone, the rest kept',
    !['curriculums', 'modules', 'lessons', 'sources', 'cards', 'card_reviews', 'card_notes', 'books', 'book_notes', 'book_quotes', 'habits', 'habit_ticks', 'library_books', 'library_covers'].some((t) => tables.includes(t)) &&
      ['orders', 'ideas', 'feed_reading_now', 'sketches', 'morning_reminders'].every((t) => tables.includes(t)),
    tables.join(' '),
  );
}

// --- month lengths ---------------------------------------------------------

{
  check('January has 31', dbLib.monthDays('2026-01').length === 31, String(dbLib.monthDays('2026-01').length));
  check('April has 30', dbLib.monthDays('2026-04').length === 30, String(dbLib.monthDays('2026-04').length));
  check('February 2026 has 28', dbLib.monthDays('2026-02').length === 28, String(dbLib.monthDays('2026-02').length));
  // The one a hardcoded table gets wrong.
  check('February 2028 has 29', dbLib.monthDays('2028-02').length === 29, String(dbLib.monthDays('2028-02').length));
  check('February 2100 has 28, not 29', dbLib.monthDays('2100-02').length === 28, String(dbLib.monthDays('2100-02').length));
  check('February 2000 had 29', dbLib.monthDays('2000-02').length === 29, String(dbLib.monthDays('2000-02').length));

  const march = dbLib.monthDays('2026-03');
  check(
    'days are padded date strings in order',
    march[0] === '2026-03-01' && march[8] === '2026-03-09' && march[30] === '2026-03-31',
    JSON.stringify([march[0], march[8], march[30]]),
  );

  check('a good month passes isMonth', dbLib.isMonth('2026-07'), 'expected true');
  for (const bad of ['2026-00', '2026-13', '2026-7', '26-07', '2026-07-01', 'July']) {
    check(`isMonth refuses ${JSON.stringify(bad)}`, !dbLib.isMonth(bad), 'expected false');
  }
}

// --- syncing the store from Printful ---------------------------------------
//
// The catalogue is baked at build time and the build has never had
// PRINTFUL_TOKEN, so this endpoint is the only thing that can refresh it. The
// test that earns its keep is the merge: `art`, `print`, `fabric` and
// `artwork` are hung off these same products by store-art.mjs and by an
// upload, none of it from Printful, and a sync that wrote its own object
// wholesale would strip the artwork off the whole store.

/** What is committed, as the catalogue the next build would read. */
let committedStore = null;

const printfulFetch = async (input, init = {}) => {
  const url = String(input);
  const reply = (data, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

  // --- GitHub ---
  if (url.includes('/contents/data/store.json')) {
    if (init.method === 'PUT') {
      const sent = JSON.parse(init.body);
      const bytes = atob(sent.content);
      committedStore = JSON.parse(bytes);
      return reply({ commit: { sha: 'synced123' } });
    }
    // What is already committed: one product carrying artwork the sync must
    // not touch, and a stale name the sync must correct.
    const existing = {
      fetchedAt: '2026-09-07T10:08:21.766Z',
      store: null,
      products: [
        {
          id: 464722916,
          externalId: 'old',
          slug: 'old-slug',
          name: 'An Old Name',
          thumbnail: 'https://printful.test/old.png',
          variantCount: 1,
          from: { amount: 99, currency: 'USD' },
          garment: null,
          sizeGuide: null,
          colors: [],
          variants: [],
          art: '/store/464722916.webp',
          artwork: '/store/464722916-art.webp',
          fabric: '#232323',
          print: { src: '/store/464722916-print.webp', x: 0.6, y: 0.3, width: 0.2 },
        },
      ],
    };
    const text = JSON.stringify(existing, null, 2);
    const raw = new TextEncoder().encode(text);
    let binary = '';
    for (const b of raw) binary += String.fromCharCode(b);
    return reply({ content: btoa(binary), sha: 'storesha' });
  }

  // --- Printful ---
  if (url.endsWith('api.printful.com/store')) {
    return reply({ result: { type: 'manual', name: 'Fabled Threads', website: null } });
  }
  if (/\/store\/products(\?|$)/.test(url)) {
    return reply({
      result: [
        {
          id: 464722916,
          external_id: '6a993d1c71c041',
          name: 'Roachi Shirt',
          thumbnail_url: 'https://printful.test/new.png',
          variants: 9,
          is_ignored: false,
        },
        // Ignored products are not for sale and must not reach the catalogue.
        { id: 999, name: 'Hidden', is_ignored: true },
      ],
    });
  }
  if (url.includes('/store/products/464722916')) {
    return reply({
      result: {
        sync_variants: [
          {
            size: 'S',
            color: 'Black Heather',
            retail_price: '16.00',
            currency: 'USD',
            availability_status: 'active',
            product: { product_id: 71 },
          },
          {
            size: 'M',
            color: 'Black Heather',
            retail_price: '18.00',
            currency: 'USD',
            availability_status: 'active',
            product: { product_id: 71 },
          },
        ],
      },
    });
  }
  if (url.includes('/products/71/sizes')) {
    return reply({
      result: {
        size_tables: [
          {
            type: 'product_measure',
            measurements: [
              { type_label: 'Length', values: [{ size: 'S', value: '71.12' }] },
            ],
          },
        ],
      },
    });
  }
  if (url.includes('/products/71')) {
    return reply({
      result: {
        product: {
          brand: 'Bella + Canvas',
          model: '3001',
          title: 'Unisex Staple T-Shirt | Bella + Canvas 3001',
          description: 'Marketing waffle here.\n• 100% cotton\n• Light fabric\nDisclaimer: slightly sheer.',
        },
        variants: [{ color: 'Black Heather', color_code: '#0b0b0b' }],
      },
    });
  }
  return new Response('nope', { status: 404 });
};

globalThis.fetch = printfulFetch;

const syncEnv = { ...ghEnv, PRINTFUL_TOKEN: 'pftok' };

res = await worker.fetch(
  new Request('https://work.masterroachi.com/work/api/store-sync', { method: 'POST' }),
  syncEnv,
);
check(
  'sync without Access serves the 404 page',
  (await res.text()) === '404 page',
  String(res.status),
);

// GET reads when it was last checked (migrations/0020) rather than syncing;
// only POST touches Printful. Here there is no D1, so nothing is known.
res = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/store-sync'), syncEnv);
body = await res.json();
check('a GET reads the last check and does not sync', res.status === 200 && body.checkedAt === null && !('synced' in body), JSON.stringify(body));
res = await worker.fetch(
  new Request('https://work.masterroachi.com/work/api/store-sync', { method: 'PUT', headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }),
  syncEnv,
);
check('sync refuses anything but GET and POST', res.status === 405, String(res.status));

res = await worker.fetch(
  new Request('https://work.masterroachi.com/work/api/store-sync', {
    method: 'POST',
    headers: { 'cf-access-jwt-assertion': 'stub-jwt' },
  }),
  ghEnv,
);
body = await res.json();
check(
  'no Printful token reports what is missing rather than failing',
  res.status === 200 && body.configured === false && body.needs.includes('PRINTFUL_TOKEN'),
  JSON.stringify(body),
);

committedStore = null;
res = await worker.fetch(
  new Request('https://work.masterroachi.com/work/api/store-sync', {
    method: 'POST',
    headers: { 'cf-access-jwt-assertion': 'stub-jwt' },
  }),
  syncEnv,
);
body = await res.json();
check(
  'a sync that found changes commits them',
  res.status === 200 && body.synced === true && body.changed === true && body.products === 1,
  JSON.stringify(body),
);
check(
  'an ignored product never reaches the catalogue',
  committedStore?.products.length === 1,
  JSON.stringify(committedStore?.products.map((p) => p.id)),
);

const synced = committedStore?.products[0] ?? {};
check('the sync corrects the name', synced.name === 'Roachi Shirt', String(synced.name));
check('the sync rebuilds the slug', synced.slug === 'roachi-shirt', String(synced.slug));
check(
  'the from-price is the cheapest variant',
  synced.from?.amount === 16,
  JSON.stringify(synced.from),
);
check(
  'the garment comes out of the catalogue, brand not repeated',
  synced.garment?.title === 'Unisex Staple T-Shirt' && synced.garment?.brand === 'Bella + Canvas',
  JSON.stringify(synced.garment),
);
check(
  'the spec keeps the bullets and drops the waffle',
  synced.garment?.spec.length === 2 && !synced.garment.spec.join(' ').includes('waffle'),
  JSON.stringify(synced.garment?.spec),
);
check(
  'the disclaimer is pulled out rather than buried',
  synced.garment?.disclaimer === 'slightly sheer.',
  String(synced.garment?.disclaimer),
);
check('the swatch hex survives', synced.colors?.[0]?.hex === '#0b0b0b', JSON.stringify(synced.colors));

// The reason this endpoint has tests at all.
check(
  'a sync preserves uploaded artwork',
  synced.artwork === '/store/464722916-art.webp',
  String(synced.artwork),
);
check(
  'a sync preserves the generated cut-out and print',
  synced.art === '/store/464722916.webp' && synced.print?.src === '/store/464722916-print.webp',
  JSON.stringify({ art: synced.art, print: synced.print }),
);
check('a sync preserves the fabric colour', synced.fabric === '#232323', String(synced.fabric));

/* And the second press, which must not commit.
 *
 * fetchedAt always moves, so comparing the whole object would make every press
 * a commit and every commit a two-minute deploy. The stub now returns what was
 * just committed, so nothing has changed. */
const beforeSecond = committedStore;
const previous = printfulFetch;
globalThis.fetch = async (input, init = {}) => {
  const url = String(input);
  if (url.includes('/contents/data/store.json') && init.method !== 'PUT') {
    const text = JSON.stringify(beforeSecond, null, 2);
    const raw = new TextEncoder().encode(text);
    let binary = '';
    for (const b of raw) binary += String.fromCharCode(b);
    return new Response(JSON.stringify({ content: btoa(binary), sha: 'storesha2' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }
  return previous(input, init);
};

committedStore = null;
res = await worker.fetch(
  new Request('https://work.masterroachi.com/work/api/store-sync', {
    method: 'POST',
    headers: { 'cf-access-jwt-assertion': 'stub-jwt' },
  }),
  syncEnv,
);
body = await res.json();
check(
  'a sync that found nothing new does not commit',
  res.status === 200 && body.synced === true && body.changed === false && committedStore === null,
  JSON.stringify(body),
);

/* The stepped sync, which the button uses since 17 Nov 2026: list, then the
 * products ten at a time, then put together and commit. The same Printful and
 * GitHub stubs as the one-shot sync above, so the same catalogue must come out. */
globalThis.fetch = previous;
{
  const stepDb = sqliteD1();
  const stepEnv = { ...syncEnv, DB: stepDb };
  const stepPost = (payload, useEnv = stepEnv) =>
    worker.fetch(
      new Request('https://work.masterroachi.com/work/api/store-sync', {
        method: 'POST',
        headers: { 'cf-access-jwt-assertion': 'stub-jwt', 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      }),
      useEnv,
    );
  const parts = () => stepDb.sqlite.prepare('select count(*) as n from store_sync_parts').get().n;

  res = await stepPost({ step: 'start' }, syncEnv);
  check('a stepped sync needs D1', res.status === 503, String(res.status));

  res = await stepPost({ step: 'start' });
  body = await res.json();
  const run = body.run;
  check('start lists the store and keeps the listing', res.status === 200 && !!run && body.total === 1 && body.chunk === 10 && parts() === 1, JSON.stringify(body));

  res = await stepPost({ step: 'finish', run });
  body = await res.json();
  check('finishing with a part missing is refused, and nothing is committed', res.status === 409 && body.missing?.[0] === 0, JSON.stringify(body));
  res = await stepPost({ step: 'chunk', run: 'no-such-run', offset: 0 });
  check('an unknown run is a 404', res.status === 404, String(res.status));
  res = await stepPost({ step: 'chunk', run, offset: 5 });
  check('an offset that is not a part is refused', res.status === 400, String(res.status));

  res = await stepPost({ step: 'chunk', run, offset: 0 });
  body = await res.json();
  check('a part is fetched and kept', res.status === 200 && body.done === true && body.next === 10 && parts() === 2, JSON.stringify(body));
  res = await stepPost({ step: 'chunk', run, offset: 0 });
  check('a part asked for twice is kept once', res.status === 200 && parts() === 2, String(parts()));

  committedStore = null;
  res = await stepPost({ step: 'finish', run });
  body = await res.json();
  check('finish commits what the parts found', res.status === 200 && body.synced === true && body.changed === true && body.products === 1, JSON.stringify(body));
  const stepped = committedStore?.products?.[0] ?? {};
  check(
    'the stepped catalogue is the one-shot one: name, slug, garment, swatch, and the artwork kept',
    stepped.name === 'Roachi Shirt' && stepped.slug === 'roachi-shirt' && stepped.garment?.brand === 'Bella + Canvas' &&
      stepped.colors?.[0]?.hex === '#0b0b0b' && stepped.artwork === '/store/464722916-art.webp',
    JSON.stringify(stepped),
  );
  check('and the run is cleared once committed', parts() === 0, String(parts()));
}

globalThis.fetch = preGh;

// --- the merge, directly ---------------------------------------------------
{
  const fresh = {
    fetchedAt: 'now',
    store: null,
    products: [{ id: 1, name: 'New name', slug: 'new-name' }],
  };
  const existing = {
    products: [{ id: 1, name: 'Old name', slug: 'old', art: '/a.webp', artwork: '/b.webp', odd: 42 }],
  };
  const merged = printful.mergeCatalogue(fresh, existing);
  check(
    'merge: synced keys win',
    merged.products[0].name === 'New name' && merged.products[0].slug === 'new-name',
    JSON.stringify(merged.products[0]),
  );
  check(
    'merge: foreign keys are kept without being named',
    merged.products[0].art === '/a.webp' &&
      merged.products[0].artwork === '/b.webp' &&
      merged.products[0].odd === 42,
    JSON.stringify(merged.products[0]),
  );

  const gone = printful.mergeCatalogue(
    { fetchedAt: 'now', store: null, products: [] },
    { products: [{ id: 1, art: '/a.webp' }] },
  );
  check(
    'merge: a product pulled from Printful goes from the catalogue too',
    gone.products.length === 0,
    JSON.stringify(gone.products),
  );

  const fromNothing = printful.mergeCatalogue(fresh, null);
  check(
    'merge: an empty database is not an error',
    fromNothing.products[0].name === 'New name',
    JSON.stringify(fromNothing.products[0]),
  );
}

// --- the meta description, composed identically in two places --------------
{
  const facts = {
    name: 'Roachi Shirt',
    storeName: 'Fabled Threads',
    garment: 'Bella + Canvas 3001 Unisex Staple T-Shirt.',
    price: 'From $16',
  };

  const bare = meta.productMetaDescription(facts);
  check(
    'no copy falls back to the supplier facts',
    bare.startsWith('Roachi Shirt from Fabled Threads.') && bare.includes('From $16'),
    bare,
  );

  const written = meta.productMetaDescription({
    ...facts,
    blurb: [
      'That’s my face.',
      'It went first because it’s the one I finished first — there was no plan. Wear it if you think it looks cool, which is the entire qualification.',
    ],
  });
  check('his own words win where there are any', written.startsWith('That’s my face.'), written);
  check('the description stays inside the snippet', written.length <= 160, String(written.length));
  check(
    'it does not end mid-word',
    !/\s\S{1,2}$/.test(written) && /[.!?]$/.test(written),
    written.slice(-30),
  );

  const short = meta.productMetaDescription({ ...facts, blurb: ['Short.'] });
  check(
    'a fragment is topped up with the facts rather than left as four words',
    short.length > 40 && short.includes('Short.') && short.includes('Fabled Threads'),
    short,
  );

  const blank = meta.productMetaDescription({ ...facts, blurb: ['', '   '] });
  check('blank paragraphs count as no copy', blank.startsWith('Roachi Shirt from'), blank);
}

// --- the SEO checklist -----------------------------------------------------
{
  const empty = seo.scoreSeo({
    kind: 'product',
    title: 'Roachi Shirt — Master Roachi',
    description: '',
    body: '',
  });
  check('nothing written scores badly', empty.score < 50, String(empty.score));
  check('nothing written says what to do', empty.todo.length > 0, String(empty.todo.length));
  check(
    'an empty body is a failure and not a warning',
    empty.checks.find((c) => c.id === 'body-length')?.state === 'fail',
    JSON.stringify(empty.checks.find((c) => c.id === 'body-length')),
  );

  const good = seo.scoreSeo({
    kind: 'product',
    title: 'Roachi Shirt — Master Roachi',
    description:
      'That’s my face on a Roachi Shirt. It went first because it is the one I finished first — wear it if you think it looks cool. From $16.',
    body:
      'That’s my face.\n\nThe Roachi Shirt went first because it is the one I finished first — there was no plan at all.\n\nWear it if you think it looks cool, which is the entire qualification for owning one, and the only one there has ever been.',
    focus: 'Roachi Shirt',
    images: [{ alt: 'Roachi Shirt — the print' }],
  });
  check('real copy scores well', good.score >= 85, String(good.score));
  check('real copy is graded good', good.grade === 'good', good.grade);
  check('paragraphs are counted as the save splits them', good.paragraphs === 3, String(good.paragraphs));

  const missingAlt = seo.scoreSeo({
    kind: 'product',
    title: 'Roachi Shirt',
    description: 'A description long enough to clear the minimum for the snippet, comfortably.',
    body: 'Roachi Shirt copy, written out at enough length to pass the body check for a product page.',
    images: [{ alt: '' }, { alt: 'fine' }],
  });
  check(
    'a missing alt is reported as a failure',
    missingAlt.checks.find((c) => c.id === 'alt-text')?.state === 'fail',
    JSON.stringify(missingAlt.checks.find((c) => c.id === 'alt-text')),
  );

  // A product with no images must not be marked down for having none.
  const noImages = seo.scoreSeo({
    kind: 'product',
    title: 'Roachi Shirt — Master Roachi',
    description:
      'That’s my face on a Roachi Shirt. It went first because it is the one I finished first — wear it if you like it. From $16.',
    body:
      'That’s my face.\n\nThe Roachi Shirt went first because it is the one I finished first — there was no plan at all.\n\nWear it if you think it looks cool, which is the entire qualification for owning one, and the only one there has ever been.',
    focus: 'Roachi Shirt',
  });
  /* A skipped check leaves the denominator rather than scoring zero.
   *
   * Not asserted as "scores at least as well as the one with images": a skip
   * removes the check's weight from both sides of the fraction, so the score
   * is renormalised over what is left and can move either way. What must be
   * true is that it is not counted as a failure — a product with no images is
   * not a product with bad images. */
  const asFail = noImages.checks.find((c) => c.id === 'alt-text');
  check(
    'a product with no images is skipped, not failed',
    asFail?.state === 'skip' && !noImages.todo.some((c) => c.id === 'alt-text'),
    JSON.stringify(asFail),
  );
  check(
    'and it is still graded good',
    noImages.grade === 'good',
    `${noImages.score} ${noImages.grade}`,
  );

  const stuffed = seo.scoreSeo({
    kind: 'product',
    title: 'Roachi Shirt — Master Roachi',
    description: 'Roachi Shirt. Buy the Roachi Shirt, the best Roachi Shirt for any Roachi Shirt fan.',
    // Past the density floor on purpose: under 80 words the check skips, and
    // a test that passed because the check never ran would be worthless.
    body: ('Roachi Shirt. ').repeat(45),
    focus: 'Roachi Shirt',
  });
  check(
    'stuffing the name is flagged, not rewarded',
    stuffed.checks.find((c) => c.id === 'density')?.state === 'warn',
    JSON.stringify(stuffed.checks.find((c) => c.id === 'density')),
  );

  const wall = seo.scoreSeo({
    kind: 'post',
    title: 'A post — Master Roachi',
    description: 'A description of the right sort of length to clear the snippet minimum here.',
    body: 'word '.repeat(400),
  });
  check(
    'a wall of text is flagged',
    wall.checks.find((c) => c.id === 'paragraph-length')?.state === 'warn',
    JSON.stringify(wall.checks.find((c) => c.id === 'paragraph-length')),
  );
  check(
    'a post is asked about internal links and a product is not',
    Boolean(wall.checks.find((c) => c.id === 'internal-links')) &&
      !good.checks.find((c) => c.id === 'internal-links'),
    '',
  );
  check('the score is never above 100', good.score <= 100 && wall.score <= 100, `${good.score}/${wall.score}`);
}

// --- reordering, as one commit ---------------------------------------------
//
// `weight` lives in each project's own frontmatter, so a new order changes
// several files. Six saves would be six commits and six two-minute deploys for
// one decision, so this goes through the git database instead. What the tests
// care about: one commit, the existing numbers redistributed rather than
// renumbered, only the files that moved rewritten, and the path guard still
// standing.
{
  const projectFile = (title, weight) =>
    ['---', `title: ${title}`, 'summary: A thing.', `weight: ${weight}`, 'status: building', '---', '', 'Body.', ''].join('\n');

  const repo = {
    'content/projects/a.mdx': projectFile('A', 100),
    'content/projects/b.mdx': projectFile('B', 95),
    'content/projects/c.mdx': projectFile('C', 40),
  };

  let committedTree = null;
  let commitCount = 0;
  const blobs = new Map();

  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    const reply = (data, status = 200) =>
      new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

    for (const [path, text] of Object.entries(repo)) {
      if (url.includes(`/contents/${path}`) && init.method !== 'PUT') {
        const raw = new TextEncoder().encode(text);
        let binary = '';
        for (const b of raw) binary += String.fromCharCode(b);
        return reply({ content: btoa(binary), sha: `sha-${path}` });
      }
    }
    if (url.endsWith('/git/ref/heads/main')) return reply({ object: { sha: 'headsha' } });
    if (url.includes('/git/commits/headsha')) return reply({ tree: { sha: 'treesha' } });
    if (url.endsWith('/git/blobs')) {
      const body = JSON.parse(init.body);
      const id = `blob${blobs.size}`;
      blobs.set(id, new TextDecoder().decode(Uint8Array.from(atob(body.content), (c) => c.charCodeAt(0))));
      return reply({ sha: id });
    }
    if (url.endsWith('/git/trees')) {
      const body = JSON.parse(init.body);
      committedTree = body.tree.map((entry) => ({ path: entry.path, text: blobs.get(entry.sha) }));
      return reply({ sha: 'newtree' });
    }
    if (url.endsWith('/git/commits')) {
      commitCount += 1;
      return reply({ sha: 'newcommit' });
    }
    if (url.includes('/git/refs/heads/main')) return reply({ object: { sha: 'newcommit' } });
    return new Response('nope', { status: 404 });
  };

  const reorder = (order, env = ghEnv) =>
    worker.fetch(
      new Request('https://work.masterroachi.com/work/api/reorder', {
        method: 'POST',
        headers: { 'cf-access-jwt-assertion': 'stub-jwt', 'content-type': 'application/json' },
        body: JSON.stringify({ collection: 'projects', order }),
      }),
      env,
    );

  res = await worker.fetch(
    new Request('https://work.masterroachi.com/work/api/reorder', { method: 'POST' }),
    ghEnv,
  );
  check('reorder without Access serves the 404 page', (await res.text()) === '404 page', String(res.status));

  res = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/reorder'), ghEnv);
  check('reorder refuses GET', res.status === 405, String(res.status));

  res = await reorder(['content/projects/a.mdx', '.github/workflows/x.mdx']);
  check('reorder refuses a path outside the collection', res.status === 400, String(res.status));

  res = await reorder([]);
  check('reorder refuses an empty order', res.status === 400, String(res.status));

  // C to the front: the weights 100/95/40 redistribute as C=100, A=95, B=40,
  // so all three move and all three are written — in ONE commit.
  committedTree = null;
  commitCount = 0;
  res = await reorder([
    'content/projects/c.mdx',
    'content/projects/a.mdx',
    'content/projects/b.mdx',
  ]);
  body = await res.json();
  check('reorder succeeds', res.status === 200 && body.reordered === true, JSON.stringify(body));
  check('it is one commit, not one per file', commitCount === 1, String(commitCount));
  check('it wrote the three that moved', body.written === 3, JSON.stringify(body));
  check(
    'the existing numbers are redistributed, not renumbered',
    (() => {
      const byPath = new Map(committedTree.map((f) => [f.path, f.text]));
      const weightOf = (path) => /weight: (\d+)/.exec(byPath.get(path) ?? '')?.[1];
      return (
        weightOf('content/projects/c.mdx') === '100' &&
        weightOf('content/projects/a.mdx') === '95' &&
        weightOf('content/projects/b.mdx') === '40'
      );
    })(),
    JSON.stringify(committedTree?.map((f) => [f.path, /weight: (\d+)/.exec(f.text)?.[1]])),
  );
  check(
    'and nothing else in those files changed',
    committedTree.every((f) => f.text.includes('summary: A thing.') && f.text.endsWith('Body.\n')),
    '',
  );

  // The order it already has: nothing to write, and no deploy.
  committedTree = null;
  commitCount = 0;
  res = await reorder([
    'content/projects/a.mdx',
    'content/projects/b.mdx',
    'content/projects/c.mdx',
  ]);
  body = await res.json();
  check(
    'reordering to the order it already has writes nothing',
    res.status === 200 && body.written === 0 && commitCount === 0,
    JSON.stringify(body),
  );

  res = await reorder(['content/projects/a.mdx'], env);
  body = await res.json();
  check('reorder without a GitHub token reports it', body.configured === false, JSON.stringify(body));

  globalThis.fetch = preGh;
}

// --- frontmatter surgery ---------------------------------------------------
//
// The module the projects editor writes every field through. What it must
// never do is lose a key it does not model, so most of this is about what
// stays the same rather than what changes.
{
  const file = [
    '---',
    'title: The Odin Project',
    'summary: Twenty-four exercises.',
    'date: 2025-08-01',
    'status: ongoing',
    'weight: 40',
    'accent: "oklch(84% 0.16 92)"',
    'stack: ["HTML", "CSS", "JavaScript"]',
    'strangeKey: something nothing models',
    'pieces:',
    '  - title: Odin Recipes',
    '    summary: A three-page recipe site.',
    '    demo: https://example.test/recipes/',
    '    tags: ["HTML"]',
    '  - title: Landing Page',
    '    summary: A personal landing page.',
    '    tags: ["Flexbox"]',
    '---',
    '',
    'The body, which has --- in it as a rule and must survive.',
    '',
  ].join('\n');

  const split = fmLib.splitFile(file);
  check('frontmatter splits', split !== null && split.frontmatter.length === 16, String(split?.frontmatter.length));
  check('a file round-trips byte-identically', fmLib.joinFile(split) === file, '');
  check(
    'the body keeps a later --- rather than being cut at it',
    split.body.includes('--- in it as a rule'),
    JSON.stringify(split.body.slice(0, 40)),
  );

  check('reads a bare scalar', fmLib.readScalar(split.frontmatter, 'title') === 'The Odin Project', '');
  check(
    'reads a quoted scalar unquoted',
    fmLib.readScalar(split.frontmatter, 'accent') === 'oklch(84% 0.16 92)',
    String(fmLib.readScalar(split.frontmatter, 'accent')),
  );
  check(
    'reads a flow list',
    JSON.stringify(fmLib.readFlowList(split.frontmatter, 'stack')) === '["HTML","CSS","JavaScript"]',
    JSON.stringify(fmLib.readFlowList(split.frontmatter, 'stack')),
  );
  check('a missing field reads as null', fmLib.readScalar(split.frontmatter, 'nope') === null, '');

  // One field, one line.
  const reweighted = fmLib.setScalar(split.frontmatter, 'weight', '85');
  const moved = split.frontmatter.filter((line, at) => line !== reweighted[at]);
  check('setting a field changes exactly one line', moved.length === 1 && moved[0] === 'weight: 40', JSON.stringify(moved));
  check(
    'and leaves the key it does not model alone',
    reweighted.includes('strangeKey: something nothing models'),
    '',
  );
  check(
    'and does not reorder anything',
    fmLib.keysOf(reweighted).join(',') === fmLib.keysOf(split.frontmatter).join(','),
    fmLib.keysOf(reweighted).join(','),
  );

  // The quoting style the file already chose is kept, both ways.
  const recoloured = fmLib.setScalar(split.frontmatter, 'accent', 'oklch(50% 0.1 200)');
  check(
    'a quoted field stays quoted',
    recoloured.includes('accent: "oklch(50% 0.1 200)"'),
    recoloured.find((l) => l.startsWith('accent:')),
  );
  const retitled = fmLib.setScalar(split.frontmatter, 'title', 'Something Else');
  check(
    'a bare field stays bare',
    retitled.includes('title: Something Else'),
    retitled.find((l) => l.startsWith('title:')),
  );
  // And quoted when YAML would otherwise read it as something else.
  for (const [value, why] of [
    ['yes', 'a bare yes is a boolean'],
    ['a: b', 'a colon-space starts a mapping'],
    [' padded', 'leading space is lost'],
    ['- dash', 'a leading dash is a list item'],
  ]) {
    const out = fmLib.setScalar(split.frontmatter, 'kind', value);
    const line = out.find((l) => l.startsWith('kind:'));
    check(`quotes a value where ${why}`, /^kind: "/.test(line), line);
  }

  // Removing, and adding.
  const removed = fmLib.setScalar(split.frontmatter, 'status', null);
  check('null removes a field', !fmLib.keysOf(removed).includes('status'), fmLib.keysOf(removed).join(','));
  const added = fmLib.setScalar(split.frontmatter, 'hero', '/projects/x-hero.webp');
  check(
    'a new field is appended rather than inserted',
    added[added.length - 1] === 'hero: /projects/x-hero.webp',
    added[added.length - 1],
  );

  // A block list is ONE field, not twenty-four stray lines.
  const range = fmLib.fieldRange(split.frontmatter, 'pieces');
  // 'pieces:' plus its seven indented lines, counted as a single field.
  check('a nested block is one field', range.end - range.start === 8, JSON.stringify(range));
  const pieces = fmLib.readBlockList(split.frontmatter, 'pieces');
  check('reads every entry of a block list', pieces.length === 2, String(pieces.length));
  check('reads an entry’s fields', pieces[0].title === 'Odin Recipes' && pieces[0].tags === '["HTML"]', JSON.stringify(pieces[0]));
  check(
    'a block list rebuilds byte-identically',
    fmLib.joinFile({ ...split, frontmatter: fmLib.setBlockList(split.frontmatter, 'pieces', pieces) }) === file,
    '',
  );
  check(
    'an entry can be dropped',
    fmLib.readBlockList(fmLib.setBlockList(split.frontmatter, 'pieces', [pieces[1]]), 'pieces').length === 1,
    '',
  );
  check(
    'setting a block list leaves the fields around it alone',
    fmLib.setBlockList(split.frontmatter, 'pieces', pieces).includes('strangeKey: something nothing models'),
    '',
  );

  // The unknown-fields box.
  const known = ['title', 'summary', 'date', 'status', 'weight', 'accent', 'stack', 'pieces'];
  check(
    'unknown fields are collected for the raw box',
    fmLib.unknownFields(split.frontmatter, known) === 'strangeKey: something nothing models',
    JSON.stringify(fmLib.unknownFields(split.frontmatter, known)),
  );
  const rewritten = fmLib.setUnknownFields(split.frontmatter, known, 'strangeKey: edited by hand\nanother: one');
  check(
    'editing the raw box replaces only the unknown fields',
    rewritten.includes('strangeKey: edited by hand') &&
      rewritten.includes('another: one') &&
      rewritten.includes('title: The Odin Project') &&
      fmLib.readBlockList(rewritten, 'pieces').length === 2,
    JSON.stringify(fmLib.keysOf(rewritten)),
  );
  check(
    'emptying the raw box removes them and nothing else',
    (() => {
      const out = fmLib.setUnknownFields(split.frontmatter, known, '');
      return !fmLib.keysOf(out).includes('strangeKey') && fmLib.keysOf(out).includes('pieces');
    })(),
    '',
  );

  // A file with no frontmatter must come back as "leave this alone".
  check('a file with no frontmatter splits to null', fmLib.splitFile('# just markdown') === null, '');
  check('an unterminated fence splits to null', fmLib.splitFile('---\ntitle: x\n') === null, '');
  check('empty text splits to null', fmLib.splitFile('') === null, '');
}

// --- oklch, both ways ------------------------------------------------------
{
  check('a grey round-trips exactly', colour.hexToOklch(colour.oklchToHex('oklch(97% 0 0)')) === 'oklch(97% 0 0)', colour.hexToOklch(colour.oklchToHex('oklch(97% 0 0)')));
  check(
    'an in-gamut colour round-trips to within a rounding',
    (() => {
      const back = colour.hexToOklch(colour.oklchToHex('oklch(86% 0.2 135)'));
      const m = /oklch\(([\d.]+)% ([\d.]+) (\d+)\)/.exec(back);
      return m && Math.abs(+m[1] - 86) < 1 && Math.abs(+m[2] - 0.2) < 0.02 && Math.abs(+m[3] - 135) < 2;
    })(),
    colour.hexToOklch(colour.oklchToHex('oklch(86% 0.2 135)')),
  );
  check('nonsense gives a usable grey, not a crash', colour.oklchToHex('not a colour') === '#888888', '');
  check('nonsense hex gives a usable oklch', colour.hexToOklch('nope') === 'oklch(50% 0 0)', colour.hexToOklch('nope'));
  check('a three-digit hex is understood', colour.hexToOklch('#fff').startsWith('oklch(100%'), colour.hexToOklch('#fff'));
  check(
    'the lightness floor still lifts a dark accent',
    colour.oklchToHex('oklch(40% 0.075 158)', 0.66) !== colour.oklchToHex('oklch(40% 0.075 158)'),
    '',
  );
  check('isOklch accepts what the files hold', colour.isOklch('oklch(84% 0.16 92)') === true, '');
  check('isOklch rejects hex', colour.isOklch('#ff0000') === false, '');
}

// --- what the editor warns about -------------------------------------------
{
  const clean = {
    title: 'Terrath',
    summary: 'A world sung into being.',
    status: 'ongoing',
    accent: 'oklch(40% 0.075 158)',
    hero: '/projects/terrath-hero.webp',
    heroAlt: 'A map of Terrath',
  };
  const opts = { images: ['/projects/terrath-hero.webp'], isOklch: colour.isOklch };

  check('a clean project warns about nothing', fields.warningsFor('projects', clean, opts).length === 0, JSON.stringify(fields.warningsFor('projects', clean, opts)));

  const noTitle = fields.warningsFor('projects', { ...clean, title: '' }, opts);
  check('an empty required field warns', noTitle.some((w) => w.key === 'title'), JSON.stringify(noTitle));

  const badStatus = fields.warningsFor('projects', { ...clean, status: 'retired' }, opts);
  check('an unknown status warns', badStatus.some((w) => w.key === 'status'), JSON.stringify(badStatus));

  const badColour = fields.warningsFor('projects', { ...clean, accent: '#ff0000' }, opts);
  check('a non-oklch accent warns', badColour.some((w) => w.key === 'accent'), JSON.stringify(badColour));

  const missingImage = fields.warningsFor('projects', { ...clean, hero: '/projects/gone.webp' }, opts);
  check('a hero pointing at nothing warns', missingImage.some((w) => w.key === 'hero'), JSON.stringify(missingImage));

  const noAlt = fields.warningsFor('projects', { ...clean, heroAlt: '' }, opts);
  check('an image with no alt text warns', noAlt.some((w) => w.key === 'heroAlt'), JSON.stringify(noAlt));

  const badUrl = fields.warningsFor('projects', { ...clean, repo: 'github.com/x' }, opts);
  check('a bare-domain link warns', badUrl.some((w) => w.key === 'repo'), JSON.stringify(badUrl));

  // Images are only checked when the list is known; an unloaded list must not
  // declare every image missing.
  const unknownImages = fields.warningsFor('projects', clean, { isOklch: colour.isOklch });
  check(
    'with no image list, images are not called missing',
    !unknownImages.some((w) => w.key === 'hero'),
    JSON.stringify(unknownImages),
  );

  const badProject = fields.warningsFor(
    'writing',
    { title: 'A post', summary: 'A summary of it.', project: 'not-a-project' },
    { projects: ['terrath', 'shepherds-we-shall-be'] },
  );
  check(
    'a project slug matching nothing warns',
    badProject.some((w) => w.key === 'project'),
    JSON.stringify(badProject),
  );
  const goodProject = fields.warningsFor(
    'writing',
    { title: 'A post', summary: 'A summary of it.', project: 'terrath' },
    { projects: ['terrath'] },
  );
  check('a real project slug does not warn', goodProject.length === 0, JSON.stringify(goodProject));
  check(
    'a runtime-options select is not warned against the static list',
    !fields
      .warningsFor('writing', { title: 'x', summary: 'y', project: 'terrath' }, {})
      .some((w) => w.key === 'project'),
    '',
  );

  check(
    'weight has no control, because the order is dragged',
    !fields.fieldsFor('projects').some((f) => f.key === 'weight') &&
      fields.knownKeys('projects').includes('weight'),
    '',
  );
  check(
    'summary is marked required on both public collections',
    fields.fieldsFor('projects').find((f) => f.key === 'summary')?.required === true &&
      fields.fieldsFor('writing').find((f) => f.key === 'summary')?.required === true,
    '',
  );
}

// --- style and grammar ------------------------------------------------------
//
// Most of these are about what must NOT fire. The rules themselves are a page
// of regexes; the reason this module needed rewriting after its first run on
// real posts is that masking non-prose with spaces made `[guide](https://x).`
// read as a space before a full stop, a JSX attribute line read as trailing
// whitespace, and a URL read as a double space. Eighty-two findings on one
// post, almost none of them in the prose.
{
  const ids = (text) => proseLib.checkProse(text).map((issue) => issue.id);

  // --- things it must catch ---
  check('catches a doubled word', ids('the the route is long').includes('doubled-word'), JSON.stringify(ids('the the route is long')));
  check(
    'allows a legitimate repeat',
    !ids('the thing that that man said').includes('doubled-word'),
    JSON.stringify(ids('the thing that that man said')),
  );
  check('catches "could of"', ids('I could of gone').includes('misspelling'), '');
  check('catches a straight apostrophe', ids('Neptune’s and Smuggler\'s').includes('straight-apostrophe'), '');
  check('catches a straight quote', ids('He said "no" to that').includes('straight-quote'), '');
  check('catches a hyphen used as a dash', ids('the route - which is long - works').includes('hyphen-as-dash'), '');
  check('catches filler', ids('in order to win').includes('filler'), '');
  check('catches a weak qualifier', ids('it is very good').includes('qualifier'), '');
  check(
    'catches a long sentence',
    ids(`${'word '.repeat(45)}.`).includes('long-sentence'),
    '',
  );
  check('catches space before punctuation', ids('He went , then left').includes('space-before-punctuation'), '');

  // --- and what it must leave alone ---
  const fenced = ['Prose first.', '', '```js', 'const x = "straight";', "const y = 'also';", '```', '', 'Prose after.'].join('\n');
  check(
    'a fenced code block is not prose',
    !ids(fenced).some((id) => id.startsWith('straight')),
    JSON.stringify(ids(fenced)),
  );

  const inline = 'Saves live in `Documents\\BioshockHD\\SaveGames`.';
  check('inline code is not prose', ids(inline).length === 0, JSON.stringify(ids(inline)));

  const link = 'Checked against [the 100% guide](https://steamcommunity.com/sharedfiles/filedetails/?id=2228423965).';
  check(
    'a link target is not prose',
    ids(link).length === 0,
    JSON.stringify(proseLib.checkProse(link)),
  );

  const jsx = '<Split src="/writing/bioshock/rapture.webp" alt="The hall." side="right">';
  check('a JSX attribute is not prose', ids(jsx).length === 0, JSON.stringify(ids(jsx)));

  const bullets = ['- **Irony** — photograph it.', '- **Found** — his apartment.'].join('\n');
  check(
    'a list bullet is not a hyphen-dash',
    !ids(bullets).includes('hyphen-as-dash'),
    JSON.stringify(ids(bullets)),
  );

  check('empty text is clean', proseLib.checkProse('').length === 0, '');
  check('a single clean sentence is clean', proseLib.checkProse('The route works.').length === 0, JSON.stringify(proseLib.checkProse('The route works.')));

  // Offsets must point into the ORIGINAL text, or clicking a note selects the
  // wrong thing — which is the one way this panel can be actively annoying.
  {
    const text = 'A line with `code "here"` and then the the doubled words.';
    const issue = proseLib.checkProse(text).find((one) => one.id === 'doubled-word');
    check(
      'an offset points at the real text, past a masked span',
      issue && text.slice(issue.start, issue.end) === 'the the',
      JSON.stringify(issue && text.slice(issue.start, issue.end)),
    );
  }
  {
    const text = ['First line.', '', 'Third line has in order to in it.'].join('\n');
    const issue = proseLib.checkProse(text).find((one) => one.id === 'filler');
    check('line numbers survive blank lines', issue?.line === 3, String(issue?.line));
  }

  // Severity, because a style note and a mistake are not the same job.
  const mixed = proseLib.checkProse('I could of said it is very good.');
  const counts = proseLib.countIssues(mixed);
  check('a misspelling is an error', counts.errors >= 1, JSON.stringify(counts));
  check('a qualifier is only a style note', counts.style >= 1, JSON.stringify(counts));

  // And the check that was removed, which must stay removed.
  const headings = ['## The two you can miss', '', 'and the rest of the sentence.'].join('\n');
  check(
    'capitalisation is no longer checked, so a heading is not a finding',
    !ids(headings).includes('capitalisation'),
    JSON.stringify(ids(headings)),
  );
}

// --- the body as sections ----------------------------------------------------
{
  const bodies = ['content/projects', 'content/writing'].flatMap((dir) =>
    fs.readdirSync(dir).filter((f) => f.endsWith('.mdx')).map((f) => {
      const text = fs.readFileSync(`${dir}/${f}`, 'utf8');
      return { f, body: text.slice(text.indexOf('\n---', 3) + 4) };
    }),
  );
  const broken = bodies.filter(({ body }) => bodySections.joinSections(bodySections.splitSections(body)) !== body);
  check(`every real body round-trips exactly (${bodies.length})`, bodies.length > 5 && broken.length === 0, broken.map((b) => b.f).join(', '));

  const split = bodySections.splitSections('Intro.\n\n## One\n\nA\n\n### Sub\n\nB\n\n## Two\n\nC\n');
  check(
    'an opening, then a section per ## heading, with ### kept inside',
    split.opening === 'Intro.\n\n' && split.sections.length === 2 && split.sections[0].heading === 'One' &&
      split.sections[0].text.includes('### Sub'),
    JSON.stringify(split),
  );
  check(
    'a section shows without the heading line\'s break, and saves with it',
    bodySections.withBreak(bodySections.shownText(split.sections[1].text)) === split.sections[1].text,
    JSON.stringify(split.sections[1].text),
  );
  const edited = { ...split, sections: [{ ...split.sections[0], text: '\n\nno break at the end' }, split.sections[1]] };
  check(
    'a heading after an edited section still starts its own line',
    bodySections.joinSections(edited).includes('no break at the end\n## Two'),
    JSON.stringify(bodySections.joinSections(edited)),
  );
  check('a body with no headings is all opening', bodySections.splitSections('Just text.\n').sections.length === 0, '');
}

// --- product copy ------------------------------------------------------------
{
  const legacy = productCopy.readCopy(['  One.  ', '', 'Two.']);
  check(
    'an array entry still reads, as the description',
    JSON.stringify(legacy.description) === '["One.","Two."]' && legacy.tagline === '' && legacy.story.length === 0,
    JSON.stringify(legacy),
  );
  const full = productCopy.readCopy({ tagline: ' Hi ', description: ['A'], story: ['B', 7], care: 'Wash cold', alt: 'A face' });
  check(
    'an object entry reads every field, and drops what is not text',
    full.tagline === 'Hi' && full.story.length === 1 && full.care === 'Wash cold' && full.alt === 'A face',
    JSON.stringify(full),
  );
  check('junk reads as empty copy', productCopy.readCopy(42).description.length === 0, '');
  check(
    'writing leaves empty fields out',
    JSON.stringify(productCopy.writeCopy({ ...productCopy.emptyCopy(), tagline: 'Hi', story: ['', 'B'] })) ===
      '{"tagline":"Hi","story":["B"]}',
    JSON.stringify(productCopy.writeCopy({ ...productCopy.emptyCopy(), tagline: 'Hi', story: ['', 'B'] })),
  );
  check('nothing written is null, so the entry is removed', productCopy.writeCopy(productCopy.emptyCopy()) === null, '');
  const ids = (items) => items.map((item) => item.id).join(',');
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  check(
    'saved order first, then the rest in arrival order, and unknown ids skipped',
    ids(productCopy.inOrder(items, (item) => item.id, ['c', 'gone', 'a'])) === 'c,a,b,d',
    ids(productCopy.inOrder(items, (item) => item.id, ['c', 'gone', 'a'])),
  );
  check(
    '$order is read as strings only',
    JSON.stringify(productCopy.readOrder({ $order: ['1', 2, '3'] })) === '["1","3"]',
    JSON.stringify(productCopy.readOrder({ $order: ['1', 2, '3'] })),
  );
}

// --- anything else falls through to the site -------------------------------
res = await worker.fetch(get('https://masterroachi.com/store/'), env);
check('other paths hit ASSETS', (await res.text()) === '404 page', '');


// --- the sketches, in D1 rather than the public repo (2026-11-11) -------------
//
// The same API the Sketchpad always called, answered from the `sketches`
// table: what matters is that the shapes did not change, that a stale save is
// refused as GitHub refused it, and that no other collection is caught.
{
  const sketchBundle = path.join(os.tmpdir(), 'master-roachi-sketch-api-bundle.mjs');
  execFileSync(
    'npx',
    ['esbuild', 'worker/sketches.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${sketchBundle}`],
    { stdio: 'pipe', shell: true },
  );
  const { sketchesApi } = await import(pathToFileURL(sketchBundle).href);
  const lite = new DatabaseSync(':memory:');
  lite.exec(fs.readFileSync('migrations/0022_sketches.sql', 'utf8'));
  const db = {
    prepare(sql) {
      let values = [];
      const st = {
        bind: (...v) => ((values = v), st),
        all: async () => ({ results: lite.prepare(sql).all(...values) }),
        first: async () => lite.prepare(sql).get(...values) ?? null,
        run: async () => lite.prepare(sql).run(...values),
      };
      return st;
    },
  };
  const base = 'https://work.masterroachi.com/work/api/content';
  const get = (q) => sketchesApi(new Request(`${base}?${q}`), new URL(`${base}?${q}`), db);
  const post = (b) => {
    const req = new Request(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return sketchesApi(req, new URL(base), db);
  };
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';

  check('sketches: other collections are not caught', (await get('collection=writing')) === null && (await post({ collection: 'projects', path: 'content/projects/x.mdx', text: 'x' })) === null, '');
  let res = await get('collection=notes');
  let body = await res.json();
  check('sketches: an empty list is a list', res.status === 200 && body.configured === true && body.files.length === 0, JSON.stringify(body));

  res = await post({ collection: 'notes', path: 'notes/first.svg', text: svg });
  body = await res.json();
  check('sketches: a new sketch saves', res.status === 200 && body.saved === true && body.path === 'notes/first.svg', JSON.stringify(body));
  const sha = body.sha;

  res = await get('collection=notes&dates=1');
  body = await res.json();
  check('sketches: the list has the path, the version and the date', body.files.length === 1 && body.files[0].sha === sha && typeof body.files[0].updated === 'string', JSON.stringify(body));

  res = await get(`collection=notes&path=${encodeURIComponent('notes/first.svg')}`);
  body = await res.json();
  check('sketches: a sketch reads back whole', body.file?.text === svg && body.file?.sha === sha, JSON.stringify(body));

  res = await post({ collection: 'notes', path: 'notes/first.svg', text: svg });
  check('sketches: a new sketch never lands on an old one', res.status === 409, String(res.status));
  res = await post({ collection: 'notes', path: 'notes/first.svg', text: svg.replace('></svg>', '><g/></svg>'), sha: 'stale' });
  check('sketches: a save over a newer version is refused', res.status === 409, String(res.status));
  res = await post({ collection: 'notes', path: 'notes/first.svg', text: svg.replace('></svg>', '><g/></svg>'), sha });
  body = await res.json();
  check('sketches: an edit of the stored version saves, with a new version', res.status === 200 && body.sha !== sha, JSON.stringify(body));

  res = await post({ collection: 'notes', path: '../../wrangler.jsonc', text: svg });
  check('sketches: a path outside notes/ is refused', res.status === 400, String(res.status));
  res = await get(`collection=notes&path=${encodeURIComponent('notes/none.svg')}`);
  check('sketches: a missing sketch is not found', res.status === 404, String(res.status));
  check('sketches: with no database, nothing is pretended', (await (await sketchesApi(new Request(`${base}?collection=notes`), new URL(`${base}?collection=notes`), undefined)).json()).configured === false, '');
  fs.rmSync(sketchBundle, { force: true });
}

// --- the three apps on their own addresses (2026-11-10) -----------------------
{
  const appsBundle = path.join(os.tmpdir(), 'master-roachi-apps-bundle.mjs');
  execFileSync(
    'npx',
    ['esbuild', 'worker/apps.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${appsBundle}`],
    { stdio: 'pipe', shell: true },
  );
  const apps = await import(pathToFileURL(appsBundle).href);
  const at = (u) => apps.routeApp(new URL(u));
  const kind = (u) => at(u)?.kind;

  const W = 'https://work.masterroachi.com';
  check('apps: the public site and localhost are not the backend', at('https://masterroachi.com/work/') === null && at('http://localhost:8788/work/') === null, '');
  check('apps: "/" opens Today, at /work/', at(`${W}/`)?.location === `${W}/work/` && at(`${W}/`)?.permanent === false, JSON.stringify(at(`${W}/`)));
  check('apps: which is served, payload and all', kind(`${W}/work/`) === 'pass' && kind(`${W}/work/index.txt`) === 'pass', '');
  check('apex: and the old /work address of it forwards to work.', apps.routeApexWork(new URL('https://masterroachi.com/work/dashboard/'))?.location === `${W}/work/`, JSON.stringify(apps.routeApexWork(new URL('https://masterroachi.com/work/dashboard/'))));
  check('apps: work. serves Today and every section\'s tools', [`${W}/work/`, `${W}/work/shop/`, `${W}/work/writing/`].every((u) => kind(u) === 'pass'), '');
  // The tools that left for the library and Ohana on 25 Dec 2026 forward there, anything under them included.
  check('apps: Learn, Cards, Reading and Habits forward to their new homes', at(`${W}/work/curriculums/?open=3`)?.location === 'https://library.masterroachi.com/courses' && at(`${W}/work/cards/`)?.location === 'https://library.masterroachi.com/courses' && at(`${W}/work/reading/?book=1`)?.location === 'https://library.masterroachi.com/yours' && at(`${W}/work/habits`)?.location === 'https://ohana.masterroachi.com/habits' && at(`${W}/work/cards/index.txt`)?.permanent === true, JSON.stringify(at(`${W}/work/cards/`)));
  check('apps: but not a page that only starts the same', kind(`${W}/work/cardsx/`) === 'notfound', '');
  check('apps: Kame\'s page in Work\'s frame is served, payload and all (26 Dec 2026)', kind(`${W}/work/kame/`) === 'pass' && kind(`${W}/work/kame/index.txt`) === 'pass', '');
  check('apps: and Clients\' page too', kind(`${W}/work/clients/`) === 'pass' && kind(`${W}/work/clients/index.txt`) === 'pass', '');
  check('apps: the Tools section has no tools left, and tools. still forwards', at('https://tools.masterroachi.com/work/kame/')?.location === `${W}/work/kame/`, JSON.stringify(at('https://tools.masterroachi.com/work/kame/')));
  // Work review p9 (16 Dec 2026): the folded homes, the old dashboard and the
  // retired pages forward rather than answer "not found".
  check('apps: the folded homes and the old dashboard forward to Today, for good', [`${W}/work/learn/`, `${W}/work/tools/`, `${W}/work/dashboard/`, `${W}/work/boards/`, `${W}/work/board/`, `${W}/work/learn`].every((u) => at(u)?.location === `${W}/work/` && at(u)?.permanent === true), JSON.stringify(at(`${W}/work/learn/`)));
  check('apps: the Scratchpad and the Sketchpad forward to Today, query kept', at(`${W}/work/scratchpad/?open=a`)?.location === `${W}/work/?open=a` && at(`${W}/work/sketchpad/`)?.location === `${W}/work/`, JSON.stringify(at(`${W}/work/scratchpad/?open=a`)));
  check('apps: an old Learn icon lands on Today', at('https://learn.masterroachi.com/work/learn/')?.location === `${W}/work/learn/` && at(`${W}/work/learn/`)?.location === `${W}/work/`, '');
  check('apps: a folded home\'s old payload is not found, not forwarded', kind(`${W}/work/learn/index.txt`) === 'notfound', '');
  check('apps: and the RSC payloads in those folders', kind(`${W}/work/shop/index.txt`) === 'pass' && kind(`${W}/work/index.txt`) === 'pass', '');
  check('apps: work. serves a public page for an editor\'s preview frame', [`${W}/projects/terrath/?preview=1`, `${W}/writing/some-post/?preview=1`, `${W}/store/roachi-shirt/?preview=1`].every((u) => kind(u) === 'pass'), '');
  check('apps: but only with ?preview=1', at(`${W}/projects/terrath/`)?.location === 'https://masterroachi.com/projects/terrath/', JSON.stringify(at(`${W}/projects/terrath/`)));
  // The preview frame's policy: eval allowed in both the header and the meta
  // policy, and only there (previewPage is called only for admin previews).
  {
    const page = new Response(
      `<html><head><meta data-inline-hashes http-equiv="Content-Security-Policy" content="script-src 'self' 'sha256-x='"></head></html>`,
      { headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; frame-ancestors 'self'" } },
    );
    const out = await apps.previewPage(page);
    const html = await out.text();
    check('apps: a preview page allows eval in its meta policy', html.includes(`content="script-src 'self' 'unsafe-eval' 'sha256-x='"`), html);
    check('apps: and in its header, with the rest of the policy kept', out.headers.get('content-security-policy') === "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; frame-ancestors 'self'", out.headers.get('content-security-policy'));
    const css = new Response('a{}', { headers: { 'content-type': 'text/css', 'content-security-policy': "script-src 'self'" } });
    check('apps: anything that is not a page passes through untouched', (await apps.previewPage(css)).headers.get('content-security-policy') === "script-src 'self'", '');
  }
  check('apps: a public page on work. goes to the apex', at(`${W}/projects/`)?.location === 'https://masterroachi.com/projects/', '');
  check('apps: an unknown backend page is not found', kind(`${W}/work/nothing-here/`) === 'notfound', '');
  check('apps: work. reaches every section\'s APIs', [`${W}/work/api/orders`, `${W}/work/api/board`, `${W}/work/api/content`].every((u) => kind(u) === 'pass') && [`${W}/work/api/cards`, `${W}/work/api/habits`, `${W}/work/api/curriculums`, `${W}/work/api/reading`].every((u) => kind(u) === 'notfound') && kind(`${W}/api/work`) !== 'pass' && kind(`${W}/work/api/nothing`) === 'notfound', '');
  check('apps: Ohana\'s link does not answer on work.', kind(`${W}/share/ohana/curriculums`) !== 'pass' && kind(`${W}/share/ohana`) !== 'pass', '');
  check('apps: shared files still load', kind(`${W}/_next/static/chunks/main.js`) === 'pass' && kind(`${W}/fonts/archivo.woff2`) === 'pass', '');
  check('apps: an old bookmark forwards through its rename', at(`${W}/work/store/?x=1`)?.location === `${W}/work/shop/?x=1`, JSON.stringify(at(`${W}/work/store/?x=1`)));
  // The old addresses (2026-11-10 to 16 Dec) forward to work. for good.
  check('legacy: each old address forwards to the same path on work., query kept', at('https://learn.masterroachi.com/work/cards/?deck=2')?.location === `${W}/work/cards/?deck=2` && at('https://admin.masterroachi.com/work/shop/')?.location === `${W}/work/shop/` && at('https://tools.masterroachi.com/')?.location === `${W}/`, JSON.stringify(at('https://learn.masterroachi.com/work/cards/?deck=2')));
  check('legacy: permanently', ['https://admin.masterroachi.com/work/', 'https://learn.masterroachi.com/work/learn/', 'https://tools.masterroachi.com/work/api/habits', 'https://admin.masterroachi.com/manifest.webmanifest'].every((u) => at(u)?.permanent === true), '');
  check('legacy: Ohana\'s old subtree on learn is gone: it forwards like the rest', ['https://learn.masterroachi.com/share/ohana', 'https://learn.masterroachi.com/share/ohana/curriculums'].every((u) => kind(u) === 'redirect'), '');
  check('legacy: but only on learn', kind('https://admin.masterroachi.com/share/ohana/curriculums') === 'redirect', '');
  check('apps: one install file, Work', at(`${W}/manifest.webmanifest`)?.kind === 'manifest', '');
  const m = JSON.parse(apps.manifestFor());
  check('apps: which opens on work.\'s front page, full screen, on black', m.name === 'Work' && m.start_url === '/' && m.display === 'standalone' && m.background_color === '#000000' && m.icons.some((i) => i.purpose === 'maskable' && i.src === '/app-icon-maskable-512.png'), JSON.stringify(m));
  check('apps: the site\'s icons answer with Work\'s, Admin\'s keys', at(`${W}/apple-icon.png`)?.path === '/app-icons/admin-180.png' && at(`${W}/icon.png`)?.path === '/app-icons/admin-favicon-48.png' && at(`${W}/favicon.ico`)?.path === '/app-icons/admin-favicon-32.png' && at(`${W}/app-icon-512.png`)?.path === '/app-icons/admin-512.png' && at(`${W}/app-icon-maskable-512.png`)?.path === '/app-icons/admin-maskable-512.png', '');
  check('apps: every icon the manifest, the tab and the sidebar name exists', ['admin', 'learn', 'tools'].every((a) => ['180', '192', '512', 'maskable-512', 'favicon-32', 'favicon-48', 'mark'].every((n) => fs.existsSync(`public/app-icons/${a}-${n}.png`))), '');
  check('apps: an unknown icon size is not found', kind(`${W}/app-icon-64.png`) === 'notfound', '');
  const apex = (u) => apps.routeApexWork(new URL(u));
  check('apex: /work forwards to Today on work., for good', apex('https://masterroachi.com/work')?.location === `${W}/work/` && apex('https://masterroachi.com/work/')?.location === `${W}/work/` && apex('https://masterroachi.com/work/')?.permanent === true, JSON.stringify(apex('https://masterroachi.com/work')));
  check('apex: each tool forwards to work., query kept', apex('https://masterroachi.com/work/shop/?order=3')?.location === `${W}/work/shop/?order=3` && apex('https://masterroachi.com/work/writing/')?.location === `${W}/work/writing/`, '');
  check('apex: the tools that left forward to their new homes', apex('https://masterroachi.com/work/cards/?deck=3')?.location === 'https://library.masterroachi.com/courses' && apex('https://masterroachi.com/work/habits/')?.location === 'https://ohana.masterroachi.com/habits', '');
  check('apex: an old bookmark forwards through its rename', apex('https://masterroachi.com/work/store/')?.location === `${W}/work/shop/`, '');
  check('apex: the private APIs no longer answer on the public site', apex('https://masterroachi.com/work/api/cards')?.kind === 'notfound', '');
  check('apex: Ohana\'s old address is not the backend\'s', apex('https://masterroachi.com/share/ohana/curriculums') === null, '');
  check('apex: the public site carries on', apex('https://masterroachi.com/projects/') === null && apex(`${W}/work/`) === null, '');
  fs.rmSync(appsBundle, { force: true });
}

// --- the store front's "on sale" ---------------------------------------------
//
// The store page and the buy panel must agree. From the PayFast switch on
// 2026-10-21 until 2026-11-10 the store page still asked for a payment link,
// and told everyone the shirt on sale was "Not on sale yet". The links
// themselves were removed on 2026-11-10.
{
  const storeBundle = path.join(os.tmpdir(), 'master-roachi-store-bundle.mjs');
  execFileSync(
    'npx',
    ['esbuild', 'lib/store.ts', '--bundle', '--format=esm', '--platform=node', '--alias:@=.', `--outfile=${storeBundle}`],
    { stdio: 'pipe', shell: true },
  );
  const storeLib = await import(pathToFileURL(storeBundle).href);
  const shirt = storeLib.findProduct('roachi-shirt');
  check('the shirt is in the store snapshot', !!shirt, String(shirt));
  check('a priced shirt in stock is on sale', storeLib.isBuyable(shirt) === true, '');
  check(
    'and no size carries a payment link any more',
    storeLib.buyOptions(shirt).every((o) => !('href' in o)),
    JSON.stringify(storeLib.buyOptions(shirt)[0]),
  );

  // Priced by colour (his ruling, 17 Nov 2026): a frame Printful charges more
  // for costs more, and the page's range runs to the dearest frame.
  // Whichever product and size has frames at different costs, so a re-sync
  // that changes the sizes does not break the check.
  const framed = storeLib.getStoreProducts().find((p) => storeLib.buyOptions(p).some((o) => o.varies));
  const fifty = framed && storeLib.buyOptions(framed).find((o) => o.varies);
  const usd = (color) => framed?.variants.find((v) => v.size === fifty?.size && v.color === color)?.amount;
  const dearest = Math.max(...(framed?.variants ?? []).map((v) => v.amount));
  check(
    'a framed poster prices each frame from its own variant',
    fifty?.varies === true && fifty.colors.length >= 2 &&
      fifty.colors.every((c) => c.amount === storeLib.sellingPrice(framed, fifty.size, c.name)?.amount) &&
      new Set(fifty.colors.map((c) => c.amount)).size > 1 && fifty.amount === Math.min(...fifty.colors.map((c) => c.amount)),
    JSON.stringify({ fifty, usd: ['Black', 'Oak', 'White'].map(usd) }),
  );
  check(
    'and its price line runs from the cheapest to the dearest frame',
    storeLib.priceSummary(framed)?.endsWith(storeLib.money(storeLib.sellingPrice(framed,
      framed.variants.find((v) => v.amount === dearest).size, framed.variants.find((v) => v.amount === dearest).color).amount, 'ZAR')),
    storeLib.priceSummary(framed),
  );
  const marci = storeLib.findProduct('marci-tee');
  check(
    'a tee whose colours cost the same does not say "from"',
    storeLib.buyOptions(marci).every((o) => o.varies === false && o.colors.length === 2),
    JSON.stringify(storeLib.buyOptions(marci)[0]),
  );
  fs.rmSync(storeBundle, { force: true });
}

// The work dashboard (command#26, 16 Dec 2026): the ten-minute poll reads his
// open issues from GitHub's search, keeps those labelled group:*, and the board
// API serves them behind Access. Made-up issues only: the real list never goes
// into this public repository.
{
  const boardBundle = path.join(os.tmpdir(), 'master-roachi-work-board-bundle.mjs');
  execFileSync(
    'npx',
    ['esbuild', 'worker/work-board.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${boardBundle}`],
    { stdio: 'pipe', shell: true },
  );
  const wb = await import(pathToFileURL(boardBundle).href);
  const issue = (n, labels, extra = {}) => ({
    number: n,
    title: `Made-up issue ${n}`,
    html_url: `https://github.com/MasterRoachi/example/issues/${n}`,
    repository_url: 'https://api.github.com/repos/MasterRoachi/example',
    body: null,
    labels: labels.map((name) => ({ name })),
    created_at: `2026-12-0${n}T10:00:00Z`,
    updated_at: '2026-12-16T10:00:00Z',
    ...extra,
  });
  const issues = [
    issue(3, ['group:site', 'needs-decision'], { body: 'Context first.\n**Recommended:** take option A.\nMore.' }),
    issue(1, ['group:terrath', 'needs-decision']),
    issue(2, ['group:site', 'waiting']),
    issue(4, ['group:site', 'agent-ready', 'status:doing']),
    issue(5, ['agent-ready']),
    issue(6, ['group:site'], { pull_request: {} }),
  ];
  const calls = [];
  const github = (pages, status = 200, extra = {}) => async (url, init) => {
    calls.push({ url, auth: init?.headers?.authorization });
    const page = Number(new URL(url).searchParams.get('page'));
    return new Response(JSON.stringify({ total_count: issues.length, incomplete_results: false, items: pages[page - 1] ?? [], ...extra }), { status });
  };

  check('board: the recommendation is the first **Recommended:** line, marker removed', wb.recommendation('a\n**Recommended:** do it\n**Recommended:** not this') === 'do it' && wb.recommendation('nothing') === null && wb.recommendation(null) === null, '');
  check('board: the status comes from the labels', wb.toItem(issue(1, ['group:site', 'needs-decision'])).status === 'Waiting on you' && wb.toItem(issue(1, ['group:site', 'waiting'])).status === 'Waiting on others' && wb.toItem(issue(1, ['group:site'])).status === 'Open', '');
  check('board: Omega\'s status labels name Inbox, Up next and Doing', wb.toItem(issue(1, ['group:site', 'status:inbox'])).status === 'Inbox' && wb.toItem(issue(1, ['group:site', 'status:up-next'])).status === 'Up next' && wb.toItem(issue(1, ['group:site', 'status:doing'])).status === 'Doing', '');
  check('board: the waiting labels win over a status label', wb.toItem(issue(1, ['group:site', 'status:doing', 'needs-decision'])).status === 'Waiting on you' && wb.toItem(issue(1, ['group:site', 'status:inbox', 'waiting'])).status === 'Waiting on others', '');
  check('board: answered wins over everything, as Answered', wb.toItem(issue(1, ['group:site', 'answered', 'needs-decision', 'status:doing'])).status === 'Answered', '');
  check('board: the group and its keeper come from the group: label', wb.toItem(issue(1, ['group:terrath'])).group === 'terrath' && wb.toItem(issue(1, ['group:terrath'])).keeper === 'Bjorn' && wb.toItem(issue(1, ['group:site'])).repo === 'MasterRoachi/example', '');
  check('board: a keeper: label wins over the group\'s keeper, spelt as the list spells it', wb.toItem(issue(1, ['group:tools', 'keeper:homie'])).keeper === 'Homie' && wb.toItem(issue(1, ['group:games', 'keeper:theodyn'])).keeper === 'Theodyn' && wb.toItem(issue(1, ['group:tools'])).keeper === 'Omega', '');
  check('board: the groups list in his order', wb.GROUP_ORDER.join(' ') === 'work family games terrath orthodox site tools pc', wb.GROUP_ORDER.join(' '));
  check('board: an issue with no group, and a pull request, are not work', wb.toItem(issues[4]) === null && wb.toItem(issues[5]) === null, '');

  const db = sqliteD1();
  await wb.pollWork(db, 'tok', new Date('2026-12-16T10:00:00Z'), github([issues]));
  check('board: the poll reads search with the token, open issues only', calls[0].auth === 'Bearer tok' && decodeURIComponent(calls[0].url).includes('user:MasterRoachi is:issue is:open'), calls[0]?.url);
  let rows = db.sqlite.prepare('select * from work_items').all();
  check('board: a good poll stores only the work', rows.length === 4, String(rows.length));
  let poll = db.sqlite.prepare('select * from work_polls').get();
  check('board: and records that it worked', poll.ok === 1 && poll.items === 4 && poll.good_at === '2026-12-16T10:00:00.000Z', JSON.stringify(poll));

  await wb.pollWork(db, 'tok', new Date('2026-12-16T10:10:00Z'), github([], 403));
  rows = db.sqlite.prepare('select * from work_items').all();
  poll = db.sqlite.prepare('select * from work_polls').get();
  check('board: a failed poll keeps the last good copy', rows.length === 4, String(rows.length));
  check('board: and says why, keeping when it was last good', poll.ok === 0 && poll.error === 'GitHub search: 403' && poll.good_at === '2026-12-16T10:00:00.000Z' && poll.polled_at === '2026-12-16T10:10:00.000Z', JSON.stringify(poll));

  await wb.pollWork(db, 'tok', new Date(), github([issues], 200, { incomplete_results: true }));
  check('board: an incomplete search is refused, not stored', db.sqlite.prepare('select ok from work_polls').get().ok === 0 && db.sqlite.prepare('select count(*) n from work_items').get().n === 4, '');

  await wb.pollWork(db, undefined);
  check('board: with no token it records that and keeps the board', db.sqlite.prepare('select error from work_polls').get().error === 'WORK_GITHUB_TOKEN is not set' && db.sqlite.prepare('select count(*) n from work_items').get().n === 4, '');

  await wb.pollWork(db, 'tok', new Date(), github([[issues[0]]], 200, { total_count: 1 }));
  check('board: a closed issue drops off at the next good poll', db.sqlite.prepare('select count(*) n from work_items').get().n === 1, '');

  await wb.pollWork(db, 'tok', new Date(), github([issues]));
  const board = await wb.readBoard(db);
  check('board: Waiting on you first, oldest first, with its recommendation', board.waiting.map((i) => i.number).join() === '1,3' && board.waiting[1].recommended === 'take option A.', JSON.stringify(board.waiting.map((i) => [i.number, i.recommended])));
  check('board: the groups in the Work project\'s order', board.groups.map((g) => g.group).join() === 'terrath,site', board.groups.map((g) => g.group).join());
  check('board: each group by status: waiting on you, doing, waiting on others', board.groups[1].items.map((i) => i.status).join('|') === 'Waiting on you|Doing|Waiting on others', board.groups[1].items.map((i) => i.status).join('|'));
  check('board: labels come back as a list', Array.isArray(board.groups[1].items[0].labels), '');
  check('board: no cards yet is an empty map', JSON.stringify(board.cards) === '{}', JSON.stringify(board.cards));
  db.sqlite.prepare("INSERT INTO project_cards (repo, hash, set_at) VALUES ('the-world-of-terrath', '0123456789abcdef', '2026-12-21T10:00:00Z')").run();
  const carded = await wb.readBoard(db);
  check('board: each project\'s card by its short name', carded.cards['the-world-of-terrath'] === '0123456789abcdef', JSON.stringify(carded.cards));

  // Through the Worker: behind Access, GET only, on work. and not on the public site.
  const boardEnv = { ...env, DB: db };
  const get = (u, headers = {}) => worker.fetch(new Request(u, { headers }), boardEnv);
  let r = await get('https://work.masterroachi.com/work/api/board');
  check('board api: refused without Access', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));
  r = await get('https://work.masterroachi.com/work/api/board', { 'cf-access-jwt-assertion': 'stub-jwt' });
  const got = await r.json();
  check('board api: serves the board through Access', r.status === 200 && got.waiting.length === 2 && got.ok === true, JSON.stringify(got).slice(0, 200));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/board', { method: 'POST', headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), boardEnv);
  check('board api: read only', r.status === 405, String(r.status));
  r = await get('https://masterroachi.com/work/api/board', { 'cf-access-jwt-assertion': 'stub-jwt' });
  check('board api: not on the public site', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));

  // The ten-minute trigger runs the poll and nothing else.
  const waits = [];
  const realFetch = globalThis.fetch;
  let searched = 0;
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://api.github.com/search/issues')) searched += 1;
    return github([issues])(url, init);
  };
  try {
    await worker.scheduled({ cron: '*/10 * * * *', scheduledTime: Date.now() }, { ...env, DB: db, WORK_GITHUB_TOKEN: 'tok' }, { waitUntil: (p) => waits.push(p), passThroughOnException() {} });
    await Promise.all(waits);
  } finally {
    globalThis.fetch = realFetch;
  }
  check('board: the ten-minute trigger polls, and only that', searched === 1 && waits.length === 1, `${searched} ${waits.length}`);
  fs.rmSync(boardBundle, { force: true });
}

// "Due elsewhere" and the morning reminder (24 Dec 2026): the CRM's and
// Ohana's Today entrypoints, faked here. Made-up tasks only.
{
  const dueBundle = path.join(os.tmpdir(), 'master-roachi-due-bundle.mjs');
  execFileSync('npx', ['esbuild', 'worker/due.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${dueBundle}`], { stdio: 'pipe', shell: true });
  const due = await import(pathToFileURL(dueBundle).href);
  const C = 'clients.masterroachi.com';
  const task = (extra = {}) => ({ kind: 'billing', title: 'An invoice to send', due: '2026-12-20', url: `https://${C}/clients/7`, ...extra });

  {
    const fam = (v) => ({ familyAnswers: async () => v });
    const url = 'https://family.masterroachi.com/#/family';
    const said = async (...args) => JSON.stringify(await due.readFamily(...args));
    const silent = '{"ok":false,"answers":null}';
    check('due: family answers pass as a count and their link', (await said(fam({ waiting: 3, url }))) === JSON.stringify({ ok: true, answers: { waiting: 3, url } }));
    check('due: no family answers waiting is an answer, with nothing to show', (await said(fam({ waiting: 0, url }))) === '{"ok":true,"answers":null}');
    check('due: the tree not bound is silent', (await said(undefined)) === silent);
    check('due: a failed family call is silent', (await said({ familyAnswers: async () => { throw new Error('down'); } })) === silent);
    check('due: a family link to another host is refused', (await said(fam({ waiting: 2, url: 'https://evil.example/#/family' }))) === silent);
    check('due: a family answer in the wrong shape is silent', (await said(fam({ waiting: 'two', url }))) === silent && (await said(fam(null))) === silent);
    check('due: a slow family call is silent', (await said({ familyAnswers: () => new Promise(() => {}) }, 20)) === silent);
    const all = await due.readDue({ FAMILY: fam({ waiting: 1, url }) }, 20);
    check('due: the whole read says which answered', all.familyOk === true && all.family?.waiting === 1 && all.sources.every((s) => s.ok === false), JSON.stringify(all));
  }
  check('due: a good task passes as it is', JSON.stringify(due.cleanItem(task(), C)) === JSON.stringify(task()), JSON.stringify(due.cleanItem(task(), C)));
  check('due: a null date is allowed, an impossible one is not', due.cleanItem(task({ due: null }), C)?.due === null && due.cleanItem(task({ due: '2026-02-30' }), C) === null && due.cleanItem(task({ due: '20 Dec' }), C) === null, '');
  check('due: a link off the source\'s own host is dropped', due.cleanItem(task({ url: 'https://evil.example/x' }), C) === null && due.cleanItem(task({ url: `http://${C}/x` }), C) === null && due.cleanItem(task({ url: `https://${C}.evil.example/` }), C) === null && due.cleanItem(task({ url: 'javascript:alert(1)' }), C) === null, '');
  check('due: a link with credentials is dropped', due.cleanItem(task({ url: `https://a:b@${C}/x` }), C) === null, '');
  check('due: words are trimmed and capped', due.cleanItem(task({ title: '  ' + 'x'.repeat(300) }), C)?.title.length === 140 && due.cleanItem(task({ title: '   ' }), C) === null, '');
  check('due: not an object, not an item', due.cleanItem(null, C) === null && due.cleanItem('task', C) === null && due.cleanItem({ kind: 1 }, C) === null, '');

  const src = { key: 'clients', name: 'The CRM', host: C };
  let got = await due.askSource(src, undefined);
  check('due: an unbound source says it is not connected', got.ok === false && got.error === 'not connected yet', JSON.stringify(got));
  got = await due.askSource(src, { openTasks: async () => ({ tasks: [task(), task({ url: 'https://evil.example/' })], total: 9 }) });
  check('due: a good answer keeps the good items and the total', got.ok && got.items.length === 1 && got.total === 9, JSON.stringify(got));
  got = await due.askSource(src, { openTasks: async () => ({ tasks: Array.from({ length: 30 }, () => task()), total: 30 }) });
  check('due: at most 20 items from a source', got.items.length === 20 && got.total === 30, String(got.items.length));
  got = await due.askSource(src, { openTasks: async () => ({ tasks: [task()], total: -4 }) });
  check('due: a nonsense total falls back to the count', got.total === 1, String(got.total));
  got = await due.askSource(src, { openTasks: async () => { throw new Error('down'); } });
  check('due: a throw is said, not shown as nothing', got.ok === false && got.error === 'didn’t answer' && got.items.length === 0, JSON.stringify(got));
  got = await due.askSource(src, { openTasks() { throw new Error('sync'); } });
  check('due: a synchronous throw too', got.ok === false, JSON.stringify(got));
  got = await due.askSource(src, { openTasks: () => new Promise(() => {}) }, 30);
  check('due: a source that hangs is cut off and said', got.ok === false && got.error === 'didn’t answer in time', JSON.stringify(got));
  got = await due.askSource(src, { openTasks: async () => [task()] });
  check('due: the wrong shape is said', got.ok === false && /shape/.test(got.error), JSON.stringify(got));
  // Inside Work since 26 Dec 2026: the CRM's links may be to its folder on work., and it adds unpaid counts.
  const inside = { ...src, inside: '/work/clients/' };
  got = await due.askSource(inside, { openTasks: async () => ({ tasks: [task({ url: 'https://work.masterroachi.com/work/clients/#/b/3/' }), task({ url: 'https://work.masterroachi.com/work/shop/' })], total: 2 }) });
  check('due: a CRM link to its folder on work. passes, any other work. page does not', got.items.length === 1 && got.items[0].url.includes('/work/clients/'), JSON.stringify(got.items));
  got = await due.askSource(inside, { openTasks: async () => ({ tasks: [], total: 0 }), unpaid: async () => ({ overdue: 1, unpaid: 3, url: 'https://work.masterroachi.com/work/clients/#money' }) });
  check('due: the CRM\'s unpaid counts come with the list', got.ok && got.unpaid?.unpaid === 3 && got.unpaid?.overdue === 1, JSON.stringify(got));
  got = await due.askSource(inside, { openTasks: async () => ({ tasks: [], total: 0 }), unpaid: async () => ({ overdue: 1, unpaid: 3, url: 'https://evil.example/' }) });
  check('due: unpaid counts with a link off its own are left out', got.ok && got.unpaid === undefined, JSON.stringify(got));
  got = await due.askSource(inside, { openTasks: async () => ({ tasks: [task()], total: 1 }), unpaid: async () => { throw new Error('down'); } });
  check('due: a failing unpaid() leaves the list standing', got.ok && got.items.length === 1 && got.unpaid === undefined, JSON.stringify(got));

  const day = '2026-12-25';
  const ok = (dates, total = dates.length) => ({ key: 'x', name: 'X', ok: true, error: null, items: dates.map((d) => task({ due: d })), total });
  const down = { key: 'ohana', name: 'Ohana', ok: false, error: 'didn’t answer', items: [], total: 0 };
  const says = (want, ...args) => {
    const text = due.reminderText(...args);
    check(`reminder: ${want}`, text === want, String(text));
  };
  says('3 quick answers, 2 questions that need time, 2 things due', 3, 2, [ok([day]), ok(['2026-12-18'])], day);
  says('1 quick answer, 1 question that needs time, 1 thing due', 1, 1, [ok([day])], day);
  says('2 things due and 3 older', 0, 0, [ok([day, '2026-12-17', '2026-11-21']), ok(['2026-12-24', '2026-11-21'])], day);
  says('1 older thing still due', 0, 0, [ok(['2026-11-21'])], day);
  // Past the twenty a source lists, ahead, or undated: not known to be older.
  says('1 thing due and 4 more', 0, 0, [ok([day, '2026-11-21'], 5)], day);
  says('1 thing due and 2 more', 0, 0, [ok([day, '2026-12-29', null])], day);
  says('2 quick answers · Ohana didn’t answer', 2, 0, [ok([]), down], day);
  says('1 thing due · The PC last reported 2 days ago', 0, 0, [ok([day])], day, 'The PC last reported 2 days ago');
  says('The PC last reported 2 days ago', 0, 0, [ok([])], day, 'The PC last reported 2 days ago');
  check('reminder: nothing to say is null', due.reminderText(0, 0, [ok([]), { ...down, error: 'not connected yet' }], day) === null, '');
  check('reminder: the day is Johannesburg\'s', due.sastDay(new Date('2026-12-24T22:30:00Z')) === '2026-12-25' && due.sastDay(new Date('2026-12-24T04:30:00Z')) === '2026-12-24', '');

  // The run itself, against the real tables.
  const db = sqliteD1();
  const put = (n, labels) => db.sqlite.prepare("insert into work_items (repo, number, title, url, status, grp, keeper, labels, recommended, created_at, updated_at) values ('MasterRoachi/example', ?, 't', 'u', ?, 'site', 'Fjord', ?, null, '2026-12-01', '2026-12-01')").run(n, labels.includes('needs-decision') ? 'Waiting on you' : 'Doing', JSON.stringify(labels));
  put(1, ['group:site', 'needs-decision']);
  put(2, ['group:site', 'needs-decision', 'needs-time']);
  put(3, ['group:site', 'status:doing']);
  check('reminder: waiting split by needs-time', JSON.stringify(await due.waitingCounts(db)) === '{"quick":1,"slow":1}', JSON.stringify(await due.waitingCounts(db)));

  const sent = [];
  const ohana = (reach) => ({ openTasks: async () => ({ tasks: [task({ url: 'https://ohana.masterroachi.com/bills' })], total: 1 }), notify: async (text, url) => (sent.push([text, url]), reach) });
  const crm = { openTasks: async () => ({ tasks: [task()], total: 4 }) };
  const at = new Date('2026-12-25T04:30:00Z');
  const row = () => db.sqlite.prepare("select * from morning_reminders where day = '2026-12-25'").get();
  await due.sendMorningReminder(db, { CLIENTS_DUE: crm, OHANA_DUE: ohana(0) }, at);
  check('reminder: sent through Ohana with counts and Today\'s link', sent.length === 1 && sent[0][0] === '1 quick answer, 1 question that needs time, 2 things due and 3 more' && sent[0][1] === 'https://work.masterroachi.com/work/', JSON.stringify(sent));
  check('reminder: 0 phones is recorded as not delivered', row().reached === 0 && row().error === 'reached no phone (not reachable, notifications off, or already said today)', JSON.stringify(row()));
  await due.sendMorningReminder(db, { CLIENTS_DUE: crm, OHANA_DUE: ohana(2) }, at);
  check('reminder: an undelivered day may be tried again', sent.length === 2 && row().reached === 2 && row().error === null, JSON.stringify(row()));
  await due.sendMorningReminder(db, { CLIENTS_DUE: crm, OHANA_DUE: ohana(2) }, at);
  check('reminder: a delivered day is not sent twice', sent.length === 2, String(sent.length));
  const run = (feed, at) => db.sqlite.prepare("insert into feed_runs (feed, generated_at, received_at, host, items) values (?, ?, ?, 'rig', 1)").run(feed, at, at);
  check('reminder: a PC that has never reported is not called silent', (await due.pcLine(db, at)) === null, '');
  run('hosts', '2026-12-22T00:30:00Z');
  run('repos', '2026-12-22T00:45:00Z');
  run('briefing', '2026-12-25T04:00:00Z');
  run('ideas', '2026-12-25T04:00:00Z');
  check('reminder: the PC\'s silence is counted from its newest report, not the briefing or the ideas', (await due.pcLine(db, at)) === 'The PC last reported 3 days ago', String(await due.pcLine(db, at)));
  await due.sendMorningReminder(db, { OHANA_DUE: ohana(1) }, new Date('2026-12-24T04:30:00Z'));
  check('reminder: and the message says so', /· The PC last reported 2 days ago$/.test(sent.at(-1)[0]), JSON.stringify(sent.at(-1)));
  sent.pop();
  run('hosts', '2026-12-24T00:30:00Z');
  check('reminder: a report within 36 hours says nothing', (await due.pcLine(db, at)) === null, '');
  const later = new Date('2026-12-26T04:30:00Z');
  await due.sendMorningReminder(db, { CLIENTS_DUE: crm }, later);
  const r26 = db.sqlite.prepare("select * from morning_reminders where day = '2026-12-26'").get();
  check('reminder: with Ohana unbound it records why', r26.reached === null && r26.error === 'Ohana is not connected', JSON.stringify(r26));
  await due.sendMorningReminder(db, { CLIENTS_DUE: crm, OHANA_DUE: { ...ohana(1), notify: async () => { throw new Error('x'); } } }, new Date('2026-12-27T04:30:00Z'));
  check('reminder: a failed push is recorded', db.sqlite.prepare("select error from morning_reminders where day = '2026-12-27'").get().error === 'Ohana didn’t answer', '');
  const empty = sqliteD1();
  await due.sendMorningReminder(empty, { CLIENTS_DUE: { openTasks: async () => ({ tasks: [], total: 0 }) }, OHANA_DUE: { openTasks: async () => ({ tasks: [], total: 0 }), notify: async (t) => (sent.push([t]), 1) } }, at);
  check('reminder: nothing to say sends nothing', sent.length === 2 && empty.sqlite.prepare('select error from morning_reminders').get().error === 'nothing to say', '');

  // Through the Worker: behind Access, GET only, work. only, and the cron.
  const dueEnv = { ...env, DB: db, CLIENTS_DUE: crm, OHANA_DUE: ohana(1) };
  const get = (u, headers = {}, e = dueEnv) => worker.fetch(new Request(u, { headers }), e);
  let r = await get('https://work.masterroachi.com/work/api/due');
  check('due api: refused without Access', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));
  r = await get('https://work.masterroachi.com/work/api/due', { 'cf-access-jwt-assertion': 'stub-jwt' });
  const body = await r.json();
  check('due api: both sources, the day and the last reminder', r.status === 200 && body.sources.map((s) => s.key).join() === 'ohana,clients' && body.sources[1].total === 4 && /^\d{4}-\d{2}-\d{2}$/.test(body.today) && body.reminder?.day === '2026-12-27', JSON.stringify(body).slice(0, 300));
  r = await get('https://work.masterroachi.com/work/api/due', { 'cf-access-jwt-assertion': 'stub-jwt' }, { ...env });
  const bare = await r.json();
  check('due api: unbound sources are said, not hidden', bare.sources.every((s) => s.ok === false && s.error === 'not connected yet') && bare.reminder === null, JSON.stringify(bare));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/due', { method: 'POST', headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), dueEnv);
  check('due api: read only', r.status === 405, String(r.status));
  r = await get('https://masterroachi.com/work/api/due', { 'cf-access-jwt-assertion': 'stub-jwt' });
  check('due api: not on the public site', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));

  const waits = [];
  const cronDb = sqliteD1();
  const pushes = [];
  // The real clock here, so the words depend on the day it runs.
  await worker.scheduled({ cron: '30 4 * * *', scheduledTime: Date.now() }, { ...env, DB: cronDb, CLIENTS_DUE: crm, OHANA_DUE: { ...ohana(1), notify: async (t) => (pushes.push(t), 1) } }, { waitUntil: (p) => waits.push(p), passThroughOnException() {} });
  await Promise.all(waits);
  check('reminder: the 04:30 trigger sends it, and only that', waits.length === 1 && pushes.length === 1 && /^5 things on the due lists$|^\d things due/.test(pushes[0]), JSON.stringify(pushes));
  const cfg = fs.readFileSync('wrangler.jsonc', 'utf8');
  check('reminder: wrangler.jsonc carries the same cron as MORNING_CRON', cfg.includes(`"${due.MORNING_CRON}"`), due.MORNING_CRON);
  check('due: wrangler.jsonc binds both Today entrypoints', /"CLIENTS_DUE", "service": "work-clients", "entrypoint": "Today"/.test(cfg) && /"OHANA_DUE", "service": "ohana", "entrypoint": "Today"/.test(cfg), '');
  fs.rmSync(dueBundle, { force: true });
}

// The rig's feeds (command#27, 16 Dec 2026): Omega's timers POST snapshots to
// /work/api/ingest with a service token verified against its own Access app,
// and the dashboard reads them back. Made-up hosts and projects only.
{
  const feedsBundle = path.join(os.tmpdir(), 'master-roachi-feeds-bundle.mjs');
  execFileSync(
    'npx',
    ['esbuild', 'worker/feeds.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${feedsBundle}`],
    { stdio: 'pipe', shell: true },
  );
  const fd = await import(pathToFileURL(feedsBundle).href);
  fd.resetAccessKeys?.();

  const TEAM = 'rig-team.cloudflareaccess.com';
  const pair = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  );
  const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'rig1' };
  const b64u = (bytes) => Buffer.from(bytes).toString('base64url');
  const sign = async (claims) => {
    const head = b64u(JSON.stringify({ alg: 'RS256', kid: 'rig1' }));
    const body = b64u(JSON.stringify(claims));
    const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(`${head}.${body}`));
    return `${head}.${body}.${b64u(new Uint8Array(sig))}`;
  };
  // Valid at the fixed clock the posts below run at (16 Dec 2026), whenever this runs.
  const exp = Math.max(Math.floor(Date.now() / 1000), Math.floor(Date.parse('2026-12-16T12:00:00Z') / 1000)) + 86_400;
  const rigToken = await sign({ aud: ['ingest-aud'], iss: `https://${TEAM}`, exp });
  const humanToken = await sign({ aud: ['human-aud'], iss: `https://${TEAM}`, exp });
  const certs = async (input) =>
    String(input) === `https://${TEAM}/cdn-cgi/access/certs`
      ? new Response(JSON.stringify({ keys: [jwk] }), { status: 200 })
      : new Response('no', { status: 500 });

  const db = sqliteD1();
  const ingestEnv = { DB: db, WORK_ACCESS_TEAM: TEAM, WORK_INGEST_AUD: 'ingest-aud', WORK_INGEST_BLOCK: 'madeupsecretword, another' };
  const notFound = async () => new Response('404 page', { status: 404 });
  const at = (iso) => new Date(iso);
  const post = (body, { token = rigToken, env: e = ingestEnv, now = at('2026-12-16T12:00:00Z'), raw } = {}) =>
    fd.handleIngest(
      new Request('https://work.masterroachi.com/work/api/ingest', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(token ? { 'cf-access-jwt-assertion': token } : {}) },
        body: raw ?? JSON.stringify(body),
      }),
      e,
      notFound,
      now,
      certs,
    );
  const hosts = (generated_at, items) => ({ feed: 'hosts', version: 1, generated_at, host: 'rig', items });
  const hostA = { hostname: 'a.example.com', project: 'alpha', group: 'site', expected: 'Access: owner', http_status: 200, access: { gated: false, app: null }, alert: 'should be behind Access but answers open', checked_at: '2026-12-16T11:59:00Z' };
  const hostB = { hostname: 'b.example.com', project: 'beta', group: 'site', expected: 'open', http_status: 200, access: { gated: false, app: null }, alert: null, checked_at: '2026-12-16T11:59:00Z' };

  let r = await post(hosts('2026-12-16T11:00:00Z', [hostA]), { token: null });
  check('ingest: no token is the 404 page', (await r.text()) === '404 page', String(r.status));
  r = await post(hosts('2026-12-16T11:00:00Z', [hostA]), { token: humanToken });
  check('ingest: the human app\'s token does not pass', (await r.text()) === '404 page', String(r.status));
  r = await post(hosts('2026-12-16T11:00:00Z', [hostA]), { env: { ...ingestEnv, WORK_INGEST_AUD: undefined } });
  check('ingest: with no Audience set, nothing passes', (await r.text()) === '404 page', String(r.status));
  r = await post(hosts('2026-12-16T11:00:00Z', [hostA]), { env: { ...ingestEnv, WORK_INGEST_BLOCK: '' } });
  check('ingest: with no block list set, every POST is refused', r.status === 503, String(r.status));
  r = await post(hosts('2026-12-16T11:00:00Z', [{ ...hostA, note: 'mentions MadeUpSecretWord here' }]));
  check('ingest: a blocked word, in any case, is a 400', r.status === 400, String(r.status));
  check('ingest: and nothing is stored', db.sqlite.prepare('select count(*) n from feed_hosts').get().n === 0 && db.sqlite.prepare('select count(*) n from feed_runs').get().n === 0, '');
  r = await post(null, { raw: JSON.stringify(hosts('2026-12-16T11:00:00Z', [{ ...hostA, note: 'x'.repeat(1_000_001) }])) });
  check('ingest: over 1 MB is a 413', r.status === 413, String(r.status));
  for (const [label, bad] of [
    ['an unknown feed', { ...hosts('2026-12-16T11:00:00Z', []), feed: 'gates' }],
    ['an unknown version', { ...hosts('2026-12-16T11:00:00Z', []), version: 2 }],
    ['a time that is not UTC ISO', hosts('16 Dec 2026', [])],
    ['another host', { ...hosts('2026-12-16T11:00:00Z', []), host: 'laptop' }],
    ['items that are not a list', { ...hosts('2026-12-16T11:00:00Z', []), items: {} }],
    ['an item without its key', hosts('2026-12-16T11:00:00Z', [{ project: 'x' }])],
    ['a key twice', hosts('2026-12-16T11:00:00Z', [hostA, hostA])],
  ]) {
    r = await post(bad);
    check(`ingest: ${label} is a 400`, r.status === 400, String(r.status));
  }
  r = await post(null, { raw: '{not json' });
  check('ingest: not JSON is a 400', r.status === 400, String(r.status));

  r = await post(hosts('2026-12-16T11:00:00Z', [hostA, hostB]));
  let got = await r.json();
  check('ingest: a good snapshot is stored', r.status === 200 && got.stored === 2, JSON.stringify(got));
  const stored = db.sqlite.prepare("select * from feed_hosts where hostname = 'a.example.com'").get();
  check('ingest: with its fields mapped, access read from its object', stored.grp === 'site' && stored.gated === 0 && stored.http_status === 200 && stored.alert.startsWith('should be'), JSON.stringify(stored));
  r = await post(hosts('2026-12-16T11:00:00Z', [hostB]));
  got = await r.json();
  check('ingest: the same snapshot again is a duplicate, and changes nothing', r.status === 200 && got.duplicate === true && db.sqlite.prepare('select count(*) n from feed_hosts').get().n === 2, JSON.stringify(got));
  r = await post(hosts('2026-12-16T10:00:00Z', [hostB]));
  check('ingest: an older snapshot is a 409', r.status === 409, String(r.status));
  r = await post(hosts('2026-12-16T11:30:00Z', [hostB]));
  check('ingest: a newer one replaces the table', r.status === 200 && db.sqlite.prepare('select count(*) n from feed_hosts').get().n === 1, String(r.status));
  for (let n = 0; n < 32; n += 1) {
    await post(hosts(new Date(Date.parse('2026-12-16T11:31:00Z') + n * 60_000).toISOString(), [hostA]));
  }
  check('ingest: the last 30 runs per feed are kept', db.sqlite.prepare("select count(*) n from feed_runs where feed = 'hosts'").get().n === 30, String(db.sqlite.prepare("select count(*) n from feed_runs where feed = 'hosts'").get().n));

  r = await post({ feed: 'repos', version: 1, generated_at: '2026-12-16T11:00:00Z', host: 'rig', items: [
    { project: 'alpha', repo: 'Example/alpha', branch: 'main', ahead: 2, behind: 0, dirty: false, untracked: 0, fetch_ok: true },
    { project: 'beta', repo: 'Example/beta', branch: 'main', ahead: 0, behind: 0, dirty: true, untracked: 1, fetch_ok: true },
    { project: 'gamma', repo: null, branch: 'main', ahead: null, behind: null, dirty: false, untracked: 0, fetch_ok: false },
    { project: 'delta', repo: 'Example/delta', branch: 'main', ahead: 0, behind: 0, dirty: false, untracked: 3, fetch_ok: true },
  ] });
  check('ingest: the repos feed is stored', r.status === 200, String(r.status));
  r = await post({ feed: 'projects', version: 1, generated_at: '2026-12-14T11:00:00Z', host: 'rig', items: [{ key: 'alpha', name: 'Alpha', group: 'site', state: 'active', hosts: ['a.example.com', 7] }] });
  check('ingest: the projects feed is stored, hosts kept as a list of names', r.status === 200 && db.sqlite.prepare("select hosts from feed_projects").get().hosts === '["a.example.com"]', String(r.status));

  const rig = await fd.readRig(db, at('2026-12-16T12:00:00Z'));
  check('rig: hosts with an alert, and only those', rig.hosts.length === 1 && rig.hosts[0].hostname === 'a.example.com' && rig.hosts[0].group === 'site', JSON.stringify(rig.hosts));
  check('rig: repos ahead, dirty or with a failed fetch; untracked alone is not a flag', rig.repos.map((x) => x.project).join() === 'alpha,beta,gamma' && rig.repos.find((x) => x.project === 'gamma').fetch_ok === false && rig.repos.find((x) => x.project === 'beta').dirty === true, JSON.stringify(rig.repos.map((x) => x.project)));
  check('rig: each feed\'s age, stale past 36 hours', rig.feeds.find((f) => f.feed === 'hosts').stale === false && rig.feeds.find((f) => f.feed === 'projects').stale === true && rig.feeds.find((f) => f.feed === 'repos').items === 4, JSON.stringify(rig.feeds));
  check('rig: the ideas, sent once, have no age', !rig.feeds.some((f) => f.feed === 'ideas') && rig.feeds.length === fd.FEEDS.length - 1, JSON.stringify(rig.feeds.map((f) => f.feed)));
  check('rig: and the counts', rig.counts.hosts === 1 && rig.counts.repos === 4 && rig.counts.projects === 1, JSON.stringify(rig.counts));
  const empty = await fd.readRig(sqliteD1(), at('2026-12-16T12:00:00Z'));
  check('rig: a feed never received is stale, with no times', empty.feeds.every((f) => f.stale && f.generatedAt === null), JSON.stringify(empty.feeds));

  // Each repo's check (command#34): state.json under the repos item's `check`.
  {
    const cdb = sqliteD1();
    const send = (feed, generated_at, items) => post({ feed, version: 1, generated_at, host: 'rig', items }, { env: { ...ingestEnv, DB: cdb } });
    const state = (passed, commit, ran_at) => ({ schema: 1, repo: 'x', branch: 'main', commit, tree: 't', dirty: false, command: 'npm run check', passed, exit: passed ? 0 : 1, ran_at, duration_s: 43, figures: { tests_passed: 9, tests_total: 9, nested: { no: 1 } }, extra: 'ignored' });
    r = await send('projects', '2026-12-16T11:00:00Z', [
      { key: 'one', name: 'One', check: 'npm run check' },
      { key: 'two', name: 'Two', check: 'make test' },
      { key: 'three', name: 'Three', check: 'npm test' },
      { key: 'four', name: 'Four', check: null },
    ]);
    r = await send('repos', '2026-12-16T11:00:00Z', [
      { project: 'one', repo: 'Example/one', last_commit_sha: 'aaa', fetch_ok: true, check: state(true, 'aaa', '2026-12-16T13:00:00+02:00') },
      { project: 'two', repo: 'Example/two', last_commit_sha: 'bbb', fetch_ok: true, check: state(false, 'old', '2026-12-16T13:00:00+02:00') },
      { project: 'three', repo: 'Example/three', fetch_ok: true, check: null },
      { project: 'four', repo: 'Example/four', fetch_ok: true, check: null },
    ]);
    check('checks: a repos snapshot with state.json is stored, unknown keys ignored', r.status === 200, String(r.status));
    const ck = (await fd.readRig(cdb, at('2026-12-16T12:00:00Z'))).checks;
    const by = Object.fromEntries(ck.map((c) => [c.project, c]));
    check('checks: passed on the last commit, with its figures (flat only)', by.one.state === 'passed' && by.one.current === true && by.one.durationS === 43 && by.one.figures.tests_total === 9 && !('nested' in by.one.figures), JSON.stringify(by.one));
    check('checks: failed, on an older commit', by.two.state === 'failed' && by.two.current === false, JSON.stringify(by.two));
    check('checks: a check set but never run is "never"; no check in the registry is "none"', by.three.state === 'never' && by.four.state === 'none' && by.three.ranAt === null, JSON.stringify([by.three, by.four]));
    check('checks: a working-folder result is not marked ci', by.one.ci === false, JSON.stringify(by.one));
    check('checks: a failure is not a time-out', by.two.timedOut === false && by.one.timedOut === false, JSON.stringify(by.two));
    r = await send('repos', '2026-12-16T11:30:00Z', [{ project: 'two', repo: 'Example/two', last_commit_sha: 'bbb', fetch_ok: true, check: { ...state(false, 'bbb', '2026-12-16T13:20:00+02:00'), exit: 124 } }]);
    const slow = (await fd.readRig(cdb, at('2026-12-16T12:00:00Z'))).checks[0];
    check('checks: exit 124 is gate stopping a slow one', slow.state === 'failed' && slow.timedOut === true, JSON.stringify(slow));

    // gate-ci (command#35): current means the pushed head when the item has one.
    r = await send('repos', '2026-12-16T12:00:00Z', [
      { project: 'one', repo: 'Example/one', last_commit_sha: 'local', pushed_sha: 'pushed', fetch_ok: true, check: { ...state(true, 'pushed', '2026-12-16T13:30:00+02:00'), source: 'ci' } },
      { project: 'two', repo: 'Example/two', last_commit_sha: 'bbb', pushed_sha: 'newer', fetch_ok: true, check: { ...state(true, 'bbb', '2026-12-16T13:30:00+02:00'), source: 'ci' } },
      { project: 'three', repo: 'Example/three', last_commit_sha: 'ccc', fetch_ok: true, check: { ...state(true, 'ccc', '2026-12-16T13:30:00+02:00'), command: 'npm test', source: 'elsewhere' } },
    ]);
    const ci = Object.fromEntries((await fd.readRig(cdb, at('2026-12-16T12:00:00Z'))).checks.map((c) => [c.project, c]));
    check('gate-ci: a CI result on the pushed head is current, whatever the working folder holds', ci.one.ci === true && ci.one.current === true, JSON.stringify(ci.one));
    check('gate-ci: a CI result behind the pushed head is not current', ci.two.ci === true && ci.two.current === false, JSON.stringify(ci.two));
    check('gate-ci: only source "ci" counts as CI; without pushed_sha the last commit is the head', ci.three.ci === false && ci.three.current === true, JSON.stringify(ci.three));

    // The review ladder's findings on 4f22946 (16 Dec).
    r = await send('projects', '2026-12-16T13:00:00Z', [
      { key: 'one', name: 'One', check: 'npm run check' },
      { key: 'two', name: 'Two', check: 'make test' },
      { key: 'three', name: 'Three', check: 'npm test' },
      { key: 'four', name: 'Four', check: null },
    ]);
    r = await send('repos', '2026-12-16T13:00:00Z', [
      { project: 'one', repo: 'Example/one', last_commit_sha: 'aaa', fetch_ok: true, check: { ...state(true, 'aaa', '2026-12-16T13:30:00+02:00'), dirty: true } },
      { project: 'two', repo: 'Example/two', last_commit_sha: 'bbb', fetch_ok: true, check: { ...state(true, 'bbb', '2026-12-16T13:30:00+02:00'), command: 'make old-test' } },
      { project: 'four', repo: 'Example/four', last_commit_sha: 'ddd', fetch_ok: true, check: state(false, 'ddd', '2026-12-16T13:30:00+02:00') },
      { project: 'stray', repo: 'Example/stray', last_commit_sha: 'eee', fetch_ok: true, check: null },
    ]);
    const rv = Object.fromEntries((await fd.readRig(cdb, at('2026-12-16T12:00:00Z'))).checks.map((c) => [c.project, c]));
    check('review: a check run on uncommitted edits is never current', rv.one.state === 'passed' && rv.one.current === false, JSON.stringify(rv.one));
    check('review: a pass under an older check command is not current', rv.two.state === 'passed' && rv.two.current === false, JSON.stringify(rv.two));
    check('review: no check in the registry shows nothing, even with a leftover state.json', rv.four.state === 'none' && rv.four.ranAt === null, JSON.stringify(rv.four));
    check('review: a project missing from the registry is "none", not "never"', rv.stray.state === 'none', JSON.stringify(rv.stray));

    // Dependabot PRs (16 Dec): gate-ci's result per open PR, never the check cell.
    r = await send('repos', '2026-12-16T14:00:00Z', [
      { project: 'one', repo: 'Example/one', last_commit_sha: 'aaa', fetch_ok: true, check: { ...state(true, 'aaa', '2026-12-16T13:30:00+02:00'), source: 'ci' }, dependabot: [
        { number: 14, url: 'https://github.com/Example/one/pull/14', commit: 'p14', passed: false, exit: 1, timed_out: false, ran_at: '2026-12-16T13:40:00+02:00', duration_s: 80, extra: 'x' },
        { number: 13, url: 'javascript:alert(1)', commit: 'p13', passed: true, exit: 0, timed_out: false, ran_at: '2026-12-16T13:35:00+02:00', duration_s: 70 },
        { number: 15, url: 'https://github.com/Example/one/pull/15', commit: null, passed: null, exit: null, timed_out: null, ran_at: null, duration_s: null },
        { url: 'https://github.com/Example/one/pull/x' },
        'junk',
      ] },
      { project: 'two', repo: 'Example/two', last_commit_sha: 'bbb', fetch_ok: true, check: null, dependabot: [] },
      { project: 'three', repo: 'Example/three', last_commit_sha: 'ccc', fetch_ok: true, check: null },
    ]);
    const dr = await fd.readRig(cdb, at('2026-12-16T12:00:00Z'));
    const d1 = dr.dependabot.find((d) => d.project === 'one');
    check('dependabot: each open PR is kept, unknown keys and entries without a number dropped', dr.dependabot.length === 1 && d1.prs.length === 3 && !('extra' in d1.prs[0]), JSON.stringify(dr.dependabot));
    check('dependabot: only https links are kept', d1.prs.find((p) => p.number === 13).url === null && d1.prs.find((p) => p.number === 14).url.startsWith('https://'), JSON.stringify(d1.prs));
    check('dependabot: a PR not checked yet keeps nulls', d1.prs.find((p) => p.number === 15).commit === null && d1.prs.find((p) => p.number === 15).passed === null, JSON.stringify(d1.prs));
    check('dependabot: a failing PR leaves the default branch\'s check alone', dr.checks.find((c) => c.project === 'one').state === 'passed', JSON.stringify(dr.checks.find((c) => c.project === 'one')));
  }

  // The Morning Briefing (command#28): the fourth feed, one item a morning.
  const brief = (generated_at, items) => ({ feed: 'briefing', version: 1, generated_at, host: 'rig', items });
  const made = { date: '2026-12-16', title: 'Made up', saint: { name: 'A made-up saint' }, session: [{ who: 'X', what: 'a step' }] };
  r = await post(brief('2026-12-16T09:50:00Z', [made, { ...made, date: '2026-12-15' }]));
  check('briefing: more than one item is a 400', r.status === 400, String(r.status));
  r = await post(brief('2026-12-16T09:50:00Z', [{ ...made, date: '16 Dec' }]));
  check('briefing: a date that is not YYYY-MM-DD is a 400', r.status === 400, String(r.status));
  r = await post(brief('2026-12-16T09:50:00Z', [made]));
  check('briefing: the morning\'s briefing is stored', r.status === 200, String(r.status));
  let bread = await fd.readBriefing(db, at('2026-12-16T12:00:00Z'));
  check('briefing: read back whole, with its date and build time', bread.date === '2026-12-16' && bread.generatedAt === '2026-12-16T09:50:00Z' && bread.stale === false && bread.briefing.saint.name === 'A made-up saint' && bread.briefing.session[0].what === 'a step', JSON.stringify(bread).slice(0, 160));
  r = await post(brief('2026-12-17T09:50:00Z', [{ ...made, date: '2026-12-17' }]));
  bread = await fd.readBriefing(db, at('2026-12-19T12:00:00Z'));
  check('briefing: the next morning replaces it, and two days on it is stale', r.status === 200 && bread.date === '2026-12-17' && bread.stale === true && db.sqlite.prepare('select count(*) n from feed_briefing').get().n === 1, JSON.stringify({ date: bread.date, stale: bread.stale }));
  r = await post(brief('2026-12-18T09:50:00Z', [{ ...made, note: 'a MADEUPSECRETWORD row' }]));
  check('briefing: a blocked word anywhere refuses the morning, the last one stays', r.status === 400 && db.sqlite.prepare('select date from feed_briefing').get().date === '2026-12-17', String(r.status));
  const none = await fd.readBriefing(sqliteD1(), at('2026-12-16T12:00:00Z'));
  check('briefing: none yet reads as null and stale', none.briefing === null && none.date === null && none.stale === true, JSON.stringify(none));

  // The game pages (command#39/#40): one game a POST, upserted by key, newer
  // per game wins. A made-up game only.
  const gamesFeed = (generated_at, items) => ({ feed: 'games', version: 1, generated_at, host: 'rig', items });
  const pageA = { schema: 1, key: 'made-up-game', premise: 'A made-up premise.', milestones: [{ id: 'M1', name: 'First', steps: [] }] };
  const pageB = { ...pageA, key: 'other-game', premise: 'A second premise.' };
  const gameRow = (key) => db.sqlite.prepare('select generated_at, body from feed_games where key = ?').get(key);
  r = await post(gamesFeed('2026-12-16T10:00:00Z', [pageA, pageB]));
  check('games: more than one page a POST is a 400', r.status === 400, String(r.status));
  r = await post(gamesFeed('2026-12-16T10:00:00Z', [{ ...pageA, key: 'Not A Slug' }]));
  check('games: a key that is not a slug is a 400', r.status === 400, String(r.status));
  r = await post(gamesFeed('2026-12-16T10:00:00Z', [{ key: 'made-up-game', premise: 'x' }]));
  check('games: a page without schema 1 and milestones is a 400', r.status === 400, String(r.status));
  r = await post(gamesFeed('2026-12-16T10:00:00Z', [pageA]));
  check('games: a page is stored', r.status === 200 && JSON.parse(gameRow('made-up-game').body).premise === 'A made-up premise.', String(r.status));
  r = await post(gamesFeed('2026-12-16T10:00:00Z', [pageB]));
  check('games: a second game sent in the same second is stored beside it', r.status === 200 && gameRow('other-game') && gameRow('made-up-game'), String(r.status));
  check('games: the feed runs once for the feed age', db.sqlite.prepare("select count(*) n from feed_runs where feed = 'games'").get().n === 1, '');
  got = await (await post(gamesFeed('2026-12-16T10:00:00Z', [pageA]))).json();
  check('games: the same page again is a duplicate', got.duplicate === true, JSON.stringify(got));
  r = await post(gamesFeed('2026-12-16T09:00:00Z', [{ ...pageA, premise: 'older' }]));
  check('games: an older page of that game is a 409, and the stored one stays', r.status === 409 && JSON.parse(gameRow('made-up-game').body).premise === 'A made-up premise.', String(r.status));
  r = await post(gamesFeed('2026-12-16T11:00:00Z', [{ ...pageA, premise: 'newer' }]));
  check('games: a newer page replaces only that game', r.status === 200 && JSON.parse(gameRow('made-up-game').body).premise === 'newer' && gameRow('other-game'), String(r.status));
  r = await post(gamesFeed('2026-12-16T11:30:00Z', [{ ...pageB, note: 'a madeupsecretword' }]));
  check('games: a blocked word refuses the page, the last one stays', r.status === 400 && JSON.parse(gameRow('other-game').body).premise === 'A second premise.', String(r.status));
  r = await post(gamesFeed('2026-12-16T11:40:00Z', [{ key: 'other-game', remove: true }]));
  check('games: {key, remove} drops that game alone', r.status === 200 && gameRow('other-game').body === '' && JSON.parse(gameRow('made-up-game').body).premise === 'newer', String(r.status));
  got = await (await post(gamesFeed('2026-12-16T11:40:00Z', [{ key: 'other-game', remove: true }]))).json();
  check('games: the same removal again is a duplicate', got.duplicate === true, JSON.stringify(got));
  r = await post(gamesFeed('2026-12-16T11:35:00Z', [pageB]));
  check('games: a page older than its removal is a 409, so it stays removed', r.status === 409 && gameRow('other-game').body === '', String(r.status));
  r = await post(gamesFeed('2026-12-16T11:45:00Z', [pageB]));

  const gmBundle = path.join(os.tmpdir(), 'master-roachi-games-bundle.mjs');
  execFileSync('npx', ['esbuild', 'worker/games.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${gmBundle}`], { stdio: 'pipe', shell: true });
  const gm = await import(pathToFileURL(gmBundle).href);
  db.sqlite.prepare("insert or replace into feed_projects (key, name, grp, state, github) values ('made-up-game', 'Made Up', 'games', 'paused', 'example/made-up')").run();
  // A game the registry no longer lists (renamed or retired) leaves Work by
  // itself; the registry here holds made-up-game and the projects feed's own row.
  const listed = (await gm.readGames(db)).map((g) => g.key);
  check('games: a game the registry does not list is left out', listed.includes('made-up-game') && !listed.includes('other-game'), JSON.stringify(listed));
  check('games: and its page reads as none', (await gm.readGame(db, 'other-game')) === null, '');
  const kept = db.sqlite.prepare('select * from feed_projects').all();
  db.sqlite.prepare('delete from feed_projects').run();
  check('games: an empty registry hides nothing', (await gm.readGames(db)).length === 2, '');
  const ins = db.sqlite.prepare('insert into feed_projects (key, name, grp, state, github) values (?, ?, ?, ?, ?)');
  for (const k of kept) ins.run(k.key, k.name, k.grp, k.state, k.github);
  db.sqlite.prepare("insert or replace into feed_projects (key, name) values ('other-game', null)").run();
  const glist = await gm.readGames(db);
  check('games: the list joins the registry, by name', glist.length === 2 && glist[0].name === 'Made Up' && glist[0].state === 'paused' && glist[0].repo === 'example/made-up' && glist[1].name === 'other-game', JSON.stringify(glist));
  const gone = await gm.readGame(db, 'made-up-game');
  check('games: one game reads back whole', gone?.page?.premise === 'newer' && gone.group === 'games', JSON.stringify(gone).slice(0, 160));
  check('games: no page is null', (await gm.readGame(db, 'nothing')) === null, '');
  const bucket = { get: async (key) => (key === '0123456789abcdef.s.webp' ? { body: new Blob(['webp']).stream(), size: 4, httpEtag: '"e"' } : null) };
  let m = await gm.serveGameMedia('0123456789abcdef.s.webp', bucket, async () => false);
  check('game media: refused without Access', m.status === 404, String(m.status));
  m = await gm.serveGameMedia('0123456789abcdef.s.webp', bucket, async () => true);
  check('game media: a picture is served private and immutable', m.status === 200 && m.headers.get('content-type') === 'image/webp' && m.headers.get('cache-control').startsWith('private') && m.headers.get('cache-control').includes('immutable'), `${m.status} ${m.headers.get('cache-control')}`);
  for (const bad of ['../secrets', '0123456789abcdef.webp', '0123456789ABCDEF.s.webp', '0123456789abcdef.s.webp/x', 'x.s.webp', '']) {
    m = await gm.serveGameMedia(bad, bucket, async () => true);
    check(`game media: "${bad}" is not a picture name`, m.status === 404, String(m.status));
  }
  m = await gm.serveGameMedia('0123456789abcdef.l.webp', bucket, async () => true);
  check('game media: a missing picture is a 404', m.status === 404, String(m.status));
  m = await gm.serveGameMedia('0123456789abcdef.s.webp', undefined, async () => true);
  check('game media: with no bucket bound, a 503', m.status === 503, String(m.status));
  fs.rmSync(gmBundle, { force: true });

  // A game's design documents (command#47/#48): the whole set a POST, newer wins. Made-up documents.
  const docsFeed = (generated_at, set) => ({ feed: 'game_docs', version: 1, generated_at, host: 'rig', items: [set] });
  const docA = { slug: 'design-alpha', file: 'design/alpha.md', folder: 'design', title: 'Alpha', opener: '', says: 'First.', outline: [{ level: 1, text: 'Alpha', id: 'alpha' }, { level: 2, text: 'Part', id: 'part' }, { level: 9, text: 'bad', id: 'x' }], markdown: '# Alpha\n\n## Part\n', media: { 'a.png': '0123456789abcdef', 'b.png': 'nope' } };
  const docB = { slug: 'notes', file: 'notes.md', folder: '', title: 'Notes', markdown: 'Plain.' };
  const docSet = (docs, extra = {}) => ({ key: 'made-up-game', commit: 'abc1234', dirty: false, docs, shelves: [{ name: 'One', says: 'Says.', entries: [{ name: 'Part', doc: 'design-alpha', anchor: 'part' }, { name: 'Gone', doc: 'missing', anchor: '' }] }], unsorted: ['notes', 'missing'], problems: ['drift'], ...extra });
  r = await post(docsFeed('2026-12-16T11:00:00Z', docSet([docA, docB])));
  got = await r.json();
  check('game docs: a set is stored, one row a document', r.status === 200 && got.stored === 2 && db.sqlite.prepare("select count(*) n from game_docs where game = 'made-up-game'").get().n === 2, JSON.stringify(got));
  let set = db.sqlite.prepare("select * from game_doc_sets where game = 'made-up-game'").get();
  check('game docs: shelf entries and unsorted keep only documents in the set', JSON.parse(set.shelves)[0].entries.length === 1 && JSON.parse(set.unsorted).join() === 'notes' && JSON.parse(set.problems)[0] === 'drift', set.shelves);
  let row = db.sqlite.prepare("select outline, media from game_docs where slug = 'design-alpha'").get();
  check('game docs: an outline keeps only real headings, media only hashes', JSON.parse(row.outline).length === 2 && Object.keys(JSON.parse(row.media)).join() === 'a.png', row.outline + row.media);
  r = await post(docsFeed('2026-12-16T11:00:00Z', docSet([docA])));
  check('game docs: a repeat is a duplicate, nothing changed', (await r.json()).duplicate === true && db.sqlite.prepare("select count(*) n from game_docs").get().n === 2, '');
  r = await post(docsFeed('2026-12-16T10:00:00Z', docSet([docA])));
  check('game docs: an older set is a 409', r.status === 409, String(r.status));
  r = await post(docsFeed('2026-12-16T11:30:00Z', docSet([docA])));
  check('game docs: a newer set replaces the old whole, a missing document is gone', r.status === 200 && db.sqlite.prepare("select group_concat(slug) s from game_docs").get().s === 'design-alpha', String(r.status));
  check('game docs: the feed\'s age is kept', db.sqlite.prepare("select items from feed_runs where feed = 'game_docs' order by generated_at desc").get().items === 1, '');
  for (const [label, bad] of [
    ['no key', { ...docSet([docA]), key: 'Bad Key' }],
    ['docs not a list', { ...docSet([docA]), docs: {} }],
    ['a document without a slug', docSet([{ ...docA, slug: '../x' }])],
    ['two documents with one slug', docSet([docA, docA])],
    ['a document without its markdown', docSet([{ ...docA, markdown: null }])],
  ]) {
    r = await post(docsFeed('2026-12-16T12:00:00Z', bad));
    check(`game docs: ${label} is a 400`, r.status === 400, String(r.status));
  }
  r = await post(docsFeed('2026-12-16T11:40:00Z', { key: 'made-up-game', remove: true }));
  got = await r.json();
  check('game docs: a remove drops the game\'s documents', r.status === 200 && got.removed === 'made-up-game' && db.sqlite.prepare("select count(*) n from game_docs").get().n === 0, JSON.stringify(got));
  r = await post(docsFeed('2026-12-16T11:35:00Z', docSet([docA])));
  check('game docs: a late, older set cannot bring them back', r.status === 409 && db.sqlite.prepare("select count(*) n from game_docs").get().n === 0, String(r.status));
  r = await post(null, { raw: JSON.stringify(docsFeed('2026-12-16T12:00:00Z', docSet([{ ...docB, markdown: 'x'.repeat(3_500_000) }]))) });
  check('game docs: a 3.5 MB set is taken (its own cap)', r.status === 200, String(r.status));
  r = await post(null, { raw: JSON.stringify(docsFeed('2026-12-16T12:30:00Z', docSet([{ ...docB, markdown: 'x'.repeat(8_000_001) }]))) });
  check('game docs: over 8 MB is a 413', r.status === 413, String(r.status));
  r = await post(null, { raw: JSON.stringify(hosts('2026-12-16T12:00:00Z', [{ ...hostA, note: 'x'.repeat(2_000_000) }])) });
  check('ingest: every other feed keeps the 1 MB cap', r.status === 413, String(r.status));

  // The agents feed (command#32): the Commands page's list, replaced whole.
  const agents = (generated_at, items) => ({ feed: 'agents', version: 1, generated_at, host: 'rig', items });
  const wt = { name: 'made-up-tool', kind: 'tool', does: 'Does a made-up thing.', use: 'When you want it.', who: 'you', examples: [{ cmd: 'made-up-tool list', does: 'lists' }, { nocmd: 1 }], project: '~/made/up' };
  const ag = { name: 'Madeup', kind: 'agent', does: 'Keeps a made-up thing.', who: 'shouting', launcher: '~/bin/madeup', resolves_to: 'roachi-agent madeup', version: '1.0' };
  r = await post(agents('2026-12-17T10:00:00Z', [wt, { name: 'nodoes', kind: 'tool' }]));
  check('agents: an item without what it does is a 400', r.status === 400, String(r.status));
  r = await post(agents('2026-12-17T10:00:00Z', [{ ...wt, kind: 'widget' }]));
  check('agents: an unknown kind is a 400', r.status === 400, String(r.status));
  r = await post(agents('2026-12-17T10:00:00Z', [wt, { ...wt, does: 'again' }]));
  check('agents: the same kind and name twice is a 400', r.status === 400, String(r.status));
  r = await post(agents('2026-12-17T10:00:00Z', [wt, { ...wt, kind: 'cli' }, ag]));
  check('agents: a good list is stored, the same name allowed under two kinds', r.status === 200 && db.sqlite.prepare('select count(*) n from feed_agents').get().n === 3, String(r.status));
  let cmds = await fd.readAgents(db, at('2026-12-17T12:00:00Z'));
  const tool = cmds.commands.find((c) => c.kind === 'tool');
  check('agents: read back, tools first, examples kept and a bad one dropped', cmds.commands[0].kind === 'tool' && tool.examples.length === 1 && tool.use === 'When you want it.' && tool.who === 'you' && cmds.stale === false, JSON.stringify(cmds).slice(0, 200));
  check('agents: an unknown who is left out', cmds.commands.find((c) => c.kind === 'agent').who === null, '');
  r = await post(agents('2026-12-17T11:00:00Z', [ag]));
  cmds = await fd.readAgents(db, at('2026-12-19T12:00:00Z'));
  check('agents: the next list replaces it, and two days on it is stale', r.status === 200 && cmds.commands.length === 1 && cmds.stale === true, JSON.stringify(cmds).slice(0, 120));

  // Through the Worker: the read is behind the human Access, the ingest is not.
  const wEnv = { ...env, DB: db };
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/feeds'), wEnv);
  check('feeds api: refused without Access', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/feeds', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), wEnv);
  got = await r.json();
  check('feeds api: serves the rig through Access', r.status === 200 && got.hosts.length === 1, JSON.stringify(got).slice(0, 120));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/ingest', { method: 'POST', headers: { 'cf-access-jwt-assertion': 'stub-jwt' }, body: '{}' }), wEnv);
  check('ingest via the Worker: the human header check does not open it', r.status === 404 || (await r.text()) === '404 page', String(r.status));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/commands'), wEnv);
  check('commands api: refused without Access', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/commands', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), wEnv);
  got = await r.json();
  check('commands api: serves the list through Access', r.status === 200 && got.commands.length === 1 && got.commands[0].name === 'Madeup', JSON.stringify(got).slice(0, 120));
  // The public site's Reading, from the library (25 Dec 2026).
  const reading = (generated_at, items) => ({ feed: 'reading_now', version: 1, generated_at, host: 'rig', items });
  r = await post(reading('2026-12-25T20:00:00Z', Array.from({ length: 21 }, (_, n) => ({ title: `Book ${n}` }))));
  check('reading: more than 20 books is a 400', r.status === 400, String(r.status));
  r = await post(reading('2026-12-25T20:00:00Z', [{ author: 'No Title' }]));
  check('reading: a book without a title is a 400', r.status === 400, String(r.status));
  r = await post(reading('2026-12-25T20:00:00Z', [{ title: 'Second Made-up Book', author: 'A. Writer', notes: 'private' }, { title: 'First Made-up Book' }]));
  check('reading: a good list is stored', r.status === 200 && db.sqlite.prepare('select count(*) n from feed_reading_now').get().n === 2, String(r.status));
  r = await worker.fetch(new Request('https://masterroachi.com/api/reading'), wEnv);
  got = await r.json();
  check(
    'reading api: public, in the order sent, title and author only',
    r.status === 200 && JSON.stringify(got.books) === JSON.stringify([{ title: 'Second Made-up Book', author: 'A. Writer' }, { title: 'First Made-up Book', author: null }]) &&
      got.generatedAt === '2026-12-25T20:00:00Z' && (r.headers.get('cache-control') ?? '').includes('max-age'),
    JSON.stringify(got),
  );
  r = await worker.fetch(new Request('https://masterroachi.com/api/reading', { method: 'POST', body: '{}' }), wEnv);
  check('reading api: read only', r.status === 405, String(r.status));
  r = await post(reading('2026-12-25T21:00:00Z', []));
  r = await worker.fetch(new Request('https://masterroachi.com/api/reading'), wEnv);
  got = await r.json();
  check('reading api: an empty list empties it', got.books.length === 0, JSON.stringify(got));
  // The Teaching page (29 Dec 2026). The students here are invented.
  {
    const t = teachingLib;
    const reads = (kind, body) => t.readExercise(kind, body);
    check('teaching: a quiz reads, with its right answer', reads('choice', 'Two and two?\n- 3\n+ 4\n\nUp?\n+ yes\n- no').questions?.[0].answers[1].right === true);
    check('teaching: a quiz with no right answer is refused', 'error' in reads('choice', 'Two and two?\n- 3\n- 5'));
    check('teaching: a gap takes more than one answer', JSON.stringify(reads('gap', 'A [big|large] dog.').lines?.[0]) === JSON.stringify({ before: 'A ', answers: ['big', 'large'], after: ' dog.' }));
    check('teaching: a sentence with no gap is refused', 'error' in reads('gap', 'A big dog.'));
    check('teaching: writing keeps its limits out of the task', JSON.stringify(reads('write', 'Tell a story.\nwords: 50\nminutes: 5')) === JSON.stringify({ kind: 'write', task: 'Tell a story.', minutes: 5, words: 50 }));
    check('teaching: a typed answer forgives case, spaces and a curly quote', t.sameWords(' They\u2019re  ', "they're") && !t.sameWords('', '') && !t.sameWords('its', "it's"));
    check('teaching: mixed never comes back as it was', JSON.stringify(t.mixed(['a', 'b', 'c'], () => 0.999)) !== JSON.stringify(['a', 'b', 'c']));
    check('teaching: a step gives its minutes', t.stepTime('5 min, warm up: he retells').minutes === 5 && t.stepTime('5 min, warm up: he retells').text === 'Warm up: he retells' && t.stepTime('Read').minutes === null);
    const taken = t.lessonsTaken([{ id: 'a', status: 'held' }, { id: 'b', status: 'skipped' }, { id: 'c', status: 'held' }, { id: 'd', status: 'held' }, { id: 'e', status: 'open' }], new Set(['c']));
    check('teaching: a skipped class and an unfinished lesson move nothing on', taken.next === 2 && taken.of.get('c') === 1 && taken.of.get('d') === 1 && !taken.of.has('b') && !taken.of.has('e'), JSON.stringify([...taken.of, taken.next]));

    const tdb = sqliteD1();
    tdb.sqlite.exec(`INSERT INTO teaching_plans (student, aim, notes) VALUES ('st-1', 'Write well', '["Ask"]');
      INSERT INTO teaching_lessons (id, student, position, title, steps) VALUES ('l1', 'st-1', 1, 'First', '["5 min: read"]'), ('l2', 'st-1', 2, 'Second', '[]')`);
    const pupil = { id: 'st-1', name: 'Pip', every: 10, held: 1, used: 1, payment: { kind: 'lot', due: null, classes: 9, cents: null, currency: 'USD' }, classes: [{ id: 'cal-1', date: '2026-01-05', starts: null, status: 'held' }], upcoming: [{ date: '2026-01-12', starts: null }] };
    const tEnv = { ...wEnv, DB: tdb, TEACHING: { read: async () => ({ students: [pupil] }) } };
    const call = (body, e = tEnv, headers = {}) => worker.fetch(new Request('http://localhost/work/api/teaching', body ? { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) } : {}), e);
    let r = await call();
    let got = await r.json();
    check('teaching api: the plan and Ohana\u2019s student come together, not stored by any cache', r.status === 200 && got.ohana === true && got.students[0].name === 'Pip' && got.plans[0].lessons[0].steps[0] === '5 min: read' && r.headers.get('cache-control') === 'no-store', JSON.stringify(got).slice(0, 200));
    for (const [what, TEACHING] of [['not bound', undefined], ['failing', { read: async () => { throw new Error('x'); } }], ['answering wrongly', { read: async () => ({ students: [{ ...pupil, held: -1 }] }) }]]) {
      got = await (await call(null, { ...tEnv, TEACHING })).json();
      check(`teaching api: with Ohana ${what}, it is said and the lessons still come`, got.ohana === false && got.students.length === 0 && got.plans[0].lessons.length === 2);
    }
    r = await call({ action: 'note', student: 'st-1', class_id: 'cal-1', did: 'Read', homework: 'Write', next: '', again: true });
    await call({ action: 'note', student: 'st-1', class_id: 'cal-1', did: 'Read more', homework: '', next: '', again: false });
    got = await (await call()).json();
    check('teaching api: a class has one note, the last one saved', r.status === 200 && got.plans[0].done.length === 1 && got.plans[0].done[0].did === 'Read more' && got.plans[0].done[0].again === false);
    check('teaching api: a note too long is refused, never cut', (await call({ action: 'note', student: 'st-1', class_id: 'cal-1', did: 'x'.repeat(4001) })).status === 400);
    check('teaching api: a note for nobody is refused', (await call({ action: 'note', student: 'st-9', class_id: 'cal-1', did: 'x' })).status === 400);
    r = await call({ action: 'lesson', id: 'l2', title: 'Second, changed', text: 'About', steps: ['One', '', 'Two'] });
    got = await (await call()).json();
    check('teaching api: a lesson is edited, its empty lines dropped', r.status === 200 && got.plans[0].lessons[1].title === 'Second, changed' && got.plans[0].lessons[1].steps.length === 2);
    r = await call({ action: 'exercise', student: 'st-1', lesson: 'l1', kind: 'choice', title: 'Quiz', body: 'Two?\n- 1' });
    check('teaching api: an exercise that can\u2019t be read is refused in plain words', r.status === 400 && /right one/.test((await r.json()).error));
    const made = (await (await call({ action: 'exercise', student: 'st-1', lesson: 'l1', kind: 'choice', title: 'Quiz', body: 'Two?\n- 1\n+ 2' })).json()).saved;
    check('teaching api: an exercise for a lesson that isn\u2019t theirs is refused', (await call({ action: 'exercise', student: 'st-1', lesson: 'nope', kind: 'choice', title: 'Quiz', body: 'Two?\n- 1\n+ 2' })).status === 404);
    await call({ action: 'result', id: 'r1', student: 'st-1', exercise: made, score: 1, of: 1, text: '' });
    await call({ action: 'result', id: 'r1', student: 'st-1', exercise: made, score: 1, of: 1, text: '' });
    check('teaching api: a score above its total is refused', (await call({ action: 'result', id: 'r2', student: 'st-1', exercise: made, score: 2, of: 1 })).status === 400);
    await call({ action: 'drop', id: made });
    got = await (await call()).json();
    check('teaching api: a result sent twice is one, and outlives its exercise', got.plans[0].results.length === 1 && got.plans[0].exercises.length === 0);
    await call({ action: 'restore', id: made });
    await call({ action: 'forget', id: 'r1' });
    got = await (await call()).json();
    check('teaching api: an exercise comes back, a result can go', got.plans[0].exercises.length === 1 && got.plans[0].results.length === 0);
    const out = (init) => worker.fetch(new Request('https://work.masterroachi.com/work/api/teaching', init), tEnv);
    check('teaching api: signed out, there is nothing there', (await out({})).status === 404 && !(await (await out({})).text()).includes('Pip'));
    const before = tdb.sqlite.prepare('SELECT did FROM teaching_notes').get().did;
    await out({ method: 'POST', headers: { 'cf-access-jwt-assertion': 'stub-jwt', origin: 'https://evil.example' }, body: JSON.stringify({ action: 'note', student: 'st-1', class_id: 'cal-1', did: 'theirs' }) });
    check('teaching api: a write from elsewhere changes nothing', tdb.sqlite.prepare('SELECT did FROM teaching_notes').get().did === before);
    check('teaching: wrangler.jsonc binds Ohana\u2019s Teaching entrypoint', /"TEACHING", "service": "ohana", "entrypoint": "Teaching"/.test(fs.readFileSync('wrangler.jsonc', 'utf8')));
  }

  // The ideas page (25 Dec 2026): seeded once from the rig, then kept on the page.
  {
    const seed = (generated_at, items) => ({ feed: 'ideas', version: 1, generated_at, host: 'rig', items });
    r = await post(seed('2026-12-26T08:00:00Z', [{ key: 'a', title: 'Made-up Game', kind: 'game' }, { key: 'b', title: 'Made-up Pitch', kind: 'terrath', what: 'One line. Then a second line.' }]));
    got = await r.json();
    check('ideas: the seed is stored', r.status === 200 && got.stored === 2, JSON.stringify(got));
    r = await post(seed('2026-12-26T08:00:00Z', [{ key: 'a', title: 'x', kind: 'nope' }]));
    check('ideas: a kind not game, app or terrath is a 400', r.status === 400, String(r.status));
    const ideasCall = (body) => worker.fetch(new Request('https://work.masterroachi.com/work/api/ideas', body ? { method: 'POST', headers: { 'cf-access-jwt-assertion': 'stub-jwt', 'content-type': 'application/json' }, body: JSON.stringify(body) } : { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), wEnv);
    r = await ideasCall({ action: 'edit', key: 'a', title: 'Renamed Game', kind: 'game', what: 'Now with a line' });
    check('ideas api: an edit is saved', r.status === 200, String(r.status));
    r = await ideasCall({ action: 'drop', key: 'b' });
    r = await post(seed('2026-12-26T09:00:00Z', [{ key: 'a', title: 'Made-up Game', kind: 'game' }, { key: 'b', title: 'Made-up Pitch', kind: 'terrath' }, { key: 'c', title: 'New App', kind: 'app' }]));
    got = await r.json();
    check('ideas: a second seed adds only the new key, undoing no edit or drop', got.stored === 1, JSON.stringify(got));
    r = await ideasCall();
    got = await r.json();
    check(
      'ideas api: the list hides the dropped one and keeps the edit, in seed order',
      JSON.stringify(got.ideas.map((i) => [i.key, i.title])) === JSON.stringify([['a', 'Renamed Game'], ['c', 'New App']]) && got.dropped === 1,
      JSON.stringify(got),
    );
    r = await ideasCall({ action: 'restore', key: 'b' });
    r = await ideasCall({ action: 'add', title: 'His Own Idea', kind: 'app' });
    got = await r.json();
    check('ideas api: he can add one, and bring a dropped one back', r.status === 200 && typeof got.added === 'string' && db.sqlite.prepare('select count(*) n from ideas where dropped = 0').get().n === 4, JSON.stringify(got));
    r = await ideasCall({ action: 'add', title: '', kind: 'app' });
    check('ideas api: an idea needs a title', r.status === 400, String(r.status));
    r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/ideas', { method: 'POST', headers: { 'cf-access-jwt-assertion': 'stub-jwt', origin: 'https://evil.example', 'content-type': 'application/json' }, body: JSON.stringify({ action: 'drop', key: 'a' }) }), wEnv);
    check('ideas api: a write from another site is refused', r.status === 403, String(r.status));
    r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/ideas'), wEnv);
    check('ideas api: not without Access', r.status !== 200 || !(await r.text()).includes('Renamed'), String(r.status));
  }
  // Kame inside Work (25 Dec 2026): /work/kame/ goes to Kame's binding with the
  // verified email, the browser's own copy dropped, the response untouched.
  {
    const kameSeen = [];
    const kame = { fetch: async (req) => { kameSeen.push({ url: req.url, method: req.method, email: req.headers.get('x-work-email'), body: req.body ? await req.text() : null }); return new Response('kame page', { status: 200, headers: { 'content-security-policy': "default-src 'self'", 'x-kame': '1' } }); } };
    const kEnv = { ...env, KAME: kame, WORK_ACCESS_TEAM: TEAM, WORK_ACCESS_AUD: 'other-aud, human-aud' };
    const signedIn = await sign({ aud: ['human-aud'], iss: `https://${TEAM}`, exp, email: 'him@example.com' });
    const realFetchK = globalThis.fetch;
    globalThis.fetch = async (input, init) => (String(input).includes('/cdn-cgi/access/certs') ? certs(input) : realFetchK(input, init));
    try {
      r = await worker.fetch(new Request('https://work.masterroachi.com/work/kame/start?x=1', { method: 'POST', headers: { 'cf-access-jwt-assertion': signedIn, 'x-work-email': 'someone@else.com' }, body: '{"a":1}' }), kEnv);
      check(
        'kame: a signed-in request goes to Kame with the verified email, the browser\'s copy dropped, method, query and body kept',
        r.status === 200 && (await r.text()) === 'kame page' && kameSeen.length === 1 && kameSeen[0].email === 'him@example.com' && kameSeen[0].url.endsWith('/work/kame/start?x=1') && kameSeen[0].method === 'POST' && kameSeen[0].body === '{"a":1}',
        JSON.stringify(kameSeen),
      );
      check('kame: its own headers come back untouched', r.headers.get('content-security-policy') === "default-src 'self'" && r.headers.get('x-kame') === '1', r.headers.get('content-security-policy'));
      r = await worker.fetch(new Request('https://work.masterroachi.com/work/kame/app/', { headers: { 'cf-access-jwt-assertion': signedIn } }), kEnv);
      check('kame: the framed app at /work/kame/app/ goes to Kame', kameSeen.length === 2 && kameSeen[1].url.endsWith('/work/kame/app/'), JSON.stringify(kameSeen[1]));
      const before = kameSeen.length;
      for (const p of ['/work/kame/', '/work/kame', '/work/kame/index.html', '/work/kame/index.txt', '/work/kame/__next._tree.txt']) {
        await worker.fetch(new Request(`https://work.masterroachi.com${p}`, { headers: { 'cf-access-jwt-assertion': signedIn } }), kEnv);
      }
      check('kame: but Work\'s own page at /work/kame/, and its files, stay Work\'s (26 Dec 2026)', kameSeen.length === before, String(kameSeen.length - before));
      kameSeen.splice(2);
      r = await worker.fetch(new Request('https://work.masterroachi.com/work/kame/', { headers: { 'cf-access-jwt-assertion': 'stub-jwt', 'x-work-email': 'him@example.com' } }), kEnv);
      check('kame: an unverified token never reaches Kame', kameSeen.length === 2 && r.status !== 200, String(r.status));
      r = await worker.fetch(new Request('https://work.masterroachi.com/work/kamex/', { headers: { 'cf-access-jwt-assertion': signedIn } }), kEnv);
      check('kame: a path that only starts the same is not Kame\'s', kameSeen.length === 2, '');
      r = await worker.fetch(new Request('https://masterroachi.com/work/kame/', { headers: { 'cf-access-jwt-assertion': signedIn } }), kEnv);
      check('kame: only on work.', kameSeen.length === 2, '');
      // Clients inside Work (26 Dec 2026): the same join, to the CRM's Inside.
      const crmSeen = [];
      const crm = { fetch: async (req) => { crmSeen.push({ url: req.url, email: req.headers.get('x-work-email'), origin: req.headers.get('origin') }); return new Response('crm', { headers: { 'content-security-policy': "frame-ancestors 'self'" } }); } };
      const cEnv = { ...kEnv, CLIENTS: crm };
      r = await worker.fetch(new Request('https://work.masterroachi.com/work/clients/app/api/invoices?x=1', { method: 'POST', headers: { 'cf-access-jwt-assertion': signedIn, origin: 'https://work.masterroachi.com', 'x-work-email': 'forged@else.com' }, body: '{}' }), cEnv);
      check(
        'clients: /work/clients/app/ goes to the CRM with the verified email, origin kept, its headers untouched',
        (await r.text()) === 'crm' && crmSeen.length === 1 && crmSeen[0].email === 'him@example.com' && crmSeen[0].origin === 'https://work.masterroachi.com' && crmSeen[0].url.endsWith('/work/clients/app/api/invoices?x=1') && r.headers.get('content-security-policy') === "frame-ancestors 'self'",
        JSON.stringify(crmSeen),
      );
      for (const p of ['/work/clients/', '/work/clients/index.txt', '/work/kame/app/']) {
        await worker.fetch(new Request(`https://work.masterroachi.com${p}`, { headers: { 'cf-access-jwt-assertion': signedIn } }), cEnv);
      }
      check('clients: but Work\'s own page there stays Work\'s, and Kame\'s paths stay Kame\'s', crmSeen.length === 1, String(crmSeen.length));
      r = await worker.fetch(new Request('https://work.masterroachi.com/work/clients/app/', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), cEnv);
      check('clients: an unverified token never reaches the CRM', crmSeen.length === 1 && r.status !== 200, String(r.status));
    } finally {
      globalThis.fetch = realFetchK;
    }
    r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/kame', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), { ...wEnv, KAME_TODAY: { now: async () => ({ running: null, lightsOut: '23:00', protected: [] }) } });
    got = await r.json();
    check('kame api: Today hears what Kame is timing', r.status === 200 && got.connected === true && got.lightsOut === '23:00' && got.running === null, JSON.stringify(got));
    r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/kame', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), wEnv);
    got = await r.json();
    check('kame api: without the binding, not connected', got.connected === false, JSON.stringify(got));
  }
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/briefing'), wEnv);
  check('briefing api: refused without Access', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/briefing', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), wEnv);
  got = await r.json();
  check('briefing api: serves the latest through Access', r.status === 200 && got.date === '2026-12-17', JSON.stringify(got).slice(0, 120));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/games'), wEnv);
  check('games api: refused without Access', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/games', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), wEnv);
  got = await r.json();
  check('games api: lists the games through Access', r.status === 200 && got.games.length === 2, JSON.stringify(got).slice(0, 120));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/games?g=made-up-game', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), wEnv);
  got = await r.json();
  check('games api: one game with ?g=', r.status === 200 && got.page.premise === 'newer', JSON.stringify(got).slice(0, 120));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/games?g=nothing', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), wEnv);
  check('games api: no page is a 404', r.status === 404, String(r.status));
  db.sqlite.prepare("insert or replace into game_covers (game, hash, set_at) values ('made-up-game', 'fedcba9876543210', '2026-12-17T00:00:00Z')").run();
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/games?g=made-up-game', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), wEnv);
  got = await r.json();
  check('games api: the site\'s cover is used before the page\'s poster', got.poster === 'fedcba9876543210', JSON.stringify(got).slice(0, 160));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/games', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), wEnv);
  got = await r.json();
  check('games api: and on the list too', got.games.find((g) => g.key === 'made-up-game')?.poster === 'fedcba9876543210', JSON.stringify(got).slice(0, 160));
  db.sqlite.prepare("update game_covers set hash = 'not-a-hash' where game = 'made-up-game'").run();
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/games?g=made-up-game', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), wEnv);
  got = await r.json();
  check('games api: a cover that is not a picture\'s name falls back to the page\'s poster', got.poster !== 'not-a-hash', JSON.stringify(got).slice(0, 160));
  db.sqlite.prepare("delete from game_covers").run();
  const mediaEnv = { ...wEnv, GAME_MEDIA: { get: async () => ({ body: new Blob(['webp']).stream(), size: 4, httpEtag: '"e"' }) } };
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/game-media?k=0123456789abcdef.s.webp'), mediaEnv);
  check('game media via the Worker: refused without Access', r.status !== 200 || r.headers.get('content-type') !== 'image/webp', String(r.status));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/game-media?k=0123456789abcdef.s.webp', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), mediaEnv);
  check('game media via the Worker: served through Access', r.status === 200 && r.headers.get('content-type') === 'image/webp', String(r.status));
  r = await worker.fetch(new Request('https://masterroachi.com/work/api/game-media?k=0123456789abcdef.s.webp', { headers: { 'cf-access-jwt-assertion': 'stub-jwt' } }), mediaEnv);
  check('game media: not on the public site', r.headers.get('content-type') !== 'image/webp', String(r.status));
  fs.rmSync(feedsBundle, { force: true });
}

// The Workshop on Games (command#48): checklists with their ticks, and the
// shared files. Made-up lists and files; nothing of any game's.
{
  const wsBundle = path.join(os.tmpdir(), 'master-roachi-workshop-bundle.mjs');
  execFileSync('npx', ['esbuild', 'worker/workshop.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${wsBundle}`], { stdio: 'pipe', shell: true });
  const ws = await import(pathToFileURL(wsBundle).href);
  const db = sqliteD1();
  const slice = (groups) => JSON.stringify(groups);
  db.sqlite.exec(`insert into game_checklists (id, game, title, position, total, imported_at) values
    ('made-up-art', 'made-up-game', 'Art', 1, 4, '2026-12-17T00:00:00Z'),
    ('made-up-plan', 'made-up-game', 'Plan', 0, 1, '2026-12-17T00:00:00Z'),
    ('other-list', 'other-game', 'Other', 0, 0, '2026-12-17T00:00:00Z')`);
  const ins = db.sqlite.prepare('insert into game_checklist_parts (checklist_id, position, section_id, section_title, section_note, body) values (?, ?, ?, ?, ?, ?)');
  ins.run('made-up-art', 0, 'heroes', 'Heroes', 'A note.', slice([{ id: 'a', title: 'A', items: [{ id: 'idle', label: 'Idle' }, { id: 'run', label: 'Run' }] }]));
  ins.run('made-up-art', 1, 'heroes', 'Heroes', 'A note.', slice([{ id: 'b', title: 'B', items: [{ id: 'idle', label: 'Idle' }] }]));
  ins.run('made-up-art', 2, 'props', 'Props', null, slice([{ id: 'cart', title: 'Cart', items: [{ id: 'done', label: 'Done' }] }]));
  ins.run('made-up-plan', 0, 'one', 'One', null, slice([{ id: 'g', title: 'G', items: [{ id: 'x', label: 'X' }] }]));
  db.sqlite.exec(`insert into game_checklist_ticks (checklist_id, item_id, ticked_at) values ('made-up-art', 'heroes.a.idle', '2026-09-23T00:00:00Z')`);

  let got = await ws.readChecklists(db, 'made-up-game');
  check('workshop: a game\'s lists, in order, with how far each has got', got.map((l) => `${l.id}:${l.done}/${l.total}`).join(' ') === 'made-up-plan:0/1 made-up-art:1/4', JSON.stringify(got));
  got = await ws.checklistCounts(db);
  check('workshop: how many lists each game has', got['made-up-game'] === 2 && got['other-game'] === 1, JSON.stringify(got));
  got = await ws.readChecklist(db, 'made-up-art');
  check('workshop: a list\'s sections, slices joined, with their counts', got.sections.map((s) => `${s.id}:${s.done}/${s.total}`).join(' ') === 'heroes:1/3 props:0/1' && got.sections[0].note === 'A note.', JSON.stringify(got));
  check('workshop: no such list is null', (await ws.readChecklist(db, 'nothing')) === null, '');
  got = await ws.readSection(db, 'made-up-art', 'heroes');
  check('workshop: a section whole, with what is ticked in it', got.groups.map((g) => g.id).join() === 'a,b' && got.ticked.join() === 'heroes.a.idle', JSON.stringify(got));
  check('workshop: no such section is null', (await ws.readSection(db, 'made-up-art', 'nothing')) === null, '');
  check('workshop: a section\'s ticks are its own (no LIKE wildcards across sections)', (await ws.readSection(db, 'made-up-art', 'props')).ticked.length === 0 && (await ws.readSection(db, 'made-up-art', 'h_roes')) === null, '');

  check('workshop: a tick is kept', (await ws.setTick(db, 'made-up-art', 'props.cart.done', true, '2026-12-17T01:00:00Z')) === true && (await ws.readChecklist(db, 'made-up-art')).sections[1].done === 1, '');
  check('workshop: ticking twice keeps the first time', (await ws.setTick(db, 'made-up-art', 'props.cart.done', true, '2026-12-18T00:00:00Z')) === true && db.sqlite.prepare("select ticked_at from game_checklist_ticks where item_id = 'props.cart.done'").get().ticked_at === '2026-12-17T01:00:00Z', '');
  check('workshop: an untick takes it away', (await ws.setTick(db, 'made-up-art', 'props.cart.done', false, 'x')) === true && db.sqlite.prepare("select count(*) as n from game_checklist_ticks where item_id = 'props.cart.done'").get().n === 0, '');
  check('workshop: no tick on a list that is not there', (await ws.setTick(db, 'nothing', 'a.b.c', true, 'x')) === false, '');
  const badKeys = [];
  for (const k of ['', 'a.b', 'a b.c.d', '..', `${'x'.repeat(700)}.a.b`]) if ((await ws.setTick(db, 'made-up-art', k, true, 'x')) !== false) badKeys.push(k);
  check('workshop: no tick on a key that is not an item\'s', !badKeys.length && ws.ITEM_KEY.test('heroes.a.idle') && db.sqlite.prepare("select count(*) as n from game_checklist_ticks").get().n === 1, badKeys.join(' | '));

  db.sqlite.exec(`insert into game_files (id, name, size, mime, note, shared_at, shared_by) values
    ('00000000-0000-4000-8000-000000000001', 'A "picture".png', 4, 'image/png', null, '2026-10-01T00:00:00Z', 'Someone'),
    ('00000000-0000-4000-8000-000000000002', 'notes.zip', 4, 'application/zip', 'a note', '2026-11-01T00:00:00Z', null)`);
  got = await ws.readFiles(db);
  check('workshop: the shared files, newest first', got.map((f) => f.name).join() === 'notes.zip,A "picture".png', JSON.stringify(got));
  const bucket = { get: async (k) => (k.startsWith('files/') ? { body: new Blob(['data']).stream(), size: 4, httpEtag: '"e"' } : null) };
  let r = await ws.serveFile(db, '00000000-0000-4000-8000-000000000001', bucket, async () => true);
  check('workshop: a picture is served as itself, its name made safe', r.status === 200 && r.headers.get('content-type') === 'image/png' && r.headers.get('content-disposition').startsWith('inline; filename="A _picture_.png"'), `${r.status} ${r.headers.get('content-disposition')}`);
  r = await ws.serveFile(db, '00000000-0000-4000-8000-000000000002', bucket, async () => true);
  check('workshop: anything else is a download of bytes', r.headers.get('content-type') === 'application/octet-stream' && r.headers.get('content-disposition').startsWith('attachment'), String(r.headers.get('content-type')));
  r = await ws.serveFile(db, '00000000-0000-4000-8000-000000000001', bucket, async () => false);
  check('workshop: no file without Access', r.status === 404, String(r.status));
  r = await ws.serveFile(db, '../etc/passwd', bucket, async () => true);
  check('workshop: a name that is not a file id is a 404', r.status === 404, String(r.status));
  r = await ws.serveFile(db, '00000000-0000-4000-8000-000000000009', bucket, async () => true);
  check('workshop: a file with no row is a 404', r.status === 404, String(r.status));
  r = await ws.serveFile(db, '00000000-0000-4000-8000-000000000001', undefined, async () => true);
  check('workshop: with no bucket bound, a 503', r.status === 503, String(r.status));

  // Through the Worker.
  const wEnv = { ...env, DB: db, GAME_MEDIA: bucket };
  const viaAccess = (u, init = {}) => new Request(u, { ...init, headers: { 'cf-access-jwt-assertion': 'stub-jwt', ...(init.headers ?? {}) } });
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/checklists?g=made-up-game'), wEnv);
  check('checklists api: refused without Access', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));
  r = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/checklists?g=made-up-game'), wEnv);
  got = await r.json();
  check('checklists api: a game\'s lists through Access', r.status === 200 && got.lists.length === 2, JSON.stringify(got).slice(0, 120));
  r = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/checklists?id=made-up-art&s=heroes'), wEnv);
  got = await r.json();
  check('checklists api: a section through Access', r.status === 200 && got.groups.length === 2, JSON.stringify(got).slice(0, 120));
  r = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/checklists?id=nothing'), wEnv);
  check('checklists api: no such list is a 404', r.status === 404, String(r.status));
  const post = (u, body, headers = {}) => new Request(u, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  r = await worker.fetch(post('https://work.masterroachi.com/work/api/checklists', { id: 'made-up-art', item: 'props.cart.done', checked: true }, { 'cf-access-jwt-assertion': 'stub-jwt' }), wEnv);
  check('checklists api: a tick is refused on the header alone (the write check verifies the token)', !(r.headers.get('content-type') ?? '').includes('application/json') && db.sqlite.prepare("select count(*) as n from game_checklist_ticks where item_id = 'props.cart.done'").get().n === 0, String(r.status));
  r = await worker.fetch(post('http://localhost/work/api/checklists', { id: 'made-up-art', item: 'props.cart.done', checked: true }, { origin: 'https://evil.example' }), wEnv);
  check('checklists api: a tick from another origin is refused', db.sqlite.prepare("select count(*) as n from game_checklist_ticks where item_id = 'props.cart.done'").get().n === 0, String(r.status));
  r = await worker.fetch(post('http://localhost/work/api/checklists', { id: 'made-up-art', item: 'props.cart.done', checked: true }), wEnv);
  check('checklists api: a tick from work. is kept', r.status === 200 && db.sqlite.prepare("select count(*) as n from game_checklist_ticks where item_id = 'props.cart.done'").get().n === 1, String(r.status));
  r = await worker.fetch(post('http://localhost/work/api/checklists', { id: 'made-up-art', item: 'props.cart.done', checked: 'yes' }), wEnv);
  check('checklists api: a tick that is not a boolean is a 400', r.status === 400, String(r.status));
  r = await worker.fetch(post('http://localhost/work/api/checklists', { id: 'nothing', item: 'a.b.c', checked: true }), wEnv);
  check('checklists api: a tick on no list is a 404', r.status === 404, String(r.status));
  db.sqlite.exec(`insert into game_doc_sets (game, generated_at, received_at, source, shelves, unsorted, problems) values
    ('made-up-game', '2026-12-17T00:00:00Z', '2026-12-17T00:00:00Z', '{"commit":"abc1234","dirty":false}', '[{"name":"One","says":"","entries":[{"name":"A","doc":"a","anchor":""}]}]', '[]', '[]')`);
  db.sqlite.exec(`insert into game_docs (game, slug, file, folder, title, opener, says, outline, markdown, media) values
    ('made-up-game', 'a', 'a.md', '', 'A', '', 'Says.', '[{"level":1,"text":"A","id":"a"}]', '# A\n', '{}')`);
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/game-docs?g=made-up-game'), wEnv);
  check('game docs api: refused without Access', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));
  r = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/game-docs?g=made-up-game'), wEnv);
  got = await r.json();
  check('game docs api: the shelves and titles through Access, without the text', r.status === 200 && got.shelves.length === 1 && got.docs.length === 1 && !('markdown' in got.docs[0]), JSON.stringify(got).slice(0, 160));
  r = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/game-docs?g=made-up-game&d=a'), wEnv);
  got = await r.json();
  check('game docs api: one document whole', r.status === 200 && got.markdown === '# A\n' && got.outline[0].id === 'a', JSON.stringify(got).slice(0, 160));
  r = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/game-docs?g=made-up-game&d=nothing'), wEnv);
  check('game docs api: no such document is a 404', r.status === 404, String(r.status));
  r = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/game-docs?g=other-game'), wEnv);
  check('game docs api: a game with no set is a 404', r.status === 404, String(r.status));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/game-files'), wEnv);
  check('game files api: refused without Access', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));
  r = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/game-files'), wEnv);
  got = await r.json();
  check('game files api: the list through Access', r.status === 200 && got.files.length === 2, JSON.stringify(got).slice(0, 120));
  r = await worker.fetch(new Request('https://work.masterroachi.com/work/api/game-files?f=00000000-0000-4000-8000-000000000001'), wEnv);
  check('game files api: no file without Access', r.headers.get('content-type') !== 'image/png', String(r.status));
  r = await worker.fetch(viaAccess('https://work.masterroachi.com/work/api/game-files?f=00000000-0000-4000-8000-000000000001'), wEnv);
  check('game files api: a file through Access', r.status === 200 && r.headers.get('content-type') === 'image/png', String(r.status));
  r = await worker.fetch(viaAccess('https://masterroachi.com/work/api/game-files?f=00000000-0000-4000-8000-000000000001'), wEnv);
  check('game files: not on the public site', r.headers.get('content-type') !== 'image/png', String(r.status));
  fs.rmSync(wsBundle, { force: true });
}

// Add's thought or task for a project (worker/note.ts): one issue in the
// project's repository, with its group label and status:inbox, and only for a
// project of the registry or one of command's three groups. Made-up projects.
{
  const noteBundle = path.join(os.tmpdir(), 'master-roachi-note-bundle.mjs');
  execFileSync('npx', ['esbuild', 'worker/note.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${noteBundle}`], { stdio: 'pipe', shell: true });
  const nt = await import(pathToFileURL(noteBundle).href);
  const now = new Date('2026-12-28T10:00:00.500Z');
  const db = sqliteD1();
  const project = (key, name, grp, repo) => db.sqlite.prepare('insert into feed_projects (key, name, grp, state, github) values (?, ?, ?, ?, ?)').run(key, name, grp, 'active', repo);
  project('zeta', 'Zeta', 'family', 'MasterRoachi/zeta');
  project('alpha', 'Alpha', 'games', 'MasterRoachi/alpha');
  project('site', 'The site', 'site', 'MasterRoachi/master-roachi');
  project('theirs', 'Someone else\'s', 'work', 'Example/theirs');
  project('bare', 'No repository', 'pc', null);
  project('odd', 'No such group', 'nonsense', 'MasterRoachi/odd');
  const github = (status = 201) => {
    const calls = [];
    const fetcher = async (url, init = {}) => {
      calls.push({ url: String(url), method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body) : null, auth: init.headers?.authorization });
      return new Response(JSON.stringify({ number: 9, html_url: 'https://github.com/Example/alpha/issues/9' }), { status });
    };
    return { calls, fetcher };
  };
  const send = (body, gh, envExtra = {}) =>
    nt.handleNote(
      new Request('http://localhost/work/api/note', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
      { DB: db, WORK_GITHUB_WRITE: 'write-token', ...envExtra },
      now,
      gh.fetcher,
    );
  let gh = github();
  let r = await send({ project: 'alpha', title: '  Try a night level  ', text: 'Only if it is quick.' }, gh);
  const got = await r.json();
  check('note: filed as one issue in the repository', r.status === 200 && got.number === 9 && gh.calls.length === 1 && gh.calls[0].method === 'POST' && gh.calls[0].url === 'https://api.github.com/repos/MasterRoachi/alpha/issues' && gh.calls[0].auth === 'Bearer write-token', JSON.stringify(gh.calls));
  check('note: the project\'s group and the Inbox label, the title trimmed', JSON.stringify(gh.calls[0].body.labels) === '["group:games","status:inbox"]' && gh.calls[0].body.title === 'Try a night level', JSON.stringify(gh.calls[0].body));
  check('note: the body says where it came from', gh.calls[0].body.body === 'Only if it is quick.\n\n<sub>Added from Work, 2026-12-28T10:00:00Z</sub>', JSON.stringify(gh.calls[0].body.body));
  for (const [label, body, want] of [
    ['a project not in the registry', { project: 'other', title: 'x' }, 404],
    ['a repository that is not his', { project: 'theirs', title: 'x' }, 404],
    ['this public repository', { project: 'site', title: 'x' }, 404],
    ['a repository named by the page', { project: 'MasterRoachi/alpha', title: 'x' }, 404],
    ['no title', { project: 'alpha', title: '  ' }, 400],
    ['no project', { title: 'x' }, 400],
  ]) {
    gh = github();
    r = await send(body, gh);
    check(`note: ${label} is refused (${want}) and writes nothing`, r.status === want && gh.calls.length === 0, `${r.status} ${gh.calls.length}`);
  }
  gh = github();
  r = await send({ project: 'alpha', title: 'x' }, gh, { WORK_GITHUB_WRITE: undefined });
  check('note: with no write token, refused and nothing written', r.status === 503 && gh.calls.length === 0, String(r.status));
  gh = github(403);
  r = await send({ project: 'alpha', title: 'x' }, gh);
  check('note: GitHub refusing it is said plainly', r.status === 502, String(r.status));
  gh = { fetcher: async () => new Response(JSON.stringify({ message: 'Repository was archived so is read-only.' }), { status: 403 }) };
  r = await send({ project: 'zeta', title: 'x' }, gh);
  check('note: an archived project is named', r.status === 502 && (await r.json()).error === 'Zeta is archived on GitHub, so nothing can be added to it', String(r.status));
  for (const [place, group] of [['command:site', 'site'], ['command:pc', 'pc'], ['command:tools', 'tools']]) {
    gh = github();
    await send({ project: place, title: 'x' }, gh);
    check(`note: ${place} files into command with its own group`, gh.calls[0]?.url === 'https://api.github.com/repos/MasterRoachi/command/issues' && gh.calls[0].body.labels[0] === `group:${group}`, JSON.stringify(gh.calls));
  }
  r = await nt.handleNote(new Request('http://localhost/work/api/note'), { DB: db });
  const listed = await r.json();
  check('note: the places are the registry\'s own projects by name, then command\'s three', listed.places.map((p) => p.name).join() === 'Alpha,Zeta,Site,The PC,How we work' && !JSON.stringify(listed).includes('MasterRoachi'), JSON.stringify(listed));
  {
    const noteEnv = { ...env, DB: db };
    let through = await worker.fetch(new Request('https://work.masterroachi.com/work/api/note'), noteEnv);
    check('note api: the list is refused without Access', !(through.headers.get('content-type') ?? '').includes('application/json'), String(through.status));
    through = await worker.fetch(new Request('https://work.masterroachi.com/work/api/note', { headers: { 'cf-access-jwt-assertion': 'x' } }), noteEnv);
    check('note api: and given through Access', through.status === 200 && (await through.json()).places.length === 5, String(through.status));
  }
  fs.rmSync(noteBundle, { force: true });
}

// What Today says (lib/today.ts): silent sources, the PC in words, and one
// source's like lines as one. And Search's addresses. Everything made up.
{
  const load = async (entry, name) => {
    const out = path.join(os.tmpdir(), `master-roachi-${name}-bundle.mjs`);
    execFileSync('npx', ['esbuild', entry, '--bundle', '--format=esm', '--platform=neutral', `--outfile=${out}`], { stdio: 'pipe', shell: true });
    const lib = await import(pathToFileURL(out).href);
    fs.rmSync(out, { force: true });
    return lib;
  };
  const td = await load('lib/today.ts', 'today');
  const same = (label, got, want) => check(label, JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got));

  for (const [title, want] of [
    ['A follow-up', '16 follow-ups'],
    ['An invoice to send', '16 invoices to send'],
    ['A new enquiry', '16 new enquiries'],
    ['An entry for Ohana', '16 entries for Ohana'],
    ['A to-do', '16 to-dos'],
    ['A bill is due', '16 bills are due'],
    ['Buy bread', 'Buy bread (16)'],
  ]) same(`today: counted, "${title}"`, td.countedTitle(title, 16), want);

  const today = '2026-12-30';
  const item = (title, due, url, kind = 'follow_up') => ({ kind, title, due, url });
  const crm = (items) => ({ key: 'clients', name: 'The CRM', ok: true, error: null, items, total: items.length });
  let lines = td.dueLines(crm([item('A follow-up', '2026-12-01', 'https://x/1'), item('A new enquiry', '2026-12-30', 'https://x/9'), item('A follow-up', '2026-11-21', 'https://x/2')]), today);
  same('today: like lines become one, by the oldest, opening where they are handled', lines.map((l) => [l.title, l.right, l.rank, l.href]), [['2 follow-ups', 'the oldest 39 days late', 0, '/work/clients/#pipeline'], ['A new enquiry', 'today', 1, 'https://x/9']]);
  lines = td.dueLines(crm([item('A follow-up', '2026-12-29', 'https://x/1'), item('A follow-up', '2026-12-29', 'https://x/1')]), today);
  same('today: like lines with one link keep it', lines.map((l) => [l.title, l.right, l.href]), [['2 follow-ups', 'the oldest 1 day late', 'https://x/1']]);
  same('today: a single line is as it was', td.dueLines(crm([item('A follow-up', '2026-12-29', 'https://x/1')]), today).map((l) => [l.title, l.right, l.late]), [['A follow-up', 'yesterday', true]]);

  const now = Date.parse('2026-12-30T12:30:00Z');
  const board = (goodAt) => ({ goodAt, ok: true, waiting: [], groups: [] });
  const dueOf = (clients, ohana, familyOk) => ({ today, sources: [{ ...crm([]), ok: clients }, { ...crm([]), key: 'ohana', name: 'Ohana', ok: ohana }], familyOk, reminder: null });
  const fine = { board: board('2026-12-30T12:20:00Z'), boardFailed: false, due: dueOf(true, true, true), dueFailed: false };
  const none = { family: false, work: false, projects: false };
  const every = { family: true, work: true, projects: true };
  same('today: all answering says nothing', td.silence(fine, now), { lines: [], silent: none });
  same('today: nothing read yet says nothing', td.silence({ board: null, boardFailed: false, due: null, dueFailed: false }, now), { lines: [], silent: none });
  same('today: each silent source is named, and only its list', td.silence({ ...fine, due: dueOf(false, true, true) }, now), { lines: ['The CRM didn’t answer, so Work may be missing things.'], silent: { ...none, work: true } });
  same('today: Ohana and the family tree are a line each', td.silence({ ...fine, due: dueOf(true, false, false) }, now), { lines: ['Ohana didn’t answer, so Family may be missing things.', 'The family tree didn’t answer, so Family may be missing things.'], silent: { ...none, family: true } });
  same('today: an old read of GitHub says its time in Johannesburg', td.silence({ ...fine, board: board('2026-12-30T11:55:00Z') }, now), { lines: ['Questions as of 13:55'], silent: every });
  same('today: and its day when it was another', td.silence({ ...fine, board: board('2026-12-29T12:20:00Z') }, now).lines, ['Questions as of 29 Dec, 14:20']);
  same('today: a board that didn\'t load is said', td.silence({ ...fine, board: null, boardFailed: true }, now), { lines: ['The questions didn’t load, so all three lists may be missing things.'], silent: every });
  same('today: so is a due list that didn\'t', td.silence({ ...fine, due: null, dueFailed: true }, now).silent, { ...every, projects: false });

  const feed = (name, generatedAt) => ({ feed: name, generatedAt, items: 1, stale: false });
  const rig = (extra = {}) => ({ feeds: [feed('hosts', '2026-12-30T00:30:00Z'), feed('repos', '2026-12-30T00:45:00Z'), feed('ideas', '2026-12-01T00:00:00Z'), feed('briefing', '2026-12-29T07:00:00Z')], hosts: [], repos: [], counts: { hosts: 1, repos: 1, projects: 1 }, checks: [], ...extra });
  const repo = (extra) => ({ project: 'alpha', branch: 'main', ahead: 0, behind: 0, dirty: false, fetch_ok: true, ...extra });
  same('pc: work not yet sent or committed is no trouble, nor an old list of ideas', td.pcTrouble(rig({ repos: [repo({ ahead: 2 }), repo({ dirty: true })] }), now), []);
  same('pc: addresses, failed checks and failed fetches are; a check out of time is not', td.pcTrouble(rig({ hosts: [{ hostname: 'a.example.com', project: null, alert: 'down' }], checks: [{ state: 'failed' }, { state: 'failed', timedOut: true }, { state: 'passed' }], repos: [repo({ fetch_ok: false })] }), now), ['a.example.com isn’t as it should be', '1 check failed', '1 project couldn’t be fetched from GitHub']);
  same('pc: silent altogether is one line', td.pcTrouble(rig({ feeds: [feed('hosts', '2026-12-28T00:30:00Z'), feed('repos', '2026-12-28T00:45:00Z'), feed('briefing', '2026-12-30T07:00:00Z')] }), now), ['The PC last reported 2 days ago']);
  same('pc: one report behind is named', td.pcTrouble(rig({ feeds: [feed('hosts', '2026-12-26T00:30:00Z'), feed('repos', '2026-12-30T00:45:00Z')] }), now), ['The last check of the web addresses came 4 days ago']);
  same('pc: never reported, or not read, says nothing', [td.pcTrouble(rig({ feeds: [feed('hosts', null)] }), now), td.pcTrouble(null, now)], [[], []]);
  same('briefing: said past three days, not before', [td.briefingOld(rig({ feeds: [feed('briefing', '2026-12-21T09:53:00Z')] }), now), td.briefingOld(rig(), now), td.briefingOld(rig({ feeds: [feed('briefing', '2026-12-27T13:00:00Z')] }), now), td.briefingOld(null, now)], ['No morning briefing since 21 December', null, null, null]);

  const wt = await load('lib/work-tools.ts', 'work-tools');
  same('doors: his other apps, Family\'s first', wt.OUTSIDE_APPS.map((a) => a.name), ['Ohana', 'Library', 'Family tree', 'Empire', 'GusProp', 'Orthobro']);

  const sr = await load('worker/search.ts', 'search');
  for (const [hosts, want] of [
    ['["a.example.com (open; /admin Access)"]', 'https://a.example.com/'],
    ['["a.example.com, www → a.example.com (open)"]', 'https://a.example.com/'],
    ['["admin. learn. (/work/) → work.example.com (Access: owner)"]', 'https://work.example.com/'],
    ['["a.example.com/dogma (open)", "b.example.com"]', 'https://a.example.com/dogma'],
    ['["learn. (see notes.example.com)"]', null],
    ['[]', null],
    ['not json', null],
    [null, null],
  ]) same(`search: the address in ${hosts}`, sr.firstAddress(hosts), want);
  const sdb = sqliteD1();
  sdb.sqlite.exec(`insert into feed_projects (key, name, grp, hosts) values ('beta', 'Beta', 'site', '["b.example.com (open)"]'), ('alpha', 'Alpha', 'site', '[]')`);
  same('search: only projects with an address can be opened', (await sr.readSearchIndex(sdb)).apps, [{ key: 'beta', name: 'Beta', url: 'https://b.example.com/' }]);
}

// The decision buttons (command#30): an answer from the dashboard posts one
// comment and swaps needs-decision for answered, nothing else. Made-up issues.
{
  const ansBundle = path.join(os.tmpdir(), 'master-roachi-answer-bundle.mjs');
  execFileSync('npx', ['esbuild', 'worker/answer.ts', '--bundle', '--format=esm', '--platform=neutral', `--outfile=${ansBundle}`], { stdio: 'pipe', shell: true });
  const an = await import(pathToFileURL(ansBundle).href);
  const now = new Date('2026-12-16T14:05:00.123Z');

  const fresh = () => {
    const db = sqliteD1();
    db.sqlite.exec(`insert into work_items (repo, number, title, url, status, grp, keeper, labels, recommended, created_at, updated_at) values
      ('Example/alpha', 1, 'Pick one', 'https://github.com/Example/alpha/issues/1', 'Waiting on you', 'site', 'Fjord', '["group:site","needs-decision"]', 'Take the left road.', '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z'),
      ('Example/alpha', 2, 'No rec', 'https://github.com/Example/alpha/issues/2', 'Waiting on you', 'site', 'Fjord', '["group:site","needs-decision"]', null, '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z'),
      ('Example/alpha', 3, 'Doing', 'https://github.com/Example/alpha/issues/3', 'Doing', 'site', 'Fjord', '["group:site","status:doing"]', null, '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z')`);
    return db;
  };
  const github = ({ comment = 201, labels = 200 } = {}) => {
    const calls = [];
    const fetcher = async (url, init = {}) => {
      calls.push({ url: String(url), method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body) : null, auth: init.headers?.authorization });
      if (String(url).endsWith('/comments')) return new Response(JSON.stringify({ html_url: 'https://github.com/Example/alpha/issues/1#c' }), { status: comment });
      if (String(url).endsWith('/labels')) return new Response('[]', { status: labels });
      return new Response(JSON.stringify({ labels: [{ name: 'group:site' }, { name: 'needs-decision' }, { name: 'added-meanwhile' }] }), { status: 200 });
    };
    return { calls, fetcher };
  };
  const send = (db, body, gh, envExtra = {}) =>
    an.handleAnswer(
      new Request('http://localhost/work/api/answer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
      { DB: db, WORK_GITHUB_WRITE: 'write-token', ...envExtra },
      now,
      gh.fetcher,
    );

  let db = fresh();
  let gh = github();
  let r = await send(db, { repo: 'Example/alpha', number: 1, kind: 'recommended' }, gh);
  check('answer: taking the recommendation succeeds', r.status === 200, String(r.status));
  check('answer: comment first, then a fresh read, then one labels edit', gh.calls.map((c) => c.method).join() === 'POST,GET,PUT' && gh.calls.every((c) => c.auth === 'Bearer write-token'), JSON.stringify(gh.calls.map((c) => c.method)));
  check('answer: the agreed comment format', gh.calls[0].body.body === '**Answered on the work dashboard:** Take the recommendation\n\n> Take the left road.\n\n<sub>work dashboard, 2026-12-16T14:05:00Z</sub>', JSON.stringify(gh.calls[0].body.body));
  check('answer: labels lose needs-decision, keep the rest, gain answered', JSON.stringify(gh.calls[2].body.labels) === '["group:site","added-meanwhile","answered"]', JSON.stringify(gh.calls[2].body));
  const row = db.sqlite.prepare('select status, labels from work_items where number = 1').get();
  check('answer: the board shows it Answered at once', row.status === 'Answered' && row.labels === '["group:site","answered"]', JSON.stringify(row));
  r = await send(db, { repo: 'Example/alpha', number: 1, kind: 'recommended' }, github());
  check('answer: a second tap is refused', r.status === 409, String(r.status));

  gh = github();
  r = await send(fresh(), { repo: 'Example/alpha', number: 2, kind: 'own', text: '  Neither; wait for spring.  ' }, gh);
  check('answer: his own words, trimmed', r.status === 200 && gh.calls[0].body.body.startsWith('**Answered on the work dashboard:** My answer\n\nNeither; wait for spring.\n\n<sub>'), JSON.stringify(gh.calls[0]?.body));

  for (const [label, body, want] of [
    ['an item not on the board', { repo: 'Someone/else', number: 9, kind: 'own', text: 'x' }, 404],
    ['an item not waiting on him', { repo: 'Example/alpha', number: 3, kind: 'own', text: 'x' }, 409],
    ['the recommendation where there is none', { repo: 'Example/alpha', number: 2, kind: 'recommended' }, 400],
    ['an empty answer', { repo: 'Example/alpha', number: 2, kind: 'own', text: '   ' }, 400],
    ['an answer over 4000 characters', { repo: 'Example/alpha', number: 2, kind: 'own', text: 'x'.repeat(4001) }, 400],
    ['an unknown kind', { repo: 'Example/alpha', number: 2, kind: 'close' }, 400],
  ]) {
    gh = github();
    r = await send(fresh(), body, gh);
    check(`answer: ${label} is refused (${want}) and writes nothing`, r.status === want && gh.calls.length === 0, `${r.status} ${gh.calls.length}`);
  }
  gh = github();
  r = await send(fresh(), { repo: 'Example/alpha', number: 1, kind: 'recommended' }, gh, { WORK_GITHUB_WRITE: undefined });
  check('answer: with no write token, refused and nothing written', r.status === 503 && gh.calls.length === 0, String(r.status));

  db = fresh();
  gh = github({ comment: 403 });
  r = await send(db, { repo: 'Example/alpha', number: 1, kind: 'recommended' }, gh);
  check('answer: a refused comment writes nothing else, and the card stays', r.status === 502 && gh.calls.length === 1 && db.sqlite.prepare('select status from work_items where number = 1').get().status === 'Waiting on you', `${r.status} ${gh.calls.length}`);
  db = fresh();
  gh = github({ labels: 500 });
  r = await send(db, { repo: 'Example/alpha', number: 1, kind: 'recommended' }, gh);
  const got = await r.json();
  check('answer: a failed label edit says the comment is posted, and the card stays', r.status === 502 && /posted/.test(got.error) && db.sqlite.prepare('select status from work_items where number = 1').get().status === 'Waiting on you', JSON.stringify(got));

  // Through the Worker: the write route verifies the token for real, never the header's presence.
  const wEnv = { ...env, DB: fresh(), WORK_GITHUB_WRITE: 'write-token' };
  const post = (host, headers = {}) =>
    worker.fetch(new Request(`https://${host}/work/api/answer`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ repo: 'Example/alpha', number: 1, kind: 'recommended' }) }), wEnv);
  r = await post('work.masterroachi.com', { 'cf-access-jwt-assertion': 'stub-jwt' });
  check('answer api: a header alone does not open it (no Audience set)', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));
  r = await post('work.masterroachi.com', { 'cf-access-jwt-assertion': 'stub-jwt', origin: 'https://evil.example' });
  check('answer api: another origin is refused', !(r.headers.get('content-type') ?? '').includes('application/json'), String(r.status));
  fs.rmSync(ansBundle, { force: true });
}

const failed = results.filter((r) => !r.pass);
for (const r of results) {
  console.log(`  ${r.pass ? 'pass' : 'FAIL'}  ${r.label}${r.pass ? '' : '   → ' + r.detail}`);
}
console.log(`\n  ${results.length - failed.length}/${results.length} passed`);
// For `gate` (command#34): the count, merged into state.json. Git-ignored.
fs.writeFileSync('.gate-figures.json', `${JSON.stringify({ worker_tests_passed: results.length - failed.length, worker_tests_total: results.length })}\n`);
fs.rmSync(bundle, { force: true });
fs.rmSync(sketchBundle, { force: true });
fs.rmSync(dbBundle, { force: true });
fs.rmSync(productCopyBundle, { force: true });
fs.rmSync(sectionsBundle, { force: true });
fs.rmSync(printfulBundle, { force: true });
fs.rmSync(metaBundle, { force: true });
fs.rmSync(seoBundle, { force: true });
fs.rmSync(fmBundle, { force: true });
fs.rmSync(colourBundle, { force: true });
fs.rmSync(fieldsBundle, { force: true });
fs.rmSync(proseBundle, { force: true });
process.exit(failed.length ? 1 : 0);
