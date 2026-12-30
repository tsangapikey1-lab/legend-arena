# 傳說擂台 Legend Arena v0.1.0

原創 4 人鬥智領地戰 MVP：Vite + React + Tailwind，純前端零後端。
24 張首發卡（角色 12／精靈 4／道具 4／輔助 4）、24 格 7×7 環形棋盤、
擲骰方向選擇、領地佔領／通行費／攻城決鬥、智能地域反應挑戰、3 名風格 AI。

## 開發
- `npm install`
- `npm run dev`
- `npm test`（Node 原生 node --test：資產／規則／20 seed 完整對局卡數守恆）
- `npm run build`（產出 dist/，附 wrangler.jsonc 可部署 Cloudflare Workers 靜態站）
