// The work dashboard's posters (command#26, his ask of 16 Dec 2026: "images,
// game posters"): a work repository's picture, where the public site already
// shows one for it.
//
// ONLY WHAT IS ALREADY PUBLIC. This repository is public, so this map names
// only repositories whose project has a page and a picture on
// masterroachi.com. Every other repository is drawn as a tile in its group's
// colour with its initial, from the name the Worker reads at runtime; its name
// is never written here.

export interface Poster {
  /** As the project's own page titles it. */
  name: string;
  /** Under public/. 16:9 art unless `square`. */
  src: string;
  square?: boolean;
}

export const POSTERS: Record<string, Poster> = {
  'shepherds-we-shall-be': { name: 'Shepherds We Shall Be', src: '/projects/shepherds-we-shall-be.webp' },
  'the-lost-sheep': { name: 'The Lost Sheep', src: '/projects/the-lost-sheep.webp' },
  elrean: { name: 'Elrean', src: '/projects/elrean.webp' },
  'the-world-of-terrath': { name: 'Terrath', src: '/projects/terrath.webp' },
  'cultus-botanicus': { name: 'Cultus Botanicus', src: '/projects/cultus-botanicus.webp' },
  'greg-and-larrys-drawing-things': { name: 'Drawing Things', src: '/projects/tile-drawing-things.webp', square: true },
  'greg-and-larrys-making-noise': { name: 'Making Noise', src: '/projects/tile-making-noise.webp', square: true },
  'prodromos-icons-sa': { name: 'Pródromos', src: '/projects/prodromos.webp' },
  'irm-prayer-ropes': { name: 'IRM Prayer Ropes', src: '/projects/irm-prayer-ropes.webp' },
  'imprint-knysna': { name: 'Imprint Knysna', src: '/projects/imprint-knysna.webp' },
};

/** Each group's colour, as work-issue gives its group: label on GitHub. */
export const GROUP_COLOURS: Record<string, string> = {
  work: '#ad1457',
  family: '#d84315',
  games: '#7b3fe4',
  terrath: '#2e7d32',
  orthodox: '#b8860b',
  site: '#1565c0',
  tools: '#546e7a',
  pc: '#9e9e9e',
};

/** Each group's name on the page (his categories, 26 Dec 2026). The rest are Projects' sub-levels. */
export const GROUP_NAMES: Record<string, string> = {
  work: 'Work',
  family: 'Family',
  games: 'Games',
  terrath: 'Terrath',
  orthodox: 'Orthodox',
  site: 'Site',
  tools: 'Tools',
  pc: 'PC and agents',
};

/** A repository's short name, from owner/name. */
export const repoName = (repo: string) => repo.slice(repo.indexOf('/') + 1);

/** The name a card shows: the project's, or the repository's tidied. */
export function projectName(repo: string): string {
  const name = repoName(repo);
  return POSTERS[name]?.name ?? name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
