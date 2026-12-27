import type { RefObject } from 'react'
import { ArrowUpRight } from 'lucide-react'
import notes from './mathNotes.json'

type MathProps = { index: number; value: RefObject<HTMLSpanElement | null> }

export function MathPeek({ index, value }: MathProps) {
  const note = notes.figures[index]
  return (
    <div className="math-peek" id="figure-formula">
      <div className="equation">{note.formula}</div>
      <span className="math-caption">{note.summary}</span>
      <span key={index} ref={value} className="sample-value">
        {note.fallback}
      </span>
    </div>
  )
}

export function MathPanel({ index, value }: MathProps) {
  const note = notes.figures[index]
  return (
    <aside className="math-panel" aria-label={'Math behind ' + note.title} id="figure-detail">
      <h2>{note.subject}</h2>
      <div className="equation">{note.formula}</div>
      <span key={index} ref={value} className="sample-value">
        {note.fallback}
      </span>
      <p>{note.explanation}</p>
      <div className="equation calculation">{note.calculation}</div>
      <p>{note.detail}</p>
      <div className="math-sources">
        <span>Wikipedia</span>
        {note.sources.map(({ title, url }) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            {title}
            <ArrowUpRight size={13} />
          </a>
        ))}
      </div>
    </aside>
  )
}

// These five silhouettes follow the actual plots, including the AC monogram.
export function Miniature({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 42 28"
      width="36"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {index === 0 && (
        <>
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              transform={'translate(' + 2 * i + ' ' + i * 2 + ')'}
              d="M2 16Q5 9 10 13C15 16 13 2 18 2S21 15 26 11Q31 8 34 16"
              opacity={1 - i * 0.14}
            />
          ))}
          <path d="m10 13 6 6m2-17 6 6m2 3 6 6" opacity=".6" />
        </>
      )}
      {index === 1 && (
        <>
          <path
            opacity=".7"
            d="M6 8 21 4 36 8 21 14 6 8 21 24 36 8 M6 20 21 4 36 20 21 14 6 20 21 24 36 20"
          />
          {[
            [6, 8],
            [6, 20],
            [21, 4],
            [21, 14],
            [21, 24],
            [36, 8],
            [36, 20],
          ].map(([x, y]) => (
            <circle key={x + '-' + y} cx={x} cy={y} r="2" fill="var(--base)" />
          ))}
        </>
      )}
      {index === 2 && (
        <>
          <path d="M4 3V24H39" opacity=".65" />
          <path d="M13 21Q5 13 36 3M13 21Q16 14 36 3" />
          <circle cx="19" cy="10" r="2.2" fill="currentColor" />
        </>
      )}
      {index === 3 && (
        <>
          <ellipse cx="21" cy="14" rx="16" ry="10" />
          <path d="M21 4 36 11 31 22" strokeWidth="2.5" />
          {[
            [21, 4],
            [36, 11],
            [31, 22],
            [11, 22],
            [6, 11],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="2.6" fill="var(--base)" />
          ))}
        </>
      )}
      {index === 4 && (
        <path d="M2 22 11 6 20 22H10M36 6H30A8 8 0 0 0 30 22H36M40 22h.2" strokeWidth="2.2" />
      )}
    </svg>
  )
}
