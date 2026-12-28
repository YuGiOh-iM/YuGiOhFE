import { expect, test } from 'vitest'
import { statusLabel, verdict, whyNotJudged } from './options'

test('공개 판정은 순증률의 방향에 맞춰 쓴다', () => {
  expect(verdict('공개', 0.1)).toContain('늘어난')
  expect(verdict('공개', -0.1)).toContain('줄어든')
})

test('공개된 축제는 방향을 이름으로 쓴다', () => {
  expect(statusLabel('공개', 0.1)).toBe('증가 추정')
  expect(statusLabel('공개', -0.1)).toBe('감소 추정')
  expect(statusLabel(null, null)).toBe('분석 전')
})

test('긴 축제는 기간만 적지 않고 판정하지 않은 까닭을 쓴다', () => {
  expect(statusLabel('장기', null)).toBe('판정 안 함')
  expect(whyNotJudged('장기')).toContain('추정하지 않음')
})
