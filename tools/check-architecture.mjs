#!/usr/bin/env node
// Phase 8 validation: governance metadata only. Does not change runtime/API/database/UI.
import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const deptDir = path.join(root, 'src/departments');
const expected = ['admin','giam-doc','hcns','ke-toan-noi-bo','ke-toan-tong-hop','kho','mkt-ads','quan-tri-toi-uu','sale','ship','shopee','thu-ngan','van-don'];
let fail = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) fail++; };
for (const name of expected) {
  const dir = path.join(deptDir, name);
  ok(fs.existsSync(path.join(dir,'README.md')), `${name}: README.md`);
  ok(fs.existsSync(path.join(dir,'giao-dien')), `${name}: giao-dien/`);
  ok(fs.existsSync(path.join(dir,'chuc-nang')), `${name}: chuc-nang/`);
  let meta = null;
  try { meta = JSON.parse(fs.readFileSync(path.join(dir,'module.json'),'utf8')); } catch {}
  ok(!!meta, `${name}: module.json hợp lệ`);
  const g = meta?.governance || {};
  for (const k of ['phase3ModuleStandard','phase4DatabaseOwnership','phase5ApiCommunication','phase6SecurityScope','phase7ReportingIntegration','phase8Validation','rollback'])
    ok(!!g[k], `${name}: governance.${k}`);
  ok(Array.isArray(meta?.dataKeys) && meta.dataKeys.length > 0, `${name}: dataKeys khai báo chủ dữ liệu`);
}
// Không thư mục 14: đúng 13 thư mục bộ phận frontend, quan-tri-mkt-shopee
// đã dời về đúng chủ Quản trị/MKT/Shopee (24/12/2026).
const deptDirs = fs.readdirSync(deptDir, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name).sort();
ok(JSON.stringify(deptDirs) === JSON.stringify([...expected].sort()), 'frontend đúng 13 thư mục bộ phận, không thư mục 14: ' + deptDirs.join(','));
ok(!fs.existsSync(path.join(deptDir,'quan-tri-mkt-shopee')), 'quan-tri-mkt-shopee: đã xóa, không còn thư mục 14');
// Backend Modular Monolith: đúng 13 module, mỗi module có handlers.js.
const backendIds = ['giamdoc','mkt','shopee','quantri','thungan','ketoan','ketoan-th','vandon','sale','hcns','kho','ship','admin'];
const backendDirs = fs.readdirSync(path.join(root,'backend/modules'), { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name).sort();
ok(JSON.stringify(backendDirs) === JSON.stringify([...backendIds].sort()), 'backend đúng 13 module: ' + backendDirs.join(','));
for (const id of backendIds) {
  ok(fs.existsSync(path.join(root,'backend/modules',id,'handlers.js')), `backend/${id}: handlers.js`);
  ok(fs.existsSync(path.join(root,'backend/modules',id,'domain.js')), `backend/${id}: domain.js`);
  ok(fs.existsSync(path.join(root,'backend/modules',id,'index.js')), `backend/${id}: index.js`);
}
console.log(fail ? `check-architecture: ${fail} FAIL` : 'check-architecture: đạt 13 module Phase 3-8');
process.exit(fail ? 1 : 0);
