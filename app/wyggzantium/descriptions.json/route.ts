import { descriptions } from '../catalogue';

// The catalogue's descriptions, by id, beside the index page (catalogue.ts):
// most of the catalogue's weight, so the page fetches them only when a reader
// opens one or searches. Written once at build time, like the page.
export const dynamic = 'force-static';

export function GET() {
  return Response.json(descriptions(), { headers: { 'cache-control': 'public, max-age=3600' } });
}
