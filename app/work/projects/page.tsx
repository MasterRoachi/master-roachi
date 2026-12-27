import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { COLLECTIONS } from '@/lib/collections';
import { site } from '@/lib/site';
import CollectionEditor from '../CollectionEditor';
import styles from '../collection.module.css';

// Project pages in content/projects, editable from the browser.
//
// Private, behind the same Access application as the rest of the backend:
// its policy covers the path `work` as a prefix. Saving commits the file,
// and the commit is what publishes it.

export const metadata: Metadata = pageMeta({
  path: '/work/projects/',
  title: 'Project pages',
  description: 'Edit a project page. Weight orders the grid; the accents colour its card.',
  noIndex: true,
});

const collection = COLLECTIONS.find((c) => c.key === 'projects')!;

export default function Page() {
  return (
    // Wider than the site's content width on a computer: a list column, the
    // editor and the live page side by side.
    <div className={`shell work-wide ${styles.wide}`}>
      <CollectionEditor
        collection="projects"
        noun="project"
        template={collection.template?.(new Date().toISOString().slice(0, 10))}
        seo
        prose
        orderable
        sections
        previewBase="/projects/"
        siteName={site.name}
        art={{ collection: 'project-art', dir: 'public/projects' }}
      />
    </div>
  );
}
