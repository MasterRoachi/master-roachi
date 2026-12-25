'use client';

import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';

// What he is reading now, from his library (the agreed changes of 25 Dec 2026:
// the public site's Reading is no longer typed by hand). The library on the rig
// sends the list to the Worker, which keeps the last one, so GET /api/reading
// answers while the rig sleeps. Title and author only. Read in the browser,
// because the pages are built once and the list changes without a deploy.

export interface Book {
  title: string;
  author: string | null;
}

let pending: Promise<Book[] | null> | null = null;

/** The list, read once per page load and shared by everything that shows it. */
function load(): Promise<Book[] | null> {
  pending ??= fetch('/api/reading')
    .then((r) => (r.ok ? r.json() : null))
    .then((d: { books?: unknown } | null) =>
      Array.isArray(d?.books)
        ? d.books
            .filter((b): b is Book => !!b && typeof (b as Book).title === 'string')
            .map((b) => ({ title: b.title, author: typeof b.author === 'string' ? b.author : null }))
        : null,
    )
    .catch(() => null);
  return pending;
}

export function useReadingNow(): Book[] | null {
  const [books, setBooks] = useState<Book[] | null>(null);
  useEffect(() => {
    let live = true;
    void load().then((list) => {
      if (live) setBooks(list);
    });
    return () => {
      live = false;
    };
  }, []);
  return books;
}

/** The home page's "Right now" line: the first book, linking to the shelf on Foundations. */
export function NowReading({
  className,
  valueClass,
  subClass,
  accent,
}: {
  className: string;
  valueClass: string;
  subClass: string;
  accent: string;
}) {
  const book = useReadingNow()?.[0];
  if (!book) return null;
  return (
    <div className={className} style={{ '--now': accent } as CSSProperties}>
      <dt>Reading</dt>
      <dd>
        <Link href="/orthodoxy/" className={valueClass}>
          {book.title}
          {book.author && <span className={subClass}>{book.author}</span>}
        </Link>
      </dd>
    </div>
  );
}

/** Foundations' shelf: every book open now, each a plate with its title. */
export function ReadingShelf({
  sectionClass,
  classes,
}: {
  sectionClass: string;
  classes: { shelf: string; spine: string; plate: string; title: string; author: string; status: string };
}) {
  const books = useReadingNow();
  if (!books?.length) return null;
  return (
    <section className={sectionClass}>
      <p className="eyebrow">Study</p>
      <h2 className="section-title">Reading</h2>
      <ul className={classes.shelf}>
        {books.map((book) => (
          <li key={`${book.title}|${book.author ?? ''}`} data-status="reading">
            <span className={classes.spine}>
              <span className={classes.plate}>{book.title}</span>
            </span>
            <span className={classes.title}>{book.title}</span>
            {book.author && <span className={classes.author}>{book.author}</span>}
            <span className={classes.status}>Open</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
