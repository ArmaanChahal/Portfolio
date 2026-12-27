import { useEffect, useRef } from 'react'

export function Sky({ reduced }: { reduced: boolean }) {
  const sky = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = sky.current
    if (!node || reduced || !matchMedia('(hover: hover)').matches) return
    const surface = node.closest('.hero')
    if (!(surface instanceof HTMLElement)) return
    let frame = 0
    const move = (event: PointerEvent) => {
      if (frame || event.pointerType === 'touch') return
      frame = requestAnimationFrame(() => {
        frame = 0
        const r = surface.getBoundingClientRect()
        node.style.transform =
          'translate3d(' +
          ((event.clientX - r.x) / r.width - 0.5) * -22 +
          'px,' +
          ((event.clientY - r.y) / r.height - 0.5) * -13 +
          'px,0)'
      })
    }
    const reset = () => {
      cancelAnimationFrame(frame)
      frame = 0
      node.style.removeProperty('transform')
    }
    surface.addEventListener('pointermove', move)
    surface.addEventListener('pointerleave', reset)
    return () => {
      surface.removeEventListener('pointermove', move)
      surface.removeEventListener('pointerleave', reset)
      reset()
    }
  }, [reduced])
  return (
    <div className="night-field" aria-hidden="true">
      <div ref={sky} className="star-field">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="meteor" />
    </div>
  )
}

export function EclipseSun({ open, visible }: { open: () => void; visible: boolean }) {
  return (
    <>
      <div className="solar" aria-hidden="true">
        <div className="orbital-scale">
          <i />
          <i />
          <i />
        </div>
        <div className="sun-fire" />
        <div className="limb" />
        <div className="diamond" />
      </div>
      {visible && (
        <button
          type="button"
          aria-label="Explore eclipse"
          className="visit-eclipse"
          onClick={open}
          aria-haspopup="dialog"
        >
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
          >
            <path d="M2 7V2h5m6 0h5v5m0 6v5h-5m-6 0H2v-5" />
            <circle cx="10" cy="10" r="1.5" fill="currentColor" stroke="none" />
          </svg>
          <span>Explore eclipse</span>
        </button>
      )}
    </>
  )
}
