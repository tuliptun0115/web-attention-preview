# PRD.md

## 1. 產品定位

Web Attention Preview 是給 PM、設計、行銷與 AI agent 使用的網頁首屏注意力預覽工具。它用低成本方式快速回答「使用者第一眼可能看到什麼、CTA 是否清楚、頁面是否被遮罩或 redirect 影響」。它不是正式眼動研究，而是改版討論前的快速雷達。

## 2. 功能清單

### MVP 必做

- `P0` 輸入 URL 後擷取網頁首屏。
- `P0` 支援 desktop / mobile viewport。
- `P0` 產生 `heatmap.png`。
- `P0` 產生 `result.json`，包含 URL、device、confidence、risks、attention clusters。
- `P0` 產生 `report.html`，供 PM/設計閱讀。
- `P0` 偵測 redirect、overlay、cookie banner、paywall 等風險。
- `P0` 本地前台可透過 `POST /api/analyze` 呼叫 skill runtime。
- `P0` Skill 可由 AI agent 透過 `SKILL.md` 與 CLI 指令使用。
- `P1` 可選擇啟用 LLM，輸出 3-5 則可討論的 UX 建議。
- `P1` 記錄 LLM token、thought token 與 TWD 估算成本。
- `P1` 提供 `README.html` 圖文使用說明。

### 後續迭代

- `P1` 本地前台加入歷史紀錄。
- `P1` 重新產生乾淨 `_share` 交付包。
- `P1` 清理舊 scripts 與舊 public 多頁。
- `P1` Cloud Run MVP，提供內部 Web 服務。
- `P2` 報告分享連結。
- `P2` A/B 頁面比較。
- `P2` 團隊配額與成本儀表板。
- `P2` 多頁批次分析。

## 3. 用戶流程

### Happy Path：本地前台

1. 使用者啟動本地服務：`npm run dev`。
2. 使用者打開 `http://127.0.0.1:3000`。
3. 使用者輸入 URL。
4. 使用者選擇 desktop 或 mobile。
5. 使用者可選填 context。
6. 使用者按「開始分析」。
7. 系統呼叫 skill runtime。
8. 系統產生 heatmap、JSON、HTML report。
9. 使用者在前台看到 Top attention blocks、risks，並可開啟完整報告。

### Happy Path：AI agent / Skill

1. AI agent 讀取 `skills/web-attention-preview/SKILL.md`。
2. AI agent 執行：

```powershell
powershell -ExecutionPolicy Bypass -File .\run_attention_preview.ps1 -Url https://example.com -Device desktop
```

3. 系統輸出 `report/latest/report.html`、`heatmap.png`、`result.json`。
4. AI agent 回報 confidence、risks、Top 3 findings。

### Edge Case 1：Cookie banner / overlay

1. 系統偵測首屏遮罩。
2. `pageState.risks` 加入 overlay 訊息。
3. `confidence` 降為 `medium` 或 `low`。
4. 報告提醒使用者結果可能被遮罩影響。

### Edge Case 2：Redirect

1. 系統比對輸入 URL 與最終 URL。
2. 若不一致，加入 redirect risk。
3. `confidence` 降低。
4. 報告顯示 finalUrl，讓 PM 確認分析的是不是目標頁。

### Edge Case 3：LLM 未設定 key

1. 使用者勾選 LLM 但未設定 `GEMINI_API_KEY`。
2. 系統仍產出 heatmap 與 heuristic 報告。
3. `insights` 留空，報告說明本次未啟用 LLM。

## 4. 驗收標準

- 輸入有效 URL 後，系統能產生 `report/latest/heatmap.png`。
- 輸入有效 URL 後，系統能產生 `report/latest/result.json`。
- 輸入有效 URL 後，系統能產生 `report/latest/report.html`。
- `result.json` 必須包含：
  - `skillName`
  - `runId`
  - `url`
  - `device`
  - `pageState.finalUrl`
  - `pageState.confidence`
  - `pageState.risks`
  - `attention.clusters`
  - `usage.totalTokens`
  - `usage.thoughtTokens`
  - `usage.estimatedTWD`
- 本地前台 `GET /api/health` 必須回傳 `skillReady: true`。
- 本地前台 `POST /api/analyze` 必須回傳 report / heatmap / result links。
- `README.html` 能用瀏覽器開啟且中文不亂碼。
- 報告 HTML 必須包含 `noindex, nofollow`。
- LLM 輸出不得聲稱是真實 eye-tracking。

## 5. 非功能需求

- 效能：一般頁面 desktop 分析目標 30-60 秒內完成。
- 安全：不得把真實 API key 放入 `.env.example`、交付包或 repo。
- 隱私：報告預設本地保存；雲端化前需定義截圖保存政策。
- 成本：LLM 預設關閉；啟用時記錄 token 與 TWD 估算。
- 可及性：本地前台需支援鍵盤輸入與清楚表單 label。
- 支援平台：Windows + PowerShell + Node.js 18+。
- 防爬與索引：本地前台與報告都加 `noindex, nofollow`；雲端公開前必須加 robots 與權限控管。
- 編碼：所有中文文件與 HTML 必須使用 UTF-8。
