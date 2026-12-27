import { WalkSketch, Filaments } from '../art/Routes'
import { useState, useCallback, useRef } from 'react'
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Minus,
  ChevronDown,
  Archive,
  CodeXml,
  ChartSpline,
  Network,
  BrainCircuit,
  BookOpen,
  Braces,
  MapPin,
} from 'lucide-react'
import {
  archive,
  education,
  jobs,
  perspectives,
  order,
  projectById,
  skills,
  projects,
  type ProjectId,
  type Lens,
} from '../data'
import { Preview, ProjectMark, FrontierStill } from '../art/Preview'
import { Timeline, Workflow } from '../art/Timeline'
import { Brand } from './UI'
// Load each experiment only when a reader approaches the lab.
type LabDemo = (typeof import('../lab/Experiments'))['Experiment']
type Open = (id: ProjectId) => void
type Jump = (id: string) => void
type Main = { open: Open; job: Jump; puzzle: () => void }

export function Work({
  lens,
  choose,
  open,
  job,
  puzzle,
}: Main & { lens: Lens; choose: (v: Lens) => void }) {
  const [current, select] = useState<ProjectId>('equity')
  const swipe = useRef<[number, number] | null>(null)
  const skipClick = useRef(false)
  const list = order[lens],
    featured = projectById(list.includes(current) ? current : list[0])
  const step = (n: number) => select(list[(list.indexOf(featured.id) + list.length + n) % list.length])
  return (
    <section id="projects" tabIndex={-1} className="wrap chapter">
      <div className="section-heading introduce">
        <h2>Selected projects</h2>
        <div className="filters" role="group" aria-label="Filter work">
          {perspectives.map((v) => {
            return (
              <button
                key={v}
                onClick={() => {
                  choose(v)
                  select(order[v][0])
                }}
                aria-pressed={v === lens}
              >
                {v}
              </button>
            )
          })}
        </div>
      </div>
      {lens !== 'All work' && (
        <div className="focus" key={lens}>
          {lens === 'Quantitative research' ? (
            <>
              <ChartSpline />
              <p>
                I worked on factor and investment risk models at{' '}
                <button onClick={() => job('bci')}>BCI</button>. My background includes mathematical
                statistics, probability, time series and{' '}
                <button onClick={puzzle}>India’s Mathematical Olympiad</button>.
              </p>
            </>
          ) : lens === 'Software engineering' ? (
            <>
              <CodeXml />
              <p>
                I built cloud applications at <button onClick={() => job('bci')}>BCI</button> and REST
                APIs at <button onClick={() => job('cjsf')}>CJSF</button>. I’m joining{' '}
                <button onClick={() => job('borealis')}>RBC Borealis</button> in January and{' '}
                <button onClick={() => job('microsoft')}>Microsoft</button> in May 2027.
              </p>
            </>
          ) : (
            <>
              <Network />
              <p>
                I studied federated optimization at{' '}
                <button onClick={() => job('wlu')}>Wilfrid Laurier University</button>, built an image
                inference service and ranked first among 200 students across three ML and AI courses.
              </p>
            </>
          )}
        </div>
      )}
      <div className="work-index">
        <div
          className="spotlight"
          onPointerDown={(event) => {
            skipClick.current = false
            if (event.pointerType === 'touch') swipe.current = [event.clientX, event.clientY]
          }}
          onPointerCancel={() => (swipe.current = null)}
          onPointerUp={(event) => {
            const start = swipe.current
            swipe.current = null
            if (!start) return
            const dx = event.clientX - start[0],
              dy = event.clientY - start[1]
            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3) {
              step(dx < 0 ? 1 : -1)
              skipClick.current = true
            }
          }}
          onClickCapture={(event) => {
            if (skipClick.current && event.detail > 0) {
              event.stopPropagation()
              skipClick.current = false
            }
          }}
        >
          <div className="caption label">
            {featured.lens}
            <span>{featured.stat}</span>
          </div>
          <Preview key={featured.id} id={featured.id} />
          <h3 aria-live="polite">{featured.title}</h3>
          <p>{featured.overview}</p>
          <div className="preview-controls">
            <button
              className="text-button"
              aria-label={'Open case study for ' + featured.title}
              onClick={() => open(featured.id)}
            >
              Open case study <BookOpen size={17} />
            </button>
            <div className="browse-studies">
              <button aria-label="Previous project preview" onClick={() => step(-1)}>
                <ChevronLeft size={18} />
              </button>
              <button aria-label="Next project preview" onClick={() => step(1)}>
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
        <div className="work-list">
          {list.map((id) => {
            const p = projectById(id)
            return (
              <button
                key={id}
                className={featured.id === id ? 'current' : ''}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') select(id)
                }}
                onFocus={() => select(id)}
                onClick={() => open(id)}
              >
                <ProjectMark id={p.id} />
                <span>
                  {p.short}
                  {p.developing && <em>In development</em>}
                  <small>{p.tech.slice(0, 4).join(' · ')}</small>
                </span>
                <Plus size={20} />
              </button>
            )
          })}
        </div>
      </div>
      <details className="archive">
        <summary>
          <Archive size={17} /> Earlier projects <span>{archive.length}</span>
          <ChevronDown size={18} />
        </summary>
        <div>
          {archive.map((a) => (
            <a key={a.title} href={a.url} target="_blank" rel="noreferrer">
              {a.title}
            </a>
          ))}
        </div>
      </details>
    </section>
  )
}
export function Experience({
  lens,
  expanded,
  setExpanded,
  open,
}: {
  lens: Lens
  expanded: string[]
  setExpanded: (v: string[]) => void
  open: Open
}) {
  const all = expanded.length === jobs.length
  const [active, point] = useState<string | null>(null)
  function follow(id: string) {
    if (!expanded.includes(id)) setExpanded([...expanded, id])
    requestAnimationFrame(() => {
      const elem = document.getElementById('job-' + id)!
      elem.focus({ preventScroll: true })
      elem.scrollIntoView({
        behavior: document.documentElement.classList.contains('still-mode') ? 'instant' : 'smooth',
        block: 'nearest',
      })
    })
  }
  return (
    <section id="experience" className="wrap chapter" tabIndex={-1}>
      <div className="section-heading introduce">
        <h2>Experience</h2>
        <button className="text-button" onClick={() => setExpanded(all ? [] : jobs.map((j) => j.id))}>
          {all ? 'Collapse all' : 'Expand all'}
          {all ? <Minus size={16} /> : <Plus size={16} />}
        </button>
      </div>
      <Timeline expanded={expanded} active={active} point={point} go={follow} />
      {jobs.map((j) => {
        const show = expanded.includes(j.id)
        return (
          <article
            key={j.id}
            tabIndex={-1}
            id={'job-' + j.id}
            className={'role ' + (show ? 'opened' : '')}
          >
            <h3>
              <button
                className="role-button"
                onPointerEnter={() => point(j.id)}
                onPointerLeave={() => point(null)}
                onFocus={() => point(j.id)}
                onBlur={() => point(null)}
                aria-expanded={show}
                aria-controls={'info-' + j.id}
                onClick={() =>
                  setExpanded(show ? expanded.filter((k) => k !== j.id) : [...expanded, j.id])
                }
              >
                <Brand id={j.id} />
                <span>{j.company}</span>
                <span className="role-name">
                  {j.role}
                  {j.id === 'microsoft' && ' · Cloud + AI'}
                </span>
                <span className="role-date">
                  {j.incoming && <em>Incoming</em>}
                  {j.date}
                </span>
                {show ? <Minus /> : <Plus />}
              </button>
            </h3>
            <div hidden={!show} id={'info-' + j.id} className="role-info">
              <div>
                <div className="place">
                  <MapPin size={15} />
                  {j.place}
                </div>
                {j.incoming ? (
                  <p>
                    Incoming internship · {j.area} · {j.date}
                  </p>
                ) : (
                  <>
                    <p>{j.area}</p>
                    {show && <Workflow id={j.id} />}
                    {j.id === 'bci' && (
                      <div className="outcomes">
                        <strong>
                          150+<small>employees served</small>
                        </strong>
                        <strong>
                          50+<small>hours saved each week</small>
                        </strong>
                      </div>
                    )}
                    {j.id === 'wlu' && (
                      <button className="text-button" onClick={() => open('federated')}>
                        <Network size={18} />
                        Compare FedAvg and ADMM
                      </button>
                    )}
                    {j.id === 'cjsf' && (
                      <div className="outcomes">
                        <strong>
                          −30%<small>API response time</small>
                        </strong>
                        <strong>
                          +40%<small>CMS efficiency</small>
                        </strong>
                      </div>
                    )}
                  </>
                )}
              </div>
              {!j.incoming && (
                <div>
                  {(j.id === 'bci' && lens === 'Quantitative research'
                    ? [j.details[1], j.details[2], j.details[0], ...j.details.slice(3)]
                    : j.details
                  ).map((x) => (
                    <p key={x}>{x}</p>
                  ))}
                </div>
              )}
            </div>
          </article>
        )
      })}
    </section>
  )
}
const experiments = [
  ['equity', 'Efficient frontier'],
  ['store', 'Replica failures'],
  ['execution', 'Order execution'],
] as const

export function Lab({ open }: { open: Open }) {
  const [active, select] = useState(0),
    [Demo, set] = useState<LabDemo | null>(null)
  const id = experiments[active][0]
  const observe = useCallback(
    (el: HTMLElement | null) => {
      if (!el || Demo) return
      const io = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) {
            import('../lab/Experiments').then((m) => set(() => m.Experiment))
            io.disconnect()
          }
        },
        { rootMargin: '850px' },
      )
      io.observe(el)
      return () => io.disconnect()
    },
    [Demo],
  )
  return (
    <section id="lab" tabIndex={-1} className="wrap chapter lab-section" ref={observe}>
      <div className="section-heading introduce">
        <h2>Research lab</h2>
        <div className="filters" role="group" aria-label="Experiments">
          {experiments.map(([, title], i) => (
            <button key={title} aria-pressed={i === active} onClick={() => select(i)}>
              {title}
            </button>
          ))}
        </div>
      </div>
      <div className="instrument">
        <div className="bench">
          <h3>
            {
              [
                'Portfolio risk and trading costs',
                'Read and write quorums',
                'Trading costs by execution strategy',
              ][active]
            }
          </h3>
          <span className="synthetic">{id === 'store' ? 'Five simulated nodes' : 'Synthetic data'}</span>
        </div>
        <div className="lab-area">
          {Demo ? (
            <Demo key={id} id={id} />
          ) : (
            <div className="lab-preview">
              {id === 'equity' ? <FrontierStill /> : <Preview id={id} />}
            </div>
          )}
        </div>
        <button className="text-button" onClick={() => open(id)}>
          Read the case study <BookOpen size={17} />
        </button>
      </div>
    </section>
  )
}

function SkillMap({ open, job }: Pick<Main, 'open' | 'job'>) {
  const [domain, change] = useState(0),
    [item, set] = useState('Python')
  const matches = (values: string[]) =>
    values.some((k) => k.toLowerCase() === item.toLowerCase() || k.startsWith(item + ' '))
  const work = projects.filter((p) => matches(p.tech)),
    roles = jobs.filter((j) => !j.incoming && matches(j.skills))
  const course = education.courses.find((c) => c.toLowerCase() === item.toLowerCase())
  return (
    <div className="tech-map">
      <div className="domains">
        {skills.map(({ group, items }, i) => (
          <button
            key={group}
            aria-pressed={domain === i}
            onClick={() => {
              change(i)
              set(items[0])
            }}
          >
            {group}
          </button>
        ))}
      </div>
      <div className="toolset">
        <div className="tags" aria-label="Technologies">
          {skills[domain].items.map((v) => (
            <button
              aria-pressed={item === v}
              key={v}
              onClick={() => set(v)}
              onFocus={() => set(v)}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') set(v)
              }}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="connections" aria-live="polite">
          <strong>{item}</strong>
          <Filaments
            key={item}
            types={
              work.length || roles.length || course
                ? [
                    ...work.map(() => 'project' as const),
                    ...roles.map(() => 'experience' as const),
                    ...(course ? ['course' as const] : []),
                  ]
                : ['course']
            }
          />
          <div>
            {work.map((p) => (
              <button key={p.id} onClick={() => open(p.id)}>
                <ProjectMark id={p.id} />
                {p.short}
                <span>Case study</span>
              </button>
            ))}
            {roles.map((r) => (
              <button key={r.id} onClick={() => job(r.id)}>
                <Brand id={r.id} />
                {r.company}
                <span>Experience</span>
              </button>
            ))}
            {course && <p>{course} · SFU coursework</p>}
            {!work.length && !roles.length && !course && <p>No linked project for {item} yet.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
export function About({ open, job, puzzle }: Main) {
  return (
    <section className="wrap chapter" id="about" tabIndex={-1}>
      <div className="section-heading introduce">
        <h2>Education and skills</h2>
      </div>
      <div className="bio">
        <div>
          <h3>Simon Fraser University</h3>
          <p>
            {education.degree}
            <br />
            Expected graduation · {education.graduation}
          </p>
          <ul>
            <li>{education.aiGpa} AI concentration GPA</li>
            {education.awards.map((award) => (
              <li key={award}>{award}</li>
            ))}
          </ul>
          <details>
            <summary>
              <BookOpen size={16} />
              Selected coursework
            </summary>
            <p>{education.courses.join(' · ')}</p>
          </details>
          <details>
            <summary>
              <BrainCircuit size={16} />
              Certifications
            </summary>
            <div className="certs">
              <strong>Completed</strong>
              <p>{education.certifications.join(' · ')}</p>
              <strong>In progress</strong>
              <p>{education.pursuing.join(' · ')}</p>
            </div>
          </details>
        </div>
        <div className="math">
          <h3>Regional Mathematical Olympiad</h3>
          <p>{education.olympiad}</p>
          <WalkSketch />
          <p>
            The five servers in my key-value store gave me an idea for a counting problem. In six hops,
            how many routes bring a request back to its starting point?
          </p>
          <button className="text-button" onClick={puzzle}>
            Try a counting problem <Braces size={18} />
          </button>
        </div>
      </div>
      <h3 className="map-title">Technology map</h3>
      <SkillMap open={open} job={job} />
    </section>
  )
}
