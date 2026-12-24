import { Link, Navigate, Outlet, Route, Routes, useLocation, useMatch, useNavigationType } from 'react-router'
import { useLayoutEffect } from 'react'
import { useSummary } from './api/queries'
import { Budget } from './pages/Budget'
import { BudgetSheet } from './pages/BudgetSheet'
import { Home } from './pages/Home'
import { Memo } from './pages/Memo'
import { Plan } from './pages/Plan'
import { Review } from './pages/Review'

export function App() {
  const { data: summary } = useSummary()
  const { pathname, search } = useLocation()
  const moved = useNavigationType() === 'PUSH'
  // 긴 화면의 아래쪽 단추로 넘어가도 새 화면은 맨 위에서 시작한다. 뒤로 가기는 브라우저에 맡긴다.
  useLayoutEffect(() => {
    if (moved) window.scrollTo(0, 0)
    // 같은 화면에서 조건만 바꿀 때는 움직이지 않는다.
  }, [pathname])
  // 돌아보기는 축제 주소 아래에 있지만 기획의 첫 단계다.
  const review = useMatch('/festivals/:eventId/review') !== null
  const planning = review || pathname.startsWith('/plan')
  const budgeting = !review && (pathname.startsWith('/budget') || pathname.startsWith('/festivals'))
  return (
    <>
      <header>
        <Link className="brand" to="/">
          축제가 없었다면?
        </Link>
        <nav>
          <Link to="/budget" aria-current={budgeting || undefined}>
            예산 검토
          </Link>
          <Link to="/plan" aria-current={planning || undefined}>
            축제 기획
          </Link>
        </nav>
        {summary?.model_version.startsWith('sample') && (
          <p className="sample-notice">예시 데이터입니다. 축제와 숫자는 모두 지어낸 값입니다.</p>
        )}
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route element={<Page />}>
            <Route path="/budget" element={<Budget />} />
            <Route path="/festivals" element={<Navigate to={`/budget${search}`} replace />} />
            <Route path="/festivals/:eventId" element={<BudgetSheet />} />
            <Route path="/festivals/:eventId/review" element={<Review />} />
            <Route path="/plan" element={<Plan />} />
            <Route path="/plan/memo" element={<Memo />} />
            <Route path="*" element={<p className="list-count">없는 화면입니다. 위 메뉴에서 다시 골라 주세요.</p>} />
          </Route>
        </Routes>
      </main>
      <footer>
        카드 매출만 다루며 현금과 주민 만족은 들어 있지 않습니다. 모든 수치는 추정입니다. 첫 화면 벽에 걸린 지도의 경계는 통계청
        자료입니다.
        {summary && ` 데이터 기간 ${summary.data_start} ~ ${summary.data_end}, 모델 ${summary.model_version}`}
      </footer>
    </>
  )
}

/** 첫 화면의 방은 화면을 가득 채우고, 나머지 화면은 읽기 좋은 폭으로 모은다. */
const Page = () => (
  <div className="page">
    <Outlet />
  </div>
)
