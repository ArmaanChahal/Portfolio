import { memo } from 'react'
import { jobs } from '../data'

// One month per tick. The lines meet at each start date.
// Incoming positions get a marker only. No end date is assumed.
const stops = [
  { id: 'cjsf', name: 'CJSF', month: 0, span: 4, start: 'Sep 2024' },
  { id: 'wlu', name: 'Laurier', month: 12, span: 4, start: 'Sep 2025' },
  { id: 'bci', name: 'BCI', month: 16, span: 12, start: 'Jan 2026' },
  { id: 'borealis', name: 'RBC Borealis', month: 28, span: 0, start: 'Jan 2027' },
  { id: 'microsoft', name: 'Microsoft', month: 32, span: 0, start: 'May 2027' },
].map((s) => ({ ...s, x: 80 + 26 * s.month, role: jobs.find((j) => j.id === s.id)! }))

function segment(x: number, end: number, k: number, d: number) {
  const u = k / 26,
    w = end - x
  const high = Math.round(100 + d * (95 * u - 18))
  const low = Math.round(100 - d * (100 * (1 - u) - 20))
  return (
    'M' +
    x +
    ' 100C' +
    Math.round(x + w * 0.28) +
    ' ' +
    high +
    ' ' +
    Math.round(x + w * 0.72) +
    ' ' +
    low +
    ' ' +
    end +
    ' 100'
  )
}

const threads = Array.from({ length: 27 }, (_, k) => {
  const edges = [0, ...stops.map(({ x }) => x), 1000]
  return edges.slice(0, -1).map((x, j) => segment(x, edges[j + 1], k, j % 2 ? -1 : 1))
})
const Lines = memo(function Lines() {
  return (
    <svg viewBox="0 0 1000 210" preserveAspectRatio="none" aria-hidden="true">
      {threads.map((paths, k) => (
        <g key={k} strokeWidth={k % 5 ? 0.78 : 1.16} opacity={k % 5 ? 0.57 : 0.94}>
          <path stroke={k % 5 ? '#70e7bd' : '#a2ffda'} d={paths.slice(0, 4).join('')} />
          <path stroke={k % 5 ? '#76afe0' : '#b7d9f5'} d={paths.slice(4).join('')} />
        </g>
      ))}
      {Array.from({ length: 39 }, (_, i) => {
        const x = 2 + i * 26
        return (
          <path key={i} d={'M' + x + ' 202v' + (i % 3 ? -4 : -9)} stroke="#6c8f87" strokeWidth=".88" />
        )
      })}
      {stops.map(({ id, x, span }, i) => (
        <g key={id}>
          <path d={'M' + x + ' ' + (i % 2 ? 147 : 53) + 'V100'} stroke="#87cbaa" strokeDasharray="2 3" />
          {span > 0 ? (
            <path d={'M' + x + ' 206h' + 26 * span} stroke="#91e6bc" strokeWidth="2.1" />
          ) : (
            <path d={'M' + x + ' 196v13'} stroke="#9ecdf4" strokeWidth="3.6" />
          )}
        </g>
      ))}
    </svg>
  )
})
type Props = {
  expanded: string[]
  active: string | null
  go: (id: string) => void
  point: (id: string | null) => void
}
export function Timeline({ expanded, active, go, point }: Props) {
  return (
    <div className="career" role="group" aria-label="Role start dates">
      <Lines />
      {stops.map(({ id, x, name, start, role }, i) => (
        <button
          key={id}
          className={(i % 2 ? 'below' : 'above') + (active === id ? ' highlight' : '')}
          style={{ left: x / 10 + '%' }}
          aria-label={
            name + ' ' + start + '. Show ' + (role.incoming ? 'incoming ' : '') + role.company + ' role'
          }
          aria-controls={'info-' + id}
          aria-expanded={expanded.includes(id)}
          onClick={() => go(id)}
          onPointerEnter={() => point(id)}
          onPointerLeave={() => point(null)}
          onFocus={() => point(id)}
          onBlur={() => point(null)}
        >
          <span>
            {name} <small>{start}</small>
          </span>
          <i className={role.incoming ? 'future' : ''} />
        </button>
      ))}
    </div>
  )
}

// A schematic of the parts mentioned in the accompanying experience entry.
const workflows: Record<string, string[]> = {
  bci: ['Code changes', 'Diff analysis', 'LLM audit'],
  cjsf: ['PostgreSQL', 'Directus CMS', 'REST API'],
  wlu: ['Clients', 'Local training', 'Aggregation'],
}
export function Workflow({ id }: { id: string }) {
  const labels = workflows[id]
  if (!labels) return null
  return (
    <svg
      className="job-flow"
      viewBox="0 0 350 105"
      role="img"
      aria-label={labels.join(' to ')}
      fill="none"
      fontSize="12"
      textAnchor="middle"
      strokeWidth="1.25"
    >
      {[34, 45, 56].map((y, i) => (
        <g key={y}>
          <path
            d={'M73 ' + y + 'C100 ' + y + ' 118 45 146 45H207C230 45 256 ' + y + ' 276 ' + y}
            stroke="#78d3b37a"
            strokeWidth=".9"
          />
          <path
            className="flow-wire"
            style={{ animationDelay: -0.37 * i + 's' }}
            pathLength={100}
            strokeDasharray="3 97"
            d={'M73 ' + y + 'C100 ' + y + ' 118 45 146 45H207C230 45 256 ' + y + ' 276 ' + y}
            stroke="#ddbe8b"
            strokeWidth="2.3"
          />
        </g>
      ))}
      <g stroke="var(--mint)" fill="#122922" strokeWidth="1.3">
        {id === 'cjsf' ? (
          <>
            {[19, 10, 1].map((y) => (
              <g key={y}>
                <path d={'M32 ' + (25 + y) + 'v10a19 6 0 1 0 38 0v-10'} />
                <ellipse cx="51" cy={25 + y} rx="19" ry="6" />
              </g>
            ))}
          </>
        ) : id === 'bci' ? (
          <>
            {[0, 1, 2].map((i) => (
              <g key={i} transform={'translate(' + (31 + i * 6) + ' ' + (20 + i * 4) + ')'}>
                <path d="M0 0H27V35H0Z" />
                <path d="M5 9h16M5 14h9M5 22h18M5 27h13" />
              </g>
            ))}
          </>
        ) : (
          <>
            {[26, 45, 64].map((y) => (
              <g key={y}>
                <path d={'M46 ' + y + 'L74 45'} />
                <circle cx={39} cy={y} r="7" />
              </g>
            ))}
          </>
        )}
        {[0, 6, 12].map((j) => (
          <path key={j} d={'M151 ' + (50 - j) + 'l24 -11 24 11 -24 11Z'} />
        ))}
        <circle cx="299" cy="45" r="22" />
        <circle cx="299" cy="45" r="17" strokeDasharray="1 3" />
        {id === 'bci' ? (
          <path d="M289 45l6 6 13 -14" stroke={gold} fill="none" />
        ) : (
          <path d="M294 37l-6 8 6 8M304 37l6 8 -6 8M301 35l-4 20" stroke={gold} />
        )}
      </g>
      {labels.map((label, i) => (
        <text key={i} x={[50, 175, 299][i]} y="95" fill="#c7d8d2">
          {label}
        </text>
      ))}
    </svg>
  )
}
const gold = '#edca90'
