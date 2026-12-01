import { useEffect, useRef } from 'react'
import Icon from './Icon.jsx'

/**
 * Side sheet / modal built on the native <dialog>: focus is trapped, Escape
 * closes it, and the page behind becomes inert. `side`: "start" | "end" | "center".
 */
export default function Sheet({ open, onClose, title, side = 'end', children, footer, tone = 'light', wide = false }) {
  const ref = useRef(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      document.documentElement.style.overflow = 'hidden'
    } else if (!open && d.open) {
      d.close()
    }
    if (!open) document.documentElement.style.overflow = ''
  }, [open])

  useEffect(() => () => (document.documentElement.style.overflow = ''), [])

  const width = wide ? 'w-[min(100%,30rem)]' : 'w-[min(100%,26rem)]'
  const position =
    side === 'center'
      ? 'm-auto max-h-[90dvh] w-[min(calc(100%_-_2rem),46rem)]'
      : `my-0 h-dvh max-h-dvh ${width} ${side === 'end' ? 'ms-auto me-0' : 'ms-0 me-auto'}`
  const colors = tone === 'ink' ? 'ink-light text-ivory on-ink' : 'bg-ivory text-ink'

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      className={`sheet sheet-${side} ${position} ${colors} max-w-none overflow-hidden p-0 backdrop:bg-ink/55`}
    >
      <div className={`flex h-full max-h-[inherit] flex-col`}>
        <header className={`flex items-center justify-between border-b px-5 py-4 ${tone === 'ink' ? 'border-ink-line' : 'border-line'}`}>
          <h2 className="font-display text-2xl">{title}</h2>
          <button type="button" onClick={onClose} className="-me-2 grid size-11 place-items-center" aria-label="إغلاق">
            <Icon name="close" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <div className={`border-t px-5 py-4 ${tone === 'ink' ? 'border-ink-line' : 'border-line'}`}>{footer}</div>}
      </div>
    </dialog>
  )
}
