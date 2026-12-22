/** 숫자 표시 규칙. API의 비율은 소수(0.05 = 5%), 금액은 원이다. */

const signed = (value: number, unit: string) => {
  const rounded = value.toFixed(1)
  if (Number(rounded) === 0) return `0.0${unit}`
  return `${value > 0 ? '+' : '−'}${rounded.replace('-', '')}${unit}`
}

export const pct = (ratio: number) => signed(ratio * 100, '%')

/** 두 비율의 차이나 구성비 변화 */
export const pctPoint = (ratio: number) => signed(ratio * 100, '%p')

export const interval = (low: number, high: number) => `${pct(low)} ~ ${pct(high)}`

/** 원 → 억 원. 순증액처럼 부호가 필요한 값에 쓴다. */
export const eokChange = (won: number) => signed(won / 1e8, '억 원')

/** 결산(백만 원) → 억 원 */
export const budget = (mwon: number | null) => (mwon === null ? '공시 없음' : `${(mwon / 100).toFixed(1)}억 원`)
