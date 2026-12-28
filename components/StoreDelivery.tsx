'use client';

import { useEffect, useState } from 'react';

/**
 * The store page's line on delivery, in figures: what a courier to an address
 * in South Africa costs and how long it takes, for one tee and one poster.
 * Both come from /api/delivery-za, the same live Printful quote the product
 * pages show (components/SaDelivery.tsx), so the figures are the store's own
 * and change when Printful's do. Until they arrive, or if they cannot be had,
 * the sentence says only what is always true.
 */
interface Reference {
  productId: string;
  /** What it is, as the sentence says it: "a tee", "a poster". */
  label: string;
}

interface Answer {
  delivery?: number;
  minDays?: number | null;
  maxDays?: number | null;
}

function rand(amount: number): string {
  return `R${Math.round(amount).toLocaleString('en-ZA').replace(/[\s  ]/g, ' ')}`;
}

function days(min?: number | null, max?: number | null): string | null {
  if (!min && !max) return null;
  if (min && max && min !== max) return `${min}–${max} days`;
  return `${max ?? min} days`;
}

export default function StoreDelivery({ references }: { references: Reference[] }) {
  const [figures, setFigures] = useState<{ label: string; cost: string; days: string | null }[]>([]);

  useEffect(() => {
    let live = true;
    Promise.all(
      references.map((ref) =>
        fetch(`/api/delivery-za?productId=${encodeURIComponent(ref.productId)}`)
          .then((res) => (res.ok ? (res.json() as Promise<Answer>) : null))
          .then((body) =>
            body && typeof body.delivery === 'number'
              ? { label: ref.label, cost: rand(body.delivery), days: days(body.minDays, body.maxDays) }
              : null,
          )
          .catch(() => null),
      ),
    ).then((all) => {
      if (live) setFigures(all.filter((f): f is NonNullable<typeof f> => f !== null));
    });
    return () => {
      live = false;
    };
  }, [references]);

  if (figures.length === 0) {
    return <p>By courier to anywhere in South Africa, once it is printed.</p>;
  }
  // Each with its own days: a tee and a poster come from different printers
  // and can be weeks apart.
  const each = figures.map((f) => `${f.cost} for ${f.label}${f.days ? ` (${f.days})` : ''}`);
  return (
    <p>
      By courier to anywhere in South Africa, once it is printed: about {each.join(', or ')}.
    </p>
  );
}
