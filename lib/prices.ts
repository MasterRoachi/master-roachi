// The prices on the Hire pages, read from data/prices.json.
//
// The prices are kept once, in Outreach (Sigma-T4's), and exported as
// docs/prices.json there. `npm run prices` copies only the prices these pages
// show (this repository is public); to change a price, change it in Outreach
// and run it again (the agreed changes, 25 Dec 2026: "Website prices kept
// once"). Amounts are rand cents.
import prices from '@/data/prices.json';

type Coded = { code: string };

function find<T extends Coded>(list: T[], code: string): T {
  const hit = list.find((x) => x.code === code);
  if (!hit) throw new Error(`prices.json: no "${code}"`);
  return hit;
}

/** 395000 → "3,950": whole rand with a comma, as the pages print them. */
export function rand(cents: number): string {
  if (!Number.isInteger(cents) || cents % 100 !== 0) throw new Error(`prices.json: ${cents} is not whole rand`);
  return (cents / 100).toLocaleString('en-US');
}

export const build = (code: string) => find(prices.websites.builds, code);
export const care = (code: string) => find(prices.websites.care, code);
export const tier = (code: string) => find(prices.software.tiers, code);
export const support = (code: string) => find(prices.software.support, code);
export const rate = (code: string) => find(prices.software.rates, code).cents;
