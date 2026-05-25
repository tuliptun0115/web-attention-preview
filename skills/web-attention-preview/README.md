# Web Attention Preview Skill

這是 Web Attention Preview 的 skill 本體。它可以讓 AI agent 或使用者用本地 CLI 分析網頁首屏注意力。

如果你是一般使用者，建議回到專案根目錄，雙擊：

```text
一鍵啟動.bat
```

如果你正在使用交付包，請先打開：

```text
README.html
```

## 第一次安裝

```powershell
powershell -ExecutionPolicy Bypass -File .\install_local_engine.ps1
```

## 分析網址

```powershell
powershell -ExecutionPolicy Bypass -File .\run_attention_preview.ps1 -Url https://example.com -Device desktop
```

手機版：

```powershell
powershell -ExecutionPolicy Bypass -File .\run_attention_preview.ps1 -Url https://example.com -Device mobile
```

啟用 LLM：

```powershell
powershell -ExecutionPolicy Bypass -File .\run_attention_preview.ps1 -Url https://example.com -Device desktop -WithLlm
```

## 最新輸出

```text
report/latest/report.html
report/latest/heatmap.png
report/latest/result.json
```

注意：這是 layout heuristic preview，不是真實 eye-tracking。
