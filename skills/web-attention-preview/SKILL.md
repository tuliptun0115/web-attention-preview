---
name: web-attention-preview
description: 使用 Playwright 擷取網頁首屏，依 DOM 結構與版面 heuristic 產生注意力熱區、風險提示、JSON 結果與 HTML 報告；可選擇啟用 Gemini 產生 PM 可讀的 UX 建議。
---

# web-attention-preview

## 何時使用

當使用者想快速檢查一個網頁第一眼是否看得到重點、Hero/CTA 是否夠突出、是否被 cookie banner / overlay / redirect 影響時，使用此 skill。

此工具是 layout heuristic preview，不是眼動儀，也不是正式研究數據。它適合用於早期頁面檢查、PM/設計討論、改版前後快速比較。

## 建議流程

1. 確認使用者提供 URL。
2. 若使用者未指定，預設 `desktop`。
3. 若需要 PM 可讀建議，再加 `--with-llm`。
4. 分析後回報 `report/latest/report.html`、`report/latest/heatmap.png`、`pageState.confidence` 與 Top 3 findings。

## 安裝

第一次使用先在 skill 目錄執行：

```powershell
powershell -ExecutionPolicy Bypass -File .\install_local_engine.ps1
```

## 指令

```powershell
powershell -ExecutionPolicy Bypass -File .\run_attention_preview.ps1 -Url https://example.com -Device desktop
```

```powershell
powershell -ExecutionPolicy Bypass -File .\run_attention_preview.ps1 -Url https://example.com -Device mobile -Context "請特別看 CTA 是否明顯"
```

```powershell
powershell -ExecutionPolicy Bypass -File .\run_attention_preview.ps1 -Url https://example.com -Device desktop -WithLlm
```

## 輸出

```text
report/latest/heatmap.png
report/latest/result.json
report/latest/report.html
```

## 注意事項

- `confidence=low` 時，不要直接下結論；先看 `pageState.risks`。
- 若頁面有防爬、登入牆、cookie banner、paywall，結果可能偏差。
- LLM 只負責把 heuristic 結果轉成可讀建議，不應宣稱是真實眼動數據。
- 不要把真實 API key 寫入 `.env.example` 或交付包。
