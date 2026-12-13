# Agent notes

The interactive demo is in `demo/` (Next.js, pnpm). From that directory: `pnpm test`, `pnpm typecheck`, `pnpm dev`.

Names and figures in the demo are fictional. Motion has to respect `prefers-reduced-motion` by snapping to the final state.

Below 768px the sidebars are a drawer and the page must not scroll sideways. The layout from 768px up stays as it is.

`docs/PROJECT.md` is the short list of what the prototype does.

Hosted on Cloudflare Pages at https://erp-navigation-concept.pages.dev, static only. Pages root directory is `demo`, build command is `pnpm build`, output directory is `out`. The old https://erp-navigation-concept.vercel.app deploy stays up for now. No server code allowed.
