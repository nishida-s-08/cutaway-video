// An air cylinder, cut open. Every part of the cylinder comes from an STL file: make-part.mjs writes it, import-stl.mjs cuts it into parts.js.
// Only the stand, the air pipe and the air itself are built here. Lengths are in the file's millimetres, mm() turns them into heights in the picture
import * as THREE from 'three'
import { look, roundBox, turned } from './studio.js'
import { place } from './parts-in-scene.js'
import data from './parts.js'
const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v) }, mix = (a, b, k) => a + (b - a) * k
const rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x) }

export const studio = { center: [0, 2.6, 0], radius: 9, sun: { from: [-5, 9, 8], power: 3, size: 0.1 }, room: { wall: '#4a4b48' } }
const k = data.scale, FLOOR = -135, mm = (v) => (v - FLOOR) * k
// What the file says: the piston starts at -52, the bottom cap ends at -55, the bore is 25 in radius, the spring runs from -29.6 to 52.6
const PISTON = -52, CAP = -54.9, BORE = 24.6, SPRING = [-29.6, 52.6], STROKE = 52, HOLE = 5.8
const PIPE = { y: -108, r: 5, wall: 7.5, end: -260 }, POST = 15
// The camera, one row per scene: x and y of the picture's centre, height of the picture, turn, tilt (degrees)
const SHOT = { ask: [0, 2.7, 8, 28, 12], in: [-0.1, 0.95, 4.4, 10, 7], push: [0, 2.3, 7.2, 12, 6], rings: [0, 2.85, 2.5, 16, 14], back: [0, 2.6, 8.2, 20, 10] }

export default function build({ scene, cam, at, times }) {
  cam.fov = 28; cam.updateProjectionMatrix()
  const add = (g, m, x = 0, y = 0, z = 0, p = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o }
  const group = (p = scene, y = 0) => { const g = new THREE.Group(); g.position.y = y; p.add(g); return g }
  for (let i = 0; i < 15; i++) add(roundBox(1.96, 0.4, 26, 0.03), look.wood(new THREE.Color().setHSL(0.07, 0.32, 0.17 + (i * 7 % 5) * 0.012), { along: 'z' }), (i - 7) * 2, -0.21, -4)
  for (let i = 0; i < 16; i++) add(roundBox(1.96, 16, 0.3, 0.05), look.matte(new THREE.Color().setHSL(0.45, 0.14, 0.27 + (i * 5 % 4) * 0.008)), (i - 7.5) * 2, 8, -7)

  // The parts from the file. The import put the middle of the file at y = 0
  const lift = (data.middle[1] - FLOOR) * k, front = group(), still = group(scene, lift), stillFront = group(front, lift), moving = group(), spring = group(), springFront = group(front)
  const cap = look.painted('#c9502e'), tube = look.painted('#8b979b'), bolt = look.steel(), sawn = (c) => look.milled(c, { bump: 0.002, colour: 0.03 }), capCut = sawn('#f2f0ea'), tubeCut = sawn('#a3adb0'), standCut = sawn('#93a0a4'), steel = look.steel(), rubber = look.matte('#17191a'), coil = look.painted('#e0a21c'), coilCut = look.milled('#f0d48a')
  const P = data.parts, use = (ids, skin, cut, back, frontGroup) => ids.forEach((i) => place(P[i], { skin, cut, back, front: frontGroup }))
  // The piston and its rings stay whole, so the rings can be seen going round. Everything around them is cut
  use([0], steel, steel, moving, moving); use([9, 10], rubber, rubber, moving, moving)
  use([1], tube, tubeCut, still, stillFront); use([2], coil, coilCut, spring, springFront); use([3, 4], cap, capCut, still, stillFront)
  use(P.map((p) => p.id).filter((i) => ![0, 1, 2, 3, 4, 9, 10].includes(i)), bolt, tubeCut, still, stillFront)

  // The stand, with the way in for the air: a slab as deep as the hole, and a solid block behind it
  const stand = look.painted('#3c474b'), s = new THREE.Shape(), V = (x, y) => [x * k, mm(y)]
  for (const [i, p] of [V(-POST, -125), V(POST, -125), V(POST, -77.1), V(HOLE, -77.1), V(HOLE, PIPE.y - PIPE.r), V(-POST, PIPE.y - PIPE.r)].entries()) i ? s.lineTo(...p) : s.moveTo(...p)
  const s2 = new THREE.Shape(); for (const [i, p] of [V(-POST, PIPE.y + PIPE.r), V(-HOLE, PIPE.y + PIPE.r), V(-HOLE, -77.1), V(-POST, -77.1)].entries()) i ? s2.lineTo(...p) : s2.moveTo(...p)
  const slab = new THREE.ExtrudeGeometry([s, s2], { depth: HOLE * k, bevelEnabled: false }), block = roundBox(2 * POST * k, 47.9 * k, (POST - HOLE) * k, 0.02), face = new THREE.ShapeGeometry([s, s2])
  add(slab, stand, 0, 0, -HOLE * k); add(slab, stand, 0, 0, 0, front); add(face, standCut, 0, 0, 0.002); for (const [z, p] of [[-1, scene], [1, front]]) add(block, stand, 0, mm(-101.05), z * (POST + HOLE) / 2 * k, p)
  add(roundBox(96 * k, 10 * k, 60 * k, 0.03), stand, 0, mm(-130), 0)
  const L = PIPE.end + POST, wall = [[PIPE.r * k, 0], [PIPE.wall * k, 0], [PIPE.wall * k, -L * k], [PIPE.r * k, -L * k]], brass = look.brass(), pipe = (half, p) => { const o = add(turned(wall, { half, bevel: 0.005 }), brass, -POST * k, mm(PIPE.y), 0, p); o.rotation.z = Math.PI / 2 }
  pipe('back', scene); pipe('front', front)

  // The air: a thin sheet on the cut and specks that travel with it. One number, how far it has come, moves them all
  const sheet = new THREE.MeshBasicMaterial({ color: '#58b9e6', transparent: true, opacity: 0.55, depthWrite: false }), flat = (z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sheet); o.position.z = z; o.renderOrder = 2; scene.add(o); return o }, fit = (o, x0, x1, y0, y1) => { o.visible = x1 > x0 && y1 > y0; o.scale.set((x1 - x0) * k, (y1 - y0) * k, 1); o.position.x = (x0 + x1) / 2 * k; o.position.y = mm((y0 + y1) / 2) }
  const inPipe = flat(0.004), inPost = flat(0.004), inBore = flat(0.004), N = 420, dot = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 1.25, 1.4) }), N); dot.frustumCulled = false; scene.add(dot)
  const M = new THREE.Matrix4(), LEVEL = PIPE.end, across = -LEVEL - HOLE, up = CAP - PIPE.y, WAY = across + up // the way in: along the pipe, then up to the cap

  const go = (t) => { let i = times.findIndex((v) => t < v.to); if (i < 0) i = times.length - 1; const b = SHOT[times[i].scene], a = SHOT[times[Math.max(0, i - 1)].scene], q = ease((t - times[i].from) / 1.2)
    const [x, y, h, turn, tilt] = a.map((v, n) => mix(v, b[n], q)), d = h / 2 / Math.tan(cam.fov * Math.PI / 360), w = (turn + 1.5 * Math.sin(t * 0.4)) * Math.PI / 180, e = tilt * Math.PI / 180
    cam.position.set(x + d * Math.sin(w) * Math.cos(e), y + d * Math.sin(e), d * Math.cos(w) * Math.cos(e)); cam.lookAt(x, y, 0); return d }
  return (t) => {
    const open = ease((t - at.in.from) / 1.1); front.position.set(6 * open * open, 0, 4 * open); front.visible = open < 1
    // in the first scene the rod goes up and down once; then the air drives it
    const a = at.ask, len = a.to - a.from, first = ease((t - a.from - 0.2) / (len * 0.35)) - ease((t - a.from - len * 0.58) / (len * 0.36)), rise = ease((t - at.push.from - 0.9) / 1.9), fall = ease((t - at.back.from - 1.3) / 1.5), q = first + rise - fall, s = STROKE * q
    moving.position.y = lift + s * k
    const squeeze = (SPRING[1] - SPRING[0] - s) / (SPRING[1] - SPRING[0]); for (const g of [spring, springFront]) { g.scale.y = squeeze; g.position.y = mm(SPRING[1]) - (SPRING[1] - data.middle[1]) * k * squeeze }
    const come = ease((t - at.in.from - 1.1) / 1.6), tip = PISTON + s, far = come * (WAY + 3), show = open > 0
    fit(inPipe, LEVEL, Math.min(LEVEL + far, HOLE), PIPE.y - PIPE.r, PIPE.y + PIPE.r); fit(inPost, -HOLE, HOLE, PIPE.y + PIPE.r, Math.min(PIPE.y + far - across, CAP)); fit(inBore, -BORE, BORE, CAP, far > WAY ? tip : CAP)
    for (const o of [inPipe, inPost, inBore]) o.visible &&= show
    sheet.opacity = 0.55 - 0.4 * fall; const flow = 330 * (rise - fall)
    for (let i = 0; i < N; i++) { let x, y, on = show && rnd(i + 77) > 0.8 * fall; const j = (n) => 0.8 * Math.sin(t * (3 + rnd(i + n) * 4) + 9 * rnd(i + n + 50))
      if (i < 170) { const w = (((rnd(i) * WAY + flow) % WAY) + WAY) % WAY, side = (rnd(i + 900) * 2 - 1) * 4; on &&= w < far; if (w < across) { x = LEVEL + w; y = PIPE.y + side } else { x = side; y = PIPE.y + w - across } }
      else { x = (rnd(i) * 2 - 1) * (BORE - 2); y = CAP + 1.4 + (STROKE + 1) * rnd(i + 400); on &&= far > WAY && y < tip - 1.2 }
      M.makeScale(...Array(3).fill(on ? 0.012 : 0)); M.setPosition((x + j(1)) * k, mm(y + j(2) * 0.6), 0.02); dot.setMatrixAt(i, M) }
    dot.instanceMatrix.needsUpdate = true; const d = go(t); return { focus: d, aperture: d * 0.007 }
  }
}
