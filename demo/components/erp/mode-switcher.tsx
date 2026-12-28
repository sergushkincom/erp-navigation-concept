'use client'

import type { KeyboardEvent } from 'react'
import type { ViewMode } from '@/lib/erp/compare'
import { cn } from '@/lib/utils'
import { useSlidingIndicator } from './use-sliding-indicator'

const OPTIONS: { value: ViewMode; label: string; shortcut: string }[] = [
  { value: 'current', label: 'Current state (today)', shortcut: 'Alt+1' },
  { value: 'concept', label: 'Concept: one source of truth', shortcut: 'Alt+2' },
  { value: 'compare', label: 'Compare', shortcut: 'Alt+3' },
]

const focusRing =
  'outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function ModeSwitcher({
  mode,
  onChange,
  onShortcut,
}: {
  mode: ViewMode
  onChange: (mode: ViewMode) => void
  onShortcut?: (combo: string, action: string) => void
}) {
  const { ref, box } = useSlidingIndicator<HTMLDivElement>([mode])

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return
    }
    event.preventDefault()
    const index = OPTIONS.findIndex((opt) => opt.value === mode)
    const delta = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1
    const next = OPTIONS[(index + delta + OPTIONS.length) % OPTIONS.length]!.value
    onChange(next)
    onShortcut?.(event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? '←' : '→', 'Switch mode')
    requestAnimationFrame(() => {
      document.getElementById(`erp-mode-${next}`)?.focus()
    })
  }

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label="Behaviour mode"
      onKeyDown={onKeyDown}
      className="relative flex max-w-full items-center gap-0.5 rounded-md bg-secondary p-0.5 text-[13px] max-md:flex-wrap"
    >
      {box && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 rounded-[6px] bg-background shadow-sm motion-safe:transition-[transform,width] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.2,0.8,0.2,1)]"
          style={{ transform: `translate(${box.left}px, ${box.top}px)`, width: box.width, height: box.height }}
        />
      )}
      {OPTIONS.map((opt) => {
        const active = opt.value === mode
        return (
          <button
            key={opt.value}
            id={`erp-mode-${opt.value}`}
            type="button"
            role="radio"
            aria-checked={active}
            aria-keyshortcuts={opt.shortcut}
            tabIndex={active ? 0 : -1}
            data-indicator-target={active ? '' : undefined}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative z-10 rounded-[6px] px-3 py-1.5 font-medium transition-colors',
              focusRing,
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {active && opt.value === 'concept' && (
              <span aria-hidden="true" className="mr-1.5 inline-block size-1.5 -translate-y-px rounded-full bg-success" />
            )}
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
