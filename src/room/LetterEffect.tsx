import type { ResultItem } from '../api/client'
import { interval, pct } from '../format'
import { statusLabel } from '../options'
import { liftScale } from '../plan/scale'

/**
 * 축제 전과 견준 매출과 축제가 없었을 때와 견준 매출을 같은 0% 선에서 위아래로 그린다.
 * 판정이 분명하지 않으면 막대를 비워 확실한 몫처럼 보이지 않게 한다.
 */
export function LetterEffect({ result }: { result: ResultItem }) {
  const { naive_pct: before, lift_pct: lift, lift_low: low, lift_high: high, status } = result
  const position = liftScale([
    { lift_pct: before, lift_low: before, lift_high: before },
    { lift_pct: lift, lift_low: low, lift_high: high },
  ])
  const zero = position(0)
  const bar = (value: number) => ({ left: `${Math.min(zero, position(value))}%`, width: `${Math.abs(position(value) - zero)}%` })
  return (
    <dl className="letter-effect">
      <div>
        <dt>축제 전과 비교하면</dt>
        <dd>{pct(before)}</dd>
        <dd className="letter-plot" aria-hidden="true">
          <s style={{ left: `${zero}%` }} />
          <i style={bar(before)} />
          <b style={{ left: `${zero}%` }}>0%</b>
        </dd>
      </div>
      <div data-status={statusLabel(status, lift)}>
        <dt>축제가 없었을 때와 비교하면</dt>
        <dd>{pct(lift)}</dd>
        <dd className="letter-plot" aria-hidden="true">
          <s style={{ left: `${zero}%` }} />
          <i style={bar(lift)} />
          <u style={{ left: `${position(low)}%`, right: `${100 - position(high)}%` }} />
        </dd>
        <dd className="letter-range">가는 선은 90% 구간, {interval(low, high)}</dd>
      </div>
    </dl>
  )
}
