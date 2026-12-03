'use client'

import { Search } from 'lucide-react'
import { useEffect, useReducer, useRef, useState } from 'react'
import { highlightedItem, initialNavState, navReducer, tabAndSidebarDisagree } from '@/lib/erp/navigation'
import { CommandPalette } from './command-palette'
import { ContentView } from './content-view'
import { InnerSidebar } from './inner-sidebar'
import { ModeSwitcher } from './mode-switcher'
import { Narration } from './narration'
import { Sidebar } from './sidebar'
import { TabBar } from './tab-bar'
import { useModeFlip } from './use-mode-flip'

export function ErpPrototype() {
  const [state, dispatch] = useReducer(navReducer, initialNavState)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const returnFocus = useRef<HTMLElement | null>(null)
  const disagree = tabAndSidebarDisagree(state)
  const shellRef = useModeFlip(state.mode)

  function openPalette() {
    if (document.activeElement instanceof HTMLElement) returnFocus.current = document.activeElement
    setPaletteOpen(true)
  }

  function closePalette() {
    setPaletteOpen(false)
    const back = returnFocus.current
    requestAnimationFrame(() => back?.focus())
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.repeat) return
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      if (paletteOpen) closePalette()
      else openPalette()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paletteOpen])

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-background text-foreground">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border px-4">
        <div className="flex min-w-0 items-center gap-2.5 text-sm">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-[13px] font-medium text-primary-foreground">
            E
          </span>
          <span className="font-medium">ERP Navigation</span>
          <span className="text-muted-foreground">Prototyp</span>
        </div>
        <button
          type="button"
          onClick={openPalette}
          aria-keyshortcuts="Meta+K Control+K"
          title="Ctrl+K on Windows and Linux"
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-[13px] text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <Search className="size-3.5" aria-hidden="true" />
          ⌘K to jump
        </button>
        <div className="ml-auto shrink-0">
          <ModeSwitcher mode={state.mode} onChange={(mode) => dispatch({ type: 'setMode', mode })} />
        </div>
      </header>

      <Narration text={state.narration} mode={state.mode} />

      <div ref={shellRef} className="flex min-h-0 flex-1">
        <Sidebar
          mode={state.mode}
          expanded={state.expanded}
          highlighted={highlightedItem(state)}
          collapsed={state.sidebarCollapsed}
          disagree={disagree}
          onToggleCollapse={() => dispatch({ type: 'toggleSidebar' })}
          onClickModule={(moduleId) => dispatch({ type: 'clickModule', moduleId })}
          onClickChevron={(moduleId) => dispatch({ type: 'clickChevron', moduleId })}
          onClickItem={(itemId) => dispatch({ type: 'clickItem', itemId })}
          onOpenPalette={openPalette}
        />
        <InnerSidebar
          mode={state.mode}
          activeTabId={state.activeTabId}
          highlighted={highlightedItem(state)}
          onClickItem={(itemId) => dispatch({ type: 'clickItem', itemId })}
        />
        <main className="flex min-w-0 flex-1 flex-col">
          <TabBar
            mode={state.mode}
            tabs={state.tabs}
            activeTabId={state.activeTabId}
            disagree={disagree}
            onActivate={(tabId) => dispatch({ type: 'activateTab', tabId })}
            onClose={(tabId) => dispatch({ type: 'closeTab', tabId })}
          />
          <ContentView tabId={state.activeTabId} />
        </main>
      </div>
      {paletteOpen && (
        <CommandPalette onClose={closePalette} onJump={(itemId) => dispatch({ type: 'jumpTo', itemId })} />
      )}
    </div>
  )
}
