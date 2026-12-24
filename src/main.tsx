import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { ApiError } from './api/queries'
import { App } from './App'
import { preloadRoom } from './room/assets'
import '@fontsource/gaegu/700.css'
import '@fontsource/jua/400.css'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './index.css'

preloadRoom()

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 결과는 새로 적재할 때만 바뀐다.
      staleTime: Infinity,
      // 없는 축제(404)처럼 다시 불러도 같은 오류는 바로 보여 준다.
      retry: (count, error) => !(error instanceof ApiError) && count < 2,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
