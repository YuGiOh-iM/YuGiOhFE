export type Step = { label: string; from: number; to: number }

/** 결산(백만 원). 많은 쪽을 위에 둔다. */
export const BUDGET_STEPS: Step[] = [
  { label: '20억 원 이상', from: 2000, to: Infinity },
  { label: '15억~20억 원', from: 1500, to: 2000 },
  { label: '10억~15억 원', from: 1000, to: 1500 },
  { label: '5억~10억 원', from: 500, to: 1000 },
  { label: '5억 원 미만', from: 0, to: 500 },
]

/** 매출 변화 추정치. 0을 경계로 나눠 늘고 준 축제가 한 줄에 섞이지 않는다. */
export const LIFT_STEPS: Step[] = [
  { label: '+20% 이상', from: 0.2, to: Infinity },
  { label: '+10% ~ +20%', from: 0.1, to: 0.2 },
  { label: '0% ~ +10%', from: 0, to: 0.1 },
  { label: '−10% ~ 0%', from: -0.1, to: 0 },
  { label: '−10% 미만', from: -Infinity, to: -0.1 },
]

/** 값을 구간마다 모은다. 구간의 시작 값은 그 구간에, 끝 값은 다음 구간에 든다. */
export const intoSteps = <T>(steps: Step[], items: T[], valueOf: (item: T) => number) =>
  steps.map(({ label, from, to }) => ({
    label,
    items: items.filter((item) => valueOf(item) >= from && valueOf(item) < to),
  }))
