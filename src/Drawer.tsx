import { type ReactNode, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

type Props = { label: string; onClose: () => void; children: ReactNode }

/**
 * 보던 화면 오른쪽에서 열리는 창. 넓은 화면에서는 뒤의 화면도 계속 읽고 움직일 수 있고,
 * 휴대폰에서는 화면을 모두 덮는다.
 */
export function Drawer({ label, onClose, children }: Props) {
  const root = useRef<HTMLDialogElement>(null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    const dialog = root.current!
    const before = document.activeElement
    let closing = false
    // 키보드와 휴대폰의 뒤로 가기가 함께 알려도 한 번만 닫는다
    const leave = (event: Event) => {
      event.preventDefault()
      if (closing) return
      closing = true
      close.current()
    }
    const press = (event: KeyboardEvent) => {
      if (event.key === 'Escape') leave(event)
    }
    if (matchMedia('(max-width: 820px)').matches) dialog.showModal()
    else dialog.show()
    dialog.focus({ preventScroll: true })
    dialog.addEventListener('cancel', leave)
    window.addEventListener('keydown', press)
    return () => {
      dialog.removeEventListener('cancel', leave)
      window.removeEventListener('keydown', press)
      dialog.close()
      if (before instanceof HTMLElement) before.focus({ preventScroll: true })
    }
  }, [])

  return createPortal(
    <dialog className="drawer" ref={root} aria-label={label} tabIndex={-1}>
      <button type="button" className="drawer-close" aria-label="닫기" onClick={onClose}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
      <div className="drawer-body">{children}</div>
    </dialog>,
    document.body,
  )
}
