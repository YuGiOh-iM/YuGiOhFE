import type { FestivalRow, summarize } from '../budget/compare'
import { budget, budgetChange, pct } from '../format'
import type { Opinion } from '../opinion/store'
import { statusLabel } from '../options'
import { CutNote } from '../plan/CutNote'
import { isEstimated, liftScale } from '../plan/scale'
import { LiftCells, LiftHeads } from './LiftCells'
import { OpinionPart, Paper, Part } from './Paper'

type Props = {
  city: string
  category: string
  rows: FestivalRow[]
  sum: ReturnType<typeof summarize>
  chance: number | undefined
  opinion: Opinion
}

/** 한 시의 축제를 나란히 놓은 비교표 */
export function ComparePaper({ city, category, rows, sum, chance, opinion }: Props) {
  const position = liftScale(rows.map((row) => row.latest).filter(isEstimated))
  const years = [...new Set(rows.flatMap((row) => row.years.map((item) => item.year)))].sort()
  const where = city ? '' : '시, '
  return (
    <Paper
      kind="축제 예산 비교표"
      title={city ? `${city}시 축제 예산과 매출 효과` : '10개 시 축제 예산과 매출 효과'}
      facts={[
        ['축제', `${sum.count}개`],
        ['최근 결산 합계', `${budget(sum.total)}${sum.total !== null && sum.unknown > 0 ? ` (공시 없는 ${sum.unknown}개 제외)` : ''}`],
        ['효과를 본 매출', category ? `${category} 업종` : '모든 업종'],
        ['판정', `증가 ${sum.up}, 감소 ${sum.down}, 불분명 ${sum.unclear}, 판정 안 함 ${sum.unjudged}`],
      ]}
    >
      <Part title="가장 최근 해의 결산과 효과">
        <table>
          <thead>
            <tr>
              <th>축제 ({where}연도, 기간)</th>
              <th className="number">결산</th>
              <LiftHeads category={category} />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ name, city: at, latest, change }) => (
              <tr key={latest.event_id}>
                <td>
                  <b>{name}</b>
                  <small>
                    {!city && `${at}시, `}
                    {latest.year}년 {latest.days}일
                  </small>
                </td>
                <td className="number">
                  {budget(latest.budget_mwon)}
                  {change && (
                    <small>
                      {change.year}년보다 {budgetChange(change.mwon)}
                    </small>
                  )}
                </td>
                <LiftCells item={latest} position={position} />
              </tr>
            ))}
          </tbody>
        </table>
        <p className="paper-note">
          결산이 큰 순서이며 효과의 순위가 아닙니다. 점은 추정값, 가로선은 90% 구간, 세로선은 0%입니다. 가로선이 세로선에
          걸치면 효과가 있었다고 말하기 어렵습니다.
          <CutNote items={rows.map((row) => row.latest).filter(isEstimated)} />
        </p>
      </Part>

      {years.length > 1 && (
        <Part title="해마다의 결산과 판정">
          <table className="paper-years">
            <thead>
              <tr>
                <th>축제</th>
                {years.map((year) => (
                  <th key={year}>{year}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.latest.event_id}>
                  <td>
                    <b>{row.name}</b>
                    {!city && <small>{row.city}시</small>}
                  </td>
                  {years.map((year) => {
                    const item = row.years.find((other) => other.year === year)
                    return (
                      <td key={year}>
                        {item ? budget(item.budget_mwon) : '자료 없음'}
                        {item && (
                          <small>
                            {statusLabel(item.status, item.lift_pct)}
                            {isEstimated(item) && ` ${pct(item.lift_pct)}`}
                          </small>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Part>
      )}

      <Part title="읽을 때 주의할 것">
        <ul className="paper-dots">
          <li>효과 불분명은 효과가 없다는 뜻이 아닙니다.</li>
          {chance !== undefined && (
            <li>
              효과가 없어도 우연히 증가나 감소로 나올 수 있는 축제가 분석한 전체에서{' '}
              {chance < 1 ? '1건 미만' : `최대 약 ${Math.round(chance)}건`}입니다.
            </li>
          )}
          <li>예산을 정하기 전에 축제마다 예산 검토서에서 겹친 행사와 공휴일을 확인하세요.</li>
        </ul>
      </Part>
      <OpinionPart opinion={opinion} title="검토 의견" lines={4} />
    </Paper>
  )
}
