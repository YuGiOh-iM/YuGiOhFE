import { type RefObject, useEffect, useRef, useState } from 'react'
import type { createRoomScene, RoomState } from './scene'
import type { FestivalGroup } from './search'

type Props = {
  groups: FestivalGroup[]
  state: RoomState
  panel: RefObject<HTMLElement | null>
  onPick: (key: string) => void
  onClear: () => void
}

/** 트리가 있는 3D 방. 그리지 못하는 컴퓨터에서도 옆의 목록만으로 모든 축제를 찾을 수 있다. */
export function FestivalRoom({ groups, state, panel, onPick, onClear }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<ReturnType<typeof createRoomScene>>()
  const [failed, setFailed] = useState(false)
  // 장면은 한 번만 만들고, 누를 때는 항상 최신 함수를 부른다.
  const handlers = useRef({ onPick, onClear })
  useEffect(() => {
    handlers.current = { onPick, onClear }
  })

  useEffect(() => {
    let made: ReturnType<typeof createRoomScene> | undefined
    let cancelled = false
    // Three.js는 크므로 방이 필요한 첫 화면에서만 받는다.
    Promise.all([import('./scene'), import('./gyeonggi.json')])
      .then(([{ createRoomScene }, shapes]) => {
        if (cancelled || !root.current || !panel.current) return
        made = createRoomScene({
          root: root.current,
          panel: panel.current,
          cities: shapes.default,
          groups,
          onPick: (key) => handlers.current.onPick(key),
          onClear: () => handlers.current.onClear(),
        })
        setScene(made)
      })
      .catch((error: unknown) => {
        console.error(error)
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
      made?.dispose()
      setScene(undefined)
    }
  }, [groups, panel])

  useEffect(() => scene?.update(state), [scene, state])

  return (
    <div className={scene ? 'room ready' : 'room'} ref={root}>
      {failed && <p className="room-failed">이 컴퓨터에서는 트리를 그릴 수 없습니다. 목록에서 축제를 골라 주세요.</p>}
    </div>
  )
}
