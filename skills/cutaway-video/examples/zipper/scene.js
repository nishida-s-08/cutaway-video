import * as THREE from 'three'
import { look, worn, roundBox } from './studio.js'
const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v) }, mix = (a, b, k) => a + (b - a) * k
const rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x) }
const V2 = (x, y) => new THREE.Vector2(x, y)

/* The zipper in numbers. The slider stands still at the origin and the tape runs through it (y up, z to the viewer, z = 0 is the cut).
   A tape is a line that does not stretch: straight below the slider, bent out with radius R inside it. s = length along that line, 0 = where the bend starts.
   A tooth stands square on the line, n = distance from the line toward the other row. Teeth sit on the outside of the bend, so their tips fan open there. */
export const P = 0.7, W0 = 0.6, TIP = 0.86, HEEL = -0.26, R = 3, B = 0.1          // pitch, line to middle, tip, heel, bend radius, height of the bump
const HT = P / 4 - 0.008, D = 0.46                                                   // half thickness and half depth of a tooth
const A1 = 30 * Math.PI / 180, A2 = 9 * Math.PI / 180, S1 = R * A1, S2 = S1 + 0.9, R2 = 6, S3 = S2 + R2 * (A1 - A2)
export function path(s) {                                                            // right-hand tape: [x, y, lean]
  if (s <= 0) return [W0, s, 0]
  if (s <= S1) { const a = s / R; return [W0 + R * (1 - Math.cos(a)), R * Math.sin(a), a] }
  const x1 = W0 + R * (1 - Math.cos(A1)), y1 = R * Math.sin(A1)
  if (s <= S2) return [x1 + (s - S1) * Math.sin(A1), y1 + (s - S1) * Math.cos(A1), A1]
  const x2 = x1 + (S2 - S1) * Math.sin(A1), y2 = y1 + (S2 - S1) * Math.cos(A1), a = Math.max(A2, A1 - (s - S2) / R2)
  const x3 = x2 + R2 * (Math.cos(a) - Math.cos(A1)), y3 = y2 + R2 * (Math.sin(A1) - Math.sin(a)); if (s <= S3) return [x3, y3, a]
  return [x3 + (s - S3) * Math.sin(A2), y3 + (s - S3) * Math.cos(A2), A2]
}
const off = (s, n) => { const [x, y, a] = path(s); return [x - Math.cos(a) * n, y + Math.sin(a) * n] }   // a point n inward of the line
const cloth = (s, d) => { // a point d outward. Far from the teeth the cloth no longer turns with the line
  let [x, y, a] = path(s); const N = 14; for (let i = 0; i < N; i++) { const m = (i + 0.5) / N * d, k = m < 0.6 ? 1 : Math.exp((0.6 - m) / 0.35); x += Math.cos(a * k) * d / N; y -= Math.sin(a * k) * d / N } return [x, y, a] }

/* Outline of a tooth at depth z: a bump on top and a hollow below, both on the middle line n = W0 */
const hump = (n, w) => { const u = (n - W0) / w; return Math.abs(u) >= 1 ? 0 : (1 - u * u) ** 2 }
export function outline(z) {
  const q = Math.abs(z) >= 0.34 ? 0 : (1 - (z / 0.34) ** 2) ** 0.8, up = [], down = [], N = 90, r = 0.07
  for (let i = 0; i <= N; i++) {
    const n = mix(HEEL, TIP, (1 - Math.cos(i / N * Math.PI)) / 2 * 0.5 + i / N * 0.5), e = Math.min(n - HEEL, TIP - n), c = e < r ? r - Math.sqrt(Math.max(0, r * r - (r - e) ** 2)) : 0
    const neck = 0.045 * ease((n + 0.04) / 0.16) * ease((0.4 - n) / 0.16), taper = 0.03 * ease((n - W0 - 0.12) / (TIP - W0 - 0.12)), h = HT - c - neck - taper
    up.push([n, h + B * hump(n, 0.19) * q]); down.push([n, -h + (B + 0.012) * hump(n, 0.21) * q])
  }
  return [...down, ...up.reverse()] // counter-clockwise
}
function toothGeometry(mirror, side) { // half a tooth, from the cut (z = 0) to side * D
  const zs = [0, 0.05, 0.1, 0.16, 0.22, 0.28, 0.34, D - 0.05, D - 0.015, D], inset = [0, 0, 0, 0, 0, 0, 0, 0, 0.015, 0.05]
  const pos = [], idx = [], cut = [], m = mirror ? -1 : 1
  const rings = zs.map((z, j) => { const o = outline(z), M = o.length; return o.map(([x, y], i) => { const a = o[(i + M - 1) % M], b = o[(i + 1) % M], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [x - ty / l * inset[j], y + tx / l * inset[j], z] }) })
  const M = rings[0].length, put = (r) => { const at = pos.length / 3; r.forEach(([x, y, z]) => pos.push(x * m, y, z * side)); return at }, flip = m * side < 0
  const tri = (l, a, b, c) => l.push(...(flip ? [a, c, b] : [a, b, c])), st = rings.map(put)
  for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i < M; i++) { const k = (i + 1) % M; tri(idx, st[j] + i, st[j] + k, st[j + 1] + i); tri(idx, st[j] + k, st[j + 1] + k, st[j + 1] + i) }
  const cap = (r, l, front) => { const at = put(r); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(r.map(([x, y]) => V2(x, y)), [])) front ? tri(l, at + a, at + b, at + c) : tri(l, at + a, at + c, at + b) }
  cap(rings.at(-1), idx, true)
  const o0 = rings[0], core = o0.map(([x, y], i) => { const a = o0[(i + M - 1) % M], b = o0[(i + 1) % M], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [x - ty / l * 0.013, y + tx / l * 0.013, 0] })
  const e0 = put(o0), e1 = put(core); for (let i = 0; i < M; i++) { const k = (i + 1) % M; tri(idx, e0 + i, e1 + i, e0 + k); tri(idx, e0 + k, e1 + i, e1 + k) }
  cap(core, cut, false)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex([...idx, ...cut]); g.addGroup(0, idx.length, 0); g.addGroup(idx.length, cut.length, 1); g.computeVertexNormals(); return g
}

export const studio = { center: [0, 1, 0], radius: 11, shadow: 3072, sun: { from: [-7, 8, 11], power: 3.3, size: 0.1 }, sky: { power: 2.5 }, exposure: 1.16, room: { wall: '#4a4742' },
  boxes: [[-6, 5, 6, 6, 8, 8], [8, 3, 5, 3, 9, 5], [0, 10, 2, 9, 6, 4], [0, 1, 14, 9, 5, 1.5], [0, -8, 9, 12, 5, 3.2], [0, 9, -4, 12, 5, 4]] }

function weave(kind) { // cloth drawn thread by thread, repeats without a seam
  const N = 512, c = Object.assign(document.createElement('canvas'), { width: N, height: N }), h = c.cloneNode(), g = c.getContext('2d'), hg = h.getContext('2d'), I = g.createImageData(N, N), J = hg.createImageData(N, N)
  const T = 32, px = N / T, pal = { denim: [[38, 58, 92], [118, 136, 160]], tape: [[44, 48, 58], [66, 72, 84]], knit: [[214, 200, 176], [226, 214, 192]] }[kind]
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = Math.floor(x / px), j = Math.floor(y / px), warp = kind === 'denim' ? (i + j) % 4 !== 0 : kind === 'tape' ? (Math.floor(i / 2) % 2 ? i + j : i - j + T) % 4 < 2 : i % 2 === 0
    const fx = (x % px) / px - 0.5, fy = (y % px) / px - 0.5, round = 1 - (warp ? fx * fx * 2.6 + fy * fy * 0.8 : fy * fy * 2.6 + fx * fx * 0.8)
    const v = 0.78 + 0.36 * (warp ? rnd(i + 1) * 0.6 + rnd(i * 37 + (j >> 2) + 5) * 0.4 : rnd(j + 90)) * 1 + (rnd(x * 7 + y * 131) - 0.5) * 0.08, col = pal[warp ? 0 : 1], k = (y * N + x) * 4
    for (let q = 0; q < 3; q++) { I.data[k + q] = col[q] * v * (0.45 + 0.55 * round); J.data[k + q] = 255 * round * (0.8 + 0.2 * v) } I.data[k + 3] = J.data[k + 3] = 255
  }
  g.putImageData(I, 0, 0); hg.putImageData(J, 0, 0)
  return [c, h].map((e, i) => { const t = new THREE.CanvasTexture(e); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (!i) t.colorSpace = THREE.SRGBColorSpace; return t })
}

export default function build({ scene: s, cam, at }) {
  cam.fov = 28; cam.updateProjectionMatrix()
  const solid = (o) => { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o }
  const add = (g, m, x = 0, y = 0, z = 0, p = s) => { const o = solid(new THREE.Mesh(g, m)); o.position.set(x, y, z); p.add(o); return o }
  const slab = (pts, z0, z1, m, p, b = 0.03, holes = []) => { const sh = new THREE.Shape(pts.map((v) => V2(...v))); sh.holes.push(...holes); return add(new THREE.ExtrudeGeometry(sh, { depth: z1 - z0 - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 32 }), m, 0, 0, z0 + b, p) }
  const flipX = (pts) => pts.map(([x, y]) => [-x, y]).reverse()
  const cover = new THREE.Group(); s.add(cover) // everything in front of the cut

  // Cloth: the picture on it moves with the tape, the shape stays with the slider
  const moving = [], fabric = (kind, tile, bump) => { const [map, bumpMap] = weave(kind); for (const t of [map, bumpMap]) { t.userData = { tile }; moving.push(t) } return new THREE.MeshPhysicalMaterial({ map, bumpMap, bumpScale: bump, roughness: 0.95, side: THREE.DoubleSide, sheen: 0.3, sheenRoughness: 0.6 }) }
  const strip = (side, prof, m, tile, wave = 0) => { // prof: [distance outward, z]
    const pos = [], uv = [], idx = [], N = 220, M = prof.length
    for (let j = 0; j <= N; j++) { const q = mix(-13, 15, j / N); prof.forEach(([d, z], i) => { const [x, y] = cloth(q, d), w = wave * ease((d - 1.8) / 2.5); pos.push(side * x, y, z + w * (Math.sin(q * 0.55 + d * 0.8 + side) * 0.5 + Math.sin(d * 1.9 - q * 0.23) * 0.5)); uv.push(d / tile, q / tile); if (i && j) { const a = (j - 1) * M + i - 1, b = a + 1, c = a + M, e = c + 1; idx.push(...(side > 0 ? [a, b, c, b, e, c] : [a, c, b, b, c, e])) } }) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return add(g, m) }
  const tapeM = fabric('tape', 0.9, 1.5), denimM = fabric('denim', 1.5, 2.5), knitM = fabric('knit', 2.2, 5)
  const line = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))
  const FOLD = 0.92, fold = [...line(0, 1, 8).map((k) => [FOLD + 0.09 - 0.09 * Math.sin(k * Math.PI), 0.0 + 0.09 - 0.09 * Math.cos(k * Math.PI)]), ...line(FOLD + 0.2, 9, 60).map((d) => [d, 0.18])]
  for (const side of [-1, 1]) { strip(side, [...line(0, 1, 14).map((k) => [-0.17 + 0.07 * Math.cos(k * 5.2 + 3.9), -0.09 + 0.07 * Math.sin(k * 5.2 + 3.9)]).reverse(), ...line(-0.08, 1.6, 12).map((d) => [d, -0.02])], tapeM, 0.9); strip(side, fold, denimM, 1.5, 0.35) }
  strip(-1, [[-1.98, -1.12], [-2.02, -1.06], [-1.98, -1.0], ...line(-1.9, 1.6, 12).map((d) => [d, -1.0])], denimM, 1.5) // the flap behind the teeth
  const shirt = add(new THREE.PlaneGeometry(30, 34, 1, 1), knitM, 0, 1, -1.9); { const uv = shirt.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 30 / 2.2, uv.getY(i) * 34 / 2.2) }

  // Teeth. Outside brass, the cut faces red and blue so the two rows can be told apart
  const brass = look.brass('#d9ae5c', { roughness: 0.34 }), red = look.anodised('#e8431c', { metalness: 0.35, roughness: 0.45 }), blue = look.anodised('#1aa3bd', { metalness: 0.35, roughness: 0.45 })
  const COUNT = 40, rows = []
  for (const side of [-1, 1]) for (const z of [-1, 1]) { const o = solid(new THREE.InstancedMesh(toothGeometry(side > 0, z), [brass, side > 0 ? blue : red], COUNT)); o.userData = { side }; (z > 0 ? cover : s).add(o); rows.push(o) }
  // Seams
  const thread = look.matte('#d98a3a', { roughness: 0.7 }), stitches = []
  for (const side of [-1, 1]) for (const d of [1.22, 1.52]) { const o = solid(new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.035, 0.24, 6, 12), thread, 64)); o.userData = { side, d }; s.add(o); stitches.push(o) }

  // The slider. Walls and wedge are the tooth's own track, moved out by a hair
  const YB = -1.75, YT = 2.4, GAP = 0.025, CUT = 0.1, shell = look.steel('#c3c7ca', { roughness: 0.3 }), cut = look.milled('#d5d9da', { roughness: 0.5 }), floor = look.milled('#7d858a', { roughness: 0.55 })
  const edge = (n, y0, y1) => line(-3, 4.5, 300).map((q) => off(q, n)).filter(([, y]) => y > y0 && y < y1)
  const round = (pts, r) => { const o = [], M = pts.length; pts.forEach((p, i) => { if (!p[2]) return o.push(p); const a = pts[(i + M - 1) % M], b = pts[(i + 1) % M], to = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [mix(p[0], q[0], r / l), mix(p[1], q[1], r / l)] }, u = to(a), v = to(b); for (const k of line(0, 1, 8)) o.push([mix(mix(u[0], p[0], k), mix(p[0], v[0], k), k), mix(mix(u[1], p[1], k), mix(p[1], v[1], k), k)]) }); return o }
  const OUT = HEEL - 0.36, right = edge(OUT, YB + 0.32, YT - 0.32), bx = off(-1, OUT)[0], tx = right.at(-1)[0] + 0.15
  const plate = round([[-bx, YB, 1], [bx, YB, 1], ...right, [tx, YT, 1], [-tx, YT, 1], ...flipX(right)], 0.28)
  const w0 = edge(HEEL - GAP, YB + 0.17, YT - 0.2), w1 = edge(OUT + 0.05, YB + 0.17, YT - 0.32), wall = [...w1, ...w0.reverse()]
  const we = edge(TIP + GAP, -1, YT - 0.12).filter(([x]) => x > 0.05), wedge = [...line(-1, 1, 10).slice(1, -1).map((k) => [we[0][0] * Math.sin(k * Math.PI / 2), we[0][1] - we[0][0] * Math.cos(k * Math.PI / 2)]), ...we, ...flipX(we)]
  const body = [cut, shell]
  slab(plate, -0.8, -0.5, [floor, shell], s, 0.05); slab(plate, 0.5, 0.76, shell, cover, 0.08)
  { // a pressed, slightly domed panel: a flat sheet would reflect one grey
    const r1 = edge(OUT + 0.13, YB + 0.02, YT - 0.02), half = (y) => { let b = r1.at(-1); for (let i = 1; i < r1.length; i++) if (r1[i][1] >= y) { const p = r1[i - 1], q = r1[i]; b = [mix(p[0], q[0], clamp((y - p[1]) / (q[1] - p[1])))]; break } const e = Math.min(y - YB - 0.14, YT - 0.14 - y), c = 0.2; return b[0] - (e < c ? c - Math.sqrt(Math.max(0, c * c - (c - e) ** 2)) : 0) }
    const pos = [], idx = [], NY = 160, NX = 60, dome = (d) => 0.745 + 0.09 * Math.sqrt(1 - (1 - clamp(d / 0.09)) ** 2) + 0.13 * (1 - (1 - clamp(d / 0.95)) ** 2)
    for (let j = 0; j <= NY; j++) { const y = mix(YB + 0.14, YT - 0.14, (1 - Math.cos(j / NY * Math.PI)) / 2), h = half(y), e = Math.min(y - YB - 0.14, YT - 0.14 - y); for (let i = 0; i <= NX; i++) { const x = -h * Math.cos(i / NX * Math.PI), d1 = h - Math.abs(x), d = -Math.log(Math.exp(-d1 / 0.05) + Math.exp(-e / 0.05)) * 0.05; pos.push(x, y, dome(Math.max(0, d))); if (i && j) { const q = (j - 1) * (NX + 1) + i - 1; idx.push(q, q + 1, q + NX + 1, q + 1, q + NX + 2, q + NX + 1) } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, shell, 0, 0, 0, cover) }
  for (const w of [wall, flipX(wall)]) { slab(w, -0.52, -0.05, shell, s, 0.02); slab(w, 0, CUT, body, s, 0.02); slab(w, CUT + 0.005, 0.52, shell, cover, 0.02) }
  slab(wedge, -0.52, CUT, body, s, 0.02); slab(wedge, CUT + 0.005, 0.52, shell, cover, 0.02)

  // Bridge, tab and the cord that pulls it
  const arch = new THREE.Shape(); arch.moveTo(-0.95, 0); arch.quadraticCurveTo(-0.95, 0.62, -0.3, 0.62); arch.lineTo(0.5, 0.62); arch.quadraticCurveTo(1.05, 0.62, 1.05, 0); arch.lineTo(0.8, 0); arch.quadraticCurveTo(0.8, 0.4, 0.45, 0.4); arch.lineTo(-0.3, 0.4); arch.quadraticCurveTo(-0.7, 0.4, -0.7, 0); arch.closePath()
  const ag = new THREE.ExtrudeGeometry(arch, { depth: 0.3, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelOffset: -0.04, bevelSegments: 4, curveSegments: 80 }); ag.translate(0, 0, -0.15).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)))
  add(ag, shell, 0, 0.3, 0.88, cover); for (const y of [-0.525, 1.225]) add(roundBox(0.5, 0.42, 0.14, 0.05), shell, 0, y, 0.95, cover)
  const pull = new THREE.Group(); pull.position.set(0, 1.0, 1.13); pull.rotation.x = 0.36; cover.add(pull)
  const eye = new THREE.Path(round([[-0.25, -0.02, 1], [-0.25, 0.42, 1], [0.25, 0.42, 1], [0.25, -0.02, 1]], 0.1).map((v) => V2(...v))), ring = new THREE.Path(); ring.absarc(0, 2.35, 0.2, 0, Math.PI * 2, true)
  slab(round([[-0.5, -0.24, 1], [0.5, -0.24, 1], [0.4, 0.9, 1], [0.52, 2.8, 1], [-0.52, 2.8, 1], [-0.4, 0.9, 1]], 0.22), -0.08, 0.08, look.steel('#dfe2e4', { roughness: 0.38 }), pull, 0.035, [eye, ring])
  const cordM = worn(new THREE.MeshPhysicalMaterial({ color: '#c02c1a', roughness: 0.8, sheen: 0.4, sheenRoughness: 0.5, sheenColor: '#ff9a80' }), { scale: 2, colour: 0.22, shine: 0.1, bump: 0.02, fine: 13, grain: [1, 0.35, 1] })
  class Strand extends THREE.Curve { constructor(k) { super(); this.k = k } getPoint(t, v = new THREE.Vector3()) { const a = t * 15 * 5.5 + this.k * Math.PI * 2 / 3; return v.set(Math.cos(a) * 0.075, 3.12 + t * 15, Math.sin(a) * 0.075) } }
  for (const k of [0, 1, 2]) add(new THREE.TubeGeometry(new Strand(k), 700, 0.082, 10), cordM, 0, 0, 0, pull)
  const lp = add(new THREE.TorusGeometry(0.34, 0.085, 16, 48), cordM, 0, 2.72, 0, pull); lp.rotation.y = Math.PI / 2; lp.scale.set(0.75, 1.15, 1)
  add(new THREE.SphereGeometry(0.2, 32, 24), cordM, 0, 3.16, 0, pull).scale.set(1, 1.15, 1)

  // Bright lines on bumps and hollows: [tooth number, side, bump or hollow, scene, on, scene, off]
  const G = new THREE.Color(5, 3.6, 1.2), marks = []
  const mark = (at0, side, up, ...when) => { const k = Math.round(at0 / P - (side < 0 ? 0.5 : 0)) + (side < 0 ? 0.5 : 0), w = 0.19, fn = up ? (n) => HT + B * hump(n, 0.19) + 0.008 : (n) => -HT + (B + 0.012) * hump(n, 0.21) - 0.004
    const pts = line(-1, 1, 24).map((q) => new THREE.Vector3(-side * (W0 + q * w), fn(W0 + q * w), 0.02)), o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.013, 8), new THREE.MeshBasicMaterial({ color: G, transparent: true, opacity: 0 })); o.userData = { s: k * P, side, when }; s.add(o); marks.push(o) }
  mark(9.8, 1, true, 'teeth', 0.36, 'slider', 0); mark(9.8, 1, false, 'teeth', 0.58, 'slider', 0)
  // at the start of 'mesh' the slider has gone 7.52
  mark(8.72, -1, true, 'mesh', 0.2, 'mesh', 0.8); mark(8.72 + P, -1, false, 'mesh', 0.2, 'mesh', 0.8)
  mark(8.4, 1, true, 'lock', 0.1, 'lock', 0.42)

  // The Y itself: the two walls and the wedge
  const yM = new THREE.MeshBasicMaterial({ color: G, transparent: true, opacity: 0 }), tube = (pts) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, CUT + 0.012))), 200, 0.022, 8), yM); s.add(o); return o }
  const inner = edge(HEEL - GAP, YB + 0.19, YT - 0.22), wedgeV = edge(TIP + GAP, -1, YT - 0.14).filter(([x]) => x > 0.03), yLines = [inner, flipX(inner), [...flipX(wedgeV), ...wedgeV].sort((a, b) => a[0] - b[0])].map(tube)

  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Zz = new THREE.Vector3(0, 0, 1), one = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3()
  const len = (n) => at[n].to - at[n].from
  // How far the slider has gone: [scene, length pulled in it]. A little slower for the close-ups
  const RUN = [['ask', 4.2], ['teeth', 0.12], ['slider', 3.2], ['mesh', 1.75], ['lock', 5.2]]
  // x, y of the middle of the picture above the captions, height of the picture, angle round, angle up
  const SHOT = { ask: [0, 1.6, 15.5, -0.32, 0.02], teeth: [2.2, 5.3, 4.0, 0.3, 0.16], slider: [0, 0.55, 8.6, -0.16, 0.04], mesh: [0, 0.5, 4.5, 0.12, 0.05], lock: [0, -0.75, 3.7, 0.2, 0.08], end: [0, 1.2, 15.5, 0.3, 0.02] }
  return (t) => {
    const since = (n) => t - at[n].from, part = (n, a, b) => ease((since(n) / len(n) - a) / (b - a))
    let S = 0; for (const [n, d] of RUN) S += d * (n === 'ask' ? clamp(since(n) / len(n)) : n === 'lock' ? mix(0.1, 1, 0) * 0 + (0.12 * part(n, 0, 0.5) + 0.88 * part(n, 0.45, 1)) : part(n, n === 'slider' ? 0.1 : 0, 1))
    for (const m of moving) m.offset.y = (S / m.userData.tile) % 1
    const first = -13, k0 = Math.ceil((first + S) / P)
    for (const o of rows) { const { side } = o.userData; for (let i = 0; i < COUNT; i++) { const [x, y, a] = path((k0 + i + (side < 0 ? 0.5 : 0)) * P - S); o.setMatrixAt(i, M4.compose(pos.set(side * x, y, 0), Q.setFromAxisAngle(Zz, -side * a), one)) } o.instanceMatrix.needsUpdate = true }
    const st = 0.44, j0 = Math.ceil((first + S) / st)
    for (const o of stitches) { const { side, d } = o.userData; for (let i = 0; i < 64; i++) { const q = (j0 + i) * st - S, [x, y] = cloth(q, d), [x1, y1] = cloth(q + 0.05, d); o.setMatrixAt(i, M4.compose(pos.set(side * x, y, 0.185), Q.setFromAxisAngle(Zz, -side * Math.atan2(x1 - x, y1 - y)), one)) } o.instanceMatrix.needsUpdate = true }
    // The front half comes off, and goes back on at the end
    const o = since('teeth'), back = part('lock', 0.5, 0.74), away = o < 0 ? 0 : 1
    cover.position.set(0, 0, 0); cover.visible = o < 1.3 || back > 0
    if (away && back === 0) cover.position.set(-ease((o - 0.3) / 0.9) * 13, 0, ease(o / 0.6) * 1.8)
    else if (back > 0) cover.position.set(-(1 - ease(back / 0.7)) * 13, 0, (1 - ease((back - 0.5) / 0.5)) * 1.8)
    for (const o of marks) { const { s: q, side, when: [n0, k0, n1, k1] } = o.userData, [x, y, a] = path(q - S); o.position.set(side * x, y, 0); o.rotation.z = -side * a
      o.material.opacity = ease((since(n0) / len(n0) - k0) * len(n0) / 0.35) * (1 - ease((since(n1) / len(n1) - k1) * len(n1) / 0.35)); o.visible = o.material.opacity > 0 }
    yM.opacity = part('slider', 0.24, 0.32) * (1 - part('slider', 0.66, 0.76)); for (const o of yLines) o.visible = yM.opacity > 0
    const c = SHOT.ask.slice(), go = (n, k) => SHOT[n].forEach((v, i) => { c[i] = mix(c[i], v, k) })
    c[1] += 2.2 * (1 - clamp(since('ask') / len('ask')))
    go('teeth', ease((since('teeth') - 0.15) / 1.5)); go('slider', ease(since('slider') / 1.05)); go('mesh', ease(since('mesh') / 1.2)); go('lock', ease(since('lock') / 1)); go('end', part('lock', 0.42, 0.75)); c[1] += 1.4 * part('lock', 0.42, 0.75) * (1 - clamp((since('lock') / len('lock') - 0.6) / 0.4))
    const [x, y, h, az0, el] = c, az = az0 + Math.sin(t * 0.4) * 0.035, d = h / 2 / Math.tan(THREE.MathUtils.degToRad(14)), ty = y - h * 0.1
    cam.position.set(x + Math.sin(az) * Math.cos(el) * d, ty + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d); cam.lookAt(x, ty, 0)
    return { focus: d - 0.1, aperture: h > 10 ? 0.12 : 0.07 }
  }
}
