import { YearLabel } from '../components'
import { budget } from '../format'

type Props = {
  year: number
  mwon: number | null
  /** 결산을 공시한 바로 앞 해와의 차이. 견줄 해가 없으면 null. */
  change: { year: number; mwon: number } | null
}

/** 이 해의 결산을 앞서 공시한 해와 막대 길이로 견준다. */
export function Spent({ year, mwon, change }: Props) {
  if (mwon === null || !change)
    return (
      <div className="spent">
        <h2><YearLabel year={year} /> 결산</h2>
        <strong data-none={mwon === null || undefined}>{budget(mwon)}</strong>
        {mwon !== null && <p>앞서 공시한 해가 없어 견주지 못합니다.</p>}
      </div>
    )
  const before = mwon - change.mwon
  const largest = Math.max(before, mwon)
  const difference = budget(Math.abs(change.mwon))
  return (
    <div className="spent">
      <h2><YearLabel year={year} /> 결산</h2>
      <strong>{budget(mwon)}</strong>
      <p>
        {difference === budget(0)
          ? `${change.year}년과 비슷하게 썼습니다.`
          : `${change.year}년보다 ${difference} ${change.mwon > 0 ? '더' : '덜'} 썼습니다.`}
      </p>
      <ul>
        {[
          [change.year, before] as const,
          [year, mwon] as const,
        ].map(([label, value]) => (
          <li key={label}>
            <YearLabel year={label} />
            <span className="spent-bar" aria-hidden="true">
              <i style={{ width: `${largest > 0 ? (value / largest) * 100 : 0}%` }} />
            </span>
            <b>{budget(value)}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}
