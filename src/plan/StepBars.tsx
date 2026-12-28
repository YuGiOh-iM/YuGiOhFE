import type { CSSProperties } from 'react'

type Part = { tone: string; count: number }
type Row = { label: string; parts: Part[] }

/** 값의 구간마다 축제가 몇 개인지 막대로 견준다. 막대 길이를 금액으로 읽지 않게 위에 칸 이름을 붙인다. 막대 안의 색은 판정을 나눈다. */
export function StepBars({ by, rows }: { by: string; rows: Row[] }) {
  const total = ({ parts }: Row) => parts.reduce((sum, { count }) => sum + count, 0)
  const most = Math.max(...rows.map(total))
  return (
    <>
      <p className="step-heads">
        <span>{by}</span>
        <span>축제 개수</span>
      </p>
      <dl className="step-bars">
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>
              {total(row) > 0 && (
                <span aria-hidden="true" style={{ '--share': total(row) / most } as CSSProperties}>
                  {row.parts.map(({ tone, count }) => count > 0 && <i key={tone} data-tone={tone} style={{ flexGrow: count }} />)}
                </span>
              )}
              <b data-none={total(row) === 0 || undefined}>{total(row) > 0 ? `축제 ${total(row)}개` : '없음'}</b>
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}
