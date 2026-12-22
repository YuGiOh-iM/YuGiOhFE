import type { Status } from './api/client'

export const CITIES = ['광명', '부천', '수원', '시흥', '안산', '안양', '용인', '포천', '하남', '화성']
export const YEARS = [2025, 2024, 2023, 2022]
export const TYPES = ['주말 단발형', '연휴·주간형', '장기'] as const
/** 업종 이름은 AI 결과가 나오면 맞춘다. 지금은 예시 데이터의 이름이다. */
export const CATEGORIES = ['음식', '소매']

/** 판정마다 화면에 쓰는 결론. `공개`는 줄어든 경우도 있어 순증률의 방향을 본다. */
export function verdict(status: Status | null, lift: number | null): string {
  switch (status) {
    case '공개':
      return `축제가 없었을 때보다 매출이 ${lift !== null && lift < 0 ? '줄어든' : '늘어난'} 것으로 추정됩니다.`
    case '효과 불분명':
      return '이 결과만으로 예산을 늘리거나 줄이기는 어렵습니다.'
    case '검증 부족':
      return '비교할 자료가 모자라 효과를 판정하지 않았습니다.'
    case '장기':
      return '11일 이상 열린 축제라 효과를 따로 재지 않았습니다.'
    case null:
      return '아직 분석하지 않은 축제입니다.'
  }
}
