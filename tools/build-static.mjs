import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
const root=process.cwd();
const dist=path.join(root,'dist');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'docs/source-manifest.json'),'utf8'));
/* v5.281226.54 dọn bandwidth ngoài Ship/Vận đơn/Thu ngân:
   source giữ comment để bảo trì; bundle gửi nhân viên bỏ comment
   CSS/JS và nén khoảng trắng CSS bảo thủ. File Ship/Vận đơn/Thu ngân
   (kể cả lớp chung có tên ship) giữ nguyên văn từng byte trong bundle,
   không transform. Lexer giữ nguyên chuỗi, template literal và regex. */
const keepVerbatim=file=>/(?:^|\/)(?:ship|van-don|thu-ngan)(?:\/|-)|ship-card|giam-sat-ship|sale-kho-ship|dong-bo-chuan-sale-kho-ship|doi-soat-thu-ngan|tra-phi-ship|van-don-giam-sat/.test(file);
const stripCssComments=s=>{
  let o='',i=0,q='';
  while(i<s.length){
    const c=s[i];
    if(q){o+=c;i++;if(c==='\\'){o+=s[i]||'';i++;}else if(c===q)q='';continue;}
    if(c==='"'||c==="'"){q=c;o+=c;i++;continue;}
    if(c==='/'&&s[i+1]==='*'){const e=s.indexOf('*/',i+2);i=e<0?s.length:e+2;o+=' ';continue;}
    o+=c;i++;
  }
  return o;
};
const minifyCss=s=>{
  s=stripCssComments(s);
  let o='',i=0,q='';
  while(i<s.length){
    const c=s[i];
    if(q){o+=c;i++;if(c==='\\'){o+=s[i]||'';i++;}else if(c===q)q='';continue;}
    if(c==='"'||c==="'"){q=c;o+=c;i++;continue;}
    if(/\s/.test(c)){
      let j=i;while(j<s.length&&/\s/.test(s[j]))j++;
      const prev=o[o.length-1]||'',next=s[j]||'';
      /* Chỉ bỏ khoảng trắng quanh dấu chắc chắn không đổi selector/calc:
         giữ khoảng trắng trước ':' (descendant pseudo) và quanh +,-. */
      if(prev&&next&&!'{};,>'.includes(prev)&&!'{};,>'.includes(next))o+=' ';
      i=j;continue;
    }
    o+=c;i++;
  }
  return o.trim();
};
const stripJsComments=s=>{
  let o='',i=0,last='';
  const regexAllowed=()=>!last||'(,=:[!&|?{};+-*%<>^~'.includes(last)||
    /\b(return|typeof|case|delete|void|in|of|instanceof|new|yield|await)$/.test(last);
  const copyQuoted=q=>{
    o+=s[i];i++;
    while(i<s.length){
      const c=s[i];o+=c;i++;
      if(c==='\\'){o+=s[i]||'';i++;}
      else if(c===q)break;
      else if(q==='`'&&c==='$'&&s[i]==='{'){
        let d=1;o+=s[i];i++;
        while(i<s.length&&d>0){
          const e=s[i];
          if(e==='"'||e==="'"||e==='`'){copyQuoted(e);continue;}
          if(e==='/'&&s[i+1]==='*'){
            const end=s.indexOf('*/',i+2),seg=s.slice(i,end<0?s.length:end+2);
            o+=seg.includes('\n')?'\n':' ';i=end<0?s.length:end+2;continue;
          }
          if(e==='/'&&s[i+1]==='/'){
            const end=s.indexOf('\n',i);i=end<0?s.length:end;continue;
          }
          o+=e;i++;if(e==='{')d++;else if(e==='}')d--;
        }
      }
    }
    last='x';
  };
  while(i<s.length){
    const c=s[i],n=s[i+1];
    /* Bỏ indent đầu dòng + dòng trống ngoài chuỗi/template:
       giữ đúng một newline để không đổi ASI. */
    if(c==='\n'){
      o+='\n';i++;
      while(i<s.length&&/[ \t\r\n]/.test(s[i]))i++;
      continue;
    }
    if((c===' '||c==='\t')&&(o===''||o.endsWith('\n'))){i++;continue;}
    if(c==='"'||c==="'"||c==='`'){copyQuoted(c);continue;}
    if(c==='/'&&n==='*'){
      const e=s.indexOf('*/',i+2),seg=s.slice(i,e<0?s.length:e+2);
      o+=seg.includes('\n')?'\n':' ';i=e<0?s.length:e+2;continue;
    }
    if(c==='/'&&n==='/'){
      const e=s.indexOf('\n',i);i=e<0?s.length:e;continue;
    }
    if(c==='/'&&regexAllowed()){
      o+=c;i++;let cls=false;
      while(i<s.length){
        const e=s[i];o+=e;i++;
        if(e==='\\'){o+=s[i]||'';i++;}
        else if(e==='[')cls=true;
        else if(e===']')cls=false;
        else if(e==='/'&&!cls)break;
        else if(e==='\n')break;
      }
      while(/[a-z]/i.test(s[i]||'')){o+=s[i];i++;}
      last='x';continue;
    }
    o+=c;i++;
    if(!/\s/.test(c)){
      last=/[A-Za-z0-9_$]/.test(c)
        ?((last.match(/[A-Za-z0-9_$]+$/)||[''])[0]+c):c;
    }
  }
  return o;
};
fs.rmSync(dist,{recursive:true,force:true});
fs.mkdirSync(path.join(dist,'assets'),{recursive:true});
// Ảnh trong source lưu dạng .b64 (text UTF-8 để đẩy GitHub); build giải mã
// về đúng đường dẫn ảnh gốc trong dist/assets (bỏ đuôi .b64).
const copyAssets=(srcDir,dstDir)=>{
  fs.mkdirSync(dstDir,{recursive:true});
  for(const entry of fs.readdirSync(srcDir,{withFileTypes:true})){
    const src=path.join(srcDir,entry.name);
    if(entry.isDirectory()){copyAssets(src,path.join(dstDir,entry.name));continue;}
    /* Ảnh đăng nhập PNG đã thay bằng WebP nhỏ hơn: không đưa
       bản PNG cũ vào dist nữa (source giữ để rollback). */
    if(entry.name==='login-cua-ca-mau.png.b64'||entry.name==='login-tom-hum-alaska.png.b64')continue;
    if(entry.name.endsWith('.b64')){
      const dst=path.join(dstDir,entry.name.slice(0,-4));
      fs.writeFileSync(dst,Buffer.from(fs.readFileSync(src,'utf8'),'base64'));
    }else{
      fs.copyFileSync(src,path.join(dstDir,entry.name));
    }
  }
};
copyAssets(path.join(root,'assets'),path.join(dist,'assets'));
copyAssets(path.join(root,'src/assets'),path.join(dist,'assets/images'));
let indexHtml=fs.readFileSync(path.join(root,'index.html'),'utf8');
// Ghép đúng thứ tự gốc để giữ cascade CSS, hoisting hàm và các lớp ghi đè JS.
const cssFiles=[...manifest.css.map(item=>item.file),'src/styles/layout/0050-dang-nhap-that-app-that.css','src/styles/layout/0051-trang-thai-trong-chua-ket-noi.css','src/styles/layout/0053-man-hinh-dang-tai.css','src/styles/layout/0054-icon-bieu-do-dong-gop.css','src/styles/layout/0055-phieu-can-thong-bao-sang-chuong-trinh-tab.css','src/styles/layout/0056-drive-anh-app-xem-anh-gon.css','src/styles/layout/0057-dvt-tinh-kho-nhap.css','src/styles/layout/0058-icon-hien-thi-chuan.css','src/styles/layout/0059-thong-bao-goc-phai-duoi-nut-lich-khoa.css','src/styles/layout/0060-phieu-can-ba-tab-loc.css','src/styles/layout/0061-do-truyen-neon-100mb.css','src/styles/layout/0062-phieu-gon-nut-ngan.css','src/styles/layout/0063-lich-su-phieu-loc-thoi-gian.css','src/styles/layout/0064-bo-chu-phu-thua.css','src/styles/layout/0065-dang-nhap-cua-tom-to-noi-bat.css','src/styles/layout/0066-nut-thao-tac-khong-bi-anh-nen-che.css','src/styles/layout/0067-vuot-xuong-lam-moi-mobile.css','src/styles/layout/0068-huy-giu-chi-icon-x.css','src/styles/layout/0069-the-nhan-vien-online-ba-cot.css','src/styles/layout/0070-thong-bao-nhan-song-song-bo-chu-phu.css','src/styles/layout/0071-bo-thanh-cuon-hien-thi.css','src/styles/layout/0072-hop-hoi-bat-thong-bao-gon.css','src/styles/layout/0073-lich-mobile-goi-y-san-pham.css','src/styles/layout/0074-bang-cham-cong-gon.css','src/departments/ship/giao-dien/0075-ship-chua-key-chi-xem.css','src/styles/layout/0076-khoa-zoom-mobile.css','src/styles/layout/0077-goi-y-san-pham-thanh-keo.css','src/styles/layout/0078-bo-cuc-kho-prototype.css','src/styles/layout/0079-sidebar-cha-con.css','src/styles/layout/0080-icon-giua-container.css','src/styles/layout/0081-mobile-kho-le-thoang-khoa-zoom.css','src/styles/layout/0082-hrm-dot-1.css','src/styles/layout/0083-hrm-dot-2.css','src/styles/layout/0084-hrm-dot-3.css','src/styles/layout/0085-hrm-dot-4.css','src/styles/layout/0086-modal-thong-bao-chuan.css','src/styles/layout/0087-dang-nhap-chuan-vitot.css','src/styles/layout/0088-lich-tuan-tooltip-gio-lam.css','src/styles/layout/0089-nhan-su-modal-chi-tiet.css','src/styles/layout/0090-chuan-khong-cuon-dot-1.css','src/styles/layout/0091-chan-nhay-toan-app.css','src/styles/layout/0092-the-san-pham-chup-anh.css','src/styles/layout/0093-ke-toan-kiem-soat-kho-loc.css','src/styles/layout/0094-responsive-admin.css','src/styles/layout/0095-le-pc-sat-chuan-pos.css','src/styles/layout/0096-tieu-de-man-tren-topbar-pc.css','src/styles/layout/0097-topbar-co-dinh-kich-thuoc.css','src/styles/layout/0098-chuan-nut-toast-toan-app.css','src/styles/layout/0099-marketing-ads-bao-cao.css','src/styles/layout/0100-chuan-loc-lich-toan-app.css','src/styles/layout/0101-vai-tro-phan-quyen-02.css','src/styles/layout/0102-nhat-ky-thao-tac-gon.css','src/styles/layout/0103-ket-noi-dong-bo-5-nhom.css','src/styles/layout/0104-chuan-tab-chinh-tim-kiem-bang-nut.css','src/styles/layout/0105-tab-chinh-co-dinh-ngay-phai.css','src/styles/layout/0107-chuan-o-nut-tab-30px-bo-5px.css','src/styles/layout/0108-kho-responsive-pc-mobile.css','src/styles/layout/0109-mobile-tim-kiem-icon-gon.css','src/styles/layout/0110-hien-ngay-skeleton.css','src/styles/layout/0111-shape-bang-pc-mobile-toast-modal.css','src/styles/layout/0112-khoang-cach-8-10-sale-thanh-gon.css','src/styles/layout/0113-kho-sale-lich-cham-cong-chuan.css','src/styles/layout/0114-luong-can-sale-kho-dropdown.css','src/styles/layout/0115-cham-cong-lich-chuong-trinh-bao-cao-sale.css','src/styles/layout/0116-ot-hcns-quy-trinh-quy-dinh.css','src/styles/layout/0117-ma-loi-quy-dinh-modal-phat.css'];
const css=cssFiles.map(file=>{
  const item={file};
  const raw=fs.readFileSync(path.join(root,item.file),'utf8')
    .replace(/(?:\.\.\/)+assets\//g,'./');
  const text=keepVerbatim(file)?raw:minifyCss(raw);
  return text+'\n';
}).join('\n');
fs.writeFileSync(path.join(dist,'assets/app.css'),css);
const jsFiles=['src/config/app-config.js','src/config/screen-registry.js',...manifest.js.map(item=>item.file),'src/app/auth/0384-dang-nhap-that-phan-quyen-route.js','src/app/data/0385-trang-thai-trong-chua-ket-noi.js','src/app/data/0387-man-hinh-dang-tai-cap-nhat.js','src/app/data/0394-dien-du-lieu-dung-o-demo.js','src/app/data/0395-ket-noi-nen-tang-that.js','src/app/data/0396-dong-gop-cai-tien-icon-bieu-do.js','src/app/data/0397-dang-ki-lich-admin-bat-tat.js','src/app/data/0398-chuong-trinh-sale-tao-that.js','src/app/data/0399-phieu-can-thong-bao-chuong-trinh-tab.js','src/app/data/0400-drive-anh-app-xem-anh-gon.js','src/app/data/0401-dvt-tinh-kho-nhap-bo-ton-toi-thieu.js','src/app/data/0402-icon-du-phong-khong-o-trong.js','src/app/data/0403-chuong-trinh-sale-o-nguyen-admin.js','src/app/data/0404-phieu-can-neon-thong-bao-doc-ben.js','src/app/data/0405-phieu-can-ba-tab-loc-thoi-gian.js','src/app/data/0406-admin-o-nguyen-giao-dien-admin.js','src/app/data/0407-do-truyen-neon-100mb.js','src/app/data/0408-phieu-gon-loa-tu-mo-nut-ngan.js','src/app/data/0409-lich-su-phieu-loc-thoi-gian-bo-chua-co-muc.js','src/app/data/0410-phieu-can-dat-huy-khong-nut-form-trong.js','src/app/data/0411-bo-chu-phu-thua.js','src/departments/ship/chuc-nang/0412-key-pos-ship-luu-ben.js','src/app/data/0413-bo-can-chu-y-khoi-phuc-nut.js','src/app/data/0414-vuot-xuong-lam-moi-mobile.js','src/departments/ship/chuc-nang/0415-ho-ship-pos-8-9.js','src/app/data/0416-luu-cai-dat-ben.js','src/app/data/0417-dang-ki-lich-off-nghi-phep-sang-chieu.js','src/app/data/0418-nhan-vien-online-cham-cong.js','src/app/data/0419-admin-bam-o-sua-lich.js','src/app/data/0420-the-nhan-vien-online-ba-cot.js','src/app/data/0421-menu-active-mot-muc-lich-hien-ngay.js','src/app/data/0422-ca-lam-viec-tu-dien-gio.js','src/app/data/0423-giam-sat-ship-hom-nay.js','src/app/data/0424-lich-nhan-vien-luu-ben.js','src/app/data/0425-cham-cong-dang-lam-admin-sua-xoa.js','src/app/data/0426-noi-neon-drive-that-sale-kho-ship.js','src/app/data/0427-dong-bo-chuan-sale-kho-ship.js','src/app/data/0428-tim-san-pham-can-neon.js','src/app/data/0429-admin-bo-cham-cong-ca-nhan.js','src/app/data/0430-hinh-thuc-mac-dinh-moi-bo-phan.js','src/app/data/0431-dong-bo-ho-so-ca-nhan-neon.js','src/app/data/0432-hinh-thuc-ca-chung-cong-ty.js','src/app/data/0433-cai-dat-thi-hanh-that.js','src/app/data/0434-thong-bao-gon-bo-chu-phu.js','src/app/data/0435-realtime-delta-tuc-thi.js','src/app/data/0436-xac-nhan-loat-da-gui-hang-thong-bao-day.js','src/app/data/0437-giu-man-cu-den-khi-du-lieu-moi-san-sang.js','src/app/data/0438-duyet-nghi-cap-nhat-ngay-ben.js','src/app/data/0439-bao-cao-sale-dien-duoc.js','src/app/data/0440-chan-nhay-lam-moi.js','src/app/data/0441-cham-cong-tuc-thi-hang-cho-ben.js','src/app/data/0442-toast-sau-api-noi-hcns.js','src/app/data/0443-lich-mobile-goi-y-san-pham.js','src/departments/ship/chuc-nang/0444-camera-quet-don-that.js','src/departments/ship/chuc-nang/0445-ship-chi-pos2-mo-ket-qua.js','src/departments/ship/chuc-nang/0446-ship-chua-key-chi-xem.js','src/app/data/0447-khoa-zoom-mobile.js','src/app/data/0448-quet-so-can-opencv-gemini.js','src/app/data/0449-kho-goi-y-keo-xoa-phieu-ly-do.js','src/app/data/0450-phong-kho-dac-ta-221226.js','src/app/data/0451-phong-kho-can-ton-lich-su.js','src/app/data/0452-bo-cuc-kho-prototype.js','src/app/data/0453-sidebar-cha-con.js','src/app/data/0454-mot-nguon-so-kho.js','src/app/data/0455-v46-thiet-bi-sidebar-breadcrumb.js','src/app/data/0456-hrm-dot-1.js','src/app/data/0457-hrm-dot-2.js','src/app/data/0458-hrm-dot-3.js','src/app/data/0459-hrm-dot-4.js','src/app/data/0460-tien-ich-ca-nhan-hcns-quan-li.js','src/app/data/0461-anh-du-phong-phieu-can.js','src/app/data/0462-tong-quan-sale-admin.js','src/app/data/0463-sidebar-hcns-admin.js','src/app/data/0464-kho-tao-don-can.js','src/app/data/0465-modal-thong-bao-chuan.js','src/app/data/0466-lich-tuan-tooltip-gio-lam.js','src/app/data/0467-nhan-su-modal-chi-tiet.js','src/app/data/0468-chuan-khong-cuon-dot-1.js','src/app/data/0469-trang-chu-doc-lap-phe-duyet-hcns.js','src/app/data/0470-danh-sach-bi-phat.js','src/app/data/0471-don-tu-nam-loai.js','src/app/data/0472-chan-nhay-toan-app.js','src/app/data/0473-hub-tab-ngang-dong-bo.js','src/app/data/0474-kho-tao-don-doc-lap-duoi-trang-chu.js','src/app/data/0475-pilot-pos-tester-kho.js','src/app/data/0476-form-khong-tu-dong-khi-bam-ngoai.js','src/app/data/0477-chi-tiet-phieu-kho-centered-modal.js','src/app/data/0478-chi-so-che-bien-trang-chu-kho.js','src/app/data/0479-ke-toan-kiem-soat-kho-that.js','src/app/data/0480-phi-ship-nha-ke-toan-that.js','src/app/data/0481-stt-bang-danh-sach.js','src/app/data/0482-tieu-de-man-tren-topbar-pc.js','src/app/data/0483-marketing-ads-bao-cao-hang-ngay.js','src/app/data/0484-chuan-loc-lich-toan-app.js','src/app/data/0485-bo-cay-van-hanh-nhan-vien.js','src/app/data/0486-cong-goi-server-thong-nhat.js','src/app/data/0487-vai-tro-phan-quyen-02.js','src/app/data/0488-nhat-ky-thao-tac-loc-that.js','src/app/data/0489-ket-noi-dong-bo-5-nhom.js','src/app/data/0490-bo-thanh-tab-thua-chuan-tab-chinh.js','src/app/data/0491-bo-bao-cao-sale-admin-tab-chinh-co-dinh.js','src/app/data/0492-mobile-tim-kiem-icon-gon.js','src/app/data/0493-hien-ngay-cache-skeleton.js','src/app/data/0494-giao-dien-shape-bang-mobile-chi-tiet.js','src/app/data/0495-app-shell-registry-kho-sale.js','src/app/data/0496-app-shell-registry-dot-2.js','src/app/data/0497-sale-thanh-co-dinh-sidebar-gon.js','src/app/data/0498-kho-sale-lich-cham-cong-chuan.js','src/app/data/0499-ot-hcns-quy-trinh-quy-dinh.js'];
/* Không chèn banner đường dẫn từng file vào bundle gửi nhân viên:
   giảm dung lượng thô, source vẫn giữ nguyên để tra cứu. */
const js=jsFiles.map(file=>{
  const raw=fs.readFileSync(path.join(root,file),'utf8');
  return (keepVerbatim(file)?raw:stripJsComments(raw))+'\n';
}).join('\n');
fs.writeFileSync(path.join(dist,'assets/app.js'),js);
const ver=crypto.createHash('sha256').update(css).update(js).digest('hex').slice(0,12);
indexHtml=indexHtml.replace('/assets/app.css','/assets/app.css?v='+ver).replace('/assets/app.js','/assets/app.js?v='+ver);
fs.writeFileSync(path.join(dist,'index.html'),indexHtml);
// v2.201226.25: Web Push khi thoát app + PWA manifest (iPhone thêm vào màn hình chính).
fs.copyFileSync(path.join(root,'src/sw.js'),path.join(dist,'sw.js'));
fs.copyFileSync(path.join(root,'src/manifest.webmanifest'),path.join(dist,'manifest.webmanifest'));
/* v5.281226.52 tối ưu bandwidth: nén sẵn Brotli mức 11/gzip 9
   một lần lúc build, server chỉ gửi file .br/.gz có sẵn.
   app.js 779KB -> khoảng 659KB Brotli, app.css 104KB -> 88KB;
   không tốn CPU nén lại mỗi lượt/mỗi lần khởi động. */
for(const rel of ['assets/app.js','assets/app.css','index.html']){
  const file=path.join(dist,rel);
  const buf=fs.readFileSync(file);
  fs.writeFileSync(file+'.br',zlib.brotliCompressSync(buf,{params:{
    [zlib.constants.BROTLI_PARAM_QUALITY]:11,
    [zlib.constants.BROTLI_PARAM_SIZE_HINT]:buf.length}}));
  fs.writeFileSync(file+'.gz',zlib.gzipSync(buf,{level:9}));
}
const index=indexHtml;
const refs=[...index.matchAll(/(?:href|src)="(?!https?:|data:|#)([^"]+)"/g)].map(m=>m[1].split(/[?#]/)[0]);
const missing=refs.filter(ref=>!fs.existsSync(path.join(dist,ref.replace(/^\//,''))));
if(missing.length){console.error('Thiếu file:',missing);process.exit(1);}
console.log('Build tĩnh xong:',cssFiles.length,'file CSS +',jsFiles.length,'file JS ghép thành assets/app.css và assets/app.js; publish tại dist/');
