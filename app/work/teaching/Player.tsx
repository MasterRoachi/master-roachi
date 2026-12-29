'use client';

import { useEffect, useRef, useState } from 'react';
import { KIND_NAMES, mixed, readExercise, sameWords, wordCount, type Exercise, type ExerciseKind } from '@/lib/teaching';
import ui from '../ui.module.css';
import styles from './teaching.module.css';

// THE EXERCISE PANEL, which goes full screen for the student (his word, 29 Dec
// 2026). Only the exercise is ever in it: no note, no other student, no money.
// Where a browser can't give a panel the whole screen (an iPhone), it fills the
// page instead.

export interface Result { id: string; score: number | null; of: number | null; text: string }
type Finish = (r: Omit<Result, 'id'>) => void;
type Of<K extends ExerciseKind> = Extract<Exercise, { kind: K }>;

export default function Player({ exercise, save }: { exercise: { id: string; kind: ExerciseKind; title: string; body: string }; save: (r: Result) => Promise<string | null> }) {
  const box = useRef<HTMLElement>(null);
  const [full, setFull] = useState<false | 'screen' | 'page'>(false);
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState<{ bad: boolean; text: string; again?: Result } | null>(null);
  const got = readExercise(exercise.kind, exercise.body);

  useEffect(() => {
    const change = () => setFull(document.fullscreenElement === box.current && box.current ? 'screen' : false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setFull((f) => (f === 'page' ? false : f));
    document.addEventListener('fullscreenchange', change);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('fullscreenchange', change);
      document.removeEventListener('keydown', esc);
    };
  }, []);

  const flip = async () => {
    if (full === 'screen') return void document.exitFullscreen();
    if (full === 'page') return setFull(false);
    try {
      if (!box.current?.requestFullscreen) throw new Error('none');
      await box.current.requestFullscreen();
    } catch {
      setFull('page');
    }
  };

  const keep = async (r: Result) => {
    setSaid({ bad: false, text: 'Saving…' });
    const problem = await save(r);
    setSaid(problem ? { bad: true, text: problem, again: r } : { bad: false, text: 'Saved' });
  };
  const finish: Finish = (r) => void keep({ id: crypto.randomUUID(), ...r });

  return (
    <section ref={box} className={`${ui.panel} ${styles.player}`} data-full={full || undefined} aria-label={exercise.title}>
      <header className={styles.top}>
        <h2>{exercise.title}</h2>
        <span className={ui.muted}>{KIND_NAMES[exercise.kind]}</span>
        <button type="button" className={ui.button} onClick={() => void flip()}>{full ? 'Leave full screen' : 'Full screen'}</button>
      </header>
      <div className={styles.stage}>
        {'error' in got ? <p className={styles.bad}>This one can’t be read: {got.error}. Edit it below.</p> : <Play key={round} exercise={got} finish={finish} draft={`teaching:draft:${exercise.id}`} />}
      </div>
      <footer className={styles.actions}>
        <button type="button" className={ui.quiet} onClick={() => { setRound(round + 1); setSaid(null); }}>Start again</button>
        {said && <span className={said.bad ? styles.bad : styles.ok} role="status">{said.text}</span>}
        {said?.again && <button type="button" className={ui.button} onClick={() => void keep(said.again!)}>Save again</button>}
      </footer>
    </section>
  );
}

function Play({ exercise, finish, draft }: { exercise: Exercise; finish: Finish; draft: string }) {
  switch (exercise.kind) {
    case 'choice': return <Choice exercise={exercise} finish={finish} />;
    case 'gap': return <Gap exercise={exercise} finish={finish} />;
    case 'order': return <Order exercise={exercise} finish={finish} />;
    case 'listen': return <Listen exercise={exercise} finish={finish} />;
    case 'cards': return <Cards exercise={exercise} finish={finish} />;
    case 'write': return <Write exercise={exercise} finish={finish} draft={draft} />;
    case 'talk': return <Talk exercise={exercise} finish={finish} />;
    case 'score': return <Score exercise={exercise} finish={finish} />;
  }
}

const Tally = ({ right, of }: { right: number; of: number }) => <p className={styles.big}>{right} of {of}</p>;
const Where = ({ at, of }: { at: number; of: number }) => <p className={ui.muted}>{at + 1} of {of}</p>;

/** Steps through `of` things, counting the right ones, and says when it is done. */
function useRun(of: number, finish: Finish) {
  const [at, setAt] = useState(0);
  const [right, setRight] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const mark = (ok: boolean, what: string) => {
    if (ok) setRight(right + 1);
    else setWrong([...wrong, what]);
  };
  const next = () => {
    setAt(at + 1);
    if (at + 1 === of) finish({ score: right, of, text: wrong.length ? `To go over: ${wrong.join('; ')}` : '' });
  };
  return { at, right, mark, next, over: at >= of };
}

function Choice({ exercise, finish }: { exercise: Of<'choice'>; finish: Finish }) {
  const [questions] = useState(() => exercise.questions.map((q) => ({ ...q, answers: mixed(q.answers) })));
  const run = useRun(questions.length, finish);
  const [picked, setPicked] = useState<number | null>(null);
  if (run.over) return <Tally right={run.right} of={questions.length} />;
  const q = questions[run.at];
  return (
    <>
      <Where at={run.at} of={questions.length} />
      <p className={styles.ask}>{q.ask}</p>
      <div className={styles.answers}>
        {q.answers.map((a, i) => (
          <button key={i} type="button" className={styles.answer} data-mark={picked === null ? undefined : a.right ? 'right' : i === picked ? 'wrong' : undefined} disabled={picked !== null} onClick={() => { setPicked(i); run.mark(a.right, q.ask); }}>
            {a.text}{picked !== null && a.right && ' ✓'}{picked === i && !a.right && ' ✗'}
          </button>
        ))}
      </div>
      {picked !== null && <button type="button" className={ui.primary} onClick={() => { setPicked(null); run.next(); }}>Next</button>}
    </>
  );
}

function Gap({ exercise, finish }: { exercise: Of<'gap'>; finish: Finish }) {
  const run = useRun(exercise.lines.length, finish);
  const [typed, setTyped] = useState('');
  const [shown, setShown] = useState<boolean | null>(null);
  if (run.over) return <Tally right={run.right} of={exercise.lines.length} />;
  const l = exercise.lines[run.at];
  return (
    <form
      className={styles.stack}
      onSubmit={(e) => {
        e.preventDefault();
        if (shown !== null) {
          setShown(null);
          setTyped('');
          run.next();
        } else if (typed.trim()) {
          const ok = l.answers.some((a) => sameWords(typed, a));
          setShown(ok);
          run.mark(ok, `${l.before}${l.answers[0]}${l.after}`);
        }
      }}
    >
      <Where at={run.at} of={exercise.lines.length} />
      <p className={styles.ask}>
        {l.before}
        <input key={run.at} className={styles.gap} value={typed} readOnly={shown !== null} autoFocus={run.at > 0} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label="The missing words" size={Math.max(6, ...l.answers.map((a) => a.length + 2))} onChange={(e) => setTyped(e.target.value)} />
        {l.after}
      </p>
      {shown !== null && <p className={shown ? styles.ok : styles.bad} role="status">{shown ? 'Right' : `It is “${l.answers.join('” or “')}”`}</p>}
      <button type="submit" className={ui.primary} disabled={shown === null && !typed.trim()}>{shown === null ? 'Check' : 'Next'}</button>
    </form>
  );
}

function Order({ exercise, finish }: { exercise: Of<'order'>; finish: Finish }) {
  const [sets] = useState(() => exercise.sets.map((s) => ({ ...s, mixed: mixed(s.lines) })));
  const run = useRun(sets.length, finish);
  const [picked, setPicked] = useState<number[]>([]);
  if (run.over) return <Tally right={run.right} of={sets.length} />;
  const s = sets[run.at];
  const all = picked.length === s.lines.length;
  const ok = all && picked.every((p, i) => s.mixed[p] === s.lines[i]);
  const pick = (i: number) => {
    const next = [...picked, i];
    setPicked(next);
    if (next.length === s.lines.length) run.mark(next.every((p, k) => s.mixed[p] === s.lines[k]), s.ask);
  };
  return (
    <>
      <Where at={run.at} of={sets.length} />
      <p className={styles.ask}>{s.ask}</p>
      {picked.length > 0 && <ol className={styles.ordered}>{picked.map((p) => <li key={p}>{s.mixed[p]}</li>)}</ol>}
      <div className={styles.answers}>
        {s.mixed.map((l, i) => !picked.includes(i) && <button key={i} type="button" className={styles.answer} onClick={() => pick(i)}>{l}</button>)}
      </div>
      {!all && picked.length > 0 && <button type="button" className={ui.quiet} onClick={() => setPicked(picked.slice(0, -1))}>Undo the last one</button>}
      {all && (
        <>
          {ok ? <p className={styles.ok} role="status">Right</p> : <div role="status"><p className={styles.bad}>The order it was written in:</p><ol className={styles.ordered}>{s.lines.map((l, i) => <li key={i}>{l}</li>)}</ol></div>}
          <button type="button" className={ui.primary} onClick={() => { setPicked([]); run.next(); }}>Next</button>
        </>
      )}
    </>
  );
}

function Listen({ exercise, finish }: { exercise: Of<'listen'>; finish: Finish }) {
  // Each set twice, a word of it by chance each time.
  const [asked] = useState(() => mixed([...exercise.sets, ...exercise.sets]).map((set) => ({ set, word: mixed(set)[Math.floor(Math.random() * set.length)] })));
  const run = useRun(asked.length, finish);
  // He says the words himself where the device has no voice, or when he likes.
  const [byHim, setByHim] = useState(() => !('speechSynthesis' in window));
  const [picked, setPicked] = useState<string | null>(null);
  const [marked, setMarked] = useState(false);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  if (run.over) return <Tally right={run.right} of={asked.length} />;
  const { set, word } = asked[run.at];
  const say = () => {
    const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'));
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-GB';
    u.rate = 0.8;
    const voice = voices.find((v) => v.lang.startsWith('en-GB')) ?? voices[0];
    if (voice) u.voice = voice;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  };
  const next = () => {
    setPicked(null);
    setMarked(false);
    run.next();
  };
  const judge = (ok: boolean) => {
    run.mark(ok, set.join(' / '));
    setMarked(true);
  };
  return (
    <>
      <Where at={run.at} of={asked.length} />
      {byHim ? <p className={styles.ask}>Listen: which word is it?</p> : <button type="button" className={ui.primary} onClick={say}>Hear the word</button>}
      <div className={styles.answers}>
        {set.map((w) => (
          <button key={w} type="button" className={styles.answer} data-mark={picked === null ? undefined : byHim ? (w === picked ? 'picked' : undefined) : w === word ? 'right' : w === picked ? 'wrong' : undefined} disabled={picked !== null} onClick={() => { setPicked(w); if (!byHim) judge(w === word); }}>
            {w}
          </button>
        ))}
      </div>
      {byHim && picked !== null && !marked && (
        <div className={styles.actions}>
          <span>Was it “{picked}”?</span>
          <button type="button" className={ui.button} onClick={() => judge(true)}>Yes</button>
          <button type="button" className={ui.button} onClick={() => judge(false)}>No</button>
        </div>
      )}
      {marked && <button type="button" className={ui.primary} onClick={next}>Next</button>}
      {picked === null && 'speechSynthesis' in window && <button type="button" className={ui.quiet} onClick={() => setByHim(!byHim)}>{byHim ? 'Let the device say them' : 'I’ll say the words myself'}</button>}
    </>
  );
}

function Cards({ exercise, finish }: { exercise: Of<'cards'>; finish: Finish }) {
  const run = useRun(exercise.cards.length, finish);
  const [turned, setTurned] = useState(false);
  if (run.over) return <Tally right={run.right} of={exercise.cards.length} />;
  const c = exercise.cards[run.at];
  return (
    <>
      <Where at={run.at} of={exercise.cards.length} />
      <p className={styles.big}>{c.front}</p>
      {c.back && (turned ? <p className={styles.ask}>{c.back}</p> : <button type="button" className={ui.quiet} onClick={() => setTurned(true)}>Turn it over</button>)}
      <CardMarks key={run.at} mark={(ok) => run.mark(ok, c.front)} next={() => { setTurned(false); run.next(); }} />
    </>
  );
}

/** Two taps' worth in one: marks the card, then goes on once the count has it. */
function CardMarks({ mark, next }: { mark: (ok: boolean) => void; next: () => void }) {
  const [done, setDone] = useState<boolean | null>(null);
  if (done !== null) {
    return <div className={styles.actions}><span className={done ? styles.ok : styles.bad}>{done ? 'Got it' : 'To practise'}</span><button type="button" className={ui.primary} onClick={next}>Next</button></div>;
  }
  return (
    <div className={styles.actions}>
      <button type="button" className={ui.button} onClick={() => { mark(true); setDone(true); }}>Got it</button>
      <button type="button" className={ui.button} onClick={() => { mark(false); setDone(false); }}>Practise again</button>
    </div>
  );
}

function Timer({ minutes }: { minutes: number }) {
  const [since, setSince] = useState<number | null>(null);
  const [clock, setClock] = useState(0);
  useEffect(() => {
    if (since === null) return;
    const t = setInterval(() => setClock(Date.now()), 500);
    return () => clearInterval(t);
  }, [since]);
  if (since === null) return <button type="button" className={ui.button} onClick={() => { const n = Date.now(); setSince(n); setClock(n); }}>Start {minutes} {minutes === 1 ? 'minute' : 'minutes'}</button>;
  const left = Math.max(0, Math.ceil((since + minutes * 60_000 - clock) / 1000));
  return <button type="button" className={styles.time} data-over={left === 0} aria-label="Stop the time" onClick={() => setSince(null)}>{left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Time’s up'}</button>;
}

function Write({ exercise, finish, draft }: { exercise: Of<'write'>; finish: Finish; draft: string }) {
  const [text, setText] = useState(() => {
    try { return localStorage.getItem(draft) ?? ''; } catch { return ''; }
  });
  const n = wordCount(text);
  return (
    <>
      <p className={styles.ask}>{exercise.task}</p>
      <div className={styles.actions}>
        {exercise.minutes && <Timer minutes={exercise.minutes} />}
        <span className={exercise.words && n > exercise.words ? styles.bad : ui.muted}>{n}{exercise.words ? ` of ${exercise.words}` : ''} {n === 1 && !exercise.words ? 'word' : 'words'}</span>
      </div>
      <textarea
        className={`${ui.field} ${styles.paper}`}
        value={text}
        maxLength={50000}
        aria-label="Write here"
        placeholder="Write here"
        onChange={(e) => {
          setText(e.target.value);
          try { localStorage.setItem(draft, e.target.value); } catch { /* It is still on the page. */ }
        }}
      />
      <button type="button" className={ui.primary} disabled={!n} onClick={() => finish({ score: null, of: null, text })}>Save this piece</button>
    </>
  );
}

function Talk({ exercise, finish }: { exercise: Of<'talk'>; finish: Finish }) {
  const [used, setUsed] = useState<string[]>([]);
  return (
    <>
      <p className={styles.ask}>{exercise.task}</p>
      {exercise.minutes && <div className={styles.actions}><Timer minutes={exercise.minutes} /></div>}
      {exercise.use.length > 0 && (
        <div className={ui.tabs}>
          {exercise.use.map((w) => <button key={w} type="button" className={styles.word} aria-pressed={used.includes(w)} onClick={() => setUsed(used.includes(w) ? used.filter((u) => u !== w) : [...used, w])}>{w}</button>)}
        </div>
      )}
      <button type="button" className={ui.primary} onClick={() => finish(exercise.use.length ? { score: used.length, of: exercise.use.length, text: used.length ? `Used: ${used.join(', ')}` : '' } : { score: null, of: null, text: '' })}>Done</button>
    </>
  );
}

function Score({ exercise, finish }: { exercise: Of<'score'>; finish: Finish }) {
  const [got, setGot] = useState<Record<number, number>>({});
  const total = Object.values(got).reduce((a, b) => a + b, 0);
  const all = exercise.things.every((_, i) => got[i]);
  return (
    <>
      <p className={ui.muted}>1 is just starting, 4 is very good.</p>
      <div className={styles.scores}>
        {exercise.things.map((t, i) => (
          <div key={i} role="group" aria-label={t}>
            <span>{t}</span>
            <span className={styles.four}>{[1, 2, 3, 4].map((n) => <button key={n} type="button" className={ui.tab} aria-pressed={got[i] === n} onClick={() => setGot({ ...got, [i]: n })}>{n}</button>)}</span>
          </div>
        ))}
      </div>
      <button type="button" className={ui.primary} disabled={!all} onClick={() => finish({ score: total, of: exercise.things.length * 4, text: exercise.things.map((t, i) => `${t.split(':')[0]} ${got[i]}`).join(', ') })}>Save {all ? `${total} of ${exercise.things.length * 4}` : 'the score'}</button>
    </>
  );
}
