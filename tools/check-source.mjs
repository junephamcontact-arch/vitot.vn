import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root=process.cwd();
const manifest=JSON.parse(fs.readFileSync(path.join(root,'docs/source-manifest.json'),'utf8'));
const files=['index.html','src/config/app-config.js',...manifest.css.map(x=>x.file),'src/styles/layout/0050-dang-nhap-that-app-that.css','src/styles/layout/0051-trang-thai-trong-chua-ket-noi.css','src/styles/layout/0052-ket-noi-dong-bo-admin.css','src/styles/layout/0053-man-hinh-dang-tai.css','src/styles/layout/0054-lop-du-lieu-trung-tam.css','src/styles/layout/0055-chuan-demo-khong-tran-khong-chu-doc.css',...manifest.js.map(x=>x.file),'src/app/auth/0384-dang-nhap-that-phan-quyen-route.js','src/app/data/0385-trang-thai-trong-chua-ket-noi.js','src/app/data/0386-ket-noi-dong-bo-admin.js','src/app/data/0387-man-hinh-dang-tai-cap-nhat.js','src/app/data/0388-lop-du-lieu-trung-tam.js','src/app/data/0389-chuc-nang-that-lien-bo-phan.js','src/app/data/0390-cai-dat-he-thong-chuan-demo.js','src/app/data/0391-hcns-chuan-demo.js','src/app/data/0392-chong-man-trang.js','src/app/data/0393-chuan-demo-bang-cuon-ngang.js'];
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
for(const needle of ['data-platform','pancake-inbox','google-sheets','google-drive',
  'shopee','Chuỗi kết nối Neon','Link Google Sheets','Link thư mục Google Drive']){
  if(!connJs.includes(needle)){console.error('Form nền tảng riêng thiếu',needle);errors++;}
}
for(const needle of ['discoverNeonTables','discoverSheetTabs','discoverDriveFiles',
  'shopeeShopInfo','testInbox','information_schema.tables','neonInsertRow','neonUpdateRow','neonDeleteRow','unpackTwoFieldSecret']){
  if(!fs.readFileSync(path.join(root,'server.js'),'utf8').includes(needle)){console.error('API nền tảng riêng thiếu',needle);errors++;}
}
// Màn hình đang tải: overlay trong index + lớp điều khiển cập nhật/kết nối lại.
for(const id of ['vtLoad','vtLoadStatus','vtLoadBar','vtLoadFill','vtLoadPct','vtLoadSteps','vtLoadSkip','vtLoadClose']){
  if(!indexHtml.includes(`id="${id}"`)){console.error('index thiếu màn hình đang tải',id);errors++;}
}
const loadJs=fs.readFileSync(path.join(root,'src/app/data/0387-man-hinh-dang-tai-cap-nhat.js'),'utf8');
for(const needle of ['Đang cập nhật ','Đã cập nhật ','Đang kết nối lại','/healthz','vt-update-target','vt-update-restore','snapshotWork','restoreWork']){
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
// Lịch cập nhật Shopee hằng ngày 23:00 Asia/Bangkok, Admin tùy chỉnh.
for(const needle of ['shopeeSchedule','/api/connections/shopee-schedule',
  '/api/connections/shopee-schedule/run-now','Asia/Bangkok',"'23:00'",
  'lastAutoDateKey','shopeeRunPromise','selectedShopeeTargets']){
  if(!serverJs.includes(needle)){console.error('Lịch Shopee server thiếu',needle);errors++;}
}
for(const needle of ['Cập nhật shop hằng ngày','vtShopeeTime','vtShopeeRunNow','Cập nhật ngay']){
  if(!connJs.includes(needle)){console.error('Lịch Shopee giao diện thiếu',needle);errors++;}
}
// Màn trống giữ khung bảng/lịch/biểu đồ + lịch đăng kí trống đầy đủ.
const emptyJs=fs.readFileSync(path.join(root,'src/app/data/0385-trang-thai-trong-chua-ket-noi.js'),'utf8');
for(const needle of ['vt-empty-note','vt-chart-frame','vt-cal-empty','vt-blank-row',
  '"ws-dept":1','vtWsMonth','FRAME_SEL']){
  if(!emptyJs.includes(needle)){console.error('Màn trống giữ khung thiếu',needle);errors++;}
}
const emptyCss=fs.readFileSync(path.join(root,'src/styles/layout/0051-trang-thai-trong-chua-ket-noi.css'),'utf8');
for(const needle of ['vt-empty-note','vt-chart-frame','vt-cal-empty']){
  if(!emptyCss.includes(needle)){console.error('CSS màn trống thiếu',needle);errors++;}
}
// Lớp dữ liệu trung tâm: provider server + ánh xạ màn client.
for(const needle of ['DATA_PROVIDERS','/api/data','pos.today','db.tables','sheets.tabs','total_price']){
  if(!serverJs.includes(needle)){console.error('Lớp dữ liệu server thiếu',needle);errors++;}
}
const dataJs=fs.readFileSync(path.join(root,'src/app/data/0388-lop-du-lieu-trung-tam.js'),'utf8');
for(const needle of ['SCREEN_KEYS','admin:tong-quan','vt-src-bar','fillForm','opsPanelHTML','vitotDataRefresh','vitotLoading.task']){
  if(!dataJs.includes(needle)){console.error('Lớp dữ liệu client thiếu',needle);errors++;}
}
for(const needle of ['PageID|AccessToken','PartnerID|PartnerKey','loadTask','Kết nối thành công','vt-conn-card-compact']){
  if(!connJs.includes(needle)){console.error('Neon/form 2 trường/loading thiếu',needle);errors++;}
}
for(const needle of ['taskShow','task-error','Thử lại']){
  if(!loadJs.includes(needle)){console.error('Loading từng nguồn thiếu',needle);errors++;}
}
// Neon v1.191226.11: tất cả bảng, không tick chọn/chỉ đọc.
for(const needle of ['isNeonConn','allScopes','pg_database','Đã kết nối tất cả']){
  if(!serverJs.includes(needle)&&!connJs.includes(needle)){console.error('Neon tất cả bảng thiếu',needle);errors++;}
}
for(const bad of ['bảng đã tick','tick đúng bảng','Tick bảng rồi thao tác','Chọn bảng kết nối']){
  if(serverJs.includes(bad)||connJs.includes(bad)){console.error('Còn logic/giao diện tick bảng Neon',bad);errors++;}
}
// v1.191226.12: ngoài POS chọn shop, ẩn hết chi tiết + bỏ Log khỏi giao diện.
for(const bad of ['Nhật ký kết nối','Lịch sử cập nhật','Bảng kết nối','Xem dòng',
  'vt-conn-meta','auditHTML','data-db-view','Mục đích</dt>','Địa chỉ API</dt>']){
  if(connJs.includes(bad)){console.error('Còn chi tiết/Log trên màn Kết nối',bad);errors++;}
}
// v1.191226.13: nhân sự/Shopee từ kết nối sẵn có tự đổ màn.
for(const needle of ['neonHrDatasets','hr.people','hr.attendance','pos.shopee','HR_SENSITIVE_COL','430292047']){
  if(!serverJs.includes(needle)){console.error('Dữ liệu sẵn có server thiếu',needle);errors++;}
}
for(const needle of ['hrPeopleHTML','hrAttendanceHTML','pos.shopee','hcns:nhan-su','admin:nhan-su','shopee:tong-quan-shopee']){
  if(!dataJs.includes(needle)){console.error('Dữ liệu sẵn có client thiếu',needle);errors++;}
}
for(const needle of ['openShopCards','vt-open-shop-cards','Mở chọn shop','Đóng chọn shop','Shop đang đồng bộ']){
  if(!connJs.includes(needle)){console.error('Thu gọn chọn shop POS thiếu',needle);errors++;}
}
// v1.191226.14: nút X góc thẻ chờ mọi trạng thái, không kẹt màn chờ.
for(const needle of ['vtLoadClose','dismissOverlay','Bấm X hoặc Esc để đóng','closedUpdateVersion','activeTaskId']){
  if(!loadJs.includes(needle)&&!indexHtml.includes(needle)){console.error('Nút X màn chờ thiếu',needle);errors++;}
}
const loadCss=fs.readFileSync(path.join(root,'src/styles/layout/0053-man-hinh-dang-tai.css'),'utf8');
if(!loadCss.includes('.vt-load-close')){console.error('CSS nút X màn chờ thiếu');errors++;}
// v1.191226.14: nhiều cổng Neon Sale/Kho/Ship/Nhân viên + đo hệ thống.
for(const needle of ['neonDeptOf','neonTableCounts','db.sale','db.kho','db.ship','db.nhanvien','dataMetrics','apiCalls','responseBytes','payloadBytes','collectOneConnection']){
  if(!serverJs.includes(needle)){console.error('Nhiều cổng Neon/đo hệ thống thiếu',needle);errors++;}
}
for(const needle of ['db.sale','db.kho','db.ship','db.nhanvien','lượt gọi','đệm']){
  if(!dataJs.includes(needle)){console.error('Client khóa bộ phận/đo thiếu',needle);errors++;}
}
if(serverJs.includes("Đã có cổng kết nối trùng tên nền tảng này")){console.error('Còn chặn trùng tên nền tảng');errors++;}
// v1.191226.15: 8 màn Cài đặt Admin nối nguồn sẵn có, Tài khoản & tổ chức có nhân sự + tìm/lọc.
for(const needle of ['admin:cai-dat-tai-khoan','admin:cai-dat-phan-quyen','admin:cai-dat-du-lieu','data-hr-q','data-hr-dept-filter','cleanupSettings','fillForm']){
  if(!dataJs.includes(needle)){console.error('Cài đặt dữ liệu thật thiếu',needle);errors++;}
}
// v1.191226.16: chức năng thật liên bộ phận, không nút chết/toast giả.
for(const needle of ['handleWorkflow','handleActions','WF_ORDER_NEXT','order-transition','weigh-done','proposal-decide','attendance']){
  if(!serverJs.includes(needle)){console.error('Workflow server thiếu',needle);errors++;}
}
const wfJs=fs.readFileSync(path.join(root,'src/app/data/0389-chuc-nang-that-lien-bo-phan.js'),'utf8');
for(const needle of ['vt-workflow-panel','/api/workflow','/api/actions','genericForm','exportCSV','data-vt-wf']){
  if(!wfJs.includes(needle)){console.error('Chức năng thật client thiếu',needle);errors++;}
}
// v1.191226.17: bỏ danh sách bảng thô, đổ đúng form mẫu, đo hôm nay.
for(const bad of ['Bảng dữ liệu theo cổng','detail=(v.tables']){
  if(dataJs.includes(bad)){console.error('Còn danh sách bảng thô trên màn',bad);errors++;}
}
for(const needle of ['opsToday','ops.today','fillKpis','fillTables','fillPanelsAndCharts','Hoạt động hệ thống hôm nay']){
  if(!serverJs.includes(needle)&&!dataJs.includes(needle)){console.error('Đo hôm nay/form mẫu thiếu',needle);errors++;}
}

// v1.191226.18: thân màn chi tiết Cài đặt không trống oan (.set-head).
const emptyJs18=fs.readFileSync(path.join(root,'src/app/data/0385-trang-thai-trong-chua-ket-noi.js'),'utf8');
for(const needle of ['set-head','set-panel']){
  if(!emptyJs18.includes(needle)){console.error('Lớp trống chưa nhận panel Cài đặt',needle);errors++;}
}
for(const needle of ['ensureDetailBody','vt-detail-data','.panel-head h3,.set-head h3']){
  if(!dataJs.includes(needle)){console.error('Bảo đảm thân màn chi tiết thiếu',needle);errors++;}
}
// v1.191226.19: 8 màn Cài đặt chuẩn demo, cấu hình lưu server.
const setJs=fs.readFileSync(path.join(root,'src/app/data/0390-cai-dat-he-thong-chuan-demo.js'),'utf8');
for(const needle of ['/api/settings','html01','html02','html03','html05','html06','html07','html08','data-vt-biz-tab','Lưu vận hành']){
  if(!setJs.includes(needle)){console.error('Cài đặt chuẩn demo thiếu',needle);errors++;}
}
for(const needle of ['handleSystemSettings','SYSTEM_SETTINGS_DEFAULTS','/api/settings']){
  if(!serverJs.includes(needle)){console.error('Cài đặt server thiếu',needle);errors++;}
}
if(dataJs.includes('"admin:cai-dat-nghiep-vu":POS')){console.error('Cấu hình nghiệp vụ còn đổ dữ liệu POS/chấm công');errors++;}
// v1.191226.20: HCNS chuẩn demo, dữ liệu thật + form lưu workflow.
const hrJs=fs.readFileSync(path.join(root,'src/app/data/0391-hcns-chuan-demo.js'),'utf8');
for(const needle of ['hr.people','hr.attendance','hr.leave','hr.contracts','hr.payroll','hr.schedule','/api/workflow','staff-upsert','contract-upsert','payroll-upsert','payroll-close','default-mode-set','leave-decide','(13) TỔNG TIỀN','Thêm nhân sự','Chốt lương kỳ','vt-workflow-panel','VITOT_HR_SHAPE']){
  if(!hrJs.includes(needle)){console.error('HCNS chuẩn demo thiếu',needle);errors++;}
}
const hrCss=fs.readFileSync(path.join(root,'src/styles/layout/0054-lop-du-lieu-trung-tam.css'),'utf8');
for(const needle of ['vt-hr-host','vt-hr-empty','vt-hr-form']){
  if(!hrCss.includes(needle)){console.error('CSS HCNS thiếu',needle);errors++;}
}
// v1.191226.21: chống màn trắng toàn hệ thống, không cache độc.
for(const needle of ['vitotApiFetch','vitotWhenAuthed','AbortController']){
  if(!emptyJs.includes(needle)){console.error('Cơ chế fetch/auth chung thiếu',needle);errors++;}
}
for(const needle of ['keysForScreen','vitotScreenKeys','ensureStatusFrame','không đệm kết quả toàn dataset']){
  if(!dataJs.includes(needle)){console.error('Ánh xạ quy tắc/chống trống 0388 thiếu',needle);errors++;}
}
for(const needle of ['admin:nhan-su','giamdoc:nhan-su','addedNodes','KHÔNG đệm lỗi/rỗng']){
  if(!hrJs.includes(needle)){console.error('HCNS chống trắng thiếu',needle);errors++;}
}
const guardJs=fs.readFileSync(path.join(root,'src/app/data/0392-chong-man-trang.js'),'utf8');
for(const needle of ['vt-guard-panel','vitotGuardScreen','Thử lại']){
  if(!guardJs.includes(needle)){console.error('Lớp chống màn trắng thiếu',needle);errors++;}
}
for(const needle of ['HR_COMMON_KEYS','HR_SENSITIVE','missing:true','không đệm kết quả rỗng']){
  if(!serverJs.includes(needle)){console.error('Server ACL/dataset v21 thiếu',needle);errors++;}
}
if(serverJs.includes("if (!hrAllowed) wanted = wanted.filter(k => !k.startsWith('hr.'))")){
  console.error('Server còn cắt mọi hr.* của bộ phận thường');errors++;
}
// v1.191226.22: Production chuẩn demo, không tràn/chữ dọc.
const guardCss22=fs.readFileSync(path.join(root,'src/styles/layout/0055-chuan-demo-khong-tran-khong-chu-doc.css'),'utf8');
for(const needle of ['overflow-x:auto','min-width:72px','overflow-wrap:break-word','minmax(min(180px,100%),1fr)']){
  if(!guardCss22.includes(needle)){console.error('CSS chuẩn demo v22 thiếu',needle);errors++;}
}
const wrapJs22=fs.readFileSync(path.join(root,'src/app/data/0393-chuan-demo-bang-cuon-ngang.js'),'utf8');
for(const needle of ['dt-wrap','VITOT_WRAP_TABLES','table.dt-table']){
  if(!wrapJs22.includes(needle)){console.error('Bọc bảng cuộn ngang v22 thiếu',needle);errors++;}
}
if(errors)process.exit(1);
console.log('Kiểm tra xong:',files.length,'file nguồn, không thiếu, JS đúng cú pháp,',b64Files.length,'ảnh .b64 giải mã được.');
