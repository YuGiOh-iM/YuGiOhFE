import { expect, test } from 'vitest'
import type { CompositionItem, FestivalItem } from '../api/client'
import { memoFacts } from './facts'

const item = (over: object = {}) =>
  ({ name: '가을축제', year: 2025, budget_mwon: 1000, status: '효과 불분명', lift_pct: 0.02, lift_low: -0.1, lift_high: 0.1, ...over }) as FestivalItem
const row = (kind: string, label: string, before: number, during: number) => ({ kind, label, before, during }) as CompositionItem

test('지난 축제에서 본 것을 칸마다 나눠 적는다', () => {
  const facts = memoFacts({
    past: item(),
    composition: [row('시간대', '15~17시', 0.14, 0.17), row('시간대', '13~15시', 0.2, 0.185), row('업종', '음식', 0.3, 0.305)],
    similar: [100, 200, 300, 400, 500].map((budget_mwon) => item({ budget_mwon })),
    picked: [item({ name: '봄축제', status: '공개', lift_pct: 0.189 }), item({ name: '여름축제', budget_mwon: null })],
  })
  expect(facts.name).toEqual(['가을축제'])
  expect(facts.budget).toEqual([
    '가을축제 2025 결산: 10.0억 원',
    '비슷한 지난 축제 5건 중 절반쯤이 쓴 돈: 2.0억\u00a0원\u00a0~\u00a04.0억\u00a0원',
    '참고한 축제: 봄축제 2025 10.0억 원',
  ])
  // 1%p가 안 되는 업종의 차이는 적지 않는다.
  expect(facts.change).toEqual(['지난 축제 때 시간대: 15~17시 비중이 가장 커짐(+3.0%p), 13~15시 비중이 가장 작아짐(−1.5%p)'])
  expect(facts.conclusion).toEqual([
    '가을축제 2025: 매출이 늘었는지 줄었는지 뚜렷하지 않음',
    '봄축제 2025: 매출이 늘어난 것으로 추정(+18.9%)',
    '여름축제 2025: 매출이 늘었는지 줄었는지 뚜렷하지 않음',
  ])
})

test('판정하지 않은 축제는 효과를 말하지 않고, 근거가 없으면 비워 둔다', () => {
  expect(memoFacts({ past: item({ status: '장기' }), composition: [], similar: [], picked: [] }).conclusion).toEqual([
    '가을축제 2025: 매출 효과를 판정하지 않음',
  ])
  expect(Object.values(memoFacts({ composition: [], similar: [], picked: [] })).flat()).toEqual([])
})
