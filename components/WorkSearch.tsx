'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { WORK_APPS, toolHref } from '@/lib/work-tools';
import { projectName } from '@/lib/work-posters';
import { gameList, type GameEntry } from '@/app/work/home/sources';
import { loadBoard, type Board } from '@/app/work/today/parts';
import styles from './WorkSearch.module.css';

// WORK'S ONE SEARCH BOX (28 Dec 2026, his ask: "one search box that finds any
// project, client, document or command"). Opened by the Search button in the
// menu, the one on the phone's title line, or the / key or Ctrl+K anywhere.
//
// Everything is read when it opens and filtered here as he types: the pages
// from the menu; the projects and their open issues from the board; the games
// from their list; every game's documents, every command, every idea and every
// project with an address of its own, which opens it, from /work/api/search
// (worker/search.ts). Clients live in the CRM, which is
// Sigma-T4's: until it can be searched from here, one line opens Clients.
//
// Read only: a result opens its page, or for a command shows what it does.

/** Said by a Search button: WorkHeader opens the box. */
export const SEARCH_OPEN = 'work-search-open';

export function openSearch() {
  window.dispatchEvent(new Event(SEARCH_OPEN));
}

interface Index {
  docs: Array<{ game: string; slug: string; title: string; says: string }>;
  commands: Array<{ kind: string; name: string; does: string }>;
  ideas: Array<{ key: string; title: string; kind: string; what: string | null }>;
  apps?: Array<{ key: string; name: string; url: string }>;
}

type Kind = 'Page' | 'App' | 'Project' | 'Issue' | 'Document' | 'Idea' | 'Command' | 'Clients';

interface Hit {
  id: string;
  kind: Kind;
  title: string;
  note?: string;
  /** Where it opens; none for a command, which shows what it does instead. */
  href?: string;
  /** Another origin (GitHub, one of his apps): opened as a plain link. */
  outside?: boolean;
  /** All the words it can be found by, lower case. */
  hay: string;
}

const ORDER: Kind[] = ['Page', 'App', 'Project', 'Clients', 'Issue', 'Document', 'Idea', 'Command'];
const PER_KIND = 6;

async function readIndex(): Promise<Index | null> {
  try {
    const r = await fetch('/work/api/search', { cache: 'no-store' });
    return r.ok ? ((await r.json()) as Index) : null;
  } catch {
    return null;
  }
}

function hitsFrom(board: Board | null, games: GameEntry[] | null, index: Index | null): Hit[] {
  const out: Hit[] = [];
  const low = (...parts: Array<string | null | undefined>) => parts.filter(Boolean).join(' ').toLowerCase();

  // His apps, by address. One the menu also lists is found once, as "Open", with the menu's words.
  const place = (url: string) => url.replace(/\/+$/, '');
  const apps = new Map((index?.apps ?? []).map((a) => [place(a.url), a]));
  for (const app of WORK_APPS) {
    for (const tool of app.tools) {
      if (apps.has(place(tool.href))) continue;
      out.push({ id: `page:${tool.key}`, kind: 'Page', title: tool.name, note: tool.what, href: toolHref(tool), outside: tool.outside, hay: low(tool.name, tool.what, app.name) });
    }
  }

  const outside = WORK_APPS.flatMap((app) => app.tools.filter((t) => t.outside).map((tool) => ({ tool, app })));
  for (const [at, a] of apps) {
    const listed = outside.find((o) => place(o.tool.href) === at);
    out.push({ id: `app:${a.key}`, kind: 'App', title: `Open ${listed?.tool.name ?? a.name}`, note: listed?.tool.what ?? at.replace('https://', ''), href: a.url, outside: true, hay: low('open', a.name, a.key, at, listed?.tool.name, listed?.tool.what, listed?.app.name) });
  }

  const gameOfRepo = new Map<string, GameEntry>();
  for (const g of games ?? []) {
    if (g.repo) gameOfRepo.set(g.repo.toLowerCase(), g);
    out.push({ id: `game:${g.key}`, kind: 'Project', title: g.name, note: g.state && g.state !== 'active' ? `Game · ${g.state}` : 'Game', href: `/work/games/?g=${encodeURIComponent(g.key)}`, hay: low(g.name, g.key, 'game') });
  }

  const items = board?.groups.flatMap((grp) => grp.items) ?? [];
  const repos = new Map<string, number>();
  for (const item of items) repos.set(item.repo, (repos.get(item.repo) ?? 0) + 1);
  for (const [repo, open] of repos) {
    if (gameOfRepo.has(repo.toLowerCase())) continue;
    out.push({ id: `repo:${repo}`, kind: 'Project', title: projectName(repo), note: `${open} open`, href: `https://github.com/${repo}/issues`, outside: true, hay: low(projectName(repo), repo) });
  }
  for (const item of items) {
    out.push({ id: `issue:${item.repo}#${item.number}`, kind: 'Issue', title: item.title, note: `${projectName(item.repo)} · ${item.status}`, href: item.url, outside: true, hay: low(item.title, projectName(item.repo), item.status, `#${item.number}`) });
  }

  const gameName = (key: string) => (games ?? []).find((g) => g.key === key)?.name ?? key;
  for (const d of index?.docs ?? []) {
    out.push({ id: `doc:${d.game}/${d.slug}`, kind: 'Document', title: d.title, note: `${gameName(d.game)} · ${d.says}`, href: `/work/games/?g=${encodeURIComponent(d.game)}&doc=${encodeURIComponent(d.slug)}`, hay: low(d.title, d.says, gameName(d.game)) });
  }
  for (const i of index?.ideas ?? []) {
    const kind = i.kind === 'app' ? 'App idea' : i.kind === 'terrath' ? 'Game idea · Terrath' : 'Game idea';
    out.push({ id: `idea:${i.key}`, kind: 'Idea', title: i.title, note: i.what ? `${kind} · ${i.what}` : kind, href: '/work/ideas/', hay: low(i.title, i.what, kind) });
  }
  for (const c of index?.commands ?? []) {
    out.push({ id: `cmd:${c.kind}:${c.name}`, kind: 'Command', title: c.name, note: c.does, hay: low(c.name, c.does, c.kind) });
  }
  return out;
}

interface ClientHit {
  name: string;
  kind: 'client' | 'lead';
  path: string;
}

/** The CRM's matches for what is typed, or null when the CRM cannot be searched (worker /work/api/client-search). */
async function readClients(q: string): Promise<ClientHit[] | null> {
  try {
    const r = await fetch(`/work/api/client-search?q=${encodeURIComponent(q)}`, { cache: 'no-store' });
    if (!r.ok) return null;
    const d = (await r.json()) as { connected?: boolean; hits?: ClientHit[] };
    return d.connected ? (d.hits ?? []) : null;
  } catch {
    return null;
  }
}

/** Every word typed must be found; a title that starts with the words comes first. */
function search(all: Hit[], query: string, clients: ClientHit[] | null): Hit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const found = all.filter((h) => words.every((w) => h.hay.includes(w)));
  const first = query.trim().toLowerCase();
  const name = (h: Hit) => (h.kind === 'App' ? h.title.slice('Open '.length) : h.title).toLowerCase();
  const score = (h: Hit) => (name(h).startsWith(first) ? 0 : name(h).includes(first) ? 1 : 2);
  const out: Hit[] = [];
  for (const kind of ORDER) {
    if (kind === 'Clients') {
      if (clients?.length) {
        for (const c of clients) {
          out.push({ id: `client:${c.path}`, kind, title: c.name, note: c.kind === 'lead' ? 'Lead' : 'Client', href: `/work/clients/${c.path}`, hay: '' });
        }
        continue;
      }
      // The CRM found nothing, or cannot be searched: one line opens it.
      out.push({ id: 'clients', kind, title: `Look in Clients for “${query.trim()}”`, note: 'Businesses, leads, quotes and invoices', href: '/work/clients/#/accounts/', hay: '' });
      continue;
    }
    out.push(
      ...found
        .filter((h) => h.kind === kind)
        .sort((a, b) => score(a) - score(b))
        .slice(0, PER_KIND),
    );
  }
  return out;
}

export default function WorkSearch({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [board, setBoard] = useState<Board | null>(null);
  const [games, setGames] = useState<GameEntry[] | null>(null);
  const [index, setIndex] = useState<Index | null>(null);
  const [shown, setShown] = useState<Hit | null>(null);
  // The CRM's answer, and the words it answered (two characters at least, asked
  // a moment after typing stops).
  const [clients, setClients] = useState<{ q: string; hits: ClientHit[] | null } | null>(null);
  const q = query.trim();
  useEffect(() => {
    if (q.length < 2) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      void readClients(q).then((hits) => alive && setClients({ q, hits }));
    }, 220);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [q]);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    let alive = true;
    void loadBoard().then((b) => alive && setBoard(b));
    void gameList().then((g) => alive && setGames(g));
    void readIndex().then((i) => alive && setIndex(i));
    return () => {
      alive = false;
    };
  }, []);

  const all = useMemo(() => hitsFrom(board, games, index), [board, games, index]);
  const hits = useMemo(() => search(all, query, clients && clients.q === q ? clients.hits : null), [all, query, clients, q]);
  const at = Math.min(active, Math.max(0, hits.length - 1));

  const open = (hit: Hit) => {
    if (!hit.href) {
      setShown(hit);
      return;
    }
    ref.current?.close();
    if (hit.outside) window.open(hit.href, '_blank', 'noopener');
    else if (hit.href.includes('#')) window.location.assign(hit.href);
    else router.push(hit.href);
  };

  return (
    <dialog
      ref={ref}
      className={styles.box}
      aria-label="Search"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) ref.current?.close();
      }}
    >
      <div className={styles.inner}>
        <input
          className={styles.field}
          type="search"
          value={query}
          placeholder="Search projects, clients, documents, commands…"
          aria-label="Search"
          autoFocus
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setShown(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') setActive(Math.min(at + 1, hits.length - 1));
            else if (e.key === 'ArrowUp') setActive(Math.max(at - 1, 0));
            else if (e.key === 'Enter' && hits[at]) open(hits[at]);
            else return;
            e.preventDefault();
          }}
        />
        {shown && (
          <div className={styles.shown}>
            <b>{shown.title}</b>
            <p>{shown.note}</p>
          </div>
        )}
        {query.trim() && (
          <ul className={styles.hits} role="listbox" aria-label="Results">
            {hits.map((hit, n) => (
              <li key={hit.id} role="option" aria-selected={n === at}>
                <button type="button" className={n === at ? styles.on : undefined} onMouseEnter={() => setActive(n)} onClick={() => open(hit)}>
                  <span className={styles.kind}>{hit.kind}</span>
                  <span className={styles.words}>
                    <b>{hit.title}</b>
                    {hit.note && <small>{hit.note}</small>}
                  </span>
                  {hit.outside && <em aria-label="opens in a new tab">↗</em>}
                </button>
              </li>
            ))}
            {hits.length === 1 && <li className={styles.none}>Nothing else matches.</li>}
          </ul>
        )}
        {!query.trim() && <p className={styles.hint}>Type a name: a project, a client, a document, a command. ↑ ↓ to choose, Enter to open, Esc to close.</p>}
      </div>
    </dialog>
  );
}
