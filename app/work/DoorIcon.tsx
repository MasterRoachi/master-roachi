import type { ToolKey, WorkAppKey } from '@/lib/work-tools';

// One mark per door, on the same 24-unit grid and in currentColor as every
// other icon in here (components/LaptopIcon.tsx)
// so the door's black ink carries the icon with it.
//
// Drawn rather than fetched for the reason given on the other two: the icon set
// the site carries is simple-icons, which is brands and nothing else.
//
// A mark per tool, plus one per section for its name in the sidebar.

const TOOLS: Record<ToolKey, React.ReactNode> = {
  // The Morning briefing: a folded page with lines on it.
  briefing: (
    <>
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M15 3v4h4M9 11h7M9 14.5h7M9 18h4" />
    </>
  ),
  // The PC: a monitor on its stand.
  pc: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M9 20h6M12 16v4" />
    </>
  ),
  // A T-shirt: the shop sells shirts.
  shop: <path d="M8.5 3.5L4 6l1.8 4 2-1v11.5h8.4V9l2 1L20 6l-4.5-2.5c-.6 1.3-1.9 2-3.5 2s-2.9-.7-3.5-2z" />,
  // A browser window with a line of copy in it: the public pages.
  projects: (
    <>
      <rect x="2.5" y="4" width="19" height="16" rx="2" />
      <path d="M2.5 8.5h19" />
      <path d="M5.4 6.25h.01M8 6.25h.01" />
      <path d="M6 12.5h8M6 16h5.5" />
    </>
  ),
  // A pen nib writing a line.
  writing: (
    <>
      <path d="M15.5 4.5l4 4L9 19l-5 1 1-5z" />
      <path d="M13.5 6.5l4 4" />
      <path d="M13 20.5h7" />
    </>
  ),
  // Clients' views. Clients: a briefcase, the business kept apart from the rest.
  'clients-accounts': (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
      <path d="M3 12.5h18" />
      <path d="M11 12.5v1.5h2v-1.5" />
    </>
  ),
  // Leads: a funnel.
  'clients-pipeline': (
    <>
      <path d="M3.5 5h17l-6.5 7.5v6l-4 1.5v-7.5z" />
    </>
  ),
  // Money: a coin.
  'clients-money': (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.1 0-2-.4-2.5-1.2M12 6.5V8M12 16v1.5" />
    </>
  ),
  // Kame's views. Now: a focus dial, a ring, its top mark and a hand part-way round.
  'kame-now': (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 2.5v2.5M10 2.5h4" />
      <path d="M12 13l3.5-3.5" />
    </>
  ),
  // Tasks: three ticked lines.
  'kame-tasks': (
    <>
      <path d="M4 6.5l1.5 1.5L8 5.5M4 12.5l1.5 1.5L8 11.5M4 18.5l1.5 1.5L8 17.5" />
      <path d="M11 7h9M11 13h9M11 19h9" />
    </>
  ),
  // Review: bars of the days.
  'kame-review': (
    <>
      <path d="M4 20.5h16" />
      <path d="M6.5 17.5v-5M10.5 17.5v-9M14.5 17.5v-6.5M18.5 17.5V5.5" />
    </>
  ),
  // Rule: a crescent moon, for bedtime.
  'kame-rule': (
    <>
      <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" />
    </>
  ),
  // Teaching: a board on its stand, a line written on it.
  teaching: (
    <>
      <path d="M3 4.5h18M4.5 4.5v10.5h15V4.5" />
      <path d="M8 11.5l2.5-3 2.5 2 3-3" />
      <path d="M12 15v2.5M12 17l-3.5 4M12 17l3.5 4" />
    </>
  ),
  // Ideas: a light bulb.
  ideas: (
    <>
      <path d="M9 17.5h6M10 20.5h4" />
      <path d="M12 3.5a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17.5h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.5z" />
    </>
  ),
  // Library: three books on a shelf.
  library: (
    <>
      <path d="M3.5 20.5h17" />
      <rect x="5" y="5" width="3.5" height="15.5" rx=".5" />
      <rect x="9.5" y="7" width="3.5" height="13.5" rx=".5" />
      <path d="M14.6 8.4l3.3-.9 3.1 12.1-3.3.9z" />
    </>
  ),
  // Family tree: a tree, three branches from one trunk.
  'family-tree': (
    <>
      <circle cx="12" cy="5" r="2" />
      <circle cx="5.5" cy="17" r="2" />
      <circle cx="12" cy="19" r="2" />
      <circle cx="18.5" cy="17" r="2" />
      <path d="M12 7v10M12 11c-3 0-6.5 1.5-6.5 4M12 11c3 0 6.5 1.5 6.5 4" />
    </>
  ),
  // A roof over a heart: home, and the people in it.
  ohana: (
    <>
      <path d="M3.5 11L12 4l8.5 7" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M12 17.5s-3-1.8-3-3.6a1.5 1.5 0 0 1 3-.4 1.5 1.5 0 0 1 3 .4c0 1.8-3 3.6-3 3.6z" />
    </>
  ),
  // Empire: a hill with the sun over it, the land.
  empire: (
    <>
      <circle cx="16.5" cy="7" r="2.5" />
      <path d="M2.5 19.5h19M3.5 19.5l6-9 4.5 6 2-2.5 4.5 5.5" />
    </>
  ),
  // GusProp: a house with a sign at its side.
  gusprop: (
    <>
      <path d="M2.5 11.5L9 6l6.5 5.5M4.5 10v10h9V10" />
      <path d="M19 20V9M16.5 9h5v4h-5" />
    </>
  ),
  // Orthobro: the three-barred cross.
  orthobro: <path d="M12 3v18M9.5 6h5M6.5 9.5h11M9 15l6 2.5" />,
  // Every game: a controller.
  games: (
    <>
      <path d="M7 8.5h10a4.5 4.5 0 0 1 4.3 5.8l-1 3.3a2 2 0 0 1-3.4.8L14.5 16h-5l-2.4 2.4a2 2 0 0 1-3.4-.8l-1-3.3A4.5 4.5 0 0 1 7 8.5z" />
      <path d="M8 11v3M6.5 12.5h3" />
      <circle cx="15.5" cy="11.5" r=".6" />
      <circle cx="17" cy="13.5" r=".6" />
    </>
  ),
};

/** The section marks: keys, a mortarboard, an hourglass, a die. */
const APPS: Record<WorkAppKey, React.ReactNode> = {
  admin: (
    <>
      <circle cx="8" cy="8" r="4" />
      <path d="M11 11l8.5 8.5M16 16.5l1.8-1.8M18.2 18.7l1.6-1.6" />
    </>
  ),
  // Its own mark, not Curriculums' open book (his pick, 16 Dec 2026, work
  // review p15): a mortarboard, so the section and its first tool differ.
  learn: (
    <>
      <path d="M2.5 9.5L12 5l9.5 4.5L12 14z" />
      <path d="M6.5 11.6v4.4c0 1.4 2.5 2.9 5.5 2.9s5.5-1.5 5.5-2.9v-4.4" />
      <path d="M21.5 9.5v5.5" />
    </>
  ),
  tools: (
    <>
      <path d="M6.5 3.5h11M6.5 20.5h11" />
      <path d="M8 3.5c0 4.5 4 5.5 4 8.5s-4 4-4 8.5M16 3.5c0 4.5-4 5.5-4 8.5s4 4 4 8.5" />
    </>
  ),
  // Work's section: the briefcase.
  work: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
      <path d="M3 12.5h18" />
      <path d="M11 12.5v1.5h2v-1.5" />
    </>
  ),
  // Kame's section: the same dial as Now.
  kame: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 2.5v2.5M10 2.5h4" />
      <path d="M12 13l3.5-3.5" />
    </>
  ),
  // Family: a roof over a heart, as Ohana's.
  family: (
    <>
      <path d="M3.5 11L12 4l8.5 7" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M12 17.5s-3-1.8-3-3.6a1.5 1.5 0 0 1 3-.4 1.5 1.5 0 0 1 3 .4c0 1.8-3 3.6-3 3.6z" />
    </>
  ),
  projects: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <circle cx="8.5" cy="8.5" r=".8" />
      <circle cx="12" cy="12" r=".8" />
      <circle cx="15.5" cy="15.5" r=".8" />
    </>
  ),
};

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      // Decorative: the door's own title names it, right underneath.
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export default function DoorIcon({ tool }: { tool: ToolKey }) {
  return <Icon>{TOOLS[tool]}</Icon>;
}

export function AppIcon({ app }: { app: WorkAppKey }) {
  return <Icon>{APPS[app]}</Icon>;
}
