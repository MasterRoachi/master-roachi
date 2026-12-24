// Gets a curriculum from this directory into D1 — the step that was never
// written down.
//
//   npm run curriculum japanese            # the live database
//   npm run curriculum all
//   npm run curriculum godot -- --dry-run  # write the SQL, execute nothing
//   npm run curriculum godot -- --local    # the wrangler dev database
//   npm run curriculum all -- --keys-only  # write lesson keys, rebuild nothing
//
// Every scripts/curriculums/<name>.mjs prints SQL and executes nothing, which
// is the right call — the SQL is worth reading before it runs. But what to do
// with the output was in no npm script, no line of DEPLOY.md and no curriculum
// document, and the cost of that showed up in the database: Odin sat finished
// in the repo and absent from the site for three days, and Drawing's 64
// lessons were live with every `detail` null, a week after the detail was
// written and committed. Work that is generated and never applied is work that
// did not happen.
//
// WHY A SCRIPT AND NOT A LINE IN DEPLOY.MD. A rebuild is `delete from lessons`
// + `delete from modules` + re-insert, so it throws away everything the
// dashboard writes and the script cannot know: ticks, route changes, detail
// typed into the editor, modules and lessons added by hand. Writing down
// `wrangler d1 execute --file` would have been writing down a way to lose
// them, and it would have stayed safe exactly as long as nothing was ticked.
// So the order here is: read what the database knows, rebuild, put it back.
//
// What survives a rebuild, and why:
//
//   done_on   always restored. The script has no business owning a date it
//             cannot know. Matched on module name + lesson name, because ids
//             are new after a rebuild and names are the only stable identity.
//   on_route  always restored, same reasoning — taking a fork off the route
//             is a decision made at the dashboard, not here.
//   detail    the repo wins where it has any, because `<name>-detail.json` is
//             the source of truth and editing it has to be able to change a
//             lesson. Where the rebuild leaves detail null, anything typed at
//             the dashboard is kept. Overwrites are counted and reported
//             rather than done quietly.
//   sources   a build script owns the rows that name a lesson and deletes its
//             own on a rebuild. It does NOT own the rows where `lesson_id` is
//             null: those are the curriculum's own reading list, the sixteen
//             rows for Japanese, Greek and Odin exist in no script and nothing
//             could regenerate them, so a rebuild leaves them alone. See
//             migration 0009.
//   cards     never deleted, by anything. `cards.lesson_id` is ON DELETE SET
//             NULL rather than CASCADE precisely so that a rebuild cannot take
//             a card's review history with the lesson that taught it — see
//             migration 0010. The rebuild empties the link and the build script
//             re-points it by the card's natural key (curriculum, kind,
//             front). A card left pointing at nothing is reported below: it
//             means the lesson it belonged to was renamed or dropped, and
//             nothing will ever unlock it again.
//
// LESSON KEYS (migration 0038, his ruling of 24 Dec 2026). Every lesson has a
// permanent key, kept in `<name>-keys.json` as { keys: { key: lesson name },
// retired: [key] }. This script mints a key for any lesson that has none,
// writes the file back, and stamps every key on the rebuilt rows. A live row
// is matched to its rebuilt lesson by key first and by module + name after, so
// RENAMING A LESSON keeps its tick, route and cards' unlock when the new name
// is written against the old key in the keys file. A key whose lesson is gone
// is retired, never reused, because Ohana links things to keys. If a run finds
// both lessons with no key and keys with no lesson, it looks like a rename the
// file was not told about, and it stops until the file says which (or
// `--retire` says they really are gone).
//
// LESSON NAMES MUST BE UNIQUE WITHIN A CURRICULUM, and this script refuses to
// apply one where they are not. `<name>-detail.json` is keyed by lesson name
// alone — not module plus name — so two lessons called "Review" are one entry:
// they would show identical material, and editing either at the dashboard
// would rewrite both. That was harmless while the curriculums were small and
// is not while they are being written out to teach a subject from nothing,
// where "Review" and "Shadowing" and "Drills" want to appear in every module.
//
// Not atomic, and it cannot be: D1 rejects an explicit BEGIN inside execute.
// The mitigation is that the SQL is rehearsed in full against a throwaway
// SQLite database built from migrations/ before the remote is touched, so it
// fails here rather than half way through the real one. The composed file is
// left on disk either way, so a half-applied rebuild can be re-run.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const MIGRATIONS = join(ROOT, 'migrations');
const DATABASE = 'master-roachi';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const targets = args.filter((a) => !a.startsWith('--'));
const dryRun = flags.has('--dry-run');
const keysOnly = flags.has('--keys-only');
const retire = flags.has('--retire');
const local = flags.has('--local');
// --persist-to=<dir> (with --local): a throwaway local database, for trying a
// change to this script without touching the dev database.
const persist = args.find((a) => a.startsWith('--persist-to='));
const where = local ? '--local' : '--remote';
const place = persist ? [where, '--persist-to', persist.slice('--persist-to='.length)] : [where];

const q = (value) => `'${String(value).replace(/'/g, "''")}'`;
/** module name + lesson name: the identity a lesson had before it had a key. */
const key = (module, lesson) => `${module}\u0000${lesson}`;

/** A lesson name as a key: ASCII, lower case, at most 48 characters. */
function slug(name) {
  let s = String(name)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (s.length > 48) s = s.slice(0, 48).replace(/-[^-]*$/, '') || s.slice(0, 48);
  if (s.length < 3) {
    // A name with almost nothing in Latin letters (Greek, kana): a short hash
    // of the name, so the key is still stable and still readable as a key.
    let h = 2166136261;
    for (const ch of String(name)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
    s = `${s ? `${s}-` : ''}l${h.toString(36)}`;
  }
  return s;
}

/** Gives every built lesson its key, minting and retiring as needed. */
function assignKeys(name, rows) {
  const file = join(HERE, `${name}-keys.json`);
  const store = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { keys: {}, retired: [] };
  store.keys ??= {};
  store.retired ??= [];

  const byName = new Map();
  for (const [k, lesson] of Object.entries(store.keys)) {
    if (byName.has(lesson)) {
      console.error(`\n${name}-keys.json gives ${JSON.stringify(lesson)} two keys. Nothing applied.`);
      process.exit(1);
    }
    byName.set(lesson, k);
  }

  const names = new Set(rows.map((r) => r.lesson));
  const stale = Object.keys(store.keys).filter((k) => !names.has(store.keys[k]));
  const unkeyed = rows.filter((r) => !byName.has(r.lesson));

  if (stale.length && unkeyed.length && !retire) {
    console.error(`\n${name}: ${unkeyed.length} lesson(s) have no key and ${stale.length} key(s) have no lesson.`);
    for (const k of stale.slice(0, 8)) console.error(`  key ${k}  was  ${JSON.stringify(store.keys[k])}`);
    for (const r of unkeyed.slice(0, 8)) console.error(`  new  ${JSON.stringify(r.lesson)}`);
    console.error(
      `\nIf a lesson was renamed, write its new name against its old key in ${name}-keys.json` +
        `\nso its progress follows it. If they are really gone, run again with --retire. Nothing applied.`,
    );
    process.exit(1);
  }

  const used = new Set([...Object.keys(store.keys), ...store.retired]);
  for (const k of stale) {
    delete store.keys[k];
    store.retired.push(k);
  }
  for (const r of unkeyed) {
    const base = slug(r.lesson);
    let k = base;
    for (let n = 2; used.has(k); n += 1) k = `${base}-${n}`;
    used.add(k);
    store.keys[k] = r.lesson;
    byName.set(r.lesson, k);
  }
  for (const r of rows) r.key = byName.get(r.lesson);

  if (stale.length || unkeyed.length || !existsSync(file)) {
    writeFileSync(file, `${JSON.stringify(store, null, 1)}\n`);
    console.error(
      `  keys: ${unkeyed.length} minted, ${stale.length} retired → ${name}-keys.json`,
    );
  }
}

const scripts = readdirSync(HERE)
  .filter((f) => f.endsWith('.mjs') && f !== 'apply.mjs')
  .map((f) => f.replace(/\.mjs$/, ''))
  // A curriculum is a script with its plan beside it; kanji-track.mjs and
  // the like are helpers, and `all` used to stop at them.
  .filter((n) => existsSync(join(HERE, `${n}.md`)))
  .sort();

if (targets.length === 0) {
  console.error('Which curriculum? One of:\n');
  for (const s of scripts) console.error(`  ${s}`);
  console.error('\n…or `all`. Add --dry-run to compose the SQL without executing it.');
  process.exit(1);
}

const wanted = targets.includes('all') ? scripts : targets;
const unknown = wanted.filter((w) => !scripts.includes(w));
if (unknown.length) {
  console.error(`No such curriculum: ${unknown.join(', ')}`);
  console.error(`Have: ${scripts.join(', ')}`);
  process.exit(1);
}

/** Run wrangler and hand back the rows, or die loudly. */
function d1(sql) {
  let out;
  try {
    out = execFileSync(
      'npx',
      ['wrangler', 'd1', 'execute', DATABASE, ...place, '--json', '--command', sql],
      { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] },
    );
  } catch (error) {
    // A SQL error comes back on STDOUT as {"error":{"text":…}} with exit 1 and
    // an empty stderr, so reporting only stderr reports nothing at all. Found
    // by pointing this at a database with no tables in it.
    console.error('\nwrangler could not read the database.\n');
    console.error(String(error.stdout || '').trim() || String(error.stderr || error.message).trim());
    process.exit(1);
  }
  // --json still prints a banner on some versions, so find the payload rather
  // than trusting the whole of stdout to be JSON.
  const at = out.indexOf('[');
  if (at === -1) {
    console.error('\nwrangler returned no JSON:\n');
    console.error(out.trim());
    process.exit(1);
  }
  try {
    return JSON.parse(out.slice(at))[0]?.results ?? [];
  } catch {
    console.error('\nCould not parse what wrangler returned:\n');
    console.error(out.slice(at, at + 2000));
    process.exit(1);
  }
}

/* 1. Generate, and rehearse against a throwaway database.
 *
 * The rehearsal is not only a syntax check. It is also how the new module and
 * lesson set is known exactly — reading it back out of SQLite rather than
 * regex-parsing the script's own output, which would break on the first
 * lesson whose detail contains `');`. The curriculum's own name comes from
 * here too, so this file holds no mapping of script to curriculum that could
 * drift from the scripts. */
function prepare(name) {
  const script = join(HERE, `${name}.mjs`);
  let sql;
  try {
    sql = execFileSync('node', [script], {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      // The script's own counts and its "no detail for:" warnings are the
      // first thing worth seeing, so they go straight to the terminal.
      stdio: ['ignore', 'pipe', 'inherit'],
    });
  } catch (error) {
    console.error(`\n${name}.mjs failed. Nothing applied.`);
    process.exit(1);
  }

  const db = new DatabaseSync(':memory:');
  try {
    for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort()) {
      db.exec(readFileSync(join(MIGRATIONS, file), 'utf8'));
    }
    db.exec(sql);
  } catch (error) {
    console.error(`\n${name}.mjs printed SQL that does not run: ${error.message}`);
    console.error('Nothing applied.');
    process.exit(1);
  }

  const curriculums = db.prepare('select name from curriculums').all();
  if (curriculums.length !== 1) {
    console.error(`\n${name}.mjs built ${curriculums.length} curriculums; expected exactly one.`);
    process.exit(1);
  }
  // The detail text itself, not just whether there is any: an overwrite is
  // only worth reporting when the text actually differs, and comparing here
  // costs nothing.
  const rows = db
    .prepare(
      `select m.name as module, l.name as lesson, l.detail
         from modules m join lessons l on l.module_id = m.id
        order by m.position, l.position`,
    )
    .all();
  db.close();

  const built = new Map();
  const twice = [];
  for (const row of rows) {
    const k = key(row.module, row.lesson);
    if (built.has(k)) twice.push(row);
    built.set(k, row);
  }

  /* A name used twice anywhere in the curriculum, which the detail file cannot
   * represent. Refused rather than warned about: the damage is silent in both
   * directions — two lessons showing one lesson's material, and a dashboard
   * edit to either rewriting both — and renaming one of them is a two-second
   * fix in the script that is about to be run again anyway. */
  const seenName = new Map();
  for (const row of rows) {
    seenName.set(row.lesson, (seenName.get(row.lesson) ?? 0) + 1);
  }
  const repeated = [...seenName].filter(([, n]) => n > 1);
  if (repeated.length) {
    console.error(`\n${name}.mjs uses ${repeated.length} lesson name(s) more than once:`);
    for (const [lesson, n] of repeated.slice(0, 12)) {
      console.error(`  · ${JSON.stringify(lesson)} ×${n}`);
    }
    if (repeated.length > 12) console.error(`  … and ${repeated.length - 12} more`);
    console.error(
      `\n${name}-detail.json and ${name}-keys.json are keyed by lesson name, so those share one entry.` +
        `\nMake the names distinct. Nothing applied.`,
    );
    process.exit(1);
  }

  assignKeys(name, rows);

  return { name, curriculum: curriculums[0].name, sql, built, twice };
}

console.error(`Reading ${wanted.length === 1 ? wanted[0] : `${wanted.length} curriculums`}…\n`);
const plans = wanted.map(prepare);

/* 2. Apply in the order they already sit in, so a rebuild cannot reorder the
 *    route. A curriculum the database has never seen takes max(position) + 1,
 *    which is the one case where applying order decides it. */
if (plans.length > 1) {
  const live = new Map(d1('select name, position from curriculums').map((r) => [r.name, r.position]));
  plans.sort(
    (a, b) =>
      (live.get(a.curriculum) ?? Number.MAX_SAFE_INTEGER) -
        (live.get(b.curriculum) ?? Number.MAX_SAFE_INTEGER) ||
      a.name.localeCompare(b.name),
  );
}

const scratch = mkdtempSync(join(tmpdir(), 'curriculum-'));
let failed = 0;

for (const plan of plans) {
  const { name, curriculum, built, twice } = plan;
  console.error(`\n── ${curriculum}  (${name}.mjs)`);

  for (const row of twice) {
    console.error(`  ! two lessons named ${JSON.stringify(row.lesson)} in ${JSON.stringify(row.module)};`);
    console.error(`    a tick on either cannot be told apart and will not be carried over`);
  }

  /* 3. What the database knows and the script cannot. Names and flags only —
   *    detail text is fetched afterwards, and only for the rows that need it,
   *    rather than pulling every lesson's Markdown over the wire. */
  const live = d1(
    `select m.name as module, l.name as lesson, l.key, l.done_on,
            l.on_route, case when l.detail is null then 0 else 1 end as detailed
       from curriculums c
       join modules m on m.curriculum_id = c.id
       join lessons l on l.module_id = m.id
      where c.name = ${q(curriculum)}`,
  );

  /* The Markdown of any detail the database is holding, fetched only when
   * there is some. This is what makes the overwrite warning mean something:
   * re-applying a curriculum writes the same text back over all 64 of its
   * lessons, and a warning that fires on every rebuild hides the one case it
   * exists for — a dashboard edit about to be clobbered. */
  const liveDetail = new Map();
  if (live.some((row) => row.detailed)) {
    for (const row of d1(
      `select m.name as module, l.name as lesson, l.detail
         from curriculums c
         join modules m on m.curriculum_id = c.id
         join lessons l on l.module_id = m.id
        where c.name = ${q(curriculum)} and l.detail is not null`,
    )) {
      liveDetail.set(key(row.module, row.lesson), row.detail);
    }
  }

  /* A live row is its rebuilt lesson's by KEY first, so a lesson renamed in
   * the keys file keeps what the database knows about it, and by module +
   * name after, for rows written before keys existed. */
  const builtByKey = new Map([...built.values()].map((b) => [b.key, b]));
  const findMatch = (row) => (row.key && builtByKey.get(row.key)) || built.get(key(row.module, row.lesson));

  const ticks = [];
  const offRoute = [];
  const keepDetail = [];
  const orphans = [];
  const overwritten = [];
  const renamed = [];
  const claimed = new Map();

  for (const row of live) {
    const match = findMatch(row);
    if (!match) {
      orphans.push(row);
      continue;
    }
    const at = key(match.module, match.lesson);
    claimed.set(at, (claimed.get(at) ?? 0) + 1);
    const entry = { row, match };
    if (at !== key(row.module, row.lesson)) renamed.push(entry);
    if (row.done_on) ticks.push(entry);
    if (row.on_route === 0) offRoute.push(entry);
    if (row.detailed) {
      // The repo wins where it has detail; the dashboard keeps the gaps.
      if (match.detail === null) keepDetail.push(entry);
      else if (liveDetail.get(key(row.module, row.lesson)) !== match.detail) overwritten.push(row);
    }
  }

  // Two live rows that land on one rebuilt lesson cannot both be put back.
  const carried = (list) => list.filter(({ match }) => claimed.get(key(match.module, match.lesson)) === 1);
  const dropped = ticks.length - carried(ticks).length;

  /* Where a rebuilt lesson sits, by its new module and name. */
  const target = (row) =>
    `name = ${q(row.lesson)} and module_id = (select m.id from modules m ` +
    `join curriculums c on c.id = m.curriculum_id ` +
    `where c.name = ${q(curriculum)} and m.name = ${q(row.module)})`;
  const stamp = (rows) => [
    `-- Every lesson's permanent key, from ${name}-keys.json (migration 0038).`,
    ...rows.map((b) => `update lessons set key = ${q(b.key)} where ${target(b)};`),
  ];

  /* --keys-only: stamp the keys on the rows already there and rebuild
   * nothing. How the keys first reach the live database without a rebuild. */
  if (keysOnly) {
    const there = new Set(live.map((row) => key(row.module, row.lesson)));
    const present = [...built.values()].filter((b) => there.has(key(b.module, b.lesson)));
    const missing = built.size - present.length;
    console.error(
      `  keys only: ${present.length} of ${built.size} lessons are live and get a key` +
        (missing ? `; ${missing} are not live yet and get theirs at the next rebuild` : ''),
    );
    if (orphans.length) console.error(`  ${orphans.length} live row(s) match no lesson in the script and keep no key`);
    plan.body = `${stamp(present).join('\n')}\n`;
  }

  if (keysOnly) {
    // Nothing more to work out: the rest of this block is the rebuild's.
  } else if (live.length === 0) {
    console.error(`  new to the database — ${built.size} lessons`);
  } else {
    console.error(
      `  live: ${live.length} lessons · ` +
        `${ticks.length} ticked · ${offRoute.length} off route · ` +
        `rebuilding to ${built.size}`,
    );
  }

  /* 4. Rows that exist only in the database. A rebuild deletes them and no
   *    script can put them back, so they are listed and the SQL that would
   *    re-create them is written out beside the apply file. Warn and carry on
   *    is the chosen behaviour; losing them silently is not. */
  if (orphans.length && !keysOnly) {
    console.error(`\n  ${orphans.length} row(s) exist only in the database and will be deleted:`);
    for (const row of orphans.slice(0, 12)) {
      const marks = [row.done_on && `done ${row.done_on}`, row.on_route === 0 && 'off route', row.detailed && 'has detail']
        .filter(Boolean)
        .join(', ');
      console.error(`    · ${row.module} › ${row.lesson}${marks ? `  (${marks})` : ''}`);
    }
    if (orphans.length > 12) console.error(`    … and ${orphans.length - 12} more`);
  }

  if (renamed.length && !keysOnly) {
    console.error(`\n  ${renamed.length} lesson(s) renamed or moved, carried across by key:`);
    for (const { row, match } of renamed.slice(0, 12)) {
      console.error(`    · ${row.module} › ${row.lesson}  →  ${match.module} › ${match.lesson}`);
    }
    if (renamed.length > 12) console.error(`    … and ${renamed.length - 12} more`);
  }

  if (overwritten.length && !keysOnly) {
    console.error(
      `\n  ${overwritten.length} lesson(s) carry detail that differs from the script's;` +
        ` the repo's wins. Edit ${name}-detail.json to keep a change:`,
    );
    for (const row of overwritten.slice(0, 12)) {
      console.error(`    · ${row.module} › ${row.lesson}`);
    }
    if (overwritten.length > 12) console.error(`    … and ${overwritten.length - 12} more`);
  }
  if (dropped && !keysOnly) {
    console.error(`\n  ${dropped} tick(s) land on a lesson twice and cannot be carried over.`);
  }

  /* 5. Compose: the rebuild, the keys, then everything being put back. Every
   *    statement aims at the REBUILT lesson (match), which is where a renamed
   *    lesson's state has to land. */
  const restore = [...stamp([...built.values()])];

  if (carried(ticks).length) {
    restore.push(`-- ${carried(ticks).length} tick(s), carried across the rebuild.`);
    for (const { row, match } of carried(ticks)) {
      restore.push(`update lessons set done_on = ${q(row.done_on)} where ${target(match)};`);
    }
    /* And the cards those lessons teach. A tick is what unlocks a card, and
     * the rebuild re-pointed every card at a brand new lesson row with
     * unlocked_on still null — so without this, re-applying a curriculum would
     * silently lock cards that had been in the deck for months. */
    restore.push(`-- …and the cards those lessons unlock, which the rebuild re-pointed.`);
    restore.push(
      `update cards set unlocked_on = (select l.done_on from lessons l where l.id = cards.lesson_id)\n` +
        ` where unlocked_on is null and lesson_id in (\n` +
        `   select l.id from lessons l join modules m on m.id = l.module_id\n` +
        `    join curriculums c on c.id = m.curriculum_id\n` +
        `   where c.name = ${q(curriculum)} and l.done_on is not null);`,
    );
  }
  if (carried(offRoute).length) {
    restore.push(`-- ${carried(offRoute).length} lesson(s) taken off the route at the dashboard.`);
    for (const { match } of carried(offRoute)) {
      restore.push(`update lessons set on_route = 0 where ${target(match)};`);
    }
  }
  if (carried(keepDetail).length) {
    const rows = carried(keepDetail);
    restore.push(`-- ${rows.length} lesson(s) whose detail was typed at the dashboard, where the`);
    restore.push(`-- script supplies none. See the detail rule in migrations/0007.`);
    for (const { row, match } of rows) {
      const text = liveDetail.get(key(row.module, row.lesson));
      if (text === undefined) continue;
      restore.push(`update lessons set detail = ${q(text)} where ${target(match)};`);
    }
  }

  const header = [
    `-- ${curriculum}, composed by scripts/curriculums/apply.mjs on ${new Date().toISOString()}.`,
    `-- Rebuilt from scripts/curriculums/${name}.mjs, then ${restore.length ? 'with' : 'with no'}`,
    `-- dashboard state put back. Do not hand-edit; re-run the script instead.`,
    '',
  ].join('\n');

  const file = join(scratch, `${name}.sql`);
  writeFileSync(
    file,
    keysOnly
      ? `-- ${curriculum}: lesson keys only, composed by scripts/curriculums/apply.mjs on ${new Date().toISOString()}.\n${plan.body}`
      : `${header}${plan.sql}\n\n${restore.join('\n')}\n`,
  );

  if (orphans.length && !keysOnly) {
    const recovery = join(scratch, `${name}-deleted.sql`);
    writeFileSync(
      recovery,
      `-- Rows that existed only in the database before this rebuild, as the\n` +
        `-- statements that would put them back. Nothing runs this; it is here so\n` +
        `-- that "warn and continue" does not mean "gone".\n\n` +
        orphans
          .map(
            (row) =>
              `-- ${row.module} › ${row.lesson}\n` +
              `insert into lessons (module_id, name, position, on_route, detail)\n` +
              `  select m.id, ${q(row.lesson)}, (select coalesce(max(position), 0) + 1 from lessons where module_id = m.id),\n` +
              `         ${row.on_route}, null\n` +
              `    from modules m join curriculums c on c.id = m.curriculum_id\n` +
              `   where c.name = ${q(curriculum)} and m.name = ${q(row.module)};` +
              (row.done_on ? `\nupdate lessons set done_on = ${q(row.done_on)} where ${target(row)};` : ''),
          )
          .join('\n\n') +
        '\n',
    );
    console.error(`  recovery for those rows: ${recovery}`);
  }

  console.error(`  SQL: ${file}`);

  if (dryRun) {
    console.error('  --dry-run, so nothing was executed.');
    continue;
  }

  /* 6. Execute. */
  try {
    execFileSync(
      'npx',
      ['wrangler', 'd1', 'execute', DATABASE, ...place, '--yes', '--file', file],
      { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] },
    );
  } catch (error) {
    failed += 1;
    console.error(`\n  FAILED against ${local ? 'the local database' : 'the live database'}.`);
    const said = String(error.stdout || '').trim() || String(error.stderr || error.message).trim();
    console.error(said.split('\n').slice(-12).join('\n'));
    console.error(`\n  The composed SQL is still at ${file} — it can be re-run.`);
    continue;
  }

  /* 7. Read it back. A rebuild that reports success and leaves the wrong
   *    number of rows is the failure worth catching, and it costs one query. */
  const after = d1(
    `select count(distinct m.id) as modules, count(l.id) as lessons,
            sum(case when l.done_on is not null then 1 else 0 end) as ticked,
            sum(case when l.on_route = 0 then 1 else 0 end) as off_route,
            sum(case when l.detail is not null then 1 else 0 end) as detailed,
            sum(case when l.key is not null then 1 else 0 end) as keyed,
            (select count(*) from sources s
              where s.curriculum_id = c.id and s.lesson_id is not null) as lesson_sources,
            (select count(*) from sources s
              where s.curriculum_id = c.id and s.lesson_id is null) as list,
            (select count(*) from cards k where k.curriculum_id = c.id) as cards,
            (select count(*) from cards k
              where k.curriculum_id = c.id and k.lesson_id is null
                and k.unlocked_on is not null) as adrift
       from curriculums c
       join modules m on m.curriculum_id = c.id
       join lessons l on l.module_id = m.id
      where c.name = ${q(curriculum)}`,
  )[0];

  const ok = Number(after.lessons) === built.size;
  console.error(
    `  ${ok ? 'applied' : 'APPLIED, BUT'}: ${after.modules} modules · ${after.lessons} lessons · ` +
      `${after.detailed ?? 0} with detail · ${after.keyed ?? 0} keyed · ${after.ticked ?? 0} ticked · ` +
      `${after.lesson_sources ?? 0} lesson sources · ${after.list ?? 0} on the curriculum's list` +
      (Number(after.cards) > 0 ? ` · ${after.cards} cards` : ''),
  );

  /* A card that belongs to no lesson. Either it was added by hand, which is
   * normal and permanent, or a rename left it behind, which is not. They look
   * identical from here, so this reports rather than judges — the symptom it
   * exists to catch is a deck quietly holding cards that no lesson will ever
   * unlock. A card's review history is intact either way; that is what ON
   * DELETE SET NULL is for. */
  if (Number(after.adrift) > 0) {
    console.error(
      `\n  ${after.adrift} card(s) belong to no lesson — added by hand, or left behind` +
        `\n  by a rename. History intact. Check ${name}-cards.json if that is a surprise.`,
    );
  }
  if (!ok) {
    failed += 1;
    console.error(`  expected ${built.size} lessons and the database has ${after.lessons}.`);
  }
}

console.error(
  `\n${failed ? `${failed} curriculum(s) need looking at.` : dryRun ? 'Composed, nothing executed.' : 'Done.'}`,
);
process.exit(failed ? 1 : 0);
