# CHECKLIST v2.221226.23 — Đóng rủi ro Ship còn lại + ảnh máy Ship + Drive 3 ngày

Local, chưa push/deploy. Khóa giao diện, giữ nghiệp vụ Ship v18–v22,
Key Ship nào dùng key đó, bỏ hàng chờ ghi thẳng POS. Không ghi
POS/Neon/Drive thật khi kiểm chứng.

## Bảng vấn đề → giải pháp → bằng chứng → còn chờ máy thật

| Vấn đề | Giải pháp v23 | Bằng chứng | Còn chờ |
|---|---|---|---|
| Pending cũ trước v18 tồn, resolve chặn dòng `pending` | Màn hàng chờ Vận đơn hiện mọi pending + tuổi + mã đơn; **Ghi lại POS** một lượt tay bằng Key Ship liên quan, **Đã xử lí** bắt buộc lý do; khóa từng dòng chống bấm đúp; nhật ký người xử lí; không ghi bù nền | Harness bấm 3 lần ghi 1; code `retry-write`/`close` + khóa `shipPosQueueResolveInFlight` | Vận đơn dọn số pending thật, đối chiếu POS từng đơn |
| Ảnh bill mạng yếu, gửi lại trùng Drive | Chụp lưu ngay IndexedDB trên máy Ship (blob nén + mã đơn + mốc chụp + trạng thái), hiện xem offline, badge số ảnh chưa gửi bấm thử lại, gửi tuần tự thứ tự chụp khi online, thử lại giãn 1,5→30s tối đa 8 lượt rồi giữ bản tạm, thành công mới xóa tạm, mở lại app tự xếp hàng gửi; khóa trùng `clientPhotoId` cả client + unique index máy chủ, gửi lại trả bản đã lưu; cảnh báo bộ nhớ gần đầy/không lưu được | Harness offline 3 ảnh → reload còn → online gửi đúng thứ tự 1 lần/ảnh → xóa tạm; gửi lỗi giữ tạm | Máy Ship thật: chế độ máy bay chụp 3 ảnh, mở lại app, bật mạng; iOS/Android quota IndexedDB |
| Drive giữ ảnh 7 ngày lãng phí | June chốt 15:35: ảnh Drive giữ **3 ngày** theo mốc chụp, lịch nền khung 08:00–21:00 xóa file Drive + đánh dấu bản ghi `expired_at`, giữ ảnh đơn còn pending/conflict/pending-vandon đối soát chưa xong, không đụng ảnh chưa gửi trên máy, nhật ký số ảnh đã dọn/giữ. COD/đối soát giữ nguyên 7 ngày | Harness ảnh 2 ngày giữ, 4 ngày dọn, đang đối soát giữ; `SHIP_BILL_KEEP_DAYS=3`, `SHIP_COD_KEEP_DAYS=7` | Panel Drive sau 3 ngày; ảnh tranh chấp thật |
| Kiểm tra 5 Ship chưa đo tầm nhìn hồ | Kiểm tra 5 Ship thêm hồ 8/9 của chính key từng Ship so mốc key đọc hồ: thấy bao nhiêu, thiếu bao nhiêu, partner rỗng; thiếu → báo cần cấp quyền xem tất cả; chưa key hiện chỉ xem; không hiện giá trị key | Harness tính thiếu đúng; code `pool.missing` + client hiện hồ đủ/thiếu quyền | Admin bấm Kiểm tra 5 Ship thật, cấp quyền POS nếu thiếu |
| Ví COD cộng trùng khi bấm lại/mạng chập | Giữ khóa kết quả theo đơn + sổ dedupe + đối soát upsert theo mã đơn; đáp Đã nhận tách rõ COD thu hộ / phí ship, `countedOnce`, không trừ phí vào COD | Harness bấm 3 lần cộng 1; hồi quy v18 Đã nhận 1 ghi | Đã nhận đơn thật đối chiếu POS/phí/ví |
| Chưa đo lag Ship thật | Client gửi mẫu nhẹ mở hồ/giữ/hủy giữ/Đã nhận/Hủy-Hoàn (hành động + ms, không mã đơn/khách); panel Độ trễ Ship ở Giám sát Ship hiện trung vị/gần nhất/số mẫu/lỗi | Harness trung vị đúng; endpoint lag-sample/ship-lag | Số mẫu máy Ship giờ cao điểm |

## Bảng tính tối ưu (số harness/ước tính, không phải panel thật)

| Hạng mục | Trước | Sau | Giảm/tăng | Nguồn số |
|---|---:|---:|---:|---|
| Payload hồ Ship 100 đơn đổi 1 | 47.816 B | 924 B | **−98,1%** | Harness v22 |
| Payload phiếu cân 50 phiếu đổi 1 | 41.264 B | 1.063 B | **−97,4%** | Harness v22 |
| Kiểm tra Key Ship | 2 request/phút | 0,5 request/phút | **−75%** | v22 giãn 30s→120s khi đã có key |
| Giải mã quét mã | 19 lần/10s, chờ tối đa 500ms | 112 lần/10s (ZXing) / 173 (native), chờ 50ms | **×5,9–9,1** | Harness v21 |
| Bấm đúp Giữ 5 lần | 5 lệnh chồng (trước v18/v21) | 1 lệnh | **−80% lệnh** | Harness v18/v21/v23 |
| Neon Ship timeout | 15.002–15.092ms down 14:14–14:20 | Healthz 817→2→404→20→3ms các mốc 14:24–15:28 | Hết timeout ở mốc đã đo | Healthz thật, chưa đủ chuỗi dài |
| Ảnh bill nén | Ảnh gốc điện thoại vài MB | Cạnh dài ≤1280px, mục tiêu ≤450KB/ảnh | Ước tính theo cấu hình nén | Code nén 0400, chưa đo ảnh thật |
| Lưu trữ Drive ảnh bill | 7 ngày: giả định 100 ảnh/ngày × 450KB ≈ 315MB | 3 ngày ≈ 135MB | **−57%** | Ước tính giả định ghi rõ |
| Neon Kho | Kho cũ 4,5/5GB truyền, còn ~0,5GB tới 01/01/2027 | Kho-2 quota mới 5GB, kiểm kê nguồn=đích 5.754 dòng 15:29 | Thoát trần cũ | Ảnh June + kiểm kê thật |
| Nhịp truyền Neon Kho ước tính | Panel sáng 22/12 Kho 682,1MB/ngày bất thường | Thiết kế delta ước 40–70MB/ngày; trần an toàn 5GB/30 ngày ≈ 166MB/ngày | Đầu dự phòng ≈ 2,4–4,2 lần | Ước tính thiết kế, **chưa có panel thật sau delta** |

Giả định nhịp truyền: phiếu cân delta ~1KB/lượt thay ~41KB đầy đủ,
hồ Ship delta ~0,9KB/lượt thay ~48KB; số lượt/ngày thật chưa đo
panel nên không kết luận MB/ngày thật. Cần panel Neon Kho-2/Ship
sau 1 ngày vận hành để chốt.

## Điểm chưa tối ưu còn lại, xếp hạng

1. **Panel truyền thật** Kho-2/Ship/Nhân viên sau delta + cắt chuyển
   — chưa đo, quyết định tối ưu tiếp theo phải dựa số này.
2. **Nghiệm thu máy Ship thật** giữ/hủy/xác nhận/quét/chụp offline/ví
   COD — harness không thay máy thật.
3. **Pending cũ + quyền Key POS thật** — số dòng và quyền xem tất cả
   chỉ biết khi Vận đơn/Admin chạy thật.
4. Delta rev + mẫu lag giữ RAM: Render khởi động lại là mất rev/mẫu,
   lượt đầu tải đầy đủ (đã có fallback), lag reset.
5. IndexedDB iOS có thể bị hệ điều hành dọn khi bộ nhớ đầy; badge +
   cảnh báo đã có, chưa đo máy thật.
6. `SELECT *` còn lại ngoài 3 điểm nóng v22; chỉ sửa khi panel chứng
   minh nghẽn.
7. Nhân viên-2 chưa cắt chuyển (đồng bộ cuối tối 22/12), Sale-2/
   Ship-2 để sau theo chốt June.

## Kiểm chứng

- Harness v23 `~/workspace/kiem-tra-vitot-vn-v23/harness.cjs`:
  **ALL PASS 19** (pending tay 1 lần, ảnh offline/reload/online
  đúng thứ tự/không trùng/giữ tạm khi lỗi, retention 2/4 ngày,
  key thiếu tầm nhìn, ví COD 3 bấm cộng 1, lag trung vị).
- Hồi quy: v18 client ALL PASS; v19 lọc ghi chú 20; v20 pool 12;
  v21 quét/một lệnh 14; v22 delta dừng ở assert version cũ
  (package đã 2.221226.23), phần delta trước đó PASS.
- `npm run check` đạt 525 file/13 bộ phận; `npm run build` đạt
  200 lượt màn, 80 CSS + 448 JS. PC/Mobile thật chưa nghiệm thu.

## June/Ship nghiệm thu

1. Vận đơn mở Giám sát/Điều phối: pending cũ hiện số + tuổi, thử
   Ghi lại POS 1 dòng, Đã xử lí 1 dòng kèm lý do.
2. Ship bật chế độ máy bay chụp 3 ảnh, tắt/mở lại app còn badge
   3 ảnh chưa gửi, bật mạng gửi hết badge biến mất, Drive đủ 3.
3. Admin Kiểm tra 5 Ship: từng Ship có key/chưa, hồ đủ/thiếu.
4. Đã nhận 1 đơn: POS/phí/ví COD đúng một lần.
5. Giám sát Ship xem panel Độ trễ sau ít lượt thao tác thật.
