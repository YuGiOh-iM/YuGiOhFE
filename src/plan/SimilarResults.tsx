import type { FestivalItem, SimilarResponse } from '../api/client'
import { YearLabel } from '../components'
import { budget, interval, pct } from '../format'
import { groupKey } from '../room/search'
import { hasBudget, MAX_ROWS, MIN_DISTRIBUTION_CASES } from './budgets'
import { BudgetSteps } from './BudgetSteps'
import { LiftSteps } from './LiftSteps'
import { ReferenceCards, ReferenceRows } from './ReferenceCards'
import { isEstimated } from './scale'

type Props = {
  data: SimilarResponse
  from?: FestivalItem
  picks: string[]
  onPick: (id: string) => void
}

export function SimilarResults({ data: { items, count }, from, picks, onPick }: Props) {
  const spent = items.filter(hasBudget)
  const estimated = items.filter(isEstimated)
  const festivals = new Set(items.map(groupKey)).size
  const showBudgetPlot = spent.length >= MIN_DISTRIBUTION_CASES
  const showLiftPlot = estimated.length >= MIN_DISTRIBUTION_CASES
  const referenceProps = { items, from: from?.event_id, picks, onPick }

  return (
    <section className="similar-results" aria-labelledby="similar-result-title">
      <div className="similar-heading">
        <h2 id="similar-result-title">조건에 맞는 지난 축제</h2>
        <p className="similar-count" aria-live="polite">
          <strong>축제 {count}개</strong> · <span className="text-accent-inverse">그중 결산이 공개된 축제 {spent.length}개</span>
        </p>
        {festivals < count && (
          <p className="similar-years">같은 축제도 열린 해마다 따로 셌습니다. 이름이 같은 축제를 하나로 세면 {festivals}개입니다.</p>
        )}
      </div>
      {count <= MAX_ROWS ? (
        <div className="case-panel">
          {(spent.length > 0 || estimated.length > 0) && (
            <p className="case-note">
              {spent.length > 0 && '결산은 참고로만 보세요. '}
              {estimated.length > 0 && (
                <><strong className="text-accent">90% 구간</strong>이 0%에 걸치면 매출이 늘었는지 줄었는지 구분하기 어렵습니다.</>
              )}
            </p>
          )}
          <ReferenceRows {...referenceProps} />
        </div>
      ) : (
        <>
          <div className="past-look">
            <section className="plot-panel">
              <h3>공시 결산</h3>
              {showBudgetPlot ? (
                <BudgetSteps items={items} from={from} />
              ) : (
                <SampleValues empty="결산이 공개된 축제가 없습니다." rows={spent.map((item) => ({
                  id: item.event_id,
                  name: item.name,
                  year: item.year,
                  value: budget(item.budget_mwon),
                }))} />
              )}
            </section>
            <section className="plot-panel">
              <h3>카드 매출 변화 추정</h3>
              {showLiftPlot ? (
                <LiftSteps items={items} />
              ) : (
                <SampleValues empty="카드 매출 효과를 추정한 축제가 없습니다." rows={estimated.map((item) => ({
                  id: item.event_id,
                  name: item.name,
                  year: item.year,
                  value: pct(item.lift_pct),
                  range: `90% 구간 ${interval(item.lift_low, item.lift_high)}`,
                }))} />
              )}
            </section>
          </div>
          <div className="similar-references">
            <h3>참고할 축제 고르기</h3>
            <p className="note">여러 해 열린 축제는 조건에 맞는 가장 최근 해만 보여 줍니다. 축제 이름을 누르면 검토서가 열립니다.</p>
            <ReferenceCards {...referenceProps} />
          </div>
        </>
      )}
    </section>
  )
}

type Sample = { id: string; name: string; year: number; value: string; range?: string }

function SampleValues({ rows, empty }: { rows: Sample[]; empty: string }) {
  if (rows.length === 0) return <p className="sample-note">{empty}</p>
  return (
    <>
      <p className="sample-note">값이 있는 축제 {rows.length}개입니다.</p>
      <dl className="sample-values">
        {rows.map(({ id, name, year, value, range }) => (
          <div key={id}>
            <dt>{name} <YearLabel year={year} /></dt>
            <dd><strong>{value}</strong>{range && <small>{range}</small>}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}
