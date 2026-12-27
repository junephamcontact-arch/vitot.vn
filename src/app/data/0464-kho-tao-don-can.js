"use strict";
(function(){if(window.__vt464)return;window.__vt464=true;var draft=null,busy=false;
function isKho(){var u=window.VITOT_AUTH_USER||{};return u.dept==="kho"&&document.body.classList.contains("authed");}
/* Tạo đơn là chức năng RIÊNG của Kho (June chốt 26/12/2026):
   không đổi tên, không chặn, không chèn nút vào Phiếu cân. */
try{
  if(typeof def==="function")def("kho:tao-don",{sub:"Cân hàng tại quầy · tạo đơn chờ thu ngân trên POS",src:"demo",custom:"khoCounterOrder"});
  if(typeof TITLES!=="undefined")TITLES["kho:tao-don"]="Tạo đơn";
  if(typeof CUSTOM!=="undefined")CUSTOM.khoCounterOrder=function(){
    if(!isKho())return '<div class="panel"><div class="empty"><b>Chỉ Kho tạo đơn được</b></div></div>';
    return '<div class="panel"><div class="panel-head"><h3>Tạo đơn cân tại quầy</h3></div>'
      +'<p>Chọn sản phẩm, chụp ảnh cân lấy số kg, đơn chờ thu ngân sẽ được tạo trên POS.</p>'
      +'<div class="row-actions"><button type="button" class="btn primary sm" data-vt464-open>'
      +ic("plus","sm")+'<span class="btn-label">Tạo đơn</span></button></div></div>';
  };
  if(typeof DEPTS!=="undefined"&&DEPTS.kho&&(DEPTS.kho.groups||[])[0]){
    var items=DEPTS.kho.groups[0][1]||[];
    if(!items.some(function(x){return x[0]==="tao-don";}))
      items.push(["tao-don","Tạo đơn","plus"]);
  }
}catch(e){}
function addHeaderButton(){
  if(!isKho())return;
  /* June 26/12/2026: thẻ/nút phiếu chờ cân giữ tên Phiếu cân như cũ;
     header chỉ đúng một nút Tạo đơn riêng. */
  document.querySelectorAll('.vt452-home-grid .func-btn[data-act="kho450-open"][data-arg="phieu-can"] .vt452-home-label')
    .forEach(function(lb){if(lb.textContent!=="Phiếu cân")lb.textContent="Phiếu cân";});
  document.querySelectorAll("[data-vt452-head],[data-vt452-mbar]").forEach(function(head){
    /* June 26/12/2026: header Kho chỉ để một nút Tạo đơn;
       bỏ nút Phiếu cân + Tạo phiếu nhập ở header, giữ chức năng nơi khác. */
    head.querySelectorAll(".vt452-head-weigh,.vt452-head-new").forEach(function(x){x.remove();});
    var dup=head.querySelectorAll("[data-vt464-open]");
    dup.forEach(function(x,i){if(i>0)x.remove();});
    if(dup.length)return;
    var b=document.createElement("button");
    b.type="button";b.className="btn primary vt464-head-new";
    b.setAttribute("data-vt464-open","1");
    b.innerHTML=ic("plus","sm")+'<span class="btn-label">Tạo đơn</span>';
    head.appendChild(b);
  });
}
var headTimer=0;
new MutationObserver(function(){clearTimeout(headTimer);headTimer=setTimeout(addHeaderButton,40);})
  .observe(document.documentElement,{childList:true,subtree:true});
setTimeout(addHeaderButton,300);
document.addEventListener("click",function(e){
  if(!e.target.closest)return;
  var b=e.target.closest("[data-vt464-open]");
  if(b){e.preventDefault();e.stopPropagation();openCreate();}
},true);
function unlockKg(){var el=document.getElementById("f_kg");var t=(document.getElementById("modalTitle")||{}).textContent||"";if(!el||!/Tạo đơn/.test(t))return;el.readOnly=false;el.removeAttribute("readonly");el.type="text";el.setAttribute("inputmode","decimal");el.setAttribute("pattern","[0-9]*[,.]?[0-9]*");el.setAttribute("autocomplete","off");el.placeholder="Ví dụ 1,5";el.title="Điền số kg, ví dụ 1,5";}
["click","focusin","touchstart"].forEach(function(ev){document.addEventListener(ev,function(e){if(e.target&&e.target.id==="f_kg")unlockKg();});});
function esc464(x){return String(x==null?"":x).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function options464(id,label,items,value){return '<div class="field" style="flex:1 1 150px;min-width:0"><label>'+label+'</label><select id="'+id+'" style="width:100%;min-height:40px;border:1px solid var(--line,#d8e2d8);border-radius:10px;padding:8px 10px;background:#fff;color:inherit">'+items.map(function(x){return '<option value="'+esc464(x.id)+'"'+(String(x.id)===String(value)?' selected':'')+'>'+esc464(x.name)+'</option>';}).join("")+'</select></div>';}
function fillOptions464(j){var t=document.getElementById("vt464OrderType"),src=document.getElementById("vt464Source"),wh=document.getElementById("vt464Warehouse");if(!t||!src||!wh||!j)return;var d=j.defaults||{};t.innerHTML=(j.orderTypes||[]).map(function(x){return '<option value="'+esc464(x.id)+'"'+(x.id===(d.orderType||"counter")?' selected':'')+'>'+esc464(x.name)+'</option>';}).join("");src.innerHTML=(j.sources||[]).map(function(x){return '<option value="'+esc464(x.id)+'"'+(String(x.id)===String(d.sourceId||"")?' selected':'')+'>'+esc464(x.name)+'</option>';}).join("");wh.innerHTML=(j.warehouses||[]).map(function(x){return '<option value="'+esc464(x.id)+'"'+(String(x.id)===String(d.warehouseId||"")?' selected':'')+'>'+esc464(x.name)+'</option>';}).join("");}
var counterCache464={rows:[],at:0,loading:null};
window.vitotKhoCounterOrdersToday=function(){return counterCache464.rows||[];};
window.vitotKhoCounterOrdersRefresh=function(force){
  if(!isKho()||!window.vitotApiFetch)return Promise.resolve(counterCache464.rows||[]);
  if(counterCache464.loading)return counterCache464.loading;
  if(!force&&counterCache464.at&&Date.now()-counterCache464.at<30000)return Promise.resolve(counterCache464.rows||[]);
  counterCache464.loading=window.vitotApiFetch("/api/legacy/kho/counter-orders?today=1").then(function(j){
    counterCache464.rows=(j&&j.rows)||[];counterCache464.at=Date.now();return counterCache464.rows;
  }).catch(function(){return counterCache464.rows||[];}).then(function(rows){counterCache464.loading=null;return rows;});
  return counterCache464.loading;
};
function loadOptions464(){if(window.vitotApiFetch)window.vitotApiFetch("/api/legacy/kho/counter-order-options").then(fillOptions464).catch(function(){});}
function updateUnit464(){var p=document.getElementById("vt464Prod"),u=document.getElementById("vt464Unit");if(!p||!u)return;var unit=p.getAttribute("data-unit")||"";u.textContent=unit?("Đơn vị tính: "+unit+(unit.toLowerCase()==="kg"?" · nhập kg lẻ được":" · POS bán theo đơn vị nguyên")):"Chọn sản phẩm để xem đơn vị tính";}
["click","change","input","focusin"].forEach(function(ev){document.addEventListener(ev,function(){setTimeout(updateUnit464,60);});});
function openCreate(){if(!isKho()){toast("err","Chỉ Kho tạo đơn được");return;}draft={file:null,job:null,changeAt:0,id:"kho-"+Date.now()+"-"+Math.random().toString(36).slice(2,8)};
var body='<div style="display:flex;gap:10px;flex-wrap:wrap">'+options464("vt464OrderType","Loại đơn",[{id:"counter",name:"Bán tại quầy"},{id:"online",name:"Online"}],"counter")+options464("vt464Source","Nguồn đơn",[{id:"",name:"Store 01"}],"")+options464("vt464Warehouse","Kho",[{id:"",name:"Hà Nội - 263 Hoàng Văn Thái"}],"")+'</div><div class="field"><label>Sản phẩm</label>'+productComboHTML({id:"vt464Prod",className:"weigh-prod",ariaLabel:"Sản phẩm tạo đơn",placeholder:"Gõ tên hoặc mã mẫu"})+'<div id="vt464Unit" style="margin-top:6px;color:#52665a;font-size:13px">Chọn sản phẩm để xem đơn vị tính</div></div><div class="photo-box" id="photoBox" style="margin-bottom:10px"><div id="photoInner">'+ic("camera")+'<div>Chưa có ảnh cân</div><div class="proof-actions"><button type="button" class="btn tinted sm" id="photoCapture">'+ic("camera")+'Chụp ảnh cân</button></div></div></div><input type="file" id="photoCaptureInput" accept="image/*" capture="environment" hidden>'+fieldHTML(["kg","Số kg","text","","Ví dụ 1,5",1])+fieldHTML(["customerName","Tên khách hàng","text","","Tên khách hàng"])+fieldHTML(["customerPhone","SĐT","tel","","Số điện thoại"]);
openModal("Tạo đơn · Cân hàng","Chọn sản phẩm, chụp cân, rồi Tạo đơn",body,"Tạo đơn",save);unlockKg();loadOptions464();updateUnit464();}
document.addEventListener("change",function(e){var i=e.target;if(!draft||!i||i.id!=="photoCaptureInput"||!i.files||!i.files[0])return;draft.file=i.files[0];draft.changeAt=Date.now();draft.job=window.vitotLatestPhotoJob?window.vitotLatestPhotoJob("weigh"):null;var inner=document.getElementById("photoInner");if(inner)inner.innerHTML='<img class="proof-preview" src="'+URL.createObjectURL(draft.file)+'" alt="Ảnh cân"><div>Đã có ảnh cân</div><div class="proof-actions"><button type="button" class="btn tinted sm" id="photoCapture">'+ic("camera")+'Chụp lại</button></div>';});
function save(){if(busy||!draft)return;var p=document.getElementById("vt464Prod"),name=p?String(p.getAttribute("data-selected")||"").trim():"";if(!name){toast("err","Chọn sản phẩm từ gợi ý");return;}
var kgEl=document.getElementById("f_kg"),kg=Number(String(kgEl&&kgEl.value||"").replace(",","."));
var orderType=(document.getElementById("vt464OrderType")||{}).value||"counter",srcEl=document.getElementById("vt464Source"),whEl=document.getElementById("vt464Warehouse"),orderSourceId=(srcEl||{}).value||"",warehouseId=(whEl||{}).value||"",orderSourceName=srcEl&&srcEl.selectedOptions&&srcEl.selectedOptions[0]?srcEl.selectedOptions[0].textContent:"",warehouseName=whEl&&whEl.selectedOptions&&whEl.selectedOptions[0]?whEl.selectedOptions[0].textContent:"",unit=p.getAttribute("data-unit")||"";var custName=String((document.getElementById("f_customerName")||{}).value||"").trim(),custPhone=String((document.getElementById("f_customerPhone")||{}).value||"").trim();
if(!(kg>0)){toast("err","Điền số kg");return;}
if(custPhone&&!/^[0-9+ ]{9,15}$/.test(custPhone)){toast("err","SĐT chưa đúng");return;}
busy=true;var ok=document.getElementById("modalOk");if(ok){ok.disabled=true;ok.textContent="Đang tạo đơn…";}
var pp=draft.file?(draft.job&&draft.job.promise?draft.job.promise:window.vitotDriveUpload(draft.file,"weigh",draft.id)):Promise.resolve({fileId:"",photoUrl:""});
pp.then(function(up){return window.vitotApiFetch("/api/legacy/kho/counter-orders",{clientRequestId:draft.id,name:name,code:p.getAttribute("data-code")||"",sampleCode:p.getAttribute("data-sample-code")||"",qty:kg,orderType:orderType,receivedAtShop:orderType!=="online",orderSourceId:orderSourceId,warehouseId:warehouseId,customerName:custName,customerPhone:custPhone,orderSourceName:orderSourceName,warehouseName:warehouseName,unit:unit,photoFileId:up.fileId,photoUrl:up.photoUrl});}).then(function(j){busy=false;counterCache464.at=0;window.vitotKhoCounterOrdersRefresh(true);var code=j.posOrderId||"";if(j.driveSaved){closeModal();toast("ok","Đã tạo đơn POS "+code+" · "+String(j.qty).replace(".",",")+"kg · Đã lưu lịch sử Drive");}else{if(ok&&ok.isConnected){ok.disabled=false;ok.textContent="Lưu lại lịch sử";}toast("err","Đã tạo đơn POS "+code+" nhưng chưa lưu lịch sử Drive · bấm Lưu lại lịch sử, không tạo đơn mới");}}).catch(function(e){busy=false;if(ok&&ok.isConnected){ok.disabled=false;ok.textContent="Tạo đơn";}toast("err",(e&&e.message)||"Chưa tạo được đơn, thử lại");});}
})();
