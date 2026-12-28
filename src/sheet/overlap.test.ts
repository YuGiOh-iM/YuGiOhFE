import { expect, test } from 'vitest'
import { overlapText } from './overlap'

test('모델이라는 말 대신 쉬운 말로 바꿔 쓴다', () => {
  const note = '계산 방법에 따라 추정값이 크게 다릅니다. 지금 모델 +7%, 이전 모델 +24%입니다.'
  expect(overlapText({ kind: '방법에 따라 다름', start: null, end: null, note, source_url: null })).toBe(
    '방법에 따라 다름: 계산 방법에 따라 추정값이 크게 다릅니다. 이 검토서에서는 +7%, 앞서 쓰던 계산 방법으로는 +24%입니다.',
  )
})
