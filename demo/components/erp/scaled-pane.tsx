'use client'

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/** Desktop width the single-screen demo is drawn at. Compare scales each half down to this. */
const DESIGN_WIDTH = 1120

/**
 * Fits a full ERP shell into a Compare column. The inner layout stays at desktop
 * width so the sidebar, tabs and dashboard keep their usual proportions.
 */
export function ScaledPane({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useLayoutEffect(() => {
    const el = outer.current
    if (!el) return
    const measure = () => {
      const width = el.clientWidth
      setScale(width > 0 ? Math.min(1, width / DESIGN_WIDTH) : 1)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={outer} className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          width: DESIGN_WIDTH,
          height: scale > 0 ? `${100 / scale}%` : '100%',
          transform: `scale(${scale})`,
        }}
      >
        {children}
      </div>
    </div>
  )
}
