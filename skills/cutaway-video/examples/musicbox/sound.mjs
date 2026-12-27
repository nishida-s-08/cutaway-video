// The music itself: every note is played at the moment the scene lets go of that tooth
import fs from 'node:fs'
import { clockwork, pitch } from './scene.js'
export default function (times, file) {
  const SR = 48000, at = Object.fromEntries(times.map((v) => [v.scene, v])), end = at.tune.to, out = new Float32Array(Math.ceil(end * SR)), T = Math.PI * 2
  for (const { k, t } of clockwork(at).events) {
    const f = pitch(k) * 2, ring = 2.6 * (400 / f) ** 0.45, melody = k > 5 && k < 12 ? 1 : 0.55
    // a clamped bar: its overtones are 6.27 and 17.5 times the note; the second harmonic comes from the case
    for (const [m, a, d] of [[1, 1, ring], [1.003, 0.35, ring * 0.8], [2, 0.16, ring * 0.45], [6.27, 0.1, 0.09], [17.55, 0.03, 0.02]]) {
      if (f * m > 20000) continue
      const s0 = Math.max(0, Math.ceil(t * SR)), s1 = Math.min(out.length, Math.floor((t + d * 3) * SR))
      for (let i = s0; i < s1; i++) { const q = i / SR - t; out[i] += 0.085 * melody * a * Math.exp(-q * 2.3 / d) * Math.min(1, q * 1500) * Math.sin(T * f * m * q) }
    }
  }
  // quieter under the voice, louder after the last word
  const quiet = at.tune.to - 1.9, b = Buffer.alloc(44 + out.length * 2)
  b.write('RIFF', 0); b.writeUInt32LE(36 + out.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(out.length * 2, 40)
  for (let i = 0; i < out.length; i++) { const t = i / SR, g = (0.42 + 0.75 * Math.min(1, Math.max(0, (t - quiet) / 0.5))) * Math.min(1, (end - t) / 0.35); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[i] * g)) * 32767), 44 + i * 2) }
  fs.writeFileSync(file, b)
}
