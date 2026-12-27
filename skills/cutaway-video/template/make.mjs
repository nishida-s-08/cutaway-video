// node make.mjs            the finished video, out.mp4
// node make.mjs --sheet    one picture with a frame per second, sheet.jpg (look at this first, it takes seconds)
// node make.mjs --still 6.5,12   full-size frames at those seconds, stills/6.5.jpg ...
// options: --size 1080x1920  --fps 24  --samples 48  --voice Samantha|none  --no-captions
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import fs from 'node:fs'
import http from 'node:http'
import puppeteer from 'puppeteer-core'

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1] ?? true }, has = (n) => process.argv.includes('--' + n)
const still = arg('still', null), sheet = has('sheet'), FPS = +arg('fps', 24), full = arg('size', '1080x1920').split('x').map(Number)
const [W, H] = sheet ? full.map((v) => Math.round(v / 6) * 2) : full, samples = +arg('samples', sheet ? 12 : 48)
const story = JSON.parse(fs.readFileSync('story.json', 'utf8')), ja = /[\u3040-\u30ff]/.test(story.map((v) => v.text).join(''))
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a])
let voice = arg('voice', ja ? 'Kyoko' : 'Samantha'); if (spawnSync('say', ['-v', '?']).error) voice = 'none' // no macOS voices here: time the captions by length
fs.mkdirSync('tmp', { recursive: true }); fs.mkdirSync('stills', { recursive: true })

// 1. Speak each line and measure it. The scene follows these times
let t = 0
const times = story.map((v, i) => {
  let sec = Math.max(1.8, v.text.length * (ja ? 0.145 : 0.062)) + 0.35 + (v.hold ?? 0) // "hold": seconds of quiet after a line
  if (voice !== 'none') {
    const id = Buffer.from(`${voice} ${v.text}`).toString('base64url').slice(-60) + v.text.length + '_' + (v.hold ?? 0), wav = `tmp/${id}.wav`
    if (!fs.existsSync(wav)) { execFileSync('say', ['-v', voice, '-o', 'tmp/say.aiff', v.text]); ff('-i', 'tmp/say.aiff', '-af', `apad=pad_dur=${0.35 + (v.hold ?? 0)}`, '-ar', '48000', '-ac', '1', wav) }
    sec = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]); v.wav = `file '${id}.wav'`
  }
  return { text: v.text, scene: v.scene, from: t, to: (t += sec) }
})
const frames = Math.round(t * FPS)

// 2. A page that draws, and a small server that takes the frames it sends
const type = { html: 'text/html', js: 'text/javascript' }; let sink
const server = http.createServer(async (q, s) => {
  const u = q.url.split('?')[0]
  if (u === '/frame') { const p = []; for await (const c of q) p.push(c); await sink(Buffer.concat(p)); return s.end() }
  if (u === '/job.json') return s.end(JSON.stringify({ times, W, H, FPS, samples, captions: !has('no-captions') }))
  const file = u === '/' ? 'index.html' : /^\/[\w-]+\.js$/.test(u) && fs.existsSync(u.slice(1)) ? u.slice(1) : /^\/three\/[\w.]+\.js$/.test(u) ? 'node_modules/three/build/' + u.slice(7) : null
  if (!file) return s.writeHead(404).end()
  s.writeHead(200, { 'Content-Type': type[file.split('.').at(-1)] }).end(fs.readFileSync(file))
}).listen(0, '127.0.0.1')
await once(server, 'listening')
const browser = await puppeteer.launch({ channel: 'chrome', protocolTimeout: 0, args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] })
let failed = 0
try {
  const page = await browser.newPage(); let stop; const broken = new Promise((_, no) => { stop = no }); broken.catch(() => {}); const bad = (m) => { failed = 1; console.error(m) }
  page.on('pageerror', (e) => stop(new Error('scene.js: ' + (e.stack ?? e.message)))); page.on('console', (m) => { if (/THREE|GL|ERROR/.test(m.text()) && m.type() === 'error') bad(m.text().slice(0, 900)) })
  await page.goto(`http://127.0.0.1:${server.address().port}/`); await Promise.race([page.waitForFunction('window.ready', { timeout: 60000 }), broken]); const began = Date.now()
  if (still || sheet) {
    const list = still ? still.split(',').map(Number) : Array.from({ length: Math.ceil(t) }, (_, i) => Math.min(i + 0.5, t - 0.05))
    if (sheet) for (const f of fs.readdirSync('tmp')) if (/^s\d+\.jpg$/.test(f)) fs.unlinkSync('tmp/' + f) // frames of an earlier, longer story
    for (const [n, s] of list.entries()) { sink = (b) => fs.writeFileSync(still ? `stills/${s}.jpg` : `tmp/s${String(n).padStart(3, '0')}.jpg`, b); await page.evaluate((x, f) => send(x * f, x * f + 0.5), s, FPS) }
    if (sheet) { const cols = W > H ? 5 : 8; ff('-framerate', '1', '-start_number', '0', '-i', 'tmp/s%03d.jpg', '-vf', `scale=${W > H ? 380 : 240}:-1,tile=${cols}x${Math.ceil(list.length / cols)}:padding=4`, '-frames:v', '1', 'sheet.jpg') }
    console.log(sheet ? `sheet.jpg: ${list.length} frames, one per second` : list.map((s) => `stills/${s}.jpg`).join(' '))
  } else {
    let sound = [], mix = null // sound.mjs, if there is one, writes music or noises that follow the scene
    if (voice !== 'none') { fs.writeFileSync('tmp/list.txt', story.map((v) => v.wav).join('\n')); ff('-f', 'concat', '-safe', '0', '-i', 'tmp/list.txt', '-c', 'copy', 'tmp/voice.wav'); mix = 'tmp/voice.wav' }
    if (fs.existsSync('sound.mjs')) { await (await import(new URL('sound.mjs', `file://${process.cwd()}/`))).default(times, 'tmp/sound.wav'); if (mix) ff('-i', mix, '-i', 'tmp/sound.wav', '-filter_complex', '[0][1]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.9:level=disabled', 'tmp/mix.wav'); mix = mix ? 'tmp/mix.wav' : 'tmp/sound.wav' }
    if (mix) sound = ['-i', mix, '-c:a', 'aac', '-b:a', '160k', '-shortest']
    const enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', ...sound, '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'out.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] })
    let n = 0; sink = async (b) => { if (!enc.stdin.write(b)) await once(enc.stdin, 'drain'); if (++n % (FPS * 5) === 0) console.log(`${n} / ${frames} frames, ${((Date.now() - began) / 1000).toFixed(0)} s`) }
    await page.evaluate((f) => send(0, f), frames); enc.stdin.end(); await once(enc, 'close')
    console.log(`out.mp4: ${t.toFixed(1)} s, ${frames} frames, drawn in ${((Date.now() - began) / 1000).toFixed(0)} s`)
  }
} catch (e) { failed = 1; console.error(e.message) } finally { await browser.close(); server.close() }
if (failed) process.exit(1)
for (const v of times) console.log(`${v.from.toFixed(2)} - ${v.to.toFixed(2)}  ${v.scene}`)
