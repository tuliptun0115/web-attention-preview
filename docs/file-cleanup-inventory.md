# 檔案清理清單

此清單是根據目前重建後的專案狀態整理。請先確認用途再刪除；不建議一次全刪。

## 1. 可優先移除

這些屬於舊輸出、暫存或已被新版 skill 取代。

```text
report/
scripts/analyze_attention.js
scripts/interactive_analyze.js
scripts/interactive_analyze.ps1
public/system.html
public/storage.html
public/prompts.html
public/history.html
public/heatmap-renderer.js
prompts/ux-analysis-prompt.js
```

理由：

- 新版本地前台已改由 `skills/web-attention-preview/runtime/analyze_attention.js` 執行分析。
- 舊 `scripts/` 與舊前台流程重複，且曾含亂碼。
- 舊多頁管理 UI 已不再是主流程。

## 2. 建議保留

```text
skills/web-attention-preview/
server.js
public/index.html
public/app.js
public/style.css
public/guide.html
docs/cloud-service-upgrade-plan.md
docs/encoding-mojibake-diagnosis.md
docs/file-cleanup-inventory.md
package.json
package-lock.json
Dockerfile
deploy.ps1
```

理由：

- `skills/web-attention-preview/` 是核心本地 skill。
- `server.js + public/` 是本地前台。
- `docs/` 是方案與診斷文件。
- `Dockerfile`、`deploy.ps1` 後續雲端升級會用到，但需要再整理。

## 3. 必須小心

```text
.env
skills/web-attention-preview/runtime/.env
node_modules/
skills/web-attention-preview/runtime/node_modules/
```

處理原則：

- `.env` 不應交付、不應進版控。
- `node_modules/` 本機可留，交付包不應包含。
- 若要重建環境，可刪 `node_modules/` 後重新 `npm install`。

## 4. 尚需重寫的核心文件

```text
plan.md
TECH_DOC.md
PRD.md
```

這三份仍是專案標準三件套，但目前曾出現亂碼。建議下一步重寫成乾淨 UTF-8 版本，並同步最新方向：

- 先採 Skill 方案。
- 本地前台接 skill runtime。
- 雲端服務列為 Phase 2 升級。
- LLM 作為可選增強功能。

## 5. 清理建議順序

1. 先確認新版 skill 與本地前台能跑。
2. 移除舊 `scripts/`。
3. 移除舊多頁 `public/*`。
4. 清空舊 `report/`。
5. 重寫三件套。
6. 再整理 Dockerfile 與 deploy script。
