'use strict';
/* Giám đốc: read-model chỉ đọc dùng chung Admin/HR/tài chính, không API ghi
   riêng. Chưa trích handler ghi nào; dispatch legacy giữ nguyên, Giám đốc
   không tự thành Admin. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/dashboard', '/api/staff']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'giamdoc.giamdocEmergencyApiDashboardGetHandler', method: 'GET', path: '/api/dashboard', phase: 'post-auth' }),
  Object.freeze({ id: 'giamdoc.giamdocApiDashboardGetHandler', method: 'GET', path: '/api/dashboard', phase: 'post-auth' })
]);
/* Handler thật trích nguyên văn từ legacy api() 24/12/2026 (đợt tách
   toàn bộ handler 11 module): giữ nguyên nghiệp vụ/API/thứ tự gate,
   dependency tiêm từ legacy, không đổi database/giao diện. */
async function giamdocEmergencyApiDashboardGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canView, emergencyAllRows, isAdmin, send } = deps;

      if (!canView(user, 'dashboard') && !isAdmin(user)) return send(res, 403, { error: 'Bạn chưa được cấp quyền xem tổng quan.' });
      const all = await emergencyAllRows().catch(() => []);
      const pending = all.filter(r => r.syncStatus !== 'merged');
      const byDept = {}; for (const r of pending) byDept[r.dept] = (byDept[r.dept] || 0) + 1;
      const received = all.filter(r => r.action === 'received');
      const compactEm = url.searchParams.get('compact') === '1';
      return send(res, 200, { ok: true, emergency: true, note: 'Số cũ: Chưa có dữ liệu.',
        today: { orders: received.length, cod: received.reduce((a, r) => a + (r.cod || 0), 0) },
        ...(compactEm ? {} : { month: { orders: null, cod: null }, byCarrier: [], last7: [] }), poolCount: null,
        queuePos: pending.filter(r => r.syncStatus === 'pos-queue').length, queueCod: null, queueCodSum: null,
        feePayable: null, discardToday: { rate: null }, kho: { products: null, outStock: null, posUpdatedAt: '' },
        emergencyPending: pending.length, emergencyByDept: byDept });
    }

async function giamdocApiDashboardGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { adminAttentionItems, adminDashboardExtras, adminOnlineCounts, adminRevFlows, adminTodayStatus, dashboardDeliveryStats, dashboardPoolCount, dashboardQueueStats, ensureSaleStore, isAdmin, isDirector, khoDiscardTotals, khoPosCatalog, maybeRefreshSaleStore, needFeature, posItemsPreferred, posSyncPublicStatus, refreshKho, round3, send, shipPosQueueSummary, todayKey } = deps;

    if (!needFeature(req, res, 'dashboard')) return;
    const tk = todayKey(), mk = tk.slice(0, 7);
    /* .102: khối số giao hàng (Hôm nay / Tháng này / Theo đơn vị VC /
       7 ngày) lấy từ bảng ship_stats_orders — đồng bộ POS của app
       (dashboardDeliveryStats) — KHÔNG còn đọc tab GIAO_HÀNG của file
       DATA BASE BACKUP (đóng băng 30/11/2026).
       .23 (Việc 1b): 4 số chờ lấy từ dashboardQueueStats +
       dashboardPoolCount (xem định nghĩa ở 2 hàm đó) — payload KHÔNG
       còn byStatus của kho đơn cổ điển. */
    /* v3.09: các khối độc lập chạy SONG SONG thay vì nối tiếp chờ nhau. */
    const compactDash = url.searchParams.get('compact') === '1';
    const [dStats, qStats, pool] = await Promise.all([dashboardDeliveryStats(tk, mk, compactDash), dashboardQueueStats(tk), dashboardPoolCount()]);
    const today = dStats.today, month = dStats.month, byCarrier = dStats.byCarrier, last7 = dStats.last7;
    /* .28 (June yêu cầu 06/12): TỈ LỆ HỦY CHUNG hôm nay — gộp đúng 2
       thành phần của Tổng quan kho .27 qua hàm dùng chung
       khoDiscardTotals: tử = hủy xuất + hủy chế biến; mẫu = tổng xuất
       + kg vào chế biến. Mẫu = 0 → rate null (client hiện "—"). */
    await refreshKho(false); // đệm Kho TTL 25s như các màn Kho
    const discT = khoDiscardTotals(tk, tk);
    const discardQty = round3(discT.outQty + discT.procQty), discardBase = round3(discT.outTotal + discT.procInput);
    const posCat = khoPosCatalog(); /* .78: số SP + mốc cập nhật catalog POS phía Kho từ snapshot đồng bộ mới */
    const dashOut = {
      today, ...(compactDash ? {} : { month, byCarrier, last7 }),
      poolCount: pool.count, poolCountError: pool.error, poolOldestHours: (pool.oldestHours === undefined ? null : pool.oldestHours), /* .46 Mảng 2: tuổi đơn pool cũ nhất (giờ) */
      queuePos: qStats.queuePos,
      queueCod: qStats.queueCod,
      queueCodSum: qStats.queueCodSum,
      feePayable: qStats.feePayable,
      discardToday: { rate: discardBase ? +(discardQty / discardBase * 100).toFixed(1) : null, discardQty, baseQty: discardBase, outRate: discT.outPct, procRate: discT.procPct },
      /* .102 (#10): outStock đếm theo snapshot tươi qua posItemsPreferred()
         — trước đây đếm từ state.backup.items (tồn 01/12) trong khi
         products/posUpdatedAt lấy từ snapshot tươi (hai nguồn một payload). */
      kho: { products: posCat.count, outStock: posItemsPreferred().filter(i => i.stock <= 0).length, posUpdatedAt: posCat.updatedAt },
      deliverySource: 'ship_stats_orders', deliverySyncedAt: dStats.syncedAt, posSync: posSyncPublicStatus()
    };
    /* Khối số liệu các bộ phận (Sale / Kho / Nhân sự) — CHỈ Admin nhận
       (v1.291126.18); dashboard của các bộ phận khác giữ nguyên payload cũ.
       .38: ensureSaleStore TRƯỚC khi tính — khối Sale (phạt + báo cáo app)
       phải đọc từ kho Sheet DATA SALE VITOT như mọi màn Sale khác, không
       đọc bản sao CAI_DAT khi kho Sheet chưa được khởi tạo ở request này. */
    if (isAdmin(user) || isDirector(user)) { await Promise.all([ensureSaleStore().then(() => maybeRefreshSaleStore()), refreshKho(false)]); dashOut.admin = adminDashboardExtras(tk, mk);
      /* .46 (Mảng 2): todayStatus / online / attention cho Tổng quan
         Admin mới — suy từ ĐÚNG các nguồn vừa tính ở trên + bảng
         ship_stats_orders hôm nay; lỗi đọc từng phần không làm dashboard
         500 (hàm con tự nuốt lỗi và trả rỗng an toàn). */
      const [todayStatus, posQueue] = compactDash ? [null, null] : await Promise.all([adminTodayStatus(tk, pool.count), shipPosQueueSummary()]);
      dashOut.admin.todayStatus = todayStatus;
      dashOut.admin.online = adminOnlineCounts();
      dashOut.admin.posQueue = posQueue;
      dashOut.admin.attention = adminAttentionItems(dashOut.admin, pool, qStats);
      dashOut.admin.revFlows = await adminRevFlows(tk);
    } // .81: khối Admin dùng dữ liệu Kho (đối chiếu POS) → làm mới Kho theo TTL như các nguồn khác
    return send(res, 200, dashOut);
  }

function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => giamdocEmergencyApiDashboardGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => giamdocApiDashboardGetHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, giamdocEmergencyApiDashboardGetHandler, giamdocApiDashboardGetHandler };
