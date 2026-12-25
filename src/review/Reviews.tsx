import type { ReviewKeyword, ReviewSummary } from '../api/client'
import { percent } from '../format'
import { keywordsOf, overview } from './overview'

const SIDES = ['좋았던 점', '아쉬웠던 점'] as const

/** 다녀온 후기를 집계한 결과. 후기가 적으면 한두 사람의 의견일 수 있어 키워드를 보여 주지 않는다. */
export function Reviews({ reviews }: { reviews: ReviewSummary | null }) {
  const largest = Math.max(1, ...(reviews?.keywords ?? []).map((row) => row.count))
  return (
    <section className="reviews" data-empty={!reviews?.verdict}>
      <h2>다녀온 사람들은 어땠을까요?</h2>
      <p>{overview(reviews)}</p>
      {reviews && reviews.verdict && (
        <>
          <div className="review-sides">
            {SIDES.map((side) => (
              <Side key={side} side={side} rows={keywordsOf(reviews, side)} total={reviews.count} largest={largest} />
            ))}
          </div>
          <p className="note">
            막대는 그 말이 나온 글 수입니다. AI 모델이 분류한 결과라 틀린 것이 있을 수 있습니다. 블로그 후기는 좋은
            이야기가 많은 편이고, 매출 효과 계산에는 쓰지 않았습니다.
          </p>
        </>
      )}
    </section>
  )
}

type SideProps = { side: string; rows: ReviewKeyword[]; total: number; largest: number }

function Side({ side, rows, total, largest }: SideProps) {
  return (
    <div data-side={side}>
      <h3>{side}</h3>
      {rows.length === 0 ? (
        <p>후기에서 찾지 못했습니다.</p>
      ) : (
        <ul>
          {rows.map((row) => (
            <li key={row.keyword}>
              <span>
                <small>{row.area}</small> {row.keyword}
              </span>
              <span className="review-count">
                <b>{row.count}건</b> {percent(row.count / total)}
              </span>
              <i style={{ width: `${(row.count / largest) * 100}%` }} aria-hidden="true" />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
