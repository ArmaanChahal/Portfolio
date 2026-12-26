import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Expand, RotateCcw, Move3d } from 'lucide-react'
import { defaultCamera, shapes, pointOn } from './geometry'
import { Overlay } from '../components/UI'

const stillLines = Array.from({ length: 28 }, (_, j) => {
  const pts = Array.from({ length: 52 }, (_, i) =>
    pointOn((i / 51) * 6.9 - 3.45, (j / 27) * 5.65 - 2.825, defaultCamera)
      .map((x) => x.toFixed(1))
      .join(','),
  )
  return 'M' + pts.join(' ')
})
function Still() {
  return (
    <svg viewBox="0 0 760 510" className="still" aria-hidden="true">
      {stillLines.map((d, i) => (
        <path key={i} d={d} stroke="#7befbc" strokeOpacity=".7" fill="none" />
      ))}
    </svg>
  )
}
function Surface({ index, reduced, expanded }: { index: number; reduced: boolean; expanded: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const camera = useRef({ ...defaultCamera }),
    prev = useRef(index),
    drag = useRef<{ x: number; y: number } | null>(null)
  const render = useRef<() => void>(() => {})
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')
    if (!ctx) return
    let disposed = false,
      raf = 0,
      animating = false
    const old = prev.current
    prev.current = index
    if (old !== index) camera.current = { ...defaultCamera }
    import('./renderer')
      .then(({ paint, morph }) => {
        if (disposed) return
        const start = performance.now()
        animating = !reduced && old !== index
        function draw() {
          if (!ctx || disposed) return
          const ratio = (Math.min(2.25, window.devicePixelRatio || 1) * el.clientWidth) / 760
          if (!ratio) return
          if (el.width !== Math.round(760 * ratio)) {
            el.width = Math.round(760 * ratio)
            el.height = Math.round(510 * ratio)
          }
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
          ctx.clearRect(0, 0, 762, 512)
          const phase = Math.min(1, (performance.now() - start) / 590)
          if (animating && phase < 1) {
            morph(ctx, old, index, camera.current, phase * phase * (3 - 2 * phase))
            raf = requestAnimationFrame(draw)
          } else {
            animating = false
            paint(ctx, index, camera.current)
          }
        }
        render.current = () => {
          cancelAnimationFrame(raf)
          raf = requestAnimationFrame(draw)
        }
        draw()
        setReady(true)
      })
      .catch(() => setReady(false))
    const size = new ResizeObserver(() => render.current())
    size.observe(el)
    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      size.disconnect()
    }
  }, [index, reduced])
  function rotate(dx: number, dy: number) {
    const c = camera.current
    c.yaw += dx * 0.009
    c.tilt = Math.min(0.52, Math.max(0.16, c.tilt + dy * 0.002))
    if (index === 2) c.yaw = Math.max(-1.23, Math.min(0.975, c.yaw))
    render.current()
  }
  function reset() {
    camera.current = { ...defaultCamera }
    render.current()
  }
  return (
    <div className="plot">
      {!ready && <Still />}
      <canvas
        ref={canvas}
        className={ready ? 'painted' : ''}
        tabIndex={0}
        role="img"
        aria-label={
          shapes[index].title +
          '. Drag horizontally or use the arrow keys to adjust. Home resets the view.'
        }
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          rotate(e.clientX - drag.current.x, e.clientY - drag.current.y)
          drag.current = { x: e.clientX, y: e.clientY }
        }}
        onLostPointerCapture={() => {
          drag.current = null
        }}
        onDoubleClick={reset}
        onKeyDown={(e) => {
          if (e.key === 'Home') {
            e.preventDefault()
            reset()
          } else if (e.key.startsWith('Arrow')) {
            e.preventDefault()
            rotate(
              e.key === 'ArrowRight' ? 12 : e.key === 'ArrowLeft' ? -12 : 0,
              e.key === 'ArrowDown' ? 15 : e.key === 'ArrowUp' ? -15 : 0,
            )
          }
        }}
      />
      {expanded && (
        <button className="round reset" aria-label="Reset orientation" onClick={reset}>
          <RotateCcw size={18} />
        </button>
      )}
    </div>
  )
}
export function Figure({ reduced }: { reduced: boolean }) {
  const [index, setIndex] = useState(0),
    [expanded, setExpanded] = useState(false)
  const el = useRef<HTMLElement>(null),
    manual = useRef(false)
  useEffect(() => {
    if (reduced || expanded) return
    function scroll() {
      const y = window.scrollY
      if (y < 8) {
        if (!manual.current) setIndex(0)
        return
      }
      if (manual.current) return
      const p = (90 - el.current!.getBoundingClientRect().top) / el.current!.clientHeight
      if (p < 1.1) setIndex(Math.min(4, Math.max(0, Math.floor((p + 0.08) * 5))))
    }
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [expanded, reduced])
  const move = (by: number) => {
    manual.current = true
    setIndex((i) => (i + by + 5) % 5)
  }
  const controls = (
    <div className="figure-controls">
      <button className="round" aria-label="Previous visualization" onClick={() => move(-1)}>
        <ChevronLeft size={17} />
      </button>
      <span aria-live="polite">
        <span className="plot-number">
          0{index + 1} <i>/</i> 05
        </span>
        {shapes[index].title}
      </span>
      <button className="round" aria-label="Next visualization" onClick={() => move(1)}>
        <ChevronRight size={17} />
      </button>
    </div>
  )
  return (
    <figure ref={el} className="figure">
      <div className="fig-grid" />
      <div className="fiducials" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <Surface index={index} reduced={reduced} expanded={false} />
      <figcaption>
        {controls}
        <button
          className="round expand"
          aria-label="Expand visualization"
          title="Expand and inspect"
          onClick={() => setExpanded(true)}
        >
          <Expand size={17} />
        </button>
      </figcaption>
      {expanded && (
        <Overlay name="Interactive geometry" close={() => setExpanded(false)}>
          <div className="inspector">
            <Surface index={index} reduced={reduced} expanded />
            {controls}
            <p>{shapes[index].description}</p>
            <small>
              <Move3d size={18} /> Drag or use arrow keys to adjust the view.
            </small>
          </div>
        </Overlay>
      )}
    </figure>
  )
}
