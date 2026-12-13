import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ActivityLandscape } from './ActivityLandscape'
import { ProjectDemo } from './ProjectDemo'
import { ChatWelcome } from './ChatWelcome'
import { LandingSection } from './LandingSection'
import { WorkSection } from './WorkSection'
import { AboutSection } from './AboutSection'
import { AllProjectsSection } from './AllProjectsSection'

describe('portfolio visuals', () => {
  it('does not render a theme switcher or read a stored palette', () => {
    const markup = renderToStaticMarkup(<LandingSection onNavigate={() => {}} />)
    expect(markup).not.toContain('palette-picker')
    expect(markup).not.toContain('Choose color theme')
    expect(markup).toContain('Yash')
  })

  it('draws action arrows with SVG to avoid emoji substitution on phones', () => {
    for (const Section of [LandingSection, WorkSection, AboutSection, AllProjectsSection]) {
      const markup = renderToStaticMarkup(<Section onNavigate={() => {}} />)
      expect(markup).not.toMatch(/[↗↘↙]/)
      expect(markup).toContain('<svg class="ui-icon"')
    }
  })

  it('uses separate palettes for the two activity sources', () => {
    const days = [{ date: '2026-12-12', count: 25 }]
    for (const tokens of [true, false]) {
      const markup = renderToStaticMarkup(<ActivityLandscape days={days} tokens={tokens} />)
      expect(markup).toContain(tokens ? 'data-source="codex"' : 'data-source="github"')
      expect(markup).toContain('var(--ridge-high)')
      expect(markup).toContain(tokens ? '25 tokens' : '25 contributions')
    }
  })

  it.each([
    ['nsk', '1 booking'],
    ['portfolio-rag', 'based in Ahmedabad.'],
    ['hivenote', 'Codex'],
  ])('keeps the %s illustration readable without animation', (projectId, text) => {
    const markup = renderToStaticMarkup(<ProjectDemo projectId={projectId} />)
    expect(markup).toContain('role="img"')
    expect(markup).toContain(text)
  })

  it('offers questions before any conversation takes place', () => {
    const markup = renderToStaticMarkup(<ChatWelcome onChoose={() => {}} />)
    expect(markup.match(/<button/g)).toHaveLength(4)
    expect(markup).toContain('HiveNote')
  })
})
