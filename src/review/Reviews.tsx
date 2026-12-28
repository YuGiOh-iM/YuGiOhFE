import type { ReviewKeyword, ReviewSummary } from '../api/client'
import { Tag } from '../plan/Tag'
import { keywordsOf, overview, tallies } from './overview'
import './reviews.css'

const SIDES = [
  ['좋았던 점', 'good'],
  ['아쉬웠던 점', 'bad'],
] as const
/** 처음에 보여 주는 키워드 수. 나머지는 펼쳐서 본다. */
const FIRST = 5

/** 다녀온 후기를 집계한 결과. 후기가 적으면 한두 사람의 의견일 수 있어 키워드를 보여 주지 않는다. */
export function Reviews({ reviews }: { reviews: ReviewSummary | null }) {
  const largest = Math.max(1, ...(reviews?.keywords ?? []).map((row) => row.count))
  return (
    <section className="reviews">
      <h2>
        <Tag icon="talk">다녀온 사람들은 어땠을까요?</Tag>
      </h2>
      <p className="reviews-lead">{overview(reviews)}</p>
      {reviews && reviews.verdict && (
        <>
          <Tally reviews={reviews} />
          <div className="review-sides">
            {SIDES.map(([side, icon]) => (
              <div key={side} data-side={icon}>
                <h3>
                  <Tag icon={icon}>{side}</Tag>
                </h3>
                <Keywords rows={keywordsOf(reviews, side)} largest={largest} />
              </div>
            ))}
          </div>
          <p className="note">
            블로그 같은 인터넷 글을 AI가 나눠 센 결과라 틀린 것이 있을 수 있습니다. 이런 글에는 좋은 이야기가 많은 편입니다.
            매출 효과를 계산할 때는 쓰지 않았습니다.
          </p>
        </>
      )}
    </section>
  )
}

function Tally({ reviews }: { reviews: ReviewSummary }) {
  const rows = tallies(reviews)
  return (
    <div className="review-tally">
      <div aria-hidden="true">
        {rows.map(({ key, count }) => (
          <i key={key} data-key={key} style={{ flexGrow: count }} />
        ))}
      </div>
      <ul>
        {rows.map(({ key, label, count }) => (
          <li key={key} data-key={key}>
            {label} <b>{count}건</b>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Keywords({ rows, largest }: { rows: ReviewKeyword[]; largest: number }) {
  if (rows.length === 0) return <p>후기에서 찾지 못했습니다.</p>
  const list = (part: ReviewKeyword[]) => (
    <ul>
      {part.map((row) => (
        <li key={row.keyword}>
          <span>{row.keyword}</span>
          <b>{row.count}건</b>
          <i style={{ width: `${(row.count / largest) * 100}%` }} aria-hidden="true" />
        </li>
      ))}
    </ul>
  )
  const rest = rows.slice(FIRST)
  return (
    <>
      {list(rows.slice(0, FIRST))}
      {rest.length > 0 && (
        <details>
          <summary>{rest.length}개 더 보기</summary>
          {list(rest)}
        </details>
      )}
    </>
  )
}
