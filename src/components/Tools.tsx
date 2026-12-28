import { ProjectMark } from '../art/Preview'
import { WalkStudy } from '../art/Routes'
import { useContext, useEffect, useRef, useState } from 'react'
import { Search, Command, Check, CornerDownLeft } from 'lucide-react'
import {
  profile,
  jobs,
  education,
  projects,
  resumes,
  perspectives,
  projectById,
  type ProjectId,
  type Lens,
} from '../data'
import { Brand, Downloads, ResumeContext, Email, Socials, copyEmail } from './UI'

type Open = (id: ProjectId) => void
export function Recruiter({ open }: { open: Open }) {
  return (
    <div className="recruiter">
      <h2>{profile.name}</h2>
      <p>
        Vancouver, BC · {education.degree} · SFU · Expected {education.graduation}
      </p>
      <div className="summary-rows">
        {jobs.slice(0, 3).map((j) => (
          <div key={j.id}>
            <Brand id={j.id} />
            <strong>{j.company}</strong>
            <span>
              {j.role}
              {j.id === 'microsoft' ? ' · Cloud + AI' : ''}
            </span>
            <small>
              {j.incoming ? 'Incoming ' : ''}
              {j.date}
            </small>
          </div>
        ))}
      </div>
      <div className="digest">
        <div>
          <h3>Highlights</h3>
          <p>
            At BCI, I shipped an Azure platform for 150+ employees that saves 50+ hours per week. I also
            built an AI auditor covering about 38 production scripts.
          </p>
          <p>
            3.75 AI GPA · 1st of 200 across three ML and AI courses · RBC Hackathon winner · Round 3 of
            India’s IMO selection.
          </p>
        </div>
        <div>
          <h3>Featured projects</h3>
          {(['equity', 'store', 'clinic'] as const).map((k) => {
            const p = projectById(k)
            return (
              <button key={k} onClick={() => open(k)}>
                <ProjectMark id={k} />
                {p.short}
                <small>{p.developing ? 'In development' : p.stat}</small>
              </button>
            )
          })}
        </div>
      </div>
      <div className="digest">
        <div>
          <Email />
          <Socials />
        </div>
        <Downloads />
      </div>
    </div>
  )
}
type CommandProps = {
  open: Open
  job: (id: string) => void
  close: () => void
  jump: (id: string) => void
  choose: (v: Lens) => void
  show: (id: 'summary' | 'problem' | 'eclipse') => void
  notify: (msg: string) => void
}
export function Palette({ open, job, close, jump, choose, show, notify }: CommandProps) {
  const showResume = useContext(ResumeContext)
  const [term, set] = useState(''),
    [selected, focus] = useState(0)
  const input = useRef<HTMLInputElement>(null),
    results = useRef<HTMLDivElement>(null)
  const entries = [
    ...['Projects', 'Experience', 'Lab', 'About', 'Contact', 'Overview'].map((t) => ({
      title: t,
      kind: 'Go to',
      tags: t === 'Lab' ? 'research experiments' : '',
      run: () => jump(t.toLowerCase()),
    })),
    { title: 'Recruiter view', kind: 'Open', tags: 'resume summary', run: () => show('summary') },
    {
      title: 'Solar eclipse over Vancouver',
      kind: 'Explore',
      tags: 'sun moon stars sky math wallpaper simulation',
      run: () => show('eclipse'),
    },
    ...projects.map((p) => ({
      title: p.title,
      kind: 'Project',
      tags: p.tech.join(' ') + ' ' + p.short,
      run: () => open(p.id),
    })),
    ...jobs.map((j) => ({
      title: j.company,
      kind: 'Experience',
      tags: j.role + ' ' + j.area,
      run: () => job(j.id),
    })),
    ...perspectives.map((v) => ({
      title: v,
      kind: 'Filter',
      tags: 'view perspective',
      run: () => {
        choose(v)
        jump('projects')
      },
    })),
    ...resumes.map((r, i) => ({
      title: r.label,
      kind: 'Preview resume',
      tags: 'resume resumes cv download pdf',
      run: () => {
        close()
        showResume(i)
      },
    })),
    {
      title: 'Copy email',
      kind: 'Contact',
      tags: profile.email,
      run: async () => {
        const ok = await copyEmail()
        close()
        notify(ok ? 'Email copied' : profile.email)
      },
    },
    ...['GitHub', 'LinkedIn'].map((title, i) => ({
      title,
      kind: 'Profile',
      tags: 'external',
      run: () => {
        window.open(i ? profile.linkedin : profile.github, '_blank', 'noopener')
        close()
      },
    })),
    {
      title: 'Mathematics challenge',
      kind: 'Solve',
      tags: 'rmo problem puzzle',
      run: () => show('problem'),
    },
  ]
  const search = term
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f]/g, '')
  const filtered = entries.filter((e) =>
    (e.title + ' ' + e.tags + ' ' + e.kind)
      .toLowerCase()
      .normalize('NFD')
      .replaceAll(/[\u0300-\u036f]/g, '')
      .includes(search),
  )
  useEffect(() => {
    input.current?.focus()
  }, [])
  useEffect(() => {
    results.current?.children[selected]?.scrollIntoView({ block: 'nearest' })
  }, [term, selected])
  return (
    <div className="palette">
      <div className="search">
        <Search size={19} />
        <input
          ref={input}
          placeholder="Find a project, role or command"
          aria-label="Search commands"
          role="combobox"
          aria-expanded="true"
          aria-controls="commands"
          aria-activedescendant={filtered.length ? 'cmd' + selected : undefined}
          value={term}
          onChange={(e) => {
            set(e.target.value)
            focus(0)
          }}
          onKeyDown={(e) => {
            if (!filtered.length) return
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              focus((selected + (e.key === 'ArrowDown' ? 1 : -1) + filtered.length) % filtered.length)
            }
            if (e.key === 'Enter') {
              e.preventDefault()
              filtered[selected]?.run()
            }
          }}
        />
      </div>
      <div id="commands" ref={results} role="listbox" aria-label="Commands">
        {filtered.map((e, i) => (
          <button
            role="option"
            tabIndex={-1}
            aria-selected={selected === i}
            key={e.title + e.kind}
            id={'cmd' + i}
            onMouseMove={() => focus(i)}
            onClick={() => e.run()}
          >
            <span>{e.title}</span>
            <small>{e.kind}</small>
          </button>
        ))}
      </div>
      {!filtered.length && <p>No matching command. Try “Python” or “resume”.</p>}
      <div className="palette-help">
        <Command size={16} /> Use ↑ ↓ to select <CornerDownLeft size={15} /> Enter to run
      </div>
    </div>
  )
}

export function Problem() {
  const [answer, set] = useState<number | null>(null),
    [hint, toggle] = useState(false)
  return (
    <div className="challenge">
      <h2>The five-node ring</h2>
      <p>
        Five labelled servers sit on a ring. A request can start at any server. At each step it moves one
        place clockwise or one place counterclockwise.
      </p>
      <WalkStudy />
      <p>
        How many distinct walks of exactly six steps finish where they started? Count different starting
        servers separately.
      </p>
      <div className="choices">
        {[20, 60, 100, 160].map((x) => (
          <button key={x} className="btn" aria-pressed={x === answer} onClick={() => set(x)}>
            {x}
          </button>
        ))}
      </div>
      <button className="text-button" onClick={() => toggle(!hint)}>
        {hint ? 'Hide hint' : 'Show hint'}
      </button>
      {hint && <p>Which multiples of five are even and lie between −6 and 6?</p>}
      <p role="status">
        {answer === 100 ? (
          <>
            <Check size={20} />
            Correct. Net displacement is even and a multiple of five, so it must be zero. Choose three
            clockwise steps among six, then choose the starting server. That gives 20 × 5 = 100.
          </>
        ) : answer ? (
          'Try again. Think about the total displacement and how many starting points there are.'
        ) : (
          ''
        )}
      </p>
    </div>
  )
}
