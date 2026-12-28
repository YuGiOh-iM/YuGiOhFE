import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useFestival, useFestivals, useSimilar } from '../api/queries'
import { Loaded } from '../components'
import { budget, interval } from '../format'
import { OpinionForm, useOpinion } from '../opinion/OpinionForm'
import { verdict } from '../options'
import { chosenLabels, toFilter } from '../plan/conditions'
import { memoFacts } from '../plan/facts'
import { pickedFrom, picksOf } from '../plan/picks'
import { LiftRows } from '../plan/LiftRows'
import { PlanSteps } from '../plan/PlanSteps'
import { isEstimated, tally } from '../plan/scale'
import { MemoPaper } from '../report/MemoPaper'

const FIELDS = [
  ['goal', '무엇을 위한 축제인가요?', '예: 평일 저녁에도 상점가를 찾게 한다'],
  ['budget', '예산은 얼마이고, 그렇게 정한 까닭은 무엇인가요?', '예: 12억 원. 비슷한 지난 축제의 가운데 값에 맞췄다'],
  ['change', '지난 축제와 무엇을 다르게 하나요?', '예: 야간 행사를 하루 늘린다'],
  ['conclusion', '결론: 그래서 어떻게 하기로 했나요?', '예: 예산은 지난해 수준으로 두고, 저녁 행사를 늘려 연다'],
] as const
/** 질문마다 붙이는 그림. 24칸 안에 선으로 그린다. */
const ICONS: Record<(typeof FIELDS)[number][0], string> = {
  goal: 'M6 21V4M6 5h12l-3 4 3 4H6',
  budget: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M7.5 9l2 6L12 9.5l2.5 5.5 2-6M7 12h10',
  change: 'M4 8h14l-4-4M20 16H6l4 4',
  conclusion: 'M4 13l5 5L20 6',
}
type Key = 'name' | (typeof FIELDS)[number][0]
type Draft = Partial<Record<Key, string>>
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
  const write = (key: Key, text: string) => setDraft({ ...draft, [key]: text })
  const insert = (key: Key, fact: string) => {
    const text = draft[key]?.trimEnd()
    write(key, text ? `${text}\n${fact}` : fact)
  }
  const factList = (key: Key) =>
    facts[key].length > 0 && (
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
    )

  return (
    <article className="sheet chalk memo">
      <MemoPaper
        name={draft.name?.trim() ?? ''}
        written={FIELDS.flatMap(([key, label]) => {
          const text = draft[key]?.trim()
          return key !== 'conclusion' && text ? [[label, text]] : []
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
        <h1 className="unseen">축제 기획 메모</h1>
        <input
          className="memo-name"
          aria-label="축제 이름"
          placeholder="축제 이름을 적으세요"
          autoComplete="off"
          value={draft.name ?? ''}
          onChange={(event) => write('name', event.target.value)}
        />
        {!draft.name?.trim() && factList('name')}
        <p className="lead">
          {chosen.length > 0 ? chosen.join(', ') : '조건을 고르지 않아 모든 지난 축제와 견줍니다.'}
        </p>
      </div>

      <section className="memo-form">
        <h2 className="unseen">기획 내용</h2>
        <p className="note">+가 붙은 근거는 앞에서 본 값입니다. 누르면 답에 들어갑니다.</p>
        {FIELDS.map(([key, label, example]) => (
          <div key={key} className="memo-field" data-field={key}>
            <label>
              <span className="memo-tag">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={ICONS[key]} />
                </svg>
                {label}
              </span>
              <textarea
                rows={1}
                placeholder={example}
                value={draft[key] ?? ''}
                onChange={(event) => write(key, event.target.value)}
              />
            </label>
            {factList(key)}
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

      <section className="memo-past">
        <h2>근거로 본 지난 축제</h2>
        {past && (
          <p>
            <b>
              {past.name} {past.year}
            </b>
            : {verdict(past.status, past.lift_pct)}
          </p>
        )}
        <Loaded query={similar}>
          {(data) => {
            if (data.count === 0 && picked.length === 0) return <p>조건이 모두 맞는 지난 축제가 없습니다.</p>
            const rows = picked.length
              ? picked
              : data.items.toSorted((a, b) => b.start.localeCompare(a.start)).slice(0, ROWS)
            const shown = past && !rows.some((item) => item.event_id === past.event_id) ? [past, ...rows] : rows
            const unknown = shown.filter((item) => !isEstimated(item))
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
                {unknown.length < shown.length && (
                  <LiftRows
                    rows={shown.filter(isEstimated).map((item) => ({
                      name: `${item.name} ${item.year}`,
                      note: `${item.event_id === from ? '처음에 고른 축제, ' : ''}${item.days}일, 결산 ${budget(item.budget_mwon)}`,
                      lift_pct: item.lift_pct,
                      range: [item.lift_low, item.lift_high],
                      status: item.status,
                    }))}
                  />
                )}
                {unknown.length > 0 && (
                  <p>매출 효과를 추정하지 않은 축제: {unknown.map((item) => `${item.name} ${item.year}`).join(', ')}</p>
                )}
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
        <p className="note">점은 매출 효과 추정값, 가로선은 90% 구간입니다. 지난 축제의 추정 결과이며, 새 축제의 매출을 예측한 값이 아닙니다. 카드 매출만 다룹니다.</p>
      </section>
      <OpinionForm title="협의 의견을 남기세요" opinion={opinion} onChange={setOpinion} />
    </article>
  )
}
