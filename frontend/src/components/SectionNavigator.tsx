import { useEffect, useState } from 'react'

const sections = [
  { id: 'home', label: 'Introduction' },
  { id: 'work', label: 'Experience and projects' },
  { id: 'playground', label: 'Ask AI' },
] as const

export function SectionNavigator() {
  const [activeSection, setActiveSection] = useState('home')

  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.portfolio-site')
    if (!root) return

    const visibility = new Map<string, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibility.set(entry.target.id, entry.intersectionRatio)
          entry.target.classList.toggle('is-offscreen', entry.intersectionRatio < 0.001)
        }
        const [visible] = [...visibility].sort((a, b) => b[1] - a[1])
        if (visible?.[1]) setActiveSection(visible[0])
      },
      { root, threshold: [0.001, 0.25, 0.5, 0.75, 1] },
    )

    sections.forEach(({ id }) => {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    })

    return () => observer.disconnect()
  }, [])

  return (
    <nav className="section-navigator" aria-label="Portfolio sections">
      {sections.map((section, index) => (
        <a
          className={activeSection === section.id ? 'is-active' : ''}
          href={`#${section.id}`}
          key={section.id}
          aria-label={`Go to ${section.label}`}
          aria-current={activeSection === section.id ? 'page' : undefined}
        >
          <span>{String(index + 1).padStart(2, '0')}</span>
          <b>{section.label}</b>
        </a>
      ))}
    </nav>
  )
}
