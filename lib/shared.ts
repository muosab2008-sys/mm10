import * as THREE from "three"

// Non-reactive realtime data shared across the game loop (avoids React re-renders per frame).
export const shared = {
  playerPos: new THREE.Vector3(0, 5, 0),
  playerAlive: true,
  // set by the weapon system when the player attacks; enemies/combat read it
  lastAttackTime: 0,
  // touch / mobile controls — written by the on-screen controls, read by the player loop
  mobile: {
    active: false, // true on touch devices; enables joystick + touch-look
    moveX: 0, // strafe axis, -1 (left) .. 1 (right)
    moveForward: 0, // forward axis, -1 (back) .. 1 (forward)
    lookX: 0, // accumulated horizontal look delta (pixels) to apply next frame
    lookY: 0, // accumulated vertical look delta (pixels) to apply next frame
    jump: false, // held while the jump button is pressed
    sprint: false, // held while the sprint button is pressed
    attack: false, // held while the attack button is pressed
  },
}
