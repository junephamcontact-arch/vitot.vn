import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root=process.cwd();
// DEPTS nguyên văn demo nằm trong file dữ liệu chung đã tách từ demo.
const src=fs.readFileSync(path.join(root,'src/app/events/0002-du-lieu-dung-chung.js'),'utf8');
const start=src.indexOf('var DEPTS = {');
const end=src.indexOf('var TITLES');
if(start<0||end<0)throw new Error('Không tìm thấy DEPTS trong source demo đã tách');
const ctx={}; vm.createContext(ctx);
vm.runInContext(src.slice(start,end)+'\n;this.__DEPTS=DEPTS;',ctx);
const DEPTS=ctx.__DEPTS;
ctx.DEPTS=DEPTS; ctx.chung=null;

// Bộ phận khai báo thêm ở lớp sự kiện sau (ketoan/hcns/thungan/quantri/mkt/shopee):
// trích nguyên văn khối DEPTS.<bộ phận>={...}; theo thứ tự manifest, lớp sau thắng.
const manifest=JSON.parse(fs.readFileSync(path.join(root,'docs/source-manifest.json'),'utf8'));
for(const item of manifest.js){
  const text=fs.readFileSync(path.join(root,item.file),'utf8');
  let idx=0;
  while(true){
    const m=/DEPTS(?:\.([a-z][a-z0-9-]*)|\[\"([a-z][a-z0-9-]*)\"\])\s*=\s*\{/.exec(text.slice(idx));
    if(!m)break;
    const start=idx+m.index; let i=text.indexOf('{',start), depth=0, inStr='', esc=false;
    for(;i<text.length;i++){const c=text[i];
      if(inStr){ if(esc)esc=false; else if(c==='\\')esc=true; else if(c===inStr)inStr=''; continue; }
      if(c==='"'||c==="'"||c==='`')inStr=c;
      else if(c==='{')depth++;
      else if(c==='}'){depth--; if(!depth){i++;break;}}
    }
    try{ ctx.chung=((ctx.DEPTS.ketoan||{}).groups||[]).filter(g=>g[0]==='Chung')[0]||null; vm.runInContext(text.slice(start,i)+';',ctx); }catch(e){}
    idx=i;
  }
}

// File màn đầu tiên theo docs/screens.md
const screensMd=fs.readFileSync(path.join(root,'docs/screens.md'),'utf8');
const fileOf={}; let curDept='';
for(const line of screensMd.split('\n')){
  const h=line.match(/^## (\S+) \(/); if(h){curDept=h[1];continue;}
  const m=line.match(/^\| `([^`]+)` \| `([^`]+)` \|/);
  if(m&&curDept)fileOf[curDept+':'+m[1]]=m[2];
}
const DATA_KEYS={
  admin:['pos.today','pos.shopee','db.sale','db.kho','db.ship','db.nhanvien','db.tables','hr.people','hr.attendance','hr.schedule','hr.leave','hr.contracts','hr.payroll','ops.today'],
  giamdoc:['pos.today','pos.shopee','db.sale','db.kho','db.ship','db.nhanvien','db.tables','hr.people','hr.attendance','hr.schedule','hr.leave','hr.contracts','hr.payroll','ops.today'],
  sale:['db.sale','inbox.pages','sheets.tabs','hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors'],
  kho:['db.kho','sheets.tabs','drive.files','hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors'],
  vandon:['pos.today','db.ship','hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors'],
  ship:['db.ship','pos.today','hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors'],
  quantri:['ops.today','pos.today','pos.shopee','db.tables','db.sale','db.kho','db.ship','db.nhanvien','hr.people','hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors','inbox.pages','sheets.tabs','drive.files','shopee.shop'],
  mkt:['inbox.pages','pos.today','sheets.tabs','hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors'],
  shopee:['pos.shopee','pos.today','shopee.shop','sheets.tabs','hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors'],
  ketoan:['pos.today','db.ship','db.kho','db.tables','sheets.tabs','drive.files','hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors'],
  'ketoan-th':['pos.today','pos.shopee','db.ship','db.kho','db.tables','sheets.tabs','drive.files','hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors'],
  hcns:['hr.people','hr.attendance','hr.schedule','hr.leave','hr.contracts','hr.payroll','hr.notifications','hr.reminders','hr.errors','db.nhanvien','sheets.tabs','drive.files'],
  thungan:['pos.today','db.ship','sheets.tabs','hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors']
};
if(DEPTS.ketoan&&!DEPTS['ketoan-th'])DEPTS['ketoan-th']={...DEPTS.ketoan,name:'Kế toán tổng hợp',role:'Kế toán tổng hợp'};
const registry={};
for(const [dept,d] of Object.entries(DEPTS)){
  const seen=new Map();
  const add=(screen,title)=>{ if(screen&&screen!=='FAB'&&!seen.has(screen))seen.set(screen,title||screen); };
  add(d.home,'Trang chủ'); add('chuc-nang','Chức năng'); add('dong-gop-cai-tien','Đóng góp cải tiến');
  if(d.bell)add(d.bell,'Thông báo'); if(d.acct)add(d.acct,'Tài khoản');
  (d.tabs||[]).forEach(t=>add(t[0],t[1]));
  (d.groups||[]).forEach(g=>(g[1]||[]).forEach(it=>add(it[0],it[1])));
  registry[dept]={name:d.name,role:d.role,home:d.home,dataKeys:DATA_KEYS[dept]||[],
    screens:[...seen.entries()].map(([screen,title])=>({
      screen,title,route:'/'+dept+'/'+screen,
      file:fileOf[(dept==='giamdoc'?'admin':dept==='ketoan-th'?'ketoan':dept)+':'+screen]||fileOf[dept+':'+screen]||'(màn sinh lúc chạy từ component demo)'
    }))};
}
const out='\"use strict\";\n/* Danh mục màn độc lập sinh tự động từ DEPTS nguyên văn demo.\n'
 +'   Mỗi màn: route /<bộ-phận>/<màn>, file định nghĩa riêng, quyền = bộ phận đăng nhập.\n'
 +'   Sinh lại: node tools/gen-screen-registry.mjs */\n'
 +'window.VITOT_SCREENS = '+JSON.stringify(registry,null,1)+';\n';
fs.writeFileSync(path.join(root,'src/config/screen-registry.js'),out);
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
let md='# CẤU TRÚC MÀN — ROUTE — QUYỀN (v'+pkg.version+')\n\n'
 +'Demo nguyên văn v24 (SHA-256 `038682b49134c432f30aa2c24eeb77e552262bcc371786e8f0f7f1bce7bad2d7`) '
 +'tách từng màn thành file riêng trong `src/departments/<bộ-phận>/screens/`, '
 +'CSS/JS nạp đúng thứ tự gốc theo `docs/source-manifest.json`. '
 +'Đăng nhập PIN thật qua `/api/auth/*`; bộ phận lấy từ tài khoản, chỉ thấy màn của bộ phận mình; '
 +'không thanh chuyển bộ phận demo; không lớp phủ chèn panel — dữ liệu chỉ điền vào phần tử demo sẵn có.\n\n';
let total=0;
for(const [dept,d] of Object.entries(registry)){
  total+=d.screens.length;
  md+='## '+dept+' — '+d.name+' ('+d.screens.length+' màn, khóa dữ liệu: '+(d.dataKeys.join(', ')||'—')+')\n\n'
    +'| Route | Màn | File định nghĩa |\n|---|---|---|\n';
  for(const s of d.screens)md+='| `'+s.route+'` | '+s.title+' | `'+s.file+'` |\n';
  md+='\n';
}
md+='Tổng: '+Object.keys(registry).length+' bộ phận, '+total+' lượt màn menu.\n';
fs.writeFileSync(path.join(root,'docs/cau-truc-man-route-quyen.md'),md);
console.log('registry:',Object.keys(registry).length,'bộ phận,',total,'lượt màn');
