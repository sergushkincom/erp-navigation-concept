# Project

Demo of six navigation layers on one ERP screen. In Concept the active tab is the only source of truth. Current keeps today's behaviour. Names and figures in the demo are made up.

Hosted on Cloudflare Pages at https://erp-navigation-concept.pages.dev, static only. Pages root directory is `demo`, build command is `pnpm build`, output directory is `out`. The old https://erp-navigation-concept.vercel.app deploy stays up for now. No server code allowed.

## Done

- Current and Concept on one screen. Concept follows the active tab. Current can leave the sidebar behind it.
- Amber mark on the tab and the sidebar when they point at different places. Concept never shows it.
- The inner sidebar eases open and closed with the active tab. Reduced motion snaps it.
- A new tab grows from zero width. A closed tab shrinks, and the neighbours slide into the gap. Reduced motion skips the animation.
- Switching Current and Concept plays the layout change. The sidebar, tab bar and content move together, and a tab eases to its new label. Reduced motion snaps.
- ⌘K or Ctrl+K opens a jump list of the fictional sections and screens. Each row shows its path, matched letters stay marked, and Enter opens that screen in the mode you are in. Reduced motion shows the list at once.
- On a phone the sidebars sit in a drawer, so the mode switch, the tab bar and the dashboard stay on the screen. From 768px up the layout is unchanged.
