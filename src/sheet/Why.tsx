import type { FestivalDetail, ResultItem } from '../api/client'
import { beforeReason, grown, mixedKinds, weekBefore } from './story'

const share = (ratio: number) => `${(ratio * 100).toFixed(1)}%`

/** 결과가 왜 이렇게 나왔는지. 자료로 알 수 있는 데까지만 말하고 원인을 단정하지 않는다. */
export function Why({ detail, total }: { detail: FestivalDetail; total: ResultItem }) {
  const rows = grown(detail.composition)
  const mixed = mixedKinds(detail)
  const largest = Math.max(...rows.flatMap((row) => [row.before, row.during]))
  return (
    <>
      <p>{beforeReason(total, weekBefore(detail.daily, detail.festival))}</p>
      <ul className="why">
        {rows.map((row) => (
          <li key={row.kind}>
            <span>{row.ask} 더 썼나</span>
            <strong>{row.label}</strong>
            <span className="why-bars">
              {[
                ['평소', row.before] as const,
                ['축제 때', row.during] as const,
              ].map(([label, value]) => (
                <span key={label}>
                  <small>{label}</small>
                  <span aria-hidden="true">
                    <i style={{ width: `${(value / largest) * 100}%` }} />
                  </span>
                  <b>{share(value)}</b>
                </span>
              ))}
            </span>
          </li>
        ))}
        {mixed.length > 0 && (
          <li>
            <span>함께 겹친 일</span>
            <strong className="why-mixed">{mixed.join(', ')}</strong>
          </li>
        )}
      </ul>
      <p className="note">
        {rows.length > 0 && '막대는 전체 매출에서 차지한 비중이고, 평소는 축제 전 같은 요일입니다. '}
        축제의 어떤 점이 매출을 움직였는지까지는 이 자료로 알 수 없습니다.
      </p>
    </>
  )
}
