// Reads an STL file, separates it into parts, and cuts a part at z = 0 with the cut closed. Needs nothing but JavaScript.
// readSTL(bytes) -> coordinates, nine per triangle   split(T) -> one array per part   check(T) -> is it closed, volume, size
// slice(T) -> { back: z < 0, front: z > 0, faces: [{ outer, holes }], area, bad: loops that did not close }
export function readSTL(buf) {
  const u = new Uint8Array(buf), v = new DataView(u.buffer, u.byteOffset, u.byteLength), n = u.length >= 84 ? v.getUint32(80, true) : 0, head = new TextDecoder('latin1').decode(u.subarray(0, 2000))
  const text = /^[\s\u00ef\u00bb\u00bf]*solid/i.test(head) && (/facet|endsolid/i.test(head) || n * 50 + 84 > u.length)
  if (!text && n > 0 && u.length >= 84 + n * 50) {   // some programs append data, so longer is fine
    const o = new Float64Array(n * 9); for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) o[i * 9 + k] = v.getFloat32(84 + i * 50 + 12 + k * 4, true); return clean(o)
  }
  if (!text) throw Error('not an STL file, or cut off part way')
  const s = new TextDecoder().decode(u), o = []; for (const m of s.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/gi)) o.push(+m[1], +m[2], +m[3]); if (!o.length || o.length % 9) throw Error('the number of vertices does not make whole triangles'); return clean(Float64Array.from(o))
}
function clean(T) {   // drops coordinates that are not numbers, and collapsed triangles
  const ok = []; let lost = 0; for (let i = 0; i < T.length; i += 9) { const p = T.subarray(i, i + 9); if (!p.every(Number.isFinite)) { lost++; continue } const e = (a, b) => p[a] === p[b] && p[a + 1] === p[b + 1] && p[a + 2] === p[b + 2]; if (!(e(0, 3) || e(3, 6) || e(0, 6))) ok.push(i) }
  if (lost > T.length / 9 * 0.01 || !ok.length) throw Error('cannot read the coordinates'); if (ok.length * 9 === T.length) return T; const o = new Float64Array(ok.length * 9); ok.forEach((i, k) => o.set(T.subarray(i, i + 9), k * 9)); return o
}
export function bounds(T) { const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < T.length; i++) { const k = i % 3; if (T[i] < a[k]) a[k] = T[i]; if (T[i] > b[k]) b[k] = T[i] } return { min: a, max: b, size: b.map((v, i) => v - a[i]) } }
function weld(T, tol = 1e-6) { const { min, size } = bounds(T), q = Math.max(...size) * tol || 1, M = new Map(), id = new Int32Array(T.length / 3); for (let i = 0; i < id.length; i++) { const k = [0, 1, 2].map((j) => Math.round((T[i * 3 + j] - min[j]) / q)).join(','); let v = M.get(k); if (v === undefined) M.set(k, v = M.size); id[i] = v } return { id, n: M.size } }
export function split(T) {
  const { id, n } = weld(T), p = Int32Array.from({ length: n }, (_, i) => i), f = (i) => { while (p[i] !== i) i = p[i] = p[p[i]]; return i }
  for (let i = 0; i < id.length; i += 3) { const a = f(id[i]); p[f(id[i + 1])] = a; p[f(id[i + 2])] = f(a) }
  const G = new Map(); for (let i = 0; i < id.length; i += 3) { const r = f(id[i]); if (!G.has(r)) G.set(r, []); G.get(r).push(i / 3) }
  return hollow([...G.values()].map((L) => { const o = new Float64Array(L.length * 9); L.forEach((t, i) => o.set(T.subarray(t * 9, t * 9 + 9), i * 9)); return o }))
}
const volume = (T) => { let v = 0; for (let i = 0; i < T.length; i += 9) v += (T[i] * (T[i + 4] * T[i + 8] - T[i + 5] * T[i + 7]) - T[i + 1] * (T[i + 3] * T[i + 8] - T[i + 5] * T[i + 6]) + T[i + 2] * (T[i + 3] * T[i + 7] - T[i + 4] * T[i + 6])) / 6; return v }
function within(p, T) {   // is the point inside the solid? Counts the faces a slanting ray goes through
  const d = [0.8123, 0.4517, 0.3691]; let c = false
  for (let i = 0; i < T.length; i += 9) { const e = [T[i + 3] - T[i], T[i + 4] - T[i + 1], T[i + 5] - T[i + 2]], f = [T[i + 6] - T[i], T[i + 7] - T[i + 1], T[i + 8] - T[i + 2]], h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], a = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (!a) continue
    const s = [p[0] - T[i], p[1] - T[i + 1], p[2] - T[i + 2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / a; if (u < 0 || u > 1) continue
    const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / a; if (v >= 0 && u + v <= 1 && (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / a > 0) c = !c }
  return c
}
function hollow(P) {   // a closed hollow looks like a separate part turned inside out. Give it back to the part around it, or the cut face fills it in
  const A = P.map((T) => ({ T, v: volume(T), b: bounds(T) })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)), out = []
  for (const s of A) { const o = out.findLast((q) => q.v * s.v < 0 && [0, 1, 2].every((j) => q.b.min[j] < s.b.min[j] && q.b.max[j] > s.b.max[j]) && within(s.T, q.T)); if (o) o.in.push(s.T); else out.push({ ...s, in: [] }) }
  return out.map(({ T, in: I }) => { if (!I.length) return T; const o = new Float64Array(I.reduce((n, t) => n + t.length, T.length)); let k = 0; for (const t of [T, ...I]) { o.set(t, k); k += t.length } return o })
}
export function check(T) {   // open: edges with a face on one side only. 0 means the part is closed
  const { id } = weld(T), E = new Map(); let vol = 0
  for (let i = 0; i < id.length; i += 3) { const a = [id[i], id[i + 1], id[i + 2]]; if (a[0] === a[1] || a[1] === a[2] || a[2] === a[0]) continue; for (let k = 0; k < 3; k++) { const x = a[k], y = a[(k + 1) % 3], key = x < y ? x + ',' + y : y + ',' + x; E.set(key, (E.get(key) ?? 0) + (x < y ? 1 : -1)) } }
  vol = volume(T)
  return { triangles: T.length / 9, open: [...E.values()].filter((v) => v).length, volume: vol, size: bounds(T).size }
}
export function slice(T, N) {   // N: normals per vertex, optional. With them the result also has backN and frontN
  const eps = Math.max(...bounds(T).size) * 1.234567e-6   // CAD parts have vertices exactly on the middle plane, so shift by a hair
  const B = [], F = [], S = []
  for (let i = 0; i < T.length; i += 9) {
    const p = [0, 3, 6].map((k) => N ? [T[i + k], T[i + k + 1], T[i + k + 2] + eps, N[i + k], N[i + k + 1], N[i + k + 2]] : [T[i + k], T[i + k + 1], T[i + k + 2] + eps]), up = p.map((q) => q[2] > 0), c = up.filter(Boolean).length
    if (c === 0) { B.push(...p.flat()); continue } if (c === 3) { F.push(...p.flat()); continue }
    const k = up.findIndex((v) => v === (c === 1)), a = p[k], b = p[(k + 1) % 3], d = p[(k + 2) % 3], x = (q, r) => { const lo = q[2] < r[2] ? q : r, hi = lo === q ? r : q, u = lo[2] / (lo[2] - hi[2]); return [lo[0] + (hi[0] - lo[0]) * u, lo[1] + (hi[1] - lo[1]) * u, 0, ...(N ? [3, 4, 5].map((j) => lo[j] + (hi[j] - lo[j]) * u) : [])] }, ab = x(a, b), ad = x(a, d), one = c === 1 ? F : B, two = c === 1 ? B : F
    one.push(...a, ...ab, ...ad); two.push(...ab, ...b, ...d, ...ab, ...d, ...ad); S.push(c === 1 ? [ab, ad] : [ad, ab])
  }
  // join the edges into loops
  const q = eps * 0.8, key = (p) => Math.round(p[0] / q) + ',' + Math.round(p[1] / q), M = new Map(); let bad = 0
  const next = (p) => { const X = Math.round(p[0] / q), Y = Math.round(p[1] / q); let o, d = Infinity; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of M.get((X + i) + ',' + (Y + j)) ?? []) { const e = Math.hypot(s[0][0] - p[0], s[0][1] - p[1]); if (e < d) { d = e; o = s } } return o }
  const live = S.filter(([a, b]) => key(a) !== key(b)), take = (s) => { const A = M.get(key(s[0])); A.splice(A.indexOf(s), 1); s.used = true }
  for (const s of live) { const k = key(s[0]); M.has(k) ? M.get(k).push(s) : M.set(k, [s]) }
  const loops = []; for (const s0 of live) { if (s0.used) continue; const L = []; let s = s0, end; while (s) { take(s); L.push([s[0][0], s[0][1]]); end = s[1]; s = next(end) } if (Math.hypot(end[0] - L[0][0], end[1] - L[0][1]) > q * 3) bad++; if (L.length > 2) loops.push(L) }
  const area = (L) => L.reduce((a, p, i) => { const n = L[(i + 1) % L.length]; return a + p[0] * n[1] - n[0] * p[1] }, 0) / 2
  const inside = (p, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > p[1]) !== (L[j][1] > p[1]) && p[0] < (L[j][0] - L[i][0]) * (p[1] - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c }
  const R = loops.map((L) => ({ L, a: area(L) })).filter((r) => Math.abs(r.a) > eps * eps * 100).sort((a, b) => Math.abs(b.a) - Math.abs(a.a)), faces = []
  R.forEach((r, i) => { const over = R.slice(0, i).filter((o) => inside(r.L[0], o.L)); r.d = over.length; if (r.d % 2) over.findLast((o) => o.d === r.d - 1)?.f?.holes.push(r.L); else faces.push(r.f = { outer: r.L, holes: [] }) })
  const pick = (L, o) => { const n = L.length / 6, a = new Float64Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) a[i * 3 + j] = L[i * 6 + o + j]; return a }
  return { ...(N ? { back: pick(B, 0), front: pick(F, 0), backN: pick(B, 3), frontN: pick(F, 3) } : { back: Float64Array.from(B), front: Float64Array.from(F) }), faces, area: R.reduce((s, r) => s + (r.d % 2 ? -1 : 1) * Math.abs(r.a), 0), bad }
}
