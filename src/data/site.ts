export interface NavItem {
  label: string;
  href: string;
}

export interface ExperienceItem {
  company: string;
  role: string;
  team?: string;
  period: string;
  summary: string;
}

export interface SocialLink {
  label: string;
  href: string;
  note?: string;
}

export interface ProjectItem {
  title: string;
  description: string;
  href?: string;
  tag?: string;
}

/**
 * Single source of truth for abhayps.com.
 * Edit this file to update your bio, experience, navigation, projects, or social links.
 * To add a new section like /notes or /projects, add a file under src/pages/<slug>/index.astro
 * and add an entry to `navItems` below.
 */
export const site = {
  domain: 'abhayps.com',
  url: 'https://abhayps.com',
  name: 'Abhay Pratap Singh',
  shortName: 'abhayps',
  status: 'Distributed Systems',
  title: 'Abhay Pratap Singh',
  description:
    'Distributed systems engineer at Google (Napa), previously at Uber. Notes on systems, reliability, and small browser games.',
  tagline: 'Distributed systems engineer at Google (Napa). Previously at Uber.',
  intro:
    'I work on large-scale distributed systems—building things that stay fast, predictable, and boringly reliable when the world gets messy. This is my corner of the web for writing, experiments, and small browser games.',

  navItems: [
    { label: 'Home', href: '/' },
    { label: 'Writing', href: '/writing' },
    { label: 'Games', href: '/games' },
    // Add future sections here, e.g.:
    // { label: 'Projects', href: '/projects' },
    // { label: 'Notes', href: '/notes' },
  ] satisfies NavItem[],

  experience: [
    {
      company: 'Google',
      role: 'Distributed Systems',
      team: 'Napa',
      period: 'Present',
      summary: 'Working on large-scale distributed systems and data infrastructure.',
    },
    {
      company: 'Uber',
      role: 'Engineering',
      period: 'Previously',
      summary: 'Built and operated high-throughput production systems.',
    },
  ] satisfies ExperienceItem[],

  /**
   * Add your featured projects whenever you are ready.
   * Leave empty to hide the section automatically on the homepage.
   */
  projects: [
    // {
    //   title: 'Example Project',
    //   description: 'Short one-line description of what it does.',
    //   href: 'https://github.com/your-handle/project',
    //   tag: 'Systems',
    // },
  ] satisfies ProjectItem[],

  /**
   * Add your social and contact links here when ready.
   * Empty entries are automatically skipped so there are no broken links.
   */
  links: [
    { label: 'GitHub', href: 'https://github.com/abhayptp', note: '@abhayptp' },
    { label: 'X', href: 'https://x.com/abhayptp', note: '@abhayptp' },
    // { label: 'Email', href: 'mailto:you@abhayps.com', note: 'you@abhayps.com' },
    // { label: 'LinkedIn', href: 'https://linkedin.com/in/your-handle' },
  ] satisfies SocialLink[],
};
