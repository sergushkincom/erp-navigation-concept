'use client'

import { Menu, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  COMPARE_SEED,
  applyCompareAction,
  pairFromActions,
  seedComparePair,
  type ComparePair,
  type ViewMode,
} from '@/lib/erp/compare'
import { MODULES, type Mode } from '@/lib/erp/modules'
import {
  highlightedItem,
  initialNavState,
  navReducer,
  tabAndSidebarDisagree,
  type NavAction,
  type NavState,
} from '@/lib/erp/navigation'
import { isApplePlatform, isHelpKey, isModK, isTypingTarget, modKLabel, neighbourId } from '@/lib/erp/shortcuts'
import { cn } from '@/lib/utils'
import { CommandPalette } from './command-palette'
import { ContentView } from './content-view'
import { ErpWorkspace } from './erp-workspace'
import { InnerSidebar } from './inner-sidebar'
import { ModeSwitcher } from './mode-switcher'
import { Narration } from './narration'
import { ScaledPane } from './scaled-pane'
import { ShortcutToast } from './shortcut-toast'
import { ShortcutsSheet } from './shortcuts-sheet'
import { Sidebar } from './sidebar'
import { TabBar } from './tab-bar'
import { useModeFlip } from './use-mode-flip'

const PHONE_NAV_QUERY = '(max-width: 767px)'
const TOAST_MS = 1000

const focusRing =
  'outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function ErpPrototype() {
  const [state, setState] = useState<NavState>(initialNavState)
  const [view, setView] = useState<ViewMode>('current')
  const [pair, setPair] = useState<ComparePair>(seedComparePair)
  const [clicks, setClicks] = useState<NavAction[]>([])
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [phoneNavOpen, setPhoneNavOpen] = useState(false)
  const [shortcutLabel, setShortcutLabel] = useState('Ctrl+K')
  const [apple, setApple] = useState(false)
  const [toast, setToast] = useState<{ combo: string; action: string; id: number } | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const helpReturnFocus = useRef<HTMLElement | null>(null)
  const phoneNavToggle = useRef<HTMLButtonElement>(null)
  const phoneNavPanel = useRef<HTMLDivElement>(null)
  const phoneNavWasOpen = useRef(false)
  const paletteTrigger = useRef<HTMLButtonElement>(null)
  const helpTrigger = useRef<HTMLButtonElement>(null)
  const toastTimer = useRef<number | null>(null)
  const toastSeq = useRef(0)
  const viewRef = useRef(view)
  const pairRef = useRef(pair)
  const clicksRef = useRef(clicks)
  const stateRef = useRef(state)
  viewRef.current = view
  pairRef.current = pair
  clicksRef.current = clicks
  stateRef.current = state
  const comparing = view === 'compare'
  const live = comparing ? pair.current : state
  const disagree = tabAndSidebarDisagree(live)
  const shellRef = useModeFlip(state.mode)

  function dispatch(action: NavAction) {
    setState((current) => navReducer(current, action))
  }

  useEffect(() => {
    setShortcutLabel(modKLabel())
    setApple(isApplePlatform())
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimer.current != null) window.clearTimeout(toastTimer.current)
    }
  }, [])

  function showShortcut(combo: string, action: string) {
    toastSeq.current += 1
    const id = toastSeq.current
    setToast({ combo, action, id })
    if (toastTimer.current != null) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current))
      toastTimer.current = null
    }, TOAST_MS)
  }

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

  function openHelp() {
    if (document.activeElement instanceof HTMLElement) helpReturnFocus.current = document.activeElement
    setHelpOpen(true)
  }

  function closeHelp(restore = true) {
    setHelpOpen(false)
    if (!restore) return
    requestAnimationFrame(() => {
      const back = helpReturnFocus.current
      if (back && document.contains(back)) {
        back.focus()
        return
      }
      helpTrigger.current?.focus()
    })
  }

  function applyNav(action: NavAction, source: Mode = (viewRef.current === 'compare' ? 'current' : stateRef.current.mode)) {
    if (action.type === 'setMode') return
    if (viewRef.current === 'compare') {
      setPair((current) => applyCompareAction(current, action, source))
      setClicks((current) => [...current, action])
      return
    }
    dispatch(action)
    setClicks((current) => [...current, action])
  }

  function switchView(next: ViewMode) {
    const currentView = viewRef.current
    if (next === currentView) return
    setPhoneNavOpen(false)
    if (next === 'compare') {
      const history = clicksRef.current
      setPair(history.length === 0 ? seedComparePair() : pairFromActions(history))
      if (history.length === 0) setClicks([...COMPARE_SEED])
      setView('compare')
      return
    }
    if (currentView === 'compare') {
      setState(next === 'concept' ? pairRef.current.concept : pairRef.current.current)
      setView(next)
      return
    }
    dispatch({ type: 'setMode', mode: next })
    setView(next)
  }

  function runPaletteAction(actionId: string) {
    const active = viewRef.current === 'compare' ? pairRef.current.current : stateRef.current
    if (actionId === 'action.mode.current') switchView('current')
    else if (actionId === 'action.mode.concept') switchView('concept')
    else if (actionId === 'action.mode.compare') switchView('compare')
    else if (actionId === 'action.close-tab' && active.activeTabId) applyNav({ type: 'closeTab', tabId: active.activeTabId })
    else if (actionId === 'action.toggle-sidebar') applyNav({ type: 'toggleSidebar' })
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (isModK(event)) {
        event.preventDefault()
        if (helpOpen) {
          closeHelp(false)
          returnFocus.current = helpReturnFocus.current
          setPaletteOpen(true)
          showShortcut(shortcutLabel, 'Jump list')
          return
        }
        if (paletteOpen) {
          closePalette()
          showShortcut(shortcutLabel, 'Close jump list')
        } else {
          openPalette()
          showShortcut(shortcutLabel, 'Jump list')
        }
        return
      }

      if (isHelpKey(event) && !isTypingTarget(event.target)) {
        if (paletteOpen) return
        event.preventDefault()
        if (helpOpen) {
          closeHelp()
          showShortcut('?', 'Close shortcuts')
        } else {
          openHelp()
          showShortcut('?', 'Shortcuts')
        }
        return
      }

      if (helpOpen) {
        if (event.key === 'Escape') {
          event.preventDefault()
          closeHelp()
          showShortcut('Esc', 'Close shortcuts')
        }
        return
      }

      if (paletteOpen || event.repeat || event.isComposing) return

      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !isTypingTarget(event.target)) {
        event.preventDefault()
        openPalette()
        showShortcut('/', 'Jump list')
        return
      }

      if (event.altKey && !event.metaKey && !event.ctrlKey && !isTypingTarget(event.target)) {
        if (event.key === '1') {
          event.preventDefault()
          switchView('current')
          showShortcut('Alt+1', 'Current mode')
          return
        }
        if (event.key === '2') {
          event.preventDefault()
          switchView('concept')
          showShortcut('Alt+2', 'Concept mode')
          return
        }
        if (event.key === '3') {
          event.preventDefault()
          switchView('compare')
          showShortcut('Alt+3', 'Compare')
          return
        }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          const active = viewRef.current === 'compare' ? pairRef.current.current : stateRef.current
          const next = neighbourId(
            active.tabs.map((tab) => tab.id),
            active.activeTabId,
            event.key === 'ArrowRight' ? 1 : -1,
          )
          if (!next) return
          event.preventDefault()
          applyNav({ type: 'activateTab', tabId: next })
          showShortcut(event.key === 'ArrowRight' ? 'Alt+→' : 'Alt+←', event.key === 'ArrowRight' ? 'Next tab' : 'Previous tab')
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paletteOpen, helpOpen, shortcutLabel])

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
      if (event.key !== 'Escape' || paletteOpen || helpOpen) return
      setPhoneNavOpen(false)
      showShortcut('Esc', 'Close menu')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phoneNavOpen, paletteOpen, helpOpen])

  useEffect(() => {
    if (phoneNavOpen) phoneNavPanel.current?.focus({ preventScroll: true })
    else if (phoneNavWasOpen.current) phoneNavToggle.current?.focus({ preventScroll: true })
    phoneNavWasOpen.current = phoneNavOpen
  }, [phoneNavOpen])

  function onClickModule(moduleId: string) {
    applyNav({ type: 'clickModule', moduleId })
    const mod = MODULES.find((item) => item.id === moduleId)
    if (!mod?.children && window.matchMedia(PHONE_NAV_QUERY).matches) dismissPhoneNav()
  }

  function onClickItem(itemId: string) {
    applyNav({ type: 'clickItem', itemId })
    if (window.matchMedia(PHONE_NAV_QUERY).matches) dismissPhoneNav()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden bg-background text-foreground">
      <header className="flex h-auto min-h-12 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-2 xl:h-12 xl:flex-nowrap xl:gap-3 xl:py-0">
        <button
          ref={phoneNavToggle}
          type="button"
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground md:hidden',
            focusRing,
            phoneNavOpen && 'bg-secondary',
            comparing && 'hidden',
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
          <span className="text-muted-foreground max-md:truncate">Prototype</span>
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
        <button
          ref={helpTrigger}
          type="button"
          onClick={() => {
            if (helpOpen) closeHelp()
            else openHelp()
          }}
          aria-keyshortcuts="?"
          aria-expanded={helpOpen}
          aria-haspopup="dialog"
          aria-controls="shortcuts-sheet"
          title="? for keyboard shortcuts"
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-[13px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground',
            focusRing,
            helpOpen && 'bg-secondary text-foreground',
          )}
        >
          <span aria-hidden="true">?</span>
          <span className="sr-only">Keyboard shortcuts</span>
        </button>
        <div className="ml-auto shrink-0 max-md:ml-0 max-md:w-full">
          <ModeSwitcher mode={view} onChange={switchView} onShortcut={showShortcut} />
        </div>
      </header>

      {comparing ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden xl:flex-row">
          <ComparePane
            label="Current state"
            pair={pair}
            source="current"
            shortcutLabel={shortcutLabel}
            onOpenPalette={openPalette}
            onAction={applyNav}
          />
          <ComparePane
            label="Concept"
            pair={pair}
            source="concept"
            shortcutLabel={shortcutLabel}
            onOpenPalette={openPalette}
            onAction={applyNav}
          />
        </div>
      ) : (
        <>
          <Narration text={state.narration} mode={state.mode} />

          <div ref={shellRef} className="relative flex min-h-0 flex-1">
            {phoneNavOpen && (
              <div
                aria-hidden="true"
                className="absolute inset-0 z-30 bg-foreground/20 md:hidden"
                onClick={dismissPhoneNav}
              />
            )}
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
                onToggleCollapse={() => applyNav({ type: 'toggleSidebar' })}
                onClickModule={onClickModule}
                onClickChevron={(moduleId) => applyNav({ type: 'clickChevron', moduleId })}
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
                onActivate={(tabId) => applyNav({ type: 'activateTab', tabId })}
                onClose={(tabId) => applyNav({ type: 'closeTab', tabId })}
                onShortcut={showShortcut}
              />
              <ContentView tabId={state.activeTabId} />
            </main>
          </div>
        </>
      )}
      {paletteOpen && (
        <CommandPalette
          context={{
            mode: live.mode,
            view,
            tabCount: live.tabs.length,
            sidebarCollapsed: live.sidebarCollapsed,
          }}
          onClose={closePalette}
          onJump={(itemId) => {
            applyNav({ type: 'jumpTo', itemId })
            if (window.matchMedia(PHONE_NAV_QUERY).matches) dismissPhoneNav()
          }}
          onAction={runPaletteAction}
          onShortcut={showShortcut}
        />
      )}
      {helpOpen && <ShortcutsSheet apple={apple} onClose={closeHelp} />}
      {toast && <ShortcutToast combo={toast.combo} action={toast.action} />}
    </div>
  )
}

function ComparePane({
  label,
  pair,
  source,
  shortcutLabel,
  onOpenPalette,
  onAction,
}: {
  label: string
  pair: ComparePair
  source: Mode
  shortcutLabel: string
  onOpenPalette: () => void
  onAction: (action: NavAction, source: Mode) => void
}) {
  const pane = pair[source]
  return (
    <section
      aria-label={label}
      className="flex min-h-0 min-w-0 flex-1 flex-col border-border max-xl:min-h-[70dvh] xl:border-r xl:last:border-r-0"
    >
      <div className="flex min-h-0 flex-1 flex-col xl:hidden">
        <ErpWorkspace
          state={pane}
          dispatch={(action) => onAction(action, source)}
          shortcutLabel={shortcutLabel}
          onOpenPalette={onOpenPalette}
          idPrefix={`${source}-`}
          showPhoneToggle
          showNarration
          paneLabel={label}
        />
      </div>
      <div className="hidden min-h-0 flex-1 flex-col xl:flex">
        <div className="flex h-10 shrink-0 items-center border-b border-border bg-muted px-3">
          <p className="min-w-0 truncate text-[13px] font-medium text-foreground">
            {label}
            {source === 'concept' && (
              <span aria-hidden="true" className="ml-1.5 inline-block size-1.5 -translate-y-px rounded-full bg-success" />
            )}
          </p>
        </div>
        <Narration text={pane.narration} mode={pane.mode} />
        <ScaledPane>
          <ErpWorkspace
            state={pane}
            dispatch={(action) => onAction(action, source)}
            shortcutLabel={shortcutLabel}
            onOpenPalette={onOpenPalette}
            idPrefix={`${source}-desk-`}
          />
        </ScaledPane>
      </div>
    </section>
  )
}
