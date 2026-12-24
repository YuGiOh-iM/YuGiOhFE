import { useGoBack } from './useGoBack'

/** 보드 안쪽 화면에서 스크롤해도 제자리에 남는 뒤로 가기. */
export function Back() {
  const goBack = useGoBack()
  if (!goBack) return null
  return (
    <button type="button" className="back" onClick={goBack}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 12H5m6-6-6 6 6 6" />
      </svg>
      뒤로
    </button>
  )
}
