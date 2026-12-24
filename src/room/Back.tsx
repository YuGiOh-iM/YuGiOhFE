import { useLocation, useNavigate } from 'react-router'
import { parentOf } from './parent'

/** 보드 안쪽 화면에서 스크롤해도 제자리에 남는 뒤로 가기. */
export function Back() {
  const { pathname, key } = useLocation()
  const navigate = useNavigate()
  const parent = parentOf(pathname)
  if (!parent) return null
  // 주소로 바로 들어온 첫 화면이면 돌아갈 곳이 없으므로 한 단계 위로 간다.
  const goBack = () => void (key === 'default' ? navigate(parent) : navigate(-1))
  return (
    <button type="button" className="back" onClick={goBack}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 12H5m6-6-6 6 6 6" />
      </svg>
      뒤로
    </button>
  )
}
