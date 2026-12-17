'use client';

import dynamic from 'next/dynamic';
import type { Collection } from '@/lib/library';

// three.js stays out of the page's first bundle and the scene never renders at
// build time: it touches window and WebGL, neither of which exists there.
const Library = dynamic(() => import('./Library'), { ssr: false, loading: () => null });

export default function LibraryMount({ collection }: { collection: Collection }) {
  return <Library collection={collection} />;
}
