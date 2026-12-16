'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { getJson, useLive } from '../home/live';
import { GROUP_COLOURS, POSTERS, projectName, repoName } from '@/lib/work-posters';
import styles from './dashboard.module.css';

// The work dashboard (command#26), redone on his word of 16 Dec 2026: "it
// needs images, game posters, more interactivity". His pick of the three put
// to him, "Decisions + poster wall":
//
//   - WAITING ON YOU across the top, a row of decision cards that scrolls
//     sideways, oldest first, each with its project's poster and the issue's
//     **Recommended:** line. ‹ › step through it on a computer.
//   - CHIPS by group, and a search, which narrow both the row and the wall.
//   - THE WALL, one poster per project (a repository), with what is waiting
//     on him, in hand (doing, up next or in the inbox), and waiting on others
//     counted on it. A project with no
//     picture on the public site is a tile in its group's colour.
//   - A PANEL that slides in when a poster is pressed: that project's issues
//     by status, each opening on GitHub. Escape or the backdrop closes it.
//
//   - THE RIG, between the two: each of Omega's feeds' age, the hosts it
//     raised an alert on, and the repos with something to push, pull or
//     commit (command#27, /work/api/feeds).
//
// Read only. The list is GitHub's, polled every ten minutes into D1 by the
// Worker (worker/work-board.ts) and read at runtime from /work/api/board.
// Nothing of it is built into this page, because this repository is public.

type Status = 'Waiting on you' | 'Answered' | 'Doing' | 'Up next' | 'Inbox' | 'Open' | 'Waiting on others';

interface Item {
  repo: string;
  number: number;
  title: string;
  url: string;
  status: Status;
  group: string;
  keeper: string | null;
  recommended: string | null;
  created_at: string;
}

interface Board {
  goodAt: string | null;
  ok: boolean;
  waiting: Item[];
  groups: Array<{ group: string; keeper: string | null; items: Item[] }>;
}

interface Project {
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
}

const loadBoard = () => getJson<Board>('/work/api/board');

// The rig's side, as /work/api/feeds serves it (worker/feeds.ts, RigBoard).
interface Rig {
  feeds: Array<{ feed: string; generatedAt: string | null; items: number | null; stale: boolean }>;
  hosts: Array<{ hostname: string; project: string | null; alert: string }>;
  repos: Array<{ project: string; branch: string | null; ahead: number | null; behind: number | null; dirty: boolean; fetch_ok: boolean }>;
  counts: { hosts: number; repos: number; projects: number };
  checks?: Check[];
  dependabot?: Array<{ project: string; repo: string | null; prs: DependabotPr[] }>;
}

// One open Dependabot PR and gate-ci's result on its head (worker/feeds.ts).
interface DependabotPr {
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
interface Check {
  project: string;
  repo: string | null;
  state: 'none' | 'never' | 'passed' | 'failed';
  ranAt: string | null;
  durationS: number | null;
  current: boolean;
  ci: boolean;
  figures: Record<string, number | string> | null;
}

/** A check older than this, or on an older commit, is drawn faded. */
const CHECK_FRESH_DAYS = 7;

/**
 * The check for a poster's repository. Two projects can share a repo (the
 * site and the Library do); a failure wins, then the latest run.
 */
function checkFor(rig: Rig | null, repo: string): Check | null {
  const mine = (rig?.checks ?? []).filter((c) => c.repo?.toLowerCase() === repo.toLowerCase());
  if (!mine.length) return null;
  // A result on the pushed head beats an older one; then a failure wins.
  const rank = { failed: 0, passed: 1, never: 2, none: 3 } as const;
  return [...mine].sort(
    (a, b) => Number(b.current) - Number(a.current) || rank[a.state] - rank[b.state] || (b.ranAt ?? '').localeCompare(a.ranAt ?? ''),
  )[0];
}

/** A repo's open Dependabot PRs, once each, oldest number first. */
function dependabotFor(rig: Rig | null, repo: string): DependabotPr[] {
  const seen = new Map<number, DependabotPr>();
  for (const d of rig?.dependabot ?? []) {
    if (d.repo?.toLowerCase() !== repo.toLowerCase()) continue;
    for (const pr of d.prs) if (!seen.has(pr.number)) seen.set(pr.number, pr);
  }
  return [...seen.values()].sort((a, b) => a.number - b.number);
}

function prMark(pr: DependabotPr): string {
  if (pr.commit === null || pr.passed === null) return '…';
  if (pr.timedOut) return '✗ timed out';
  return pr.passed ? '✓' : '✗';
}

function prWords(pr: DependabotPr): string {
  if (pr.commit === null || pr.passed === null) return 'waiting for its check';
  const when = pr.ranAt ? ` ${ago(pr.ranAt)}` : '';
  if (pr.timedOut) return `check timed out${when}`;
  return `${pr.passed ? 'check passed' : `check failed${pr.exit !== null ? ` (exit ${pr.exit})` : ''}`}${when}`;
}

/** The poster's Dependabot line: plain text, since the poster is a button. */
function DependabotLine({ prs }: { prs: DependabotPr[] }) {
  if (!prs.length) return null;
  const title = prs.map((pr) => `#${pr.number}: ${prWords(pr)}`).join('\n');
  return (
    <span className={styles.dependabot} title={title}>
      Dependabot: {prs.map((pr) => `#${pr.number} ${prMark(pr)}`).join(' · ')}
    </span>
  );
}

function olderThanDays(iso: string, days: number): boolean {
  return Date.now() - Date.parse(iso) > days * 86_400_000;
}

/** The cell on a poster: passed or failed and how long ago, figures on hover. */
function CheckCell({ check }: { check: Check | null }) {
  if (!check || check.state === 'none') return null;
  if (check.state === 'never') return <span className={styles.checkNever}>check never run</span>;
  const old = !check.ranAt || olderThanDays(check.ranAt, CHECK_FRESH_DAYS);
  const figures = check.figures ? Object.entries(check.figures).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`) : [];
  const title = [
    check.state === 'passed' ? 'Check passed' : 'Check failed',
    check.ranAt ? new Date(check.ranAt).toLocaleString('en-GB') : '',
    check.durationS !== null ? `${check.durationS} s` : '',
    check.ci ? 'run by gate-ci on the pushed code' : 'run in the working folder',
    check.current ? 'on the latest pushed commit' : 'on an older commit',
    ...figures,
  ]
    .filter(Boolean)
    .join('\n');
  const cls = [check.state === 'passed' ? styles.checkPass : styles.checkFail, old || !check.current ? styles.checkFaded : ''].join(' ');
  return (
    <span className={cls} title={title}>
      {check.state === 'passed' ? '✓ check' : '✗ check'} {check.ranAt ? ago(check.ranAt) : ''}
    </span>
  );
}

const loadRig = () => getJson<Rig>('/work/api/feeds');

/** How long ago, in plain words. */
function ago(iso: string): string {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60_000);
  if (minutes < 60) return `${Math.max(minutes, 0)} min ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? `${hours} h ago` : `${Math.floor(hours / 24)} days ago`;
}

/** What is wrong with a repo, in a few words. */
function repoFlags(r: Rig['repos'][number]): string {
  const out: string[] = [];
  if (!r.fetch_ok) out.push('fetch failed');
  if (r.dirty) out.push('uncommitted changes');
  if (r.ahead) out.push(`${r.ahead} to push`);
  if (r.behind) out.push(`${r.behind} behind`);
  return out.join(' · ');
}

/**
 * The rig (command#27): what Omega's timers last reported. Each feed's age,
 * red once stale (36 h); the hosts the rig raised an alert on; the repos with
 * something to do. Quiet when all is well, and absent until a feed arrives.
 */
function RigPanel({ rig }: { rig: Rig | null }) {
  if (!rig || rig.feeds.every((f) => !f.generatedAt)) return null;
  const failed = (rig.checks ?? []).filter((c) => c.state === 'failed');
  const fine = rig.hosts.length === 0 && rig.repos.length === 0 && failed.length === 0;
  return (
    <section className={styles.rig} aria-label="The rig">
      <div className={styles.sectionHead}>
        <h2>
          The rig <span>{rig.hosts.length + rig.repos.length + failed.length || ''}</span>
        </h2>
        <div className={styles.feedAges}>
          {rig.feeds.map((f) => (
            <span key={f.feed} className={f.stale ? styles.feedStale : styles.feedFresh} title={f.generatedAt ?? 'never'}>
              {f.feed} {f.generatedAt ? ago(f.generatedAt) : 'never'}
            </span>
          ))}
        </div>
      </div>
      {fine ? (
        <p className={styles.empty}>
          {rig.counts.hosts} hosts as they should be, {rig.counts.repos} repositories clean and in step.
        </p>
      ) : (
        <ul className={styles.rigList}>
          {rig.hosts.map((h) => (
            <li key={h.hostname}>
              <i className={styles.dotBad} />
              <b>{h.hostname}</b>
              <span>{h.alert}</span>
            </li>
          ))}
          {failed.map((c) => (
            <li key={`check-${c.project}`}>
              <i className={styles.dotBad} />
              <b>{c.project}</b>
              <span>check failed{c.ranAt ? ` · ${ago(c.ranAt)}` : ''}</span>
            </li>
          ))}
          {rig.repos.map((r) => (
            <li key={r.project}>
              <i className={r.fetch_ok ? styles.dotGold : styles.dotBad} />
              <b>{r.project}</b>
              <span>
                {r.branch ? `${r.branch} · ` : ''}
                {repoFlags(r)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const STATUSES: Status[] = ['Waiting on you', 'Answered', 'Doing', 'Up next', 'Inbox', 'Open', 'Waiting on others'];

/**
 * The decision buttons on a Waiting-on-you card (command#30): take the
 * recommendation, or write an answer. Either asks once more before it posts,
 * because it writes a comment on GitHub. The Worker posts the comment and
 * swaps needs-decision for answered; Omega's timer moves the issue on.
 */
function Answer({ item, onAnswered }: { item: Item; onAnswered: () => void }) {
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

/** "Site", from "site". */
const groupName = (group: string) => group.charAt(0).toUpperCase() + group.slice(1);

/** The issue's short reference, as GitHub writes it. */
const ref = (item: Item) => `${repoName(item.repo)}#${item.number}`;

/** How long an issue has been open, in whole days. */
function age(created: string): string {
  const days = Math.floor((Date.now() - Date.parse(created)) / 86_400_000);
  return days < 1 ? 'today' : days === 1 ? '1 day' : `${days} days`;
}

/** When the list was read, in his time. */
function readAt(iso: string): string {
  return new Date(iso).toLocaleString('en-ZA', {
    timeZone: 'Africa/Johannesburg',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** A project's picture: its poster where the site has one, else a tile in its group's colour. */
function Art({ repo, group, className }: { repo: string; group: string; className: string }) {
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

export default function Dashboard() {
  const [board, reloadBoard] = useLive(loadBoard);
  const [answered, setAnswered] = useState<string[]>([]);
  const [rig] = useLive(loadRig);
  const [group, setGroup] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [openRepo, setOpenRepo] = useState<string | null>(null);
  const row = useRef<HTMLUListElement>(null);

  // An answer shows at once; the board agrees from the Worker's next read.
  const all = useMemo(
    () =>
      (board?.groups.flatMap((g) => g.items) ?? []).map((item) =>
        item.status === 'Waiting on you' && answered.includes(ref(item)) ? { ...item, status: 'Answered' as Status } : item,
      ),
    [board, answered],
  );

  // The chips and the search narrow everything below them.
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      (item) =>
        (!group || item.group === group) &&
        (!q || item.title.toLowerCase().includes(q) || projectName(item.repo).toLowerCase().includes(q) || ref(item).includes(q)),
    );
  }, [all, group, query]);

  const waiting = useMemo(
    () =>
      shown
        .filter((i) => i.status === 'Waiting on you' || i.status === 'Answered')
        .sort((a, b) => Number(a.status === 'Answered') - Number(b.status === 'Answered') || a.created_at.localeCompare(b.created_at)),
    [shown],
  );

  const projects = useMemo(() => {
    const by = new Map<string, Project>();
    for (const item of shown) {
      const p = by.get(item.repo) ?? { repo: item.repo, group: item.group, groups: [], keeper: item.keeper, items: [], you: 0, open: 0, others: 0 };
      p.items.push(item);
      if (!p.groups.includes(item.group)) p.groups.push(item.group);
      if (item.status === 'Waiting on you') p.you += 1;
      else if (item.status === 'Waiting on others') p.others += 1;
      else p.open += 1;
      by.set(item.repo, p);
    }
    for (const p of by.values()) {
      const tally = (g: string) => p.items.filter((i) => i.group === g).length;
      p.groups.sort((a, b) => tally(b) - tally(a));
      p.group = p.groups[0];
    }
    return [...by.values()].sort((a, b) => b.you - a.you || b.items.length - a.items.length || a.repo.localeCompare(b.repo));
  }, [shown]);

  const groups = useMemo(() => (board?.groups ?? []).map((g) => ({ group: g.group, count: g.items.length })), [board]);

  const open = openRepo ? all.filter((i) => i.repo === openRepo) : [];

  // The panel closes on Escape, as the header's sheet does.
  useEffect(() => {
    if (!openRepo) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenRepo(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openRepo]);

  const step = (dir: 1 | -1) => {
    const el = row.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' });
  };

  // A home never shows an error (home/live.ts): until the board arrives, or if
  // it cannot be read, the page says only that it is reading.
  if (!board) return <p className={styles.reading}>Reading the list…</p>;

  const count = (status: Status) => all.filter((i) => i.status === status).length;
  const counts = {
    you: count('Waiting on you'),
    doing: count('Doing'),
    next: count('Up next'),
    inbox: count('Inbox'),
    open: count('Open'),
    others: count('Waiting on others'),
    answered: count('Answered'),
  };

  return (
    <div className={styles.page}>
      <div className={styles.summary}>
        <span className={styles.statYou}>
          <b>{counts.you}</b> waiting on you
        </span>
        {counts.answered > 0 && (
          <span className={styles.stat}>
            <b>{counts.answered}</b> answered, moving
          </span>
        )}
        <span className={styles.stat}>
          <b>{counts.doing}</b> doing
        </span>
        <span className={styles.stat}>
          <b>{counts.next}</b> up next
        </span>
        <span className={styles.stat}>
          <b>{counts.inbox}</b> in the inbox
        </span>
        {counts.open > 0 && (
          <span className={styles.stat}>
            <b>{counts.open}</b> with no status
          </span>
        )}
        <span className={styles.stat}>
          <b>{counts.others}</b> waiting on others
        </span>
        <span className={styles.asOf}>
          {board.goodAt ? `As of ${readAt(board.goodAt)}${board.ok ? '' : ' · the latest read failed'}` : 'Not read from GitHub yet'}
        </span>
      </div>

      <div className={styles.filters}>
        <div className={styles.chips} role="group" aria-label="Group">
          <button type="button" className={styles.chip} aria-pressed={group === null} onClick={() => setGroup(null)}>
            All <span>{all.length}</span>
          </button>
          {groups.map((g) => (
            <button
              key={g.group}
              type="button"
              className={styles.chip}
              style={{ '--chip': GROUP_COLOURS[g.group] ?? '#777' } as CSSProperties}
              aria-pressed={group === g.group}
              onClick={() => setGroup(group === g.group ? null : g.group)}
            >
              {groupName(g.group)} <span>{g.count}</span>
            </button>
          ))}
        </div>
        <input
          className={styles.search}
          type="search"
          placeholder="Search"
          aria-label="Search the work"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <section className={styles.decisions} aria-label="Waiting on you">
        <div className={styles.sectionHead}>
          <h2>
            Waiting on you <span>{waiting.filter((i) => i.status === 'Waiting on you').length}</span>
          </h2>
          <div className={styles.arrows}>
            <button type="button" onClick={() => step(-1)} aria-label="Back">
              ‹
            </button>
            <button type="button" onClick={() => step(1)} aria-label="On">
              ›
            </button>
          </div>
        </div>
        {waiting.length ? (
          <ul className={styles.row} ref={row}>
            {waiting.map((item) => (
              <li
                key={`${item.repo}#${item.number}`}
                className={item.status === 'Answered' ? `${styles.decision} ${styles.decisionDone}` : styles.decision}
              >
                <button type="button" className={styles.decisionArt} onClick={() => setOpenRepo(item.repo)} title={`${projectName(item.repo)}: all its work`}>
                  <Art repo={item.repo} group={item.group} className={styles.art} />
                  <span className={styles.decisionProject}>{projectName(item.repo)}</span>
                </button>
                <a className={`${styles.decisionBody} card-link`} href={item.url}>
                  <b>{item.title}</b>
                  {item.recommended ? (
                    <span className={styles.recommended}>
                      <i>Recommended</i> {item.recommended}
                    </span>
                  ) : (
                    <span className={styles.noRec}>No recommendation written.</span>
                  )}
                  <span className={styles.meta}>
                    {ref(item)} · {age(item.created_at)} <em>GitHub ↗</em>
                  </span>
                </a>
                {item.status === 'Answered' ? (
                  <p className={styles.answeredNote}>Answered, moving…</p>
                ) : (
                  <Answer
                    item={item}
                    onAnswered={() => {
                      setAnswered((list) => [...list, ref(item)]);
                      void reloadBoard();
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>Nothing here is waiting on you.</p>
        )}
      </section>

      <RigPanel rig={rig} />

      <section aria-label="Projects">
        <div className={styles.sectionHead}>
          <h2>
            Projects <span>{projects.length}</span>
          </h2>
        </div>
        <ul className={styles.wall}>
          {projects.map((p) => (
            <li key={p.repo}>
              <button type="button" className={`${styles.poster} card-link`} onClick={() => setOpenRepo(p.repo)} aria-haspopup="dialog">
                <Art repo={p.repo} group={p.group} className={styles.posterArt} />
                <span className={styles.posterText}>
                  <b>{projectName(p.repo)}</b>
                  <span className={styles.posterGroup} style={{ '--chip': GROUP_COLOURS[p.group] ?? '#777' } as CSSProperties}>
                    {p.groups.map(groupName).join(' · ')}
                  </span>
                  <CheckCell check={checkFor(rig, p.repo)} />
                  <DependabotLine prs={dependabotFor(rig, p.repo)} />
                </span>
                <span className={styles.counts}>
                  {p.you > 0 && <span className={styles.countYou} title="Waiting on you">{p.you}</span>}
                  {p.open > 0 && <span className={styles.countOpen} title="Doing, up next or in the inbox">{p.open}</span>}
                  {p.others > 0 && <span className={styles.countOthers} title="Waiting on others">{p.others}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {projects.length === 0 && <p className={styles.empty}>Nothing matches.</p>}
      </section>

      {openRepo && (
        <>
          <div className={styles.backdrop} onClick={() => setOpenRepo(null)} aria-hidden="true" />
          <aside className={styles.drawer} role="dialog" aria-modal="true" aria-label={projectName(openRepo)}>
            <div className={styles.drawerTop}>
              <Art repo={openRepo} group={open[0]?.group ?? ''} className={styles.drawerArt} />
              <button type="button" className={styles.close} onClick={() => setOpenRepo(null)} aria-label="Close" autoFocus>
                ×
              </button>
            </div>
            <div className={styles.drawerHead}>
              <h2>{projectName(openRepo)}</h2>
              <p>
                {[...new Set(open.map((i) => i.group))].map(groupName).join(' · ')}
                {new Set(open.map((i) => i.keeper)).size === 1 && open[0]?.keeper ? ` · kept by ${open[0].keeper}` : ''} · {open.length} open
              </p>
            </div>
            {dependabotFor(rig, openRepo).length > 0 && (
              <div className={styles.drawerGroup}>
                <h3>
                  Dependabot <span>{dependabotFor(rig, openRepo).length}</span>
                </h3>
                <ul>
                  {dependabotFor(rig, openRepo).map((pr) => (
                    <li key={pr.number}>
                      <a href={pr.url ?? undefined} className={styles.issue}>
                        <b>
                          #{pr.number} {prMark(pr)}
                        </b>
                        <span className={styles.meta}>
                          {prWords(pr)} {pr.url && <em>↗</em>}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {STATUSES.map((status) => {
              const list = open.filter((i) => i.status === status).sort((a, b) => a.created_at.localeCompare(b.created_at));
              if (!list.length) return null;
              return (
                <div key={status} className={styles.drawerGroup}>
                  <h3 className={status === 'Waiting on you' ? styles.headYou : undefined}>
                    {status} <span>{list.length}</span>
                  </h3>
                  <ul>
                    {list.map((item) => (
                      <li key={item.number}>
                        <a href={item.url} className={styles.issue}>
                          <b>{item.title}</b>
                          {item.recommended && <span className={styles.recommended}>{item.recommended}</span>}
                          <span className={styles.meta}>
                            #{item.number} · {age(item.created_at)} <em>↗</em>
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </aside>
        </>
      )}
    </div>
  );
}
