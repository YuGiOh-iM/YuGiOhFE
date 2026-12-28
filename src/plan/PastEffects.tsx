import { StatusBadge } from '../components'
import { interval, pct } from '../format'
import { PastFace } from '../photo/PastFace'
import { Amounts } from '../sheet/Amounts'
import { amounts } from '../sheet/story'
import type { Estimated } from './scale'
import { isClear } from './sideBySide'

/** 지난 축제마다 축제가 없었을 때와 실제 매출을 막대 두 개로 견준다. 막대는 축제끼리 같은 길이 기준을 쓴다. */
export function PastEffects({ items, tag }: { items: Estimated[]; tag: (item: Estimated) => string | undefined }) {
  const longest = Math.max(1, ...items.filter(isClear).flatMap((item) => [amounts(item).without, amounts(item).real]))
  return (
    <ul className="past-effects">
      {items.map((item) => (
        <li key={item.event_id}>
          <PastFace festival={item} tag={tag(item)} />
          {isClear(item) ? (
            <>
              <Amounts result={{ lift_pct: item.lift_pct, status: item.status }} longest={longest} />
              <span className="past-change">
                <StatusBadge status={item.status} lift={item.lift_pct} />
                <strong>매출 {pct(item.lift_pct)}</strong>
                <small>90% 구간 {interval(item.lift_low, item.lift_high)}</small>
              </span>
            </>
          ) : (
            <div className="past-unclear">
              <StatusBadge status={item.status} lift={item.lift_pct} />
              <p>매출이 늘었는지 줄었는지 알 수 없습니다.</p>
              <small>90% 구간 {interval(item.lift_low, item.lift_high)}</small>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
