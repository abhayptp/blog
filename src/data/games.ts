export type GameKind = 'builtin' | 'static' | 'external' | 'soon';

export interface GameEntry {
  slug: string;
  title: string;
  description: string;
  href?: string;
  kind: GameKind;
  tags?: string[];
  featured?: boolean;
  /** Optional short badge shown next to the title */
  badge?: string;
}

/**
 * Registry for /games.
 *
 * Two easy ways to add a game to abhayps.com/games/<slug>:
 *  1. Integrated Astro page: create src/pages/games/<slug>.astro (uses the site header & theme).
 *  2. Standalone HTML5/JS game: drop files into public/games/<slug>/index.html
 *     (served directly at /games/<slug>/ with full isolation—great for Canvas, Phaser, Godot, Unity Web, etc.).
 *
 * Then add an entry to the array below.
 */
export const games: GameEntry[] = [
  {
    slug: 'quorum',
    title: 'Quorum',
    description:
      'A calm 5×5 cluster puzzle: clicking any node flips it and its orthogonal neighbors. Bring every node into sync in as few moves as possible.',
    href: '/games/quorum',
    kind: 'builtin',
    tags: ['Puzzle', 'Logic'],
    featured: true,
    badge: 'Starter',
  },
  {
    slug: 'more-coming-soon',
    title: 'Next game',
    description:
      'Room reserved for upcoming experiments. Drop a standalone build in public/games/<name>/ or an Astro page in src/pages/games/<name>.astro.',
    kind: 'soon',
    tags: ['Arcade', 'Web'],
    featured: true,
  },
];
