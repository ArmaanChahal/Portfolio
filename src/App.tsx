import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { animate } from 'motion/mini'
import { Menu, Search, MapPin, ArrowDown, Activity, Pause, Play, Download } from 'lucide-react'
import { profile, resumes, jobs, projectById, projects, type Lens, type ProjectId } from './data'
import {
  Mark,
  Brand,
  Socials,
  Clock,
  ResumeMenu,
  ResumeContext,
  Overlay,
  Email,
  Downloads,
} from './components/UI'
import { Sky } from './art/Sky'
import { Figure } from './art/Figure'
import { Work, Experience, About, Lab } from './components/Sections'
import { Recruiter, Palette, Problem } from './components/Tools'
const Eclipse = lazy(() => import('./art/Eclipse'))
const Waterfront = lazy(() => import('./art/Waterfront'))
const ResumeReader = lazy(() => import('./components/ResumeReader'))
const Study = lazy(() => import('./components/Study'))

export const nav = ['Overview', 'Projects', 'Experience', 'Lab', 'About', 'Contact']
type Panel = 'eclipse' | 'summary' | 'search' | 'problem' | 'menu' | ProjectId | null

function readHash(): Panel {
  const key = location.hash.replace('#project/', '')
  return projects.find((p) => p.id === key)?.id ?? null
}
export default function App() {
  const [coast, approach] = useState(false)
  const [lens, setLens] = useState<Lens>('All work')
  const [panel, setPanel] = useState<Panel>(null)
  const [active, setActive] = useState('Overview')
  const [reduce, toggle] = useState(false)
  const [expanded, setExpanded] = useState<string[]>([])
  const [highlight, preview] = useState<number | null>(null)
  const [resume, setResume] = useState<number | null>(null)
  const [notice, notify] = useState('')
  const bar = useRef<HTMLDivElement>(null)
  const suppressMotion = useRef(false)
  function topic(title: string, id: ProjectId, position: number) {
    return (
      <button
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') preview(position)
        }}
        onPointerLeave={() => preview(null)}
        onFocus={(e) => {
          if (e.target.matches(':focus-visible')) preview(position)
        }}
        onBlur={() => preview(null)}
        onClick={() => openProject(id)}
      >
        {title}
      </button>
    )
  }
  function openProject(id: ProjectId) {
    preview(null)
    if (readHash()) history.replaceState(null, '', '#project/' + id)
    else history.pushState({ project: true }, '', '#project/' + id)
    setPanel(id)
  }
  function close() {
    if (readHash()) {
      if (history.state?.project) {
        history.back()
        return
      } else history.replaceState(null, '', location.pathname + location.search)
    }
    setPanel(null)
  }
  function jump(id: string) {
    if (readHash()) history.replaceState(null, '', '#' + id)
    else if (location.hash !== '#' + id) history.pushState(null, '', '#' + id)
    setPanel(null)
    requestAnimationFrame(() => {
      const dest = document.getElementById(id)
      dest?.scrollIntoView({ behavior: suppressMotion.current ? 'instant' : 'smooth' })
      dest?.focus({ preventScroll: true })
    })
  }
  function job(id: string) {
    setExpanded((v) => (v.includes(id) ? v : [...v, id]))
    jump('job-' + id)
  }
  function motion(off: boolean) {
    document.documentElement.classList.toggle('still-mode', off)
    suppressMotion.current = off
    toggle(off)
  }
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const preference = () => {
      try {
        motion(mq.matches || localStorage.getItem('motion') === 'off')
      } catch {
        motion(mq.matches)
      }
    }
    preference()
    mq.addEventListener('change', preference)
    const navigate = () => setPanel(readHash())
    navigate()
    if (location.hash && !readHash()) document.getElementById(location.hash.slice(1))?.scrollIntoView()
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (document.querySelector('dialog[aria-label="Resume preview"]')) return
        setPanel((previous) => (previous === 'search' ? readHash() : 'search'))
      }
      if (e.key === 'Escape') {
        document.getAnimations().forEach((a) => {
          if (a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity) a.finish()
        })
      }
    }
    const scroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight
      if (bar.current)
        bar.current.style.transform = 'scaleX(' + Math.min(1, scrollY / Math.max(1, h)) + ')'
      const current = nav
        .filter(
          (n) =>
            (document.getElementById(n.toLowerCase())?.getBoundingClientRect().top ?? 1e6) <
            innerHeight * 0.34,
        )
        .at(-1)
      setActive(h - scrollY <= 2 ? 'Contact' : (current ?? 'Overview'))
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          if (!suppressMotion.current && entry.boundingClientRect.top > 200)
            animate(
              entry.target as HTMLElement,
              { opacity: [0.38, 1], transform: ['translateY(12px)', 'translateY(0)'] },
              { duration: 0.45, ease: 'easeOut' },
            )
          io.unobserve(entry.target)
        }
      })
    })
    document.querySelectorAll('.introduce').forEach((el) => io.observe(el))
    const progress = () => requestAnimationFrame(scroll)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          approach(true)
          observer.disconnect()
        }
      },
      { rootMargin: '1100px' },
    )
    observer.observe(document.getElementById('contact')!)
    scroll()
    window.addEventListener('keydown', keys)
    window.addEventListener('hashchange', navigate)
    window.addEventListener('scroll', progress, { passive: true })
    return () => {
      window.removeEventListener('keydown', keys)
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('scroll', progress)
      mq.removeEventListener('change', preference)
      observer.disconnect()
      io.disconnect()
    }
  }, [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => notify(''), 2600)
    return () => clearTimeout(timer)
  }, [notice])
  const links = nav.map((n) => (
    <a
      key={n}
      href={'#' + n.toLowerCase()}
      onClick={(e) => {
        e.preventDefault()
        jump(n.toLowerCase())
      }}
      aria-current={active === n ? 'location' : undefined}
    >
      {n}
    </a>
  ))
  const caseStudy = projects.find((p) => p.id === panel)
  return (
    <ResumeContext.Provider value={setResume}>
      <a href="#projects" className="skip">
        Skip to projects
      </a>
      <header className="topbar">
        <div className="wrap top">
          <a
            className="home"
            href="#overview"
            onClick={(e) => {
              e.preventDefault()
              jump('overview')
            }}
            aria-label="Armaan Chahal, home"
          >
            <Mark />
          </a>
          <nav aria-label="Primary">{links}</nav>
          <div className="quick">
            <button
              title="Search or run a command"
              className="find"
              aria-label="Open command palette, ⌘ K"
              aria-keyshortcuts="Control+k Meta+k"
              onClick={() => setPanel('search')}
            >
              <Search size={16} />
              <kbd>⌘ K</kbd>
            </button>
            <button className="recruit" onClick={() => setPanel('summary')}>
              Recruiter view
            </button>
            <button aria-label="Open menu" className="burger" onClick={() => setPanel('menu')}>
              <Menu size={22} />
            </button>
          </div>
        </div>
        <div ref={bar} className="progress" />
      </header>
      <main>
        <section id="overview" className="overview" tabIndex={-1} aria-label="Overview">
          <div className="wrap hero">
            <Sky reduced={reduce} />
            <div className="intro">
              <a
                className="location"
                href="#contact"
                title="See the Vancouver panorama"
                onClick={(e) => {
                  e.preventDefault()
                  jump('contact')
                }}
              >
                <MapPin size={16} />
                {profile.location}
                <i />
                <Clock />
              </a>
              <h1 aria-label={profile.name}>
                <span>Armaan</span>
                <span>
                  Chahal<span className="period">.</span>
                </span>
              </h1>
              <p>
                I study computing science at SFU. I build {topic('distributed systems', 'store', 3)},
                train {topic('neural networks', 'clinic', 1)} and test{' '}
                {topic('equity signals', 'equity', 2)}.
              </p>
              <div className="actions">
                <a
                  className="btn primary"
                  href="#projects"
                  onClick={(e) => {
                    e.preventDefault()
                    jump('projects')
                  }}
                  onPointerMove={(e) => {
                    if (!reduce && e.pointerType === 'mouse') {
                      const b = e.currentTarget.getBoundingClientRect()
                      e.currentTarget.style.translate =
                        (e.clientX - b.left - b.width / 2) * 0.045 +
                        'px ' +
                        (e.clientY - b.top - b.height / 2) * 0.08 +
                        'px'
                    }
                  }}
                  onPointerLeave={(e) => (e.currentTarget.style.translate = '')}
                >
                  View projects <ArrowDown size={17} />
                </a>
                <ResumeMenu />
                <Socials />
              </div>
            </div>
            <Figure
              eclipse={() => setPanel('eclipse')}
              highlight={highlight}
              reduced={reduce}
              blocked={panel !== null || resume !== null}
              open={openProject}
            />
          </div>
          <div className="highlights">
            <div className="wrap">
              {jobs.slice(0, 3).map((role, i) => (
                <button
                  key={role.id}
                  onClick={() => job(role.id)}
                  title={'Show ' + role.company + ' experience'}
                >
                  <Brand id={role.id} />
                  <span>
                    <strong>{role.company}</strong>
                    <small>
                      {
                        [
                          'SDE Intern, Cloud + AI',
                          'ML Software Engineer Intern',
                          'AI Automation & Cloud Engineer',
                        ][i]
                      }
                    </small>
                  </span>
                  <span className={'when ' + (role.incoming ? 'incoming' : '')}>
                    <span>{role.incoming ? 'Incoming' : 'Jan – Dec'}</span>
                    {['May 2027', 'Jan 2027', '2026'][i]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
        <Work
          lens={lens}
          choose={setLens}
          open={openProject}
          job={job}
          puzzle={() => setPanel('problem')}
        />
        <Experience lens={lens} expanded={expanded} setExpanded={setExpanded} open={openProject} />
        <Lab open={openProject} />
        <About puzzle={() => setPanel('problem')} open={openProject} job={job} />
      </main>
      <footer id="contact" className="wrap" tabIndex={-1}>
        <div className="contact-main introduce">
          <div>
            <h2>Contact</h2>
            <Email />
            <Socials />
          </div>
          <div>
            <h3>Resumes</h3>
            <Downloads />
          </div>
        </div>
        <Suspense fallback={<div className="inlet-space" />}>
          {coast ? <Waterfront eclipse={() => setPanel('eclipse')} /> : <div className="inlet-space" />}
        </Suspense>
        <div className="foot">
          <a href="#overview" aria-label="Back to top">
            <Mark />
          </a>
          <span>© 2026 {profile.name}</span>
          <a href="./resume.json">JSON</a>
          <a href="./portfolio.md">Markdown</a>
          <button onClick={() => setPanel('search')}>
            <Search size={14} />
            Commands
          </button>
          <button
            onClick={() => {
              try {
                localStorage.setItem('motion', reduce ? 'on' : 'off')
              } catch {
                /* Motion controls work without local storage. */
              }
              motion(!reduce)
            }}
            aria-pressed={reduce}
          >
            {reduce ? <Play size={15} /> : <Pause size={15} />}{' '}
            {reduce ? 'Enable motion' : 'Reduce motion'}
          </button>
        </div>
      </footer>
      {panel === 'menu' && (
        <Overlay name="Navigation" compact close={close}>
          <nav className="mobile-menu">{links}</nav>
        </Overlay>
      )}
      {panel === 'eclipse' && (
        <Overlay name="Solar eclipse" close={close}>
          <Suspense fallback={<div className="wait">Drawing the Vancouver skyline…</div>}>
            <Eclipse reduced={reduce} />
          </Suspense>
        </Overlay>
      )}
      {panel === 'summary' && (
        <Overlay name="Recruiter view" close={close}>
          <Recruiter open={openProject} />
        </Overlay>
      )}
      {panel === 'problem' && (
        <Overlay compact name="Mathematics challenge" close={close}>
          <Problem />
        </Overlay>
      )}
      {panel === 'search' && (
        <Overlay name="Command palette" compact close={close}>
          <Palette
            job={job}
            open={openProject}
            close={close}
            jump={jump}
            choose={setLens}
            show={setPanel}
            notify={notify}
          />
        </Overlay>
      )}
      {caseStudy && (
        <Overlay key={caseStudy.id} name={caseStudy.lens} close={close}>
          <Suspense
            fallback={
              <div className="wait">
                <Activity /> Loading experiment…
              </div>
            }
          >
            <Study project={projectById(caseStudy.id)} open={openProject} />
          </Suspense>
        </Overlay>
      )}
      {resume !== null && (
        <Overlay
          name="Resume preview"
          close={() => setResume(null)}
          action={
            <a className="save-resume" href={'./' + resumes[resume].file} download>
              <Download size={16} /> Download PDF
            </a>
          }
        >
          <Suspense fallback={<div className="wait">Opening resume…</div>}>
            <ResumeReader index={resume} choose={setResume} />
          </Suspense>
        </Overlay>
      )}
      <div className={notice ? 'notification visible' : 'notification'} role="status">
        {notice}
      </div>
    </ResumeContext.Provider>
  )
}
