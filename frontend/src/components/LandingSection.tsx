import { ActivityDeck } from './ActivityDeck'
import { Icon } from './Icon'

type LandingSectionProps = {
  onNavigate: (path: string) => void
}

export function LandingSection({ onNavigate }: LandingSectionProps) {
  return (
    <section className="portfolio-section landing-section" id="home" aria-labelledby="landing-title">
      <div className="landing-orbit" aria-hidden="true">
        <span />
      </div>

      <header className="portfolio-nav">
        <a className="portfolio-wordmark" href="#home" aria-label="Yash Khambhatta, home">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => (
              <path key={i} d="M16 1V31" transform={`rotate(${i * 22.5} 16 16)`} />
            ))}
          </svg>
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
            href="/open-source"
            onClick={(event) => {
              event.preventDefault()
              onNavigate('/open-source')
            }}
          >
            Open source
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
            Let&apos;s talk<span aria-hidden="true"><Icon name="upRight" /></span>
          </a>
        </nav>
      </header>

      <div className="landing-hero">
        <div className="landing-copy">
          <h1 id="landing-title">
            I build stuff
            <em>I find interesting.</em>
          </h1>
          <p className="landing-summary">
            My code books pickleball courts, connects AI agents, and occasionally runs a roguelike.
          </p>
          <div className="landing-actions">
            <a className="primary-link" href="#work">
              Explore selected work <span aria-hidden="true"><Icon name="downRight" /></span>
            </a>
            <a className="text-link" href="#playground">
              Ask my portfolio
            </a>
          </div>
        </div>

        <div className="activity-focus">
          <ActivityDeck />
        </div>
      </div>

      <div className="landing-footer">
        <p className="landing-status">
          <span /> Full-stack engineer at AIVID Techvision
        </p>

        <a className="scroll-cue" href="#work" aria-label="Continue to experience and projects">
          <span>Scroll to explore</span>
          <b aria-hidden="true"><Icon name="down" /></b>
        </a>
      </div>
    </section>
  )
}
