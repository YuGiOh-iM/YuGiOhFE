import { useState, type ReactNode } from 'react'
import { COLUMNS } from './dots'

export type Dot = {
  id: string
  column: number
  row: number
  /** 색을 정하는 이름 */
  tone: string
  /** 참고하려고 고른 축제 */
  picked: boolean
  name: string
  value: string
}

type Props = {
  dots: Dot[]
  rows: number
  /** 아래에 적는 눈금. 자리는 왼쪽에서부터의 칸 수다. */
  ticks: { at: number; label: string }[]
  /** 점 뒤에 까는 범위와 기준선 */
  children?: ReactNode
}

export const left = (column: number) => `${(column / COLUMNS) * 100}%`

/** 축제 하나를 점 하나로 쌓은 그래프. 점을 가리키면 축제 이름과 값을 보여 준다. */
export function DotPlot({ dots, rows, ticks, children }: Props) {
  const [shown, setShown] = useState<string | null>(null)
  const tip = dots.find(({ id }) => id === shown)
  const edge = (column: number) => (column < COLUMNS / 5 ? 'start' : column > (COLUMNS * 4) / 5 ? 'end' : 'middle')
  return (
    <div className="dot-plot" aria-hidden="true" onPointerLeave={() => setShown(null)}>
      <div className="dot-area" style={{ height: `max(136px, calc(${(rows / COLUMNS) * 100}cqw + 40px))` }}>
        {children}
        {dots.map(({ id, column, row, tone, picked }) => (
          <i
            key={id}
            data-tone={tone}
            data-marked={picked || id === shown || undefined}
            style={{ left: left(column), bottom: `${(row / COLUMNS) * 100}cqw`, width: left(1) }}
            onPointerEnter={() => setShown(id)}
            onPointerDown={() => setShown(id)}
          />
        ))}
        {tip && (
          <b
            className="dot-tip"
            data-edge={edge(tip.column)}
            style={{ left: left(tip.column + 0.5), bottom: `calc(${((tip.row + 1) / COLUMNS) * 100}cqw + 8px)` }}
          >
            {tip.name} <span>{tip.value}</span>
          </b>
        )}
      </div>
      <p className="dot-ticks">
        {ticks.map(({ at, label }) => (
          <span key={label} style={{ left: left(at) }}>
            {label}
          </span>
        ))}
      </p>
    </div>
  )
}
