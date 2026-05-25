# plan.md

## 1. 專案概述

Web Attention Preview 是一個給 PM、設計與 AI agent 使用的網頁首屏注意力預覽工具，透過 Playwright 擷取畫面、DOM heuristic 產生 heatmap，並可選擇使用 Gemini 產出可討論的 UX 建議。

## 2. 目標與里程碑

- [x] 建立本地端 skill runtime，支援 URL、desktop/mobile、context 與 optional LLM，完成日期：2026-05-24
- [x] 重建乾淨版 `skills/web-attention-preview/`，移除舊交付包與亂碼 skill 依賴，完成日期：2026-05-25
- [x] 建立本地前台 `server.js + public/`，以 API 呼叫 skill runtime，完成日期：2026-05-25
- [x] 撰寫雲端服務升級計劃書、亂碼診斷、檔案清理清單，完成日期：2026-05-25
- [ ] 完成乾淨交付包 `_share/web-attention-preview-local.zip`，預計完成日期：2026-05-26
- [ ] 清理舊 `scripts/` 與舊多頁 `public/` 殘留檔案，預計完成日期：2026-05-26
- [ ] 強化本地前台 UI：加入歷史紀錄、開啟最新報告、錯誤說明，預計完成日期：2026-05-31
- [ ] 評估並啟動 Cloud Run MVP，預計完成日期：2026-06-07

## 3. 進度看板

### TODO

- [ ] 重新產生乾淨 `_share` 交付包。
- [ ] 清理或封存舊 `scripts/` 與舊多頁 `public/` 殘留檔案。
- [ ] 補本地前台的歷史紀錄列表。
- [ ] 補本地前台分析錯誤的白話排錯訊息。
- [ ] 整理 Dockerfile 與 deploy.ps1，對齊 Cloud Run MVP。

### In Progress

- [ ] Skill 方案 2.0 驗收與交付包整理。

### Done

- [x] 重建 `skills/web-attention-preview/SKILL.md`。
- [x] 新增 `README.html` 圖文使用說明。
- [x] 新增 `README.md` 簡版文字說明。
- [x] 新增 `start.bat`、`一鍵安裝.bat`、`一鍵分析.bat`。
- [x] 重建 `runtime/analyze_attention.js`。
- [x] 重建 `server.js`，改由本地 API 呼叫 skill runtime。
- [x] 重建 `public/index.html`、`public/app.js`、`public/style.css`、`public/guide.html`。
- [x] 新增 `docs/cloud-service-upgrade-plan.md`。
- [x] 新增 `docs/encoding-mojibake-diagnosis.md`。
- [x] 新增 `docs/file-cleanup-inventory.md`。
- [x] 完成語法檢查與本地首頁瀏覽器驗證。
- [x] 使用實際分析驗證產出 `report/latest/report.html`、`heatmap.png`、`result.json`。

## 4. 下一步行動

1. AI：重新產生乾淨 `_share` 交付包，並確認不含 `.env`、`node_modules`、舊報告。
2. 人：確認是否刪除 `docs/file-cleanup-inventory.md` 中列出的舊檔候選。
3. AI：依確認結果清理舊檔，並補本地前台歷史紀錄。

## 5. 風險與阻礙

- Playwright 在 Codex sandbox 內可能因暫存目錄權限被擋；正式本機或 escalated node 可正常執行。
- 舊 `scripts/` 與舊多頁 `public/` 尚未刪除，可能讓使用者誤跑舊流程。
- `Dockerfile` 與 `deploy.ps1` 尚未對齊新版 runtime，不能直接視為可部署版本。
- 開 LLM 會產生成本，需要 token 與 thought token 監控。
- 部分網站有防爬、登入牆、cookie banner、paywall，會降低 confidence。
- 亂碼問題已在新 skill 與新前台中修復，但仍需避免未來用錯編碼工具寫入中文文件。
