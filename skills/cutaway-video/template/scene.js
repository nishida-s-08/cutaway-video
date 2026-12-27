// A small example that runs: a jar on a bench, cut open, and a ball that drops into it. Replace all of it.
import * as THREE from 'three'
import { look, roundBox, turned, cutFace } from './studio.js'
const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v) }, mix = (a, b, k) => a + (b - a) * k

export const studio = { center: [0, 1.5, 0], radius: 9, sun: { from: [-5, 9, 7], power: 3.2, size: 0.1 } }

// The wall of the jar as a closed loop of [radius, height]: up the outside, down the inside
const JAR = [[0, 0], [1.3, 0], [1.6, 0.5], [1.6, 2.2], [1.25, 2.7], [1.35, 3], [1.18, 3], [1.08, 2.7], [1.42, 2.15], [1.42, 0.55], [1.2, 0.2], [0, 0.2]], FLOOR = 0.2, BALL = 0.55
// The camera, one row per scene: x and y of the picture's centre, height of the picture, turn, tilt (degrees)
const SHOT = { ask: [0, 0.8, 8, 24, 16], drop: [0, 0.9, 6.9, 8, 9] }

export default function build({ scene, cam, at, times }) {
  cam.fov = 28; cam.updateProjectionMatrix()
  const add = (g, m, x = 0, y = 0, z = 0, p = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o }
  for (let i = 0; i < 13; i++) add(roundBox(1.96, 0.4, 26, 0.03), look.wood(new THREE.Color().setHSL(0.07, 0.35, 0.16 + (i * 7 % 5) * 0.012), { along: 'z' }), (i - 6) * 2, -0.21, -4)
  for (let i = 0; i < 14; i++) add(roundBox(1.96, 14, 0.3, 0.05), look.matte(new THREE.Color().setHSL(0.11, 0.18, 0.3 + (i * 5 % 4) * 0.008)), (i - 6.5) * 2, 7, -7) // a wall, so that nothing ends in black
  add(turned(JAR, { half: 'back' }), look.painted('#2f6b73')); add(cutFace(JAR), look.matte('#e8dcc6')); const front = add(turned(JAR, { half: 'front' }), look.painted('#2f6b73'))
  const ball = add(new THREE.SphereGeometry(BALL, 64, 32), look.painted('#d8432a'), 0, 0, 0)

  const go = (t) => { let i = times.findIndex((v) => t < v.to); if (i < 0) i = times.length - 1; const b = SHOT[times[i].scene], a = SHOT[times[Math.max(0, i - 1)].scene], k = ease((t - times[i].from) / 1.2)
    const [x, y, h, turn, tilt] = a.map((v, n) => mix(v, b[n], k)), d = h / 2 / Math.tan(cam.fov * Math.PI / 360), q = (turn + 1.5 * Math.sin(t * 0.4)) * Math.PI / 180, e = tilt * Math.PI / 180
    cam.position.set(x + d * Math.sin(q) * Math.cos(e), y + d * Math.sin(e), d * Math.cos(q) * Math.cos(e)); cam.lookAt(x, y, 0); return d }
  return (t) => {
    const T = at.drop, open = ease((t - T.from) / 1.1); front.position.set(6 * open * open, 0, 4 * open); front.visible = open < 1
    const s = Math.max(0, t - T.from - 1.3), top = 4.6, low = FLOOR + BALL, fall = Math.sqrt(2 * (top - low) / 9.8); let y = top - 4.9 * s * s // falls, then bounces lower each time
    if (s > fall) { let v = 9.8 * fall * 0.45, r = s - fall; while (r > 2 * v / 9.8 && v > 0.05) { r -= 2 * v / 9.8; v *= 0.45 } y = v > 0.05 ? low + v * r - 4.9 * r * r : low }
    ball.position.y = y; const d = go(t); return { focus: d, aperture: d * 0.008 }
  }
}
