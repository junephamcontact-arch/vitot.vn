"use strict";
/* ============================================================
   CHỐNG MÀN TRẮNG TOÀN HỆ THỐNG (v1.191226.21)
   Lớp cuối sau 0385-0391: sau khi các lớp dữ liệu đã chạy,
   màn nào thân vẫn trắng/trống oan thì hiện khung form mẫu
   + trạng thái rõ + nút Thử lại trên component demo sẵn có.
   Màn thiếu nguồn thật cũng hiện khung + trạng thái, không
   trắng im lặng. Dữ liệu thật về sau thì gỡ khung trạng thái.
   ============================================================ */
(function(){
  var timers=[];
  function bodyInfo(){
    var clone=content.cloneNode(true);
    clone.querySelectorAll(".page-head,.vt-src-bar,.vt-guard-panel")
      .forEach(function(el){el.remove();});
    var text=(clone.textContent||"").replace(/\s+/g," ").trim();
    var meaningful=text.replace(/Chưa kết nối dữ liệu/g,"")
      .replace(/Chưa có dữ liệu/g,"").replace(/—/g,"").trim();
    var panels=content.querySelectorAll(
      ".panel,.kpi,.vt-hr-host table,.set-panel,.func-panel").length;
    var rows=content.querySelectorAll(
      "table tbody tr:not(.vt-blank-row),.vt-data-row,.set-row,"
      +".vt-wf-row,.rows > *,.cards > *").length;
    var controls=content.querySelectorAll(
      "form,input,select,textarea,.filter-row,.toolbar").length;
    return {text:text,meaningful:meaningful,panels:panels,
      rows:rows,controls:controls};
  }
  function isBlank(){
    if(!document.body.classList.contains("authed"))return false;
    if(!content.querySelector(".page-head"))return false;
    var info=bodyInfo();
    if(info.rows>0&&info.meaningful.length>=60)return false;
    if(info.panels>0&&info.meaningful.length>=240)return false;
    if(info.controls>2&&info.meaningful.length>=160)return false;
    return info.meaningful.length<160||info.panels===0;
  }
  function removeGuard(){
    content.querySelectorAll(".vt-guard-panel")
      .forEach(function(el){el.remove();});
  }
  function fixHeader(){
    var src=content.querySelector(".vt-src-bar .vt-src-txt");
    var real=src&&/Dữ liệu thật/.test(src.textContent)
      &&!/chưa về/.test(src.textContent);
    var hr=content.querySelector(".vt-hr-host table tbody tr");
    if(!real&&!hr)return;
    content.querySelectorAll(".page-head p,.page-head .sub,.h-sub,.hero-sub,.src-tag")
      .forEach(function(el){
        if(/Chưa kết nối/.test(el.textContent))
          el.textContent="Dữ liệu thật đã cập nhật";
      });
  }
  function guard(){
    fixHeader();
    if(!isBlank()){removeGuard();return;}
    if(content.querySelector(".vt-guard-panel"))return;
    var h1=content.querySelector(".page-head h1");
    var title=h1?h1.textContent.trim():"Màn hình";
    var panel=document.createElement("section");
    panel.className="panel vt-guard-panel";
    panel.innerHTML='<div class="panel-head"><h3>'+esc(title)
      +'</h3><small>Khung form mẫu</small></div>'
      +'<div class="acc-body">'
      +'<p class="vt-data-note">Chưa có dữ liệu thật cho màn này '
      +'hoặc nguồn chưa trả lời. Khung form mẫu vẫn giữ nguyên; '
      +'bấm Thử lại để lấy dữ liệu từ nguồn đã kết nối.</p>'
      +'<button type="button" class="btn small primary" '
      +'data-vt-guard-retry="1">Thử lại</button></div>';
    content.appendChild(panel);
    var btn=panel.querySelector("[data-vt-guard-retry]");
    if(btn)btn.addEventListener("click",function(){
      btn.disabled=true;btn.textContent="Đang tải…";
      removeGuard();
      if(typeof window.vitotDataRefresh==="function")
        window.vitotDataRefresh();
      if(typeof window.vitotHrRefresh==="function")
        window.vitotHrRefresh();
      if(typeof window.vitotSettingsRefresh==="function")
        window.vitotSettingsRefresh();
      schedule();
    });
  }
  function schedule(){
    timers.forEach(clearTimeout);timers=[];
    [450,1600,4200].forEach(function(ms){
      timers.push(setTimeout(guard,ms));
    });
  }
  var prevRender=renderScreen;
  renderScreen=function(opts){
    var out=prevRender(opts);
    schedule();
    return out;
  };
  window.renderScreen=renderScreen;
  window.vitotGuardScreen=guard;
  if(window.MutationObserver){
    var pending=null;
    var obs=new MutationObserver(function(){
      if(pending)return;
      pending=setTimeout(function(){
        pending=null;
        fixHeader();
        if(!isBlank())removeGuard();
      },300);
    });
    obs.observe(content,{childList:true,subtree:true});
  }
})();
