'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { GROUP_COLOURS, projectName } from '@/lib/work-posters';
import SiteActions from '../SiteActions';
import { age, ago, Art, groupName, ref, type Board, type Check, type DependabotPr, type Item, type Project, type Rig, type Status } from './parts';
import { plansFor, type Plan } from './plans';
import styles from './dashboard.module.css';

// Today's board, under the briefing and its Waiting on you band (Today.tsx).
// The work dashboard (command#26), redone on his word of 16 Dec 2026: "it
// needs images, game posters, more interactivity". His pick of the three put
// to him, "Decisions + poster wall"; the decision cards moved up into the
// band the same day (his pick, work review p4).
//
//   - CHIPS by group, and a search, which narrow the wall. The chips are also
//     what the briefing's agent cards became (his pick, 16 Dec 2026, work
//     review p6): each group's colour and count, and a tap filters.
//   - THE RIG: each of Omega's feeds' age, the hosts it raised an alert on,
//     the failed checks and the repos with something to push, pull or commit
//     (command#27, /work/api/feeds), and the site card, what is live and
//     Rebuild (his pick, work review p3).
//   - THE WALL, one poster per project (a repository), with what is waiting
//     on him, in hand (doing, up next or in the inbox), and waiting on others
//     counted on it. A project with no picture on the public site is a tile in
//     its group's colour. A poster with work gone quiet has a red edge and
//     says how many (his pick, work review p7).
//   - A PANEL that slides in when a poster is pressed: the check-in's word on
//     the project (progress, now and what is left; work review p6), then its
//     Dependabot PRs and its issues by status, each opening on GitHub. Escape
//     or the backdrop closes it.
//
// Read only. The list is GitHub's, polled every ten minutes into D1 by the
// Worker (worker/work-board.ts) and read at runtime from /work/api/board.
// Nothing of it is built into this page, because this repository is public.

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
 * red once stale (36 h); the hosts the rig raised an alert on; the failed
 * checks; the repos with something to do. Quiet when all is well. Then the
 * site card: what is live against main, and Rebuild (his pick, 16 Dec 2026,
 * work review p3), which was on the admin home until the homes folded.
 */
function RigPanel({ rig }: { rig: Rig | null }) {
  const reported = !!rig && rig.feeds.some((f) => f.generatedAt);
  const failed = (rig?.checks ?? []).filter((c) => c.state === 'failed');
  const flags = reported ? rig.hosts.length + rig.repos.length + failed.length : 0;
  return (
    <section className={styles.rig} aria-label="The rig">
      <div className={styles.sectionHead}>
        <h2>
          The rig <span>{flags || ''}</span>
        </h2>
        {reported && (
          <div className={styles.feedAges}>
            {rig.feeds.map((f) => (
              <span key={f.feed} className={f.stale ? styles.feedStale : styles.feedFresh} title={f.generatedAt ?? 'never'}>
                {f.feed} {f.generatedAt ? ago(f.generatedAt) : 'never'}
              </span>
            ))}
          </div>
        )}
      </div>
      {reported &&
        (flags === 0 ? (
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
        ))}
      <div className={styles.site}>
        <SiteActions plain />
      </div>
    </section>
  );
}

const STATUSES: Status[] = ['Waiting on you', 'Answered', 'Doing', 'Up next', 'Inbox', 'Open', 'Waiting on others'];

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

/** Doing or waiting, and no change on GitHub for this long: stale (work review p7). */
const STALE_DAYS = 7;
const STALE_STATUSES: Status[] = ['Doing', 'Waiting on you', 'Waiting on others'];

function isStale(item: Item, now: number): boolean {
  return STALE_STATUSES.includes(item.status) && now - Date.parse(item.updated_at) > STALE_DAYS * 86_400_000;
}

/** The check-in's word on a project, at the top of its drawer (work review p6). */
function PlanPanel({ plan, named }: { plan: Plan; named: boolean }) {
  return (
    <div className={styles.plan}>
      <div className={styles.planHead}>
        {named && <b className={styles.planName}>{plan.name}</b>}
        {plan.state && <span className={styles.planState}>{plan.state}</span>}
        {plan.pct !== null && <span>{plan.pct}%</span>}
      </div>
      {plan.pct !== null && (
        <div className={styles.planBar}>
          <i style={{ width: `${plan.pct}%` }} />
        </div>
      )}
      {plan.now && <p>{plan.now}</p>}
      {plan.left.length > 0 && (
        <>
          <h3>Left</h3>
          <ul>
            {plan.left.map((l, n) => (
              <li key={n}>{l}</li>
            ))}
          </ul>
        </>
      )}
      {plan.meta && <small>{plan.meta}</small>}
    </div>
  );
}

/** A poster: a game with a page opens it (his pick, 16 Dec 2026, g1); anything else opens the drawer. */
function PosterLink({ game, className, onOpen, children }: { game: string | undefined; className: string; onOpen: () => void; children: ReactNode }) {
  if (game) {
    return (
      <Link href={`/work/games/?g=${encodeURIComponent(game)}`} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={className} onClick={onOpen} aria-haspopup="dialog">
      {children}
    </button>
  );
}

export default function Dashboard({
  board,
  all,
  rig,
  plans,
  gamePages,
  openRepo,
  onOpen,
}: {
  board: Board | null;
  /** Every item, answers already applied (Today.tsx). */
  all: Item[];
  rig: Rig | null;
  /** The briefing's projects, for the drawer. */
  plans: Plan[];
  /** Games with a page of their own, by repo in lower case: their posters open it (g1). */
  gamePages: Record<string, string>;
  openRepo: string | null;
  onOpen: (repo: string | null) => void;
}) {
  const [group, setGroup] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  // Read once a render of the board, so every poster agrees on "now".
  const [now] = useState(() => Date.now());

  // The chips and the search narrow the wall.
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      (item) =>
        (!group || item.group === group) &&
        (!q || item.title.toLowerCase().includes(q) || projectName(item.repo).toLowerCase().includes(q) || ref(item).includes(q)),
    );
  }, [all, group, query]);

  const projects = useMemo(() => {
    const by = new Map<string, Project>();
    for (const item of shown) {
      const p = by.get(item.repo) ?? { repo: item.repo, group: item.group, groups: [], keeper: item.keeper, items: [], you: 0, open: 0, others: 0, stale: 0 };
      p.items.push(item);
      if (!p.groups.includes(item.group)) p.groups.push(item.group);
      if (item.status === 'Waiting on you') p.you += 1;
      else if (item.status === 'Waiting on others') p.others += 1;
      else p.open += 1;
      if (isStale(item, now)) p.stale += 1;
      by.set(item.repo, p);
    }
    for (const p of by.values()) {
      const tally = (g: string) => p.items.filter((i) => i.group === g).length;
      p.groups.sort((a, b) => tally(b) - tally(a));
      p.group = p.groups[0];
    }
    return [...by.values()].sort((a, b) => b.you - a.you || b.items.length - a.items.length || a.repo.localeCompare(b.repo));
  }, [shown, now]);

  const groups = useMemo(() => (board?.groups ?? []).map((g) => ({ group: g.group, count: g.items.length })), [board]);

  const open = openRepo ? all.filter((i) => i.repo === openRepo) : [];
  const drawerPlans = openRepo ? plansFor(plans, openRepo) : [];

  // The panel closes on Escape, as the header's sheet does.
  useEffect(() => {
    if (!openRepo) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpen(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openRepo, onOpen]);

  // A home never shows an error (home/live.ts): until the board arrives, or if
  // it cannot be read, the page says only that it is reading.
  // The rig and the site card do not wait on it: Rebuild must be there even
  // when GitHub cannot be read.
  if (!board) {
    return (
      <div className={styles.page}>
        <p className={styles.reading}>Reading the list…</p>
        <RigPanel rig={rig} />
      </div>
    );
  }

  const count = (status: Status) => all.filter((i) => i.status === status).length;
  const counts = {
    doing: count('Doing'),
    next: count('Up next'),
    inbox: count('Inbox'),
    open: count('Open'),
    others: count('Waiting on others'),
  };

  return (
    <div className={styles.page}>
      <div className={styles.summary}>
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

      <RigPanel rig={rig} />

      <section aria-label="Projects">
        <div className={styles.sectionHead}>
          <h2>
            Projects <span>{projects.length}</span>
          </h2>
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
        <ul className={styles.wall}>
          {projects.map((p) => (
            <li key={p.repo}>
              <PosterLink game={gamePages[p.repo.toLowerCase()]} className={`${styles.poster} ${p.stale ? styles.posterStale : ''} card-link`} onOpen={() => onOpen(p.repo)}>
                  <Art repo={p.repo} group={p.group} className={styles.posterArt} />
                  <span className={styles.posterText}>
                    <b>{projectName(p.repo)}</b>
                    <span className={styles.posterGroup} style={{ '--chip': GROUP_COLOURS[p.group] ?? '#777' } as CSSProperties}>
                      {p.groups.map(groupName).join(' · ')}
                    </span>
                    <CheckCell check={checkFor(rig, p.repo)} />
                    <DependabotLine prs={dependabotFor(rig, p.repo)} />
                    {p.stale > 0 && (
                      <span className={styles.staleLine} title={`Doing or waiting, with no change for ${STALE_DAYS} days or more`}>
                        {p.stale} gone quiet
                      </span>
                    )}
                  </span>
                  <span className={styles.counts}>
                    {p.you > 0 && <span className={styles.countYou} title="Waiting on you">{p.you}</span>}
                    {p.open > 0 && <span className={styles.countOpen} title="Doing, up next or in the inbox">{p.open}</span>}
                    {p.others > 0 && <span className={styles.countOthers} title="Waiting on others">{p.others}</span>}
                  </span>
              </PosterLink>
            </li>
          ))}
        </ul>
        {projects.length === 0 && <p className={styles.empty}>Nothing matches.</p>}
      </section>

      {openRepo && (
        <>
          <div className={styles.backdrop} onClick={() => onOpen(null)} aria-hidden="true" />
          <aside className={styles.drawer} role="dialog" aria-modal="true" aria-label={projectName(openRepo)}>
            <div className={styles.drawerTop}>
              <Art repo={openRepo} group={open[0]?.group ?? ''} className={styles.drawerArt} />
              <button type="button" className={styles.close} onClick={() => onOpen(null)} aria-label="Close" autoFocus>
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
            {drawerPlans.map((plan) => (
              <PlanPanel key={plan.name} plan={plan} named={drawerPlans.length > 1} />
            ))}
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
                        <a href={item.url} className={isStale(item, now) ? `${styles.issue} ${styles.issueStale}` : styles.issue}>
                          <b>{item.title}</b>
                          {item.recommended && <span className={styles.recommended}>{item.recommended}</span>}
                          <span className={styles.meta}>
                            #{item.number} · {age(item.created_at)}
                            {isStale(item, now) ? ' · quiet a week or more' : ''} <em>↗</em>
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
