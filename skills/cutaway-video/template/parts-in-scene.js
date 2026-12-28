// Puts the parts of parts.js (made by import-stl.mjs) into the scene.
import * as THREE from 'three'
import { slice } from './stl.js'
export function creased(A, deg = 32) {   // corners stay sharp, round parts turn smooth
  const n = A.length / 9, F = new Float32Array(n * 3), M = new Map(), K = (i) => Math.round(A[i] * 2e4) + ',' + Math.round(A[i + 1] * 2e4) + ',' + Math.round(A[i + 2] * 2e4), lim = Math.cos(deg * Math.PI / 180), O = new Float32Array(A.length)
  const W = new Float32Array(n); for (let i = 0; i < n; i++) { const k = i * 9, a = [0, 1, 2].map((j) => A[k + 3 + j] - A[k + j]), b = [0, 1, 2].map((j) => A[k + 6 + j] - A[k + j]), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c); W[i] = l; for (let j = 0; j < 3; j++) F[i * 3 + j] = c[j] / (l || 1); for (let v = 0; v < 3; v++) { const q = K(k + v * 3); M.has(q) ? M.get(q).push(i) : M.set(q, [i]) } }
  for (let i = 0; i < n; i++) for (let v = 0; v < 3; v++) { const s = [0, 0, 0]; for (const t of M.get(K(i * 9 + v * 3))) if (F[t * 3] * F[i * 3] + F[t * 3 + 1] * F[i * 3 + 1] + F[t * 3 + 2] * F[i * 3 + 2] >= lim) for (let j = 0; j < 3; j++) s[j] += F[t * 3 + j] * W[t]; const l = Math.hypot(...s) || 1; for (let j = 0; j < 3; j++) O[i * 9 + v * 3 + j] = l > 1e-12 && s.some(Boolean) ? s[j] / l : F[i * 3 + j] }
  return O
}
export const geo = (A) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('normal', new THREE.BufferAttribute(creased(A), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(A.length / 3 * 2), 2)); return g }
export const faces = (p) => new THREE.ShapeGeometry(p.faces.map(({ outer, holes }) => { const V = (L) => L.map(([x, y]) => new THREE.Vector2(x, y)), s = new THREE.Shape(V(outer)); s.holes = holes.map((h) => new THREE.Path(V(h))); return s }))
const put = (to, g, m, z = 0) => { const o = new THREE.Mesh(g, m); o.position.z = z; o.castShadow = o.receiveShadow = true; to.add(o); return o }
// place(part, { skin, cut, back, front }): back and front are the groups that take the two halves. Leave front out and only the back half is drawn
export function place(p, { skin, cut, back, front, z = 0.002 }) {
  if (p.back.length) put(back, geo(p.back), skin); if (p.faces.length) put(back, faces(p), cut, z)
  if (front) { if (p.front.length) put(front, geo(p.front), skin); if (p.faces.length) put(front, faces(p), cut, -z) }
}
// A part that turns out of the cutting plane, like a screw lying across the picture: const turn = spinner(part, {...}), then turn(angle) in the function of t. It is cut again for each angle
export function spinner(p, { skin, cut, moving, axis = [1, 0, 0], at = [0, 0, 0], z = 0.002 }) {
  const T = Float64Array.from([...p.back, ...p.front]), nT = creased(T), N = T.length / 3, G = new THREE.BufferGeometry(), P = new Float32Array(T.length * 2), Q = new Float32Array(T.length * 2)
  G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * 4), 2)); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(...at), 100)
  const o = put(moving, G, skin), f = put(moving, new THREE.BufferGeometry(), cut, z); o.frustumCulled = f.frustumCulled = false; const R = new THREE.Matrix4(), A = new THREE.Vector3(...axis).normalize(), C = new Map()
  return (a) => { const key = Math.round(a * 2000); let r = C.get(key)
    if (!r) { R.makeRotationAxis(A, key / 2000); const e = R.elements, O = new Float64Array(T.length), n = new Float32Array(T.length); for (let i = 0; i < T.length; i += 3) for (let j = 0; j < 3; j++) { O[i + j] = e[j] * (T[i] - at[0]) + e[4 + j] * (T[i + 1] - at[1]) + e[8 + j] * (T[i + 2] - at[2]) + at[j]; n[i + j] = e[j] * nT[i] + e[4 + j] * nT[i + 1] + e[8 + j] * nT[i + 2] }
      const s = slice(O, n); r = { b: s.back, n: s.backN, f: faces(s) }; C.set(key, r); if (C.size > 80) { const k = C.keys().next().value; C.get(k).f.dispose(); C.delete(k) } }
    P.set(r.b); Q.set(r.n); G.setDrawRange(0, r.b.length / 3); G.attributes.position.needsUpdate = G.attributes.normal.needsUpdate = true; f.geometry = r.f }
}
