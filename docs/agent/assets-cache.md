# PrismSelf · 样式体系、静态资源与缓存一致性

本文件是本仓库的专项维护规则。根目录 [AGENTS.md](../../AGENTS.md) 的项目状态与全局边界继续有效。

## 样式与资源分层

- **全局令牌与基础样式**：`src/styles/tokens.css`（字体变量 `--font-*`、浅/深色配色、圆角、阴影与移动端排版变量）与 `src/styles/global.css`。
- **分类共享样式**：`src/styles/categories/{home,analyses,guides,glossaries,topics,bingos,scales,tools}.css`，由各分类对应的布局或页面包装组件显式导入，确保按页按需打包。
- **透传静态资源**：`public/icon/`、`public/og-image/`、`public/assets/*.webp`、`public/robots.txt`、`public/_headers`、`public/_redirects`，构建时原样复制进 `dist/` 根目录。

## 自动化版本哈希与缓存策略

Astro + Vite 在构建时自动为所有打包后的 CSS 与 JS 生成内容哈希文件名（位于 `dist/_astro/*.css`、`dist/_astro/*.js`），不再需要人工在 HTML 中维护 `?v=YYYYMMDDX` 查询参数。

缓存头由 `public/_headers` 统一配置给 Cloudflare Static Assets：

- `/*`（HTML 页面及未哈希路径）：`Cache-Control: public, max-age=0, must-revalidate`
- `/_astro/*`（带内容哈希的构建产物）：`Cache-Control: public, max-age=31536000, immutable`
- `/assets/*`、`/icon/*`、`og-image/*`：分别配置长效或中期缓存策略。

## 构建期体积与客户端边界

- **严禁将 `opencc-js` 打入客户端产物**：`src/i18n/opencc.ts`、`src/i18n/ui.ts` 与依赖它们的模块（如 `presets.ts`）只能运行在构建期；客户端 `.tsx` 组件与 `src/scripts/*.ts` 只接收预本地化后的纯文本、标签或搜索字符串。
- **按分类控制水合边界**：`Guides/` 与 `Topics/` 页面不得包含 `<astro-island>`；需要导图的重依赖（如 `html2canvas`）采用动态 `import()` 按需分包加载。
- 每次改动资源后可通过 `npm run build` 检查 `dist/_astro/` 产物体积，并通过 `npm run verify:content` 自动断言客户端包中零 `opencc` 残留。
