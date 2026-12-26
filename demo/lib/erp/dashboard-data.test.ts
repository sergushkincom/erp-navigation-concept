import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TOP_ARTIKEL, TOP_KUNDEN, UMSATZ, UMSATZ_JAHR } from './mock-data'

test('the year has twelve different months and ends with the six-month view', () => {
  assert.equal(new Set(UMSATZ_JAHR.map((m) => m.monat)).size, 12)
  assert.deepEqual(UMSATZ_JAHR.slice(-UMSATZ.length), UMSATZ)
})

test('both rankings hold five rows, largest first', () => {
  for (const rows of [TOP_KUNDEN, TOP_ARTIKEL]) {
    assert.equal(rows.length, 5)
    assert.deepEqual([...rows].sort((a, b) => b.umsatz - a.umsatz), rows)
  }
})
