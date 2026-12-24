import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate, useNavigationType, useOutletContext, useSearchParams } from 'react-router'
import type { FestivalItem } from '../api/client'
import { useFestivals } from '../api/queries'
import { Back } from './Back'
import { FestivalRoom } from './FestivalRoom'
import type { View } from './room'
import { Welcome } from './Welcome'
import { type FestivalGroup, groupFestivals, groupKey, matches } from './search'

const ALL = {}

/** 돌아보기는 축제 주소 아래에 있지만 기획의 첫 단계다. */
export const viewOf = (pathname: string): View =>
  pathname === '/' ? 'tree' : /^\/plan|\/review$/.test(pathname) ? 'plan' : 'budget'

export type Finder = {
  festivals: ReturnType<typeof useFestivals>
  city: string
  query: string
  picked: FestivalItem | undefined
  /** 검색과 시 조건에 맞는 축제 */
  groups: FestivalGroup[]
  chooseCity: (city: string) => void
  search: (query: string) => void
  pick: (eventId: string) => void
  pickGroup: (key: string) => void
  hover: (key: string | null) => void
  close: () => void
}
export const useFinder = () => useOutletContext<Finder>()

/**
 * 모든 화면이 놓이는 3D 방. 화면을 옮겨도 방은 그대로 있고 카메라만 움직인다.
 * 첫 화면은 트리 앞이고, 예산 검토와 축제 기획은 벽에 걸린 보드 앞이다.
 */
export function Stage({ footer }: { footer: ReactNode }) {
  const view = viewOf(useLocation().pathname)
  const navigate = useNavigate()
  const festivals = useFestivals(ALL)
  const items = festivals.data?.items
  // 고른 시와 축제를 주소에 남겨서, 검토서에서 돌아오거나 공유해도 그대로 보이게 한다.
  const [params, setParams] = useSearchParams()
  const city = (view === 'tree' && params.get('city')) || ''
  const picked = view === 'tree' ? items?.find((item) => item.event_id === params.get('festival')) : undefined
  const pickedKey = picked ? groupKey(picked) : null
  const [query, setQuery] = useState('')
  const [hovered, setHovered] = useState<string | null>(null)
  // 카메라가 닿은 뒤에 내용을 펼친다. 방을 그리지 못하면 기다리지 않는다.
  const [ready, setReady] = useState(false)
  const [reached, setReached] = useState(view)
  const open = !ready || reached === view
  // 첫 화면으로 처음 들어왔을 때만 선물 상자를 보여 준다. 보드 화면은 글을 바로 읽게 한다.
  const [welcome, setWelcome] = useState<'waiting' | 'opening' | 'done'>(view === 'tree' ? 'waiting' : 'done')
  if (welcome !== 'done' && (festivals.isError || view !== 'tree')) setWelcome('done')

  const everything = useMemo(() => groupFestivals(items ?? []), [items])
  const groups = useMemo(
    () => groupFestivals((items ?? []).filter((item) => matches(item, city, query))),
    [items, city, query],
  )
  const roomState = useMemo(
    () => ({ view, city, picked: pickedKey, hovered, shown: new Set(groups.map(groupKey)) }),
    [view, city, pickedKey, hovered, groups],
  )

  const pick = (eventId: string) => {
    setHovered(null)
    setParams({ ...(city && { city }), festival: eventId }, { replace: picked !== undefined })
  }
  const finder: Finder = {
    festivals,
    city,
    query,
    picked,
    groups,
    pick,
    hover: setHovered,
    chooseCity(next) {
      setQuery('')
      setParams(next ? { city: next } : {}, { replace: true })
    },
    search(next) {
      setQuery(next)
      // 시를 골라 둔 채로 다른 시의 축제를 찾아도 나오게 한다.
      if (city) setParams({}, { replace: true })
    },
    pickGroup(key) {
      const group = everything.find((item) => groupKey(item) === key)
      if (group) pick(group.latest.event_id)
    },
    close: () => setParams(city ? { city } : {}, { replace: true }),
  }

  return (
    <div className="stage" data-view={view} data-open={open} data-welcome={welcome}>
      {items && (
        <FestivalRoom
          groups={everything}
          state={roomState}
          hold={welcome !== 'done'}
          onPick={finder.pickGroup}
          onClear={finder.close}
          onVisit={(board) => void navigate(`/${board}`)}
          onReady={setReady}
          onArrive={setReached}
        />
      )}
      {view === 'tree' ? (
        <Outlet context={finder} />
      ) : (
        <Board>
          <Outlet context={finder} />
          {footer}
        </Board>
      )}
      {welcome !== 'done' && (
        <Welcome ready={items !== undefined} onOpen={() => setWelcome('opening')} onDone={() => setWelcome('done')} />
      )}
    </div>
  )
}

/** 벽 보드 안쪽. 카메라가 이 자리에 보드를 맞추고, 긴 내용은 이 안에서 움직인다. */
function Board({ children }: { children: ReactNode }) {
  const { pathname, key } = useLocation()
  const returning = useNavigationType() === 'POP'
  const board = useRef<HTMLDivElement>(null)
  const depths = useRef(new Map<string, number>())
  // 예상 질문은 검토서 위에 열리는 창이라, 열고 닫아도 검토서는 보던 곳에 둔다.
  const page = pathname.replace(/\/questions$/, '')
  // 새 화면은 맨 위에서 시작하고, 뒤로 가면 보던 곳으로 돌아간다. 조건만 바꿀 때는 움직이지 않는다.
  useLayoutEffect(() => {
    board.current?.scrollTo(0, (returning && depths.current.get(key)) || 0)
  }, [page])
  return (
    <>
      <div className="board" ref={board} onScroll={(event) => depths.current.set(key, event.currentTarget.scrollTop)}>
        <div className="page">{children}</div>
      </div>
      <Back />
    </>
  )
}
