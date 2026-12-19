import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root=process.cwd();
const dist=path.join(root,'dist');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'docs/source-manifest.json'),'utf8'));
fs.rmSync(dist,{recursive:true,force:true});
fs.mkdirSync(path.join(dist,'assets'),{recursive:true});
// Ảnh trong source lưu dạng .b64 (text UTF-8 để đẩy GitHub); build giải mã
// về đúng đường dẫn ảnh gốc trong dist/assets (bỏ đuôi .b64).
const copyAssets=(srcDir,dstDir)=>{
  fs.mkdirSync(dstDir,{recursive:true});
  for(const entry of fs.readdirSync(srcDir,{withFileTypes:true})){
    const src=path.join(srcDir,entry.name);
    if(entry.isDirectory()){copyAssets(src,path.join(dstDir,entry.name));continue;}
    if(entry.name.endsWith('.b64')){
      const dst=path.join(dstDir,entry.name.slice(0,-4));
      fs.writeFileSync(dst,Buffer.from(fs.readFileSync(src,'utf8'),'base64'));
    }else{
      fs.copyFileSync(src,path.join(dstDir,entry.name));
    }
  }
};
copyAssets(path.join(root,'assets'),path.join(dist,'assets'));
let indexHtml=fs.readFileSync(path.join(root,'index.html'),'utf8');
// Ghép đúng thứ tự gốc để giữ cascade CSS, hoisting hàm và các lớp ghi đè JS.
const css=[...manifest.css.map(item=>item.file),'src/styles/layout/0050-dang-nhap-that-app-that.css','src/styles/layout/0051-trang-thai-trong-chua-ket-noi.css','src/styles/layout/0052-ket-noi-dong-bo-admin.css','src/styles/layout/0053-man-hinh-dang-tai.css','src/styles/layout/0054-lop-du-lieu-trung-tam.css','src/styles/layout/0055-chuan-demo-khong-tran-khong-chu-doc.css'].map(file=>{
  const item={file};
  const text=fs.readFileSync(path.join(root,item.file),'utf8')
    .replace(/(?:\.\.\/)+assets\//g,'./');
  return '/* '+item.file+' */\n'+text+'\n';
}).join('\n');
fs.writeFileSync(path.join(dist,'assets/app.css'),css);
const jsFiles=['src/config/app-config.js',...manifest.js.map(item=>item.file),'src/app/auth/0384-dang-nhap-that-phan-quyen-route.js','src/app/data/0385-trang-thai-trong-chua-ket-noi.js','src/app/data/0386-ket-noi-dong-bo-admin.js','src/app/data/0387-man-hinh-dang-tai-cap-nhat.js','src/app/data/0388-lop-du-lieu-trung-tam.js','src/app/data/0389-chuc-nang-that-lien-bo-phan.js','src/app/data/0390-cai-dat-he-thong-chuan-demo.js','src/app/data/0391-hcns-chuan-demo.js','src/app/data/0392-chong-man-trang.js','src/app/data/0393-chuan-demo-bang-cuon-ngang.js'];
const js=jsFiles.map(file=>'/* '+file+' */\n'+fs.readFileSync(path.join(root,file),'utf8')+'\n').join('\n');
fs.writeFileSync(path.join(dist,'assets/app.js'),js);
const ver=crypto.createHash('sha256').update(css).update(js).digest('hex').slice(0,12);
indexHtml=indexHtml.replace('/assets/app.css','/assets/app.css?v='+ver).replace('/assets/app.js','/assets/app.js?v='+ver);
fs.writeFileSync(path.join(dist,'index.html'),indexHtml);
const index=indexHtml;
const refs=[...index.matchAll(/(?:href|src)="(?!https?:|data:|#)([^"]+)"/g)].map(m=>m[1].split(/[?#]/)[0]);
const missing=refs.filter(ref=>!fs.existsSync(path.join(dist,ref.replace(/^\//,''))));
if(missing.length){console.error('Thiếu file:',missing);process.exit(1);}
console.log('Build tĩnh xong:',(manifest.css.length+5),'file CSS +',jsFiles.length,'file JS ghép thành assets/app.css và assets/app.js; publish tại dist/');
