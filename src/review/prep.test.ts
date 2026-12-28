import { expect, test } from 'vitest'
import type { ReviewKeyword, ReviewSummary } from '../api/client'
import { prepRows } from './prep'

const row = (sentiment: ReviewKeyword['sentiment'], keyword: string, count: number): ReviewKeyword => ({
  area: '교통·주차',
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
  keywords: [row('좋았던 점', '날씨가 좋음', 9), row('아쉬웠던 점', '비로 차질', 2), row('아쉬웠던 점', '주차가 어려움', 6)],
  ...over,
})

test('아쉬웠던 점만 많이 나온 순서로 놓고 준비할 일의 예시를 붙인다', () => {
  const rows = prepRows(reviews())
  expect(rows.map(({ keyword, on }) => [keyword, on])).toEqual([
    ['주차가 어려움', false],
    ['비로 차질', false],
  ])
  expect(rows[0]?.text).toContain('임시 주차장')
})

test('고쳐 쓴 글은 비워 두었더라도 예시로 되돌리지 않는다', () => {
  const rows = prepRows(reviews(), { '주차가 어려움': { on: true, text: '' }, '비로 차질': { on: false, text: '천막을 빌린다' } })
  expect(rows.map(({ on, text }) => [on, text])).toEqual([
    [true, ''],
    [false, '천막을 빌린다'],
  ])
})

test('모르는 키워드는 빈칸으로 두고 직접 적게 한다', () => {
  expect(prepRows(reviews({ keywords: [row('아쉬웠던 점', '새 키워드', 1)] }))[0]?.text).toBe('')
})

test('후기가 없거나 적으면 목록을 만들지 않는다', () => {
  expect(prepRows(null)).toEqual([])
  expect(prepRows(reviews({ verdict: null }))).toEqual([])
})
