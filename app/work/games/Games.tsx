'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { useLive } from '../home/live';
import { gameList, type GameEntry } from '../home/sources';
import { loadBriefing } from '../today/Briefing';
import { Answer, ago, loadBoard, loadRig, type Check, type Item } from '../today/parts';
import { plansFor, plansFrom } from '../today/plans';
import { GROUP_COLOURS, POSTERS, repoName } from '@/lib/work-posters';
import { mediaUrl, readPage, str, tone, type Page, type View, type ViewItem, type ViewSection } from './model';
import { Inline, Prose } from './text';
import { Checklist, useChecklists } from './Workshop';
import Deck from '../frame/Deck';
import { DocReader, DocShelves, useHasDocs } from './Docs';
import styles from './games.module.css';

// The Games section's one page (his picks, 16 Dec 2026, g1-g3): with no
// ?g= it lists every game; with ?g=<key> it draws that game, every game on the
// same template. One static page, because a static export cannot have a path
// per game without naming the games in this public repository.
//
// THE TEMPLATE (RESEARCH.md §2, g2): twelve fixed sections in this order,
// then the page's own findings and its extra views (&v=<id>), all drawn by
// the one renderer below. No game gets a page of its own.
//
//   1 the header        name, state and group from the registry; the premise,
//                       the poster and "as of" from the page the rig sent
//   2 where it stands   PLAN.md's section, and the figures
//   3 waiting on you    live: the board's issues, with the answer buttons
//   4 now               live: the open issues, and the check-in's plan
//   5 milestones        the page
//   6 checks            live: the rig's check (gate-ci or state.json)
//   7 done lately       git log, as the rig read it
//   8 rulings           the page
//   9 how it plays      the page
//  10 look and art      the page; small pictures open the large one
//  11 canon asks        the repo's canon handoff, and the world's issues on it
//  12 where things live the page, and the repo's links
//
// STATUS IS NEVER HAND-KEPT (g3): everything that changes by the day comes
// live from D1; the page the rig sends holds only what lasts.

export default function Games() {
  const params = useSearchParams();
  const key = params.get('g');
  const view = params.get('v');
  const list = params.get('c');
  // ?doc= alone is the shelves; ?doc=<slug> is one document.
  const doc = params.get('doc');
  return key ? (
    <Game key={key} gameKey={key} viewId={view} listId={list} docSlug={doc} />
  ) : (
    <GameList />
  );
}

/* --- the list -------------------------------------------------------------- */

function gameStyle(game: GameEntry) {
  return { '--game': GROUP_COLOURS[game.group ?? 'games'] ?? GROUP_COLOURS.games } as CSSProperties;
}

function GameList() {
  // undefined while reading, null when it could not be read.
  const [games, setGames] = useState<GameEntry[] | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void gameList().then((got) => alive && setGames(got));
    return () => {
      alive = false;
    };
  }, []);
  if (games === undefined) return <p className={styles.muted}>Reading the games…</p>;
  if (games === null) return <p className={styles.muted}>The games could not be read. Try again in a moment.</p>;
  if (!games.length) return <p className={styles.muted}>No game has sent its page yet. The rig sends each one after a wrap-up, and nightly.</p>;
  return <GameTiles games={games} />;
}

/**
 * The games as a deck (his ask of 28 Dec 2026: big cards, "like a deck of
 * cards that you can flip through", with the art fitting). One game in front:
 * its whole poster over a soft copy of itself, its name and stage, what waits
 * on him, and a way into its page.
 */
function GameTiles({ games }: { games: GameEntry[] }) {
  const [board] = useLive(loadBoard);
  const waits = useMemo(() => {
    const out: Record<string, number> = {};
    for (const item of board?.groups.flatMap((g) => g.items) ?? []) {
      if (item.status === 'Waiting on you') out[item.repo.toLowerCase()] = (out[item.repo.toLowerCase()] ?? 0) + 1;
    }
    return out;
  }, [board]);
  return (
    <div className={styles.deckWrap}>
      <Deck
        items={games}
        keyOf={(g) => g.key}
        label="game"
        render={(game, front) => {
          const n = game.repo ? (waits[game.repo.toLowerCase()] ?? 0) : 0;
          return (
            <div className={styles.deckCard} style={gameStyle(game)}>
              <Poster game={game} hero={front} />
              {n > 0 && <em className={styles.waits}>{n === 1 ? '1 waits on you' : `${n} wait on you`}</em>}
              <div className={styles.deckText}>
                <h2>{game.name}</h2>
                <p>
                  {game.state && game.state !== 'active' ? `${game.state} · ` : ''}
                  {game.premise ? game.premise.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1') : `Page from ${ago(game.generatedAt)}`}
                </p>
                <Link href={`/work/games/?g=${encodeURIComponent(game.key)}`} className={styles.deckOpen} tabIndex={front ? undefined : -1}>
                  Open
                </Link>
              </div>
            </div>
          );
        }}
      />
    </div>
  );
}

/** Use the page's poster or the same public artwork as Today. */
function Poster({ game, hero = false, plain = false }: { game: GameEntry; hero?: boolean; plain?: boolean }) {
  const [failed, setFailed] = useState(false);
  const src = game.poster ? mediaUrl(game.poster, hero ? 'l' : 's') : POSTERS[repoName(game.repo ?? game.key)]?.src;
  const loading = hero ? 'eager' : 'lazy';
  return (
    <span className={styles.cover} aria-hidden="true">
      {src && !failed ? (
        <>
          <img className={styles.backdrop} src={src} alt="" loading={loading} decoding="async" />
          <img src={src} alt="" loading={loading} decoding="async" onError={() => setFailed(true)} />
        </>
      ) : (
        // On a game's own page the name is the heading right beside it, so its cover keeps only the pattern.
        <span className={styles.coverTitle}>{!hero && !plain && <b className={game.name.length > 32 ? styles.longTitle : undefined}>{game.name}</b>}</span>
      )}
    </span>
  );
}

/* --- one game -------------------------------------------------------------- */

interface GameRead extends GameEntry {
  page: unknown;
}

const FIXED: Array<[string, string]> = [
  ['stands', 'Where it stands'],
  ['waiting', 'Waiting on you'],
  ['now', 'Now'],
  ['milestones', 'Milestones'],
  ['checks', 'Checks'],
  ['done', 'Done lately'],
  ['rulings', 'Rulings'],
  ['plays', 'How it plays'],
  ['art', 'Look and art'],
  ['canon', 'Canon asks'],
  ['where', 'Where things live'],
];

function Game({ gameKey, viewId, listId, docSlug }: { gameKey: string; viewId: string | null; listId: string | null; docSlug: string | null }) {
  const [read, setRead] = useState<GameRead | null | 'none' | 'failed'>(null);
  // Answered here: shown as answered at once, before the board catches up (as Today does).
  const [answered, setAnswered] = useState<number[]>([]);
  const [board, reloadBoard] = useLive(loadBoard);
  const [rig] = useLive(loadRig);
  const [briefing] = useLive(loadBriefing);
  const [big, setBig] = useState<{ img: string; title: string } | null>(null);
  // The Workshop's checklists for this game (command#48); none, and the rail shows no Workshop.
  const lists = useChecklists(gameKey);
  const hasDocs = useHasDocs(gameKey);

  useEffect(() => {
    let alive = true;
    void fetch(`/work/api/games?g=${encodeURIComponent(gameKey)}`, { cache: 'no-store' })
      .then(async (response) => {
        // Only the Worker's own 404 means "no page"; anything else (a drop, a 500, Access's login page) is a failed read.
        if (response.status === 404) return 'none' as const;
        const type = response.headers.get('content-type') ?? '';
        return response.ok && type.includes('application/json') ? ((await response.json()) as GameRead) : ('failed' as const);
      })
      .catch(() => 'failed' as const)
      .then((got) => {
        if (alive) setRead(got);
      });
    return () => {
      alive = false;
    };
  }, [gameKey]);

  useEffect(() => {
    if (!big) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setBig(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [big]);

  const page = useMemo(() => (read && read !== 'none' && read !== 'failed' ? readPage(read.page) : null), [read]);
  const repo = read && read !== 'none' && read !== 'failed' ? (read.repo ?? '').toLowerCase() : '';
  const items = useMemo(() => {
    if (!board || !repo) return [];
    return [...board.waiting, ...board.groups.flatMap((g) => g.items)]
      .filter((item, n, all) => item.repo.toLowerCase() === repo && all.findIndex((o) => o.repo === item.repo && o.number === item.number) === n)
      .map((item): Item => (answered.includes(item.number) && item.status === 'Waiting on you' ? { ...item, status: 'Answered' } : item));
  }, [board, repo, answered]);
  const plans = useMemo(() => {
    const repos: Record<string, string> = {};
    for (const c of rig?.checks ?? []) if (c.repo) repos[c.project] = c.repo;
    return repo ? plansFor(plansFrom(briefing?.briefing?.projects, repos), repo) : [];
  }, [rig, briefing, repo]);
  const open = useCallback((img: string, title: string) => setBig({ img, title }), []);

  if (read === null) return <p className={styles.muted}>Reading the page…</p>;
  if (read === 'failed') return <p className={styles.muted}>The page could not be read. Try again in a moment.</p>;
  if (read === 'none' || !page) {
    return (
      <p className={styles.muted}>
        There is no page for this game yet. <Link href="/work/games/">Every game</Link>
      </p>
    );
  }

  const check = rig?.checks?.find((c) => c.project === read.key) ?? null;
  const docs = docSlug !== null;
  const list = !docs && listId ? (lists.find((l) => l.id === listId) ?? null) : null;
  const view = !docs && !list && viewId ? (page.views.find((v) => v.id === viewId) ?? null) : null;
  const href = (v: string | null) => `/work/games/?g=${encodeURIComponent(read.key)}${v ? `&v=${encodeURIComponent(v)}` : ''}`;
  const listHref = (c: string) => `/work/games/?g=${encodeURIComponent(read.key)}&c=${encodeURIComponent(c)}`;
  const groups = groupViews(page.views);
  const keepers = keepersOf(items);

  return (
    <div className={styles.game} style={gameStyle(read)}>
      {/* Inside one of its views, a list or the documents the phone keeps the
          header to its words, so the page opens on what was chosen. */}
      <header className={styles.hero} data-inner={viewId !== null || listId !== null || docSlug !== null ? '' : undefined}>
        <Poster game={read} hero />
        <div className={styles.heroText}>
          {(read.state || read.group || keepers) && (
            <p className={styles.kicker}>
              {read.state && <span className={read.state === 'active' ? styles.stateActive : styles.statePaused}>{read.state}</span>}
              {read.group && <span className={styles.group}>{read.group}</span>}
              {keepers && <span>kept by {keepers}</span>}
            </p>
          )}
          {/* The name is the title line's (the frame, point 5): not said twice. */}
          {page.premise && (
            <p className={styles.premise}>
              <Inline text={page.premise} />
            </p>
          )}
          <p className={styles.asOf}>
            As of{' '}
            {new Date(read.generatedAt).toLocaleString('en-GB', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
            {page.source?.commit && (
              <>
                {' '}
                · <code>{page.source.commit}</code>
              </>
            )}
            {page.source?.dirty && <span className={styles.dirty}> · built from uncommitted work</span>}
          </p>
        </div>
      </header>

      <nav className={styles.rail} aria-label={`${read.name}: views`}>
        <div className={styles.railGroup}>
          <Link href={href(null)} className={styles.railLink} aria-current={!view && !list && !docs ? 'page' : undefined}>
            The game
          </Link>
          {!view && !list && !docs &&
            FIXED.map(([id, title]) => (
              <a key={id} href={`#${id}`} className={styles.railSub}>
                {title}
              </a>
            ))}
        </div>
        {groups.map(([group, views]) => (
          <div key={group ?? ''} className={styles.railGroup}>
            {group && <p className={styles.railHead}>{group}</p>}
            {views.map((v) => (
              <Link key={v.id} href={href(v.id)} className={styles.railLink} aria-current={view?.id === v.id ? 'page' : undefined}>
                {v.title}
              </Link>
            ))}
          </div>
        ))}
        {(hasDocs || lists.length > 0) && (
          <div className={styles.railGroup}>
            <p className={styles.railHead}>Workshop</p>
            {hasDocs && (
              <Link href={`/work/games/?g=${encodeURIComponent(read.key)}&doc=`} className={styles.railLink} aria-current={docs ? 'page' : undefined}>
                Documents
              </Link>
            )}
            {lists.map((l) => (
              <Link key={l.id} href={listHref(l.id)} className={styles.railLink} aria-current={list?.id === l.id ? 'page' : undefined}>
                {l.title}
              </Link>
            ))}
          </div>
        )}
      </nav>

      <div className={styles.body}>
        {docs ? (
          docSlug ? <DocReader key={docSlug} game={read.key} slug={docSlug} /> : <DocShelves game={read.key} />
        ) : list ? (
          <Checklist key={list.id} id={list.id} />
        ) : view ? (
          <ViewBody view={view} open={open} />
        ) : (
          <Fixed page={page} items={items} plans={plans} check={check} repo={read.repo} open={open} onAnswered={(n) => {
              setAnswered((was) => [...was, n]);
              void reloadBoard();
            }} ready={{ board: board !== null, rig: rig !== null }} />
        )}
      </div>

      {big && (
        <div className={styles.lightbox} role="dialog" aria-label={big.title} onClick={() => setBig(null)}>
          <img src={mediaUrl(big.img, 'l')} alt={big.title} />
          <p>{big.title}</p>
        </div>
      )}
    </div>
  );
}

/** A date as the header writes one: 16 Dec. A date that will not read is shown as sent. */
function day(iso: string): string {
  const at = Date.parse(iso);
  return Number.isNaN(at) ? iso : new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** The views in the rail's groups, in the order the page gave them. */
function groupViews(views: View[]): Array<[string | null, View[]]> {
  const out: Array<[string | null, View[]]> = [];
  for (const v of views) {
    const at = out.find(([g]) => g === v.group);
    if (at) at[1].push(v);
    else out.push([v.group, [v]]);
  }
  return out;
}

/** Who keeps the game, from its issues: the keepers of its work. */
function keepersOf(items: Item[]): string | null {
  const names = [...new Set(items.map((i) => i.keeper).filter((k): k is string => !!k))];
  return names.length ? names.join(' & ') : null;
}

type Plan = ReturnType<typeof plansFor>[number];

function Section({ id, title, count, children }: { id: string; title: string; count?: number; children: ReactNode }) {
  return (
    <section id={id} className={styles.section}>
      <h3 className={styles.sectionHead}>
        {title}
        {count !== undefined && count > 0 && <span className={styles.count}>{count}</span>}
      </h3>
      {children}
    </section>
  );
}

const Empty = ({ children }: { children: ReactNode }) => <p className={styles.muted}>{children}</p>;

function Fixed({
  page,
  items,
  plans,
  check,
  repo,
  open,
  onAnswered,
  ready,
}: {
  page: Page;
  items: Item[];
  plans: Plan[];
  check: Check | null;
  repo: string | null;
  open: (img: string, title: string) => void;
  onAnswered: (number: number) => void;
  /** Whether the board and the rig have been read: until then nothing is said to be empty. */
  ready: { board: boolean; rig: boolean };
}) {
  const waiting = items.filter((i) => i.status === 'Waiting on you' || i.status === 'Answered');
  const others = items.filter((i) => i.status === 'Waiting on others');
  const now = items.filter((i) => i.status === 'Doing' || i.status === 'Up next' || i.status === 'Inbox' || i.status === 'Open');
  const canonItems = items.filter((i) => i.keeper === 'Bjorn' || i.group === 'terrath');
  const figures: Array<[string, string]> = [
    ...page.figures,
    ...Object.entries(check?.figures ?? {}).map(([k, v]): [string, string] => [String(v), k.replace(/_/g, ' ')]),
  ];

  return (
    <>
      <Section id="stands" title="Where it stands">
        {figures.length > 0 && (
          <ul className={styles.figures}>
            {figures.map(([value, label], n) => (
              <li key={n}>
                <b>{value}</b>
                <span>{label}</span>
              </li>
            ))}
          </ul>
        )}
        {page.stands ? <Prose text={page.stands} className={styles.prose} /> : <Empty>PLAN.md has no “Where it stands” yet.</Empty>}
      </Section>

      <Section id="waiting" title="Waiting on you" count={waiting.length}>
        {waiting.length ? (
          <ul className={styles.cards}>
            {waiting.map((item) => (
              <li key={item.number} className={styles.issue}>
                <a href={item.url} target="_blank" rel="noreferrer" className={styles.issueTitle}>
                  {item.title}
                </a>
                {item.recommended && (
                  <p className={styles.recommended}>
                    <b>Recommended</b> <Inline text={item.recommended} />
                  </p>
                )}
                <span className={styles.muted}>
                  #{item.number} · {ago(item.created_at)}
                </span>
                {item.status === 'Answered' ? <p className={styles.muted}>Answered.</p> : <Answer item={item} onAnswered={() => onAnswered(item.number)} />}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>{ready.board ? 'Nothing is waiting on you.' : 'Reading the issues…'}</Empty>
        )}
        {others.length > 0 && (
          <>
            <h4 className={styles.subHead}>Waiting on others</h4>
            <IssueList items={others} />
          </>
        )}
      </Section>

      <Section id="now" title="Now" count={now.length}>
        {plans.map((plan) => (
          <div key={plan.name} className={styles.plan}>
            {plan.state && <b className={styles.planState}>{plan.state}</b>}
            {plan.pct !== null && (
              <span className={styles.bar} title={`${plan.pct}%`}>
                <span style={{ width: `${plan.pct}%` }} />
              </span>
            )}
            {plan.now && <p>{plan.now}</p>}
            {plan.left.length > 0 && (
              <ul>
                {plan.left.map((l, n) => (
                  <li key={n}>{l}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {now.length ? <IssueList items={now} /> : !plans.length && <Empty>{ready.board ? 'Nothing open.' : 'Reading the issues…'}</Empty>}
      </Section>

      <Section id="milestones" title="Milestones" count={page.milestones.length}>
        {page.milestones.length ? <Milestones page={page} /> : <Empty>No milestones yet.</Empty>}
      </Section>

      <Section id="checks" title="Checks">
        {!ready.rig ? (
          <Empty>Reading the rig…</Empty>
        ) : !check || check.state === 'none' ? (
          <Empty>This game has no check yet.</Empty>
        ) : check.state === 'never' ? (
          <Empty>The check has never been run.</Empty>
        ) : (
          <p className={check.state === 'passed' ? styles.pass : styles.fail}>
            {check.state === 'passed' ? '✓ Passed' : '✗ Failed'}
            {check.ranAt && ` ${ago(check.ranAt)}`}
            {check.durationS !== null && ` in ${check.durationS} s`}
            {check.ci ? ', by gate-ci on the pushed code' : ', in the working folder'}
            {!check.current && ', on an older commit'}
          </p>
        )}
      </Section>

      <Section id="done" title="Done lately">
        {page.commits.length ? (
          <ul className={styles.commits}>
            {page.commits.map((c) => (
              <li key={c.sha}>
                <code>{c.sha}</code>
                <span>
                  <Inline text={c.subject} />
                </span>
                {c.date && <time dateTime={c.date}>{day(c.date)}</time>}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No commits came with the page.</Empty>
        )}
      </Section>

      <Section id="rulings" title="Rulings" count={page.rulings.length}>
        {page.rulings.length ? (
          <ul className={styles.rulings}>
            {page.rulings.map((r, n) => (
              <li key={n} className={r.replacedBy ? styles.replaced : undefined}>
                {r.subject && <b>{r.subject}</b>}
                <span className={r.quote ? styles.quote : undefined}>
                  {r.quote ? '“' : ''}
                  <Inline text={r.ruling} />
                  {r.quote ? '”' : ''}
                </span>
                <span className={styles.muted}>
                  {[r.date, r.by].filter(Boolean).join(' · ')}
                  {r.replacedBy && <> · replaced by {r.replacedBy}</>}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No rulings on the page yet.</Empty>
        )}
      </Section>

      <Section id="plays" title="How it plays">
        {page.systems.length ? (
          <ul className={styles.cards}>
            {page.systems.map((s, n) => (
              <li key={n} className={styles.card}>
                {s.img && <Thumb img={s.img} title={s.title} open={open} />}
                <b>{s.title}</b>
                {s.status && <Status word={s.status} />}
                <Prose text={s.text} className={styles.prose} />
                {s.facts.length > 0 && (
                  <ul className={styles.facts}>
                    {s.facts.map((f, k) => (
                      <li key={k}>
                        <Inline text={f} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Not written up yet.</Empty>
        )}
      </Section>

      <Section id="art" title="Look and art" count={page.art.length}>
        {page.art.length ? (
          <ul className={styles.gallery}>
            {page.art.map((a, n) => (
              <li key={a.id ?? n} className={styles.tile}>
                {a.img ? <Thumb img={a.img} title={a.title} open={open} /> : <span className={styles.noImg} aria-hidden="true" />}
                <b>{a.title}</b>
                <span className={styles.tileMeta}>
                  {a.state && <Status word={a.state} />}
                  {a.kind && <span className={styles.muted}>{a.kind}</span>}
                </span>
                {a.note && (
                  <span className={styles.muted}>
                    <Inline text={a.note} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No art on the page yet.</Empty>
        )}
      </Section>

      <Section id="canon" title="Canon asks" count={canonItems.length}>
        {page.canon ? <Prose text={page.canon} className={styles.prose} /> : <Empty>No canon handoff in the repository.</Empty>}
        {canonItems.length > 0 && <IssueList items={canonItems} />}
      </Section>

      <Section id="where" title="Where things live">
        <ul className={styles.where}>
          {page.where.map(([what, path], n) => (
            <li key={n}>
              <span>{what}</span>
              <code>{path}</code>
            </li>
          ))}
          {repo && (
            <li>
              <span>The repository and its issues</span>
              <span>
                <a href={`https://github.com/${repo}`} target="_blank" rel="noreferrer">
                  {repo} ↗
                </a>{' '}
                ·{' '}
                <a href={`https://github.com/${repo}/issues`} target="_blank" rel="noreferrer">
                  issues ↗
                </a>
              </span>
            </li>
          )}
        </ul>
      </Section>

      {page.findings.length > 0 && (
        <Section id="findings" title="Where the sources disagree" count={page.findings.length}>
          <ul className={styles.cards}>
            {page.findings.map((f, n) => (
              <li key={n} className={styles.card}>
                <b>{f.title}</b>
                {f.status && <Status word={f.status} />}
                <Prose text={f.text} className={styles.prose} />
                {(f.where || f.date) && <span className={styles.muted}>{[f.where, f.date].filter(Boolean).join(' · ')}</span>}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

function IssueList({ items }: { items: Item[] }) {
  return (
    <ul className={styles.issues}>
      {items.map((item) => (
        <li key={item.number}>
          <span className={styles.issueStatus}>{item.status}</span>
          <a href={item.url} target="_blank" rel="noreferrer">
            {item.title}
          </a>
          <span className={styles.muted}>#{item.number}</span>
        </li>
      ))}
    </ul>
  );
}

function Milestones({ page }: { page: Page }) {
  return (
    <div className={styles.milestones}>
      {page.milestones.map((m, n) => {
        const done = m.steps.filter((s) => tone(s.status) === 'done').length;
        const live = m.steps.filter((s) => tone(s.status) !== 'off').length;
        const pct = live ? Math.round((done / live) * 100) : 0;
        return (
          <details key={m.id ?? n} className={styles.milestone} open={tone(m.state) === 'doing'}>
            <summary>
              {m.id && <code>{m.id}</code>}
              <b>{m.name}</b>
              {m.state && <Status word={m.state} />}
              {m.steps.length > 0 && (
                <span className={styles.mileCount}>
                  {done} of {live}
                  <span className={styles.bar}>
                    <span style={{ width: `${pct}%` }} />
                  </span>
                </span>
              )}
            </summary>
            {m.goal && (
              <p>
                <Inline text={m.goal} />
              </p>
            )}
            {(m.doneWhen || m.gate || m.estimate) && (
              <dl className={styles.mileFacts}>
                {m.doneWhen && (
                  <>
                    <dt>Done when</dt>
                    <dd>
                      <Inline text={m.doneWhen} />
                    </dd>
                  </>
                )}
                {m.gate && (
                  <>
                    <dt>Gate</dt>
                    <dd>
                      <Inline text={m.gate} />
                    </dd>
                  </>
                )}
                {m.estimate && (
                  <>
                    <dt>Estimate</dt>
                    <dd>{m.estimate}</dd>
                  </>
                )}
              </dl>
            )}
            <ul className={styles.steps}>
              {m.steps.map((s, k) => (
                <li key={s.id ?? k} className={styles[`tone_${tone(s.status)}`]}>
                  <span className={styles.dot} aria-hidden="true" />
                  <code>{s.id ?? ''}</code>
                  <span>
                    <Inline text={s.title} />
                    {s.summary && (
                      <span className={styles.muted}>
                        {' '}
                        — <Inline text={s.summary} />
                      </span>
                    )}
                    {s.doneWhen && (
                      <span className={styles.muted}>
                        {' '}
                        Done when: <Inline text={s.doneWhen} />
                      </span>
                    )}
                    {s.status && <span className={styles.stepStatus}>{s.status}</span>}
                    {s.tags.map((t) => (
                      <span key={t} className={styles.tag}>
                        {t}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );
}

function Status({ word }: { word: string }) {
  return <span className={`${styles.status} ${styles[`tone_${tone(word)}`]}`}>{word}</span>;
}

function Thumb({ img, title, open }: { img: string; title: string; open: (img: string, title: string) => void }) {
  return (
    <button type="button" className={styles.thumb} onClick={() => open(img, title)} aria-label={`${title}, larger`}>
      <img src={mediaUrl(img, 's')} alt="" loading="lazy" decoding="async" />
    </button>
  );
}

/* --- the extra views: one renderer for every game's -------------------------- */

function ViewBody({ view, open }: { view: View; open: (img: string, title: string) => void }) {
  return (
    <>
      <header className={styles.viewHead}>
        {view.kicker && <p className={styles.kicker}>{view.kicker}</p>}
        <h3 className={styles.viewTitle}>{view.title}</h3>
        {view.lead && <Prose text={view.lead} className={styles.prose} />}
        {view.hero && (
          <figure className={styles.viewHero}>
            <Thumb img={view.hero.img} title={view.hero.caption ?? view.title} open={open} />
            {view.hero.caption && <figcaption>{view.hero.caption}</figcaption>}
          </figure>
        )}
      </header>
      {view.sections.map((s, n) => (
        <Section key={s.id ?? n} id={s.id ?? `s${n + 1}`} title={s.title} count={s.layout === 'text' ? undefined : s.items.length}>
          {s.lead && <Prose text={s.lead} className={styles.prose} />}
          <Layout section={s} open={open} />
        </Section>
      ))}
    </>
  );
}

/** A section's items in its layout. A named x- layout this page does not know yet is drawn as cards. */
function Layout({ section, open }: { section: ViewSection; open: (img: string, title: string) => void }) {
  const { layout, items } = section;
  if (layout === 'text') {
    return (
      <div className={styles.prose}>
        {items.map((i, n) => (
          <div key={i.id ?? n}>
            <h4>{i.title}</h4>
            <Prose text={i.body ?? i.summary} />
          </div>
        ))}
      </div>
    );
  }
  if (layout === 'list') {
    return (
      <ul className={styles.rulings}>
        {items.map((i, n) => (
          <li key={i.id ?? n} className={i.replacedBy ? styles.replaced : undefined}>
            <b>{i.title}</b>
            {i.status && <Status word={i.status} />}
            {(i.summary || i.body) && (
              <span>
                <Inline text={i.summary ?? i.body} />
              </span>
            )}
            <ItemFoot item={i} />
          </li>
        ))}
      </ul>
    );
  }
  if (layout === 'table') {
    const columns = section.columns.length ? section.columns : ['title', 'status', 'summary'];
    return (
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c}>{c.replace(/_/g, ' ')}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((i, n) => (
              <tr key={i.id ?? n}>
                {columns.map((c) => {
                  const value =
                    c === 'meta'
                      ? i.meta.map(([label, v]) => `${label}: ${v}`).join(' · ') || null
                      : (str(i.raw[c]) ?? (Array.isArray(i.raw[c]) ? (i.raw[c] as unknown[]).map(str).filter(Boolean).join(', ') : null));
                  return <td key={c}>{c === 'status' && value ? <Status word={value} /> : <Inline text={value} />}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (layout === 'gallery') {
    return (
      <ul className={styles.gallery}>
        {items.map((i, n) => (
          <li key={i.id ?? n} className={styles.tile}>
            {(i.img ?? i.imgs[0]) ? (
              <Thumb img={(i.img ?? i.imgs[0]) as string} title={i.title} open={open} />
            ) : (
              <span className={styles.noImg} aria-hidden="true" />
            )}
            <b>{i.title}</b>
            <span className={styles.tileMeta}>{i.status && <Status word={i.status} />}</span>
            {i.summary && (
              <span className={styles.muted}>
                <Inline text={i.summary} />
              </span>
            )}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className={styles.cards}>
      {items.map((i, n) => (
        <li key={i.id ?? n} className={`${styles.card} ${i.replacedBy ? styles.replaced : ''}`}>
          {i.img && <Thumb img={i.img} title={i.title} open={open} />}
          <b>{i.title}</b>
          {(i.status || i.tags.length > 0) && (
            <span className={styles.tileMeta}>
              {i.status && <Status word={i.status} />}
              {i.tags.map((t) => (
                <span key={t} className={styles.tag}>
                  {t}
                </span>
              ))}
            </span>
          )}
          {i.summary && (
            <p>
              <Inline text={i.summary} />
            </p>
          )}
          {i.body && <Prose text={i.body} className={styles.prose} />}
          {i.quote && <blockquote className={styles.quote}>“{i.quote}”</blockquote>}
          {i.imgs.length > 0 && (
            <span className={styles.imgs}>
              {i.imgs.map((h) => (
                <Thumb key={h} img={h} title={i.title} open={open} />
              ))}
            </span>
          )}
          <ItemFoot item={i} />
        </li>
      ))}
    </ul>
  );
}

function ItemFoot({ item }: { item: ViewItem }) {
  const bits = [...item.meta.map(([label, value]) => `${label}: ${value}`), item.date, item.by].filter(Boolean);
  if (!bits.length && !item.replacedBy && !item.link) return null;
  const link = item.link && /^https?:\/\//.test(item.link) ? item.link : null;
  return (
    <span className={styles.muted}>
      {bits.join(' · ')}
      {item.replacedBy && <> · replaced by {item.replacedBy}</>}
      {link && (
        <>
          {' '}
          ·{' '}
          <a href={link} target="_blank" rel="noreferrer">
            link ↗
          </a>
        </>
      )}
    </span>
  );
}
