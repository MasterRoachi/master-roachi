// Copies the prices the Hire pages show out of Outreach's price file.
//
//   npm run prices [-- <path to Outreach's docs/prices.json>]
//
// Outreach (Sigma-T4's) keeps every price once. This repository is public, so
// only what the pages already print is copied: never the founding offer (his
// ruling, 12 Nov 2026: not shown), the add-ons or anything else the file holds.
// lib/prices.ts reads the result; a code it asks for that is missing fails the
// build.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const from = process.argv[2] ?? path.join(os.homedir(), 'Work/Clients/outreach/docs/prices.json');
const p = JSON.parse(fs.readFileSync(from, 'utf8'));
if (p.schema !== 1 || p.amounts !== 'cents') throw new Error('prices.json: unknown schema');

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
const out = {
  schema: 1,
  source: 'Outreach docs/prices.json, the shown prices only (scripts/prices.mjs)',
  amounts: 'cents',
  websites: {
    builds: p.websites.builds.map((b) => pick(b, ['code', 'list_cents', 'monthly_cents'])),
    care: p.websites.care.map((c) => pick(c, ['code', 'monthly_cents'])),
  },
  software: {
    tiers: p.software.tiers.map((t) => pick(t, ['code', 'list_cents', 'typical_from_cents', 'typical_to_cents', 'scoping_cents'])),
    support: p.software.support.map((s) => pick(s, ['code', 'monthly_cents'])),
    rates: p.software.rates
      .filter((r) => ['small_fix', 'health_check', 'hour', 'day', 'hands_10h'].includes(r.code))
      .map((r) => pick(r, ['code', 'cents'])),
  },
};
fs.writeFileSync(path.join(process.cwd(), 'data/prices.json'), JSON.stringify(out, null, 2) + '\n');
console.log('data/prices.json written from', from);
