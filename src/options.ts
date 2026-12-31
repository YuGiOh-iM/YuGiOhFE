import type { Status } from './api/client'

export const CITIES = ['광명', '부천', '수원', '시흥', '안산', '안양', '용인', '포천', '하남', '화성']
/** 전체 매출 말고 효과를 따로 고를 수 있는 업종. 비우면 예산 검토에서 선택 칸이 나오지 않는다. */
export const CATEGORIES: string[] = ['음식']

/** 판정의 짧은 이름. `공개`는 결과를 써도 된다는 내부 이름이라 화면에는 방향을 쓰고, `효과 불분명`은 효과가 없다는 뜻으로 읽히지 않게 판단 보류라고 쓴다. */
export function statusLabel(status: Status | null, lift: number | null) {
  switch (status) {
    case '공개':
      return lift !== null && lift < 0 ? '매출 감소' : '매출 증가'
    case '검증 부족':
      return '자료 부족'
    case '장기':
      return '판정 안 함'
    case '효과 불분명':
      return '판단 보류'
    case null:
      return '분석 전'
  }
}

/** 효과를 추정하지 않은 까닭을 목록 한 줄에 들어가게 짧게 쓴다. */
export function whyNotJudged(status: Status | null) {
  if (status === '장기') return '11일 이상 열린 긴 축제라 추정하지 않음'
  if (status === '검증 부족') return '비교할 자료가 모자라 추정하지 않음'
  return '아직 분석하지 않음'
}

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
      return '11일 이상 열린 긴 축제라 매출 효과를 추정하지 않았습니다.'
    case null:
      return '아직 분석하지 않은 축제입니다.'
  }
}
