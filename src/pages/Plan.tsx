import { Link, useSearchParams } from 'react-router'
import { useFestivals, useSimilar } from '../api/queries'
import { Choices, Loaded } from '../components'
import { BudgetDots } from '../plan/BudgetDots'
import { hasBudget } from '../plan/budgets'
import { CONDITIONS, planStartPath, toFilter } from '../plan/conditions'
import { LiftDots } from '../plan/LiftDots'
import { MAX_PICKS, pickedFrom, picksOf, togglePick } from '../plan/picks'
import { PlanSteps } from '../plan/PlanSteps'
import { ReferenceCards } from '../plan/ReferenceCards'
import { Tag } from '../plan/Tag'
import { groupKey } from '../room/search'

const FEW = 5
const ALL = {}

export function Plan() {
  // 조건을 주소에 두어 돌아보기에서 이어 오거나 링크로 나눌 수 있게 한다.
  const [params, setParams] = useSearchParams()
  const query = useSimilar(toFilter(params))
  const festivals = useFestivals(ALL).data?.items ?? []
  const from = festivals.find((item) => item.event_id === params.get('from'))
  const picks = picksOf(params)
  const picked = pickedFrom(festivals, picks)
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
    <article className="sheet chalk">
      <div className="hero">
        <PlanSteps current={1} from={params.get('from')} search={params.toString()} />
        <h1>어떤 조건의 축제인가요?</h1>
        <p className="lead">조건이 비슷한 지난 축제가 얼마를 썼는지 보고, 참고할 축제를 고릅니다. 새 축제의 매출을 예측하지는 않습니다.</p>
        <p className="start-from">
          {from ? (
            <>
              <b>
                {from.name} {from.year}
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
            <>
              <p className="similar-count" aria-live="polite">
                조건에 맞는 {data.count}회차 · 축제 {new Set(data.items.map(groupKey)).size}개 · 결산 확인 {data.items.filter(hasBudget).length}회차
              </p>
              <div className="past-look">
                <section>
                  <h2>
                    <Tag icon="budget">비슷한 축제는 보통 얼마를 썼을까요?</Tag>
                  </h2>
                  <BudgetDots items={data.items} picks={picks} from={from} />
                </section>
                <section>
                  <h2>
                    <Tag icon="sales">매출은 얼마나 달라졌을까요?</Tag>
                  </h2>
                  <LiftDots items={data.items} picks={picks} />
                </section>
                <p className="note">점 하나가 축제 하나입니다. 점을 가리키면 이름이 나오고, 흰 테두리는 참고하려고 고른 축제입니다.</p>
              </div>
              <section>
                <h2>참고할 축제를 골라 보세요</h2>
                <p className="note" aria-live="polite">
                  {data.count < FEW && '사례가 적으니 참고용으로 보세요. '}판정이 분명한 축제부터 놓았고, 같은 축제는 조건에 맞는 최신 회차를 보여 줍니다. 카드를 누르면 검토서가 열립니다.
                </p>
                <ReferenceCards items={data.items} from={from?.event_id} picks={picks} onPick={pick} />
              </section>
            </>
          )
        }
      </Loaded>
      <section className="picked" data-any={picks.length > 0 || undefined}>
        <div aria-live="polite">
          <h2>
            참고할 축제 {picks.length}/{MAX_PICKS}
          </h2>
          {picked.length > 0 ? (
            <ul>
              {picked.map((item) => (
                <li key={item.event_id}>
                  <button type="button" onClick={() => pick(item.event_id)}>
                    {item.name} {item.year} <span aria-hidden="true">×</span>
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
