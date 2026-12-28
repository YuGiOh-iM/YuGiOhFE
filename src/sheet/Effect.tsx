import type { ResultItem } from '../api/client'
import { interval, pct } from '../format'
import { liftScale } from '../plan/scale'

/**
 * 축제 전과 견준 매출과 축제가 없었을 때와 견준 매출을 같은 0% 선에서 나란히 그린다.
 * 판정이 분명하지 않으면 막대를 빈 칸으로 두어 확실한 몫처럼 보이지 않게 한다.
 */
export function Effect({ result }: { result: ResultItem }) {
  const { naive_pct: before, lift_pct: lift, lift_low: low, lift_high: high, status } = result
  const position = liftScale([
    { lift_pct: before, lift_low: before, lift_high: before },
    { lift_pct: lift, lift_low: low, lift_high: high },
  ])
  const zero = position(0)
  const bar = (value: number) => ({ left: `${Math.min(zero, position(value))}%`, width: `${Math.abs(position(value) - zero)}%` })
  const clear = status === '공개'
  return (
    <div className="effect">
      <p className="effect-axis" aria-hidden="true">
        <span>
          {/* 0% 선이 한쪽 끝에 붙으면 그쪽 방향은 적을 자리가 없다. */}
          {zero > 30 && <span style={{ right: `calc(${100 - zero}% + 22px)` }}>← 줄었음</span>}
          <b style={{ left: `${zero}%` }}>0%</b>
          {zero < 70 && <span style={{ left: `calc(${zero}% + 22px)` }}>늘었음 →</span>}
        </span>
      </p>
      <dl>
        <div>
          <dt>축제 전과 비교하면</dt>
          <dd className="effect-plot" aria-hidden="true">
            <s style={{ left: `${zero}%` }} />
            <i style={bar(before)} />
          </dd>
          <dd className="effect-value">
            <strong>{pct(before)}</strong>
            <small>축제가 아닌 이유도 섞인 숫자</small>
          </dd>
        </div>
        <div data-main>
          <dt>축제가 없었을 때와 비교하면</dt>
          <dd className="effect-plot" aria-hidden="true">
            <s style={{ left: `${zero}%` }} />
            <i style={bar(lift)} data-clear={clear || undefined} />
            <u style={{ left: `${position(low)}%`, right: `${100 - position(high)}%` }} />
          </dd>
          <dd className="effect-value">
            <strong>{pct(lift)}</strong>
            <small>90% 구간 {interval(low, high)}</small>
          </dd>
        </div>
      </dl>
      <p className="note">
        {clear
          ? `노란 막대가 축제 덕분으로 추정되는 변화이고, 그 아래 흰 선은 실제 값이 있을 법한 범위(90% 구간)입니다. 범위 전체가 0%보다 ${lift < 0 ? '작아 줄어든' : '커서 늘어난'} 것으로 추정합니다.`
          : status === '효과 불분명'
            ? '흰 가로선은 실제 값이 있을 법한 범위(90% 구간)입니다. 이 선이 0%에 걸쳐 있어 축제 덕분인지 분명하지 않습니다.'
            : '흰 가로선은 실제 값이 있을 법한 범위(90% 구간)입니다.'}
      </p>
    </div>
  )
}
