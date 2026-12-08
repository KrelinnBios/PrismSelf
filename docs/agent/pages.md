# PrismSelf · 页面、内容集合与路由维护

本文件是本仓库的专项维护规则。根目录 [AGENTS.md](../../AGENTS.md) 的项目状态与全局边界继续有效。

## 页面与路由组织

站点所有公开 URL 在构建时同时生成简体（`/` 根路径）与繁体（`/zh-hant/` 前缀）两套静态 HTML，入口位于 `src/pages/` 与 `src/pages/zh-hant/`：

- 首页与 404：`index.astro`、`404.astro`
- 内容集合页：`Analyses/[slug].astro`、`Guides/[slug].astro`、`Glossaries/[slug].astro`、`Topics/[slug].astro`
- 交互功能页：`Bingos/[slug].astro`、`Scales/[slug].astro`、`Tools/[slug].astro`
- 站点地图：`src/pages/sitemap.xml.ts`（构建自动生成全量简繁 `<url>` 及 `xhtml:link`）

## 修改现有页面

- 标题、描述、标签与首页卡片元数据分别定义在对应内容文件 Frontmatter / JSON 或 `src/features/*/registry.ts` 中，**不要**在多处手写重复入口。
- 页面 `<title>` 与 `og:title` 统一通过 `src/lib/seo/metadata.ts` 自动拼接为 `PrismSelf - <页面名>`（首页使用 `PrismSelf - 性别·心理·人际`）。
- 若页面发生读者可见的实质内容更新，更新对应条目的 `updatedAt` 字段（ISO 日期 `YYYY-MM-DD`），首页“最近更新”跑马灯会在下次构建时自动按日期降序排列。
- 站内相对链接与跳转链接在进入繁体页构建时会由 `localizePath` / `convertHtmlToTraditional` 自动加上 `/zh-hant` 前缀。

## 新增或调整内容条目

1. **概念分析 / 指南 / 术语 / 专题**：在 `src/content/{analyses,guides,glossaries,topics}/` 下添加或编辑符合 `src/content.config.ts` Zod Schema 的 JSON 或 MDX 文件，并在 `src/config/catalog.ts` 的 `CATEGORY_DEFS` 排序列表登记 `originalPath`（或确认默认排序）。
2. **共鸣刻度 / 自评量表 / 工具**：分别更新 `src/features/bingos/definitions/`、`src/features/scales/{definitions,texts,engines}/`、`src/features/tools/` 与对应 `registry.ts`。
3. 如涉及新的专业术语简繁专名或容易误转词条，将映射补充到 `src/i18n/overrides.ts` 的 `PROTECTED_PHRASES` 或 `TRADITIONAL_OVERRIDES`。

## URL 与重定向兼容

- 公开访问路径保留原有目录大小写与无 `.html` 后缀规范（`build.format = 'file'` + Cloudflare `html_handling = 'auto-trailing-slash'`）。
- 繁体首页由 `astro.config.mjs` 的 `prismself-zh-hant-index-dir` 构建钩子从 `dist/zh-hant.html` 整理为 `dist/zh-hant/index.html`，配合 `public/_redirects`（`/zh-hant /zh-hant/ 308`）确保 `/zh-hant` 与 `/zh-hant/` 均正常访问。
