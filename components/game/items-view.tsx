"use client"

import { useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { HALF } from "@/lib/world"
import { shared } from "@/lib/shared"
import { useGame } from "@/lib/store"

type Query = { groundY: (x: number, z: number) => number; isSolid: (x: number, y: number, z: number) => boolean }
type Item = { kind: "food" | "water"; pos: THREE.Vector3; cooldown: number }

function randomGround(query: Query): THREE.Vector3 {
  for (let i = 0; i < 20; i++) {
    const x = (Math.random() - 0.5) * 2 * (HALF - 3)
    const z = (Math.random() - 0.5) * 2 * (HALF - 3)
    const y = query.groundY(x, z)
    if (!query.isSolid(x, y, z)) return new THREE.Vector3(x, y + 0.4, z)
  }
  return new THREE.Vector3(0, query.groundY(0, 0) + 0.4, 0)
}

function Pickup({ item }: { item: Item }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    const g = ref.current
    if (!g) return
    g.visible = item.cooldown <= 0
    g.position.set(item.pos.x, item.pos.y + Math.sin(state.clock.elapsedTime * 2) * 0.12, item.pos.z)
    g.rotation.y = state.clock.elapsedTime
  })
  return (
    <group ref={ref}>
      {item.kind === "food" ? (
        <mesh castShadow>
          <sphereGeometry args={[0.28, 12, 12]} />
          <meshStandardMaterial color="#d64545" roughness={0.5} emissive="#3a0f0f" emissiveIntensity={0.3} />
        </mesh>
      ) : (
        <mesh castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.5, 10]} />
          <meshStandardMaterial color="#2f9ec4" transparent opacity={0.85} emissive="#0f2a3a" emissiveIntensity={0.3} />
        </mesh>
      )}
    </group>
  )
}

export function ItemsView({ query }: { query: Query }) {
  const items = useMemo<Item[]>(() => {
    const arr: Item[] = []
    for (let i = 0; i < 12; i++) {
      arr.push({ kind: i % 2 === 0 ? "food" : "water", pos: randomGround(query), cooldown: 0 })
    }
    return arr
  }, [query])

  useFrame((_, dt) => {
    if (useGame.getState().phase !== "playing") return
    for (const item of items) {
      if (item.cooldown > 0) {
        item.cooldown -= dt
        if (item.cooldown <= 0) item.pos.copy(randomGround(query))
        continue
      }
      const d = item.pos.distanceTo(shared.playerPos)
      if (d < 1.6) {
        const g = useGame.getState()
        if (item.kind === "food") {
          g.addFood(1)
          g.toast("التقطت طعامًا")
        } else {
          g.addWater(1)
          g.toast("التقطت ماءً")
        }
        item.cooldown = 12 // respawn later elsewhere
      }
    }
  })

  return (
    <group>
      {items.map((item, i) => (
        <Pickup key={i} item={item} />
      ))}
    </group>
  )
}
