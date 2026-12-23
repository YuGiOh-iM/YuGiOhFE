import { expect, test } from 'vitest'
import type { CompositionItem } from '../api/client'
import { headline } from './headline'

const row = (label: string, before: number, during: number): CompositionItem => ({ kind: '시간대', label, before, during })

test('비중이 가장 많이 늘어난 항목을 말한다', () => {
  expect(headline([row('낮', 0.6, 0.5), row('밤', 0.4, 0.5)])).toContain('‘밤’')
})

test('1%p보다 작은 차이는 비슷하다고 쓴다', () => {
  expect(headline([row('낮', 0.6, 0.595), row('밤', 0.4, 0.405)])).toContain('비슷')
})

test('구성비가 없으면 분석 전이라고 쓴다', () => {
  expect(headline([])).toContain('아직 분석하지 않은')
})
