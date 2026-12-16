// The check-in's word on each project, from the Morning Briefing's `projects`
// (feed_briefing), for the poster's drawer: progress, what is happening now,
// and what is left (his pick, 16 Dec 2026, work review p6). It was drawn under
// the briefing's agent cards until the cards became the board's group chips.
//
// A briefing project is matched to its repository by its key, through the
// rig's registry (the repos feed: each project key and its repo, the same
// keys the check-in uses). Where the rig has no row for it, its GitHub link
// (https://github.com/<owner>/<repo>/issues) stands in. Many projects link to
// their live site instead of GitHub (the site, Narthex, the Library...), so
// the key comes first. A project with no repository either way has no poster
// to sit on and is left out. Two projects can share a repository (the site
// and the Library do): the drawer shows each, by name.

type Obj = Record<string, unknown>;

export interface Plan {
  /** owner/name, lower case, as the poster's repo is matched. */
  repo: string;
  name: string;
  state: string | null;
  /** 0 to 100, or null where the check-in gave none. */
  pct: number | null;
  now: string | null;
  left: string[];
  meta: string | null;
}

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);

/** owner/name from a github.com link, or null. */
export function repoOf(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const m = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)(?:[/?#]|$)/.exec(url);
  return m ? `${m[1]}/${m[2]}`.toLowerCase() : null;
}

/**
 * The briefing's projects as plans, the ones with a repository. `repos` is
 * the rig's project key → owner/name (RigBoard.checks carries every row).
 */
export function plansFrom(projects: unknown, repos: Record<string, string> = {}): Plan[] {
  if (!Array.isArray(projects)) return [];
  const out: Plan[] = [];
  for (const raw of projects) {
    if (!raw || typeof raw !== 'object') continue;
    const p = raw as Obj;
    const key = typeof p.key === 'string' ? p.key : '';
    const repo = (repos[key] ?? '').toLowerCase() || repoOf(p.url);
    if (!repo) continue;
    const progress = (p.progress ?? {}) as Obj;
    const pct = typeof progress.pct === 'number' && Number.isFinite(progress.pct) ? Math.max(0, Math.min(100, Math.round(progress.pct))) : null;
    const left = Array.isArray(p.left)
      ? p.left.map((l) => (typeof l === 'string' ? l : text((l as Obj | null)?.what) ?? '')).filter(Boolean)
      : [];
    out.push({ repo, name: text(p.name) ?? key, state: text(p.state), pct, now: text(p.now), left, meta: text(p.meta) });
  }
  return out;
}

/** Every plan for a poster's repository that has something to say. */
export function plansFor(plans: Plan[], repo: string): Plan[] {
  const key = repo.toLowerCase();
  return plans.filter((p) => p.repo === key && (p.state || p.pct !== null || p.now || p.left.length));
}
