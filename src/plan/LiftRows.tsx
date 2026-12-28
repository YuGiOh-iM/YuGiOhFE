import type { ReactNode } from 'react'
import type { Status } from '../api/client'
import { interval, pct } from '../format'
import { LiftPlot } from './LiftPlot'
import { liftScale } from './scale'

export type LiftRow = {
  name: string
  /** 이름 아래에 작게 적는 말 */
  note?: string
  /** 이름과 작은 말 대신 놓을 축제 사진과 이름 */
  face?: ReactNode
  lift_pct: number
  /** 90% 구간. 구간을 계산하지 않은 값이면 비운다. */
  range?: readonly [low: number, high: number]
  /** 판정이 없으면 구간이 0%에 걸치는지로 색을 정한다. */
  status?: Status | null
}

/** 매출이 달라진 비율을 줄마다 점과 구간으로 그려 같은 0% 선에서 견준다. */
export function LiftRows({ rows }: { rows: readonly LiftRow[] }) {
  const values = rows.map(({ lift_pct, range: [lift_low, lift_high] = [lift_pct, lift_pct] }) => ({ lift_pct, lift_low, lift_high }))
  const position = liftScale(values)
  const zero = position(0)
  return (
    <div className="lift-rows">
      <p className="lift-axis" aria-hidden="true">
        <span>
          {/* 0% 선이 한쪽 끝에 붙으면 그쪽 방향은 적을 자리가 없다. */}
          {zero > 25 && <span style={{ right: `calc(${100 - zero}% + 22px)` }}>← 줄었음</span>}
          <b style={{ left: `${zero}%` }}>0%</b>
          {zero < 75 && <span style={{ left: `calc(${zero}% + 22px)` }}>늘었음 →</span>}
        </span>
      </p>
      <ul>
        {rows.map(({ name, note, face, range, status }, i) => {
          const value = values[i]!
          const crosses = value.lift_low <= 0 && value.lift_high >= 0
          return (
            <li key={name}>
              {face ?? (
                <span>
                  {name}
                  {note && <small>{note}</small>}
                </span>
              )}
              <LiftPlot value={value} position={position} status={range ? (status ?? (crosses ? '효과 불분명' : '공개')) : null} />
              <span className="lift-value">
                <strong>{pct(value.lift_pct)}</strong>
                <small>{range ? interval(...range) : '구간 없음'}</small>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
