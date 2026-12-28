'use client'

import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { MODULES } from '@/lib/erp/modules'
import { highlightedItem, tabAndSidebarDisagree, type NavAction, type NavState } from '@/lib/erp/navigation'
import { cn } from '@/lib/utils'
import { ContentView } from './content-view'
import { InnerSidebar } from './inner-sidebar'
import { Narration } from './narration'
import { Sidebar } from './sidebar'
import { TabBar } from './tab-bar'
import { useModeFlip } from './use-mode-flip'

const PHONE_NAV_QUERY = '(max-width: 767px)'

const focusRing =
  'outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

type Props = {
  state: NavState
  dispatch: (action: NavAction) => void
  shortcutLabel: string
  onOpenPalette: () => void
  idPrefix?: string
  /** Compare panes keep their own phone drawer, because the page header has no room for two. */
  showPhoneToggle?: boolean
  showNarration?: boolean
  paneLabel?: string
}

export function ErpWorkspace({
  state,
  dispatch,
  shortcutLabel,
  onOpenPalette,
  idPrefix = '',
  showPhoneToggle = false,
  showNarration = false,
  paneLabel,
}: Props) {
  const [phoneNavOpen, setPhoneNavOpen] = useState(false)
  const phoneNavToggle = useRef<HTMLButtonElement>(null)
  const phoneNavPanel = useRef<HTMLDivElement>(null)
  const phoneNavWasOpen = useRef(false)
  const disagree = tabAndSidebarDisagree(state)
  const shellRef = useModeFlip(state.mode)
  const navId = `${idPrefix}erp-phone-nav`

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
      if (event.key !== 'Escape') return
      setPhoneNavOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phoneNavOpen])

  useEffect(() => {
    if (phoneNavOpen) phoneNavPanel.current?.focus({ preventScroll: true })
    else if (phoneNavWasOpen.current) phoneNavToggle.current?.focus({ preventScroll: true })
    phoneNavWasOpen.current = phoneNavOpen
  }, [phoneNavOpen])

  function dismissPhoneNav() {
    setPhoneNavOpen(false)
  }

  function onClickModule(moduleId: string) {
    dispatch({ type: 'clickModule', moduleId })
    const mod = MODULES.find((item) => item.id === moduleId)
    if (!mod?.children && window.matchMedia(PHONE_NAV_QUERY).matches) dismissPhoneNav()
  }

  function onClickItem(itemId: string) {
    dispatch({ type: 'clickItem', itemId })
    if (window.matchMedia(PHONE_NAV_QUERY).matches) dismissPhoneNav()
  }

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
      {(paneLabel || showPhoneToggle) && (
        <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border bg-muted px-3">
          {showPhoneToggle && (
            <button
              ref={phoneNavToggle}
              type="button"
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground md:hidden',
                focusRing,
                phoneNavOpen && 'bg-secondary',
              )}
              aria-expanded={phoneNavOpen}
              aria-controls={navId}
              onClick={() => setPhoneNavOpen((open) => !open)}
            >
              {phoneNavOpen ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
              <span className="sr-only">{phoneNavOpen ? 'Seitenleiste schließen' : 'Seitenleiste öffnen'}</span>
            </button>
          )}
          {paneLabel && (
            <p className="min-w-0 truncate text-[13px] font-medium text-foreground">
              {paneLabel}
              {state.mode === 'concept' && (
                <span aria-hidden="true" className="ml-1.5 inline-block size-1.5 -translate-y-px rounded-full bg-success" />
              )}
            </p>
          )}
        </div>
      )}

      {showNarration && <Narration text={state.narration} mode={state.mode} />}

      <div ref={shellRef} className="relative flex min-h-0 flex-1">
        {phoneNavOpen && (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-30 bg-foreground/20 md:hidden"
            onClick={dismissPhoneNav}
          />
        )}
        <div
          id={navId}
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
            onOpenPalette={onOpenPalette}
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
            idPrefix={idPrefix}
            onActivate={(tabId) => dispatch({ type: 'activateTab', tabId })}
            onClose={(tabId) => dispatch({ type: 'closeTab', tabId })}
          />
          <ContentView tabId={state.activeTabId} />
        </main>
      </div>
    </div>
  )
}
