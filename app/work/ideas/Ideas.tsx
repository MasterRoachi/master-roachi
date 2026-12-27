'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import ui from '../ui.module.css';
import styles from './ideas.module.css';

// The ideas, by kind: games, apps, then Terrath. Each can be edited in place
// or dropped; a dropped idea is hidden and kept (worker/ideas.ts), so the last
// drop can be brought back. No dates anywhere, by his word.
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
}

const KINDS: Array<{ kind: Kind; name: string }> = [
  { kind: 'game', name: 'Games' },
  { kind: 'app', name: 'Apps' },
  { kind: 'terrath', name: 'Terrath' },
];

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
  // On the phone an idea's buttons show only once it is tapped, so its words
  // keep the full width (his pick of Cockpit, 27 Dec 2026, command#78).
  const [chosen, setChosen] = useState<string | null>(null);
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

  return (
    <div className={styles.page}>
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
      {KINDS.map(({ kind, name }) => {
        const list = ideas.filter((i) => i.kind === kind);
        return (
          <section key={kind} className={ui.panel} aria-label={name}>
            <h2 className={ui.head}>
              <span>{name}</span>
              <span>{list.length}</span>
            </h2>
            {list.length === 0 && adding !== kind && <p className={ui.empty}>None yet.</p>}
            <ul className={styles.list}>
              {list.map((idea) =>
                editing === idea.key ? (
                  <li key={idea.key}>
                    <IdeaForm
                      idea={idea}
                      onCancel={() => setEditing(null)}
                      onSave={async (v) => {
                        if (await act({ action: 'edit', key: idea.key, ...v })) setEditing(null);
                      }}
                    />
                  </li>
                ) : (
                  <li key={idea.key} className={`${styles.idea} ${chosen === idea.key ? styles.ideaOn : ''}`}>
                    <div className={styles.text} onClick={() => setChosen(chosen === idea.key ? null : idea.key)}>
                      <p className={styles.title}>{idea.title}</p>
                      {idea.what && (
                        <p className={styles.what}>
                          {idea.kind === 'terrath' && !idea.checked ? oneLine(idea.what) : idea.what}
                        </p>
                      )}
                      <p className={styles.meta}>
                        {idea.by && idea.by !== 'you' ? `from ${idea.by}` : ''}
                        {idea.kind === 'terrath' && !idea.checked ? `${idea.by && idea.by !== 'you' ? ' · ' : ''}not yet checked with Bjorn` : ''}
                      </p>
                    </div>
                    <div className={styles.actions}>
                      <button type="button" className={ui.quiet} onClick={() => setEditing(idea.key)}>
                        Edit
                      </button>
                      <button type="button" className={ui.quiet} onClick={() => void drop(idea)}>
                        Drop
                      </button>
                    </div>
                  </li>
                ),
              )}
            </ul>
            {adding === kind ? (
              <IdeaForm
                idea={{ key: '', title: '', kind, what: '', by: 'you', checked: true }}
                onCancel={() => setAdding(null)}
                onSave={async (v) => {
                  if (await act({ action: 'add', ...v })) setAdding(null);
                }}
              />
            ) : (
              <div>
                <button type="button" className={ui.button} onClick={() => setAdding(kind)}>
                  {kind === 'terrath' ? 'Add a pitch' : kind === 'app' ? 'Add an app' : 'Add a game'}
                </button>
              </div>
            )}
          </section>
        );
      })}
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
