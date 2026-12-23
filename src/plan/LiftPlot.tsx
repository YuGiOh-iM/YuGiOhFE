import type { Status } from '../api/client'

type Props = {
  value: { lift_pct: number; lift_low: number; lift_high: number }
  position: (value: number) => number
  status?: Status | null
}

/** 순증률 추정(점)과 90% 구간(가로선). 세로선은 0%다. 숫자를 옆에 함께 쓰므로 그림은 읽지 않게 한다. */
export const LiftPlot = ({ value, position, status }: Props) => (
  <span className="lift-plot" data-status={status === '공개' && value.lift_pct < 0 ? '감소 추정' : status} aria-hidden="true">
    <s style={{ left: `${position(0)}%` }} />
    <i style={{ left: `${position(value.lift_low)}%`, right: `${100 - position(value.lift_high)}%` }} />
    <b style={{ left: `${position(value.lift_pct)}%` }} />
  </span>
)
