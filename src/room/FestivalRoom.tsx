import { useEffect, useRef, useState } from 'react'
import type { View } from './room'
import type { createRoomScene, RoomState } from './scene'
import type { FestivalGroup } from './search'

type Scene = Awaited<ReturnType<typeof createRoomScene>>
type Props = {
  groups: FestivalGroup[]
  state: RoomState
  /** 선물 상자가 열리는 동안에는 방을 만들지 않아 움직임이 끊기지 않게 한다. */
  hold: boolean
  onPick: (key: string) => void
  onClear: () => void
  onVisit: (view: 'budget' | 'plan') => void
  onReady: (ready: boolean) => void
  onArrive: (view: View) => void
}

/** 트리와 벽 보드가 있는 3D 방. 그리지 못하는 컴퓨터에서도 목록과 보드의 내용은 모두 쓸 수 있다. */
export function FestivalRoom({ groups, state, hold, ...on }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<Scene>()
  const [failed, setFailed] = useState(false)
  // 장면은 한 번만 만들고, 언제나 최신 함수와 상태를 쓴다.
  const latest = useRef({ state, on })
  useEffect(() => {
    latest.current = { state, on }
  })

  useEffect(() => {
    if (hold) return
    let made: Scene | undefined
    let cancelled = false
    // Three.js와 방은 크므로 글이 먼저 보인 뒤에 받는다.
    Promise.all([import('./scene'), import('./gyeonggi.json')])
      .then(async ([{ createRoomScene }, shapes]) => {
        if (cancelled || !root.current) return
        made = await createRoomScene({
          root: root.current,
          state: latest.current.state,
          cities: shapes.default,
          groups,
          onPick: (key) => latest.current.on.onPick(key),
          onClear: () => latest.current.on.onClear(),
          onVisit: (view) => latest.current.on.onVisit(view),
          onArrive: (view) => latest.current.on.onArrive(view),
        })
        if (cancelled) return made.dispose()
        latest.current.on.onArrive(latest.current.state.view)
        latest.current.on.onReady(true)
        setScene(made)
      })
      .catch((error: unknown) => {
        console.error(error)
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
      made?.dispose()
      latest.current.on.onReady(false)
      setScene(undefined)
    }
  }, [groups, hold])

  useEffect(() => scene?.update(state), [scene, state])

  return (
    <div className={scene ? 'room ready' : 'room'} ref={root}>
      {failed && <p className="room-failed">이 컴퓨터에서는 트리를 그릴 수 없습니다. 목록에서 축제를 골라 주세요.</p>}
      {!scene && !failed && (
        <p className="room-wait" aria-hidden="true">
          트리를 꾸미는 중입니다
        </p>
      )}
      <p className="room-hint" aria-hidden="true">
        끌어서 방을 둘러보고, 휠로 가까이 보세요
      </p>
    </div>
  )
}
