'use client'

import {
  Archive,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  CreditCard,
  LayoutDashboard,
  LayoutGrid,
  Package,
  PieChart,
  Puzzle,
  Search,
  ShoppingBag,
  ShoppingCart,
  Truck,
  Undo2,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react'
import { MODULES, moduleOf, type Mode } from '@/lib/erp/modules'
import { cn } from '@/lib/utils'
import { DisagreementMarker, TAB_SIDEBAR_DISAGREEMENT_LABEL } from './disagreement-marker'
import { useSlidingIndicator } from './use-sliding-indicator'

type IconType = React.ComponentType<{ className?: string }>

const ICONS: Record<string, IconType> = {
  dashboard: LayoutDashboard,
  artikel: Package,
  verkauf: ShoppingCart,
  zahlungen: CreditCard,
}

/**
 * Observation 10: the collapsed rail shows a DIFFERENT, longer menu than the
 * expanded sidebar. Only some entries correspond to the four modules; the rest
 * lead nowhere and the sub-items are not reachable at all.
 */
const RAIL: { id: string; label: string; icon: IconType; moduleId?: string }[] = [
  { id: 'r-dashboard', label: 'Dashboard', icon: LayoutDashboard, moduleId: 'dashboard' },
  { id: 'r-artikel', label: 'Artikel', icon: Package, moduleId: 'artikel' },
  { id: 'r-verkauf', label: 'Verkauf', icon: ShoppingCart, moduleId: 'verkauf' },
  { id: 'r-lager', label: 'Lager', icon: Archive },
  { id: 'r-kunden', label: 'Kunden', icon: Users },
  { id: 'r-einkauf', label: 'Einkauf', icon: ShoppingBag },
  { id: 'r-zahlungen', label: 'Zahlungen', icon: Wallet, moduleId: 'zahlungen' },
  { id: 'r-versand', label: 'Versand', icon: Truck },
  { id: 'r-retouren', label: 'Retouren', icon: Undo2 },
  { id: 'r-apps', label: 'Apps', icon: LayoutGrid },
  { id: 'r-berichte', label: 'Berichte', icon: PieChart },
  { id: 'r-benutzer', label: 'Benutzer', icon: UserCog },
  { id: 'r-hilfe', label: 'Hilfe', icon: CircleHelp },
  { id: 'r-support', label: 'Support', icon: CircleHelp },
  { id: 'r-plugins', label: 'Plugins', icon: Puzzle },
]

type Props = {
  mode: Mode
  expanded: string[]
  highlighted: string | null
  collapsed: boolean
  /** Current state only. Ignored in Concept, where the tab is the source of truth. */
  disagree: boolean
  onToggleCollapse: () => void
  onClickModule: (moduleId: string) => void
  onClickChevron: (moduleId: string) => void
  onClickItem: (itemId: string) => void
  onOpenPalette: () => void
  shortcutLabel: string
}

const focusRing =
  'outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function Sidebar({
  mode,
  expanded,
  highlighted,
  collapsed,
  disagree,
  onToggleCollapse,
  onClickModule,
  onClickChevron,
  onClickItem,
  onOpenPalette,
  shortcutLabel,
}: Props) {
  const showCollapseControl = mode === 'current'
  const showDisagreement = mode === 'current' && disagree
  const { ref: navRef, box } = useSlidingIndicator<HTMLElement>([highlighted, expanded.join(','), mode, collapsed])
  const isCollapsed = showCollapseControl && collapsed

  /* ---------------------------------------------------------------- */
  /* Collapsed icon rail (current state only)                          */
  /* ---------------------------------------------------------------- */
  if (isCollapsed) {
    const highlightedModuleId = highlighted ? moduleOf(highlighted).id : null

    return (
      <div data-flip="sidebar" className="relative w-16 min-w-0 shrink-0 self-stretch bg-sidebar max-md:h-auto max-md:w-full">
        {/* Clip the menu to the shell. The mode switch plays the shell width and keeps the menu at its final width, so the labels are revealed rather than squashed. On a phone the drawer is the clip, and the menu stays in flow so it has a height. */}
        <div className="absolute inset-0 overflow-hidden max-md:static max-md:overflow-visible">
          <nav data-flip-menu aria-label="Module (eingeklappt)" className="flex h-full w-full flex-col bg-sidebar max-md:h-auto">
        <div className="flex h-14 items-center justify-center">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Seitenleiste ausklappen"
            aria-expanded={false}
            className={cn(
              'flex size-8 items-center justify-center rounded-lg border border-border bg-card text-foreground shadow-xs hover:bg-secondary',
              focusRing,
            )}
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <ul className="flex flex-col items-center gap-1 px-2 pb-2">
          {RAIL.map((entry) => {
            const Icon = entry.icon
            const active = entry.moduleId != null && entry.moduleId === highlightedModuleId
            const marked = active && showDisagreement
            const accessibleLabel = marked ? `${entry.label}. ${TAB_SIDEBAR_DISAGREEMENT_LABEL}` : entry.label
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  title={accessibleLabel}
                  aria-label={accessibleLabel}
                  aria-current={active ? 'page' : undefined}
                  onClick={entry.moduleId ? () => onClickModule(entry.moduleId!) : undefined}
                  className={cn(
                    'relative flex size-10 items-center justify-center rounded-xl',
                    focusRing,
                    active
                      ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                      : 'text-sidebar-foreground hover:bg-sidebar-accent',
                  )}
                >
                  <Icon className="size-[18px]" />
                  {marked && <DisagreementMarker className="absolute top-1 right-1" />}
                </button>
              </li>
            )
          })}
        </ul>
          </nav>
        </div>
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-px bg-sidebar-border max-md:hidden" />
      </div>
    )
  }

  /* ---------------------------------------------------------------- */
  /* Expanded sidebar                                                  */
  /* ---------------------------------------------------------------- */
  return (
    <div data-flip="sidebar" className="relative w-64 min-w-0 shrink-0 self-stretch bg-sidebar max-md:h-auto max-md:w-full">
      <div className="absolute inset-0 overflow-hidden max-md:static max-md:overflow-visible">
        <nav ref={navRef} data-flip-menu aria-label="Module" className="relative flex h-full w-full flex-col bg-sidebar max-md:h-auto">
      {/* One highlight that slides to the highlighted row. In Concept it follows the active tab; in
          Current state it stays where the sidebar last was, which is observation 7. */}
      {box && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-0 rounded-md bg-sidebar-primary motion-safe:transition-[transform,width,height] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.2,0.8,0.2,1)]"
          style={{ transform: `translate(${box.left}px, ${box.top}px)`, width: box.width, height: box.height }}
        />
      )}
      {/* Opens the same jump palette as ⌘K. */}
      <div className="flex items-center gap-2 px-4 pb-1 pt-4 max-md:pr-12">
        <button
          type="button"
          onClick={onOpenPalette}
          aria-keyshortcuts="Meta+K Control+K /"
          className={cn(
            'flex h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground',
            focusRing,
          )}
        >
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">Suchen</span>
          <kbd className="rounded border border-sidebar-border bg-card px-1.5 py-px text-[10px] font-medium text-muted-foreground">
            {shortcutLabel}
          </kbd>
        </button>
      </div>

      <ul className="relative z-10 flex flex-col gap-0.5 p-2">
        {MODULES.map((mod) => {
          const Icon = ICONS[mod.id]
          const isOpen = expanded.includes(mod.id)
          const ownsHighlight = highlighted != null && moduleOf(highlighted).id === mod.id
          const visibleChildHighlighted = isOpen && (mod.children?.some((c) => c.id === highlighted) ?? false)
          // The module row carries the highlight unless a visible sub-module does. Saved views and
          // records live in the inner sidebar, so their module is what lights up here.
          const isHighlighted = ownsHighlight && !visibleChildHighlighted
          const marked = isHighlighted && showDisagreement
          const Chevron = isOpen ? ChevronDown : ChevronRight

          return (
            <li key={mod.id} className="flex flex-col gap-0.5">
              <div
                data-indicator-target={isHighlighted ? '' : undefined}
                className={cn(
                  'group relative z-10 flex h-9 items-center rounded-md text-sm font-medium transition-colors',
                  isHighlighted
                    ? 'text-sidebar-primary-foreground'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent',
                )}
              >
                <button
                  type="button"
                  onClick={() => onClickModule(mod.id)}
                  aria-current={isHighlighted ? 'page' : undefined}
                  title={marked ? TAB_SIDEBAR_DISAGREEMENT_LABEL : undefined}
                  className={cn('flex h-full min-w-0 flex-1 items-center gap-2.5 pl-3 pr-2 text-left', focusRing)}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{mod.label}</span>
                  {marked && <DisagreementMarker />}
                </button>

                {mod.children &&
                  (mode === 'concept' ? (
                    <button
                      type="button"
                      onClick={() => onClickChevron(mod.id)}
                      aria-label={isOpen ? `${mod.label} einklappen` : `${mod.label} ausklappen`}
                      aria-expanded={isOpen}
                      className={cn(
                        'mr-1 flex size-7 shrink-0 items-center justify-center rounded-md',
                        focusRing,
                        isHighlighted
                          ? 'text-sidebar-primary-foreground hover:bg-sidebar-primary-foreground/10'
                          : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground',
                      )}
                    >
                      <Chevron className="size-4" />
                    </button>
                  ) : (
                    <Chevron
                      aria-hidden="true"
                      className={cn(
                        'mr-3 size-4 shrink-0',
                        isHighlighted ? 'text-sidebar-primary-foreground' : 'text-muted-foreground',
                      )}
                    />
                  ))}
              </div>

              {mod.children && isOpen && (
                <ul className="ml-3 flex flex-col gap-0.5 border-l border-sidebar-border pl-2">
                  {mod.children.map((child) => {
                    const active = highlighted === child.id
                    const marked = active && showDisagreement
                    // Prototype limitation (both modes): unwired sub-items are inert — no tab, no narration.
                    if (child.disabled) {
                      return (
                        <li key={child.id}>
                          <button
                            type="button"
                            disabled
                            aria-disabled="true"
                            className="flex h-9 w-full cursor-default items-center rounded-md px-3 text-left text-[13px] font-normal text-muted-foreground/60"
                          >
                            <span className="truncate">{child.label}</span>
                          </button>
                        </li>
                      )
                    }
                    return (
                      <li key={child.id}>
                        <button
                          type="button"
                          onClick={() => onClickItem(child.id)}
                          aria-current={active ? 'page' : undefined}
                          title={marked ? TAB_SIDEBAR_DISAGREEMENT_LABEL : undefined}
                          data-indicator-target={active ? '' : undefined}
                          className={cn(
                            'relative z-10 flex h-9 w-full items-center gap-2 rounded-md px-3 text-left text-[13px] font-normal transition-colors',
                            focusRing,
                            active
                              ? 'text-sidebar-primary-foreground'
                              : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground',
                          )}
                        >
                          <span className="min-w-0 flex-1 truncate">{child.label}</span>
                          {marked && <DisagreementMarker />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
        </nav>
      </div>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-px bg-sidebar-border max-md:hidden" />
      {showCollapseControl && (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Seitenleiste einklappen"
          aria-expanded={true}
          className={cn(
            'absolute -right-4 top-5 z-20 flex size-8 items-center justify-center rounded-lg border border-border bg-card text-foreground shadow-xs hover:bg-secondary max-md:right-2 max-md:top-3',
            focusRing,
          )}
        >
          <ChevronLeft className="size-4" />
        </button>
      )}
    </div>
  )
}
