'use client';

import type { ReactNode } from 'react';
import { getJson } from '../home/live';
import styles from './briefing.module.css';

// The Morning Briefing on Today, work.'s front page (command#28, 16 Dec
// 2026). His ruling: one page, the briefing on top, the live board below.
//
// The morning check-in builds the briefing (brief.js, then checkin-build) and
// POSTs checkin-build's window.BRIEFING to the Worker as the "briefing" feed
// (worker/feeds.ts). Today.tsx reads it back from /work/api/briefing and this
// draws it in the site's own dress: the day, the greeting, the saint and the
// quote; then Waiting on you, its first section (work review p4, Waiting.tsx);
// Today's steps; the agenda, the panels and the findings.
//
// Left out, by his picks of 16 Dec 2026 (work review):
//   - the links row (p5): three of its five bounced back to this page, and
//     all five are in the menu;
//   - the agent cards and their project lists (p6): the cards became the
//     board's group chips, and each project's progress, now and left moved
//     into its poster's drawer (plans.ts);
//   - the "Behind and overdue" panel (p7): stale work is marked on its
//     poster instead, worked out from the live board.
// The briefing's own Waiting on you and current cards were never drawn: the
// band and the board have them live from GitHub, ten minutes old at most.
//
// Read only, and nothing of it is built into the page, because this
// repository is public. Every string is text (React escapes it), a link is
// followed only when it is https, and a colour only when it is one.

type Obj = Record<string, unknown>;

export interface BriefingRead {
  date: string | null;
  generatedAt: string | null;
  stale: boolean;
  briefing: Obj | null;
}

export const loadBriefing = () => getJson<BriefingRead>('/work/api/briefing');

const list = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter((x): x is Obj => !!x && typeof x === 'object') : []);
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x) : []);
const text = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
const href = (v: unknown): string | undefined => (typeof v === 'string' && v.startsWith('https://') ? v : undefined);
const colour = (v: unknown): string | undefined =>
  typeof v === 'string' && /^(oklch|rgb|hsl)\([\d\s.,%/a-z-]+\)$|^#[0-9a-f]{3,8}$/i.test(v) ? v : undefined;

/** "Wednesday 16 December", from the briefing's YYYY-MM-DD. */
function dayLine(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
}

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function builtAt(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
}

/** A link when the url is https, plain text otherwise. */
function Maybe({ url, children, className }: { url: unknown; children: React.ReactNode; className?: string }) {
  const to = href(url);
  return to ? (
    <a href={to} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <span className={className}>{children}</span>
  );
}

/**
 * One titled list of plain rows, as the kit's panels are. Folded shut with
 * its count, so the long lists (ideas, loose ends) don't push the live
 * dashboard off the screen.
 */
function Panel({ title, rows, empty }: { title: string; rows: Obj[]; empty?: string }) {
  if (!rows.length && !empty) return null;
  return (
    <details className={styles.card}>
      <summary>
        {title} <span>{rows.length || ''}</span>
      </summary>
      {rows.length ? (
        <ul className={styles.rows}>
          {rows.map((r, n) => (
            <li key={n} className={r.quiet ? styles.quiet : r.warn ? styles.warn : undefined}>
              {text(r.who) && <b style={{ color: colour(r.colour) }}>{text(r.who)}</b>}
              <Maybe url={r.url}>{text(r.what)}</Maybe>
              {text(r.note) && <small>{text(r.note)}</small>}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.muted}>{empty}</p>
      )}
    </details>
  );
}

/** The panels the check-in sends that are not drawn: stale work is on the posters (work review p7). */
const DROPPED_PANELS = ['behind'];

export default function Briefing({ read, band }: { read: BriefingRead | null; band: ReactNode }) {
  // Waiting on you does not wait for the briefing: it is drawn alone until the
  // briefing arrives, and if none has come in.
  const b = read?.briefing;
  if (!read || !b) {
    return (
      <div className={styles.briefing}>
        {read && <p className={styles.muted}>No Morning Briefing has come in yet.</p>}
        {band}
      </div>
    );
  }

  const saint = (b.saint ?? {}) as Obj;
  const quote = (b.quote ?? {}) as Obj;
  const titles = (b.titles ?? {}) as Obj;
  const session = list(b.session);
  const findings = list(b.findings);
  const panels = list(b.panels).filter((p) => !DROPPED_PANELS.includes(text(p.id)));
  const days = list((b.agenda as Obj | undefined)?.days);
  const agenda = days.some((d) => list(d.entries).length) ? days : [];

  return (
    <div className={styles.briefing}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>
          {read.date ? dayLine(read.date) : ''}
          {typeof b.week === 'number' ? ` · week ${b.week}` : ''}
          {read.generatedAt && (
            <span className={read.stale ? styles.stale : undefined}>
              {' · '}
              {read.stale ? 'not rebuilt since ' : 'built '}
              {builtAt(read.generatedAt)}
            </span>
          )}
        </p>
        <h2 className={styles.greeting}>{greeting()}, Master Roachi.</h2>
        {text(saint.name) && (
          <p className={styles.saint}>
            Today: <Maybe url={saint.url}>{text(saint.name)}</Maybe>
            {strings(saint.also).length > 0 && <small> · also {strings(saint.also).join(', ')}</small>}
          </p>
        )}
        {text(quote.text) && (
          <blockquote className={styles.quote}>
            <p>{text(quote.text)}</p>
            {text(quote.source) && <cite>{text(quote.source)}</cite>}
          </blockquote>
        )}
      </header>

      {band}

      {session.length > 0 && (
        <section className={styles.card}>
          <h3>{text(titles.session) || 'Today'}</h3>
          <ol className={styles.steps}>
            {session.map((s, n) => (
              <li key={n}>
                {text(s.who) && <b>{text(s.who)}</b>}
                <span>{text(s.what)}</span>
                {text(s.note) && <small>{text(s.note)}</small>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {agenda.length > 0 && (
        <section className={styles.card}>
          <h3>{text((b.agenda as Obj).title) || 'This week'}</h3>
          <div className={styles.week}>
            {agenda.map((d) => (
              <div key={text(d.date) || text(d.label)} className={d.today ? styles.today : undefined}>
                <b>{text(d.label)}</b>
                {list(d.entries).map((e, n) => (
                  <Maybe key={n} url={e.url} className={styles.entry}>
                    {text(e.time) && `${text(e.time)} `}
                    {text(e.what) || text(e.title)}
                  </Maybe>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      <div className={styles.pair}>
        {panels.map((p) => (
          <Panel key={text(p.id)} title={text(p.title)} rows={list(p.rows)} />
        ))}
        {findings.length > 0 && (
          <Panel
            title="The docs disagree, and loose ends"
            rows={findings.map((f) => ({ who: f.project, what: f.what, note: f.note }))}
          />
        )}
      </div>
    </div>
  );
}
