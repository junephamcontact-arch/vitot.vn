# VITOT FOOD — App nội bộ (vitot-vn)

Mã nguồn giao diện duy nhất là `index.html` — code demo
`giao-dien-admin-vitot-xem-truoc` nguyên văn, khóa giao diện 100%.
Không sửa cấu trúc, màu, font, bố cục PC/Mobile trong file này khi chưa
được June chốt riêng từng điểm. `server.js` chỉ là server tĩnh tối thiểu
phục vụ `index.html` và `/healthz`, không chứa lớp giao diện hay dữ liệu.

## Cây thư mục

```text
.
├── index.html      # Code demo nguyên văn (mã nguồn giao diện duy nhất)
├── server.js       # Server tĩnh Node.js + /healthz
├── package.json    # Script npm install / dev / build / start
├── render.yaml     # Cấu hình deploy Render
├── .env.example    # Mẫu biến môi trường (không chứa khóa thật)
├── .gitignore
└── README.md
```

## Chạy local

Yêu cầu Node.js >= 18. Dự án không có dependency ngoài.

```bash
npm install
npm run dev
```

Mở http://localhost:3000 — kiểm tra sức khỏe tại http://localhost:3000/healthz

## Build

```bash
npm run build
```

Build kiểm tra `index.html` và `server.js` tồn tại, cú pháp `server.js`
hợp lệ. Không rút gọn, không biến đổi mã nguồn demo.

## Chạy production

```bash
npm start
```

## Biến môi trường

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `PORT` | `3000` | Cổng server lắng nghe (Render tự cấp) |
| `HOST` | `0.0.0.0` | Địa chỉ lắng nghe |
| `NODE_ENV` | — | `production` trên Render |

Mẫu ở `.env.example`. Khóa thật chỉ đặt trong biến môi trường phía
server (Render), không đưa vào Git hay mã nguồn phía trình duyệt.

## Deploy Render

`render.yaml` đã cấu hình sẵn Web Service Node, branch `main`,
build `npm run build`, start `npm start`, health check `/healthz`,
tự deploy khi có commit mới. Đẩy code lên GitHub là Render tự cập nhật.
