import type { FestivalItem, SimilarResponse } from '../api/client'
import { StatusBadge } from '../components'
import { budget, interval, pct } from '../format'
import type { Opinion } from '../opinion/store'
import { verdict } from '../options'
import { CONDITIONS } from '../plan/conditions'
import { MedianBudget } from '../plan/MedianBudget'
import { isEstimated, liftScale, tally } from '../plan/scale'
import type { PrepRow } from '../review/prep'
import { LiftCells, LiftHeads } from './LiftCells'
import { OpinionPart, Paper, Part } from './Paper'

const ROWS = 6

type Props = {
  name: string
  /** 기획자가 적은 칸만 */
  written: readonly (readonly [label: string, text: string])[]
  /** 지난 축제 후기에서 골라 적은 준비할 일 */
  prep: PrepRow[]
  /** 기획자가 내린 결론. 회의에서 먼저 보도록 맨 위에 싣는다. */
  conclusion: string
  params: URLSearchParams
  past: FestivalItem | undefined
  similar: SimilarResponse | undefined
  /** 참고하려고 고른 축제. 없으면 최근에 열린 비슷한 축제를 싣는다. */
  picked: FestivalItem[]
  opinion: Opinion
}

/** 기획자가 적은 내용에 지난 축제의 근거를 붙인 기획 메모 */
export function MemoPaper({ name, written, prep, conclusion, params, past, similar, picked, opinion }: Props) {
  const recent = similar?.items.toSorted((a, b) => b.start.localeCompare(a.start)).slice(0, ROWS) ?? []
  const rows = picked.length ? picked : recent
  const position = liftScale(rows.filter(isEstimated).filter((item) => item.status === '공개'))
  return (
    <Paper
      kind="축제 기획 메모"
      title={name || '새 축제'}
      facts={CONDITIONS.map(({ key, label, options }) => [
        label,
        options.find(([value]) => value === params.get(key))?.[1] ?? '정하지 않음',
      ])}
    >
      {conclusion && (
        <Part title="결론">
          <p className="paper-conclusion">{conclusion}</p>
        </Part>
      )}
      {written.length > 0 && (
        <Part title="기획 내용">
          <dl className="paper-written">
            {written.map(([label, text]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </Part>
      )}
      {prep.length > 0 && (
        <Part title="준비할 일">
          <table className="paper-prep">
            <thead>
              <tr>
                <th>준비할 일</th>
                <th>지난 축제 후기의 아쉬운 점</th>
                <th>담당</th>
                <th>언제까지</th>
              </tr>
            </thead>
            <tbody>
              {prep.map(({ keyword, count, text }) => (
                <tr key={keyword}>
                  <td>{text.trim()}</td>
                  <td>
                    {keyword} <small>{count}건 언급</small>
                  </td>
                  <td />
                  <td />
                </tr>
              ))}
            </tbody>
          </table>
        </Part>
      )}
      {past && (
        <Part title="지난 축제의 결과">
          <p>
            <b>
              {past.name} {past.year}
            </b>{' '}
            ({past.start} ~ {past.end}, 결산 {budget(past.budget_mwon)}){' '}
            <StatusBadge status={past.status} lift={past.lift_pct} />
          </p>
          <p>
            {verdict(past.status, past.lift_pct)}
            {isEstimated(past) &&
              (past.status === '공개'
                ? ` 매출 효과 추정은 ${pct(past.lift_pct)}입니다(90% 구간 ${interval(past.lift_low, past.lift_high)}).`
                : ` 90% 구간은 ${interval(past.lift_low, past.lift_high)}입니다.`)}
          </p>
        </Part>
      )}
      {similar && (
        <Part title="조건이 비슷한 지난 축제">
          {similar.count === 0 && picked.length === 0 ? (
            <p>조건이 모두 맞는 지난 축제가 없습니다.</p>
          ) : (
            <>
              {similar.count > 0 && (
                <p>
                  <MedianBudget similar={similar} />
                  {similar.lift_min !== null && similar.lift_max !== null && (
                    <>
                      {' '}
                      효과를 추정한 축제 {similar.analyzed_count}개는 매출이 <b>{interval(similar.lift_min, similar.lift_max)}</b>{' '}
                      달라진 것으로 추정됐습니다({tally(similar.items)}).
                    </>
                  )}
                </p>
              )}
              {picked.length > 0 && (
                <p>
                  <b>참고하려고 고른 축제</b>
                </p>
              )}
              <table>
                <thead>
                  <tr>
                    <th>축제 (시, 기간)</th>
                    <th className="number">결산</th>
                    <LiftHeads />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((item) => (
                    <tr key={item.event_id}>
                      <td>
                        <b>
                          {item.name} {item.year}
                        </b>
                        <small>
                          {item.city}시, {item.days}일
                        </small>
                      </td>
                      <td className="number">{budget(item.budget_mwon)}</td>
                      <LiftCells item={item} position={position} rangeOnlyWhenUnclear />
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <p className="paper-note">
            {picked.length === 0 && similar.count > ROWS && `최근 ${ROWS}개만 적었습니다. `}지난 축제의 추정 결과이며, 새 축제의 매출을 예측한
            값이 아닙니다.
          </p>
        </Part>
      )}
      <OpinionPart opinion={opinion} title="협의 의견" lines={4} />
    </Paper>
  )
}
