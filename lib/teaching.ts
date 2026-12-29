// The Teaching page's pure parts: which lesson a class has, and the exercises'
// plain text. Tested in scripts/worker-test.mjs; used by the page and by
// worker/teaching.ts, which refuses an exercise that doesn't read.
//
// AN EXERCISE IS PLAIN TEXT he can edit on the page (his word: "you can suggest
// some ideas which I will edit later"), so each kind has a format a person can
// type without learning a syntax.

export const EXERCISE_KINDS = ['choice', 'gap', 'order', 'listen', 'cards', 'write', 'talk', 'score'] as const;
export type ExerciseKind = (typeof EXERCISE_KINDS)[number];

export const KIND_NAMES: Record<ExerciseKind, string> = {
  choice: 'Quiz',
  gap: 'Fill the gap',
  order: 'Put in order',
  listen: 'Which did you hear?',
  cards: 'Say it',
  write: 'Writing',
  talk: 'Talking',
  score: 'Score a piece',
};

/** How each kind is typed, shown beside the box. */
export const KIND_HELP: Record<ExerciseKind, string> = {
  choice: 'A question, then its answers on lines of their own: + for a right one, - for a wrong one. A blank line between questions.',
  gap: 'One sentence a line, with the answer in square brackets: She [walked] home. More than one right answer: [big|large].',
  order: 'What to do on the first line, then the lines in the right order. A blank line between sets.',
  listen: 'Words that sound alike, one set a line: cap / cab.',
  cards: 'One a line. After an = goes what shows when the card is turned: walked = sounds like “walkt”.',
  write: 'The task in your own words. Lines of their own can say “minutes: 10” and “words: 50”.',
  talk: 'The question. Lines of their own can say “minutes: 2” and “use: brave, dungeon, wand”.',
  score: 'One thing to score a line, each from 1 to 4.',
};

export type Exercise =
  | { kind: 'choice'; questions: Array<{ ask: string; answers: Array<{ text: string; right: boolean }> }> }
  | { kind: 'gap'; lines: Array<{ before: string; answers: string[]; after: string }> }
  | { kind: 'order'; sets: Array<{ ask: string; lines: string[] }> }
  | { kind: 'listen'; sets: string[][] }
  | { kind: 'cards'; cards: Array<{ front: string; back: string }> }
  | { kind: 'write'; task: string; minutes: number | null; words: number | null }
  | { kind: 'talk'; task: string; minutes: number | null; use: string[] }
  | { kind: 'score'; things: string[] };

const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean);
const blocks = (s: string) => s.replace(/\r/g, '').split(/\n\s*\n/).map(lines).filter((b) => b.length > 0);

/** The settings on lines of their own ("minutes: 10"), and what is left. */
function settings(body: string): { task: string; got: Record<string, string> } {
  const got: Record<string, string> = {};
  const rest = body.replace(/\r/g, '').split('\n').filter((l) => {
    const m = /^\s*(minutes|words|use)\s*:\s*(.+)$/i.exec(l);
    if (m) got[m[1].toLowerCase()] = m[2].trim();
    return !m;
  });
  return { task: rest.join('\n').trim(), got };
}

const whole = (s: string | undefined, most: number): number | null => {
  const n = Number(s);
  return s !== undefined && Number.isInteger(n) && n > 0 && n <= most ? n : null;
};

/** The exercise a text says, or what is wrong with it in plain words. */
export function readExercise(kind: ExerciseKind, body: string): Exercise | { error: string } {
  if (kind === 'choice') {
    const questions = [];
    for (const [ask, ...rest] of blocks(body)) {
      const answers = rest.map((l) => ({ text: l.slice(1).trim(), right: l[0] === '+' }));
      if (/^[+-]/.test(ask)) return { error: 'A question comes before its answers' };
      if (rest.some((l) => !/^[+-]\s*\S/.test(l))) return { error: `“${ask}”: each answer starts with + or -` };
      if (answers.length < 2 || !answers.some((a) => a.right)) return { error: `“${ask}” needs two answers or more, and a right one (+)` };
      questions.push({ ask, answers });
    }
    return questions.length ? { kind, questions } : { error: 'No question yet' };
  }
  if (kind === 'gap') {
    const out = [];
    for (const l of lines(body)) {
      const m = /^([^[\]]*)\[([^[\]]+)\]([^[\]]*)$/.exec(l);
      const answers = m ? m[2].split('|').map((a) => a.trim()).filter(Boolean) : [];
      if (!m || !answers.length) return { error: `“${l}” needs one answer in [square brackets]` };
      out.push({ before: m[1], answers, after: m[3] });
    }
    return out.length ? { kind, lines: out } : { error: 'No sentence yet' };
  }
  if (kind === 'order') {
    const sets = blocks(body).map(([ask, ...rest]) => ({ ask, lines: rest }));
    const short = sets.find((s) => s.lines.length < 2);
    if (short) return { error: `“${short.ask}” needs two lines or more to put in order` };
    return sets.length ? { kind, sets } : { error: 'Nothing to put in order yet' };
  }
  if (kind === 'listen') {
    const sets = lines(body).map((l) => l.split('/').map((w) => w.trim()).filter(Boolean));
    if (sets.some((s) => s.length < 2)) return { error: 'Each line needs two words or more, with / between them' };
    return sets.length ? { kind, sets } : { error: 'No words yet' };
  }
  if (kind === 'cards') {
    const cards = lines(body).map((l) => {
      const at = l.indexOf('=');
      return at < 0 ? { front: l, back: '' } : { front: l.slice(0, at).trim(), back: l.slice(at + 1).trim() };
    });
    if (cards.some((c) => !c.front)) return { error: 'A card needs something on its front, before the =' };
    return cards.length ? { kind, cards } : { error: 'No card yet' };
  }
  if (kind === 'score') {
    const things = lines(body);
    return things.length ? { kind, things } : { error: 'Nothing to score yet' };
  }
  const { task, got } = settings(body);
  if (!task) return { error: 'What is the task?' };
  if (got.minutes !== undefined && !whole(got.minutes, 120)) return { error: 'Minutes is a whole number, up to 120' };
  const minutes = whole(got.minutes, 120);
  if (kind === 'talk') return { kind, task, minutes, use: (got.use ?? '').split(',').map((w) => w.trim()).filter(Boolean) };
  if (got.words !== undefined && !whole(got.words, 5000)) return { error: 'Words is a whole number, up to 5000' };
  return { kind, task, minutes, words: whole(got.words, 5000) };
}

/** Whether a typed answer is right: case, spaces, curly quotes and a last full stop don't matter. */
export function sameWords(typed: string, answer: string): boolean {
  const plain = (s: string) => s.normalize('NFKC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().replace(/\.$/, '').toLowerCase();
  return plain(typed) !== '' && plain(typed) === plain(answer);
}

export const wordCount = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;

/** Mixed, and never left in the order it came in when there are two or more. */
export function mixed<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.length > 1 && out.every((x, i) => x === list[i])) out.push(out.shift() as T);
  return out;
}

/**
 * Which lesson each class had, by its place in the list (0 the first), and the
 * one next. A class held is a lesson behind them. A skipped one uses none up;
 * neither does one whose note says the lesson goes on next time.
 */
export function lessonsTaken(classes: Array<{ id: string; status: string }>, again: ReadonlySet<string>): { of: Map<string, number>; next: number } {
  const of = new Map<string, number>();
  let next = 0;
  for (const c of classes) {
    if (c.status !== 'held') continue;
    of.set(c.id, next);
    if (!again.has(c.id)) next += 1;
  }
  return { of, next };
}

/** "15 min: read aloud" and "5 min, warm up: …" as the minutes and the words. */
export function stepTime(step: string): { minutes: number | null; text: string } {
  const m = /^(\d{1,3}) min(?:utes)?[:,]\s*(.+)$/s.exec(step);
  return m ? { minutes: Number(m[1]), text: m[2].charAt(0).toUpperCase() + m[2].slice(1) } : { minutes: null, text: step };
}
