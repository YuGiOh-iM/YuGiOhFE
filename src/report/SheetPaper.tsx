import type { FestivalDetail, FestivalItem } from '../api/client'
import type { changeFrom } from '../budget/compare'
import { StatusBadge } from '../components'
import { budget, budgetChange, interval, pct } from '../format'
import { BUDGET_CHOICES } from '../opinion/OpinionForm'
import type { Opinion } from '../opinion/store'
import { verdict } from '../options'
import { isEstimated, liftScale } from '../plan/scale'
import { checksFor, dependsOnMethod, mixedNote } from '../sheet/checks'
import { Amounts } from '../sheet/Amounts'
import { beforeReason, effectLine, oneSidedNote, weekBefore, yearLine } from '../sheet/story'
import { MEANING } from '../sheet/nearby-rows'
import { DailyPlot } from './charts'
import { LiftCells, LiftHeads } from './LiftCells'
import { OpinionPart, Paper, Part } from './Paper'

type Props = { detail: FestivalDetail; years: FestivalItem[]; change: ReturnType<typeof changeFrom>; opinion: Opinion }

/** 축제 한 건의 예산 검토서 */
export function SheetPaper({ detail, years, change, opinion }: Props) {
  const { festival, results, daily, nearby } = detail
  const total = results.find((result) => result.category === '전체')
  const categories = results.filter((result) => result !== total)
  const singleCategory = total && categories.length === 1 ? categories[0] : undefined
  const position = liftScale(years.filter(isEstimated))
  return (
    <Paper
      compact
      kind="축제 예산 검토서"
      title={`${festival.name} ${festival.year}`}
      facts={[
        ['장소', `${festival.city}시 ${festival.main_dong_name ?? '(동 모름)'}`],
        ['기간', `${festival.start} ~ ${festival.end} (${festival.days}일)`],
        ['결산', budget(festival.budget_mwon)],
        change ? [`${change.year}년보다`, budgetChange(change.mwon)] : ['앞 해보다', '견줄 결산 없음'],
      ]}
    >
      <Part title="검토 결과">
        <div className="paper-result">
          <div>
            <StatusBadge status={festival.status} lift={festival.lift_pct} />
            <p className="paper-verdict">{verdict(festival.status, festival.lift_pct)}</p>
            {festival.status_reason && <p>사유: {festival.status_reason}</p>}
            {total && (
              <p>
                매출 차이는 <b>{pct(total.lift_pct)}</b>이고, 실제 값은{' '}
                {interval(total.lift_low, total.lift_high)} 사이에 있을 것으로 봅니다(90% 구간). {effectLine(total)} {oneSidedNote(total)}
              </p>
            )}
          </div>
          {total && <Amounts result={total} />}
          {total && <p className="paper-why">{beforeReason(total, weekBefore(daily, festival))}</p>}
          {singleCategory && (
            <p className="paper-category">
              <b>{singleCategory.category} 업종만 보면</b>{' '}
              <StatusBadge status={singleCategory.status} lift={singleCategory.lift_pct} />{' '}
              {singleCategory.status === '공개' ? (
                <>
                  축제가 없었을 때보다 <b>{pct(singleCategory.lift_pct)}</b>
                </>
              ) : (
                '늘었는지 줄었는지 알 수 없습니다.'
              )}{' '}
              (90% 구간 {interval(singleCategory.lift_low, singleCategory.lift_high)}). {oneSidedNote(singleCategory)} 이 축제의 판정은
              전체 매출로만 합니다.
            </p>
          )}
          {dependsOnMethod(detail) && (
            <p className="paper-caution">
              다른 계산 방법으로는 같은 판정이 나오지 않았습니다. 이 결과만으로 예산을 정하지 마세요.
            </p>
          )}
        </div>
      </Part>

      {daily.length > 0 && (
        <Part title="날짜별 매출">
          <p className="paper-key">
            <span data-key="actual">실제 매출</span>
            <span data-key="predicted">축제가 없었을 때의 예측</span>
            <span data-key="range">예측 90% 범위</span>
            <em>이 기간의 예측 평균을 100%로 놓은 비율</em>
          </p>
          <DailyPlot daily={daily} start={festival.start} end={festival.end} />
        </Part>
      )}

      {results.length > 1 && !singleCategory && (
        <Part title="업종별 매출 (축제의 판정은 전체 매출로만 합니다)">
          <table>
            <thead>
              <tr>
                <th>업종</th>
                <th>축제 전과 비교</th>
                <th>축제가 없었을 때와 비교 (90% 구간)</th>
                <th>판정</th>
              </tr>
            </thead>
            <tbody>
              {results.map((result) => (
                <tr key={result.category}>
                  <td>{result.category}</td>
                  <td>{pct(result.naive_pct)}</td>
                  <td>
                    <b>{pct(result.lift_pct)}</b> ({interval(result.lift_low, result.lift_high)})
                  </td>
                  <td>
                    <StatusBadge status={result.status} lift={result.lift_pct} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Part>
      )}

      {years.length > 1 && (
        <Part title="해마다의 결산과 효과">
          {yearLine(years, festival) && <p>{yearLine(years, festival)}</p>}
          <table>
            <thead>
              <tr>
                <th>연도</th>
                <th>기간</th>
                <th className="number">결산</th>
                <LiftHeads />
              </tr>
            </thead>
            <tbody>
              {years.map((item) => (
                <tr key={item.event_id} data-current={item.event_id === festival.event_id || undefined}>
                  <td>{item.year}</td>
                  <td>{item.days}일</td>
                  <td className="number">{budget(item.budget_mwon)}</td>
                  <LiftCells item={item} position={position} />
                </tr>
              ))}
            </tbody>
          </table>
        </Part>
      )}

      {nearby && (
        <Part title="옆 동네 매출">
          <p>
            {MEANING[nearby.verdict]} 옆 동네 합계 <b>{pct(nearby.change_pct)}</b> (
            {interval(nearby.change_low, nearby.change_high)}), 축제가 열린 동과 합치면 <b>{pct(nearby.combined_pct)}</b> (
            {interval(nearby.combined_low, nearby.combined_high)})
          </p>
        </Part>
      )}

      <Part title="예산을 정하기 전에 확인할 것">
        {mixedNote(detail) && <p>{mixedNote(detail)}</p>}
        <ul className="paper-checks">
          {checksFor(detail).map((check) => (
            <li key={check.text} data-checked={opinion.checked.includes(check.text) || undefined}>{check.text}</li>
          ))}
        </ul>
      </Part>
      <OpinionPart opinion={opinion} title="검토 의견" choices={BUDGET_CHOICES} lines={2} />
    </Paper>
  )
}
