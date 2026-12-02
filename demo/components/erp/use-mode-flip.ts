'use client'

import { useLayoutEffect, useRef } from 'react'
import type { Mode } from '@/lib/erp/modules'

/**
 * FLIP (First, Last, Invert, Play) for the Current / Concept switch.
 *
 * The shell used to jump: the sidebar, the tab bar and the content appeared
 * at their new boxes in one frame. We remember where those boxes were, let
 * React commit the new layout, then play the difference so the move itself
 * is visible.
 *
 * The sidebar's width is what shifts the row. Inverting that width and
 * playing it back carries the tab bar and the content with it, because they
 * share the flex row. Each tab plays its own width too: a Concept label is
 * longer than the module name, and a width of `auto` will not transition
 * by itself.
 *
 * Technique: Paul Lewis, https://aerotwist.com/blog/flip-your-animations/
 * Timing follows Emil Kowalski's notes — short, ease-out, no bounce on layout:
 * https://github.com/emilkowalski/skills (MIT). Same 300ms curve as the tab
 * open and the sidebar highlight. Reduced motion skips the play.
 */

const FLIP_MS = 300
const FLIP_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

type Box = { left: number; top: number; width: number; height: number }

type Snapshot = {
  sidebar?: Box
  tabbar?: Box
  content?: Box
  tabs: Map<string, Box>
}

function readBox(el: Element): Box {
  const rect = el.getBoundingClientRect()
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
}

function measure(root: HTMLElement): Snapshot {
  const snapshot: Snapshot = { tabs: new Map() }
  const sidebar = root.querySelector('[data-flip="sidebar"]')
  const tabbar = root.querySelector('[data-flip="tabbar"]')
  const content = root.querySelector('[data-flip="content"]')
  if (sidebar) snapshot.sidebar = readBox(sidebar)
  if (tabbar) snapshot.tabbar = readBox(tabbar)
  if (content) snapshot.content = readBox(content)
  root.querySelectorAll<HTMLElement>('[data-flip-tab]').forEach((el) => {
    const id = el.dataset.flipTab
    if (id) snapshot.tabs.set(id, readBox(el))
  })
  return snapshot
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function isPlaying(el: HTMLElement) {
  return el.dataset.flipRun != null && el.dataset.flipRun !== 'settling'
}

/** Layout width after any in-flight play is cleared. `from` is where it looks now. */
function liveWidth(el: HTMLElement, stored: number): { from: number; to: number } {
  const playing = isPlaying(el)
  const visual = el.getBoundingClientRect().width
  if (playing) {
    el.dataset.flipRun = 'settling'
    el.style.removeProperty('transition')
    el.style.removeProperty('width')
    el.style.transition = 'none'
    el.style.width = ''
    const menu = el.querySelector<HTMLElement>('[data-flip-menu]')
    if (menu) menu.style.width = ''
  }
  // Tabs can be held at the previous pixel width by the enter animation.
  // max-content is the width the label actually wants.
  const locked = el.style.width
  if (el.hasAttribute('data-flip-tab')) {
    el.style.width = 'max-content'
  }
  const to = el.getBoundingClientRect().width
  if (el.hasAttribute('data-flip-tab')) el.style.width = locked
  return { from: playing ? visual : stored, to }
}

function playWidth(el: HTMLElement, from: number, to: number, onDone: () => void) {
  const run = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  const menu = el.querySelector<HTMLElement>('[data-flip-menu]')
  el.dataset.flipRun = run
  // Lock the menu at its final width so a growing column reveals it, instead
  // of squashing the labels into the old column.
  if (menu) menu.style.width = `${to}px`
  // The tab shell writes `width: auto` again after this effect (the enter
  // animation's resting value). A transition cannot interpolate `auto`, so
  // re-apply the pixel play once that write has landed. `important` keeps a
  // plain `width: auto` from winning if it arrives later.
  const arm = () => {
    if (el.dataset.flipRun !== run) return
    el.style.setProperty('transition', 'none', 'important')
    el.style.setProperty('width', `${from}px`, 'important')
    // Commit the inverted width before the transition, or it would start at
    // the new size and the play would be invisible.
    el.getBoundingClientRect()
    el.style.setProperty('transition', `width ${FLIP_MS}ms ${FLIP_EASE}`, 'important')
    el.style.setProperty('width', `${to}px`, 'important')
  }
  arm()
  queueMicrotask(arm)

  let closed = false
  const close = () => {
    if (closed || el.dataset.flipRun !== run) return
    closed = true
    el.style.removeProperty('transition')
    el.style.removeProperty('width')
    delete el.dataset.flipRun
    if (menu) menu.style.width = ''
    onDone()
  }
  const onEnd = (event: TransitionEvent) => {
    if (event.target !== el || event.propertyName !== 'width') return
    // Re-arming the play cancels the first transition. That event's elapsed
    // time is ~0; the real ending is the full duration.
    if (event.elapsedTime < (FLIP_MS - 40) / 1000) return
    el.removeEventListener('transitionend', onEnd)
    close()
  }
  el.addEventListener('transitionend', onEnd)
  window.setTimeout(close, FLIP_MS + 50)
}

/** Translate a region the sidebar width did not already move. No scale, so type stays sharp. */
function playShift(el: HTMLElement, first: Box, last: Box, onDone: () => void) {
  const dx = first.left - last.left
  const dy = first.top - last.top
  el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0px, 0px)' }], {
    duration: FLIP_MS,
    easing: FLIP_EASE,
    fill: 'backwards',
  }).onfinish = () => onDone()
}

function needsShift(first: Box | undefined, last: Box | undefined) {
  if (!first || !last) return false
  return Math.abs(first.left - last.left) >= 1 || Math.abs(first.top - last.top) >= 1 || Math.abs(first.width - last.width) >= 1
}

export function useModeFlip(mode: Mode) {
  const ref = useRef<HTMLDivElement>(null)
  const modeRef = useRef<Mode | null>(null)
  const snapshotRef = useRef<Snapshot | null>(null)
  const playingRef = useRef(0)

  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return

    const previousMode = modeRef.current
    modeRef.current = mode
    const snapshot = snapshotRef.current
    const modeChanged = previousMode !== null && previousMode !== mode

    if (modeChanged && snapshot && !prefersReducedMotion()) {
      const sidebar = root.querySelector<HTMLElement>('[data-flip="sidebar"]')
      const tabbar = root.querySelector<HTMLElement>('[data-flip="tabbar"]')
      const content = root.querySelector<HTMLElement>('[data-flip="content"]')
      const tabs = [...root.querySelectorAll<HTMLElement>('[data-flip-tab]')]

      const sidebarMove = sidebar && snapshot.sidebar ? liveWidth(sidebar, snapshot.sidebar.width) : null
      const tabMoves = tabs.map((el) => {
        const id = el.dataset.flipTab
        const stored = id ? snapshot.tabs.get(id) : undefined
        return stored ? { el, ...liveWidth(el, stored.width) } : null
      })
      // Read the committed boxes before any invert, so a region the sidebar
      // width does not explain can still travel from where it was.
      const last = measure(root)
      const sidebarDx = sidebarMove ? sidebarMove.to - sidebarMove.from : 0

      let pending = 0
      const done = () => {
        pending -= 1
        playingRef.current = Math.max(0, pending)
        if (pending <= 0) snapshotRef.current = measure(root)
      }
      const track = (start: () => void) => {
        pending += 1
        playingRef.current = pending
        start()
      }

      if (sidebar && sidebarMove && Math.abs(sidebarDx) >= 1) {
        track(() => playWidth(sidebar, sidebarMove.from, sidebarMove.to, done))
      }
      for (const move of tabMoves) {
        if (!move || Math.abs(move.from - move.to) < 1) continue
        track(() => playWidth(move.el, move.from, move.to, done))
      }
      // The sidebar play already slides these. A second transform would
      // double the move. Only play a leftover shift.
      if (Math.abs(sidebarDx) < 1) {
        if (tabbar && needsShift(snapshot.tabbar, last.tabbar)) {
          track(() => playShift(tabbar, snapshot.tabbar!, last.tabbar!, done))
        }
        if (content && needsShift(snapshot.content, last.content)) {
          track(() => playShift(content, snapshot.content!, last.content!, done))
        }
      }

      if (pending === 0) snapshotRef.current = last
    } else if (playingRef.current === 0) {
      snapshotRef.current = measure(root)
    }

    const ro = new ResizeObserver(() => {
      if (playingRef.current === 0) snapshotRef.current = measure(root)
    })
    const watch = () => {
      root.querySelectorAll<HTMLElement>('[data-flip], [data-flip-tab]').forEach((el) => ro.observe(el))
    }
    watch()
    const mo = new MutationObserver(watch)
    mo.observe(root, { childList: true, subtree: true })
    return () => {
      ro.disconnect()
      mo.disconnect()
    }
  }, [mode])

  return ref
}
