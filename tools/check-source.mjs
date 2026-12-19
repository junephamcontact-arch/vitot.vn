import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root=process.cwd();
const manifest=JSON.parse(fs.readFileSync(path.join(root,'docs/source-manifest.json'),'utf8'));
const files=['index.html','src/config/app-config.js',...manifest.css.map(x=>x.file),'src/styles/layout/0050-dang-nhap-that-app-that.css','src/styles/layout/0051-trang-thai-trong-chua-ket-noi.css','src/styles/layout/0052-ket-noi-dong-bo-admin.css','src/styles/layout/0053-man-hinh-dang-tai.css',...manifest.js.map(x=>x.file),'src/app/auth/0384-dang-nhap-that-phan-quyen-route.js','src/app/data/0385-trang-thai-trong-chua-ket-noi.js','src/app/data/0386-ket-noi-dong-bo-admin.js','src/app/data/0387-man-hinh-dang-tai-cap-nhat.js'];
let errors=0;
for(const ref of files){
  const file=path.join(root,ref);
  if(!fs.existsSync(file)){console.error('Thiếu',ref);errors++;continue;}
  if(ref.endsWith('.js')){try{new vm.Script(fs.readFileSync(file,'utf8'),{filename:ref});}catch(e){console.error('Lỗi cú pháp',ref,e.message);errors++;}}
}
// Ảnh source lưu .b64 text; kiểm tra giải mã được và không rỗng.
const b64Files=[];
const walk=(dir)=>{
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const p=path.join(dir,entry.name);
    if(entry.isDirectory())walk(p);
    else if(entry.name.endsWith('.b64'))b64Files.push(p);
  }
};
walk(path.join(root,'assets'));
for(const file of b64Files){
  const buf=Buffer.from(fs.readFileSync(file,'utf8'),'base64');
  if(!buf.length){console.error('Ảnh .b64 rỗng/hỏng',path.relative(root,file));errors++;}
}
// Thanh demo đã bỏ khỏi index: JS còn chạm các id này phải guard null,
// nếu không app sập trắng trước khi vẽ màn đăng nhập (lỗi live 19/12).
const demoBarIds=['tbNote','themeBtn','themeLbl','modePc','modeMobile'];
const indexHtml=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const id of demoBarIds){
  if(indexHtml.includes(`id="${id}"`)){console.error('index còn thanh demo',id);errors++;}
}
for(const ref of files.filter(f=>f.endsWith('.js'))){
  const lines=fs.readFileSync(path.join(root,ref),'utf8').split('\n');
  lines.forEach((line,i)=>{
    for(const id of demoBarIds){
      if(line.includes(`$("${id}").`)&&!line.includes(`if($("${id}"))`)&&!line.includes(`$("${id}")?.`)){
        console.error('Chạm id thanh demo chưa guard null',ref+':'+(i+1),id);errors++;
      }
    }
  });
}
// Version app mới: một nguồn duy nhất, hiện login + sidebar + tài liệu.
// Quy tắc: v<chính>.<DDMMYY>.<1-99>; sau v1.191226.99 là v2.191226.1.
const cfg=fs.readFileSync(path.join(root,'src/config/app-config.js'),'utf8');
const vmMatch=cfg.match(/VITOT_APP_VERSION\s*=\s*"(v\d+\.\d{6}\.(?:[1-9]\d?))"/);
if(!vmMatch){console.error('Thiếu/sai VITOT_APP_VERSION');errors++;}
else{
  const ver=vmMatch[1];
  const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
  if(pkg.version!==ver.slice(1)){console.error('package.json lệch version',pkg.version,ver);errors++;}
  for(const ref of ['index.html','README.md','docs/kiem-tra.md']){
    if(!fs.readFileSync(path.join(root,ref),'utf8').includes(ver)){console.error(ref,'chưa hiện version',ver);errors++;}
  }
  const auth=fs.readFileSync(path.join(root,'src/app/auth/0384-dang-nhap-that-phan-quyen-route.js'),'utf8');
  if(!auth.includes('login-version')||!auth.includes('APP_VER=')){console.error('Login/sidebar chưa nối VITOT_APP_VERSION');errors++;}
}
// Form kết nối rút gọn gửi autoDetect không có type: quét shop không được chặn.
const connJs=fs.readFileSync(path.join(root,'src/app/data/0386-ket-noi-dong-bo-admin.js'),'utf8');
if(!connJs.includes('if(!payload.autoDetect&&!scopeCapableType(payload.type))return;')){
  console.error('Quét shop form rút gọn (autoDetect) đang bị chặn');errors++;
}
// Màn hình đang tải: overlay trong index + lớp điều khiển cập nhật/kết nối lại.
for(const id of ['vtLoad','vtLoadStatus','vtLoadBar','vtLoadFill','vtLoadPct','vtLoadSteps','vtLoadSkip']){
  if(!indexHtml.includes(`id="${id}"`)){console.error('index thiếu màn hình đang tải',id);errors++;}
}
const loadJs=fs.readFileSync(path.join(root,'src/app/data/0387-man-hinh-dang-tai-cap-nhat.js'),'utf8');
for(const needle of ['Đang cập nhật bản mới','Đang kết nối lại','/healthz','vt-update-target']){
  if(!loadJs.includes(needle)){console.error('Lớp loading thiếu',needle);errors++;}
}
const serverJs=fs.readFileSync(path.join(root,'server.js'),'utf8');
if(!serverJs.includes("version: APP_VERSION")){console.error('healthz chưa trả version để nhận bản mới');errors++;}
for(const needle of ['syncPancakeSelectedShops','shop_id: shopId','pos_order','pos_product','autoSyncAttempted']){
  if(!serverJs.includes(needle)){console.error('Đồng bộ shop đã chọn thiếu',needle);errors++;}
}
const connCss=fs.readFileSync(path.join(root,'src/styles/layout/0052-ket-noi-dong-bo-admin.css'),'utf8');
for(const needle of ['vt-conn-body','vt-conn-card-head','vt-conn-scope-foot']){
  if(!connCss.includes(needle)){console.error('Bố cục Kết nối nằm ngang thiếu',needle);errors++;}
}
if(errors)process.exit(1);
console.log('Kiểm tra xong:',files.length,'file nguồn, không thiếu, JS đúng cú pháp,',b64Files.length,'ảnh .b64 giải mã được.');
