// The Teaching page's data (his word, 29 Dec 2026): GET and POST
// /work/api/teaching. The lessons, notes, exercises and results are in D1
// (migration 0048); who the students are, which classes were held and what
// they pay is Ohana's, asked each time and never stored (worker/teaching-rpc.ts).
//
// Marking a class held in Ohana is what moves the lesson on, so it is tapped
// once and there is nothing here to tap. When Ohana doesn't answer the page
// says so and still shows the lessons.
//
// Children's names and work: nothing of a body or an answer is ever logged.

import type { D1Database } from './db';
import type { TeachingRpc, TeachingStudent } from './teaching-rpc';
import { EXERCISE_KINDS, readExercise, type ExerciseKind } from '../lib/teaching';

const TIMEOUT_MS = 6000;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = (v: unknown): v is string => typeof v === 'string' && DAY.test(v);
const id = (v: unknown): string | null => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(v) ? v : null);
const count = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;

/** The words, trimmed; null when they are too long or not words, so nothing is cut short unseen. */
const words = (v: unknown, max: number): string | null => {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string' || v.length > max) return null;
  return v.trim();
};

function list(raw: string): string[] {
  try {
    const got: unknown = JSON.parse(raw);
    return Array.isArray(got) ? got.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function student(s: TeachingStudent): boolean {
  return (
    !!s && id(s.id) !== null && typeof s.name === 'string' && s.name !== '' && count(s.held) &&
    Array.isArray(s.classes) && s.classes.every((c) => id(c?.id) !== null && day(c.date) && ['open', 'held', 'skipped'].includes(c.status)) &&
    Array.isArray(s.upcoming) && s.upcoming.every((u) => day(u?.date)) &&
    (!s.payment || (count(s.payment.classes) && (s.payment.due === null || day(s.payment.due)) && (s.payment.cents === null || count(s.payment.cents))))
  );
}

/** Ohana's students, or null when it didn't answer or answered wrongly. */
export async function readStudents(rpc: TeachingRpc | undefined, ms = TIMEOUT_MS): Promise<TeachingStudent[] | null> {
  if (!rpc) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const late = new Promise<never>((_, no) => {
      timer = setTimeout(() => no(new Error('late')), ms);
    });
    const got = await Promise.race([Promise.resolve().then(() => rpc.read()), late]);
    return Array.isArray(got?.students) && got.students.every(student) ? got.students : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface Row { [column: string]: unknown }

async function read(db: D1Database, rpc: TeachingRpc | undefined): Promise<Response> {
  const all = async (sql: string) => (await db.prepare(sql).all<Row>()).results;
  const [students, plans, lessons, notes, exercises, results] = await Promise.all([
    readStudents(rpc),
    all('SELECT * FROM teaching_plans ORDER BY position, student'),
    all('SELECT * FROM teaching_lessons ORDER BY student, position'),
    all('SELECT * FROM teaching_notes ORDER BY updated_at'),
    all('SELECT * FROM teaching_exercises WHERE dropped = 0 ORDER BY student, position, title'),
    all('SELECT * FROM teaching_results ORDER BY at DESC LIMIT 1000'),
  ]);
  const mine = (rows: Row[], who: unknown) => rows.filter((r) => r.student === who).map(({ student: _, ...rest }) => rest);
  return json({
    ohana: students !== null,
    students: students ?? [],
    plans: plans.map((p) => ({
      student: p.student,
      aim: p.aim,
      notes: list(p.notes as string),
      lessons: mine(lessons, p.student).map((l) => ({ ...l, steps: list(l.steps as string) })),
      done: mine(notes, p.student).map((n) => ({ ...n, again: n.again === 1 })),
      exercises: mine(exercises, p.student),
      results: mine(results, p.student),
    })),
  });
}

/** GET and POST /work/api/teaching. The caller has already checked who asks. */
export async function teachingApi(request: Request, db: D1Database | undefined, rpc: TeachingRpc | undefined): Promise<Response> {
  if (!db) return json({ error: 'No database' }, 503);
  if (request.method === 'GET') return read(db, rpc);
  if (request.method !== 'POST') return json({ error: 'GET or POST' }, 405);

  const body = (await request.json().catch(() => null)) as Row | null;
  if (!body || typeof body !== 'object') return json({ error: 'Not saved: nothing was sent' }, 400);
  const now = new Date().toISOString();
  const one = (sql: string, ...v: unknown[]) => db.prepare(sql).bind(...v).first<Row>();
  const who = id(body.student);
  const plan = who && (await one('SELECT 1 AS hit FROM teaching_plans WHERE student = ?1', who));

  if (body.action === 'note') {
    const cls = id(body.class_id);
    const [did, homework, next] = [words(body.did, 4000), words(body.homework, 2000), words(body.next, 2000)];
    if (!plan || !cls) return json({ error: 'Which class?' }, 400);
    if (did === null || homework === null || next === null) return json({ error: 'That note is too long' }, 400);
    await db
      .prepare(
        `INSERT INTO teaching_notes (class_id, student, did, homework, next, again, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
         ON CONFLICT (class_id) DO UPDATE SET did = excluded.did, homework = excluded.homework, next = excluded.next, again = excluded.again, updated_at = excluded.updated_at
         WHERE teaching_notes.student = excluded.student`,
      )
      .bind(cls, who, did, homework, next, body.again === true ? 1 : 0, now)
      .run();
    return json({ saved: cls });
  }

  if (body.action === 'lesson') {
    const key = id(body.id);
    const [title, text] = [words(body.title, 300), words(body.text, 4000)];
    const steps = Array.isArray(body.steps) ? body.steps.map((s) => words(s, 1000)) : null;
    if (!key || !(await one('SELECT 1 AS hit FROM teaching_lessons WHERE id = ?1', key))) return json({ error: 'No such lesson' }, 404);
    if (!title || text === null || !steps || steps.length > 30 || steps.includes(null)) return json({ error: 'A lesson needs a title, and its steps on lines of their own' }, 400);
    await db.prepare('UPDATE teaching_lessons SET title = ?2, text = ?3, steps = ?4 WHERE id = ?1').bind(key, title, text, JSON.stringify(steps.filter(Boolean))).run();
    return json({ saved: key });
  }

  if (body.action === 'exercise') {
    const kind = (EXERCISE_KINDS as readonly unknown[]).includes(body.kind) ? (body.kind as ExerciseKind) : null;
    const [title, text] = [words(body.title, 200), words(body.body, 20_000)];
    const lesson = body.lesson === null || body.lesson === undefined || body.lesson === '' ? null : id(body.lesson);
    if (!plan || !kind || !title || !text) return json({ error: 'An exercise needs a kind, a name and its words' }, 400);
    if (body.lesson && !(lesson && (await one('SELECT 1 AS hit FROM teaching_lessons WHERE id = ?1 AND student = ?2', lesson, who)))) return json({ error: 'No such lesson' }, 404);
    const got = readExercise(kind, text);
    if ('error' in got) return json({ error: got.error }, 400);
    if (body.id !== undefined && body.id !== null) {
      const key = id(body.id);
      if (!key || !(await one('SELECT 1 AS hit FROM teaching_exercises WHERE id = ?1 AND student = ?2', key, who))) return json({ error: 'No such exercise' }, 404);
      await db.prepare('UPDATE teaching_exercises SET lesson = ?2, kind = ?3, title = ?4, body = ?5 WHERE id = ?1').bind(key, lesson, kind, title, text).run();
      return json({ saved: key });
    }
    const key = crypto.randomUUID();
    await db
      .prepare('INSERT INTO teaching_exercises (id, student, lesson, kind, title, body, position) VALUES (?1, ?2, ?3, ?4, ?5, ?6, (SELECT COALESCE(MAX(position), -1) + 1 FROM teaching_exercises WHERE student = ?2))')
      .bind(key, who, lesson, kind, title, text)
      .run();
    return json({ saved: key });
  }

  if (body.action === 'drop' || body.action === 'restore') {
    const key = id(body.id);
    if (!key || !(await one('SELECT 1 AS hit FROM teaching_exercises WHERE id = ?1', key))) return json({ error: 'No such exercise' }, 404);
    await db.prepare('UPDATE teaching_exercises SET dropped = ?2 WHERE id = ?1').bind(key, body.action === 'drop' ? 1 : 0).run();
    return json({ saved: key });
  }

  // The page names each result, so one sent twice is one.
  if (body.action === 'result') {
    const [key, exercise] = [id(body.id), id(body.exercise)];
    const text = words(body.text, 50_000);
    const { score = null, of = null } = body;
    if (!key || !plan || !exercise || !(await one('SELECT 1 AS hit FROM teaching_exercises WHERE id = ?1 AND student = ?2', exercise, who))) return json({ error: 'No such exercise' }, 404);
    if (text === null) return json({ error: 'That is too long to keep' }, 400);
    if ((score === null) !== (of === null) || (score !== null && !(count(score) && count(of) && score <= of))) return json({ error: 'That score can’t be right' }, 400);
    await db
      .prepare('INSERT INTO teaching_results (id, student, exercise, score, of, text, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT (id) DO UPDATE SET score = excluded.score, of = excluded.of, text = excluded.text WHERE teaching_results.student = excluded.student')
      .bind(key, who, exercise, score, of, text, now)
      .run();
    return json({ saved: key });
  }
  if (body.action === 'forget') {
    const key = id(body.id);
    if (!key) return json({ error: 'Which result?' }, 400);
    await db.prepare('DELETE FROM teaching_results WHERE id = ?1').bind(key).run();
    return json({ saved: key });
  }
  return json({ error: 'Unknown action' }, 400);
}
