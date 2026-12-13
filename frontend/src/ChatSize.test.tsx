// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { streamChat } from './api'
import App from './App'

vi.mock('./components/LandingSection', () => ({ LandingSection: () => null }))
vi.mock('./components/WorkSection', () => ({ WorkSection: () => null }))
vi.mock('./components/SectionNavigator', () => ({ SectionNavigator: () => null }))
vi.mock('./api', () => ({
  getConfig: async () => ({
    defaults: { embedder: 'e', llm: 'm' },
    embedders: [{ id: 'e', label: 'Retriever', optimization: { minimumScore: 0.5 } }],
    llms: [{ id: 'm', label: 'Chat' }],
    retrieval: { topK: 3, selectableTopK: [3] },
  }),
  streamChat: vi.fn(),
}))

let container: HTMLDivElement
let root: Root
const resize = () => container.querySelector<HTMLButtonElement>('.chat-resize')!
const input = () => container.querySelector<HTMLTextAreaElement>('textarea')!
const click = (selector: string) => act(() => container.querySelector<HTMLButtonElement>(selector)!.click())

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.stubGlobal('localStorage', window.sessionStorage)
  vi.clearAllMocks()
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  await act(async () => root.render(<App />))
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

it('renders the chat emblem and prompt arrows without emoji glyphs', () => {
  expect(container.textContent).not.toMatch(/[✳↗]/)
  expect(container.querySelector('#page-title-chat svg[aria-hidden="true"]')).toBeTruthy()
  expect(container.querySelectorAll('.prompt-grid .ui-icon')).toHaveLength(4)
})

it('opens on focus, minimizes on Escape and shows settings only while open', () => {
  expect(resize().ariaExpanded).toBe('false')
  expect(container.querySelector('.model-panel')).toBeNull()
  act(() => input().focus())
  expect(resize().ariaExpanded).toBe('true')
  expect(container.querySelector('.model-panel')).toBeTruthy()
  act(() => {
    input().dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }))
  })
  expect(resize().ariaExpanded).toBe('false')
})

it('keeps an editable draft across repeated expand and minimize clicks', () => {
  click('.prompt-grid button')
  const prompt = input().value
  expect(prompt).toContain('AIVID')
  expect(resize().ariaExpanded).toBe('true')
  click('.chat-resize')
  expect(resize().ariaExpanded).toBe('false')
  click('.chat-resize')
  expect(document.activeElement).toBe(input())
  expect(input().value).toBe(prompt)
  expect(streamChat).not.toHaveBeenCalled()
})

it('flushes the last streamed text before completion and keeps replies when minimized', async () => {
  vi.mocked(streamChat).mockImplementationOnce(async (_, emit) => {
    emit({ type: 'token', token: 'Hello ' })
    emit({ type: 'token', token: 'world' })
    emit({
      type: 'done',
      requestId: 'test',
      requestedModel: 'm',
      servedModel: 'm',
      fallbackUsed: false,
      attempts: [],
      latencies: {},
    })
  })
  click('.prompt-grid button')
  await act(async () => container.querySelector<HTMLButtonElement>('.composer button')!.click())
  expect(container.querySelector('.answer-copy')?.textContent).toBe('Hello world')
  click('.chat-resize')
  expect(container.querySelector('.answer-copy')?.textContent).toBe('Hello world')
  click('.clear-chat')
  expect(container.querySelector('.answer-copy')).toBeNull()
  expect(resize().ariaExpanded).toBe('false')
})

it('opens the cited passage from the right answer and lets a visitor edit a follow-up', async () => {
  vi.mocked(streamChat).mockImplementation(async ({ question }, emit) => {
    const chunks = ['First', 'Second'].map((title) => ({
      title: 'Work',
      content: `Topic: ${title}\n\n${question} ${title}`,
      score: 0.9,
      source: 'work.md',
    }))
    emit({ type: 'sources', chunks, latencies: {} })
    emit({ type: 'token', token: 'A **fact [S2]**. `[S1]` [S8] [site](https://example.com)' })
    emit({
      type: 'done', requestId: 'test', requestedModel: 'm', servedModel: 'm',
      fallbackUsed: false, attempts: [], latencies: { totalMs: 42 },
    })
  })
  click('.prompt-grid button')
  const original = input().value
  const send = () => act(async () => container.querySelector<HTMLButtonElement>('.composer button')!.click())
  await send()
  expect(container.querySelector('.source-rail')).toBeNull()
  expect(container.querySelectorAll('.citation')).toHaveLength(1)
  expect(container.querySelector('.answer-copy code')?.textContent).toBe('[S1]')
  expect(container.querySelector('.answer-copy a')?.getAttribute('href')).toBe('https://example.com')
  expect(container.querySelector('details.answer-details')?.hasAttribute('open')).toBe(false)
  click('.follow-up button')
  expect(input().value).toContain('internship')
  expect(streamChat).toHaveBeenCalledTimes(1)
  await send()
  expect(vi.mocked(streamChat).mock.calls[1][0].history[1].content).toContain('[S2]')
  const citation = container.querySelector<HTMLButtonElement>('.citation')!
  expect(citation.title).toBe('Second')
  citation.focus()
  click('.citation')
  expect(container.querySelector('.source-card.is-selected p')?.textContent).toBe(original + ' Second')
  expect(document.activeElement).toBe(container.querySelector('.is-selected .source-title'))
  click('.source-title')
  expect(container.querySelector('.is-selected p')?.textContent).toBe(original + ' First')
  click('.evidence-close')
  expect(document.activeElement).toBe(citation)
  expect(container.querySelector('.source-rail')).toBeNull()
})
