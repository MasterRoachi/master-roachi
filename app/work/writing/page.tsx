import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { COLLECTIONS } from '@/lib/collections';
import { getProjects } from '@/lib/content';
import { DRAFT_PAGE } from '@/lib/format';
import { site } from '@/lib/site';
import CollectionEditor from '../CollectionEditor';
import styles from '../collection.module.css';

// Posts in content/writing, editable from the browser.
//
// Private, behind the same Access application as the rest of the backend:
// its policy covers the path `work` as a prefix. Saving a published post
// commits its file, and the commit is what publishes it. A draft is kept in D1
// and never committed (worker/drafts.ts).

export const metadata: Metadata = pageMeta({
  path: '/work/writing/',
  title: 'Writing',
  description: 'Edit a post and save. Saving commits it, and the commit publishes it.',
  noIndex: true,
});

const collection = COLLECTIONS.find((c) => c.key === 'writing')!;

export default function Page() {
  return (
    // Wider than the site's content width on a computer: a list column, the
    // editor and the live page side by side.
    <div className={`shell work-wide ${styles.wide}`}>
      <CollectionEditor
        collection="writing"
        noun="post"
        template={collection.template?.(new Date().toISOString().slice(0, 10))}
        seo
        prose
        sections
        previewBase="/writing/"
        draftPage={DRAFT_PAGE}
        draftViews
        siteName={site.name}
        art={{ collection: 'writing-art', dir: 'public/writing' }}
        // The real slugs, so pointing a post at a project is a choice from a
        // list rather than a string that silently matches nothing.
        projects={getProjects().map((project) => project.slug)}
      />
    </div>
  );
}
