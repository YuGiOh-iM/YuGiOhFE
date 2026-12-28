import type { ReviewSummary } from '../api/client'
import { keywordsOf } from './overview'

/** 후기 모델이 세는 아쉬웠던 점마다 미리 적어 둔 준비할 일. 후기에 나온 말이 아니라 고쳐 쓰라고 주는 예시다. */
const TASKS: Record<string, string> = {
  '사람 많음·긴 줄': '붐비는 시간과 장소를 정해 안내 인력을 더 두고, 줄 서는 곳을 나눈다',
  '더위·추위·바람': '그늘막이나 바람막이를 세우고, 쉬어 갈 실내 공간을 정해 알린다',
  '비로 차질': '비가 올 때 옮길 장소와 취소 기준을 미리 정해 알린다',
  '주차가 어려움': '임시 주차장과 셔틀버스를 마련하고, 주차할 곳을 미리 알린다',
  '차 막힘·교통 불편': '교통 통제 시간과 돌아가는 길을 미리 알리고, 대중교통을 늘릴 수 있는지 협의한다',
  '먹거리·가격이 아쉬움': '파는 음식과 가격을 미리 확인하고, 가격표를 잘 보이게 붙이게 한다',
  '공연·체험이 취소되거나 부족함': '취소될 때 대신할 프로그램을 준비하고, 바뀐 일정을 바로 알린다',
  '앉을 곳·그늘·화장실 부족': '의자, 그늘, 임시 화장실을 놓을 자리와 수를 정한다',
  '예약 마감·매진': '예약 인원과 현장 접수 인원을 나누고, 남은 자리를 알린다',
  '안내·운영이 부족함': '안내소와 표지판 위치를 정하고, 안내 인력을 미리 교육한다',
  '꽃이 없거나 덜 핌': '꽃 피는 때에 맞춰 날짜를 바꿀 기준을 정하고, 꽃이 없어도 즐길 프로그램을 준비한다',
  '길이 어둡거나 미끄러움': '밤에 다니는 길의 조명과 바닥을 미리 점검한다',
}

/** 아쉬웠던 점마다 고른 상태와 적은 글. 선택을 풀어도 고쳐 쓴 글은 남긴다. */
export type Prep = Record<string, { on: boolean; text: string }>
export type PrepRow = { keyword: string; count: number; on: boolean; text: string }

/** 후기의 아쉬웠던 점을 많이 나온 순서로 놓고, 저장한 글이나 예시를 붙인다. */
export function prepRows(reviews: ReviewSummary | null | undefined, prep: Prep = {}): PrepRow[] {
  if (!reviews?.verdict) return []
  return keywordsOf(reviews, '아쉬웠던 점').map(({ keyword, count }) => ({
    keyword,
    count,
    on: prep[keyword]?.on ?? false,
    text: prep[keyword]?.text ?? TASKS[keyword] ?? '',
  }))
}
