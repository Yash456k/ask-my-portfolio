// Adapt the profile artwork to a live series. The skyline is a smoothed
// envelope of daily values. The lower contours only give the ridges depth.
export function terrain(values: number[]) {
  const peak = Math.max(0, ...values)
  const peakIndex = Math.max(0, values.indexOf(peak))
  const at = (i: number) => 55 + (890 * i) / Math.max(1, values.length - 1)
  const points = values
    .map((value, i) => ({
      x: at(i),
      height: (value / (peak || 1)) ** 0.66,
    }))
    .filter((p) => p.height > 0)

  function envelope(x: number) {
    let high = 0
    for (const point of points) {
      const dx = x - point.x
      if (Math.abs(dx) > 68) continue
      const t = dx / (4 + 10 * point.height)
      high = Math.max(high, point.height * Math.exp((-t * t) / 2))
    }
    return high
  }

  const xs = Array.from({ length: 251 }, (_, i) => i * 4)
  if (!xs.includes(at(peakIndex))) xs.push(at(peakIndex))
  const grid = xs.sort((a, b) => a - b).map((x) => ({ x, h: envelope(x) }))
  const lines = Array.from({ length: 36 }, (_, j) => {
    const f = j / 35
    const points = grid.map(({ x, h }) => {
      const z = x + (x - 500) * 0.2 * f + 38 * f * Math.sin(x / 170 + f)
      const waves =
        Math.sin(x * 0.024 + f * 7) * 12 +
        Math.cos(x * 0.006 + f * 4) * 15 +
        Math.sin(x * 0.054 - f * 9) * 6 +
        Math.sin(x * 0.092 + f * 8) * 3
      const y =
        221 +
        f * 76 -
        180 * h * (1 - f) ** 2.55 +
        waves * f * (1 - f) * 3.2 * Math.sin((Math.PI * x) / 1000) ** 0.25
      return { x: z, y }
    })
    // Quadratics through midpoints avoid jagged joins on wide screens.
    const pair = (x: number, y: number) => x.toFixed(1) + ' ' + y.toFixed(1)
    let path = 'M-120 221L' + pair(points[0].x, points[0].y) + 'Q'
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i]
      path += pair(a.x, a.y) + ' ' + pair((a.x + b.x) / 2, (a.y + b.y) / 2) + ' '
    }
    return path + 'L1120 221V330H-120Z'
  })
  return { peakIndex, lines, pins: values.map((_, i) => ({ x: at(i), y: 221 - 180 * envelope(at(i)) })) }
}
