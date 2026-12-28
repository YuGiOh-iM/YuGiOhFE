import type { Status } from '../api/client'
import { interval, pct } from '../format'
import { statusLabel } from '../options'
import { LiftBar } from './LiftBar'
import { rangeOf } from './scale'

export type LiftRow = {
  name: string
  /** 이름 아래에 작게 적는 말 */
  note?: string
  lift_pct: number
  /** 90% 구간. 구간을 계산하지 않은 값이면 비운다. */
  range?: readonly [low: number, high: number]
  /** 판정이 없으면 구간이 0%에 걸치는지로 색을 정한다. */
  status?: Status | null
}

/** 매출이 달라진 비율을 줄마다 막대로 그려 같은 0% 선에서 견준다. */
export function LiftRows({ rows }: { rows: readonly LiftRow[] }) {
  const shared = rangeOf(rows.map(({ lift_pct }) => lift_pct))
  const zero = (-shared.low / shared.span) * 100
  return (
    <div className="lift-rows">
      <p className="lift-axis" aria-hidden="true">
        <span>
          {/* 0% 선이 한쪽 끝에 붙으면 그쪽 방향은 적을 자리가 없다. */}
          {zero > 35 && <span style={{ right: `calc(${100 - zero}% + 22px)` }}>← 줄었음</span>}
          <b data-edge={zero < 5 || undefined} style={{ left: `${zero}%` }}>0%</b>
          {zero < 65 && <span style={{ left: `calc(${zero}% + 22px)` }}>늘었음 →</span>}
        </span>
      </p>
      <ul>
        {rows.map(({ name, note, lift_pct, range, status }) => {
          const judged = range && (status ?? (range[0] <= 0 && range[1] >= 0 ? '효과 불분명' : '공개'))
          return (
            <li key={name}>
              <span>
                {name}
                {note && <small>{note}</small>}
              </span>
              <LiftBar lift={lift_pct} range={shared} status={judged && statusLabel(judged, lift_pct)} />
              <span className="lift-value">
                <strong>{pct(lift_pct)}</strong>
                <small>{range ? interval(...range) : '구간 없음'}</small>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
