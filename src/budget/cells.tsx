import type { FestivalItem } from '../api/client'
import { budget, pct } from '../format'
import { statusLabel, whyNotJudged } from '../options'
import { isEstimated } from '../plan/scale'

/** 작은 변화만 있을 때 막대가 부풀어 보이지 않게, 축은 적어도 +30%까지 그린다. */
const LEAST = 0.3

type Range = { low: number; span: number }

/** 여러 줄이 함께 쓰는 매출 막대의 길이 기준 */
export function liftRange(items: FestivalItem[]): Range {
  const lifts = items.filter(isEstimated).map((item) => item.lift_pct)
  const low = Math.min(0, ...lifts)
  return { low, span: Math.max(LEAST, ...lifts) - low }
}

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

export function LiftCell({ item, range: { low, span } }: { item: FestivalItem; range: Range }) {
  if (!isEstimated(item)) return <span className="compare-none">{whyNotJudged(item.status)}</span>
  const part = (value: number) => `${(value / span) * 100}%`
  return (
    <span className="compare-lift" data-status={statusLabel(item.status, item.lift_pct)}>
      <strong>{pct(item.lift_pct)}</strong>
      <span aria-hidden="true">
        <s style={{ left: part(-low) }} />
        <i style={{ left: part(Math.min(0, item.lift_pct) - low), width: part(Math.abs(item.lift_pct)) }} />
      </span>
    </span>
  )
}
