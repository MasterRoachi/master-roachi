import type { ToolKey, WorkAppKey } from '@/lib/work-tools';

// One mark per door, on the same 24-unit grid and in currentColor as every
// other icon in here (components/LaptopIcon.tsx, components/CurriculumIcon.tsx)
// so the door's black ink carries the icon with it.
//
// Drawn rather than fetched for the reason given on the other two: the icon set
// the site carries is simple-icons, which is brands and nothing else.
//
// A mark per tool, plus one per section for its name in the sidebar.

const TOOLS: Record<ToolKey, React.ReactNode> = {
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
  // A briefcase: the business, kept apart from the rest.
  clients: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
      <path d="M3 12.5h18" />
      <path d="M11 12.5v1.5h2v-1.5" />
    </>
  ),
  // A spiral-bound pad with lines on it, and a pencil: the shared notebook.
  notebook: (
    <>
      <rect x="4" y="4.5" width="12" height="16" rx="1.5" />
      <path d="M7 3v3M10 3v3M13 3v3" />
      <path d="M7 10h6M7 13.5h6M7 17h3.5" />
      <path d="M20 8l-2 10.5-1 1.5-.5-1.7L18.5 8z" />
    </>
  ),
  // An open book, the stroke down the middle keeping it from reading as a sheet.
  curriculums: (
    <>
      <path d="M12 6.4v13" />
      <path d="M12 6.4C10.3 5 7.9 4.4 4 4.4v12.8c3.9 0 6.3.6 8 2" />
      <path d="M12 6.4c1.7-1.4 4.1-2 8-2v12.8c-3.9 0-6.3.6-8 2" />
    </>
  ),
  // Two flashcards, one behind the other.
  cards: (
    <>
      <rect x="6.5" y="3.5" width="12" height="15" rx="1.8" />
      <path d="M4.5 7.5v11a2 2 0 0 0 2 2h9" />
      <path d="M9.5 9.5h6M9.5 12.5h4" />
    </>
  ),
  // Books standing on a shelf, one leaning.
  reading: (
    <>
      <path d="M3 20.5h18" />
      <rect x="4.5" y="5" width="3.5" height="15.5" rx=".6" />
      <rect x="9" y="7" width="3.5" height="13.5" rx=".6" />
      <path d="M14.2 8.6l3.3-1 3.4 12.9-3.3.9z" />
    </>
  ),
  // A month with one day ticked.
  habits: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
      <path d="M9 15l2 2 4-4.5" />
    </>
  ),
  // A pencil over a page with a line drawn on it.
  sketchpad: (
    <>
      <path d="M4 20V5.5A1.5 1.5 0 0 1 5.5 4H14" />
      <path d="M7 16c2-3 4-3 5.5-1.5" />
      <path d="M19.5 6.5l-8 8-2.5.5.5-2.5 8-8a1.4 1.4 0 0 1 2 2z" />
    </>
  ),
  // A terminal window with a prompt and a cursor.
  commands: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <path d="M7 10l3 2.5L7 15M12.5 15.5H17" />
    </>
  ),
  // A focus dial: a ring, its top mark, and a hand part-way round.
  kame: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 2.5v2.5M10 2.5h4" />
      <path d="M12 13l3.5-3.5" />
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
  games: (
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
