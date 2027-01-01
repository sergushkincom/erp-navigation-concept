'use client'

import { useState } from 'react'
import { ChevronDown, Puzzle, Settings } from 'lucide-react'
import {
  LIEFERZEITEN,
  OFFENE_BESTELLUNGEN,
  REKLAMATIONEN,
  SUPPORTFAELLE,
  TOP_ARTIKEL,
  TOP_KUNDEN,
  TOP_SELLER,
  UMSATZ,
  UMSATZ_JAHR,
  eurShort,
  summe,
} from '@/lib/erp/mock-data'
import './ledger.css'

const ZEITRAEUME = ['Letzte 6 Monate', 'Ganzes Jahr'] as const
const RANGLISTEN = ['Kunden', 'Artikel'] as const

const KPIS = [
  { label: 'Umsatz aktuell', value: eurShort(86240), hint: '+7% zum Vormonat' },
  { label: 'Gewinn', value: eurShort(21370), hint: '-3% zum Vormonat' },
  { label: 'Offene Aufträge', value: '31', hint: '6 dringend' },
  { label: 'Lagerwert gesamt', value: eurShort(148900), hint: '612 Artikel' },
] as const

function Segmented<T extends string>({
  label,
  options,
  active,
  onChange,
}: {
  label: string
  options: readonly T[]
  active: T
  onChange: (option: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="ledger-seg">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === active}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

function InkBar({ value, max }: { value: number; max: number }) {
  const width = Math.round((value / max) * 100)
  return (
    <span className="ledger-bar" aria-hidden="true">
      <span style={{ width: `${width}%` }} />
    </span>
  )
}

export function LedgerDashboard() {
  const [zeitraum, setZeitraum] = useState<(typeof ZEITRAEUME)[number]>('Letzte 6 Monate')
  const [rangliste, setRangliste] = useState<(typeof RANGLISTEN)[number]>('Kunden')
  const umsatz = zeitraum === 'Ganzes Jahr' ? UMSATZ_JAHR : UMSATZ
  const top = rangliste === 'Artikel' ? TOP_ARTIKEL : TOP_KUNDEN
  const umsatzSumme = umsatz.reduce((total, row) => total + row.umsatz, 0)
  const knapp = TOP_SELLER.filter((row) => row.kritisch).length

  return (
    <div className="ledger-sheet">
      <div className="ledger-title-row">
        <div>
          <p className="ledger-kicker">Lagerbuch · Dashboard</p>
          <h1>
            <button type="button">
              Tagesübersicht
              <ChevronDown className="size-5" aria-hidden="true" />
            </button>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="ledger-stamp">Stand heute · alle Beträge in Euro</p>
          <div className="ledger-tools">
            <button type="button" aria-label="Einstellungen">
              <Settings className="size-4" />
            </button>
            <button type="button" aria-label="Erweiterungen">
              <Puzzle className="size-4" />
            </button>
          </div>
        </div>
      </div>

      <section className="ledger-block">
        <h2>Kennzahlen</h2>
        <div className="ledger-scroll">
          <table className="ledger-table">
            <caption className="sr-only">Kennzahlen der Tagesübersicht</caption>
            <thead>
              <tr>
                <th scope="col">Kennzahl</th>
                <th scope="col" className="num">
                  Wert
                </th>
                <th scope="col">Hinweis</th>
              </tr>
            </thead>
            <tbody>
              {KPIS.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td className="num">{row.value}</td>
                  <td>{row.hint}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="ledger-grid ledger-grid-2">
        <section className="ledger-block">
          <h2>Umsatzentwicklung</h2>
          <p className="ledger-note">Umsatz der letzten {umsatz.length} Monate</p>
          <Segmented label="Zeitraum" options={ZEITRAEUME} active={zeitraum} onChange={setZeitraum} />
          <div className="ledger-scroll">
            <table className="ledger-table">
              <caption className="sr-only">Monatlicher Umsatz</caption>
              <thead>
                <tr>
                  <th scope="col">Monat</th>
                  <th scope="col" className="num">
                    Umsatz
                  </th>
                  <th scope="col">Anteil am Zeitraum</th>
                </tr>
              </thead>
              <tbody>
                {umsatz.map((row) => (
                  <tr key={row.monat}>
                    <th scope="row">{row.monat}</th>
                    <td className="num">{eurShort(row.umsatz)}</td>
                    <td>
                      <InkBar value={row.umsatz} max={20000} />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Summe</th>
                  <td className="num">{eurShort(umsatzSumme)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section className="ledger-block">
          <h2>Bestand an Top-Sellern</h2>
          <p className="ledger-note">
            {knapp} von {TOP_SELLER.length} Top-Sellern haben einen kritischen Lagerbestand
          </p>
          <div className="ledger-scroll">
            <table className="ledger-table">
              <caption className="sr-only">Lagerbestand der Top-Seller</caption>
              <thead>
                <tr>
                  <th scope="col">Artikel</th>
                  <th scope="col" className="num">
                    Bestand
                  </th>
                  <th scope="col" className="num">
                    Soll
                  </th>
                  <th scope="col">Lage</th>
                </tr>
              </thead>
              <tbody>
                {TOP_SELLER.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    <td className={row.kritisch ? 'num shortage' : 'num'}>{row.bestand}</td>
                    <td className="num">{row.max}</td>
                    <td className={row.kritisch ? 'shortage' : undefined}>
                      {row.kritisch ? 'knapp' : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="ledger-grid ledger-grid-3">
        <section className="ledger-block">
          <h2>Top 5 Kunden & Artikel</h2>
          <Segmented label="Rangliste" options={RANGLISTEN} active={rangliste} onChange={setRangliste} />
          <div className="ledger-scroll">
            <table className="ledger-table">
              <caption className="sr-only">Top 5 nach Umsatz</caption>
              <thead>
                <tr>
                  <th scope="col">{rangliste === 'Kunden' ? 'Kunde' : 'Artikel'}</th>
                  <th scope="col" className="num">
                    Umsatz
                  </th>
                  <th scope="col" className="num">
                    Anteil
                  </th>
                </tr>
              </thead>
              <tbody>
                {top.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    <td className="num">{eurShort(row.umsatz)}</td>
                    <td className="num">{String(row.anteil).padStart(2, '0')}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ledger-block">
          <h2>Lieferzeiten und Bestellungen</h2>
          <div className="ledger-scroll">
            <table className="ledger-table">
              <caption>Lieferzeiten im Durchschnitt · 3,2 Tage</caption>
              <thead>
                <tr>
                  <th scope="col">Warengruppe</th>
                  <th scope="col" className="num">
                    Tage
                  </th>
                </tr>
              </thead>
              <tbody>
                {LIEFERZEITEN.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    <td className="num">{row.tage}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ledger-scroll">
            <table className="ledger-table">
              <caption>Offene Bestellungen · {summe(OFFENE_BESTELLUNGEN)}</caption>
              <thead>
                <tr>
                  <th scope="col">Art</th>
                  <th scope="col" className="num">
                    Anzahl
                  </th>
                </tr>
              </thead>
              <tbody>
                {OFFENE_BESTELLUNGEN.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    <td className="num">{row.wert}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ledger-block">
          <h2>Support</h2>
          <div className="ledger-scroll">
            <table className="ledger-table">
              <caption>Supportfälle · {summe(SUPPORTFAELLE)} offen</caption>
              <thead>
                <tr>
                  <th scope="col">Stufe</th>
                  <th scope="col" className="num">
                    Anzahl
                  </th>
                </tr>
              </thead>
              <tbody>
                {SUPPORTFAELLE.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    <td className="num">{row.wert}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ledger-scroll">
            <table className="ledger-table">
              <caption>Reklamationen · {summe(REKLAMATIONEN)} im letzten Monat</caption>
              <thead>
                <tr>
                  <th scope="col">Grund</th>
                  <th scope="col" className="num">
                    Anzahl
                  </th>
                </tr>
              </thead>
              <tbody>
                {REKLAMATIONEN.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    <td className="num">{row.wert}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}
