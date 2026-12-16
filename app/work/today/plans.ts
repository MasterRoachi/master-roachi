// The check-in's word on each project, from the Morning Briefing's `projects`
// (feed_briefing), for the poster's drawer: progress, what is happening now,
// and what is left (his pick, 16 Dec 2026, work review p6). It was drawn under
// the briefing's agent cards until the cards became the board's group chips.
//
// A briefing project names its repository only by its GitHub link
// (https://github.com/<owner>/<repo>/issues), so that is the key. One with no
// GitHub link has no poster to sit on and is left out.

type Obj = Record<string, unknown>;

export interface Plan {
  /** owner/name, lower case, as the poster's repo is matched. */
  repo: string;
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

/** The briefing's projects as plans, the ones with a repository. */
export function plansFrom(projects: unknown): Plan[] {
  if (!Array.isArray(projects)) return [];
  const out: Plan[] = [];
  for (const raw of projects) {
    if (!raw || typeof raw !== 'object') continue;
    const p = raw as Obj;
    const repo = repoOf(p.url);
    if (!repo) continue;
    const progress = (p.progress ?? {}) as Obj;
    const pct = typeof progress.pct === 'number' && Number.isFinite(progress.pct) ? Math.max(0, Math.min(100, Math.round(progress.pct))) : null;
    const left = Array.isArray(p.left)
      ? p.left.map((l) => (typeof l === 'string' ? l : text((l as Obj | null)?.what) ?? '')).filter(Boolean)
      : [];
    out.push({ repo, state: text(p.state), pct, now: text(p.now), left, meta: text(p.meta) });
  }
  return out;
}

/** The plan for a poster's repository, or null. */
export function planFor(plans: Plan[], repo: string): Plan | null {
  const key = repo.toLowerCase();
  const plan = plans.find((p) => p.repo === key);
  // A plan with nothing to say is no plan.
  return plan && (plan.state || plan.pct !== null || plan.now || plan.left.length) ? plan : null;
}
