import { useSearchParams } from 'react-router'
import { useSimilar } from '../api/queries'
import { Loaded } from '../components'
import { Hero } from '../decor/Hero'
import { budget, interval } from '../format'
import { CONDITIONS, toFilter } from '../plan/conditions'
import { SimilarList } from '../plan/SimilarList'

const FEW = 5

export function Plan() {
  // 조건을 주소에 두어 돌아보기에서 이어 오거나 링크로 나눌 수 있게 한다.
  const [params, setParams] = useSearchParams()
  const query = useSimilar(toFilter(params))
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
        <h1>어떤 축제를 준비하나요?</h1>
        <p className="lead">조건이 비슷한 지난 축제의 예산과 효과를 찾습니다. 새 축제의 매출을 예측하지는 않습니다.</p>
        <div className="conditions">
          {CONDITIONS.map(({ key, label, options }) => (
            <fieldset key={key}>
              <legend>{label}</legend>
              <div className="segments">
                {[['', '상관없음'] as const, ...options].map(([value, text]) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name={key}
                      checked={
                        (options.some(([option]) => option === params.get(key)) ? params.get(key) : '') === value
                      }
                      onChange={() => choose(key, value)}
                    />
                    <span>{text}</span>
                  </label>
                ))}
              </div>
            </fieldset>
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
                  <dt>순증률 추정이 가장 작은 축제 ~ 큰 축제</dt>
                  <dd>
                    {data.lift_min !== null && data.lift_max !== null
                      ? interval(data.lift_min, data.lift_max)
                      : '분석 전'}
                  </dd>
                  <dd className="note">순증률을 추정한 축제 {data.analyzed_count}건</dd>
                </div>
              </dl>
              <section>
                <h2>지난 축제는 효과가 어땠을까요?</h2>
                <SimilarList items={data.items} />
              </section>
            </>
          )
        }
      </Loaded>
    </article>
  )
}
