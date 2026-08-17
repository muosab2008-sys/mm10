"use client"

import { useMemo, useRef, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Sky } from "@react-three/drei"
import * as THREE from "three"
import { generateWorld, makeWorldQuery } from "@/lib/world"
import { enemyManager } from "@/lib/enemies"
import { WorldMesh } from "./world-mesh"
import { Player } from "./player"
import { WeaponView } from "./weapon-view"
import { EnemiesView } from "./enemies-view"
import { ItemsView } from "./items-view"

function DayNight({
  onNightChange,
}: {
  onNightChange: (n: boolean) => void
}) {
  const dir = useRef<THREE.DirectionalLight>(null)
  const amb = useRef<THREE.AmbientLight>(null)
  const t = useRef(20) // start mid-morning
  const [sunPos, setSunPos] = useState<[number, number, number]>([40, 40, 20])
  const throttle = useRef(0)
  const wasNight = useRef(false)

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    t.current += dt
    const cycle = (t.current % 120) / 120 // 0..1, 120s per day
    const angle = cycle * Math.PI * 2 - Math.PI / 2
    const sy = Math.sin(angle)
    const sx = Math.cos(angle)
    const daylight = Math.max(0, sy)

    if (dir.current) {
      dir.current.position.set(sx * 60, sy * 60 + 5, 25)
      dir.current.intensity = 0.3 + daylight * 1.4
      dir.current.color.setRGB(1, 0.95 - (1 - daylight) * 0.25, 0.85 - (1 - daylight) * 0.35)
    }
    if (amb.current) amb.current.intensity = 0.35 + daylight * 0.5

    throttle.current += dt
    if (throttle.current > 0.2) {
      throttle.current = 0
      setSunPos([sx * 100, Math.max(sy * 100, -20), 60])
      const night = sy < -0.05
      if (night !== wasNight.current) {
        wasNight.current = night
        onNightChange(night)
      }
    }
  })

  return (
    <>
      <Sky sunPosition={sunPos} turbidity={8} rayleigh={2} />
      <ambientLight ref={amb} intensity={0.6} />
      <directionalLight
        ref={dir}
        position={[40, 50, 25]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
        shadow-camera-far={200}
      />
      <hemisphereLight args={["#bcd6ff", "#4a6b3a", 0.4]} />
    </>
  )
}

export function GameScene({ touch = false }: { touch?: boolean }) {
  const world = useMemo(() => generateWorld(), [])
  const query = useMemo(() => {
    const q = makeWorldQuery(world)
    enemyManager.setQuery(q)
    enemyManager.reset()
    return q
  }, [world])
  const [isNight, setIsNight] = useState(false)

  return (
    <Canvas
      shadows
      camera={{ fov: 75, near: 0.1, far: 400 }}
      gl={{ antialias: true }}
      dpr={[1, 1.5]}
    >
      <color attach="background" args={[isNight ? "#0a1530" : "#8ec5ff"]} />
      <fog attach="fog" args={[isNight ? "#0a1530" : "#bcd6ff", 40, 130]} />
      <DayNight onNightChange={setIsNight} />
      <WorldMesh world={world} />
      <Player query={query} isNight={isNight} touch={touch} />
      <WeaponView />
      <EnemiesView />
      <ItemsView query={query} />
    </Canvas>
  )
}
