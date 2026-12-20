# Stories Book

AI-generated, personalised children's stories. A Next.js (App Router) app.

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # runs `npm run check`, then `next build`
npm run start    # serve the production build
```

`npm run check` runs typecheck, oxlint, biome, boundaries, the token check and tests in parallel.
`npm run fix` auto-fixes lint and formatting.

## Layout

- `src/app/`: Next.js routes (`layout.tsx`, `page.tsx`, global CSS).
- `src/packages/`: deep modules. Read [src/packages/README.md](./src/packages/README.md) first.
- `GLOSSARY.md`, `docs/`: domain vocabulary, specs and ADRs.
