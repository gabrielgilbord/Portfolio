# Gabriel Gil — portfolio

White-label developer for agencies. Next.js (App Router, static export), GSAP + ScrollTrigger + SplitText, Lenis (desktop only), self-hosted Archivo + Newsreader.

- `/` language chooser (remembers the choice), `/en/` and `/es/` homes, `/{lang}/work/{slug}/` for the 11 projects.
- Content lives in `src/lib/content.ts` (projects, terms, timeline, every UI string in both languages).
- Screenshots in `public/work/*-1600.webp` and `*-800.webp`.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static site in out/
```

Deploy on Vercel: import the repo, framework "Next.js", no settings to change.
