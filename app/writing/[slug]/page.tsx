import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Mdx from '@/components/Mdx';
import { LiveBody, LiveEntryText } from '@/components/LiveEntry';
import { getAnyEntry, getPostSlugs, getProjects, isScheduled } from '@/lib/content';
import { DRAFT_PAGE, formatDate, TRACK_LABEL, TRACK_COLOUR } from '@/lib/format';
import GlyphField from '@/components/GlyphField';
import ReadingProgress from '@/components/ReadingProgress';
import styles from '../../entry.module.css';

export function generateStaticParams() {
  // And the empty page Work previews a draft in, which also keeps this list
  // from ever being empty: static export refuses a route with no pages.
  return [...getPostSlugs(), { slug: DRAFT_PAGE }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug === DRAFT_PAGE) return { title: 'Draft preview', robots: { index: false, follow: false } };
  const entry = getAnyEntry('writing', slug);
  if (!entry) return {};
  const meta = pageMeta({
    path: `/writing/${slug}/`,
    title: entry.frontmatter.title,
    description: entry.frontmatter.summary,
    // The card scripts/og.mjs builds for this post, not the cover itself.
    // Covers are WebP and every aspect ratio going; a card is a PNG at the
    // 1200x630 these are cropped to, with the title drawn on it.
    image: `/og/writing/${slug}.png`,
    imageSize: { width: 1200, height: 630 },
    imageAlt: entry.frontmatter.title,
    type: 'article',
    // A scheduled post is withheld from every listing but still has a page,
    // so without this a crawler that finds the URL can index it early.
    noIndex: entry.frontmatter.draft || isScheduled(entry.frontmatter),
  });
  // The publication date is the one thing pageMeta has no opinion about,
  // since only articles have one.
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      // Restated so the OpenGraph union narrows to the article variant, which
      // is the only one that admits publishedTime.
      type: 'article',
      publishedTime: entry.frontmatter.date,
    },
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === DRAFT_PAGE) return <DraftPage />;
  const entry = getAnyEntry('writing', slug);
  if (!entry) notFound();

  const { frontmatter: fm } = entry;
  const track = fm.track ?? 'code';
  const project = fm.project
    ? getProjects().find((p) => p.slug === fm.project)
    : undefined;

  // The post takes its track's colour, so a piece about Orthodoxy reads in
  // Foundations gold and one about a game in Fun's green — the same identity
  // the section it belongs to has everywhere else on the site. Posts were the
  // only pages on the site with no accent at all.
  return (
    <div
      className={styles.page}
      style={{ '--accent-a': TRACK_COLOUR[track] } as React.CSSProperties}
    >
      <ReadingProgress />
      {/* The same field Thoughts runs, so a post looks like it came from the
          page that lists it rather than from a plain document template. */}
      <GlyphField tint={TRACK_COLOUR[track]} />

      <article className={`shell ${styles.entry} ${styles.body}`}>
        <Link href="/writing/" className={styles.back}>
          ← Writing
        </Link>

      <header className={styles.head}>
        <div className={styles.meta}>
          <span className={styles.track}>{TRACK_LABEL[track]}</span>
          <time dateTime={fm.date}>{formatDate(fm.date)}</time>
          <span>{entry.readingMinutes} min read</span>
          {fm.draft && <span className={styles.draft}>Draft</span>}
          {fm.tags?.map((tag) => (
            <span key={tag} className={styles.tag}>
              {tag}
            </span>
          ))}
        </div>
        {/* Live, so /work/writing can preview a draft in this exact page;
            for a visitor they are the built text. components/LiveEntry.tsx. */}
        <LiveEntryText field="title" as="h1" initial={fm.title} className={styles.title} />
        <LiveEntryText field="summary" initial={fm.summary} className="lede" />
        {project && (
          <p className={styles.attached}>
            Part of{' '}
            <Link href={`/projects/${project.slug}/`} className="link">
              {project.frontmatter.title}
            </Link>
          </p>
        )}
      </header>

      {fm.cover && (
        <figure className={styles.cover}>
          <img
            src={fm.cover}
            alt={fm.coverAlt ?? ''}
            width={1600}
            height={900}
            loading="eager"
            decoding="async"
          />
        </figure>
      )}

        <LiveBody>
          <Mdx source={entry.body} />
        </LiveBody>
      </article>
    </div>
  );
}

/**
 * A post with nothing in it. Work frames it and sends in a draft's title,
 * summary and body (components/LiveEntry.tsx); opened on its own, it says
 * there is nothing here.
 */
function DraftPage() {
  return (
    <div className={styles.page} style={{ '--accent-a': TRACK_COLOUR.code } as React.CSSProperties}>
      <GlyphField tint={TRACK_COLOUR.code} />
      <article className={`shell ${styles.entry} ${styles.body}`}>
        <Link href="/writing/" className={styles.back}>
          ← Writing
        </Link>
        <header className={styles.head}>
          <div className={styles.meta}>
            <span className={styles.draft}>Draft</span>
          </div>
          <LiveEntryText field="title" as="h1" initial="Nothing here yet" className={styles.title} />
          <LiveEntryText field="summary" initial="Drafts are previewed on this page." className="lede" />
        </header>
        <LiveBody>{null}</LiveBody>
      </article>
    </div>
  );
}
