import { useLocation, useNavigate } from 'react-router'
import { festivalPath } from '../FestivalTable'
import { planStartPath } from '../plan/conditions'
import { parentOf } from './parent'

/** 왔던 화면으로 돌아간다. 주소로 바로 들어와 돌아갈 곳이 없으면 한 단계 위로 간다. */
export function useGoBack() {
  const { pathname, key, search } = useLocation()
  const navigate = useNavigate()
  const parent = parentOf(pathname)
  if (parent === null) return null
  if (key !== 'default') return () => void navigate(-1)
  if (pathname === '/plan/memo') return () => void navigate(`/plan/similar${search}`)
  if (pathname === '/plan/similar') {
    const from = new URLSearchParams(search).get('from')
    const fallback = from ? `${festivalPath(from)}/review${search}` : planStartPath(search.slice(1))
    return () => void navigate(fallback)
  }
  return () => void navigate(parent)
}
