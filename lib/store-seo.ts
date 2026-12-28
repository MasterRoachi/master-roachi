// What the store tells search engines: page titles, picture descriptions and
// structured data (schema.org Product, BreadcrumbList, CollectionPage), all
// built at build time from the catalogue. Only facts the catalogue holds go
// in: prices, the currency, whether a variant can be had, pictures, names.
// No reviews, ratings or stock counts (his ruling, relayed 27 Dec 2026).
import { site } from './site';
import {
  artistOf,
  categoryOf,
  isSoldOut,
  copyOf,
  pieceImage,
  pieceOf,
  piecePath,
  priceRange,
  productImage,
  productPath,
  storeCategories,
  kindPath,
  type StoreProduct,
} from './store';
import type { Piece, Shelf } from './product-copy';
import type { GalleryImage } from './gallery';

const STORE_PATH = '/store/';

/** An address on this site as a full URL; remote addresses pass through. */
export function absolute(src: string): string {
  return src.startsWith('/') ? `${site.url}${src}` : src;
}

/** The shelf a product sits on, by name ("Tees"). */
export function shelfName(product: StoreProduct): string | null {
  const id = categoryOf(product);
  return storeCategories().find((s) => s.id === id)?.name ?? null;
}

/**
 * A product page's title: what it is, who drew it, and the store's name,
 * without the site's own suffix (which pushed the store out of view).
 */
export function productTitle(product: StoreProduct): string {
  const artist = artistOf(product);
  return artist
    ? `${product.name}, art by ${artist} | ${site.store.name}`
    : `${product.name} | ${site.store.name}`;
}

/** What a product's main picture shows: his words where written, else the facts. */
export function pictureAlt(product: StoreProduct): string {
  const written = copyOf(product).alt;
  if (written) return written;
  const piece = pieceOf(product);
  const artist = artistOf(product);
  if (piece && artist) return `${product.name}, printed with ${artist}’s ${piece.name} artwork`;
  return product.name;
}

/** A gallery picture's description: its own where set, else what it is of. */
export function galleryAlt(product: StoreProduct, image: GalleryImage, index: number): string {
  if (image.alt) return image.alt;
  const what = image.kind === 'scene' ? 'in use' : 'mockup';
  return `${product.name}, ${what} ${index + 1}`;
}

/** A trail of named addresses, the last being the page itself. */
export function breadcrumbs(trail: Array<{ name: string; path: string }>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((step, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: step.name,
      item: absolute(step.path),
    })),
  };
}

/** The store as a seller, the same object everywhere it is named. */
function seller() {
  return { '@type': 'Organization', '@id': `${site.url}${STORE_PATH}#store`, name: site.store.name, url: absolute(STORE_PATH) };
}

/** A product page's graph: the Product with its offers, and its breadcrumbs. */
export function productGraph(product: StoreProduct, description: string, gallery: GalleryImage[]) {
  const url = absolute(productPath(product));
  const images = [productImage(product), ...gallery.map((g) => g.src)]
    .filter((src): src is string => Boolean(src))
    .map(absolute);
  const range = priceRange(product);
  const availability = `https://schema.org/${isSoldOut(product) ? 'OutOfStock' : 'InStock'}`;
  const piece = pieceOf(product);
  const shelf = shelfName(product);

  const offers = range
    ? range.low === range.high
      ? {
          '@type': 'Offer',
          url,
          price: range.low.toFixed(2),
          priceCurrency: range.currency,
          availability,
          itemCondition: 'https://schema.org/NewCondition',
          seller: seller(),
        }
      : {
          '@type': 'AggregateOffer',
          url,
          lowPrice: range.low.toFixed(2),
          highPrice: range.high.toFixed(2),
          priceCurrency: range.currency,
          offerCount: product.variants?.filter((v) => v.available).length || product.variantCount,
          availability,
          itemCondition: 'https://schema.org/NewCondition',
          seller: seller(),
        }
    : null;

  const productNode = {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    url,
    description,
    sku: String(product.id),
    ...(images.length ? { image: images } : {}),
    brand: { '@type': 'Brand', name: site.store.name },
    ...(shelf ? { category: shelf } : {}),
    ...(product.colors && product.colors.length ? { color: product.colors.map((c) => c.name).join(', ') } : {}),
    ...(offers ? { offers } : {}),
  };

  const trail = [
    { name: site.store.name, path: STORE_PATH },
    ...(piece ? [{ name: piece.name, path: piecePath(piece) }] : []),
    { name: product.name, path: productPath(product) },
  ];

  return { '@context': 'https://schema.org', '@graph': [productNode, breadcrumbs(trail)] };
}

/** An artwork page's graph: the collection of its products, and its breadcrumbs. */
export function pieceGraph(piece: Piece, products: StoreProduct[], description: string) {
  const url = absolute(piecePath(piece));
  const image = pieceImage(piece);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#page`,
        url,
        name: `${piece.name} — ${site.store.name}`,
        description,
        ...(image ? { image: absolute(image) } : {}),
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: products.length,
          itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: absolute(productPath(p)), name: p.name })),
        },
      },
      breadcrumbs([
        { name: site.store.name, path: STORE_PATH },
        { name: piece.name, path: piecePath(piece) },
      ]),
    ],
  };
}

/** One shelf's page (/store/tees/): the list of what is on it, and the trail back. */
export function kindGraph(kind: Shelf, products: StoreProduct[], description: string) {
  const url = absolute(kindPath(kind));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#page`,
        url,
        name: `${kind.name} — ${site.store.name}`,
        description,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: products.length,
          itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: absolute(productPath(p)), name: p.name })),
        },
      },
      breadcrumbs([
        { name: site.store.name, path: STORE_PATH },
        { name: kind.name, path: kindPath(kind) },
      ]),
    ],
  };
}
