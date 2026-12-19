"use strict";
/* v52: bỏ tự động mở thứ 7/ngày tự mở. Admin bật/tắt đăng kí
   lịch trực tiếp; trạng thái lưu server, nhân viên đăng kí khi mở. */
(function(){
  state.schedAuto=false;
  delete state.schedAutoDate;
  if(typeof state.schedOpen!=="boolean")state.schedOpen=true;
  var loadedAt=0,loading=false;
  function adminLike(){
    return typeof isAdminLike==="function"?isAdminLike():state.dept==="admin";
  }
  function applyPolicy(p){
    if(p&&typeof p.open==="boolean"){
      state.schedOpen=p.open;
      state.schedAuto=false;
      delete state.schedAutoDate;
    }
  }
  function loadPolicy(force){
    if(loading||!window.vitotApiFetch
      ||!document.body.classList.contains("authed"))return;
    if(!force&&Date.now()-loadedAt<15000)return;
    loading=true;
    window.vitotApiFetch("/api/schedule-policy").then(function(j){
      loadedAt=Date.now();loading=false;
      var before=state.schedOpen;
      applyPolicy(j&&j.schedulePolicy);
      if(before!==state.schedOpen&&typeof renderScreen==="function")
        renderScreen({preserve:true});
    }).catch(function(){loading=false;});
  }
  window.vitotLoadSchedulePolicy=loadPolicy;
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(function(){loadPolicy(true);});
  schedBannerHTML=function(){
    loadPolicy(false);
    if(!adminLike())return "";
    var open=state.schedOpen!==false;
    var pend=(state.schedPending||[]).length;
    return '<div class="sched-banner'+(open?"":" locked")+'">'
      +'<div class="sb-main"><b>Đăng kí lịch '
      +(open?"đang mở":"đang khóa")+'</b>'
      +'<span>'+(open
        ?"Nhân viên đăng kí được ngay"
        :"Nhân viên chưa đăng kí được · Admin bật để mở")
      +(pend?" · "+pend+" yêu cầu đổi đang chờ duyệt":"")
      +'</span></div>'
      +'<div class="sched-ctl">'
      +'<span class="sched-auto"><span>'+(open?"Mở":"Khóa")+'</span>'
      +'<button type="button" class="sched-switch" '
      +'role="switch" aria-checked="'+open+'" '
      +'data-act="sched-toggle" '
      +'aria-label="Bật hoặc tắt đăng kí lịch">'
      +'<span class="tr"></span></button></span>'
      +'</div></div>';
  };
  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="sched-toggle"||kind==="sched-auto-toggle"){
      if(!adminLike()){
        toast("err","Đăng kí lịch đang khóa, liên hệ quản lí");
        return;
      }
      var next=state.schedOpen===false;
      var before=state.schedOpen;
      state.schedOpen=next;state.schedAuto=false;
      delete state.schedAutoDate;
      renderPreservingScroll();
      window.vitotApiFetch("/api/schedule-policy",{open:next})
      .then(function(j){
        applyPolicy(j&&j.schedulePolicy);loadedAt=Date.now();
        pushActivity(DEPTS[state.dept].user,
          next?"Mở đăng kí lịch":"Khóa đăng kí lịch",
          next?"Nhân viên đăng kí được ngay":"Admin đã khóa đăng kí lịch");
        toast(next?"ok":"err",next
          ?"Đã mở đăng kí lịch"
          :"Đã khóa đăng kí lịch");
        renderPreservingScroll();
      }).catch(function(err){
        state.schedOpen=before;
        toast("err",(err&&err.message)||"Chưa thực hiện được, đã báo Admin");
        renderPreservingScroll();
      });
      return;
    }
    return origHandleAct(kind,arg,label,el);
  };
  /* Snapshot cũ không được hồi sinh auto/ngày tự mở. */
  var origRenderScreen=renderScreen;
  renderScreen=function(opts){
    state.schedAuto=false;delete state.schedAutoDate;
    loadPolicy(false);
    return origRenderScreen(opts);
  };
  window.renderScreen=renderScreen;
})();
