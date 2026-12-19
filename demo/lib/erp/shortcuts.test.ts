import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isApplePlatform, isModK, modKLabel, neighbourId, wrapIndex } from './shortcuts'

describe('shortcut labels', () => {
  it('shows ⌘K on Apple platforms and Ctrl+K elsewhere', () => {
    assert.equal(isApplePlatform('MacIntel', 'Mozilla/5.0'), true)
    assert.equal(isApplePlatform('Win32', 'Mozilla/5.0 (Windows NT 10.0)'), false)
    assert.equal(modKLabel(true), '⌘K')
    assert.equal(modKLabel(false), 'Ctrl+K')
  })
})

describe('isModK', () => {
  it('matches Meta+K and Ctrl+K, and ignores repeats', () => {
    assert.equal(isModK({ key: 'k', metaKey: true, ctrlKey: false, altKey: false, shiftKey: false, repeat: false, isComposing: false } as KeyboardEvent), true)
    assert.equal(isModK({ key: 'K', metaKey: false, ctrlKey: true, altKey: false, shiftKey: false, repeat: false, isComposing: false } as KeyboardEvent), true)
    assert.equal(isModK({ key: 'k', metaKey: true, ctrlKey: false, altKey: false, shiftKey: false, repeat: true, isComposing: false } as KeyboardEvent), false)
    assert.equal(isModK({ key: 'k', metaKey: true, ctrlKey: false, altKey: false, shiftKey: true, repeat: false, isComposing: false } as KeyboardEvent), false)
  })
})

describe('wrap and neighbour', () => {
  it('wraps the palette highlight and the open tabs', () => {
    assert.equal(wrapIndex(0, -1, 4), 3)
    assert.equal(wrapIndex(3, 1, 4), 0)
    assert.equal(neighbourId(['dashboard', 'artikel'], 'dashboard', 1), 'artikel')
    assert.equal(neighbourId(['dashboard', 'artikel'], 'dashboard', -1), 'artikel')
    assert.equal(neighbourId([], 'dashboard', 1), null)
  })
})
