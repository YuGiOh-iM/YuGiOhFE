import { useState } from 'react'
import type { FestivalItem } from '../api/client'
import { interval, pct } from '../format'
import { statusLabel } from '../options'
import { COLUMNS, stackDots } from './dots'
import { isEstimated, tally } from './scale'

/** 0%에서 끝까지 이만큼은 있어야 방향을 적을 자리가 난다. */
const ROOM = 9
const KINDS = ['증가 추정', '효과 불분명', '감소 추정'] as const

/** 축제 하나를 점 하나로 쌓아, 매출이 얼마나 달라졌는지 한눈에 견준다. 참고하려고 고른 축제는 테두리로 표시한다. */
export function LiftDots({ items, picks }: { items: FestivalItem[]; picks: string[] }) {
  const estimated = items.filter(isEstimated)
  const [shown, setShown] = useState<string | null>(null)
  if (estimated.length === 0) return <p>효과를 추정한 축제가 없습니다.</p>
  const { dots, zero, rows } = stackDots(estimated)
  const at = (column: number) => `${(column / COLUMNS) * 100}%`
  const lowest = dots[0]!
  const highest = dots.at(-1)!
  const picked = dots.find(({ item }) => item.event_id === shown)
  // 양 끝이 가까우면 숫자가 겹치므로 하나로 묶어 적는다.
  const apart = highest.column - lowest.column > COLUMNS / 3
  const edge = (column: number) => (column < COLUMNS / 5 ? 'start' : column > (COLUMNS * 4) / 5 ? 'end' : 'middle')
  return (
    <figure className="lift-dots">
      <p className="unseen">
        매출 효과 추정 {interval(lowest.item.lift_pct, highest.item.lift_pct)}. {tally(items)}
      </p>
      <div className="dots-plot" aria-hidden="true" onPointerLeave={() => setShown(null)}>
        <p className="dots-side">
          {zero > ROOM && <span style={{ right: `calc(${100 - (zero / COLUMNS) * 100}% + 20px)` }}>← 줄었음</span>}
          <b style={{ left: at(zero) }}>0%</b>
          {COLUMNS - zero > ROOM && <span style={{ left: `calc(${at(zero)} + 20px)` }}>늘었음 →</span>}
        </p>
        <div className="dots-area" style={{ aspectRatio: `${COLUMNS} / ${rows}` }}>
          <s style={{ left: at(zero) }} />
          {dots.map(({ item, column, row }) => (
            <i
              key={item.event_id}
              data-status={statusLabel(item.status, item.lift_pct)}
              data-shown={item.event_id === shown || picks.includes(item.event_id) || undefined}
              style={{ left: at(column), bottom: `${(row / rows) * 100}%`, width: at(1) }}
              onPointerEnter={() => setShown(item.event_id)}
              onPointerDown={() => setShown(item.event_id)}
            />
          ))}
          {picked && (
            <b
              className="dots-tip"
              data-edge={edge(picked.column)}
              style={{ left: at(picked.column + 0.5), bottom: `calc(${((picked.row + 1) / rows) * 100}% + 8px)` }}
            >
              {picked.item.name} {picked.item.year} <span>{pct(picked.item.lift_pct)}</span>
            </b>
          )}
        </div>
        <p className="dots-ends">
          {apart ? (
            <>
              {[lowest, highest].map(({ item, column }) => (
                <b key={item.event_id} data-edge={edge(column)} style={{ left: at(column + 0.5) }}>
                  {pct(item.lift_pct)}
                </b>
              ))}
            </>
          ) : (
            <b data-edge="middle" style={{ left: '50%' }}>
              {interval(lowest.item.lift_pct, highest.item.lift_pct)}
            </b>
          )}
        </p>
      </div>
      <figcaption>
        {KINDS.map((kind) => (
          <span key={kind}>
            <i data-status={kind} />
            {kind} {dots.filter(({ item }) => statusLabel(item.status, item.lift_pct) === kind).length}
          </span>
        ))}
        <span>점 하나가 축제 하나입니다</span>
      </figcaption>
    </figure>
  )
}
