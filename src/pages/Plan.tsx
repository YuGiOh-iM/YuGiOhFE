import { Link, useSearchParams } from 'react-router'
import type { FestivalItem } from '../api/client'
import { useFestivals, useSimilar } from '../api/queries'
import { Choices, Loaded } from '../components'
import { Hero } from '../decor/Hero'
import { budget, interval } from '../format'
import { CONDITIONS, planPath, toFilter } from '../plan/conditions'
import { PlanSteps } from '../plan/PlanSteps'
import { tally } from '../plan/scale'
import { SimilarList } from '../plan/SimilarList'

const FEW = 5
const ALL = {}

const byName = (items: FestivalItem[]) =>
  items.toSorted((a, b) => a.city.localeCompare(b.city, 'ko') || a.name.localeCompare(b.name, 'ko') || b.year - a.year)

export function Plan() {
  // 조건을 주소에 두어 돌아보기에서 이어 오거나 링크로 나눌 수 있게 한다.
  const [params, setParams] = useSearchParams()
  const query = useSimilar(toFilter(params))
  const festivals = useFestivals(ALL).data?.items ?? []
  const from = festivals.find((item) => item.event_id === params.get('from'))
  /** 지난 축제를 고르면 그 축제의 조건을 그대로 채운다. */
  const start = (eventId: string) => {
    const festival = festivals.find((item) => item.event_id === eventId)
    setParams(festival ? planPath(festival).split('?')[1] : {}, { replace: true })
  }
  const choose = (key: string, value: string) =>
    setParams(
      (previous) => {
        if (value) previous.set(key, value)
        else previous.delete(key)
        return previous
      },
      { replace: true },
    )

  return (
    <article className="sheet">
      <Hero>
        <PlanSteps current={1} from={params.get('from')} search={params.toString()} />
        <h1>어떤 축제를 준비하나요?</h1>
        <p className="lead">조건이 비슷한 지난 축제의 예산과 효과를 찾습니다. 새 축제의 매출을 예측하지는 않습니다.</p>
        <label className="field start-from">
          지난 축제에서 시작하기
          <select value={from?.event_id ?? ''} onChange={(event) => start(event.target.value)}>
            <option value="">고르지 않음 (새로 만드는 축제)</option>
            {[...Map.groupBy(byName(festivals), (item) => item.city)].map(([city, items]) => (
              <optgroup key={city} label={city}>
                {items.map((item) => (
                  <option key={item.event_id} value={item.event_id}>
                    {item.name} {item.year}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="conditions">
          {CONDITIONS.map(({ key, label, options }) => (
            <Choices
              key={key}
              name={key}
              label={label}
              value={options.find(([option]) => option === params.get(key))?.[0] ?? ''}
              options={[['', '상관없음'], ...options]}
              onChange={(value) => choose(key, value)}
            />
          ))}
        </div>
      </Hero>
      <Loaded query={query}>
        {(data) =>
          data.count === 0 ? (
            <div role="status" className="no-match">
              <p>조건이 모두 맞는 지난 축제가 없습니다. 조건을 하나씩 ‘상관없음’으로 바꿔 보세요.</p>
              <button type="button" onClick={() => setParams({}, { replace: true })}>
                조건 모두 지우기
              </button>
            </div>
          ) : (
            <>
              <dl className="plan-answer" aria-live="polite">
                <div>
                  <dt>비슷한 지난 축제</dt>
                  <dd>{data.count}건</dd>
                  {data.count < FEW && <dd className="note">사례가 적으니 참고만 하세요.</dd>}
                </div>
                <div>
                  <dt>결산 가운데 값</dt>
                  <dd>{budget(data.budget_median_mwon)}</dd>
                </div>
                <div>
                  <dt>매출 효과 추정이 가장 작은 축제 ~ 큰 축제</dt>
                  <dd>
                    {data.lift_min !== null && data.lift_max !== null
                      ? interval(data.lift_min, data.lift_max)
                      : '분석 전'}
                  </dd>
                  <dd className="note">
                    효과를 추정한 {data.analyzed_count}건: {tally(data.items)}
                  </dd>
                </div>
              </dl>
              <section>
                <h2>지난 축제는 효과가 어땠을까요?</h2>
                <SimilarList items={data.items} from={from?.event_id} />
              </section>
              <section className="next-step next-plan">
                <div>
                  <h2>찾은 근거로 기획 메모를 써 보세요</h2>
                  <p>목적과 바꿀 점을 적으면 비슷한 축제의 예산과 효과를 붙여 한 장으로 만듭니다.</p>
                </div>
                <Link className="open" to={`/plan/memo?${params}`}>
                  기획 메모 쓰기
                </Link>
              </section>
            </>
          )
        }
      </Loaded>
    </article>
  )
}
