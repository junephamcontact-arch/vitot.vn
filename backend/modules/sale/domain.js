'use strict';
/* Sale domain thuần: chương trình khuyến mãi, trích nguyên văn v120. */
function promoStatusOf(r, today) {
  if (String(r.ended_at_text || '')) return 'ended';
  if (String(r.ends_on || '') && String(r.ends_on) < today) return 'ended';
  return 'active';
}
function promoPub(r, today) {
  const regular = Number(r.price_regular) || 0, promo = Number(r.price_promo) || 0;
  const status = promoStatusOf(r, today);
  return {
    id: Number(r.id), source: 'promo', legacyId: '',
    productName: String(r.product_name || ''),
    priceRegular: regular, pricePromo: promo,
    discountPct: regular > 0 && promo > 0 && promo < regular ? Math.round((1 - promo / regular) * 100) : 0,
    photoFileId: String(r.photo_file_id || ''), photoUrl: String(r.photo_url || ''),
    startsOn: String(r.starts_on || ''), endsOn: String(r.ends_on || ''),
    note: String(r.note || ''),
    status, statusLabel: status === 'active' ? 'Đang hoạt động' : 'Đã kết thúc',
    endedEarly: !!String(r.ended_at_text || ''), endedAt: String(r.ended_at_text || ''), endedBy: String(r.ended_by || ''),
    createdBy: String(r.created_by || ''), createdAt: String(r.created_at_text || ''),
    updatedBy: String(r.updated_by || ''), updatedAt: String(r.updated_at_text || '')
  };
}
/* Chương trình CŨ (tên/điều kiện/ngày, trước v3.66) hiện chung danh
   sách Chương trình Sale: tên → Tên sản phẩm, điều kiện → Ghi chú,
   chưa có giá/ảnh thì để trống (không bịa số), off/quá hạn → Đã kết
   thúc. Sửa + lưu một chương trình cũ sẽ chuyển nó sang bản ghi đầy
   đủ trường; kết thúc/xóa mềm ghi ngay trên bản ghi cũ, không mất. */
function legacyProgramPub(r, today) {
  const startsOn = String(r.from || ''), endsOn = String(r.to || '');
  const status = (r.off || (endsOn && endsOn < today)) ? 'ended' : 'active';
  return {
    id: 'legacy:' + String(r.id || ''), source: 'legacy', legacyId: String(r.id || ''),
    productName: String(r.name || ''), priceRegular: 0, pricePromo: 0, discountPct: 0,
    photoFileId: String(r.photoFileId || ''), photoUrl: String(r.photoUrl || ''),
    startsOn, endsOn, note: String(r.condition || r.note || ''),
    status, statusLabel: status === 'active' ? 'Đang hoạt động' : 'Đã kết thúc',
    endedEarly: !!r.off, endedAt: String(r.endedAt || ''), endedBy: String(r.endedBy || ''),
    createdBy: String(r.by || ''), createdAt: String(r.at || ''),
    updatedBy: String(r.updatedBy || ''), updatedAt: String(r.updatedAt || '')
  };
}
module.exports = { promoStatusOf, promoPub, legacyProgramPub };
