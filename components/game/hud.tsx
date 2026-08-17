"use client"

import { Heart, Beef, Droplets, Skull, Sun, Moon } from "lucide-react"
import { useGame } from "@/lib/store"
import { WEAPONS } from "@/lib/weapons"

function StatBar({
  icon,
  value,
  color,
  label,
}: {
  icon: React.ReactNode
  value: number
  color: string
  label: string
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-black/50 text-white">{icon}</div>
      <div className="w-40">
        <div className="mb-0.5 flex justify-between text-[11px] font-medium text-white/80">
          <span>{label}</span>
          <span>{Math.round(value)}</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-black/50">
          <div className="h-full rounded-full transition-all duration-200" style={{ width: `${value}%`, background: color }} />
        </div>
      </div>
    </div>
  )
}

export function Hud() {
  const { health, hunger, thirst, selectedSlot, food, water, arrows, ammo, kills, dayCount, isNight, timeSurvived, toasts, setSlot } =
    useGame()

  const mins = Math.floor(timeSurvived / 60)
  const secs = Math.floor(timeSurvived % 60)

  return (
    <div dir="rtl" className="pointer-events-none absolute inset-0 select-none font-sans">
      {/* crosshair */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="relative h-5 w-5">
          <span className="absolute left-1/2 top-0 h-2 w-0.5 -translate-x-1/2 bg-white/80" />
          <span className="absolute bottom-0 left-1/2 h-2 w-0.5 -translate-x-1/2 bg-white/80" />
          <span className="absolute left-0 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-white/80" />
          <span className="absolute right-0 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-white/80" />
        </div>
      </div>

      {/* top bar: day/time/kills */}
      <div className="absolute right-4 top-4 flex items-center gap-3 rounded-xl bg-black/45 px-4 py-2 text-white backdrop-blur-sm">
        <div className="flex items-center gap-1.5 text-sm font-semibold">
          {isNight ? <Moon className="h-4 w-4 text-sky-300" /> : <Sun className="h-4 w-4 text-amber-300" />}
          <span>اليوم {dayCount}</span>
        </div>
        <div className="h-4 w-px bg-white/25" />
        <span className="tabular-nums text-sm">
          {mins}:{secs.toString().padStart(2, "0")}
        </span>
        <div className="h-4 w-px bg-white/25" />
        <div className="flex items-center gap-1.5 text-sm font-semibold">
          <Skull className="h-4 w-4 text-rose-400" />
          <span>{kills}</span>
        </div>
      </div>

      {/* toasts */}
      <div className="absolute left-1/2 top-20 flex -translate-x-1/2 flex-col items-center gap-1.5">
        {toasts.map((t) => (
          <div key={t.id} className="rounded-lg bg-black/60 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-sm">
            {t.text}
          </div>
        ))}
      </div>

      {/* stats bottom-right */}
      <div className="absolute bottom-5 right-4 flex flex-col gap-2">
        <StatBar icon={<Heart className="h-4 w-4" />} value={health} color="#e0384f" label="الصحة" />
        <StatBar icon={<Beef className="h-4 w-4" />} value={hunger} color="#e08a2b" label="الجوع" />
        <StatBar icon={<Droplets className="h-4 w-4" />} value={thirst} color="#2f9ec4" label="العطش" />
      </div>

      {/* hotbar bottom-center */}
      <div className="pointer-events-auto absolute bottom-5 left-1/2 z-30 -translate-x-1/2">
        <div className="flex gap-1.5 rounded-2xl bg-black/45 p-1.5 backdrop-blur-sm">
          {WEAPONS.map((w, i) => {
            const selected = i === selectedSlot
            const ammoText = w.id === "bow" ? arrows : w.id === "pistol" ? ammo : null
            return (
              <button
                key={w.id}
                type="button"
                aria-label={w.name}
                onPointerDown={(e) => {
                  e.preventDefault()
                  setSlot(i)
                }}
                className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-xl border-2 transition-colors sm:h-16 sm:w-16 ${
                  selected ? "border-amber-400 bg-amber-400/20" : "border-white/10 bg-black/30"
                }`}
              >
                <span className="absolute right-1.5 top-1 text-[10px] font-bold text-white/50">{i + 1}</span>
                <span className="text-sm font-bold text-white">{w.name}</span>
                {ammoText !== null ? (
                  <span className="text-[10px] font-medium text-white/70">{ammoText}</span>
                ) : (
                  <span className="text-[10px] font-medium text-white/40">قوة {w.damage}</span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* inventory bottom-left */}
      <div className="absolute bottom-5 left-4 flex flex-col gap-2 text-white">
        <div className="flex items-center gap-2 rounded-lg bg-black/45 px-3 py-1.5 text-sm backdrop-blur-sm">
          <Beef className="h-4 w-4 text-orange-300" />
          <span className="font-semibold">{food}</span>
          <span className="text-white/60">طعام (F)</span>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-black/45 px-3 py-1.5 text-sm backdrop-blur-sm">
          <Droplets className="h-4 w-4 text-sky-300" />
          <span className="font-semibold">{water}</span>
          <span className="text-white/60">ماء (R)</span>
        </div>
      </div>
    </div>
  )
}
