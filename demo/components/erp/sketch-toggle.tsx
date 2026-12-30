'use client'

import { Pencil } from 'lucide-react'
import { cn } from '@/lib/utils'

const focusRing =
  'outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function SketchToggle({
  pressed,
  onToggle,
}: {
  pressed: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-keyshortcuts="Alt+3"
      title="Sketch the Concept screen"
      onClick={onToggle}
      className={cn(
        'flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-card px-2.5 text-[13px] text-muted-foreground hover:bg-secondary hover:text-foreground',
        'touch-manipulation',
        focusRing,
        pressed && 'bg-secondary text-foreground',
      )}
    >
      <Pencil className="size-3.5" aria-hidden="true" />
      Sketch
    </button>
  )
}
