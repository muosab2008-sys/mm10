export type WeaponKind = "melee" | "ranged"

export type Weapon = {
  id: string
  name: string // Arabic display name
  kind: WeaponKind
  damage: number
  range: number
  cooldown: number // seconds between attacks
  color: string
  accent: string
  ammoPerHit?: number
}

export const WEAPONS: Weapon[] = [
  {
    id: "sword",
    name: "سيف",
    kind: "melee",
    damage: 42,
    range: 3.2,
    cooldown: 0.4,
    color: "#c7ccd1",
    accent: "#8a5a2b",
  },
  {
    id: "axe",
    name: "فأس",
    kind: "melee",
    damage: 60,
    range: 2.8,
    cooldown: 0.7,
    color: "#9aa0a6",
    accent: "#6b4a2b",
  },
  {
    id: "spear",
    name: "رمح",
    kind: "melee",
    damage: 48,
    range: 4.2,
    cooldown: 0.55,
    color: "#b0854d",
    accent: "#d9dde1",
  },
  {
    id: "bow",
    name: "قوس",
    kind: "ranged",
    damage: 38,
    range: 40,
    cooldown: 0.7,
    color: "#8a5a2b",
    accent: "#e8e2d0",
    ammoPerHit: 1,
  },
  {
    id: "pistol",
    name: "مسدس",
    kind: "ranged",
    damage: 65,
    range: 45,
    cooldown: 0.45,
    color: "#3b3f45",
    accent: "#c7ccd1",
    ammoPerHit: 1,
  },
]
