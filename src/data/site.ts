export interface NavItem {
  label: string;
  href: string;
}

export interface SocialLink {
  label: string;
  href: string;
  rel?: string;
}

/**
 * Site-wide configuration for abhayps.com.
 * Add new top-level sections under src/pages/<slug>/index.astro and append to `navItems`.
 */
export const site = {
  domain: 'abhayps.com',
  url: 'https://abhayps.com',
  name: 'Abhay Pratap Singh',
  title: 'Abhay Pratap Singh',
  description:
    'Building distributed storage and analytical databases at Google (Napa). Writing on systems, formal verification, hardware tinkering, and small browser games.',

  napaPaperUrl: 'https://www.vldb.org/pvldb/vol14/p2986-sankaranarayanan.pdf',

  navItems: [
    { label: 'Writing', href: '/writing' },
    { label: 'Games', href: '/games' },
  ] satisfies NavItem[],

  links: [
    { label: 'Email', href: 'mailto:abhayps1729@gmail.com' },
    { label: 'GitHub', href: 'https://github.com/abhayptp', rel: 'me noopener noreferrer' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/abhayptp/', rel: 'me noopener noreferrer' },
    { label: 'X', href: 'https://x.com/abhayptp', rel: 'me noopener noreferrer' },
  ] satisfies SocialLink[],
};
