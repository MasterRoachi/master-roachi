// The Library of Wyggzantium on its own address, wigga.masterroachi.com (his
// ask, 18 Nov 2026). Public: unlike admin., learn. and tools., there is no
// Access in front of it.
//
// One Worker and one static build serve it, as they do the apps (worker/apps.ts).
// Since his picks of 16 Dec 2026 (w1, w2) the library opens on its INDEX, the
// page /wyggzantium/ in that build: every item, searchable, each played in
// place or found on its shelf. The 3D hall is one door in, /wyggzantium/hall/. Its address opens on it
// by a redirect, the way each app's "/" opens on its doors page: serving the
// page's HTML at "/" instead would hand Next's router a page whose own path is
// not the address bar's, and it may then fetch "/"'s payload, which is the
// site's home page.
//
// Kept pure and apart from index.ts so the rules can be tested on their own.

export const LIBRARY_HOST = 'wigga.masterroachi.com';
const APEX = 'masterroachi.com';
const HOME = '/wyggzantium/';
/** The 3D hall, a door in from the index. */
const HALL = `${HOME}hall/`;

export type LibraryDecision =
  | { kind: 'pass' }
  | { kind: 'redirect'; location: string; permanent: boolean };

/** A file the browser fetches as part of a page (script, style, font, image), not a page. */
function isAsset(path: string): boolean {
  const last = path.slice(path.lastIndexOf('/') + 1);
  const dot = last.lastIndexOf('.');
  if (dot <= 0) return false;
  const ext = last.slice(dot + 1).toLowerCase();
  return ext !== 'html' && ext !== 'txt';
}

/**
 * What to do with a request for the library, or null for anything that is not
 * the library's (the public site, the apps, localhost), which goes on as before.
 */
export function routeLibrary(url: URL): LibraryDecision | null {
  const path = url.pathname;

  if (url.hostname === LIBRARY_HOST) {
    if (path === '/' || path === '') return { kind: 'redirect', location: `https://${LIBRARY_HOST}${HOME}`, permanent: false };
    // The library's page, its payloads, its covers and pictures.
    if (path === '/wyggzantium' || path.startsWith(HOME)) return { kind: 'pass' };
    // Next's scripts and styles, and the site's fonts and icons.
    if (path.startsWith('/_next/') || isAsset(path)) return { kind: 'pass' };
    // Any other page is the public site's, which lives on the apex.
    return { kind: 'redirect', location: `https://${APEX}${path}${url.search}`, permanent: false };
  }

  // The library has one address: on the apex its page forwards there. Its
  // files stay where they are, since the same build serves both hosts.
  if (url.hostname === APEX && (path === '/wyggzantium' || path === HOME || path === `${HOME}index.html`)) {
    return { kind: 'redirect', location: `https://${LIBRARY_HOST}${HOME}${url.search}`, permanent: true };
  }
  // And so does its hall, ?find= and all, so there is no second public copy
  // of it on the apex (Orthobot, 16 Dec 2026).
  if (url.hostname === APEX && (path === HALL.slice(0, -1) || path === HALL || path === `${HALL}index.html`)) {
    return { kind: 'redirect', location: `https://${LIBRARY_HOST}${HALL}${url.search}`, permanent: true };
  }

  return null;
}
