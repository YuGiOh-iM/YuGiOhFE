import { type RefObject, useEffect, useRef, useState } from 'react'
import type { FestivalItem } from '../api/client'
import type { createMapScene, MapState } from './scene'

type Props = {
  festivals: FestivalItem[]
  state: MapState
  panel: RefObject<HTMLElement | null>
  onCity: (city: string) => void
  onFestival: (eventId: string) => void
}

/** 3D 지도. 그리지 못하는 컴퓨터에서도 옆의 목록만으로 모든 축제를 찾을 수 있다. */
export function FestivalMap({ festivals, state, panel, onCity, onFestival }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<ReturnType<typeof createMapScene>>()
  const [failed, setFailed] = useState(false)
  // 장면은 한 번만 만들고, 누를 때는 항상 최신 함수를 부른다.
  const handlers = useRef({ onCity, onFestival })
  useEffect(() => {
    handlers.current = { onCity, onFestival }
  })

  useEffect(() => {
    let made: ReturnType<typeof createMapScene> | undefined
    let cancelled = false
    // Three.js는 크므로 지도가 필요한 첫 화면에서만 받는다.
    Promise.all([import('./scene'), import('./gyeonggi.json')])
      .then(([{ createMapScene }, shapes]) => {
        if (cancelled || !root.current || !panel.current) return
        made = createMapScene({
          root: root.current,
          panel: panel.current,
          cities: shapes.default,
          festivals,
          onCity: (city) => handlers.current.onCity(city),
          onFestival: (eventId) => handlers.current.onFestival(eventId),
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
  }, [festivals, panel])

  useEffect(() => scene?.update(state), [scene, state])

  return (
    <div className="map" ref={root}>
      {failed && <p className="map-failed">이 컴퓨터에서는 지도를 그릴 수 없습니다. 목록에서 축제를 골라 주세요.</p>}
    </div>
  )
}
