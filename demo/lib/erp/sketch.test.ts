import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { arrowHead, sketchCallouts, sketchStroke, SKETCH_LABELS } from './sketch'

const sidebar = { x: 0, y: 0, width: 256, height: 640 }
const highlight = { x: 8, y: 120, width: 240, height: 36 }
const tabbar = { x: 256, y: 0, width: 900, height: 56 }
const activeTab = { x: 272, y: 8, width: 140, height: 48 }

describe('sketch callouts', () => {
  it('labels the sidebar and the tab row on a Concept layout', () => {
    const callouts = sketchCallouts({ sidebar, highlight, tabbar, activeTab })
    assert.deepEqual(
      callouts.map((item) => item.label),
      [SKETCH_LABELS.oneRowOfTabs, SKETCH_LABELS.sidebarFollowsTab],
    )
    assert.equal(callouts[0]?.label, 'one row of tabs')
    assert.equal(callouts[1]?.label, 'sidebar follows the tab')
  })

  it('drops the sidebar arrow when the sidebar is not on screen', () => {
    const callouts = sketchCallouts({
      sidebar: { x: 0, y: 0, width: 0, height: 0 },
      highlight: null,
      tabbar,
      activeTab,
    })
    assert.deepEqual(
      callouts.map((item) => item.id),
      ['tabs'],
    )
  })

  it('returns nothing when there is no tab bar and no sidebar', () => {
    assert.deepEqual(sketchCallouts({ sidebar: null, highlight: null, tabbar: null, activeTab: null }), [])
  })
})

describe('sketch stroke', () => {
  it('keeps a stable seed and a thin rough line', () => {
    const stroke = sketchStroke(7, '#1f2933')
    assert.equal(stroke.seed, 7)
    assert.equal(stroke.stroke, '#1f2933')
    assert.ok(stroke.roughness < 1)
    assert.equal(stroke.disableMultiStroke, true)
    assert.ok(stroke.strokeWidth < 1.2)
  })

  it('builds a three-point arrowhead that ends on the target', () => {
    const head = arrowHead({ x: 0, y: 0 }, { x: 40, y: 0 })
    assert.equal(head[0].x, 40)
    assert.equal(head[0].y, 0)
    assert.equal(head.length, 3)
  })
})
