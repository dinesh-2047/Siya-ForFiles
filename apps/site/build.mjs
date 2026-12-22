import { mkdirSync, copyFileSync, cpSync, writeFileSync, readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  ArrowUpRight,
  ArrowRight,
  ChevronDown,
  Download,
  BookOpen,
  Menu,
  Check,
  ChevronRight,
  ShieldCheck,
  Plus,
  WifiOff,
  FileCheck2,
  ArrowLeft,
} from 'lucide-react'
import { repo, version, release, binaries, platforms, iosProject } from './releases.mjs'
import { guide, sections } from './guide.mjs'
const out = 'apps/site/out/'
mkdirSync(out + 'docs', { recursive: true })
cpSync('apps/site/assets', out + 'assets', { recursive: true })
for (const [file, name] of [
  ['apps/web/public/siya.svg', 'siya.svg'],
  ['docs/Orbit.png', 'orbit.png'],
  ['node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2', 'geist.woff2'],
  [
    'node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2',
    'serif.woff2',
  ],
])
  copyFileSync(file, out + 'assets/' + name)
writeFileSync(
  out + 'licenses.txt',
  [
    'node_modules/@fontsource-variable/geist/LICENSE',
    'node_modules/@fontsource/instrument-serif/LICENSE',
    'node_modules/lucide-react/LICENSE',
    'docs/TimeBranch-LICENSE.txt',
  ]
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n\n'),
)
copyFileSync('apps/site/sw.js', out + 'sw.js')
const icon = (type, size = 18) =>
  renderToStaticMarkup(createElement(type, { size, strokeWidth: 1.85, 'aria-hidden': true }))
const mark = (id, size = 22) =>
  '<img src="/assets/' + id + '.svg" width="' + size + '" height="' + size + '" alt="">'
const logo = '<a class="brand" href="/" aria-label="Siya home">' + mark('siya', 36) + 'Siya</a>'
const osLinks = platforms
  .map((p) =>
    p.packages
      .map(
        ([label, name]) =>
          `<a data-os="${p.id}" href="${binaries + name}">${mark(p.id)}${p.label}${p.packages.length > 1 ? ' · ' + label : ''}${icon(Download, 16)}</a>`,
      )
      .join(''),
  )
  .join('')
const faq = [
  [
    'Can I use Siya without an internet connection?',
    'Yes. Install the app and you can disconnect before the first launch. The downloads include the document tools, OCR data and the optional English voice model. On Linux, install any missing system libraries before going offline.',
  ],
  [
    'Where do my files go?',
    'The app processes files on your device. When you save, you choose where the new copy goes. A folder in a cloud storage service can still sync through that service. Use a local folder to keep everything offline.',
  ],
  [
    'Is Siya free?',
    'Yes. You can use all the included tools without an account, subscription or usage limit. File size and memory limits still apply.',
  ],
  [
    'Can I install it on an iPhone or iPad?',
    'You can build the app for iOS or iPadOS 17+ with a Mac, Xcode and an Apple signing team. The developer ZIP includes the offline tools. There is no direct installation from Safari. See the <a href="/docs#ios">iPhone and iPad guide</a>.',
  ],
  [
    'Why does my device show a security warning?',
    'Windows Setup is unsigned, Mac apps use ad hoc signatures without notarization, and Android uses a preview key. Keep system protections on. Check the <a href="/docs#verify">installation guide</a> before proceeding.',
  ],
]
const hero = `
<section class="hero"><div class="wrap hero-inner">
 <div class="copy">
  <a class="version" href="${release}"><i></i>${version} preview ${icon(ChevronRight, 14)}</a>
  <h1>Your files.<br><em>Fully offline.<svg viewBox="0 0 355 18" preserveAspectRatio="none" aria-hidden="true"><path d="M4 15Q147 -5 350 9Q210 4 120 12" stroke="currentColor" fill="currentColor" stroke-width="3" stroke-linecap="round"/></svg></em></h1>
  <p>Merge, compress, convert and sign files right on your device. No uploads, no accounts, no internet needed.</p>
  <div class="actions">
   <div class="picker">
    <div class="split"><a class="primary" href="#downloads" id="main-download">${icon(Download, 20)}<span>Download Siya</span></a>
     <button id="switch" aria-label="Choose a different platform" aria-controls="systems" aria-expanded="false" hidden>${icon(ChevronDown, 19)}</button></div>
    <div id="systems" hidden>${osLinks}<a href="/docs#ios">${mark('apple')}iPhone &amp; iPad setup${icon(ArrowRight, 16)}</a></div>
   </div>
   <a class="secondary" href="/docs">${icon(BookOpen, 19)}Read docs</a>
  </div>
  <div class="meta">${icon(Check, 16)} Free to use <span>·</span> ${icon(WifiOff, 16)} Works offline</div>
 </div>
 <div class="art" aria-hidden="true"><img src="/assets/folder.svg" fetchpriority="high" width="640" height="540" alt=""></div>
</div></section>
<section class="wrap downloads" id="downloads">
 <div class="section-title"><h2>Downloads</h2><a class="subtle" href="${release}">Release notes ${icon(ArrowUpRight, 17)}</a></div>
 <div class="cards">${platforms
   .map(
     (p) => `<article id="${p.id}">
 <div class="card-head">${mark(p.id, 34)}<h3>${p.label}</h3></div>
 <p>${p.requires}</p>
 <div class="card-buttons">${p.packages.map(([label, file]) => `<a href="${binaries + file}" aria-label="Download ${p.label} ${label}">${icon(Download, 17)}${p.packages.length > 1 ? label : 'Download ' + label}</a>`).join('')}</div>
 </article>`,
   )
   .join('')}</div>
 <div class="apple-project">
  ${mark('apple', 26)}
  <div><h3>iPhone &amp; iPad <span>Developer preview</span></h3><p>Requires a Mac with Xcode and Apple signing. <a href="/docs#ios">Setup guide</a></p></div>
  <a class="project-link" href="${iosProject}">${icon(Download, 17)} Download Xcode project</a>
 </div>
 <div class="after"><p>${icon(ShieldCheck, 18)}Preview builds may trigger system warnings. <a href="/docs#verify">Installation help</a></p><a href="${binaries}SHA256SUMS.txt">${icon(FileCheck2, 16)} SHA-256 checksums</a></div>
</section>
<section class="wrap faq" id="faq"><div><h2>Common questions</h2><a class="text-link" href="/docs">Explore the docs ${icon(ArrowRight, 17)}</a></div>
<div>${faq.map(([q, a]) => `<details><summary>${q}${icon(Plus, 20)}</summary><p>${a}</p></details>`).join('')}</div></section>`
const docs = `<div class="wrap doc-layout"><aside><a href="/#downloads">${icon(ArrowLeft, 16)} Back to downloads</a><nav aria-label="On this page"><strong>Documentation</strong>${sections.map(([id, title]) => `<a href="#${id}">${title}</a>`).join('')}</nav></aside>
<article class="guide">${guide}<a class="primary" href="/#downloads">${icon(Download)} Get Siya</a></article></div>`
function page(isDocs = false) {
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${isDocs ? 'Documentation · Siya' : 'Siya — Offline file tools for desktop and Android'}</title>
<meta name="description" content="Download Siya for Windows, macOS, Linux and Android. Merge, compress, sign and convert files offline. Read the installation and usage guides.">
<link rel="icon" href="/assets/siya.svg"><link rel="preload" href="/assets/geist.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css"><script defer src="/assets/site.js"></script></head>
<body class="${isDocs ? 'docs' : 'home'}"><a class="skip" href="#content">Skip to content</a>
<header><div class="wrap top">${logo}
<nav id="navigation" aria-label="Main"><a href="/#downloads">Downloads</a><a href="/docs" ${isDocs ? 'aria-current="page"' : ''}>Documentation</a><a href="/#faq">FAQ</a></nav>
<a class="github" href="${repo}">${mark('github', 19)}GitHub ${icon(ArrowUpRight, 16)}</a>
<button class="menu" aria-label="Toggle navigation" aria-controls="navigation" aria-expanded="false">${icon(Menu, 23)}</button>
</div></header>
<main id="content">${isDocs ? docs : hero}</main>
<footer><div class="wrap">${logo}<span>Made for offline use.</span><a href="/docs#privacy">Privacy</a><a href="/licenses.txt">Licenses</a><a href="${repo}">Source ${icon(ArrowUpRight, 15)}</a></div></footer></body></html>`
}
writeFileSync(out + 'index.html', page())
writeFileSync(out + 'docs/index.html', page(true))
writeFileSync(
  out + '404.html',
  '<!doctype html><html lang="en"><title>Page unavailable · Siya</title><h1>Page unavailable</h1><a href="/">Return to Siya downloads</a></html>',
)
