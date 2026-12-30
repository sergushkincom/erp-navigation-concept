/**
 * Sketch callouts for the Concept screen.
 *
 * Stroke options follow Excalidraw’s rough settings (seed, roughness, strokeWidth).
 * Excalidraw, MIT License, Copyright (c) 2020 Excalidraw.
 * https://github.com/excalidraw/excalidraw
 */

export type SketchBox = {
  x: number
  y: number
  width: number
  height: number
}

export type SketchPoint = {
  x: number
  y: number
}

export type SketchCallout = {
  id: 'sidebar' | 'tabs'
  label: string
  from: SketchPoint
  via: SketchPoint
  to: SketchPoint
  labelAt: SketchPoint
}

export const SKETCH_LABELS = {
  sidebarFollowsTab: 'sidebar follows the tab',
  oneRowOfTabs: 'one row of tabs',
} as const

export type SketchStroke = {
  seed: number
  roughness: number
  bowing: number
  stroke: string
  strokeWidth: number
  fill?: string
}

/** Same knobs Excalidraw passes through to rough: a stable seed, modest roughness, thin stroke. */
export function sketchStroke(seed: number, stroke: string, fill?: string): SketchStroke {
  return {
    seed,
    roughness: 1.15,
    bowing: 1,
    stroke,
    strokeWidth: 1.35,
    fill,
  }
}

export function boxVisible(box: SketchBox | null | undefined): box is SketchBox {
  return box != null && box.width > 8 && box.height > 8
}

export function arrowHead(from: SketchPoint, to: SketchPoint, size = 11): [SketchPoint, SketchPoint, SketchPoint] {
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  const spread = Math.PI * 0.82
  return [
    to,
    { x: to.x + Math.cos(angle + spread) * size, y: to.y + Math.sin(angle + spread) * size },
    { x: to.x + Math.cos(angle - spread) * size, y: to.y + Math.sin(angle - spread) * size },
  ]
}

function mid(a: SketchPoint, b: SketchPoint): SketchPoint {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

/**
 * Two labelled arrows for Concept: the sidebar follows the active tab, and the
 * open views sit in one row of tabs. Missing regions drop their arrow.
 */
export function sketchCallouts(boxes: {
  sidebar: SketchBox | null
  highlight: SketchBox | null
  tabbar: SketchBox | null
  activeTab: SketchBox | null
  sidebarFoot?: SketchBox | null
}): SketchCallout[] {
  const callouts: SketchCallout[] = []

  if (boxVisible(boxes.tabbar)) {
    const tabbar = boxes.tabbar
    const labelWidth = 118
    const labelX = Math.max(tabbar.x + 8, tabbar.x + tabbar.width - labelWidth - 16)
    const from = {
      x: labelX - 10,
      y: tabbar.y + tabbar.height / 2,
    }
    const covered = boxVisible(boxes.sidebar) && boxes.sidebar.x + boxes.sidebar.width > tabbar.x + 24
    const visibleLeft = covered && boxes.sidebar ? boxes.sidebar.x + boxes.sidebar.width + 10 : tabbar.x
    const to = boxVisible(boxes.activeTab) && boxes.activeTab.x + boxes.activeTab.width > visibleLeft
      ? { x: Math.max(boxes.activeTab.x + boxes.activeTab.width / 2, visibleLeft + 16), y: boxes.activeTab.y + boxes.activeTab.height - 3 }
      : { x: visibleLeft + 36, y: tabbar.y + tabbar.height - 4 }
    const via = { x: (from.x + to.x) / 2, y: tabbar.y + 8 }
    callouts.push({
      id: 'tabs',
      label: SKETCH_LABELS.oneRowOfTabs,
      from,
      via,
      to,
      labelAt: {
        x: labelX,
        y: tabbar.y + Math.max(10, (tabbar.height - 22) / 2),
      },
    })
  }

  const sidebar = boxes.sidebar
  if (boxVisible(sidebar) && (boxVisible(boxes.highlight) || boxVisible(boxes.activeTab) || boxVisible(boxes.tabbar))) {
    const target = boxVisible(boxes.highlight) ? boxes.highlight : sidebar
    const foot = boxVisible(boxes.sidebarFoot) ? boxes.sidebarFoot : null
    const labelY = foot ? foot.y + foot.height + 14 : sidebar.y + sidebar.height - 78
    const from = {
      x: sidebar.x + sidebar.width - 28,
      y: labelY - 2,
    }
    const to = {
      x: target.x + target.width - 14,
      y: target.y + target.height / 2,
    }
    const via = {
      x: sidebar.x + sidebar.width - 16,
      y: mid(from, to).y,
    }
    callouts.push({
      id: 'sidebar',
      label: SKETCH_LABELS.sidebarFollowsTab,
      from,
      via,
      to,
      labelAt: {
        x: sidebar.x + 16,
        y: labelY,
      },
    })
  }

  return callouts
}
