import type { ModelComparison } from '../api/client'

export type Model = ModelComparison['models'][number]
export type Tested = ModelComparison['events'][number]

/** 여러 막대를 같은 자로 그릴 때 쓰는 양 끝. 0(딱 맞음)이 늘 가운데에 온다. */
export const reach = (ranges: { low: number; high: number }[]) =>
  Math.max(...ranges.map(({ low, high }) => Math.max(-low, high)))

/** 막대의 왼쪽 끝과 길이(%). 자를 넘는 몫은 자른다. */
export function bar({ low, high }: { low: number; high: number }, limit: number) {
  const at = (value: number) => 50 + (Math.max(-limit, Math.min(limit, value)) / limit) * 50
  return { left: `${at(low)}%`, width: `${at(high) - at(low)}%` }
}

/** 오차 범위가 가장 좁은 모델 */
export const closest = (models: Model[]) => models.reduce((best, model) => (model.width < best.width ? model : best))

/** 받침이 있으면 '이', 없으면 '가'. 숫자로 끝나는 이름은 읽는 소리를 따른다. */
export function subject(name: string) {
  const last = name.at(-1)!
  const code = last.charCodeAt(0) - 0xac00
  const closed = code >= 0 && code < 11172 ? code % 28 > 0 : '013678'.includes(last)
  return `${name}${closed ? '이' : '가'}`
}
