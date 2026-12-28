import type { ResultItem } from '../api/client'
import { interval, pct } from '../format'
import { liftScale } from '../plan/scale'

/**
 * 축제가 없었을 때와 견준 추정값을 범위와 함께 크게, 축제 전과 견준 값을 아래 줄에 작게 그린다. 둘은 같은 축이다.
 * 판정이 분명하지 않으면 점을 비워 확실한 값처럼 보이지 않게 한다.
 */
export function Effect({ result }: { result: ResultItem }) {
  const { naive_pct: before, lift_pct: lift, lift_low: low, lift_high: high, status } = result
  const position = liftScale([
    { lift_pct: before, lift_low: before, lift_high: before },
    { lift_pct: lift, lift_low: low, lift_high: high },
  ])
  const zero = position(0)
  const clear = status === '공개'
  return (
    <div className="effect" data-clear={clear || undefined}>
      <dl>
        <div data-main>
          <dt>축제가 없었을 때와 비교하면</dt>
          <dd>
            <strong>{pct(lift)}</strong>
            <small>90% 구간 {interval(low, high)}</small>
          </dd>
        </div>
        <div>
          <dt>축제 전과 비교하면</dt>
          <dd>
            <strong>{pct(before)}</strong>
            <small>축제가 아닌 이유도 섞인 숫자</small>
          </dd>
        </div>
      </dl>
      <div className="effect-plot" aria-hidden="true">
        {/* 0% 선이 한쪽 끝에 붙으면 그쪽 방향은 적을 자리가 없다. */}
        {zero > 30 && <span style={{ right: `calc(${100 - zero}% + 22px)` }}>← 줄었음</span>}
        <b style={{ left: `${zero}%` }}>0%</b>
        {zero < 70 && <span style={{ left: `calc(${zero}% + 22px)` }}>늘었음 →</span>}
        <s style={{ left: `${zero}%` }} />
        <u style={{ left: `${position(low)}%`, right: `${100 - position(high)}%` }} />
        <i data-main style={{ left: `${position(lift)}%` }} />
        <i style={{ left: `${position(before)}%` }} />
      </div>
      <p className="note">
        {clear
          ? `노란 띠는 실제 값이 있을 법한 범위입니다. 띠 전체가 0%보다 ${lift < 0 ? '작아 줄어든' : '커서 늘어난'} 것으로 추정합니다.`
          : status === '효과 불분명'
            ? '노란 띠는 실제 값이 있을 법한 범위입니다. 띠가 0%에 걸쳐 있어 축제 덕분인지 분명하지 않습니다.'
            : '노란 띠는 실제 값이 있을 법한 범위입니다.'}
      </p>
    </div>
  )
}
