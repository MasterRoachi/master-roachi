// Parsing a lesson's Markdown into blocks — the part worth testing.
//
// The rendering lives in components/LessonMarkdown.tsx, which is a React
// component and has no place here. This is only the reading of
// the text: where a block starts and ends, and whether it is a table.
//
// It is in lib/ because this subset is the CEILING ON WHAT A LESSON CAN TEACH.
// `detail` stopped being a note about a lesson and became the material itself
// — "i dont want to open the sources, the material itself should be accessible
// here" — so a renderer that cannot show a code sample or a paradigm forces
// every curriculum to be written to the renderer instead of to the subject.
// Worth a test apiece, because the failure mode is not a crash: it is hundreds
// of lessons quietly displaying something other than what was written.

export type Block =
  | { kind: 'prose'; text: string }
  | { kind: 'code'; lang: string | null; text: string };

/**
 * A lesson's blocks, with fenced code kept whole.
 *
 * This used to be `source.split(/\n{2,}/)`, which cannot see a fence: a code
 * sample containing a blank line arrived as two or three unrelated blocks with
 * the opening and closing backticks in different ones. And every sample, blank
 * line or not, came out as one run-together inline code span — because ``` is
 * three backticks and the inline pattern matches a pair of them, so it took
 * the fence as an opening delimiter and the whole program as its contents.
 * Ninety-two Godot lessons were already shipping their code that way.
 *
 * So fences are found by walking lines, and only what is left over is split on
 * blank lines.
 */
export function blocksOf(source: string): Block[] {
  const out: Block[] = [];
  const lines = source.split('\n');
  let prose: string[] = [];

  const flush = () => {
    for (const block of prose.join('\n').split(/\n{2,}/)) {
      const text = block.trim();
      if (text) out.push({ kind: 'prose', text });
    }
    prose = [];
  };

  for (let at = 0; at < lines.length; at += 1) {
    const open = /^\s*```+[ \t]*([A-Za-z0-9+#._-]*)[ \t]*$/.exec(lines[at]);
    if (!open) {
      prose.push(lines[at]);
      continue;
    }

    flush();
    const code: string[] = [];
    at += 1;
    while (at < lines.length && !/^\s*```+[ \t]*$/.test(lines[at])) {
      code.push(lines[at]);
      at += 1;
    }
    // An unclosed fence runs to the end of the lesson rather than falling back
    // to prose: a missing backtick is a typo, and the code is still the most
    // useful thing on the page. As prose it would print its own backticks and
    // lose every line break, which is how this looked before.
    out.push({ kind: 'code', lang: open[1] || null, text: code.join('\n') });
  }

  flush();
  return out;
}

/**
 * Ohana's three drawn blocks (Homie's, 24 Dec 2026, for the piano course):
 * ```abc sheet music, ```keys a keyboard, ```quiz questions or a game. Ohana
 * draws them; this page does not yet, and shows one quiet line in their place
 * rather than put their source in front of anyone. Null for any other block.
 */
export function ohanaOnly(block: Block): string | null {
  if (block.kind !== 'code') return null;
  if (block.lang === 'abc') return 'Sheet music';
  if (block.lang === 'keys') return 'A keyboard to play';
  if (block.lang === 'quiz') return /^\s*game:/m.test(block.text) ? 'A game' : 'A quiz';
  return null;
}

export interface Table {
  align: ('left' | 'center' | 'right')[];
  head: string[];
  rows: string[][];
}

/**
 * A pipe table, or null if the block is not one.
 *
 * The delimiter row decides it. A block of lines that merely begin with a pipe
 * could be anything, whereas `| --- | :-: |` is unambiguous and carries the
 * column alignment with it.
 *
 * Needed because a good deal of what has to be taught IS a table: kana against
 * their romanisation, a Greek noun's cases across both numbers, the three
 * spheres of government against what each may legislate on. Flattened into
 * prose a table becomes a list of words with every relationship removed.
 */
export function tableOf(block: string): Table | null {
  const lines = block.split('\n');
  if (lines.length < 2) return null;
  if (!lines.every((line) => line.trim().startsWith('|'))) return null;

  const cells = (line: string) => {
    let text = line.trim();
    if (text.startsWith('|')) text = text.slice(1);
    if (text.endsWith('|')) text = text.slice(0, -1);
    return text.split('|').map((cell) => cell.trim());
  };

  const rule = cells(lines[1]);
  if (!rule.length || !rule.every((cell) => /^:?-+:?$/.test(cell))) return null;

  return {
    align: rule.map((cell) =>
      cell.startsWith(':') && cell.endsWith(':')
        ? 'center'
        : cell.endsWith(':')
          ? 'right'
          : 'left',
    ),
    head: cells(lines[0]),
    rows: lines.slice(2).map(cells),
  };
}

export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'italic'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'ruby'; text: string; reading: string };

/**
 * Bold, italic, code and ruby within a line.
 *
 * Tokenised rather than turned into a string of HTML. Building markup and
 * injecting it would mean trusting this text, and although it is his own, a
 * renderer that cannot inject is simply a better renderer.
 *
 * RUBY IS `[漢字]{かんじ}`. Japanese needs readings printed above the
 * characters rather than beside them — a kanji card showing 日本 with にほん on
 * the next line is two things to read, where ruby is one. The syntax is
 * explicit at both ends so that it cannot be confused with a link: the
 * difference between `](` and `]{` is the whole grammar.
 *
 * Aozora Bunko's own notation is 漢字《かんじ》, which would have the merit of
 * matching the texts he will eventually read. It is not used here because it
 * has no opening delimiter — the reader has to guess how far back the reading
 * applies, and Aozora resolves that with a second marker, ｜, which is a
 * character nobody will type by hand.
 */
export function inlineTokens(text: string): Inline[] {
  const out: Inline[] = [];
  const pattern = /(\[[^\]]+\]\{[^}]+\}|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let at = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > at) out.push({ kind: 'text', text: text.slice(at, match.index) });
    const token = match[0];

    if (token.startsWith('[')) {
      const split = token.indexOf(']{');
      out.push({
        kind: 'ruby',
        text: token.slice(1, split),
        reading: token.slice(split + 2, -1),
      });
    } else if (token.startsWith('**')) {
      out.push({ kind: 'bold', text: token.slice(2, -2) });
    } else if (token.startsWith('`')) {
      out.push({ kind: 'code', text: token.slice(1, -1) });
    } else {
      out.push({ kind: 'italic', text: token.slice(1, -1) });
    }

    at = match.index + token.length;
  }

  if (at < text.length) out.push({ kind: 'text', text: text.slice(at) });
  return out;
}
