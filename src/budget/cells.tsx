import type { FestivalItem } from '../api/client'
import { budget, pct } from '../format'
import { statusLabel, whyNotJudged } from '../options'
import { LiftBar } from '../plan/LiftBar'
import { isEstimated, type LiftRange } from '../plan/scale'

export const BudgetCell = ({ mwon, largest }: { mwon: number | null; largest: number }) => (
  <span className="compare-budget">
    <strong data-none={mwon === null || undefined}>{budget(mwon)}</strong>
    {mwon !== null && largest > 0 && (
      <span aria-hidden="true">
        <i style={{ width: `${(mwon / largest) * 100}%` }} />
      </span>
    )}
  </span>
)

export function LiftCell({ item, range }: { item: FestivalItem; range: LiftRange }) {
  if (!isEstimated(item)) return <span className="compare-none">{whyNotJudged(item.status)}</span>
  const status = statusLabel(item.status, item.lift_pct)
  return (
    <span className="compare-lift" data-status={status}>
      <strong>{pct(item.lift_pct)}</strong>
      <LiftBar lift={item.lift_pct} range={range} status={status} />
    </span>
  )
}
