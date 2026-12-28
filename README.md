# abhayps.com

Personal homepage, writing blog, and browser games hub for **Abhay Pratap Singh**, built with [Astro](https://astro.build/).

## Quick start

Requires Node.js (`>=20` or `>=22` recommended for Astro).

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs static files to ./dist
npm run preview  # preview the production build locally
```

## Project structure

```text
├── astro.config.mjs       # Site URL (https://abhayps.com) & static build settings
├── public/
│   ├── _headers           # Security & caching headers (Cloudflare Pages)
│   ├── favicon.svg        # Adaptive light/dark monogram favicon
│   └── games/             # Drop standalone HTML5/WebGL game builds here
└── src/
    ├── content.config.ts  # Zod schema for Markdown blog posts
    ├── content/writing/   # Blog posts (.md / .mdx)
    ├── data/
    │   ├── site.ts        # Bio, experience, nav items, projects & social links
    │   └── games.ts       # Registry for /games cards
    ├── layouts/
    │   └── BaseLayout.astro
    ├── components/        # ThemeToggle, PostList, GameCard
    ├── styles/
    │   └── global.css     # Light/dark design tokens & typography
    └── pages/
        ├── index.astro          # /
        ├── 404.astro            # /404
        ├── writing/
        │   ├── index.astro      # /writing
        │   └── [id].astro       # /writing/<slug>
        └── games/
            ├── index.astro      # /games
            └── quorum.astro     # /games/quorum (playable starter puzzle)
```

## Common edits

### Update bio, experience, projects, or social links
Edit [`src/data/site.ts`](src/data/site.ts). Uncomment entries in `projects` or `links`—empty lists are handled cleanly so nothing appears broken.

### Publish a blog post
Create a new Markdown file in `src/content/writing/my-post.md`:

```markdown
---
title: "My post title"
description: "Short summary shown on /writing and in link previews."
pubDate: 2026-12-28
tags: ["Distributed Systems"]
draft: false
---

Write your post in Markdown here.
```

Set `draft: true` to keep a post hidden until it's ready.

### Add a game under `/games`
You have two options:

1. **Integrated Astro page** — create `src/pages/games/<slug>.astro` wrapped in `<BaseLayout>` so it shares your header, footer, and light/dark theme (see `src/pages/games/quorum.astro`).
2. **Standalone static build** — drop `index.html` and assets into `public/games/<slug>/` (works for plain Canvas, Phaser, Godot, or Unity Web builds). It serves verbatim at `https://abhayps.com/games/<slug>/`.

Then add an entry to [`src/data/games.ts`](src/data/games.ts) so it appears on `/games` (and set `featured: true` to show it on the homepage).

### Add a new section like `/notes` or `/projects`
1. Create `src/pages/notes/index.astro` using `<BaseLayout>`.
2. Add `{ label: 'Notes', href: '/notes' }` to `navItems` in `src/data/site.ts`.

## Deploy to abhayps.com

### Option A: GitHub Pages (configured via GitHub Actions)
This repo includes `.github/workflows/deploy.yml` and `public/CNAME` (`abhayps.com`).

1. In GitHub **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
2. Every push to `master` automatically builds Astro and deploys `./dist` to `abhayps.com`.
3. Pull requests run `.github/workflows/check.yml` to verify `npm run build` before merging.

### Option B: Cloudflare Pages (alternative, free global CDN)
1. Go to **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Select your repo and configure:
   - **Framework preset**: `Astro`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. Deploy, then open **Custom domains → Set up a custom domain** and add `abhayps.com` (and optionally `www.abhayps.com`).

### Option C: Vercel (alternative, free zero-config)
1. Go to **Vercel → Add New → Project** and import your repo.
2. Vercel auto-detects Astro (`npm run build` → `dist`). Click **Deploy**.
3. Open **Settings → Domains** and add `abhayps.com`, then follow the DNS record instructions at your registrar.
