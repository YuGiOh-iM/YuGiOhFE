import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { FestivalDetail, FestivalItem, ReviewKeyword } from '../api/client'
import { useFestivalDetails } from '../api/queries'
import { BudgetCell, LiftCell, liftRange } from '../budget/cells'
import { Loaded, StatusBadge, YearLabel } from '../components'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../FestivalTable'
import { budget, interval, pct } from '../format'
import { statusLabel } from '../options'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { caseConditions } from '../plan/conditions'
import { comparedIds } from '../plan/picks'
import { PlanSteps } from '../plan/PlanSteps'
import { isEstimated } from '../plan/scale'
import { foodOf, isClear, sharedComplaints } from '../plan/sideBySide'
import { keywordsOf } from '../review/overview'
import { IN_PLAN } from '../room/view'

const KEYWORDS = 3

/** 참고하려고 고른 축제의 결산, 매출, 후기를 한 표에 놓는다. 순위로 읽히지 않게 고른 순서를 지킨다. */
export function PlanCompare() {
  const [params] = useSearchParams()
  const from = params.get('from')
  const ids = comparedIds(params)
  const queries = useFestivalDetails(ids)
  const waiting = queries.find((query) => query.data === undefined)
  return (
    <article className="sheet chalk plan-compare">
      <div className="hero">
        <PlanSteps current={1} from={from} search={params.toString()} />
        <p className="hero-top">
          <Link to={`/plan/similar?${params}`}>참고할 축제 다시 고르기</Link>
        </p>
        <h1>고른 축제는 무엇이 달랐나요?</h1>
        <p className="lead">고른 순서대로 놓았습니다. 순위가 아닙니다.</p>
      </div>
      {ids.length < 2 ? (
        <p className="no-match">나란히 비교하려면 축제를 둘 이상 골라 주세요.</p>
      ) : waiting ? (
        <Loaded query={waiting}>{() => null}</Loaded>
      ) : (
        <SideBySide details={queries.flatMap((query) => query.data ?? [])} from={from} memo={`/plan/memo?${params}`} />
      )}
    </article>
  )
}

function SideBySide({ details, from, memo }: { details: FestivalDetail[]; from: string | null; memo: string }) {
  const festivals = details.map(({ festival }) => festival)
  const foods = details.map(foodOf)
  const largest = Math.max(0, ...festivals.map((item) => item.budget_mwon ?? 0))
  // 전체 매출과 음식 업종도 서로 견줄 수 있게 길이 기준을 하나로 쓴다.
  const range = liftRange([...festivals, ...foods].filter(isClear))
  const shared = sharedComplaints(details)

  const row = (title: string, cell: (detail: FestivalDetail, index: number) => ReactNode, note?: string) => (
    <tr>
      <th scope="row">
        {title}
        {note && <small>{note}</small>}
      </th>
      {details.map((detail, i) => (
        <td key={detail.festival.event_id}>
          <span className="side-name">
            {detail.festival.name} <YearLabel year={detail.festival.year} />
          </span>
          {cell(detail, i)}
        </td>
      ))}
    </tr>
  )

  return (
    <>
      <div className="case-panel side-by-side">
        <table>
          <thead>
            <tr>
              <td />
              {festivals.map((item) => (
                <th key={item.event_id} scope="col">
                  <Face item={item} first={item.event_id === from} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {row('공시 결산', ({ festival }) => <BudgetCell mwon={festival.budget_mwon} largest={largest} />)}
            {row('카드 매출 변화', ({ festival }) => <Sales item={festival} range={range} />, '축제가 없었을 때와 견준 추정')}
            {row('음식 업종 매출 변화', (_, i) => <Sales item={foods[i]!} range={range} />, '참고로 보는 값')}
            {row('다녀온 후기', ({ reviews }) => <ReviewCount reviews={reviews} />)}
            {row('좋았던 점', ({ reviews }) => <Heard reviews={reviews} side="좋았던 점" />)}
            {row('아쉬웠던 점', ({ reviews }) => <Heard reviews={reviews} side="아쉬웠던 점" />)}
          </tbody>
        </table>
        <p className="note">
          후기는 인터넷 글을 AI가 나눠 센 결과입니다. 모은 글 수가 축제마다 달라 건수로 축제의 좋고 나쁨을 견줄 수 없습니다.
        </p>
      </div>
      <section className="picked">
        <div>
          {shared.length > 0 ? (
            <p>
              두 회차 이상에서 나온 아쉬운 점은{' '}
              <b>
                {shared
                  .slice(0, KEYWORDS)
                  .map(({ keyword }) => `‘${keyword.replaceAll(' ', '\u00a0')}’`)
                  .join(', ')}
              </b>
              입니다.
            </p>
          ) : (
            <p>고른 축제는 기획 메모에 근거로 들어갑니다.</p>
          )}
        </div>
        <Link className="open mobile-primary" to={memo}>
          기획 메모 쓰기
        </Link>
      </section>
    </>
  )
}

function Face({ item, first }: { item: FestivalItem; first: boolean }) {
  const photo = PHOTOS[item.name]
  return (
    <>
      <span className="side-photo">
        {photo ? <img src={thumbSrc(photo)} alt="" /> : <Ornament date={item.start} />}
        {first && <em>기준 축제</em>}
      </span>
      <Link to={festivalPath(item.event_id)} state={IN_PLAN}>
        {item.name}
      </Link>{' '}
      <YearLabel year={item.year} />
      <small className="side-condition">
        {item.city}시 · {caseConditions(item)}
      </small>
      <small className="side-mobile-summary">
        {first && <b>기준 회차</b>}
        <span>결산 {budget(item.budget_mwon)}</span>
        <span>카드 매출 {isClear(item) ? pct(item.lift_pct) : statusLabel(item.status, item.lift_pct)}</span>
      </small>
    </>
  )
}

/** 분명한 변화만 숫자와 막대로 쓴다. 불분명하면 크기 대신 알 수 없다고 적는다. */
function Sales({ item, range }: { item: FestivalItem | null; range: ReturnType<typeof liftRange> }) {
  if (!item) return <span className="compare-none">음식 업종 결과가 없음</span>
  if (!isEstimated(item)) return <LiftCell item={item} range={range} />
  return (
    <>
      {isClear(item) ? <LiftCell item={item} range={range} /> : <span className="side-unclear">늘었는지 줄었는지 알 수 없음</span>}
      <small>
        <StatusBadge status={item.status} lift={item.lift_pct} />
        <span>
          90% 구간 <span className="text-accent">{interval(item.lift_low, item.lift_high)}</span>
        </span>
      </small>
    </>
  )
}

type ReviewsProps = Pick<FestivalDetail, 'reviews'>

function ReviewCount({ reviews }: ReviewsProps) {
  if (!reviews) return <span className="compare-none">모은 후기가 없음</span>
  if (!reviews.verdict) return <span className="compare-none">{reviews.count}건뿐이라 내용을 보여 주지 않음</span>
  return `${reviews.count}건`
}

function Heard({ reviews, side }: ReviewsProps & { side: ReviewKeyword['sentiment'] }) {
  if (!reviews?.verdict) return <span className="compare-none">–</span>
  const rows = keywordsOf(reviews, side).slice(0, KEYWORDS)
  if (rows.length === 0) return <span className="compare-none">후기에서 찾지 못함</span>
  return (
    <ul>
      {rows.map(({ keyword, count }) => (
        <li key={keyword}>
          {keyword} <span>{count}건</span>
        </li>
      ))}
    </ul>
  )
}
