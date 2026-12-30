import { MODULES, type Mode, type NavModule } from './modules'

export type CommandKind = 'screen' | 'action'

/** One row the palette can run. `crumbs` is the path, leaf last. */
export type CommandTarget = {
  id: string
  label: string
  crumbs: readonly string[]
  kind: CommandKind
  shortcut?: string
}

export type PaletteContext = {
  mode: Mode
  tabCount: number
  sidebarCollapsed: boolean
  sketch: boolean
}

export type CommandMatch = {
  target: CommandTarget
  score: number
  /** Highlight indexes per crumb, parallel to `target.crumbs`. */
  indices: number[][]
}

export const RECENT_LIMIT = 5
export const RECENT_STORAGE_KEY = 'erp-nav-recent-jumps:v1'

const WORD = /[0-9a-z]/i
const COMBINING_MARK = /\p{M}/gu
/** Joins crumbs for matching. Not shown; a typed arrow is stripped from the query. */
const SEP = '\n'

/**
 * Middle of the path. Verkauf's screens all live on Aufträge. Artikel views are
 * the Übersichten list; its open records land on Stammdaten.
 */
function areaCrumb(mod: NavModule, kind: 'view' | 'record'): string {
  if (mod.id === 'verkauf') return 'Aufträge'
  if (kind === 'view') return 'Übersichten'
  if (mod.id === 'artikel' && kind === 'record') return 'Stammdaten'
  return mod.label
}

function buildTargets(): CommandTarget[] {
  const targets: CommandTarget[] = []
  for (const mod of MODULES) {
    const leafOrders = mod.view === 'auftraege'
    if (mod.children?.length) {
      targets.push({ id: mod.id, label: mod.label, crumbs: [mod.label], kind: 'screen' })
    } else if (leafOrders) {
      targets.push({ id: mod.id, label: 'Aufträge', crumbs: [mod.label, 'Aufträge'], kind: 'screen' })
    } else {
      targets.push({ id: mod.id, label: mod.label, crumbs: [mod.label], kind: 'screen' })
    }

    for (const child of mod.children ?? []) {
      if (child.disabled) continue
      targets.push({ id: child.id, label: child.label, crumbs: [mod.label, child.label], kind: 'screen' })
    }
    for (const view of mod.views ?? []) {
      if (view.disabled) continue
      const mid = areaCrumb(mod, 'view')
      targets.push({ id: view.id, label: view.label, crumbs: [mod.label, mid, view.label], kind: 'screen' })
    }
    for (const record of mod.records ?? []) {
      if (record.disabled) continue
      const mid = areaCrumb(mod, 'record')
      targets.push({ id: record.id, label: record.label, crumbs: [mod.label, mid, record.label], kind: 'screen' })
    }
  }
  return targets
}

const TARGETS: readonly CommandTarget[] = buildTargets()

export function commandTargets(): readonly CommandTarget[] {
  return TARGETS
}

function action(id: string, label: string, shortcut?: string): CommandTarget {
  return { id, label, crumbs: [label], kind: 'action', shortcut }
}

/** Actions that make sense in the current demo state. */
export function commandActions(context: PaletteContext): CommandTarget[] {
  const actions: CommandTarget[] = []
  if (context.mode !== 'current') {
    actions.push(action('action.mode.current', 'Switch to Current state', 'Alt+1'))
  }
  if (context.mode !== 'concept') {
    actions.push(action('action.mode.concept', 'Switch to Concept', 'Alt+2'))
  }
  if (context.tabCount > 1) {
    actions.push(action('action.close-tab', 'Close the active tab', 'Delete'))
  }
  if (context.mode === 'current') {
    actions.push(
      action(
        'action.toggle-sidebar',
        context.sidebarCollapsed ? 'Expand the sidebar' : 'Collapse the sidebar',
      ),
    )
  }
  actions.push(
    action(
      context.sketch ? 'action.sketch.off' : 'action.sketch.on',
      context.sketch ? 'Turn Sketch off' : 'Turn Sketch on',
      'Alt+3',
    ),
  )
  return actions
}

type Folded = { folded: string; map: number[] }

function fold(text: string): Folded {
  let folded = ''
  const map: number[] = []
  for (let i = 0; i < text.length; i++) {
    const lower = text[i]!.toLocaleLowerCase('de-DE')
    const piece = lower === 'ß' ? 'ss' : lower.normalize('NFD').replace(COMBINING_MARK, '')
    for (const ch of piece) {
      folded += ch
      map.push(i)
    }
  }
  return { folded, map }
}

/** Left-to-right subsequence. Consecutive letters and word starts score higher. */
function subsequence(haystack: string, query: string): { score: number; indices: number[] } | null {
  if (!query) return { score: 0, indices: [] }
  const indices: number[] = []
  let qi = 0
  let score = 0
  let streak = 0
  let prev = -2
  for (let i = 0; i < haystack.length && qi < query.length; i++) {
    if (haystack[i] !== query[qi]) continue
    const wordStart = i === 0 || !WORD.test(haystack[i - 1]!)
    streak = i === prev + 1 ? streak + 1 : 0
    score += 8 + streak * 6 + (wordStart ? 12 : 0)
    indices.push(i)
    prev = i
    qi++
  }
  if (qi !== query.length) return null
  return { score, indices }
}

function emptyIndices(target: CommandTarget): number[][] {
  return target.crumbs.map(() => [])
}

function highlightMap(target: CommandTarget, foldedHits: ReadonlySet<number>, map: readonly number[]): number[][] {
  const ranges: { start: number; end: number }[] = []
  let cursor = 0
  for (const crumb of target.crumbs) {
    ranges.push({ start: cursor, end: cursor + crumb.length })
    cursor += crumb.length + SEP.length
  }
  const seen = ranges.map(() => new Set<number>())
  for (const foldedIndex of foldedHits) {
    const originalIndex = map[foldedIndex]
    if (originalIndex == null) continue
    const seg = ranges.findIndex((range) => originalIndex >= range.start && originalIndex < range.end)
    if (seg === -1) continue
    seen[seg]!.add(originalIndex - ranges[seg]!.start)
  }
  return seen.map((set) => [...set].sort((a, b) => a - b))
}

export function searchCommands(targets: readonly CommandTarget[], query: string): CommandMatch[] {
  const tokens = query
    .replaceAll('→', ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => fold(token).folded)

  if (tokens.length === 0) {
    return targets.map((target) => ({ target, score: 0, indices: emptyIndices(target) }))
  }

  const matches: (CommandMatch & { order: number })[] = []
  targets.forEach((target, order) => {
    const { folded, map } = fold(target.crumbs.join(SEP))
    const foldedHits = new Set<number>()
    let score = 0
    for (const token of tokens) {
      const hit = subsequence(folded, token)
      if (!hit) return
      score += hit.score
      for (const index of hit.indices) foldedHits.add(index)
    }
    const leafStart = folded.lastIndexOf(SEP) + 1
    let leafHits = 0
    for (const index of foldedHits) if (index >= leafStart) leafHits++
    score += leafHits * 4 - folded.length * 0.15
    matches.push({ target, score, order, indices: highlightMap(target, foldedHits, map) })
  })

  matches.sort((a, b) => b.score - a.score || a.order - b.order)
  return matches.map(({ target, score, indices }) => ({ target, score, indices }))
}

export function rememberRecent(recent: readonly string[], id: string, limit = RECENT_LIMIT): string[] {
  return [id, ...recent.filter((item) => item !== id)].slice(0, limit)
}

export function readRecentIds(raw: string | null): string[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string').slice(0, RECENT_LIMIT)
  } catch {
    return []
  }
}

export type PaletteResults = {
  recent: CommandMatch[]
  actions: CommandMatch[]
  screens: CommandMatch[]
}

const DEFAULT_CONTEXT: PaletteContext = { mode: 'current', tabCount: 1, sidebarCollapsed: false, sketch: false }

/** Empty query: recent jumps, then actions, then every other screen. A query replaces that with matches. */
export function paletteResults(
  query: string,
  recentIds: readonly string[],
  context: PaletteContext = DEFAULT_CONTEXT,
): PaletteResults {
  const screensAll = commandTargets()
  const actionsAll = commandActions(context)
  if (query.trim() === '') {
    const byId = new Map(screensAll.map((target) => [target.id, target]))
    const recent: CommandMatch[] = []
    for (const id of recentIds) {
      const target = byId.get(id)
      if (!target || recent.some((match) => match.target.id === id)) continue
      recent.push({ target, score: 0, indices: emptyIndices(target) })
    }
    const shown = new Set(recent.map((match) => match.target.id))
    const screens = searchCommands(screensAll, '').filter((match) => !shown.has(match.target.id))
    const actions = searchCommands(actionsAll, '')
    return { recent, actions, screens }
  }
  return {
    recent: [],
    actions: searchCommands(actionsAll, query),
    screens: searchCommands(screensAll, query),
  }
}
