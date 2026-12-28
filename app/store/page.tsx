import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMeta } from '@/lib/seo';
import HalftoneField from '@/components/HalftoneField';
import CyclingQuote from '@/components/CyclingQuote';
import StoreDelivery from '@/components/StoreDelivery';
import { quotes } from '@/lib/quotes';
import {
  getStore,
  categoryOf,
  storeCategories,
  storeKinds,
  storePieces,
  productsInKind,
  productsInPiece,
  piecePath,
  pieceImage,
  pieceOf,
  productImage,
  kindPath,
} from '@/lib/store';
import { site } from '@/lib/site';
import ProductCard from './ProductCard';
import styles from './store.module.css';

// What the store is, from the catalogue's own counts and shelves, with the
// store's name first in the title (it was "Store — Master Roachi").
const shelfNames = storeCategories()
  .filter(({ id }) => getStore().products.some((p) => categoryOf(p) === id))
  .map(({ name }) => name.toLowerCase());

export const metadata: Metadata = pageMeta({
  path: '/store/',
  title: `${site.store.name}: art by Timon on tees, wall art and more`,
  absoluteTitle: true,
  description: `Original anime and early-2000s cartoon inspired artwork by Timon, on ${getStore().products.length} products: ${shelfNames.slice(0, 3).join(', ')} and more. Printed to order by ${site.store.name}.`,
});

// A tile wants the small copy of a drawing (scripts/piece-thumbs.mjs), where
// one has been made: the drawings themselves are 1600px.
function pieceTile(src: string | null): string | undefined {
  if (!src?.startsWith('/store/pieces/')) return src ?? undefined;
  const thumb = src.replace('/store/pieces/', '/store/pieces/thumb/');
  return fs.existsSync(path.join(process.cwd(), 'public', thumb)) ? thumb : src;
}

// Fabled Threads keeps its own colour here, the one its project card carried.
const ACCENT = 'oklch(72% 0.26 350)';
const ACCENT_2 = 'oklch(80% 0.14 230)';

// The drawing the page opens on (his choice, 28 Dec 2026), shown whole beside
// the words rather than under them. Any artwork can stand here, and the first
// one with a picture does if this one is ever taken down.
const HERO_PIECE = 'amuru-warrior';

// How many products the page picks out, in his order (/work/shop).
const PICKS = 6;

// The store page since 28 Dec 2026, his choice of three: an artwork across the
// top, then the two ways in (by drawing, by kind), a few products, and how an
// order is printed and delivered. Every product used to be listed here, some
// 130 of them; each shelf now has its own page (app/store/KindPage.tsx).
export default function StorePage() {
  const { products } = getStore();

  // One link per artwork, so everything with one drawing on it is a single
  // page. Only collections with something in them.
  const pieces = storePieces()
    .map((piece) => ({ piece, items: productsInPiece(piece.id), image: pieceImage(piece) }))
    .filter((p) => p.items.length > 0);
  const hero =
    pieces.find((p) => p.piece.id === HERO_PIECE && p.image) ?? pieces.find((p) => p.image) ?? null;

  // His shelves, in his order, each with a picture of a different drawing:
  // the first product on the shelf whose artwork no earlier tile has shown.
  const shownOnTiles = new Set<string>();
  const kinds = storeKinds().map((kind) => {
    const items = productsInKind(kind.id);
    const pick = items.find((p) => !shownOnTiles.has(pieceOf(p)?.id ?? `product-${p.id}`)) ?? items[0];
    if (pick) shownOnTiles.add(pieceOf(pick)?.id ?? `product-${pick.id}`);
    return { kind, count: items.length, image: pick ? productImage(pick) : null };
  });

  // A spread, not the newest run: his order puts the latest sync first, which
  // is often six things with one drawing on. So one per artwork, and no kind
  // twice until every kind has had a turn.
  const picks: typeof products = [];
  // The drawing at the top is already on show, so none of its products here.
  const seenPiece = new Set<string>(hero ? [hero.piece.id] : []);
  const seenKind = new Set<string>();
  for (const pass of [true, false]) {
    for (const p of products) {
      if (picks.length >= PICKS) break;
      const piece = pieceOf(p)?.id ?? `product-${p.id}`;
      const kind = categoryOf(p);
      if (picks.includes(p) || seenPiece.has(piece) || (pass && seenKind.has(kind))) continue;
      picks.push(p);
      seenPiece.add(piece);
      seenKind.add(kind);
    }
  }

  // What a courier costs, quoted live for a tee and a poster: the two things
  // most people price first.
  const tee = products.find((p) => categoryOf(p) === 'tees');
  const poster = products.find((p) => /poster/i.test(p.name));
  const references = [
    ...(tee ? [{ productId: String(tee.id), label: 'a tee' }] : []),
    ...(poster ? [{ productId: String(poster.id), label: 'a poster' }] : []),
  ];

  const artworkCount = pieces.filter((p) => p.piece.artist).length;

  return (
    <div
      className={styles.page}
      style={
        {
          '--accent-a': ACCENT,
          '--accent-b': ACCENT_2,
        } as React.CSSProperties
      }
    >
      <HalftoneField />

      <div className={`shell ${styles.body}`}>
        <header className={styles.hero}>
          {hero?.image && (
            <img
              className={styles.heroArt}
              src={hero.image}
              alt={hero.piece.artist ? `${hero.piece.name}, an artwork by ${hero.piece.artist}` : hero.piece.name}
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
          )}
          <div className={styles.heroBody}>
            <p className={styles.heroEyebrow}>{site.store.name}</p>
            <h1 className={styles.heroTitle}>Original art by Timon, printed to order.</h1>
            <p className={styles.heroLede}>
              {artworkCount} original drawings on tees, hoodies, prints, desk mats and more:{' '}
              {products.length} things in all.
            </p>
            <div className={styles.heroActions}>
              {hero && (
                <Link href={piecePath(hero.piece)} className={styles.buttonSolid} prefetch={false}>
                  Shop {hero.piece.name}
                </Link>
              )}
              <a href="#artworks" className={styles.buttonLine}>
                All the artworks
              </a>
            </div>
          </div>
        </header>

        <div className={styles.quote}>
          <CyclingQuote quotes={quotes} seed="store" />
        </div>

        {products.length === 0 && (
          <div className={styles.empty}>
            <h2 className={styles.emptyTitle}>Nothing on the rail yet</h2>
            <p>
              The designs are still being drawn. When the first ones are ready
              they appear here, and the catalogue keeps itself up to date from
              then on.
            </p>
          </div>
        )}

        {pieces.length > 0 && (
          <nav id="artworks" className={styles.pieces} aria-labelledby="by-artwork">
            <div className={styles.sectionHead}>
              <h2 id="by-artwork" className={styles.sectionTitle}>Shop by artwork</h2>
              <p className={styles.sectionLede}>Pick a drawing, then what it is printed on.</p>
            </div>
            <ul className={styles.pieceList}>
              {pieces.map(({ piece, items, image }) => (
                <li key={piece.id}>
                  <Link href={piecePath(piece)} className={styles.pieceLink} prefetch={false}>
                    <span className={styles.pieceArt}>
                      {image ? (
                        <img
                          src={pieceTile(image)}
                          alt={piece.artist ? `${piece.name}, an artwork by ${piece.artist}` : piece.name}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : null}
                    </span>
                    <span className={styles.pieceName}>{piece.name}</span>
                    <span className={styles.pieceMeta}>
                      {piece.artist ? `Art by ${piece.artist} · ` : ''}
                      {items.length} {items.length === 1 ? 'thing' : 'things'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {kinds.length > 0 && (
          <nav className={styles.kinds} aria-labelledby="by-kind">
            <div className={styles.sectionHead}>
              <h2 id="by-kind" className={styles.sectionTitle}>Shop by kind</h2>
              <p className={styles.sectionLede}>Every kind of thing, with every drawing it comes in.</p>
            </div>
            <ul className={styles.kindList}>
              {kinds.map(({ kind, count, image }) => (
                <li key={kind.id} id={kind.id}>
                  <Link href={kindPath(kind)} className={styles.kindLink} prefetch={false}>
                    <span className={styles.kindArt}>
                      {image ? <img src={image} alt="" loading="lazy" decoding="async" /> : null}
                    </span>
                    <span className={styles.kindName}>
                      {kind.name}
                      <span className={styles.kindCount}>{count}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {picks.length > 0 && (
          <section className={styles.picks} aria-labelledby="picks">
            <div className={styles.sectionHead}>
              <h2 id="picks" className={styles.sectionTitle}>A few to start with</h2>
              <p className={styles.sectionLede}>Chosen from across the store.</p>
            </div>
            <div className={styles.pickGrid}>
              {picks.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}

        <section className={styles.how} aria-labelledby="how">
          <div className={styles.sectionHead}>
            <h2 id="how" className={styles.sectionTitle}>How printing and delivery work</h2>
            <p className={styles.sectionLede}>Nothing waits on a shelf: yours is made when you order it.</p>
          </div>
          <ol className={styles.steps}>
            <li className={styles.step}>
              <span className={styles.stepNo}>1</span>
              <h3 className={styles.stepTitle}>Choose it</h3>
              <p>Pick the size and colour on its page. Every price is in rand.</p>
            </li>
            <li className={styles.step}>
              <span className={styles.stepNo}>2</span>
              <h3 className={styles.stepTitle}>See the total, then pay</h3>
              <p>Give your address and the delivery for it is worked out before you pay, through PayFast.</p>
            </li>
            <li className={styles.step}>
              <span className={styles.stepNo}>3</span>
              <h3 className={styles.stepTitle}>Printed for you</h3>
              <p>Each order is printed when it comes in, by our print partner.</p>
            </li>
            <li className={styles.step}>
              <span className={styles.stepNo}>4</span>
              <h3 className={styles.stepTitle}>Delivered</h3>
              <StoreDelivery references={references} />
            </li>
          </ol>
        </section>

        <section className={styles.section}>
          <p className="eyebrow">The idea</p>
          <h2 className="section-title">What Fabled Threads is</h2>
          <div className={styles.prose}>
            <p>
              Original illustrations, printed on things you can wear. The
              drawing comes first — the shirt is where it ends up, not the
              reason it exists.
            </p>
            <p>
              The reference is the Saturday-morning end of anime and early-2000s
              cartoons: the shows that were on before anyone told you which ones
              were supposed to be good. Loud line work, flat colour, characters
              drawn to be recognised from across a room.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
