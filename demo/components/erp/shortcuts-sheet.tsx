'use client'

import { X } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { shortcutGroups } from '@/lib/erp/shortcuts'
import { cn } from '@/lib/utils'

type Props = {
  apple: boolean
  onClose: () => void
}

const focusRing =
  'outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function ShortcutsSheet({ apple, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const groups = shortcutGroups(apple)

  useLayoutEffect(() => {
    closeRef.current?.focus()
    const root = document.getElementById('shortcuts-sheet-root')
    if (!root) return
    const hidden: Element[] = []
    for (const child of document.body.children) {
      if (child === root || child.contains(root)) continue
      if (child.hasAttribute('inert')) continue
      child.setAttribute('inert', '')
      hidden.push(child)
    }
    return () => {
      for (const el of hidden) el.removeAttribute('inert')
    }
  }, [])

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key !== 'Tab') return
    event.preventDefault()
    closeRef.current?.focus()
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      id="shortcuts-sheet-root"
      className="shortcuts-sheet-backdrop fixed inset-0 z-50 flex items-start justify-center bg-foreground/20 px-4 pt-6 sm:pt-10"
      onMouseDown={onClose}
    >
      <div
        id="shortcuts-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-sheet-title"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={onKeyDown}
        className="shortcuts-sheet-panel flex max-h-[min(42rem,calc(100dvh-3rem))] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg"
      >
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <h2 id="shortcuts-sheet-title" className="min-w-0 flex-1 text-sm font-medium">
            Keyboard shortcuts
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className={cn(
              'flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground',
              focusRing,
            )}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
          <div className="grid gap-4 md:grid-cols-2">
            {groups.map((group) => (
              <section key={group.title}>
                <h3 className="mb-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  {group.title}
                </h3>
                <ul className="flex flex-col gap-1">
                  {group.rows.map((row) => (
                    <li key={`${group.title}-${row.action}`} className="flex items-start justify-between gap-3 text-sm">
                      <span className="min-w-0 text-foreground">{row.action}</span>
                      <span className="flex shrink-0 flex-wrap justify-end gap-1">
                        {row.keys.map((key) => (
                          <kbd
                            key={key}
                            className="rounded border border-border bg-card px-1.5 py-px text-[11px] font-medium text-muted-foreground"
                          >
                            {key}
                          </kbd>
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
          <span>? or Esc close</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
