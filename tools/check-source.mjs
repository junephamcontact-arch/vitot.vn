import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root=process.cwd();
const manifest=JSON.parse(fs.readFileSync(path.join(root,'docs/source-manifest.json'),'utf8'));
const files=['index.html','src/config/app-config.js',...manifest.css.map(x=>x.file),'src/styles/layout/0050-dang-nhap-that-app-that.css',...manifest.js.map(x=>x.file),'src/app/auth/0384-dang-nhap-that-phan-quyen-route.js'];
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
if(errors)process.exit(1);
console.log('Kiểm tra xong:',files.length,'file nguồn, không thiếu, JS đúng cú pháp,',b64Files.length,'ảnh .b64 giải mã được.');
