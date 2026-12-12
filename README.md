# PrismSelf

<p align="center">
  <img src="public/icon/logo.svg" width="128" alt="PrismSelf logo">
</p>

<p align="center">
  <strong>性别 · 心理 · 人际</strong><br>
  围绕性别理论、心理概念与人际关系的中文知识库
</p>

<p align="center">
  <a href="https://prismself.vip"><img src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E8%AE%BF%E9%97%AE-prismself.vip-2f6f73?style=flat-square" alt="在线访问"></a>
  <img src="https://img.shields.io/badge/%E5%B9%B3%E5%8F%B0-%E6%B5%8F%E8%A7%88%E5%99%A8-247344?style=flat-square" alt="浏览器">
  <img src="https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF-MIT%20%2F%20CC%20BY--NC--SA%204.0-1f5f9c?style=flat-square" alt="MIT / CC BY-NC-SA 4.0 License">
</p>

<p align="center">
  <a href="README.md">简体中文</a> ·
  <a href="README.zh-Hant.md">繁體中文</a>
</p>

## 项目简介

PrismSelf 是围绕性别理论、心理概念与人际关系的中文知识库，提供概念分析、专题指南、术语索引、社群记录、共鸣刻度、自评量表和关系沟通工具。无需注册即可访问内容和使用工具。

项目基于 Astro + React + TypeScript + Tailwind CSS 构建为纯静态站点，在构建期通过 OpenCC 与专业词表生成简体中文与繁体中文两套静态页面，并部署至 Cloudflare Workers Static Assets。

## 功能概览

- 首页导航：提供站内双语搜索、分类筛选、最近更新与内容入口。
- 概念分析：梳理性别理论、心理概念、人际吸引与冲突等主题。
- 专题指南：整理谱系身份、性别术语与关系议题等长篇内容。
- 术语索引：收录哲学、心理学、SOGIESC、性学与社会学术语，支持检索、分类与关联词跳转。
- 自评量表：在浏览器本地作答并计算多维得分，生成雷达图与结果说明卡片。
- 共鸣刻度：以宾果式条目记录谱系、性别与神经多样性体验，支持结果图导出。
- 关系工具：梳理亲密关系需求、沟通偏好与个人边界，制作可选配色与字体的自我介绍卡并导出图片。

## 界面预览

<p align="center">
  <img src="screenshots/PixPin_2026-06-29_21-55-25.png" width="80%" alt="PrismSelf 浅色界面预览">
  <br>
  <img src="screenshots/PixPin_2026-06-29_21-55-39.png" width="80%" alt="PrismSelf 深色界面预览">
</p>

## 使用方式

### 在线访问

访问 <https://prismself.vip> 即可。打开页面时，优先使用上次手动选择的语言，其次按浏览器语言顺序匹配简体或繁体，默认显示简体。繁体首页位于 `/zh-hant`，繁体子页面使用 `/zh-hant/` 前缀。页面在构建阶段静态生成，由静态资源边缘节点分发。

### 本地开发与构建

需要 Node.js 24（最低版本为 22.23.4）：

```powershell
npm install
npm run dev          # 启动本地开发服务器
npm run build        # 构建 ./dist 静态产物（含简繁 70 个页面与 sitemap.xml）
npm run preview      # 本地预览构建产物
npm run preview:cf   # 使用 wrangler dev 模拟 Cloudflare Static Assets 路由与缓存头
```

### 质量校验与测试

```powershell
npm run typecheck       # Astro + TypeScript 类型检查
npm run lint            # Oxlint 静态检查
npm run test:unit       # Vitest 单元测试（评分基线、简繁词表、内容完整性、存储兼容）
npm run verify:content  # 校验 ./dist 构建产物、元信息、静态孤岛与客户端体积边界
npm run test:e2e        # Playwright 端到端回归测试（桌面端 1280×800 + 移动端 390×844）
```

## 隐私与数据

- 自评量表、关系工具和导出内容默认在浏览器本地处理，不上传服务器。
- 手动切换语言或主题时，浏览器使用本地存储和 Cookie 记住选择；量表作答进度与工具暂存仅保留在当前会话刷新范围或用户本地存储键中，兼容既有存储结构。
- 自我介绍卡中的在线字体只在主动选中时从 jsDelivr 下载所需字形，不会上传填写内容；读取本机字体列表需经浏览器授权，仅在本地使用。
- 生产环境的页面会加载 VibeCafé 访问统计脚本，用于匿名统计页面浏览量：它在浏览器本地生成一个随机访客 ID（localStorage 键名以 `vc:telemetry:visitor:` 开头），并以不携带 Cookie 的请求上报 pageview 事件，不涉及量表、工具或导出内容的任何数据。浏览器启用“禁止跟踪”（DNT）或 Global Privacy Control（GPC）时不会收集和上报；本地预览环境不加载该脚本。详见 [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md)。
- 本项目不要求注册账号，也不以知识库功能为目的收集访问者填写的个人结果。
- 如果主动截图、导出或分享页面结果，请先确认其中不包含不愿公开的信息。

## 内容边界

- 内容用于学习与自我探索，不构成医疗、心理、法律或其他专业建议。
- 页面中的自评量表、共鸣刻度和互动工具不能替代正式评估、诊断、身份判定或专业支持。
- 涉及身份、社群和关系议题的内容以尊重差异、避免污名化和避免替读者下结论为原则。
- 术语解释会尽量保留必要语境；同一概念在不同学科、传统或社群中可能存在不同定义和用法。

## 许可协议

本知识库采用双许可：

- 代码与工程文件：MIT License，见 [LICENSE](./LICENSE)。
- 文档及网站预设内容：Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International（CC BY-NC-SA 4.0），仅授权非商业使用，改编内容须以相同方式共享；见 [LICENSE-CONTENT.md](./LICENSE-CONTENT.md)。

第三方软件、内容和外部服务不因被本项目引用、加载或展示而自动纳入上述许可；第三方量表材料、参与者原始表达、未公开原始数据和个人信息等具体边界见 [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md)。

## 反馈与贡献

内容纠错和功能建议请提交至 [Issues](https://github.com/KrelinnBios/PrismSelf/issues)。
