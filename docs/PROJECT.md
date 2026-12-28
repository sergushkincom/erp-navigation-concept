# Project

Demo of six navigation layers on one ERP screen. In Concept the active tab is the only source of truth. Current keeps today's behaviour. Names and figures in the demo are made up.

Hosted at https://erp-nav.sergushkin.dev on Cloudflare Pages, static only. Pages root directory is `demo`, build command is `pnpm build`, output directory is `out`. No server code allowed.

## Done

- Current and Concept on one screen. Concept follows the active tab. Current can leave the sidebar behind it.
- Compare shows both screens side by side. The same click runs on each. On the left the Dashboard tab can stay active while the sidebar remains on Artikelverwaltung with the amber mark. On the right the sidebar highlight moves with the tab. On a phone the two screens stack.
- Amber mark on the tab and the sidebar when they point at different places. Concept never shows it.
- The inner sidebar eases open and closed with the active tab. Reduced motion snaps it.
- A new tab grows from zero width. A closed tab shrinks, and the neighbours slide into the gap. Reduced motion skips the animation.
- Switching Current and Concept plays the layout change. The sidebar, tab bar and content move together, and a tab eases to its new label. Reduced motion snaps.
- ⌘K, Ctrl+K or / opens the jump list. It covers the fictional sections and screens, plus actions such as switching mode or closing the active tab. Arrow keys wrap, Enter runs the row, Esc closes it, and focus returns to the tab or the control that opened it. Each screen row shows its path, matched letters stay marked, and a jump uses the mode you are in. Reduced motion shows the list at once.
- Alt+← and Alt+→ move between open tabs. Alt+1 and Alt+2 switch Current and Concept. On a focused tab, Delete or Backspace closes it when more than one tab is open.
- ? opens a keyboard shortcuts sheet. Esc or ? closes it and focus returns. A ? button in the header opens the same sheet. Each shortcut flashes a short badge in the corner with the keys and the action. Reduced motion shows the sheet and the badge at once.
- On a phone the sidebars sit in a drawer, so the mode switch, the tab bar and the dashboard stay on the screen. From 768px up the layout is unchanged.
- On the dashboard, Letzte 6 Monate and Ganzes Jahr redraw the revenue chart, and Kunden and Artikel swap the top five list.
