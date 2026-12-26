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
function openCreate(){if(!isKho()){toast("err","Chỉ Kho tạo đơn được");return;}draft={file:null,job:null,changeAt:0,id:"kho-"+Date.now()+"-"+Math.random().toString(36).slice(2,8)};
var body='<div class="field"><label>Sản phẩm</label>'+productComboHTML({id:"vt464Prod",className:"weigh-prod",ariaLabel:"Sản phẩm tạo đơn",placeholder:"Gõ tên hoặc mã mẫu"})+'</div><div class="photo-box" id="photoBox" style="margin-bottom:10px"><div id="photoInner">'+ic("camera")+'<div>Chưa có ảnh cân</div><div class="proof-actions"><button type="button" class="btn tinted sm" id="photoCapture">'+ic("camera")+'Chụp ảnh cân</button></div></div></div><input type="file" id="photoCaptureInput" accept="image/*" capture="environment" hidden>'+fieldHTML(["kg","Số kg","text","","Ví dụ 1,5",1])+fieldHTML(["customerName","Tên khách hàng","text","","Tên khách hàng"])+fieldHTML(["customerPhone","SĐT","tel","","Số điện thoại"]);
openModal("Tạo đơn · Cân hàng","Chọn sản phẩm, chụp cân, rồi Tạo đơn",body,"Tạo đơn",save);unlockKg();}
document.addEventListener("change",function(e){var i=e.target;if(!draft||!i||i.id!=="photoCaptureInput"||!i.files||!i.files[0])return;draft.file=i.files[0];draft.changeAt=Date.now();draft.job=window.vitotLatestPhotoJob?window.vitotLatestPhotoJob("weigh"):null;var inner=document.getElementById("photoInner");if(inner)inner.innerHTML='<img class="proof-preview" src="'+URL.createObjectURL(draft.file)+'" alt="Ảnh cân"><div>Đã có ảnh cân</div><div class="proof-actions"><button type="button" class="btn tinted sm" id="photoCapture">'+ic("camera")+'Chụp lại</button></div>';});
function save(){if(busy||!draft)return;var p=document.getElementById("vt464Prod"),name=p?String(p.getAttribute("data-selected")||"").trim():"";if(!name){toast("err","Chọn sản phẩm từ gợi ý");return;}
var kgEl=document.getElementById("f_kg"),kg=Number(String(kgEl&&kgEl.value||"").replace(",","."));
var custName=String((document.getElementById("f_customerName")||{}).value||"").trim(),custPhone=String((document.getElementById("f_customerPhone")||{}).value||"").trim();
if(!(kg>0)){toast("err","Điền số kg");return;}
if(custPhone&&!/^[0-9+ ]{9,15}$/.test(custPhone)){toast("err","SĐT chưa đúng");return;}
busy=true;var ok=document.getElementById("modalOk");if(ok){ok.disabled=true;ok.textContent="Đang tạo đơn…";}
var pp=draft.file?(draft.job&&draft.job.promise?draft.job.promise:window.vitotDriveUpload(draft.file,"weigh",draft.id)):Promise.resolve({fileId:"",photoUrl:""});
pp.then(function(up){return window.vitotApiFetch("/api/legacy/kho/counter-orders",{clientRequestId:draft.id,name:name,code:p.getAttribute("data-code")||"",sampleCode:p.getAttribute("data-sample-code")||"",qty:kg,customerName:custName,customerPhone:custPhone,photoFileId:up.fileId,photoUrl:up.photoUrl});}).then(function(j){busy=false;closeModal();toast("ok","Đã tạo đơn POS "+(j.posOrderId||"")+" · "+String(j.qty).replace(".",",")+"kg");}).catch(function(e){busy=false;if(ok&&ok.isConnected){ok.disabled=false;ok.textContent="Tạo đơn";}toast("err",(e&&e.message)||"Chưa tạo được đơn, thử lại");});}
})();
