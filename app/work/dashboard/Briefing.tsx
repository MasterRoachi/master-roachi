'use client';

import { useState, type CSSProperties } from 'react';
import { getJson, useLive } from '../home/live';
import styles from './briefing.module.css';

// The Morning Briefing on work.'s front page (command#28, 16 Dec 2026). His
// ruling: one page, the briefing on top, the live dashboard below; the
// claude.ai artifact stops once this shows it.
//
// The morning check-in builds the briefing as before (brief.js, then
// checkin-build) and POSTs checkin-build's window.BRIEFING to the Worker as
// the "briefing" feed (worker/feeds.ts). This reads it back from
// /work/api/briefing and draws it in the site's own dress: the day, the
// greeting, the saint and the quote; the links; Today's steps; the agents,
// each opening on its projects; the agenda, the panels and the findings.
//
// Waiting on you and the current cards are not drawn here: the dashboard
// below has them live from GitHub, ten minutes old at most.
//
// Read only, and nothing of it is built into the page, because this
// repository is public. Every string is text (React escapes it), a link is
// followed only when it is https, and a colour only when it is one.

type Obj = Record<string, unknown>;

interface BriefingRead {
  date: string | null;
  generatedAt: string | null;
  stale: boolean;
  briefing: Obj | null;
}

const loadBriefing = () => getJson<BriefingRead>('/work/api/briefing');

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

export default function Briefing() {
  const [read] = useLive(loadBriefing);
  const [open, setOpen] = useState<string | null>(null);

  if (!read) return null;
  const b = read.briefing;
  if (!b) {
    return <p className={styles.muted}>No Morning Briefing has come in yet.</p>;
  }

  const saint = (b.saint ?? {}) as Obj;
  const quote = (b.quote ?? {}) as Obj;
  const titles = (b.titles ?? {}) as Obj;
  const session = list(b.session);
  const agents = list(b.agents);
  const projects = list(b.projects);
  const findings = list(b.findings);
  const panels = list(b.panels);
  const days = list((b.agenda as Obj | undefined)?.days);
  const agenda = days.some((d) => list(d.entries).length) ? days : [];
  const links = list(b.links).filter((l) => href(l.url));
  const shown = agents.find((a) => text(a.key) === open);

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
        {links.length > 0 && (
          <nav className={styles.links} aria-label="Links">
            {links.map((l) => (
              <a key={text(l.url)} href={href(l.url)}>
                {text(l.label)}
              </a>
            ))}
          </nav>
        )}
      </header>

      {agents.length > 0 && (
        <section aria-label="Agents">
          <div className={styles.agents}>
            {agents.map((a) => {
              const key = text(a.key);
              return (
                <button
                  key={key}
                  type="button"
                  className={styles.agent}
                  style={{ '--agent': colour(a.colour) ?? 'var(--line)' } as CSSProperties}
                  aria-expanded={open === key}
                  onClick={() => setOpen(open === key ? null : key)}
                >
                  <b>{strings(a.names).join(' & ') || key}</b>
                  <span>{text(a.role)}</span>
                  {text(a.line) && <small className={a.warn ? styles.warnText : undefined}>{text(a.line)}</small>}
                </button>
              );
            })}
          </div>
          {shown && (
            <div className={styles.agentProjects}>
              {text(shown.note) && <p className={styles.muted}>{text(shown.note)}</p>}
              {projects
                .filter((p) => text(p.agent) === text(shown.key))
                .map((p) => {
                  const progress = (p.progress ?? {}) as Obj;
                  const pct = typeof progress.pct === 'number' ? Math.max(0, Math.min(100, progress.pct)) : null;
                  return (
                    <article key={text(p.key)} className={styles.project}>
                      <div className={styles.projectHead}>
                        <Maybe url={p.url}>
                          <b>{text(p.name)}</b>
                        </Maybe>
                        <span className={styles[`state_${text(p.state)}`] ?? styles.muted}>{text(p.state)}</span>
                        {pct !== null && <span className={styles.muted}>{pct}%</span>}
                      </div>
                      {pct !== null && (
                        <div className={styles.bar}>
                          <i style={{ width: `${pct}%` }} />
                        </div>
                      )}
                      {text(p.now) && <p>{text(p.now)}</p>}
                      {Array.isArray(p.left) && p.left.length > 0 && (
                        <ul className={styles.left}>
                          {(p.left as unknown[]).map((l, n) => (
                            <li key={n}>{typeof l === 'string' ? l : text((l as Obj)?.what)}</li>
                          ))}
                        </ul>
                      )}
                      {text(p.meta) && <small className={styles.muted}>{text(p.meta)}</small>}
                    </article>
                  );
                })}
            </div>
          )}
        </section>
      )}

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
