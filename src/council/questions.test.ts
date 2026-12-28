import { expect, test } from 'vitest'
import type { ResultItem, FestivalDetail, FestivalItem } from '../api/client'
import { questionsFor } from './questions'

const item = (over: object = {}) =>
  ({
    event_id: '수원-가을축제-2024',
    year: 2024,
    start: '2024-10-04',
    holiday_overlap: [],
    long_event_overlap: [],
    budget_mwon: 2200,
    status: '공개',
    status_reason: null,
    lift_pct: 0.26,
    lift_low: 0.12,
    lift_high: 0.45,
    ...over,
  }) as unknown as FestivalItem
const result = (over: object = {}) => ({
  category: '전체', status: '공개', naive_pct: 0.15, lift_pct: 0.26, lift_low: 0.12, lift_high: 0.45, p_value: 0.007, ...over,
})
const detail = (over: object = {}, festival: object = {}) =>
  ({ results: [result()], daily: [], composition: [], nearby: null, overlaps: [], festival: item(festival), ...over }) as unknown as FestivalDetail
const overlap = (kind: string, note = '메모') => ({ kind, start: null, end: null, note, source_url: null })

const ask = (value: FestivalDetail, word: string, years: FestivalItem[] = [], chance?: { expected: number; analyzed: number }) =>
  questionsFor({ detail: value, years, chance }).find(({ question }) => question.includes(word))

test('증가로 판정한 축제는 추정과 구간으로 답한다', () => {
  const found = ask(detail(), '지역 카드 매출은 어떻게 달라졌습니까')!
  expect(found.basis).toBe('known')
  expect(found.answer).toContain('26.0% 늘어난')
  expect(found.chart).toMatchObject({ kind: 'lift', rows: [{ lift_pct: 0.26, range: [0.12, 0.45], status: '공개' }] })
})

test('감소로 판정한 축제는 줄었다고 답한다', () => {
  const value = detail({ results: [result({ lift_pct: -0.14, lift_low: -0.26, lift_high: -0.01 })] }, { lift_pct: -0.14 })
  expect(ask(value, '지역 카드 매출은 어떻게 달라졌습니까')!.answer).toContain('14.0% 줄어든')
  expect(ask(value, '우연')!.evidence[0]).toContain('줄어든 경우')
})

test('방법에 따라 달라지는 판정은 단정하지 않는다', () => {
  const found = ask(detail({ overlaps: [overlap('방법에 따라 다름')] }), '지역 카드 매출은 어떻게 달라졌습니까')!
  expect(found.basis).toBe('partly')
  expect(found.answer).toContain('단정할 수는 없습니다')
})

test('불분명하면 효과가 없다고 하지 않고, 0%가 구간 밖일 때만 까닭을 쓴다', () => {
  const unclear = (low: number, high: number) =>
    detail({ results: [result({ status: '효과 불분명', lift_low: low, lift_high: high })] }, { status: '효과 불분명' })
  expect(ask(unclear(-0.1, 0.2), '지역 카드 매출은 어떻게 달라졌습니까')!.answer).toContain('효과가 없었다는 뜻은 아닙니다')
  expect(ask(unclear(-0.1, 0.2), '지역 카드 매출은 어떻게 달라졌습니까')!.evidence).toEqual([])
  expect(ask(unclear(-0.2, -0.01), '지역 카드 매출은 어떻게 달라졌습니까')!.evidence).toContainEqual(expect.stringContaining('모두 줄어든 쪽이지만'))
  expect(ask(unclear(-0.1, 0.2), '우연')).toBeUndefined()
})

test('효과를 재지 않은 축제는 매출 추정이 필요한 질문을 만들지 않는다', () => {
  const value = detail({ results: [], overlaps: [overlap('강한 비')] }, { status: '장기', lift_pct: null, holiday_overlap: ['한글날'] })
  const all = questionsFor({ detail: value, years: [] })
  expect(all.every(({ basis }) => basis === 'unknown')).toBe(true)
  expect(all).toHaveLength(5)
})

test('겹친 일은 있을 때만 묻고, 예측에 넣지 않은 것은 섞였을 수 있다고 답한다', () => {
  for (const word of ['연휴', '날씨', '다른 행사', '섞인 것', '상관없이']) expect(ask(detail(), word)).toBeUndefined()
  expect(ask(detail({}, { holiday_overlap: ['한글날'] }), '연휴의')!.evidence[0]).toContain('한글날')
  expect(ask(detail({ overlaps: [overlap('콘서트')] }), '다른 행사')!.answer).toContain('떼어 내지 못했습니다')
  const both = ask(detail({ overlaps: [overlap('소비쿠폰'), overlap('지역화폐 혜택')] }), '소비쿠폰')!
  expect(both.question).toBe('소비쿠폰이나 지역화폐 혜택의 영향이 섞인 것 아닙니까?')
  expect(both.answer).toContain('예측에 넣지 않아')
})

test('옆 동네는 판정대로 답하고, 계산하지 못했으면 모른다고 한다', () => {
  const nearby = (verdict: string) => ({ verdict, change_pct: 0, change_low: 0, change_high: 0, combined_pct: 0, combined_low: 0, combined_high: 0 })
  expect(ask(detail(), '옆 동네')!.basis).toBe('unknown')
  expect(ask(detail({ nearby: nearby('구분 안 됨') }), '옆 동네')!.basis).toBe('partly')
  expect(ask(detail({ nearby: nearby('줄었다') }), '옆 동네')!.answer).toContain('옮겨 왔을 수 있습니다')
})

test('여러 해의 판정을 세어 답한다', () => {
  const years = [item({ year: 2022, status: '효과 불분명' }), item({ year: 2023 }), item(), item({ year: 2021, status: '장기', lift_pct: null })]
  expect(ask(detail(), '해마다', years)!.answer).toBe(
    '판정한 3개 해 가운데 2개 해는 늘어난 것으로 추정됩니다. 나머지 1개 해는 뚜렷하지 않았습니다.',
  )
  expect(ask(detail(), '해마다', [item()])).toBeUndefined()
})

test('예산이 늘어서 효과가 커졌다고 답하지 않는다', () => {
  const before = (over: object) => [item({ year: 2023, start: '2023-10-07', budget_mwon: 1400, ...over }), item()]
  const same = ask(detail(), '결산이', before({}))!
  expect(same.question).toContain('8.0억 원 늘었는데')
  expect(same.answer).toContain('말하기 어렵습니다')
  expect(ask(detail(), '결산이', before({ lift_low: -0.2, lift_high: 0.1 }))!.answer).toContain('예산 때문에 달라졌다고 할 수는 없습니다')
  expect(ask(detail(), '결산이', before({ budget_mwon: null }))).toBeUndefined()
})

test('업종은 효과를 계산하지 않았으면 비중만 말한다', () => {
  const composition = [
    { kind: '업종', label: '음식', before: 0.42, during: 0.46 },
    { kind: '업종', label: '소매', before: 0.58, during: 0.54 },
  ]
  const found = ask(detail({ composition }), '어느 업종')!
  expect(found.basis).toBe('partly')
  expect(found.answer).toContain('‘음식’')
  expect(found.evidence[0]).toContain('효과를 추정한 값이 아닙니다')
  const food = (over: Partial<ResultItem>) => ask(detail({ results: [result(), result({ category: '음식', ...over })] }), '어느 업종')!
  expect(food({}).basis).toBe('known')
  expect(food({}).answer).toContain('늘어난 것으로 추정')
  expect(food({ lift_pct: -0.09 }).answer).toContain('줄어든 것으로 추정')
  expect(food({ status: '효과 불분명' })).toMatchObject({ basis: 'partly', answer: expect.stringContaining('가리기 어렵습니다') })
})

test('답할 수 없는 질문에는 준비할 자료를 적는다', () => {
  const all = questionsFor({ detail: detail({}, { budget_mwon: null }), years: [] })
  const unknown = all.filter(({ basis }) => basis === 'unknown')
  expect(unknown.length).toBeGreaterThan(0)
  expect(unknown.every(({ prepare }) => prepare)).toBe(true)
  expect(ask(detail({}, { budget_mwon: null }), '들인 돈')!.answer).toContain('결산이 없고')
})
