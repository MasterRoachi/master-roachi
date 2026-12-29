'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EXERCISE_KINDS, KIND_HELP, KIND_NAMES, lessonsTaken, stepTime, type ExerciseKind } from '@/lib/teaching';
import type { TaughtClass, TeachingStudent } from '@/worker/teaching-rpc';
import ui from '../ui.module.css';
import Player, { type Result } from './Player';
import styles from './teaching.module.css';

// ONE STUDENT AT A TIME, FOUR TABS. The lesson tab is the one open during a
// class: the next lesson with its steps to follow, and the exercises, which go
// full screen for the student. Money and notes about a student are on tabs of
// their own, so neither is on a screen he is sharing.
//
// WHICH LESSON IS NEXT isn't kept anywhere: it is counted from the classes held
// in Ohana (lib/teaching.ts, lessonsTaken), so marking one held there moves it.

interface Lesson { id: string; title: string; text: string; steps: string[] }
interface Note { class_id: string; did: string; homework: string; next: string; again: boolean }
interface ExerciseRow { id: string; lesson: string | null; kind: ExerciseKind; title: string; body: string }
interface SavedResult { id: string; exercise: string; score: number | null; of: number | null; text: string; at: string }
interface Plan { student: string; aim: string; notes: string[]; lessons: Lesson[]; done: Note[]; exercises: ExerciseRow[]; results: SavedResult[] }
interface Data { ohana: boolean; students: TeachingStudent[]; plans: Plan[] }

type Tab = 'lesson' | 'plan' | 'notes' | 'progress';
const TABS: Array<{ id: Tab; name: string }> = [
  { id: 'lesson', name: 'Lesson' },
  { id: 'plan', name: 'Full plan' },
  { id: 'notes', name: 'Notes' },
  { id: 'progress', name: 'Progress' },
];

const OHANA = 'https://ohana.masterroachi.com/';
const ZONE = 'Africa/Johannesburg';
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: ZONE });

function dayName(date: string, now: string): string {
  if (date === now) return 'Today';
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
}
const shortDay = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const timeOf = (starts: string | null) =>
  starts && starts.includes('T') ? new Date(starts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: ZONE }) : null;
const money = (cents: number, currency: string | null) =>
  new Intl.NumberFormat('en-ZA', { style: 'currency', currency: currency ?? 'ZAR', currencyDisplay: 'narrowSymbol', minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
/** The time now, for timers started by a tap. */
const clockNow = () => Date.now();
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

type Send = (body: Record<string, unknown>) => Promise<string | null>;

export default function Teaching() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [who, setWho] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('lesson');

  const load = useCallback(async () => {
    try {
      const r = await fetch('/work/api/teaching', { cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      setData((await r.json()) as Data);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the first read.
    void load();
    // Back from Ohana, where the class was just marked: the lesson has moved.
    const back = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [load]);

  const send: Send = async (body) => {
    try {
      const r = await fetch('/work/api/teaching', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) return ((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? `Not saved (${r.status})`;
    } catch {
      return 'Not saved: no connection';
    }
    await load();
    return null;
  };

  if (!data) return <p className={ui.empty}>{failed ? 'The lessons didn’t load. Try again in a moment.' : 'Loading the lessons…'}</p>;
  if (!data.plans.length) return <p className={ui.empty}>No students here yet.</p>;

  const plan = data.plans.find((p) => p.student === who) ?? data.plans[0];
  const student = data.students.find((s) => s.id === plan.student) ?? null;

  return (
    <div className={styles.page}>
      <div className={styles.bar}>
        <nav className={ui.tabs} aria-label="Which student">
          {data.plans.map((p, i) => (
            <button key={p.student} type="button" className={ui.tab} aria-pressed={p === plan} onClick={() => setWho(p.student)}>
              {data.students.find((s) => s.id === p.student)?.name ?? `Student ${i + 1}`}
            </button>
          ))}
        </nav>
        <nav className={styles.sections} aria-label="What to show">
          {TABS.map((t) => (
            <button key={t.id} type="button" className={styles.section} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
              {t.name}
            </button>
          ))}
        </nav>
      </div>
      {!data.ohana && <p className={styles.warn} role="status">Ohana didn’t answer, so names, classes and payments are missing, and the lesson shown is the first one. Try again in a moment.</p>}
      {failed && <p className={styles.warn} role="status">This may be out of date: it didn’t load again just now.</p>}
      <OneStudent key={plan.student} plan={plan} student={student} tab={tab} setTab={setTab} send={send} />
    </div>
  );
}

function OneStudent({ plan, student, tab, setTab, send }: { plan: Plan; student: TeachingStudent | null; tab: Tab; setTab: (t: Tab) => void; send: Send }) {
  const now = today();
  const classes = student?.classes ?? [];
  const taken = lessonsTaken(classes, new Set(plan.done.filter((n) => n.again).map((n) => n.class_id)));
  const next = plan.lessons[taken.next] ?? null;
  const open = classes.find((c) => c.status === 'open' && c.date === now) ?? null;
  const missed = classes.filter((c) => c.status === 'open' && c.date < now);
  const coming = [...(open ? [{ date: open.date, starts: open.starts }] : []), ...(student?.upcoming ?? [])];
  const [chosen, setChosen] = useState<string | null>(null);

  return (
    <>
      {/* Kept on the page under the other tabs, so a running exercise isn't lost by a look at the plan. */}
      <div hidden={tab !== 'lesson'} className={styles.page}>
        {missed.length > 0 && (
          <p className={styles.warn}>
            {missed.length === 1 ? `The class on ${shortDay(missed[0].date)} isn’t` : `${missed.length} classes aren’t`} marked held or skipped yet, so this may be a lesson behind.{' '}
            <a href={OHANA}>Mark it in Ohana</a>
          </p>
        )}
        {next ? (
          <LessonNow key={`lesson:${next.id}`} lesson={next} n={taken.next + 1} of={plan.lessons.length} when={coming[0] ?? null} now={now} last={lastNote(plan, classes)} />
        ) : (
          <section className={ui.panel}>
            <h2 className={ui.title}>Every lesson in the plan is done</h2>
          </section>
        )}
        <Exercises key={`exercises:${next?.id ?? 'done'}`} plan={plan} lesson={next} chosen={chosen} setChosen={setChosen} send={send} />
      </div>
      {tab === 'plan' && (
        <FullPlan
          plan={plan}
          taken={taken}
          classes={classes}
          coming={coming.map((c) => c.date)}
          send={send}
          play={(e) => {
            setChosen(e);
            setTab('lesson');
          }}
        />
      )}
      {tab === 'notes' && <Notes plan={plan} classes={classes} taken={taken} now={now} send={send} />}
      {tab === 'progress' && <Progress plan={plan} student={student} next={taken.next} now={now} send={send} />}
    </>
  );
}

/** What the last class held said to do next, for the top of this one. */
function lastNote(plan: Plan, classes: TaughtClass[]): Note | null {
  const held = classes.filter((c) => c.status === 'held').at(-1);
  const note = held && plan.done.find((n) => n.class_id === held.id);
  return note && (note.homework || note.next) ? note : null;
}

interface Run { step: number | null; since: number; done: number[] }

function LessonNow({ lesson, n, of, when, now, last }: { lesson: Lesson; n: number; of: number; when: { date: string; starts: string | null } | null; now: string; last: Note | null }) {
  // Kept on this device by lesson and day, so a reload in class loses nothing.
  const key = `teaching:${lesson.id}:${now}`;
  const [run, setRun] = useState<Run>(() => {
    try {
      return (JSON.parse(localStorage.getItem(key) ?? 'null') as Run | null) ?? { step: null, since: 0, done: [] };
    } catch {
      return { step: null, since: 0, done: [] };
    }
  });
  const [clock, setClock] = useState(() => clockNow());
  useEffect(() => {
    if (run.step === null) return;
    const t = setInterval(() => setClock(clockNow()), 1000);
    return () => clearInterval(t);
  }, [run.step]);

  const keep = (r: Run) => {
    setRun(r);
    setClock(clockNow());
    try {
      localStorage.setItem(key, JSON.stringify(r));
    } catch {
      // No room or not allowed: the steps still work until the page is closed.
    }
  };
  const start = (step: number) => keep({ ...run, step, since: clockNow(), done: run.done.filter((d) => d !== step) });
  const tick = (step: number) => {
    if (run.done.includes(step)) return keep({ ...run, done: run.done.filter((d) => d !== step) });
    const done = [...run.done, step];
    // Finishing the one being timed starts the next.
    if (run.step !== step) return keep({ ...run, done });
    const after = lesson.steps.findIndex((_, i) => i > step && !done.includes(i));
    keep(after < 0 ? { step: null, since: 0, done } : { step: after, since: clockNow(), done });
  };

  return (
    <section className={ui.panel} aria-label="The next lesson">
      <p className={ui.head}>
        <span>{when ? [dayName(when.date, now), timeOf(when.starts)].filter(Boolean).join(', ') : 'Next lesson'}</span>
        <span>Lesson {n} of {of}</span>
      </p>
      <h2 className={ui.title}>{lesson.title}</h2>
      {lesson.text && <p className={styles.text}>{lesson.text}</p>}
      {last?.homework && <p className={styles.text}><strong>Homework to look at:</strong> {last.homework}</p>}
      {last?.next && <p className={styles.text}><strong>You said to do next:</strong> {last.next}</p>}
      {lesson.steps.length > 0 && (
        <ol className={styles.steps}>
          {lesson.steps.map((s, i) => {
            const { minutes, text } = stepTime(s);
            const on = run.step === i;
            const left = on && minutes !== null ? minutes * 60 - Math.max(0, Math.floor((clock - run.since) / 1000)) : null;
            return (
              <li key={i} className={on ? styles.stepOn : styles.step}>
                <label>
                  <input type="checkbox" checked={run.done.includes(i)} onChange={() => tick(i)} />
                  <span className={run.done.includes(i) ? styles.stepDone : undefined}>{text}</span>
                </label>
                {minutes !== null && (
                  <button type="button" className={styles.time} data-over={left !== null && left < 0} onClick={() => (on ? keep({ ...run, step: null }) : start(i))} aria-label={on ? `Stop the time for step ${i + 1}` : `Start ${minutes} minutes for step ${i + 1}`}>
                    {left === null ? `${minutes} min` : `${left < 0 ? '+' : ''}${Math.floor(Math.abs(left) / 60)}:${String(Math.abs(left) % 60).padStart(2, '0')}`}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {lesson.steps.some((s) => stepTime(s).minutes !== null) && run.step === null && !run.done.length && (
        <p>
          <button type="button" className={ui.primary} onClick={() => start(0)}>Start the class</button>
        </p>
      )}
    </section>
  );
}

function Exercises({ plan, lesson, chosen, setChosen, send }: { plan: Plan; lesson: Lesson | null; chosen: string | null; setChosen: (id: string | null) => void; send: Send }) {
  const [editing, setEditing] = useState<ExerciseRow | 'new' | null>(null);
  const [dropped, setDropped] = useState<ExerciseRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const here = plan.exercises.filter((e) => e.lesson === lesson?.id);
  const any = plan.exercises.filter((e) => e.lesson === null);
  const on = plan.exercises.find((e) => e.id === chosen) ?? here[0] ?? any[0] ?? null;
  // One opened from the plan, of another lesson, is listed while it is open.
  const other = on && !here.includes(on) && !any.includes(on) ? [on] : [];

  const pills = (list: ExerciseRow[]) =>
    list.map((e) => (
      <button
        key={e.id}
        type="button"
        className={ui.tab}
        aria-pressed={e === on}
        onClick={() => {
          setChosen(e.id);
          setEditing(null);
        }}
      >
        {e.title}
      </button>
    ));

  return (
    <section className={styles.exercises} aria-label="Exercises">
      <div className={styles.lists}>
        {here.length > 0 && <div className={styles.pick}><h3>For this lesson</h3><div className={ui.tabs}>{pills(here)}</div></div>}
        {other.length > 0 && <div className={styles.pick}><h3>From another lesson</h3><div className={ui.tabs}>{pills(other)}</div></div>}
        {any.length > 0 && <div className={styles.pick}><h3>Any time</h3><div className={ui.tabs}>{pills(any)}</div></div>}
      </div>
      {error && <p className={styles.bad} role="alert">{error}</p>}
      {dropped && (
        <p className={ui.muted}>
          “{dropped.title}” is off the list.{' '}
          <button type="button" className={ui.quiet} onClick={async () => { setError(await send({ action: 'restore', id: dropped.id })); setDropped(null); }}>Bring it back</button>
        </p>
      )}
      {editing ? (
        <ExerciseForm
          key={editing === 'new' ? 'new' : editing.id}
          plan={plan}
          exercise={editing === 'new' ? { id: '', lesson: lesson?.id ?? null, kind: 'choice', title: '', body: '' } : editing}
          send={send}
          done={() => setEditing(null)}
          drop={editing === 'new' ? null : async () => {
            const problem = await send({ action: 'drop', id: editing.id });
            setError(problem);
            if (!problem) { setDropped(editing); setEditing(null); }
          }}
        />
      ) : (
        <>
          {/* Its words are in the key: one just edited starts afresh. */}
          {on && <Player key={`${on.id}:${on.kind}:${on.body}`} exercise={on} save={(r: Result) => send({ action: 'result', student: plan.student, exercise: on.id, ...r })} />}
          <div className={styles.actions}>
            {on && <button type="button" className={ui.button} onClick={() => setEditing(on)}>Edit this one</button>}
            <button type="button" className={ui.button} onClick={() => setEditing('new')}>Add an exercise</button>
          </div>
        </>
      )}
    </section>
  );
}

function ExerciseForm({ plan, exercise, send, done, drop }: { plan: Plan; exercise: ExerciseRow; send: Send; done: () => void; drop: (() => Promise<void>) | null }) {
  const [v, setV] = useState(exercise);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const problem = await send({ action: 'exercise', student: plan.student, id: v.id || null, lesson: v.lesson, kind: v.kind, title: v.title, body: v.body });
    setBusy(false);
    if (problem) setError(problem);
    else done();
  };
  return (
    <form className={`${ui.panel} ${styles.form}`} onSubmit={submit}>
      <label>Name<input className={ui.field} value={v.title} maxLength={200} required onChange={(e) => setV({ ...v, title: e.target.value })} /></label>
      <label>Kind
        <select className={ui.field} value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value as ExerciseKind })}>
          {EXERCISE_KINDS.map((k) => <option key={k} value={k}>{KIND_NAMES[k]}</option>)}
        </select>
      </label>
      <label>Lesson
        <select className={ui.field} value={v.lesson ?? ''} onChange={(e) => setV({ ...v, lesson: e.target.value || null })}>
          <option value="">Any time</option>
          {plan.lessons.map((l, i) => <option key={l.id} value={l.id}>{i + 1}. {l.title}</option>)}
        </select>
      </label>
      <label>What it says
        <span className={ui.muted}>{KIND_HELP[v.kind]}</span>
        <textarea className={ui.field} value={v.body} rows={12} maxLength={20000} required onChange={(e) => setV({ ...v, body: e.target.value })} />
      </label>
      {error && <p className={styles.bad} role="alert">{error}</p>}
      <div className={styles.actions}>
        <button type="submit" className={ui.primary} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className={ui.quiet} onClick={done}>Cancel</button>
        {drop && <button type="button" className={ui.quiet} onClick={() => void drop()}>Take it off the list</button>}
      </div>
    </form>
  );
}

type Taken = ReturnType<typeof lessonsTaken>;

function FullPlan({ plan, taken, classes, coming, send, play }: { plan: Plan; taken: Taken; classes: TaughtClass[]; coming: string[]; send: Send; play: (id: string) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <>
      <section className={ui.panel}>
        <h2 className={ui.head}>The aim</h2>
        <p className={styles.text}>{plan.aim}</p>
      </section>
      <section className={ui.panel}>
        <h2 className={ui.head}><span>Every lesson</span><span>{Math.min(taken.next, plan.lessons.length)} of {plan.lessons.length} done</span></h2>
        <ol className={styles.plan}>
          {plan.lessons.map((l, i) => {
            const held = classes.filter((c) => taken.of.get(c.id) === i).map((c) => shortDay(c.date));
            const date = i < taken.next ? held.join(', ') : coming[i - taken.next] ? shortDay(coming[i - taken.next]) : '';
            const its = plan.exercises.filter((e) => e.lesson === l.id);
            return (
              <li key={l.id}>
                <details open={i === taken.next || undefined}>
                  <summary>
                    <span className={styles.n}>{i + 1}</span>
                    <span className={i < taken.next ? styles.stepDone : undefined}>{l.title}</span>
                    <span className={i === taken.next ? ui.chipAccent : styles.date}>{i === taken.next ? `Next${date ? `, ${date}` : ''}` : date}</span>
                  </summary>
                  {editing === l.id ? (
                    <LessonForm lesson={l} send={send} done={() => setEditing(null)} />
                  ) : (
                    <div className={styles.inside}>
                      {l.text && <p className={styles.text}>{l.text}</p>}
                      {l.steps.length > 0 && <ul>{l.steps.map((s, k) => <li key={k}>{s}</li>)}</ul>}
                      <div className={ui.tabs}>
                        {its.map((e) => <button key={e.id} type="button" className={ui.tab} onClick={() => play(e.id)}>{e.title}</button>)}
                      </div>
                      <p><button type="button" className={ui.button} onClick={() => setEditing(l.id)}>Edit this lesson</button></p>
                    </div>
                  )}
                </details>
              </li>
            );
          })}
        </ol>
        {coming.length > 0 && <p className={ui.muted}>Dates still to come are from the calendar and move when a class is skipped.</p>}
      </section>
      {plan.notes.length > 0 && (
        <section className={ui.panel}>
          <h2 className={ui.head}>Worth knowing</h2>
          <ul className={styles.know}>{plan.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
        </section>
      )}
    </>
  );
}

function LessonForm({ lesson, send, done }: { lesson: Lesson; send: Send; done: () => void }) {
  const [title, setTitle] = useState(lesson.title);
  const [text, setText] = useState(lesson.text);
  const [steps, setSteps] = useState(lesson.steps.join('\n'));
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className={`${styles.inside} ${styles.form}`}
      onSubmit={async (e) => {
        e.preventDefault();
        const problem = await send({ action: 'lesson', id: lesson.id, title, text, steps: steps.split('\n') });
        if (problem) setError(problem);
        else done();
      }}
    >
      <label>Title<input className={ui.field} value={title} maxLength={300} required onChange={(e) => setTitle(e.target.value)} /></label>
      <label>About it<textarea className={ui.field} value={text} rows={3} maxLength={4000} onChange={(e) => setText(e.target.value)} /></label>
      <label>Steps, one a line<span className={ui.muted}>Begin one with “15 min:” to give it a timer.</span><textarea className={ui.field} value={steps} rows={7} onChange={(e) => setSteps(e.target.value)} /></label>
      {error && <p className={styles.bad} role="alert">{error}</p>}
      <div className={styles.actions}>
        <button type="submit" className={ui.primary}>Save</button>
        <button type="button" className={ui.quiet} onClick={done}>Cancel</button>
      </div>
    </form>
  );
}

function Notes({ plan, classes, taken, now, send }: { plan: Plan; classes: TaughtClass[]; taken: Taken; now: string; send: Send }) {
  const past = classes.filter((c) => c.date <= now && c.status !== 'skipped').reverse();
  const [cls, setCls] = useState<string | null>(null);
  const on = past.find((c) => c.id === cls) ?? past[0] ?? null;
  const lessonOf = (c: TaughtClass) => plan.lessons[taken.of.get(c.id) ?? (c.status === 'open' ? taken.next : -1)] ?? null;
  if (!on) return <section className={ui.panel}><p className={ui.empty}>After the first class you can write here what you did, the homework and what comes next.</p></section>;
  const written = past.filter((c) => c !== on && plan.done.some((n) => n.class_id === c.id && (n.did || n.homework || n.next)));
  return (
    <>
      <NoteForm
        key={on.id}
        note={plan.done.find((n) => n.class_id === on.id) ?? null}
        title={`${dayName(on.date, now)}${lessonOf(on) ? `: ${lessonOf(on)!.title}` : ''}`}
        save={(v) => send({ action: 'note', student: plan.student, class_id: on.id, ...v })}
      />
      {past.length > 1 && (
        <label className={styles.which}>Another class
          <select className={ui.field} value={on.id} onChange={(e) => setCls(e.target.value)}>
            {past.map((c) => <option key={c.id} value={c.id}>{shortDay(c.date)}{lessonOf(c) ? `: ${lessonOf(c)!.title}` : ''}</option>)}
          </select>
        </label>
      )}
      {written.length > 0 && (
        <section className={ui.panel}>
          <h2 className={ui.head}>Earlier</h2>
          {written.map((c) => {
            const n = plan.done.find((x) => x.class_id === c.id)!;
            return (
              <article key={c.id} className={styles.old}>
                <h3>{shortDay(c.date)}{lessonOf(c) ? `: ${lessonOf(c)!.title}` : ''}</h3>
                {n.did && <p>{n.did}</p>}
                {n.homework && <p><strong>Homework:</strong> {n.homework}</p>}
                {n.next && <p><strong>Next:</strong> {n.next}</p>}
              </article>
            );
          })}
        </section>
      )}
    </>
  );
}

function NoteForm({ note, title, save }: { note: Note | null; title: string; save: (v: Omit<Note, 'class_id'>) => Promise<string | null> }) {
  const [v, setV] = useState({ did: note?.did ?? '', homework: note?.homework ?? '', next: note?.next ?? '', again: note?.again ?? false });
  const [said, setSaid] = useState<{ bad: boolean; text: string } | null>(null);
  const set = (part: Partial<typeof v>) => {
    setV({ ...v, ...part });
    setSaid(null);
  };
  return (
    <form
      className={`${ui.panel} ${styles.form}`}
      onSubmit={async (e) => {
        e.preventDefault();
        const problem = await save(v);
        setSaid({ bad: !!problem, text: problem ?? 'Saved' });
      }}
    >
      <h2 className={ui.head}>{title}</h2>
      <label>What you did<textarea className={ui.field} rows={4} maxLength={4000} value={v.did} onChange={(e) => set({ did: e.target.value })} /></label>
      <label>Homework<textarea className={ui.field} rows={2} maxLength={2000} value={v.homework} onChange={(e) => set({ homework: e.target.value })} /></label>
      <label>What’s next<textarea className={ui.field} rows={2} maxLength={2000} value={v.next} onChange={(e) => set({ next: e.target.value })} /></label>
      <label className={styles.check}><input type="checkbox" checked={v.again} onChange={(e) => set({ again: e.target.checked })} /> We didn’t finish: stay on this lesson next time</label>
      <div className={styles.actions}>
        <button type="submit" className={ui.primary}>Save the note</button>
        {said && <span className={said.bad ? styles.bad : styles.ok} role="status">{said.text}</span>}
      </div>
    </form>
  );
}

function Progress({ plan, student, next, now, send }: { plan: Plan; student: TeachingStudent | null; next: number; now: string; send: Send }) {
  const [error, setError] = useState<string | null>(null);
  const done = Math.min(next, plan.lessons.length);
  const skipped = student?.classes.filter((c) => c.status === 'skipped').length ?? 0;
  const pay = student?.payment ?? null;
  // When a lot runs out, as the calendar stands.
  const out = pay?.kind === 'lot' && student ? (pay.classes === 0 ? 'now' : student.upcoming[pay.classes - 1]?.date) : null;
  const scored = plan.exercises.filter((e) => e.kind === 'score').flatMap((e) => {
    const mine = plan.results.filter((r) => r.exercise === e.id && r.score !== null);
    return mine.length > 1 ? [{ e, first: mine.at(-1)!, last: mine[0] }] : [];
  });
  return (
    <>
      <div className={styles.tiles}>
        <section className={ui.panel}>
          <h2 className={ui.head}>Lessons</h2>
          <p className={ui.figure}>{done} of {plan.lessons.length}</p>
          <progress className={styles.meter} value={done} max={plan.lessons.length || 1} aria-label="Lessons done" />
        </section>
        {student && (
          <section className={ui.panel}>
            <h2 className={ui.head}>Classes</h2>
            <p className={ui.figure}>{student.every === null ? student.held : `${student.used} of ${student.every}`}</p>
            <p className={ui.muted}>{student.every === null ? 'held' : 'used of the ones paid for'}{skipped ? `, ${skipped} skipped` : ''}</p>
          </section>
        )}
        {pay && (
          <section className={ui.panel}>
            <h2 className={ui.head}>Next payment</h2>
            {pay.cents !== null && <p className={ui.figure}>{money(pay.cents, pay.currency)}</p>}
            <p className={ui.muted}>
              {pay.kind === 'invoice'
                ? `For ${plural(pay.classes, 'class', 'classes')} so far${pay.due ? `. The invoice goes out on ${shortDay(pay.due)}` : ''}`
                : `${plural(pay.classes, 'class', 'classes')} left${out === 'now' ? ': the next lot is due' : out ? `. The last one is on ${shortDay(out)}, if none is skipped` : ''}`}
            </p>
            <p><a href={OHANA}>Open Ohana</a></p>
          </section>
        )}
      </div>
      {scored.length > 0 && (
        <section className={ui.panel}>
          <h2 className={ui.head}>First and latest</h2>
          {scored.map(({ e, first, last }) => (
            <div key={e.id} className={styles.old}>
              <h3>{e.title} {first.score} then {last.score}, of {last.of}</h3>
              <p>{first.text}</p>
              <p>{last.text}</p>
            </div>
          ))}
        </section>
      )}
      <section className={ui.panel}>
        <h2 className={ui.head}>Exercises done</h2>
        {error && <p className={styles.bad} role="alert">{error}</p>}
        {plan.results.length === 0 && <p className={ui.empty}>None yet. Each one finished on the Lesson tab is kept here.</p>}
        {plan.results.slice(0, 40).map((r) => {
          const at = new Date(r.at).toLocaleDateString('en-CA', { timeZone: ZONE });
          return (
            <details key={r.id} className={styles.result}>
              <summary>
                <span>{plan.exercises.find((e) => e.id === r.exercise)?.title ?? 'One taken off the list'}</span>
                <span className={styles.date}>{r.score !== null ? `${r.score} of ${r.of}, ` : ''}{at === now ? 'today' : shortDay(at)}</span>
              </summary>
              {r.text && <p className={styles.written}>{r.text}</p>}
              <button type="button" className={ui.quiet} onClick={async () => setError(await send({ action: 'forget', id: r.id }))}>Remove this result</button>
            </details>
          );
        })}
      </section>
    </>
  );
}
