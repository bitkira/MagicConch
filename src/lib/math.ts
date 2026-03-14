export interface MapPoint {
  x: number
  y: number
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function lerp(start: number, end: number, amount: number) {
  return start + (end - start) * amount
}

export function wrap(value: number, min: number, max: number) {
  const range = max - min
  if (range === 0) {
    return min
  }

  return ((((value - min) % range) + range) % range) + min
}

export function cycleInList<T>(items: readonly T[], current: T) {
  const currentIndex = items.indexOf(current)
  if (currentIndex < 0) {
    return items[0]
  }

  return items[(currentIndex + 1) % items.length]
}

export function roundTo(value: number, step = 1) {
  return Math.round(value / step) * step
}
