// @vitest-environment jsdom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProjectRevolver } from './ProjectRevolver'
import type { ProjectItem } from './projectTypes'

const projects: ProjectItem[] = ['First', 'Second', 'Third'].map((title, index) => ({
  id: title, number: String(index + 1), date: 'Jan 2026', startedOn: '2026-01-15', title,
  eyebrow: '', oneLiner: '', description: '', hooks: [], points: [], tags: [],
  href: '/', repository: '', linkLabel: '', external: false,
}))

let container: HTMLDivElement
let root: Root
let aperture: HTMLElement
const onOpen = vi.fn()

function Harness() {
  const [active, setActive] = useState(1)
  return <ProjectRevolver projects={projects} activeIndex={active} onChange={setActive} onOpen={onOpen} onPositionChange={() => {}} />
}

function pointer(target: Element, type: string, x: number, y: number, pointerId = 1) {
  act(() => {
    target.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerId, pointerType: 'touch', isPrimary: true,
      button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y,
    }))
  })
}

function selectedTitle() {
  return container.querySelector('.reel-item[aria-pressed="true"] strong')!
}

function swipe(delta: number) {
  const title = selectedTitle()
  pointer(title, 'pointerdown', 100, 200)
  pointer(title, 'pointermove', 100, 200 + Math.sign(delta) * 10)
  // Touch implicitly captures the title. Moving capture to the aperture emits
  // lostpointercapture on that child, which bubbles through the aperture.
  pointer(title, 'lostpointercapture', 100, 200 + Math.sign(delta) * 10)
  pointer(aperture, 'pointermove', 100, 200 + delta)
  pointer(aperture, 'pointerup', 100, 200 + delta)
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })))
  onOpen.mockClear()
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  act(() => root.render(<Harness />))
  aperture = container.querySelector('.reel-aperture')!
  aperture.style.setProperty('--reel-spacing', '100px')
  const captured = new Set<number>()
  aperture.setPointerCapture = (id) => { captured.add(id) }
  aperture.releasePointerCapture = (id) => { captured.delete(id) }
  aperture.hasPointerCapture = (id) => captured.has(id)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

describe('project touch dragging', () => {
  function touch(target: Element, type: string, y: number, fingers = 1) {
    const point = { identifier: 5, clientX: 120, clientY: y }
    const event = new Event(type, { bubbles: true })
    Object.assign(event, {
      touches: type === 'touchend' ? [] : Array(fingers).fill(point),
      changedTouches: [point],
    })
    act(() => { target.dispatchEvent(event) })
  }

  it.each([-300, -36, 36, 300])('moves exactly one project per %ipx finger swipe even if pointer events stop', (delta) => {
    const title = selectedTitle()
    pointer(title, 'pointerdown', 120, 400)
    touch(title, 'touchstart', 400)
    pointer(title, 'pointercancel', 120, 400)
    touch(title, 'touchmove', 400 + delta)
    touch(title, 'touchend', 400 + delta)
    act(() => { title.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })) })
    expect(selectedTitle().textContent).toBe(delta < 0 ? 'Third' : 'First')
  })

  it('cancels a touch or pinch cleanly and accepts the next swipe', () => {
    for (const type of ['touchcancel', 'touchstart']) {
      touch(aperture, 'touchstart', 200)
      touch(aperture, 'touchmove', 110)
      touch(aperture, type, 110, 2)
      touch(aperture, 'touchend', 110)
      expect(selectedTitle().textContent).toBe('Second')
    }
    touch(aperture, 'touchstart', 200)
    touch(aperture, 'touchmove', 110)
    touch(aperture, 'touchend', 110)
    expect(selectedTitle().textContent).toBe('Third')
  })

  it.each([[-70, 'Third'], [70, 'First']] as const)('continues after child capture transfers during a %ipx drag', (distance, expected) => {
    swipe(distance)
    expect(selectedTitle().textContent).toBe(expected)
    expect(onOpen).not.toHaveBeenCalled()
  })

  it.each([-24, 24])('advances on a short deliberate %ipx swipe', (distance) => {
    pointer(selectedTitle(), 'pointerdown', 100, 200)
    pointer(aperture, 'pointermove', 100, 200 + distance)
    pointer(aperture, 'pointerup', 100, 200 + distance)
    expect(selectedTitle().textContent).toBe(distance < 0 ? 'Third' : 'First')
  })

  it('allows repeated swipes to wrap through every project', () => {
    for (const expected of ['Third', 'First', 'Second', 'Third']) {
      swipe(-32)
      expect(selectedTitle().textContent).toBe(expected)
    }
  })

  it('retains the original selection on an actual cancellation or aperture capture loss', () => {
    for (const event of ['pointercancel', 'lostpointercapture']) {
      pointer(selectedTitle(), 'pointerdown', 100, 200)
      pointer(aperture, 'pointermove', 100, 130)
      pointer(aperture, event, 100, 130)
      pointer(aperture, 'pointerup', 100, 100)
      expect(selectedTitle().textContent).toBe('Second')
    }
  })

  it('rejects tiny movement, sideways intent and a pull returned to its origin', () => {
    for (const [x, y] of [[100, 206], [135, 205]]) {
      pointer(selectedTitle(), 'pointerdown', 100, 200)
      pointer(aperture, 'pointermove', x, y)
      pointer(aperture, 'pointerup', x, y)
      expect(selectedTitle().textContent).toBe('Second')
    }
    pointer(selectedTitle(), 'pointerdown', 100, 200)
    pointer(aperture, 'pointermove', 100, 140)
    pointer(aperture, 'pointermove', 100, 200)
    pointer(aperture, 'pointerup', 100, 200)
    expect(selectedTitle().textContent).toBe('Second')
  })
})

describe('project navigation buttons', () => {
  it('moves in both directions and wraps without opening a project', () => {
    const click = (label: string) => {
      act(() => container.querySelector<HTMLButtonElement>(`[aria-label="${label} project"]`)!.click())
    }
    click('Next')
    expect(selectedTitle().textContent).toBe('Third')
    click('Next')
    expect(selectedTitle().textContent).toBe('First')
    click('Previous')
    expect(selectedTitle().textContent).toBe('Third')
    expect(onOpen).not.toHaveBeenCalled()
  })
})
