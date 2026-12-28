import { expect, test } from 'vitest'
import { budget, budgetChange, interval, pct, pctPoint, percent, period } from './format'

test('비율은 부호를 붙여 %로 쓴다', () => {
  expect(pct(0.486)).toBe('+48.6%')
  expect(pct(-0.021)).toBe('−2.1%')
  expect(pct(-0.0001)).toBe('0.0%')
})

test('비율의 차이는 %p로 쓴다', () => {
  expect(pctPoint(0.421)).toBe('+42.1%p')
})

test('구간은 양 끝에 부호를 붙인다', () => {
  expect(interval(-0.04, 0.14)).toBe('−4.0%\u00a0~\u00a0+14.0%')
})

test('결산과 앞 해와의 차이는 억 원으로 쓴다', () => {
  expect(budget(2510)).toBe('25.1억 원')
  expect(budgetChange(-80)).toBe('−0.8억 원')
  expect(budgetChange(2)).toBe('비슷')
})

test('날짜별 매출은 부호 없는 비율로 쓴다', () => {
  expect(percent(1.204)).toBe('120%')
})

test('모르는 결산은 0이 아니라 공시 없음', () => {
  expect(budget(null)).toBe('공시 없음')
  expect(budget(0)).toBe('0.0억 원')
})

test('기간은 월과 일로 쓰고 하루면 한 번만 쓴다', () => {
  expect(period('2025-09-26', '2025-10-01')).toBe('9월\u00a026일\u00a0~\u00a010월\u00a01일')
  expect(period('2025-05-05', '2025-05-05')).toBe('5월 5일')
})
