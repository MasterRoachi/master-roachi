import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import PcPage from '../today/PcPage';

// The PC (28 Dec 2026, his yes to retiring Projects and PC): the rig, the
// site's build with Rebuild, and the Dependabot round. Today's one line when
// something is wrong opens it. Read at runtime from the Worker.

export const metadata: Metadata = pageMeta({
  path: '/work/pc/',
  title: 'PC',
  description: 'The rig, the site’s build and the Dependabot round.',
  noIndex: true,
});

export default function Page() {
  return (
    <div className="shell">
      <PcPage />
    </div>
  );
}
