'use client'

import { shortcutToastText } from '@/lib/erp/shortcuts'

type Props = {
  combo: string
  action: string
}

/** One corner badge. A new shortcut replaces the text; it never stacks. */
export function ShortcutToast({ combo, action }: Props) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="shortcut-toast pointer-events-none fixed right-4 bottom-12 z-40 max-w-[min(20rem,calc(100vw-2rem))] rounded-md border border-border bg-popover px-2.5 py-1.5 text-[12px] text-popover-foreground shadow-md"
    >
      {shortcutToastText(combo, action)}
    </div>
  )
}
