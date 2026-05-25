# 亂碼診斷與解決方案

## 1. 現象

專案中曾出現大量中文亂碼，例如：

```text
嚗
銝
蝬
撠
摰
雿
憭
璅
閬
頛
�
```

受影響範圍包含：

- `plan.md`
- `TECH_DOC.md`
- `PRD.md`
- 舊 `server.js`
- 舊 `public/*.html`
- 舊 `public/app.js`
- 舊 `scripts/*.js`
- 舊 `skills/web-attention-preview/*.md`
- 舊 skill runtime 報告字串

## 2. 推測原因

這不是單純瀏覽器顯示問題，而是文字內容已經被錯誤編碼流程寫回檔案。

最可能流程：

1. 原始中文是 UTF-8。
2. 某次被 Windows PowerShell 5.1、CP950、Big5 或非 UTF-8 工具讀取。
3. 讀取後的錯誤字串又被存回 UTF-8。
4. 後續再怎麼用 UTF-8 開檔，看到的都是已經壞掉的文字。

白話講：不是螢幕看錯，是檔案裡的字已經被翻壞後存起來。

## 3. 為什麼會一直發生

高風險來源：

- PowerShell 5.1 預設編碼不是穩定 UTF-8。
- 用 `Set-Content` / `Out-File` 沒指定 `-Encoding utf8`。
- 用不同工具反覆 patch 中文文件。
- 同一份文件在 AI、PowerShell、瀏覽器、編輯器之間來回存檔。
- 大段 HTML / Markdown 以局部 patch 方式修補，壞字串沒有被完整替換。

## 4. 解決策略

### 文件層

- 中文文件直接重寫，不要嘗試逐字修復舊亂碼。
- 文件一律保存為 UTF-8。
- 根目錄只保留 `plan.md`、`TECH_DOC.md`、`PRD.md`；其他說明放 `docs/`。

### 程式層

- JS/HTML 中的 UI 文案若已亂碼，直接重建相關檔案。
- 報告 HTML 必須包含：

```html
<meta charset="utf-8">
```

- 公開或本地 UI 必須加：

```html
<meta name="robots" content="noindex, nofollow">
```

### PowerShell 層

PowerShell 寫中文檔時指定：

```powershell
Set-Content -LiteralPath <path> -Value <text> -Encoding utf8
```

避免：

```powershell
Out-File <path>
Set-Content <path> <text>
```

尤其不要在 Windows PowerShell 5.1 中不指定 encoding。

### 交付層

- 交付包不帶舊報告、不帶 `.env`、不帶 `node_modules`。
- 每次交付都從乾淨 skill 重新 export。
- `README.html` 必須用瀏覽器實際打開檢查。

## 5. 本次處理狀態

已採取：

- 重建 `skills/web-attention-preview/`，不沿用舊亂碼 skill 目錄。
- 重建本地 `server.js`、`public/index.html`、`public/app.js`、`public/style.css`、`public/guide.html`。
- 新增雲端升級計劃書與此診斷文件。

尚未處理：

- `plan.md`、`TECH_DOC.md`、`PRD.md` 仍需另行重寫或恢復乾淨版本。
- 舊 `scripts/` 仍可能含亂碼，若不再作為主入口，建議移除或重建。
