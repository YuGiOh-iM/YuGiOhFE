import { expect, test } from 'vitest'
import { budget, eokChange, interval, pct, pctPoint, period } from './format'

test('비율은 부호를 붙여 %로 쓴다', () => {
  expect(pct(0.486)).toBe('+48.6%')
  expect(pct(-0.021)).toBe('−2.1%')
  expect(pct(-0.0001)).toBe('0.0%')
})

test('비율의 차이는 %p로 쓴다', () => {
  expect(pctPoint(0.421)).toBe('+42.1%p')
})

test('구간은 양 끝에 부호를 붙인다', () => {
  expect(interval(-0.04, 0.14)).toBe('−4.0% ~ +14.0%')
})

test('원과 백만 원을 억 원으로 바꾼다', () => {
  expect(eokChange(300_000_000)).toBe('+3.0억 원')
  expect(eokChange(15_000_000)).toBe('+1,500만 원')
  expect(eokChange(-5_000_000)).toBe('−500만 원')
  expect(eokChange(0)).toBe('0원')
  expect(budget(2510)).toBe('25.1억 원')
})

test('모르는 결산은 0이 아니라 공시 없음', () => {
  expect(budget(null)).toBe('공시 없음')
  expect(budget(0)).toBe('0.0억 원')
})

test('기간은 월과 일로 쓰고 하루면 한 번만 쓴다', () => {
  expect(period('2025-09-26', '2025-10-01')).toBe('9월 26일 ~ 10월 1일')
  expect(period('2025-05-05', '2025-05-05')).toBe('5월 5일')
})
