'use client'

import { Search } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  paletteResults,
  readRecentIds,
  rememberRecent,
  RECENT_STORAGE_KEY,
  type CommandMatch,
  type PaletteContext,
} from '@/lib/erp/command-palette'
import { wrapIndex } from '@/lib/erp/shortcuts'
import { cn } from '@/lib/utils'

type Props = {
  context: PaletteContext
  onClose: (after?: 'dismiss' | 'choose') => void
  onJump: (itemId: string) => void
  onAction: (actionId: string) => void
  onShortcut?: (combo: string, action: string) => void
}

function HighlightedText({ text, indices }: { text: string; indices: readonly number[] }) {
  if (indices.length === 0) return text
  const marks = new Set(indices)
  const nodes: React.ReactNode[] = []
  let i = 0
  while (i < text.length) {
    const marked = marks.has(i)
    let j = i + 1
    while (j < text.length && marks.has(j) === marked) j++
    const slice = text.slice(i, j)
    nodes.push(
      marked ? (
        <mark key={i} className="rounded-[2px] bg-warning-soft font-medium text-foreground">
          {slice}
        </mark>
      ) : (
        <span key={i}>{slice}</span>
      ),
    )
    i = j
  }
  return nodes
}

function CrumbLine({ match }: { match: CommandMatch }) {
  return (
    <span className="min-w-0 truncate text-sm text-foreground">
      {match.target.crumbs.map((crumb, index) => (
        <span key={`${index}-${crumb}`}>
          {index > 0 && (
            <span aria-hidden="true" className="text-muted-foreground">
              {' → '}
            </span>
          )}
          <HighlightedText text={crumb} indices={match.indices[index] ?? []} />
        </span>
      ))}
    </span>
  )
}

function ResultGroup({
  label,
  matches,
  offset,
  activeIndex,
  onHover,
  onPick,
  showLabel = true,
}: {
  label: string
  matches: readonly CommandMatch[]
  offset: number
  activeIndex: number
  onHover: (index: number) => void
  onPick: (id: string) => void
  showLabel?: boolean
}) {
  if (matches.length === 0) return null
  return (
    <div role="group" aria-label={label}>
      {showLabel && (
        <div className="px-3 pb-1 pt-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase" aria-hidden="true">
          {label}
        </div>
      )}
      {matches.map((match, index) => {
        const position = offset + index
        const selected = position === activeIndex
        return (
          <div
            key={match.target.id}
            id={`command-option-${match.target.id}`}
            role="option"
            aria-selected={selected}
            aria-label={match.target.crumbs.join(', ')}
            onMouseMove={() => onHover(position)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onPick(match.target.id)}
            className={cn(
              'flex h-9 cursor-pointer items-center gap-3 rounded-md px-3',
              selected ? 'bg-accent' : 'hover:bg-secondary',
            )}
          >
            <CrumbLine match={match} />
            {match.target.shortcut && (
              <kbd className="ml-auto shrink-0 rounded border border-border bg-card px-1.5 py-px text-[10px] font-medium text-muted-foreground">
                {match.target.shortcut}
              </kbd>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function CommandPalette({ context, onClose, onJump, onAction, onShortcut }: Props) {
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [recentIds, setRecentIds] = useState<string[]>(() => {
    try {
      return readRecentIds(window.sessionStorage.getItem(RECENT_STORAGE_KEY))
    } catch {
      return []
    }
  })
  const { recent, actions, screens } = useMemo(
    () => paletteResults(query, recentIds, context),
    [query, recentIds, context],
  )
  const items = useMemo(() => [...recent, ...actions, ...screens], [recent, actions, screens])
  const activeIndex = items.length === 0 ? 0 : Math.min(active, items.length - 1)
  const selected = items[activeIndex]

  useLayoutEffect(() => {
    inputRef.current?.focus()
    const root = document.getElementById('command-palette-root')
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

  useEffect(() => {
    if (!selected) return
    document.getElementById(`command-option-${selected.target.id}`)?.scrollIntoView({ block: 'nearest' })
  }, [selected])

  function pick(id: string) {
    const target = items.find((match) => match.target.id === id)?.target
    if (target?.kind === 'action') {
      onAction(id)
      onClose('choose')
      return
    }
    const next = rememberRecent(recentIds, id)
    setRecentIds(next)
    try {
      sessionStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Private mode or blocked storage. The jump still happens.
    }
    onJump(id)
    onClose('choose')
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive(wrapIndex(activeIndex, 1, items.length))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive(wrapIndex(activeIndex, -1, items.length))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActive(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActive(Math.max(items.length - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (selected) {
        onShortcut?.('Enter', 'Run jump list row')
        pick(selected.target.id)
      }
    } else if (event.key === 'Escape') {
      event.preventDefault()
      onShortcut?.('Esc', 'Close jump list')
      onClose('dismiss')
    } else if (event.key === 'Tab') {
      event.preventDefault()
      inputRef.current?.focus()
    }
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      id="command-palette-root"
      className="command-palette-backdrop fixed inset-0 z-50 flex items-start justify-center bg-foreground/20 px-4 pt-[14vh]"
      onMouseDown={() => onClose('dismiss')}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Jump to a screen"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={onKeyDown}
        className="command-palette-panel flex max-h-[min(32rem,70vh)] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg"
      >
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={selected ? `command-option-${selected.target.id}` : undefined}
            aria-autocomplete="list"
            aria-label="Search sections, screens, and actions"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            placeholder="Search sections, screens, and actions"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-12 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>

        <div id={listId} role="listbox" aria-label="Sections, screens, and actions" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">
          {items.length === 0 ? (
            <p role="status" className="px-3 py-8 text-center text-sm text-muted-foreground">
              No matches
            </p>
          ) : (
            <>
              <ResultGroup
                label="Recent"
                matches={recent}
                offset={0}
                activeIndex={activeIndex}
                onHover={setActive}
                onPick={pick}
              />
              <ResultGroup
                label="Actions"
                matches={actions}
                offset={recent.length}
                activeIndex={activeIndex}
                onHover={setActive}
                onPick={pick}
                showLabel={query.trim() === ''}
              />
              <ResultGroup
                label="Screens"
                matches={screens}
                offset={recent.length + actions.length}
                activeIndex={activeIndex}
                onHover={setActive}
                onPick={pick}
                showLabel={query.trim() === ''}
              />
            </>
          )}
        </div>

        <div className="flex items-center gap-3 border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
          <span>↑↓ move</span>
          <span>Enter run</span>
          <span>Esc close</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
