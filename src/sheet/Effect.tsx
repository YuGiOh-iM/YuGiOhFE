import type { ResultItem } from '../api/client'
import { interval, pct } from '../format'

/**
 * 축제가 없었다면 나왔을 매출(예측)과 실제 매출을 막대 두 개의 길이로 견준다.
 * 늘어난 몫은 칠하고 모자란 몫은 빈칸으로 둔다. 판정이 분명하지 않으면 그 몫을 빗금으로 그린다.
 */
export function Effect({ result }: { result: ResultItem }) {
  const { naive_pct: before, lift_pct: lift, lift_low: low, lift_high: high, status } = result
  const longest = Math.max(1, 1 + lift)
  const width = (value: number) => `${(value / longest) * 100}%`
  const crosses = low <= 0 && high >= 0
  return (
    <div className="effect" data-clear={status === '공개' || undefined}>
      <p className="effect-size">
        축제가 없었을 때보다 매출이 <strong>{pct(lift)}</strong>
      </p>
      <dl aria-hidden="true">
        <div>
          <dt>축제가 없었다면</dt>
          <dd>
            <i style={{ width: width(1) }} />
          </dd>
        </div>
        <div data-real>
          <dt>실제 매출</dt>
          <dd>
            <i style={{ width: width(Math.min(1, 1 + lift)) }} />
            <i data-gap={lift < 0 ? 'less' : 'more'} style={{ width: width(Math.abs(lift)) }} />
          </dd>
        </div>
      </dl>
      <p className="note">
        실제 차이는 {interval(low, high)} 사이일 수 있습니다(90% 구간).
        {crosses && ' 0%가 들어 있어 늘었는지 줄었는지 분명하지 않습니다.'}
      </p>
      <p className="note">축제 직전 7일과 비교하면 {pct(before)}이지만, 축제가 아닌 이유도 섞인 숫자입니다.</p>
    </div>
  )
}
