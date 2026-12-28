import { useEffect, useRef, useState } from 'react'
import { Download, Play, Pause } from 'lucide-react'
import { clampPhase, covered, painter, textures, framing, tilt } from './occultation'
import notes from './mathNotes.json'
import './eclipse.css'

const info = notes.eclipse
const phases = ['First contact', 'Moon entering', 'Totality', 'Moon leaving', 'Last contact']
function PhaseIcon({ index }: { index: number }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <circle
        cx="12"
        cy="12"
        r="8"
        stroke="currentColor"
        strokeWidth="1.25"
        fill={index === 0 || index === 4 ? 'currentColor' : 'none'}
      />
      {index === 2 && (
        <circle
          cx="12"
          cy="12"
          r="10.8"
          fill="none"
          opacity=".38"
          stroke="currentColor"
          strokeWidth=".65"
        />
      )}
      {(index === 1 || index === 3) && (
        <path
          d="M8 5.07A8 8 0 1 1 8 18.93A8 8 0 0 0 8 5.07"
          transform={index === 3 ? 'rotate(180 12 12)' : undefined}
        />
      )}
    </svg>
  )
}

export default function Eclipse({ reduced }: { reduced: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [phase, setPhase] = useState(0)
  const [playing, play] = useState(false)
  const [geometry, show] = useState(false)
  const [failed, fail] = useState(false)
  const [saving, save] = useState(false)
  const [portrait, orient] = useState(() => window.innerWidth < window.innerHeight)
  const [assets, load] = useState<Awaited<ReturnType<typeof textures>>>()
  const [saveError, report] = useState(false)
  const draw = useRef<ReturnType<typeof painter> | null>(null)
  const view = useRef({ phase, geometry })
  const elapsed = useRef(0)
  const grab = useRef<{ x: number; phase: number } | null>(null)
  const coverage = (100 * covered(phase)).toFixed(1)
  const description =
    phase === 0
      ? 'Totality'
      : Math.abs(phase) === 1
        ? phase < 0
          ? 'First contact'
          : 'Last contact'
        : 'Partial eclipse'
  function set(t: number) {
    play(false)
    elapsed.current =
      t === 0 || t >= 1 ? 0 : t < 0 ? 8500 * (1 - (-t) ** (2 / 3)) : 10300 + 8500 * t ** (2 / 3)
    setPhase(clampPhase(t))
  }
  useEffect(() => {
    let active = true
    textures().then(
      (v) => {
        if (active) load(v)
      },
      () => {
        if (active) fail(true)
      },
    )
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    if (!assets || !canvas.current) return
    const el = canvas.current
    function render() {
      const ratio = Math.min(
        2,
        window.devicePixelRatio || 1,
        2560 / Math.max(el.clientWidth, el.clientHeight),
      )
      const w = Math.round(el.clientWidth * ratio),
        h = Math.round(el.clientHeight * ratio)
      if (!w || !h || (w === el.width && h === el.height && draw.current)) return
      el.width = w
      el.height = h
      orient(w < h)
      draw.current = painter(el, assets!)
      draw.current(view.current.phase, view.current.geometry)
    }
    render()
    let frame = 0
    const resize = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(render)
    })
    resize.observe(el)
    return () => {
      resize.disconnect()
      cancelAnimationFrame(frame)
      draw.current = null
    }
  }, [assets])
  useEffect(() => {
    view.current = { phase, geometry }
    const frame = requestAnimationFrame(() => draw.current?.(phase, geometry))
    return () => cancelAnimationFrame(frame)
  }, [geometry, phase])
  useEffect(() => {
    if (!playing) return
    // Ease the Moon close to centre and hold alignment for an instant.
    let frame = 0,
      last = performance.now()
    const step = (now: number) => {
      elapsed.current += Math.max(0, Math.min(now - last, 100))
      last = now
      const raw =
        elapsed.current < 8500
          ? -1 + elapsed.current / 8500
          : elapsed.current < 10300
            ? 0
            : Math.min(1, (elapsed.current - 10300) / 8500)
      setPhase(Math.sign(raw) * Math.abs(raw) ** 1.5)
      if (raw >= 1) {
        elapsed.current = 0
        play(false)
        return
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    const pause = () => {
      if (document.hidden) play(false)
    }
    document.addEventListener('visibilitychange', pause)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [playing])
  function saveWallpaper() {
    if (saving || !assets) return
    save(true)
    report(false)
    const [width, height] = portrait ? [1440, 2560] : [3840, 2160]
    requestAnimationFrame(() => {
      try {
        const output = document.createElement('canvas')
        output.width = width
        output.height = height
        painter(output, assets, phase)(phase, false)
        output.toBlob((blob) => {
          save(false)
          output.width = output.height = 1
          if (!blob) {
            report(true)
            return
          }
          const a = document.createElement('a')
          a.download = 'Vancouver-Eclipse-' + width + 'x' + height + '.png'
          a.href = URL.createObjectURL(blob)
          a.click()
          window.setTimeout(() => URL.revokeObjectURL(a.href), 30000)
        }, 'image/png')
      } catch {
        save(false)
        report(true)
      }
    })
  }
  return (
    <div className="eclipse-stage">
      <canvas
        role="img"
        ref={canvas}
        aria-label={
          'An illustrated eclipse over Vancouver’s skyline and Burrard Inlet. ' +
          coverage +
          '% of the Sun is covered.'
        }
        onPointerDown={(e) => {
          play(false)
          e.currentTarget.setPointerCapture(e.pointerId)
          grab.current = { x: e.clientX, phase }
        }}
        onPointerMove={(e) => {
          if (!grab.current) return
          const { radius } = framing(e.currentTarget.clientWidth, e.currentTarget.clientHeight)
          const next = grab.current.phase + (e.clientX - grab.current.x) / (2 * radius * Math.cos(tilt))
          set(Math.abs(next) < 0.018 ? 0 : next)
        }}
        onLostPointerCapture={() => {
          grab.current = null
        }}
        onPointerCancel={() => {
          grab.current = null
        }}
        onDoubleClick={() => set(0)}
      />
      {!assets && (
        <p className="eclipse-load" role="status">
          {failed
            ? 'The sky textures could not load. Close this view and try again.'
            : 'Drawing the Vancouver skyline…'}
        </p>
      )}
      <div className="eclipse-tools">
        <button className="orbit-math" aria-expanded={geometry} onClick={() => show(!geometry)}>
          Geometry
        </button>
        <button
          disabled={!assets || saving}
          onClick={saveWallpaper}
          className="save-eclipse"
          aria-label="Save wallpaper"
          title={portrait ? 'Save a 1440 × 2560 phone wallpaper' : 'Save a 3840 × 2160 wallpaper'}
        >
          <Download size={16} />
          <span>{saving ? 'Rendering…' : 'Save wallpaper'}</span>
        </button>
      </div>
      {geometry && (
        <aside className="orbit-notes" aria-label="Eclipse geometry" tabIndex={0}>
          <h2>{info.title}</h2>
          <div className="equation">{info.formula}</div>
          <span className="sample-value">
            d = {(2 * Math.abs(phase)).toFixed(3)}r &nbsp; · &nbsp; u = {Math.abs(phase).toFixed(3)}
          </span>
          <p>{info.detail}</p>
          <a href={info.source.url} target="_blank" rel="noreferrer">
            {info.source.title} on Wikipedia
          </a>
        </aside>
      )}
      <div className="orbit-controls">
        <div className="orbit-readout">
          <span>{description}</span>
          <span>
            <b>{coverage}%</b> covered
          </span>
        </div>
        <div className="eclipse-navigation">
          <button
            className="round"
            aria-label={playing ? 'Pause eclipse' : 'Play eclipse'}
            onClick={() => play(!playing)}
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <div className="eclipse-seek">
            <div className="eclipse-phases" role="group" aria-label="Choose eclipse phase">
              {phases.map((label, i) => (
                <button
                  key={label}
                  title={label}
                  aria-label={label}
                  aria-pressed={phase === i / 2 - 1}
                  onClick={() => set(i / 2 - 1)}
                >
                  <PhaseIcon index={i} />
                </button>
              ))}
            </div>
            <input
              aria-label="Moon position"
              aria-valuetext={description + ', ' + coverage + '% covered'}
              type="range"
              min="-1000"
              max="1000"
              step="1"
              value={Math.round(phase * 1000)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                  e.preventDefault()
                  set(Math.round((phase + (e.key === 'ArrowRight' ? 0.025 : -0.025)) * 1000) / 1000)
                }
              }}
              onChange={(e) => set(+e.currentTarget.value / 1000)}
            />
          </div>
        </div>
        <span className="orbit-instructions" role="status">
          {saveError
            ? 'Could not save the image. Please try again.'
            : saving
              ? 'Rendering your wallpaper…'
              : playing
                ? 'Vancouver, BC'
                : reduced
                  ? 'Drag the Moon or choose a phase'
                  : 'Drag the Moon across the Sun'}
        </span>
      </div>
    </div>
  )
}
