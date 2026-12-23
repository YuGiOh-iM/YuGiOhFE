import type { CompositionItem } from '../api/client'

const SMALL = 0.01

/** 구성비가 가장 많이 늘어난 항목으로 쓰는 한 문장. 효과가 아니라 모습의 차이만 말한다. */
export function headline(composition: CompositionItem[]): string {
  if (composition.length === 0) return '아직 분석하지 않은 축제입니다.'
  // 화면에 쓰는 0.1%p 단위로 견주어, 같으면 앞에 나온 항목을 쓴다.
  const change = (row: CompositionItem) => Math.round((row.during - row.before) * 1000) / 1000
  const top = composition.reduce((best, row) => (change(row) > change(best) ? row : best))
  if (change(top) < SMALL) return '축제 때도 소비 모습은 평소와 비슷했습니다.'
  return `축제 때는 ‘${top.label}’ 매출의 비중이 가장 크게 늘었습니다.`
}
