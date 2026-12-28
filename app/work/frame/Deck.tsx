'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import d from './deck.module.css';

// A DECK OF CARDS (his ask of 28 Dec 2026: "like a deck of cards that you can
// flip through"): one big card in front, the one before and the one after
// fanned out either side of it, smaller and dimmed, and the next two waiting
// off the edges so a turn slides every card along. Turned by a swipe, by the
// arrows, by the left and right keys, or by clicking a card at the side.
// Each card is as tall as what it carries: all of them share one grid cell.
// Games carries it (games/Games.tsx), and so does Ideas (ideas/Ideas.tsx).
//
// The keys work while no field has the focus, so typing in a card's form
// never turns the deck. Under reduced motion the cards change without moving.

export interface DeckProps<T> {
  items: T[];
  /** Each card's key. */
  keyOf: (item: T) => string;
  /** A card's face; `front` is true for the one in front. */
  render: (item: T, front: boolean) => ReactNode;
  /** What the deck is of, for the reader and the counter ("game", "idea"). */
  label: string;
  /** Start on this card, by key, where it is in the deck. */
  start?: string | null;
  /** Told the front card's key each time it changes. */
  onTurn?: (key: string) => void;
}

/** How far a swipe must travel, in CSS pixels, to turn a card. */
const SWIPE = 60;

function typing(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el as HTMLElement).isContentEditable;
}

export default function Deck<T>({ items, keyOf, render, label, start, onTurn }: DeckProps<T>) {
  const first = start ? Math.max(0, items.findIndex((i) => keyOf(i) === start)) : 0;
  const [at, setAt] = useState(first);
  const [drag, setDrag] = useState(0);
  const from = useRef<number | null>(null);
  const count = items.length;
  const front = count ? Math.min(at, count - 1) : 0;

  const turn = useCallback(
    (by: number) => {
      if (count < 2) return;
      const next = (front + by + count) % count;
      setAt(next);
      onTurn?.(keyOf(items[next]));
    },
    [count, front, items, keyOf, onTurn],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || typing()) return;
      if (event.key === 'ArrowRight') turn(1);
      else if (event.key === 'ArrowLeft') turn(-1);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [turn]);

  if (!count) return null;

  // The cards by their place: 0 in front, -1 and 1 either side, -2 and 2
  // waiting off the edges. A small deck shows each card once, nearest first.
  const used = new Set<number>();
  const shown: Array<{ n: number; item: T }> = [];
  for (const n of [0, 1, -1, 2, -2]) {
    const i = (((front + n) % count) + count) % count;
    if (used.has(i)) continue;
    used.add(i);
    shown.push({ n, item: items[i] });
  }

  return (
    <div className={d.deck} aria-roledescription="deck" aria-label={`${count} ${count === 1 ? label : `${label}s`}`}>
      <div
        className={d.stage}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('input, textarea, select, button, a')) return;
          from.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (from.current !== null) setDrag(e.clientX - from.current);
        }}
        onPointerUp={() => {
          if (from.current === null) return;
          if (drag <= -SWIPE) turn(1);
          else if (drag >= SWIPE) turn(-1);
          from.current = null;
          setDrag(0);
        }}
        onPointerCancel={() => {
          from.current = null;
          setDrag(0);
        }}
      >
        {shown.map(({ n, item }) => (
          <div
            key={keyOf(item)}
            className={d.card}
            data-pos={n}
            aria-hidden={n !== 0 ? true : undefined}
            onClick={Math.abs(n) === 1 ? () => turn(n) : undefined}
            style={n === 0 && drag ? { transform: `translateX(${drag}px) rotate(${drag / 40}deg)`, transition: 'none' } : undefined}
          >
            <div className={d.face} inert={n !== 0 ? true : undefined}>
              {render(item, n === 0)}
            </div>
          </div>
        ))}
      </div>
      {count > 1 && (
        <div className={d.controls}>
          <button type="button" className={d.arrow} onClick={() => turn(-1)} aria-label={`Previous ${label}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <span className={d.counter} aria-live="polite">
            {front + 1} of {count}
          </span>
          <button type="button" className={d.arrow} onClick={() => turn(1)} aria-label={`Next ${label}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
