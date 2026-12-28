import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMeta } from '@/lib/seo';
import { productMetaDescription } from '@/lib/product-meta';
import { LiveFit, LiveSection, LiveTagline } from '@/components/LiveCopy';
import HalftoneField from '@/components/HalftoneField';
import ShirtViewerMount from '@/components/ShirtViewerMount';
import GoodsViewerMount from '@/components/GoodsViewerMount';
import Swatches from '@/components/Swatches';
import SaDelivery from '@/components/SaDelivery';
import SizeTable from '@/components/SizeTable';
import ModelCredit from '@/components/ModelCredit';
import BuyPanel from '@/components/BuyPanel';
import {
  getStoreProducts,
  findProduct,
  buyOptions,
  sizesOf,
  sizeRun,
  priceSummary,
  isSoldOut,
  garmentLabel,
  copyOf,
  productPath,
  hasArtwork,
  artistOf,
  isApparel,
  pieceOf,
  piecePath,
  type StoreProduct,
} from '@/lib/store';
import { goodsFor, modelFor } from '@/lib/models';
import { galleryOf } from '@/lib/gallery';
import ProductStage from '@/components/ProductStage';
import JsonLd from '@/components/JsonLd';
import { galleryAlt, pictureAlt, productGraph, productTitle } from '@/lib/store-seo';
import { site } from '@/lib/site';
import KindPage, { describeKind, findKind, kindTitle } from '../KindPage';
import { kindPath, storeKinds } from '@/lib/store';
import styles from './product.module.css';

// The store's own colour, the same one the index and the project card carry.
const ACCENT = 'oklch(72% 0.26 350)';
const ACCENT_2 = 'oklch(80% 0.14 230)';

// The shelves share this address space (/store/tees/): storeKinds() leaves out
// any shelf whose id a product already uses, so no address is built twice.
export function generateStaticParams() {
  return [
    ...getStoreProducts().map((p) => ({ slug: p.slug ?? String(p.id) })),
    ...storeKinds().map((k) => ({ slug: k.id })),
  ];
}

/**
 * The page's description: his own words where there are any, the catalogue's
 * facts where there are not (lib/product-meta.ts). The same string goes into
 * the meta tag and the structured data.
 */
function describe(product: StoreProduct): string {
  const piece = pieceOf(product);
  return productMetaDescription({
    name: product.name,
    storeName: site.store.name,
    // The blank's plain name ("Unisex Staple T-Shirt"), not the maker's
    // model string, so the sentence fits a search result.
    garment: product.garment?.title?.replace(/\s*\((?:in|cm)\)\s*$/i, '').trim() || null,
    price: priceSummary(product),
    // The tagline leads where there is one: it is the shortest thing he has
    // written about the design, which is what a snippet wants.
    blurb: [copyOf(product).tagline, ...copyOf(product).description].filter(Boolean),
    artwork: piece?.name ?? null,
    artist: artistOf(product) || null,
    sizes: sizesOf(product).length > 1 ? sizeRun(sizesOf(product)) : null,
    colours: (product.colors ?? []).map((c) => c.name),
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = findProduct(slug);
  if (!product) {
    const kind = findKind(slug);
    return kind
      ? pageMeta({ path: kindPath(kind), title: kindTitle(kind), absoluteTitle: true, description: describeKind(kind) })
      : {};
  }

  return pageMeta({
    path: `/store/${slug}/`,
    title: productTitle(product),
    absoluteTitle: true,
    description: describe(product),
    // A card built for this product by scripts/og.mjs — the garment on the
    // site's ground with its name and price, at the 1200x630 every platform
    // crops to. Pointing this at the cut-out mockup instead, as it first did,
    // sent a portrait WebP on transparency to services that mostly cannot
    // render one.
    image: `/store/og/${slug}.png`,
    imageSize: { width: 1200, height: 630 },
    imageAlt: `${product.name} — ${site.store.name}`,
  });
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = findProduct(slug);
  if (!product) {
    const kind = findKind(slug);
    if (kind) return <KindPage kind={kind} />;
    notFound();
  }

  const sizes = sizesOf(product);
  const soldOut = isSoldOut(product);
  const options = buyOptions(product);
  const spec = product.garment?.spec ?? [];
  const copy = copyOf(product);
  // His description of the art where he has written one; the name otherwise,
  // which says what it is called and nothing about what it shows.
  const alt = pictureAlt(product);
  // Which 3D garment stands for this product, if any.
  const model = modelFor(product);
  // Or, for a poster, canvas, button or mat, the shape built for it.
  const good = model ? null : goodsFor(product);
  // Who drew it, and the page for everything else with the same drawing on.
  // "Art by Timon" on every product of his is his ruling, 12 Nov 2026.
  const artist = artistOf(product);
  const piece = pieceOf(product);
  // The 2D pictures under the stage: mockups, then scenes (lib/gallery.ts).
  const gallery = galleryOf(product.id).map((image, i) => ({ ...image, alt: galleryAlt(product, image, i) }));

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
      <JsonLd data={productGraph(product, describe(product), gallery)} />

      <div className={`shell ${styles.body}`}>
        <Link href="/store/" className={styles.back}>
          ← {site.store.name}
        </Link>

        {/* With no mockup and no model there is nothing to put in the stage,
            and an empty 4:5 box beside the copy looks like a failed image
            rather than a product without a photograph yet. */}
        <div className={styles.top} data-bare={!hasArtwork(product) || undefined}>
          {hasArtwork(product) && (
          <div className={styles.stageCol}>
            <ProductStage
              gallery={gallery}
              stageClassName={styles.stage}
              leadLabel={model || good ? '3D' : 'Main'}
              leadThumb={product.art ?? product.thumbnail ?? null}
              // Below the garment, not over it — the shirt fills its stage to
              // the edges and an overlaid caption lands on the hem. Only
              // while the 3D is what is shown.
              caption={(model || good) && <p className={styles.turn}>Drag it to turn it.</p>}
            >
              {/* Same arrangement as the index feature: the flat mockup is the
                  floor, and the turnable one fades in over it where WebGL is
                  available and motion is allowed. */}
              {hasArtwork(product) ? (
                <img
                  className={styles.stageFlat}
                  src={product.art ?? product.thumbnail ?? undefined}
                  alt={alt}
                  loading="eager"
                  decoding="async"
                />
              ) : null}
              {/* Only where the model is this product. A poster is not a
                  t-shirt and should not be shown as one. */}
              {model && (
                <ShirtViewerMount
                  model={model.src}
                  printBand={model.printBand}
                  print={product.print}
                  fabric={product.fabric ?? undefined}
                  alt={`${alt}, which can be turned`}
                />
              )}
              {good && <GoodsViewerMount good={good} alt={`${alt}, which can be turned`} />}
            </ProductStage>
          </div>
          )}

          <div className={styles.detail}>
            <p className="eyebrow">{site.store.name}</p>
            <h1 className={styles.name}>{product.name}</h1>
            <LiveTagline initial={copy} className={styles.tagline} />
            {(artist || piece) && (
              <p className={styles.byline}>
                {artist && <>Art by {artist}</>}
                {artist && piece && ' · '}
                {piece && (
                  <Link href={piecePath(piece)}>Everything with {piece.name}</Link>
                )}
              </p>
            )}

            {priceSummary(product) && (
              <>
                <p className={styles.priceLine}>{priceSummary(product)}</p>
                {/* Said next to the number rather than in the policy alone.
                    A price that turns out to exclude postage is the single
                    most common way an online store feels like a trick. */}
                <SaDelivery productId={String(product.id)} className={styles.shipping} />
              </>
            )}

            {/* With more than one colour the buy panel asks for it, swatches
                and all, so the dots here would say the same thing twice. */}
            {(product.colors ?? []).length <= 1 && <Swatches colors={product.colors ?? []} />}


            {/* Sizes, price and the button are one thing: the size chosen is
                what the checkout prices and asks pay for. */}
            <BuyPanel
              options={options}
              colors={product.colors ?? []}
              soldOut={soldOut}
              name={product.name}
              productId={String(product.id)}
              page={productPath(product)}
            />

            {garmentLabel(product) && (
              <p className={styles.garment}>
                Printed on {garmentLabel(product)}
              </p>
            )}
          </div>
        </div>

        {/* His words. Live components, so /work/shop can preview a draft in
            this exact page; for a visitor they are the built text. See
            components/LiveCopy.tsx. No heading on the design: it is four
            sentences about a drawing, and a title would be more furniture
            than the words. */}
        <LiveSection
          initial={copy}
          field="description"
          eyebrow="The design"
          sectionClassName={styles.section}
          bodyClassName={styles.blurb}
        />

        <LiveSection
          initial={copy}
          field="story"
          eyebrow="The story"
          sectionClassName={styles.section}
          bodyClassName={styles.blurb}
        />

        {/* Shut until wanted: the blank and the size guide are reference, and
            open they made two thirds of the page. A native <details>, so it
            works with no script and the browser's find opens it. */}
        {spec.length > 0 && (
          <details className={styles.fold}>
            <summary className={styles.foldHead}>
              <span>
                <span className="eyebrow">The blank</span>
                <span className={styles.foldTitle}>What it is printed on</span>
              </span>
              <span className={styles.foldPlus} aria-hidden="true" />
            </summary>
            <ul className={styles.spec}>
              {spec.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {product.garment?.disclaimer && (
              <p className={styles.disclaimer}>
                {product.garment.disclaimer}
              </p>
            )}
          </details>
        )}

        {/* His note before Printful's table: how it actually wears is the
            thing a measurement chart cannot say. */}
        <LiveFit
          initial={copy}
          foldClassName={styles.fold}
          headClassName={styles.foldHead}
          titleClassName={styles.foldTitle}
          plusClassName={styles.foldPlus}
          careClassName={styles.care}
        >
          {/* Clothing only. A canvas's "size guide" is its own dimensions,
              which the size buttons already say, under a heading of Fit. */}
          {product.sizeGuide && sizes.length > 0 && isApparel(product) ? (
            <SizeTable guide={product.sizeGuide} sizes={sizes} />
          ) : null}
        </LiveFit>

        <section className={styles.section}>
          <p className="eyebrow">How this works</p>
          <h2 className="section-title">Printed when you order it</h2>
          <div className={styles.prose}>
            <p>
              Nothing here sits in a box in a garage. Each one is printed and
              shipped by Printful when it is ordered, which is why there is no
              stock to run out of and no minimum order to hit before a design
              is worth making.
            </p>
            <p>
              It also means it takes longer to arrive than something already on
              a shelf somewhere, and that a change of mind cannot be restocked.
              What happens if it turns up faulty, late or wrong is written
              down: see <Link href="/policies/">terms, delivery and returns</Link>.
            </p>
          </div>
        </section>

        {/* Required by the model's licence, not optional politeness — and
            only where the model is actually shown. Crediting it on a poster's
            page was crediting work the page did not use.
            CC BY 4.0 — see public/store/tshirt-license.txt. */}
        {model && <ModelCredit model={model} className={styles.credit} />}
      </div>
    </div>
  );
}
