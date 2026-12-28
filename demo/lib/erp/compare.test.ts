import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  COMPARE_SEED,
  applyCompareAction,
  compareShowsDisagreement,
  pairFromActions,
  replay,
  seedComparePair,
} from './compare'
import { highlightedItem, tabAndSidebarDisagree } from './navigation'

describe('compare seed', () => {
  it('opens on the README pair: Dashboard tab, Current sidebar still on Artikelverwaltung', () => {
    const pair = seedComparePair()
    assert.equal(pair.current.activeTabId, 'dashboard')
    assert.equal(highlightedItem(pair.current), 'artikel.artikelverwaltung')
    assert.equal(tabAndSidebarDisagree(pair.current), true)
    assert.equal(pair.concept.activeTabId, 'dashboard')
    assert.equal(highlightedItem(pair.concept), 'dashboard')
    assert.equal(tabAndSidebarDisagree(pair.concept), false)
    assert.equal(compareShowsDisagreement(pair), true)
    assert.ok(pair.current.expanded.includes('artikel'))
    assert.ok(pair.concept.expanded.includes('artikel'))
  })

  it('replays an empty click list as the seed, and a real list as those clicks', () => {
    assert.equal(compareShowsDisagreement(pairFromActions([])), true)
    const opened = pairFromActions([{ type: 'clickItem', itemId: 'artikel.artikelverwaltung' }])
    assert.equal(opened.current.activeTabId, 'artikel.artikelverwaltung')
    assert.equal(opened.concept.activeTabId, 'artikel.artikelverwaltung')
  })
})

describe('compare clicks stay in sync', () => {
  it('sends the same sidebar click to both behaviours', () => {
    const start = seedComparePair()
    const next = applyCompareAction(start, { type: 'activateTab', tabId: 'artikel.artikelverwaltung' }, 'current')
    assert.equal(next.current.activeTabId, 'artikel.artikelverwaltung')
    assert.equal(next.concept.activeTabId, 'artikel.artikelverwaltung')
    assert.equal(highlightedItem(next.concept), 'artikel.artikelverwaltung')
  })

  it('falls back to the same tab index when a view swap changed the id on one side', () => {
    const pair = applyCompareAction(seedComparePair(), { type: 'clickItem', itemId: 'artikel.view.jacken' }, 'current')
    assert.notDeepEqual(
      pair.current.tabs.map((tab) => tab.id),
      pair.concept.tabs.map((tab) => tab.id),
    )
    const next = applyCompareAction(pair, { type: 'activateTab', tabId: 'dashboard' }, 'concept')
    assert.equal(next.concept.activeTabId, 'dashboard')
    assert.equal(next.current.activeTabId, next.current.tabs[0]!.id)
  })

  it('keeps COMPARE_SEED as the three clicks that make the disagreement visible', () => {
    assert.deepEqual(
      COMPARE_SEED.map((action) => action.type),
      ['clickModule', 'clickItem', 'activateTab'],
    )
  })
})
