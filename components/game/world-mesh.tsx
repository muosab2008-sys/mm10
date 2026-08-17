"use client"

import { useLayoutEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { type Block, type BlockType, BLOCK_COLORS, HALF, WATER_LEVEL, type WorldData } from "@/lib/world"

const tmpObj = new THREE.Object3D()
const tmpColor = new THREE.Color()

function BlockLayer({ type, blocks }: { type: BlockType; blocks: Block[] }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const base = useMemo(() => new THREE.Color(BLOCK_COLORS[type]), [type])

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i]
      tmpObj.position.set(b.x, b.y, b.z)
      tmpObj.updateMatrix()
      mesh.setMatrixAt(i, tmpObj.matrix)
      // subtle per-block brightness variation for a voxel-texture feel
      const v = 0.82 + (Math.sin(b.x * 12.9 + b.z * 78.2 + b.y * 3.1) * 0.5 + 0.5) * 0.3
      tmpColor.copy(base).multiplyScalar(v)
      mesh.setColorAt(i, tmpColor)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [blocks, base])

  if (blocks.length === 0) return null
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, blocks.length]} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.95} metalness={0} flatShading />
    </instancedMesh>
  )
}

export function WorldMesh({ world }: { world: WorldData }) {
  const types = Object.keys(world.layers) as BlockType[]
  const waterSize = HALF * 2 + 1
  return (
    <group>
      {types.map((t) => (
        <BlockLayer key={t} type={t} blocks={world.layers[t]} />
      ))}
      {/* water surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_LEVEL + 0.35, 0]} receiveShadow>
        <planeGeometry args={[waterSize, waterSize]} />
        <meshStandardMaterial color="#2f6f9e" transparent opacity={0.72} roughness={0.2} metalness={0.1} />
      </mesh>
      {/* world floor to avoid seeing through the bottom */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]}>
        <planeGeometry args={[waterSize + 4, waterSize + 4]} />
        <meshStandardMaterial color="#5a4632" />
      </mesh>
    </group>
  )
}
