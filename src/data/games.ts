export type GameKind = 'builtin' | 'static' | 'external';

export interface GameEntry {
  slug: string;
  title: string;
  description: string;
  href: string;
  kind: GameKind;
  tags: string[];
  featured?: boolean;
}

/**
 * Games listed on /games (and featured on /).
 * Supports built-in Astro pages (src/pages/games/<slug>.astro) and
 * standalone HTML5/WebGL builds (public/games/<slug>/index.html).
 */
export const games: GameEntry[] = [
  {
    slug: 'quorum',
    title: 'Quorum',
    description:
      'A 5×5 node puzzle. Selecting any node toggles it and its four orthogonal neighbors—bring the whole cluster into sync in as few moves as possible.',
    href: '/games/quorum',
    kind: 'builtin',
    tags: ['Puzzle', 'Logic'],
    featured: true,
  },
  {
    slug: 'perihelion',
    title: 'Perihelion',
    description:
      'A gravity slingshot. Pull back, launch a comet, and bend its path around planets, moons and black holes to light a star. 24 levels, made for phones.',
    href: '/games/perihelion',
    kind: 'static',
    tags: ['Physics', 'WebGL'],
    featured: true,
  },
];
