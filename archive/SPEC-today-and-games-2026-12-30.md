# Today and Games, as SPEC.md had them until 30 Dec 2026

Word for word, moved here to keep the head short. Where the two disagree,
SPEC.md wins.

- **Today** (`/work/`, where `/` and the installed app open) shows, since
  28 Dec 2026, what Family, Work and Projects each need from him: three
  columns of five, the late first, with Show all, decisions answered in
  place, orders under Projects, and what the CRM and Ohana say is due. One
  line shows when the PC needs a look. The title line's
  Morning briefing button opens **the briefing** (`/work/briefing/`): its
  header, the week, the panels and the loose ends. The rig, Rebuild and the
  Dependabot round are on **PC** (`/work/pc/`), which Today's one line opens
  when something is wrong. Projects and PC (`/work/board/`) went on 28 Dec
  2026 with its rail and drawers; it and the other old addresses forward to
  Today (`worker/apps.ts`).
- **Games** (`/work/games/`, command#40, his picks of 16 Dec 2026, g1-g6) is
  a section of its own: the menus list each game, and a game's poster on
  Today opens its page. One page draws every game on one template, the twelve
  fixed sections then the game's own views (`?g=<key>&v=<id>`), from what the
  rig sends: Omega's game-page tool posts each game's page through the
  ingest as the feed `games` (one game a POST, `feed_games`), and its
  pictures go to the private R2 bucket `work-game-media`, served only by
  `/work/api/game-media` behind Access. What changes by the day (waiting,
  now, checks) is read live, never kept in the page. Nothing about any game
  is in this repository. Since command#48 (17 Dec 2026) Games also holds
  what came from the guide's Workshop: each game's checklists with their
  ticks (`?g=<key>&c=<list>`) and the shared files, in D1 and R2, loaded by
  `npm run workshop -- <folder> --local|--remote` from a folder outside the
  repo (worker/workshop.ts). The design documents come from the rig as the
  feed `game_docs`, one game's whole set a POST (8 MB cap, its own), and are
  read at `?g=<key>&doc=` (worker/game-docs.ts, command#47).
  Each game's cover is the site's own (17 Dec 2026): `npm run game-covers --
  <folder> --local|--remote` puts `<key>/cover.png` in R2 at both sizes and
  names it in `game_covers`, used before a page's own poster.
  Since 28 Dec 2026 Games and Ideas are decks of cards (`app/work/frame/Deck.tsx`);
  each idea has a picture in the private bucket (`ideas.picture`, none for
  an unchecked Terrath pitch). The shared files stay stored but no page
  shows them. A game shows only while the registry (`feed_projects`) still
  lists its key, so a renamed or retired game leaves Work by itself
  (`inRegistry`, worker/games.ts); nothing is deleted.
