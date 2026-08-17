"use client"

import { useEffect, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"
import { useGame } from "@/lib/store"
import { WEAPONS } from "@/lib/weapons"
import { shared } from "@/lib/shared"

function WeaponModel({ id, color, accent }: { id: string; color: string; accent: string }) {
  switch (id) {
    case "sword":
      return (
        <group rotation={[0.2, 0, 0.5]}>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[0.05, 0.7, 0.05]} />
            <meshStandardMaterial color={color} metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.02, 0]}>
            <boxGeometry args={[0.28, 0.06, 0.06]} />
            <meshStandardMaterial color={accent} />
          </mesh>
          <mesh position={[0, -0.18, 0]}>
            <boxGeometry args={[0.06, 0.22, 0.06]} />
            <meshStandardMaterial color={accent} />
          </mesh>
        </group>
      )
    case "axe":
      return (
        <group rotation={[0.2, 0, 0.3]}>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.06, 0.7, 0.06]} />
            <meshStandardMaterial color={accent} />
          </mesh>
          <mesh position={[0.12, 0.28, 0]}>
            <boxGeometry args={[0.24, 0.22, 0.05]} />
            <meshStandardMaterial color={color} metalness={0.6} roughness={0.35} />
          </mesh>
        </group>
      )
    case "spear":
      return (
        <group rotation={[0.15, 0, 0.1]}>
          <mesh position={[0, 0.1, 0]}>
            <boxGeometry args={[0.05, 1.1, 0.05]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <coneGeometry args={[0.07, 0.24, 4]} />
            <meshStandardMaterial color={accent} metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      )
    case "bow":
      return (
        <group rotation={[0, 0.3, 0]}>
          <mesh>
            <torusGeometry args={[0.35, 0.03, 8, 20, Math.PI * 1.2]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[0, 0, 0]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 0.62, 6]} />
            <meshStandardMaterial color={accent} />
          </mesh>
        </group>
      )
    case "pistol":
      return (
        <group rotation={[0, 0, 0]}>
          <mesh position={[0, 0.05, 0.1]}>
            <boxGeometry args={[0.09, 0.14, 0.36]} />
            <meshStandardMaterial color={color} metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.12, -0.02]} rotation={[0.3, 0, 0]}>
            <boxGeometry args={[0.08, 0.2, 0.1]} />
            <meshStandardMaterial color={accent} />
          </mesh>
        </group>
      )
    default:
      return null
  }
}

export function WeaponView() {
  const { camera } = useThree()
  const group = useRef<THREE.Group>(null)
  const selectedSlot = useGame((s) => s.selectedSlot)
  const phase = useGame((s) => s.phase)
  const weapon = WEAPONS[selectedSlot]

  useEffect(() => {
    const g = group.current
    if (!g) return
    camera.add(g)
    return () => {
      camera.remove(g)
    }
  }, [camera])

  useFrame(() => {
    const g = group.current
    if (!g) return
    // swing/recoil animation driven by last attack time
    const now = performance.now() / 1000
    const since = now - shared.lastAttackTime
    const t = Math.max(0, 1 - since / 0.25)
    const swing = Math.sin(t * Math.PI)
    g.rotation.x = -swing * 0.9
    g.position.z = -0.7 + swing * 0.15
    // subtle idle bob
    g.position.y = -0.42 + Math.sin(now * 2) * 0.008
  })

  return (
    <group ref={group} position={[0.32, -0.42, -0.7]} visible={phase === "playing"}>
      <WeaponModel id={weapon.id} color={weapon.color} accent={weapon.accent} />
    </group>
  )
}
