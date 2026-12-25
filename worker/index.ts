import { POLL_ID, pollCandidates } from '../lib/poll';
import {
  headCommit,
  lastChanged,
  listFiles,
  readDir,
  readFile,
  rebuild,
  slugify,
  statFile,
  writeBytes,
  writeFile,
  writeFiles,
} from './github';
import { collectionFor, newPath, pathAllowed, setDraft } from '../lib/collections';
import { isDay, isMonth, localDay, monthDays, type D1Database } from './db';
import { dayStreak, weekStreak } from '../lib/habits';
import { outlineSize, parseOutline } from '../lib/outline';
import { validIconName } from '../lib/habit-icons';
import {
  allowance,
  freshScheduling,
  isCardKind,
  ratingFor,
  type Card,
} from '../lib/cards';
import { isEmptyNote, parseNote, sectionHeight, writtenHeight } from '../lib/card-note';
import {
  answerWrites,
  CARD_COLUMNS,
  introducedToday as introducedTodayIn,
  setLessonDone,
} from './curriculum-ops';
import { shareOhana } from './share-ohana';
import { secured } from './security-headers';
import { sketchesApi } from './sketches';
import {
  fetchCatalogue,
  listCatalogue,
  mergeCatalogue,
  shapeProducts,
  SYNCED_KEYS,
  type Catalogue,
  type CatalogueListing,
  type Product,
} from '../lib/printful';
import { artistTerms } from '../lib/artist-share';
import {
  createDraftOrder,
  findSyncVariant,
  isSettled,
  shippingRates,
  PrintfulError,
  readPrintfulOrder,
  type Recipient,
} from '../lib/printful-orders';
import { joinFile, readScalar, setScalar, splitFile } from '../lib/frontmatter';
import { addressProblem, addressText, readAddress, type Address } from '../lib/address';
import { CURRENCY, deliveryPrice, itemPrice } from '../lib/price';
import storeSnapshot from '../data/store.json';
import type { PaymentResult, TillRpc } from './till-rpc';
import { artistCut } from '../lib/artist-cut';
import type { LeadsRpc } from './enquiry-rpc';
import { handleEnquiry } from './enquiry';
import { accessTokenValid } from './access';
import { manifestFor, previewPage, routeApexWork, routeApp } from './apps';
import { routeLibrary } from './library';
import { isWorkHost } from '../lib/work-tools';
import { pollWork, readBoard } from './work-board';
import { handleIngest, readAgents, readBriefing, readReadingNow, readRig } from './feeds';
import { readGame, readGames, serveGameMedia, type MediaBucket } from './games';
import { checklistCounts, readChecklist, readChecklists, readFiles, readSection, serveFile, setTick } from './workshop';
import { readDoc, readDocSet } from './game-docs';
import { handleAnswer } from './answer';
import { lastReminder, MORNING_CRON, readDue, sastDay, sendMorningReminder, type OhanaRpc } from './due';
import type { TodayRpc } from './today-rpc';

/** The work dashboard's poll; wrangler.jsonc's triggers carry the same string. */
const WORK_POLL_CRON = '*/10 * * * *';

/** The one hostname the site answers on; www redirects here. */
const APEX = 'masterroachi.com';

/** Where pay's signed form may send the browser: PayFast's live process page, nothing else. */
const PAYFAST_PROCESS = 'https://www.payfast.co.za/eng/process';

/** This machine, where dev runs with no Access in front of it. */
function isLocal(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.localhost');
}

/**
 * Whether a request may reach the private /work APIs.
 *
 * Until 2026-11-10 each one asked only that an Access header be PRESENT, and
 * treated every hostname but the apex as "local": harmless while only the
 * apex and www reached this Worker, and an open door the moment admin., learn.
 * or tools. point here. Now:
 *
 * - this machine passes, as dev always has;
 * - with WORK_ACCESS_AUD set, the Access token is verified for real
 *   (signature, audience, issuer, expiry), on every hostname;
 * - without it, the apex and the three apps' addresses (all behind Access)
 *   fall back to the old presence check, and every other hostname is refused.
 *   The tag is set in production (2026-11-10), so this is only a fallback.
 *
 * WORK_ACCESS_AUD may hold several Audience tags, comma-separated, so the
 * old /work application and the new one covering the three apps both pass
 * during the move.
 */
async function privateAllowed(request: Request, url: URL, env: Env): Promise<boolean> {
  if (isLocal(url.hostname)) return true;
  const auds = (env.WORK_ACCESS_AUD ?? '').split(',').map((a) => a.trim()).filter(Boolean);
  if (auds.length && env.WORK_ACCESS_TEAM) {
    for (const aud of auds) {
      if (await accessTokenValid(request, env.WORK_ACCESS_TEAM, aud)) return true;
    }
    return false;
  }
  // Not configured: the presence check, and only where Access stands in front.
  return (url.hostname === APEX || isWorkHost(url.hostname)) && request.headers.has('cf-access-jwt-assertion');
}

/**
 * For the one route that writes to GitHub: the Access token verified for
 * real, with no fallback to the header's presence, and a browser's Origin, if
 * it sends one, must be work.'s own.
 */
async function writeAllowed(request: Request, url: URL, env: Env): Promise<boolean> {
  const origin = request.headers.get('origin');
  if (isLocal(url.hostname)) return !origin || isLocal(new URL(origin).hostname);
  if (origin && origin !== `https://${url.hostname}`) return false;
  if (!isWorkHost(url.hostname)) return false;
  const auds = (env.WORK_ACCESS_AUD ?? '').split(',').map((a) => a.trim()).filter(Boolean);
  if (!auds.length || !env.WORK_ACCESS_TEAM) return false;
  for (const aud of auds) {
    if (await accessTokenValid(request, env.WORK_ACCESS_TEAM, aud)) return true;
  }
  return false;
}

// The only server-side code on the site.
//
// Everything else is a static export served straight from out/. This Worker
// exists for one reason: a poll is shared mutable state — every visitor sees
// the same tally and can change it — and a static file cannot hold that. Only
// /api/vote reaches this code; every other request is served by the asset
// binding before the Worker is invoked at all.
//
// Turning it on needs a KV namespace bound as VOTES. Until one is, the API
// answers `configured: false` and the vote UI hides itself, so the site
// deploys and works exactly as before. See wrangler.jsonc.

// Types are declared here rather than by adding @cloudflare/workers-types,
// which installs globals that collide with the DOM lib this repo compiles
// against everywhere else. Only the handful of members actually used.
interface KVListResult {
  keys: { name: string }[];
  list_complete: boolean;
  cursor?: string;
}

/**
 * The two members the cron handler uses, declared for the same reason as the
 * KV ones above: @cloudflare/workers-types installs globals that collide with
 * the DOM lib this repo compiles against everywhere else.
 *
 * `waitUntil` is the one that matters — a scheduled handler that returns
 * before its work finishes has its work cancelled, and the symptom would be a
 * post that publishes only sometimes.
 */
interface ScheduledEvent {
  scheduledTime: number;
  cron: string;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(
    key: string,
    value: string,
    options?: { expirationTtl?: number },
  ): Promise<void>;
  delete(key: string): Promise<void>;
  list(options: {
    prefix?: string;
    cursor?: string;
    limit?: number;
  }): Promise<KVListResult>;
}

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** work-game-media: the game pages' pictures. Private, no public address ever (worker/games.ts). */
  GAME_MEDIA?: MediaBucket;
  VOTES?: KVNamespace;
  /**
   * The fallback for an order's delivery details.
   *
   * PayFast's shareable links take money without asking where to send
   * anything, and the amount does not identify the size — R500 covers XS to
   * XL. So the address is collected here first, and the customer only reaches
   * PayFast once there is something to post to.
   *
   * Orders live in D1 (`orders`, migration 0015). This is written only when
   * D1 cannot be, and /work/api/orders sweeps it into D1 on every read.
   */
  ORDERS?: KVNamespace;
  /**
   * Salts the voter hash. Without it the hash of a given IP is guessable, so
   * someone could test whether a particular address had voted. Optional
   * because a missing salt should degrade rather than break; set it as a
   * Worker secret.
   */
  VOTE_SALT?: string;


  /**
   * Printful, for the Sync button on /work/shop.
   *
   * The build script reads the same token from .env.local, but the build has
   * never had it — data/store.json sat committed and a month stale while
   * every deploy politely bailed with "PRINTFUL_TOKEN not set". So the sync
   * had to be something the Worker could do on its own.
   *
   *   npx wrangler secret put PRINTFUL_TOKEN
   *   npx wrangler secret put PRINTFUL_STORE_ID   # account-level tokens only
   *
   * Read-only in practice: it lists products and prices. Missing it makes the
   * Sync button report that it is not configured rather than fail.
   */
  PRINTFUL_TOKEN?: string;
  PRINTFUL_STORE_ID?: string;

  /**
   * pay.masterroachi.com, the one till for every project (his ruling,
   * 2026-11-10): a Service Binding to its `Till` entrypoint. The only way the
   * store takes payment: without it, /api/checkout answers that it is not
   * switched on. The PayFast credentials live on pay. See worker/till-rpc.ts
   * and DEPLOY.md, "One till".
   */
  TILL?: TillRpc;

  /**
   * The contact form on /hire (2026-11-10): enquiries go to the CRM's
   * `Leads` entrypoint and nothing personal stays here. Off unless
   * ENQUIRIES = "on", the LEADS binding, TURNSTILE_SITE_KEY (a var) and
   * TURNSTILE_SECRET (a secret) are all set. See worker/enquiry.ts.
   */
  LEADS?: LeadsRpc;

  /**
   * "Due elsewhere" on Today (his yes, 24 Dec 2026): the CRM's and Ohana's
   * `Today` entrypoints, read-only, asked at request time and never stored.
   * Ohana's also sends the one morning reminder. See worker/due.ts.
   */
  CLIENTS_DUE?: TodayRpc;
  OHANA_DUE?: OhanaRpc;

  /**
   * The Access application(s) in front of /work and the three apps: the team
   * domain (e.g. example.cloudflareaccess.com) and the Audience tag(s),
   * comma-separated. Not secrets, but set as secrets so the repo does not
   * carry them. See privateAllowed().
   */
  WORK_ACCESS_TEAM?: string;
  WORK_ACCESS_AUD?: string;
  ENQUIRIES?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET?: string;

  /**
   * Commits content to the repo, which publishes it.
   *
   * The most powerful secret here by a distance: .github/workflows/deploy.yml
   * deploys every push to main, so anything committed with this goes live by
   * itself. A fine-grained
   * token, this repository only, Contents: read and write, nothing else.
   *
   *   npx wrangler secret put GITHUB_TOKEN
   *
   * Absent means the editor says it is not connected rather than breaking.
   */
  GITHUB_TOKEN?: string;
  /**
   * The work dashboard's GitHub token (command#26): fine-grained, all of his
   * repositories, Issues read-only, and nothing else. Read by the ten-minute
   * poll (worker/work-board.ts). Unset, the poll records that and the board
   * stays as it was.
   */
  WORK_GITHUB_TOKEN?: string;
  /**
   * The decision buttons (command#30, worker/answer.ts): fine-grained, all
   * repositories, Issues read and write only. Kept apart from the poller's
   * read-only WORK_GITHUB_TOKEN. Unset, answering is refused.
   */
  WORK_GITHUB_WRITE?: string;
  /**
   * The rig's feeds (command#27, worker/feeds.ts). WORK_INGEST_AUD is the
   * Audience tag of the path-scoped Access app on /work/api/ingest, which
   * admits only the rig's service token. WORK_INGEST_BLOCK is the
   * comma-separated list of words no feed may carry; it lives here rather
   * than in the code because this repository is public. Either unset, the
   * route refuses everything.
   */
  WORK_INGEST_AUD?: string;
  WORK_INGEST_BLOCK?: string;

  /**
   * The backend's own data — habits now, the other trackers next.
   *
   * Not in git: a daily tick is not worth a commit, and a year of them would
   * be a year of deploys. Optional because the binding is commented out in
   * wrangler.jsonc until the database is created, and every tracker says it is
   * not set up rather than erroring.
   */
  DB?: D1Database;

  /**
   * Ohana's way in to the shared curriculums: the Access team domain and the
   * Audience tag of the Access application covering /share/ohana. Worker
   * secrets. Unset, /share/ohana answers with the 404 page.
   */
  OHANA_ACCESS_TEAM?: string;
  OHANA_ACCESS_AUD?: string;
}

/** Votes lapse after six months, so an abandoned poll empties itself. */
const VOTE_TTL = 60 * 60 * 24 * 180;

/**
 * How long an order's personal details are kept: 30 days from submission.
 *
 * His ruling, 2026-10-19. After this the name, email, phone, address and note
 * are blanked in D1 (redactOrders). Stated on /policies/ under Privacy, which
 * has to stay true. (Orders saved to KV during a D1 outage came only from the
 * old payment-link order route, removed 2026-11-10; they expired on the same
 * clock, and any still there are swept into D1 on the next read.)
 */
const ORDER_RETENTION_DAYS = 30;

/**
 * Products fetched per request by the stepped Sync. Each costs one Printful
 * request and at most two more for a blank not yet seen in the same part, so
 * ten stays near thirty subrequests even after a rate-limit wait.
 */
const SYNC_CHUNK = 10;

/** Every column the orders page reads, in one place for the list and the one. */
const ORDER_COLUMNS = `id, ref, created_at, product, product_id, size, price, name, email, phone,
  address, note, status, paid_at, fulfilled_at, dismissed_at, redacted_at,
  printful_id, printful_status, sent_at, carrier, tracking_number, tracking_url,
  address1, address2, city, state_code, zip, country_code,
  item_amount, shipping_amount, total, currency, shipping_method, shipping_name, pf_payment_id,
  artist, artist_share, item_cost, color, refunded_on`;

/** What a checkout costs, worked out here and never taken from the browser. */
interface Quote {
  item: number;
  delivery: number;
  total: number;
  currency: string;
  method: { id: string; name: string; minDays: number | null; maxDays: number | null };
}

class QuoteError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/**
 * The price of one size, in one colour, delivered to one address.
 *
 * The colour is needed where the size comes in more than one (17 Nov 2026,
 * migration 0024): without it the variant is not known, and the quote is
 * refused with a question rather than guessed. Where the size comes in one
 * colour, or the catalogue names none, it may be left out.
 *
 * The product and its USD price come from data/store.json, bundled into this
 * Worker — the same catalogue the page was built from. Delivery is Printful's
 * cheapest rate to the address, in USD, converted the same way. Both go
 * through lib/price.ts: no delivery inside the item price, because it is
 * quoted on top.
 */
/**
 * Tells the till what a paid order cost, once Printful has said: the printing
 * cost and the artist's share, in cents (the agreed changes of 25 Dec 2026:
 * shop sales reach Ohana through the till, the way invoices do). The till
 * keeps the latest call and refuses an unpaid order, so this is safe to send
 * again. Only a yes from the till marks it sent (costs_sent_at); anything else
 * (no till, no method yet, a refusal, a throw) leaves it for resendSales.
 * Never throws and never holds up the page.
 */
async function reportSaleCosts(env: Env, ref: string): Promise<void> {
  const till = env.TILL;
  if (!till || typeof till.saleCosts !== 'function' || !env.DB) return;
  try {
    const order = await env.DB.prepare(
      'select status, item_amount, item_cost, artist_share from orders where ref = ?1',
    )
      .bind(ref)
      .first<{ status: string; item_amount: number | null; item_cost: number | null; artist_share: number | null }>();
    if (!order || order.item_cost === null) return;
    if (order.status !== 'paid' && order.status !== 'fulfilled') return;
    const cents = (rand: number | null) => (rand === null ? null : Math.round(rand * 100));
    // No artist (his own work) is a known nothing, not an unknown.
    const artist = order.artist_share === null ? (order.item_amount === null ? null : 0) : artistCut(order);
    const answer = await till.saleCosts({
      project: 'store',
      ref,
      artistCents: cents(artist),
      printingCents: cents(order.item_cost),
      currency: 'ZAR',
    });
    if (answer && answer.ok === true) {
      await env.DB.prepare('update orders set costs_sent_at = ?2, sale_refused = null where ref = ?1').bind(ref, new Date().toISOString()).run();
    } else if (answer && answer.ok === false) {
      // A real no (no payment there, not a sale): kept, and not sent again.
      await env.DB.prepare('update orders set sale_refused = ?2 where ref = ?1').bind(ref, String(answer.error ?? 'refused').slice(0, 200)).run();
    }
  } catch {
    // Left unsent; resendSales tries again.
  }
}

/** Tells the till a paid order was refunded in full, on the day he marked. Same rules as reportSaleCosts. */
async function reportRefund(env: Env, ref: string): Promise<void> {
  const till = env.TILL;
  if (!till || typeof till.saleRefunded !== 'function' || !env.DB) return;
  try {
    const order = await env.DB.prepare('select refunded_on from orders where ref = ?1')
      .bind(ref)
      .first<{ refunded_on: string | null }>();
    if (!order?.refunded_on) return;
    const answer = await till.saleRefunded({ project: 'store', ref, refundedOn: order.refunded_on });
    if (answer && answer.ok === true) {
      await env.DB.prepare('update orders set refund_sent_at = ?2, refund_refused = null where ref = ?1').bind(ref, new Date().toISOString()).run();
    } else if (answer && answer.ok === false) {
      await env.DB.prepare('update orders set refund_refused = ?2 where ref = ?1').bind(ref, String(answer.error ?? 'refused').slice(0, 200)).run();
    }
  } catch {
    // Left unsent; resendSales tries again.
  }
}

/**
 * Sends the till whatever it has not yet said yes to: costs known but unsent,
 * refunds marked but unsent. From the orders page and the daily cron, so a
 * sale costed before the till could take it still reaches Ohana. A handful at
 * a time; tens of orders at most exist. Only orders paid through the till
 * (a PayFast payment id), and never one the till has already refused, so an
 * order it will always turn down cannot hold up the newer ones.
 */
async function resendSales(env: Env): Promise<void> {
  if (!env.TILL || !env.DB) return;
  try {
    const costs = await env.DB.prepare(
      `select ref from orders where status in ('paid', 'fulfilled') and item_cost is not null
         and pf_payment_id is not null and costs_sent_at is null and sale_refused is null
         order by id limit 20`,
    ).all<{ ref: string }>();
    for (const row of costs.results) await reportSaleCosts(env, row.ref);
    const refunds = await env.DB.prepare(
      `select ref from orders where refunded_on is not null and pf_payment_id is not null
         and refund_sent_at is null and refund_refused is null order by id limit 20`,
    ).all<{ ref: string }>();
    for (const row of refunds.results) await reportRefund(env, row.ref);
  } catch {
    // The next run tries again.
  }
}

async function quoteFor(
  env: Env,
  productId: string,
  size: string,
  color: string,
  address: Address,
): Promise<Quote> {
  const product = (storeSnapshot as { products: { id: number; name: string; variants?: { size: string | null; color?: string | null; amount: number; available: boolean }[] }[] }).products
    .find((p) => String(p.id) === productId);
  const sized = product?.variants?.filter((v) => v.size === size) ?? [];
  if (!product || sized.length === 0) throw new QuoteError('That product or size is not for sale.', 404);
  const colours = new Set(sized.map((v) => v.color ?? ''));
  if (colours.size > 1 && !color) throw new QuoteError('Which colour? Choose one first.', 400);
  const variant = color ? sized.find((v) => (v.color ?? '') === color) : sized[0];
  if (!variant) throw new QuoteError('That size is not made in that colour.', 404);
  if (!variant.available) throw new QuoteError('That size is sold out.', 409);
  const item = itemPrice(productId, size, variant.amount);
  if (item === null) throw new QuoteError('No price is set yet.', 503);
  if (!env.PRINTFUL_TOKEN) throw new QuoteError('Delivery cannot be quoted yet.', 503);

  const auth = { token: env.PRINTFUL_TOKEN, storeId: env.PRINTFUL_STORE_ID ?? null };
  const sync = await findSyncVariant(auth, productId, size, variant.color ?? null);
  if (sync.variantId === null) throw new QuoteError('Delivery cannot be quoted for this product.', 502);
  const rates = await shippingRates(
    auth,
    {
      address1: address.address1,
      city: address.city,
      country_code: address.country_code,
      state_code: address.state_code || undefined,
      zip: address.zip,
    },
    sync.variantId,
  );
  const cheapest = rates[0];
  if (!cheapest) throw new QuoteError('Printful does not deliver to that address.', 422);
  const delivery = deliveryPrice(cheapest.rate);
  if (delivery === null) throw new QuoteError('No price is set yet.', 503);

  return {
    item,
    delivery,
    total: item + delivery,
    currency: CURRENCY,
    method: { id: cheapest.id, name: cheapest.name, minDays: cheapest.minDays, maxDays: cheapest.maxDays },
  };
}

/**
 * Where the "about" delivery figure beside the price is quoted to: central
 * Pretoria, standing for South Africa. Not anyone's address.
 */
const SA_REFERENCE_ADDRESS: Address = {
  address1: '1 Church Street',
  address2: '',
  city: 'Pretoria',
  state_code: '',
  zip: '0002',
  country_code: 'ZA',
};

/** Whatever went wrong with a quote, as a response the buy form can show. */
function quoteFailure(error: unknown): Response {
  if (error instanceof QuoteError) return json({ error: error.message }, error.status);
  if (error instanceof PrintfulError) return json({ error: 'Delivery could not be quoted just now. Try again shortly.' }, 502);
  return json({ error: 'Something went wrong working out the price.' }, 500);
}

/** What an order can be marked. See migrations/0015_orders.sql. */
const ORDER_STATUSES = ['received', 'paid', 'fulfilled', 'dismissed'] as const;
type OrderStatus = (typeof ORDER_STATUSES)[number];

/** An order as /api/order shapes it, and as the KV fallback holds it. */
interface OrderRecord {
  ref: string;
  at: string;
  product: string;
  productId: string;
  size: string;
  price: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  note: string;
  /** In Printful's fields, from the buy form since 2026-10-19. Absent on older orders. */
  structured?: Address | null;
  /** The colour, from the buy form since 2026-11-17 (migration 0024). Absent on older orders. */
  color?: string | null;
}

/**
 * One order into D1. `insert or ignore` on the reference, so sweeping the
 * same KV entry twice is harmless — it is the same order.
 */
function insertOrder(db: D1Database, order: OrderRecord) {
  return db
    .prepare(
      `insert or ignore into orders
         (ref, created_at, product, product_id, size, price, name, email, phone, address, note,
          address1, address2, city, state_code, zip, country_code, color)
       values (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18)`,
    )
    .bind(
      order.ref,
      order.at,
      order.product,
      order.productId,
      order.size,
      order.price,
      order.name,
      order.email,
      order.phone,
      order.address,
      order.note,
      order.structured?.address1 ?? null,
      order.structured?.address2 ?? null,
      order.structured?.city ?? null,
      order.structured?.state_code ?? null,
      order.structured?.zip ?? null,
      order.structured?.country_code ?? null,
      order.color || null,
    );
}

/**
 * Blank the personal details of every order older than the retention window.
 *
 * Keeps the sale — product, size, price, status and its dates — and stamps
 * redacted_at so the page can say why the name is empty. Idempotent: an
 * order already redacted is left alone.
 */
async function redactOrders(db: D1Database, now: Date = new Date()): Promise<void> {
  const cutoff = new Date(now.getTime() - ORDER_RETENTION_DAYS * 86_400_000).toISOString();
  await db
    .prepare(
      `update orders
          set name = '', email = '', phone = '', address = '', note = '',
              address1 = null, address2 = null, city = null, state_code = null, zip = null,
              country_code = null, redacted_at = ?2
        where redacted_at is null and created_at < ?1`,
    )
    .bind(cutoff, now.toISOString())
    .run();
}

/**
 * Whatever is in KV, into D1.
 *
 * Both the orders that were in KV when D1 took over and any written since as
 * a fallback. The KV entries are left to expire rather than deleted: the
 * sweep is idempotent, and a delete is the one step here that could lose an
 * order if it ran before the insert had really landed.
 */
async function sweepOrders(kv: KVNamespace, db: D1Database): Promise<number> {
  let cursor: string | undefined;
  const found: OrderRecord[] = [];
  do {
    const page = await kv.list({ prefix: 'order:', cursor, limit: 1000 });
    for (const entry of page.keys) {
      const value = await kv.get(entry.name);
      if (!value) continue;
      try {
        const order = JSON.parse(value) as Partial<OrderRecord>;
        if (!order.ref || !order.at || !order.name || !order.email || !order.address || !order.size) {
          continue;
        }
        found.push({
          ref: order.ref,
          at: order.at,
          product: order.product ?? '',
          productId: order.productId ?? '',
          size: order.size,
          price: order.price ?? '',
          name: order.name,
          email: order.email,
          phone: order.phone ?? '',
          address: order.address,
          note: order.note ?? '',
          structured: order.structured ?? null,
        });
      } catch {
        // A value that is not JSON is not an order; leave it where it is.
      }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  if (found.length > 0) await db.batch(found.map((order) => insertOrder(db, order)));
  return found.length;
}

/**
 * How big an uploaded image may be.
 *
 * The bytes cross the Worker and then the GitHub API, and land in the repo
 * forever — git keeps every version of a binary at full size, so a habit of
 * replacing an 8MB mockup is a repository nobody wants to clone. The browser
 * converts to WebP before sending, which puts a product mockup comfortably
 * under this.
 */
const UPLOAD_LIMIT = 2_000_000;

/** Caps on what an order may contain, so the store cannot be filled with junk. */
const FIELD_MAX = 200;
const ORDER_MAX_BYTES = 4096;

/**
 * A short, human-quotable reference.
 *
 * Read out over email between a customer and one person, so it avoids
 * characters that are argued about out loud: no 0/O, no 1/I.
 */
function reference(): string {
  const alphabet = 'ACDEFGHJKLMNPQRTUVWXY2346789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

/** Trimmed, length-capped, and never trusted to be a string in the first place. */
function field(value: unknown, max = FIELD_MAX): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      // A tally cached at the edge would show a stale count to the person who
      // just changed it.
      'cache-control': 'no-store',
    },
  });
}

/**
 * A pseudonymous key for one voter.
 *
 * Derived from the address and user agent, salted and hashed. The raw address
 * is never stored — only this digest — so the KV namespace holds no personal
 * data, and there is nothing to leak if it is ever dumped. It is not
 * authentication: it stops casual double-voting, not someone determined to
 * change networks. That trade is deliberate, because the alternative is making
 * people create an account to answer a question about video games.
 */
async function voterKey(request: Request, salt: string): Promise<string> {
  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  const ua = request.headers.get('User-Agent') ?? '';
  const bytes = new TextEncoder().encode(`${salt}:${ip}:${ua}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** `v:<poll>:<candidate>:<voter>` */
function voteKey(candidate: string, voter: string): string {
  return `v:${POLL_ID}:${candidate}:${voter}`;
}

/**
 * The tally.
 *
 * Counted from key names alone — the candidate is part of the key, so no
 * values are read and one vote is one key. That also means the count cannot
 * drift the way a single incremented counter would: KV has no atomic
 * increment, so two simultaneous voters doing read-modify-write on one number
 * would lose a vote.
 *
 * `list` lags a write by roughly 10-20 seconds in production, measured on the
 * live namespace — much longer than `get`, which reflects a write straight
 * away. That gap is invisible to the person voting, because `yours` comes from
 * `get` and the client applies its own change on top; it only means another
 * visitor sees a new vote within about half a minute. Worth knowing before
 * trusting these counts for anything that has to be immediate.
 *
 * Note that wrangler's local KV is strongly consistent, so this lag does not
 * appear in `wrangler dev` at all — it was only visible against the real
 * namespace after deploying.
 */
async function tally(kv: KVNamespace): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const candidate of pollCandidates) counts[candidate.id] = 0;

  let cursor: string | undefined;
  do {
    const page = await kv.list({ prefix: `v:${POLL_ID}:`, cursor, limit: 1000 });
    for (const key of page.keys) {
      const id = key.name.split(':')[2];
      // Ignores votes for options since removed from the queue.
      if (id !== undefined && id in counts) counts[id] += 1;
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  return counts;
}

/** What this voter has already chosen, if anything. */
async function currentChoice(
  kv: KVNamespace,
  voter: string,
): Promise<string | null> {
  for (const candidate of pollCandidates) {
    if ((await kv.get(voteKey(candidate.id, voter))) !== null) {
      return candidate.id;
    }
  }
  return null;
}

// Every response the Worker gives, wrapped once at the door rather than at each
// of its many returns: see worker/security-headers.ts.
async function handle(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // One address for the site.
    //
    // www.masterroachi.com is a custom domain on this same Worker (see
    // wrangler.jsonc) and was serving every page at 200 alongside the apex,
    // so the whole site existed twice as far as a crawler is concerned. 301
    // rather than 302: this is permanent, and only a permanent redirect
    // consolidates ranking signals onto the surviving URL.
    //
    // The path and query are carried across, so a shared www link lands on the
    // page it named rather than the homepage.
    // One scheme, too.
    //
    // Cloudflare's "Always Use HTTPS" is the usual home for this, and it is
    // switched on — but the apex still answered plain HTTP with a 200, and a
    // dashboard setting that does not visibly take is not something to hang
    // the canonical URL on. Doing it here works regardless: if the edge
    // redirects first the Worker never sees the request, and if it does not,
    // this catches it. Cloudflare reports the visitor's original scheme in
    // CF-Visitor, since by the time it reaches the Worker the URL says https
    // either way.
    const scheme = request.headers.get('cf-visitor');
    const overHttp = scheme ? scheme.includes('"scheme":"http"') : false;

    if (url.hostname === `www.${APEX}` || overHttp) {
      url.hostname = url.hostname === `www.${APEX}` ? APEX : url.hostname;
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }

    // The Library of Wyggzantium moved out (17 Dec 2026): its old apex
    // addresses forward to its new home. See worker/library.ts.
    const library = routeLibrary(url);
    if (library) return Response.redirect(library.location, library.permanent ? 301 : 302);

    // Public pages taken down for good forward to their index, so an old link
    // lands somewhere. The Prospector's page went on 25 Dec 2026 (his agreed
    // changes: "the outdated Prospector page").
    if (url.hostname === APEX) {
      const gone = RETIRED_PAGES[url.pathname.replace(/(?:\/index\.html|\/)?$/, '/')];
      if (gone) return Response.redirect(new URL(gone, url).toString(), 301);
    }

    // The backend on work.masterroachi.com (16 Dec 2026), and the old app
    // addresses forwarding to it; see worker/apps.ts. Every other hostname
    // carries on below exactly as before.
    const app = routeApp(url) ?? routeApexWork(url);
    if (app) {
      if (app.kind === 'redirect') return Response.redirect(app.location, app.permanent ? 301 : 302);
      if (app.kind === 'manifest') {
        return new Response(manifestFor(), {
          headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'no-cache' },
        });
      }
      if (app.kind === 'asset') return env.ASSETS.fetch(new Request(new URL(app.path, url), request));
      // A public page in an editor's preview frame on work.: see previewPage().
      // routeApp passes such a page only on work. and only with ?preview=1.
      if (
        app.kind === 'pass' &&
        url.hostname !== APEX &&
        url.searchParams.get('preview') === '1' &&
        !url.pathname.startsWith('/work/')
      ) {
        return previewPage(await env.ASSETS.fetch(request));
      }
      // Any path the asset binding does not hold serves the 404 page.
      if (app.kind === 'notfound') return env.ASSETS.fetch(new Request(new URL('/__not-in-this-app__', url), request));
    }

    // Static assets are matched before the Worker runs, so in practice only
    // unmatched paths arrive here. Anything that is not the API is handed
    // back to the asset binding, which serves the 404 page.
    //
    // Both /api/vote and /api/vote/ are accepted. next.config.mjs sets
    // trailingSlash: true, which is why every page on this site is served at a
    // slashed path — and the dev server normalises fetches the same way, so
    // the client's request arrives slashed there. Cloudflare's asset layer
    // happens not to redirect this path today, so matching only the bare form
    // works in production by luck rather than design: the moment anything
    // added the slash, voting would fail silently and the page would fall back
    // to a plain list with no error to explain it.
    const route = url.pathname.replace(/\/+$/, '');

    // --- Ohana ----------------------------------------------------------------
    //
    // The shared curriculums, read and studied from the household app. Its own
    // module, with its own token check: see worker/share-ohana.ts.
    const shared = await shareOhana(request, env, route);
    if (shared) return shared;

    // --- the contact form on /hire ---------------------------------------
    if (route === '/api/enquiry') return handleEnquiry(request, env);

    // --- a delivery quote ----------------------------------------------------
    //
    // Public: the buy form asks before showing a total. Live from Printful on
    // every ask, so it cannot be stale; at one product and a handful of
    // customers that is well inside Printful's 120 calls a minute.
    if (route === '/api/quote') {
      if (request.method !== 'POST') return json({ error: 'POST only.' }, 405);
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) return json({ error: 'Expected a JSON body.' }, 400);
      const address = readAddress(body.address);
      const problem = addressProblem(address);
      if (problem) return json({ error: problem }, 400);
      try {
        const quote = await quoteFor(env, field(body.productId, 32), field(body.size, 16), field(body.color, 40), address);
        return json({ quote }, 200);
      } catch (error) {
        return quoteFailure(error);
      }
    }

    // --- delivery in South Africa, said beside the price ----------------------
    //
    // The audit's second finding (11 Nov, his yes 12 Nov): a South African
    // learned what delivery costs only after typing a full address. So the
    // product page asks this for one reference address in Pretoria and says
    // "about" beside the price. Printful's rate varies a little by suburb, so it
    // is an indication, never the charge: checkout still quotes the real
    // address. Kept in KV for 12 hours, so page views do not each cost a
    // Printful call; on any failure the page just says delivery is quoted.
    if (route === '/api/delivery-za') {
      if (request.method !== 'GET') return json({ error: 'GET only.' }, 405);
      const productId = field(new URL(request.url).searchParams.get('productId'), 32);
      if (!productId) return json({ error: 'Which product?' }, 400);
      const key = `delivery-za:${productId}`;
      const kept = await env.VOTES?.get(key).catch(() => null);
      if (kept) return json(JSON.parse(kept) as unknown, 200);
      const product = (storeSnapshot as { products: { id: number; variants?: { size: string | null; color?: string | null; available: boolean }[] }[] }).products
        .find((p) => String(p.id) === productId);
      // Any one variant stands for the product: the figure is an indication.
      const first = product?.variants?.find((v) => v.available && v.size);
      const size = first?.size;
      if (!size) return json({ error: 'That product is not for sale.' }, 404);
      try {
        const quote = await quoteFor(env, productId, size, first?.color ?? '', SA_REFERENCE_ADDRESS);
        const answer = { delivery: quote.delivery, currency: quote.currency, minDays: quote.method.minDays, maxDays: quote.method.maxDays };
        await env.VOTES?.put(key, JSON.stringify(answer), { expirationTtl: 60 * 60 * 12 }).catch(() => undefined);
        return json(answer, 200);
      } catch (error) {
        return quoteFailure(error);
      }
    }

    // --- checkout ------------------------------------------------------------
    //
    // The order is stored, with every amount worked out here, BEFORE the
    // customer goes to pay — so what pay is told to charge, and what it later
    // reports as paid (Orders.markPaid), can be checked against it. The answer
    // is the signed form the browser posts to PayFast; the browser never
    // chooses the amount.
    //
    // pay.masterroachi.com is the one till (2026-11-10): it signs the form and
    // receives PayFast's notification. The store's own PayFast signing, its
    // notify route, its sandbox and its payment links were removed that day.
    if (route === '/api/checkout') {
      if (request.method !== 'POST') return json({ error: 'POST only.' }, 405);
      const till = env.TILL;
      if (!till || !env.DB) return json({ error: 'Checkout is not switched on.' }, 503);

      const raw = await request.text();
      if (raw.length > ORDER_MAX_BYTES) return json({ error: 'Too large.' }, 413);
      let body: Record<string, unknown>;
      try {
        body = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        return json({ error: 'Expected a JSON body.' }, 400);
      }

      const productId = field(body.productId, 32);
      const size = field(body.size, 16);
      const color = field(body.color, 40);
      const name = field(body.name);
      const email = field(body.email);
      if (!name || !email || !productId || !size) {
        return json({ error: 'Name, email and size are required.' }, 400);
      }
      const address = readAddress(body.address);
      const problem = addressProblem(address);
      if (problem) return json({ error: problem }, 400);

      let quote: Quote;
      try {
        quote = await quoteFor(env, productId, size, color, address);
      } catch (error) {
        return quoteFailure(error);
      }

      const productName = field(body.product) || 'Order';
      const ref = reference();
      const at = new Date().toISOString();
      const record: OrderRecord = {
        ref,
        at,
        product: productName,
        productId,
        size,
        price: `R${quote.total}`,
        name,
        email,
        phone: field(body.phone, 40),
        address: addressText(address),
        note: field(body.note, 600),
        structured: address,
        color: color || null,
      };
      // Who drew it and their share, fixed now: lib/artist-share.ts.
      const terms = artistTerms(productId);
      await env.DB.batch([
        insertOrder(env.DB, record),
        env.DB.prepare(
          `update orders set item_amount = ?2, shipping_amount = ?3, total = ?4, currency = ?5,
                  shipping_method = ?6, shipping_name = ?7, artist = ?8, artist_share = ?9
            where ref = ?1`,
        ).bind(
          ref,
          quote.item,
          quote.delivery,
          quote.total,
          quote.currency,
          quote.method.id,
          quote.method.name,
          terms?.artist ?? null,
          terms?.share ?? null,
        ),
      ]);

      // Back to the product page on a cancel, if the form said which one.
      const page = field(body.page, 120);
      const cancelPath = /^\/store\/[a-z0-9-]+\/$/.test(page) ? page : '/store/';
      const [first, ...rest] = name.split(/\s+/);
      const itemName = `${productName} (${color ? `${size}, ${color}` : size})`.slice(0, 100);
      const itemDescription = `Order ${ref}, ${quote.method.name}`.slice(0, 255);

      // Its answer is trusted only as far as where the browser is sent, which
      // must be PayFast's own process page.
      let paid: PaymentResult;
      try {
        paid = await till.createPayment({
          project: 'store',
          ref,
          amountCents: Math.round(quote.total * 100),
          itemName,
          itemDescription,
          returnUrl: `${url.origin}/store/thank-you/?ref=${ref}`,
          cancelUrl: `${url.origin}${cancelPath}`,
          email,
          nameFirst: first,
          nameLast: rest.join(' '),
        });
      } catch {
        return json({ error: 'The payment page could not be opened. Try again shortly.' }, 502);
      }
      if (!paid.ok || paid.action !== PAYFAST_PROCESS || !Array.isArray(paid.fields)) {
        return json({ error: 'The payment page could not be opened. Try again shortly.' }, 502);
      }
      return json({ ref, quote, action: paid.action, fields: paid.fields }, 200);
    }

    // --- the backend's content API -----------------------------------------
    //
    // Under /work/api/ on purpose. The Access application covers the path
    // `work` as a PREFIX, so everything the backend ever adds under here is
    // protected by the one rule he has already configured — no going back to
    // the Zero Trust dashboard per endpoint, and no endpoint that is live
    // before its policy is.
    if (route === '/work/api/content') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);

      // The sketches live in D1, not the public repo (2026-11-11): the same
      // API, answered from the `sketches` table. See worker/sketches.ts.
      const sketch = await sketchesApi(request, url, env.DB);
      if (sketch) return sketch;

      const token = env.GITHUB_TOKEN;
      if (!token) return json({ configured: false, files: [] }, 200);

      try {
        if (request.method === 'GET') {
          const collection = collectionFor(url.searchParams.get('collection'));
          if (!collection) return json({ error: 'unknown collection' }, 400);

          const wanted = url.searchParams.get('path');

          if (wanted === null) {
            // ?texts=1: every file with its text, in one GitHub call rather
            // than a list and then one read per file (see readDir()). Text
            // collections only; a binary one has no text to give.
            if (url.searchParams.get('texts') === '1' && !collection.singleFile && !collection.binary) {
              return json({ configured: true, files: await readDir(token, collection.dir, collection.exts) }, 200);
            }

            // A single-file collection has nothing to list, so it reports
            // itself as its own only entry and the page needs no special case.
            const files = collection.singleFile
              ? [{ path: collection.singleFile, sha: '' }]
              : (
                  await Promise.all(
                    collection.exts.map((ext) =>
                      // A missing directory is an empty collection, not an
                      // error: notes/ does not exist until the first note.
                      listFiles(token, collection.dir, ext).catch(() => []),
                    ),
                  )
                )
                  .flat()
                  .sort((a, b) => a.path.localeCompare(b.path));
            // ?dates=1: each file's last commit date as `updated`, for a list
            // that wants newest first (the sketchpad). One more call, for all
            // of them; a date that cannot be read is simply absent.
            if (url.searchParams.get('dates') === '1' && !collection.singleFile) {
              const dates = await lastChanged(token, files.map((file) => file.path)).catch(() => ({}) as Record<string, string>);
              return json({ configured: true, files: files.map((file) => ({ ...file, updated: dates[file.path] ?? null })) }, 200);
            }
            return json({ configured: true, files }, 200);
          }

          const path = pathAllowed(collection, wanted);
          if (!path) return json({ error: 'not a path in this collection' }, 400);

          // A binary file reports whether it is there and which version it
          // is, and never its contents: pushing a WebP through fromBase64()
          // and a TextDecoder hands back a mangled string, and the uploader
          // has no use for the bytes it just sent anyway.
          if (collection.binary) {
            const sha = await statFile(token, path);
            return json({ configured: true, file: sha ? { path, sha } : null }, 200);
          }

          return json({ configured: true, file: await readFile(token, path) }, 200);
        }

        if (request.method === 'POST') {
          const body = (await request.json().catch(() => null)) as {
            collection?: string;
            path?: string;
            title?: string;
            text?: string;
            /** base64, for a binary collection. Never both this and text. */
            content?: string;
            sha?: string;
            draft?: boolean;
          } | null;
          if (!body) return json({ error: 'malformed body' }, 400);

          const collection = collectionFor(body.collection);
          if (!collection) return json({ error: 'unknown collection' }, 400);

          /* An upload, which is a different shape of save.
           *
           * Handled before anything text-related so the two paths cannot mix:
           * a base64 string handed to writeFile() would be encoded a second
           * time and commit something that looks like a successful upload and
           * is not an image.
           *
           * The Worker does not decode or parse the bytes. It checks the path
           * against the allow-list, checks the size, and trusts the browser
           * for the rest — a corrupt image is a broken picture on one page,
           * while decoding arbitrary uploads in the Worker is a much worse
           * class of problem.
           */
          if (collection.binary) {
            const content = typeof body.content === 'string' ? body.content.replace(/\s/g, '') : '';
            if (!content) return json({ error: 'nothing to upload' }, 400);
            if (!/^[A-Za-z0-9+/]+={0,2}$/.test(content)) {
              return json({ error: 'that is not base64' }, 400);
            }
            // 4 base64 characters carry 3 bytes. Capped because the whole file
            // crosses the Worker and then the GitHub API, and because an
            // 8MB mockup helps nobody on a product page.
            const bytes = Math.floor((content.length * 3) / 4);
            if (bytes > UPLOAD_LIMIT) {
              return json(
                { error: `too big — ${(bytes / 1e6).toFixed(1)}MB, limit is ${UPLOAD_LIMIT / 1e6}MB` },
                400,
              );
            }

            const target = pathAllowed(collection, body.path);
            if (!target) return json({ error: 'not a path in this collection' }, 400);

            const name = target.split('/').pop();
            const { commit } = await writeBytes(
              token,
              target,
              content,
              body.sha ? `Replace ${name}` : `Add ${name}`,
              body.sha,
            );
            return json({ saved: true, path: target, commit, bytes }, 200);
          }

          let text = typeof body.text === 'string' ? body.text : '';
          if (!text.trim()) return json({ error: 'nothing to save' }, 400);

          const path =
            pathAllowed(collection, body.path) ??
            (collection.singleFile
              ? null
              : pathAllowed(collection, newPath(collection, slugify(String(body.title ?? '')))));
          if (!path) return json({ error: 'need a usable title' }, 400);

          // The draft flag is applied here as well as in the editor, so that
          // publishing is a property of the save rather than of whether the
          // page remembered to rewrite the text first.
          if (typeof body.draft === 'boolean' && path.endsWith('.mdx')) {
            text = setDraft(text, body.draft);
          }

          // Malformed JSON would commit cleanly and then fail the build, which
          // leaves the old site up and no obvious cause. Cheaper to refuse.
          if (path.endsWith('.json')) {
            try {
              JSON.parse(text);
            } catch {
              return json({ error: 'that is not valid JSON' }, 400);
            }
          }


          const name = path.split('/').pop();
          const message = body.sha ? `Update ${name}` : `Add ${name}`;

          const { commit } = await writeFile(token, path, text, message, body.sha);
          return json({ saved: true, path, commit }, 200);
        }

        return json({ error: 'method not allowed' }, 405);
      } catch (error) {
        const message = String(error instanceof Error ? error.message : error);
        return json({ error: message }, message.startsWith('conflict') ? 409 : 502);
      }
    }

    // --- reordering a collection --------------------------------------------
    //
    // `weight` is what orders the projects grid, and it lives in each
    // project's own frontmatter. So putting six projects in a new order
    // changes six files, and six saves would be six commits, six pushes and
    // six two-minute deploys for one decision. One commit instead.
    //
    // The EXISTING weights are redistributed into the new order rather than
    // renumbered from scratch. Renumbering would rewrite every file the first
    // time anything moved and throw away the numbers he chose; this way,
    // swapping two neighbours swaps two numbers and writes two files.
    if (route === '/work/api/reorder') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);

      const token = env.GITHUB_TOKEN;
      if (!token) return json({ configured: false }, 200);

      const body = (await request.json().catch(() => null)) as {
        collection?: string;
        order?: unknown;
      } | null;
      if (!body) return json({ error: 'malformed body' }, 400);

      const collection = collectionFor(body.collection);
      if (!collection) return json({ error: 'unknown collection' }, 400);

      const order = Array.isArray(body.order) ? body.order : null;
      if (!order || order.length === 0) return json({ error: 'nothing to order' }, 400);
      // Every path through the same guard as any other write. An ordering is
      // still a list of files being rewritten.
      const paths = order.map((candidate) => pathAllowed(collection, candidate));
      if (paths.some((path) => path === null)) {
        return json({ error: 'not a path in this collection' }, 400);
      }

      try {
        const files = await Promise.all(
          (paths as string[]).map(async (path) => {
            const file = await readFile(token, path);
            const split = splitFile(file.text);
            return { path, file, split };
          }),
        );

        // A file with no frontmatter has no weight to set, and inventing one
        // would be writing a field into a file that does not use them.
        if (files.some((entry) => entry.split === null)) {
          return json({ error: 'one of those files has no frontmatter' }, 400);
        }

        const weights = files
          .map((entry) => Number(readScalar(entry.split!.frontmatter, 'weight')))
          .map((weight) => (Number.isFinite(weight) ? weight : 0))
          .sort((a, b) => b - a);

        const changed: { path: string; text: string }[] = [];
        files.forEach((entry, at) => {
          const want = String(weights[at]);
          if (readScalar(entry.split!.frontmatter, 'weight') === want) return;
          changed.push({
            path: entry.path,
            text: joinFile({
              ...entry.split!,
              frontmatter: setScalar(entry.split!.frontmatter, 'weight', want),
            }),
          });
        });

        if (changed.length === 0) return json({ reordered: true, written: 0, commit: '' }, 200);

        const { commit, written } = await writeFiles(
          token,
          changed,
          `Reorder ${collection.label.toLowerCase()}`,
        );
        return json({ reordered: true, written, commit }, 200);
      } catch (error) {
        const message = String(error instanceof Error ? error.message : error);
        return json({ error: message }, message.startsWith('conflict') ? 409 : 502);
      }
    }

    // --- syncing the store from Printful ------------------------------------
    //
    // The catalogue is baked at build time, and the build cannot refresh it:
    // scripts/printful.mjs needs PRINTFUL_TOKEN and the build has never had
    // it, so every deploy bailed with "keeping the committed data/store.json"
    // and the committed file went a month stale. This is the Sync button, and
    // it is why the shaping moved to lib/printful.ts — the same code the build
    // script runs, so the two cannot drift.
    //
    // It commits data/store.json and the push rebuilds the site, which is the
    // same route every other edit in this backend takes.
    if (route === '/work/api/store-sync') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);

      // When it was last checked, which the stale-catalogue warning goes by.
      // See migrations/0020_store_syncs.sql.
      if (request.method === 'GET') {
        const last = env.DB
          ? await env.DB.prepare('select synced_at from store_syncs order by id desc limit 1')
              .first<{ synced_at: string }>()
              .catch(() => null)
          : null;
        return json({ checkedAt: last?.synced_at ?? null }, 200);
      }
      if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);

      const token = env.GITHUB_TOKEN;
      const printful = env.PRINTFUL_TOKEN;
      // Reported rather than failed, so the button can explain itself: a
      // missing secret is a setup step, not a breakage.
      if (!token || !printful) {
        return json(
          {
            configured: false,
            needs: [!printful && 'PRINTFUL_TOKEN', !token && 'GITHUB_TOKEN'].filter(Boolean),
          },
          200,
        );
      }

      const log: string[] = [];
      try {
        const pf = { token: printful, storeId: env.PRINTFUL_STORE_ID ?? null, log: (line: string) => log.push(line) };

        /* In steps, since 17 Nov 2026 (migrations/0025_store_sync_parts.sql).
         *
         * The whole store is about 260 Printful requests now, too many for one
         * Worker request, so the button asks for it in pieces: `start` lists
         * the store, each `chunk` fetches SYNC_CHUNK products from `offset`,
         * and `finish` puts the parts together and goes on below exactly as a
         * one-shot sync does. A POST with no step is still the one-shot sync. */
        const asked = (await request.json().catch(() => null)) as
          | { step?: string; run?: string; offset?: number }
          | null;
        const step = asked?.step;
        let fresh: Catalogue;
        // A finished run's parts go once the commit has worked, so a failed
        // commit can be finished again without fetching the store again.
        let finishedRun: string | null = null;
        if (step === 'start' || step === 'chunk' || step === 'finish') {
          const db = env.DB;
          if (!db) return json({ configured: true, synced: false, error: 'D1 is not bound.' }, 503);
          const run = step === 'start' ? crypto.randomUUID() : String(asked?.run ?? '');
          const listingRow = step === 'start'
            ? null
            : await db.prepare('select body from store_sync_parts where run = ?1 and part = -1')
                .bind(run)
                .first<{ body: string }>();
          if (step !== 'start' && !listingRow) {
            return json({ configured: true, synced: false, error: 'That sync is not known. Start again.' }, 404);
          }

          if (step === 'start') {
            const listing = await listCatalogue(pf);
            const at = new Date().toISOString();
            const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
            await db.batch([
              db.prepare('delete from store_sync_parts where created_at < ?1').bind(dayAgo),
              db.prepare('insert into store_sync_parts (run, part, body, created_at) values (?1, -1, ?2, ?3)')
                .bind(run, JSON.stringify(listing), at),
            ]);
            return json({ configured: true, run, total: listing.products.length, chunk: SYNC_CHUNK, log }, 200);
          }

          const listing = JSON.parse(listingRow!.body) as CatalogueListing;
          if (step === 'chunk') {
            const offset = Number(asked?.offset);
            if (!Number.isInteger(offset) || offset < 0 || offset % SYNC_CHUNK !== 0 || offset >= listing.products.length) {
              return json({ configured: true, synced: false, error: 'No such part of the store.' }, 400);
            }
            const products = await shapeProducts(pf, listing.products.slice(offset, offset + SYNC_CHUNK));
            // Replace, so a part retried after a dropped answer is not doubled.
            await db.prepare('insert or replace into store_sync_parts (run, part, body, created_at) values (?1, ?2, ?3, ?4)')
              .bind(run, offset, JSON.stringify(products), new Date().toISOString())
              .run();
            const next = offset + SYNC_CHUNK;
            return json({ configured: true, run, next, done: next >= listing.products.length, log }, 200);
          }

          // finish: every part must be there, or the commit would drop products.
          const parts = await db.prepare('select part, body from store_sync_parts where run = ?1 and part >= 0 order by part')
            .bind(run)
            .all<{ part: number; body: string }>();
          const have = new Set((parts.results ?? []).map((r) => r.part));
          const missing: number[] = [];
          for (let offset = 0; offset < listing.products.length; offset += SYNC_CHUNK) {
            if (!have.has(offset)) missing.push(offset);
          }
          if (missing.length > 0) {
            return json({ configured: true, synced: false, error: `Parts missing from offset ${missing.join(', ')}.`, missing }, 409);
          }
          fresh = {
            fetchedAt: new Date().toISOString(),
            store: listing.store,
            products: (parts.results ?? []).flatMap((r) => JSON.parse(r.body) as Product[]),
          };
          finishedRun = run;
        } else {
          fresh = await fetchCatalogue(pf);
        }

        // What is committed now, both to merge onto and to compare against.
        const current = await readFile(token, 'data/store.json').catch(() => null);
        const existing = current ? (JSON.parse(current.text) as Record<string, unknown>) : null;
        const payload = mergeCatalogue(
          fresh,
          existing as { products?: Record<string, unknown>[] } | null,
        );

        /* Compared on the synced keys only, and with fetchedAt ignored.
         *
         * Otherwise every press commits — the timestamp always moves — and a
         * commit is a deploy, so a button that reported "synced" would cost
         * two minutes of build every time it was pressed out of curiosity.
         * Same reasoning as writeSnapshot() on the build side, and the same
         * key list, so the two agree about what a change is. */
        /* Takes either side: `payload` is a Catalogue, `existing` is whatever
           was parsed out of the committed file. Both are read with ?? and ?.,
           so the loosest shape that admits both is the honest one. */
        type Settleable = { store?: unknown; products?: Record<string, unknown>[] } | null;
        const settle = (snap: Settleable) =>
          JSON.stringify({
            store: snap?.store ?? null,
            products: (snap?.products ?? []).map((product) =>
              Object.fromEntries(SYNCED_KEYS.map((k) => [k, product[k] ?? null])),
            ),
          });

        const changed = settle(existing) !== settle(payload as unknown as Settleable);
        let commit = '';
        if (changed) {
          const written = await writeFile(
            token,
            'data/store.json',
            JSON.stringify(payload, null, 2) + '\n',
            `Sync the store: ${payload.products.length} products`,
            current?.sha,
          );
          commit = written.commit;
        }

        // Checked, whether or not anything changed. Not fatal: a sync that
        // worked should not report failure because the note of it did not.
        const checkedAt = new Date().toISOString();
        await env.DB?.prepare('insert into store_syncs (synced_at, changed, products) values (?1, ?2, ?3)')
          .bind(checkedAt, changed ? 1 : 0, payload.products.length)
          .run()
          .catch(() => undefined);
        if (finishedRun) {
          await env.DB?.prepare('delete from store_sync_parts where run = ?1').bind(finishedRun).run().catch(() => undefined);
        }

        return json(
          {
            configured: true,
            synced: true,
            changed,
            commit,
            products: payload.products.length,
            fetchedAt: payload.fetchedAt,
            checkedAt,
            log,
          },
          200,
        );
      } catch (error) {
        const message = String(error instanceof Error ? error.message : error);
        return json(
          { configured: true, synced: false, error: message, log },
          message.startsWith('conflict') ? 409 : 502,
        );
      }
    }

    // --- is what he is looking at live -------------------------------------
    //
    // Answers "did the last rebuild land" without a Cloudflare credential.
    // --- the rig's feeds (command#27) ------------------------------------
    //
    // The rig POSTs here with its own service token, verified against its
    // own Access app (WORK_INGEST_AUD), never the human one: so this route
    // does not use privateAllowed(). See worker/feeds.ts for the contract.
    if (route === '/work/api/ingest') {
      return handleIngest(request, env, () => env.ASSETS.fetch(new Request(new URL('/__not-found__', url), request)));
    }

    // The Morning Briefing for work.'s front page (command#28). Read only.
    if (route === '/work/api/briefing') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (request.method !== 'GET') return json({ error: 'GET only' }, 405);
      if (!env.DB) return json({ error: 'No database' }, 503);
      try {
        return json(await readBriefing(env.DB));
      } catch {
        return json({ error: 'The briefing could not be read' }, 500);
      }
    }

    // The game pages (command#40): the list, or one game with ?g=<key>. Read only.
    if (route === '/work/api/games') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (request.method !== 'GET') return json({ error: 'GET only' }, 405);
      if (!env.DB) return json({ error: 'No database' }, 503);
      const key = url.searchParams.get('g');
      try {
        if (key === null) return json({ games: await readGames(env.DB) });
        const game = await readGame(env.DB, key);
        return game ? json(game) : json({ error: 'No page for that game' }, 404);
      } catch {
        return json({ error: 'The game pages could not be read' }, 500);
      }
    }

    // A game page's picture, from the private bucket: ?k=<hash>.s.webp or .l.webp.
    if (route === '/work/api/game-media') {
      if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'GET only' }, 405);
      return serveGameMedia(url.searchParams.get('k') ?? '', env.GAME_MEDIA, () => privateAllowed(request, url, env));
    }

    // The Workshop on Games (command#48): a game's checklists and their ticks.
    //   GET ?g=<game>               its lists, with how far each has got
    //   GET ?g=                     how many lists each game has
    //   GET ?id=<list>              a list's sections, with their counts
    //   GET ?id=<list>&s=<section>  one section whole, with what is ticked in it
    //   POST { id, item, checked }  tick or untick one item (work.'s own origin only)
    if (route === '/work/api/checklists') {
      if (request.method === 'POST') {
        if (!(await writeAllowed(request, url, env))) return env.ASSETS.fetch(request);
      } else if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (!env.DB) return json({ error: 'No database' }, 503);
      try {
        if (request.method === 'POST') {
          const body = (await request.json().catch(() => null)) as { id?: unknown; item?: unknown; checked?: unknown } | null;
          if (!body || typeof body.id !== 'string' || typeof body.item !== 'string' || typeof body.checked !== 'boolean') {
            return json({ error: 'Send { id, item, checked }' }, 400);
          }
          const ok = await setTick(env.DB, body.id, body.item, body.checked, new Date().toISOString());
          return ok ? json({ ok: true }) : json({ error: 'No such list or item' }, 404);
        }
        if (request.method !== 'GET') return json({ error: 'GET or POST only' }, 405);
        const id = url.searchParams.get('id');
        const game = url.searchParams.get('g');
        if (id !== null) {
          const section = url.searchParams.get('s');
          const got = section !== null ? await readSection(env.DB, id, section) : await readChecklist(env.DB, id);
          return got ? json(got) : json({ error: 'No such list' }, 404);
        }
        if (game) return json({ lists: await readChecklists(env.DB, game) });
        return json({ counts: await checklistCounts(env.DB) });
      } catch {
        return json({ error: 'The checklists could not be read' }, 500);
      }
    }

    // A game's design documents (command#47/#48), as the rig sent them.
    //   GET ?g=<game>            its shelves and documents' titles
    //   GET ?g=<game>&d=<slug>   one document whole
    if (route === '/work/api/game-docs') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (request.method !== 'GET') return json({ error: 'GET only' }, 405);
      if (!env.DB) return json({ error: 'No database' }, 503);
      const game = url.searchParams.get('g') ?? '';
      const slug = url.searchParams.get('d');
      try {
        const got = slug !== null ? await readDoc(env.DB, game, slug) : await readDocSet(env.DB, game);
        return got ? json(got) : json({ error: slug !== null ? 'No such document' : 'No documents for that game' }, 404);
      } catch {
        return json({ error: 'The documents could not be read' }, 500);
      }
    }

    // The files once shared on the Workshop: the list, or one file with ?f=<id>.
    if (route === '/work/api/game-files') {
      if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'GET only' }, 405);
      const id = url.searchParams.get('f');
      if (id !== null) return serveFile(env.DB, id, env.GAME_MEDIA, () => privateAllowed(request, url, env));
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (!env.DB) return json({ error: 'No database' }, 503);
      try {
        return json({ files: await readFiles(env.DB) });
      } catch {
        return json({ error: 'The files could not be read' }, 500);
      }
    }

    // The Commands page (command#32): every agent, program and tool, and what each does. Read only.
    if (route === '/work/api/commands') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (request.method !== 'GET') return json({ error: 'GET only' }, 405);
      if (!env.DB) return json({ error: 'No database' }, 503);
      try {
        return json(await readAgents(env.DB));
      } catch {
        return json({ error: 'The commands could not be read' }, 500);
      }
    }

    // What the rig last reported, for the dashboard. Read only.
    if (route === '/work/api/feeds') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (request.method !== 'GET') return json({ error: 'GET only' }, 405);
      if (!env.DB) return json({ error: 'No database' }, 503);
      try {
        return json(await readRig(env.DB));
      } catch {
        return json({ error: 'The feeds could not be read' }, 500);
      }
    }

    // --- the work dashboard (command#26) --------------------------------
    //
    // His open work, as the ten-minute poll last read it from GitHub (see
    // worker/work-board.ts). Read only: nothing here writes to GitHub.
    // A decision answered from the dashboard (command#30). Writes a comment
    // and a label to GitHub, nothing else; see worker/answer.ts.
    if (route === '/work/api/answer') {
      if (!(await writeAllowed(request, url, env))) return env.ASSETS.fetch(request);
      try {
        return await handleAnswer(request, env);
      } catch {
        return json({ error: 'The answer could not be sent' }, 500);
      }
    }

    // What is due in the CRM and Ohana, read now and never stored, and the
    // morning reminder's last run. See worker/due.ts.
    if (route === '/work/api/due') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (request.method !== 'GET') return json({ error: 'GET only' }, 405);
      const due = await readDue(env);
      return json({ today: sastDay(new Date()), ...due, reminder: env.DB ? await lastReminder(env.DB) : null });
    }

    if (route === '/work/api/board') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (request.method !== 'GET') return json({ error: 'GET only' }, 405);
      if (!env.DB) return json({ error: 'No database' }, 503);
      try {
        return json(await readBoard(env.DB));
      } catch {
        return json({ error: 'The board could not be read' }, 500);
      }
    }

    // Every build stamps its commit into /version.json, so comparing that
    // against the newest commit on main says whether the deployed site is
    // current — and catches a FAILED build as well as one still running,
    // which asking Cloudflare for the last build's status would not.
    if (route === '/work/api/version') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);

      const token = env.GITHUB_TOKEN;

      // The deployed stamp comes from the asset binding rather than over the
      // network: this Worker IS the deployment, so its own assets are the
      // truth about what is live, and a fetch to the public URL could be
      // answered by a cache.
      let live: string | null = null;
      try {
        const stamp = await env.ASSETS.fetch(
          new Request(`https://${APEX}/version.json`),
        );
        if (stamp.ok) {
          const parsed = (await stamp.json()) as { commit?: string };
          live = typeof parsed.commit === 'string' ? parsed.commit : null;
        }
      } catch {
        live = null;
      }

      let head: string | null = null;
      if (token) {
        head = await headCommit(token).catch(() => null);
      }

      return json(
        {
          live,
          head,
          // Unknown is its own answer: an older build with no stamp in it
          // must not read as out of date.
          current: live !== null && head !== null ? live === head : null,
        },
        200,
      );
    }

    // --- habits ------------------------------------------------------------
    //
    // Under /work/api/ with the rest of the backend, so the one Access policy
    // covers it.
    if (route === '/work/api/habits') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);

      const db = env.DB;
      if (!db) return json({ configured: false, habits: [], ticks: {} }, 200);

      const today = localDay();

      try {
        if (request.method === 'GET') {
          // One calendar month, because that is what the page draws: a year of
          // ticks is not worth sending to render thirty-one columns. An
          // unparseable month falls back to the current one rather than
          // erroring — the page is readable either way.
          const asked = url.searchParams.get('month');
          const month = isMonth(asked) ? asked : today.slice(0, 7);
          const days = monthDays(month);

          const habits = await db
            .prepare(
              `select id, name, cadence, target, icon from habits
               where archived = 0 order by position, id`,
            )
            .all();

          const ticks = await db
            .prepare(
              `select habit_id, day from habit_ticks
               where day >= ?1 and day <= ?2 order by day`,
            )
            .bind(days[0], days[days.length - 1])
            .all<{ habit_id: number; day: string }>();

          const byHabit: Record<string, string[]> = {};
          for (const row of ticks.results) {
            (byHabit[String(row.habit_id)] ??= []).push(row.day);
          }

          // Streaks, computed here because they are the page's one measure
          // and a month of ticks cannot tell you one: a run begun in
          // September is still a run on 1 October. The whole history is
          // small — one row per habit per day — and it is read in full
          // rather than guessing at a window long enough to be safe.
          const all = await db
            .prepare('select habit_id, day from habit_ticks order by day')
            .all<{ habit_id: number; day: string }>();

          const everyDay: Record<string, string[]> = {};
          for (const row of all.results) {
            (everyDay[String(row.habit_id)] ??= []).push(row.day);
          }

          // A daily habit counts days, a weekly one counts WEEKS that met the
          // target — his ruling, 14 Oct 2026. The two are not comparable, so
          // the unit travels with the number and the page labels it.
          const streaks: Record<string, number> = {};
          for (const habit of habits.results as {
            id: number;
            cadence: string;
            target: number | null;
          }[]) {
            const mine = everyDay[String(habit.id)] ?? [];
            streaks[String(habit.id)] =
              habit.cadence === 'weekly'
                ? weekStreak(mine, habit.target ?? 1, today)
                : dayStreak(mine, today);
          }

          // Which years the page offers. From the earliest thing that exists —
          // a tick, or a habit that was created before its first tick — through
          // the current year, so the list grows on its own and never shows a
          // year with nothing in it.
          const earliest = await db
            .prepare(
              `select min(d) as first from (
                 select min(day) as d from habit_ticks
                 union all
                 select min(substr(created_at, 1, 10)) as d from habits
               ) where d is not null`,
            )
            .first<{ first: string | null }>();

          const firstYear = Number((earliest?.first ?? today).slice(0, 4));
          const thisYear = Number(today.slice(0, 4));
          const years: number[] = [];
          for (let year = firstYear; year <= thisYear; year += 1) years.push(year);

          return json(
            {
              configured: true,
              habits: habits.results,
              ticks: byHabit,
              // The whole record, for the week/month/year grids. Already read
              // above for the streaks, so this costs nothing extra — and
              // paging it per view would mean three more round trips to
              // Western Europe to draw something the page already holds.
              history: everyDay,
              streaks,
              month,
              days,
              today,
              years: years.length > 0 ? years : [thisYear],
            },
            200,
          );
        }

        if (request.method === 'POST') {
          const body = (await request.json().catch(() => null)) as {
            action?: string;
            id?: number;
            day?: string;
            name?: string;
            cadence?: string;
            target?: number;
            icon?: string;
          } | null;
          if (!body) return json({ error: 'malformed body' }, 400);

          if (body.action === 'toggle') {
            const id = Number(body.id);
            if (!Number.isInteger(id)) return json({ error: 'which habit' }, 400);

            const day = body.day === undefined ? today : body.day;
            if (!isDay(day)) return json({ error: 'not a date' }, 400);
            // Refused rather than clamped. Ticking tomorrow is always a
            // mistake — usually a timezone one — and silently moving it to
            // today would hide that.
            if (day > today) return json({ error: 'that day has not happened' }, 400);

            // The primary key makes this idempotent, so a toggle is a delete
            // if it was there and an insert if it was not.
            const existing = await db
              .prepare(`select 1 as hit from habit_ticks where habit_id = ?1 and day = ?2`)
              .bind(id, day)
              .first();

            if (existing) {
              await db
                .prepare(`delete from habit_ticks where habit_id = ?1 and day = ?2`)
                .bind(id, day)
                .run();
              return json({ ticked: false, id, day }, 200);
            }

            await db
              .prepare(`insert into habit_ticks (habit_id, day) values (?1, ?2)`)
              .bind(id, day)
              .run();
            return json({ ticked: true, id, day }, 200);
          }

          if (body.action === 'add') {
            const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
            if (!name) return json({ error: 'needs a name' }, 400);

            const cadence = body.cadence === 'weekly' ? 'weekly' : 'daily';
            // A target belongs to a weekly habit and nothing else, so a daily
            // one is stored with null rather than with 7 — see the migration.
            const target =
              cadence === 'weekly'
                ? Math.min(Math.max(Number(body.target) || 1, 1), 7)
                : null;

            await db
              .prepare(
                `insert into habits (name, cadence, target, icon, position, created_at)
                 values (?1, ?2, ?3, ?4, (select coalesce(max(position), 0) + 1 from habits), ?5)`,
              )
              // Checked against the set rather than stored as given: an
              // unknown name would render as a blank cell with nothing saying
              // why.
              .bind(name, cadence, target, validIconName(body.icon), new Date().toISOString())
              .run();
            return json({ added: true }, 200);
          }

          if (body.action === 'icon') {
            const id = Number(body.id);
            if (!Number.isInteger(id)) return json({ error: 'which habit' }, 400);
            await db
              .prepare(`update habits set icon = ?2 where id = ?1`)
              .bind(id, validIconName(body.icon))
              .run();
            return json({ updated: true, id }, 200);
          }

          if (body.action === 'archive') {
            const id = Number(body.id);
            if (!Number.isInteger(id)) return json({ error: 'which habit' }, 400);
            // Archived, never deleted: the ticks are history and a cascade
            // would take years of them with it.
            await db.prepare(`update habits set archived = 1 where id = ?1`).bind(id).run();
            return json({ archived: true, id }, 200);
          }

          return json({ error: 'unknown action' }, 400);
        }

        return json({ error: 'method not allowed' }, 405);
      } catch (error) {
        return json({ error: String(error instanceof Error ? error.message : error) }, 502);
      }
    }

    // --- the Calibre index -------------------------------------------------
    //
    // Under /work/api/ with the rest of the backend, so the one Access policy
    // covers it. That is the whole point of it being here: the index used to
    // be public/work/library.json, which Access gated when served and the
    // public GitHub repository published anyway. See migration 0014.
    if (route === '/work/api/library') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (request.method !== 'GET') return json({ error: 'GET only' }, 405);

      const db = env.DB;
      if (!db) return json({ configured: false, books: [] }, 200);

      try {
        // The whole index in one response, the way the page has always had
        // it: the add card filters as he types, and 3,600 rows is a search
        // that should not go to Western Europe on every keystroke. Ordered
        // here rather than in the client for the same reason.
        const books = await db
          .prepare(
            `select calibre_id as id, title, authors, series, series_index as seriesIndex,
                    genre, language, has_cover as cover, indexed_at
             from library_books
             order by authors, series_index, title`,
          )
          .all();

        const rows = books.results ?? [];
        return json(
          {
            configured: true,
            // One value for the whole rebuild — library.mjs writes the same
            // timestamp to every row — so the first row's is the index's.
            generated: (rows[0] as { indexed_at?: string } | undefined)?.indexed_at ?? null,
            books: rows.map(({ indexed_at: _indexed, ...book }) => book),
          },
          200,
        );
      } catch (error) {
        return json({ error: String(error instanceof Error ? error.message : error) }, 500);
      }
    }

    // --- a book's cover ----------------------------------------------------
    //
    // Only the shelved books have one; everything else falls through to the
    // page's own placeholder. Same Access gate, for a stronger reason than
    // the index: a cover says what he is reading now.
    if (route === '/work/api/book-cover') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (request.method !== 'GET') return json({ error: 'GET only' }, 405);

      const db = env.DB;
      if (!db) return new Response(null, { status: 404 });

      const id = Number(url.searchParams.get('id'));
      if (!Number.isInteger(id) || id <= 0) return new Response(null, { status: 400 });

      try {
        const row = await db
          .prepare('select webp, made_at from library_covers where calibre_id = ?')
          .bind(id)
          .first<{ webp: ArrayBuffer; made_at: string }>();
        if (!row) return new Response(null, { status: 404 });

        return new Response(row.webp, {
          headers: {
            'content-type': 'image/webp',
            // Private: it is behind Access, and a shared cache must not hold
            // it. Immutable for a day because the bytes only change when
            // `npm run book-covers --force` is run by hand.
            'cache-control': 'private, max-age=86400',
            etag: `"${id}-${row.made_at}"`,
          },
        });
      } catch {
        return new Response(null, { status: 404 });
      }
    }

    // --- /work/store moved ----------------------------------------------------
    //
    // Products became Shop on 2026-10-19, and its orders tab with it. A
    // bookmark to the old page should land on the new one, not the 404.
    if (route === '/work/store') {
      return Response.redirect(new URL('/work/shop/', url).toString(), 301);
    }

    // --- orders --------------------------------------------------------------
    //
    // The shop's admin. It replaced `/api/orders?key=<secret>`, which was the
    // whole interface until 2026-10-19 and needed its secret only because it
    // was public. Here the one Access policy covers it like everything else.
    if (route === '/work/api/orders') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);

      const db = env.DB;
      if (!db) return json({ configured: false, orders: [] }, 200);

      try {
        if (request.method === 'GET') {
          // Small enough to sweep on every read: a handful of KV keys, and
          // usually none. A failed sweep must not hide the orders already in
          // D1, so it is reported rather than thrown.
          let swept = 0;
          let sweepFailed = false;
          if (env.ORDERS) {
            try {
              swept = await sweepOrders(env.ORDERS, db);
            } catch {
              sweepFailed = true;
            }
          }
          // The cron does this daily; doing it here too means the page never
          // shows details that are due to be gone, whatever the cron did.
          // After the sweep, so a stale KV order is redacted on arrival.
          await redactOrders(db);

          // All of them. One product and a fixed-sum link make this tens of
          // rows, not thousands, so search and filtering happen on the page.
          // Printful's status and tracking, for every order sent and not yet
          // settled — his ruling: read back on load rather than by webhook.
          // Tens of orders at most, so one request each is fine. A Printful
          // that does not answer must not hide the orders.
          let refreshFailed = false;
          if (env.PRINTFUL_TOKEN) {
            const auth = { token: env.PRINTFUL_TOKEN, storeId: env.PRINTFUL_STORE_ID ?? null };
            const open = await db
              .prepare(
                `select ref, printful_id, printful_status, item_cost from orders
                  where printful_id is not null and status != 'dismissed'`,
              )
              .all<{ ref: string; printful_id: number; printful_status: string | null; item_cost: number | null }>();
            for (const row of open.results.filter((r) => !isSettled(r.printful_status))) {
              try {
                const state = await readPrintfulOrder(auth, row.printful_id);
                const now = new Date().toISOString();
                // Shipped with tracking is Fulfilled. Paid is implied — it
                // could not have been sent otherwise.
                const shipped = state.status === 'fulfilled' || state.trackingNumber !== null;
                await db
                  .prepare(
                    `update orders set printful_status = ?2, carrier = ?3, tracking_number = ?4,
                            tracking_url = ?5, item_cost = coalesce(item_cost, ?7)
                            ${shipped ? `, status = 'fulfilled', fulfilled_at = coalesce(fulfilled_at, ?6),
                              paid_at = coalesce(paid_at, ?6)` : ''}
                      where ref = ?1`,
                  )
                  .bind(row.ref, state.status, state.carrier, state.trackingNumber, state.trackingUrl, now, state.itemCost)
                  .run();
              } catch {
                refreshFailed = true;
              }
            }
          }

          // Anything the till has not yet said yes to, costs or refunds.
          await resendSales(env);

          const orders = await db
            .prepare(`select ${ORDER_COLUMNS} from orders order by created_at desc, id desc`)
            .all();

          return json(
            {
              configured: true,
              orders: orders.results,
              swept,
              sweepFailed,
              refreshFailed,
              printful: Boolean(env.PRINTFUL_TOKEN),
            },
            200,
          );
        }

        if (request.method === 'POST') {
          const body = (await request.json().catch(() => null)) as {
            action?: string;
            ref?: string;
            status?: string;
            recipient?: Partial<Record<keyof Recipient, unknown>>;
          } | null;
          if (!body) return json({ error: 'malformed body' }, 400);

          const one = (ref: string) =>
            db.prepare(`select ${ORDER_COLUMNS} from orders where ref = ?1`).bind(ref).first<{
              ref: string;
              status: string;
              product_id: string;
              size: string;
              color: string | null;
              email: string;
              phone: string;
              printful_id: number | null;
              redacted_at: string | null;
              shipping_method: string | null;
              refunded_on: string | null;
            }>();

          if (body.action === 'send') {
            const ref = typeof body.ref === 'string' ? body.ref : '';
            const order = ref ? await one(ref) : null;
            if (!order) return json({ error: 'no such order' }, 404);
            if (!env.PRINTFUL_TOKEN) return json({ error: 'PRINTFUL_TOKEN is not set.' }, 503);
            // Each refusal is the server's, not only the page's: a stale page
            // or a double click must not create a second Printful order.
            if (order.printful_id !== null) return json({ error: 'Already sent to Printful.' }, 409);
            if (order.status !== 'paid') return json({ error: 'Only a Paid order can be sent.' }, 409);
            if (order.refunded_on) return json({ error: 'It was refunded, so it is not sent.' }, 409);
            if (order.redacted_at) return json({ error: 'The address has been removed.' }, 409);

            const given = body.recipient ?? {};
            const recipient: Recipient = {
              name: field(given.name),
              address1: field(given.address1),
              address2: field(given.address2) || undefined,
              city: field(given.city),
              state_code: field(given.state_code, 8) || undefined,
              country_code: field(given.country_code, 2).toUpperCase(),
              zip: field(given.zip, 16),
              email: order.email || undefined,
              phone: order.phone || undefined,
            };
            if (!recipient.name || !recipient.address1 || !recipient.city || !recipient.zip ||
                !/^[A-Z]{2}$/.test(recipient.country_code)) {
              return json({ error: 'Name, street, city, postcode and a two-letter country are required.' }, 400);
            }

            try {
              const auth = { token: env.PRINTFUL_TOKEN, storeId: env.PRINTFUL_STORE_ID ?? null };
              const variant = await findSyncVariant(auth, order.product_id, order.size, order.color);
              const state = await createDraftOrder(auth, {
                ref: order.ref,
                recipient,
                syncVariantId: variant.id,
                shipping: order.shipping_method,
              });
              await db
                .prepare(
                  `update orders set printful_id = ?2, printful_status = ?3, sent_at = ?4,
                          item_cost = coalesce(item_cost, ?5)
                    where ref = ?1 and printful_id is null`,
                )
                .bind(order.ref, state.id, state.status, new Date().toISOString(), state.itemCost)
                .run();
              await reportSaleCosts(env, order.ref);
            } catch (error) {
              const message = error instanceof Error ? error.message : 'Printful refused it.';
              return json({ error: message }, error instanceof PrintfulError ? 502 : 500);
            }
            return json({ order: await one(ref) }, 200);
          }

          // A full refund, marked by him (the store hears of refunds from no
          // one else): the first day stands, and the till is told for Ohana.
          if (body.action === 'refund') {
            const ref = typeof body.ref === 'string' ? body.ref : '';
            const order = ref ? await one(ref) : null;
            if (!order) return json({ error: 'no such order' }, 404);
            if (order.status !== 'paid' && order.status !== 'fulfilled') {
              return json({ error: 'Only a paid order can be refunded.' }, 409);
            }
            await db
              .prepare('update orders set refunded_on = coalesce(refunded_on, ?2) where ref = ?1')
              .bind(ref, sastDay(new Date()))
              .run();
            await reportRefund(env, ref);
            return json({ order: await one(ref) }, 200);
          }

          if (body.action === 'status') {
            const ref = typeof body.ref === 'string' ? body.ref : '';
            const status = body.status as OrderStatus;
            if (!ref || !ORDER_STATUSES.includes(status)) {
              return json({ error: 'a reference and a known status are required' }, 400);
            }
            // Once it is in Printful, taking it back to Received or Dismissed
            // here would leave a live Printful order this page no longer
            // admits to. Cancel it in Printful first.
            const existing = await one(ref);
            if (existing?.printful_id !== null && existing?.printful_id !== undefined &&
                (status === 'received' || status === 'dismissed')) {
              return json({ error: 'It is in Printful. Cancel it there first.' }, 409);
            }

            // Each mark keeps the time it was first made; stepping back
            // clears the marks after it, so Paid → Received is a real undo.
            // Fulfilled implies Paid — nothing ships unpaid.
            const now = new Date().toISOString();
            const sets: Record<OrderStatus, string> = {
              received: 'paid_at = null, fulfilled_at = null, dismissed_at = null',
              paid: 'paid_at = coalesce(paid_at, ?2), fulfilled_at = null, dismissed_at = null',
              fulfilled:
                'paid_at = coalesce(paid_at, ?2), fulfilled_at = coalesce(fulfilled_at, ?2), dismissed_at = null',
              dismissed: 'paid_at = null, fulfilled_at = null, dismissed_at = coalesce(dismissed_at, ?2)',
            };
            await db
              .prepare(`update orders set status = ?3, ${sets[status]} where ref = ?1`)
              .bind(ref, now, status)
              .run();

            const order = await one(ref);
            if (!order) return json({ error: 'no such order' }, 404);
            return json({ order }, 200);
          }

          return json({ error: 'unknown action' }, 400);
        }

        return json({ error: 'GET or POST only' }, 405);
      } catch {
        return json({ error: 'the orders table could not be read' }, 500);
      }
    }

    // --- reading -----------------------------------------------------------
    if (route === '/work/api/reading') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);

      const db = env.DB;
      if (!db) return json({ configured: false, books: [] }, 200);

      const STATUSES = ['want', 'reading', 'read', 'abandoned'];

      try {
        if (request.method === 'GET') {
          const books = await db
            .prepare(
              `select id, title, author, status, pages, page,
                      started_on, finished_on, rating, notes, post_path,
                      calibre_id, series, series_index, genre, language, translator,
                      details_done
               from books order by status, id desc`,
            )
            .all();

          // Quotes and sketch notes in one round trip each rather than one
          // per book opened: there are tens of these, not thousands, and the
          // page opens a book by animating a cover already on screen — going
          // to Western Europe at that moment would stall the animation.
          const quotes = await db
            .prepare(
              'select id, book_id, text, page, created_at from book_quotes order by id',
            )
            .all<{ id: number; book_id: number; text: string; page: number | null; created_at: string }>();

          const notes = await db
            .prepare('select path, book_id, title, created_at from book_notes order by created_at')
            .all<{ path: string; book_id: number; title: string; created_at: string }>();

          const byBook = <T extends { book_id: number }>(rows: T[]): Record<string, T[]> => {
            const out: Record<string, T[]> = {};
            for (const row of rows) (out[String(row.book_id)] ??= []).push(row);
            return out;
          };

          return json(
            {
              configured: true,
              books: books.results,
              quotes: byBook(quotes.results),
              notes: byBook(notes.results),
              today: localDay(),
            },
            200,
          );
        }

        if (request.method === 'POST') {
          const body = (await request.json().catch(() => null)) as {
            action?: string;
            id?: number;
            title?: string;
            author?: string;
            status?: string;
            pages?: number | null;
            page?: number | null;
            rating?: number | null;
            notes?: string;
            calibreId?: number | null;
            series?: string | null;
            seriesIndex?: number | null;
            genre?: string | null;
            language?: string | null;
            translator?: string | null;
            detailsDone?: boolean;
            text?: string;
            path?: string;
            quoteId?: number;
          } | null;
          if (!body) return json({ error: 'malformed body' }, 400);

          if (body.action === 'add') {
            const title = typeof body.title === 'string' ? body.title.trim().slice(0, 300) : '';
            if (!title) return json({ error: 'needs a title' }, 400);
            const author =
              typeof body.author === 'string' && body.author.trim()
                ? body.author.trim().slice(0, 200)
                : null;
            const status = STATUSES.includes(String(body.status)) ? String(body.status) : 'want';

            // Everything below is null for a book typed in by hand, which is
            // the normal case: the library has 3,623 books and he has read
            // plenty that are not in it.
            const text = (value: unknown, max: number): string | null =>
              typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;
            const calibreId = Number.isInteger(Number(body.calibreId))
              ? Number(body.calibreId)
              : null;
            const seriesIndex = Number.isFinite(Number(body.seriesIndex))
              ? Number(body.seriesIndex)
              : null;

            const inserted = (await db
              .prepare(
                `insert into books (title, author, status, started_on, created_at,
                                    calibre_id, series, series_index, genre, language, translator)
                 values (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`,
              )
              // Added straight to 'reading' means it was started today, which
              // is the only sensible reading of that.
              .bind(
                title, author, status,
                status === 'reading' ? localDay() : null,
                new Date().toISOString(),
                calibreId,
                text(body.series, 200),
                // Only meaningful with a series, and Calibre stores 1.0 for
                // everything that has none.
                text(body.series, 200) ? seriesIndex : null,
                text(body.genre, 300),
                text(body.language, 40),
                text(body.translator, 200),
              )
              .run()) as { meta?: { last_row_id?: number } };
            return json({ added: true, id: inserted.meta?.last_row_id ?? null }, 200);
          }

          if (body.action === 'update') {
            const id = Number(body.id);
            if (!Number.isInteger(id)) return json({ error: 'which book' }, 400);

            const current = await db
              .prepare(`select status, started_on, finished_on from books where id = ?1`)
              .bind(id)
              .first<{ status: string; started_on: string | null; finished_on: string | null }>();
            if (!current) return json({ error: 'no such book' }, 404);

            const status = STATUSES.includes(String(body.status))
              ? String(body.status)
              : current.status;

            // Dates are stamped on the first transition into a state and never
            // cleared automatically. Moving a book back to 'reading' to add a
            // few pages must not erase the day it was finished — that is a
            // fact, and an undo is not worth losing it over.
            const started =
              current.started_on ??
              (status === 'reading' || status === 'read' ? localDay() : null);
            const finished =
              current.finished_on ?? (status === 'read' ? localDay() : null);

            const clamp = (value: unknown, max: number): number | null => {
              const n = Number(value);
              return Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), max) : null;
            };

            const rating =
              body.rating === null
                ? null
                : body.rating === undefined
                  ? undefined
                  : Math.min(Math.max(Math.floor(Number(body.rating)) || 1, 1), 5);

            // coalesce, so a field the page did not send is left alone and
            // an empty string clears one deliberately. The two are different
            // and a form that cannot tell them apart cannot clear a typo.
            const field = (value: unknown, max: number): string | null =>
              typeof value === 'string' ? value.trim().slice(0, max) : null;

            await db
              .prepare(
                `update books set
                   status = ?2,
                   pages = coalesce(?3, pages),
                   page = coalesce(?4, page),
                   started_on = ?5,
                   finished_on = ?6,
                   rating = case when ?7 = 1 then ?8 else rating end,
                   notes = coalesce(?9, notes),
                   series = coalesce(?10, series),
                   series_index = coalesce(?11, series_index),
                   genre = coalesce(?12, genre),
                   language = coalesce(?13, language),
                   translator = coalesce(?14, translator),
                   author = coalesce(?15, author),
                   -- One way only. Settling the four facts hides the inputs;
                   -- it is not a toggle, and nothing on the page unsets it.
                   details_done = case when ?16 = 1 then 1 else details_done end
                 where id = ?1`,
              )
              .bind(
                id,
                status,
                clamp(body.pages, 100000),
                clamp(body.page, 100000),
                started,
                finished,
                rating === undefined ? 0 : 1,
                rating ?? null,
                typeof body.notes === 'string' ? body.notes.slice(0, 4000) : null,
                field(body.series, 200),
                Number.isFinite(Number(body.seriesIndex)) ? Number(body.seriesIndex) : null,
                field(body.genre, 300),
                field(body.language, 40),
                field(body.translator, 200),
                field(body.author, 200),
                body.detailsDone ? 1 : 0,
              )
              .run();
            return json({ updated: true, id, status }, 200);
          }

          /* Quotes. Their own rows, so they can be listed and counted —
             see migration 0012 for why they are not lines in `notes`. */
          if (body.action === 'quote-add') {
            const id = Number(body.id);
            const text = typeof body.text === 'string' ? body.text.trim().slice(0, 4000) : '';
            if (!Number.isInteger(id)) return json({ error: 'which book' }, 400);
            if (!text) return json({ error: 'nothing to keep' }, 400);
            const page = Number.isInteger(Number(body.page)) && Number(body.page) > 0
              ? Number(body.page)
              : null;
            await db
              .prepare(
                `insert into book_quotes (book_id, text, page, created_at)
                 values (?1, ?2, ?3, ?4)`,
              )
              .bind(id, text, page, new Date().toISOString())
              .run();
            return json({ added: true }, 200);
          }

          if (body.action === 'quote-remove') {
            const quoteId = Number(body.quoteId);
            if (!Number.isInteger(quoteId)) return json({ error: 'which quote' }, 400);
            await db.prepare('delete from book_quotes where id = ?1').bind(quoteId).run();
            return json({ removed: true }, 200);
          }

          /* A sketchpad page kept against a book.
             The drawing itself is a sketch in the `notes` collection, saved
             through /work/api/content like every other (D1 since 2026-11-11,
             worker/sketches.ts) — this only records which book it belongs to. */
          if (body.action === 'note-add') {
            const id = Number(body.id);
            const path = typeof body.path === 'string' ? body.path.trim().slice(0, 400) : '';
            if (!Number.isInteger(id)) return json({ error: 'which book' }, 400);
            if (!path) return json({ error: 'which sketch' }, 400);
            const title = typeof body.title === 'string' && body.title.trim()
              ? body.title.trim().slice(0, 300)
              : path.split('/').pop() ?? path;
            // The path is the key, so re-saving the same sketch against the
            // same book updates it rather than failing on the primary key.
            await db
              .prepare(
                `insert into book_notes (path, book_id, title, created_at)
                 values (?1, ?2, ?3, ?4)
                 on conflict(path) do update set book_id = ?2, title = ?3`,
              )
              .bind(path, id, title, new Date().toISOString())
              .run();
            return json({ linked: true }, 200);
          }

          if (body.action === 'note-remove') {
            const path = typeof body.path === 'string' ? body.path : '';
            if (!path) return json({ error: 'which sketch' }, 400);
            // Unlinks only. The sketch is a file in the repo and deleting it
            // is the sketchpad's business, not this page's.
            await db.prepare('delete from book_notes where path = ?1').bind(path).run();
            return json({ removed: true }, 200);
          }

          if (body.action === 'remove') {
            const id = Number(body.id);
            if (!Number.isInteger(id)) return json({ error: 'which book' }, 400);
            // Deleted, unlike a habit. A habit's ticks are years of history;
            // a book row is one line, and a mistyped title is worth removing
            // rather than keeping forever. Giving up on a book is 'abandoned'.
            await db.prepare(`delete from books where id = ?1`).bind(id).run();
            return json({ removed: true, id }, 200);
          }

          return json({ error: 'unknown action' }, 400);
        }

        return json({ error: 'method not allowed' }, 405);
      } catch (error) {
        return json({ error: String(error instanceof Error ? error.message : error) }, 502);
      }
    }

    // --- curriculums -------------------------------------------------------
    //
    // Three levels: curriculum, module, lesson. A lesson's completion is a
    // date rather than a flag, for the reason given in the migration.
    if (route === '/work/api/curriculums') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);

      const db = env.DB;
      if (!db) return json({ configured: false, curriculums: [] }, 200);

      const text = (value: unknown, max = 300): string =>
        typeof value === 'string' ? value.trim().slice(0, max) : '';

      try {
        if (request.method === 'GET') {
          // Four flat reads assembled here, rather than a join returning one
          // row per lesson with its curriculum's name repeated on every one.
          const [curriculums, modules, lessons, cardCounts, sources] = await Promise.all([
            db
              .prepare(
                `select id, name, source, status, position, audience from curriculums
                 order by position, id`,
              )
              .all(),
            db
              .prepare(
                `select id, curriculum_id, name, position from modules
                 order by position, id`,
              )
              .all<{ id: number; curriculum_id: number; name: string }>(),
            db
              .prepare(
                `select id, module_id, name, position, done_on, detail
                 from lessons order by position, id`,
              )
              .all<{
              id: number;
              module_id: number;
              name: string;
              done_on: string | null;
              detail: string | null;
            }>(),
            db
              .prepare(
                `select curriculum_id, count(*) as n from cards group by curriculum_id`,
              )
              .all<{ curriculum_id: number; n: number }>(),
            db
              .prepare(
                `select id, curriculum_id, lesson_id, title, url, note, position from sources
                 order by position, id`,
              )
              .all<{
              id: number;
              curriculum_id: number;
              lesson_id: number | null;
              title: string;
              url: string | null;
              note: string | null;
            }>(),
          ]);

          const cards = new Map<number, number>();
          for (const row of cardCounts.results) {
            cards.set(Number(row.curriculum_id), Number(row.n));
          }

          /* Sources at their two grains, split by whether they name a lesson.
           * Null is the curriculum's own list, shown under every lesson; set
           * belongs to that one lesson. See migration 0009. */
          const sourcesByCurriculum = new Map<number, unknown[]>();
          const sourcesByLesson = new Map<number, unknown[]>();
          for (const source of sources.results) {
            const { lesson_id, ...rest } = source;
            // `== null`, which takes undefined with it. A strict check against
            // null puts every row in the lesson bucket the moment the column
            // is missing from a read, and the symptom is a Sources card that
            // has quietly gone empty everywhere.
            if (lesson_id == null) {
              if (!sourcesByCurriculum.has(source.curriculum_id)) {
                sourcesByCurriculum.set(source.curriculum_id, []);
              }
              sourcesByCurriculum.get(source.curriculum_id)!.push(rest);
            } else {
              if (!sourcesByLesson.has(lesson_id)) sourcesByLesson.set(lesson_id, []);
              sourcesByLesson.get(lesson_id)!.push(rest);
            }
          }

          const lessonsByModule = new Map<number, unknown[]>();
          for (const lesson of lessons.results) {
            if (!lessonsByModule.has(lesson.module_id)) lessonsByModule.set(lesson.module_id, []);
            // Attached only where there are some. An empty array on every
            // lesson is a few bytes each and this payload is every lesson of
            // every curriculum — it is already the largest thing the backend
            // sends, and the curriculums are about to grow by an order.
            const own = sourcesByLesson.get(lesson.id);
            lessonsByModule.get(lesson.module_id)!.push(own ? { ...lesson, sources: own } : lesson);
          }

          const modulesByCurriculum = new Map<number, unknown[]>();
          for (const module of modules.results) {
            if (!modulesByCurriculum.has(module.curriculum_id)) {
              modulesByCurriculum.set(module.curriculum_id, []);
            }
            modulesByCurriculum
              .get(module.curriculum_id)!
              .push({ ...module, lessons: lessonsByModule.get(module.id) ?? [] });
          }

          return json(
            {
              configured: true,
              today: localDay(),
              curriculums: curriculums.results.map((c) => ({
                ...c,
                modules: modulesByCurriculum.get(Number(c.id)) ?? [],
                sources: sourcesByCurriculum.get(Number(c.id)) ?? [],
                // Omitted rather than zero where there are none: the stage fan
                // tests this to decide whether to draw the gold Cards card,
                // and `cards: 0` would have it drawing a card saying 0.
                ...(cards.get(Number(c.id))
                  ? { cards: cards.get(Number(c.id)) }
                  : {}),
              })),
            },
            200,
          );
        }

        if (request.method === 'POST') {
          const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
          if (!body) return json({ error: 'malformed body' }, 400);
          const action = String(body.action ?? '');

          if (action === 'add-curriculum') {
            const name = text(body.name);
            if (!name) return json({ error: 'needs a name' }, 400);
            await db
              .prepare(
                `insert into curriculums (name, source, position, created_at)
                 values (?1, ?2, (select coalesce(max(position), 0) + 1 from curriculums), ?3)`,
              )
              .bind(name, text(body.source, 500) || null, new Date().toISOString())
              .run();
            return json({ added: true }, 200);
          }

          if (action === 'add-module') {
            const id = Number(body.curriculum_id);
            const name = text(body.name);
            if (!Number.isInteger(id) || !name) return json({ error: 'needs a curriculum and a name' }, 400);
            await db
              .prepare(
                `insert into modules (curriculum_id, name, position)
                 values (?1, ?2, (select coalesce(max(position), 0) + 1 from modules where curriculum_id = ?1))`,
              )
              .bind(id, name)
              .run();
            return json({ added: true }, 200);
          }

          if (action === 'add-lesson') {
            const id = Number(body.module_id);
            const name = text(body.name);
            if (!Number.isInteger(id) || !name) return json({ error: 'needs a module and a name' }, 400);
            await db
              .prepare(
                `insert into lessons (module_id, name, position)
                 values (?1, ?2, (select coalesce(max(position), 0) + 1 from lessons where module_id = ?1))`,
              )
              .bind(id, name)
              .run();
            return json({ added: true }, 200);
          }

          // Paste an outline, get modules and lessons. Without this, building
          // a curriculum by hand is hundreds of clicks and the dashboard is
          // finished while the content is the hard part.
          if (action === 'import') {
            const id = Number(body.curriculum_id);
            if (!Number.isInteger(id)) return json({ error: 'which curriculum' }, 400);

            const parsed = parseOutline(String(body.outline ?? ''));
            const size = outlineSize(parsed);
            if (size.modules === 0) return json({ error: 'nothing to import' }, 400);
            // A cap, so a pasted entire web page cannot write ten thousand
            // rows before anyone notices.
            if (size.modules > 200 || size.lessons > 2000) {
              return json({ error: 'that is too much at once' }, 400);
            }

            let modulePosition = Number(
              (
                await db
                  .prepare(`select coalesce(max(position), 0) as at from modules where curriculum_id = ?1`)
                  .bind(id)
                  .first<{ at: number }>()
              )?.at ?? 0,
            );

            for (const module of parsed) {
              modulePosition += 1;
              await db
                .prepare(`insert into modules (curriculum_id, name, position) values (?1, ?2, ?3)`)
                .bind(id, module.name, modulePosition)
                .run();

              const made = await db
                .prepare(`select id from modules where curriculum_id = ?1 order by id desc limit 1`)
                .bind(id)
                .first<{ id: number }>();
              if (!made) continue;

              let lessonPosition = 0;
              for (const lesson of module.lessons) {
                lessonPosition += 1;
                await db
                  .prepare(`insert into lessons (module_id, name, position) values (?1, ?2, ?3)`)
                  .bind(made.id, lesson, lessonPosition)
                  .run();
              }
            }

            return json({ imported: true, ...size }, 200);
          }

          // The order of the curriculums IS the route through all of them, so
          // reordering is how that route is decided. position existed from the
          // first migration and nothing could change it.
          if (action === 'move') {
            const id = Number(body.id);
            const direction = body.direction === 'up' ? 'up' : 'down';
            if (!Number.isInteger(id)) return json({ error: 'which one' }, 400);

            // Curriculums or modules. Both carry a position, both orders
            // decide what comes next, and modules could not be reordered at
            // all until now — the column was written on insert and never
            // touched again, so a fourteen-module course was stuck in import
            // order.
            const table = body.kind === 'module' ? 'modules' : 'curriculums';
            // A module only moves within its own curriculum. Swapping it with
            // one from another course would reorder somebody else's path.
            const scope =
              table === 'modules'
                ? `and curriculum_id = (select curriculum_id from modules where id = ?2)`
                : '';

            const mine = await db
              .prepare(`select position from ${table} where id = ?1`)
              .bind(id)
              .first<{ position: number }>();
            if (!mine) return json({ error: 'no such thing' }, 404);

            // The neighbour in that direction, whatever its position number
            // happens to be — positions can have gaps after a delete, so
            // "position ± 1" would silently do nothing.
            const neighbour = await db
              .prepare(
                direction === 'up'
                  ? `select id, position from ${table} where position < ?1 ${scope}
                     order by position desc limit 1`
                  : `select id, position from ${table} where position > ?1 ${scope}
                     order by position asc limit 1`,
              )
              .bind(mine.position, id)
              .first<{ id: number; position: number }>();

            // Already at the end. Not an error: the button is simply at its
            // limit, and saying so with a 400 would make it look broken.
            if (!neighbour) return json({ moved: false }, 200);

            await db.batch([
              db.prepare(`update ${table} set position = ?2 where id = ?1`).bind(id, neighbour.position),
              db.prepare(`update ${table} set position = ?2 where id = ?1`).bind(neighbour.id, mine.position),
            ]);
            return json({ moved: true }, 200);
          }

          if (action === 'toggle-lesson') {
            const id = Number(body.id);
            if (!Number.isInteger(id)) return json({ error: 'which lesson' }, 400);

            const lesson = await db
              .prepare(`select done_on from lessons where id = ?1`)
              .bind(id)
              .first<{ done_on: string | null }>();
            if (!lesson) return json({ error: 'no such lesson' }, 404);

            // A given day may be supplied — for catching up on something done
            // yesterday — but never one that has not happened.
            const day = body.day === undefined ? localDay() : body.day;
            if (!isDay(day)) return json({ error: 'not a date' }, 400);
            if (day > localDay()) return json({ error: 'that day has not happened' }, 400);

            /* Ticking a lesson UNLOCKS the cards it teaches — "auto", his
             * choice. The cards already exist, built with the curriculum;
             * `unlocked_on` is what makes them reviewable, which is how 2,136
             * kanji can sit in the database without 2,136 cards arriving on
             * day one. The rule lives in setLessonDone(), shared with Ohana. */
            return json(await setLessonDone(db, id, !lesson.done_on, day), 200);
          }

          /* Sources: what a curriculum, or one of its lessons, is studied
           * from.
           *
           * A list rather than the one `curriculums.source` line, because a
           * real curriculum is studied from several things at once — Greek
           * runs Pimsleur and the Basic Course in tandem. See migration 0008,
           * which also explains why that column is still there, and 0009 for
           * the lesson grain. */
          if (action === 'add-source') {
            const id = Number(body.curriculum_id);
            const title = text(body.title);
            if (!Number.isInteger(id)) return json({ error: 'which curriculum' }, 400);
            if (!title) return json({ error: 'needs a title' }, 400);

            /* Optional, and checked against the curriculum when it is given: a
             * source row carries both ids, so a lesson id from somewhere else
             * would file the row under one curriculum and display it under
             * another's lesson, which no later read could tell was wrong. */
            let lesson: number | null = null;
            if (body.lesson_id !== undefined && body.lesson_id !== null) {
              lesson = Number(body.lesson_id);
              if (!Number.isInteger(lesson)) return json({ error: 'which lesson' }, 400);
              const owns = await db
                .prepare(
                  `select 1 as ok from lessons l
                     join modules m on m.id = l.module_id
                    where l.id = ?1 and m.curriculum_id = ?2`,
                )
                .bind(lesson, id)
                .first();
              if (!owns) return json({ error: 'that lesson is not in that curriculum' }, 400);
            }

            await db
              .prepare(
                // `lesson_id is ?5` rather than `=`, which is the whole trick:
                // the same statement has to number a curriculum's list and one
                // lesson's, and `= null` matches nothing, so a curriculum
                // source would restart at 1 on every insert.
                `insert into sources (curriculum_id, lesson_id, title, url, note, position)
                 values (?1, ?5, ?2, ?3, ?4,
                   (select coalesce(max(position), 0) + 1 from sources
                     where curriculum_id = ?1 and lesson_id is ?5))`,
              )
              .bind(id, title, text(body.url, 500) || null, text(body.note, 500) || null, lesson)
              .run();
            return json({ added: true }, 200);
          }

          if (action === 'update-source') {
            const id = Number(body.id);
            const title = text(body.title);
            if (!Number.isInteger(id)) return json({ error: 'which source' }, 400);
            if (!title) return json({ error: 'needs a title' }, 400);
            await db
              .prepare(`update sources set title = ?2, url = ?3, note = ?4 where id = ?1`)
              .bind(id, title, text(body.url, 500) || null, text(body.note, 500) || null)
              .run();
            return json({ updated: true }, 200);
          }

          if (action === 'remove-source') {
            const id = Number(body.id);
            if (!Number.isInteger(id)) return json({ error: 'which source' }, 400);
            await db.prepare(`delete from sources where id = ?1`).bind(id).run();
            return json({ removed: true }, 200);
          }

          // The substance of a lesson, which the name only labels. Separate
          // from rename because a name is a line and this is a passage.
          if (action === 'set-detail') {
            const id = Number(body.id);
            if (!Number.isInteger(id)) return json({ error: 'which lesson' }, 400);
            /* 32k, up from 8k, and the cut is now reported rather than
             * silent. `detail` stopped being a note and became the material
             * itself — "the material itself should be accessible here" — so a
             * lesson can run to a few thousand words, and a paste that lost
             * its last third to a slice() while the editor said Saved is the
             * kind of loss nothing afterwards can see. A cap stays: this is an
             * unauthenticated-by-shape text field writing to a row, and
             * 'however much you send' is not a size. */
            const sent = typeof body.detail === 'string' ? body.detail : null;
            const detail = sent === null ? null : sent.slice(0, 32_000);
            const truncated = sent !== null && sent.length > detail!.length;
            const value = detail && detail.trim() ? detail : null;

            await db
              .prepare(`update lessons set detail = ?2 where id = ?1`)
              // Empty means cleared, not "leave it alone" — otherwise a note
              // could never be removed once written.
              .bind(id, value)
              .run();

            /* AND THE REPO, WHERE THE REPO OWNS IT.
             *
             * For a designed curriculum, scripts/curriculums/<name>-detail.json
             * is the source of truth: apply.mjs lets the repo win wherever it
             * has detail, so writing only D1 meant anything typed here was
             * overwritten by the next rebuild — reported, but still lost. So
             * both are written, and the two cannot disagree.
             *
             * A transcribed curriculum has no detail file and needs none:
             * apply.mjs already preserves dashboard-written detail wherever
             * the script supplies none. So a missing file is a normal outcome,
             * not a failure, and the response says which happened.
             *
             * The D1 write has already landed by this point, deliberately. If
             * the commit fails, the dashboard is still correct and the loss is
             * a future rebuild overwriting it — the same state as before this
             * existed. Failing the whole action would mean a tick-sized edit
             * being refused because GitHub was briefly unreachable.
             */
            let committed: string | null = null;
            let repoOwned = false;
            const token = env.GITHUB_TOKEN;

            if (token) {
              try {
                const owner = await db
                  .prepare(
                    `select l.name as lesson, c.source as source
                       from lessons l
                       join modules m on m.id = l.module_id
                       join curriculums c on c.id = m.curriculum_id
                      where l.id = ?1`,
                  )
                  .bind(id)
                  .first<{ lesson: string; source: string | null }>();

                const built = /^scripts\/curriculums\/([a-z0-9-]+)\.md$/.exec(owner?.source ?? '');
                if (owner && built) {
                  // Through the same guard as every other write, rather than
                  // reaching around it — lib/collections.ts is the whole
                  // write boundary and an endpoint with its own idea of what
                  // is writable is how that stops being true.
                  const collection = collectionFor('curriculum-detail');
                  const target =
                    collection && pathAllowed(collection, `scripts/curriculums/${built[1]}-detail.json`);

                  if (target) {
                    const file = await readFile(token, target).catch(() => null);
                    if (file) {
                      repoOwned = true;
                      const json_ = JSON.parse(file.text) as Record<string, unknown>;
                      if (value === null) delete json_[owner.lesson];
                      else json_[owner.lesson] = value;
                      const written = await writeFile(
                        token,
                        target,
                        JSON.stringify(json_, null, 2) + '\n',
                        `Lesson detail: ${owner.lesson.slice(0, 60)}`,
                        file.sha,
                      );
                      committed = written.commit;
                    }
                  }
                }
              } catch {
                // Reported as not committed rather than thrown. See above.
              }
            }

            return json({ updated: true, id, repoOwned, committed, truncated }, 200);
          }

          if (action === 'rename') {
            const table = { curriculum: 'curriculums', module: 'modules', lesson: 'lessons' }[
              String(body.kind)
            ];
            const id = Number(body.id);
            const name = text(body.name);
            if (!table || !Number.isInteger(id) || !name) {
              return json({ error: 'needs a kind, an id and a name' }, 400);
            }
            // The table name comes from a fixed map and never from the body,
            // so no part of a caller's input reaches the SQL text.
            await db.prepare(`update ${table} set name = ?2 where id = ?1`).bind(id, name).run();
            return json({ renamed: true }, 200);
          }

          // Shared in Ohana ('both', one shared progress) or not (null). His
          // and hers were dropped on 24 Dec 2026 (migration 0039).
          if (action === 'set-audience') {
            const id = Number(body.id);
            const audience = body.audience === null ? null : String(body.audience);
            if (!Number.isInteger(id) || (audience !== null && audience !== 'both')) {
              return json({ error: 'needs an id and both or null' }, 400);
            }
            await db
              .prepare(`update curriculums set audience = ?2 where id = ?1`)
              .bind(id, audience)
              .run();
            return json({ updated: true }, 200);
          }

          if (action === 'set-status') {
            const id = Number(body.id);
            const status = String(body.status);
            if (!Number.isInteger(id) || !['active', 'paused', 'done'].includes(status)) {
              return json({ error: 'needs an id and a status' }, 400);
            }
            await db
              .prepare(`update curriculums set status = ?2 where id = ?1`)
              .bind(id, status)
              .run();
            return json({ updated: true }, 200);
          }

          if (action === 'remove') {
            const table = { curriculum: 'curriculums', module: 'modules', lesson: 'lessons' }[
              String(body.kind)
            ];
            const id = Number(body.id);
            if (!table || !Number.isInteger(id)) return json({ error: 'needs a kind and an id' }, 400);
            // Foreign keys are declared ON DELETE CASCADE, but SQLite only
            // enforces them when asked — and D1 does ask. Stated here anyway
            // because removing a curriculum taking its modules and lessons
            // with it is intended, not incidental.
            await db.prepare(`delete from ${table} where id = ?1`).bind(id).run();
            return json({ removed: true }, 200);
          }

          return json({ error: 'unknown action' }, 400);
        }

        return json({ error: 'method not allowed' }, 405);
      } catch (error) {
        return json({ error: String(error instanceof Error ? error.message : error) }, 502);
      }
    }

    // --- cards -------------------------------------------------------------
    //
    // A deck is a curriculum, so there is no deck to choose, create or find —
    // which was half of what was wrong with Anki. One card is served at a
    // time and answering it returns the next, so a session is one round trip
    // per card and a refresh cannot lose a place.
    if (route === '/work/api/cards') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);

      const db = env.DB;
      if (!db) return json({ configured: false, decks: [] }, 200);

      const today = localDay();
      const nowIso = new Date().toISOString();

      /** The decks, with the four numbers the list shows. */
      const decksOf = async () =>
        (
          await db
            .prepare(
              `select c.id, c.name, c.status, c.position, c.new_per_day,
                      sum(case when k.unlocked_on is not null and k.state != 0
                                 and k.due <= ?1 then 1 else 0 end) as due,
                      sum(case when k.unlocked_on is not null and k.state = 0
                               then 1 else 0 end) as fresh,
                      sum(case when k.unlocked_on is null then 1 else 0 end) as locked,
                      count(k.id) as total
                 from curriculums c
                 join cards k on k.curriculum_id = c.id
                group by c.id
                having count(k.id) > 0
                order by c.position, c.id`,
            )
            .bind(nowIso)
            .all()
        ).results;

      /**
       * How many new cards this deck may still introduce today.
       *
       * Counted from the REVIEW LOG, on reviews where the card was new at the
       * time — not from the cards whose state is new now. A card introduced
       * this morning is in learning by lunchtime, so counting the pile would
       * let the allowance refill itself all day long.
       */
      const introducedToday = (deck: number) => introducedTodayIn(db, deck, today);

      /** A card's note, which is drawn beside it. */
      const noteFor = async (card: number) =>
        (await db
          .prepare(`select scene, height from card_notes where card_id = ?1`)
          .bind(card)
          .first<{ scene: string; height: number }>()) ?? null;

      /**
       * The next card in a deck: everything due first, oldest due first, and
       * only then something new, and only within the allowance.
       *
       * Reviews before new cards and not interleaved, because a day's reviews
       * are a debt already owed and new cards are a choice to take on more.
       */
      const nextCard = async (deck: number) => {
        const due = await db
          .prepare(
            `select ${CARD_COLUMNS} from cards
              where curriculum_id = ?1 and unlocked_on is not null
                and state != 0 and due <= ?2
              order by due, id limit 1`,
          )
          .bind(deck, nowIso)
          .first();
        if (due) return due;

        const settings = await db
          .prepare(`select new_per_day from curriculums where id = ?1`)
          .bind(deck)
          .first<{ new_per_day: number | null }>();
        if (!settings) return null;

        if (allowance(settings, await introducedToday(deck)) <= 0) return null;

        return await db
          .prepare(
            `select ${CARD_COLUMNS} from cards
              where curriculum_id = ?1 and unlocked_on is not null and state = 0
              order by id limit 1`,
          )
          .bind(deck)
          .first();
      };

      /**
       * The next card from every deck at once (?deck=all, Today's "cards due"
       * line): everything due anywhere, oldest due first, and only then
       * new cards, a deck at a time in the decks' own order, each within its
       * own allowance. The same debt-before-choice rule as nextCard().
       */
      const nextAny = async () => {
        const due = await db
          .prepare(
            `select ${CARD_COLUMNS} from cards
              where unlocked_on is not null and state != 0 and due <= ?1
              order by due, id limit 1`,
          )
          .bind(nowIso)
          .first();
        if (due) return due;
        for (const deck of await decksOf()) {
          const fresh = await nextCard(Number(deck.id));
          if (fresh) return fresh;
        }
        return null;
      };

      try {
        if (request.method === 'GET') {
          const asked = url.searchParams.get('deck');
          const number = Number(asked);
          const deck = Number.isInteger(number) && number > 0 ? number : null;
          const card =
            asked === 'all' ? ((await nextAny()) ?? null) : deck ? ((await nextCard(deck)) ?? null) : null;
          return json(
            {
              configured: true,
              today,
              decks: await decksOf(),
              card,
              // With the card rather than after it. The note panel is beside
              // the card, so fetching it separately would draw it empty and
              // then fill it in — and on a card being seen for the fifth time
              // that flash is the previous four attempts appearing late.
              note: card ? await noteFor(Number(card.id)) : null,
            },
            200,
          );
        }

        if (request.method === 'POST') {
          const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
          if (!body) return json({ error: 'malformed body' }, 400);
          const action = String(body.action ?? '');

          const text = (value: unknown, max = 2000): string =>
            typeof value === 'string' ? value.trim().slice(0, max) : '';

          /* Answering a card: schedule it, log it, hand back the next one.
           *
           * The log is written even though FSRS does not need it — the card's
           * own state is enough to schedule the next review. It is kept so the
           * scheduler can be re-optimised against his own answers later, which
           * is the one thing that would make this better than Anki rather than
           * only less annoying, and a history not kept cannot be recovered. */
          if (action === 'answer') {
            const id = Number(body.id);
            if (!Number.isInteger(id)) return json({ error: 'which card' }, 400);

            const rating = ratingFor(body.button);
            if (rating === null) return json({ error: 'which button' }, 400);

            const card = await db
              .prepare(`select ${CARD_COLUMNS} from cards where id = ?1`)
              .bind(id)
              .first<Card>();
            if (!card) return json({ error: 'no such card' }, 404);
            if (card.unlocked_on === null) {
              return json({ error: 'that card is still locked' }, 400);
            }

            const now = new Date();

            /* THE NOTE SAVES WITH THE ANSWER, which is his rule: "the note
             * should automatically save when i say good or again". So it rides
             * on this request rather than having a save of its own — there is
             * no Save button to forget, and the write that records the review
             * is the write that records what was written.
             *
             * `height` is derived and not taken from the browser: how far the
             * note has actually been written, in whole sections. How many
             * sections are SHOWN is a different question and is not stored,
             * because it depends on when the card was opened — see
             * sectionsToShow() in lib/card-note.ts.
             *
             * A note that will not parse is DROPPED and reported, never
             * written: it would otherwise overwrite attempts already saved
             * with something that cannot be read back. */
            const writes = [];
            let noteSaved: boolean | null = null;

            if (body.note !== undefined && body.note !== null) {
              const scene = parseNote(body.note);
              if (scene === null) {
                noteSaved = false;
              } else if (!isEmptyNote(scene)) {
                noteSaved = true;
                writes.push(
                  db
                    .prepare(
                      `insert into card_notes (card_id, scene, height, updated_at)
                       values (?1, ?2, ?3, ?4)
                       on conflict(card_id) do update
                         set scene = ?2, height = ?3, updated_at = ?4`,
                    )
                    .bind(
                      id,
                      JSON.stringify(scene),
                      // Measured by the page, bounded here. The sections the
                      // server records are then the sections that were drawn.
                      writtenHeight(scene, sectionHeight(body.noteSection)),
                      now.toISOString(),
                    ),
                );
              }
            }

            // The schedule and the log, from answerWrites() — shared with
            // Ohana, so a review is the same review from either app.
            await db.batch([...writes, ...answerWrites(db, card, rating, now, today)]);

            // The next card from the same queue this one came from.
            const following =
              (body.queue === 'all' ? await nextAny() : await nextCard(card.curriculum_id)) ?? null;
            return json(
              {
                answered: true,
                decks: await decksOf(),
                card: following,
                note: following ? await noteFor(Number(following.id)) : null,
                // Said out loud rather than assumed. A note that could not be
                // read is the one case where the review was recorded and the
                // writing was not, and the page has to be able to say so.
                noteSaved,
              },
              200,
            );
          }

          // The one setting there is. Null puts the deck back on the default
          // rather than storing it, so changing the default later changes
          // every deck that never had an opinion.
          if (action === 'new-per-day') {
            const id = Number(body.curriculum_id);
            if (!Number.isInteger(id)) return json({ error: 'which deck' }, 400);
            const raw = body.value;
            const value =
              raw === null || raw === '' || raw === undefined
                ? null
                : Math.min(Math.max(Math.round(Number(raw)) || 0, 0), 500);
            if (value !== null && !Number.isFinite(value)) {
              return json({ error: 'not a number' }, 400);
            }
            await db
              .prepare(`update curriculums set new_per_day = ?2 where id = ?1`)
              .bind(id, value)
              .run();
            return json({ updated: true, decks: await decksOf() }, 200);
          }

          /* A card by hand — a mined word, something a lesson missed. Unlocked
           * immediately: there is no lesson to wait for. */
          if (action === 'add') {
            const id = Number(body.curriculum_id);
            if (!Number.isInteger(id)) return json({ error: 'which deck' }, 400);
            if (!isCardKind(body.kind)) return json({ error: 'which kind' }, 400);

            const front = text(body.front, 200);
            const back = text(body.back);
            if (!front || !back) return json({ error: 'needs a front and a back' }, 400);

            const fresh = freshScheduling(new Date());
            try {
              await db
                .prepare(
                  `insert into cards (curriculum_id, lesson_id, kind, front, back, reading,
                                      extra, due, stability, difficulty, scheduled_days,
                                      learning_steps, reps, lapses, state, last_review,
                                      unlocked_on, created_at)
                   values (?1, null, ?2, ?3, ?4, ?5, ?6, ?7, 0, 0, 0, 0, 0, 0, 0, null, ?8, ?8)`,
                )
                .bind(
                  id,
                  body.kind,
                  front,
                  back,
                  text(body.reading, 200) || null,
                  text(body.extra) || null,
                  fresh.due,
                  today,
                )
                .run();
            } catch {
              // The unique index on (curriculum_id, kind, front). Reported as
              // a duplicate rather than as a server error, because asking the
              // same question twice in one deck is a mistake with an obvious
              // fix and not a failure.
              return json({ error: 'that card is already in this deck' }, 409);
            }
            return json({ added: true, decks: await decksOf() }, 200);
          }

          if (action === 'remove') {
            const id = Number(body.id);
            if (!Number.isInteger(id)) return json({ error: 'which card' }, 400);
            await db.prepare(`delete from cards where id = ?1`).bind(id).run();
            return json({ removed: true, decks: await decksOf() }, 200);
          }

          return json({ error: 'unknown action' }, 400);
        }

        return json({ error: 'method not allowed' }, 405);
      } catch (error) {
        return json({ error: String(error instanceof Error ? error.message : error) }, 502);
      }
    }

    // --- rebuild on demand -------------------------------------------------
    //
    // Under /work/api/ with the rest of the backend, so the one Access policy
    // covers it. POST only: a GET that changed the deployed site could be
    // fired by anything that prefetches a link.
    if (route === '/work/api/rebuild') {
      if (!(await privateAllowed(request, url, env))) return env.ASSETS.fetch(request);
      if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);

      const token = env.GITHUB_TOKEN;
      if (!token) return json({ configured: false }, 200);

      try {
        const { commit } = await rebuild(token, 'Rebuild from the work hub');
        return json({ started: true, commit }, 200);
      } catch (error) {
        return json({ error: String(error instanceof Error ? error.message : error) }, 502);
      }
    }

    // What he is reading now, for the public site (the agreed changes of 25
    // Dec 2026): title and author only, from his library's feed, the last
    // list kept so it answers while the rig sleeps. Public and read only.
    if (route === '/api/reading') {
      if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'method not allowed' }, 405);
      if (!env.DB) return json({ books: [], generatedAt: null }, 200);
      try {
        const reading = await readReadingNow(env.DB);
        return new Response(JSON.stringify(reading), {
          headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' },
        });
      } catch {
        return json({ books: [], generatedAt: null }, 200);
      }
    }

    if (route !== '/api/vote') return env.ASSETS.fetch(request);

    const kv = env.VOTES;
    if (!kv) {
      return json(
        { configured: false, counts: {}, yours: null },
        // 200, not an error: the site is working exactly as intended, the
        // poll simply has no store yet. The page hides the UI and moves on.
        200,
      );
    }

    const voter = await voterKey(request, env.VOTE_SALT ?? 'master-roachi');

    if (request.method === 'GET') {
      return json({
        configured: true,
        counts: await tally(kv),
        yours: await currentChoice(kv, voter),
      });
    }

    if (request.method === 'POST') {
      let choice: unknown;
      try {
        choice = ((await request.json()) as { choice?: unknown })?.choice;
      } catch {
        return json({ error: 'Expected a JSON body.' }, 400);
      }

      // Validated against the queue rather than trusted, so a crafted request
      // cannot write arbitrary keys into the namespace.
      const picked = pollCandidates.find((c) => c.id === choice);
      if (!picked) return json({ error: 'Not one of the options.' }, 400);

      const prior = await currentChoice(kv, voter);
      let yours: string | null;

      if (prior === picked.id) {
        // Clicking a choice again takes the vote back.
        await kv.delete(voteKey(picked.id, voter));
        yours = null;
      } else {
        if (prior) await kv.delete(voteKey(prior, voter));
        await kv.put(voteKey(picked.id, voter), '1', {
          expirationTtl: VOTE_TTL,
        });
        yours = picked.id;
      }

      // KV is eventually consistent, so this tally may not yet include the
      // write above. The client applies its own change on top rather than
      // waiting for it to settle, which is why `yours` is authoritative here
      // and the counts are only a baseline.
      return json({ configured: true, counts: await tally(kv), yours });
    }

    return json({ error: 'Method not allowed.' }, 405);
}

/** Retired public pages and where each now forwards. */
const RETIRED_PAGES: Record<string, string> = {
  '/projects/the-prospector/': '/projects/',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return secured(await handle(request, env));
  },

  /**
   * The daily check that publishes a scheduled post.
   *
   * A statically exported site has no "now" at read time, so a post dated
   * tomorrow is withheld by today's build and included by any build that runs
   * tomorrow or later — and until this existed, nothing guaranteed such a
   * build happened. The nightly play-data Action pushes only when play data
   * actually changed, so it is not a publisher.
   *
   * The build writes /scheduled.json saying the earliest date it withheld
   * something for. This reads it once a day and rebuilds ONLY when that date
   * has arrived, so the cost is one empty commit on the day a post is due
   * rather than a commit a day forever.
   *
   * Africa/Johannesburg, fixed, matching buildDay() in lib/content.ts. A cron
   * firing at 02:10 UTC is the previous day in UTC terms but already the new
   * day locally, and publishing a day late is the failure that would be
   * blamed on anything but the time zone.
   */
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    // The work dashboard's poll, every ten minutes, and nothing else on that
    // trigger: the daily work below runs on its own cron.
    // The one morning reminder, 06:30 in Johannesburg (worker/due.ts).
    if (event.cron === MORNING_CRON) {
      if (env.DB) ctx.waitUntil(sendMorningReminder(env.DB, env));
      return;
    }

    if (event.cron === WORK_POLL_CRON) {
      if (env.DB) ctx.waitUntil(pollWork(env.DB, env.WORK_GITHUB_TOKEN));
      return;
    }

    // Order retention, on its own so a missing GITHUB_TOKEN below does not
    // stop it. A failure is retried tomorrow and by the next read of the page.
    if (env.DB) {
      const db = env.DB;
      ctx.waitUntil(redactOrders(db).catch(() => undefined));
      ctx.waitUntil(resendSales(env));
    }

    ctx.waitUntil(
      (async () => {
        const token = env.GITHUB_TOKEN;
        if (!token) return;

        try {
          const response = await env.ASSETS.fetch(
            new Request(`https://${APEX}/scheduled.json`),
          );
          if (!response.ok) return;
          const { next } = (await response.json()) as { next: string | null };
          if (!next) return;

          const today = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 10);
          if (next > today) return;

          // An empty commit: a new sha pointing at the same tree, which is a
          // push, which is a build. See rebuild() for why that is the only
          // trigger available.
          await rebuild(token, `Publish what was scheduled for ${next}`);
        } catch {
          // A failed check is tomorrow's problem. Throwing here would only
          // fill the Worker's logs with something nobody reads, and the post
          // goes out on the next deploy for any other reason regardless.
        }
      })(),
    );
  },
};
