"use client"

import { useEffect, useState } from "react"
import { useGame } from "@/lib/store"
import { shared } from "@/lib/shared"
import { GameScene } from "./scene"
import { Hud } from "./hud"
import { MobileControls } from "./mobile-controls"
import { StartMenu, DeathScreen } from "./menus"
import { MousePointerClick } from "lucide-react"

export function SurvivalGame() {
  const phase = useGame((s) => s.phase)
  const [locked, setLocked] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [touch, setTouch] = useState(false)

  useEffect(() => {
    setMounted(true)
    const isTouch =
      typeof window !== "undefined" &&
      ("ontouchstart" in window || navigator.maxTouchPoints > 0)
    setTouch(isTouch)
    shared.mobile.active = isTouch
  }, [])

  useEffect(() => {
    const onChange = () => setLocked(!!document.pointerLockElement)
    document.addEventListener("pointerlockchange", onChange)
    return () => document.removeEventListener("pointerlockchange", onChange)
  }, [])

  // release the mouse when the player dies so they can click the menu
  useEffect(() => {
    if (phase === "dead" && document.pointerLockElement) document.exitPointerLock()
  }, [phase])

  return (
    <main className="relative h-screen w-full overflow-hidden bg-[#0b1e3a] touch-none">
      {mounted && phase !== "menu" && <GameScene key="scene" touch={touch} />}

      {phase === "playing" && <Hud />}
      {phase === "playing" && touch && <MobileControls />}

      {phase === "playing" && !touch && !locked && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40" dir="rtl">
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-black/60 px-8 py-6 text-white backdrop-blur-sm">
            <MousePointerClick className="h-10 w-10 text-amber-300" />
            <p className="text-lg font-bold">انقر لتفعيل التحكم</p>
            <p className="text-sm text-white/60">استخدم W A S D للحركة والفأرة للنظر</p>
          </div>
        </div>
      )}

      {phase === "menu" && <StartMenu touch={touch} />}
      {phase === "dead" && <DeathScreen />}
    </main>
  )
}
