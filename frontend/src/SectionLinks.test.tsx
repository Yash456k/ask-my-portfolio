// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import App from './App'

vi.mock('./components/LandingSection', () => ({ LandingSection: () => null }))
vi.mock('./components/WorkSection', () => ({ WorkSection: () => null }))
vi.mock('./components/SectionNavigator', () => ({ SectionNavigator: () => null }))
vi.mock('./api', () => ({ getConfig: () => new Promise(() => {}) }))

it('positions a deep link before paint and never repositions it after the visitor scrolls', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  const scrollIntoView = vi.fn()
  const original = HTMLElement.prototype.scrollIntoView
  HTMLElement.prototype.scrollIntoView = scrollIntoView
  const path = location.href
  try {
    history.replaceState(null, '', '/#playground')
    act(() => root.render(<App />))
    expect(scrollIntoView.mock.contexts[0]).toBe(container.querySelector('#playground'))
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' })
    const page = container.querySelector<HTMLElement>('.portfolio-site')!
    page.scrollTop = 123
    act(() => vi.advanceTimersByTime(500))
    expect(page.scrollTop).toBe(123)
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
  } finally {
    act(() => root.unmount())
    container.remove()
    history.replaceState(null, '', path)
    HTMLElement.prototype.scrollIntoView = original
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})
