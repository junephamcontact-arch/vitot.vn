import fs from 'node:fs';
import path from 'node:path';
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
fs.copyFileSync(path.join(root,'index.html'),path.join(dist,'index.html'));
// Ghép đúng thứ tự gốc để giữ cascade CSS, hoisting hàm và các lớp ghi đè JS.
const css=manifest.css.map(item=>{
  const text=fs.readFileSync(path.join(root,item.file),'utf8')
    .replace(/(?:\.\.\/)+assets\//g,'./');
  return '/* '+item.file+' */\n'+text+'\n';
}).join('\n');
fs.writeFileSync(path.join(dist,'assets/app.css'),css);
const jsFiles=['src/config/app-config.js',...manifest.js.map(item=>item.file)];
const js=jsFiles.map(file=>'/* '+file+' */\n'+fs.readFileSync(path.join(root,file),'utf8')+'\n').join('\n');
fs.writeFileSync(path.join(dist,'assets/app.js'),js);
const index=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const refs=[...index.matchAll(/(?:href|src)="(?!https?:|data:|#)([^"]+)"/g)].map(m=>m[1].split(/[?#]/)[0]);
const missing=refs.filter(ref=>!fs.existsSync(path.join(dist,ref)));
if(missing.length){console.error('Thiếu file:',missing);process.exit(1);}
console.log('Build tĩnh xong:',manifest.css.length,'file CSS +',jsFiles.length,'file JS ghép thành assets/app.css và assets/app.js; publish tại dist/');
