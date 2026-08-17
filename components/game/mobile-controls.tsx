"use client"

import { useEffect, useRef, useState } from "react"
import { shared } from "@/lib/shared"
import { useGame } from "@/lib/store"
import { Swords, ChevronsUp, Zap, Beef, Droplets } from "lucide-react"

const JOY_RADIUS = 56 // px, max travel of the joystick knob

/** Virtual joystick that drives shared.mobile.moveX / moveForward. */
function Joystick() {
  const baseRef = useRef<HTMLDivElement>(null)
  const touchId = useRef<number | null>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const base = baseRef.current
    if (!base) return

    const setFromPoint = (clientX: number, clientY: number) => {
      const rect = base.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      let dx = clientX - cx
      let dy = clientY - cy
      const dist = Math.hypot(dx, dy)
      if (dist > JOY_RADIUS) {
        dx = (dx / dist) * JOY_RADIUS
        dy = (dy / dist) * JOY_RADIUS
      }
      setKnob({ x: dx, y: dy })
      shared.mobile.moveX = dx / JOY_RADIUS
      shared.mobile.moveForward = -dy / JOY_RADIUS // screen up = forward
    }

    const reset = () => {
      touchId.current = null
      setKnob({ x: 0, y: 0 })
      shared.mobile.moveX = 0
      shared.mobile.moveForward = 0
    }

    const onStart = (e: TouchEvent) => {
      const t = e.changedTouches[0]
      touchId.current = t.identifier
      setFromPoint(t.clientX, t.clientY)
      e.preventDefault()
    }
    const onMove = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === touchId.current) {
          setFromPoint(t.clientX, t.clientY)
          e.preventDefault()
        }
      }
    }
    const onEnd = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === touchId.current) reset()
      }
    }

    base.addEventListener("touchstart", onStart, { passive: false })
    window.addEventListener("touchmove", onMove, { passive: false })
    window.addEventListener("touchend", onEnd)
    window.addEventListener("touchcancel", onEnd)
    return () => {
      base.removeEventListener("touchstart", onStart)
      window.removeEventListener("touchmove", onMove)
      window.removeEventListener("touchend", onEnd)
      window.removeEventListener("touchcancel", onEnd)
      reset()
    }
  }, [])

  return (
    <div
      ref={baseRef}
      className="pointer-events-auto relative flex h-36 w-36 items-center justify-center rounded-full border-2 border-white/20 bg-black/30 backdrop-blur-sm"
    >
      <div className="absolute h-1.5 w-1.5 rounded-full bg-white/30" />
      <div
        className="h-16 w-16 rounded-full border-2 border-white/40 bg-white/25 shadow-lg"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  )
}

/** Transparent right-side area that turns drag into camera look deltas. */
function LookPad() {
  const ref = useRef<HTMLDivElement>(null)
  const touchId = useRef<number | null>(null)
  const last = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const onStart = (e: TouchEvent) => {
      if (touchId.current !== null) return
      const t = e.changedTouches[0]
      touchId.current = t.identifier
      last.current = { x: t.clientX, y: t.clientY }
    }
    const onMove = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === touchId.current) {
          shared.mobile.lookX += t.clientX - last.current.x
          shared.mobile.lookY += t.clientY - last.current.y
          last.current = { x: t.clientX, y: t.clientY }
          e.preventDefault()
        }
      }
    }
    const onEnd = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === touchId.current) touchId.current = null
      }
    }

    el.addEventListener("touchstart", onStart, { passive: false })
    el.addEventListener("touchmove", onMove, { passive: false })
    el.addEventListener("touchend", onEnd)
    el.addEventListener("touchcancel", onEnd)
    return () => {
      el.removeEventListener("touchstart", onStart)
      el.removeEventListener("touchmove", onMove)
      el.removeEventListener("touchend", onEnd)
      el.removeEventListener("touchcancel", onEnd)
    }
  }, [])

  return <div ref={ref} className="pointer-events-auto absolute right-0 top-0 h-full w-1/2" />
}

/** A press-and-hold action button. */
function HoldButton({
  onDown,
  onUp,
  className,
  children,
  ariaLabel,
}: {
  onDown: () => void
  onUp?: () => void
  className?: string
  children: React.ReactNode
  ariaLabel: string
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={`pointer-events-auto flex items-center justify-center rounded-full border-2 border-white/25 text-white shadow-lg active:scale-95 ${className ?? ""}`}
      onTouchStart={(e) => {
        e.preventDefault()
        onDown()
      }}
      onTouchEnd={(e) => {
        e.preventDefault()
        onUp?.()
      }}
      onTouchCancel={() => onUp?.()}
    >
      {children}
    </button>
  )
}

export function MobileControls() {
  const eat = useGame((s) => s.eat)
  const drink = useGame((s) => s.drink)

  return (
    <div dir="ltr" className="pointer-events-none absolute inset-0 z-20 select-none">
      <LookPad />

      {/* joystick bottom-left */}
      <div className="absolute bottom-28 left-5">
        <Joystick />
      </div>

      {/* action buttons bottom-right */}
      <div className="absolute bottom-28 right-5 flex flex-col items-end gap-3">
        <div className="flex gap-3">
          <HoldButton
            ariaLabel="أكل"
            className="h-12 w-12 bg-orange-500/40"
            onDown={eat}
          >
            <Beef className="h-5 w-5" />
          </HoldButton>
          <HoldButton
            ariaLabel="شرب"
            className="h-12 w-12 bg-sky-500/40"
            onDown={drink}
          >
            <Droplets className="h-5 w-5" />
          </HoldButton>
        </div>
        <div className="flex items-end gap-3">
          <HoldButton
            ariaLabel="قفز"
            className="h-16 w-16 bg-white/15"
            onDown={() => (shared.mobile.jump = true)}
            onUp={() => (shared.mobile.jump = false)}
          >
            <ChevronsUp className="h-7 w-7" />
          </HoldButton>
          <HoldButton
            ariaLabel="هجوم"
            className="h-20 w-20 bg-rose-500/50"
            onDown={() => (shared.mobile.attack = true)}
            onUp={() => (shared.mobile.attack = false)}
          >
            <Swords className="h-9 w-9" />
          </HoldButton>
        </div>
      </div>

      {/* sprint toggle, above the joystick */}
      <div className="absolute bottom-[17rem] left-5">
        <HoldButton
          ariaLabel="جري"
          className="h-12 w-12 bg-emerald-500/40"
          onDown={() => (shared.mobile.sprint = true)}
          onUp={() => (shared.mobile.sprint = false)}
        >
          <Zap className="h-5 w-5" />
        </HoldButton>
      </div>
    </div>
  )
}
