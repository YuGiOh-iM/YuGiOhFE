import { expect, test } from 'vitest'
import { IN_PLAN, viewOf } from './view'

test('주소로 메뉴를 정한다', () => {
  expect(viewOf({ pathname: '/' })).toBe('tree')
  expect(viewOf({ pathname: '/budget' })).toBe('budget')
  expect(viewOf({ pathname: '/festivals/a', state: null })).toBe('budget')
  expect(viewOf({ pathname: '/plan/similar' })).toBe('plan')
  expect(viewOf({ pathname: '/festivals/a/review' })).toBe('plan')
})

test('기획하다가 연 검토서와 예상 질문은 축제 기획에 머문다', () => {
  expect(viewOf({ pathname: '/festivals/a', state: IN_PLAN })).toBe('plan')
  expect(viewOf({ pathname: '/festivals/a/questions', state: IN_PLAN })).toBe('plan')
  expect(viewOf({ pathname: '/budget', state: IN_PLAN })).toBe('budget')
})
