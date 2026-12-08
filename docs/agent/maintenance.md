# PrismSelf · 构建脚本、自动化测试与实机验收

本文件是本仓库的专项维护规则。根目录 [AGENTS.md](../../AGENTS.md) 的项目状态与全局边界继续有效。

## 常用开发与验证命令

```powershell
npm run dev             # Astro 本地开发服务器
npm run typecheck       # Astro check + TypeScript 严格检查
npm run lint            # Oxlint 静态规范检查
npm run test:unit       # Vitest 单元测试（62 用例：量表 45 场景零偏差、简繁转换、内容与存储兼容）
npm run build           # 生成 70 个静态页面与 dist/sitemap.xml
npm run verify:content  # 运行 scripts/verify-content-parity.mjs 校验基线与客户端边界
npm run test:e2e        # 运行 Playwright 端到端回归（桌面 1280×800 + 移动 390×844）
```

组合检查命令：

```powershell
npm run verify:all
```

本地模拟 Cloudflare Workers Static Assets（端口与路由、状态码、缓存头验证）：

```powershell
npm run preview:cf
```

品牌 OG 图片重绘：

```powershell
.\scripts\render-brand-assets.ps1
```

默认输出至 `public/og-image/image.png`。

## 验收检查清单

修改代码或内容并提交前，应确认以下项目全部通过：

1. `npm run typecheck` 与 `npm run lint` 均报告 0 errors / 0 warnings。
2. `npm run test:unit` 全部通过；若改动量表计分或文案，确保 `tests/unit/scales-scoring.test.ts` 与 `tests/unit/i18n-opencc.test.ts` 通过。
3. `npm run build; npm run verify:content` 确认全部 70 个 HTML 页面存在且无 OpenCC 客户端泄漏、无静态页面 React Island 泄漏。
4. `npm run test:e2e` 通过，确认桌面端与移动端下：
   - 0 `console.error` 与 0 `pageerror`；
   - 0 横向滚动溢出；
   - 浅/深色主题、简繁切换、搜索筛选、弹窗与工具/量表/共鸣刻度主流程正常。
5. 若修改 `wrangler.jsonc`、`public/_headers` 或 `public/_redirects`，通过 `npx wrangler dev` 实机验证 `/`, `/zh-hant/`, `/zh-hant`, `.html` 规范化重定向、404 与 `/_astro/*` 响应头。
