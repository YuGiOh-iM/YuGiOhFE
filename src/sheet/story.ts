import type { CompositionItem, FestivalDetail, FestivalItem, ResultItem } from '../api/client'
import { pct } from '../format'
import { isEstimated } from '../plan/scale'
import { eventKinds } from './checks'

type Compared = Pick<ResultItem, 'naive_pct' | 'lift_pct' | 'status'>

const BASE = 100
/** 축제 전 7일과 이만큼 안에서 다르면 비슷한 때로 본다. */
const NEAR = 0.05
const SMALL = 0.01

/** 축제가 없었을 때의 매출을 100으로 놓고 견준 값. 막대 길이에만 쓴다. */
export const amounts = ({ naive_pct, lift_pct }: { naive_pct?: number; lift_pct: number }) => ({
  before: naive_pct === undefined ? null : (BASE * (1 + lift_pct)) / (1 + naive_pct),
  without: BASE,
  real: BASE * (1 + lift_pct),
})

/** 축제가 없었을 때보다 얼마나 많고 적은지. 실제 매출액으로 읽히지 않게 금액으로 쓰지 않는다. */
export function gap(value: number) {
  const diff = Math.round(value - BASE)
  if (diff === 0) return '비슷함'
  return `${Math.abs(diff)}% ${diff > 0 ? '많음' : '적음'}`
}

/** 검토서 결론의 큰 글자. "매출이 축제가 없었을 때보다" 뒤에 이어 읽는다. */
export const change = (lift: number) => {
  const size = (Math.abs(lift) * 100).toFixed(1)
  return size === '0.0' ? '거의 같았습니다' : `${size}% ${lift > 0 ? '많았습니다' : '적었습니다'}`
}

/** 비율 옆에 붙여 크기를 어떻게 읽을지 말한다. */
export function effectLine(result: Pick<Compared, 'lift_pct' | 'status'>) {
  if (result.status === '공개') return `축제가 없었을 때의 ${(1 + result.lift_pct).toFixed(2)}배가 팔린 것으로 추정됩니다.`
  if (Math.round(amounts(result).real) === BASE) return '축제가 없었을 때와 거의 같게 팔렸습니다.'
  return '이 정도 차이는 축제가 없어도 생길 수 있습니다.'
}

/** 축제 전 7일과 견준 숫자와 축제 효과가 왜 다른지 */
export function beforeReason(result: Compared) {
  // 축제 전 7일에서 축제가 없었을 때까지 달라진 비율
  const shift = (1 + result.naive_pct) / (1 + result.lift_pct) - 1
  const compared = `축제 전 7일보다 매출이 ${(Math.abs(result.naive_pct) * 100).toFixed(1)}% ${result.naive_pct < 0 ? '줄었습니다' : '늘었습니다'}.`
  if (Math.abs(shift) < NEAR) return `${compared} 축제가 없었어도 축제 전 7일과 비슷하게 팔렸을 때라, 축제 효과와 크게 다르지 않습니다.`
  const size = `${Math.round(Math.abs(shift) * 100)}%`
  return shift > 0
    ? `${compared} 하지만 축제가 없었어도 축제 전 7일보다 ${size} 더 팔렸을 때입니다. 요일, 공휴일, 날씨처럼 축제가 아닌 이유로 늘었을 몫은 축제 효과에서 뺐습니다.`
    : `${compared} 하지만 축제가 없었다면 축제 전 7일보다 ${size} 덜 팔렸을 때입니다. 요일, 공휴일, 날씨처럼 축제가 아닌 이유로 줄었을 몫을 감안해 축제 효과를 계산했습니다.`
}

/** 바로 앞에 열린 같은 축제와 효과를 견준다. 추정 범위가 겹치면 어느 쪽이 크다고 하지 않는다. */
export function yearLine(years: FestivalItem[], festival: FestivalItem) {
  if (!isEstimated(festival)) return null
  const last = years.filter((item) => item.start < festival.start).filter(isEstimated).at(-1)
  if (!last) return null
  const both = `매출 효과는 ${last.year}년 ${pct(last.lift_pct)}, ${festival.year}년 ${pct(festival.lift_pct)}입니다.`
  if (festival.lift_low > last.lift_high) return `${both} ${last.year}년보다 커진 것으로 추정됩니다.`
  if (festival.lift_high < last.lift_low) return `${both} ${last.year}년보다 작아진 것으로 추정됩니다.`
  return `${both} 추정 범위가 겹쳐, 어느 해가 더 컸는지는 가리기 어렵습니다.`
}

const KINDS = [
  ['시간대', '언제'],
  ['업종', '무엇에'],
  ['연령', '누가'],
] as const

/** 축제 때 비중이 가장 커진 시간대, 업종, 연령. 1%p가 안 되면 넣지 않는다. */
export const grown = (composition: CompositionItem[]) =>
  KINDS.flatMap(([kind, ask]) => {
    const [top] = composition
      .filter((row) => row.kind === kind)
      .toSorted((a, b) => b.during - b.before - (a.during - a.before))
    return top && top.during - top.before >= SMALL ? [{ ask, ...top }] : []
  })

/** 축제와 겹쳐 매출에 섞였을 수 있는 일의 이름 */
export const mixedKinds = (detail: FestivalDetail) => [
  ...new Set([...(detail.festival.holiday_overlap.length > 0 ? ['공휴일'] : []), ...eventKinds(detail)]),
]
