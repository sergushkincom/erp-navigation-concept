import type { Mode } from './modules'
import {
  highlightedItem,
  initialNavState,
  navReducer,
  tabAndSidebarDisagree,
  type NavAction,
  type NavState,
} from './navigation'

/** Header switch: one behaviour at a time, or both screens together. */
export type ViewMode = Mode | 'compare'

export type ComparePair = {
  current: NavState
  concept: NavState
}

/**
 * The README pair: open Artikelverwaltung, then go back to the Dashboard tab.
 * Current leaves the sidebar on Artikelverwaltung. Concept follows the tab.
 */
export const COMPARE_SEED: readonly NavAction[] = [
  { type: 'clickModule', moduleId: 'artikel' },
  { type: 'clickItem', itemId: 'artikel.artikelverwaltung' },
  { type: 'activateTab', tabId: 'dashboard' },
]

export function isNavAction(action: NavAction): boolean {
  return action.type !== 'setMode'
}

/** Replay a click list in one behaviour, starting from that mode's first screen. */
export function replay(mode: Mode, actions: readonly NavAction[]): NavState {
  let state: NavState = { ...initialNavState, mode, sidebarCollapsed: false }
  for (const action of actions) {
    if (action.type === 'setMode') continue
    state = navReducer(state, action)
  }
  return state
}

export function seedComparePair(): ComparePair {
  return {
    current: replay('current', COMPARE_SEED),
    concept: replay('concept', COMPARE_SEED),
  }
}

export function pairFromActions(actions: readonly NavAction[]): ComparePair {
  const sequence = actions.length === 0 ? COMPARE_SEED : actions
  return {
    current: replay('current', sequence),
    concept: replay('concept', sequence),
  }
}

function tabIdFor(state: NavState, tabId: string, index: number): string | null {
  if (state.tabs.some((tab) => tab.id === tabId)) return tabId
  return state.tabs[index]?.id ?? null
}

/**
 * Apply one click to both screens. Tab ids can drift after a saved-view click,
 * so a missing id falls back to the same tab index on the other side.
 */
export function applyCompareAction(pair: ComparePair, action: NavAction, source: Mode): ComparePair {
  if (action.type === 'setMode') return pair

  if (action.type === 'activateTab' || action.type === 'closeTab') {
    const sourceState = pair[source]
    const index = sourceState.tabs.findIndex((tab) => tab.id === action.tabId)
    const apply = (state: NavState): NavState => {
      const tabId = tabIdFor(state, action.tabId, index)
      if (!tabId) return state
      return navReducer(state, { ...action, tabId })
    }
    return { current: apply(pair.current), concept: apply(pair.concept) }
  }

  return {
    current: navReducer(pair.current, action),
    concept: navReducer(pair.concept, action),
  }
}

export function compareShowsDisagreement(pair: ComparePair): boolean {
  return (
    tabAndSidebarDisagree(pair.current) &&
    highlightedItem(pair.current) === 'artikel.artikelverwaltung' &&
    pair.current.activeTabId === 'dashboard' &&
    highlightedItem(pair.concept) === 'dashboard' &&
    pair.concept.activeTabId === 'dashboard'
  )
}
