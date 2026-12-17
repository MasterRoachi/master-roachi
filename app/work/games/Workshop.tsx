'use client';

// The Workshop on Games (command#48, his ruling of 17 Dec 2026): a game's
// checklists with their ticks, and the files once shared on the guide's
// Workshop. Everything here is read at runtime from /work/api/checklists and
// /work/api/game-files (worker/workshop.ts); nothing about any game is in
// this repository.
//
// A list can hold ten thousand items, so nothing is drawn until it is asked
// for: a section's items are fetched when it is opened, and a group's rows
// are drawn when it is opened.

import { useCallback, useEffect, useState } from 'react';
import styles from './workshop.module.css';

export interface ListEntry {
  id: string;
  title: string;
  total: number;
  done: number;
}

interface SectionEntry {
  id: string;
  title: string;
  note: string | null;
  total: number;
  done: number;
}

interface Group {
  id: string;
  title: string;
  note?: string;
  status?: string;
  items: Array<{ id: string; label: string; brief?: string; file?: string }>;
}

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { cache: 'no-store' });
    const type = response.headers.get('content-type') ?? '';
    return response.ok && type.includes('application/json') ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

/** A game's lists, or [] when it has none or they could not be read (the rail then shows nothing). */
export function useChecklists(game: string): ListEntry[] {
  const [lists, setLists] = useState<ListEntry[]>([]);
  useEffect(() => {
    let alive = true;
    void getJson<{ lists: ListEntry[] }>(`/work/api/checklists?g=${encodeURIComponent(game)}`).then((got) => {
      if (alive) setLists(got?.lists ?? []);
    });
    return () => {
      alive = false;
    };
  }, [game]);
  return lists;
}

const share = (done: number, total: number) => (total ? Math.round((done / total) * 100) : 0);

function Progress({ done, total }: { done: number; total: number }) {
  return (
    <span className={styles.progress}>
      <span className={styles.bar} aria-hidden="true">
        <span style={{ width: `${share(done, total)}%` }} />
      </span>
      <span className={styles.count}>
        {done} of {total}
      </span>
    </span>
  );
}

/** One list: its sections, each opened on demand. */
export function Checklist({ id }: { id: string }) {
  const [list, setList] = useState<{ title: string; total: number; sections: SectionEntry[] } | null | 'failed'>(null);
  useEffect(() => {
    let alive = true;
    void getJson<{ title: string; total: number; sections: SectionEntry[] }>(`/work/api/checklists?id=${encodeURIComponent(id)}`).then((got) => {
      if (alive) setList(got ?? 'failed');
    });
    return () => {
      alive = false;
    };
  }, [id]);

  // A section's count moves with its ticks, so the list's total does too.
  const moved = useCallback((section: string, by: number) => {
    setList((was) =>
      was && was !== 'failed' ? { ...was, sections: was.sections.map((s) => (s.id === section ? { ...s, done: s.done + by } : s)) } : was,
    );
  }, []);

  if (list === null) return <p className={styles.muted}>Reading the list…</p>;
  if (list === 'failed') return <p className={styles.muted}>The list could not be read. Try again in a moment.</p>;
  const done = list.sections.reduce((n, s) => n + s.done, 0);
  return (
    <div className={styles.list}>
      <header className={styles.head}>
        <h3>{list.title}</h3>
        <Progress done={done} total={list.total} />
      </header>
      {list.sections.map((s) => (
        <Section key={s.id} list={id} section={s} moved={moved} />
      ))}
    </div>
  );
}

function Section({ list, section, moved }: { list: string; section: SectionEntry; moved: (section: string, by: number) => void }) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState<{ groups: Group[]; ticked: Set<string> } | null | 'failed'>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || body) return;
    let alive = true;
    void getJson<{ groups: Group[]; ticked: string[] }>(`/work/api/checklists?id=${encodeURIComponent(list)}&s=${encodeURIComponent(section.id)}`).then((got) => {
      if (alive) setBody(got ? { groups: got.groups, ticked: new Set(got.ticked) } : 'failed');
    });
    return () => {
      alive = false;
    };
  }, [open, body, list, section.id]);

  const tick = useCallback(
    async (key: string, checked: boolean) => {
      const flip = (to: boolean) =>
        setBody((was) => {
          if (!was || was === 'failed') return was;
          const ticked = new Set(was.ticked);
          if (to) ticked.add(key);
          else ticked.delete(key);
          return { ...was, ticked };
        });
      flip(checked);
      moved(section.id, checked ? 1 : -1);
      setError(null);
      let ok = false;
      try {
        const response = await fetch('/work/api/checklists', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id: list, item: key, checked }),
        });
        ok = response.ok;
      } catch {
        ok = false;
      }
      if (!ok) {
        flip(!checked);
        moved(section.id, checked ? -1 : 1);
        setError('That tick did not save. Try again in a moment.');
      }
    },
    [list, section.id, moved],
  );

  return (
    <details className={styles.section} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary>
        <span className={styles.sectionTitle}>{section.title}</span>
        <Progress done={section.done} total={section.total} />
      </summary>
      {section.note && <p className={styles.note}>{section.note}</p>}
      {error && <p className={styles.error}>{error}</p>}
      {open && body === null && <p className={styles.muted}>Reading…</p>}
      {body === 'failed' && <p className={styles.muted}>This section could not be read. Close it and open it again.</p>}
      {body && body !== 'failed' && body.groups.map((g) => <GroupRows key={g.id} section={section.id} group={g} ticked={body.ticked} tick={tick} />)}
    </details>
  );
}

function GroupRows({ section, group, ticked, tick }: { section: string; group: Group; ticked: Set<string>; tick: (key: string, checked: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const key = (item: string) => `${section}.${group.id}.${item}`;
  const done = group.items.filter((i) => ticked.has(key(i.id))).length;
  return (
    <details className={styles.group} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary>
        <span className={styles.groupTitle}>
          {group.title}
          {group.status && <span className={styles.status}>{group.status}</span>}
        </span>
        <Progress done={done} total={group.items.length} />
      </summary>
      {open && (
        <>
          {group.note && <p className={styles.note}>{group.note}</p>}
          <ul className={styles.items}>
            {group.items.map((item) => {
              const k = key(item.id);
              return (
                <li key={item.id}>
                  <label>
                    <input type="checkbox" checked={ticked.has(k)} onChange={(e) => tick(k, e.target.checked)} />
                    <span>
                      {item.label}
                      {item.file && <code className={styles.file}>{item.file}</code>}
                      {item.brief && <span className={styles.brief}>{item.brief}</span>}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </details>
  );
}

/* --- the shared files ------------------------------------------------------ */

interface SharedFile {
  id: string;
  name: string;
  size: number;
  mime: string;
  note: string | null;
  sharedAt: string;
  sharedBy: string | null;
}

const bytes = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} kB`);

/** The files once shared on the Workshop. Nothing is drawn when there are none. */
export function SharedFiles() {
  const [files, setFiles] = useState<SharedFile[] | null>(null);
  useEffect(() => {
    let alive = true;
    void getJson<{ files: SharedFile[] }>('/work/api/game-files').then((got) => {
      if (alive) setFiles(got?.files ?? []);
    });
    return () => {
      alive = false;
    };
  }, []);
  if (!files?.length) return null;
  return (
    <section className={styles.files}>
      <h3>Shared files</h3>
      <ul>
        {files.map((f) => {
          const href = `/work/api/game-files?f=${encodeURIComponent(f.id)}`;
          return (
            <li key={f.id}>
              {f.mime.startsWith('image/') && (
                <a href={href} className={styles.fileThumb}>
                  <img src={href} alt="" loading="lazy" decoding="async" />
                </a>
              )}
              <span>
                <a href={href}>{f.name}</a>
                <span className={styles.muted}>
                  {bytes(f.size)} · {new Date(f.sharedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  {f.sharedBy && ` · ${f.sharedBy}`}
                </span>
                {f.note && <span className={styles.brief}>{f.note}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
