"use client"

import { useRef, useState } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { type Enemy, enemyManager } from "@/lib/enemies"
import { shared } from "@/lib/shared"

function Zombie({ enemy }: { enemy: Enemy }) {
  const group = useRef<THREE.Group>(null)
  const bodyMat = useRef<THREE.MeshStandardMaterial>(null)
  const lArm = useRef<THREE.Group>(null)
  const rArm = useRef<THREE.Group>(null)

  useFrame((state) => {
    const g = group.current
    if (!g) return
    g.position.set(enemy.pos.x, enemy.pos.y, enemy.pos.z)
    // face the player
    const dx = shared.playerPos.x - enemy.pos.x
    const dz = shared.playerPos.z - enemy.pos.z
    g.rotation.y = Math.atan2(dx, dz)
    g.visible = enemy.alive
    // walk arm swing
    const swing = Math.sin(state.clock.elapsedTime * 6) * 0.3
    if (lArm.current) lArm.current.rotation.x = -1.3 + swing
    if (rArm.current) rArm.current.rotation.x = -1.3 - swing
    // hit flash
    if (bodyMat.current) {
      bodyMat.current.emissive.setRGB(enemy.hitFlash > 0 ? 0.8 : 0, 0, 0)
    }
  })

  return (
    <group ref={group} scale={0.9}>
      {/* head */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color="#3f7d32" />
      </mesh>
      {/* body */}
      <mesh position={[0, 0.95, 0]} castShadow>
        <boxGeometry args={[0.6, 0.9, 0.32]} />
        <meshStandardMaterial ref={bodyMat} color="#2f6f9e" />
      </mesh>
      {/* arms reaching forward */}
      <group ref={lArm} position={[-0.42, 1.3, 0]}>
        <mesh position={[0, -0.35, 0]} castShadow>
          <boxGeometry args={[0.22, 0.7, 0.22]} />
          <meshStandardMaterial color="#3f7d32" />
        </mesh>
      </group>
      <group ref={rArm} position={[0.42, 1.3, 0]}>
        <mesh position={[0, -0.35, 0]} castShadow>
          <boxGeometry args={[0.22, 0.7, 0.22]} />
          <meshStandardMaterial color="#3f7d32" />
        </mesh>
      </group>
      {/* legs */}
      <mesh position={[-0.16, 0.25, 0]} castShadow>
        <boxGeometry args={[0.24, 0.6, 0.24]} />
        <meshStandardMaterial color="#3a3f6b" />
      </mesh>
      <mesh position={[0.16, 0.25, 0]} castShadow>
        <boxGeometry args={[0.24, 0.6, 0.24]} />
        <meshStandardMaterial color="#3a3f6b" />
      </mesh>
    </group>
  )
}

export function EnemiesView() {
  const [, setVersion] = useState(0)
  const lastVersion = useRef(-1)

  // re-render the list only when enemies spawn/die
  useFrame(() => {
    if (enemyManager.version !== lastVersion.current) {
      lastVersion.current = enemyManager.version
      setVersion(enemyManager.version)
    }
  })

  return (
    <group>
      {enemyManager.enemies
        .filter((e) => e.alive)
        .map((e) => (
          <Zombie key={e.id} enemy={e} />
        ))}
    </group>
  )
}
