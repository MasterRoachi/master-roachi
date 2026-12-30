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

/**
 * Work's one colour and sky (the shared frame agreed with Homie, 27 Dec 2026,
 * command#78): amber on the blue nebula. Ohana is teal and the library gold
 * on crimson; every page of Work takes this accent, whatever its section.
 */
export const WORK_ACCENT = '#f5b83d';

/** What the front page is called everywhere (work review p2): not "Home", which is a group on the board. */
export const WORK_FRONT_NAME = 'Today';

/** The one installed app, as the phone shows it. Its icons are Admin's (app-icons/admin-*). */
export const WORK_INSTALL = {
  name: 'Work',
  what: 'The site and the business, what is being studied, and the day’s tools.',
  icons: 'admin',
} as const;

export type WorkAppKey = 'admin' | 'learn' | 'tools' | 'kame' | 'work' | 'family' | 'projects';

export type ToolKey =
  | 'shop'
  | 'teaching'
  | 'projects'
  | 'writing'
  | 'clients-accounts'
  | 'clients-pipeline'
  | 'clients-money'
  | 'ohana'
  | 'library'
  | 'family-tree'
  | 'empire'
  | 'gusprop'
  | 'orthobro'
  | 'ideas'
  | 'kame-now'
  | 'kame-tasks'
  | 'kame-review'
  | 'kame-rule'
  | 'games'
  | 'briefing'
  | 'pc';

export interface WorkTool {
  key: ToolKey;
  href: string;
  name: string;
  /** One line: under the tool's name in the phone menu, and its page's title line. */
  what: string;
  /** Another origin: a plain <a>, never next/link. */
  outside?: boolean;
  /** A page of work. that the menus leave out, reached by a link on another page (the Morning briefing). */
  unlisted?: boolean;
  /**
   * One of a framed app's views (Kame, Clients): the link is <href>#<view>, a
   * plain <a>, so on that page only the hash changes and the page passes it to
   * the frame (app/work/frame/Framed.tsx).
   */
  view?: string;
}

/** A framed app's view names, in menu order, from its page's address (for the frame). */
export function viewsAt(href: string): string[] {
  return WORK_APPS.flatMap((a) => a.tools).flatMap((t) => (t.href === href && t.view ? [t.view] : []));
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
    // Admin went as a section name on 26 Dec 2026 (his yes to Work, Family
    // and Projects): its pages are under Work and Projects now. Kept with no
    // tools, first, because it holds what is the whole backend's: the API and
    // preview lists, admin.'s old address, and the gold Today is drawn in.
    // The Morning briefing has a page of its own since 28 Dec 2026 (his yes to
    // retiring Projects and PC); Today's Briefing button opens it, so it is
    // in no menu.
    tools: [{ key: 'briefing', href: '/work/briefing/', name: 'Morning briefing', what: 'The day, the saint, the week and the loose ends.', unlisted: true }],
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
      // Add's thought or task for a project (worker/note.ts, 28 Dec 2026).
      '/work/api/note',
      // The search box's index (worker/search.ts, 28 Dec 2026).
      '/work/api/search',
      '/work/api/client-search',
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

// THE MENU (his yes, 26 Dec 2026: "change everything to Work, Family and
// Projects"): Today, then Kame, Work, Family and Projects, in this order.

// Kame (his word, 26 Dec 2026): its four views under its name, each opening
// /work/kame/ with Kame's own page in a frame (Homie's Worker `kame`,
// answering /work/kame/app/ over the Inside binding).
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

// Work: the business. Clients, Leads and Invoices are the CRM inside Work
// (his word, 26 Dec 2026, "it should fully fold into the work dashboard"):
// each opens /work/clients/ with the CRM in a frame (Sigma-T4's Worker
// `work-clients`, answering /work/clients/app/ over the Inside binding). Its
// home's follow-ups and unpaid invoices are on Today.
WORK_APPS.push({
  key: 'work',
  name: 'Work',
  what: 'The business: clients, leads, invoices, the shop and teaching.',
  legacyHost: null,
  mark: 'admin',
  accent: 'oklch(82% 0.16 85)',
  tools: [
    { key: 'clients-accounts', href: '/work/clients/', view: 'accounts', name: 'Clients', what: 'Every client, their plan, what they owe and their sites.' },
    { key: 'clients-pipeline', href: '/work/clients/', view: 'pipeline', name: 'Leads', what: 'Prospects, by stage.' },
    { key: 'clients-money', href: '/work/clients/', view: 'money', name: 'Quotes and invoices', what: 'Quotes, invoices, payments, plans and payment links.' },
    { key: 'shop', href: '/work/shop/', name: 'Shop', what: 'Orders, and what each design is in your own words.' },
    { key: 'teaching', href: '/work/teaching/', name: 'Teaching', what: 'Each student’s lessons, exercises and progress.' },
    { key: 'gusprop', href: 'https://gusprop.masterroachi.com/', name: 'GusProp', what: 'Marketing for the agency.', outside: true },
  ],
  apis: ['/work/api/version', '/work/api/teaching'],
});

// Family: his and his wife's own apps, each on its own address, so plain
// links.
WORK_APPS.push({
  key: 'family',
  name: 'Family',
  what: 'The apps the two of you use.',
  legacyHost: null,
  mark: 'tools',
  accent: 'oklch(78% 0.13 20)',
  tools: [
    { key: 'ohana', href: 'https://ohana.masterroachi.com/', name: 'Ohana', what: 'For the two of you.', outside: true },
    { key: 'library', href: 'https://library.masterroachi.com/', name: 'Library', what: 'Books, courses and cards. Open while the PC is on.', outside: true },
    { key: 'family-tree', href: 'https://family.masterroachi.com/', name: 'Family tree', what: 'The family, as far back as it is known.', outside: true },
    { key: 'empire', href: 'https://empire.masterroachi.com/', name: 'Empire', what: 'The land, the house and the farms.', outside: true },
  ],
  apis: [],
});

// Projects: the things he makes. Games lists each game (his pick, 16 Dec
// 2026, g1) from what the rig sent, never written here: the repository is
// public and two of them are not. "Site pages" is the editor for the public
// site's project pages; the address stays /work/projects/.
WORK_APPS.push({
  key: 'projects',
  name: 'Projects',
  what: 'Games, ideas, the site’s pages and the writing.',
  legacyHost: null,
  mark: 'admin',
  accent: 'oklch(72% 0.17 300)',
  tools: [
    { key: 'games', href: '/work/games/', name: 'Games', what: 'Every game: where it stands, and what is waiting.' },
    { key: 'ideas', href: '/work/ideas/', name: 'Ideas', what: 'Games, apps and Terrath pitches, kept in one list.' },
    { key: 'projects', href: '/work/projects/', name: 'Site pages', what: 'The project pages behind masterroachi.com/projects.' },
    { key: 'writing', href: '/work/writing/', name: 'Writing', what: 'Posts. Editing one commits it, and the commit publishes it.' },
    // The PC (28 Dec 2026, his yes to retiring Projects and PC): the rig's
    // feeds, hosts, checks and repos, Rebuild, and the Dependabot round. Today
    // shows one line when something on it is wrong, and links here.
    { key: 'pc', href: '/work/pc/', name: 'PC', what: 'The rig, the site’s build and the Dependabot round.' },
    { key: 'orthobro', href: 'https://orthobro.masterroachi.com/', name: 'Orthobro', what: 'The Orthodox projects.', outside: true },
  ],
  apis: [
    '/work/api/games',
    '/work/api/game-media',
    // The Workshop's checklists and shared files (command#48).
    '/work/api/checklists',
    '/work/api/game-files',
    '/work/api/game-docs',
  ],
});

/** His other apps, each on its own address, Family's first: the row at the foot of Today on the phone. */
export const OUTSIDE_APPS: WorkTool[] = [...WORK_APPS]
  .sort((a, b) => Number(b.key === 'family') - Number(a.key === 'family'))
  .flatMap((app) => app.tools.filter((t) => t.outside));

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
