// A game page as the renderer draws it, read defensively out of whatever the
// rig sent (the format: ~/.claude/agents/game-page/page.schema.json on the rig,
// agreed with Omega 16 Dec 2026). Anything missing or of the wrong shape is
// left out rather than breaking the page, so the format can grow on the rig's
// side first and the page draws what it knows.

type Obj = Record<string, unknown>;

const obj = (v: unknown): Obj | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : null);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : typeof v === 'number' ? String(v) : null);
const strs = (v: unknown): string[] =>
  list(v)
    .map(str)
    .filter((s): s is string => s !== null);
/** A picture: the 16-hex hash the rig's tool named it by, or null. */
const media = (v: unknown): string | null => (typeof v === 'string' && /^[0-9a-f]{16}$/.test(v) ? v : null);

/** A picture's address on work.: small for the grid, large to open. */
export const mediaUrl = (hash: string, size: 's' | 'l') => `/work/api/game-media?k=${hash}.${size}.webp`;

export interface Step {
  id: string | null;
  title: string;
  status: string | null;
  tags: string[];
  summary: string | null;
  doneWhen: string | null;
  date: string | null;
}

export interface Milestone {
  id: string | null;
  name: string;
  state: string | null;
  goal: string | null;
  doneWhen: string | null;
  gate: string | null;
  estimate: string | null;
  steps: Step[];
}

export interface Ruling {
  subject: string | null;
  ruling: string;
  date: string | null;
  by: string | null;
  quote: boolean;
  replacedBy: string | null;
  tags: string[];
}

export interface System {
  title: string;
  text: string | null;
  facts: string[];
  status: string | null;
  img: string | null;
}

export interface ArtPiece {
  id: string | null;
  title: string;
  kind: string | null;
  state: string | null;
  img: string | null;
  note: string | null;
}

export interface Finding {
  title: string;
  text: string | null;
  status: string | null;
  where: string | null;
  date: string | null;
}

export interface ViewItem {
  id: string | null;
  title: string;
  status: string | null;
  tags: string[];
  summary: string | null;
  body: string | null;
  img: string | null;
  imgs: string[];
  /** [label, value] pairs. */
  meta: Array<[string, string]>;
  date: string | null;
  quote: string | null;
  replacedBy: string | null;
  by: string | null;
  link: string | null;
  /** Every field as sent, for a table's chosen columns. */
  raw: Obj;
}

export interface ViewSection {
  id: string | null;
  title: string;
  lead: string | null;
  layout: string;
  columns: string[];
  items: ViewItem[];
}

export interface View {
  id: string;
  title: string;
  group: string | null;
  kicker: string | null;
  lead: string | null;
  hero: { img: string; caption: string | null } | null;
  sections: ViewSection[];
}

export interface Commit {
  sha: string;
  date: string | null;
  subject: string;
}

export interface Page {
  premise: string | null;
  poster: string | null;
  figures: Array<[string, string]>;
  milestones: Milestone[];
  rulings: Ruling[];
  systems: System[];
  art: ArtPiece[];
  where: Array<[string, string]>;
  findings: Finding[];
  views: View[];
  stands: string | null;
  commits: Commit[];
  canon: string | null;
  source: {
    repo: string | null;
    branch: string | null;
    commit: string | null;
    dirty: boolean;
  } | null;
}

const pairs = (v: unknown): Array<[string, string]> =>
  list(v)
    .map((p) => (Array.isArray(p) ? [str(p[0]), str(p[1])] : [null, null]))
    .filter((p): p is [string, string] => p[0] !== null && p[1] !== null);

function viewItem(v: unknown): ViewItem | null {
  const i = obj(v);
  const title = str(i?.title) ?? str(i?.name);
  if (!i || !title) return null;
  return {
    id: str(i.id),
    title,
    status: str(i.status),
    tags: strs(i.tags),
    summary: str(i.summary),
    body: str(i.body),
    img: media(i.img),
    imgs: list(i.imgs)
      .map(media)
      .filter((h): h is string => h !== null),
    meta: pairs(i.meta),
    date: str(i.date),
    quote: str(i.quote),
    replacedBy: str(i.replaced_by),
    by: str(i.by),
    link: str(i.link),
    raw: i,
  };
}

export function readPage(raw: unknown): Page {
  const p = obj(raw) ?? {};
  const source = obj(p.source);
  return {
    premise: str(p.premise),
    poster: media(p.poster),
    figures: pairs(p.figures),
    milestones: list(p.milestones).flatMap((v) => {
      const m = obj(v);
      const name = str(m?.name) ?? str(m?.title);
      if (!m || !name) return [];
      return [
        {
          id: str(m.id),
          name,
          state: str(m.state),
          goal: str(m.goal),
          doneWhen: str(m.done_when),
          gate: str(m.gate),
          estimate: str(m.estimate) ?? (typeof m.weeks === 'number' && m.weeks > 0 ? `${m.weeks} weeks` : null),
          steps: list(m.steps).flatMap((sv) => {
            const s = obj(sv);
            const title = str(s?.title);
            if (!s || !title) return [];
            return [
              {
                id: str(s.id),
                title,
                status: str(s.status),
                tags: strs(s.tags),
                summary: str(s.summary),
                doneWhen: str(s.done_when),
                date: str(s.date),
              },
            ];
          }),
        },
      ];
    }),
    rulings: list(p.rulings).flatMap((v) => {
      const r = obj(v);
      const ruling = str(r?.ruling);
      if (!r || !ruling) return [];
      return [
        {
          subject: str(r.subject),
          ruling,
          date: str(r.date),
          by: str(r.by),
          quote: r.quote === true,
          replacedBy: str(r.replaced_by),
          tags: strs(r.tags),
        },
      ];
    }),
    systems: list(p.systems).flatMap((v) => {
      const s = obj(v);
      const title = str(s?.title);
      if (!s || !title) return [];
      return [
        {
          title,
          text: str(s.text),
          facts: strs(s.facts),
          status: str(s.status),
          img: media(s.img),
        },
      ];
    }),
    art: list(p.art).flatMap((v) => {
      const a = obj(v);
      const title = str(a?.title);
      if (!a || !title) return [];
      return [
        {
          id: str(a.id),
          title,
          kind: str(a.kind),
          state: str(a.state),
          img: media(a.img),
          note: str(a.note),
        },
      ];
    }),
    where: pairs(p.where),
    findings: list(p.findings).flatMap((v) => {
      const f = obj(v);
      const title = str(f?.title);
      if (!f || !title) return [];
      return [
        {
          title,
          text: str(f.text),
          status: str(f.status),
          where: str(f.where),
          date: str(f.date),
        },
      ];
    }),
    views: list(p.views).flatMap((v, n) => {
      const w = obj(v);
      const title = str(w?.title);
      if (!w || !title) return [];
      const hero = obj(w.hero);
      const heroImg = media(hero?.img);
      return [
        {
          id: str(w.id) ?? `view-${n + 1}`,
          title,
          group: str(w.group),
          kicker: str(w.kicker),
          lead: str(w.lead),
          hero: heroImg ? { img: heroImg, caption: str(hero?.caption) } : null,
          sections: list(w.sections).flatMap((sv) => {
            const s = obj(sv);
            const stitle = str(s?.title);
            if (!s || !stitle) return [];
            return [
              {
                id: str(s.id),
                title: stitle,
                lead: str(s.lead),
                layout: str(s.layout) ?? 'cards',
                columns: strs(s.columns),
                items: list(s.items)
                  .map(viewItem)
                  .filter((i): i is ViewItem => i !== null),
              },
            ];
          }),
        },
      ];
    }),
    // The section's own heading is the page's: drawn once.
    stands: str(str(p.stands)?.replace(/^\s*#{1,6}\s*Where it stands[^\n]*\n/i, '')),
    commits: list(p.commits).flatMap((v) => {
      const c = obj(v);
      const subject = str(c?.subject);
      const sha = str(c?.sha);
      return c && subject && sha ? [{ sha, date: str(c.date), subject }] : [];
    }),
    canon: str(p.canon),
    source: source
      ? {
          repo: str(source.repo),
          branch: str(source.branch),
          commit: str(source.commit),
          dirty: source.dirty === true,
        }
      : null,
  };
}

/**
 * The colour family a status word belongs to (Omega's shared sets): steps
 * done · built · doing · planned · waiting · parked · cut · overruled; art
 * approved · candidate · placeholder · in-game · partly · to-make · cut; and
 * open · fixed for audits. Any other word is shown plain.
 */
export function tone(status: string | null): 'done' | 'doing' | 'waiting' | 'planned' | 'off' | 'plain' {
  // Spaced forms ("in the game", "to make") are the same words.
  switch ((status ?? '').toLowerCase().trim().replace(/^in the game$/, 'in-game').replace(/\s+/g, '-')) {
    case 'done':
    case 'built':
    case 'approved':
    case 'in-game':
    case 'fixed':
      return 'done';
    case 'doing':
    case 'partly':
    case 'candidate':
      return 'doing';
    case 'waiting':
    case 'open':
      return 'waiting';
    case 'planned':
    case 'to-make':
    case 'placeholder':
      return 'planned';
    case 'parked':
    case 'cut':
    case 'overruled':
      return 'off';
    default:
      return 'plain';
  }
}
