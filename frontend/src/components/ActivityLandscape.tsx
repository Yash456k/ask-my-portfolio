import { memo, useId, useMemo, useState } from 'react'
import { terrain } from '../lib/terrain'

type Day = { date: string; count: number }
const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const monthLabel = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' })
const dateLabel = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })

const Ridges = memo(function Ridges({ lines }: { lines: string[] }) {
  const id = useId()
  return (
    <svg className="ridges" viewBox="0 0 1000 310" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0%" x2="0%" y1="0%" y2="100%">
          <stop stopColor="var(--ridge-tip)" />
          <stop offset=".26" stopColor="var(--ridge-high)" />
          <stop offset=".72" stopColor="var(--ridge-mid)" />
          <stop offset="1" stopColor="var(--ridge-low)" />
        </linearGradient>
      </defs>
      {Array.from({ length: 170 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 371.71) % 1000}
          cy={(i * i * 7.77) % 214}
          r={i % 7 === 0 ? 1 : 0.65}
          fill="var(--ridge-star)"
          opacity={0.2 + (i % 6) / 10}
        />
      ))}
      {lines.map((d, i) => (
        <g key={i}>
          <path
            d={d}
            fill="var(--ridge-fill)"
            stroke={`url(#${id})`}
            strokeWidth={i ? 1.15 : 1.8}
            strokeOpacity={1 - i * 0.015}
          />
          {i % 7 === 0 && (
            <path
              className="ridge-glint"
              style={{ animationDelay: -i * 0.71 + 's' }}
              d={d}
              fill="none"
              stroke="var(--ridge-tip)"
              strokeDasharray="35 2400"
            />
          )}
        </g>
      ))}
    </svg>
  )
})

export function ActivityLandscape({ days, tokens }: { days: Day[]; tokens: boolean }) {
  const { lines, peakIndex, pins } = useMemo(() => terrain(days.map((day) => day.count)), [days])
  const [picked, setPicked] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const index = Math.min(days.length - 1, hover ?? picked ?? peakIndex)
  const day = days[index]
  const pin = pins[index]
  const detail = dateLabel.format(Date.parse(day.date)) + ' / ' + short.format(day.count)
  const months = useMemo(
    () =>
      days.flatMap((d, i) =>
        d.date.endsWith('-01') && i > 0
          ? [{ label: monthLabel.format(Date.parse(d.date)), x: pins[i].x / 10 }]
          : [],
      ),
    [days, pins],
  )
  return (
    <div className="terrain" data-source={tokens ? 'codex' : 'github'}>
      <Ridges lines={lines} />
      <div
        className="ridge-marker"
        aria-hidden="true"
        style={{ left: pin.x / 10 + '%', top: pin.y / 3.1 + '%' }}
      />
      <span
        className="ridge-label"
        aria-hidden="true"
        style={{
          left: `clamp(74px, ${pin.x / 10}%, 100% - 74px)`,
          top: pin.y / 3.1 + '%',
        }}
      >
        {detail}
      </span>
      <input
        className="ridge-slider"
        type="range"
        aria-description="Drag or use the arrow keys to explore daily activity. Escape returns to the peak."
        min="0"
        max={days.length - 1}
        value={index}
        aria-label={tokens ? 'Daily agent tokens' : 'Daily GitHub contributions'}
        aria-valuetext={`${day.date}, ${day.count.toLocaleString('en')} ${tokens ? 'tokens' : 'contributions'}`}
        onPointerDown={() => {
          if (hover !== null) setPicked(hover)
        }}
        onChange={(event) => {
          setPicked(event.currentTarget.valueAsNumber)
          setHover(null)
        }}
        onPointerMove={(event) => {
          if (event.pointerType !== 'mouse' || event.buttons) return
          const box = event.currentTarget.getBoundingClientRect()
          setHover(
            Math.round((days.length - 1) * Math.max(0, Math.min(1, (event.clientX - box.left) / box.width))),
          )
        }}
        onPointerLeave={() => setHover(null)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setPicked(null)
            setHover(null)
          }
        }}
      />
      <div className="ridge-months" aria-hidden="true">
        {months.map(({ label, x }) => (
          <span key={x} style={{ left: x + '%' }}>
            {label}
          </span>
        ))}
      </div>
      {picked !== null && (
        <button className="ridge-reset" onClick={() => setPicked(null)}>
          Show peak ↺
        </button>
      )}
    </div>
  )
}
