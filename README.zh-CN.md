# 悉尼街角微缩场景

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![three.js](https://img.shields.io/badge/three.js-r180-blue.svg)](https://threejs.org/)
[![无需构建](https://img.shields.io/badge/构建-无需-green.svg)](#本地运行)
[![English](https://img.shields.io/badge/Language-English-blue.svg)](README.md)
[![中文](https://img.shields.io/badge/语言-中文-red.svg)](README.zh-CN.md)

> 🏠 用 three.js 制作的悉尼 Kirribilli 奶油白街角小楼微缩场景，所有几何体与材质均由代码实时生成。

**[English](README.md)**

---

## 📖 项目简介

本仓库包含**两个独立场景**，共用同一栋小楼、底座与渲染管线：

| 场景 | 路径 | 树木 | 配色 | 启动 |
| --- | --- | --- | --- | --- |
| 🌸 蓝花楹街角（Jacaranda Corner） | `/`（根目录） | 七棵蓝花楹 | 紫罗兰与奶油白 | `node server.mjs` → 4173 端口 |
| 🌼 桂花街角（Osmanthus Corner） | [`v2/`](v2/) | 七棵桂花树 | 金色与奶油白 | `cd v2 && node server.mjs` → 4173 端口 |

两者都是自包含的静态站点，所有网格、纹理与动画都在 JavaScript 运行时生成，没有外部图片、音频或模型文件。

## ✨ 功能

- 🏘️ **三层街角小楼**：弧形转角入口、阳台、女儿墙、烟囱，配上下推拉窗与法式窗。
- 🌳 **七棵程序化生成的树**：实例化叶片与花朵，用固定随机种子布局，场景可复现。
- 🌅 **三种时段**：白天／黄昏／夜晚，窗光、雨棚灯与天空及材质随之过渡。
- 🖱️ **鼠标交互**：拖拽旋转、滚轮缩放、点击树冠触发落花。
- 🎹 **键盘快捷键**：`1`／`2`／`3` 切换时段，`R` 复位相机。
- 🎨 **后期处理**：`v2/` 场景内置 EffectComposer + UnrealBloomPass。
- 📦 **零构建**：`vendor/` 内已打包 three.js 模块，用一个轻量 Node 静态服务器运行。

## 🚀 本地运行

需要 Node.js（ES Module）。运行内置场景无需 `npm install`。

```bash
# 蓝花楹街角
node server.mjs
# → http://localhost:4173

# 桂花街角
cd v2 && node server.mjs
# → http://localhost:4173
```

`npm start` / `npm run dev` 等同于 `node server.mjs`；可用 `PORT` 环境变量改端口。

## 📁 目录结构

```
├── index.html            # 蓝花楹街角入口
├── server.mjs            # 极简静态服务器
├── src/
│   ├── main.js           # 交互与动画循环
│   ├── style.css
│   └── scene/            # 建筑、树、花瓣、材质、时段等
├── vendor/               # 打包的 three.js 与 addons
├── v2/                   # 桂花街角（结构相同，独立资源）
│   ├── index.html
│   ├── server.mjs
│   ├── src/
│   └── vendor/
├── README.md
├── README.zh-CN.md
└── LICENSE
```

## 📝 出处说明

本项目为**复刻／学习作品**，原始创意与参考资料来自：

- **[Tato 灵感发芽站｜AI 实战与项目笔记](https://pcnnazt82xpf.feishu.cn/wiki/Dms2w3aiViqqKgkD7uwco8Nbndf)**（土豆 / Tato）

该文档仅作为灵感与参考来源，不代表原作者背书。这里的 3D 场景是使用 three.js 独立实现的非商业作品；悉尼街景为风格化演绎，并非对某栋真实建筑的复原。

第三方声明：`vendor/` 中的 three.js 及其 addons 采用 MIT 许可证，原始许可声明已保留在打包源码中。

## 📄 许可证

MIT © skywalkerqqq — 详见 [LICENSE](LICENSE)。
