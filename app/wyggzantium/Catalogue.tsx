'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { LIBRARY_NAME } from '@/lib/library';
import type { BookRow, MediaRow } from './catalogue';
import styles from './catalogue.module.css';

// The library's index (page.tsx says what it is). Three tabs, Audio, Video
// and Books, by the address's #hash so a tab can be linked to. Each tab has
// its search and its chips; each row its credits (the channel that posted
// it, with links to the channel and the video, as the media rule has it).
//
// PLAY plays the video in place, in the privacy-enhanced YouTube embed, as
// the hall does (components/library/media.ts). One player at a time: starting
// another closes the first. Nothing plays until it is asked to.
// FIND IT ON THE SHELF opens the hall at the item (?find=<id>, the scene's
// find:). A book opens its text on CCEL instead of playing.
//
// LIGHT ON A PHONE, which comes in here and not through the hall: every cover
// loads lazily, and the descriptions (most of the catalogue's weight) are
// fetched only when one is opened or a search is typed.

type Tab = 'audio' | 'video' | 'books';
const TABS: Tab[] = ['audio', 'video', 'books'];

const CHIPS: Record<Tab, Array<[string, string]>> = {
  audio: [
    ['all', 'All'],
    ['own', 'Jay Dyer and his label'],
    ['friends', 'Alex Sorin, Cleave, Jimbob'],
    ['dyerwave', 'Dyerwave'],
    ['podcast', 'The Lord of Spirits'],
    ['fan', 'Fan-made'],
  ],
  video: [
    ['all', 'All'],
    ['lecture', 'Lectures'],
    ['debate', 'Debates'],
  ],
  books: [
    ['all', 'All'],
    ['Ante-Nicene Fathers', 'Ante-Nicene'],
    ['Nicene and Post-Nicene Fathers, Series I', 'Nicene and Post-Nicene I'],
    ['Nicene and Post-Nicene Fathers, Series II', 'Nicene and Post-Nicene II'],
  ],
};

/** The tag beside an audio group: whose it is. */
const CAT: Record<string, string> = {
  own: 'Jay Dyer and his label',
  friends: 'Alex Sorin, Cleave, Jimbob',
  dyerwave: 'Dyerwave',
  podcast: 'Podcast',
  fan: 'Fan-made',
};

const HALL = '/wyggzantium/hall/';
const findHref = (id: string) => `${HALL}?find=${encodeURIComponent(id)}`;

let descriptionsLoad: Promise<Record<string, string>> | null = null;
/** The descriptions, fetched once, on first need. */
function loadDescriptions(): Promise<Record<string, string>> {
  descriptionsLoad ??= fetch('/wyggzantium/descriptions.json')
    .then((r) => (r.ok ? (r.json() as Promise<Record<string, string>>) : {}))
    .catch(() => {
      descriptionsLoad = null;
      return {};
    });
  return descriptionsLoad;
}

export default function Catalogue({ audio, video, books }: { audio: MediaRow[]; video: MediaRow[]; books: BookRow[] }) {
  const [tab, setTab] = useState<Tab>('audio');
  const [chip, setChip] = useState('all');
  const [query, setQuery] = useState('');
  const [playing, setPlaying] = useState<string | null>(null);
  const [descriptions, setDescriptions] = useState<Record<string, string> | null>(null);

  // The tab is the address's #hash, read after mount (the page is built ahead of time).
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1) as Tab;
      setTab(TABS.includes(h) ? h : 'audio');
      setChip('all');
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  const needDescriptions = useCallback(() => {
    if (!descriptions) void loadDescriptions().then(setDescriptions);
  }, [descriptions]);

  const q = query.trim().toLowerCase();
  const media = tab === 'audio' ? audio : video;
  const shownMedia = useMemo(
    () =>
      media.filter(
        (x) =>
          (chip === 'all' || x.kind === chip) &&
          (!q || `${x.title} ${x.channel} ${x.group} ${descriptions?.[x.id] ?? ''}`.toLowerCase().includes(q)),
      ),
    [media, chip, q, descriptions],
  );
  const shownBooks = useMemo(
    () => books.filter((b) => (chip === 'all' || b.set === chip) && (!q || `${b.title} ${b.contents ?? ''} ${b.editors ?? ''}`.toLowerCase().includes(q))),
    [books, chip, q],
  );
  const groups = useMemo(() => {
    const out = new Map<string, MediaRow[]>();
    for (const x of shownMedia) {
      const k = tab === 'audio' ? `${x.kind}|${x.group}` : x.group;
      out.set(k, [...(out.get(k) ?? []), x]);
    }
    return [...out.entries()];
  }, [shownMedia, tab]);
  const bookGroups = useMemo(() => {
    const out = new Map<string, BookRow[]>();
    for (const b of shownBooks) out.set(b.set, [...(out.get(b.set) ?? []), b]);
    return [...out.entries()];
  }, [shownBooks]);

  const lectures = video.filter((x) => x.kind === 'lecture').length;
  const total = tab === 'books' ? books.length : media.length;
  const shown = tab === 'books' ? shownBooks.length : shownMedia.length;

  return (
    <div className={styles.page} data-tab={tab}>
      <div className={styles.wrap}>
        <header className={styles.head}>
          <p className={styles.brand}>{LIBRARY_NAME}</p>
          <h1 className={styles.title}>The index</h1>
          <p className={styles.lede}>
            Everything on the library’s shelves: music and The Lord of Spirits, lectures and debates, and the Church Fathers. Play anything here, or find it on
            its shelf in the hall.
          </p>
          <div className={styles.door}>
            <a href={HALL} className={styles.enter}>
              Enter the library
            </a>
            <p className={styles.doorNote}>The hall is a heavy 3D scene, best on a computer.</p>
          </div>
        </header>

        <nav className={styles.tabs} aria-label="The collection">
          <a href="#audio" aria-current={tab === 'audio' ? 'page' : undefined} data-t="audio">
            <b>Audio</b>
            <small>{audio.length} songs, mixes and episodes</small>
          </a>
          <a href="#video" aria-current={tab === 'video' ? 'page' : undefined} data-t="video">
            <b>Video</b>
            <small>
              {lectures} lectures, {video.length - lectures} debates
            </small>
          </a>
          <a href="#books" aria-current={tab === 'books' ? 'page' : undefined} data-t="books">
            <b>Books</b>
            <small>{books.length} volumes of the Fathers</small>
          </a>
        </nav>

        <About />

        <div className={styles.bar}>
          <label className={styles.hidden} htmlFor="index-search">
            Search titles, channels and descriptions
          </label>
          <input
            id="index-search"
            type="search"
            placeholder={tab === 'books' ? 'Search titles and contents' : 'Search titles, channels, descriptions'}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (tab !== 'books') needDescriptions();
            }}
          />
          <div className={styles.chips} role="group" aria-label="Show">
            {CHIPS[tab].map(([k, label]) => (
              <button key={k} type="button" aria-pressed={chip === k} onClick={() => setChip(k)}>
                {label}
              </button>
            ))}
          </div>
          <span className={styles.count}>
            {shown} of {total}
          </span>
        </div>

        {tab === 'books' ? (
          bookGroups.length ? (
            bookGroups.map(([set, list]) => (
              <section key={set} className={styles.group}>
                <h2>
                  {set} <span>{list.length}</span>
                </h2>
                <ul className={styles.list}>
                  {list.map((b) => (
                    <BookItem key={b.id} book={b} />
                  ))}
                </ul>
              </section>
            ))
          ) : (
            <p className={styles.empty}>Nothing matches.</p>
          )
        ) : groups.length ? (
          groups.map(([k, list]) => {
            const first = list[0];
            return (
              <section key={k} className={styles.group}>
                <h2>
                  {tab === 'audio' ? (
                    <a href={first.channelUrl} target="_blank" rel="noopener noreferrer">
                      {first.group}
                    </a>
                  ) : (
                    first.group
                  )}{' '}
                  <span>{list.length}</span>
                  {tab === 'audio' && <em className={`${styles.tag} ${first.kind === 'fan' ? styles.tagFan : ''}`}>{CAT[first.kind] ?? first.kind}</em>}
                </h2>
                <ul className={styles.list}>
                  {list.map((x) => (
                    <MediaItem
                      key={x.id}
                      item={x}
                      playing={playing === x.id}
                      onPlay={() => setPlaying(playing === x.id ? null : x.id)}
                      description={descriptions?.[x.id]}
                      onOpen={needDescriptions}
                    />
                  ))}
                </ul>
              </section>
            );
          })
        ) : (
          <p className={styles.empty}>Nothing matches.</p>
        )}
      </div>
    </div>
  );
}

function MediaItem({
  item,
  playing,
  onPlay,
  description,
  onOpen,
}: {
  item: MediaRow;
  playing: boolean;
  onPlay: () => void;
  description: string | undefined;
  onOpen: () => void;
}) {
  return (
    <li className={styles.item}>
      <div className={styles.thumb}>
        {playing ? (
          // Started by the reader's own press, so autoplay is theirs; one at a time (Catalogue holds which).
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.id)}?autoplay=1&playsinline=1&rel=0`}
            title={item.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button type="button" className={styles.cover} onClick={onPlay} aria-label={`Play ${item.title}`}>
            {item.cover ? <img src={`/wyggzantium/covers/${item.id}.jpg`} alt="" loading="lazy" decoding="async" /> : <span className={styles.noCover} aria-hidden="true" />}
            <span className={styles.playMark} aria-hidden="true">
              ▶
            </span>
            {item.duration && <span className={styles.duration}>{item.duration}</span>}
          </button>
        )}
      </div>
      <div className={styles.body}>
        <a className={styles.itemTitle} href={item.url} target="_blank" rel="noopener noreferrer">
          {item.title}
        </a>
        <div className={styles.meta}>
          <a href={item.channelUrl} target="_blank" rel="noopener noreferrer">
            {item.channel}
          </a>
          {item.date && <span>{item.date}</span>}
          <a href={item.url} target="_blank" rel="noopener noreferrer">
            youtube.com/watch?v={item.id}
          </a>
        </div>
        {item.also.length > 0 && (
          <div className={styles.meta}>
            Also posted by{' '}
            {item.also.map((o, n) => (
              <span key={o.url}>
                {n > 0 && ', '}
                <a href={o.url} target="_blank" rel="noopener noreferrer">
                  {o.channel}
                </a>
              </span>
            ))}
          </div>
        )}
        <div className={styles.actions}>
          <button type="button" onClick={onPlay} aria-pressed={playing}>
            {playing ? 'Stop' : 'Play'}
          </button>
          <a href={findHref(item.id)}>Find it on the shelf</a>
        </div>
        {item.described && (
          <details className={styles.description} onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && onOpen()}>
            <summary>Description</summary>
            <p>{description ?? 'Reading…'}</p>
          </details>
        )}
      </div>
    </li>
  );
}

function BookItem({ book }: { book: BookRow }) {
  return (
    <li className={`${styles.item} ${styles.book}`}>
      <div className={styles.spine} aria-hidden="true">
        <span>{book.volume}</span>
      </div>
      <div className={styles.body}>
        <span className={styles.itemTitle}>{book.title}</span>
        <div className={styles.meta}>
          {book.editors && <span>{book.editors}</span>}
          {book.pages && <span>{book.pages} pages</span>}
        </div>
        <div className={styles.meta}>
          {book.licence && <span>{book.licence}</span>}
          {book.link && (
            <a href={book.link} target="_blank" rel="noopener noreferrer">
              CCEL
            </a>
          )}
        </div>
        <div className={styles.actions}>
          {book.text && book.link ? (
            <a href={book.link} target="_blank" rel="noopener noreferrer" className={styles.read}>
              Read
            </a>
          ) : (
            <span className={styles.scans}>Page scans only: no text to read.</span>
          )}
          <a href={findHref(book.id)}>Find it on the shelf</a>
        </div>
      </div>
    </li>
  );
}

/**
 * What the collection is and how it was gathered. Agreed with Orthobot, the
 * library's keeper, 16 Dec 2026, from the Media Catalogue's notes.
 */
function About() {
  return (
    <details className={styles.about}>
      <summary>About the collection</summary>
      <p>
        Everything here is shelved in the hall and plays embedded from YouTube, credited to the channel that posted it, with links to the channel and the
        video.
      </p>
      <p>
        <b>Music.</b> The Cringecore tracks and song mixes of Jay Dyer’s found on YouTube, from his two channels and Cringe Core Records (his label with Dr.
        Evo); the Cringecore of Alex Sorin, Cleave and Jimbob, with their own songs and Alex Sorin’s released tracks (the album <i>SORIN EAGLES</i> and the
        single <i>BURNING IN COLD</i>); and amidtheruins1453’s Dyerwave and Orthowave releases, his collaborations with Jay Dyer and the DyerWave Radio
        streams. Fan-made songs, remixes and re-uploads are credited to the channel that made them. Gathered 18 Nov 2026.
      </p>
      <p>
        <b>The Lord of Spirits.</b> Episodes 1 to 151 on Ancient Faith’s channel, with Fr. Andrew Stephen Damick and Fr. Stephen De Young: 150 in all, since
        episode 121 is not on YouTube.
      </p>
      <p>
        <b>Lectures.</b> Jay Dyer’s lectures on <i>Tragedy and Hope</i> and the writings of the elite, all public uploads on his own channel. Most are the free
        first half (“Half”); the full lectures are on his site, JaysAnalysis, for subscribers. Members-only videos, which cannot be embedded, are left out.
        Gathered 18 Nov 2026.
      </p>
      <p>
        <b>Debates.</b> Every debate of Jay Dyer, Jimbob, Alex Sorin and NickFearlessTruth, and one debate of Fr. Deacon Ananias against Matt Slick: each
        debater’s own uploads, and hosts’ uploads that name him. For NickFearlessTruth only his formal debates count (Master Roachi’s ruling). A debate between
        two of them is filed under both, and where the same debate is on another channel, the row says so. Chosen by title, not by watching, so a few edge
        cases remain. Gathered 18 Nov 2026.
      </p>
      <p>
        <b>Books.</b> The 38 volumes of the Ante-Nicene and Nicene and Post-Nicene Fathers, public domain (first published 1885–1900), each opening its text on
        CCEL. The Ante-Nicene Fathers’ tenth volume is page scans only.
      </p>
    </details>
  );
}
