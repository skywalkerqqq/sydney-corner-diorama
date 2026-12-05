# Sydney Corner Diorama

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![three.js](https://img.shields.io/badge/three.js-r180-blue.svg)](https://threejs.org/)
[![No build step](https://img.shields.io/badge/build-none-green.svg)](#running)
[![English](https://img.shields.io/badge/Language-English-blue.svg)](README.md)
[![中文](https://img.shields.io/badge/语言-中文-red.svg)](README.zh-CN.md)

> 🏠 An interactive three.js diorama of a cream-white corner terrace in Kirribilli, Sydney, built entirely from code-generated geometry.

**[简体中文](README.zh-CN.md)**

---

## 📖 Overview

This repository contains **two standalone scenes** sharing the same building, base, and rendering pipeline:

| Scene | Path | Trees | Palette | Server |
| --- | --- | --- | --- | --- |
| 🌸 Jacaranda Corner | `/` (root) | Seven flowering jacarandas | Violet & cream | `node server.mjs` → port 4173 |
| 🌼 Osmanthus Corner | [`v2/`](v2/) | Seven fragrant osmanthus trees | Gold & cream | `cd v2 && node server.mjs` → port 4173 |

Both are small, self-contained static sites. Every mesh, texture, and animation is generated at runtime in JavaScript — there are no external image, audio, or model assets.

## ✨ Features

- 🏘️ **Three-storey corner building** with a curved corner entrance, balcony, parapet, chimney, sash and French windows.
- 🌳 **Seven procedurally grown trees** with instanced foliage and blossoms, using seeded random layout for reproducible scenes.
- 🌅 **Three lighting periods** — day / dusk / night — with animated window glow, awning light, and sky/material transitions.
- 🖱️ **Orbit interaction** — drag to rotate, wheel to zoom, click a canopy to trigger falling blossoms.
- 🎹 **Keyboard shortcuts** — `1` / `2` / `3` switch periods, `R` resets the camera.
- 🎨 **Post-processing** in the `v2/` scene via bundled EffectComposer + UnrealBloomPass.
- 📦 **Zero build step** — bundled `vendor/` modules, served by a small Node static server.

## 🚀 Running

Requires Node.js (ES modules). No `npm install` is needed to run the bundled scenes.

```bash
# Jacaranda Corner
node server.mjs
# → http://localhost:4173

# Osmanthus Corner
cd v2 && node server.mjs
# → http://localhost:4173
```

`npm start` / `npm run dev` are aliases for `node server.mjs`. Set `PORT` to use a different port.

## 📁 Structure

```
├── index.html            # Jacaranda Corner entry
├── server.mjs            # minimal static server
├── src/
│   ├── main.js           # interaction & animation loop
│   ├── style.css
│   └── scene/            # building, trees, petals, materials, periods, ...
├── vendor/               # bundled three.js + addons
├── v2/                   # Osmanthus Corner (same structure, own assets)
│   ├── index.html
│   ├── server.mjs
│   ├── src/
│   └── vendor/
├── README.md
├── README.zh-CN.md
└── LICENSE
```

## 📝 Attribution

This is a **recreation / study project**. The original idea and reference material come from:

- **[Tato 灵感发芽站｜AI 实战与项目笔记](https://pcnnazt82xpf.feishu.cn/wiki/Dms2w3aiViqqKgkD7uwco8Nbndf)** (土豆 / Tato)

The linked document is the inspiration and reference source only; it does not imply endorsement by the original author. The 3D scenes here are an independent, non-commercial implementation built with three.js. The depiction of a Sydney streetscape is a stylised study, not a reconstruction of a specific real property.

Third-party notice: three.js and its bundled addons in `vendor/` are distributed under the MIT License; their original license notices are preserved in the bundled source.

## 📄 License

MIT © skywalkerqqq — see [LICENSE](LICENSE).
