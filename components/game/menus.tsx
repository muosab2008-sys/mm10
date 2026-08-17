"use client"

import { Button } from "@/components/ui/button"
import { useGame } from "@/lib/store"
import { WEAPONS } from "@/lib/weapons"
import { Swords, Apple, Home, Skull, Gamepad2 } from "lucide-react"

export function StartMenu({ touch = false }: { touch?: boolean }) {
  const start = useGame((s) => s.start)
  return (
    <div
      dir="rtl"
      className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-[#0b1e3a] via-[#123a2e] to-[#0b1e3a] font-sans"
    >
      <div className="mx-4 w-full max-w-lg rounded-3xl border border-white/10 bg-black/40 p-8 text-center text-white shadow-2xl backdrop-blur-md">
        <div className="mb-3 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
            <Gamepad2 className="h-9 w-9" />
          </div>
        </div>
        <h1 className="text-balance text-4xl font-black tracking-tight">الناجي الأخير</h1>
        <p className="mt-2 text-pretty text-sm text-white/60">
          لعبة بقاء ثلاثية الأبعاد بأسلوب ماين كرافت. انجُ من الزومبي، دبّر طعامك وماءك، وابقَ حيًّا أطول وقت ممكن.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-white/5 p-3">
            <Swords className="mx-auto mb-1 h-5 w-5 text-amber-300" />
            <span className="text-white/70">{WEAPONS.length} أسلحة</span>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <Apple className="mx-auto mb-1 h-5 w-5 text-rose-300" />
            <span className="text-white/70">طعام وشراب</span>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <Home className="mx-auto mb-1 h-5 w-5 text-sky-300" />
            <span className="text-white/70">منازل وعالم مفتوح</span>
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-white/5 p-4 text-right text-xs leading-relaxed text-white/70">
          <p className="mb-1 font-bold text-white/90">التحكم:</p>
          {touch ? (
            <>
              <p>الحركة: العصا اليسرى · النظر: اسحب على يمين الشاشة</p>
              <p>الهجوم: زر السيف · القفز: زر السهم · الجري: زر البرق</p>
              <p>تبديل السلاح: اضغط على شريط الأسلحة بالأسفل</p>
              <p>الأكل والشرب: أزرار اللحم والماء · التقاط: تلقائي</p>
            </>
          ) : (
            <>
              <p>الحركة: W A S D · القفز: مسافة · الجري: Shift</p>
              <p>النظر: تحريك الفأرة · الهجوم: زر الفأرة الأيسر</p>
              <p>تبديل السلاح: مفاتيح 1 - 5</p>
              <p>الأكل: F · الشرب: R · التقاط: تلقائي عند الاقتراب</p>
            </>
          )}
        </div>

        <Button
          onClick={start}
          size="lg"
          className="mt-6 w-full bg-emerald-500 text-base font-bold text-white hover:bg-emerald-600"
        >
          ابدأ اللعب
        </Button>
        {!touch && (
          <p className="mt-3 text-xs text-white/40">انقر على الشاشة بعد البدء لتفعيل التحكم بالفأرة</p>
        )}
      </div>
    </div>
  )
}

export function DeathScreen() {
  const { reset, kills, timeSurvived, dayCount } = useGame()
  const mins = Math.floor(timeSurvived / 60)
  const secs = Math.floor(timeSurvived % 60)
  return (
    <div dir="rtl" className="absolute inset-0 flex items-center justify-center bg-black/70 font-sans backdrop-blur-sm">
      <div className="mx-4 w-full max-w-md rounded-3xl border border-rose-500/30 bg-black/60 p-8 text-center text-white shadow-2xl">
        <div className="mb-3 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400">
            <Skull className="h-9 w-9" />
          </div>
        </div>
        <h2 className="text-3xl font-black">لقد مُت!</h2>
        <p className="mt-1 text-sm text-white/60">لم تنجُ هذه المرة... حاول مجددًا.</p>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-2xl font-black text-amber-300">{kills}</div>
            <div className="text-xs text-white/60">قتلى</div>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-2xl font-black text-emerald-300">{dayCount}</div>
            <div className="text-xs text-white/60">أيام</div>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-2xl font-black text-sky-300 tabular-nums">
              {mins}:{secs.toString().padStart(2, "0")}
            </div>
            <div className="text-xs text-white/60">الوقت</div>
          </div>
        </div>

        <Button onClick={reset} size="lg" className="mt-6 w-full bg-emerald-500 text-base font-bold hover:bg-emerald-600">
          العب مرة أخرى
        </Button>
      </div>
    </div>
  )
}
