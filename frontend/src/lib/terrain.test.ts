import { describe, expect, it } from 'vitest'
import { terrain } from './terrain'

describe('activity landscape', () => {
  it('pins the largest day and maps the entire period to the slider', () => {
    const { peakIndex, pins } = terrain([0, 5, 10, 0, 0])
    expect(peakIndex).toBe(2)
    expect(pins[0].x).toBe(55)
    expect(pins[4].x).toBe(945)
    expect(pins[peakIndex]).toEqual({ x: 500, y: 41 })
    expect(pins[1].y).toBeGreaterThan(pins[2].y)
  })
  it('draws finite contours for zero activity and a one-day range', () => {
    for (const series of [[0, 0], [1]]) {
      const { lines, peakIndex } = terrain(series)
      expect(peakIndex).toBe(0)
      expect(lines.join('')).not.toMatch(/NaN|Infinity/)
    }
  })
})
