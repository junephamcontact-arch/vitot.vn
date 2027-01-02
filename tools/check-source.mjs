import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root=process.cwd();
const manifest=JSON.parse(fs.readFileSync(path.join(root,'docs/source-manifest.json'),'utf8'));
const files=['index.html','src/config/app-config.js','src/config/screen-registry.js',...manifest.css.map(x=>x.file),'src/styles/layout/0050-dang-nhap-that-app-that.css','src/styles/layout/0051-trang-thai-trong-chua-ket-noi.css','src/styles/layout/0053-man-hinh-dang-tai.css','src/styles/layout/0054-icon-bieu-do-dong-gop.css','src/styles/layout/0055-phieu-can-thong-bao-sang-chuong-trinh-tab.css','src/styles/layout/0056-drive-anh-app-xem-anh-gon.css',
  'src/styles/layout/0057-dvt-tinh-kho-nhap.css','src/styles/layout/0058-icon-hien-thi-chuan.css','src/styles/layout/0059-thong-bao-goc-phai-duoi-nut-lich-khoa.css','src/styles/layout/0060-phieu-can-ba-tab-loc.css','src/styles/layout/0061-do-truyen-neon-100mb.css','src/styles/layout/0062-phieu-gon-nut-ngan.css','src/styles/layout/0063-lich-su-phieu-loc-thoi-gian.css','src/styles/layout/0064-bo-chu-phu-thua.css','src/styles/layout/0065-dang-nhap-cua-tom-to-noi-bat.css','src/styles/layout/0066-nut-thao-tac-khong-bi-anh-nen-che.css','src/styles/layout/0067-vuot-xuong-lam-moi-mobile.css','src/styles/layout/0068-huy-giu-chi-icon-x.css','src/styles/layout/0069-the-nhan-vien-online-ba-cot.css','src/styles/layout/0070-thong-bao-nhan-song-song-bo-chu-phu.css','src/styles/layout/0071-bo-thanh-cuon-hien-thi.css','src/styles/layout/0072-hop-hoi-bat-thong-bao-gon.css','src/styles/layout/0073-lich-mobile-goi-y-san-pham.css','src/styles/layout/0074-bang-cham-cong-gon.css','src/departments/ship/giao-dien/0075-ship-chua-key-chi-xem.css','src/styles/layout/0076-khoa-zoom-mobile.css','src/styles/layout/0077-goi-y-san-pham-thanh-keo.css','src/styles/layout/0078-bo-cuc-kho-prototype.css','src/styles/layout/0079-sidebar-cha-con.css','src/styles/layout/0080-icon-giua-container.css','src/styles/layout/0081-mobile-kho-le-thoang-khoa-zoom.css','src/styles/layout/0082-hrm-dot-1.css','src/styles/layout/0083-hrm-dot-2.css','src/styles/layout/0084-hrm-dot-3.css','src/styles/layout/0085-hrm-dot-4.css','src/styles/layout/0086-modal-thong-bao-chuan.css','src/styles/layout/0087-dang-nhap-chuan-vitot.css','src/styles/layout/0088-lich-tuan-tooltip-gio-lam.css','src/styles/layout/0089-nhan-su-modal-chi-tiet.css','src/styles/layout/0090-chuan-khong-cuon-dot-1.css','src/styles/layout/0091-chan-nhay-toan-app.css','src/styles/layout/0092-the-san-pham-chup-anh.css','src/styles/layout/0093-ke-toan-kiem-soat-kho-loc.css','src/styles/layout/0094-responsive-admin.css','src/styles/layout/0095-le-pc-sat-chuan-pos.css','src/styles/layout/0096-tieu-de-man-tren-topbar-pc.css','src/styles/layout/0097-topbar-co-dinh-kich-thuoc.css','src/styles/layout/0098-chuan-nut-toast-toan-app.css','src/styles/layout/0099-marketing-ads-bao-cao.css','src/styles/layout/0100-chuan-loc-lich-toan-app.css','src/styles/layout/0101-vai-tro-phan-quyen-02.css','src/styles/layout/0102-nhat-ky-thao-tac-gon.css','src/styles/layout/0103-ket-noi-dong-bo-5-nhom.css','src/styles/layout/0104-chuan-tab-chinh-tim-kiem-bang-nut.css','src/styles/layout/0105-tab-chinh-co-dinh-ngay-phai.css','src/styles/layout/0107-chuan-o-nut-tab-30px-bo-5px.css','src/styles/layout/0108-kho-responsive-pc-mobile.css','src/styles/layout/0109-mobile-tim-kiem-icon-gon.css','src/styles/layout/0110-hien-ngay-skeleton.css','src/styles/layout/0111-shape-bang-pc-mobile-toast-modal.css',...manifest.js.map(x=>x.file),'src/app/auth/0384-dang-nhap-that-phan-quyen-route.js','src/app/data/0385-trang-thai-trong-chua-ket-noi.js','src/app/data/0387-man-hinh-dang-tai-cap-nhat.js','src/app/data/0394-dien-du-lieu-dung-o-demo.js','src/app/data/0395-ket-noi-nen-tang-that.js','src/app/data/0396-dong-gop-cai-tien-icon-bieu-do.js','src/app/data/0397-dang-ki-lich-admin-bat-tat.js','src/app/data/0398-chuong-trinh-sale-tao-that.js','src/app/data/0399-phieu-can-thong-bao-chuong-trinh-tab.js','src/app/data/0400-drive-anh-app-xem-anh-gon.js','src/app/data/0401-dvt-tinh-kho-nhap-bo-ton-toi-thieu.js','src/app/data/0402-icon-du-phong-khong-o-trong.js','src/app/data/0403-chuong-trinh-sale-o-nguyen-admin.js','src/app/data/0404-phieu-can-neon-thong-bao-doc-ben.js','src/app/data/0405-phieu-can-ba-tab-loc-thoi-gian.js','src/app/data/0406-admin-o-nguyen-giao-dien-admin.js','src/app/data/0407-do-truyen-neon-100mb.js','src/app/data/0408-phieu-gon-loa-tu-mo-nut-ngan.js','src/app/data/0409-lich-su-phieu-loc-thoi-gian-bo-chua-co-muc.js','src/app/data/0410-phieu-can-dat-huy-khong-nut-form-trong.js','src/app/data/0411-bo-chu-phu-thua.js','src/departments/ship/chuc-nang/0412-key-pos-ship-luu-ben.js','src/app/data/0413-bo-can-chu-y-khoi-phuc-nut.js','src/app/data/0414-vuot-xuong-lam-moi-mobile.js','src/departments/ship/chuc-nang/0415-ho-ship-pos-8-9.js','src/app/data/0416-luu-cai-dat-ben.js','src/app/data/0417-dang-ki-lich-off-nghi-phep-sang-chieu.js','src/app/data/0418-nhan-vien-online-cham-cong.js','src/app/data/0419-admin-bam-o-sua-lich.js','src/app/data/0420-the-nhan-vien-online-ba-cot.js','src/app/data/0421-menu-active-mot-muc-lich-hien-ngay.js','src/app/data/0422-ca-lam-viec-tu-dien-gio.js','src/app/data/0423-giam-sat-ship-hom-nay.js','src/app/data/0424-lich-nhan-vien-luu-ben.js','src/app/data/0425-cham-cong-dang-lam-admin-sua-xoa.js','src/app/data/0426-noi-neon-drive-that-sale-kho-ship.js','src/app/data/0427-dong-bo-chuan-sale-kho-ship.js','src/app/data/0428-tim-san-pham-can-neon.js','src/app/data/0429-admin-bo-cham-cong-ca-nhan.js','src/app/data/0430-hinh-thuc-mac-dinh-moi-bo-phan.js','src/app/data/0431-dong-bo-ho-so-ca-nhan-neon.js','src/app/data/0432-hinh-thuc-ca-chung-cong-ty.js','src/app/data/0433-cai-dat-thi-hanh-that.js','src/app/data/0434-thong-bao-gon-bo-chu-phu.js','src/app/data/0435-realtime-delta-tuc-thi.js','src/app/data/0436-xac-nhan-loat-da-gui-hang-thong-bao-day.js','src/app/data/0437-giu-man-cu-den-khi-du-lieu-moi-san-sang.js','src/app/data/0438-duyet-nghi-cap-nhat-ngay-ben.js','src/app/data/0439-bao-cao-sale-dien-duoc.js','src/app/data/0440-chan-nhay-lam-moi.js','src/app/data/0441-cham-cong-tuc-thi-hang-cho-ben.js','src/app/data/0442-toast-sau-api-noi-hcns.js','src/app/data/0443-lich-mobile-goi-y-san-pham.js','src/departments/ship/chuc-nang/0444-camera-quet-don-that.js','src/departments/ship/chuc-nang/0445-ship-chi-pos2-mo-ket-qua.js','src/departments/ship/chuc-nang/0446-ship-chua-key-chi-xem.js','src/app/data/0447-khoa-zoom-mobile.js','src/app/data/0448-quet-so-can-opencv-gemini.js','src/app/data/0449-kho-goi-y-keo-xoa-phieu-ly-do.js','src/app/data/0450-phong-kho-dac-ta-221226.js','src/app/data/0451-phong-kho-can-ton-lich-su.js','src/app/data/0452-bo-cuc-kho-prototype.js','src/app/data/0453-sidebar-cha-con.js','src/app/data/0454-mot-nguon-so-kho.js','src/app/data/0455-v46-thiet-bi-sidebar-breadcrumb.js','src/app/data/0456-hrm-dot-1.js','src/app/data/0457-hrm-dot-2.js','src/app/data/0458-hrm-dot-3.js','src/app/data/0459-hrm-dot-4.js','src/app/data/0460-tien-ich-ca-nhan-hcns-quan-li.js','src/app/data/0461-anh-du-phong-phieu-can.js','src/app/data/0462-tong-quan-sale-admin.js','src/app/data/0463-sidebar-hcns-admin.js','src/app/data/0464-kho-tao-don-can.js','src/app/data/0465-modal-thong-bao-chuan.js','src/app/data/0466-lich-tuan-tooltip-gio-lam.js','src/app/data/0467-nhan-su-modal-chi-tiet.js','src/app/data/0468-chuan-khong-cuon-dot-1.js','src/app/data/0469-trang-chu-doc-lap-phe-duyet-hcns.js','src/app/data/0470-danh-sach-bi-phat.js','src/app/data/0471-don-tu-nam-loai.js','src/app/data/0472-chan-nhay-toan-app.js','src/app/data/0473-hub-tab-ngang-dong-bo.js','src/app/data/0474-kho-tao-don-doc-lap-duoi-trang-chu.js','src/app/data/0475-pilot-pos-tester-kho.js','src/app/data/0476-form-khong-tu-dong-khi-bam-ngoai.js','src/app/data/0477-chi-tiet-phieu-kho-centered-modal.js','src/app/data/0478-chi-so-che-bien-trang-chu-kho.js','src/app/data/0479-ke-toan-kiem-soat-kho-that.js','src/app/data/0480-phi-ship-nha-ke-toan-that.js','src/app/data/0481-stt-bang-danh-sach.js','src/app/data/0482-tieu-de-man-tren-topbar-pc.js','src/app/data/0483-marketing-ads-bao-cao-hang-ngay.js','src/app/data/0484-chuan-loc-lich-toan-app.js','src/app/data/0485-bo-cay-van-hanh-nhan-vien.js','src/app/data/0486-cong-goi-server-thong-nhat.js','src/app/data/0487-vai-tro-phan-quyen-02.js','src/app/data/0488-nhat-ky-thao-tac-loc-that.js','src/app/data/0489-ket-noi-dong-bo-5-nhom.js','src/app/data/0490-bo-thanh-tab-thua-chuan-tab-chinh.js','src/app/data/0491-bo-bao-cao-sale-admin-tab-chinh-co-dinh.js','src/app/data/0492-mobile-tim-kiem-icon-gon.js','src/app/data/0493-hien-ngay-cache-skeleton.js','src/app/data/0494-giao-dien-shape-bang-mobile-chi-tiet.js','src/app/data/0495-app-shell-registry-kho-sale.js','src/app/data/0496-app-shell-registry-dot-2.js','src/app/data/0497-sale-thanh-co-dinh-sidebar-gon.js'];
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
walk(path.join(root,'assets'));walk(path.join(root,'src/assets'));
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
const vmMatch=cfg.match(/VITOT_APP_VERSION\s*=\s*"(v\d+\.\d{6}\.(?:[1-9]\d*))"/);
if(!vmMatch){console.error('Thiếu/sai VITOT_APP_VERSION');errors++;}
else{
  const ver=vmMatch[1];
  const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
  if(pkg.version!==ver.slice(1)){console.error('package.json lệch version',pkg.version,ver);errors++;}
  for(const ref of ['index.html','README.md','docs/cau-truc-man-route-quyen.md']){
    if(!fs.readFileSync(path.join(root,ref),'utf8').includes(ver)){console.error(ref,'chưa hiện version',ver);errors++;}
  }
  const auth=fs.readFileSync(path.join(root,'src/app/auth/0384-dang-nhap-that-phan-quyen-route.js'),'utf8');
  if(!auth.includes('APP_VER=')){console.error('Login/sidebar chưa nối VITOT_APP_VERSION');errors++;}
}
for(const needle of ['discoverNeonTables','discoverSheetTabs','discoverDriveFiles',
  'shopeeShopInfo','testInbox','information_schema.tables','neonInsertRow','neonUpdateRow','neonDeleteRow','unpackTwoFieldSecret']){
  if(!fs.readFileSync(path.join(root,'server.js'),'utf8').includes(needle)){console.error('API nền tảng riêng thiếu',needle);errors++;}
}
// Màn hình đang tải: overlay trong index + lớp điều khiển cập nhật/kết nối lại.
for(const id of ['vtLoad','vtLoadTitle','vtLoadStatus','vtLoadBar','vtLoadFill','vtLoadPct','vtLoadRing','vtLoadCount','vtLoadSkip','vtLoadClose']){
  if(!indexHtml.includes(`id="${id}"`)){console.error('index thiếu màn hình đang tải',id);errors++;}
}
const loadJs=fs.readFileSync(path.join(root,'src/app/data/0387-man-hinh-dang-tai-cap-nhat.js'),'utf8');
for(const needle of ['cập nhật im lặng tuyệt','/api/version','vt-pending-update','prefetchAssets','activatePending','busyReason','vt-update-target','vt-update-restore','snapshotWork','restoreWork']){
  if(!loadJs.includes(needle)){console.error('Lớp loading thiếu',needle);errors++;}
}
for(const banned of ['show("update"','Đang cập nhật ','Đã cập nhật "+snap']){
  if(loadJs.includes(banned)){console.error('Lớp cập nhật còn UI chắn màn',banned);errors++;}
}
const serverJs=fs.readFileSync(path.join(root,'server.js'),'utf8')
  + ['admin','quantri','hcns','shopee'].map(m=>fs.readFileSync(path.join(root,'backend/modules',m,'handlers.js'),'utf8')).join('\n'); /* handler root đã chuyển vào module 24/12/2026 */
if(!serverJs.includes("version: APP_VERSION")){console.error('healthz chưa trả version để nhận bản mới');errors++;}
for(const needle of ['syncPancakeSelectedShops','shop_id: shopId','pos_order','pos_product','autoSyncAttempted']){
  if(!serverJs.includes(needle)){console.error('Đồng bộ shop đã chọn thiếu',needle);errors++;}
}
// Lịch cập nhật Shopee hằng ngày 23:00 Asia/Bangkok, Admin tùy chỉnh.
for(const needle of ['shopeeSchedule','/api/connections/shopee-schedule',
  '/api/connections/shopee-schedule/run-now','Asia/Bangkok',"'23:00'",
  'lastAutoDateKey','shopeeRunPromise','selectedShopeeTargets']){
  if(!serverJs.includes(needle)){console.error('Lịch Shopee server thiếu',needle);errors++;}
}
// Màn trống giữ khung bảng/lịch/biểu đồ + lịch đăng kí trống đầy đủ.
const emptyJs=fs.readFileSync(path.join(root,'src/app/data/0385-trang-thai-trong-chua-ket-noi.js'),'utf8');
for(const needle of ['blankStateOnce','vitotApiFetch','vitotWhenAuthed',
  'SALE9.length=0','Chưa kết nối dữ liệu']){
  if(!emptyJs.includes(needle)){console.error('Lớp nền demo v26 thiếu',needle);errors++;}
}
for(const bad of ['sanitizeRoot','origHandleAct','origOpenModal','UI_ACTS']){
  if(emptyJs.includes(bad)){console.error('Lớp nền demo còn chặn chức năng:',bad);errors++;}
}
const emptyCss=fs.readFileSync(path.join(root,'src/styles/layout/0051-trang-thai-trong-chua-ket-noi.css'),'utf8');
for(const needle of ['vt-empty-note','vt-chart-frame','vt-cal-empty']){
  if(!emptyCss.includes(needle)){console.error('CSS màn trống thiếu',needle);errors++;}
}
// Lớp dữ liệu trung tâm: provider server + ánh xạ màn client.
for(const needle of ['DATA_PROVIDERS','/api/data','pos.today','db.tables','sheets.tabs','total_price']){
  if(!serverJs.includes(needle)){console.error('Lớp dữ liệu server thiếu',needle);errors++;}
}
// v25: không lớp phủ chèn panel; thanh chuyển demo không còn trong index;
// registry đủ 13 bộ phận; binder không chèn phần tử mới.
const binder=fs.readFileSync(path.join(root,'src/app/data/0394-dien-du-lieu-dung-o-demo.js'),'utf8');
for(const bad of ['insertAdjacentHTML','appendChild','createElement','innerHTML']){
  if(binder.includes(bad)){console.error('Binder chèn phần tử mới:',bad);errors++;}
}
for(const needle of ['applyPeople','applyWorkflow','applyFinance','record-upsert','shared-state','SHARED_KEYS','syncWorkflow','DEPT_HOME','enhanceTables','initPagedLists']){
  if(!binder.includes(needle)){console.error('Binder v26 thiếu',needle);errors++;}
}
for(const needle of ['record-upsert','shared-state','privateState','order-assign','weigh-create','deptKeyOf']){
  if(!serverJs.includes(needle)){console.error('Server v27 thiếu',needle);errors++;}
}
if(indexHtml.includes('id="deptSeg"')){console.error('index còn thanh chuyển bộ phận demo');errors++;}
const registry=fs.readFileSync(path.join(root,'src/config/screen-registry.js'),'utf8');
if(!registry.includes('tong-quan-tong-hop')){console.error('Registry thiếu home Kế toán tổng hợp');errors++;}
for(const dept of ['admin','giamdoc','sale','kho','vandon','ship','thungan','ketoan','ketoan-th','hcns','quantri','mkt','shopee']){
  if(!registry.includes('"'+dept+'"')){console.error('Registry thiếu bộ phận',dept);errors++;}
}
for(const gone of ['0386-ket-noi','0388-lop-du-lieu','0389-chuc-nang','0390-cai-dat','0391-hcns','0392-chong','0393-chuan']){
  if(fs.existsSync(path.join(root,'src/app/data',gone+'.js'))){console.error('Còn lớp phủ cũ',gone);errors++;}
}
const connJs=fs.readFileSync(path.join(root,'src/app/data/0395-ket-noi-nen-tang-that.js'),'utf8');
for(const needle of ['Thêm kết nối','Quét shop','tick đúng shop','không tick chọn bảng','/api/connections/scan-draft','/scopes','conn-toggle','conn-delete','15*60*1000']){
  if(!connJs.includes(needle)){console.error('Màn kết nối v28 thiếu',needle);errors++;}
}
for(const ref of ['src/app/events/0140-su-kien.js','src/app/events/0224-su-kien.js']){
  const ev=fs.readFileSync(path.join(root,ref),'utf8');
  if(ev.includes('function refreshSetDirty(el){\n  refreshSetDirty(el);')){
    console.error('refreshSetDirty đệ quy',ref);errors++;
  }
}
// v38: backend nội bộ PHẢI có trong repo/deploy; thiếu file này thì
// legacyReady=false và PIN thật không đăng nhập được dù env đủ.
for(const ref of ['backend/app-cu/server.js','backend/app-cu/package.json']){
  const f=path.join(root,ref);
  if(!fs.existsSync(f)||fs.statSync(f).size<100){console.error('Thiếu backend nội bộ trong repo',ref);errors++;}
}
for(const needle of ['BACKEND_FILE_MISSING','legacyEnvPresence','legacyError']){
  if(!serverJs.includes(needle)){console.error('Chẩn đoán backend v38 thiếu',needle);errors++;}
}
// v29: không nút nổi Bật thông báo; vào app chưa bật hỏi gọn
// Bật/Để sau, đã bật đăng ký lặng, lỗi hiện rõ trong hộp.
const pushJs=fs.readFileSync(path.join(root,'src/app/data/0436-xac-nhan-loat-da-gui-hang-thong-bao-day.js'),'utf8');
for(const needle of ['vtPushPrompt','Bật thông báo?','Để sau','pushWasLater','Notification.permission==="granted"','Chưa bật được thông báo','vt-push-error']){
  if(!pushJs.includes(needle)){console.error('Hộp hỏi thông báo v29 thiếu',needle);errors++;}
}
for(const bad of ['b.textContent="Bật thông báo khi thoát app"','position:fixed;right:12px;bottom:76px','showPushButton']){
  if(pushJs.includes(bad)){console.error('Còn nút nổi Bật thông báo v29:',bad);errors++;}
}
const pushCss=fs.readFileSync(path.join(root,'src/styles/layout/0072-hop-hoi-bat-thong-bao-gon.css'),'utf8');
for(const needle of ['.vt-push-prompt','.vt-push-modal','.vt-push-error','.vt-push-foot .btn']){
  if(!pushCss.includes(needle)){console.error('CSS hộp hỏi thông báo v29 thiếu',needle);errors++;}
}
// v6.010127.50: bỏ Báo cáo Sale khỏi Admin/Giám đốc; thanh tab
// chính cố định, ngày/lọc lịch cạnh phải (June 01/01/2027).
const tab491=fs.readFileSync(path.join(root,'src/app/data/0491-bo-bao-cao-sale-admin-tab-chinh-co-dinh.js'),'utf8');
for(const needle of ['bao-cao-sale','tong-quan-sale','vt-fixed-tabbar','vt-fixed-tabbar-slot','mountBar','vt-tabbar-right','mkt483-bar','vt-df-wrap','moveHeadActions','headActions','vt-action-tabbar','.filter-row']){
  if(!tab491.includes(needle)){console.error('Lớp 0491 thiếu',needle);errors++;}
}
const tabCss=fs.readFileSync(path.join(root,'src/styles/layout/0105-tab-chinh-co-dinh-ngay-phai.css'),'utf8');
for(const needle of ['.vt-fixed-tabbar-slot','position:sticky','top:0','.vt-fixed-tabbar','.vt-tabbar-right','margin-left:auto','order:99']){
  if(!tabCss.includes(needle)){console.error('CSS tab cố định thiếu',needle);errors++;}
}
const df484=fs.readFileSync(path.join(root,'src/app/data/0484-chuan-loc-lich-toan-app.js'),'utf8');
for(const needle of ['mkt483Date','mkt483WeekDate','type:"single"','vt-df-attr','vt-tabbar-right']){
  if(!df484.includes(needle)){console.error('Lịch chuẩn 0484 thiếu',needle);errors++;}
}
// v6.010127.52: ô nhập/chọn/tìm kiếm/nút/tab đồng bộ 30px
// bo 5px toàn app (June 18:15 01/01/2027, thay 20px v51),
// chữ căn giữa dọc, nhãn/hàng lọc thẳng hàng, thanh tab Done
// giữ nguyên slot cố định/cao 42px không nhảy.
const btn107=fs.readFileSync(path.join(root,'src/styles/layout/0107-chuan-o-nut-tab-30px-bo-5px.css'),'utf8');
for(const needle of ['--vt-ctl-h:30px','--vt-btn-h:30px','--vt-chip-h:30px','--vt-search-h:30px','--input-h:30px','--vt-btn-radius:5px','height:30px!important','border-radius:5px!important','font-size:13px!important','.vt-fixed-tab','min-height:42px!important','padding:6px 10px!important','.vt479-filters label','top:-5px;bottom:-5px','vt-tabbar-action','flex-wrap:nowrap!important']){
  if(!btn107.includes(needle)){console.error('CSS ô/nút/tab 30px thiếu',needle);errors++;}
}
for(const bad of ['--vt-btn-h:20px','--vt-chip-h:20px','--vt-search-h:20px','--vt-btn-h:36px','--vt-btn-h:40px','--vt-chip-h:32px','--vt-chip-h:36px','--vt-btn-radius:10px','height:20px!important']){
  if(btn107.includes(bad)){console.error('CSS ô/nút/tab còn chuẩn cũ:',bad);errors++;}
}
// v6.010127.54: thanh tab y hệt mẫu KPI — một hàng ngang,
// tab trái, tìm kiếm/nút/lịch phải; chống tab căn giữa/xếp dọc
// (.vt-weigh-filter column cũ) ở Tra cứu tồn/Phiếu cân/Kiểm kho.
for(const needle of ['flex-direction:row!important','justify-content:flex-start!important','.vt-weigh-tools','.vt-weigh-search','width:260px!important','.list-search','width:280px!important']){
  if(!btn107.includes(needle)){console.error('CSS thanh tab mẫu KPI thiếu',needle);errors++;}
}
for(const needle of ['vt-weigh-tools','topSearch','list-search']){
  if(!tab491.includes(needle)){console.error('Lớp 0491 mẫu KPI thiếu',needle);errors++;}
}
// v6.010127.55: chống trùng ô tìm kiếm phiếu — 0408 kiểm cả
// slot cố định ngoài #content, 0491 thay ô cũ không cộng dồn.
const slip408=fs.readFileSync(path.join(root,'src/app/data/0408-phieu-gon-loa-tu-mo-nut-ngan.js'),'utf8');
if(!slip408.includes('.vt-fixed-tabbar-slot [data-vt-slip-search]')){
  console.error('Lớp 0408 thiếu kiểm slot chống trùng ô tìm');errors++;
}
for(const needle of ['function mountSearch','mountSearch(mounted,topSearch(content))','mountSearch(bars[0],straySearch)']){
  if(!tab491.includes(needle)){console.error('Lớp 0491 chống trùng ô tìm thiếu',needle);errors++;}
}
// v6.010127.56: Kho PC/Mobile responsive; Mobile Nhập hàng
// nút Tạo phiếu nhập đủ chữ, tìm kiếm cùng hàng không cắt/tràn.
const kho108=fs.readFileSync(path.join(root,'src/styles/layout/0108-kho-responsive-pc-mobile.css'),'utf8');
for(const needle of ['.vt-fixed-tabs:empty','width:max-content!important','overflow:visible!important','flex:1 1 96px!important','min-width:84px!important','#shell[data-view-dept="kho"] .vt451-cards','grid-template-columns:minmax(0,1fr)!important','.weigh-tline-acts','calc(100vw - 24px)']){
  if(!kho108.includes(needle)){console.error('CSS Kho responsive thiếu',needle);errors++;}
}
for(const bad of ['max-width:68%!important','overflow-x:auto!important;scrollbar-width:none!important;\n}\n:is(#content,.vt-fixed-tabbar-slot) .vt-fixed-tabbar .vt-tabbar-action']){
  if(kho108.includes(bad)){console.error('CSS Kho responsive còn cụm phải bị cắt:',bad);errors++;}
}
// v6.010127.57: Mobile tìm kiếm chỉ icon 30x30, bấm mở ô gọn;
// PC giữ ô tìm kiếm. Chống tái phát ô dài cắt tab Mobile.
const msearch492=fs.readFileSync(path.join(root,'src/app/data/0492-mobile-tim-kiem-icon-gon.js'),'utf8');
for(const needle of ['vt-msearch-btn','vt-msearch-open','max-width:767px','Escape','pointerdown']){
  if(!msearch492.includes(needle)){console.error('Lớp 0492 icon tìm Mobile thiếu',needle);errors++;}
}
const msearch109=fs.readFileSync(path.join(root,'src/styles/layout/0109-mobile-tim-kiem-icon-gon.css'),'utf8');
for(const needle of ['@media(max-width:767px)','.vt-msearch{','width:30px!important','.vt-msearch.vt-msearch-open','position:absolute!important;inset:6px!important','.vt-msearch-close']){
  if(!msearch109.includes(needle)){console.error('CSS icon tìm Mobile thiếu',needle);errors++;}
}
// v6.010127.58: hiện nút/dữ liệu ngay, bỏ chờ xếp chồng.
const instant493=fs.readFileSync(path.join(root,'src/app/data/0493-hien-ngay-cache-skeleton.js'),'utf8');
for(const needle of ['vt-skeleton493','vitot:data-loading','vitot:data-ready']){
  if(!instant493.includes(needle)){console.error('Lớp 0493 skeleton thiếu',needle);errors++;}
}
const boot387=fs.readFileSync(path.join(root,'src/app/data/0387-man-hinh-dang-tai-cap-nhat.js'),'utf8');
if(!boot387.includes('content.children.length')||boot387.includes('later(function(){finish("Đã sẵn sàng");},reduced?100:300)')){
  console.error('Boot còn chờ dữ liệu/chờ nhân tạo trước khi hiện nút');errors++;
}
const data394=fs.readFileSync(path.join(root,'src/app/data/0394-dien-du-lieu-dung-o-demo.js'),'utf8');
if(!data394.includes('renderTimer72=requestAnimationFrame')){console.error('Dữ liệu về chưa vẽ khung hình kế tiếp');errors++;}
// v6.010127.59: shape/bảng PC đầy đủ, Mobile cột quan trọng
// + center modal chi tiết, toast không đè thao tác.
const shape494=fs.readFileSync(path.join(root,'src/app/data/0494-giao-dien-shape-bang-mobile-chi-tiet.js'),'utf8');
for(const needle of ['vt494-table','vt494-secondary','vt494-detail-btn','vt494-center-modal','trimToasts','LOCKED={ship:1,vandon:1,thungan:1}']){
  if(!shape494.includes(needle)){console.error('Lớp 0494 shape/bảng thiếu',needle);errors++;}
}
const shape111=fs.readFileSync(path.join(root,'src/styles/layout/0111-shape-bang-pc-mobile-toast-modal.css'),'utf8');
for(const needle of ['.vt494-shape','.vt494-table-wrap','body.vt494-on .scrim.on','align-items:center!important','pointer-events:none!important','top:calc(106px','body.vt-has-fixed-tabbar .vt-skel493-bar']){
  if(!shape111.includes(needle)){console.error('CSS 0111 shape/bảng/toast thiếu',needle);errors++;}
}
// v6.010127.67 Đợt 3: bỏ registry DOM/preMount trùng App Shell
// 0495/0496; 0491 chỉ nhận thanh thật vào slot + chống trùng.
for(const bad of ['barRegistry','preMountBar(','rememberBar','forgetBar']){
  if(tab491.includes(bad)){console.error('Lớp 0491 còn cơ chế cũ Đợt 3',bad);errors++;}
}
for(const needle of ['LATE_SEL','n.matches(LATE_SEL)','slot.dataset.vtTabKey===key']){
  if(!tab491.includes(needle)){console.error('Lớp 0491 Đợt 3 thiếu',needle);errors++;}
}
const shell495=fs.readFileSync(path.join(root,'src/app/data/0495-app-shell-registry-kho-sale.js'),'utf8');
for(const needle of ['__vtAppShellRegistry','kho:nhap-hang','sale:chuong-trinh-sale','mountShell','LOCKED={ship:1,vandon:1,thungan:1}']){
  if(!shell495.includes(needle)){console.error('Lớp 0495 App Shell thiếu',needle);errors++;}
}
const shell496=fs.readFileSync(path.join(root,'src/app/data/0496-app-shell-registry-dot-2.js'),'utf8');
for(const needle of ['__vtAppShellRegistry496Count','admin','giamdoc','hcns','ketoan-th','mkt','shopee','quantri','cai-dat-ket-noi','bar:null','LOCKED={ship:1,vandon:1,thungan:1}','headActs']){
  if(!shell496.includes(needle)){console.error('Lớp 0496 App Shell Đợt 2 thiếu',needle);errors++;}
}
if(!fs.readFileSync(path.join(root,'index.html'),'utf8').includes('id="vtAppShellBar"')){console.error('index thiếu slot App Shell');errors++;}
// v6.010127.63: 9 mục June duyệt 20:58 01/01/2027.
const sale497=fs.readFileSync(path.join(root,'src/app/data/0497-sale-thanh-co-dinh-sidebar-gon.js'),'utf8');
for(const needle of ['tong-quan-sale','ke-hoach-kpi','chuong-trinh-sale','danh-gia','Marketing','Shopee','kpi-period-bar','promo-tab-list','vt-shell-date','LOCKED={ship:1,vandon:1,thungan:1}']){
  if(!sale497.includes(needle)){console.error('Lớp 0497 Sale thanh gọn thiếu',needle);errors++;}
}
const gap112=fs.readFileSync(path.join(root,'src/styles/layout/0112-khoang-cach-8-10-sale-thanh-gon.css'),'utf8');
for(const needle of ['padding:8px 16px 0!important','padding-top:8px!important','margin-bottom:10px!important','margin-bottom:8px!important','order:99!important','vt-kpi-period-bar497']){
  if(!gap112.includes(needle)){console.error('CSS 0112 khoảng cách thiếu',needle);errors++;}
}
if(shell496.includes('"ke-hoach-kpi","danh-gia"')){console.error('Còn lịch giả Kế hoạch/Đánh giá');errors++;}
// v6.010127.64: chống nhân bản cụm chức năng ô phải + gap/margin không cộng chồng.
if(!tab491.includes('dedupeRightCluster')){console.error('Thiếu chống trùng cụm chức năng ô phải');errors++;}
if(!sale497.includes('if(x!==periodBar)x.remove()')){console.error('Thiếu gỡ cụm kỳ cũ Kế hoạch KPI');errors++;}
for(const needle of ['gap:10px!important','gap:8px!important','.screen>.panel']){
  if(!gap112.includes(needle)){console.error('CSS 0112 nhịp khối thiếu',needle);errors++;}
}
// v6.010127.65: bỏ panel Chức năng Sale cuối Tổng quan Sale (đã có thanh cố định 4 tab).
const saleOverview462=fs.readFileSync(path.join(root,'src/app/data/0462-tong-quan-sale-admin.js'),'utf8');
if(saleOverview462.includes('Chức năng Sale')){console.error('Còn panel Chức năng Sale cuối Tổng quan Sale');errors++;}
// v6.010127.66: June chốt dựng 21:16 01/01/2027 — 7 mục
// Kho khối trắng/số một nguồn, lịch Sale sát phải, Chấm công STT 44px.
const ks498=fs.readFileSync(path.join(root,'src/app/data/0498-kho-sale-lich-cham-cong-chuan.js'),'utf8');
for(const needle of ['vt498-empty','syncKhoNumbers','dedupeCalendar','data-kho5-detail','LOCKED={ship:1,vandon:1,thungan:1}']){
  if(!ks498.includes(needle)){console.error('Lớp 0498 Kho/Sale/Chấm công thiếu',needle);errors++;}
}
const ks113=fs.readFileSync(path.join(root,'src/styles/layout/0113-kho-sale-lich-cham-cong-chuan.css'),'utf8');
for(const needle of ['.vt498-empty','vt-sale-period-src','width:44px!important','vt-attendance-table','table-layout:fixed!important','order:99!important']){
  if(!ks113.includes(needle)){console.error('CSS 0113 Kho/Sale/Chấm công thiếu',needle);errors++;}
}
if(!sale497.includes('vt-sale-period-src')){console.error('Sale còn xóa chip kỳ khi thay tab trái');errors++;}
const df484slot=fs.readFileSync(path.join(root,'src/app/data/0484-chuan-loc-lich-toan-app.js'),'utf8');
if(!df484slot.includes('vt-fixed-tabbar-slot')){console.error('Lịch chuẩn chưa quét chip kỳ trên thanh cố định');errors++;}
// v6.010127.69: Kho dropdown đủ 5 trạng thái, mặc định Chờ cân.
const weigh405=fs.readFileSync(path.join(root,'src/app/data/0405-phieu-can-ba-tab-loc-thoi-gian.js'),'utf8');
for(const needle of ['tabKho:"cho"','data-vt-weigh-kho-tab','Chờ cân ','Chờ xác nhận ','Đã mua ','Hết hàng ','Hủy ','["cho","cho-xac-nhan","da-dat","het-hang","huy"]','Hết hàng · chờ có hàng','sortShown','inTab(t,tab,kind==="kho")']){
  if(!weigh405.includes(needle)){console.error('Luồng cân 0405 thiếu',needle);errors++;}
}
if(weigh405.includes('tabs.indexOf("cho")>=0||tabs.indexOf("het-hang")>=0')){console.error('Kho Chờ cân còn gộp Hết hàng');errors++;}
const weigh404=fs.readFileSync(path.join(root,'src/app/data/0404-phieu-can-neon-thong-bao-doc-ben.js'),'utf8');
if(!weigh404.includes('if(state.dept==="kho"||me().dept==="kho")return true;')){console.error('Loa Kho chưa mọi màn');errors++;}
const shell495b=fs.readFileSync(path.join(root,'src/app/data/0495-app-shell-registry-kho-sale.js'),'utf8');
for(const needle of ['"kho:phieu-can":{select:','value:"cho"','["cho","Chờ cân"]','["cho-xac-nhan","Chờ xác nhận"]','["da-dat","Đã mua"]','["het-hang","Hết hàng"]','["huy","Hủy"]']){
  if(!shell495b.includes(needle)){console.error('Registry Kho dropdown thiếu',needle);errors++;}
}
if(shell495b.includes('"da-mua","Đã mua"')){console.error('Registry Kho còn da-mua sai');errors++;}
const backendWeigh=fs.readFileSync(path.join(root,'backend/app-cu/server.js'),'utf8');
for(const needle of ['old_status','Phiếu cân qua ngày đã tự hủy','weighNotify([...saleNames, ...adminNames]']){
  if(!backendWeigh.includes(needle)){console.error('Backend tự hủy cân thiếu',needle);errors++;}
}
// v6.010127.70: bỏ placeholder ô sản phẩm phiếu cân Sale (June 22:01 01/01/2027),
// giữ icon tìm kiếm/nút xóa/nút mở gợi ý, không đổi số tab.
const weigh399=fs.readFileSync(path.join(root,'src/app/data/0399-phieu-can-thong-bao-chuong-trinh-tab.js'),'utf8');
if(!weigh399.includes('placeholder:""')){console.error('Ô sản phẩm phiếu cân Sale còn placeholder');errors++;}
if(weigh399.includes('placeholder:"Gõ tên không dấu hoặc mã mẫu')){console.error('Ô sản phẩm phiếu cân Sale còn chú thích trong ô');errors++;}
const combo085=fs.readFileSync(path.join(root,'src/departments/admin/chuc-nang/0085-sale-mot-nguon-du-lieu-cho-trang-chu-bao-cao-kpi-lich-cham-cong-.js'),'utf8');
for(const needle of ['opts.placeholder!=null?opts.placeholder','prod-combo-icon','data-prod-clear','data-prod-toggle','prod-menu']){
  if(!combo085.includes(needle)){console.error('Combo sản phẩm thiếu',needle);errors++;}
}
// v6.010127.71: June duyệt 22:14 01/01/2027 — 5 điểm Chấm công lịch
// tháng hiện tại/thẻ Sale bỏ tồn/Chương trình Sale/Báo cáo Sale khóa.
const att351=fs.readFileSync(path.join(root,'src/common/cay-luong-kin/0351-man-gom-chuc-nang-theo-cay.js'),'utf8');
for(const needle of ['data-att-history-period','vtAttFrom','vtAttTo','/api/legacy/att/my-history','["month","Tháng này"]','vtAttHistPanel']){
  if(!att351.includes(needle)){console.error('Chấm công lịch sử thiếu',needle);errors++;}
}
const hcnsHandlers=fs.readFileSync(path.join(root,'backend/modules/hcns/handlers.js'),'utf8');
for(const needle of ['hcnsApiAttMyHistoryGetHandler','span > 92','r.name !== user.name']){
  if(!hcnsHandlers.includes(needle)){console.error('Backend lịch sử chấm công thiếu',needle);errors++;}
}
if(!backendWeigh.includes("/api/att/my-history")){console.error('Thiếu route lịch sử chấm công của mình');errors++;}
for(const needle of ['prodHideStatsForSale','hideStats','data-no-photo']){
  if(!combo085.includes(needle)){console.error('Thẻ Sale bỏ tồn thiếu',needle);errors++;}
}
const promo087=fs.readFileSync(path.join(root,'src/departments/admin/chuc-nang/0087-man-chuyen-biet.js'),'utf8');
for(const needle of ['promoOrdered','promoEffStatus','promo-ended','{"Đang chạy":0,"Sắp chạy":1,"Đã kết thúc":2}']){
  if(!promo087.includes(needle)){console.error('Sắp xếp chương trình thiếu',needle);errors++;}
}
if(!shell495b.includes('"sale:chuong-trinh":{bar:null}')){console.error('Sale còn thanh Tạo chương trình');errors++;}
const report439=fs.readFileSync(path.join(root,'src/app/data/0439-bao-cao-sale-dien-duoc.js'),'utf8');
for(const needle of ['inCurrentMonth','monthStart()','đã nộp và đã khóa','Xác nhận nộp báo cáo','filter(inCurrentMonth)','Lý do sửa (bắt buộc']){
  if(!report439.includes(needle)){console.error('Báo cáo Sale khóa thiếu',needle);errors++;}
}
if(report439.includes('acts:[["Sửa báo cáo "')){console.error('Danh sách Báo cáo Sale còn nút sửa');errors++;}
const saleHandlers=fs.readFileSync(path.join(root,'backend/modules/sale/handlers.js'),'utf8');
for(const needle of ['Chỉ điền báo cáo các ngày trong tháng hiện tại','đã nộp và đã khóa','Chưa nhập lý do sửa báo cáo','Lý do: ${reason}']){
  if(!saleHandlers.includes(needle)){console.error('Backend Báo cáo Sale thiếu',needle);errors++;}
}
const css115=fs.readFileSync(path.join(root,'src/styles/layout/0115-cham-cong-lich-chuong-trinh-bao-cao-sale.css'),'utf8');
for(const needle of ['#vtAttHistPanel','tr.promo-ended']){
  if(!css115.includes(needle)){console.error('CSS 0115 thiếu',needle);errors++;}
}

// v6.010127.72: June duyệt 22:25 01/01/2027 — OT HCNS duyệt + quy định một nguồn.
const ot499=fs.readFileSync(path.join(root,'src/app/data/0499-ot-hcns-quy-trinh-quy-dinh.js'),'utf8');
for(const needle of ['/api/legacy/procedures','vt499-grid','openRuleDelete','Lý do xóa','Cập nhật ']){
  if(!ot499.includes(needle)){console.error('Lớp 0499 OT/quy định thiếu',needle);errors++;}
}
const css116=fs.readFileSync(path.join(root,'src/styles/layout/0116-ot-hcns-quy-trinh-quy-dinh.css'),'utf8');
for(const needle of ['.vt499-grid','grid-template-columns:1fr 1fr','.vt499-delete-body','white-space:pre-wrap','@media(max-width:900px)']){
  if(!css116.includes(needle)){console.error('CSS 0116 thiếu',needle);errors++;}
}
const rootServer=fs.readFileSync(path.join(root,'server.js'),'utf8');
if(rootServer.includes("'/api/att/mode','/api/sale/ot'")){console.error('OT còn bị khóa chung đăng ký lịch');errors++;}
for(const needle of ['Chờ HCNS duyệt','Không tự duyệt OT','Từ chối OT bắt buộc nhập lý do','OT ngày đã qua chỉ HCNS/Admin','Đã có đăng ký OT trùng']){
  if(!saleHandlers.includes(needle)){console.error('Backend OT HCNS thiếu',needle);errors++;}
}
const quantriHandlers=fs.readFileSync(path.join(root,'backend/modules/quantri/handlers.js'),'utf8');
for(const needle of ['canEdit','Chỉ Admin/HCNS được sửa Quy trình','Chỉ Admin/HCNS được xóa Quy trình','Quy trình & Quy định vừa cập nhật']){
  if(!quantriHandlers.includes(needle)){console.error('Backend quy định thiếu',needle);errors++;}
}
const ot427=fs.readFileSync(path.join(root,'src/app/data/0427-dong-bo-chuan-sale-kho-ship.js'),'utf8');
for(const needle of ['who:o.name||o.who','pending:"Chờ duyệt"','approved:"Đã duyệt"','rejected:"Từ chối"','from:o.from','to:o.to','by:o.decidedBy','rejectReason:o.rejectReason','if(Array.isArray(j.ot)){','hcnsManagementScreen','loadOtOnly','sale?part=ot']){
  if(!ot427.includes(needle)){console.error('Map/nạp OT 0427 thiếu',needle);errors++;}
}
if(ot427.includes('Array.isArray(j.ot)&&j.ot.length')){console.error('OT mảng rỗng còn bị bỏ qua');errors++;}
const neon426=fs.readFileSync(path.join(root,'src/app/data/0426-noi-neon-drive-that-sale-kho-ship.js'),'utf8');
for(const needle of ['Chờ HCNS duyệt','Lý do từ chối','from:from,to:to']){
  if(!neon426.includes(needle)){console.error('Frontend OT thiếu',needle);errors++;}
}

// v6.010127.74: June duyệt 22:45 01/01/2027 — luồng cân mới:
// Sale order, Kho chụp ảnh/Báo hết hàng bỏ quét kg, ảnh xong Chờ
// xác nhận, nút Cân lại, Sale Xác nhận mua điền POS 6 số + kg.
const weigh451=fs.readFileSync(path.join(root,'src/app/data/0451-phong-kho-can-ton-lich-su.js'),'utf8');
for(const needle of ['"Chụp ảnh cân","weigh-backup-photo"','"Cân lại"','Mã đơn POS (6 số)','Số cân (kg)','largeKgConfirmed:kg>10','vt500KgHint']){
  if(!weigh451.includes(needle)){console.error('Luồng cân mới 0451 thiếu',needle);errors++;}
}
if(weigh451.includes('"Cân ngay"')||weigh451.includes('Gọi lại cân')){console.error('0451 còn nút cân cũ');errors++;}
const weigh461=fs.readFileSync(path.join(root,'src/app/data/0461-anh-du-phong-phieu-can.js'),'utf8');
for(const needle of ['photoOnly:true','/api/legacy/weigh/line/weigh','form:weigh-do','Chụp rõ sản phẩm và mặt cân/số kg']){
  if(!weigh461.includes(needle)){console.error('Camera ảnh cân 0461 thiếu',needle);errors++;}
}
const khoHandlers74=fs.readFileSync(path.join(root,'backend/modules/kho/handlers.js'),'utf8');
for(const needle of ['Kho chỉ chụp ảnh, Sale nhập số kg','qty=NULL, machine_qty=NULL','mã đơn POS đúng 6 số','LARGE_KG_CONFIRM','kg do Sale nhập từ ảnh cân','Sale bấm Cân lại']){
  if(!khoHandlers74.includes(needle)){console.error('Backend luồng cân mới thiếu',needle);errors++;}
}
const weigh404b=fs.readFileSync(path.join(root,'src/app/data/0404-phieu-can-neon-thong-bao-doc-ben.js'),'utf8');
if(!weigh404b.includes('Kho đã chụp ảnh')){console.error('0404 chưa toast ảnh cân mới');errors++;}

if(errors){console.error('check-source: '+errors+' lỗi');process.exit(1);}
console.log('check-source đạt:',files.length,'file, registry 13 bộ phận, kết nối thật trong Cài đặt demo');

// v6.010127.75: June duyệt dựng hết 22:56 01/01/2027.
const weigh451b=fs.readFileSync(path.join(root,'src/app/data/0451-phong-kho-can-ton-lich-su.js'),'utf8');
if(weigh451b.includes('acts.push(actBtn(["Xem ảnh cân"')){console.error('Phiếu cân còn nút Xem ảnh cân thừa');errors++;}
for(const needle of ['l.st!=="cho-xac-nhan"','bỏ thanh trạng thái thô']){
  if(!weigh451b.includes(needle)){console.error('Thẻ cân còn thông tin thừa',needle);errors++;}
}
const att351b=fs.readFileSync(path.join(root,'src/common/cay-luong-kin/0351-man-gom-chuc-nang-theo-cay.js'),'utf8');
if(!att351b.includes('vt-att-hist-filter vt-df-hidden')){console.error('Panel chấm công còn chip kỳ hiện');errors++;}
const cal484=fs.readFileSync(path.join(root,'src/app/data/0484-chuan-loc-lich-toan-app.js'),'utf8');
for(const needle of ['#vtAttHistPanel','data-att-history-period']){
  if(!cal484.includes(needle)){console.error('Lịch chấm công chưa lên thanh cố định',needle);errors++;}
}
const proc499b=fs.readFileSync(path.join(root,'src/app/data/0499-ot-hcns-quy-trinh-quy-dinh.js'),'utf8');
for(const needle of ['STT</th><th>Mã lỗi</th><th>Nội dung lỗi</th><th>Phạt tiền','error-code-add','openErrorCodeForm','openErrorCodeDelete','Mã tự tạo']){
  if(!proc499b.includes(needle)){console.error('Bảng mã lỗi quy định thiếu',needle);errors++;}
}
const penalty470=fs.readFileSync(path.join(root,'src/app/data/0470-danh-sach-bi-phat.js'),'utf8');
for(const needle of ['setServerCatalog','vt500-penalty-form','ensureCatalog','errorName']){
  if(!penalty470.includes(needle)){console.error('Modal phạt catalog máy chủ thiếu',needle);errors++;}
}
if(penalty470.includes('fine:info[3]||0')){console.error('Modal phạt còn gửi fine đè');errors++;}
const quantri75=fs.readFileSync(path.join(root,'backend/modules/quantri/handlers.js'),'utf8');
for(const needle of ['ERROR_PREFIXES','error_catalog_tombstones','withErrorCatalogLock','quantriApiProceduresErrorCodePostHandler','không tái sử dụng']){
  if(!quantri75.includes(needle)){console.error('Backend mã lỗi quy định thiếu',needle);errors++;}
}
for(const needle of ['không nhận','cat.dept!==target.boPhan','errorName: cat.name']){
  if(!saleHandlers.includes(needle)){console.error('Backend ghi lỗi một nguồn thiếu',needle);errors++;}
}
const css117=fs.readFileSync(path.join(root,'src/styles/layout/0117-ma-loi-quy-dinh-modal-phat.css'),'utf8');
for(const needle of ['.vt500-table','.vt500-penalty-form','grid-template-columns:1fr 1fr','@media(max-width:640px)']){
  if(!css117.includes(needle)){console.error('CSS 0117 thiếu',needle);errors++;}
}

// v6.010127.76: tách lỗi quy trình/quy định (June chốt 23:06).
const proc499c=fs.readFileSync(path.join(root,'src/app/data/0499-ot-hcns-quy-trinh-quy-dinh.js'),'utf8');
for(const needle of ['errorTableHTML("quy-trinh")','errorTableHTML("quy-dinh")','Thêm lỗi ','data-rules-dept="all"','errKind']){
  if(!proc499c.includes(needle)){console.error('Tách bảng mã lỗi thiếu',needle);errors++;}
}
const penalty470b=fs.readFileSync(path.join(root,'src/app/data/0470-danh-sach-bi-phat.js'),'utf8');
for(const needle of ['<optgroup label=','Lỗi quy trình','Lỗi quy định','toàn công ty','errorKind']){
  if(!penalty470b.includes(needle)){console.error('Modal ghi lỗi chia nhóm thiếu',needle);errors++;}
}
const quantri76=fs.readFileSync(path.join(root,'backend/modules/quantri/handlers.js'),'utf8');
for(const needle of ['ERROR_DEPT_CODES','quantri: \'QTO\'','all: \'TC\'',"'QD' : 'QT'",'kindLabel']){
  if(!quantri76.includes(needle)){console.error('Backend mã QT/QD thiếu',needle);errors++;}
}
const appCu76=fs.readFileSync(path.join(root,'backend/app-cu/server.js'),'utf8');
for(const needle of ['function errorKindOf','error_kind text','QD[A-Z]+','QT[A-Z]+','L18']){
  if(!appCu76.includes(needle)){console.error('Catalog loại lỗi thiếu',needle);errors++;}
}
if(!saleHandlers.includes('errorKind: cat.kind')){console.error('Bản ghi phạt chưa lưu loại lỗi');errors++;}
if(errors){console.error('check-source v76: '+errors+' lỗi');process.exit(1);}

// v6.020127.77 (June duyệt 08:13 02/01/2027): chỉ hai tab Quy trình/
// Quy định, nút nổi bật, toàn bộ mã QT/QD có ánh xạ mã gốc.
{
  let e77 = 0;
  const rules77 = fs.readFileSync(path.join(root,'src/app/data/0499-ot-hcns-quy-trinh-quy-dinh.js'),'utf8');
  const css77 = fs.readFileSync(path.join(root,'src/styles/layout/0117-ma-loi-quy-dinh-modal-phat.css'),'utf8');
  const server77 = fs.readFileSync(path.join(root,'backend/app-cu/server.js'),'utf8');
  const list77 = fs.readFileSync(path.join(root,'src/app/data/0470-danh-sach-bi-phat.js'),'utf8');
  if (!rules77.includes('kindFilter="quy-trinh"')
      || rules77.includes('[["all","Tất cả"]')
      || !rules77.includes('[["quy-trinh","Quy trình"],["quy-dinh","Quy định"]]')
      || !rules77.includes('Không thấy trong ')
      || !rules77.includes('c.legacyCode')) { console.error('v77 tab Quy trình/Quy định chưa đúng'); e77++; }
  if (!css77.includes('.vt500-btn-add') || !css77.includes('.vt500-btn-edit')
      || !css77.includes('.vt500-btn-del') || !css77.includes('font-weight:700')) { console.error('v77 nút chưa nổi bật'); e77++; }
  for (const needle of ['renumberErrorSeedQtQd','error_catalog_qtqd_backup_v77',
      'error_catalog_code_aliases_v77','Đối chiếu migration mã lỗi lệch','legacy_code','original_code'])
    if (!server77.includes(needle)) { console.error('v77 migration thiếu', needle); e77++; }
  if (!saleHandlers.includes('ensureErrorCodeQtQdMigration({ locked: true })')
      || !saleHandlers.includes('originalCode: inputCode !== cat.code')
      || !list77.includes('r.originalCode')) { console.error('v77 mã gốc bản ghi chưa đủ'); e77++; }
  if (e77) process.exit(1);
}

// v6.020127.78 (June duyệt 08:25 02/01/2027): Phí ship nhà một
// trạng thái lịch, một tập đơn POS chuẩn tối đa 31 ngày.
{
  let e78 = 0;
  const fee78 = fs.readFileSync(path.join(root,'src/app/data/0480-phi-ship-nha-ke-toan-that.js'),'utf8');
  const ketoan78 = fs.readFileSync(path.join(root,'backend/modules/ketoan/handlers.js'),'utf8');
  const server78 = fs.readFileSync(path.join(root,'backend/app-cu/server.js'),'utf8');
  for (const needle of ['pendingCustom','f_ktShipFrom','data-kt-ship-retry','Đang tải Phí ship nhà','Chưa khớp Ship','timeout:90000'])
    if (!fee78.includes(needle)) { console.error('v78 phí ship thiếu', needle); e78++; }
  for (const bad of ['ship-pos-note-stats','Chọn kỳ Phí ship nhà','Math.max(x[k]'])
    if (fee78.includes(bad)) { console.error('v78 phí ship còn đường cũ', bad); e78++; }
  for (const needle of ['maxDays: 31','shipPosStatsDirect','SHIP_STATS_POS_UNAVAILABLE',"dateBasis: unified ? 'admin-pos-note' : 'success-date'"])
    if (!ketoan78.includes(needle)) { console.error('v78 backend phí ship thiếu', needle); e78++; }
  for (const needle of ['async function shipPosStatsDirect','opts.maxDays','xác nhận đã nhận'])
    if (!server78.includes(needle)) { console.error('v78 server phí ship thiếu', needle); e78++; }
  if (e78) process.exit(1);
}


// v6.020127.79 (June duyệt 08:47 02/01/2027): nút lịch đã dời
// lên thanh cố định phải được nhận diện theo khóa màn+nhóm lọc
// và giữ nguyên node; Từ/Đến gán cùng lúc trước sự kiện.
{
  let e79 = 0;
  const cal79 = fs.readFileSync(path.join(root,'src/app/data/0484-chuan-loc-lich-toan-app.js'),'utf8');
  const tab79 = fs.readFileSync(path.join(root,'src/app/data/0491-bo-bao-cao-sale-admin-tab-chinh-co-dinh.js'),'utf8');
  for (const needle of ['function existingWrap(anchorEl,parent,attr,values)',
      'wrap.getAttribute("data-vt-df-key")===key',
      'existingWrap(g.chips[0],g.parent,g.attr,values)',
      'existingWrap(label,holder,selAttr,vals)',
      'function keepDateWrapsLast(slot)',
      'wrap.closest(".vt-fixed-tabbar-slot")',
      'function setInputPair(fromInp,from,toInp,to)',
      'fromInp.value=from;\n    toInp.value=to;',
      'setInputPair(di.from,from,di.to,to)'])
    if (!cal79.includes(needle)) { console.error('v79 lịch cố định thiếu', needle); e79++; }
  for (const needle of ['dateOrdered','if(!dateOrdered)','giữ nguyên node'])
    if (!tab79.includes(needle)) { console.error('v79 thanh cố định thiếu', needle); e79++; }
  if (cal79.includes('setInput(di.from,from);')) {
    console.error('v79 còn điền Từ trước Đến gây trạng thái trung gian'); e79++;
  }
  if (e79) process.exit(1);
}


// v6.020127.80 (June 10:48 02/01/2027): Admin là chuẩn, Kế toán
// dùng nguồn chung Admin/POS; không quay lại tập terminal riêng.
{
  let e80 = 0;
  const fee80 = fs.readFileSync(path.join(root,'src/app/data/0480-phi-ship-nha-ke-toan-that.js'),'utf8');
  const ketoan80 = fs.readFileSync(path.join(root,'backend/modules/ketoan/handlers.js'),'utf8');
  const server80 = fs.readFileSync(path.join(root,'backend/app-cu/server.js'),'utf8');
  for (const needle of ['stats.adminRows','stats.adminOrdersByShip','ordersByKey','Cùng nguồn Admin/POS','var ms=today.slice(0,8)+"01",w=bkk(-6)'])
    if (!fee80.includes(needle)) { console.error('v80 phí ship thiếu', needle); e80++; }
  for (const needle of ['shipAdminUnifiedStats','adminRows: unified','adminOrdersByShip: unified',"dateBasis: unified ? 'admin-pos-note'"])
    if (!ketoan80.includes(needle)) { console.error('v80 backend phí ship thiếu', needle); e80++; }
  for (const needle of ['async function shipPosOrdersDirect','async function shipPosNoteStatsDirect','async function shipAdminUnifiedStats','ordersByShip','shipPosNoteStatsDirect(from,to)'])
    if (!server80.includes(needle)) { console.error('v80 server nguồn chung thiếu', needle); e80++; }
  if (fee80.includes('tính theo ngày thành công/đã nhận')) {
    console.error('v80 phí ship còn nhãn nguồn cũ'); e80++;
  }
  if (e80) process.exit(1);
}

// v6.020127.81 (June 11:28 02/01/2027): Kho mượt hơn — heartbeat
// ping có tên, bù weigh/notifs, chống GET cũ nuốt delta, tách lỗi kg.
{
  let e81 = 0;
  const srv81 = fs.readFileSync(path.join(root,'server.js'),'utf8');
  const rt81 = fs.readFileSync(path.join(root,'src/app/data/0435-realtime-delta-tuc-thi.js'),'utf8');
  const weigh81 = fs.readFileSync(path.join(root,'src/app/data/0404-phieu-can-neon-thong-bao-doc-ben.js'),'utf8');
  const buy81 = fs.readFileSync(path.join(root,'src/app/data/0451-phong-kho-can-ton-lich-su.js'),'utf8');
  const kho81 = fs.readFileSync(path.join(root,'backend/modules/kho/handlers.js'),'utf8');
  if (!srv81.includes("c.res.write('event: ping\\ndata: {}\\n\\n')")) { console.error('v81 thiếu heartbeat ping có tên'); e81++; }
  for (const needle of ['"weigh","notifs","kho"','sawHeartbeat=false;','diag.lastEventAt=Date.now();'])
    if (!rt81.includes(needle)) { console.error('v81 realtime thiếu', needle); e81++; }
  for (const needle of ['weighAgainForce=false','if(weighBusy){weighAgain=true;','return loadWeigh(againForce);'])
    if (!weigh81.includes(needle)) { console.error('v81 loadWeigh thiếu', needle); e81++; }
  for (const needle of ['Số cân tối đa 3 số thập phân, ví dụ 0,485 kg','Số cân phải lớn hơn 0 kg','vượt trần 500 kg','VƯỢT TRẦN 500 KG'])
    if (!buy81.includes(needle)) { console.error('v81 kg giao diện thiếu', needle); e81++; }
  for (const needle of ['Số cân tối đa 3 số thập phân, ví dụ 0,485 kg.','Số cân phải lớn hơn 0 kg.','vượt trần 500 kg'])
    if (!kho81.includes(needle)) { console.error('v81 kg máy chủ thiếu', needle); e81++; }
  if (buy81.includes('Nhập số cân (kg) đúng trên ảnh, tối đa 3 số thập phân')
      || kho81.includes('Nhập số cân (kg) đúng trên ảnh, tối đa 3 số thập phân')) {
    console.error('v81 còn thông báo kg gộp sai nguyên nhân'); e81++;
  }
  if (e81) process.exit(1);
}


// v6.020127.82 (June 15:17 02/01/2027): Ví Ship từ ghi chú POS
// xác nhận đã nhận theo tên chuẩn; bỏ snapshot 0; cache đủ 2 nguồn.
{
  let e82 = 0;
  const srv82 = fs.readFileSync(path.join(root,'backend/app-cu/server.js'),'utf8');
  const wallet82 = fs.readFileSync(path.join(root,'src/app/data/0426-noi-neon-drive-that-sale-kho-ship.js'),'utf8');
  const money82 = fs.readFileSync(path.join(root,'src/components/custom-screens/0103-so-lieu-cac-man-tinh-lai-tu-du-lieu-don-dung-chung.js'),'utf8');
  for (const needle of ['function shipNoteCanonicalPerson82','function shipNoteEvents82',
      "events.filter(x => x.kind === 'confirmed').pop()",
      "else if (ev.kind === 'confirmed') resultKey = 'success'",
      'confirmedNote: ev.kind', 'shipPersonIdsOf(user.id,user.name)'])
    if (!srv82.includes(needle)) { console.error('v82 ghi chú POS Ví thiếu', needle); e82++; }
  for (const needle of ['entry.complete!==true',
      '["success","cancelled","returned","partial"]',
      'var complete82=fetched&&mine&&Array.isArray(mine.rows)&&note&&Array.isArray(note.orders)',
      'complete:true,rows:serverList'])
    if (!wallet82.includes(needle)) { console.error('v82 Ví/cache thiếu', needle); e82++; }
  if (wallet82.includes('fetched&&(mine&&Array.isArray(mine.rows)||note&&Array.isArray(note.orders))')) {
    console.error('v82 còn ghi cache khi thiếu một nguồn'); e82++;
  }
  if (money82.includes('SNAP.collected') || money82.includes('snap-line')) {
    console.error('v82 Ví còn khối snapshot toàn công ty'); e82++;
  }
  if (!money82.includes('tổng cá nhân từ đúng danh sách Ví')) {
    console.error('v82 Ví thiếu tổng cá nhân'); e82++;
  }
  if (e82) process.exit(1);
}


// v6.020127.83 (June 17:08 02/01/2027): tạo phiếu cân không bị
// cổng Neon đọc nền chặn; chừa chỗ ghi, last-good danh mục.
{
  let e83 = 0;
  const srv83 = fs.readFileSync(path.join(root,'backend/app-cu/server.js'),'utf8');
  const kho83 = fs.readFileSync(path.join(root,'backend/modules/kho/handlers.js'),'utf8');
  for (const needle of ['activeByPri: [0, 0, 0]','job.pri === 1 ? 3 : 2','g.activeByPri[job.pri]++'])
    if (!srv83.includes(needle)) { console.error('v83 cổng Neon thiếu', needle); e83++; }
  for (const needle of ['const refresh83 = refreshKho(false)','setTimeout(resolve, 1200)',
      'weigh_requests_code_key','weighSide83','DB_GATE_TIMEOUT'])
    if (!kho83.includes(needle)) { console.error('v83 tạo phiếu cân thiếu', needle); e83++; }
  if (kho83.includes("SELECT id FROM weigh_requests WHERE code=$1")) {
    console.error('v83 còn SELECT kiểm mã phiếu cân trước ghi'); e83++;
  }
  if (e83) process.exit(1);
}

// v6.020127.84 (June 18:05 02/01/2027): Sale không thoát ca được
// khi state/đệm thiếu giờ Vào — Ra ca không bị chặn ở client,
// máy chủ ghi giờ Ra thật + đánh dấu thiếu giờ Vào, đệm
// hr.attendance bị xóa sau ghi chấm công.
{
  let e84 = 0;
  const punch84 = fs.readFileSync(path.join(root,
    'src/app/data/0441-cham-cong-tuc-thi-hang-cho-ben.js'),'utf8');
  const panel84 = fs.readFileSync(path.join(root,
    'src/common/cay-luong-kin/0351-man-gom-chuc-nang-theo-cay.js'),'utf8');
  const hcns84 = fs.readFileSync(path.join(root,
    'backend/modules/hcns/handlers.js'),'utf8');
  const srv84 = fs.readFileSync(path.join(root,'server.js'),'utf8');
  if (punch84.includes('Chưa vào ca nên chưa ra ca được')) {
    console.error('v84 client còn chặn Ra ca khi thiếu giờ Vào'); e84++;
  }
  for (const needle of ['+actBtn(["Ra ca","check-out"',
      '+actBtn(["Ra ca","common-att-out"'])
    if (!panel84.includes(needle)) {
      console.error('v84 thiếu nút Ra ca khi chưa thấy giờ Vào', needle); e84++;
    }
  if (hcns84.includes('Chưa vào ca — bấm')) {
    console.error('v84 máy chủ còn trả 400 Ra ca thiếu giờ Vào'); e84++;
  }
  for (const needle of ['emergencyMissingIn = true',
      "!(action === 'out' && rec && rec.in)"])
    if (!hcns84.includes(needle)) {
      console.error('v84 HCNS thiếu', needle); e84++;
    }
  for (const needle of ['attWrite84','dataCache.delete(key)'])
    if (!srv84.includes(needle)) {
      console.error('v84 đệm chấm công thiếu', needle); e84++;
    }
  if (e84) process.exit(1);
}
