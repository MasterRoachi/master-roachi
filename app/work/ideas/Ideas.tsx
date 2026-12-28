'use client';

import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { GROUP_COLOURS } from '@/lib/work-posters';
import Deck from '../frame/Deck';
import ui from '../ui.module.css';
import styles from './ideas.module.css';

// THE IDEAS AS A DECK (his ask of 28 Dec 2026: "the ideas page is boring as
// hell, and also everything under terrath is a game"). One card in front,
// flipped like the games (frame/Deck.tsx), with pills for all, games or apps.
// A Terrath pitch is a game now: it sits with the games, marked Terrath. Each
// can be edited on its card or dropped; a dropped idea is hidden and kept
// (worker/ideas.ts), so the last drop can be brought back. No dates anywhere,
// by his word.
//
// A TERRATH PITCH NOT YET CHECKED WITH BJORN shows its title and one line only:
// the world is Bjorn's, so until he has seen it the page does not show more.
// Opening it to edit shows everything, with the box to tick once checked.

type Kind = 'game' | 'app' | 'terrath';

interface Idea {
  key: string;
  title: string;
  kind: Kind;
  what: string | null;
  by: string | null;
  checked: boolean;
  /** Its picture's key in the private bucket ("<hash>.l.webp"), or null. */
  picture?: string | null;
}

// What the form offers. Terrath is kept as its own kind in the store, so the
// Bjorn rule still knows which pitches are his to see first.
const KINDS: Array<{ kind: Kind; name: string }> = [
  { kind: 'game', name: 'Game' },
  { kind: 'terrath', name: 'Game set in Terrath' },
  { kind: 'app', name: 'App' },
];

type Filter = 'all' | 'games' | 'apps';
const FILTERS: Array<{ id: Filter; name: string }> = [
  { id: 'all', name: 'All' },
  { id: 'games', name: 'Games' },
  { id: 'apps', name: 'Apps' },
];

const inFilter = (idea: Idea, f: Filter) => f === 'all' || (f === 'apps' ? idea.kind === 'app' : idea.kind !== 'app');

/** The card's colour: the group it would belong to. */
const colourOf = (kind: Kind) => ({ '--idea': GROUP_COLOURS[kind === 'terrath' ? 'terrath' : kind === 'app' ? 'tools' : 'games'] }) as CSSProperties;

const tagOf = (kind: Kind) => (kind === 'terrath' ? 'Game · Terrath' : kind === 'app' ? 'App' : 'Game');

/** The first sentence, at most one line's worth. */
function oneLine(text: string): string {
  const first = text.split(/(?<=[.!?])\s/)[0];
  return first.length > 120 ? `${first.slice(0, 117).trimEnd()}…` : first;
}

async function send(body: unknown): Promise<string | null> {
  try {
    const r = await fetch('/work/api/ideas', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (r.ok) return null;
    const d = (await r.json().catch(() => null)) as { error?: string } | null;
    return d?.error ?? `Not saved (${r.status})`;
  } catch {
    return 'Not saved: no connection';
  }
}

export default function Ideas() {
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [adding, setAdding] = useState<Kind | null>(null);
  const [lastDropped, setLastDropped] = useState<Idea | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch('/work/api/ideas', { cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      const d = (await r.json()) as { ideas?: Idea[] };
      setIdeas(d.ideas ?? []);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the first read of the list.
    void load();
    // An idea added from Add's sheet (components/WorkHeader.tsx) shows at once.
    const again = () => void load();
    window.addEventListener('work-ideas-changed', again);
    return () => window.removeEventListener('work-ideas-changed', again);
  }, [load]);

  const act = async (body: Record<string, unknown>) => {
    setError(null);
    const problem = await send(body);
    if (problem) setError(problem);
    await load();
    return !problem;
  };

  const drop = async (idea: Idea) => {
    if (await act({ action: 'drop', key: idea.key })) setLastDropped(idea);
  };

  if (failed && !ideas) return <p className={ui.empty}>The ideas didn’t load. Try again in a moment.</p>;
  if (!ideas) return <p className={ui.empty}>Loading the ideas…</p>;

  const list = ideas.filter((i) => inFilter(i, filter));

  return (
    <div className={styles.page}>
      <div className={styles.bar}>
        <nav className={ui.tabs} aria-label="Which ideas">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={ui.tab}
              aria-pressed={filter === f.id}
             
              onClick={() => {
                setFilter(f.id);
                setEditing(null);
              }}
            >
              {f.name} <span className={styles.count}>{ideas.filter((i) => inFilter(i, f.id)).length}</span>
            </button>
          ))}
        </nav>
        {!adding && (
          <button type="button" className={ui.primary} onClick={() => setAdding(filter === 'apps' ? 'app' : 'game')}>
            Add an idea
          </button>
        )}
      </div>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {lastDropped && (
        <p className={styles.undo}>
          Dropped “{lastDropped.title}”.{' '}
          <button
            type="button"
            className={ui.quiet}
            onClick={async () => {
              if (await act({ action: 'restore', key: lastDropped.key })) setLastDropped(null);
            }}
          >
            Bring it back
          </button>
        </p>
      )}

      {adding && (
        <section className={ui.panel} aria-label="A new idea">
          <IdeaForm
            idea={{ key: '', title: '', kind: adding, what: '', by: 'you', checked: true }}
            onCancel={() => setAdding(null)}
            onSave={async (v) => {
              if (await act({ action: 'add', ...v })) setAdding(null);
            }}
          />
        </section>
      )}

      {list.length === 0 ? (
        <p className={ui.empty}>{filter === 'apps' ? 'No app ideas yet.' : filter === 'games' ? 'No game ideas yet.' : 'No ideas yet.'}</p>
      ) : (
        <div className={styles.deckWrap}>
          <Deck
            key={filter}
            items={list}
            keyOf={(i) => i.key}
            label="idea"
            render={(idea, front) =>
              front && editing === idea.key ? (
                <div className={styles.card} style={colourOf(idea.kind)}>
                  <IdeaForm
                    idea={idea}
                    onCancel={() => setEditing(null)}
                    onSave={async (v) => {
                      if (await act({ action: 'edit', key: idea.key, ...v })) setEditing(null);
                    }}
                  />
                </div>
              ) : (
                <article className={styles.card} style={colourOf(idea.kind)}>
                  {idea.picture && (idea.kind !== 'terrath' || idea.checked) && (
                    <img className={styles.picture} src={`/work/api/game-media?k=${encodeURIComponent(idea.picture)}`} alt="" loading={front ? 'eager' : 'lazy'} decoding="async" />
                  )}
                  <p className={styles.tag}>{tagOf(idea.kind)}</p>
                  <h2 className={styles.title}>{idea.title}</h2>
                  {idea.what && <p className={styles.what}>{idea.kind === 'terrath' && !idea.checked ? oneLine(idea.what) : idea.what}</p>}
                  <p className={styles.meta}>
                    {idea.by && idea.by !== 'you' ? `From ${idea.by}` : ''}
                    {idea.kind === 'terrath' && !idea.checked ? `${idea.by && idea.by !== 'you' ? ' · ' : ''}Not yet checked with Bjorn` : ''}
                  </p>
                  <div className={styles.actions}>
                    <button type="button" className={ui.button} onClick={() => setEditing(idea.key)} tabIndex={front ? undefined : -1}>
                      Edit
                    </button>
                    <button type="button" className={ui.quiet} onClick={() => void drop(idea)} tabIndex={front ? undefined : -1}>
                      Drop
                    </button>
                  </div>
                </article>
              )
            }
          />
        </div>
      )}
    </div>
  );
}

function IdeaForm({
  idea,
  onSave,
  onCancel,
}: {
  idea: Idea;
  onSave: (v: { title: string; kind: Kind; what: string; checked: boolean }) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(idea.title);
  const [kind, setKind] = useState<Kind>(idea.kind);
  const [what, setWhat] = useState(idea.what ?? '');
  const [checked, setChecked] = useState(idea.checked);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    await onSave({ title: title.trim(), kind, what: what.trim(), checked });
    setBusy(false);
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <label className={ui.field}>
        <span>Name</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required autoFocus />
      </label>
      <label className={ui.field}>
        <span>What it is</span>
        <textarea value={what} onChange={(e) => setWhat(e.target.value)} maxLength={1000} rows={3} />
      </label>
      <label className={ui.field}>
        <span>Kind</span>
        <select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
          {KINDS.map((k) => (
            <option key={k.kind} value={k.kind}>
              {k.name}
            </option>
          ))}
        </select>
      </label>
      {kind === 'terrath' && idea.key && (
        <label className={styles.check}>
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} /> Checked with Bjorn
        </label>
      )}
      <div className={styles.actions}>
        <button type="submit" className={ui.primary} disabled={busy || !title.trim()}>
          {busy ? 'Saving…' : 'Save'}
        </button>
        <button type="button" className={ui.quiet} onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}
