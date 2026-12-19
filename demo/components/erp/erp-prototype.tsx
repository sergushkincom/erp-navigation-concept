'use client'

import { Menu, Search, X } from 'lucide-react'
import { useEffect, useReducer, useRef, useState } from 'react'
import { MODULES } from '@/lib/erp/modules'
import { highlightedItem, initialNavState, navReducer, tabAndSidebarDisagree } from '@/lib/erp/navigation'
import { isModK, isTypingTarget, modKLabel, neighbourId } from '@/lib/erp/shortcuts'
import { cn } from '@/lib/utils'
import { CommandPalette } from './command-palette'
import { ContentView } from './content-view'
import { InnerSidebar } from './inner-sidebar'
import { ModeSwitcher } from './mode-switcher'
import { Narration } from './narration'
import { Sidebar } from './sidebar'
import { TabBar } from './tab-bar'
import { useModeFlip } from './use-mode-flip'

const PHONE_NAV_QUERY = '(max-width: 767px)'

const focusRing =
  'outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function ErpPrototype() {
  const [state, dispatch] = useReducer(navReducer, initialNavState)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [phoneNavOpen, setPhoneNavOpen] = useState(false)
  const [shortcutLabel, setShortcutLabel] = useState('Ctrl+K')
  const returnFocus = useRef<HTMLElement | null>(null)
  const phoneNavToggle = useRef<HTMLButtonElement>(null)
  const phoneNavPanel = useRef<HTMLDivElement>(null)
  const phoneNavWasOpen = useRef(false)
  const paletteTrigger = useRef<HTMLButtonElement>(null)
  const disagree = tabAndSidebarDisagree(state)
  const shellRef = useModeFlip(state.mode)

  useEffect(() => {
    setShortcutLabel(modKLabel())
  }, [])

  function dismissPhoneNav() {
    setPhoneNavOpen(false)
  }

  function openPalette() {
    if (document.activeElement instanceof HTMLElement) returnFocus.current = document.activeElement
    setPaletteOpen(true)
  }

  function closePalette(after: 'dismiss' | 'choose' = 'dismiss') {
    setPaletteOpen(false)
    requestAnimationFrame(() => {
      if (after === 'choose') {
        const tab = document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
        if (tab) {
          tab.focus()
          return
        }
      }
      const back = returnFocus.current
      if (back && document.contains(back)) {
        back.focus()
        return
      }
      paletteTrigger.current?.focus()
    })
  }

  function runPaletteAction(actionId: string) {
    if (actionId === 'action.mode.current') dispatch({ type: 'setMode', mode: 'current' })
    else if (actionId === 'action.mode.concept') dispatch({ type: 'setMode', mode: 'concept' })
    else if (actionId === 'action.close-tab' && state.activeTabId) dispatch({ type: 'closeTab', tabId: state.activeTabId })
    else if (actionId === 'action.toggle-sidebar') dispatch({ type: 'toggleSidebar' })
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (isModK(event)) {
        event.preventDefault()
        if (paletteOpen) closePalette()
        else openPalette()
        return
      }
      if (paletteOpen || event.repeat || event.isComposing) return

      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !isTypingTarget(event.target)) {
        event.preventDefault()
        openPalette()
        return
      }

      if (event.altKey && !event.metaKey && !event.ctrlKey && !isTypingTarget(event.target)) {
        if (event.key === '1') {
          event.preventDefault()
          dispatch({ type: 'setMode', mode: 'current' })
          return
        }
        if (event.key === '2') {
          event.preventDefault()
          dispatch({ type: 'setMode', mode: 'concept' })
          return
        }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          const next = neighbourId(
            state.tabs.map((tab) => tab.id),
            state.activeTabId,
            event.key === 'ArrowRight' ? 1 : -1,
          )
          if (!next) return
          event.preventDefault()
          dispatch({ type: 'activateTab', tabId: next })
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paletteOpen, state.tabs, state.activeTabId])

  useEffect(() => {
    const query = window.matchMedia('(min-width: 768px)')
    function onChange() {
      if (query.matches) setPhoneNavOpen(false)
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!phoneNavOpen) return
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape' || paletteOpen) return
      setPhoneNavOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phoneNavOpen, paletteOpen])

  useEffect(() => {
    if (phoneNavOpen) phoneNavPanel.current?.focus({ preventScroll: true })
    else if (phoneNavWasOpen.current) phoneNavToggle.current?.focus({ preventScroll: true })
    phoneNavWasOpen.current = phoneNavOpen
  }, [phoneNavOpen])

  function onClickModule(moduleId: string) {
    dispatch({ type: 'clickModule', moduleId })
    // A module with sub-items only opens the list on the first click. Leave the
    // drawer up so the next click can reach them. A leaf opens a screen.
    const mod = MODULES.find((item) => item.id === moduleId)
    if (!mod?.children && window.matchMedia(PHONE_NAV_QUERY).matches) dismissPhoneNav()
  }

  function onClickItem(itemId: string) {
    dispatch({ type: 'clickItem', itemId })
    if (window.matchMedia(PHONE_NAV_QUERY).matches) dismissPhoneNav()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-background text-foreground">
      <header className="flex h-auto min-h-12 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-2 md:h-12 md:flex-nowrap md:gap-3 md:py-0">
        <button
          ref={phoneNavToggle}
          type="button"
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground md:hidden',
            focusRing,
            phoneNavOpen && 'bg-secondary',
          )}
          aria-expanded={phoneNavOpen}
          aria-controls="erp-phone-nav"
          onClick={() => setPhoneNavOpen((open) => !open)}
        >
          {phoneNavOpen ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
          <span className="sr-only">{phoneNavOpen ? 'Seitenleiste schließen' : 'Seitenleiste öffnen'}</span>
        </button>
        <div className="flex min-w-0 items-center gap-2.5 text-sm max-md:flex-1 max-md:overflow-hidden">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-[13px] font-medium text-primary-foreground">
            E
          </span>
          <span className="font-medium max-md:truncate">ERP Navigation</span>
          <span className="text-muted-foreground max-md:truncate">Prototyp</span>
        </div>
        <button
          ref={paletteTrigger}
          type="button"
          onClick={openPalette}
          aria-keyshortcuts="Meta+K Control+K /"
          title={`${shortcutLabel} or / to jump`}
          className={cn(
            'flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-[13px] text-muted-foreground hover:bg-secondary hover:text-foreground',
            focusRing,
          )}
        >
          <Search className="size-3.5" aria-hidden="true" />
          <span className="max-md:sr-only">{shortcutLabel} to jump</span>
        </button>
        <div className="ml-auto shrink-0 max-md:ml-0 max-md:w-full">
          <ModeSwitcher mode={state.mode} onChange={(mode) => dispatch({ type: 'setMode', mode })} />
        </div>
      </header>

      <Narration text={state.narration} mode={state.mode} />

      <div ref={shellRef} className="relative flex min-h-0 flex-1">
        {phoneNavOpen && (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-30 bg-foreground/20 md:hidden"
            onClick={dismissPhoneNav}
          />
        )}
        {/* Below 768px the sidebars leave the row and become a drawer, so the tab bar and the content keep the width. From 768px up this wrapper is `contents` and the row is unchanged. */}
        <div
          id="erp-phone-nav"
          ref={phoneNavPanel}
          tabIndex={phoneNavOpen ? -1 : undefined}
          aria-label={phoneNavOpen ? 'Seitenleiste' : undefined}
          className={cn(
            'contents',
            phoneNavOpen
              ? 'max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:flex max-md:w-64 max-md:max-w-full max-md:flex-col max-md:overflow-y-auto max-md:overscroll-contain max-md:border-r max-md:border-sidebar-border max-md:bg-sidebar max-md:outline-none'
              : 'max-md:hidden',
          )}
        >
          <Sidebar
            mode={state.mode}
            expanded={state.expanded}
            highlighted={highlightedItem(state)}
            collapsed={state.sidebarCollapsed}
            disagree={disagree}
            shortcutLabel={shortcutLabel}
            onToggleCollapse={() => dispatch({ type: 'toggleSidebar' })}
            onClickModule={onClickModule}
            onClickChevron={(moduleId) => dispatch({ type: 'clickChevron', moduleId })}
            onClickItem={onClickItem}
            onOpenPalette={openPalette}
          />
          <InnerSidebar
            mode={state.mode}
            activeTabId={state.activeTabId}
            highlighted={highlightedItem(state)}
            onClickItem={onClickItem}
          />
        </div>
        <main className="flex min-w-0 flex-1 flex-col" inert={phoneNavOpen ? true : undefined}>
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
        <CommandPalette
          context={{
            mode: state.mode,
            tabCount: state.tabs.length,
            sidebarCollapsed: state.sidebarCollapsed,
          }}
          onClose={closePalette}
          onJump={(itemId) => {
            dispatch({ type: 'jumpTo', itemId })
            if (window.matchMedia(PHONE_NAV_QUERY).matches) dismissPhoneNav()
          }}
          onAction={runPaletteAction}
        />
      )}
    </div>
  )
}
