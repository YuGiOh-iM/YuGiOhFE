import type { ResultItem } from './api/client'
import { interval, pct } from './format'

/** 늘어난 매출을 축제가 없어도 늘었을 몫과 축제 덕분으로 나눈다. 둘로 나눌 수 없으면 숫자만 쓴다. */
export function Split({ result }: { result: ResultItem }) {
  const { naive_pct: before, lift_pct: lift, lift_low: low, lift_high: high } = result
  return (
    <div className="split">
      {lift > 0 && before > lift && (
        <div className="split-bar" aria-hidden="true">
          <i style={{ flexGrow: (before - lift) * 100 }} />
          <b style={{ flexGrow: lift * 100 }} />
        </div>
      )}
      <dl>
        <div>
          <dt>축제 전과 비교하면</dt>
          <dd>{pct(before)}</dd>
        </div>
        <div>
          <dt>축제가 없었을 때와 비교하면</dt>
          <dd>{pct(lift)}</dd>
          <dd className="range">90% 구간 <span className="nowrap">{interval(low, high)}</span></dd>
        </div>
      </dl>
    </div>
  )
}
