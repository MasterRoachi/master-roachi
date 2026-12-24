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

export type WorkAppKey = 'admin' | 'learn' | 'tools' | 'games';

export type ToolKey =
  | 'shop'
  | 'projects'
  | 'writing'
  | 'clients'
  | 'notebook'
  | 'curriculums'
  | 'cards'
  | 'reading'
  | 'habits'
  | 'sketchpad'
  | 'commands'
  | 'kame'
  | 'ohana'
  | 'games';

export interface WorkTool {
  key: ToolKey;
  href: string;
  name: string;
  /** One line: under the tool's name in the phone menu, and its page's title line. */
  what: string;
  /** Another origin: a plain <a>, never next/link. */
  outside?: boolean;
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
      {
        key: 'clients',
        href: 'https://clients.masterroachi.com/',
        name: 'Clients',
        // The CRM's four screens since 9 Nov: Today (its home), Pipeline,
        // Accounts and Map. It has no Renewals page.
        what: 'The design business: today, the pipeline, accounts and the map.',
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
    tools: [
      { key: 'curriculums', href: '/work/curriculums/', name: 'Curriculums', what: 'What is being studied, and how far through it you are.' },
      { key: 'cards', href: '/work/cards/', name: 'Cards', what: 'What needs reviewing, and nothing else.' },
      { key: 'reading', href: '/work/reading/', name: 'Reading', what: 'What is open, what is next, and what was put down.' },
    ],
    apis: [
      '/work/api/curriculums',
      '/work/api/cards',
      '/work/api/reading',
      '/work/api/library',
      '/work/api/book-cover',
      // A book's margin sketch, kept in D1 behind the content API's `notes`.
      '/work/api/content',
      '/work/api/version',
    ],
  },
  {
    key: 'tools',
    name: 'Tools',
    what: 'Your own tools for the day.',
    legacyHost: 'tools.masterroachi.com',
    mark: 'tools',
    accent: 'oklch(80% 0.12 190)',
    tools: [
      { key: 'habits', href: '/work/habits/', name: 'Habits', what: 'What got done, and what did not.' },
      { key: 'sketchpad', href: '/work/sketchpad/', name: 'Sketchpad', what: 'Write and draw on one page. Saved as one file.' },
      // Every agent, program and command on the rig, and what each does
      // (command#32, his pick of 17 Dec 2026: "I'm getting lost in all these
      // commands"). The list comes nightly from the rig's agents feed.
      { key: 'commands', href: '/work/commands/', name: 'Commands', what: 'Every agent and command on the rig, and what each one does.' },
      // Its own Worker on its own address, behind its own Access app, as
      // Clients is (his go, 2026-11-11). The line says what it is, not where
      // (his pick, 16 Dec 2026, work review p14).
      {
        key: 'kame',
        href: 'https://kame.masterroachi.com/',
        name: 'Kame',
        what: 'Focus blocks: the day in timed stretches.',
        outside: true,
      },
      // Omega's, on its own address behind its own Access app, as Kame is
      // (his ask, 2026-11-11). The tools app is behind Access too, so this
      // door is not on the public site.
      {
        key: 'ohana',
        href: 'https://ohana.masterroachi.com/',
        name: 'Ohana',
        what: 'For the two of you.',
        outside: true,
      },
      // The shared notebooks with clients, on their own address; /admin is
      // behind Access and signs him in. Outreach's tool (his ruling 18 Nov
      // 2026), but its door is in Tools, not Admin (his call, 19 Nov 2026).
      {
        key: 'notebook',
        href: 'https://notes.masterroachi.com/admin',
        name: 'Notebook',
        what: 'Shared notebooks with clients: groups, invites, notes and pages.',
        outside: true,
      },
    ],
    apis: [
      '/work/api/habits',
      '/work/api/commands',
      // The sketches, kept in D1 behind the content API's `notes` collection.
      '/work/api/content',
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
