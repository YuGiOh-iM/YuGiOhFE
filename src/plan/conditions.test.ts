import { expect, test } from 'vitest'
import { chosenLabels, hasPlan, planPath, toFilter } from './conditions'

const params = (query: string) => new URLSearchParams(query)

test('주소의 조건을 API 요청으로 바꾼다', () => {
  expect(toFilter(params('length=short&holiday=false'))).toEqual({ length: 'short', holiday: false })
  expect(toFilter(params(''))).toEqual({})
})

test('모르는 값은 무시한다', () => {
  expect(toFilter(params('season=rainy&holiday=maybe&place=dong'))).toEqual({ place: 'dong' })
})

test('지난 축제의 조건으로 계획 화면 주소를 만든다', () => {
  const autumn = { event_id: 'a', type: '주말 단발형', start: '2025-09-26', main_dong_name: '예시1동', holiday_overlap: [] } as const
  expect(planPath({ ...autumn, holiday_overlap: [] })).toBe('/plan/similar?from=a&length=short&season=autumn&place=dong&holiday=false')
  const winter = { event_id: 'b', type: '장기', start: '2024-12-20', main_dong_name: null, holiday_overlap: ['성탄절'] } as const
  expect(planPath({ ...winter, holiday_overlap: ['성탄절'] })).toBe('/plan/similar?from=b&season=winter&holiday=true')
})

test('고른 조건만 읽을 말로 바꾼다', () => {
  expect(chosenLabels(params('length=short&season=rainy&holiday=false'))).toEqual(['기간 1~3일', '공휴일 안 겹침'])
})

test('조건이 담긴 옛 기획 주소를 알아본다', () => {
  expect(hasPlan(params('from=a'))).toBe(true)
  expect(hasPlan(params('season=autumn'))).toBe(true)
  expect(hasPlan(params('city=수원'))).toBe(false)
})
