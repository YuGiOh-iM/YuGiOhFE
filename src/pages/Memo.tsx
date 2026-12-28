import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useFestival, useFestivals, useSimilar } from '../api/queries'
import { Loaded, StatusBadge } from '../components'
import { budget, interval, pct } from '../format'
import { OpinionForm, useOpinion } from '../opinion/OpinionForm'
import { verdict } from '../options'
import { chosenLabels, toFilter } from '../plan/conditions'
import { memoFacts } from '../plan/facts'
import { pickedFrom, picksOf } from '../plan/picks'
import { PlanSteps } from '../plan/PlanSteps'
import { isEstimated, tally } from '../plan/scale'
import { MemoPaper } from '../report/MemoPaper'

const FIELDS = [
  ['name', '축제 이름', '예: 2027 봄 축제'],
  ['goal', '무엇을 위한 축제인가요?', '예: 평일 저녁에도 상점가를 찾게 한다'],
  ['budget', '예산은 얼마이고, 그렇게 정한 까닭은 무엇인가요?', '예: 12억 원. 비슷한 지난 축제의 가운데 값에 맞췄다'],
  ['change', '지난 축제와 무엇을 다르게 하나요?', '예: 야간 행사를 하루 늘린다'],
  ['conclusion', '결론: 그래서 어떻게 하기로 했나요?', '예: 예산은 지난해 수준으로 두고, 저녁 행사를 늘려 연다'],
] as const
type Draft = Partial<Record<(typeof FIELDS)[number][0], string>>
const SAVED = 'plan-memo'
const isEmpty = (draft: Draft) => !Object.values(draft).some((text) => text.trim())
const ROWS = 5
const ALL = {}

function load(): Draft {
  try {
    return JSON.parse(localStorage.getItem(SAVED) ?? '{}')
  } catch {
    return {}
  }
}

/** 기획자가 적은 내용에 비슷한 지난 축제의 근거를 붙여 보고서로 인쇄한다. */
export function Memo() {
  const [params] = useSearchParams()
  const from = params.get('from')
  const similar = useSimilar(toFilter(params))
  const festivals = useFestivals(ALL).data?.items ?? []
  const past = festivals.find((item) => item.event_id === from)
  const picked = pickedFrom(festivals, picksOf(params))
  const composition = useFestival(from ?? '').data?.composition ?? []
  const facts = memoFacts({ past, composition, similar: similar.data?.items ?? [], picked })
  const [draft, setDraft] = useState(load)
  // 잘못 지워도 되돌릴 수 있게 지우기 전 내용을 들고 있는다.
  const [erased, setErased] = useState<Draft>()
  useEffect(() => {
    try {
      localStorage.setItem(SAVED, JSON.stringify(draft))
    } catch {
      // 저장이 막힌 브라우저에서도 쓰고 인쇄할 수 있다.
    }
  }, [draft])
  const [opinion, setOpinion] = useOpinion('기획 메모')
  const chosen = chosenLabels(params)
  const insert = (key: keyof typeof facts, fact: string) => {
    const text = draft[key]?.trimEnd()
    setDraft({ ...draft, [key]: text ? `${text}\n${fact}` : fact })
  }

  return (
    <article className="sheet memo">
      <MemoPaper
        name={draft.name?.trim() ?? ''}
        written={FIELDS.flatMap(([key, label]) => {
          const text = draft[key]?.trim()
          return key !== 'name' && key !== 'conclusion' && text ? [[label, text]] : []
        })}
        conclusion={draft.conclusion?.trim() ?? ''}
        params={params}
        past={past}
        similar={similar.data}
        picked={picked}
        opinion={opinion}
      />
      <div className="hero">
        <PlanSteps current={2} from={from} search={params.toString()} />
        <h1>{draft.name?.trim() || '새 축제 기획 메모'}</h1>
        <p className="lead">
          {chosen.length > 0 ? chosen.join(', ') : '조건을 고르지 않아 모든 지난 축제와 견줍니다.'}
        </p>
      </div>

      <section className="memo-form">
        <h2>기획 내용</h2>
        <p className="note">칸 아래의 근거는 앞에서 본 값입니다. 누르면 칸에 들어갑니다.</p>
        {FIELDS.map(([key, label, example]) => (
          <div key={key} className="memo-field" data-field={key}>
            <label>
              {label}
              <textarea
                rows={key === 'name' ? 1 : 2}
                placeholder={example}
                value={draft[key] ?? ''}
                onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
              />
            </label>
            {facts[key].length > 0 && (
              <ul className="memo-facts">
                {facts[key].map((fact) => {
                  const used = draft[key]?.includes(fact) ?? false
                  return (
                    <li key={fact}>
                      <button type="button" disabled={used} onClick={() => insert(key, fact)}>
                        <span aria-hidden="true">{used ? '✓' : '+'}</span> {fact}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        ))}
        <div className="memo-end">
          <p className="note">적은 내용은 이 브라우저에만 자동으로 저장되고 서버로 보내지 않습니다.</p>
          {erased && isEmpty(draft) ? (
            <button
              type="button"
              onClick={() => {
                setDraft(erased)
                setErased(undefined)
              }}
            >
              지운 내용 되돌리기
            </button>
          ) : (
            !isEmpty(draft) && (
              <button
                type="button"
                onClick={() => {
                  setErased(draft)
                  setDraft({})
                }}
              >
                모두 지우고 새로 쓰기
              </button>
            )
          )}
        </div>
      </section>

      {past && (
        <section>
          <h2>지난 축제는 어땠나요?</h2>
          <p>
            <b>
              {past.name} {past.year}
            </b>{' '}
            {past.start} ~ {past.end}, 결산 {budget(past.budget_mwon)}
          </p>
          <p>
            <StatusBadge status={past.status} lift={past.lift_pct} /> {verdict(past.status, past.lift_pct)}
            {isEstimated(past) &&
              ` 매출 효과 추정 ${pct(past.lift_pct)} (90% 구간 ${interval(past.lift_low, past.lift_high)})`}
          </p>
        </section>
      )}

      <section>
        <h2>비슷한 지난 축제</h2>
        <Loaded query={similar}>
          {(data) => {
            if (data.count === 0 && picked.length === 0) return <p>조건이 모두 맞는 지난 축제가 없습니다.</p>
            const rows = picked.length
              ? picked
              : data.items.toSorted((a, b) => b.start.localeCompare(a.start)).slice(0, ROWS)
            return (
              <>
                {data.count > 0 && (
                  <p>
                    조건이 비슷한 {data.count}건의 결산 가운데 값은 <b>{budget(data.budget_median_mwon)}</b>입니다.{' '}
                    {data.lift_min !== null && data.lift_max !== null && (
                      <>
                        효과를 추정한 {data.analyzed_count}건은 매출이 <b>{interval(data.lift_min, data.lift_max)}</b>{' '}
                        달라진 것으로 추정됐습니다({tally(data.items)}).
                      </>
                    )}
                  </p>
                )}
                <h3>{picked.length ? '참고하려고 고른 축제' : '최근에 열린 비슷한 축제'}</h3>
                <div className="table-scroll past-table">
                  <table>
                    <thead>
                      <tr>
                        <th>축제</th>
                        <th>기간</th>
                        <th>결산</th>
                        <th>매출 효과 추정 (90% 구간)</th>
                        <th>판정</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((item) => (
                        <tr key={item.event_id}>
                          <td>
                            {item.name} {item.year} ({item.city}시)
                          </td>
                          <td>{item.days}일</td>
                          <td className="spent">{budget(item.budget_mwon)}</td>
                          <td>
                            {isEstimated(item) ? (
                              <>
                                <span className="lift">{pct(item.lift_pct)}</span>{' '}
                                <span className="range">({interval(item.lift_low, item.lift_high)})</span>
                              </>
                            ) : (
                              '추정 없음'
                            )}
                          </td>
                          <td>
                            <StatusBadge status={item.status} lift={item.lift_pct} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {picked.length === 0 && (
                  <p className="note">
                    {data.count > ROWS && `최근 ${ROWS}건만 적었습니다. `}
                    <Link to={`/plan/similar?${params}`}>참고할 축제를 직접 고르기</Link>
                  </p>
                )}
              </>
            )
          }}
        </Loaded>
        <p className="note">지난 축제의 추정 결과이며, 새 축제의 매출을 예측한 값이 아닙니다. 카드 매출만 다룹니다.</p>
      </section>
      <OpinionForm title="협의 의견을 남기세요" opinion={opinion} onChange={setOpinion} />
    </article>
  )
}
