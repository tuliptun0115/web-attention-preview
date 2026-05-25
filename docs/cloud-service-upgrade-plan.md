# Web Attention Preview 雲端服務升級計劃書

## 1. 目標

把目前的本地端 Skill 工具升級成內部 Web 服務，讓 PM、設計、行銷或非工程同事可以直接用瀏覽器貼網址、產生 heatmap 與 LLM 分析建議。

本地 Skill 仍保留，作為核心分析引擎與 AI agent 入口；雲端服務是給人使用的產品化外殼。

## 2. 現況

目前已完成：

- `skills/web-attention-preview/`：本地端 skill engine。
- `runtime/analyze_attention.js`：Playwright + Sharp + optional Gemini。
- `server.js + public/`：本地前台，透過 API 呼叫 skill runtime。

目前限制：

- 使用者本機仍需安裝 Node dependencies 與 Playwright Chromium。
- 報告與歷史紀錄存在本機。
- LLM key 與成本不容易中央控管。
- 非工程使用者仍可能被安裝流程卡住。

## 3. 建議架構

```text
[Browser UI]
      |
      v
[Cloud Run Express API]
      |
      +--> [Playwright Chromium capture]
      +--> [DOM attention heuristic]
      +--> [Sharp heatmap render]
      +--> [Gemini 2.5 Flash optional insights]
      |
      v
[HTML report + JSON result + PNG heatmap]
      |
      v
[Cloud Storage / Firestore optional history]
```

## 4. MVP 範圍

第一版只做內部使用，不做公開產品。

必要功能：

- 輸入 URL。
- 選擇 desktop / mobile。
- 可選 context。
- 可選 LLM 建議。
- 產生 `heatmap.png`、`result.json`、`report.html`。
- 顯示 confidence 與 risks。
- 管理每次分析 token 與估算 TWD 成本。

暫不做：

- 多人協作註解。
- A/B 批次比較。
- 長期資料倉儲。
- 公開匿名使用。

## 5. 技術選擇

| 層級 | 技術 | 理由 |
| :--- | :--- | :--- |
| Runtime | Node.js + Express | 沿用現有工具鏈 |
| Browser | Playwright Chromium | 穩定擷取截圖與 DOM |
| Image | Sharp | 產生 heatmap overlay |
| LLM | Gemini 2.5 Flash | 成本低、足夠做 UX 建議 |
| Hosting | Cloud Run | 適合 request-based 分析服務 |
| Secret | Secret Manager | 集中管理 Gemini key |
| Storage | Cloud Storage 或 Firestore | 第二階段保存歷史紀錄 |

## 6. 成本估算

匯率依專案規則：`1 USD = 33 TWD`。

假設：

- Cloud Run：1 vCPU / 2 GiB RAM。
- 每次分析 30-60 秒。
- LLM 每次約 2K-4K input tokens、0.5K-1.5K output/thinking tokens。

粗估：

| 月分析次數 | 估算月費 |
| :--- | ---: |
| 300 次 | NT$30-100 |
| 3,000 次 | NT$300-900 |
| 10,000 次 | NT$1,000-3,000 |
| 50,000 次 | NT$5,000-15,000 |

主要成本來自 LLM 與大量執行 Playwright。若不啟用 LLM，成本會明顯下降。

## 7. 資安與成本護欄

必要護欄：

- Cloud Run `min instances = 0`。
- 不使用 `--allow-unauthenticated` 作為正式設定。
- 使用內部登入、IAP 或 API key。
- 設定每人 / 每 IP rate limit。
- 單次 timeout 45-60 秒。
- 設定每日與每月 budget alert。
- 所有頁面與報告加上 `noindex, nofollow`。
- Gemini key 只放 Secret Manager。
- 不保存真實 API key 到 `.env` 或 repo。

## 8. 升級路線

### Phase 1：本地服務穩定化

- 固定 API contract：`POST /api/analyze`。
- 本地 UI 與 skill runtime 共用同一分析引擎。
- 完成報告格式、confidence、cost logging。

### Phase 2：Cloud Run MVP

- 改 Dockerfile，使用 Playwright base image。
- 部署到 Cloud Run。
- Secret Manager 注入 `GEMINI_API_KEY`。
- 加 noindex / robots。
- 加基本 API key 或 IAP。

### Phase 3：內部試用

- 開放 PM / 設計小組試用。
- 觀察使用量、失敗率、平均成本。
- 收集報告是否真的能輔助討論。

### Phase 4：產品化

- 歷史紀錄。
- 使用者登入。
- 分析配額。
- 批次比較。
- 團隊分享連結。

## 9. 主要風險

- 公開網址被濫用導致成本上升。
- 部分網站防爬或登入牆導致結果不穩。
- LLM 將 heuristic 結果講得太像真實研究。
- 截圖可能含敏感資料，需要保存策略。
- Playwright 在雲端冷啟動會增加等待時間。

## 10. 建議決策

先不要直接重做成完整 SaaS。建議採 Hybrid：

1. 保留本地 Skill 作為核心引擎。
2. 本地前台先跑通。
3. 用同一套 API contract 搬上 Cloud Run。
4. 內部試用 1-2 週後，再決定是否做完整帳號、歷史紀錄與分享功能。
