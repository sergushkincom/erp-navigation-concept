import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  commandActions,
  commandTargets,
  paletteResults,
  readRecentIds,
  rememberRecent,
  searchCommands,
} from './command-palette'
import { isItemDisabled } from './modules'
import { initialNavState, navReducer } from './navigation'

function target(id: string) {
  const found = commandTargets().find((item) => item.id === id)
  assert.ok(found, id)
  return found
}

describe('command catalog', () => {
  it('builds a breadcrumb for every screen that can actually open', () => {
    const ids = commandTargets().map((item) => item.id)
    assert.deepEqual(target('verkauf.view.alle').crumbs, ['Verkauf', 'Aufträge', 'Alle Aufträge'])
    assert.deepEqual(target('artikel.view.jacken').crumbs, [
      'Artikel',
      'Übersichten',
      'Jacken mit niedrigem Bestand',
    ])
    assert.deepEqual(target('artikel.record.wanderjacke').crumbs, [
      'Artikel',
      'Stammdaten',
      'Wanderjacke Fjellrygg',
    ])
    assert.deepEqual(target('verkauf').crumbs, ['Verkauf', 'Aufträge'])
    assert.deepEqual(target('dashboard').crumbs, ['Dashboard'])
    assert.equal(ids.includes('artikel.stammdaten'), false)
    assert.equal(ids.includes('artikel.importe'), false)
    for (const item of commandTargets()) assert.equal(isItemDisabled(item.id), false)
  })
})

describe('fuzzy search', () => {
  it('marks the matched letters and ignores case and umlauts', () => {
    const jacken = searchCommands(commandTargets(), 'JaCkEn').find((match) => match.target.id === 'artikel.view.jacken')
    assert.ok(jacken)
    assert.deepEqual(jacken.indices[2].slice(0, 6), [0, 1, 2, 3, 4, 5])

    const views = searchCommands(commandTargets(), 'ubersichten')
    assert.ok(views.some((match) => match.target.crumbs[1] === 'Übersichten'))
    const first = views[0]!
    assert.deepEqual(first.indices[1], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })

  it('matches words spread across the path and ranks the leaf higher', () => {
    const matches = searchCommands(commandTargets(), 'verkauf alle')
    assert.equal(matches[0]?.target.id, 'verkauf.view.alle')
    assert.ok(matches.every((match) => match.target.crumbs[0] === 'Verkauf'))

    const artikel = searchCommands(commandTargets(), 'artikel')
    assert.equal(artikel[0]?.target.id, 'artikel')
  })

  it('accepts a pasted path and returns nothing when the letters are not there', () => {
    const pasted = searchCommands(commandTargets(), 'Verkauf → Aufträge → Bezahlt')
    assert.equal(pasted[0]?.target.id, 'verkauf.view.bezahlt')
    assert.deepEqual(searchCommands(commandTargets(), 'xyzzy'), [])
    assert.equal(searchCommands(commandTargets(), '   ').length, commandTargets().length)
  })
})

describe('recent jumps', () => {
  it('puts the latest id first and drops the oldest past five', () => {
    assert.deepEqual(rememberRecent(['a', 'b'], 'b'), ['b', 'a'])
    assert.deepEqual(rememberRecent(['a', 'b', 'c', 'd', 'e'], 'f'), ['f', 'a', 'b', 'c', 'd'])
  })

  it('shows recent rows only while the query is empty, and ignores junk in storage', () => {
    const empty = paletteResults('', ['verkauf.view.bezahlt', 'missing', 'dashboard'])
    assert.deepEqual(
      empty.recent.map((match) => match.target.id),
      ['verkauf.view.bezahlt', 'dashboard'],
    )
    assert.equal(
      empty.screens.some((match) => match.target.id === 'dashboard'),
      false,
    )
    assert.equal(paletteResults('bezahlt', ['dashboard']).recent.length, 0)
    assert.deepEqual(readRecentIds('["dashboard", 4, "artikel"]'), ['dashboard', 'artikel'])
    assert.deepEqual(readRecentIds('nope'), [])
    assert.deepEqual(readRecentIds(null), [])
  })
})

describe('palette actions', () => {
  it('lists the mode switch, close tab, and sidebar actions that apply now', () => {
    const current = commandActions({ mode: 'current', view: 'current', tabCount: 1, sidebarCollapsed: false }).map((item) => item.id)
    assert.deepEqual(current, ['action.mode.concept', 'action.mode.compare', 'action.toggle-sidebar'])

    const concept = commandActions({ mode: 'concept', view: 'concept', tabCount: 3, sidebarCollapsed: false }).map((item) => item.id)
    assert.deepEqual(concept, ['action.mode.current', 'action.mode.compare', 'action.close-tab'])

    const compare = commandActions({ mode: 'current', view: 'compare', tabCount: 2, sidebarCollapsed: false }).map((item) => item.id)
    assert.deepEqual(compare, ['action.mode.current', 'action.mode.concept', 'action.close-tab'])
  })

  it('finds an action by name and keeps screens in their own group', () => {
    const results = paletteResults('concept', [], { mode: 'current', view: 'current', tabCount: 2, sidebarCollapsed: false })
    assert.equal(results.actions[0]?.target.id, 'action.mode.concept')
    assert.equal(
      results.screens.some((match) => match.target.kind === 'action'),
      false,
    )
    assert.equal(
      paletteResults('', [], { mode: 'current', view: 'current', tabCount: 1, sidebarCollapsed: true }).actions[2]?.target.label,
      'Expand the sidebar',
    )
  })
})

describe('jumpTo', () => {
  it('opens a saved view inside the active tab in Current, and a new tab in Concept', () => {
    const current = navReducer(initialNavState, { type: 'jumpTo', itemId: 'artikel.view.jacken' })
    assert.equal(current.mode, 'current')
    assert.equal(current.activeTabId, 'artikel.view.jacken')
    assert.deepEqual(
      current.tabs.map((tab) => tab.id),
      ['artikel.view.jacken'],
    )
    assert.equal(current.lastClicked, 'artikel.view.jacken')
    assert.ok(current.expanded.includes('artikel'))

    const concept = navReducer(
      { ...initialNavState, mode: 'concept' },
      { type: 'jumpTo', itemId: 'verkauf.view.ohne-rechnung' },
    )
    assert.equal(concept.activeTabId, 'verkauf.view.ohne-rechnung')
    assert.deepEqual(
      concept.tabs.map((tab) => tab.id),
      ['dashboard', 'verkauf.view.ohne-rechnung'],
    )
  })

  it('gives a record its own tab in Concept and opens a module that would only expand on click', () => {
    const record = navReducer(
      { ...initialNavState, mode: 'concept' },
      { type: 'jumpTo', itemId: 'artikel.record.wanderjacke' },
    )
    assert.equal(record.activeTabId, 'artikel.record.wanderjacke')
    assert.equal(record.tabs.length, 2)

    const module = navReducer(initialNavState, { type: 'jumpTo', itemId: 'artikel' })
    assert.equal(module.activeTabId, 'artikel')
    assert.ok(module.tabs.some((tab) => tab.id === 'artikel'))
    assert.ok(module.expanded.includes('artikel'))
  })

  it('does nothing for a disabled or unknown id', () => {
    assert.equal(navReducer(initialNavState, { type: 'jumpTo', itemId: 'artikel.stammdaten' }), initialNavState)
    assert.equal(navReducer(initialNavState, { type: 'jumpTo', itemId: 'nope' }), initialNavState)
  })
})
