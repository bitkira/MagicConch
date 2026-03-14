import type { Vector3Tuple } from 'three'

export const orderedZones = [
  'left-primary',
  'left-secondary',
  'right-primary',
  'right-secondary',
  'upper-band',
  'lower-ring',
] as const

export type PanelZone = (typeof orderedZones)[number]

export type ZoneTransform = {
  position: Vector3Tuple
  rotation: [number, number, number]
  width: number
  height: number
}

export const zoneTransforms: Record<PanelZone, ZoneTransform> = {
  'left-primary': {
    position: [-1.74, 1.34, -0.74],
    rotation: [0, 0.18, 0],
    width: 2.04,
    height: 1.84,
  },
  'left-secondary': {
    position: [-1.46, 0.98, -0.18],
    rotation: [0, 0.22, 0],
    width: 1.98,
    height: 1.52,
  },
  'right-primary': {
    position: [1.74, 1.34, -0.74],
    rotation: [0, -0.18, 0],
    width: 2.04,
    height: 1.84,
  },
  'right-secondary': {
    position: [1.46, 0.98, -0.18],
    rotation: [0, -0.22, 0],
    width: 1.98,
    height: 1.52,
  },
  'upper-band': {
    position: [0, 1.92, -1.08],
    rotation: [-0.04, 0, 0],
    width: 2.92,
    height: 0.74,
  },
  'lower-ring': {
    position: [0, 0.8, 0.26],
    rotation: [-0.22, 0, 0],
    width: 3,
    height: 0.88,
  },
}

export function getNextZone(zone: PanelZone): PanelZone {
  const index = orderedZones.indexOf(zone)
  return orderedZones[(index + 1) % orderedZones.length]
}
