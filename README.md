# 日本退稅小幫手 | Japan Tax-Free Copilot (2026/11 新制)

專為旅客設計的日本 **2026 年 11 月「先付後退」** 退稅新制管理與分步導引網頁應用程式，涵蓋 **J-TaxRefund、JPrefund、Global Blue、PIE VAT** 四大退稅平台、**Visit Japan Web (`Customs_WiFi_For_TaxRefund`)** 與日本 8 大機場現金機台支援矩陣。

## 專案結構

- `index.html` — 雙語（繁體中文 / English）響應式應用程式外殼
- `styles.css` — Washi & Indigo 主題樣式與手機底部導覽列
- `manifest.json` — PWA 基本設定（可加入手機主畫面）
- `server.mjs` — 本機開發／預覽用 Node 靜態伺服器（預設監聽 `http://127.0.0.1:4173`）
- `src/data/domain.js` — 日本 2026/11 退稅制度、四大平台、8 大機場、13 家連鎖店預設、5 階段流程與 FAQ
- `src/receiptParser.js` — 收據文字與退稅 QR 網址解析（支援日文/英文店名、税込合計、西元與令和日期、8%/10% 稅率）
- `src/scanner.js` — 瀏覽器端圖片壓縮、QR Code 掃描與日英 OCR（`BarcodeDetector`/`jsQR` + `Tesseract.js`）
- `src/calculator.js` — 兩層手續費試算、機場現金機台匹配與智慧衝突偵測（如羽田/那霸 Global Blue 無法領現、DCC 陷阱、90 天期限）
- `src/i18n.js` — 繁中／英文雙語介面字典
- `src/store.js` — `localStorage` 持久化與 JSON 備份匯出／匯入驗證
- `src/main.js` — 前端互動控制器與五大頁籤渲染（總覽、退稅單、步驟導引、比較計算、疑難排解）
- `tests/core.test.mjs` — 核心計算與衝突偵測單元測試

## 本機啟動與測試

```powershell
# 執行單元測試
node --test tests/core.test.mjs

# 啟動本機伺服器 (http://127.0.0.1:4173)
node server.mjs
```

## 發佈上網（Netlify Drop）

本專案為純靜態前端（不依賴 `server.mjs` 上線），可直接將整個 `japan-tax-refund-app` 資料夾拖曳至 https://app.netlify.com/drop 即可獲得免費 HTTPS 公開網址。
