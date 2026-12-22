import { Link, NavLink, Route, Routes } from 'react-router'
import { useSummary } from './api/queries'
import { BudgetSheet } from './pages/BudgetSheet'
import { FestivalList } from './pages/FestivalList'
import { Home } from './pages/Home'
import { Plan } from './pages/Plan'
import { Review } from './pages/Review'

export function App() {
  const { data: summary } = useSummary()
  return (
    <>
      {summary?.model_version.startsWith('sample') && (
        <p className="sample-notice">예시 데이터입니다. 축제와 숫자는 모두 지어낸 값입니다.</p>
      )}
      <header>
        <Link className="brand" to="/">
          축제가 없었다면?
        </Link>
        <nav>
          <NavLink to="/festivals">축제 고르기</NavLink>
          <NavLink to="/plan">새 축제 계획</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/festivals" element={<FestivalList />} />
          <Route path="/festivals/:eventId" element={<BudgetSheet />} />
          <Route path="/festivals/:eventId/review" element={<Review />} />
          <Route path="/plan" element={<Plan />} />
          <Route path="*" element={<p>없는 화면입니다. 위 메뉴에서 다시 골라 주세요.</p>} />
        </Routes>
      </main>
      <footer>
        카드 매출만 다루며 현금과 주민 만족은 들어 있지 않습니다. 모든 수치는 추정입니다.
        {summary && ` 데이터 기간 ${summary.data_start} ~ ${summary.data_end}, 모델 ${summary.model_version}`}
      </footer>
    </>
  )
}
