'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import rough from 'roughjs'
import {
  arrowHead,
  boxVisible,
  sketchCallouts,
  sketchHatch,
  sketchStroke,
  type SketchBox,
  type SketchCallout,
} from '@/lib/erp/sketch'

type Frame = { id: string; seed: number; box: SketchBox; hatch?: boolean; accent?: boolean }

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

function token(node: Element, name: string, fallback: string): string {
  const value = getComputedStyle(node).getPropertyValue(name).trim()
  return value || fallback
}

function prepareDraw(svg: SVGSVGElement) {
  svg.querySelectorAll('path').forEach((path) => {
    path.setAttribute('pathLength', '1')
  })
}

function drawScene(
  svg: SVGSVGElement,
  frames: Frame[],
  callouts: SketchCallout[],
  ink: string,
  hatch: string,
  accent: string,
  accentHatch: string,
) {
  while (svg.firstChild) svg.removeChild(svg.firstChild)
  const rc = rough.svg(svg)

  for (const frame of frames) {
    if (!boxVisible(frame.box)) continue
    const pad = frame.accent ? 2 : 5
    const stroke = frame.accent ? accent : ink
    const options = frame.hatch
      ? sketchHatch(frame.seed, stroke, frame.accent ? accentHatch : hatch)
      : sketchStroke(frame.seed, stroke)
    svg.appendChild(
      rc.rectangle(
        frame.box.x + pad,
        frame.box.y + pad,
        Math.max(frame.box.width - pad * 2, 4),
        Math.max(frame.box.height - pad * 2, 4),
        options,
      ),
    )
  }

  callouts.forEach((callout, index) => {
    const options = sketchStroke(21 + index * 7, index === 0 ? accent : ink)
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
    svg.appendChild(rc.line(head[1].x, head[1].y, head[0].x, head[0].y, options))
    svg.appendChild(rc.line(head[2].x, head[2].y, head[0].x, head[0].y, options))
    svg.appendChild(rc.ellipse(callout.markAt.x, callout.markAt.y, 16, 16, sketchStroke(40 + index, ink)))
    const mark = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    mark.setAttribute('x', String(callout.markAt.x))
    mark.setAttribute('y', String(callout.markAt.y + 4))
    mark.setAttribute('text-anchor', 'middle')
    mark.setAttribute('fill', ink)
    mark.setAttribute('font-size', '11')
    mark.setAttribute('font-family', 'Caveat, Kalam, cursive')
    mark.textContent = callout.mark
    svg.appendChild(mark)
    svg.appendChild(
      rc.line(callout.labelAt.x, callout.labelAt.y + 16, callout.labelAt.x + 108, callout.labelAt.y + 17, {
        ...sketchStroke(50 + index, ink),
        strokeWidth: 0.9,
      }),
    )
  })

  prepareDraw(svg)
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
        { id: 'sidebar', seed: 11, box: sidebar ?? { x: 0, y: 0, width: 0, height: 0 }, hatch: true },
        { id: 'inner', seed: 19, box: inner ?? { x: 0, y: 0, width: 0, height: 0 }, hatch: true },
        { id: 'tabbar', seed: 29, box: tabbar ?? { x: 0, y: 0, width: 0, height: 0 } },
        { id: 'content', seed: 37, box: content ?? { x: 0, y: 0, width: 0, height: 0 } },
        { id: 'highlight', seed: 43, box: highlight ?? { x: 0, y: 0, width: 0, height: 0 }, hatch: true, accent: true },
        { id: 'tab', seed: 47, box: activeTab ?? { x: 0, y: 0, width: 0, height: 0 }, hatch: true, accent: true },
      ]
      const paper = root.closest('.sketch-concept') ?? root
      const next = sketchCallouts({ sidebar, highlight, tabbar, activeTab, sidebarFoot })
      drawScene(
        svg,
        frames,
        next,
        token(paper, '--sketch-ink', '#3f3a34'),
        token(paper, '--sketch-hatch', 'rgba(63, 58, 52, 0.16)'),
        token(paper, '--sketch-accent', '#c2410c'),
        token(paper, '--sketch-accent-hatch', 'rgba(194, 65, 12, 0.22)'),
      )
      setCallouts(next)
    }

    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(paint)
    }

    paint()
    void document.fonts?.ready.then(schedule)
    const observer = new ResizeObserver(schedule)
    observer.observe(host)
    const paper = host.closest('.sketch-concept')
    if (paper) observer.observe(paper)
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
          className="sketch-label absolute text-foreground"
          style={{ left: callout.labelAt.x, top: callout.labelAt.y }}
        >
          {callout.label}
        </p>
      ))}
    </div>
  )
}
