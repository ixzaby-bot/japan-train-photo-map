import type { Scene } from './data/oigawa'

export type Point = { x: number; y: number }
export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value))

export function advanceJourney(progress: number, step: number, loop = false) {
  return loop ? (progress + step) % 1 : clamp(progress + step)
}

export function makeTrack(points: Point[]) {
  const distances = [0]
  for (let i = 1; i < points.length; i++) {
    distances.push(distances[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y))
  }
  const length = distances.at(-1)!

  function at(distance: number) {
    const target = clamp(distance, 0, length)
    let left = 1
    let right = points.length - 1
    while (left < right) {
      const middle = (left + right) >>> 1
      if (distances[middle] < target) left = middle + 1
      else right = middle
    }
    const start = points[left - 1]
    const end = points[left]
    const span = distances[left] - distances[left - 1]
    const fraction = span > 0 ? (target - distances[left - 1]) / span : 0
    return { x: start.x + (end.x - start.x) * fraction, y: start.y + (end.y - start.y) * fraction }
  }

  function nearest(point: Point) {
    let minError = Infinity
    let progress = 0
    for (let i = 1; i < points.length; i++) {
      const start = points[i - 1]
      const dx = points[i].x - start.x
      const dy = points[i].y - start.y
      const span = dx * dx + dy * dy
      const fraction = span > 0 ? clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / span) : 0
      const error = Math.hypot(point.x - start.x - dx * fraction, point.y - start.y - dy * fraction)
      if (error < minError) {
        minError = error
        progress = (distances[i - 1] + (distances[i] - distances[i - 1]) * fraction) / length
      }
    }
    return { progress, error: minError }
  }

  return { length, at, nearest }
}

export function sceneAt(scenes: (Scene & { progress: number })[], progress: number) {
  return scenes.findLast((scene) => scene.progress <= progress) ?? scenes[0]
}
