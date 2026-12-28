import Link from 'next/link';
import HalftoneField from '@/components/HalftoneField';
import JsonLd from '@/components/JsonLd';
import { kindGraph } from '@/lib/store-seo';
import { kindPath, money, priceRange, productsInKind, storeKinds } from '@/lib/store';
import type { Shelf } from '@/lib/product-copy';
import { site } from '@/lib/site';
import ProductCard from './ProductCard';
import styles from './store.module.css';

// One shelf, whole: every tee, every poster. The store page listed all of them
// until 28 Dec 2026; now it shows the way in, and each shelf has this page at
// /store/<shelf>/, beside the product pages (app/store/[slug]/page.tsx sends
// a shelf's id here).

const ACCENT = 'oklch(72% 0.26 350)';
const ACCENT_2 = 'oklch(80% 0.14 230)';

export function findKind(id: string): Shelf | null {
  return storeKinds().find((k) => k.id === id) ?? null;
}

/** "Tees | Fabled Threads". */
export function kindTitle(kind: Shelf): string {
  return `${kind.name} | ${site.store.name}`;
}

/** How many, from what price, and how it is made: all from the catalogue. */
export function describeKind(kind: Shelf): string {
  const products = productsInKind(kind.id);
  const lows = products.map(priceRange).filter((r): r is NonNullable<typeof r> => r !== null);
  const from = lows.length
    ? `, from ${money(Math.min(...lows.map((r) => r.low)), lows[0].currency)}`
    : '';
  const count = products.length;
  return `${kind.name} from ${site.store.name}: ${count} ${count === 1 ? 'design' : 'designs'}${from}, most with original art by Timon. Printed to order and delivered across South Africa.`;
}

export default function KindPage({ kind }: { kind: Shelf }) {
  const products = productsInKind(kind.id);
  const others = storeKinds().filter((k) => k.id !== kind.id);

  return (
    <div
      className={styles.page}
      style={{ '--accent-a': ACCENT, '--accent-b': ACCENT_2 } as React.CSSProperties}
    >
      <HalftoneField />
      <JsonLd data={kindGraph(kind, products, describeKind(kind))} />

      <div className={`shell ${styles.body}`}>
        <Link href="/store/" className={styles.back}>
          ← {site.store.name}
        </Link>

        <header className={styles.kindHead}>
          <h1 className={styles.pieceTitle}>{kind.name}</h1>
          <p className={styles.kindCount}>
            {products.length} {products.length === 1 ? 'design' : 'designs'}
          </p>
        </header>

        <div className={styles.grid}>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {others.length > 0 && (
          <nav className={styles.kindNav} aria-label="Other kinds">
            <h2 className={styles.shelfHead}>
              <span>More from the store</span>
            </h2>
            <ul className={styles.chips}>
              {others.map((k) => (
                <li key={k.id}>
                  <Link href={kindPath(k)} className={styles.chip} prefetch={false}>
                    {k.name}
                    <span className={styles.chipCount}>{productsInKind(k.id).length}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </div>
  );
}
