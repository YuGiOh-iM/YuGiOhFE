import type { FestivalItem } from '../api/client'
import { interval, pct } from '../format'
import { statusLabel } from '../options'
import { DotPlot, left } from './DotPlot'
import { COLUMNS, evenTicks, stackDots } from './dots'
import { isEstimated, tally } from './scale'

/** 0%에서 끝까지 이만큼은 있어야 방향을 적을 자리가 난다. */
const ROOM = 7
const STEPS = [0.05, 0.1, 0.2, 0.25, 0.5, 1]
const KINDS = ['증가 추정', '효과 불분명', '감소 추정'] as const

/** 매출이 얼마나 달라졌는지 축제마다 점으로 쌓는다. 판정이 분명한 축제만 진하게 칠한다. */
export function LiftDots({ items, picks }: { items: FestivalItem[]; picks: string[] }) {
  const estimated = items.filter(isEstimated)
  if (estimated.length === 0) return <p>효과를 추정한 축제가 없습니다.</p>
  const { dots, at, low, high, rows } = stackDots(estimated, (item) => item.lift_pct, (item) => item.status === '공개')
  const zero = at(0)
  const count = (kind: string) => estimated.filter((item) => statusLabel(item.status, item.lift_pct) === kind).length
  return (
    <figure className="dot-figure">
      <p className="dot-answer">
        {estimated.length}회차 중 {count('증가 추정')}건 증가 추정
      </p>
      <p className="unseen">
        매출 효과 추정 {interval(dots[0]!.item.lift_pct, dots.at(-1)!.item.lift_pct)}. {tally(items)}
      </p>
      <DotPlot
        dots={dots.map(({ item, column, row }) => ({
          id: item.event_id,
          column,
          row,
          tone: statusLabel(item.status, item.lift_pct),
          picked: picks.includes(item.event_id),
          name: `${item.name} ${item.year}`,
          value: pct(item.lift_pct),
        }))}
        rows={rows}
        ticks={evenTicks(low, high, STEPS).map((tick) => ({ at: at(tick), label: `${tick > 0 ? '+' : tick < 0 ? '−' : ''}${Math.round(Math.abs(tick) * 100)}%` }))}
      >
        <s style={{ left: left(zero) }} />
        {zero > ROOM && (
          <span className="dot-side" style={{ right: `calc(${100 - (zero / COLUMNS) * 100}% + 10px)` }}>
            ← 줄었음
          </span>
        )}
        {COLUMNS - zero > ROOM && (
          <span className="dot-side" style={{ left: `calc(${left(zero)} + 10px)` }}>
            늘었음 →
          </span>
        )}
      </DotPlot>
      <figcaption>
        {KINDS.map((kind) => (
          <span key={kind}>
            <i data-tone={kind} />
            {kind} {count(kind)}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
