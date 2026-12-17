'use client';

// A game's design documents (command#47/#48): its shelves, and one document
// drawn whole. What the rig sent is read at runtime from /work/api/game-docs
// (worker/game-docs.ts); nothing about any game is in this repository.
//
// THE RENDERER keeps the one contract agreed with Omega (17 Dec 2026): the
// n-th heading drawn takes outline[n].id, so a shelf's link lands. So it
// counts headings exactly as the rig does:
//   - a heading is a line /^(#{1,6})\s+(.*)$/ with text, no leading spaces;
//     setext headings (=== / ---) are not headings;
//   - a fence opens on /^\s*(```+|~~~+)\s*([\w.+-]*)\s*$/ and closes on a line
//     of only the same character, at least as many; nothing inside is a
//     heading. A fence that never closes is not a fence: its lines are prose.
// Inside a quote or a list, a "#" line is not at the start of a line, so it is
// not a heading either.
//
// Everything is built as React elements, never as HTML, so nothing in a
// document can run. Links go to the web, to another document of the game, or
// to a heading; anything else is shown as code.

import Link from 'next/link';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { mediaUrl } from './model';
import styles from './docs.module.css';

interface Heading {
  level: number;
  text: string;
  id: string;
}

export interface DocEntry {
  slug: string;
  file: string;
  folder: string;
  title: string;
  says: string;
}

interface DocSet {
  generatedAt: string;
  source: { commit: string | null; dirty: boolean };
  shelves: Array<{ name: string; says: string; entries: Array<{ name: string; doc: string; anchor: string }> }>;
  unsorted: string[];
  problems: string[];
  docs: DocEntry[];
}

interface DocRead extends DocEntry {
  opener: string;
  outline: Heading[];
  markdown: string;
  media: Record<string, string>;
}

async function getJson<T>(url: string): Promise<T | null | 'none'> {
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (response.status === 404) return 'none';
    const type = response.headers.get('content-type') ?? '';
    return response.ok && type.includes('application/json') ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Whether a game has documents: drives the rail's link. */
export function useHasDocs(game: string): boolean {
  const [has, setHas] = useState(false);
  useEffect(() => {
    let alive = true;
    void getJson<DocSet>(`/work/api/game-docs?g=${encodeURIComponent(game)}`).then((got) => {
      if (alive) setHas(!!got && got !== 'none' && got.docs.length > 0);
    });
    return () => {
      alive = false;
    };
  }, [game]);
  return has;
}

const docHref = (game: string, slug: string, anchor = '') =>
  `/work/games/?g=${encodeURIComponent(game)}&doc=${encodeURIComponent(slug)}${anchor ? `#${anchor}` : ''}`;

/** The shelves: each a list of entries that land on a document or a heading in it. */
export function DocShelves({ game }: { game: string }) {
  const [set, setSet] = useState<DocSet | null | 'none' | 'loading'>('loading');
  useEffect(() => {
    let alive = true;
    void getJson<DocSet>(`/work/api/game-docs?g=${encodeURIComponent(game)}`).then((got) => {
      if (alive) setSet(got);
    });
    return () => {
      alive = false;
    };
  }, [game]);
  if (set === 'loading') return <p className={styles.muted}>Reading the documents…</p>;
  if (set === null) return <p className={styles.muted}>The documents could not be read. Try again in a moment.</p>;
  if (set === 'none') return <p className={styles.muted}>The rig has not sent this game&apos;s documents yet.</p>;
  const title = (slug: string) => set.docs.find((d) => d.slug === slug)?.title ?? slug;
  const unsorted = set.unsorted.map((slug) => set.docs.find((d) => d.slug === slug)).filter((d): d is DocEntry => !!d);
  return (
    <div className={styles.shelves}>
      <header className={styles.head}>
        <h3>Documents</h3>
        <p className={styles.muted}>
          {set.docs.length} documents · sent{' '}
          {new Date(set.generatedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
          {set.source.commit && (
            <>
              {' '}
              · <code>{set.source.commit}</code>
            </>
          )}
          {set.source.dirty && ' · from uncommitted work'}
        </p>
      </header>
      {set.shelves.map((shelf, n) => (
        <section key={`${shelf.name}-${n}`} className={styles.shelf}>
          <h4>{shelf.name}</h4>
          {shelf.says && <p className={styles.says}>{shelf.says}</p>}
          <ul>
            {shelf.entries.map((e, i) => (
              <li key={i}>
                <Link href={docHref(game, e.doc, e.anchor)}>{e.name}</Link>
                {e.name !== title(e.doc) && <span className={styles.muted}> · {title(e.doc)}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {unsorted.length > 0 && (
        <section className={styles.shelf}>
          <h4>Unsorted</h4>
          <p className={styles.says}>Documents no shelf claims yet.</p>
          <ul>
            {unsorted.map((d) => (
              <li key={d.slug}>
                <Link href={docHref(game, d.slug)}>{d.title}</Link>
                {d.says && <span className={styles.muted}> · {d.says}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {set.problems.length > 0 && (
        <section className={styles.shelf}>
          <h4>Where the shelf map has drifted</h4>
          <ul>
            {set.problems.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** One document whole, with its outline beside it. */
export function DocReader({ game, slug }: { game: string; slug: string }) {
  const [doc, setDoc] = useState<DocRead | null | 'none' | 'loading'>('loading');
  const [all, setAll] = useState<DocEntry[]>([]);
  useEffect(() => {
    let alive = true;
    void Promise.all([
      getJson<DocRead>(`/work/api/game-docs?g=${encodeURIComponent(game)}&d=${encodeURIComponent(slug)}`),
      getJson<DocSet>(`/work/api/game-docs?g=${encodeURIComponent(game)}`),
    ]).then(([got, set]) => {
      if (!alive) return;
      setDoc(got);
      setAll(set && set !== 'none' ? set.docs : []);
    });
    return () => {
      alive = false;
    };
  }, [game, slug]);

  // Land on the heading the address names, once the document is drawn.
  useEffect(() => {
    if (!doc || doc === 'none' || doc === 'loading' || !window.location.hash) return;
    document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView();
  }, [doc]);

  if (doc === 'loading') return <p className={styles.muted}>Reading the document…</p>;
  if (doc === null) return <p className={styles.muted}>The document could not be read. Try again in a moment.</p>;
  if (doc === 'none') return <p className={styles.muted}>There is no such document. It may have been renamed or removed.</p>;
  const ctx: Ctx = { game, doc, docs: all };
  return (
    <div className={styles.reader}>
      <article className={styles.doc}>
        <p className={styles.path}>
          <Link href={`/work/games/?g=${encodeURIComponent(game)}&doc=`}>Documents</Link> · <code>{doc.file}</code>
        </p>
        {doc.opener && <p className={styles.opener}>{doc.opener}</p>}
        <Markdown text={doc.markdown} ctx={ctx} />
      </article>
      {doc.outline.length > 2 && (
        <nav className={styles.outline} aria-label="In this document">
          <p className={styles.outlineHead}>In this document</p>
          <ul>
            {doc.outline
              .filter((h) => h.level <= 3)
              .map((h, n) => (
                <li key={n} style={{ paddingLeft: `${(h.level - 1) * 0.7}rem` }}>
                  <a href={`#${h.id}`}>{plain(h.text)}</a>
                </li>
              ))}
          </ul>
        </nav>
      )}
    </div>
  );
}

/* --- the renderer ------------------------------------------------------------ */

interface Ctx {
  game: string;
  doc: DocRead;
  docs: DocEntry[];
}

const FENCE_OPEN = /^\s*(```+|~~~+)\s*([\w.+-]*)\s*$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const TABLE_RULE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

/** Where a fence that opens on line `at` closes, or -1 when it never does. */
function fenceEnd(lines: string[], at: number, mark: string): number {
  const char = mark[0] === '`' ? '`' : '~';
  const close = new RegExp(`^\\s*\\${char}{${mark.length},}\\s*$`);
  for (let n = at + 1; n < lines.length; n++) if (close.test(lines[n])) return n;
  return -1;
}

/** Heading text without its marks, for the outline. */
const plain = (text: string) =>
  text
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_]/g, '');

function Markdown({ text, ctx }: { text: string; ctx: Ctx }) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let h = 0; // headings drawn so far: the n-th takes outline[n].id
  let n = 0;
  const startsBlock = (line: string) => HEADING.test(line) || FENCE_OPEN.test(line) || RULE.test(line) || ITEM.test(line) || /^\s*>/.test(line) || /^\s*\|/.test(line);
  while (n < lines.length) {
    const line = lines[n];
    if (!line.trim()) {
      n++;
      continue;
    }
    const fence = FENCE_OPEN.exec(line);
    if (fence) {
      const end = fenceEnd(lines, n, fence[1]);
      if (end >= 0) {
        blocks.push(
          <pre key={blocks.length} className={styles.code}>
            <code>{lines.slice(n + 1, end).join('\n')}</code>
          </pre>,
        );
        n = end + 1;
        continue;
      }
      // Never closed: not a fence. Its line is read as prose, below.
    }
    const head = HEADING.exec(line);
    if (head && head[2].trim()) {
      const level = head[1].length;
      const id = ctx.doc.outline[h]?.id;
      h++;
      const Tag = `h${Math.min(level + 1, 6)}` as 'h2';
      blocks.push(
        <Tag key={blocks.length} id={id} className={styles[`h${level}`]}>
          <Inline text={head[2].trim()} ctx={ctx} />
        </Tag>,
      );
      n++;
      continue;
    }
    if (RULE.test(line)) {
      blocks.push(<hr key={blocks.length} />);
      n++;
      continue;
    }
    if (/^\s*>/.test(line)) {
      const quoted: string[] = [];
      while (n < lines.length && /^\s*>/.test(lines[n])) quoted.push(lines[n++].replace(/^\s*>\s?/, ''));
      blocks.push(
        <blockquote key={blocks.length}>
          {paragraphs(quoted).map((p, i) => (
            <p key={i}>
              <Inline text={p} ctx={ctx} />
            </p>
          ))}
        </blockquote>,
      );
      continue;
    }
    if (/^\s*\|/.test(line) && n + 1 < lines.length && TABLE_RULE.test(lines[n + 1])) {
      const rows: string[][] = [cells(line)];
      n += 2;
      while (n < lines.length && /^\s*\|/.test(lines[n])) rows.push(cells(lines[n++]));
      const [top, ...body] = rows;
      blocks.push(
        <div key={blocks.length} className={styles.table}>
          <table>
            <thead>
              <tr>
                {top.map((c, i) => (
                  <th key={i}>
                    <Inline text={c} ctx={ctx} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((row, r) => (
                <tr key={r}>
                  {row.map((c, i) => (
                    <td key={i}>
                      <Inline text={c} ctx={ctx} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (ITEM.test(line)) {
      const items: Array<{ indent: number; ordered: boolean; text: string }> = [];
      while (n < lines.length && lines[n].trim()) {
        const m = ITEM.exec(lines[n]);
        if (m) items.push({ indent: m[1].replace(/\t/g, '    ').length, ordered: /\d/.test(m[2]), text: m[3] });
        else if (items.length && /^\s+\S/.test(lines[n]) && !FENCE_OPEN.test(lines[n])) items[items.length - 1].text += ` ${lines[n].trim()}`;
        else break;
        n++;
        // A list may run on past one blank line when the next line is an item too.
        if (n + 1 < lines.length && !lines[n].trim() && ITEM.test(lines[n + 1])) n++;
      }
      blocks.push(<List key={blocks.length} items={items} ctx={ctx} />);
      continue;
    }
    // A paragraph: until a blank line or the start of another block.
    const para: string[] = [line];
    n++;
    while (n < lines.length && lines[n].trim() && !startsBlock(lines[n])) para.push(lines[n++]);
    blocks.push(
      <p key={blocks.length}>
        <Inline text={para.join(' ')} ctx={ctx} />
      </p>,
    );
  }
  return <>{blocks}</>;
}

/** A quote's lines as paragraphs, split on its blank lines. */
function paragraphs(lines: string[]): string[] {
  const out: string[] = [];
  let at: string[] = [];
  for (const l of lines) {
    if (l.trim()) at.push(l.trim());
    else if (at.length) {
      out.push(at.join(' '));
      at = [];
    }
  }
  if (at.length) out.push(at.join(' '));
  return out;
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

/** A list, nested by how far each item is indented. */
function List({ items, ctx }: { items: Array<{ indent: number; ordered: boolean; text: string }>; ctx: Ctx }) {
  // Items from `from` while they sit at `indent` or deeper; deeper ones nest under the item before them.
  const build = (from: number, indent: number): [ReactNode, number] => {
    const lis: ReactNode[] = [];
    const ordered = items[from]?.ordered ?? false;
    let n = from;
    while (n < items.length && items[n].indent >= indent) {
      const item = items[n++];
      let sub: ReactNode = null;
      if (n < items.length && items[n].indent > item.indent) [sub, n] = build(n, items[n].indent);
      const task = /^\[( |x|X)\]\s+/.exec(item.text);
      lis.push(
        <li key={lis.length}>
          {task && <span className={styles.task}>{task[1] === ' ' ? '☐' : '☑'} </span>}
          <Inline text={task ? item.text.slice(task[0].length) : item.text} ctx={ctx} />
          {sub}
        </li>,
      );
    }
    return [ordered ? <ol key={from}>{lis}</ol> : <ul key={from}>{lis}</ul>, n];
  };
  // From the least indented, so an item that comes back out further than the first is never dropped.
  return <>{build(0, Math.min(...items.map((i) => i.indent)))[0]}</>;
}

/* --- inline ----------------------------------------------------------------- */

const INLINE = /(!\[[^\]]*\]\([^)\s]+\)|\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

/** A path from a document's folder, with ./ and ../ worked out. */
function resolve(folder: string, rel: string): string {
  const parts = folder ? folder.split('/') : [];
  for (const bit of rel.split('/')) {
    if (bit === '..') parts.pop();
    else if (bit && bit !== '.') parts.push(bit);
  }
  return parts.join('/');
}

function Inline({ text, ctx }: { text: string; ctx: Ctx }): ReactNode {
  const parts = text.split(INLINE);
  return parts.map((part, n) => {
    if (!part) return null;
    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(part);
    if (img) {
      const hash = ctx.doc.media[img[2]] ?? ctx.doc.media[resolve(ctx.doc.folder, img[2])];
      return hash ? (
        <img key={n} src={mediaUrl(hash, 'l')} alt={img[1]} loading="lazy" decoding="async" className={styles.img} />
      ) : (
        <code key={n}>{img[1] || img[2]}</code>
      );
    }
    if ((part.startsWith('**') && part.endsWith('**') && part.length > 4) || (part.startsWith('__') && part.endsWith('__') && part.length > 4))
      return <strong key={n}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) return <code key={n}>{part.slice(1, -1)}</code>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) return <DocLink key={n} label={link[1]} href={link[2]} ctx={ctx} />;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={n}>{part.slice(1, -1)}</em>;
    return <Fragment key={n}>{part}</Fragment>;
  });
}

/** A link: to the web, to a heading here, or to another document of the game. Anything else is code. */
function DocLink({ label, href, ctx }: { label: string; href: string; ctx: Ctx }) {
  if (/^https?:\/\//i.test(href)) {
    return (
      <a href={href} target="_blank" rel="noreferrer">
        {label}
      </a>
    );
  }
  if (href.startsWith('#')) return <a href={href}>{label}</a>;
  const [path, anchor = ''] = href.split('#');
  if (/\.md$/i.test(path)) {
    const file = resolve(ctx.doc.folder, path);
    const target = ctx.docs.find((d) => d.file === file);
    if (target) return <Link href={docHref(ctx.game, target.slug, anchor)}>{label}</Link>;
  }
  return <code title={href}>{label}</code>;
}
