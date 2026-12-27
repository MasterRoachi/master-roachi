// Products taken off sale (content/store/withdrawn.json). Read by the store's
// pages (lib/store.ts), the share-card script, and the Worker's till and
// router, so one list decides all of them. Pure, with no imports beyond the
// list, so the Worker can bundle it.
import list from '../content/store/withdrawn.json';

const pieces = new Set<string>(list.pieces);
const products = new Set<string>(list.products);
const slugs = new Set<string>(list.slugs);
const words = list.nameIncludes.map((w) => w.toLowerCase());

/** Whether an artwork collection is off sale. */
export function isWithdrawnPiece(id: string | null | undefined): boolean {
  return Boolean(id && pieces.has(id));
}

/**
 * Whether a product is off sale: listed by id or slug, tagged with a
 * withdrawn artwork, or named for one. The name rule is what stops the next
 * Printful sync bringing one back under a new id.
 */
export function isWithdrawnProduct(product: {
  id: number | string;
  name?: string | null;
  slug?: string | null;
  piece?: string | null;
}): boolean {
  if (products.has(String(product.id))) return true;
  if (product.slug && slugs.has(product.slug)) return true;
  if (isWithdrawnPiece(product.piece)) return true;
  const name = (product.name ?? '').toLowerCase();
  return words.some((w) => name.includes(w));
}

/**
 * Whether an address on the site belonged to something off sale: its page,
 * its artwork page, or one of its pictures or share cards. These answer 410.
 */
export function isWithdrawnPath(pathname: string): boolean {
  const path = pathname.toLowerCase();
  if (!path.startsWith('/store/')) return false;
  const rest = path.slice('/store/'.length);
  const segments = rest.split('/').filter(Boolean);
  if (segments.length === 0) return false;
  // /store/artwork/<piece>/ and /store/pieces/(thumb/)<piece>.webp
  if (segments[0] === 'artwork' || segments[0] === 'pieces') {
    const last = segments[segments.length - 1].replace(/\.[a-z0-9]+$/, '');
    return isWithdrawnPiece(last) || (segments.length > 1 && words.some((w) => last.includes(w)));
  }
  // /store/<slug or id>/, /store/og/<slug>.png, /store/<id>(-print).webp,
  // /store/gallery/<id>-<n>.webp
  const name = segments[segments.length - 1].replace(/\.[a-z0-9]+$/, '');
  const id = name.match(/^(\d+)/)?.[1];
  if (id && products.has(id)) return true;
  if (slugs.has(name)) return true;
  return words.some((w) => name.includes(w));
}
