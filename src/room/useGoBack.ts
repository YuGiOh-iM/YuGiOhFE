import { useLocation, useNavigate } from 'react-router'
import { parentOf } from './parent'

/** 왔던 화면으로 돌아간다. 주소로 바로 들어와 돌아갈 곳이 없으면 한 단계 위로 간다. */
export function useGoBack() {
  const { pathname, key } = useLocation()
  const navigate = useNavigate()
  const parent = parentOf(pathname)
  return parent === null ? null : () => void (key === 'default' ? navigate(parent) : navigate(-1))
}
