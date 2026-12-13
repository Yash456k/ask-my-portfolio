import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, TouchEvent } from 'react'
import { springStep, wrapIndex } from '../lib/revolver'
import type { ProjectItem } from './projectTypes'
import { Icon } from './Icon'

type ProjectRevolverProps = {
  projects: readonly ProjectItem[]
  activeIndex: number
  onChange: (index: number) => void
  onOpen: () => void
  onPositionChange: (position: number) => void
  /** True while a project is open: the wheel does not turn by itself then. */
  paused?: boolean
}

// The wheel turns by itself while its section is on screen: 5 s after the last mouse movement
// there, and 10 s after the visitor last moved the wheel.
const AUTO_IDLE_MS = 5_000
const AUTO_AFTER_USER_MS = 10_000

export function ProjectRevolver({ projects, activeIndex, onChange, onOpen, onPositionChange, paused = false }: ProjectRevolverProps) {
  const [position, setPosition] = useState(activeIndex)
  const physical = useRef({ position: activeIndex, velocity: 0, target: activeIndex })
  const frame = useRef<number | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const gesture = useRef<{
    pointerId: number | null
    finger: boolean
    startX: number
    startY: number
    origin: number
    target: number
    spacing: number
    dragged: boolean
  } | null>(null)
  const suppressClick = useRef(false)
  // The scroll hint beside the wheel retires the first time the wheel is moved.
  const [moved, setMoved] = useState(false)
  const selectedProject = projects[activeIndex] ?? projects[0]

  const animate = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      physical.current.position = physical.current.target
      physical.current.velocity = 0
      setPosition(physical.current.target)
      onPositionChange(physical.current.target)
      frame.current = null
      return
    }
    let previous = performance.now()
    const tick = (now: number) => {
      const state = physical.current
      const next = springStep(state.position, state.velocity, state.target, Math.min((now - previous) / 1000, .064))
      previous = now
      state.position = next.position
      state.velocity = next.velocity
      onPositionChange(state.position)
      if (Math.abs(state.position - state.target) < .0005 && Math.abs(state.velocity) < .005) {
        state.position = state.target
        state.velocity = 0
        setPosition(state.target)
        onPositionChange(state.target)
        frame.current = null
      } else {
        setPosition(state.position)
        frame.current = requestAnimationFrame(tick)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }, [onPositionChange])

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])

  const turnTo = useCallback((target: number) => {
    setMoved(true)
    physical.current.target = target
    onChange(wrapIndex(target, projects.length))
    animate()
  }, [animate, onChange, projects.length])

  const nextAuto = useRef(Number.POSITIVE_INFINITY)
  const autoPaused = useRef(paused)
  useEffect(() => { autoPaused.current = paused }, [paused])

  // Every move the visitor makes goes through here.
  const select = useCallback((target: number) => {
    nextAuto.current = performance.now() + AUTO_AFTER_USER_MS
    turnTo(target)
  }, [turnTo])

  useEffect(() => {
    const element = root.current
    if (!element || !('IntersectionObserver' in window)) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const section = element.closest<HTMLElement>('.portfolio-section') ?? element
    let visible = false
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) nextAuto.current = performance.now() + AUTO_IDLE_MS
    }, { threshold: .6 })
    observer.observe(element)
    const mouseMoved = () => { nextAuto.current = Math.max(nextAuto.current, performance.now() + AUTO_IDLE_MS) }
    section.addEventListener('pointermove', mouseMoved)
    const timer = window.setInterval(() => {
      const wide = window.matchMedia('(min-width: 851px)').matches
      if (!visible || !wide || autoPaused.current || gesture.current || document.hidden || performance.now() < nextAuto.current) return
      nextAuto.current = performance.now() + AUTO_IDLE_MS
      turnTo(physical.current.target + 1)
    }, 250)
    return () => {
      observer.disconnect()
      section.removeEventListener('pointermove', mouseMoved)
      window.clearInterval(timer)
    }
  }, [turnTo])

  const rotate = useCallback((direction: number) => {
    // Bound queued travel without throwing away input during an animation.
    const state = physical.current
    const target = state.target + direction
    select(Math.max(Math.round(state.position) - 3, Math.min(Math.round(state.position) + 3, target)))
  }, [select])

  useEffect(() => {
    const element = root.current
    if (!element) return
    let accumulated = 0
    let lastInput = 0
    let lastStep = 0
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      event.preventDefault()
      const now = performance.now()
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 300 : 1)
      if (now - lastInput > 160 || Math.sign(accumulated) !== Math.sign(delta)) accumulated = 0
      lastInput = now
      accumulated += delta
      if (Math.abs(accumulated) >= 45 && now - lastStep > 130) {
        rotate(Math.sign(accumulated))
        accumulated = 0
        lastStep = now
      }
    }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => element.removeEventListener('wheel', wheel)
  }, [rotate])

  const keyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    rotate(event.key === 'ArrowDown' ? 1 : -1)
  }
  const startDrag = (element: HTMLElement, point: { clientX: number; clientY: number }, pointerId: number | null, finger: boolean) => {
    suppressClick.current = false
    const spacing = Number.parseFloat(getComputedStyle(element).getPropertyValue('--reel-spacing')) || 104
    gesture.current = {
      pointerId, finger, startX: point.clientX, startY: point.clientY,
      origin: physical.current.position, target: physical.current.target, spacing, dragged: false,
    }
  }

  const moveDrag = (point: { clientX: number; clientY: number }, pointerId: number | null) => {
    const drag = gesture.current
    if (!drag || drag.pointerId !== pointerId) return
    const delta = point.clientY - drag.startY
    if (!drag.dragged) {
      const sideways = point.clientX - drag.startX
      if (Math.abs(sideways) > Math.abs(delta) && Math.abs(sideways) > 8) { gesture.current = null; return }
      if (Math.abs(delta) < 8) return
      drag.dragged = true
      suppressClick.current = true
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      frame.current = null
    }
    // A long flick must not wrap through every project and land on the same one.
    const travel = -delta / drag.spacing
    physical.current.position = drag.origin + (drag.finger ? Math.max(-1, Math.min(1, travel)) : travel)
    physical.current.velocity = 0
    setPosition(physical.current.position)
    onPositionChange(physical.current.position)
  }

  const endDrag = (pointerId: number | null, y?: number) => {
    const drag = gesture.current
    if (!drag || drag.pointerId !== pointerId) return
    gesture.current = null
    if (!drag.dragged) return
    const delta = y === undefined ? 0 : y - drag.startY
    const steps = drag.finger ? 1 : Math.max(1, Math.round(Math.abs(delta) / drag.spacing))
    select(Math.abs(delta) < 20 ? drag.target : drag.target - Math.sign(delta) * steps)
  }

  // Touch events stay with the original contact even if the browser cancels its
  // pointer stream. Take over from pointerdown before the first movement.
  const touchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      endDrag(null)
      return
    }
    startDrag(event.currentTarget, event.touches[0], null, true)
  }
  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary || gesture.current) return
    startDrag(event.currentTarget, event, event.pointerId, event.pointerType === 'touch')
  }
  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = gesture.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const wasDragging = drag.dragged
    moveDrag(event, event.pointerId)
    if (!wasDragging && drag.dragged) event.currentTarget.setPointerCapture(event.pointerId)
  }
  const pointerEnd = (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    if (gesture.current?.pointerId !== event.pointerId) return
    endDrag(event.pointerId, cancelled ? undefined : event.clientY)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }
  const lostPointerCapture = (event: PointerEvent<HTMLDivElement>) => {
    // Touch starts with implicit capture on a child. Its capture-loss event bubbles
    // when the aperture takes over; only losing the aperture's own capture cancels.
    if (event.target === event.currentTarget) pointerEnd(event, true)
  }
  const openProject = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    physical.current.position = physical.current.target
    physical.current.velocity = 0
    setPosition(physical.current.target)
    onPositionChange(physical.current.target)
    onOpen()
  }
  const center = Math.round(position)

  return (
    <div className="smooth-reel-stage">
      <div ref={root} className="smooth-reel" role="group" aria-label="Project selector" aria-describedby="project-gesture" tabIndex={0} onKeyDown={keyboard}>
        <svg className={`reel-scroll-cue ${moved ? 'is-used' : ''}`} viewBox="0 0 28 64" aria-hidden="true">
          <path className="is-inner" d="M9 22 L14 17 L19 22 M9 42 L14 47 L19 42" />
          <path className="is-outer" d="M9 13 L14 8 L19 13 M9 51 L14 56 L19 51" />
        </svg>
        <div
          className="reel-aperture"
          onTouchStart={touchStart}
          onTouchMove={(event) => { if (event.touches.length === 1) moveDrag(event.touches[0], null) }}
          onTouchEnd={(event) => endDrag(null, event.changedTouches[0]?.clientY)}
          onTouchCancel={() => endDrag(null)}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={(event) => pointerEnd(event)}
          onPointerCancel={(event) => pointerEnd(event, true)}
          onLostPointerCapture={lostPointerCapture}
        >
          <div className="reel-seat" aria-hidden="true" />
          {[-2, -1, 0, 1, 2].map((slot) => {
            const absolute = center + slot
            const index = wrapIndex(absolute, projects.length)
            const project = projects[index]
            const offset = absolute - position
            const distance = Math.abs(offset)
            const opacity = distance <= 1 ? 1 - distance * .4 : Math.max(0, .6 * (2 - distance))
            return (
              <button type="button" className="reel-item" key={absolute}
                style={{ '--offset': offset, opacity, transform: `translateY(calc(-50% + ${offset} * var(--reel-spacing))) perspective(900px) rotateX(${-Math.sign(offset) * Math.min(distance, 2) * 18}deg) scale(${1 - Math.min(distance, 2) * .055})` } as CSSProperties}
                aria-hidden={Math.abs(slot) > 1} tabIndex={Math.abs(slot) > 1 ? -1 : 0}
                aria-pressed={index === activeIndex && Math.abs(slot) <= 1}
                aria-label={`${index === activeIndex ? 'Selected project' : 'Select project'}: ${project.title}`}
                onClick={(event) => { if (event.detail === 0 || !suppressClick.current) select(absolute) }}>
                <span className="reel-number">{project.number}</span>
                <span className="reel-item-copy"><strong>{project.title}</strong><small>{project.oneLiner}</small></span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="reel-demo" aria-hidden="true" />
      <p className="reel-summary">{selectedProject.oneLiner}</p>
      <div className="reel-footer">
        <div className="deck-buttons">
          <button type="button" aria-label="Previous project" onClick={() => rotate(-1)}><Icon name="up" /></button>
          <button type="button" aria-label="Next project" onClick={() => rotate(1)}><Icon name="down" /></button>
        </div>
        <span className="reel-hint" id="project-gesture"><span className="gesture-cue is-vertical" aria-hidden="true" /><span className="desktop-reel-hint">Scroll or drag to explore</span><span className="mobile-reel-hint">Swipe up or down to explore</span></span>
        <button type="button" className="reel-open" onClick={openProject} aria-label={`View ${selectedProject.title}`}>View project <span aria-hidden="true"><Icon name="upRight" /></span></button>
      </div>
      <span className="visually-hidden" aria-live="polite">Selected: {selectedProject.title}</span>
    </div>
  )
}
