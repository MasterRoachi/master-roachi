// Where the Library of Wyggzantium went. It was built here and served on
// wigga.masterroachi.com from 18 Nov 2026; on 17 Dec 2026 (his word) it moved
// out to its own repository and Worker, kept by Orthobot, and is served at
// orthobro.masterroachi.com/wyggzantium/ (wigga. forwards there; that is
// orthobro's, not this Worker's). Nothing of it is in this build any more.
//
// Its old addresses on the apex, the index, the hall with its ?find= and any
// file under them, forward to the same path there. Temporary (302) for now,
// while the new home settles.
//
// Kept pure and apart from index.ts so the rule can be tested on its own.

const APEX = 'masterroachi.com';
export const LIBRARY_HOME = 'https://orthobro.masterroachi.com';

export type LibraryDecision = { kind: 'redirect'; location: string; permanent: boolean };

/** A forward for the library's old apex addresses, or null for anything else. */
export function routeLibrary(url: URL): LibraryDecision | null {
  const path = url.pathname;
  if (url.hostname !== APEX) return null;
  if (path !== '/wyggzantium' && !path.startsWith('/wyggzantium/')) return null;
  const rest = path === '/wyggzantium' ? '/wyggzantium/' : path.replace(/\/index\.html$/, '/');
  return { kind: 'redirect', location: `${LIBRARY_HOME}${rest}${url.search}`, permanent: false };
}
