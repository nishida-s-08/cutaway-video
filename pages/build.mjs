// npm install && node pages/build.mjs : writes the scrolling pages to docs/
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { THINGS } from './content.mjs'
process.chdir(new URL('..', import.meta.url).pathname); const HERE = fs.existsSync('skill'), SKILL = HERE ? 'skill' : 'skills/cutaway-video', OUT = HERE ? 'site' : 'docs', MOD = HERE ? '../amizu/node_modules' : 'node_modules'
const BASE = 'https://nishida-s-08.github.io/cutaway-video/', L = ['en', 'ja']
const UI = { en: { all: 'All cutaways', hint: 'Scroll to open it. Drag the picture sideways to look around.', others: 'Open something else', title: 'Everyday things, cut open', lead: 'Four objects you have used without seeing inside. Scroll, and they come apart in front of you.', made: 'Drawn live in your browser. The shapes are code, simplified from real ones, so do not take measurements from them. Made with Claude Code and <a href="https://github.com/nishida-s-08/cutaway-video">cutaway-video</a>, an open-source skill that turns one question into a cutaway like this. <a href="https://nishida-s-08.github.io/">Other things I made</a>.', sw: '日本語' },
  ja: { all: '一覧へ', hint: 'スクロールすると開きます。絵を横になぞると、向きが変わります。', others: 'ほかの物も開く', title: '身近な物を、半分に割って見る', h1: '<span>身近な物を、</span><span>半分に</span><span>割って見る</span>', lead: '使ったことはあっても、中を見たことがない道具が4つあります。スクロールすると、目の前で開いていきます。', made: '絵は、お使いのブラウザの中でその場で描いています。形は実物を簡単にした物なので、寸法の参考にはしないでください。Claude Code と、1文の質問から断面の動画を作る公開スキル <a href="https://github.com/nishida-s-08/cutaway-video">cutaway-video</a> で作りました。<a href="https://nishida-s-08.github.io/ja/">ほかの作品</a>もあります。', sw: 'English' } }
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT + '/img', { recursive: true }); if (fs.existsSync('pages/img')) fs.cpSync('pages/img', OUT + '/img', { recursive: true }); fs.copyFileSync('pages/page.css', OUT + '/page.css'); fs.writeFileSync(OUT + '/.nojekyll', '')
fs.rmSync('pages/.src', { recursive: true, force: true }); fs.mkdirSync('pages/.src', { recursive: true }); for (const f of ['long-exposure.js', 'studio.js']) fs.copyFileSync(SKILL + '/template/' + f, 'pages/.src/' + f); for (const v of THINGS) fs.copyFileSync(`${SKILL}/examples/${v.scene}/scene.js`, `pages/.src/${v.scene}.js`)
execFileSync(MOD + '/.bin/esbuild', ['pages/page.js', '--bundle', '--minify', '--splitting', '--format=esm', '--target=es2022', '--charset=utf8', ...(HERE ? ['--alias:three=' + MOD + '/three'] : []), `--outdir=${OUT}/js`, '--log-level=warning', '--legal-comments=eof'], { stdio: 'inherit' })
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;'), dir = (l) => (l === 'ja' ? 'ja/' : ''), urls = []
const head = (l, path, up, title, desc, img, c, more = '') => `<!doctype html>
<html lang="${l}" style="--bg:${c[0]};--accent:${c[1]}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<meta name="description" content="${esc(desc)}"><meta name="theme-color" content="${c[0]}">
<link rel="canonical" href="${BASE + dir(l) + path}">${L.map((x) => `<link rel="alternate" hreflang="${x}" href="${BASE + dir(x) + path}">`).join('')}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${BASE}img/${img}.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M16 2a14 14 0 0 0 0 28z' fill='%23d8452c'/%3E%3Cpath d='M18 2a14 14 0 0 1 0 28z' fill='%232f7f88'/%3E%3C/svg%3E">
<link rel="stylesheet" href="${up}page.css">${more}
<script>/* visit count (GoatCounter, no cookies): page path, title, referring site and screen width only */if(location.hostname==="nishida-s-08.github.io"&&!navigator.webdriver&&self===top)navigator.sendBeacon("https://nsamurai.goatcounter.com/count?"+new URLSearchParams({p:location.pathname,t:document.title,r:document.referrer.split(/[?#]/)[0],s:screen.width,rnd:Math.random().toString(36).slice(2)}))</script></head>`
const cards = (l, up, list) => `<ul class="row">${list.map((v) => `<li><a href="${up + dir(l) + v.id}/"><img src="${up}img/${v.id}.jpg" alt="" width="1200" height="900" loading="lazy"><span>${v[l].q}</span></a></li>`).join('')}</ul>`
for (const l of L) { const u = UI[l], o = l === 'en' ? 'ja' : 'en'
  for (const v of THINGS) { const c = v[l], up = l === 'ja' ? '../../' : '../', path = v.id + '/', out = `${OUT}/${dir(l)}${path}`; fs.mkdirSync(out, { recursive: true }); urls.push(BASE + dir(l) + path)
    const step = (i, h, p, extra = '') => `<section data-step="${i}">${i ? `<h2>${h}</h2>` : `<h1>${h}</h1>`}<p>${p}</p>${extra}</section>`
    fs.writeFileSync(out + 'index.html', head(l, path, up, c.q, c.desc, v.id, [v.color, v.accent], `<script type="module" src="${up}js/page.js"></script>`) + `
<body>
<nav class="bar"><a href="${up + dir(l)}">${u.all}</a><a href="${up + dir(o) + path}" lang="${o}" hreflang="${o}">${u.sw}</a></nav>
<main>
<div class="read">
<div id="stage"><img src="${up}img/${v.id}.jpg" alt="${esc(c.name)}"><canvas aria-hidden="true"></canvas></div>
<div class="text">
${step(0, c.q, c.lead, `<p class="hint">${u.hint}</p>`)}
${c.steps.map(([h, p], i) => step(i + 1, h, p)).join('\n')}
</div>
</div>
<div class="more">${c.more.map(([h, p]) => `<div><h2>${h}</h2><p>${p}</p></div>`).join('\n')}</div>
</main>
<aside class="others"><h2>${u.others}</h2>${cards(l, up, THINGS.filter((x) => x !== v))}</aside>
<footer class="foot"><p>${u.made}</p></footer>
<script type="application/json" id="cfg">${JSON.stringify({ scene: v.scene, times: v.times })}</script>
</body>
</html>
`) }
  const up = l === 'ja' ? '../' : './'; fs.mkdirSync(OUT + '/' + dir(l), { recursive: true }); urls.push(BASE + dir(l))
  fs.writeFileSync(`${OUT}/${dir(l)}index.html`, head(l, '', up, u.title, u.lead, 'zipper', ['#1c2740', '#f0914a']) + `
<body class="home">
<nav class="bar"><span></span><a href="${up + dir(o)}" lang="${o}" hreflang="${o}">${u.sw}</a></nav>
<header><h1>${u.h1 || u.title}</h1><p>${u.lead}</p></header>
<main class="others">${cards(l, up, THINGS)}</main>
<footer class="foot"><p>${u.made}</p></footer>
</body>
</html>
`) }
fs.writeFileSync(OUT + '/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((x) => `<url><loc>${x}</loc></url>`).join('')}</urlset>\n`)
console.log('ページ', urls.length)
