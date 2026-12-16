import { Fragment, type ReactNode } from 'react';

// The game pages' text (the format agreed with Omega, 16 Dec 2026): plain
// text with **bold**, *italic*, `code` and [links](url), and for the longer
// pieces (PLAN.md's "Where it stands", the canon handoff) paragraphs, "- "
// lists, "#" headings and | pipe | tables |. Everything is built as React elements, never as
// HTML, so whatever the page holds is shown as text: nothing in it can run.

const INLINE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

/** A link only to the web: anything else (a repo path) is shown as code. */
const safeHref = (href: string) => (/^https?:\/\//i.test(href) ? href : null);

/** One line's inline marks. */
export function Inline({ text }: { text: string | null | undefined }): ReactNode {
  if (!text) return null;
  const parts = text.split(INLINE);
  return parts.map((part, n) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={n}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) return <code key={n}>{part.slice(1, -1)}</code>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      const href = safeHref(link[2]);
      return href ? (
        <a key={n} href={href} target="_blank" rel="noreferrer">
          {link[1]}
        </a>
      ) : (
        <code key={n}>{link[1]}</code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={n}>{part.slice(1, -1)}</em>;
    return <Fragment key={n}>{part}</Fragment>;
  });
}

/** A piece of markdown: paragraphs, lists and headings, with inline marks. */
export function Prose({ text, className }: { text: string | null | undefined; className?: string }) {
  if (!text) return null;
  const blocks: ReactNode[] = [];
  let para: string[] = [];
  let list: string[] = [];
  let rows: string[][] = [];
  const cells = (line: string) =>
    line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim());
  const flush = () => {
    if (rows.length) {
      const [head, ...body] = rows;
      blocks.push(
        <div key={blocks.length} className="prose-table">
          <table>
            <thead>
              <tr>
                {head.map((c, n) => (
                  <th key={n}>
                    <Inline text={c} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((row, r) => (
                <tr key={r}>
                  {row.map((c, n) => (
                    <td key={n}>
                      <Inline text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    }
    rows = [];
    if (para.length)
      blocks.push(
        <p key={blocks.length}>
          <Inline text={para.join(' ')} />
        </p>,
      );
    if (list.length) {
      blocks.push(
        <ul key={blocks.length}>
          {list.map((item, n) => (
            <li key={n}>
              <Inline text={item} />
            </li>
          ))}
        </ul>,
      );
    }
    para = [];
    list = [];
  };
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    const item = /^\s*(?:[-*]|\d+\.)\s+(.*)$/.exec(line);
    const head = /^#{1,6}\s+(.*)$/.exec(line);
    if (/^\s*\|.*\|\s*$/.test(line)) {
      if (!rows.length) flush();
      // The |---|---| line under the head says nothing to draw.
      if (!/^[\s|:-]+$/.test(line)) rows.push(cells(line));
      continue;
    }
    if (rows.length) flush();
    if (!line.trim()) flush();
    else if (head) {
      flush();
      blocks.push(
        <h4 key={blocks.length}>
          <Inline text={head[1]} />
        </h4>,
      );
    } else if (item) {
      if (para.length) flush();
      list.push(item[1]);
    } else if (list.length && /^\s+/.test(raw)) list[list.length - 1] += ` ${line.trim()}`;
    else {
      if (list.length) flush();
      para.push(line.trim());
    }
  }
  flush();
  return <div className={className}>{blocks}</div>;
}
