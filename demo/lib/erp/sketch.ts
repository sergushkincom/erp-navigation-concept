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
  mark: '1' | '2'
  label: string
  from: SketchPoint
  via: SketchPoint
  to: SketchPoint
  labelAt: SketchPoint
  markAt: SketchPoint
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
  disableMultiStroke: boolean
  preserveVertices: boolean
  fill?: string
  fillStyle?: string
  fillWeight?: number
  hachureAngle?: number
  hachureGap?: number
}

/** Architect-like rough: a stable seed, slight wobble, one thin pen line. */
export function sketchStroke(seed: number, stroke: string, fill?: string): SketchStroke {
  return {
    seed,
    roughness: 0.52,
    bowing: 0.55,
    stroke,
    strokeWidth: 1.05,
    disableMultiStroke: true,
    preserveVertices: true,
    fill,
  }
}

/** Light hatch, the way Excalidraw fills a shape without a solid block of colour. */
export function sketchHatch(seed: number, stroke: string, fill: string): SketchStroke {
  return {
    ...sketchStroke(seed, stroke, fill),
    fillStyle: 'hachure',
    fillWeight: 0.45,
    hachureAngle: -41,
    hachureGap: 11,
  }
}

export function boxVisible(box: SketchBox | null | undefined): box is SketchBox {
  return box != null && box.width > 8 && box.height > 8
}

export function arrowHead(from: SketchPoint, to: SketchPoint, size = 8): [SketchPoint, SketchPoint, SketchPoint] {
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  const spread = Math.PI * 0.78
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
    const labelX = Math.max(tabbar.x + 28, tabbar.x + tabbar.width - labelWidth - 16)
    const from = {
      x: labelX - 30,
      y: tabbar.y + tabbar.height / 2,
    }
    const covered = boxVisible(boxes.sidebar) && boxes.sidebar.x + boxes.sidebar.width > tabbar.x + 24
    const visibleLeft = covered && boxes.sidebar ? boxes.sidebar.x + boxes.sidebar.width + 10 : tabbar.x
    const to =
      boxVisible(boxes.activeTab) && boxes.activeTab.x + boxes.activeTab.width > visibleLeft
        ? {
            x: Math.max(boxes.activeTab.x + boxes.activeTab.width / 2, visibleLeft + 16),
            y: boxes.activeTab.y + boxes.activeTab.height - 3,
          }
        : { x: visibleLeft + 36, y: tabbar.y + tabbar.height - 4 }
    const via = { x: (from.x + to.x) / 2, y: tabbar.y + 10 }
    callouts.push({
      id: 'tabs',
      mark: '2',
      label: SKETCH_LABELS.oneRowOfTabs,
      from,
      via,
      to,
      labelAt: {
        x: labelX,
        y: tabbar.y + Math.max(10, (tabbar.height - 22) / 2),
      },
      markAt: {
        x: labelX - 18,
        y: tabbar.y + tabbar.height / 2,
      },
    })
  }

  const sidebar = boxes.sidebar
  if (boxVisible(sidebar) && (boxVisible(boxes.highlight) || boxVisible(boxes.activeTab) || boxVisible(boxes.tabbar))) {
    const target = boxVisible(boxes.highlight) ? boxes.highlight : sidebar
    const foot = boxVisible(boxes.sidebarFoot) ? boxes.sidebarFoot : null
    const labelY = foot ? foot.y + foot.height + 16 : sidebar.y + sidebar.height - 78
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
      mark: '1',
      label: SKETCH_LABELS.sidebarFollowsTab,
      from,
      via,
      to,
      labelAt: {
        x: sidebar.x + 28,
        y: labelY,
      },
      markAt: {
        x: sidebar.x + 16,
        y: labelY + 8,
      },
    })
  }

  return callouts
}
