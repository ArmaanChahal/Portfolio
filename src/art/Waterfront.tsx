import { useEffect, useRef, useState } from 'react'
import { Clock } from '../components/UI'
import { Download } from 'lucide-react'
import { drawHarbour, skies } from './harbour'

export default function Waterfront({ eclipse }: { eclipse: () => void }) {
  const [mode, setMode] = useState(1)
  const canvas = useRef<HTMLCanvasElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const [pannable, allowPan] = useState(false)
  useEffect(() => {
    const target = rail.current!
    const resize = () => {
      allowPan(target.scrollWidth > target.clientWidth + 1)
      target.scrollLeft = (target.scrollWidth - target.clientWidth) * 0.48
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(target)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const el = canvas.current!
    drawHarbour(el, mode, Math.max(1800, Math.min(3840, Math.round(el.clientWidth * devicePixelRatio))))
  }, [mode])
  function save() {
    const print = document.createElement('canvas')
    drawHarbour(print, mode, 4800, true)
    print.toBlob((blob) => {
      if (!blob) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'Vancouver-' + skies[mode] + '-Armaan-Chahal.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 5000)
    })
  }
  return (
    <figure className="waterfront">
      <figcaption>
        <span>
          Vancouver, BC <Clock />
        </span>
        <div className="filters" role="group" aria-label="Sky over Vancouver">
          {skies.map((name, i) => (
            <button key={name} aria-pressed={mode === i} onClick={() => setMode(i)}>
              {name}
            </button>
          ))}
          <button className="coast-eclipse" aria-haspopup="dialog" onClick={eclipse}>
            <span aria-hidden="true" /> Eclipse
          </button>
          <button
            onClick={save}
            className="save-print"
            aria-label="Save panorama as PNG"
            title="Save panorama as PNG"
          >
            <Download size={16} />
            <span>Save panorama</span>
          </button>
        </div>
      </figcaption>
      <div
        className="inlet"
        ref={rail}
        role="group"
        aria-label={
          pannable ? 'Pan the Vancouver waterfront with the arrow keys' : 'Vancouver waterfront'
        }
        tabIndex={pannable ? 0 : undefined}
      >
        <canvas
          role="img"
          aria-label={
            skies[mode] +
            ' over Burrard Inlet. A ferry passes Canada Place, with the Lions Gate Bridge to the left and the North Shore Mountains in the distance.'
          }
          ref={canvas}
        />
      </div>
    </figure>
  )
}
