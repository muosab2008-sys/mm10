"use client"

import { create } from "zustand"

export type Phase = "menu" | "playing" | "dead"

type Toast = { id: number; text: string }

type GameState = {
  phase: Phase
  health: number
  hunger: number
  thirst: number
  selectedSlot: number
  food: number
  water: number
  arrows: number
  ammo: number
  kills: number
  timeSurvived: number // seconds
  dayCount: number
  isNight: boolean
  toasts: Toast[]

  start: () => void
  reset: () => void
  damage: (amount: number) => void
  heal: (amount: number) => void
  setSlot: (slot: number) => void
  eat: () => void
  drink: () => void
  addFood: (n: number) => void
  addWater: (n: number) => void
  addKill: () => void
  useAmmo: (kind: "arrows" | "ammo") => boolean
  tick: (dt: number, night: boolean) => void
  toast: (text: string) => void
}

const START = {
  health: 100,
  hunger: 100,
  thirst: 100,
  selectedSlot: 0,
  food: 3,
  water: 3,
  arrows: 20,
  ammo: 12,
  kills: 0,
  timeSurvived: 0,
  dayCount: 1,
  isNight: false,
}

let toastId = 0

export const useGame = create<GameState>((set, get) => ({
  phase: "menu",
  ...START,
  toasts: [],

  start: () => set({ phase: "playing", ...START }),
  reset: () => set({ phase: "menu", ...START, toasts: [] }),

  damage: (amount) =>
    set((s) => {
      if (s.phase !== "playing") return s
      const health = Math.max(0, s.health - amount)
      return { health, phase: health <= 0 ? "dead" : s.phase }
    }),

  heal: (amount) => set((s) => ({ health: Math.min(100, s.health + amount) })),

  setSlot: (slot) => set({ selectedSlot: slot }),

  eat: () =>
    set((s) => {
      if (s.food <= 0) {
        get().toast("لا يوجد طعام!")
        return s
      }
      get().toast("أكلت طعامًا +30 جوع")
      return { food: s.food - 1, hunger: Math.min(100, s.hunger + 30), health: Math.min(100, s.health + 8) }
    }),

  drink: () =>
    set((s) => {
      if (s.water <= 0) {
        get().toast("لا يوجد ماء!")
        return s
      }
      get().toast("شربت ماءً +35 عطش")
      return { water: s.water - 1, thirst: Math.min(100, s.thirst + 35) }
    }),

  addFood: (n) => set((s) => ({ food: s.food + n })),
  addWater: (n) => set((s) => ({ water: s.water + n })),
  addKill: () => set((s) => ({ kills: s.kills + 1 })),

  useAmmo: (kind) => {
    const s = get()
    if (s[kind] <= 0) {
      get().toast(kind === "arrows" ? "نفدت السهام!" : "نفدت الطلقات!")
      return false
    }
    set({ [kind]: s[kind] - 1 } as Partial<GameState>)
    return true
  },

  tick: (dt, night) =>
    set((s) => {
      if (s.phase !== "playing") return s
      const hunger = Math.max(0, s.hunger - dt * 0.55)
      const thirst = Math.max(0, s.thirst - dt * 0.8)
      let health = s.health
      // starvation / dehydration damage
      if (hunger <= 0) health -= dt * 2
      if (thirst <= 0) health -= dt * 3
      // slow regen when well fed & hydrated
      if (hunger > 60 && thirst > 60 && health < 100) health += dt * 1.5
      health = Math.max(0, Math.min(100, health))

      const timeSurvived = s.timeSurvived + dt
      // one full day = 120s
      const dayCount = Math.floor(timeSurvived / 120) + 1

      return {
        hunger,
        thirst,
        health,
        timeSurvived,
        dayCount,
        isNight: night,
        phase: health <= 0 ? "dead" : s.phase,
      }
    }),

  toast: (text) =>
    set((s) => {
      const id = ++toastId
      const toasts = [...s.toasts, { id, text }].slice(-4)
      setTimeout(() => {
        const cur = get().toasts.filter((t) => t.id !== id)
        set({ toasts: cur })
      }, 2200)
      return { toasts }
    }),
}))
