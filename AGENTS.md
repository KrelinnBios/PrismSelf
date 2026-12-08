# AGENTS.md

本文件适用于整个仓库，作为 AI 编码代理修改页面、内容与工程文件时的项目规范。除非用户另有要求，使用中文回复和说明。

## 项目状态

这是理解本仓库的最高优先级前提。

- PrismSelf 已完成从独立 HTML 向基于 **Astro 5 + React 19 + TypeScript + Tailwind CSS v4 + MDX + OpenCC（构建期）** 静态内容站点的架构迁移，功能和内容已稳定定型。
- 本项目不再承担大规模内容扩张或后端化演进；后续维护限于缺陷修复、可访问性与兼容性调整、内容勘误更新、测试完善和必要的文档修正。
- 除非用户明确要求新增内容或功能，否则默认把当前实现视为最终形态，不主动引入无实际需求的服务端状态、账户系统或数据库。

## 信息优先级

遇到描述冲突时按以下顺序判断：

1. 用户当前明确要求。
2. 当前仓库的 `src/`、`public/`、`astro.config.mjs` 等源码与配置。
3. 本文件记录的实现约束与专项规范。
4. `README.md` 等面向使用者的说明文字。

## 项目概览

PrismSelf 是围绕性别理论、心理概念与人际关系的中文知识库，提供概念分析、专题指南、术语索引、社群记录、共鸣刻度、自评量表和关系沟通工具。

- 项目基于 Astro 静态生成（`output: 'static'`，构建目录 `./dist`），仅在交互区域按需使用 React Islands，纯内容页（Guides、Topics）零客户端框架水合。
- 构建阶段通过 `opencc-js`（`cn -> t` + 人工覆盖表）直接产出 `/`（简体）与 `/zh-hant/`（繁体）两套完整静态页面；浏览器端**绝不**引入 `opencc-js`。
- 部署目标为 Cloudflare Workers Static Assets（`wrangler.jsonc` 指向 `./dist`）。
- 页面内容用于学习、自我探索和个人理解辅助，不构成医疗、心理、法律或其他专业建议。
- 代码与工程文件采用 MIT License；有权许可的原创文档和网站预设内容采用 CC BY-NC-SA 4.0。

## 目录与关键文件

| 路径 | 职责 |
| --- | --- |
| `src/pages/` | Astro 页面路由（`index`、`404`、各分类简体及 `/zh-hant/` 镜像、`sitemap.xml.ts`） |
| `src/layouts/` | 公共页面壳：`BaseLayout.astro`、`ContentLayout.astro`、`InteractiveLayout.astro` |
| `src/components/` | UI 组件、首页模块（`home/`）、内容渲染组件（`content/`）、目录导航（`navigation/`）、交互页外壳（`interactive/`）、共享元件（`shared/`） |
| `src/content/` | Zod 校验的内容集合：`analyses/`（JSON）、`guides/`（MDX）、`glossaries/`（JSON）、`topics/`（MDX） |
| `src/features/` | 交互业务模块：`bingos/`（共鸣刻度）、`scales/`（9 套量表定义/引擎/组件）、`tools/`（关系需求菜单、自我介绍卡）及各自 `registry.ts` |
| `src/config/` | `site.ts`（站点元信息与全局常数）、`catalog.ts`（首页目录/搜索索引/更新记录与 sitemap 聚合） |
| `src/i18n/` | 构建期 OpenCC 转换、人工词表覆盖（`overrides.ts`）、路径规范化与 UI 文案 |
| `src/lib/` | 客户端 localStorage / sessionStorage 封装、Canvas 导出工具、SEO 结构化数据、排版工具 |
| `src/styles/` | 全局设计令牌（`tokens.css`）、全局基础样式（`global.css`）及分类样式（`categories/*.css`） |
| `src/scripts/` | 公共 Chrome 客户端脚本（`site-chrome.ts`：主题切换、语言持久化、支持弹窗、移动端提示、滚动条与隐私受控访问统计） |
| `public/` | 静态透传资源（`icon/`、`og-image/`、`assets/`、`robots.txt`、`_headers`、`_redirects`） |
| `scripts/` | 工程校验与品牌资源脚本（`verify-content-parity.mjs`、`render-brand-assets.ps1`） |
| `tests/` | Vitest 单元测试（`unit/`）、Playwright E2E（`e2e/`）与基线夹具（`fixtures/`） |
| `astro.config.mjs`、`wrangler.jsonc` | Astro 构建（含 `zh-hant.html -> zh-hant/index.html` 整理）与 Cloudflare 静态部署配置 |

## 开始任务前

- 先读取目标模块、所在分类布局/样式及测试文件，不凭猜测直接改写业务逻辑。
- 修改共享布局、样式或引擎前，确认受影响的分类或量表范围。
- 涉及新增、删除或重命名内容时，关注 `src/content.config.ts`、`src/config/catalog.ts` 排序列表以及 `verify-content-parity.mjs` / 单元测试断言。

## 修改原则

- 保持项目为纯静态部署，不引入需要 Worker 服务端动态渲染或数据库的功能。
- 使用 UTF-8 保存文本，不引入大面积无关格式化。
- 严禁在客户端脚本（`src/scripts/*.ts`）或 React Islands（`*.tsx`）中导入 `opencc-js` / `src/i18n/opencc.ts` / `src/i18n/ui.ts`；全部简繁文本在 Astro 服务端组件或构建期数据工厂预转换后作为 props 传入。
- 静态Guides/Topics页应保持零 React Island水合。
- 保留既有的 `localStorage` / `sessionStorage` 键名与数据结构兼容，不将作答结果、工具输入或隐私偏好上传至任何远端接口。
- 访问统计严格遵守本地环境跳过与 DNT / GPC 信号拦截。
- 新增或修改交互时同时验证桌面端与移动端布局、浅色/深色主题、键盘导航和焦点管理。

## 字体体系

- 全局字体令牌集中在 `src/styles/tokens.css`：`--font-ui`、`--font-body`、`--font-heading`、`--font-reading`、`--font-mono`。
- 简体采用 Noto Sans SC / Noto Serif SC，繁体采用对应 TC 字族，随 `<html lang>` 自动切换；由单一 Google Fonts 样式表按需加载并配系统回退。
- 雷达图与关系需求菜单 Canvas 导出从当前语言的 CSS 字体令牌读取字族，等待字体就绪后再测量与导出；自我介绍卡（`src/features/tools/self-intro-card/`）的本机字体探测（`queryLocalFonts` / Canvas probe）与按需 jsDelivr 在线字体功能保持独立，且不得将其 CSS 字体族名称（如 `"Noto Sans SC"`）交给 OpenCC 转换。

## 专项规范导航

- [pages](docs/agent/pages.md)：内容集合、交互功能入口、页面新增/修改与 URL 规范。
- [assets-cache](docs/agent/assets-cache.md)：样式分层、Vite 内容哈希静态资源与 Cloudflare 缓存策略。
- [maintenance](docs/agent/maintenance.md)：开发构建、单元测试、内容一致性检查、Playwright E2E 与实机验收。

## 文档同步

- `README.md` 与 `README.zh-Hant.md` 面向项目使用者；顶部 logo 统一指向 `public/icon/logo.svg`，需保持专业边界、隐私说明与 MIT / CC BY-NC-SA 4.0 许可准确完整。
- 修改公开路由、构建命令或架构边界时，同步检查本文件与 `docs/agent/*.md`。

## 提交约定

- 一个提交聚焦一个明确主题，避免混入临时导出或测试产物。
- 不提交 `dist/`、`.astro/`、`.wrangler/`、`test-results/`、`playwright-report/` 或本地预览截图。
