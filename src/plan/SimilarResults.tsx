import type { FestivalItem, SimilarResponse } from '../api/client'
import { budget, interval, pct } from '../format'
import { groupKey } from '../room/search'
import { BudgetDots } from './BudgetDots'
import { hasBudget, MIN_DISTRIBUTION_CASES } from './budgets'
import { LiftDots } from './LiftDots'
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
          <strong>{count}회차</strong> · 축제 {festivals}개 · <span className="text-accent-inverse">결산 확인 {spent.length}회차</span>
        </p>
      </div>
      {count < MIN_DISTRIBUTION_CASES ? (
        <div className="case-panel">
          {(spent.length > 0 || estimated.length > 0) && (
            <p className="case-note">
              {spent.length > 0 && '결산은 회차별 참고값입니다. '}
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
                <BudgetDots items={items} picks={picks} from={from} />
              ) : (
                <SampleValues empty="공시 결산이 확인된 회차가 없습니다." rows={spent.map((item) => ({
                  id: item.event_id,
                  name: `${item.name} ${item.year}`,
                  value: budget(item.budget_mwon),
                }))} />
              )}
            </section>
            <section className="plot-panel">
              <h3>카드 매출 변화 추정</h3>
              {showLiftPlot ? (
                <LiftDots items={items} picks={picks} />
              ) : (
                <SampleValues empty="카드 매출 효과를 추정한 회차가 없습니다." rows={estimated.map((item) => ({
                  id: item.event_id,
                  name: `${item.name} ${item.year}`,
                  value: pct(item.lift_pct),
                  range: `90% 구간 ${interval(item.lift_low, item.lift_high)}`,
                }))} />
              )}
            </section>
            {(showBudgetPlot || showLiftPlot) && (
              <p className="note">점 하나는 축제 한 회차입니다. 점을 누르거나 가리키면 이름과 값이 표시됩니다.</p>
            )}
          </div>
          <div className="similar-references">
            <h3>참고할 축제 고르기</h3>
            <p className="note">같은 축제는 조건에 맞는 최신 회차를 보여 줍니다. 축제 이름을 누르면 검토서가 열립니다.</p>
            <ReferenceCards {...referenceProps} />
          </div>
        </>
      )}
    </section>
  )
}

type Sample = { id: string; name: string; value: string; range?: string }

function SampleValues({ rows, empty }: { rows: Sample[]; empty: string }) {
  if (rows.length === 0) return <p className="sample-note">{empty}</p>
  return (
    <>
      <p className="sample-note">확인된 {rows.length}회차의 값입니다.</p>
      <dl className="sample-values">
        {rows.map(({ id, name, value, range }) => (
          <div key={id}>
            <dt>{name}</dt>
            <dd><strong>{value}</strong>{range && <small>{range}</small>}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}
