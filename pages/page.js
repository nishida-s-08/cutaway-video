// Scrolling moves time. When you stop, the picture keeps adding exposures and sharpens
import * as THREE from 'three'
import { LongExposure } from './.src/long-exposure.js'
import { softboxes } from './.src/studio.js'
const LOAD = { zipper: () => import('./.src/zipper.js'), lock: () => import('./.src/lock.js'), moka: () => import('./.src/moka.js'), musicbox: () => import('./.src/musicbox.js') }
const cfg = JSON.parse(document.querySelector('#cfg').textContent), box = document.querySelector('#stage'), canvas = box.querySelector('canvas'), steps = [...document.querySelectorAll('[data-step]')], MAX = 160
let r; try { r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!r.getContext().getExtension('EXT_color_buffer_float')) throw 0 } catch { r = null }
if (r) start(); else window.ready = 'still'
async function start() {
  const { default: build, studio = {} } = await LOAD[cfg.scene](), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 200); scene.background = new THREE.Color('#20262a')
  const at = {}, times = []; let end = 0; for (const [n, d] of cfg.times) { at[n] = { scene: n, from: end, to: (end += d) }; times.push(at[n]) }
  softboxes(r, scene, studio.boxes, studio.room); const le = new LongExposure(r, scene, { ...studio, shadowSize: studio.shadow ?? 2048 }), pose = build({ scene, cam, at, times, W: 1, H: 1 })
  let t = -1, yaw = 0, want = 0, per = 5, last = 0, changed = true, seen = true
  const size = () => { const w = box.clientWidth, h = Math.round(box.clientHeight * 1.16); canvas.style.height = h + 'px'; r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); changed = true } // the scenes leave their lowest part free for captions, cut that off
  const T = new THREE.Vector3(), D = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)
  const place = () => { cam.clearViewOffset(); const s = pose(t) ?? {}; cam.updateMatrixWorld(); const f = s.focus ?? cam.position.distanceTo(le.C); if (yaw) { cam.getWorldDirection(D); T.copy(cam.position).addScaledVector(D, f); cam.position.sub(T).applyAxisAngle(Y, yaw).add(T); cam.lookAt(T) } return { ...s, focus: f } }
  const goal = () => { const line = innerHeight * (innerWidth < 860 ? 0.8 : 0.62); let g = 0; steps.forEach((el, i) => { const q = el.getBoundingClientRect(), k = Math.min(1, Math.max(0, (line - q.top) / q.height)); if (i === 0 ? true : k > 0) g = times[i].from + k * (times[i].to - times[i].from) }); return Math.min(end - 0.02, g) }
  // drag sideways to look around. Vertical movement stays with the page
  let x0 = null; canvas.onpointerdown = (e) => { x0 = e.clientX; canvas.setPointerCapture(e.pointerId) }; canvas.onpointermove = (e) => { if (x0 === null) return; want = Math.max(-0.7, Math.min(0.7, want - (e.clientX - x0) * 0.005)); x0 = e.clientX }; canvas.onpointerup = canvas.onpointercancel = () => { x0 = null }
  addEventListener('resize', size); new IntersectionObserver((e) => { seen = e[0].isIntersecting }).observe(box); size()
  const tick = (ms) => {
    const dt = Math.min(0.1, (ms - last) / 1000); last = ms; requestAnimationFrame(tick); if (!seen) return
    if (dt > 0.024) per = Math.max(2, per - 1); else if (dt < 0.0185 && per < 12) per += 0.15
    const g = goal(), k = 1 - Math.exp(-dt * 9); if (t < 0) t = g; if (Math.abs(g - t) > 0.004) { t += (g - t) * k; changed = true } if (Math.abs(want - yaw) > 0.002) { yaw += (want - yaw) * k; changed = true }
    if (changed) { le.reset(); changed = false } if (le.count >= MAX) return
    const s = place(); for (let i = 0; i < Math.floor(per) && le.count < MAX; i++) le.expose(cam, s); le.develop(); if (!box.classList.contains('on') && le.count >= 4) box.classList.add('on')
  }
  requestAnimationFrame((m) => { last = m; tick(m) }); window.page = { get t() { return t }, get count() { return le.count }, still(at, n = 96) { seen = false; t = at; yaw = 0; le.reset(); const s = place(); for (let i = 0; i < n; i++) le.expose(cam, s, i); le.develop() } }; window.ready = 'live'
}
