import { useSearchParams } from 'react-router'
import { useFestivals, useSummary } from '../api/queries'
import { CompareList } from '../budget/CompareList'
import { budgetPeriod, festivalRows, summarize } from '../budget/compare'
import { Findings } from '../budget/Findings'
import { Choices, Loaded, Select } from '../components'
import { FestivalTable } from '../FestivalTable'
import { OpinionForm, useOpinion } from '../opinion/OpinionForm'
import { CATEGORIES, CITIES } from '../options'
import { ComparePaper } from '../report/ComparePaper'

/** 같은 시의 공시 결산과 카드 매출 추정치를 비교한다. */
export function Budget() {
  const [params, setParams] = useSearchParams()
  const city = CITIES.find((name) => name === params.get('city')) ?? ''
  const category = CATEGORIES.find((name) => name === params.get('category')) ?? ''
  const period = budgetPeriod(params.get('year'))
  const set = (key: string, value: string) =>
    setParams(
      (previous) => {
        if (value) previous.set(key, value)
        else previous.delete(key)
        return previous
      },
      { replace: true },
    )
  const [opinion, setOpinion] = useOpinion(`비교표-${city || '전체'}${period === 'latest' ? '' : `-${period}`}`)
  const summary = useSummary()
  const chance = summary.data?.expected_false_positive
  const query = useFestivals(category ? { category } : {})
  const years = [...new Set(query.data?.items.map((item) => item.year))]
    .sort((a, b) => b - a)
  const periodOptions = [
    ['all', '전체 회차'],
    ...years.map((year) => [String(year), `${year}년`] as const),
  ] as const
  const items = (query.data?.items ?? []).filter((item) => !city || item.city === city)
  const rows = festivalRows(items, period)
  const printPending = query.isPending || query.isPlaceholderData || summary.isPending

  return (
    <article className="sheet budget">
      <div className="hero">
        <h1>{city ? `${city}시 축제 결산과 카드 매출 변화` : '축제 결산과 카드 매출 변화'}</h1>
        <p className="lead">공시 결산과 {category ? `${category} 업종 ` : ''}카드 매출 변화 추정치를 견줘 봅니다.</p>
        <div className="conditions">
          <Choices
            name="city"
            label="시"
            value={city}
            options={[['', '전체'], ...CITIES.map((name) => [name, name] as const)]}
            onChange={(value) => set('city', value)}
          />
          <Select
            label="비교 회차"
            placeholder="축제별 최신 회차"
            value={period === 'latest' ? '' : String(period)}
            onChange={(value) => set('year', value)}
            options={periodOptions}
          />
          {CATEGORIES.length > 0 && (
            <Select
              label="효과를 볼 업종"
              placeholder="전체 매출"
              value={category}
              onChange={(value) => set('category', value)}
              options={CATEGORIES.map((name) => [name, name] as const)}
            />
          )}
        </div>
        <p className="hero-actions">
          <button type="button" disabled={rows.length === 0 || printPending} onClick={() => window.print()}>
            비교표 PDF로 저장
          </button>
        </p>
      </div>
      <Loaded query={query}>
        {() => {
          if (rows.length === 0)
            return <p className="no-match">고른 시와 회차에 해당하는 축제가 없습니다. 다른 시나 회차를 골라 보세요.</p>
          const sum = summarize(rows)
          return (
            <>
              <ComparePaper city={city} category={category} period={period} rows={rows} sum={sum} chance={chance} opinion={opinion} />
              <Findings rows={rows} sum={sum} city={city} period={period} chance={chance} category={category} />
              <section>
                <h2>축제별 결산과 카드 매출 변화</h2>
                <p>공시 결산이 큰 순서입니다. 축제 이름을 누르면 그 회차의 검토서가 열립니다.{category && ` 검토서의 결론은 ${category} 업종이 아니라 전체 매출로 냅니다.`}</p>
                <CompareList rows={rows} category={category} />
              </section>
              <OpinionForm title="검토 의견을 남기세요" opinion={opinion} onChange={setOpinion} save="비교표 PDF로 저장" printPending={printPending} />
              {period === 'latest' && (
                <section>
                  <details className="all-years">
                    <summary>모든 해를 표로 보기 ({items.length}회차)</summary>
                    <FestivalTable items={items} />
                  </details>
                </section>
              )}
            </>
          )
        }}
      </Loaded>
    </article>
  )
}
