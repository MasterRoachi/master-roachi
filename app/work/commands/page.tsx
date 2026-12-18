import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Commands from './Commands';

// Every agent, program and command on the rig, and what each one does
// (command#32, his pick of 17 Dec 2026: "I'm getting lost in all these
// commands").
//
// The list is the rig's agents feed (worker/feeds.ts), sent nightly and read
// at runtime from D1. Nothing about the rig is written here: the repository is
// public.

export const metadata: Metadata = pageMeta({
  path: '/work/commands/',
  title: 'Commands',
  description: 'Every agent and command on the rig, and what each one does.',
  noIndex: true,
});

export default function WorkCommandsPage() {
  return (
    <div className="shell">
      <Commands />
    </div>
  );
}
