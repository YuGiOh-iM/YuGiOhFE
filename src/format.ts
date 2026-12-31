/** 숫자 표시 규칙. API의 비율은 소수(0.05 = 5%), 결산은 백만 원이다. */

const signed = (value: number, unit: string) => {
  const rounded = value.toFixed(1)
  if (Number(rounded) === 0) return `0.0${unit}`
  return `${value > 0 ? '+' : '−'}${rounded.replace('-', '')}${unit}`
}

export const pct = (ratio: number) => signed(ratio * 100, '%')

/** 두 비율의 차이나 구성비 변화 */
export const pctPoint = (ratio: number) => signed(ratio * 100, '%p')

/** 범위가 두 줄로 갈라지지 않게 줄을 바꾸지 않는 빈칸을 쓴다. */
export const range = (from: string, to: string) => `${from} ~ ${to}`.replaceAll(' ', '\u00a0')

export const interval = (low: number, high: number) => range(pct(low), pct(high))

/** 부호 없는 비율. 예측 평균을 100%로 둔 날짜별 매출에 쓴다. */
export const percent = (ratio: number) => `${Math.round(ratio * 100)}%`

/** 결산이 앞 해보다 얼마나 달라졌는지(백만 원 → 억 원) */
export const budgetChange = (mwon: number) => {
  const text = signed(mwon / 100, '억 원')
  return text === '0.0억 원' ? '비슷' : text
}

/** 결산(백만 원) → 억 원 */
export const budget = (mwon: number | null) => (mwon === null ? '공시 없음' : `${(mwon / 100).toFixed(1)}억 원`)

/** 효과가 없다고 가정했을 때 우연히 나올 판정의 기대 건수 */
export function expectedChance(chance: number, analyzed?: number) {
  const scope = analyzed === undefined ? '분석한 모든 축제' : `분석한 축제 ${analyzed}건`
  const count = chance < 1 ? '1건 미만이' : `약 ${Math.round(chance)}건이`
  return `모든 축제에 매출 효과가 없다고 가정하면, ${scope} 중 평균 ${count} 우연히 매출 증가나 매출 감소로 판정될 것으로 예상됩니다.`
}

/** 2025-09-26 → 9월 26일 */
export const day = (iso: string) => {
  const [, month, date] = iso.split('-')
  return `${Number(month)}월 ${Number(date)}일`
}

/** 하루짜리는 날짜 하나로 쓴다. */
export const period = (start: string, end: string) => (start === end ? day(start) : range(day(start), day(end)))
