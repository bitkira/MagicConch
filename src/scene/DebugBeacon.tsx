import { RoundedBox, Text } from '@react-three/drei'
import { useXR } from '@react-three/xr'

export function DebugBeacon() {
  const isPresenting = useXR((state) => state.session != null)

  if (!isPresenting) {
    return null
  }

  return (
    <group position={[0, 1.55, -1.85]}>
      <RoundedBox args={[1.9, 0.62, 0.06]} radius={0.06} smoothness={4}>
        <meshStandardMaterial
          color="#12324a"
          emissive="#4bc8ff"
          emissiveIntensity={1.15}
          metalness={0.12}
          roughness={0.54}
        />
      </RoundedBox>
      <Text
        position={[0, 0.09, 0.05]}
        fontSize={0.12}
        anchorX="center"
        anchorY="middle"
        color="#f3fbff"
      >
        XR SCENE LIVE
      </Text>
      <Text
        position={[0, -0.1, 0.05]}
        fontSize={0.06}
        anchorX="center"
        anchorY="middle"
        color="#d1eeff"
        maxWidth={1.55}
      >
        If you can read this, immersive rendering works and only world placement needed tuning.
      </Text>
    </group>
  )
}
