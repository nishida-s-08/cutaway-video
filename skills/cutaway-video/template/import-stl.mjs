// Reads an STL file, cuts every part through the middle and writes parts.js. Prints a table of the parts, largest first.
//   node import-stl.mjs part.stl y z      cut square to y, z points up
import fs from 'node:fs'; import { readSTL, split, check, slice, bounds } from './stl.js'
const [file, cutAxis = 'y', upAxis = 'z'] = process.argv.slice(2)
if (!file || cutAxis === upAxis || !/^[xyz]$/.test(cutAxis) || !/^[xyz]$/.test(upAxis)) { console.log('node import-stl.mjs part.stl <axis square to the cut: x|y|z> <axis that points up: x|y|z>'); process.exit(1) }
const T = readSTL(fs.readFileSync(file)), c = 'xyz'.indexOf(cutAxis), u = 'xyz'.indexOf(upAxis), r = 3 - c - u
const sign = [[1, 2, 0], [2, 0, 1], [0, 1, 2]].some(([a, b, d]) => a === u && b === c && d === r) ? 1 : -1   // never a mirror image
const { min, size } = bounds(T), mid = min.map((v, i) => v + size[i] / 2), k = 4 / Math.max(size[r], size[u]), O = new Float64Array(T.length)
for (let i = 0; i < T.length; i += 3) { O[i] = (T[i + r] - mid[r]) * k; O[i + 1] = (T[i + u] - mid[u]) * k; O[i + 2] = (T[i + c] - mid[c]) * k * sign }
const f = (A) => Array.from(A, (v) => +v.toFixed(5)); let bad = 0
const parts = split(O).map((P, i) => { const q = check(P); if (q.volume < 0) for (let i = 0; i < P.length; i += 9) for (let j = 3; j < 6; j++) [P[i + j], P[i + j + 3]] = [P[i + j + 3], P[i + j]]   // a part that is inside out would come out black
  const s = slice(P), b = bounds(P); if (q.open || s.bad) bad++; return { id: i, triangles: q.triangles, open: q.open, bad: s.bad, min: f(b.min), size: f(b.size), cut: +s.area.toFixed(4), back: f(s.back), front: f(s.front), faces: s.faces.map((a) => ({ outer: a.outer.map(f), holes: a.holes.map((h) => h.map(f)) })) } }).sort((a, b) => b.size[0] * b.size[1] * b.size[2] - a.size[0] * a.size[1] * a.size[2])
const n = (v) => v.toFixed(2)
parts.forEach((p, i) => { p.id = i; console.log(`${String(i).padStart(3)}  corner ${p.min.map(n)}  size ${p.size.map(n)}  ${p.cut ? 'cut area ' + n(p.cut) : 'not cut'}${p.open ? `  NOT CLOSED: ${p.open} open edges` : ''}${p.bad ? `  CUT BROKEN in ${p.bad} places` : ''}`) })
fs.writeFileSync('parts.js', 'export default ' + JSON.stringify({ scale: k, middle: [mid[r], mid[u], mid[c]], parts }))
console.log(`${parts.length} parts, ${bad} to repair. x is ${'xyz'[r]}, y is ${upAxis} in the file. One unit here = ${n(1 / k)} in the file. Wrote parts.js`)
