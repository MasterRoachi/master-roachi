// The backend's sections and their tools, and the only list of them.
//
// One address since 16 Dec 2026 (his go on command#26): work.masterroachi.com
// serves the whole backend as one installed app, named Work, with Admin's ring
// of keys for its icon (his pick). Its three sections are what used to be
// three apps on admin., learn. and tools. (2026-11-10 to 16 Dec): admin runs
// the site, the shop and the business; learn is everything being studied;
// tools is his own productivity tools. Each section keeps its colour and its
// tools. The old addresses forward to work. for good, except learn.'s
// /share/ohana subtree, which Ohana's Worker calls and must not see a redirect
// (agreed with Homie, 16 Dec).
//
// ONE FRONT PAGE, TODAY (his picks, 16 Dec 2026, work review p1 and p2): the
// three section homes (/work/, /work/learn/, /work/tools/) folded into one
// page at /work/, called Today, where the Morning Briefing, what is waiting on
// him and every group's open work are. This replaces his picks of 10 Nov
// (Admin doors A, Learn doors B, Tools doors B) and of 16 Dec (one doors
// page). A section is now its colour and its tools, with no home of its own;
// the old home addresses forward to Today (worker/apps.ts).
//
// Everything that has to agree reads this list: Today, the backend header,
// and the Worker (worker/apps.ts), which serves work. only the pages and APIs
// listed here. A page or API missing from every section answers "not found",
// so adding a tool means adding it here, or it will not open.
//
// The pages keep their /work/... paths, so every link, editor and API is as it
// was. masterroachi.com/work/... forwards each page to work.
//
// Clients leads off the site: the CRM is its own Worker on its own subdomain
// behind its own Access app. Outside links are plain <a>, never next/link,
// which would try to prefetch RSC payloads from a Worker that has none.
//
// Only what exists. A door to a page that is not built is a bug report.

/** The backend's one address. */
export const WORK_HOST = 'work.masterroachi.com';

/**
 * Today, work.'s front page (his pick, 16 Dec 2026, work review p2): "/" and
 * the installed app open it. A page of the whole backend rather than of one
 * section; the header draws it in Admin's colour. It was the work dashboard at
 * /work/dashboard/ (command#26) until the three homes folded into it.
 */
export const WORK_FRONT = '/work/';

/** What the front page is called everywhere (work review p2): not "Home", which is a group on the board. */
export const WORK_FRONT_NAME = 'Today';

/** The one installed app, as the phone shows it. Its icons are Admin's (app-icons/admin-*). */
export const WORK_INSTALL = {
  name: 'Work',
  what: 'The site and the business, what is being studied, and the day’s tools.',
  icons: 'admin',
} as const;

export type WorkAppKey = 'admin' | 'learn' | 'tools' | 'kame' | 'clients' | 'games';

export type ToolKey =
  | 'shop'
  | 'projects'
  | 'writing'
  | 'clients-accounts'
  | 'clients-pipeline'
  | 'clients-money'
  | 'clients-finder'
  | 'clients-map'
  | 'clients-settings'
  | 'ohana'
  | 'ideas'
  | 'kame-now'
  | 'kame-tasks'
  | 'kame-review'
  | 'kame-rule'
  | 'games';

export interface WorkTool {
  key: ToolKey;
  href: string;
  name: string;
  /** One line: under the tool's name in the phone menu, and its page's title line. */
  what: string;
  /** Another origin: a plain <a>, never next/link. */
  outside?: boolean;
  /**
   * One of a framed app's views (Kame, Clients): the link is <href>#<view>, a
   * plain <a>, so on that page only the hash changes and the page passes it to
   * the frame (app/work/frame/Framed.tsx).
   */
  view?: string;
}

/** A framed app's view names, in menu order (for its page's frame). */
export function viewsOf(key: WorkAppKey): string[] {
  return (WORK_APPS.find((a) => a.key === key)?.tools ?? []).flatMap((t) => (t.view ? [t.view] : []));
}

/** Where a tool's link goes: its page, and for one of a framed app's views, the view. */
export function toolHref(tool: WorkTool): string {
  return tool.view ? `${tool.href}#${tool.view}` : tool.href;
}

export interface WorkApp {
  key: WorkAppKey;
  /** As it appears on the phone, under the icon. */
  name: string;
  what: string;
  /** The address this section had as an app of its own; it forwards to work. now. Games never had one. */
  legacyHost: string | null;
  /** The phone top bar's mark (public/app-icons/<mark>-mark.png): the section's own key where it has one. */
  mark: 'admin' | 'learn' | 'tools';
  /**
   * The app's colour, as each section of the public site has its own (his
   * call, 2026-11-10: the backend takes the site's design). It becomes the
   * accent on every page of the app: Admin the site's gold, Learn the blue of
   * Thoughts, Tools the teal of Hire me.
   */
  accent: string;
  tools: WorkTool[];
  /**
   * The /work/api endpoints this section's pages call. Read from the pages
   * themselves on 2026-11-10; anything not here is refused on work.
   */
  apis: string[];
  /**
   * Public pages this app's editors preview in a frame, as /projects/<slug>/?preview=1.
   * The frame has to be on the app's own address: the editor posts the draft
   * only to its own origin, and the public site refuses to be framed from
   * anywhere else. Served here only with ?preview=1; without it they forward
   * to masterroachi.com as any public page does.
   */
  previews?: string[];
}

export const WORK_APPS: WorkApp[] = [
  {
    key: 'admin',
    name: 'Admin',
    what: 'The site, the shop and the business.',
    legacyHost: 'admin.masterroachi.com',
    mark: 'admin',
    accent: 'oklch(82% 0.16 85)',
    tools: [
      { key: 'shop', href: '/work/shop/', name: 'Shop', what: 'Orders, and what each design is in your own words.' },
      // "Project pages", not "Projects" (his pick, 16 Dec 2026, work review
      // p13): Today's wall of repositories is called Projects. The address
      // stays /work/projects/.
      { key: 'projects', href: '/work/projects/', name: 'Project pages', what: 'The project pages behind /projects.' },
      { key: 'writing', href: '/work/writing/', name: 'Writing', what: 'Posts. Editing one commits it, and the commit publishes it.' },
      // One page of ideas: games, apps and Terrath pitches (25 Dec 2026).
      { key: 'ideas', href: '/work/ideas/', name: 'Ideas', what: 'Games, apps and Terrath pitches, kept in one list.' },
      // Moved here from Tools on 26 Dec 2026 (his word: "for now just add
      // ohana to the admin list").
      {
        key: 'ohana',
        href: 'https://ohana.masterroachi.com/',
        name: 'Ohana',
        what: 'For the two of you.',
        outside: true,
      },
    ],
    apis: [
      '/work/api/content',
      '/work/api/orders',
      '/work/api/store-sync',
      '/work/api/reorder',
      '/work/api/rebuild',
      '/work/api/version',
      // Today, work.'s front page (command#26; work review p1).
      '/work/api/board',
      // Due elsewhere and the morning reminder's last run (worker/due.ts).
      '/work/api/due',
      // The rig's feeds (command#27): the rig posts in, the dashboard reads.
      '/work/api/ingest',
      '/work/api/feeds',
      // The Morning Briefing above the dashboard (command#28).
      '/work/api/briefing',
      // The decision buttons (command#30).
      '/work/api/answer',
      // What Kame is timing, for Today (25 Dec 2026).
      '/work/api/kame',
      '/work/api/ideas',
    ],
    previews: ['/projects/', '/writing/', '/store/'],
  },
  {
    key: 'learn',
    name: 'Learn',
    what: 'Everything being studied.',
    legacyHost: 'learn.masterroachi.com',
    mark: 'learn',
    accent: 'oklch(74% 0.15 250)',
    // Empty since 25 Dec 2026 (the agreed changes): lessons, cards and reading
    // moved to the library, and their old pages forward there (worker/apps.ts,
    // ELSEWHERE). Kept so learn.masterroachi.com still forwards; the menus
    // leave out a section with no tools.
    tools: [],
    apis: [],
  },
  {
    key: 'tools',
    name: 'Tools',
    what: 'Your own tools for the day.',
    legacyHost: 'tools.masterroachi.com',
    mark: 'tools',
    accent: 'oklch(80% 0.12 190)',
    // The Tools section went on 26 Dec 2026 (his word): Kame became a section
    // of its own, Ohana joined Admin and the Notebook's door went. Kept with no
    // tools, as Learn is, so tools. still forwards and the agents feed's
    // commands still answer; menus leave it out.
    tools: [],
    apis: [
      '/work/api/commands',
      '/work/api/version',
    ],
  },
];

// GAMES (his pick, 16 Dec 2026, g1): a section of its own, listing each game.
// The games are not written here: the repository is public and two of them
// are not. The section has one page, /work/games/, which lists them and draws
// each with ?g=<key> from what the rig sent (worker/games.ts); the menus list
// them from /work/api/games under the section's name. It has no mark of its
// own yet, so the phone top bar wears Work's keys.
// Clients, the CRM, inside Work since 26 Dec 2026 (his word, "it should fully
// fold into the work dashboard"): its views under its name, each opening
// /work/clients/ with the CRM in a frame (Sigma-T4's Worker `work-clients`,
// answering /work/clients/app/ over the Inside binding). Its home's follow-ups
// and unpaid invoices are on Today. The section's name waits on his choice of
// categories (Homie, 26 Dec).
WORK_APPS.push({
  key: 'clients',
  name: 'Clients',
  what: 'The design business: clients, leads, money and the map.',
  legacyHost: null,
  mark: 'admin',
  accent: 'oklch(78% 0.14 60)',
  tools: [
    { key: 'clients-accounts', href: '/work/clients/', view: 'accounts', name: 'Clients', what: 'Every client, their plan, what they owe and their sites.' },
    { key: 'clients-pipeline', href: '/work/clients/', view: 'pipeline', name: 'Leads', what: 'Prospects, by stage.' },
    { key: 'clients-money', href: '/work/clients/', view: 'money', name: 'Money', what: 'Invoices, quotes, payments, plans and payment links.' },
    { key: 'clients-finder', href: '/work/clients/', view: 'finder', name: 'Lead finder', what: 'Searches for new leads, and today’s free calls.' },
    { key: 'clients-map', href: '/work/clients/', view: 'map', name: 'Map', what: 'Clients and leads on a map.' },
    { key: 'clients-settings', href: '/work/clients/', view: 'settings', name: 'Settings', what: 'Billing details, the NCC check and CSV import.' },
  ],
  apis: ['/work/api/version'],
});

// Kame, a section of its own since 26 Dec 2026 (his word): its four views
// under its name, each opening /work/kame/ with Kame's own page in a frame
// (Homie's Worker `kame`, answering /work/kame/app/ over the Inside binding).
WORK_APPS.push({
  key: 'kame',
  name: 'Kame',
  what: 'Focus blocks: the day in timed stretches.',
  legacyHost: null,
  mark: 'tools',
  accent: 'oklch(80% 0.12 190)',
  tools: [
    { key: 'kame-now', href: '/work/kame/', view: 'now', name: 'Now', what: 'The block running now, and the one after it.' },
    { key: 'kame-tasks', href: '/work/kame/', view: 'tasks', name: 'Tasks', what: 'What the blocks are spent on.' },
    { key: 'kame-review', href: '/work/kame/', view: 'review', name: 'Review', what: 'How the days went.' },
    { key: 'kame-rule', href: '/work/kame/', view: 'rule', name: 'Rule', what: 'Bedtime and the protected hours.' },
  ],
  apis: ['/work/api/version'],
});

WORK_APPS.push({
  key: 'games',
  name: 'Games',
  what: 'Every game: where it stands, and what is waiting.',
  legacyHost: null,
  mark: 'admin',
  accent: 'oklch(72% 0.17 300)',
  tools: [{ key: 'games', href: '/work/games/', name: 'All games', what: 'Every game: where it stands, and what is waiting.' }],
  apis: [
    '/work/api/games',
    '/work/api/game-media',
    // The Workshop's checklists and shared files (command#48).
    '/work/api/checklists',
    '/work/api/game-files',
    '/work/api/game-docs',
    '/work/api/board',
    '/work/api/feeds',
    '/work/api/briefing',
    '/work/api/answer',
    '/work/api/version',
  ],
});

const trim = (path: string) => path.replace(/\/+$/, '');

/** The section a backend page belongs to: the one whose tool it is, or null (Today). */
export function appForPath(path: string): WorkApp | null {
  const here = trim(path);
  return WORK_APPS.find((app) => app.tools.some((t) => !t.outside && trim(t.href) === here)) ?? null;
}

/** Whether a path is Today, the front page. */
export function isFront(path: string): boolean {
  return path.replace(/\/?$/, '/') === WORK_FRONT;
}

/** The section whose old address this is, or null for anywhere else. */
export function legacyAppForHost(hostname: string): WorkApp | null {
  return WORK_APPS.find((app) => app.legacyHost === hostname) ?? null;
}

/** Whether a hostname is the backend's, its own or an old one that forwards to it. */
export function isWorkHost(hostname: string): boolean {
  return hostname === WORK_HOST || legacyAppForHost(hostname) !== null;
}

/** The tool a path is, for the header's "you are here". */
export function toolFor(path: string): WorkTool | null {
  const here = trim(path);
  for (const app of WORK_APPS) {
    const tool = app.tools.find((t) => !t.outside && trim(t.href) === here);
    if (tool) return tool;
  }
  return null;
}
