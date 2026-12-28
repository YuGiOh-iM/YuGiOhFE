import { expect, test } from 'vitest'
import { bar, reach, subject } from './errors'

test('막대는 0을 가운데 두고 같은 자로 그린다', () => {
  const limit = reach([{ low: -0.1, high: 0.05 }, { low: -0.05, high: 0.2 }])
  expect(limit).toBe(0.2)
  expect(bar({ low: -0.1, high: 0.1 }, limit)).toEqual({ left: '25%', width: '50%' })
})

test('자를 넘는 막대는 끝에서 자른다', () => {
  expect(bar({ low: -1, high: 1 }, 0.5)).toEqual({ left: '0%', width: '100%' })
})

test('모델 이름에 맞는 조사를 붙인다', () => {
  expect(subject('우리 팀 모델')).toBe('우리 팀 모델이')
  expect(subject('Chronos-2')).toBe('Chronos-2가')
})
