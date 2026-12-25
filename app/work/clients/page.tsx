import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { viewsAt } from '@/lib/work-tools';
import Framed from '../frame/Framed';

// Clients, the CRM, in Work's own frame since 26 Dec 2026 (his word: "it
// should fully fold into the work dashboard otherwise i just have two
// dashboards"). Its menu entries are Clients, Leads and Invoices, under Work.
// Sigma-T4's Worker answers /work/clients/app/ over the Inside
// binding; see ../frame/Framed.tsx. A deep link (#/b/12/, #/money/?invoice=new)
// is passed to the frame whole, so clients.'s old links keep working.

export const metadata: Metadata = pageMeta({
  path: '/work/clients/',
  title: 'Clients',
  description: 'The design business: clients, leads, money and the map.',
  noIndex: true,
});

export default function WorkClientsPage() {
  // Lead finder and Map open from the Leads page, Settings from Clients
  // (Sigma-T4, 26 Dec): when the CRM says it shows one, the menu marks those.
  return (
    <Framed
      base="/work/clients/"
      appKey="clients"
      title="Clients"
      views={viewsAt('/work/clients/')}
      aliases={{ finder: 'pipeline', map: 'pipeline', settings: 'accounts' }}
      fallback="accounts"
    />
  );
}
