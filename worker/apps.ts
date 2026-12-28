// The backend on its one address, work.masterroachi.com (16 Dec 2026).
//
// One Worker and one static build serve it, as they served the three apps on
// admin., learn. and tools. before it. work. is served only the pages and APIs
// that lib/work-tools.ts lists for its sections, it has one install file and
// icon (Work, Admin's keys), and its "/" opens Today, the front page at /work/
// (work review p2, 16 Dec 2026). The old addresses forward to the
// same path on work. for good, all but learn.'s /share/ohana subtree, which
// Ohana's Worker fetches with redirect: "manual" and must keep answering where
// it is (agreed with Homie, 16 Dec).
//
// Kept pure and apart from index.ts so the rules can be tested on their own.
// Signing in is not decided here: Cloudflare Access sits in front of work. and
// the old addresses alike (one Access application), and the APIs check its
// token themselves (privateAllowed).

import { legacyAppForHost, WORK_APPS, WORK_FRONT, WORK_HOST, WORK_INSTALL, type WorkApp } from '../lib/work-tools';

export type AppDecision =
  | { kind: 'pass' }
  | { kind: 'redirect'; location: string; permanent: boolean }
  | { kind: 'notfound' }
  | { kind: 'manifest' }
  | { kind: 'asset'; path: string };

const APEX = 'masterroachi.com';
/** Icon sizes cut for each app from design/app-icons/, in public/app-icons/. */
export const ICON_SIZES = [180, 192, 512] as const;

/** The folder a request is for: a page's own folder holds its HTML and RSC payloads. */
function folderOf(path: string): string {
  return path.endsWith('/') ? path : path.slice(0, path.lastIndexOf('/') + 1);
}

/** A file the browser fetches as part of a page, rather than a page itself. */
function isAsset(path: string): boolean {
  const last = path.slice(path.lastIndexOf('/') + 1);
  const dot = last.lastIndexOf('.');
  if (dot <= 0) return false;
  const ext = last.slice(dot + 1).toLowerCase();
  // HTML and the RSC payloads (.txt) are pages, and pages are per app.
  return ext !== 'html' && ext !== 'txt';
}

/**
 * Old backend addresses that moved, kept so a bookmark, an old installed icon
 * or an old link still lands (his pick, 16 Dec 2026, work review p9).
 */
const MOVED: Record<string, string> = {
  // Products became Shop on 2026-10-19.
  '/work/store/': '/work/shop/',
  // The Scratchpad became the Sketchpad on 2026-10-08, and the Sketchpad went
  // on 25 Dec 2026 (the agreed changes: it held no sketches). Its drawing code
  // stays for Cards' notes and Reading's book sketches; the table is kept.
  '/work/scratchpad/': '/work/',
  '/work/sketchpad/': '/work/',
  // Commands became a button in the rig's dock on 25 Dec 2026.
  '/work/commands/': '/work/',
  // Boards went on 16 Dec 2026, and the three section homes and the work
  // dashboard folded into Today the same day (work review p1). An installed
  // Learn or Tools icon from before 16 Dec opens its old home, so lands here.
  '/work/boards/': '/work/',
  '/work/dashboard/': '/work/',
  '/work/learn/': '/work/',
  '/work/tools/': '/work/',
  // Projects and PC went on 28 Dec 2026 (his yes): the briefing has its own
  // page, the rig is on PC, and a project's open work opens from Today.
  '/work/board/': '/work/',
};

function moved(path: string): string | null {
  const key = path.endsWith('/') ? path : `${path}/`;
  return MOVED[key] ?? null;
}

/** Whether a page path is one of a section's tools, or a folder under one. */
function owns(app: WorkApp, path: string): boolean {
  const folder = folderOf(path);
  return app.tools.some((tool) => !tool.outside && folder.startsWith(tool.href));
}

/** Ohana's shared curriculums: the path and everything under it. */
/**
 * Tools that left Work for another of his apps on 25 Dec 2026 (the agreed
 * changes): their old addresses, and anything under them, forward there.
 */
const ELSEWHERE: Record<string, string> = {
  '/work/curriculums/': 'https://library.masterroachi.com/courses',
  '/work/cards/': 'https://library.masterroachi.com/courses',
  '/work/reading/': 'https://library.masterroachi.com/yours',
  '/work/habits/': 'https://ohana.masterroachi.com/habits',
};

function elsewhere(path: string): string | null {
  const key = Object.keys(ELSEWHERE).find((base) => path === base.slice(0, -1) || path.startsWith(base));
  return key ? ELSEWHERE[key] : null;
}

/** Whether any section's pages call this API. */
function apiOwned(route: string): boolean {
  return WORK_APPS.some((app) => app.apis.includes(route));
}

function isApi(route: string): boolean {
  return route.startsWith('/work/api/');
}

/** The section that owns a page, or null. Today is the whole backend's, drawn as Admin's. */
function ownerOf(path: string): WorkApp | null {
  if (folderOf(path) === WORK_FRONT) return WORK_APPS[0];
  return WORK_APPS.find((candidate) => owns(candidate, path)) ?? null;
}

/**
 * What to do with a request on work. or one of the old addresses, or null when
 * the address is neither (the public site, www, localhost), which go on as before.
 */
export function routeApp(url: URL): AppDecision | null {
  const path = url.pathname;
  const route = path.replace(/\/+$/, '');

  const legacy = legacyAppForHost(url.hostname);
  if (legacy) {
    // Ohana's /share/ohana on learn went on 25 Dec 2026: Ohana reads its
    // lessons from the library now.
    return { kind: 'redirect', location: `https://${WORK_HOST}${path}${url.search}`, permanent: true };
  }
  if (url.hostname !== WORK_HOST) return null;

  // The front page is Today, at /work/. A redirect rather than serving it at
  // "/", because the static build's router expects each page at its own path.
  if (path === '/' || path === '') return { kind: 'redirect', location: `https://${WORK_HOST}${WORK_FRONT}`, permanent: false };
  if (path === '/manifest.webmanifest') return { kind: 'manifest' };

  // The site's own icons, as every page links them (app/icon.png,
  // app/apple-icon.png and app/favicon.ico), answered with Work's own: Admin's
  // ring of keys (his pick, 16 Dec), drawn in the lantern's style. The tab gets
  // the close crop, cut so its lines survive at 32px.
  const key = WORK_INSTALL.icons;
  if (path === '/apple-icon.png') return { kind: 'asset', path: `/app-icons/${key}-180.png` };
  if (path === '/icon.png') return { kind: 'asset', path: `/app-icons/${key}-favicon-48.png` };
  if (path === '/favicon.ico') return { kind: 'asset', path: `/app-icons/${key}-favicon-32.png` };

  // The maskable one is its own drawing, shrunk into the middle of the square,
  // because the keys reach past the safe zone in the plain 512.
  if (path === '/app-icon-maskable-512.png') return { kind: 'asset', path: `/app-icons/${key}-maskable-512.png` };

  // The app's own icon at one fixed path, for its manifest.
  const icon = /^\/app-icon-(\d+)\.png$/.exec(path);
  if (icon) {
    return (ICON_SIZES as readonly number[]).includes(Number(icon[1]))
      ? { kind: 'asset', path: `/app-icons/${key}-${icon[1]}.png` }
      : { kind: 'notfound' };
  }

  if (isApi(route)) return apiOwned(route) ? { kind: 'pass' } : { kind: 'notfound' };

  // Scripts, styles, fonts and images are the public site's own and harmless.
  if (isAsset(path)) return { kind: 'pass' };

  const gone = elsewhere(path);
  if (gone) return { kind: 'redirect', location: gone, permanent: true };

  // Before ownerOf: /work/learn/ and the rest are not anyone's page now, and
  // an old folder's payload (index.txt) is not a page to forward.
  const renamed = moved(path);
  if (renamed && ownerOf(renamed)) return { kind: 'redirect', location: `https://${WORK_HOST}${renamed}${url.search}`, permanent: true };

  if (ownerOf(path)) return { kind: 'pass' };

  // A public page opened in an editor's preview frame stays on this address,
  // so the frame is same-origin with the editor (see WorkApp.previews).
  if (url.searchParams.get('preview') === '1' && WORK_APPS.some((app) => app.previews?.some((base) => path.startsWith(base)))) {
    return { kind: 'pass' };
  }

  // Anything else is the public site, which lives on the apex.
  if (!path.startsWith('/work/')) return { kind: 'redirect', location: `https://${APEX}${path}${url.search}`, permanent: false };
  return { kind: 'notfound' };
}

/**
 * masterroachi.com/work: every backend page forwards to work. for good, and the
 * private APIs do not answer on the public site's address; nor does Ohana's
 * /share/ohana, which is on learn. Null for anything else, which carries on as
 * before.
 */
export function routeApexWork(url: URL): AppDecision | null {
  if (url.hostname !== APEX) return null;
  const path = url.pathname === '/work' ? '/work/' : url.pathname;
  const route = path.replace(/\/+$/, '');
  if (route.startsWith('/work/api/')) return { kind: 'notfound' };
  if (!path.startsWith('/work/')) return null;
  const gone = elsewhere(path);
  if (gone) return { kind: 'redirect', location: gone, permanent: true };
  const target = moved(path) ?? path;
  return ownerOf(target)
    ? { kind: 'redirect', location: `https://${WORK_HOST}${target}${url.search}`, permanent: true }
    : { kind: 'notfound' };
}

/**
 * A public page served into an editor's preview frame on work. (admin until 16 Dec), with eval
 * allowed (2026-11-11, his call: option 1 of the three put to him).
 *
 * The preview draws the unsaved body by compiling its MDX in the browser
 * (components/LiveEntry.tsx), and the compiler runs its output with
 * `new Function`, which the site's policy forbids. Two policies apply to every
 * page, the header from public/_headers and the <meta> that scripts/csp.mjs
 * writes, and a script runs only if both allow it, so both get 'unsafe-eval'.
 * Only here: on work., behind Access, with ?preview=1 (routeApp), where the
 * code being run is his own draft. Every other page keeps the strict policy.
 */
export async function previewPage(response: Response): Promise<Response> {
  if (!(response.headers.get('content-type') ?? '').includes('text/html')) return response;
  const html = (await response.text()).replace(
    /(<meta[^>]*http-equiv="Content-Security-Policy"[^>]*content="script-src 'self')/i,
    "$1 'unsafe-eval'",
  );
  const out = new Response(html, response);
  const policy = out.headers.get('content-security-policy');
  if (policy) out.headers.set('content-security-policy', policy.replace("script-src 'self'", "script-src 'self' 'unsafe-eval'"));
  out.headers.delete('content-length');
  return out;
}

/** The web app manifest for Work: what the phone installs. */
export function manifestFor(): string {
  return JSON.stringify({
    id: '/',
    name: WORK_INSTALL.name,
    short_name: WORK_INSTALL.name,
    description: WORK_INSTALL.what,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#000000',
    icons: [
      { src: '/app-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      // Its own image: the drawing inside the middle 64% on solid black, so
      // it survives Android's circle and squircle masks.
      { src: '/app-icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  });
}
