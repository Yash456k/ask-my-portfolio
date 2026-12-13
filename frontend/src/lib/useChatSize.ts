import { useCallback, useLayoutEffect, useRef, useState } from 'react'

export function useChatSize() {
  const [expanded, setExpanded] = useState(false)
  const cardRef = useRef<HTMLElement>(null)
  const previous = useRef<DOMRect | null>(null)

  const resize = useCallback(
    (next: boolean) => {
      const card = cardRef.current
      if (!card || expanded === next) return
      // Capture the current visual size, even if a previous transition is mid-flight.
      previous.current = card.getBoundingClientRect()
      setExpanded(next)
    },
    [expanded],
  )

  useLayoutEffect(() => {
    const card = cardRef.current
    const from = previous.current
    previous.current = null
    if (!from || !card) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const to = card.getBoundingClientRect()
    // Both layouts are centered. Lay out once, then animate on the compositor.
    let motion: Animation | undefined
    if (!reduced && card.animate && to.width && to.height) {
      motion = card.animate(
        [{ transform: `scale(${from.width / to.width}, ${from.height / to.height})` }, { transform: 'none' }],
        { duration: expanded ? 340 : 260, easing: 'cubic-bezier(.22, 1, .36, 1)' },
      )
    }

    if (expanded && (to.top < 0 || to.bottom > window.innerHeight)) {
      card.closest('#playground')?.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' })
    }
    return () => motion?.cancel()
  }, [expanded])

  return { expanded, resize, cardRef }
}
