// Makes part.stl, a stand-in for a file from a CAD program: an air cylinder with a return spring, 19 parts, in millimetres, lying along x.
//   node make-part.mjs && node import-stl.mjs part.stl y x
import * as THREE from 'three'; import fs from 'node:fs'; import { STLExporter } from 'three/addons/exporters/STLExporter.js'
const PI = Math.PI, G = new THREE.Group(), put = (g, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g); o.position.set(x, y, z); G.add(o) }, turn = (P, n = 128) => new THREE.LatheGeometry(P.map(([x, r]) => new THREE.Vector2(r, x)), n).rotateZ(-PI / 2)   // turned around the x axis
const T = [[24, 24], [-24, 24], [24, -24], [-24, -24]]
const cap = (hole, h) => { const s = new THREE.Shape(), a = 32, r = 7; s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.absarc(a - r, -a + r, r, -PI / 2, 0); s.absarc(a - r, a - r, r, 0, PI / 2); s.absarc(-a + r, a - r, r, PI / 2, PI); s.absarc(-a + r, -a + r, r, PI, 1.5 * PI); for (const [y, z] of T) s.holes.push(new THREE.Path().absarc(y, z, 4, 0, 2 * PI)); s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, 2 * PI)); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 40 }).rotateY(PI / 2) }
put(cap(6, 22), -77); put(cap(8.4, 22), 55)
put(turn([[-54.9, 25], [54.9, 25], [54.9, 28], [-54.9, 28], [-54.9, 25]]))
const gr = (x) => [[x - 2, 24.8], [x - 2, 21.5], [x + 2, 21.5], [x + 2, 24.8]]
put(turn([[-52, 0], [-52, 23.8], [-51, 24.8], ...gr(-46), ...gr(-38), [-33, 24.8], [-32, 23.8], [-32, 8], [96, 8], [98, 6], [98, 0]]))
for (const x of [-46, -38]) put(new THREE.TorusGeometry(23.2, 1.68, 24, 128).rotateY(PI / 2), x)
{ const n = 900, m = 20, turns = 8, x0 = -29.6, x1 = 52.6, P = [], I = [], at = (u) => { const k = Math.min(1, Math.max(0, (u - 0.09) / 0.82)); return new THREE.Vector3(x0 + (x1 - x0) * k, 17 * Math.cos(turns * 2 * PI * u), 17 * Math.sin(turns * 2 * PI * u)) }; for (let i = 0; i <= n; i++) { const c = at(i / n), d = at(Math.min(1, i / n + 1e-4)).sub(at(Math.max(0, i / n - 1e-4))).normalize(), r = new THREE.Vector3(0, c.y, c.z).normalize(), b = d.clone().cross(r); for (let j = 0; j < m; j++) { const a = j / m * 2 * PI; P.push(...c.clone().addScaledVector(r, 1.9 * Math.cos(a)).addScaledVector(b, 1.9 * Math.sin(a)).toArray()) } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; I.push(a, b, c, b, d, c) } for (let j = 1; j < m - 1; j++) I.push(0, j + 1, j, n * m, n * m + j, n * m + j + 1)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); put(g) }
const nut = () => { const s = new THREE.Shape(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(7 * Math.cos(i * PI / 3), 7 * Math.sin(i * PI / 3)))); s.holes.push(new THREE.Path().absarc(0, 0, 3.8, 0, 2 * PI)); return new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: false, curveSegments: 24 }).rotateY(PI / 2) }
for (const [y, z] of T) { put(turn([[-86, 0], [-86, 3], [-85, 3.6], [85, 3.6], [86, 3], [86, 0]], 48), 0, y, z); put(nut(), -83.1, y, z); put(nut(), 77.1, y, z) }
G.updateMatrixWorld(true); const d = new STLExporter().parse(G, { binary: true }); fs.writeFileSync('part.stl', d); console.log('part.stl', d.byteLength, G.children.length, 'parts')
