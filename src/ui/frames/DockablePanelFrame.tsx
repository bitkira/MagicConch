import { RoundedBox, Text } from '@react-three/drei'
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useXR } from '@react-three/xr'
import { Euler, Plane, Quaternion, Ray, Vector3 } from 'three'
import type { Group } from 'three'

import type { PanelPlacement, PanelVector3 } from '../../data/types'
import { opsColorTokens, toneHex, type OpsTone } from '../../lib/colors'
import { clamp, lerp } from '../../lib/math'
import { xrStore } from '../../xr/xrStore'

export type PanelActionId = 'focus' | 'dock' | 'cycle-mode' | 'pin'

export interface PanelAction {
  id: PanelActionId
  label: string
  active?: boolean
  tone?: OpsTone
}

interface DockablePanelFrameProps {
  title: string
  subtitle?: string
  width?: number
  height?: number
  tone?: OpsTone
  focused?: boolean
  selected?: boolean
  actions?: PanelAction[]
  onAction?: (actionId: PanelActionId) => void
  onSelect?: () => void
  position?: PanelVector3
  rotation?: PanelVector3
  panelScale?: number
  onPlacementChange?: (placement: PanelPlacement) => void
  children?: ReactNode
}

type InteractionMode = 'move' | 'resize-x' | 'resize-y' | null

const defaultPlacement: PanelPlacement = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: 1,
}

function clonePlacement(placement: PanelPlacement): PanelPlacement {
  return {
    position: [...placement.position] as PanelVector3,
    rotation: [...placement.rotation] as PanelVector3,
    scale: placement.scale,
  }
}

export function DockablePanelFrame({
  title,
  subtitle,
  width = 2.1,
  height = 1.45,
  tone = 'neutral',
  focused = false,
  selected = false,
  actions = [],
  onAction,
  onSelect,
  position = defaultPlacement.position,
  rotation = defaultPlacement.rotation,
  panelScale = 1,
  onPlacementChange,
  children,
}: DockablePanelFrameProps) {
  const camera = useThree((state) => state.camera)
  const isPresenting = useXR((state) => state.session != null)
  const frameGroupRef = useRef<Group>(null)
  const panelScaleGroupRef = useRef<Group>(null)
  const visualGroupRef = useRef<Group>(null)
  const hoverDepthRef = useRef(0)
  const interactionModeRef = useRef<InteractionMode>(null)
  const [interactionMode, setInteractionMode] = useState<InteractionMode>(null)
  const [hovered, setHovered] = useState(false)
  const draftPlacementRef = useRef<PanelPlacement>({
    position: [...position] as PanelVector3,
    rotation: [...rotation] as PanelVector3,
    scale: panelScale,
  })
  const renderPlacementRef = useRef<PanelPlacement>(
    clonePlacement(draftPlacementRef.current),
  )
  const interactionRef = useRef({
    pointerId: undefined as number | undefined,
    plane: new Plane(),
    ray: new Ray(),
    rayOrigin: new Vector3(),
    rayDirection: new Vector3(),
    cameraPosition: new Vector3(),
    dragCameraLocalPosition: new Vector3(),
    cameraDirection: new Vector3(),
    planePoint: new Vector3(),
    worldPoint: new Vector3(),
    worldPanelPosition: new Vector3(),
    worldTargetPosition: new Vector3(),
    worldGrabOffset: new Vector3(),
    localPosition: new Vector3(),
    parentLocalHit: new Vector3(),
    panelLocalHit: new Vector3(),
    panelOffsetParent: new Vector3(),
    startLocalPosition: new Vector3(),
    startLocalRotation: new Euler(),
    startLocalQuaternion: new Quaternion(),
    inverseStartLocalQuaternion: new Quaternion(),
    depthFromCamera: 1.72,
    startScale: 1,
    resizeAxis: 'x' as 'x' | 'y',
  })

  const lineColor = toneHex(tone)
  const actionWidth = 0.34
  const dragging = interactionMode === 'move'
  const resizing = interactionMode === 'resize-x' || interactionMode === 'resize-y'
  const movingLikeQuest = dragging || resizing
  const frameActive = selected || focused || movingLikeQuest
  const affordanceVisible = isPresenting ? frameActive : hovered || frameActive
  const actionVisible =
    !isPresenting && (hovered || frameActive || actions.some((action) => action.active))
  const selectionVisible = !isPresenting ? hovered || frameActive : frameActive
  const grabRailWidth = Math.min(Math.max(width * 0.3, 0.62), 0.94)

  function applyPlacement(placement: PanelPlacement) {
    if (frameGroupRef.current != null) {
      frameGroupRef.current.position.set(...placement.position)
      frameGroupRef.current.rotation.set(...placement.rotation)
    }

    if (panelScaleGroupRef.current != null) {
      panelScaleGroupRef.current.scale.setScalar(placement.scale)
    }
  }

  useLayoutEffect(() => {
    if (interactionModeRef.current != null) {
      return
    }

    const nextPlacement = clonePlacement({
      position,
      rotation,
      scale: panelScale,
    })

    draftPlacementRef.current = nextPlacement
    renderPlacementRef.current = clonePlacement(nextPlacement)
    applyPlacement(nextPlacement)
  }, [panelScale, position, rotation])

  function readThumbstickAxis() {
    let strongestAxis = 0
    const inputSourceStates = xrStore.getState().inputSourceStates

    for (const state of inputSourceStates) {
      if (state.type !== 'controller') {
        continue
      }

      const axis = state.gamepad['xr-standard-thumbstick']?.yAxis ?? 0

      if (Math.abs(axis) > Math.abs(strongestAxis)) {
        strongestAxis = axis
      }
    }

    return strongestAxis
  }

  function updateDraftPlacement(nextPlacement: PanelPlacement) {
    draftPlacementRef.current = clonePlacement(nextPlacement)
  }

  function updateViewerPlane(depthFromCamera: number) {
    const interaction = interactionRef.current

    camera.getWorldPosition(interaction.cameraPosition)
    camera.getWorldDirection(interaction.cameraDirection).normalize()
    interaction.planePoint
      .copy(interaction.cameraPosition)
      .addScaledVector(interaction.cameraDirection, depthFromCamera)
    interaction.plane.setFromNormalAndCoplanarPoint(
      interaction.cameraDirection,
      interaction.planePoint,
    )
  }

  function cacheRay(event: ThreeEvent<PointerEvent>) {
    interactionRef.current.rayOrigin.copy(event.ray.origin)
    interactionRef.current.rayDirection.copy(event.ray.direction)
  }

  function markHovered() {
    if (isPresenting) {
      return
    }

    hoverDepthRef.current += 1
    setHovered(true)
  }

  function clearHovered() {
    if (isPresenting) {
      return
    }

    hoverDepthRef.current = Math.max(0, hoverDepthRef.current - 1)

    if (hoverDepthRef.current === 0 && interactionModeRef.current == null) {
      setHovered(false)
    }
  }

  function selectPanel(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation()
    onSelect?.()
  }

  function beginInteraction(
    event: ThreeEvent<PointerEvent>,
    mode: Exclude<InteractionMode, null>,
  ) {
    if (frameGroupRef.current == null || frameGroupRef.current.parent == null) {
      return
    }

    event.stopPropagation()
    ;(event.target as { setPointerCapture?: (pointerId: number) => void }).setPointerCapture?.(
      event.pointerId,
    )

    const interaction = interactionRef.current
    interaction.pointerId = event.pointerId
    interactionModeRef.current = mode
    setInteractionMode(mode)
    setHovered(true)
    onSelect?.()
    cacheRay(event)

    frameGroupRef.current.getWorldPosition(interaction.worldPanelPosition)
    camera.getWorldPosition(interaction.cameraPosition)
    interaction.dragCameraLocalPosition.copy(interaction.cameraPosition)
    frameGroupRef.current.parent.worldToLocal(interaction.dragCameraLocalPosition)
    interaction.depthFromCamera = clamp(
      interaction.cameraPosition.distanceTo(interaction.worldPanelPosition),
      0.96,
      2.38,
    )
    interaction.startScale = draftPlacementRef.current.scale
    interaction.startLocalPosition.set(...draftPlacementRef.current.position)
    interaction.startLocalRotation.set(...draftPlacementRef.current.rotation)
    interaction.startLocalQuaternion.setFromEuler(interaction.startLocalRotation)
    interaction.inverseStartLocalQuaternion
      .copy(interaction.startLocalQuaternion)
      .invert()
    interaction.resizeAxis = mode === 'resize-y' ? 'y' : 'x'
    updateViewerPlane(interaction.depthFromCamera)

    const hitPoint = interaction.ray
      .set(interaction.rayOrigin, interaction.rayDirection)
      .intersectPlane(interaction.plane, interaction.worldPoint)

    if (mode === 'move') {
      if (hitPoint == null) {
        interaction.worldGrabOffset.set(0, 0, 0)
      } else {
        interaction.worldGrabOffset
          .copy(interaction.worldPanelPosition)
          .sub(interaction.worldPoint)
      }
    }
  }

  function updateMoveFromStoredRay() {
    if (frameGroupRef.current == null || frameGroupRef.current.parent == null) {
      return
    }

    const interaction = interactionRef.current
    updateViewerPlane(interaction.depthFromCamera)

    if (
      interaction.ray
        .set(interaction.rayOrigin, interaction.rayDirection)
        .intersectPlane(interaction.plane, interaction.worldPoint) == null
    ) {
      return
    }

    interaction.worldTargetPosition
      .copy(interaction.worldPoint)
      .add(interaction.worldGrabOffset)

    interaction.localPosition.copy(interaction.worldTargetPosition)
    frameGroupRef.current.parent.worldToLocal(interaction.localPosition)
    interaction.localPosition.set(
      clamp(interaction.localPosition.x, -2.45, 2.45),
      clamp(interaction.localPosition.y, 0.62, 2.35),
      clamp(interaction.localPosition.z, -2.18, 1.18),
    )

    const yawToViewer = Math.atan2(
      interaction.dragCameraLocalPosition.x - interaction.localPosition.x,
      interaction.dragCameraLocalPosition.z - interaction.localPosition.z,
    )

    updateDraftPlacement({
      position: [
        interaction.localPosition.x,
        interaction.localPosition.y,
        interaction.localPosition.z,
      ],
      rotation: [
        interaction.startLocalRotation.x,
        yawToViewer,
        interaction.startLocalRotation.z,
      ],
      scale: draftPlacementRef.current.scale,
    })
  }

  function updateMove(event: ThreeEvent<PointerEvent>) {
    cacheRay(event)
    updateMoveFromStoredRay()
  }

  function updateResize(event: ThreeEvent<PointerEvent>) {
    if (frameGroupRef.current == null || frameGroupRef.current.parent == null) {
      return
    }

    const interaction = interactionRef.current
    cacheRay(event)
    updateViewerPlane(interaction.depthFromCamera)

    if (
      interaction.ray
        .set(interaction.rayOrigin, interaction.rayDirection)
        .intersectPlane(interaction.plane, interaction.worldPoint) == null
    ) {
      return
    }

    interaction.parentLocalHit.copy(interaction.worldPoint)
    frameGroupRef.current.parent.worldToLocal(interaction.parentLocalHit)
    interaction.panelLocalHit
      .copy(interaction.parentLocalHit)
      .sub(interaction.startLocalPosition)
      .applyQuaternion(interaction.inverseStartLocalQuaternion)

    const axisDistance =
      interaction.resizeAxis === 'x'
        ? Math.max(Math.abs(interaction.panelLocalHit.x), width * 0.36)
        : Math.max(Math.abs(interaction.panelLocalHit.y), height * 0.36)

    const nextScale = clamp(
      axisDistance / (interaction.resizeAxis === 'x' ? width / 2 : height / 2),
      0.78,
      1.12,
    )

    if (interaction.resizeAxis === 'x') {
      const deltaWidth = width * (nextScale - interaction.startScale)
      interaction.panelOffsetParent
        .set(deltaWidth / 2, 0, 0)
        .applyQuaternion(interaction.startLocalQuaternion)
    } else {
      const deltaHeight = height * (nextScale - interaction.startScale)
      interaction.panelOffsetParent
        .set(0, -deltaHeight / 2, 0)
        .applyQuaternion(interaction.startLocalQuaternion)
    }

    updateDraftPlacement({
      position: [
        interaction.startLocalPosition.x + interaction.panelOffsetParent.x,
        interaction.startLocalPosition.y + interaction.panelOffsetParent.y,
        interaction.startLocalPosition.z + interaction.panelOffsetParent.z,
      ],
      rotation: [
        interaction.startLocalRotation.x,
        interaction.startLocalRotation.y,
        interaction.startLocalRotation.z,
      ],
      scale: nextScale,
    })
  }

  function updateInteraction(event: ThreeEvent<PointerEvent>) {
    if (interactionModeRef.current == null) {
      return
    }

    event.stopPropagation()

    if (interactionModeRef.current === 'move') {
      updateMove(event)
      return
    }

    updateResize(event)
  }

  function endInteraction(event?: ThreeEvent<PointerEvent>) {
    if (interactionModeRef.current == null) {
      return
    }

    event?.stopPropagation()
    ;(
      event?.target as { releasePointerCapture?: (pointerId: number) => void } | undefined
    )?.releasePointerCapture?.(
      interactionRef.current.pointerId ?? event?.pointerId ?? -1,
    )

    interactionRef.current.pointerId = undefined
    interactionModeRef.current = null
    setInteractionMode(null)
    const committedPlacement = clonePlacement(draftPlacementRef.current)
    renderPlacementRef.current = clonePlacement(committedPlacement)
    applyPlacement(committedPlacement)
    onPlacementChange?.(committedPlacement)

    if (hoverDepthRef.current === 0 || isPresenting) {
      setHovered(false)
    }
  }

  useFrame((_, delta) => {
    if (visualGroupRef.current == null) {
      return
    }

    const targetScale = movingLikeQuest ? 1.008 : frameActive ? 1.014 : hovered ? 1.006 : 1
    const nextScale = lerp(visualGroupRef.current.scale.x, targetScale, clamp(delta * 7, 0, 1))
    visualGroupRef.current.scale.setScalar(nextScale)

    const renderPlacement = renderPlacementRef.current
    const targetPlacement = draftPlacementRef.current
    const placementEase = clamp(delta * (movingLikeQuest ? 18 : 10), 0, 1)

    renderPlacement.position[0] = lerp(
      renderPlacement.position[0],
      targetPlacement.position[0],
      placementEase,
    )
    renderPlacement.position[1] = lerp(
      renderPlacement.position[1],
      targetPlacement.position[1],
      placementEase,
    )
    renderPlacement.position[2] = lerp(
      renderPlacement.position[2],
      targetPlacement.position[2],
      placementEase,
    )
    renderPlacement.rotation[0] = lerp(
      renderPlacement.rotation[0],
      targetPlacement.rotation[0],
      placementEase,
    )
    renderPlacement.rotation[1] = lerp(
      renderPlacement.rotation[1],
      targetPlacement.rotation[1],
      placementEase,
    )
    renderPlacement.rotation[2] = lerp(
      renderPlacement.rotation[2],
      targetPlacement.rotation[2],
      placementEase,
    )
    renderPlacement.scale = lerp(renderPlacement.scale, targetPlacement.scale, placementEase)
    applyPlacement(renderPlacement)

    if (interactionModeRef.current !== 'move') {
      return
    }

    const thumbstickAxis = readThumbstickAxis()

    if (Math.abs(thumbstickAxis) < 0.1) {
      return
    }

    interactionRef.current.depthFromCamera = clamp(
      interactionRef.current.depthFromCamera - thumbstickAxis * delta * 1.15,
      0.96,
      2.38,
    )
    updateMoveFromStoredRay()
  })

  return (
    <group ref={frameGroupRef}>
      <group ref={panelScaleGroupRef}>
        <group
          ref={visualGroupRef}
          onPointerOver={markHovered}
          onPointerOut={clearHovered}
          onClick={selectPanel}
        >
          <RoundedBox args={[width, height, 0.045]} radius={0.045} smoothness={4}>
            <meshBasicMaterial
              color={frameActive ? opsColorTokens.panelSoft : opsColorTokens.panel}
              transparent
              opacity={0.988}
              toneMapped={false}
            />
          </RoundedBox>

          <mesh position={[0, 0, 0.018]}>
            <planeGeometry args={[width - 0.08, height - 0.08]} />
            <meshBasicMaterial color="#08101c" transparent opacity={0.94} toneMapped={false} />
          </mesh>

          {selectionVisible ? (
            <group position={[0, 0, 0.047]}>
              <mesh position={[0, height / 2 - 0.018, 0]}>
                <planeGeometry args={[width - 0.12, 0.014]} />
                <meshBasicMaterial
                  color={frameActive ? opsColorTokens.lineStrong : opsColorTokens.line}
                  transparent
                  opacity={0.9}
                  toneMapped={false}
                />
              </mesh>
              <mesh position={[0, -height / 2 + 0.018, 0]}>
                <planeGeometry args={[width - 0.16, 0.01]} />
                <meshBasicMaterial
                  color={frameActive ? opsColorTokens.lineStrong : opsColorTokens.line}
                  transparent
                  opacity={0.42}
                  toneMapped={false}
                />
              </mesh>
              <mesh position={[-width / 2 + 0.018, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <planeGeometry args={[height - 0.16, 0.01]} />
                <meshBasicMaterial
                  color={frameActive ? opsColorTokens.lineStrong : opsColorTokens.line}
                  transparent
                  opacity={0.3}
                  toneMapped={false}
                />
              </mesh>
              <mesh position={[width / 2 - 0.018, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <planeGeometry args={[height - 0.16, 0.01]} />
                <meshBasicMaterial
                  color={frameActive ? opsColorTokens.lineStrong : opsColorTokens.line}
                  transparent
                  opacity={0.54}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ) : null}

          <mesh position={[0, height / 2 - 0.24, 0.028]}>
            <planeGeometry args={[width - 0.14, 0.024]} />
            <meshBasicMaterial
              color={frameActive ? opsColorTokens.lineStrong : opsColorTokens.line}
              toneMapped={false}
            />
          </mesh>
          <mesh
            position={[0, height / 2 - 0.15, 0.048]}
            onClick={(event) => {
              event.stopPropagation()
              onSelect?.()

              if (selected) {
                onAction?.('focus')
              }
            }}
          >
            <planeGeometry args={[width - 0.22, 0.2]} />
            <meshBasicMaterial transparent opacity={0} />
          </mesh>

          <mesh position={[-width / 2 + 0.055, height / 2 - 0.24, 0.03]}>
            <planeGeometry args={[0.12, 0.024]} />
            <meshBasicMaterial color={lineColor} toneMapped={false} />
          </mesh>

          <mesh
            position={[-width / 2 + 0.08, height / 2 - 0.08, 0.028]}
            rotation={[0, 0, -0.78]}
          >
            <planeGeometry args={[0.14, 0.014]} />
            <meshBasicMaterial color={opsColorTokens.lineStrong} toneMapped={false} />
          </mesh>
          <mesh
            position={[width / 2 - 0.08, -height / 2 + 0.08, 0.028]}
            rotation={[0, 0, -0.78]}
          >
            <planeGeometry args={[0.14, 0.014]} />
            <meshBasicMaterial color={opsColorTokens.lineStrong} toneMapped={false} />
          </mesh>

          <Text
            position={[-width / 2 + 0.16, height / 2 - 0.11, 0.04]}
            anchorX="left"
            anchorY="middle"
            fontSize={0.1}
            color={opsColorTokens.text}
            letterSpacing={0.014}
            outlineWidth={0.004}
            outlineColor={opsColorTokens.background}
          >
            {title.toUpperCase()}
          </Text>

          {subtitle != null ? (
            <Text
              position={[-width / 2 + 0.16, height / 2 - 0.2, 0.04]}
              anchorX="left"
              anchorY="middle"
              fontSize={0.056}
              color={opsColorTokens.textMuted}
              letterSpacing={0.006}
              outlineWidth={0.003}
              outlineColor={opsColorTokens.background}
            >
              {subtitle}
            </Text>
          ) : null}

          {actionVisible
            ? actions.map((action, index) => {
                const x =
                  width / 2 -
                  0.22 -
                  (actions.length - 1 - index) * (actionWidth + 0.05)
                const color = action.active ? toneHex(action.tone ?? 'info') : '#152132'

                return (
                  <group key={action.id} position={[x, height / 2 - 0.12, 0.04]}>
                    <mesh
                      onClick={(event) => {
                        event.stopPropagation()
                        onAction?.(action.id)
                      }}
                    >
                      <planeGeometry args={[actionWidth, 0.16]} />
                      <meshBasicMaterial
                        color={color}
                        transparent
                        opacity={0.9}
                        toneMapped={false}
                      />
                    </mesh>
                    <Text
                      position={[0, 0, 0.01]}
                      anchorX="center"
                      anchorY="middle"
                      fontSize={0.048}
                      color={action.active ? opsColorTokens.background : opsColorTokens.text}
                      letterSpacing={0.006}
                      outlineWidth={0.003}
                      outlineColor={opsColorTokens.background}
                    >
                      {action.label.toUpperCase()}
                    </Text>
                  </group>
                )
              })
            : null}

          {affordanceVisible ? (
            <group>
              <group position={[0, -height / 2 - 0.095, 0.055]}>
                <RoundedBox args={[grabRailWidth, 0.058, 0.012]} radius={0.03} smoothness={4}>
                  <meshBasicMaterial
                    color={dragging ? '#d3dbe6' : '#7d90a7'}
                    transparent
                    opacity={dragging ? 0.98 : 0.78}
                    toneMapped={false}
                  />
                </RoundedBox>
                {[-0.12, 0, 0.12].map((offset) => (
                  <mesh key={offset} position={[offset, 0, 0.012]}>
                    <planeGeometry args={[0.048, 0.006]} />
                    <meshBasicMaterial
                      color="#0b1320"
                      transparent
                      opacity={dragging ? 0.72 : 0.56}
                      toneMapped={false}
                    />
                  </mesh>
                ))}
                <mesh
                  position={[0, 0, 0.016]}
                  onPointerDown={(event) => beginInteraction(event, 'move')}
                  onPointerMove={updateInteraction}
                  onPointerUp={endInteraction}
                  onPointerCancel={endInteraction}
                >
                  <planeGeometry args={[grabRailWidth + 0.14, 0.16]} />
                  <meshBasicMaterial transparent opacity={0} />
                </mesh>
              </group>

              <mesh position={[0, -height / 2 + 0.018, 0.05]}>
                <planeGeometry args={[width - 0.24, 0.008]} />
                <meshBasicMaterial
                  color={resizing ? opsColorTokens.positive : opsColorTokens.lineStrong}
                  transparent
                  opacity={0.82}
                  toneMapped={false}
                />
              </mesh>
              <mesh position={[width / 2 - 0.018, 0, 0.05]} rotation={[0, 0, Math.PI / 2]}>
                <planeGeometry args={[height - 0.24, 0.008]} />
                <meshBasicMaterial
                  color={resizing ? opsColorTokens.positive : opsColorTokens.lineStrong}
                  transparent
                  opacity={0.82}
                  toneMapped={false}
                />
              </mesh>
              <mesh
                position={[0, -height / 2 + 0.018, 0.056]}
                onPointerDown={(event) => beginInteraction(event, 'resize-y')}
                onPointerMove={updateInteraction}
                onPointerUp={endInteraction}
                onPointerCancel={endInteraction}
              >
                <planeGeometry args={[width - 0.1, 0.16]} />
                <meshBasicMaterial transparent opacity={0} />
              </mesh>
              <mesh
                position={[width / 2 - 0.018, 0, 0.056]}
                onPointerDown={(event) => beginInteraction(event, 'resize-x')}
                onPointerMove={updateInteraction}
                onPointerUp={endInteraction}
                onPointerCancel={endInteraction}
              >
                <planeGeometry args={[0.16, height - 0.1]} />
                <meshBasicMaterial transparent opacity={0} />
              </mesh>
            </group>
          ) : null}

          <group position={[-width / 2 + 0.17, height / 2 - 0.44, 0.04]}>{children}</group>

          {movingLikeQuest ? (
            <mesh
              position={[0, -0.06, 0.09]}
              onPointerMove={updateInteraction}
              onPointerUp={endInteraction}
              onPointerCancel={endInteraction}
            >
              <planeGeometry args={[width + 0.44, height + 0.62]} />
              <meshBasicMaterial transparent opacity={0.001} depthWrite={false} />
            </mesh>
          ) : null}
        </group>
      </group>
    </group>
  )
}
