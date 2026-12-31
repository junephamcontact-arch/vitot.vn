'use strict';
/* MKT Ads: handler Inbox/POS đọc + shared-state mkt* còn legacy/root;
   quyền khóa shared ở domain.js. Chỉ đo/đề xuất, không tự thao tác Ads. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/sale/overview']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'mkt.mktEmergencyApiSalePromosGetHandler', method: 'GET', path: '/api/sale/promos', phase: 'post-auth' }),
  Object.freeze({ id: 'mkt.mktApiSalePromosGetHandler', method: 'GET', path: '/api/sale/promos', phase: 'post-auth' }),
  Object.freeze({ id: 'mkt.mktApiSalePromosPhotoPostHandler', method: 'POST', path: '/api/sale/promos/photo', phase: 'post-auth' }),
  Object.freeze({ id: 'mkt.mktApiSalePromosPostHandler', method: 'POST', path: '/api/sale/promos', phase: 'post-auth' }),
  Object.freeze({ id: 'mkt.mktApiSalePromosUpdatePostHandler', method: 'POST', path: '/api/sale/promos/update', phase: 'post-auth' }),
  Object.freeze({ id: 'mkt.mktApiSalePromosEndPostHandler', method: 'POST', path: '/api/sale/promos/end', phase: 'post-auth' }),
  Object.freeze({ id: 'mkt.mktApiSalePromosDeletePostHandler', method: 'POST', path: '/api/sale/promos/delete', phase: 'post-auth' }),
  Object.freeze({ id: 'mkt.mktAdsReportsHandler', method: 'POST', path: '/api/mkt/ads-reports', phase: 'post-auth' })
]);
/* Handler thật trích nguyên văn từ legacy api() 24/12/2026 (đợt tách
   toàn bộ handler 11 module): giữ nguyên nghiệp vụ/API/thứ tự gate,
   dependency tiêm từ legacy, không đổi database/giao diện. */
async function mktEmergencyApiSalePromosGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canView, emergencyPromos, ensureSaleStore, isPromoManagerU, legacyProgramPub, maybeRefreshSaleStore, saleProgramsList, send, todayKey } = deps;

      if (!canView(user, 'sale-programs') && !isPromoManagerU(user)) return send(res, 403, { error: 'Bạn chưa được cấp quyền xem chương trình Sale.' });
      await ensureSaleStore().catch(() => {}); await maybeRefreshSaleStore().catch(() => {});
      const today = todayKey();
      let list = await emergencyPromos().catch(() => []);
      try { list = list.concat(saleProgramsList().filter(r => r && !r.deletedAt).map(r => legacyProgramPub(r, today))); } catch {}
      return send(res, 200, { ok: true, today, emergency: true, canManage: isPromoManagerU(user), promos: list,
        note: 'Chương trình cũ trên cơ sở dữ liệu: Chưa có dữ liệu lúc chạy tạm.' });
    }

async function mktApiSalePromosGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canDo, dbEnsureSalePromosSchema, dbQuery, isPromoManagerU, legacyProgramPub, promoPub, saleProgramsList, saleReadPrep, send, todayKey, vhLocNormText } = deps;
  let { salePromosCache39 } = deps;

  try {
    if (!isPromoManagerU(user) && !canDo(user, 'sale-programs'))
      return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền xem mục này.' });
    await saleReadPrep();
    const today = todayKey();
    const dbReady = await dbEnsureSalePromosSchema();
    /* v39: đệm promos 60s dùng chung — trước đây mỗi lượt mở/
       refresh SELECT * LIMIT 500 Neon Sale. Ghi promos qua app
       xóa đệm ở các endpoint ghi bên dưới. */
    let rows = [];
    if (dbReady) {
      if (salePromosCache39 && Date.now() - salePromosCache39.at < 60000) rows = salePromosCache39.rows;
      else {
        rows = (await dbQuery(`SELECT * FROM sale_promos WHERE deleted_at_text = '' ORDER BY id DESC LIMIT 500`)).rows;
        salePromosCache39 = { at: Date.now(), rows };
      }
    }
    let list = rows.map(r => promoPub(r, today));
    list = list.concat(saleProgramsList().filter(r => r && !r.deletedAt).map(r => legacyProgramPub(r, today)));
    const status = String(url.searchParams.get('status') || 'all').trim();
    if (status === 'active' || status === 'ended') list = list.filter(x => x.status === status);
    const q = vhLocNormText(String(url.searchParams.get('q') || '').trim());
    if (q) list = list.filter(x => vhLocNormText(x.productName + ' ' + x.note).includes(q));
    /* Sắp hết hạn lên trước: đang hoạt động theo ngày kết thúc tăng
       dần, đã kết thúc xếp sau theo ngày kết thúc giảm dần. */
    list.sort((a, b) => (a.status === b.status
      ? (a.status === 'active' ? (a.endsOn < b.endsOn ? -1 : a.endsOn > b.endsOn ? 1 : String(b.id).localeCompare(String(a.id)))
                               : (a.endsOn > b.endsOn ? -1 : a.endsOn < b.endsOn ? 1 : String(b.id).localeCompare(String(a.id))))
      : (a.status === 'active' ? -1 : 1)));
    return send(res, 200, { ok: true, today, canManage: isPromoManagerU(user), promos: list });
  
  } finally { if (deps.__set_salePromosCache39) deps.__set_salePromosCache39(salePromosCache39); }
}

async function mktApiSalePromosPhotoPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { PHOTO_FOLDER_DEFS, audit, crypto, ensurePhotoFolderId, isPromoManagerU, needUser, nowParts, readBody, send, uploadToDrive } = deps;

    if (!needUser(req, res)) return;
    if (!isPromoManagerU(user)) return send(res, 403, { error: 'Chỉ Admin / quản lí Sale mới tải ảnh chương trình được.' });
    const b = await readBody(req);
    const m = String(b.dataUrl || '').match(/^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i);
    if (!m) return send(res, 400, { error: 'Ảnh không đúng định dạng (cần ảnh dạng data URL base64).' });
    const mime = m[1].toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) return send(res, 400, { error: 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.' });
    const buf = Buffer.from(m[2], 'base64');
    if (!buf.length) return send(res, 400, { error: 'Ảnh rỗng.' });
    if (buf.length > 2.5 * 1024 * 1024) return send(res, 400, { error: 'Ảnh quá lớn (tối đa 2,5MB). Hãy chọn ảnh nhỏ hơn.' });
    const np = nowParts();
    const ext = mime === 'image/png' ? 'png' : (mime === 'image/webp' ? 'webp' : 'jpg');
    const name = `CHUONG-TRINH-SALE_${np.year}${np.month}${np.day}-${np.hour}${np.minute}${np.second}_${crypto.randomBytes(3).toString('hex')}.${ext}`;
    try {
      const folderId = await ensurePhotoFolderId('sale-promo');
      const up = await uploadToDrive({ name, mimeType: mime, buffer: buf, folderId });
      if (!up.id || !up.webViewLink) throw new Error('Drive không trả về thông tin file.');
      audit(req, user, 'Sale — Tải ảnh chương trình', name);
      return send(res, 200, { ok: true, fileId: up.id, webViewLink: up.webViewLink, folderKind: 'sale-promo', folderId, folderName: PHOTO_FOLDER_DEFS['sale-promo'].name });
    } catch (e) { return send(res, 400, { error: 'Tải ảnh lên Google Drive thất bại: ' + e.message }); }
  }

async function mktApiSalePromosPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attNotify, audit, dbEnsureSalePromosSchema, dbQuery, isPromoManagerU, needUser, nowText, promoPub, promoValidate, readBody, send, state, todayKey } = deps;

    if (!needUser(req, res)) return;
    if (!isPromoManagerU(user)) return send(res, 403, { error: 'Chỉ Admin / quản lí Sale mới thêm chương trình được.' });
    if (!await dbEnsureSalePromosSchema()) return send(res, 503, { error: 'Chưa cấu hình cơ sở dữ liệu trên server.' });
    const b = await readBody(req);
    const v = promoValidate(b);
    if (v.error) return send(res, 400, { error: v.error });
    const x = v.value;
    const ins = (await dbQuery(
      `INSERT INTO sale_promos (program_name, product_name, price_regular, price_promo, photo_file_id, photo_url,
         starts_on, ends_on, note, ended_at_text, ended_by,
         created_by, created_by_id, created_at_text, created_ms, updated_by, updated_at_text)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$12,$14) RETURNING *`,
      [x.programName, x.productName, x.priceRegular, x.pricePromo, x.photoFileId, x.photoUrl, x.startsOn, x.endsOn, x.note,
       x.status === 'ended' ? nowText() : '', x.status === 'ended' ? user.name : '',
       user.name, String(user.id), nowText(), Date.now()])).rows[0];
    const pub = promoPub(ins, todayKey());
    audit(req, user, 'Sale — Thêm chương trình', `${x.productName} · ${x.priceRegular.toLocaleString('vi-VN')}đ → ${x.pricePromo.toLocaleString('vi-VN')}đ · ${x.startsOn} → ${x.endsOn} · ${pub.statusLabel}`);
    const saleNames = pub.status === 'active'
      ? state.staff.filter(st => st.active && st.dept === 'sale' && st.name !== user.name).map(st => st.name) : [];
    /* Thông báo Sale chạy nền, không chặn phản hồi lưu chương trình. */
    if (saleNames.length) attNotify(saleNames, user.name,
      `Chương trình Sale mới: ${x.productName} giảm còn ${x.pricePromo.toLocaleString('vi-VN')}đ (giá thường ${x.priceRegular.toLocaleString('vi-VN')}đ), áp dụng ${x.startsOn.split('-').reverse().join('/')} – ${x.endsOn.split('-').reverse().join('/')}. Vào Chương trình Sale để lấy ảnh gửi khách.`).catch(() => {});
    if(deps.__set_salePromosCache39)deps.__set_salePromosCache39(null);
    return send(res, 200, { ok: true, promo: pub });
  }

async function mktApiSalePromosUpdatePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbEnsureSalePromosSchema, dbQuery, isPromoManagerU, needUser, nowText, promoPub, promoValidate, readBody, saleProgramsList, saleReadPrep, saveSaleProgramsList, send, todayKey } = deps;
    const clearCache = () => { if (deps.__set_salePromosCache39) deps.__set_salePromosCache39(null); };

    if (!needUser(req, res)) return;
    if (!isPromoManagerU(user)) return send(res, 403, { error: 'Chỉ Admin / quản lí Sale mới sửa chương trình được.' });
    const b = await readBody(req);
    const v = promoValidate(b);
    if (v.error) return send(res, 400, { error: v.error });
    const x = v.value;
    /* Sửa chương trình CŨ: lưu thành bản ghi đầy đủ trường rồi mới bỏ
       bản ghi cũ khỏi danh sách cũ — dữ liệu gốc nằm trong bản ghi mới
       + nhật ký, không mất và không hiện trùng hai nơi. */
    if (b.source === 'legacy' || String(b.id || '').startsWith('legacy:')) {
      if (!await dbEnsureSalePromosSchema()) return send(res, 503, { error: 'Chưa cấu hình cơ sở dữ liệu trên server.' });
      await saleReadPrep();
      const legacyId = String(b.legacyId || String(b.id || '').slice(7));
      const curList = saleProgramsList();
      const cur = curList.find(r => String(r.id) === legacyId && !r.deletedAt);
      if (!cur) return send(res, 404, { error: 'Không tìm thấy chương trình này.' });
      const ins = (await dbQuery(
        `INSERT INTO sale_promos (program_name, product_name, price_regular, price_promo, photo_file_id, photo_url,
           starts_on, ends_on, note, ended_at_text, ended_by,
           created_by, created_by_id, created_at_text, created_ms, updated_by, updated_at_text)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$12,$14) RETURNING *`,
        [x.programName, x.productName, x.priceRegular, x.pricePromo, x.photoFileId, x.photoUrl, x.startsOn, x.endsOn, x.note,
         x.status === 'ended' ? nowText() : '', x.status === 'ended' ? user.name : '',
         user.name, String(user.id), nowText(), Date.now()])).rows[0];
      await saveSaleProgramsList(curList.filter(r => String(r.id) !== legacyId));
      clearCache();
      audit(req, user, 'Sale — Sửa chương trình', `${cur.name || legacyId} (chương trình cũ) → ${x.productName} · ${x.priceRegular.toLocaleString('vi-VN')}đ → ${x.pricePromo.toLocaleString('vi-VN')}đ · ${x.startsOn} → ${x.endsOn}`);
      return send(res, 200, { ok: true, promo: promoPub(ins, todayKey()) });
    }
    if (!await dbEnsureSalePromosSchema()) return send(res, 503, { error: 'Chưa cấu hình cơ sở dữ liệu trên server.' });
    const id = Number(b.id) || 0;
    const now = nowText();
    const upd = (await dbQuery(
      `UPDATE sale_promos SET program_name = $2, product_name = $3, price_regular = $4, price_promo = $5,
         photo_file_id = $6, photo_url = $7, starts_on = $8, ends_on = $9, note = $10,
         ended_at_text = CASE WHEN $15 = 'ended' THEN CASE WHEN ended_at_text = '' THEN $14 ELSE ended_at_text END ELSE '' END,
         ended_by = CASE WHEN $15 = 'ended' THEN CASE WHEN ended_by = '' THEN $13 ELSE ended_by END ELSE '' END,
         updated_by = $13, updated_at_text = $14
       WHERE id = $1 AND deleted_at_text = '' RETURNING *`,
      [id, x.programName, x.productName, x.priceRegular, x.pricePromo, x.photoFileId, x.photoUrl, x.startsOn, x.endsOn, x.note,
       '', '', user.name, now, x.status])).rows[0];
    if (!upd) return send(res, 404, { error: 'Không tìm thấy chương trình này.' });
    clearCache();
    audit(req, user, 'Sale — Sửa chương trình', `${x.productName} · ${x.priceRegular.toLocaleString('vi-VN')}đ → ${x.pricePromo.toLocaleString('vi-VN')}đ · ${x.startsOn} → ${x.endsOn} · ${promoPub(upd, todayKey()).statusLabel}`);
    return send(res, 200, { ok: true, promo: promoPub(upd, todayKey()) });
  }

async function mktApiSalePromosEndPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbEnsureSalePromosSchema, dbQuery, isPromoManagerU, legacyProgramPub, needUser, nowText, promoPub, promoStatusOf, readBody, saleProgramsList, saleReadPrep, saveSaleProgramsList, send, todayKey } = deps;
    const clearCache = () => { if (deps.__set_salePromosCache39) deps.__set_salePromosCache39(null); };

    if (!needUser(req, res)) return;
    if (!isPromoManagerU(user)) return send(res, 403, { error: 'Chỉ Admin / quản lí Sale mới kết thúc chương trình được.' });
    const b = await readBody(req);
    if (b.source === 'legacy' || String(b.id || '').startsWith('legacy:')) {
      await saleReadPrep();
      const legacyId = String(b.legacyId || String(b.id || '').slice(7));
      const curList = saleProgramsList();
      const cur = curList.find(r => String(r.id) === legacyId && !r.deletedAt);
      if (!cur) return send(res, 404, { error: 'Không tìm thấy chương trình này.' });
      if (legacyProgramPub(cur, todayKey()).status === 'ended') return send(res, 400, { error: 'Chương trình này đã kết thúc rồi.' });
      const out = curList.map(r => String(r.id) === legacyId
        ? { ...r, off: true, endedAt: nowText(), endedBy: user.name, updatedBy: user.name, updatedAt: nowText() } : r);
      await saveSaleProgramsList(out);
      clearCache();
      audit(req, user, 'Sale — Kết thúc chương trình', `${cur.name || legacyId} · kết thúc trước hạn ${cur.to || ''}`);
      return send(res, 200, { ok: true, promo: legacyProgramPub(out.find(r => String(r.id) === legacyId), todayKey()) });
    }
    if (!await dbEnsureSalePromosSchema()) return send(res, 503, { error: 'Chưa cấu hình cơ sở dữ liệu trên server.' });
    const id = Number(b.id) || 0;
    const upd = (await dbQuery(
      `UPDATE sale_promos SET ended_at_text = $2, ended_by = $3, updated_by = $3, updated_at_text = $2
       WHERE id = $1 AND deleted_at_text = '' AND ended_at_text = '' AND ends_on >= $4 RETURNING *`,
      [id, nowText(), user.name, todayKey()])).rows[0];
    if (!upd) return send(res, 400, { error: 'Chương trình này đã kết thúc hoặc không còn tồn tại.' });
    clearCache();
    audit(req, user, 'Sale — Kết thúc chương trình', `${upd.product_name} · kết thúc trước hạn ${upd.ends_on}`);
    return send(res, 200, { ok: true, promo: promoPub(upd, todayKey()) });
  }

async function mktApiSalePromosDeletePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbEnsureSalePromosSchema, dbQuery, isPromoManagerU, needUser, nowText, readBody, saleProgramsList, saleReadPrep, saveSaleProgramsList, send } = deps;
    const clearCache = () => { if (deps.__set_salePromosCache39) deps.__set_salePromosCache39(null); };

    if (!needUser(req, res)) return;
    if (!isPromoManagerU(user)) return send(res, 403, { error: 'Chỉ Admin / quản lí Sale mới xóa chương trình được.' });
    const b = await readBody(req);
    let reason = String(b.reason || '').trim().slice(0, 500);
    if (!reason) return send(res, 400, { error: 'Xóa chương trình phải nhập lý do.' });
    if (b.source === 'legacy' || String(b.id || '').startsWith('legacy:')) {
      await saleReadPrep();
      const legacyId = String(b.legacyId || String(b.id || '').slice(7));
      const curList = saleProgramsList();
      const cur = curList.find(r => String(r.id) === legacyId && !r.deletedAt);
      if (!cur) return send(res, 404, { error: 'Không tìm thấy chương trình này.' });
      const out = curList.map(r => String(r.id) === legacyId
        ? { ...r, deletedAt: nowText(), deletedBy: user.name, deleteReason: reason, updatedBy: user.name, updatedAt: nowText() } : r);
      await saveSaleProgramsList(out);
      clearCache();
      audit(req, user, 'Sale — Xóa chương trình', `${cur.name || legacyId} · Lý do: ${reason}`);
      return send(res, 200, { ok: true });
    }
    if (!await dbEnsureSalePromosSchema()) return send(res, 503, { error: 'Chưa cấu hình cơ sở dữ liệu trên server.' });
    const id = Number(b.id) || 0;
    const del = (await dbQuery(
      `UPDATE sale_promos SET deleted_at_text = $2, deleted_by = $3, delete_reason = $4, updated_by = $3, updated_at_text = $2
       WHERE id = $1 AND deleted_at_text = '' RETURNING product_name`,
      [id, nowText(), user.name, reason])).rows[0];
    if (!del) return send(res, 404, { error: 'Không tìm thấy chương trình này.' });
    clearCache();
    audit(req, user, 'Sale — Xóa chương trình', `${del.product_name} · Lý do: ${reason}`);
    return send(res, 200, { ok: true });
  }

/* Báo cáo Marketing Ads hằng ngày (June 31/12/2026): số do Marketing
   điền, app chỉ tính CP/tổng/so sánh; không gọi Meta, không bật/tắt Ads.
   Lưu Neon Sale (Kinh doanh) vì MKT chưa có Neon riêng. */
const ADS_GROUPS = Object.freeze({
  'cua-ca-mau-content-pheu':'CONTENT PHỄU',
  'cua-ca-mau-content-live':'CONTENT LIVE',
  'cua-ca-mau-content-ban-hang':'CONTENT BÁN HÀNG',
  'cua-long':'CUA LÔNG'
});
let adsSchemaReady=false, adsSchemaFlight=null;
async function ensureAdsSchema(dbQuery){
  if(adsSchemaReady)return true;
  if(adsSchemaFlight)return adsSchemaFlight;
  adsSchemaFlight=(async()=>{
    await dbQuery(`CREATE TABLE IF NOT EXISTS marketing_ads_daily_reports (
      id bigserial PRIMARY KEY, report_date date NOT NULL, group_key text NOT NULL,
      ib integer NOT NULL DEFAULT 0, dat integer NOT NULL DEFAULT 0, mua integer NOT NULL DEFAULT 0,
      spend bigint NOT NULL DEFAULT 0, revenue bigint NOT NULL DEFAULT 0, profit bigint NOT NULL DEFAULT 0,
      created_by text NOT NULL DEFAULT '', updated_by text NOT NULL DEFAULT '',
      created_at_text text NOT NULL DEFAULT '', updated_at_text text NOT NULL DEFAULT '',
      deleted_at_text text NOT NULL DEFAULT '', deleted_by text NOT NULL DEFAULT '', delete_reason text NOT NULL DEFAULT '')`,null,'sale');
    await dbQuery(`CREATE UNIQUE INDEX IF NOT EXISTS marketing_ads_daily_unique_idx
      ON marketing_ads_daily_reports (report_date, group_key) WHERE deleted_at_text=''`,null,'sale');
    await dbQuery(`CREATE INDEX IF NOT EXISTS marketing_ads_daily_date_idx
      ON marketing_ads_daily_reports (report_date DESC, group_key)`,null,'sale');
    adsSchemaReady=true; return true;
  })();
  try{return await adsSchemaFlight;}finally{adsSchemaFlight=null;}
}
function adsDateOk(d){return /^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d+'T12:00:00Z'));}
function adsNum(v,min,max){const n=Math.round(Number(String(v==null?'':v).replace(/[.\s]/g,'')));return Number.isFinite(n)&&n>=min&&n<=max?n:null;}
async function mktAdsReportsHandler(deps,ctx){
  const {req,res,user}=ctx;
  const {audit,dbQuery,isAdmin,isDirector,nowText,readBody,send}=deps;
  const canView=isAdmin(user)||isDirector(user)||user.dept==='mkt';
  const canManage=isAdmin(user)||user.dept==='mkt';
  if(!canView)return send(res,403,{error:'Tài khoản của bạn chưa được cấp quyền xem Marketing Ads.'});
  const b=await readBody(req); const action=String(b.action||'list');
  try{
    await ensureAdsSchema(dbQuery);
    if(action==='list'){
      const to=adsDateOk(String(b.to||''))?String(b.to):new Date().toISOString().slice(0,10);
      let from=adsDateOk(String(b.from||''))?String(b.from):to;
      if(from>to)return send(res,400,{error:'Ngày bắt đầu không được sau ngày kết thúc.'});
      if((Date.parse(to)-Date.parse(from))/86400000>400)return send(res,400,{error:'Chỉ tải tối đa 400 ngày mỗi lượt.'});
      const rows=(await dbQuery(`SELECT id, report_date::text AS report_date, group_key, ib, dat, mua,
        spend, revenue, profit, created_by, updated_by, updated_at_text
        FROM marketing_ads_daily_reports
        WHERE deleted_at_text='' AND report_date>=$1::date AND report_date<=$2::date
        ORDER BY report_date DESC, group_key`,[from,to],'sale')).rows;
      return send(res,200,{ok:true,canManage,rows:rows.map(r=>({...r,id:Number(r.id),ib:Number(r.ib),dat:Number(r.dat),mua:Number(r.mua),spend:Number(r.spend),revenue:Number(r.revenue),profit:Number(r.profit)}))});
    }
    if(!canManage)return send(res,403,{error:'Chỉ Marketing Ads hoặc Admin mới sửa báo cáo được.'});
    if(action==='save'){
      const date=String(b.reportDate||''), group=String(b.groupKey||'');
      if(!adsDateOk(date))return send(res,400,{error:'Ngày báo cáo chưa hợp lệ.'});
      if(!ADS_GROUPS[group])return send(res,400,{error:'Nhóm quảng cáo chưa hợp lệ.'});
      const vals={ib:adsNum(b.ib,0,100000000),dat:adsNum(b.dat,0,100000000),mua:adsNum(b.mua,0,100000000),
        spend:adsNum(b.spend,0,1000000000000),revenue:adsNum(b.revenue,0,1000000000000),profit:adsNum(b.profit,-1000000000000,1000000000000)};
      if(Object.values(vals).some(v=>v===null))return send(res,400,{error:'Số liệu phải là số nguyên hợp lệ; lợi nhuận được phép âm.'});
      const now=nowText();
      const row=(await dbQuery(`INSERT INTO marketing_ads_daily_reports
        (report_date,group_key,ib,dat,mua,spend,revenue,profit,created_by,updated_by,created_at_text,updated_at_text)
        VALUES($1::date,$2,$3,$4,$5,$6,$7,$8,$9,$9,$10,$10)
        ON CONFLICT(report_date,group_key) WHERE deleted_at_text=''
        DO UPDATE SET ib=EXCLUDED.ib,dat=EXCLUDED.dat,mua=EXCLUDED.mua,spend=EXCLUDED.spend,
          revenue=EXCLUDED.revenue,profit=EXCLUDED.profit,updated_by=EXCLUDED.updated_by,updated_at_text=EXCLUDED.updated_at_text
        RETURNING id,report_date::text AS report_date,group_key,ib,dat,mua,spend,revenue,profit,created_by,updated_by,updated_at_text`,
        [date,group,vals.ib,vals.dat,vals.mua,vals.spend,vals.revenue,vals.profit,user.name,now],'sale')).rows[0];
      audit(req,user,'Marketing Ads — Lưu báo cáo hằng ngày',`${date} · ${ADS_GROUPS[group]} · IB ${vals.ib} · Đặt ${vals.dat} · Mua ${vals.mua} · Chi ${vals.spend}`);
      return send(res,200,{ok:true,row:{...row,id:Number(row.id),ib:Number(row.ib),dat:Number(row.dat),mua:Number(row.mua),spend:Number(row.spend),revenue:Number(row.revenue),profit:Number(row.profit)}});
    }
    if(action==='delete'){
      const id=Number(b.id)||0, reason=String(b.reason||'').trim().slice(0,500);
      if(!id)return send(res,400,{error:'Chưa chọn dòng báo cáo cần xóa.'});
      if(b.confirm!==true||!reason)return send(res,400,{error:'Xóa báo cáo phải xác nhận và nhập lý do.'});
      const row=(await dbQuery(`UPDATE marketing_ads_daily_reports
        SET deleted_at_text=$2,deleted_by=$3,delete_reason=$4,updated_by=$3,updated_at_text=$2
        WHERE id=$1 AND deleted_at_text='' RETURNING report_date::text AS report_date,group_key`,
        [id,nowText(),user.name,reason],'sale')).rows[0];
      if(!row)return send(res,404,{error:'Không tìm thấy dòng báo cáo này.'});
      audit(req,user,'Marketing Ads — Xóa báo cáo hằng ngày',`${row.report_date} · ${ADS_GROUPS[row.group_key]||row.group_key} · Lý do: ${reason}`);
      return send(res,200,{ok:true});
    }
    return send(res,400,{error:'Thao tác báo cáo Marketing Ads chưa hợp lệ.'});
  }catch(e){
    console.error('Marketing Ads reports lỗi:',e.message);
    return send(res,503,{error:'Chưa lưu/tải được báo cáo Marketing Ads. Thử lại sau.'});
  }
}

function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => mktEmergencyApiSalePromosGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => mktApiSalePromosGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[2], handle: ctx => mktApiSalePromosPhotoPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[3], handle: ctx => mktApiSalePromosPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[4], handle: ctx => mktApiSalePromosUpdatePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[5], handle: ctx => mktApiSalePromosEndPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[6], handle: ctx => mktApiSalePromosDeletePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[7], handle: ctx => mktAdsReportsHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, mktEmergencyApiSalePromosGetHandler, mktApiSalePromosGetHandler, mktApiSalePromosPhotoPostHandler, mktApiSalePromosPostHandler, mktApiSalePromosUpdatePostHandler, mktApiSalePromosEndPostHandler, mktApiSalePromosDeletePostHandler, mktAdsReportsHandler };
