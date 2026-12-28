import { expect, test } from 'vitest'
import type { ReviewKeyword, ReviewSummary } from '../api/client'
import { keywordsOf, overview, tallies } from './overview'

const row = (sentiment: ReviewKeyword['sentiment'], keyword: string, count: number): ReviewKeyword => ({
  area: '혼잡·안전',
  sentiment,
  keyword,
  count,
})
const reviews = (over: Partial<ReviewSummary> = {}): ReviewSummary => ({
  model_version: 'test',
  count: 20,
  positive_count: 9,
  tie_count: 4,
  negative_count: 5,
  no_opinion_count: 2,
  verdict: '엇갈림',
  keywords: [],
  ...over,
})

test('판정과 글 수를 함께 쓴다', () => {
  expect(overview(reviews())).toContain('엇갈렸습니다')
  expect(overview(reviews())).toContain('후기 20건')
})

test('글 수와 달라 보여도 받은 판정을 그대로 쓴다', () => {
  expect(overview(reviews({ verdict: '부정 우세' }))).toContain('아쉬웠다는 평가가 우세')
})

test('후기가 적으면 건수만 쓴다', () => {
  const text = overview(reviews({ count: 6, verdict: null }))
  expect(text).toContain('6건뿐')
  expect(text).not.toContain('긍정')
})

test('후기가 없으면 나빴다는 뜻이 아니라고 쓴다', () => {
  expect(overview(null)).toContain('모은 후기가 없습니다')
})

test('한쪽 키워드만 많은 순서로 고른다', () => {
  const keywords = [row('아쉬웠던 점', '주차', 6), row('좋았던 점', '먹거리', 2), row('좋았던 점', '체험', 8)]
  expect(keywordsOf(reviews({ keywords }), '좋았던 점').map((r) => r.keyword)).toEqual(['체험', '먹거리'])
})

test('글 수가 0인 갈래는 빼고 나눈다', () => {
  expect(tallies(reviews({ tie_count: 0, negative_count: 9 })).map(({ key, count }) => [key, count])).toEqual([
    ['good', 9],
    ['bad', 9],
    ['none', 2],
  ])
})
