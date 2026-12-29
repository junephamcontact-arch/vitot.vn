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
function posVariationIsActive(variation) {
  if (!variation || typeof variation !== 'object') return false;
  const product = variation.product && typeof variation.product === 'object' ? variation.product : {};
  return variation.is_locked !== true && variation.is_hidden !== true && variation.is_removed !== true
    && product.is_locked !== true && product.is_hidden !== true && product.is_removed !== true;
}
function mapPosVariation(variation, unitByGroup) {
  if (!posVariationIsActive(variation)) return null;
  const product = variation.product && typeof variation.product === 'object' ? variation.product : {};
  const sampleCode = firstText(variation.display_id);
  if (!sampleCode) return null;
  const groupId = firstText(product.measure_group_id, variation.measure_group_id);
  const unitInfo = (unitByGroup && unitByGroup[groupId]) || {};
  const variant = (Array.isArray(variation.fields) ? variation.fields : [])
    .map(field => firstText(field && field.value, field && field.keyValue, field && field.name))
    .filter(Boolean).join(', ');
  const warehouses = Array.isArray(variation.warehouses)
    ? variation.warehouses.map(w => firstText(w && w.warehouse_name, w && w.name)).filter(Boolean).join(', ')
    : '';
  const imageUrl = firstText(
    variation.image_url, variation.image, variation.thumbnail_url,
    product.image_url, product.image, product.thumbnail_url,
    Array.isArray(product.images) && product.images[0] && (product.images[0].url || product.images[0].image_url),
    Array.isArray(variation.images) && variation.images[0] && (variation.images[0].url || variation.images[0].image_url)
  );
  const stock = firstNumber(variation.remain_quantity, variation.stock, variation.quantity);
  const sellable = firstNumber(variation.available_quantity, variation.sellable_quantity, variation.available, stock);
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
    attribute: variant,
    label: firstText(product.name, variation.name) + (variant ? ' (' + variant + ')' : ''),
    category: firstText(product.category_name, product.category && product.category.name, variation.category_name),
    warehouse: firstText(variation.warehouse_name, variation.warehouse && variation.warehouse.name, warehouses),
    supplier: firstText(variation.supplier_name, product.supplier_name, variation.supplier && variation.supplier.name),
    unit: firstText(unitInfo.unit, variation.unit_name, variation.unit, product.unit_name, product.unit),
    exchangeValue: firstNumber(unitInfo.exchangeValue) || 1,
    measureGroupId: groupId,
    price: firstNumber(variation.retail_price, variation.price, product.retail_price, product.price) || 0,
    stock,
    remain: stock,
    sellable,
    incoming: firstNumber(variation.incoming_quantity, variation.incoming, variation.on_the_way_quantity),
    weight: firstText(variation.weight, product.weight),
    imageUrl,
    posActive: true,
    posStatus: 'Hoạt động'
  };
  item._n = normPosSearch(item.name + ' ' + item.variant + ' ' + item.category);
  item._codes = [item.sampleCode, item.sku, item.productCode, item.barcode].map(normPosSearch).filter(Boolean);
  return item;
}
function publicPosItem(item) {
  if (!item) return item;
  const { _n, _codes, ...rest } = item;
  return rest;
}
function searchPosCatalog(items, query, limit) {
  const q = normPosSearch(query);
  const max = Math.max(1, Math.min(200, Number(limit) || 20));
  const rows = Array.isArray(items) ? items : [];
  if (!q) return rows.slice(0, max);
  const exact = rows.filter(item => (item._codes || []).includes(q));
  if (exact.length) return exact.slice(0, max);
  const tokens = q.split(' ').filter(Boolean);
  return rows
    .map(item => {
      const hay = item._n || normPosSearch((item.name || '') + ' ' + (item.variant || ''));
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
module.exports = { normPosSearch, posVariationIsActive, mapPosVariation, publicPosItem, searchPosCatalog, slimBytes };
