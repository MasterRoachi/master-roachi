import type { MetadataRoute } from 'next';
import { getProjectPages, getWriting } from '@/lib/content';
import { getStoreProducts, kindPath, piecePath, productPath, productsInPiece, storeKinds, storePieces } from '@/lib/store';
import { site } from '@/lib/site';

export const dynamic = 'force-static';

// No lastModified where there is no real date: stamping every page with the
// build time told crawlers everything changed on every deploy (the audit's
// tenth finding, 11 Nov). Posts and project pages keep their own dates.
export default function sitemap(): MetadataRoute.Sitemap {
  // /store was missing while /projects/fabled-threads/ — a page that is never
  // generated — was listed. Both halves of that are fixed here.
  const staticRoutes = [
    '',
    '/projects',
    '/gaming',
    '/orthodoxy',
    '/writing',
    '/store',
    '/hire',
    '/hire/software',
    '/privacy',
    '/about',
    '/policies',
  ].map((route) => ({
    url: `${site.url}${route}/`,
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1 : 0.7,
  }));

  const entryRoutes = [
    ...getProjectPages().map((e) => ({
      url: `${site.url}/projects/${e.slug}/`,
      lastModified: new Date(e.frontmatter.date),
    })),
    ...getWriting().map((e) => ({
      url: `${site.url}/writing/${e.slug}/`,
      lastModified: new Date(e.frontmatter.date),
    })),
    // One page per product, generated from the same catalogue the store page
    // reads — so a product added in Printful appears here on the next build
    // without anyone remembering to list it.
    ...getStoreProducts().map((p) => ({
      url: `${site.url}${productPath(p)}`,
    })),
    // One page per artwork, by the same rule the pages are built by (one with
    // no products has no page). They were missing until 27 Dec 2026.
    ...storePieces()
      .filter((piece) => productsInPiece(piece.id).length > 0)
      .map((piece) => ({ url: `${site.url}${piecePath(piece)}` })),
    // One page per shelf (/store/tees/), since 28 Dec 2026.
    ...storeKinds().map((kind) => ({ url: `${site.url}${kindPath(kind)}` })),
  ];

  return [...staticRoutes, ...entryRoutes];
}
