import type { NearbyTotal, ResultItem } from '../api/client'
import { interval, pct } from '../format'
import { LiftPlot } from '../plan/LiftPlot'
import { liftScale } from '../plan/scale'

export const MEANING: Record<NearbyTotal['verdict'], string> = {
  늘었다: '옆 동네 매출도 함께 늘어난 것으로 추정됩니다.',
  줄었다: '옆 동네 매출은 줄어든 것으로 추정됩니다. 손님이 옮겨 왔을 수 있습니다.',
  '구분 안 됨': '옆 동네 매출이 늘었는지 줄었는지 구분되지 않습니다. 손님이 옮겨 오지 않았다는 뜻은 아닙니다.',
}

/**
 * 인접 동은 동마다가 아니라 합계 하나로 계산한다. 불확실한 값이라 구간과 판정을 함께 보여 준다.
 * 축제가 열린 동을 맨 위에 두어, 옆 동네가 그와 함께 움직였는지 견줄 수 있게 한다.
 */
export function Nearby({ nearby, host }: { nearby: NearbyTotal; host?: ResultItem }) {
  const rows = [
    ...(host ? [{ name: '축제가 열린 동', lift_pct: host.lift_pct, lift_low: host.lift_low, lift_high: host.lift_high }] : []),
    { name: '옆 동네 합계', lift_pct: nearby.change_pct, lift_low: nearby.change_low, lift_high: nearby.change_high },
    { name: '두 곳을 합치면', lift_pct: nearby.combined_pct, lift_low: nearby.combined_low, lift_high: nearby.combined_high },
  ]
  const position = liftScale(rows)
  const zero = position(0)
  return (
    <>
      <p>{MEANING[nearby.verdict]}</p>
      <div className="nearby">
        <p className="nearby-axis" aria-hidden="true">
          <span>
            {/* 0% 선이 한쪽 끝에 붙으면 그쪽 방향은 적을 자리가 없다. */}
            {zero > 25 && <span style={{ right: `calc(${100 - zero}% + 22px)` }}>← 줄었음</span>}
            <b style={{ left: `${zero}%` }}>0%</b>
            {zero < 75 && <span style={{ left: `calc(${zero}% + 22px)` }}>늘었음 →</span>}
          </span>
        </p>
        <ul>
          {rows.map((row) => (
            <li key={row.name}>
              <span>{row.name}</span>
              <LiftPlot value={row} position={position} status={row.lift_low <= 0 && row.lift_high >= 0 ? '효과 불분명' : '공개'} />
              <span className="nearby-lift">
                <strong>{pct(row.lift_pct)}</strong>
                <small>{interval(row.lift_low, row.lift_high)}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="note">
        점은 축제가 없었을 때보다 매출이 달라진 비율의 추정값, 가로선은 90% 구간입니다. 가로선이 0%에 걸치면 늘었는지 줄었는지
        구분되지 않습니다.
      </p>
    </>
  )
}
