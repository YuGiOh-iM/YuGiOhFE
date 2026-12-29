import { Fragment, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router'
import { useFestival, useFestivals, useSimilar, useSummary } from '../api/queries'
import { Loaded, YearLabel } from '../components'
import { interval } from '../format'
import { OpinionForm, useOpinion } from '../opinion/OpinionForm'
import { chosenLabels, toFilter } from '../plan/conditions'
import { draftOpinionKey, memoStorageKey, newDraftId, readDraftId, rememberDraft } from '../plan/drafts'
import { memoFacts } from '../plan/facts'
import { pickedFrom, picksOf } from '../plan/picks'
import { MedianBudget } from '../plan/MedianBudget'
import { PastEffects } from '../plan/PastEffects'
import { PlanSteps } from '../plan/PlanSteps'
import { isEstimated, tally } from '../plan/scale'
import { Tag } from '../plan/Tag'
import { MemoPaper } from '../report/MemoPaper'
import { reviewHighlights } from '../review/overview'
import { prepRows, type Prep } from '../review/prep'
import { PrepList } from '../review/PrepList'

const FIELDS = [
  ['goal', '무엇을 위한 축제인가요?', '예: 평일 저녁에도 상점가를 찾게 한다'],
  ['budget', '예산은 얼마이고, 그렇게 정한 까닭은 무엇인가요?', '예: 12억 원. 비슷한 지난 축제의 중간값에 맞췄다'],
  ['change', '지난 축제와 무엇을 다르게 하나요?', '예: 야간 행사를 하루 늘린다'],
  ['conclusion', '결론: 그래서 어떻게 하기로 했나요?', '예: 예산은 지난해 수준으로 두고, 저녁 행사를 늘려 연다'],
] as const
type Key = 'name' | (typeof FIELDS)[number][0]
type Draft = Partial<Record<Key, string>> & { prep?: Prep }
const isEmpty = ({ prep = {}, ...texts }: Draft) =>
  !Object.values(texts).some((text) => text.trim()) && !Object.values(prep).some(({ on }) => on)
const ROWS = 5
const ALL = {}

function load(storageKey: string): Draft {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? '{}')
  } catch {
    return {}
  }
}

/** 기획자가 적은 내용에 비슷한 지난 축제의 근거를 붙여 보고서로 인쇄한다. */
export function Memo() {
  const [params] = useSearchParams()
  const { hash } = useLocation()
  const from = params.get('from')
  const draftId = readDraftId(params)
  const [fallbackId] = useState(newDraftId)
  if (!from && !draftId) {
    const next = new URLSearchParams(params)
    next.set('draft', fallbackId)
    return <Navigate replace to={{ pathname: '/plan/memo', search: `?${next}`, hash }} />
  }
  const storageKey = memoStorageKey(from, draftId)
  return <MemoFor key={storageKey} from={from} draftId={draftId} storageKey={storageKey} />
}

function MemoFor({ from, draftId, storageKey }: { from: string | null; draftId: string | null; storageKey: string }) {
  const [params] = useSearchParams()
  const similar = useSimilar(toFilter(params))
  const festivalList = useFestivals(ALL)
  const festivals = festivalList.data?.items ?? []
  const summary = useSummary()
  const printPending = similar.isPending || festivalList.isPending || summary.isPending
  const past = festivals.find((item) => item.event_id === from)
  const picked = pickedFrom(festivals, picksOf(params))
  const detail = useFestival(from ?? '').data
  const facts = memoFacts({ past, composition: detail?.composition ?? [], similar: similar.data?.items ?? [], picked })
  const reviews = detail?.reviews
  // 아쉬웠던 점은 아래 준비할 일에서 고르므로 여기에는 좋았던 점만 둔다.
  const reviewFacts = detail && reviews ? reviewHighlights(reviews).filter((row) => row.sentiment === '좋았던 점').map(({ sentiment, keyword, count }) =>
    `${detail.festival.name} ${detail.festival.year} 온라인 후기 ${reviews.count}건 중 ${count}건 언급 · ${sentiment} ${keyword}`,
  ) : []
  const { hash } = useLocation()
  const reviewEvidence = useRef<HTMLDivElement>(null)
  const hasReviewEvidence = Boolean(reviews?.verdict)
  useEffect(() => {
    if (hash === '#review-evidence' && hasReviewEvidence) reviewEvidence.current?.scrollIntoView({ block: 'start' })
  }, [hash, hasReviewEvidence])
  const [draft, setDraft] = useState(() => load(storageKey))
  // 잘못 지워도 되돌릴 수 있게 지우기 전 내용을 들고 있는다.
  const [erased, setErased] = useState<{ draft: Draft; said: string }>()
  const [opinion, setOpinion] = useOpinion(draftOpinionKey(from, draftId))
  const search = params.toString()
  const hasContent = !isEmpty(draft) || Boolean(opinion.text.trim() || opinion.author.trim())
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft))
      if (!from && draftId) rememberDraft(draftId, search, draft.name ?? '', hasContent)
    } catch {
      // 저장이 막힌 브라우저에서도 쓰고 인쇄할 수 있다.
    }
  }, [draft, from, draftId, storageKey, search, hasContent])
  const prep = prepRows(reviews, draft.prep)
  const chosen = chosenLabels(params)
  const write = (key: Key, text: string) => setDraft({ ...draft, [key]: text })
  const insert = (key: Key, fact: string) => {
    const text = draft[key]?.trimEnd()
    write(key, text ? `${text}\n${fact}` : fact)
  }
  const factList = (key: Key, suggestions = facts[key]) =>
    suggestions.length > 0 && (
      <ul className="memo-facts">
        {suggestions.map((fact) => {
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
        prep={prep.filter(({ on }) => on)}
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
          {chosen.length > 0 ? chosen.map((text) => text.replaceAll(' ', '\u00a0')).join(', ') : '조건을 고르지 않아 모든 지난 축제와 견줍니다.'}
        </p>
        <p className="note memo-save-note">초안은 <strong className="text-accent-inverse">이 브라우저에 자동 저장</strong>됩니다. 다른 사람에게 전달하려면 PDF로 저장하세요.</p>
      </div>

      <section className="memo-form">
        <h2 className="unseen">기획 내용</h2>
        {FIELDS.some(([key]) => facts[key].length > 0) && (
          <p className="note">+가 붙은 근거는 앞에서 본 값입니다. 누르면 답에 들어갑니다.</p>
        )}
        {FIELDS.map(([key, label, example]) => (
          <Fragment key={key}>
            {key === 'conclusion' && reviews && prep.length > 0 && (
              <PrepList
                total={reviews.count}
                rows={prep}
                onChange={(keyword, value) => setDraft({ ...draft, prep: { ...draft.prep, [keyword]: value } })}
              />
            )}
            <div
              className="memo-field"
              data-field={key}
              {...(key === 'change' && { id: 'review-evidence', ref: reviewEvidence })}
            >
              <label>
                <Tag icon={key}>{label}</Tag>
                <textarea
                  rows={1}
                  placeholder={example}
                  value={draft[key] ?? ''}
                  onChange={(event) => write(key, event.target.value)}
                />
              </label>
              {factList(key)}
              {key === 'change' && reviewFacts.length > 0 && (
                <div className="memo-review-evidence">
                  <p className="text-accent-inverse">후기에서 본 운영 근거</p>
                  {factList('change', reviewFacts)}
                </div>
              )}
            </div>
          </Fragment>
        ))}
        <div className="memo-end">
          {erased && isEmpty(draft) ? (
            <button
              type="button"
              onClick={() => {
                setDraft(erased.draft)
                setOpinion({ text: erased.said })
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
                  setErased({ draft, said: opinion.text })
                  setDraft({})
                  setOpinion({ text: '' })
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
                {data.count > 0 && picked.length === 0 && (
                  <p>
                    <MedianBudget similar={data} />{' '}
                    {data.lift_min !== null && data.lift_max !== null && (
                      <>
                        효과를 추정한 축제 {data.analyzed_count}건은 매출이 <b>{interval(data.lift_min, data.lift_max)}</b>{' '}
                        달라진 것으로 추정됐습니다({tally(data.items)}).
                      </>
                    )}
                  </p>
                )}
                {/* 고른 축제에는 저마다 이름표가 붙는다. */}
                {picked.length === 0 && <h3>최근에 열린 비슷한 축제</h3>}
                {unknown.length < shown.length && (
                  <PastEffects
                    items={shown.filter(isEstimated)}
                    tag={(item) =>
                      item.event_id === from ? '처음에 고른 축제' : picked.length ? '참고하려고 고름' : undefined
                    }
                  />
                )}
                {unknown.length > 0 && (
                  <p>매출 효과를 추정하지 않은 축제: {unknown.map((item, i) => (
                      <Fragment key={item.event_id}>
                        {i > 0 && ', '}
                        {item.name} <YearLabel year={item.year} />
                      </Fragment>
                    ))}</p>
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
        <p className="note">막대는 축제가 없었을 때의 매출을 기준으로 견준 비율입니다. 지난 축제의 추정 결과이며, 새 축제의 매출을 예측한 값이 아닙니다.</p>
      </section>
      <OpinionForm title="협의 의견을 남기세요" opinion={opinion} onChange={setOpinion} save="기획 메모 PDF로 저장" mobilePrimary printPending={printPending} />
    </article>
  )
}
