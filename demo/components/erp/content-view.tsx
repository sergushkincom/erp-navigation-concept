import type { Mode } from '@/lib/erp/modules'
import { itemLabel, moduleOf, viewOf } from '@/lib/erp/modules'
import { cn } from '@/lib/utils'
import { ArtikelListe } from './views/artikel-liste'
import { ArtikelStammdaten } from './views/artikel-stammdaten'
import { Auftraege } from './views/auftraege'
import { ConceptDashboard } from './views/concept-dashboard'
import { Dashboard } from './views/dashboard'
import './views/concept.css'

// Bar widths for the empty-state skeleton, one array per row.
const SKELETON_ROWS = [
  ['w-24', 'w-48', 'w-16', 'w-20'],
  ['w-20', 'w-40', 'w-12', 'w-24'],
  ['w-24', 'w-56', 'w-14', 'w-20'],
  ['w-20', 'w-44', 'w-16', 'w-16'],
  ['w-24', 'w-36', 'w-12', 'w-24'],
]

function EmptySkeleton({ concept }: { concept: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={
        concept
          ? 'concept-empty flex w-full max-w-3xl flex-col gap-3'
          : 'flex w-full max-w-3xl flex-col gap-3 rounded-lg border border-border bg-card p-6'
      }
    >
      <div className="h-4 w-40 rounded bg-secondary" />
      <div className="mt-2 flex flex-col divide-y divide-border">
        <div className="flex gap-6 pb-3">
          {['w-24', 'w-48', 'w-16', 'w-20'].map((w, i) => (
            <div key={i} className={`h-2.5 ${w} rounded bg-secondary`} />
          ))}
        </div>
        {SKELETON_ROWS.map((row, r) => (
          <div key={r} className="flex gap-6 py-3.5">
            {row.map((w, i) => (
              <div key={i} className={`h-2.5 ${w} rounded bg-secondary`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function Screen({ tabId, mode }: { tabId: string; mode: Mode }) {
  switch (viewOf(tabId)) {
    case 'dashboard':
      return mode === 'concept' ? <ConceptDashboard /> : <Dashboard />
    case 'artikel-liste':
      // Every saved view shows the same table under its own title, like the real prototype.
      return <ArtikelListe title={itemLabel(tabId)} mode={mode} />
    case 'artikel-stammdaten':
      return <ArtikelStammdaten mode={mode} />
    case 'auftraege':
      return <Auftraege moduleLabel={moduleOf(tabId).label} mode={mode} />
  }
}

export function ContentView({ tabId, mode }: { tabId: string | null; mode: Mode }) {
  const concept = mode === 'concept'
  return (
    <section
      data-flip="content"
      data-mode={mode}
      className={cn(
        'flex min-w-0 flex-1 flex-col overflow-auto',
        concept ? 'concept-surface px-4 py-6 md:px-8 md:py-8' : 'bg-background px-4 py-5 md:px-6',
      )}
    >
      {tabId ? (
        <Screen key={tabId} tabId={tabId} mode={mode} />
      ) : (
        <>
          <p className="sr-only">Keine Ansicht geöffnet.</p>
          <EmptySkeleton concept={concept} />
        </>
      )}
    </section>
  )
}
