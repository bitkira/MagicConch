import { Line, Text } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Vector3Tuple } from 'three'
import { Ray, Sphere, Vector3 } from 'three'

import type { EarthVideoSourceType, GlobeFocusSignal, GlobeVector3 } from '../data/types'
import { useOpsStore } from '../data/store'
import { opsColorTokens } from '../lib/colors'

export interface GlobeEarthAnchor {
  id: string
  label: string
  region: string
  city?: string
  country?: string
  lat: number
  lon: number
  priority: number
  sourceType: EarthVideoSourceType
}

interface OpsGlobeProps {
  anchors: GlobeEarthAnchor[]
  selectedAnchorId?: string
  onSelectAnchor?: (anchorId: string) => void
}

const GLOBE_RADIUS = 0.76
const FOCUS_CONE_DOT_THRESHOLD = Math.cos((20 * Math.PI) / 180)
const FOCUS_CANDIDATE_LIMIT = 3
const PASSIVE_DWELL_MS = 900

function toCartesian(lat: number, lon: number, radius = GLOBE_RADIUS): Vector3Tuple {
  const phi = ((90 - lat) * Math.PI) / 180
  const theta = ((lon + 180) * Math.PI) / 180

  return [
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  ]
}

function buildLatitudeRing(lat: number, segments = 64): Vector3Tuple[] {
  return Array.from({ length: segments + 1 }, (_, index) => {
    const lon = -180 + (index / segments) * 360
    return toCartesian(lat, lon)
  })
}

function buildLongitudeRing(lon: number, segments = 64): Vector3Tuple[] {
  return Array.from({ length: segments + 1 }, (_, index) => {
    const lat = -90 + (index / segments) * 180
    return toCartesian(lat, lon)
  })
}

function roundFocusVector(vector: Vector3): GlobeVector3 {
  return [
    Number(vector.x.toFixed(2)),
    Number(vector.y.toFixed(2)),
    Number(vector.z.toFixed(2)),
  ]
}

function sameFocusSignal(left: GlobeFocusSignal, right: GlobeFocusSignal) {
  if (left.candidateAnchorId !== right.candidateAnchorId) {
    return false
  }

  if (left.candidateAnchorIds.length !== right.candidateAnchorIds.length) {
    return false
  }

  if (
    left.point?.[0] !== right.point?.[0] ||
    left.point?.[1] !== right.point?.[1] ||
    left.point?.[2] !== right.point?.[2]
  ) {
    return false
  }

  return left.candidateAnchorIds.every((anchorId, index) => anchorId === right.candidateAnchorIds[index])
}

function clearDwell(dwellState: { anchorId?: string; elapsedMs: number; activatedAnchorId?: string }) {
  dwellState.anchorId = undefined
  dwellState.elapsedMs = 0
  dwellState.activatedAnchorId = undefined
}

export function OpsGlobe({
  anchors,
  selectedAnchorId,
  onSelectAnchor,
}: OpsGlobeProps) {
  const globeGroupRef = useRef<Group>(null)
  const [hoveredAnchorId, setHoveredAnchorId] = useState<string>()
  const storeSelectedAnchorId = useOpsStore((state) => state.selectedEarthVideoAnchorId)
  const activeAnchorId = useOpsStore((state) => state.activeEarthVideoAnchorId)
  const contextualVideoPinned = useOpsStore((state) => state.contextualVideoPinned)
  const focusAnchorId = useOpsStore((state) => state.globeFocus.candidateAnchorId)
  const focusAnchorIds = useOpsStore((state) => state.globeFocus.candidateAnchorIds)
  const activateEarthVideoAnchor = useOpsStore((state) => state.activateEarthVideoAnchor)
  const setGlobeFocus = useOpsStore((state) => state.setGlobeFocus)
  const resolvedSelectedAnchorId = selectedAnchorId ?? storeSelectedAnchorId
  const lastFocusRef = useRef<GlobeFocusSignal>({ candidateAnchorIds: [] })
  const dwellRef = useRef({
    anchorId: undefined as string | undefined,
    elapsedMs: 0,
    activatedAnchorId: undefined as string | undefined,
  })
  const scratchRef = useRef({
    cameraPosition: new Vector3(),
    cameraDirection: new Vector3(),
    globeCenter: new Vector3(),
    globeScale: new Vector3(),
    focusWorldPoint: new Vector3(),
    focusLocalPoint: new Vector3(),
    sphere: new Sphere(),
    ray: new Ray(),
  })

  const latitudeRings = useMemo(
    () => [-60, -30, 0, 30, 60].map((lat) => buildLatitudeRing(lat)),
    [],
  )
  const longitudeRings = useMemo(
    () => [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) =>
      buildLongitudeRing(lon),
    ),
    [],
  )
  const anchorVectors = useMemo(
    () =>
      anchors.map((anchor) => {
        const base = new Vector3(...toCartesian(anchor.lat, anchor.lon, GLOBE_RADIUS * 1.002))
        const tip = new Vector3(...toCartesian(anchor.lat, anchor.lon, GLOBE_RADIUS * 1.12))

        return {
          anchor,
          base,
          tip,
          direction: tip.clone().normalize(),
        }
      }),
    [anchors],
  )

  useEffect(() => {
    return () => {
      setGlobeFocus({ candidateAnchorIds: [] })
    }
  }, [setGlobeFocus])

  useFrame((state, delta) => {
    if (globeGroupRef.current == null) {
      return
    }

    globeGroupRef.current.rotation.y += delta * 0.05
    globeGroupRef.current.updateWorldMatrix(true, false)

    const scratch = scratchRef.current
    const dwell = dwellRef.current

    state.camera.getWorldPosition(scratch.cameraPosition)
    state.camera.getWorldDirection(scratch.cameraDirection).normalize()
    globeGroupRef.current.getWorldPosition(scratch.globeCenter)
    globeGroupRef.current.getWorldScale(scratch.globeScale)
    scratch.sphere.center.copy(scratch.globeCenter)
    scratch.sphere.radius =
      GLOBE_RADIUS *
      Math.max(scratch.globeScale.x, scratch.globeScale.y, scratch.globeScale.z)
    scratch.ray.origin.copy(scratch.cameraPosition)
    scratch.ray.direction.copy(scratch.cameraDirection)

    const hitDetected = scratch.ray.intersectSphere(
      scratch.sphere,
      scratch.focusWorldPoint,
    )

    if (hitDetected == null) {
      clearDwell(dwell)

      if (!sameFocusSignal(lastFocusRef.current, { candidateAnchorIds: [] })) {
        const clearedFocus = { candidateAnchorIds: [] as string[] }
        lastFocusRef.current = clearedFocus
        setGlobeFocus(clearedFocus)
      }

      return
    }

    scratch.focusLocalPoint.copy(scratch.focusWorldPoint)
    globeGroupRef.current.worldToLocal(scratch.focusLocalPoint)
    scratch.focusLocalPoint.normalize()

    const candidates = anchorVectors
      .map(({ anchor, direction }) => ({
        anchor,
        dot: direction.dot(scratch.focusLocalPoint),
      }))
      .filter((candidate) => candidate.dot >= FOCUS_CONE_DOT_THRESHOLD)
      .sort((left, right) => {
        if (right.dot !== left.dot) {
          return right.dot - left.dot
        }

        return right.anchor.priority - left.anchor.priority
      })
      .slice(0, FOCUS_CANDIDATE_LIMIT)

    const nextFocus: GlobeFocusSignal = {
      point: roundFocusVector(scratch.focusLocalPoint),
      candidateAnchorId: candidates[0]?.anchor.id,
      candidateAnchorIds: candidates.map((candidate) => candidate.anchor.id),
    }

    if (!sameFocusSignal(lastFocusRef.current, nextFocus)) {
      lastFocusRef.current = nextFocus
      setGlobeFocus(nextFocus)
    }

    const candidateAnchorId = nextFocus.candidateAnchorId

    if (contextualVideoPinned || candidateAnchorId == null) {
      clearDwell(dwell)
      return
    }

    if (candidateAnchorId !== dwell.anchorId) {
      dwell.anchorId = candidateAnchorId
      dwell.elapsedMs = 0
      dwell.activatedAnchorId = undefined
      return
    }

    dwell.elapsedMs += delta * 1000

    if (
      dwell.elapsedMs >= PASSIVE_DWELL_MS &&
      dwell.activatedAnchorId !== candidateAnchorId &&
      activeAnchorId !== candidateAnchorId
    ) {
      dwell.activatedAnchorId = candidateAnchorId
      activateEarthVideoAnchor(candidateAnchorId, { syncSelected: false })
    }
  })

  return (
    <group ref={globeGroupRef} position={[0, 1.18, -0.02]}>
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS, 48, 48]} />
        <meshStandardMaterial
          color="#0f1f32"
          emissive="#0a1c30"
          emissiveIntensity={0.55}
          metalness={0.18}
          roughness={0.78}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS * 1.018, 48, 48]} />
        <meshBasicMaterial
          color="#7edcff"
          transparent
          opacity={0.08}
          depthWrite={false}
        />
      </mesh>

      <mesh rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[GLOBE_RADIUS * 1.02, 0.006, 12, 80]} />
        <meshBasicMaterial color="#3f6f9d" transparent opacity={0.24} />
      </mesh>

      {latitudeRings.map((points, index) => (
        <Line
          key={`lat-${index}`}
          points={points}
          color="#3d6f9d"
          transparent
          opacity={index === 2 ? 0.32 : 0.2}
          lineWidth={1}
        />
      ))}

      {longitudeRings.map((points, index) => (
        <Line
          key={`lon-${index}`}
          points={points}
          color="#285278"
          transparent
          opacity={0.16}
          lineWidth={1}
        />
      ))}

      <mesh position={[0, -0.98, 0]}>
        <cylinderGeometry args={[0.14, 0.2, 0.38, 16]} />
        <meshStandardMaterial color="#0a1321" roughness={0.88} metalness={0.22} />
      </mesh>

      <mesh position={[0, -1.18, 0]}>
        <cylinderGeometry args={[0.48, 0.56, 0.08, 24]} />
        <meshStandardMaterial color="#0b1625" roughness={0.82} metalness={0.18} />
      </mesh>

      {anchorVectors.map(({ anchor, base, tip }) => {
        const selected = anchor.id === resolvedSelectedAnchorId
        const active = anchor.id === activeAnchorId
        const focusedCandidate = anchor.id === focusAnchorId
        const inFocusCone = focusAnchorIds.includes(anchor.id)
        const hovered = anchor.id === hoveredAnchorId
        const labelVisible = active || selected || focusedCandidate || hovered
        const tone =
          anchor.sourceType === 'mock'
            ? opsColorTokens.info
            : anchor.sourceType === 'youtube'
              ? opsColorTokens.warning
              : opsColorTokens.positive

        return (
          <group key={anchor.id}>
            <Line
              points={[
                [base.x, base.y, base.z],
                [tip.x, tip.y, tip.z],
              ]}
              color={tone}
              transparent
              opacity={active ? 0.98 : focusedCandidate ? 0.84 : inFocusCone ? 0.66 : 0.58}
              lineWidth={active ? 2.1 : focusedCandidate ? 1.6 : inFocusCone ? 1.3 : 1.1}
            />

            <mesh
              position={[tip.x, tip.y, tip.z]}
              onPointerOver={(event) => {
                event.stopPropagation()
                setHoveredAnchorId(anchor.id)
              }}
              onPointerOut={(event) => {
                event.stopPropagation()
                setHoveredAnchorId((current) => (current === anchor.id ? undefined : current))
              }}
              onClick={(event) => {
                event.stopPropagation()
                clearDwell(dwellRef.current)

                if (onSelectAnchor != null) {
                  onSelectAnchor(anchor.id)
                  return
                }

                activateEarthVideoAnchor(anchor.id)
              }}
            >
              <sphereGeometry
                args={[active ? 0.044 : focusedCandidate ? 0.036 : selected ? 0.04 : 0.03, 16, 16]}
              />
              <meshStandardMaterial
                color={tone}
                emissive={tone}
                emissiveIntensity={
                  active ? 1.5 : focusedCandidate ? 1.05 : hovered ? 0.92 : inFocusCone ? 0.74 : 0.55
                }
              />
            </mesh>

            {active ? (
              <mesh position={[tip.x, tip.y, tip.z]}>
                <sphereGeometry args={[0.068, 20, 20]} />
                <meshBasicMaterial color={tone} transparent opacity={0.14} depthWrite={false} />
              </mesh>
            ) : null}

            {focusedCandidate && !active ? (
              <mesh position={[tip.x, tip.y, tip.z]}>
                <sphereGeometry args={[0.056, 18, 18]} />
                <meshBasicMaterial color={tone} transparent opacity={0.08} depthWrite={false} />
              </mesh>
            ) : null}

            {labelVisible ? (
              <group position={[tip.x * 1.14, tip.y * 1.14, tip.z * 1.14]}>
                <Text
                  anchorX="center"
                  anchorY="middle"
                  fontSize={0.052}
                  color={opsColorTokens.text}
                  outlineWidth={0.003}
                  outlineColor={opsColorTokens.background}
                >
                  {anchor.city ?? anchor.label}
                </Text>
                <Text
                  position={[0, -0.08, 0]}
                  anchorX="center"
                  anchorY="middle"
                  fontSize={0.036}
                  color={opsColorTokens.textMuted}
                  outlineWidth={0.0025}
                  outlineColor={opsColorTokens.background}
                >
                  {anchor.region.toUpperCase()}
                </Text>
              </group>
            ) : null}
          </group>
        )
      })}

      <Text
        position={[0, -1.38, 0]}
        anchorX="center"
        anchorY="middle"
        fontSize={0.07}
        color={opsColorTokens.textMuted}
        letterSpacing={0.03}
        outlineWidth={0.003}
        outlineColor={opsColorTokens.background}
      >
        SPATIAL GLOBE
      </Text>
    </group>
  )
}
