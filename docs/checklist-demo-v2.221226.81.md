# Checklist v2.221226.81 — Vận đơn overview/search/giám sát một nguồn

- Một nguồn `state.orders` + classify máy chủ: `assignable` = chưa gán gán được (gồm dispatch-only có ghi chú), `common` = hồ chung Ship (không ghi chú), `blocked` = thấy kèm lý do không gán Ship nhà.
- Chưa gán 2, hồ chung 1 là khớp khi 1 đơn dispatch-only; overview Vận đơn hiện cả Chưa gán ship và Hồ chung Ship, nhắc việc Chờ chuyển dùng assignableCho/commonCho.
- Điều phối/tìm mã và Giám sát tìm cùng `dispatchSearchOrders`: 252622 ở hồ chung Ship phải tìm thấy ở Vận đơn/Giám sát kể cả chưa có lịch sử theo Ship.
- Thẻ hồ chung máy chủ mang classify như assignable; counts có common/commonWaiting/blocked/assignableReady.
- Nghiệm thu máy thật: Vận đơn chưa gán/hồ chung đối chiếu mã; tìm 252622 ở Điều phối và Giám sát đều ra 1; Ship hồ chung vẫn chỉ đơn không ghi chú.
