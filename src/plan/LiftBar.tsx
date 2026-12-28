import type { LiftRange } from './scale'

type Props = {
  lift: number
  range: LiftRange
  /** 판정 이름. 판정하지 않은 값이면 비우고 회색으로 그린다. */
  status?: string
}

/** 0%에서 시작하는 매출 변화 막대. 효과 불분명은 연하게 칠한다. 숫자를 옆에 함께 쓰므로 그림은 읽지 않게 한다. */
export function LiftBar({ lift, range: { low, span }, status }: Props) {
  const part = (value: number) => `${(value / span) * 100}%`
  return (
    <span className="lift-bar" data-status={status} aria-hidden="true">
      <s style={{ left: part(-low) }} />
      <i style={{ left: part(Math.min(0, lift) - low), width: part(Math.abs(lift)) }} />
    </span>
  )
}
