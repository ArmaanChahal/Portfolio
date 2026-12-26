import { lazy, Suspense, useState, useCallback } from 'react'
import {
  Plus,
  Minus,
  ChevronDown,
  Archive,
  CodeXml,
  ChartSpline,
  Network,
  Layers,
  FlaskConical,
  RadioTower,
  BrainCircuit,
  BookOpen,
  Braces,
  Pi,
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
import { Preview } from '../art/Preview'
import { Brand } from './UI'
const Demo = lazy(() => import('../lab/Experiments').then((m) => ({ default: m.Experiment })))
type Open = (id: ProjectId) => void
type Jump = (id: string) => void
type Main = { open: Open; job: Jump; puzzle: () => void }
const viewIcons = [Layers, CodeXml, ChartSpline, Network]

export function Work({
  lens,
  choose,
  open,
  job,
  puzzle,
}: Main & { lens: Lens; choose: (v: Lens) => void }) {
  const [current, select] = useState<ProjectId>('equity')
  const list = order[lens],
    featured = projectById(list.includes(current) ? current : list[0])
  return (
    <section id="projects" tabIndex={-1} className="wrap chapter">
      <div className="section-heading introduce">
        <h2>Selected projects</h2>
        <div className="filters" role="group" aria-label="Filter work">
          {perspectives.map((v, i) => {
            const Icon = viewIcons[i]
            return (
              <button
                key={v}
                onClick={() => {
                  choose(v)
                  select(order[v][0])
                }}
                aria-pressed={v === lens}
              >
                <Icon size={16} />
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
        <div className="spotlight" key={featured.id}>
          <div className="caption label">
            {featured.lens}
            <span>{featured.stat}</span>
          </div>
          <Preview id={featured.id} />
          <h3>{featured.title}</h3>
          <p>{featured.overview}</p>
          <button className="text-button" onClick={() => open(featured.id)}>
            Open case study <BookOpen size={17} />
          </button>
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
  return (
    <section id="experience" className="wrap chapter" tabIndex={-1}>
      <div className="section-heading introduce">
        <h2>Experience</h2>
        <button className="text-button" onClick={() => setExpanded(all ? [] : jobs.map((j) => j.id))}>
          {all ? 'Collapse all' : 'Expand all'}
          {all ? <Minus size={16} /> : <Plus size={16} />}
        </button>
      </div>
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
  ['equity', 'Efficient frontier', ChartSpline],
  ['store', 'Replica failures', RadioTower],
  ['execution', 'Order execution', FlaskConical],
] as const

export function Lab({ open }: { open: Open }) {
  const [active, select] = useState(0),
    [ready, set] = useState(false)
  const id = experiments[active][0]
  const observe = useCallback(
    (el: HTMLElement | null) => {
      if (!el || ready) return
      const io = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) {
            set(true)
            io.disconnect()
          }
        },
        { rootMargin: '380px' },
      )
      io.observe(el)
      return () => io.disconnect()
    },
    [ready],
  )
  return (
    <section id="lab" tabIndex={-1} className="wrap chapter lab-section" ref={observe}>
      <div className="section-heading introduce">
        <h2>Research lab</h2>
        <div className="filters" role="group" aria-label="Experiments">
          {experiments.map(([, title, Icon], i) => (
            <button key={title} aria-pressed={i === active} onClick={() => select(i)}>
              <Icon size={16} />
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
                'How much risk fits the portfolio?',
                'Can the cluster still accept writes?',
                'How fast should an order trade?',
              ][active]
            }
          </h3>
          <span className="synthetic">Synthetic data</span>
        </div>
        <div className="lab-area">
          {ready && (
            <Suspense fallback={<p>Preparing model…</p>}>
              <Demo key={id} id={id} />
            </Suspense>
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
            <button aria-pressed={item === v} key={v} onClick={() => set(v)}>
              {v}
            </button>
          ))}
        </div>
        <div className="connections" aria-live="polite">
          <strong>{item}</strong>
          <div>
            {work.map((p) => (
              <button key={p.id} onClick={() => open(p.id)}>
                {p.short}
                <span>Case study</span>
              </button>
            ))}
            {roles.map((r) => (
              <button key={r.id} onClick={() => job(r.id)}>
                {r.company}
                <span>Experience</span>
              </button>
            ))}
            {course && <p>{course} · SFU coursework</p>}
            {!work.length && !roles.length && !course && (
              <p>Listed in my technical skills. I haven’t published a case study for {item} here.</p>
            )}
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
        <h2>About me</h2>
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
          <div className="label">
            <Pi size={19} />
            Regional Mathematical Olympiad
          </div>
          <h3>
            Round 3 <span>·</span> India, 2019
          </h3>
          <p>{education.olympiad}</p>
          <p>
            One question I like asking in both mathematics and software is what stays true when the
            inputs change. The same idea comes up when a node fails or a portfolio is rebalanced.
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
