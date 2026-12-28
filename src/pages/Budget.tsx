import { useSearchParams } from 'react-router'
import { useFestivals, useSummary } from '../api/queries'
import { CompareList } from '../budget/CompareList'
import { festivalRows, summarize } from '../budget/compare'
import { Choices, Loaded, Select } from '../components'
import { FestivalTable } from '../FestivalTable'
import { budget } from '../format'
import { OpinionForm, useOpinion } from '../opinion/OpinionForm'
import { CATEGORIES, CITIES } from '../options'
import { CutNote } from '../plan/CutNote'
import { isEstimated } from '../plan/scale'
import { Tag } from '../plan/Tag'
import { ComparePaper } from '../report/ComparePaper'

/** 예산 담당자의 시작 화면. 한 시의 축제를 나란히 놓고 본 뒤 축제마다 검토서를 연다. */
export function Budget() {
  // 고른 조건을 주소에 남겨서 새로고침하거나 공유해도 그대로 보이게 한다.
  const [params, setParams] = useSearchParams()
  const city = params.get('city') ?? ''
  // 고를 수 없는 업종이 적힌 옛 주소로 들어오면 전체 매출을 보여 준다.
  const category = CATEGORIES.find((name) => name === params.get('category')) ?? ''
  const set = (key: string, value: string) =>
    setParams(
      (previous) => {
        if (value) previous.set(key, value)
        else previous.delete(key)
        return previous
      },
      { replace: true },
    )
  const [opinion, setOpinion] = useOpinion(`비교표-${city || '전체'}`)
  const chance = useSummary().data?.expected_false_positive
  const query = useFestivals({ city: city || undefined, category: category || undefined })

  return (
    <article className="sheet budget">
      <div className="hero">
        <h1>{city ? `${city}시 축제, 예산만큼 효과가 있었을까요?` : '어느 시의 축제 예산을 검토하나요?'}</h1>
        <p className="lead">
          축제마다 얼마를 썼고 {category ? `${category} 업종 ` : ''}매출이 얼마나 늘었는지 나란히 봅니다.
        </p>
        <div className="conditions">
          <Choices
            name="city"
            label="시"
            value={city}
            options={[['', '전체'], ...CITIES.map((name) => [name, name] as const)]}
            onChange={(value) => set('city', value)}
          />
          {CATEGORIES.length > 0 && (
            <Select
              label="효과를 볼 업종"
              value={category}
              onChange={(value) => set('category', value)}
              options={CATEGORIES.map((name) => [name, name] as const)}
            />
          )}
        </div>
        <p className="hero-actions">
          <button type="button" onClick={() => window.print()}>
            비교표 인쇄하거나 PDF로 저장
          </button>
        </p>
      </div>
      <Loaded query={query}>
        {({ items }) => {
          if (items.length === 0)
            return <p className="no-match">이 조건에 맞는 축제가 없습니다. 다른 시를 골라 보세요.</p>
          const rows = festivalRows(items)
          const sum = summarize(rows)
          return (
            <>
              <ComparePaper city={city} category={category} rows={rows} sum={sum} chance={chance} opinion={opinion} />
              <dl className="budget-sum" aria-live="polite">
                <div>
                  <dt>
                    <Tag icon="goal">{city ? `${city}시 축제` : '10개 시 축제'}</Tag>
                  </dt>
                  <dd>{sum.count}개</dd>
                  <dd className="note">축제마다 가장 최근 해만 셌습니다.</dd>
                </div>
                <div>
                  <dt>
                    <Tag icon="budget">최근 결산 합계</Tag>
                  </dt>
                  <dd>{budget(sum.total)}</dd>
                  {sum.total !== null && sum.unknown > 0 && (
                    <dd className="note">공시 없는 {sum.unknown}개는 뺐습니다.</dd>
                  )}
                </div>
                <div>
                  <dt>
                    <Tag icon="sales">매출이 늘어난 것으로 추정</Tag>
                  </dt>
                  <dd>{sum.up}개</dd>
                  <dd>
                    <Verdicts sum={sum} />
                  </dd>
                </div>
              </dl>
              <section>
                <h2>축제마다 결산과 효과를 견줘 보세요</h2>
                <p>최근 결산이 큰 순서입니다. 축제 이름을 누르면 예산 검토서가 열립니다.</p>
                <ul className="how-to-read">
                  <li>
                    <i data-mark="dot" />
                    <span>
                      <b>점</b> 축제가 없었을 때보다 매출이 달라진 비율(추정)
                    </span>
                  </li>
                  <li>
                    <i data-mark="range" />
                    <span>
                      <b>가로선</b> 실제 값이 있을 법한 범위(90% 구간)
                    </span>
                  </li>
                  <li>
                    <i data-mark="zero" />
                    <span>
                      <b>세로선</b> 0%. 가로선이 여기에 걸치면 효과가 있었다고 말하기 어렵습니다.
                    </span>
                  </li>
                </ul>
                <p className="note">
                  <CutNote items={rows.map((row) => row.latest).filter(isEstimated)} />
                </p>
                <CompareList rows={rows} />
                {chance !== undefined && (
                  <p className="note">
                    판정을 볼 때 주의하세요. 효과가 없어도 우연히 증가나 감소로 나올 수 있는 축제가 분석한 전체에서{' '}
                    {chance < 1 ? '1건 미만' : `최대 약 ${Math.round(chance)}건`}입니다. 효과 불분명은 효과가 없다는 뜻이
                    아닙니다.
                  </p>
                )}
              </section>
              <OpinionForm title="검토 의견을 남기세요" opinion={opinion} onChange={setOpinion} />
              <section>
                <details className="all-years">
                  <summary>모든 해를 표로 보기 ({items.length}건)</summary>
                  <FestivalTable items={items} />
                </details>
              </section>
            </>
          )
        }}
      </Loaded>
    </article>
  )
}

/** 축제 하나를 전구 하나로 놓아 판정별로 몇 개인지 보인다. */
function Verdicts({ sum }: { sum: ReturnType<typeof summarize> }) {
  const counts = [
    ['증가 추정', sum.up],
    ['감소 추정', sum.down],
    ['효과 불분명', sum.unclear],
    ['판정 안 함', sum.unjudged],
  ] as const
  return (
    <>
      <span className="verdict-bulbs" aria-hidden="true">
        {counts.flatMap(([label, count]) => Array.from({ length: count }, (_, i) => <i key={label + i} data-tone={label} />))}
      </span>
      <span className="verdict-key">
        {counts.map(([label, count]) => (
          <span key={label}>
            <i data-tone={label} />
            {label} {count}
          </span>
        ))}
      </span>
    </>
  )
}
