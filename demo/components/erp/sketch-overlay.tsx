'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import rough from 'roughjs'
import {
  arrowHead,
  boxVisible,
  sketchCallouts,
  sketchStroke,
  type SketchBox,
  type SketchCallout,
} from '@/lib/erp/sketch'

type Frame = { id: string; seed: number; box: SketchBox }

function readBox(root: DOMRect, el: Element | null): SketchBox | null {
  if (!el) return null
  const rect = el.getBoundingClientRect()
  return {
    x: rect.left - root.left,
    y: rect.top - root.top,
    width: rect.width,
    height: rect.height,
  }
}

function inkColor(node: HTMLElement): string {
  return getComputedStyle(node).color || '#1f2933'
}

function drawScene(
  svg: SVGSVGElement,
  frames: Frame[],
  callouts: SketchCallout[],
  stroke: string,
) {
  while (svg.firstChild) svg.removeChild(svg.firstChild)
  const rc = rough.svg(svg)

  for (const frame of frames) {
    if (!boxVisible(frame.box)) continue
    const pad = 5
    svg.appendChild(
      rc.rectangle(frame.box.x + pad, frame.box.y + pad, Math.max(frame.box.width - pad * 2, 4), Math.max(frame.box.height - pad * 2, 4), {
        ...sketchStroke(frame.seed, stroke),
        fill: 'none',
      }),
    )
  }

  callouts.forEach((callout, index) => {
    const options = sketchStroke(21 + index * 7, stroke)
    svg.appendChild(
      rc.curve(
        [
          [callout.from.x, callout.from.y],
          [callout.via.x, callout.via.y],
          [callout.to.x, callout.to.y],
        ],
        options,
      ),
    )
    const head = arrowHead(callout.via, callout.to)
    svg.appendChild(
      rc.polygon(
        head.map((point) => [point.x, point.y]),
        { ...options, fill: stroke, fillStyle: 'solid' },
      ),
    )
  })
}

/**
 * Hand-drawn frames and labelled arrows over the Concept workspace.
 * The overlay ignores pointer events so the real controls stay usable.
 * Reduced motion is handled in CSS: the overlay appears at once.
 */
export function SketchOverlay({ active, watch }: { active: boolean; watch: string }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [callouts, setCallouts] = useState<SketchCallout[]>([])
  const [size, setSize] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    if (!active) {
      setCallouts([])
      return
    }
    const root = rootRef.current
    const svg = svgRef.current
    const host = root?.parentElement
    if (!root || !svg || !host) return

    let frame = 0
    const paint = () => {
      const hostBox = host.getBoundingClientRect()
      setSize({ width: hostBox.width, height: hostBox.height })
      svg.setAttribute('viewBox', `0 0 ${hostBox.width} ${hostBox.height}`)
      svg.setAttribute('width', String(hostBox.width))
      svg.setAttribute('height', String(hostBox.height))

      const sidebar = readBox(hostBox, host.querySelector('[data-flip="sidebar"]'))
      const inner = readBox(hostBox, host.querySelector('[data-sketch="inner"]'))
      const tabbar = readBox(hostBox, host.querySelector('[data-flip="tabbar"]'))
      const content = readBox(hostBox, host.querySelector('[data-flip="content"]'))
      const highlight = readBox(hostBox, host.querySelector('[data-flip="sidebar"] [aria-current="page"]'))
      const activeTab = readBox(hostBox, host.querySelector('[role="tab"][aria-selected="true"]'))
      const sidebarItems = host.querySelectorAll('[data-flip="sidebar"] li')
      const sidebarFoot = readBox(hostBox, sidebarItems.item(sidebarItems.length - 1))

      const frames: Frame[] = [
        { id: 'sidebar', seed: 11, box: sidebar ?? { x: 0, y: 0, width: 0, height: 0 } },
        { id: 'inner', seed: 19, box: inner ?? { x: 0, y: 0, width: 0, height: 0 } },
        { id: 'tabbar', seed: 29, box: tabbar ?? { x: 0, y: 0, width: 0, height: 0 } },
        { id: 'content', seed: 37, box: content ?? { x: 0, y: 0, width: 0, height: 0 } },
      ]
      const next = sketchCallouts({ sidebar, highlight, tabbar, activeTab, sidebarFoot })
      drawScene(svg, frames, next, inkColor(root))
      setCallouts(next)
    }

    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(paint)
    }

    paint()
    const observer = new ResizeObserver(schedule)
    observer.observe(host)
    host.querySelectorAll('[data-flip], [data-sketch="inner"], [role="tab"]').forEach((el) => observer.observe(el))
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [active, watch])

  if (!active) return null

  return (
    <div
      ref={rootRef}
      className="sketch-overlay pointer-events-none absolute inset-0 z-50 overflow-visible text-foreground"
    >
      <svg
        ref={svgRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        width={size.width}
        height={size.height}
      />
      {callouts.map((callout) => (
        <p
          key={callout.id}
          className="sketch-label absolute text-[17px] leading-tight text-foreground"
          style={{ left: callout.labelAt.x, top: callout.labelAt.y }}
        >
          {callout.label}
        </p>
      ))}
    </div>
  )
}
