import * as THREE from "three"
import { HALF } from "./world"

export type Enemy = {
  id: number
  pos: THREE.Vector3
  hp: number
  maxHp: number
  alive: boolean
  attackTimer: number
  hitFlash: number
  wanderAngle: number
  speed: number
}

export const MAX_ENEMIES = 14

type WorldQuery = { groundY: (x: number, z: number) => number }

class EnemyManager {
  enemies: Enemy[] = []
  private nextId = 1
  private query: WorldQuery | null = null
  version = 0 // bumped on spawn/death so React can re-render the pool list

  setQuery(q: WorldQuery) {
    this.query = q
  }

  reset() {
    this.enemies = []
    this.nextId = 1
    this.version++
  }

  private spawnOne(playerPos: THREE.Vector3, night: boolean) {
    // spawn on a ring around the player, inside the world bounds
    const angle = Math.random() * Math.PI * 2
    const dist = 18 + Math.random() * 12
    let x = playerPos.x + Math.cos(angle) * dist
    let z = playerPos.z + Math.sin(angle) * dist
    x = Math.max(-HALF + 1, Math.min(HALF - 1, x))
    z = Math.max(-HALF + 1, Math.min(HALF - 1, z))
    const y = this.query ? this.query.groundY(x, z) : 1.5
    const hp = night ? 100 : 70
    this.enemies.push({
      id: this.nextId++,
      pos: new THREE.Vector3(x, y, z),
      hp,
      maxHp: hp,
      alive: true,
      attackTimer: 0,
      hitFlash: 0,
      wanderAngle: Math.random() * Math.PI * 2,
      speed: (night ? 2.6 : 1.8) + Math.random() * 0.6,
    })
    this.version++
  }

  update(
    dt: number,
    playerPos: THREE.Vector3,
    night: boolean,
    onPlayerHit: (dmg: number) => void,
  ) {
    if (!this.query) return
    // maintain population
    const desired = night ? 9 : 3
    const aliveCount = this.enemies.filter((e) => e.alive).length
    if (aliveCount < desired && this.enemies.length < MAX_ENEMIES && Math.random() < dt * 0.9) {
      this.spawnOne(playerPos, night)
    }

    for (const e of this.enemies) {
      if (!e.alive) continue
      e.hitFlash = Math.max(0, e.hitFlash - dt)
      const toPlayer = new THREE.Vector3().subVectors(playerPos, e.pos)
      toPlayer.y = 0
      const dist = toPlayer.length()

      if (dist < 26) {
        toPlayer.normalize()
        e.pos.x += toPlayer.x * e.speed * dt
        e.pos.z += toPlayer.z * e.speed * dt
      } else {
        // wander
        e.wanderAngle += (Math.random() - 0.5) * dt * 2
        e.pos.x += Math.cos(e.wanderAngle) * e.speed * 0.4 * dt
        e.pos.z += Math.sin(e.wanderAngle) * e.speed * 0.4 * dt
      }
      // clamp to world & stick to ground
      e.pos.x = Math.max(-HALF, Math.min(HALF, e.pos.x))
      e.pos.z = Math.max(-HALF, Math.min(HALF, e.pos.z))
      e.pos.y = this.query.groundY(e.pos.x, e.pos.z)

      // attack player on contact
      e.attackTimer -= dt
      if (dist < 1.6 && e.attackTimer <= 0) {
        e.attackTimer = 1
        onPlayerHit(night ? 12 : 8)
      }
    }

    // cull dead ones that have finished their flash
    const before = this.enemies.length
    this.enemies = this.enemies.filter((e) => e.alive || e.hitFlash > -1)
    if (this.enemies.length !== before) this.version++
  }

  // melee: damage enemies inside a cone in front of the player
  meleeHit(origin: THREE.Vector3, dir: THREE.Vector3, range: number, damage: number): number {
    let killed = 0
    const flat = new THREE.Vector3(dir.x, 0, dir.z).normalize()
    for (const e of this.enemies) {
      if (!e.alive) continue
      const to = new THREE.Vector3().subVectors(e.pos, origin)
      to.y = 0
      const d = to.length()
      if (d > range) continue
      to.normalize()
      if (to.dot(flat) < 0.45) continue // ~63° cone
      if (this.applyDamage(e, damage)) killed++
    }
    return killed
  }

  // ranged: hitscan against the nearest enemy roughly along the ray
  hitscan(origin: THREE.Vector3, dir: THREE.Vector3, range: number, damage: number): boolean {
    const d = dir.clone().normalize()
    let best: Enemy | null = null
    let bestT = range
    for (const e of this.enemies) {
      if (!e.alive) continue
      const oc = new THREE.Vector3().subVectors(e.pos, origin)
      const t = oc.dot(d)
      if (t < 0 || t > range) continue
      const closest = origin.clone().add(d.clone().multiplyScalar(t))
      const miss = closest.distanceTo(e.pos)
      if (miss < 1.1 && t < bestT) {
        bestT = t
        best = e
      }
    }
    if (best) {
      this.applyDamage(best, damage)
      return true
    }
    return false
  }

  private applyDamage(e: Enemy, damage: number): boolean {
    e.hp -= damage
    e.hitFlash = 0.2
    if (e.hp <= 0 && e.alive) {
      e.alive = false
      this.version++
      return true
    }
    return false
  }
}

export const enemyManager = new EnemyManager()
