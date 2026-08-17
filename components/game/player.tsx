"use client"

import { useCallback, useEffect, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { PointerLockControls } from "@react-three/drei"
import * as THREE from "three"
import { shared } from "@/lib/shared"
import { enemyManager } from "@/lib/enemies"
import { useGame } from "@/lib/store"
import { WEAPONS } from "@/lib/weapons"

const EYE = 1.6
const GRAVITY = 22
const JUMP = 8
const WALK = 5.2
const SPRINT = 8.4
const LOOK_SENS = 0.0026
const MAX_PITCH = Math.PI / 2 - 0.05

type Query = {
  groundY: (x: number, z: number) => number
  isSolid: (x: number, y: number, z: number) => boolean
}

export function Player({ query, isNight, touch }: { query: Query; isNight: boolean; touch: boolean }) {
  const { camera } = useThree()
  const controls = useRef<any>(null)
  const keys = useRef<Record<string, boolean>>({})
  const velocityY = useRef(0)
  const onGround = useRef(false)
  const lastFire = useRef(0)
  const statAccum = useRef(0)
  const yaw = useRef(0)
  const pitch = useRef(0)
  const nightRef = useRef(isNight)
  nightRef.current = isNight

  const tick = useGame((s) => s.tick)
  const damage = useGame((s) => s.damage)

  // spawn position
  useEffect(() => {
    const gy = query.groundY(0, 0)
    camera.position.set(0, gy + EYE, 0)
    camera.rotation.order = "YXZ"
    shared.playerPos.copy(camera.position)
    shared.playerAlive = true
  }, [camera, query])

  // keyboard (desktop)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.current[e.code] = true
      if (e.code.startsWith("Digit")) {
        const n = Number(e.code.replace("Digit", "")) - 1
        if (n >= 0 && n < WEAPONS.length) useGame.getState().setSlot(n)
      }
      if (e.code === "KeyF") useGame.getState().eat()
      if (e.code === "KeyR") useGame.getState().drink()
    }
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false
    }
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    return () => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
    }
  }, [])

  // shared attack routine (used by both mouse and touch)
  const doAttack = useCallback(() => {
    const state = useGame.getState()
    if (state.phase !== "playing") return
    const weapon = WEAPONS[state.selectedSlot]
    const now = performance.now() / 1000
    if (now - lastFire.current < weapon.cooldown) return
    lastFire.current = now
    shared.lastAttackTime = now

    const dir = new THREE.Vector3()
    camera.getWorldDirection(dir)
    const origin = camera.position.clone()

    if (weapon.kind === "melee") {
      enemyManager.meleeHit(origin, dir, weapon.range, weapon.damage)
    } else {
      const ammoKind = weapon.id === "bow" ? "arrows" : "ammo"
      if (!state.useAmmo(ammoKind)) return
      enemyManager.hitscan(origin, dir, weapon.range, weapon.damage)
    }
  }, [camera])

  // attack on mouse down (desktop, only while pointer locked)
  useEffect(() => {
    if (touch) return
    const onDown = (e: MouseEvent) => {
      if (e.button !== 0) return
      if (!document.pointerLockElement) return
      doAttack()
    }
    window.addEventListener("mousedown", onDown)
    return () => window.removeEventListener("mousedown", onDown)
  }, [touch, doAttack])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const phase = useGame.getState().phase
    if (phase !== "playing") return

    const m = shared.mobile

    // --- touch look: apply accumulated deltas manually ---
    if (touch) {
      yaw.current -= m.lookX * LOOK_SENS
      pitch.current -= m.lookY * LOOK_SENS
      pitch.current = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch.current))
      m.lookX = 0
      m.lookY = 0
      camera.rotation.set(pitch.current, yaw.current, 0, "YXZ")

      // continuous attack while the button is held
      if (m.attack) doAttack()
    }

    // --- movement ---
    const forward = new THREE.Vector3()
    camera.getWorldDirection(forward)
    forward.y = 0
    forward.normalize()
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize()

    const move = new THREE.Vector3()
    if (touch) {
      move.addScaledVector(forward, m.moveForward)
      move.addScaledVector(right, m.moveX)
    } else {
      if (keys.current["KeyW"]) move.add(forward)
      if (keys.current["KeyS"]) move.sub(forward)
      if (keys.current["KeyD"]) move.add(right)
      if (keys.current["KeyA"]) move.sub(right)
    }

    const sprint = touch ? m.sprint : keys.current["ShiftLeft"] || keys.current["ShiftRight"]
    const speed = sprint ? SPRINT : WALK
    if (move.lengthSq() > 1) move.normalize()
    move.multiplyScalar(speed * dt)

    const pos = camera.position
    const footY = pos.y - EYE + 0.5

    // axis-separated horizontal movement with wall collision
    const tryX = pos.x + move.x
    if (!query.isSolid(tryX, footY, pos.z) && !query.isSolid(tryX, footY + 1, pos.z)) {
      pos.x = tryX
    }
    const tryZ = pos.z + move.z
    if (!query.isSolid(pos.x, footY, tryZ) && !query.isSolid(pos.x, footY + 1, tryZ)) {
      pos.z = tryZ
    }

    // --- gravity / jump ---
    velocityY.current -= GRAVITY * dt
    const jumpPressed = touch ? m.jump : keys.current["Space"] || keys.current["KeyE"]
    if (jumpPressed && onGround.current) {
      velocityY.current = JUMP
      onGround.current = false
    }
    pos.y += velocityY.current * dt

    const groundEye = query.groundY(pos.x, pos.z) + EYE
    if (pos.y <= groundEye) {
      pos.y = groundEye
      velocityY.current = 0
      onGround.current = true
    }

    shared.playerPos.copy(pos)

    // --- enemies + combat feedback ---
    enemyManager.update(dt, pos, nightRef.current, (dmg) => damage(dmg))

    // --- survival stats (throttled) ---
    statAccum.current += dt
    if (statAccum.current >= 0.25) {
      tick(statAccum.current, nightRef.current)
      statAccum.current = 0
      shared.playerAlive = useGame.getState().phase === "playing"
    }
  })

  // pointer lock is desktop-only; touch devices use on-screen controls
  return touch ? null : <PointerLockControls ref={controls} />
}
