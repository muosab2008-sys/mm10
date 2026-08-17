// Voxel world generation for a limited, Minecraft-style open world.

export const HALF = 34 // world spans -HALF..HALF on X and Z
export const WATER_LEVEL = 1

export type BlockType =
  | "grass"
  | "dirt"
  | "stone"
  | "sand"
  | "snow"
  | "wood"
  | "plank"
  | "leaves"
  | "roof"

export const BLOCK_COLORS: Record<BlockType, string> = {
  grass: "#5a9e3f",
  dirt: "#7a5230",
  stone: "#8a8d91",
  sand: "#d9c68a",
  snow: "#eef2f5",
  wood: "#6b4a2b",
  plank: "#b0854d",
  leaves: "#3f7d32",
  roof: "#8a3b2e",
}

export type Block = { x: number; y: number; z: number }

export type WorldData = {
  layers: Record<BlockType, Block[]>
  solid: Set<string> // structure/tree blocks for horizontal collision
  heights: Map<string, number>
  houses: { x: number; z: number }[]
  waterTiles: number
}

const key = (x: number, z: number) => `${x},${z}`
const key3 = (x: number, y: number, z: number) => `${x},${y},${z}`

// --- deterministic value noise ---
function hash(x: number, z: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return n - Math.floor(n)
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}
function valueNoise(x: number, z: number): number {
  const xi = Math.floor(x)
  const zi = Math.floor(z)
  const xf = x - xi
  const zf = z - zi
  const tl = hash(xi, zi)
  const tr = hash(xi + 1, zi)
  const bl = hash(xi, zi + 1)
  const br = hash(xi + 1, zi + 1)
  const u = xf * xf * (3 - 2 * xf)
  const v = zf * zf * (3 - 2 * zf)
  return lerp(lerp(tl, tr, u), lerp(bl, br, u), v)
}

function baseHeight(bx: number, bz: number): number {
  const n = valueNoise(bx * 0.07, bz * 0.07) * 1.0 + valueNoise(bx * 0.19, bz * 0.19) * 0.4
  let h = Math.floor((n / 1.4) * 8)
  // flatten spawn area for a fair start
  const distToCenter = Math.sqrt(bx * bx + bz * bz)
  if (distToCenter < 6) h = Math.min(h, 2)
  return Math.max(0, h)
}

export function generateWorld(): WorldData {
  const layers: Record<BlockType, Block[]> = {
    grass: [],
    dirt: [],
    stone: [],
    sand: [],
    snow: [],
    wood: [],
    plank: [],
    leaves: [],
    roof: [],
  }
  const solid = new Set<string>()
  const heights = new Map<string, number>()

  // Pre-place house footprints (flatten those columns)
  const houses = [
    { x: -14, z: -12, base: 2 },
    { x: 16, z: 8, base: 2 },
    { x: -6, z: 18, base: 2 },
    { x: 20, z: -16, base: 3 },
  ]
  const houseOverride = new Map<string, number>()
  const HOUSE = 5 // interior size
  for (const h of houses) {
    for (let dx = -1; dx <= HOUSE + 1; dx++) {
      for (let dz = -1; dz <= HOUSE + 1; dz++) {
        houseOverride.set(key(h.x + dx, h.z + dz), h.base)
      }
    }
  }

  // Terrain columns
  for (let x = -HALF; x <= HALF; x++) {
    for (let z = -HALF; z <= HALF; z++) {
      const override = houseOverride.get(key(x, z))
      const h = override ?? baseHeight(x, z)
      heights.set(key(x, z), h)

      // choose surface block type
      let top: BlockType
      if (h <= WATER_LEVEL) top = "sand"
      else if (h >= 7) top = "snow"
      else if (h >= 5) top = "stone"
      else top = "grass"

      // render top + 2 layers below to look solid on slopes
      layers[top].push({ x, y: h, z })
      for (let d = 1; d <= 2; d++) {
        const yy = h - d
        if (yy < -1) break
        const under: BlockType = yy <= WATER_LEVEL - 1 ? "sand" : h >= 5 ? "stone" : "dirt"
        layers[under].push({ x, y: yy, z })
      }
    }
  }

  const addSolid = (type: BlockType, x: number, y: number, z: number) => {
    layers[type].push({ x, y, z })
    solid.add(key3(x, y, z))
  }

  // Houses (hollow plank box + roof, with a door gap)
  for (const h of houses) {
    const top = h.base
    const doorX = h.x + Math.floor(HOUSE / 2)
    for (let dx = 0; dx <= HOUSE; dx++) {
      for (let dz = 0; dz <= HOUSE; dz++) {
        const wx = h.x + dx
        const wz = h.z + dz
        const isEdge = dx === 0 || dz === 0 || dx === HOUSE || dz === HOUSE
        // floor
        addSolid("plank", wx, top, wz)
        if (isEdge) {
          for (let wy = 1; wy <= 3; wy++) {
            // leave a door on the front wall
            if (wz === h.z && wx === doorX && wy <= 2) continue
            // window gaps
            if (wy === 2 && (dx + dz) % 2 === 0 && !(dx === 0 && dz === 0)) continue
            addSolid("wood", wx, top + wy, wz)
          }
        }
        // roof
        addSolid("roof", wx, top + 4, wz)
      }
    }
  }

  // Trees scattered around (deterministic)
  for (let i = 0; i < 60; i++) {
    const rx = Math.floor((hash(i, 7) - 0.5) * 2 * (HALF - 3))
    const rz = Math.floor((hash(i, 91) - 0.5) * 2 * (HALF - 3))
    if (houseOverride.has(key(rx, rz))) continue
    const gh = heights.get(key(rx, rz))
    if (gh === undefined || gh <= WATER_LEVEL) continue
    const trunk = 3 + (hash(i, 3) > 0.6 ? 1 : 0)
    for (let t = 1; t <= trunk; t++) addSolid("wood", rx, gh + t, rz)
    const canopyY = gh + trunk
    for (let lx = -2; lx <= 2; lx++) {
      for (let lz = -2; lz <= 2; lz++) {
        for (let ly = 0; ly <= 2; ly++) {
          if (Math.abs(lx) === 2 && Math.abs(lz) === 2) continue
          if (ly === 2 && (Math.abs(lx) === 2 || Math.abs(lz) === 2)) continue
          layers.leaves.push({ x: rx + lx, y: canopyY + ly, z: rz + lz })
        }
      }
    }
  }

  const waterTiles = layers.sand.length
  return { layers, solid, heights, houses: houses.map((h) => ({ x: h.x, z: h.z })), waterTiles }
}

// --- runtime queries used by the controller/enemies ---
export function makeWorldQuery(world: WorldData) {
  const clamp = (v: number) => Math.max(-HALF, Math.min(HALF, v))
  const heightAt = (x: number, z: number): number => {
    const ix = clamp(Math.round(x))
    const iz = clamp(Math.round(z))
    return world.heights.get(key(ix, iz)) ?? 0
  }
  const groundY = (x: number, z: number): number => Math.max(heightAt(x, z), WATER_LEVEL) + 0.5
  const isSolid = (x: number, y: number, z: number): boolean =>
    world.solid.has(key3(Math.round(x), Math.round(y), Math.round(z)))
  return { heightAt, groundY, isSolid }
}
