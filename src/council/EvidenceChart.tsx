import { LiftRows } from '../plan/LiftRows'
import type { Chart } from './questions'

/** 그래프마다 되풀이하지 않고 문서에 한 번만 적는 읽는 법 */
export const HOW_TO_READ =
  '그래프의 점은 매출이 달라진 비율의 추정값, 가로선은 90% 구간입니다. 가로선이 0%에 걸치면 늘었는지 줄었는지 구분되지 않습니다.'

const share = (ratio: number) => `${(ratio * 100).toFixed(1)}%`

/** 답변의 근거를 그린 그림. 화면과 인쇄물이 함께 쓴다. */
export function EvidenceChart({ chart }: { chart: Chart }) {
  if (chart.kind === 'lift') return <LiftRows rows={chart.rows} />
  if (chart.kind === 'chance') {
    // 1%가 안 되는 값도 한 칸은 칠하고, 말로 1번이 안 된다고 적는다.
    const filled = Math.max(1, Math.round(chart.ratio * 100))
    return (
      <div className="chance">
        <span aria-hidden="true">
          {Array.from({ length: 100 }, (_, i) => (
            <i key={i} data-hit={i < filled || undefined} />
          ))}
        </span>
        <p>
          100번 가운데 <strong>{chart.ratio < 0.01 ? '1번이 안 됨' : `약 ${filled}번`}</strong>
        </p>
      </div>
    )
  }
  const largest = Math.max(...chart.rows.map(({ ratio }) => ratio))
  return (
    <ul className="ratio-rows">
      {chart.rows.map(({ name, ratio }) => (
        <li key={name}>
          <span>{name}</span>
          <span className="ratio-bar" aria-hidden="true">
            <i style={{ width: `${largest > 0 ? (ratio / largest) * 100 : 0}%` }} />
          </span>
          <strong>{share(ratio)}</strong>
        </li>
      ))}
    </ul>
  )
}
