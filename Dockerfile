# 使用包含 Playwright 依賴的官方映像檔
FROM mcr.microsoft.com/playwright:v1.59.1-jammy

# 設定工作目錄
WORKDIR /app

# 複製 package.json 與 package-lock.json
COPY package*.json ./

# 安裝依賴 (包含生產環境需要的套件)
RUN npm install --production

# 複製其餘程式碼
COPY . .

# 曝露埠號
EXPOSE 8080

# 設定環境變數預設值
ENV PORT=8080
ENV NODE_ENV=production

# 啟動指令
CMD [ "node", "server.js" ]
