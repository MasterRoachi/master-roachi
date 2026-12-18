'use client';

import { useEffect, useState } from 'react';
import ui from '../ui.module.css';
import { ago } from '../today/parts';
import styles from './commands.module.css';

// THE COMMANDS PAGE (command#32). Four tabs: what he types himself first, then
// the agents, the rig's tools and the programs. Typing in the search looks
// through all of them at once, by name, what it does and its examples. Each
// example has a Copy button, so a command can go straight into a terminal.

interface Example {
  cmd: string;
  does: string | null;
}

interface Command {
  kind: 'agent' | 'cli' | 'tool';
  name: string;
  does: string;
  use: string | null;
  who: 'you' | 'agents' | 'timer' | null;
  examples: Example[];
  launcher: string | null;
  resolvesTo: string | null;
  version: string | null;
  runsOn: string | null;
  project: string | null;
  twin: string | null;
}

interface Payload {
  generatedAt: string | null;
  stale: boolean;
  commands: Command[];
}

type Tab = 'yours' | 'agent' | 'tool' | 'cli';

const TABS: Array<{ key: Tab; name: string; empty: string }> = [
  { key: 'yours', name: 'You type these', empty: 'Nothing is marked as yours to type yet.' },
  { key: 'agent', name: 'Agents', empty: 'No agents in the list.' },
  { key: 'tool', name: 'Rig tools', empty: 'No tools in the list.' },
  { key: 'cli', name: 'Programs', empty: 'No programs in the list.' },
];

const WHO: Record<NonNullable<Command['who']>, string> = {
  you: 'you run it',
  agents: 'agents run it',
  timer: 'runs on a timer',
};

const KIND: Record<Command['kind'], string> = { agent: 'agent', cli: 'program', tool: 'tool' };

function inTab(c: Command, tab: Tab): boolean {
  return tab === 'yours' ? c.who === 'you' : c.kind === tab;
}

function matches(c: Command, words: string[]): boolean {
  const text = [c.name, c.does, c.use, c.project, ...c.examples.flatMap((e) => [e.cmd, e.does])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return words.every((w) => text.includes(w));
}

export default function Commands() {
  const [data, setData] = useState<Payload | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>('yours');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let live = true;
    fetch('/work/api/commands', { headers: { accept: 'application/json' } })
      .then((r) => (r.ok ? (r.json() as Promise<Payload>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => live && setData(d))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const all = data?.commands ?? [];
  const shown = words.length ? all.filter((c) => matches(c, words)) : all.filter((c) => inTab(c, tab));

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div>
          <p className={ui.headAccent}>Tools</p>
          <h1 className={ui.title}>Commands</h1>
          <p className={ui.muted}>
            Every agent and command on the rig, and what each one does.
            {data?.generatedAt && (
              <>
                {' '}
                <span className={data.stale ? styles.stale : undefined}>Updated {ago(data.generatedAt)}.</span>
              </>
            )}
          </p>
        </div>
        <input
          className={`${ui.field} ${styles.search}`}
          type="search"
          placeholder="Search everything"
          aria-label="Search the commands"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </header>

      {!words.length && (
        <div className={ui.tabs} role="tablist">
          {TABS.map((t) => (
            <button key={t.key} type="button" role="tab" className={ui.tab} aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
              {t.name} <span className={styles.count}>{all.filter((c) => inTab(c, t.key)).length || ''}</span>
            </button>
          ))}
        </div>
      )}

      {failed ? (
        <p className={ui.empty}>The list could not be read.</p>
      ) : !data ? (
        <p className={ui.empty}>Loading…</p>
      ) : !data.commands.length ? (
        <p className={ui.empty}>The rig has not sent the list yet. It comes each night.</p>
      ) : !shown.length ? (
        <p className={ui.empty}>{words.length ? 'Nothing matches that.' : TABS.find((t) => t.key === tab)?.empty}</p>
      ) : (
        <ul className={styles.list}>
          {shown.map((c) => (
            <CommandCard key={`${c.kind}:${c.name}`} c={c} />
          ))}
        </ul>
      )}
    </div>
  );
}

function CommandCard({ c }: { c: Command }) {
  const details: Array<[string, string]> = [];
  if (c.project) details.push(['Works in', c.project]);
  if (c.twin) details.push(['Twin', c.twin]);
  if (c.runsOn) details.push(['Runs on', c.runsOn]);
  if (c.launcher) details.push(['Launcher', c.launcher]);
  if (c.resolvesTo && c.resolvesTo !== c.launcher) details.push(['Runs', c.resolvesTo]);
  return (
    <li className={`${ui.panel} ${styles.card}`}>
      <div className={styles.name}>
        <code>{c.name}</code>
        <span className={ui.chip}>{KIND[c.kind]}</span>
        {c.who && <span className={c.who === 'you' ? ui.chipAccent : ui.chip}>{WHO[c.who]}</span>}
        {c.version && <span className={styles.version}>{c.version}</span>}
      </div>
      <p className={styles.does}>{c.does}</p>
      {c.use && <p className={`${ui.muted} ${styles.use}`}>{c.use}</p>}
      {c.examples.length > 0 && (
        <ul className={styles.examples}>
          {c.examples.map((e) => (
            <li key={e.cmd}>
              <div className={styles.cmdLine}>
                <code>{e.cmd}</code>
                <CopyButton text={e.cmd} />
              </div>
              {e.does && <span className={ui.muted}>{e.does}</span>}
            </li>
          ))}
        </ul>
      )}
      {details.length > 0 && (
        <details className={styles.more}>
          <summary>Where it lives</summary>
          <dl>
            {details.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>
                  <code>{v}</code>
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </li>
  );
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={ui.quiet}
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
    >
      {done ? 'Copied' : 'Copy'}
    </button>
  );
}
