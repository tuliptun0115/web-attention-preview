# TECH_DOC.md

## 1. 技術棧總覽

| 層級 | 技術選擇 | 版本 | 選用理由 |
| :--- | :--- | :--- | :--- |
| 本地前台 | Express + Vanilla HTML/CSS/JS | Express ^5.2.1 | 簡單、可本機啟動，方便之後搬到 Cloud Run |
| Skill runtime | Node.js CommonJS | Node 18+ | 與 Playwright、Sharp、Gemini SDK 相容 |
| 網頁擷取 | Playwright Chromium | ^1.59.1 | 可擷取首屏 screenshot、讀 DOM、模擬 desktop/mobile |
| 圖像處理 | Sharp | ^0.34.5 | 產生 heatmap overlay 與 PNG 報告圖 |
| LLM | `@google/generative-ai` | ^0.24.1 | 使用 Gemini 產出可讀 UX 建議 |
| AI 模型 | Gemini 2.5 Flash | 固定模型 ID：`gemini-2.5-flash` | 成本低、適合摘要與 UX 建議，不使用 `-latest` / `-preview` |
| 文件 | Markdown + HTML | UTF-8 | `README.html` 給使用者，`SKILL.md` 給 AI agent |
| 雲端候選 | Cloud Run | Phase 2 | 可把本地 API 搬成內部服務 |

## 2. 系統架構

```text
[使用者 / AI agent]
      |
      +--> [Skill CLI]
      |         |
      |         v
      |   skills/web-attention-preview/runtime/analyze_attention.js
      |
      +--> [本地前台 http://127.0.0.1:3000]
                |
                v
          server.js / POST /api/analyze
                |
                v
          runtime/analyze_attention.js
                |
                +--> Playwright 擷取首屏與 DOM
                +--> heuristic attention scoring
                +--> Sharp 產生 heatmap.png
                +--> optional Gemini 產生 insights
                |
                v
          report/latest/result.json
          report/latest/heatmap.png
          report/latest/report.html
```

主要原則：

- Skill runtime 是唯一核心分析引擎。
- 本地前台只是 UI/API 外殼，不另做第二套分析邏輯。
- 雲端服務升級時沿用相同 API contract。

## 3. AI 模型配置

目前 optional LLM 使用：

```text
model: gemini-2.5-flash
temperature: 0.2
responseMimeType: application/json
thinkingBudget: 512
```

成本監控策略：

- 不使用 `-latest` 或 `-preview` 模型別名。
- LLM 預設關閉，使用者勾選或加 `--with-llm` 才啟用。
- `result.json` 記錄：
  - `usage.totalTokens`
  - `usage.thoughtTokens`
  - `usage.estimatedTWD`
- 台幣估算使用專案規則：`1 USD = 33 TWD`。
- LLM 輸出限制為 JSON，避免長篇自由輸出造成成本失控。

## 4. API 設計

### `GET /api/health`

用途：確認本地服務與 skill runtime 是否存在。

回應範例：

```json
{
  "status": "ok",
  "app": "Web Attention Preview",
  "skillReady": true
}
```

### `POST /api/analyze`

用途：由本地前台呼叫 skill runtime 進行分析。

請求：

```json
{
  "url": "https://example.com",
  "device": "desktop",
  "context": "請特別檢查 CTA 是否明顯",
  "withLlm": false
}
```

回應：

```json
{
  "success": true,
  "data": {
    "tool": "Web Attention Preview",
    "skillName": "web-attention-preview",
    "runId": "20260525_110601_474",
    "url": "https://example.com",
    "device": "desktop",
    "pageState": {
      "finalUrl": "https://example.com/",
      "confidence": "high",
      "risks": []
    },
    "attention": {
      "clusters": []
    },
    "usage": {
      "totalTokens": 0,
      "thoughtTokens": 0,
      "estimatedTWD": 0
    }
  },
  "links": {
    "report": "/skill-report/latest/report.html",
    "heatmap": "/skill-report/latest/heatmap.png",
    "result": "/skill-report/latest/result.json"
  }
}
```

### `GET /api/latest`

用途：讀取最新分析結果。

### `GET /api/history`

用途：列出 `report/runs/` 中已存在的分析紀錄。

## 5. 環境變數清單

| Env Var | 用途 |
| :--- | :--- |
| `PORT` | 本地前台 server port，預設 `3000` |
| `GEMINI_API_KEY` | optional LLM 分析使用，真實值不得進版控 |
| `PLAYWRIGHT_BROWSERS_PATH` | Playwright browser 安裝路徑，建議 `C:\tmp\ms-playwright` |
| `TEMP` | Playwright 暫存目錄，Codex sandbox 驗證時使用 `C:\tmp` |
| `TMP` | Playwright 暫存目錄，Codex sandbox 驗證時使用 `C:\tmp` |

`.env.example` 只放佔位符：

```text
GEMINI_API_KEY=<YOUR_KEY>
PLAYWRIGHT_BROWSERS_PATH=C:\tmp\ms-playwright
```

## 6. 費用估算（台幣）

| 服務 | 計費項目 | TWD 單價 | 月預估用量 | 月費(TWD) |
| :--- | :--- | :--- | :--- | ---: |
| 本地 Node.js | 本機執行 | NT$0 | 300 次 | NT$0 |
| Playwright | 本機 browser automation | NT$0 | 300 次 | NT$0 |
| Sharp | 本機圖像處理 | NT$0 | 300 次 | NT$0 |
| Gemini 2.5 Flash | input / output / thinking tokens | 依官方價格，估算約 NT$0.06-0.15 / 次 | 300 次 | 約 NT$18-45 |
| Cloud Run Phase 2 | request-based compute | 估算約 NT$0-0.3 / 次 | 300 次 | 約 NT$0-90 |
| Secret Manager Phase 2 | secret version / access | 免費額度內多為 NT$0 | 低量內部使用 | 約 NT$0 |
| Artifact Registry Phase 2 | image storage | 依 image 大小 | 低量內部使用 | 約 NT$0-50 |
| **月總計** | 本地 skill 預設不開 LLM |  | 300 次 | **NT$0** |
| **月總計** | 本地 skill + LLM |  | 300 次 | **約 NT$18-45** |
| **月總計** | Cloud Run + LLM MVP |  | 300 次 | **約 NT$30-150** |

備註：

- 估算採 `1 USD = 33 TWD`。
- 正式雲端服務須設定 budget alert。
- 免費額度不可當成永久保證。

## 7. 技術限制與技術債

- heuristic attention 不等於真實 eye-tracking。
- Playwright 可能被防爬、登入牆、cookie banner、paywall 影響。
- Codex sandbox 中 Playwright 建暫存資料夾可能需要 escalated node 權限。
- 舊 `scripts/` 與舊多頁 `public/` 尚未完全清理，需避免誤用。
- `Dockerfile`、`deploy.ps1` 仍需重寫以對齊新版 skill runtime。
- `plan.md`、`TECH_DOC.md`、`PRD.md` 已重寫，但未來仍需避免用錯編碼工具寫入中文。
- LLM prompt 目前是 MVP，後續可強化輸出 schema，例如 `topFindings`、`risks`、`recommendedFixes`。
