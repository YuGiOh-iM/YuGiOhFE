import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useFestivals, useSimilar } from '../api/queries'
import { Choices, Loaded, YearLabel } from '../components'
import { CONDITIONS, planStartPath, toFilter } from '../plan/conditions'
import { comparedIds, MAX_PICKS, pickedFrom, picksOf, togglePick } from '../plan/picks'
import { PlanSteps } from '../plan/PlanSteps'
import { SimilarResults } from '../plan/SimilarResults'

const ALL = {}

export function Plan() {
  // 조건을 주소에 두어 돌아보기에서 이어 오거나 링크로 나눌 수 있게 한다.
  const [params, setParams] = useSearchParams()
  const query = useSimilar(toFilter(params))
  const festivals = useFestivals(ALL).data?.items ?? []
  const from = festivals.find((item) => item.event_id === params.get('from'))
  const picks = picksOf(params)
  const picked = pickedFrom(festivals, picks)
  const [showPicked, setShowPicked] = useState(false)
  const pick = (id: string) => setParams((previous) => togglePick(previous, id), { replace: true })
  // 조건만 지우고 고른 축제는 남긴다.
  const cleared = new URLSearchParams(params)
  CONDITIONS.forEach(({ key }) => cleared.delete(key))
  const choose = (key: string, value: string) =>
    setParams(
      (previous) => {
        if (value) previous.set(key, value)
        else previous.delete(key)
        return previous
      },
      { replace: true },
    )

  const chosen = CONDITIONS.flatMap(({ key, label, options }) => {
    const text = options.find(([option]) => option === params.get(key))?.[1]
    return text ? [{ key, label, text }] : []
  })

  return (
    <article className="sheet chalk similar-plan">
      <div className="hero">
        <PlanSteps current={1} from={params.get('from')} search={params.toString()} />
        <h1>어떤 조건의 축제인가요?</h1>
        <p className="lead">조건이 비슷한 지난 축제가 얼마를 썼는지 보고, 참고할 축제를 고릅니다. 새 축제의 매출을 예측하지는 않습니다.</p>
        <p className="start-from">
          {from ? (
            <>
              <b>
                {from.name} <YearLabel year={from.year} />
              </b>
              의 조건에서 시작했습니다.
            </>
          ) : (
            '새로 만드는 축제로 시작했습니다.'
          )}{' '}
          <Link to={from ? '/plan' : planStartPath(params.toString())}>{from ? '다른 축제 고르기' : '지난 축제에서 시작하기'}</Link>
        </p>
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
      </div>
      <Loaded query={query}>
        {(data) =>
          data.count === 0 ? (
            <div role="status" className="no-match">
              <p>
                {chosen.length > 1
                  ? '조건이 모두 맞는 지난 축제가 없습니다. 하나씩 빼고 찾아보세요.'
                  : '이 조건에 맞는 지난 축제가 없습니다.'}
              </p>
              {chosen.length > 1 &&
                chosen.map(({ key, label, text }) => (
                  <button key={key} type="button" onClick={() => choose(key, '')}>
                    {label} ‘{text}’ 빼기
                  </button>
                ))}
              <button type="button" onClick={() => setParams(cleared, { replace: true })}>
                조건 모두 지우기
              </button>
            </div>
          ) : (
            <SimilarResults data={data} from={from} picks={picks} onPick={pick} />
          )
        }
      </Loaded>
      <section className="picked" data-any={picks.length > 0 || undefined}>
        <div aria-live="polite">
          <div className="picked-head">
            <h2>
              참고할 축제 {picks.length}/{MAX_PICKS}
            </h2>
            {comparedIds(params).length > 1 && (
              <Link className="picked-compare" to={`/plan/compare?${params}`}>
                나란히 비교하기
              </Link>
            )}
            {picked.length > 0 && (
              <button
                type="button"
                className="picked-toggle"
                aria-controls="picked-festivals"
                aria-expanded={showPicked}
                onClick={() => setShowPicked((open) => !open)}
              >
                {showPicked ? '선택 목록 접기' : '선택 목록 보기'}
              </button>
            )}
          </div>
          {picked.length > 0 ? (
            <ul id="picked-festivals" data-expanded={showPicked || undefined}>
              {picked.map((item) => (
                <li key={item.event_id}>
                  <button type="button" onClick={() => pick(item.event_id)}>
                    {item.name} <YearLabel year={item.year} /> <span aria-hidden="true">×</span>
                    <span className="unseen">빼기</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>고른 축제는 기획 메모에 근거로 들어갑니다.</p>
          )}
        </div>
        <Link className="open mobile-primary" to={`/plan/memo?${params}`}>
          기획 메모 쓰기
        </Link>
      </section>
    </article>
  )
}
