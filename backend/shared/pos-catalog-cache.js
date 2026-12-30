'use strict';
/* Đệm danh mục POS dùng chung Kho/Sale (29/12/2026).
   Chỉ giữ biến thể đang hoạt động + mã mẫu thật, trường gọn cho thẻ
   sản phẩm. Tìm hoàn toàn local: không gọi POS/Neon theo lượt gõ. */
function normPosSearch(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
}
function firstText(...values) {
  for (const value of values) {
    const text = String(value == null ? '' : value).trim();
    if (text) return text;
  }
  return '';
}
function firstNumber(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value))) return Number(value);
  }
  return null;
}
function posAttributeText(fields) {
  const parts = [];
  for (const field of Array.isArray(fields) ? fields : []) {
    if (!field || typeof field !== 'object') continue;
    const name = firstText(field.name, field.key, field.label);
    const value = firstText(field.value, field.keyValue);
    if (!name && !value) continue;
    if (!name || !value) { parts.push(value || name); continue; }
    const normName = normPosSearch(name);
    const normValue = normPosSearch(value);
    parts.push(normValue === normName || normValue.startsWith(normName + ' ')
      ? value : name + ': ' + value);
  }
  return [...new Set(parts)].join(' · ');
}
function posVariationIsActive(variation) {
  if (!variation || typeof variation !== 'object') return false;
  const product = variation.product && typeof variation.product === 'object' ? variation.product : {};
  return variation.is_locked !== true && variation.is_hidden !== true && variation.is_removed !== true
    && product.is_locked !== true && product.is_hidden !== true && product.is_removed !== true;
}
function mapPosVariation(variation, unitByGroup, warehouseNameById) {
  if (!posVariationIsActive(variation)) return null;
  const product = variation.product && typeof variation.product === 'object' ? variation.product : {};
  const sampleCode = firstText(variation.display_id);
  if (!sampleCode) return null;
  const groupId = firstText(product.measure_group_id, variation.measure_group_id);
  const unitInfo = (unitByGroup && unitByGroup[groupId]) || {};
  const variant = (Array.isArray(variation.fields) ? variation.fields : [])
    .map(field => firstText(field && field.value, field && field.keyValue, field && field.name))
    .filter(Boolean).join(', ');
  const attribute = posAttributeText(variation.fields);
  const warehouseRows = Array.isArray(variation.variations_warehouses)
    ? variation.variations_warehouses
    : (Array.isArray(variation.warehouses) ? variation.warehouses : []);
  const warehouseStocks = warehouseRows.map(w => {
    const warehouseId = firstText(w && w.warehouse_id, w && w.id);
    return {
      warehouseId,
      warehouse: firstText(w && w.warehouse_name, w && w.name,
        warehouseNameById && warehouseNameById[warehouseId]),
      /* POS: actual_remain_quantity = Tồn kho; remain_quantity =
         Có thể bán. Hai trường khác nhau, tuyệt đối không thay thế
         hoặc cộng lẫn nhau. */
      stock: firstNumber(w && w.actual_remain_quantity),
      sellable: firstNumber(w && w.remain_quantity),
      returning: firstNumber(w && w.returning_quantity),
      pending: firstNumber(w && w.pending_quantity),
      waiting: firstNumber(w && w.waiting_quantity)
    };
  });
  const warehouses = warehouseStocks.map(w => w.warehouse).filter(Boolean).join(', ');
  const imageUrl = firstText(
    variation.image_url, variation.image, variation.thumbnail_url,
    product.image_url, product.image, product.thumbnail_url,
    Array.isArray(product.images) && product.images[0] && (product.images[0].url || product.images[0].image_url),
    Array.isArray(variation.images) && variation.images[0] && (variation.images[0].url || variation.images[0].image_url)
  );
  const warehouseStockValues = warehouseStocks.map(w => w.stock).filter(v => v != null);
  const warehouseSellableValues = warehouseStocks.map(w => w.sellable).filter(v => v != null);
  const sellable = firstNumber(variation.available_quantity, variation.sellable_quantity,
    variation.remain_quantity,
    warehouseSellableValues.length ? warehouseSellableValues.reduce((a, b) => a + b, 0) : null,
    variation.available);
  const stock = firstNumber(
    warehouseStockValues.length ? warehouseStockValues.reduce((a, b) => a + b, 0) : null,
    variation.actual_remain_quantity, variation.stock, variation.quantity, sellable);
  const item = {
    key: 'pos:' + firstText(variation.id, sampleCode),
    variationId: firstText(variation.id),
    productId: firstText(variation.product_id, product.id),
    sku: firstText(product.display_id),
    productCode: firstText(product.display_id),
    sampleCode,
    barcode: firstText(variation.barcode),
    name: firstText(product.name, variation.name),
    variant,
    /* June 30/12/2026: thuộc tính POS hiện riêng góc phải cùng
       dòng tên thẻ (ví dụ Size: 5-6), không ghép vào tên POS. */
    attribute,
    label: firstText(product.name, variation.name),
    category: firstText(product.category_name, product.category && product.category.name, variation.category_name),
    warehouse: firstText(variation.warehouse_name, variation.warehouse && variation.warehouse.name, warehouses),
    supplier: firstText(variation.supplier_name, product.supplier_name, variation.supplier && variation.supplier.name),
    unit: firstText(unitInfo.unit, variation.unit_name, variation.unit, product.unit_name, product.unit),
    exchangeValue: firstNumber(unitInfo.exchangeValue) || 1,
    measureGroupId: groupId,
    price: firstNumber(variation.retail_price, variation.price, product.retail_price, product.price) || 0,
    stock,
    posStock: stock,
    remain: sellable,
    sellable,
    posSellable: sellable,
    warehouseStocks,
    incoming: firstNumber(variation.incoming_quantity, variation.incoming, variation.on_the_way_quantity),
    weight: firstText(variation.weight, product.weight),
    imageUrl,
    posActive: true,
    posStatus: 'Hoạt động'
  };
  item._n = normPosSearch(item.name + ' ' + item.variant + ' ' + item.attribute + ' ' + item.category);
  item._codes = [item.sampleCode, item.sku, item.productCode, item.barcode].map(normPosSearch).filter(Boolean);
  return item;
}
function posItemIdentity(item) {
  if (!item) return '';
  const variationId = firstText(item.variationId, item.variation_id, item.id);
  if (variationId) return 'pos:' + variationId;
  const sampleCode = firstText(item.sampleCode, item.display_id);
  return sampleCode ? 'sample:' + normPosSearch(sampleCode) : '';
}
function normalizePosCatalogItem(item) {
  if (!item || typeof item !== 'object') return item;
  const name = firstText(item.name, item.label);
  const warehouseStocks = Array.isArray(item.warehouseStocks) ? item.warehouseStocks : [];
  const stock = firstNumber(item.posStock, item.stock);
  const sellable = firstNumber(item.posSellable, item.sellable, item.remain);
  return { ...item, name, label: name,
    attribute: firstText(item.attribute, item.variant), stock, posStock: stock,
    remain: sellable, sellable, posSellable: sellable, warehouseStocks };
}
function posWarehouseStock(item, warehouse) {
  const rows = item && Array.isArray(item.warehouseStocks) ? item.warehouseStocks : [];
  if (!rows.length) return null;
  const wanted = normPosSearch(warehouse);
  if (!wanted) return null;
  const exact = rows.find(row => normPosSearch(row && row.warehouse) === wanted);
  if (exact) return exact;
  /* Đệm cũ chưa có tên kho POS: một dòng duy nhất thì đó là dòng
     của variation; nhiều dòng mà không khớp tên thì không đoán,
     tránh lấy tồn kho này cộng/hiển thị cho kho khác. */
  if (rows.length === 1 && !firstText(rows[0] && rows[0].warehouse)) return rows[0];
  return null;
}
function dedupePosCatalogItems(items) {
  const byIdentity = new Map();
  for (const rawItem of Array.isArray(items) ? items : []) {
    if (!rawItem) continue;
    const item = normalizePosCatalogItem(rawItem);
    const identity = posItemIdentity(item)
      || ('name:' + normPosSearch(item.label || item.name) + '|' + normPosSearch(item.unit));
    /* Cùng variation bị POS trả lặp qua các trang: bản sau là bản mới
       nhất của cùng lần đồng bộ, thay thế chứ không cộng tồn hai lần. */
    byIdentity.set(identity, item);
  }
  return [...byIdentity.values()];
}
const posIdentityIndexCache = new WeakMap();
function posIdentityIndex(items) {
  const rows = dedupePosCatalogItems(items);
  const source = Array.isArray(items) ? items : rows;
  const hit = posIdentityIndexCache.get(source);
  if (hit && hit.length === source.length) return hit;
  const byCode = new Map();
  for (const item of rows) {
    for (const code of [item.sampleCode, item.sku, item.productCode, item.barcode]) {
      const key = normPosSearch(code);
      if (!key) continue;
      if (!byCode.has(key)) byCode.set(key, []);
      const list = byCode.get(key);
      if (!list.includes(item)) list.push(item);
    }
  }
  const index = { rows, byCode, length: source.length };
  posIdentityIndexCache.set(source, index);
  return index;
}
function canonicalPosItem(items, code, name, warehouse, unit) {
  const index = posIdentityIndex(items);
  const candidates = index.byCode.get(normPosSearch(code)) || [];
  if (!candidates.length) return null;
  if (candidates.length === 1) return candidates[0];
  const wantedName = normPosSearch(name);
  const wantedWarehouse = normPosSearch(warehouse);
  const wantedUnit = normPosSearch(unit);
  const scored = candidates.map(item => {
    const label = normPosSearch(item.name || item.label);
    const base = normPosSearch(item.name);
    const variant = normPosSearch(item.variant || item.attribute);
    let score = 0;
    if (wantedName && label === wantedName) score += 100;
    if (wantedName && base === wantedName) score += 80;
    if (wantedName && variant && wantedName.includes(variant)) score += 60;
    if (wantedName && base && wantedName.startsWith(base)) score += 30;
    if (wantedWarehouse && normPosSearch(item.warehouse).includes(wantedWarehouse)) score += 10;
    if (wantedUnit && normPosSearch(item.unit) === wantedUnit) score += 10;
    return { item, score };
  }).sort((a, b) => b.score - a.score);
  /* Mã mẫu trùng nhiều variation mà tên phiếu không phân biệt được:
     không đoán/gộp sai; chỉ nhận khi một variation thắng rõ ràng. */
  return scored[0].score > 0 && scored[0].score > scored[1].score ? scored[0].item : null;
}
function publicPosItem(item) {
  if (!item) return item;
  const { _n, _codes, ...rest } = item;
  return rest;
}
function searchPosCatalog(items, query, limit) {
  const q = normPosSearch(query);
  const max = Math.max(1, Math.min(200, Number(limit) || 20));
  const rows = dedupePosCatalogItems(items);
  if (!q) return rows.slice(0, max);
  const exact = rows.filter(item => (item._codes || []).includes(q));
  if (exact.length) return exact.slice(0, max);
  const tokens = q.split(' ').filter(Boolean);
  return rows
    .map(item => {
      const hay = item._n || normPosSearch((item.name || '') + ' ' + (item.variant || '') + ' ' + (item.attribute || ''));
      const codes = (item._codes || []).join(' ');
      if (!tokens.every(token => hay.includes(token) || codes.includes(token))) return null;
      let score = 0;
      if (hay.startsWith(q)) score += 40;
      if (codes.split(' ').some(code => code.startsWith(q))) score += 30;
      for (const token of tokens) if (hay.split(' ').some(word => word.startsWith(token))) score += 5;
      return { item, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || String(a.item.name || '').localeCompare(String(b.item.name || ''), 'vi'))
    .slice(0, max)
    .map(row => row.item);
}
function slimBytes(items) {
  return Buffer.byteLength(JSON.stringify((items || []).map(publicPosItem)));
}
module.exports = { normPosSearch, posAttributeText, posVariationIsActive, mapPosVariation, normalizePosCatalogItem, posWarehouseStock, posItemIdentity, dedupePosCatalogItems, canonicalPosItem, publicPosItem, searchPosCatalog, slimBytes };
