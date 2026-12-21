# Checklist v2.201226.48 — Ship chỉ POS 2 mở kết quả

- June chốt 21/12/2026: POS 8 Đang đóng hàng / 9 Chờ chuyển hàng Ship chỉ giữ, quét, chụp ảnh; app báo Kho chuyển Đã gửi hàng. Không hiện 4 nút, không ghi kết quả/ví/đối soát ở 8/9.
- Chỉ POS 2 Đã gửi hàng mới hiện Đã nhận/Hủy/Hoàn/Hoàn 1 phần và ghi ví/đối soát. Client chuẩn hóa `resultReady` theo POS 2; máy chủ đọc POS thật chặn `POS_NOT_SHIPPED/POS_STATUS_UNVERIFIED`, `buttonShown` của client cũ không mở được.
- Ship quét/chụp không tự chuyển POS 9→2; đã xóa đường ghi picked-status. Quét/chụp ở 8/9 ghi picked + ghi chú Ship bằng key riêng và báo Kho.
- A1: Ship chưa có Key POS riêng xem/giữ/quét/chụp được nhưng không xác nhận kết quả; máy chủ trả `SHIP_POS_KEY_REQUIRED`. Key Admin/sync chỉ đọc hồ; ghi chú/partner/phí/trạng thái Đã nhận chỉ bằng key Ship, không fallback key Admin.
- B: Đã nhận ghi partner SHIP VITOT và phí ĐVVC `partner_fee` bằng key Ship khi POS đang trống; `partner_fee` đã có thì giữ nguyên, không ghi đè. Phí điền từ phí ship đã biết trên đơn theo cơ chế hiện hành.
- C: Hủy/Hoàn/Hoàn 1 phần Ship không đổi trạng thái POS; bắt buộc lý do, Hoàn 1 phần có COD đã thu; ghi app/ví/đối soát, append ghi chú lý do bằng key Ship, chuyển `pending-vandon`, báo Vận đơn. Panel Vận đơn/Admin hiện hàng chờ và nút Xử lí POS; Vận đơn ghi đúng trạng thái, đọc lại kiểm chứng, ghi người xử lí.
- Hàng chờ cũ: picked chỉ ghi chú, không tự POS 2; Hủy/Hoàn ở POS 2 chuyển chờ Vận đơn; kết quả/ví khi POS còn 8/9 thành xung đột, báo Admin rà đối soát, giữ nguyên dữ liệu, không xóa/tự sửa tiền.
- Rà ví: `cod-recon` và `my-today` trả `walletAudit`; dòng xung đột/chờ Vận đơn được báo Admin chống trùng theo đơn/ngày, không xóa bản ghi.
- Kiểm chứng local: logic/source/bundle 11/11 đạt; `npm run check` đạt 511 file, registry 13 bộ phận; `npm run build` đạt 200 lượt màn, 73 CSS + 440 JS; healthz local đúng v2.201226.48, `legacyReady=true`, `legacyError=""`.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật. Khi đẩy gồm backend riêng trước (`backend/app-cu/server.js`, `backend/app-cu/package.json`), sau đó `src/`, `docs/`, `tools/`, `index.html`, `server.js`, `package.json`, `package-lock.json`, `render.yaml`, `.env.example`, `.gitignore`, `README.md`; deploy xong kiểm `/healthz` đúng v2.201226.48.
