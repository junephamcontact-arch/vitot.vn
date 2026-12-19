# Checklist v1.201226.36 — Render tự build dist

- render.yaml: buildCommand `npm ci && npm run build`, startCommand `npm start`.
- package.json: `prestart` chạy `npm run build` trước `npm start`.
- server.js: thiếu dist/index.html hoặc assets/app.js/app.css thì tự build đồng bộ trước khi nghe cổng, kể cả start trực tiếp `node server.js`.
- Kiểm thử: xóa dist, npm start và node server.js đều tự dựng lại, /healthz v1.201226.36, trang chủ 200.
