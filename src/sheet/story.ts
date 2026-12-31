import type { CompositionItem, DailyItem, FestivalDetail, FestivalItem, ResultItem } from '../api/client'
import { pct } from '../format'
import { isEstimated } from '../plan/scale'
import { eventKinds } from './checks'

type Compared = Pick<ResultItem, 'naive_pct' | 'lift_pct' | 'status'>

const BASE = 100
/** 축제 전 7일과 이만큼 안에서 다르면 비슷한 때로 본다. */
const NEAR = 0.05
const SMALL = 0.01
/** 예측의 변화와 이만큼 다르면 축제 전 7일이 평소와 달랐다고 본다. */
const FAR = 0.1

/** 축제가 없었을 때의 매출을 100으로 놓고 견준 값. 막대 길이에만 쓴다. */
export const amounts = ({ naive_pct, lift_pct }: { naive_pct?: number; lift_pct: number }) => ({
  before: naive_pct === undefined ? null : (BASE * (1 + lift_pct)) / (1 + naive_pct),
  without: BASE,
  real: BASE * (1 + lift_pct),
})

/** 축제가 없었을 때보다 얼마나 많고 적은지. 실제 매출액으로 읽히지 않게 금액으로 쓰지 않는다. */
export function gap(value: number) {
  // 늘 때와 줄 때를 똑같이 반올림한다. 옆에 적힌 소수 한 자리 값에서 반올림해 둘이 어긋나지 않게 한다.
  const size = Math.round(Number(Math.abs(value - BASE).toFixed(1)))
  if (size === 0) return '비슷함'
  return `${size}% ${value > BASE ? '많음' : '적음'}`
}

/** 판정이 분명한 검토서 결론의 큰 글자. "축제가 없었을 때보다" 뒤에 이어 읽는다. */
export const change = (lift: number) => {
  const size = (Math.abs(lift) * 100).toFixed(1)
  return size === '0.0' ? '거의 같았습니다' : `${size}% ${lift > 0 ? '많았습니다' : '적었습니다'}`
}

/** 판정이 분명하지 않을 때 추정치를 어떻게 읽을지 말한다. */
export function unclearLine(lift: number) {
  const size = (Math.abs(lift) * 100).toFixed(1)
  if (size === '0.0') return '추정치로는 축제가 없었을 때와 거의 같습니다.'
  return `추정치는 ${size}% ${lift > 0 ? '많지만' : '적지만'}, 이 정도 차이는 축제가 없어도 생길 수 있습니다.`
}

/** 구간이 0%에 걸치지 않는데도 불분명하면, 숫자와 판정이 어긋나 보이지 않게 까닭을 적는다. */
export function oneSidedNote({ status, lift_low, lift_high }: Pick<ResultItem, 'status' | 'lift_low' | 'lift_high'>) {
  if (status !== '효과 불분명' || (lift_low <= 0 && lift_high >= 0)) return null
  return `범위가 모두 ${lift_low > 0 ? '늘어난' : '줄어든'} 쪽이지만, 판정 기준은 다 넘지 못해 판단을 보류했습니다.`
}

/** 비율 옆에 붙여 크기를 어떻게 읽을지 말한다. */
export function effectLine(result: Pick<Compared, 'lift_pct' | 'status'>) {
  if (result.status === '공개') return `축제가 없었을 때의 ${(1 + result.lift_pct).toFixed(2)}배가 팔린 것으로 추정됩니다.`
  if (Math.round(amounts(result).real) === BASE) return '축제가 없었을 때와 거의 같게 팔렸습니다.'
  return '이 정도 차이는 축제가 없어도 생길 수 있습니다.'
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

/** 예측 매출끼리 견준 변화와, 축제 전 7일의 실제 매출이 예측과 달랐던 비율. 날짜별 자료가 없으면 null이다. */
export function weekBefore(daily: DailyItem[], { start, end }: Pick<FestivalItem, 'start' | 'end'>) {
  const before = daily.filter(({ date }) => date < start).slice(-7)
  const during = daily.filter(({ date }) => date >= start && date <= end)
  if (before.length === 0 || during.length === 0) return null
  const expected = mean(before.map((day) => day.predicted))
  return {
    shift: mean(during.map((day) => day.predicted)) / expected - 1,
    surprise: mean(before.map((day) => day.actual)) / expected - 1,
  }
}

/** 축제 전 7일과 견준 숫자와 축제 효과가 왜 다른지 */
export function beforeReason(result: Compared, week: ReturnType<typeof weekBefore>) {
  // 축제 전 7일에서 축제가 없었을 때까지 달라진 비율
  const shift = (1 + result.naive_pct) / (1 + result.lift_pct) - 1
  const compared = `축제 전 7일보다 매출이 ${(Math.abs(result.naive_pct) * 100).toFixed(1)}% ${result.naive_pct < 0 ? '줄었습니다' : '늘었습니다'}.`
  if (Math.abs(shift) < NEAR) return `${compared} 축제가 없었어도 축제 전 7일과 비슷하게 팔렸을 때라, 축제 효과와 크게 다르지 않습니다.`
  const size = `${Math.round(Math.abs(shift) * 100)}%`
  const without = shift > 0 ? `하지만 축제가 없었어도 축제 전 7일보다 ${size} 더 팔렸을 때입니다.` : `하지만 축제가 없었다면 축제 전 7일보다 ${size} 덜 팔렸을 때입니다.`
  // 축제 전 7일이 예측과 많이 달랐으면 요일, 공휴일, 날씨만으로 설명하지 않는다.
  if (week && Math.abs(week.shift - shift) >= FAR) {
    const surprise = `${Math.round(Math.abs(week.surprise) * 100)}% ${week.surprise > 0 ? '많았던' : '적었던'}`
    return `${compared} ${without} 이 차이에는 축제 전 7일의 매출이 예측보다 ${surprise} 영향도 들어 있어, 요일, 공휴일, 날씨만으로 달라진 것은 아닙니다.`
  }
  return shift > 0
    ? `${compared} ${without} 요일, 공휴일, 날씨처럼 축제가 아닌 이유로 늘었을 몫은 축제 효과에서 뺐습니다.`
    : `${compared} ${without} 요일, 공휴일, 날씨처럼 축제가 아닌 이유로 줄었을 몫을 감안해 축제 효과를 계산했습니다.`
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
