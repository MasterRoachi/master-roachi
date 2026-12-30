'use client';

import { useState, type CSSProperties } from 'react';
import { getJson } from '../home/live';
import { GROUP_COLOURS, GROUP_NAMES, POSTERS, projectName, repoName } from '@/lib/work-posters';
import styles from './dashboard.module.css';

// What Today's band (Waiting.tsx) and the board below it (Dashboard.tsx)
// share: the board's and the rig's shapes and loaders, the posters, and the
// decision buttons. Today.tsx reads each once and hands them down.

export type Status = 'Waiting on you' | 'Answered' | 'Doing' | 'Up next' | 'Inbox' | 'Open' | 'Waiting on others';

export interface Item {
  repo: string;
  number: number;
  title: string;
  url: string;
  status: Status;
  group: string;
  keeper: string | null;
  recommended: string | null;
  /** The issue's labels; `needs-time` marks a question that needs time, not a quick answer. */
  labels?: string[];
  created_at: string;
  /** The issue's last change on GitHub, for the 7-day stale mark. */
  updated_at: string;
}

export interface Board {
  goodAt: string | null;
  ok: boolean;
  waiting: Item[];
  groups: Array<{ group: string; keeper: string | null; items: Item[] }>;
  /** Each project's card (project_cards): short repo name in lower case → picture hash. */
  cards?: Record<string, string>;
}

export interface Project {
  repo: string;
  /** The group of most of its work, for its colour. */
  group: string;
  /** Every group it holds work for: command holds several. */
  groups: string[];
  keeper: string | null;
  items: Item[];
  you: number;
  open: number;
  others: number;
  /** Doing or waiting, with no change for a week or more (work review p7). */
  stale: number;
}

export const loadBoard = () => getJson<Board>('/work/api/board');

/** A Waiting-on-you question that needs time rather than a quick answer (the needs-time label). */
export const needsTime = (item: Item) => item.labels?.includes('needs-time') ?? false;

// "Due elsewhere": what the CRM and Ohana say is due (worker/due.ts).
export interface DueItem {
  kind: string;
  title: string;
  due: string | null;
  url: string;
}
export interface DueSource {
  key: string;
  name: string;
  ok: boolean;
  error: string | null;
  items: DueItem[];
  total: number;
  /** The CRM's unpaid invoices: counts and a link only (worker/due.ts). */
  unpaid?: { overdue: number; unpaid: number; url: string };
}
export interface Due {
  /** The server's day in Johannesburg, so "late" is counted from the same day the CRM uses. */
  today: string;
  sources: DueSource[];
  /** The family tree's answers waiting to be looked at: a count and a link, or null (worker/due.ts). */
  family?: { waiting: number; url: string } | null;
  /** False when the family tree didn't answer. */
  familyOk?: boolean;
  reminder: { day: string; sent_at: string; text: string; reached: number | null; error: string | null } | null;
}
export const loadDue = () => getJson<Due>('/work/api/due');

// The rig's side, as /work/api/feeds serves it (worker/feeds.ts, RigBoard).
export interface Rig {
  feeds: Array<{ feed: string; generatedAt: string | null; items: number | null; stale: boolean }>;
  hosts: Array<{ hostname: string; project: string | null; alert: string }>;
  repos: Array<{ project: string; branch: string | null; ahead: number | null; behind: number | null; dirty: boolean; fetch_ok: boolean }>;
  counts: { hosts: number; repos: number; projects: number };
  checks?: Check[];
  dependabot?: Array<{ project: string; repo: string | null; prs: DependabotPr[] }>;
}

// One open Dependabot PR and gate-ci's result on its head (worker/feeds.ts).
export interface DependabotPr {
  number: number;
  url: string | null;
  commit: string | null;
  passed: boolean | null;
  exit: number | null;
  timedOut: boolean;
  ranAt: string | null;
  durationS: number | null;
}

// One project's check (command#34, worker/feeds.ts RepoCheck).
export interface Check {
  project: string;
  repo: string | null;
  state: 'none' | 'never' | 'passed' | 'failed';
  ranAt: string | null;
  durationS: number | null;
  current: boolean;
  ci: boolean;
  /** It ran out of time: slow, not failed. */
  timedOut?: boolean;
  figures: Record<string, number | string> | null;
}

export const loadRig = () => getJson<Rig>('/work/api/feeds');

/** How long ago, in plain words. */
export function ago(iso: string): string {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60_000);
  if (minutes < 60) return `${Math.max(minutes, 0)} min ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? `${hours} h ago` : `${Math.floor(hours / 24)} days ago`;
}

/** "Site", from "site". */
export const groupName = (group: string) => GROUP_NAMES[group] ?? group.charAt(0).toUpperCase() + group.slice(1);

/** The issue's short reference, as GitHub writes it. */
export const ref = (item: Item) => `${repoName(item.repo)}#${item.number}`;

/** How long an issue has been open, in whole days. */
export function age(created: string): string {
  const days = Math.floor((Date.now() - Date.parse(created)) / 86_400_000);
  return days < 1 ? 'today' : days === 1 ? '1 day' : `${days} days`;
}

/** A project's picture: its poster where the site has one, else a tile in its group's colour. */
export function Art({ repo, group, className, card, large }: { repo: string; group: string; className: string; card?: string; large?: boolean }) {
  // The project's own card, from the private bucket (his ask, 21 Dec 2026), before the public poster.
  if (card && /^[0-9a-f]{16}$/.test(card)) {
    return (
      <span className={className}>
        <img src={`/work/api/game-media?k=${card}.${large ? 'l' : 's'}.webp`} alt="" loading="lazy" decoding="async" />
      </span>
    );
  }
  const poster = POSTERS[repoName(repo)];
  if (poster) {
    return (
      <span className={`${className} ${poster.square ? styles.artSquare : ''}`}>
        <img src={poster.src} alt="" loading="lazy" decoding="async" />
      </span>
    );
  }
  const colour = GROUP_COLOURS[group] ?? '#555';
  return (
    <span className={`${className} ${styles.tile}`} style={{ '--tile': colour } as CSSProperties} aria-hidden="true">
      <b>{projectName(repo).charAt(0)}</b>
    </span>
  );
}

/**
 * The decision buttons on a Waiting-on-you card (command#30): take the
 * recommendation, or write an answer. Either asks once more before it posts,
 * because it writes a comment on GitHub. The Worker posts the comment and
 * swaps needs-decision for answered; Omega's timer moves the issue on.
 */
export function Answer({ item, onAnswered }: { item: Item; onAnswered: () => void }) {
  const [mode, setMode] = useState<'idle' | 'recommended' | 'own'>('idle');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    if (mode === 'idle') return;
    setSending(true);
    setError(null);
    try {
      const response = await fetch('/work/api/answer', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ repo: item.repo, number: item.number, kind: mode, text: mode === 'own' ? text : undefined }),
      });
      const got = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(got.error ?? `Refused (${response.status})`);
      onAnswered();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'It could not be sent');
    } finally {
      setSending(false);
    }
  };

  if (mode === 'idle') {
    return (
      <div className={styles.answer}>
        {item.recommended && (
          <button type="button" className={styles.answerTake} onClick={() => setMode('recommended')}>
            Take the recommendation
          </button>
        )}
        <button type="button" onClick={() => setMode('own')}>
          Answer…
        </button>
      </div>
    );
  }
  return (
    <div className={styles.answer}>
      {mode === 'own' ? (
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={4000}
          rows={3}
          placeholder="Your answer, posted on the issue"
          aria-label={`Your answer to ${ref(item)}`}
          autoFocus
        />
      ) : (
        <p className={styles.answerAsk}>Post “take the recommendation” on {ref(item)}?</p>
      )}
      {error && <p className={styles.answerError}>{error}</p>}
      <div className={styles.answerRow}>
        <button type="button" className={styles.answerTake} disabled={sending || (mode === 'own' && !text.trim())} onClick={() => void send()}>
          {sending ? 'Posting…' : 'Post it'}
        </button>
        <button type="button" disabled={sending} onClick={() => { setMode('idle'); setError(null); }}>
          Cancel
        </button>
      </div>
    </div>
  );
}

