"use strict";
/* v57 ĐVT tính lưu Neon Kho + Kho nhập mặc định POS + bỏ Mức tồn tối thiểu.
   Không xóa/sửa dữ liệu tồn thật; chỉ bỏ cấu hình/cảnh báo/hiển thị liên quan. */
(function(){
  var DEFAULT_WH="Hà Nội - 263 Hoàng Văn Thái, Thanh Xuân";
  if(typeof FORMS!=="undefined") delete FORMS["kho-min"];
  if(typeof state!=="undefined"){
    state.khoDefaultWarehouse=state.khoDefaultWarehouse||DEFAULT_WH;
    state.khoWarehouses=state.khoWarehouses&&state.khoWarehouses.length
      ?state.khoWarehouses:[DEFAULT_WH];
  }
  function units(){ return (state.khoSettings&&state.khoSettings.units)||[]; }
  function paintUnits(){
    document.querySelectorAll("[data-vt-units]").forEach(function(box){
      if(box._vtUnits===units().join("|")) return;
      box._vtUnits=units().join("|");
      box.innerHTML=units().map(function(u,i){
        var n=("0"+(i+1)).slice(-2);
        return '<div class="vt-unit-item"><div class="vt-unit-item-main">'
          +'<b>'+esc(u)+'</b><span>Đơn vị #'+n+'</span></div>'
          +'<button type="button" class="vt-unit-menu-btn" data-vt-unit-menu'
          +' aria-label="Thao tác ĐVT '+esc(u)+'" aria-haspopup="menu">···</button>'
          +'<div class="vt-unit-menu" role="menu" hidden>'
          +'<button type="button" data-vt-unit-edit="'+esc(u)+'">Sửa</button>'
          +'<button type="button" class="danger" data-vt-unit-del="'+esc(u)+'">Xóa</button>'
          +'</div></div>';
      }).join("")||'<span class="vt-unit-empty">Chưa tải được ĐVT tính từ Neon Kho</span>';
      document.querySelectorAll("[data-vt-units-count]").forEach(function(b){
        b.textContent=units().length+" đơn vị"; });
    });
  }
  function cleanupMin(){
    document.querySelectorAll(".row,.set-sub,.card,.dt-row,tr").forEach(function(el){
      var t=(el.textContent||"").trim();
      if(/Mức tồn tối thiểu|dưới tồn tối thiểu|dưới mức tối thiểu|Dưới mức tối thiểu/.test(t)
        &&!/Hợp đồng/.test(t)) el.remove();
    });
    document.querySelectorAll(".pill,.badge").forEach(function(el){
      if(/dưới tồn tối thiểu|dưới mức/i.test(el.textContent||"")) el.remove();
    });
  }
  function applyUnits(list){
    if(!Array.isArray(list)||!list.length) return;
    state.khoSettings=state.khoSettings||{};
    state.khoSettings.units=list.slice();
    document.querySelectorAll("[data-vt-units]").forEach(function(b){ b._vtUnits=""; });
    paintUnits();
  }
  var loaded=false;
  function loadConfig(force){
    if(loaded&&!force) { paintUnits(); return Promise.resolve(); }
    var okCount=0;
    return Promise.all([
      fetch("/api/legacy/kho/units-config",{credentials:"same-origin",headers:window.vitotActivityHeaders?window.vitotActivityHeaders():{}})
        .then(function(r){return r.json();}).then(function(d){
          if(d&&(d.units||d.defaultWarehouse))okCount++;
          if(d&&d.units) applyUnits(d.units);
          if(d&&d.defaultWarehouse) state.khoDefaultWarehouse=d.defaultWarehouse;
        }).catch(function(){}),
      fetch("/api/legacy/kho/warehouses",{credentials:"same-origin",headers:window.vitotActivityHeaders?window.vitotActivityHeaders():{}})
        .then(function(r){return r.json();}).then(function(d){
          if(d&&(d.warehouses||d.defaultWarehouse))okCount++;
          if(d&&d.warehouses&&d.warehouses.length) state.khoWarehouses=d.warehouses;
          if(d&&d.defaultWarehouse) state.khoDefaultWarehouse=d.defaultWarehouse;
        }).catch(function(){})
    ]).then(function(){ if(okCount)loaded=true; });
  }
  window.vitotLoadKhoConfig=loadConfig;
  function saveUnit(action,payload,done){
    fetch("/api/legacy/kho/units-config",{method:"POST",credentials:"same-origin",
      headers:Object.assign({"Content-Type":"application/json"},window.vitotActivityHeaders?window.vitotActivityHeaders():{}),
      body:JSON.stringify(Object.assign({action:action},payload))})
    .then(function(r){return r.json().then(function(d){
      if(!r.ok||d.error) throw new Error(d.error||"Chưa lưu được ĐVT tính"); return d;});})
    .then(function(d){ applyUnits(d.units); if(done)done(d); })
    .catch(function(e){ toast("err",e.message||"Chưa lưu được ĐVT tính vào Neon Kho"); });
  }
  function unitModal(mode,oldName){
    var title=mode==="add"?"Thêm ĐVT tính":"Sửa ĐVT tính";
    openModal(title,"Lưu vào Neon Kho · nhập hàng chọn từ danh sách này",
      '<div class="field"><label for="vtUnitName">ĐVT tính</label>'
      +'<input id="vtUnitName" value="'+esc(oldName||"")+'" placeholder="Ví dụ: kg, con, hộp" maxlength="40"></div>',
      mode==="add"?"Thêm ĐVT":"Lưu ĐVT",function(){
        var name=($("vtUnitName")||{}).value||"";
        name=name.trim().replace(/\s+/g," ");
        if(!name){ toast("err","Nhập tên ĐVT tính"); return false; }
        saveUnit(mode==="add"?"add":"update",
          mode==="add"?{name:name}:{oldName:oldName,name:name},function(){
            closeModal(); toast("ok","Đã lưu ĐVT tính “"+name+"” vào Neon Kho");
          });
        return false;
      });
    setTimeout(function(){var i=$("vtUnitName"); if(i){i.focus();i.select();}},30);
  }
  document.addEventListener("click",function(ev){
    var add=ev.target.closest&&ev.target.closest('[data-act="vt-unit-add"]');
    if(add){ ev.preventDefault(); ev.stopPropagation(); unitModal("add",""); return; }
    var menuBtn=ev.target.closest&&ev.target.closest("[data-vt-unit-menu]");
    if(menuBtn){
      ev.preventDefault();
      var menu=menuBtn.parentElement.querySelector(".vt-unit-menu");
      var wasHidden=!menu||menu.hidden;
      document.querySelectorAll(".vt-unit-menu").forEach(function(m){ m.hidden=true; });
      if(menu) menu.hidden=!wasHidden;
      return;
    }
    if(!(ev.target.closest&&ev.target.closest(".vt-unit-menu")))
      document.querySelectorAll(".vt-unit-menu").forEach(function(m){ m.hidden=true; });
    var addInline=ev.target.closest&&ev.target.closest("[data-vt-unit-add-inline]");
    if(addInline){
      ev.preventDefault();
      var box=addInline.closest("[data-vt-unit-addbox]");
      var input=box&&box.querySelector("[data-vt-unit-new]");
      var newName=input?input.value.trim().replace(/\s+/g," "):"";
      if(!newName){ toast("err","Nhập tên đơn vị tính"); if(input)input.focus(); return; }
      addInline.disabled=true;
      saveUnit("add",{name:newName},function(){
        addInline.disabled=false;
        if(input) input.value="";
        toast("ok","Đã thêm đơn vị tính \u201c"+newName+"\u201d");
      });
      setTimeout(function(){ addInline.disabled=false; },4000);
      return;
    }
    var ed=ev.target.closest&&ev.target.closest("[data-vt-unit-edit]");
    if(ed){ ev.preventDefault(); unitModal("update",ed.getAttribute("data-vt-unit-edit")); return; }
    var del=ev.target.closest&&ev.target.closest("[data-vt-unit-del]");
    if(del){
      ev.preventDefault();
      var name=del.getAttribute("data-vt-unit-del");
      openModal("Xóa ĐVT tính “"+name+"”?",
        "Chỉ xóa khỏi danh sách chọn khi nhập hàng · phiếu và tồn cũ giữ nguyên",
        '<p class="report-note">ĐVT này sẽ không còn trong ô chọn ĐVT tính. Dữ liệu tồn thật không bị xóa.</p>',
        "Xóa ĐVT",function(){
          saveUnit("delete",{name:name,confirm:true},function(){
            closeModal(); toast("ok","Đã xóa ĐVT tính “"+name+"” khỏi danh sách");
          });
          return false;
        });
    }
  },true);
  /* Form ĐVT cũ và form tồn tối thiểu không còn đường mở. */
  var prevHandle=typeof handleAct==="function"?handleAct:null;
  if(prevHandle){
    handleAct=function(act,arg,el){
      if(act==="form:kho-unit"){ unitModal("add",""); return; }
      if(act==="form:kho-min"){ toast("info","Mức tồn tối thiểu đã bỏ khỏi cấu hình"); return; }
      return prevHandle.apply(this,arguments);
    };
  }
  document.addEventListener("keydown",function(ev){
    if(ev.key!=="Enter") return;
    var input=ev.target.closest&&ev.target.closest("[data-vt-unit-new]");
    if(!input) return;
    ev.preventDefault();
    var btn=input.closest("[data-vt-unit-addbox]")
      .querySelector("[data-vt-unit-add-inline]");
    if(btn) btn.click();
  });
  var timer=0;
  new MutationObserver(function(){
    clearTimeout(timer);
    timer=setTimeout(function(){ paintUnits(); cleanupMin(); },30);
  }).observe(document.documentElement,{childList:true,subtree:true});
  /* v106: cấu hình Kho chỉ nạp lúc boot cho Kho/Admin/Giám đốc/
     Quản trị; bộ phận khác mở màn Kho/Cài đặt nghiệp vụ mới nạp
     qua vitotLoadKhoConfig như cũ, không kéo Neon Kho chéo. */
  function bootConfig106(){
    paintUnits(); cleanupMin();
    var u=window.VITOT_AUTH_USER||{};
    var d=String(u.dept||(typeof state!=="undefined"&&state.dept)||"");
    if(["kho","admin","giamdoc","quantri"].indexOf(d)>=0
        ||(typeof state!=="undefined"
          &&["kho","admin","giamdoc","quantri"].indexOf(state.dept)>=0))
      loadConfig(false);
  }
  document.addEventListener("DOMContentLoaded",bootConfig106);
  setTimeout(bootConfig106,800);
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(bootConfig106);
})();
