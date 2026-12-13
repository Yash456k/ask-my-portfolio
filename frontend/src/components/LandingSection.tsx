import { useEffect, useState } from 'react'
import { readTheme, THEME_STORAGE_KEY } from '../lib/themes'
import { ActivityDeck } from './ActivityDeck'
import { ThemePicker } from './ThemePicker'

type LandingSectionProps = {
  onNavigate: (path: string) => void
}

export function LandingSection({ onNavigate }: LandingSectionProps) {
  const [theme, setTheme] = useState(readTheme)
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) setTheme(readTheme())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  const black = theme === 'black'

  return (
    <section className="portfolio-section landing-section" id="home" aria-labelledby="landing-title">
      <div className="landing-orbit" aria-hidden="true">
        <span />
      </div>

      <header className="portfolio-nav">
        <a className="portfolio-wordmark" href="#home" aria-label="Yash Khambhatta, home">
          {black && (
            <svg viewBox="0 0 32 32" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => (
                <path key={i} d="M16 1V31" transform={`rotate(${i * 22.5} 16 16)`} />
              ))}
            </svg>
          )}
          <span>
            Yash <span className="surname">Khambhatta</span>
          </span>
        </a>
        <nav aria-label="Portfolio">
          <a
            href="/projects"
            onClick={(event) => {
              event.preventDefault()
              onNavigate('/projects')
            }}
          >
            Projects
          </a>
          <a
            href="/about"
            onClick={(event) => {
              event.preventDefault()
              onNavigate('/about')
            }}
          >
            About
          </a>
          <a className="nav-contact" href="mailto:yash456k@gmail.com">
            Let&apos;s talk{black && <span aria-hidden="true"> ↗</span>}
          </a>
          <ThemePicker theme={theme} onChange={setTheme} />
        </nav>
      </header>

      <div className="landing-hero">
        <div className="landing-copy">
          <h1 id="landing-title">
            I build stuff
            <em>I find interesting.</em>
          </h1>
          <p className="landing-summary">
            {black
              ? 'My code books pickleball courts, connects AI agents, and occasionally runs a roguelike.'
              : 'Yes, I use AI to build. I can also explain how everything works, ask me anything.'}
          </p>
          <div className="landing-actions">
            <a className="primary-link" href="#work">
              Explore selected work <span aria-hidden="true">↘</span>
            </a>
            <a className="text-link" href="#playground">
              Ask my portfolio
            </a>
          </div>
        </div>

        <div className="activity-focus">
          <ActivityDeck landscape={black} />
        </div>
      </div>

      <div className="landing-footer">
        <p className="landing-status">
          <span /> Full-stack engineer at AIVID Techvision
        </p>

        <a className="scroll-cue" href="#work" aria-label="Continue to experience and projects">
          <span>Scroll to explore</span>
          <b aria-hidden="true">↓</b>
        </a>
      </div>
    </section>
  )
}
