import { backdrop } from './backdrop'
import { useEffect, useRef, useState, type MutableRefObject, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Expand, RotateCcw, Pause, Play, ArrowUpRight } from 'lucide-react'
import { defaultCamera, shapes, pointOn, type Point } from './geometry'
import { Overlay } from '../components/UI'

import { type ProjectId } from '../data'

const duration = 6400
const steps = shapes.length
const wrap = (i: number) => ((i % steps) + steps) % steps
const studies: [ProjectId, string][] = [
  ['federated', 'Federated learning'],
  ['clinic', 'AI Clinic'],
  ['equity', 'Equity research'],
  ['store', 'Distributed key-value store'],
]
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
type SurfaceProps = {
  index: number
  reduced: boolean
  expanded?: boolean
  move: (by: number) => void
  tick?: MutableRefObject<((phase?: number) => void) | null>
  onDrag?: (dragging: boolean) => void
}
function Surface({ index, reduced, expanded = false, move, tick, onDrag }: SurfaceProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const baked = useRef<ImageBitmap | undefined>(undefined)
  useEffect(
    () => () => {
      baked.current?.close()
      baked.current = undefined
    },
    [],
  )
  const camera = useRef({ ...defaultCamera }),
    previous = useRef(index)
  const cursor = useRef<Point | undefined>(undefined)
  const drag = useRef<{ x: number; y: number; swipe: boolean } | null>(null)
  const redraw = useRef<(invalidate?: boolean) => void>(() => {})
  const [ready, setReady] = useState(false)
  const [view, setView] = useState(0)
  const slice = useRef(0.1)
  const [x, setX] = useState(0.1)
  const densityView = expanded && index === 0
  const layer = densityView ? view : 0
  function cut(value: number) {
    const next = Math.round(Math.max(-3.4, Math.min(3.4, value)) * 100) / 100
    slice.current = next
    setX(next)
    cursor.current = undefined
    redraw.current()
  }
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')
    if (!ctx) return
    let disposed = false,
      raf = 0,
      last = -Infinity
    let cycle: number | undefined
    const old = previous.current
    previous.current = index
    if (old !== index) {
      camera.current = { ...defaultCamera }
      cursor.current = undefined
    }
    // Cache the expensive surface and composite its moving sample separately.
    const controller = new AbortController()
    const scale = () => (Math.min(2.25, window.devicePixelRatio || 1) * el.clientWidth) / 760
    const ratioAtStart = scale()
    const initial = () =>
      camera.current.yaw === defaultCamera.yaw && camera.current.tilt === defaultCamera.tilt
    const prepare =
      index === 0 && !layer && initial() && baked.current?.width !== Math.round(760 * ratioAtStart)
    let cache: HTMLCanvasElement | ImageBitmap | undefined
    Promise.all([
      import('./renderer'),
      densityView ? import('./Contours') : Promise.resolve(null),
      prepare ? backdrop(ratioAtStart, controller.signal) : undefined,
    ])
      .then(([{ paint, transition, inspectDensity, sweep }, cross, bitmap]) => {
        if (disposed) {
          bitmap?.close()
          return
        }
        if (bitmap) {
          baked.current?.close()
          baked.current = bitmap
        }
        const start = performance.now()
        let morph =
          !reduced && old !== index ? transition(old, index, camera.current, baked.current) : null
        const draw = (now: number) => {
          if (disposed) return
          raf = 0
          last = now
          const ratio = scale()
          if (!ratio) return
          if (el.width !== Math.round(760 * ratio)) {
            el.width = Math.round(760 * ratio)
            el.height = Math.round(510 * ratio)
            cache = undefined
          }
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
          ctx.clearRect(0, 0, 762, 512)
          const t = Math.max(0, Math.min(1, (now - start) / 690))
          if (morph && t < 1) {
            morph(ctx, t * t * (3 - 2 * t))
            raf = requestAnimationFrame(draw)
            return
          }
          morph = null
          if (index === 0) {
            if (!layer && initial() && baked.current?.width === el.width) cache = baked.current
            if (!cache) {
              cache = document.createElement('canvas')
              cache.width = el.width
              cache.height = el.height
              const layer = cache.getContext('2d')!
              layer.scale(ratio, ratio)
              if (cross && view === 1) cross.plotContours(layer)
              else if (cross && view === 2) cross.plotProfiles(layer)
              else paint(layer, index, camera.current)
            }
            ctx.drawImage(cache, 0, 0, 760, 510)
            if (cross && view === 1) cross.contourProbe(ctx, slice.current)
            else if (cross && view === 2) cross.profileProbe(ctx, slice.current)
            else if (cursor.current) inspectDensity(ctx, camera.current, cursor.current)
            else if (cross) sweep(ctx, camera.current, 0, slice.current)
            else if (cycle !== undefined && !reduced) sweep(ctx, camera.current, cycle)
          } else paint(ctx, index, camera.current, cursor.current, cycle)
        }
        redraw.current = (invalidate = false) => {
          if (invalidate) cache = undefined
          if (!raf) raf = requestAnimationFrame(draw)
        }
        if (tick)
          tick.current = (phase) => {
            cycle = phase
            if (
              !raf &&
              !drag.current &&
              (index !== 0 || !cursor.current) &&
              performance.now() - last >= (index ? 32 : 46)
            )
              draw(performance.now())
          }
        draw(start)
        setReady(true)
      })
      .catch(() => setReady(false))
    const size = new ResizeObserver(() => {
      if (el.width !== Math.round(760 * scale())) redraw.current(true)
    })
    size.observe(el)
    return () => {
      disposed = true
      controller.abort()
      cancelAnimationFrame(raf)
      size.disconnect()
      redraw.current = () => {}
      if (tick) tick.current = null
    }
  }, [index, reduced, tick, view, densityView, layer])
  function rotate(dx: number, dy: number) {
    const cam = camera.current
    cam.yaw += dx * 0.009
    cam.tilt = Math.min(0.52, Math.max(0.16, cam.tilt + dy * 0.002))
    if (index === 2) cam.yaw = Math.max(-1.32, Math.min(0.975, cam.yaw))
    if (index === 1) cam.yaw = Math.max(-1.5, Math.min(0.72, cam.yaw))
    cursor.current = undefined
    redraw.current(true)
  }
  function reset() {
    if (densityView) cut(0.1)
    camera.current = { ...defaultCamera }
    cursor.current = undefined
    redraw.current(true)
  }
  function sample(e: PointerEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    if (layer) {
      if (drag.current) {
        if (layer === 1) cut((((e.clientX - box.x) / box.width) * 760 - 380) / 83)
        else cut(((e.clientX - box.x) / box.width - 0.5) * 6.8)
      }
      return
    }
    cursor.current = [((e.clientX - box.x) / box.width) * 760, ((e.clientY - box.y) / box.height) * 510]
    redraw.current()
  }
  function end() {
    drag.current = null
    onDrag?.(false)
  }
  return (
    <>
      <div className="plot">
        {!ready && <Still />}
        <canvas
          ref={canvas}
          className={ready ? 'painted' : ''}
          role="img"
          tabIndex={0}
          aria-label={
            (layer
              ? [
                  '',
                  'Probability contours. Height changes by 0.005 per line',
                  'Cross-section of the probability surface',
                ][layer] + '. Use the slider to change x'
              : shapes[index].title) +
            '. ' +
            (layer
              ? ''
              : index === 0 && !expanded
                ? 'Point to inspect the density or drag to rotate. Expand the figure to see contour lines and cross-sections.'
                : shapes[index].description) +
            ' Arrow keys adjust the view. Home resets it.'
          }
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            onDrag?.(true)
            drag.current = { x: e.clientX, y: e.clientY, swipe: !expanded && e.pointerType === 'touch' }
            sample(e)
          }}
          onPointerMove={(e) => {
            const start = drag.current
            if (!start) {
              if (e.pointerType === 'mouse' || e.pointerType === 'pen') sample(e)
              return
            }
            if (layer) {
              sample(e)
              return
            }
            if (start.swipe) return
            rotate(e.clientX - start.x, e.clientY - start.y)
            start.x = e.clientX
            start.y = e.clientY
          }}
          onPointerUp={(e) => {
            const from = drag.current
            if (from?.swipe) {
              const dx = e.clientX - from.x,
                dy = e.clientY - from.y
              if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy) * 1.3) move(dx < 0 ? 1 : -1)
              else sample(e)
            }
            end()
          }}
          onLostPointerCapture={end}
          onPointerCancel={end}
          onPointerLeave={(e) => {
            if (e.pointerType !== 'touch') {
              cursor.current = undefined
              redraw.current()
            }
          }}
          onDoubleClick={reset}
          onKeyDown={(e) => {
            if (e.key === 'Home') {
              e.preventDefault()
              reset()
            } else if (e.key.startsWith('Arrow')) {
              e.preventDefault()
              if (layer) cut(slice.current + (['ArrowRight', 'ArrowUp'].includes(e.key) ? 0.1 : -0.1))
              else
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
      {densityView && (
        <div className="projections">
          <div className="filters" role="group" aria-label="Projection">
            {['Surface', 'Contours', 'Cross-section'].map((name, i) => (
              <button
                key={name}
                aria-pressed={view === i}
                onClick={() => {
                  cursor.current = undefined
                  setView(i)
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <label className="slice-control">
            <span>Slice at x = {x.toFixed(2)}</span>
            <input
              type="range"
              style={{ '--progress': (100 * (x + 3.4)) / 6.8 + '%' } as React.CSSProperties}
              aria-label="Slice at x"
              min="-3.4"
              max="3.4"
              step=".01"
              value={x}
              onChange={(e) => cut(+e.target.value)}
            />
          </label>
        </div>
      )}
    </>
  )
}
type Props = {
  reduced: boolean
  blocked: boolean
  highlight: number | null
  open: (id: ProjectId) => void
}
export function Figure({ reduced, blocked, open, highlight }: Props) {
  const el = useRef<HTMLElement>(null)
  const [index, setIndex] = useState(0),
    [expanded, setExpanded] = useState(false)
  const [paused, pause] = useState(false),
    [dragging, drag] = useState(false)
  const [inView, visible] = useState(false),
    [hidden, hide] = useState(false)
  const [exploring, explore] = useState(false)
  const tick = useRef<((phase?: number) => void) | null>(null)
  const fill = useRef<HTMLSpanElement>(null)
  const elapsed = useRef(0)
  const automatic = !paused && !reduced
  const playing =
    automatic &&
    highlight === null &&
    inView &&
    !expanded &&
    !blocked &&
    !hidden &&
    !dragging &&
    !exploring
  const move = (n: number) => setIndex((i) => wrap(i + n))
  useEffect(() => {
    if (highlight !== null && automatic) setIndex(highlight)
  }, [highlight, automatic])
  function dismiss() {
    explore(false)
    setExpanded(false)
  }
  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => visible(entry.intersectionRatio >= 0.32), {
      threshold: [0, 0.32],
    })
    io.observe(el.current!)
    const check = () => hide(document.hidden)
    check()
    document.addEventListener('visibilitychange', check)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  useEffect(() => {
    elapsed.current = 0
    if (fill.current) fill.current.style.transform = 'scaleX(0)'
  }, [index])
  // Elapsed time advances only while the figure is visible and unobscured.
  useEffect(() => {
    if (!playing) return
    let frame = 0,
      last = performance.now()
    const step = (now: number) => {
      elapsed.current += Math.max(0, Math.min(now - last, 120))
      last = now
      const progress = Math.min(1, elapsed.current / duration)
      if (fill.current) fill.current.style.transform = 'scaleX(' + progress + ')'
      tick.current?.(progress)
      if (progress >= 1) {
        setIndex((i) => wrap(i + 1))
        return
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [playing, index])
  useEffect(() => {
    if (!automatic || expanded || blocked || dragging || exploring) return
    const element = el.current!
    const waypoint = () =>
      Math.max(
        0,
        Math.min(
          steps - 1,
          Math.floor(((90 - element.getBoundingClientRect().top) / element.clientHeight + 0.08) * steps),
        ),
      )
    let last = waypoint()
    const scroll = () => {
      const next = waypoint()
      if (last === next) return
      const delta = next - last
      last = next
      if (element.getBoundingClientRect().bottom > 100) setIndex((i) => wrap(i + delta))
    }
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [automatic, expanded, blocked, dragging, exploring])
  function choose(i: number) {
    setIndex(wrap(i))
  }
  function hover(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    choose(Math.max(0, Math.min(steps - 1, Math.floor(((e.clientX - r.x) / r.width) * steps))))
  }
  function controls(large: boolean) {
    return (
      <div className="sequence">
        <div className="figure-controls">
          <button className="round" aria-label="Previous visualization" onClick={() => move(-1)}>
            <ChevronLeft size={17} />
          </button>
          <span aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
            <span className="plot-number">
              0{index + 1} <i>/</i> 0{steps}
            </span>
            {shapes[index].title}
          </span>
          <button className="round" aria-label="Next visualization" onClick={() => move(1)}>
            <ChevronRight size={17} />
          </button>
        </div>
        <div
          className="timeline"
          role="slider"
          aria-label="Choose visualization"
          aria-valuemin={1}
          aria-valuemax={steps}
          aria-valuenow={index + 1}
          aria-valuetext={shapes[index].title}
          tabIndex={0}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            explore(true)
            hover(e)
          }}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse' || e.buttons) {
              explore(true)
              hover(e)
            }
          }}
          onPointerUp={() => explore(false)}
          onPointerCancel={() => explore(false)}
          onPointerLeave={() => explore(false)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') choose(Math.max(0, index - 1))
            else if (e.key === 'ArrowRight' || e.key === 'ArrowUp')
              choose(Math.min(steps - 1, index + 1))
            else if (e.key === 'Home') choose(0)
            else if (e.key === 'End') choose(steps - 1)
            else return
            e.preventDefault()
          }}
        >
          {shapes.map(({ title }, i) => (
            <span key={title} title={title} className={i === index ? 'selected' : ''}>
              {i === index && !large && automatic && <span ref={fill} className="elapsed" />}
            </span>
          ))}
        </div>
      </div>
    )
  }
  return (
    <figure
      ref={el}
      className="figure"
      aria-label="Interactive mathematical figures"
      onFocusCapture={(e) => {
        if (!expanded && e.target.matches(':focus-visible') && e.target.closest('.sequence,canvas'))
          pause(true)
      }}
    >
      <div className="fig-grid" />
      <div className="fiducials" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <Surface index={index} reduced={reduced} move={move} tick={tick} onDrag={drag} />
      <figcaption>
        {!reduced && (
          <button
            className="round toggle-cycle"
            aria-label={paused ? 'Play visualizations' : 'Pause visualizations'}
            title={paused ? 'Play' : 'Pause'}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        )}
        {controls(false)}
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
        <Overlay name="Interactive geometry" close={dismiss}>
          <div className="inspector">
            <Surface index={index} reduced={reduced} expanded move={move} />
            {controls(true)}
            <p>{shapes[index].description}</p>
            {studies[index] && (
              <button
                className="text-button"
                onClick={() => {
                  dismiss()
                  open(studies[index][0])
                }}
              >
                {studies[index][1]}
                <ArrowUpRight size={16} />
              </button>
            )}
          </div>
        </Overlay>
      )}
    </figure>
  )
}
