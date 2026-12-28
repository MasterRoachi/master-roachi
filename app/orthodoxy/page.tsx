import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import CandleField from '@/components/CandleField';
import OrthodoxCross from '@/components/OrthodoxCross';
import PageHeader from '@/components/PageHeader';
import Link from 'next/link';
import PostCard from '@/components/PostCard';
import { getWriting, toSummary } from '@/lib/content';
import { orthodoxWork } from '@/lib/pursuits';
import { ReadingShelf } from '@/components/ReadingNow';
import { getVideos } from '@/lib/videos';
import CyclingQuote from '@/components/CyclingQuote';
import ComingSoon from '@/components/ComingSoon';
import { saintQuotes } from '@/lib/quotes';
import styles from './orthodoxy.module.css';

export const metadata: Metadata = pageMeta({
  path: '/orthodoxy/',
  title: 'Foundations',
  description:
    'Articles and videos on Eastern Orthodoxy — aimed at people willing to ask whether it is true.',
});

/** Gold, the colour this side of the site carries in the nav and on the cross. */
const ACCENT = 'oklch(84% 0.16 92)';
const ACCENT_2 = 'oklch(70% 0.14 80)';

/**
 * The one piece that gets the top of the page rather than a place in the list.
 *
 * Matched on slug rather than a frontmatter flag so there is exactly one, and
 * so nothing silently becomes the anchor by having the wrong field set. Absent
 * is a supported state: the section is simply not there until the piece is
 * written.
 */
const ROAD_IN_SLUG = 'the-road-in';

/**
 * Orthobro, the Orthodox side's own site (his ask of 28 Dec 2026: "a door to
 * Orthobro at the top"). Described from what its front page shows anyone;
 * the parts behind a sign-in are not named here.
 */
const ORTHOBRO = 'https://orthobro.masterroachi.com/';

export default function OrthodoxyPage() {
  const posts = getWriting('theology').map(toSummary);
  const roadIn = posts.find((p) => p.slug === ROAD_IN_SLUG);
  const articles = posts.filter((p) => p.slug !== ROAD_IN_SLUG);

  const videos = getVideos('orthodoxy');
  // The two planned videos stay off the page until they are made (his word,
  // 28 Dec 2026); a planned piece of writing would still show.
  const upcoming = orthodoxWork.filter((w) => w.upcoming && w.kind !== 'video');
  const published = orthodoxWork.filter((w) => !w.upcoming);

  return (
    <div
      className={styles.page}
      style={
        { '--accent-a': ACCENT, '--accent-b': ACCENT_2 } as React.CSSProperties
      }
    >
      {/* Behind everything rather than the hero alone. Stopping it under the
          header left four fifths of the page flat black, which is most of why
          it read as lifeless. */}
      <CandleField />

      <section className={styles.top}>
        <div className={`shell ${styles.topInner}`}>
          <PageHeader
            mark={<OrthodoxCross />}
            eyebrow="Foundations"
            title="Study Well"
            lede={<CyclingQuote quotes={saintQuotes} seed="foundations" />}
          />
        </div>
      </section>

      <div className={`shell ${styles.body}`}>
        <section className={styles.section}>
          <a href={ORTHOBRO} className={styles.feature}>
            <p className="eyebrow">Orthobro</p>
            <h2 className={styles.featureTitle}>An Orthodox brother in Christ</h2>
            <p className={styles.featureBody}>
              The Orthodox side of my work has a site of its own: what the Church teaches, an argument for God taken one step at a time,
              and a library.
            </p>
            <span className={styles.featureCta}>Go to Orthobro →</span>
          </a>
        </section>

        {roadIn ? (
          <section className={styles.section}>
            {/* Not a PostCard. This is the piece a stranger should read first,
                and rendered as the same small row as everything else it was
                the easiest thing on the page to skim past. */}
            <Link href={`/writing/${roadIn.slug}/`} className={styles.feature}>
              <p className="eyebrow">Start here</p>
              <h2 className={styles.featureTitle}>{roadIn.title}</h2>
              <p className={styles.featureBody}>{roadIn.summary}</p>
              <span className={styles.featureCta}>Read it →</span>
            </Link>
          </section>
        ) : (
          /* The lead is a draft, and drafts are filtered out of production —
             so this page lost its opening entirely and said nothing about why.
             A page that is waiting should say it is waiting; the alternative
             is one that looks abandoned. */
          <section className={styles.section}>
            <ComingSoon title="The writing is still being written">
              <p>
                The account of how I got here, why the four doctrines that
                broke first broke in that order, and what it cost. Written and
                not published — it is the piece I least want to get wrong.
              </p>
              <p>
                In the meantime the shelf below is what I am actually reading,
                and it is the honest version of this page.
              </p>
            </ComingSoon>
          </section>
        )}

        {videos.length > 0 && (
          <section className={styles.section}>
            <p className="eyebrow">Watch</p>
            <h2 className="section-title">Videos</h2>
            <ul className={styles.videos}>
              {videos.map((video) => (
                <li key={video.id}>
                  <a href={video.url} target="_blank" rel="noopener noreferrer">
                    <img
                      className={styles.videoThumb}
                      src={video.thumbnail}
                      alt=""
                      width={480}
                      height={360}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className={styles.videoTitle}>{video.title}</span>
                    {video.published && (
                      <span className={styles.videoDate}>
                        {new Date(video.published).toLocaleDateString('en-ZA', {
                          year: 'numeric',
                          month: 'long',
                        })}
                      </span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {published.length > 0 && (
          <section className={styles.section}>
            <p className="eyebrow">Published</p>
            <h2 className="section-title">Out in the world</h2>
            <ul className={styles.list}>
              {published.map((item) => (
                <li key={item.title}>
                  <span className={styles.kind}>{item.kind}</span>
                  {item.url ? (
                    <a
                      className="link"
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {item.title}
                    </a>
                  ) : (
                    <span>{item.title}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* What he is reading now, from his library (components/ReadingNow.tsx). */}
        <ReadingShelf
          sectionClass={styles.section}
          classes={{
            shelf: styles.shelf,
            spine: styles.spine,
            plate: styles.plate,
            title: styles.bookTitle,
            author: styles.bookAuthor,
            status: styles.bookStatus,
          }}
        />

        {articles.length > 0 && (
          <section className={styles.section}>
            <p className="eyebrow">Read</p>
            <h2 className="section-title">Articles</h2>
            <div>
              {articles.map((post) => (
                <PostCard key={post.slug} entry={post} showTrack={false} />
              ))}
            </div>
          </section>
        )}

        {upcoming.length > 0 && (
          <section className={styles.section}>
            {/* A full heading rather than a muted line. Demoting it to a
                small label buried it: on a page with little else published,
                what is coming is the news. */}
            <p className="eyebrow">Soon</p>
            <h2 className="section-title">In the works</h2>
            <ul className={styles.list}>
              {upcoming.map((item) => (
                <li key={item.title} className={styles.upcoming}>
                  <span className={styles.kind}>{item.kind}</span>
                  <span>{item.title}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
