import type { FestivalItem } from '../api/client'
import { statusLabel } from '../options'
import { intoSteps, LIFT_STEPS } from './groups'
import { isEstimated } from './scale'
import { StepBars } from './StepBars'

const KINDS = ['증가 추정', '감소 추정', '효과 불분명'] as const

/** 매출이 얼마나 달라졌는지 구간마다 축제가 몇 개인지 막대로 견준다. 판정이 분명한 축제만 진하게 칠한다. */
export function LiftSteps({ items }: { items: FestivalItem[] }) {
  const estimated = items.filter(isEstimated)
  const count = (found: FestivalItem[], kind: string) => found.filter((item) => statusLabel(item.status, item.lift_pct) === kind).length
  return (
    <>
      <p className="step-answer">
        추정한 {estimated.length}회차 중 {count(estimated, '증가 추정')}회차에서 증가 추정
      </p>
      <p className="step-key">
        {KINDS.map((kind) => (
          <span key={kind}>
            <i data-tone={kind} />
            {kind} {count(estimated, kind)}회차
          </span>
        ))}
      </p>
      <StepBars
        by="매출 변화"
        rows={intoSteps(LIFT_STEPS, estimated, (item) => item.lift_pct).map(({ label, items: found }) => ({
          label,
          parts: KINDS.map((kind) => ({ tone: kind, count: count(found, kind) })),
        }))}
      />
    </>
  )
}
