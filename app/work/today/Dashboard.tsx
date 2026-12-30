'use client';

import { projectName } from '@/lib/work-posters';
import SiteActions from '../SiteActions';
import { ago, type Check, type DependabotPr, type Rig } from './parts';
import styles from './dashboard.module.css';

// The PC page's parts (/work/pc/, since 28 Dec 2026): the rig, with the site
// card and Rebuild, and the Dependabot round. Until that day they were on
// Projects and PC, with a rail of project cards and a drawer per project; the
// rail and the drawer went with that page (his yes), because a project's open
// work opens from Today.
//
// Read only, from what the rig last reported (/work/api/feeds). Nothing of it
// is built into this page, because this repository is public.

/** A check older than this, or on an older commit, is drawn faded. */
const CHECK_FRESH_DAYS = 7;

/**
 * The check for a project's repository. Two projects can share a repo (the
 * site and the Library did); a failure wins, then the latest run.
 */
export function checkFor(rig: Rig | null, repo: string): Check | null {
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

function olderThanDays(iso: string, days: number): boolean {
  return Date.now() - Date.parse(iso) > days * 86_400_000;
}

/** A check in a few words, with its figures for a tooltip. */
function checkWords(check: Check | null): { text: string; title: string; cls: string } | null {
  if (!check || check.state === 'none') return null;
  if (check.timedOut) return { text: `check timed out ${check.ranAt ? ago(check.ranAt) : ''}`, title: 'The check ran out of time', cls: styles.checkNever };
  if (check.state === 'never') return { text: 'check never run', title: 'No check has run yet', cls: styles.checkNever };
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
  return { text: `${check.state === 'passed' ? '✓ check' : '✗ check'} ${check.ranAt ? ago(check.ranAt) : ''}`, title, cls };
}

function CheckCell({ check }: { check: Check | null }) {
  const w = checkWords(check);
  return w ? (
    <span className={w.cls} title={w.title}>
      {w.text}
    </span>
  ) : null;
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
 * How many things the PC page lists: hosts, failed checks, repos. Zero when it
 * has not reported. Today's own line counts less, and says it in words
 * (lib/today.ts, pcTrouble).
 */
export function rigFlags(rig: Rig | null): number {
  if (!rig || !rig.feeds.some((f) => f.generatedAt)) return 0;
  return rig.hosts.length + rig.repos.length + (rig.checks ?? []).filter((c) => c.state === 'failed').length;
}

/**
 * The rig (command#27): what Omega's timers last reported. Each feed's age,
 * red once stale (36 h); the hosts the rig raised an alert on; the failed
 * checks; the repos with something to do. Quiet when all is well. Then the
 * site card: what is live against main, and Rebuild (work review p3).
 */
export function RigPanel({ rig }: { rig: Rig | null }) {
  const reported = !!rig && rig.feeds.some((f) => f.generatedAt);
  const failed = (rig?.checks ?? []).filter((c) => c.state === 'failed');
  const flags = rigFlags(rig);
  return (
    <div className={styles.rig} aria-label="The rig">
      {reported && (
        <div className={styles.feedAges}>
          {rig.feeds.map((f) => (
            <span key={f.feed} className={f.stale ? styles.feedStale : styles.feedFresh} title={f.generatedAt ?? 'never'}>
              {f.feed} {f.generatedAt ? ago(f.generatedAt) : 'never'}
            </span>
          ))}
        </div>
      )}
      {!reported && <p className={styles.empty}>The rig has not reported yet.</p>}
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
                <i className={c.timedOut ? styles.dotGold : styles.dotBad} />
                <b>{c.project}</b>
                <span>check {c.timedOut ? 'timed out' : 'failed'}{c.ranAt ? ` · ${ago(c.ranAt)}` : ''}</span>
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
    </div>
  );
}

/**
 * The Dependabot round (on PC since 28 Dec 2026; it was in each project's
 * drawer on Projects and PC): every repository with open Dependabot pull
 * requests, its own check, and each PR with the result of its test run.
 */
export function DependabotPanel({ rig }: { rig: Rig | null }) {
  const repos = [...new Set((rig?.dependabot ?? []).filter((d) => d.repo && d.prs.length).map((d) => d.repo as string))].sort((a, b) =>
    projectName(a).localeCompare(projectName(b)),
  );
  if (!rig) return <p className={styles.empty}>Reading the rig…</p>;
  if (!repos.length) return <p className={styles.empty}>No Dependabot pull request is open.</p>;
  return (
    <div className={styles.rigList} aria-label="Dependabot">
      {repos.map((repo) => {
        const prs = dependabotFor(rig, repo);
        return (
          <div key={repo} className={styles.drawerGroup}>
            <h3>
              {projectName(repo)} <span>{prs.length}</span> <CheckCell check={checkFor(rig, repo)} />
            </h3>
            <ul>
              {prs.map((pr) => (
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
        );
      })}
    </div>
  );
}
