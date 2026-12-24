// /share/ohana — the curriculums, read and studied from Ohana.
//
// Ohana is the household app. A curriculum with an audience
// (`curriculums.audience`, migration 0021) is shown there, and can be ticked and
// reviewed there. Since 24 Dec 2026 every curriculum is shared (migration 0039)
// and Ohana no longer reads his/hers: one shared progress, no per-person state.
//
// Two shapes (24 Dec 2026). GET /curriculums is the old one, every lesson's
// whole text for every course at once, kept as it was until Ohana has moved
// off it. The new one is light: GET /outline (names, ticks, counts, no lesson
// text) and GET /lesson for one lesson's text and sources. POST /lessons/done
// answers in the outline shape when asked with "shape": "outline".
//
// A lesson is named by its permanent `key` (migration 0038), unique within its
// curriculum and kept across rebuilds and renames; module + lesson name still
// works wherever a key does.
//
// Everything that changes state goes through worker/curriculum-ops.ts, the same
// functions the /work dashboard uses, so ticking a lesson or answering a card
// means exactly the same thing from either app. FSRS stays here; Ohana never
// schedules a card. Dates are stamped here in localDay(); Ohana sends none.
//
// Reached with an Access service token. The token is VERIFIED (worker/access.ts),
// not merely looked for, and an unverified request gets the 404 page, the same
// answer as a path that was never there.

import { BUTTONS, type Card } from '../lib/cards';
import { accessTokenValid } from './access';
import { answerWrites, deckCounts, setLessonDone, studyQueue } from './curriculum-ops';
import { localDay, type D1Database } from './db';

export interface ShareEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB?: D1Database;
  /** Access team domain, e.g. `example.cloudflareaccess.com`. Worker secret. */
  OHANA_ACCESS_TEAM?: string;
  /** The Audience tag of the Access application covering /share/ohana. Worker secret. */
  OHANA_ACCESS_AUD?: string;
}

const PREFIX = '/share/ohana';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

const fail = (status: number, error: string) => json({ error }, status);

interface Shared {
  id: number;
  name: string;
  audience: 'his' | 'hers' | 'both';
  status: string;
  new_per_day: number | null;
}

async function sharedCurriculum(db: D1Database, id: unknown): Promise<Shared | null> {
  const n = Number(id);
  if (!Number.isInteger(n)) return null;
  return db
    .prepare(
      `select id, name, audience, status, new_per_day from curriculums
        where id = ?1 and audience is not null`,
    )
    .bind(n)
    .first<Shared>();
}

interface LessonRef {
  id: number;
  module: string;
  key: string | null;
  name: string;
  position: number;
  done_on: string | null;
  on_route: number;
}

/** A lesson of a shared curriculum, by key or else by module + lesson name. */
async function findLesson(db: D1Database, curriculumId: number, ask: Record<string, unknown>): Promise<LessonRef | null> {
  const select = `select l.id, m.name as module, l.key, l.name, l.position, l.done_on, l.on_route
                    from lessons l join modules m on m.id = l.module_id
                   where m.curriculum_id = ?1`;
  if (typeof ask.key === 'string' && ask.key) {
    return db.prepare(`${select} and l.key = ?2`).bind(curriculumId, ask.key).first<LessonRef>();
  }
  // Names, not ids: a rebuild re-creates every lesson with a new id.
  return db
    .prepare(`${select} and m.name = ?2 and l.name = ?3`)
    .bind(curriculumId, String(ask.module ?? ''), String(ask.lesson ?? ''))
    .first<LessonRef>();
}

type Source = { title: string; url: string; note: string };
const source = (s: { title: string; url: string | null; note: string | null }): Source => ({
  title: s.title,
  url: s.url ?? '',
  note: s.note ?? '',
});

/** One curriculum, light: every lesson's name, key and tick, but no text. */
async function outline(db: D1Database, c: Shared) {
  const [modules, lessons, sources, counts] = await Promise.all([
    db
      .prepare(`select id, name, position from modules where curriculum_id = ?1 order by position, id`)
      .bind(c.id)
      .all<{ id: number; name: string; position: number }>(),
    db
      .prepare(
        `select l.module_id, l.key, l.name, l.position, l.done_on, l.on_route,
                case when l.detail is null or l.detail = '' then 0 else 1 end as has_detail,
                (select count(*) from sources s where s.lesson_id = l.id) as source_count
           from lessons l join modules m on m.id = l.module_id
          where m.curriculum_id = ?1 order by l.position, l.id`,
      )
      .bind(c.id)
      .all<{
        module_id: number;
        key: string | null;
        name: string;
        position: number;
        done_on: string | null;
        on_route: number;
        has_detail: number;
        source_count: number;
      }>(),
    db
      .prepare(
        `select title, url, note from sources
          where curriculum_id = ?1 and lesson_id is null order by position, id`,
      )
      .bind(c.id)
      .all<{ title: string; url: string | null; note: string | null }>(),
    deckCounts(db, c.id),
  ]);

  const byModule = new Map<number, unknown[]>();
  for (const { module_id, has_detail, ...lesson } of lessons.results) {
    if (!byModule.has(module_id)) byModule.set(module_id, []);
    byModule.get(module_id)!.push({ ...lesson, has_detail: Boolean(has_detail) });
  }

  return {
    id: c.id,
    name: c.name,
    status: c.status,
    new_per_day: c.new_per_day,
    due_cards: counts.due,
    new_cards: counts.fresh,
    lessons: lessons.results.length,
    done: lessons.results.filter((l) => l.done_on).length,
    modules: modules.results.map((m) => ({
      name: m.name,
      position: m.position,
      lessons: byModule.get(m.id) ?? [],
    })),
    sources: sources.results.map(source),
  };
}

/** Sources by lesson id, for every lesson of one curriculum. */
async function lessonSources(db: D1Database, curriculumId: number) {
  const rows = await db
    .prepare(
      `select lesson_id, title, url, note from sources
        where curriculum_id = ?1 and lesson_id is not null order by position, id`,
    )
    .bind(curriculumId)
    .all<{ lesson_id: number; title: string; url: string | null; note: string | null }>();
  const by = new Map<number, Source[]>();
  for (const { lesson_id, ...s } of rows.results) {
    if (!by.has(lesson_id)) by.set(lesson_id, []);
    by.get(lesson_id)!.push(source(s));
  }
  return by;
}

/** One curriculum in the old, whole shape: every lesson's text, at once. */
async function payload(db: D1Database, c: Shared) {
  const [modules, lessons, sources, counts, perLesson] = await Promise.all([
    db
      .prepare(`select id, name, position from modules where curriculum_id = ?1 order by position, id`)
      .bind(c.id)
      .all<{ id: number; name: string; position: number }>(),
    db
      .prepare(
        `select l.id, l.module_id, l.key, l.name, l.position, l.done_on, l.on_route, l.detail
           from lessons l join modules m on m.id = l.module_id
          where m.curriculum_id = ?1 order by l.position, l.id`,
      )
      .bind(c.id)
      .all<{
        id: number;
        module_id: number;
        key: string | null;
        name: string;
        position: number;
        done_on: string | null;
        on_route: number;
        detail: string | null;
      }>(),
    db
      .prepare(
        `select title, url, note from sources
          where curriculum_id = ?1 and lesson_id is null order by position, id`,
      )
      .bind(c.id)
      .all<{ title: string; url: string | null; note: string | null }>(),
    deckCounts(db, c.id),
    lessonSources(db, c.id),
  ]);

  // Added fields only (key, sources), so what reads this today reads on.
  const byModule = new Map<number, unknown[]>();
  for (const { id, module_id, ...lesson } of lessons.results) {
    if (!byModule.has(module_id)) byModule.set(module_id, []);
    byModule.get(module_id)!.push({ ...lesson, sources: perLesson.get(id) ?? [] });
  }

  return {
    id: c.id,
    name: c.name,
    audience: c.audience,
    status: c.status,
    new_per_day: c.new_per_day,
    due_cards: counts.due,
    new_cards: counts.fresh,
    modules: modules.results.map((m) => ({
      name: m.name,
      position: m.position,
      lessons: byModule.get(m.id) ?? [],
    })),
    sources: sources.results.map(source),
  };
}

/** Handles /share/ohana/*, or returns null for any other path. */
export async function shareOhana(
  request: Request,
  env: ShareEnv,
  route: string,
  fetcher: typeof fetch = fetch,
): Promise<Response | null> {
  if (route !== PREFIX && !route.startsWith(`${PREFIX}/`)) return null;

  if (!(await accessTokenValid(request, env.OHANA_ACCESS_TEAM, env.OHANA_ACCESS_AUD, fetcher))) {
    return env.ASSETS.fetch(request);
  }
  const db = env.DB;
  if (!db) return fail(503, 'no database');

  const url = new URL(request.url);
  const path = route.slice(PREFIX.length);

  try {
    if (path === '/curriculums' && request.method === 'GET') {
      const rows = await db
        .prepare(
          `select id, name, audience, status, new_per_day from curriculums
            where audience is not null order by position, id`,
        )
        .all<Shared>();
      return json({ curriculums: await Promise.all(rows.results.map((c) => payload(db, c))) });
    }

    if (path === '/outline' && request.method === 'GET') {
      const rows = await db
        .prepare(
          `select id, name, audience, status, new_per_day from curriculums
            where audience is not null order by position, id`,
        )
        .all<Shared>();
      return json({ curriculums: await Promise.all(rows.results.map((c) => outline(db, c))) });
    }

    if (path === '/lesson' && request.method === 'GET') {
      const c = await sharedCurriculum(db, url.searchParams.get('curriculum_id'));
      if (!c) return fail(404, 'no such shared curriculum');
      const ask = Object.fromEntries(url.searchParams);
      const lesson = await findLesson(db, c.id, ask);
      if (!lesson) return fail(404, 'no such lesson');
      const [text, sources] = await Promise.all([
        db.prepare(`select detail from lessons where id = ?1`).bind(lesson.id).first<{ detail: string | null }>(),
        db
          .prepare(`select title, url, note from sources where lesson_id = ?1 order by position, id`)
          .bind(lesson.id)
          .all<{ title: string; url: string | null; note: string | null }>(),
      ]);
      return json({
        curriculum_id: c.id,
        key: lesson.key,
        module: lesson.module,
        name: lesson.name,
        position: lesson.position,
        done_on: lesson.done_on,
        on_route: lesson.on_route,
        detail: text?.detail ?? null,
        sources: sources.results.map(source),
      });
    }

    if (path === '/lessons/done' && request.method === 'POST') {
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) return fail(400, 'malformed body');
      const c = await sharedCurriculum(db, body.curriculum_id);
      if (!c) return fail(404, 'no such shared curriculum');
      if (typeof body.done !== 'boolean') return fail(400, 'done must be true or false');

      // By key, or by module + lesson name; never by id, which a rebuild changes.
      const lesson = await findLesson(db, c.id, body);
      if (!lesson) return fail(404, 'no such lesson');

      // Idempotent: asking for the state it is already in changes nothing, so
      // a retried request cannot move a done date.
      if (Boolean(lesson.done_on) !== body.done) {
        await setLessonDone(db, lesson.id, body.done, localDay());
      }
      return json(body.shape === 'outline' ? await outline(db, c) : await payload(db, c));
    }

    if (path === '/cards/due' && request.method === 'GET') {
      const c = await sharedCurriculum(db, url.searchParams.get('curriculum_id'));
      if (!c) return fail(404, 'no such shared curriculum');
      const asked = Number(url.searchParams.get('limit') ?? 20);
      const limit = Number.isInteger(asked) && asked > 0 ? Math.min(asked, 100) : 20;
      const cards = await studyQueue(db, c.id, limit);
      return json({
        cards: cards.map((k) => ({
          id: k.id,
          kind: k.kind,
          front: k.front,
          back: k.back,
          reading: k.reading,
          extra: k.extra,
        })),
      });
    }

    if (path === '/cards/review' && request.method === 'POST') {
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) return fail(400, 'malformed body');
      // Two buttons, his ruling: Again (1) and Good (3), nothing between.
      const button = BUTTONS.find((b) => b.rating === body.rating);
      if (!button) return fail(400, 'rating must be 1 (again) or 3 (good)');

      const id = Number(body.card_id);
      if (!Number.isInteger(id)) return fail(400, 'which card');
      const card = await db
        .prepare(
          `select k.* from cards k join curriculums c on c.id = k.curriculum_id
            where k.id = ?1 and c.audience is not null`,
        )
        .bind(id)
        .first<Card>();
      if (!card) return fail(404, 'no such card');
      if (card.unlocked_on === null) return fail(409, 'that card is still locked');

      const now = new Date();
      await db.batch(answerWrites(db, card, button.rating, now, localDay(now)));
      return json({ ok: true });
    }

    return fail(404, 'no such endpoint');
  } catch (error) {
    return fail(500, error instanceof Error ? error.message : 'failed');
  }
}
