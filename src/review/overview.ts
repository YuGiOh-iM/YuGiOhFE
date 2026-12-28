import type { ReviewKeyword, ReviewSummary } from '../api/client'

// 판정은 글 수 말고 다른 값도 보고 정한 것이라, 화면에서 다시 계산하지 않고 받은 값을 그대로 쓴다.
const VERDICT: Record<NonNullable<ReviewSummary['verdict']>, string> = {
  '긍정 우세': '좋았다는 평가가 우세했습니다.',
  엇갈림: '좋았다는 평가와 아쉬웠다는 평가가 엇갈렸습니다.',
  '부정 우세': '아쉬웠다는 평가가 우세했습니다.',
}

/** 후기 칸의 첫 문장. 후기가 없거나 적으면 그 사정을 쓴다. */
export function overview(reviews: ReviewSummary | null): string {
  if (!reviews) return '모은 후기가 없습니다. 평가가 나빴다는 뜻은 아닙니다.'
  if (!reviews.verdict) return `다녀온 후기가 ${reviews.count}건뿐이라 내용을 보여 주지 않습니다.`
  return `다녀온 후기 ${reviews.count}건을 모아 보니, ${VERDICT[reviews.verdict]}`
}

/** 한쪽 키워드만 글 수가 많은 순서로 고른다. */
export const keywordsOf = (reviews: ReviewSummary, side: ReviewKeyword['sentiment']): ReviewKeyword[] =>
  reviews.keywords.filter((row) => row.sentiment === side).sort((a, b) => b.count - a.count)

/** 운영에 참고하기 좋은 두 갈래의 가장 많이 언급된 키워드 */
export function reviewHighlights(reviews: ReviewSummary | null | undefined): ReviewKeyword[] {
  if (!reviews?.verdict) return []
  return [keywordsOf(reviews, '좋았던 점')[0], keywordsOf(reviews, '아쉬웠던 점')[0]]
    .filter((row) => row !== undefined)
}

/** 글을 평가에 따라 나눈 수. 0건인 갈래는 뺀다. */
export const tallies = (reviews: ReviewSummary) =>
  [
    { key: 'good', label: '좋은 평가가 많은 글', count: reviews.positive_count },
    { key: 'tie', label: '반반인 글', count: reviews.tie_count },
    { key: 'bad', label: '아쉬운 평가가 많은 글', count: reviews.negative_count },
    { key: 'none', label: '평가가 없는 글', count: reviews.no_opinion_count },
  ].filter(({ count }) => count > 0)
