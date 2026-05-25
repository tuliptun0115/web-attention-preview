# Web Attention Preview 使用 SOP

這是一個幫你快速檢查「網頁第一眼會看到什麼」的小工具。

你只要貼上一個網址，它會自動打開網頁、截圖、產生熱力圖，並整理成一份可以打開閱讀的報告。

它適合用來回答：

- 這個頁面第一眼會看到標題嗎？
- CTA 按鈕明不明顯？
- Hero 圖是不是太搶戲？
- Cookie banner、彈窗、轉址有沒有影響判斷？
- 要不要請 AI 幫忙整理成 PM / 設計可以討論的建議？

先說清楚：這不是正式眼動研究，也不是使用者訪談。它比較像頁面健檢雷達，幫你在開會前先抓可能有問題的地方。

## 最簡單的使用方式

一般使用者只需要做一件事：

```text
雙擊 一鍵啟動.bat
```

它會自動：

1. 檢查 Node.js 和 npm。
2. 安裝缺少的專案套件。
3. 安裝 skill runtime。
4. 啟動本地網頁工具。
5. 打開瀏覽器到 `http://127.0.0.1:3000`。

第一次啟動會比較久，因為需要安裝 Playwright Chromium。這是正常的。

## 第一次使用 SOP

### 1. 打開專案資料夾

請打開你下載或解壓縮後的專案資料夾。只要看得到 `一鍵啟動.bat`，就代表位置是對的。

### 2. 雙擊 `一鍵啟動.bat`

如果跳出黑色視窗，請不要關掉。它正在啟動本地工具。

看到瀏覽器打開這個網址就成功了：

```text
http://127.0.0.1:3000
```

## 每次分析 SOP

### 1. 貼上網址

在「網址」欄位貼上你要分析的頁面。

範例：

```text
https://example.com
```

### 2. 選擇 Desktop 或 Mobile

- `Desktop`：看桌機版首屏。
- `Mobile`：看手機版首屏。

不知道要選哪個時，先選 `Desktop`。

### 3. 填寫分析脈絡，可不填

這欄是讓你告訴工具「你特別想看什麼」。

範例：

```text
請特別檢查 CTA 是否明顯。
```

或：

```text
請看第一眼會不會先注意到主標題。
```

不填也可以分析。

### 4. 決定是否啟用 LLM 建議

不勾選也可以產生熱力圖。

勾選後，AI 會把結果整理成比較白話的建議，適合拿去跟 PM、設計、行銷討論。

如果只是第一次試用，建議先不勾。

### 5. 按「開始分析」

請等待幾十秒。工具會打開網頁、截圖、抓頁面元素，然後產生報告。

## 分析完成後看什麼？

網頁上會看到：

- 熱力圖
- Top attention blocks
- 風險提示
- 開啟完整報告的按鈕

一般使用者主要看完整報告：

```text
skills\web-attention-preview\report\latest\report.html
```

最新熱力圖：

```text
skills\web-attention-preview\report\latest\heatmap.png
```

最新 JSON 結果：

```text
skills\web-attention-preview\report\latest\result.json
```

## 報告怎麼看？

### Confidence

`confidence` 是這次分析的可信度。

- `high`：頁面狀態看起來正常。
- `medium`：有一些風險，建議人工確認。
- `low`：可能被轉址、彈窗、cookie banner、登入牆影響，不要直接下結論。

### Top attention blocks

這是工具判斷「第一眼可能最吸睛」的區塊，例如：

- 主標題
- CTA 按鈕
- Hero 圖
- 導覽列

### 風險提示

如果看到 cookie、overlay、redirect 相關提示，代表這次分析可能被頁面狀態影響。

白話講：工具可能看到的是「被遮住的頁面」，不是使用者真正會看到的乾淨頁面。

## 如何使用 LLM 建議？

如果要啟用 LLM，需要先設定 Gemini API key。

打開：

```text
skills\web-attention-preview\runtime\.env
```

內容範例：

```text
GEMINI_API_KEY=<YOUR_KEY>
PLAYWRIGHT_BROWSERS_PATH=C:\tmp\ms-playwright
```

把 `<YOUR_KEY>` 換成你的 Gemini API key。

注意：不要把真實 key 傳給別人，不要放進交付包，也不要截圖公開。

## 如何關掉工具？

回到黑色命令視窗，按：

```text
Ctrl + C
```

如果它問你是否終止，輸入：

```text
Y
```

本地網頁就會停止。

## 常見問題

### 這是真實眼動嗎？

不是。這是根據 DOM、位置、大小、字級和首屏版面做的快速預覽。

### 為什麼第一次很慢？

第一次會安裝工具需要的套件和 Playwright Chromium。之後會快很多。

### 為什麼分析失敗？

常見原因：

- 網址打錯。
- 網站擋自動瀏覽器。
- 網站需要登入。
- 網站載入太慢。
- Playwright Chromium 還沒安裝完成。

### 沒有勾 LLM 還能用嗎？

可以。沒有 LLM 也會產生熱力圖和基本報告。

## 給同事試用的交付包

交付包在：

```text
skills\_share\web-attention-preview-local.zip
```

這包不應包含：

- `.env`
- `node_modules`
- 舊報告

重新打包指令：

```powershell
powershell -ExecutionPolicy Bypass -File .\skills\web-attention-preview\tools\export_share_package.ps1
```

## 進階指令

啟動本地前台：

```powershell
npm run dev
```

安裝 skill runtime：

```powershell
npm run skill:install
```

直接用 CLI 分析：

```powershell
powershell -ExecutionPolicy Bypass -File .\skills\web-attention-preview\run_attention_preview.ps1 -Url https://example.com -Device desktop
```

啟用 LLM：

```powershell
powershell -ExecutionPolicy Bypass -File .\skills\web-attention-preview\run_attention_preview.ps1 -Url https://example.com -Device desktop -WithLlm
```
