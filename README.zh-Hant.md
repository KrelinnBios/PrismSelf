# PrismSelf

<p align="center">
  <img src="public/icon/logo.svg" width="128" alt="PrismSelf logo">
</p>

<p align="center">
  <strong>性別 · 心理 · 人際</strong><br>
  圍繞性別理論、心理概念與人際關係的中文知識庫
</p>

<p align="center">
  <a href="https://prismself.vip"><img src="https://img.shields.io/badge/%E7%B7%9A%E4%B8%8A%E9%80%A0%E8%A8%AA-prismself.vip-2f6f73?style=flat-square" alt="線上造訪"></a>
  <img src="https://img.shields.io/badge/%E5%B9%B3%E5%8F%B0-%E7%80%8F%E8%A6%BD%E5%99%A8-247344?style=flat-square" alt="瀏覽器">
  <img src="https://img.shields.io/badge/%E8%A8%B1%E5%8F%AF-MIT%20%2F%20CC%20BY--NC--SA%204.0-1f5f9c?style=flat-square" alt="MIT / CC BY-NC-SA 4.0 License">
</p>

<p align="center">
  <a href="README.md">简体中文</a> ·
  <a href="README.zh-Hant.md">繁體中文</a>
</p>

## 專案簡介

PrismSelf 是圍繞性別理論、心理概念與人際關係的中文知識庫，提供概念分析、專題指南、術語索引、社群記錄、共鳴刻度、自評量表和關係溝通工具。無需註冊即可存取內容和使用工具。

本專案基於 Astro + React + TypeScript + Tailwind CSS 建置為純靜態網站，於建置階段透過 OpenCC 與專業詞表產生簡體中文與繁體中文兩套靜態頁面，並部署至 Cloudflare Workers Static Assets。

## 功能概覽

- 首頁導覽：提供站內雙語搜尋、分類篩選、最近更新與內容入口。
- 概念分析：梳理性別理論、心理概念、人際吸引與衝突等主題。
- 專題指南：整理譜系身分、性別術語與關係議題等長篇內容。
- 術語索引：收錄哲學、心理學、SOGIESC、性學與社會學術語，支援檢索、分類與關聯詞跳轉。
- 自評量表：在瀏覽器本機作答並計算多維分數，產生雷達圖與結果說明卡片。
- 共鳴刻度：以賓果式條目記錄譜系、性別與神經多樣性體驗，支援結果圖匯出。
- 關係工具：梳理親密關係需求、溝通偏好與個人邊界，製作可選配色與字型的自我介紹卡並匯出圖片。

## 介面預覽

<p align="center">
  <img src="screenshots/PixPin_2026-06-29_21-55-25.png" width="80%" alt="PrismSelf 淺色介面預覽">
  <br>
  <img src="screenshots/PixPin_2026-06-29_21-55-39.png" width="80%" alt="PrismSelf 深色介面預覽">
</p>

## 使用方式

### 線上造訪

造訪 <https://prismself.vip> 即可。開啟頁面時，優先使用上次手動選擇的語言，其次依瀏覽器語言順序比對簡體或繁體，預設顯示簡體。繁體首頁位於 `/zh-hant`，繁體子頁面使用 `/zh-hant/` 前綴。頁面在建置階段靜態產生，由靜態資源邊緣節點分發。

### 本機開發與建置

建議使用 Node.js 24（最低版本為 22.23.4）：

```powershell
npm install
npm run dev          # 啟動本機開發伺服器
npm run build        # 建置 ./dist 靜態產物（含簡繁 70 個頁面與 sitemap.xml）
npm run preview      # 本機預覽建置產物
npm run preview:cf   # 使用 wrangler dev 模擬 Cloudflare Static Assets 路由與快取標頭
```

### 品質檢核與測試

```powershell
npm run typecheck       # Astro + TypeScript 型別檢查
npm run lint            # Oxlint 靜態檢查
npm run test:unit       # Vitest 單元測試（計分基準、簡繁詞表、內容完整性、儲存相容）
npm run verify:content  # 檢核 ./dist 建置產物、中繼資料、靜態孤島與用戶端體積邊界
npm run test:e2e        # Playwright 端到端回歸測試（桌面端 1280×800 + 行動端 390×844）
```

## 隱私與資料

- 自評量表、關係工具與匯出內容預設在瀏覽器本機處理，不上傳伺服器。
- 手動切換語言或主題時，瀏覽器使用本機儲存空間與 Cookie 記住選擇；量表作答進度與工具暫存僅保留於目前工作階段重新整理範圍或使用者本機儲存鍵中，相容既有儲存結構。
- 自我介紹卡中的線上字型只在使用者主動選取時從 jsDelivr 下載所需字形，不會上傳填寫內容；讀取本機字型清單需經瀏覽器授權，僅在本機使用。
- 正式環境的頁面會載入 VibeCafé 訪問統計腳本，用於匿名統計頁面瀏覽量：它在瀏覽器本機產生隨機訪客 ID（localStorage 鍵名以 `vc:telemetry:visitor:` 開頭），並以不攜帶 Cookie 的要求回報 pageview 事件，不涉及量表、工具或匯出內容的任何資料。瀏覽器啟用「禁止追蹤」（DNT）或 Global Privacy Control（GPC）時不會收集和回報；本機預覽環境不載入該腳本。詳見 [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md)。
- 本專案不要求註冊帳號，也不以知識庫功能為目的收集訪客填寫的個人結果。
- 如果主動截圖、匯出或分享頁面結果，請先確認其中不包含不願公開的資訊。

## 內容邊界

- 內容用於學習與自我探索，不構成醫療、心理、法律或其他專業建議。
- 頁面中的自評量表、共鳴刻度與互動工具不能替代正式評估、診斷、身分判定或專業支援。
- 涉及身分、社群與關係議題的內容以尊重差異、避免污名化與避免替讀者下結論為原則。
- 術語解釋會盡量保留必要脈絡；同一概念在不同學科、傳統或社群中可能存在不同定義與用法。

## 授權條款

本知識庫採用雙重授權：

- 程式碼與工程檔案：MIT License，見 [LICENSE](./LICENSE)。
- 文件及網站預設內容：Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International（CC BY-NC-SA 4.0），僅授權非商業使用，改作內容須以相同方式分享；見 [LICENSE-CONTENT.md](./LICENSE-CONTENT.md)。

第三方軟體、內容與外部服務不因被本專案引用、載入或展示而自動納入上述授權；第三方量表材料、參與者原始表達、未公開原始資料與個人資訊等具體邊界見 [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md)。

## 回饋與貢獻

內容勘誤與功能建議請提交至 [Issues](https://github.com/KrelinnBios/PrismSelf/issues)。
