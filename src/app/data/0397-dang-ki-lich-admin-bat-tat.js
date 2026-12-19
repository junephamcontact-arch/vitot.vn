"use strict";
/* v52: bỏ tự động mở thứ 7/ngày tự mở. Admin bật/tắt đăng kí
   lịch trực tiếp; trạng thái lưu server, nhân viên đăng kí khi mở.
   v54: Admin ấn khóa/mở là banner + trạng thái khóa ngay tại
   chỗ, không tải lại/render lại màn; lượt tải chính sách cũ
   đang chạy không được ghi đè trạng thái vừa ấn. */
(function(){
  state.schedAuto=false;
  delete state.schedAutoDate;
  if(typeof state.schedOpen!=="boolean")state.schedOpen=true;
  var loadedAt=0,loading=false,toggleSeq=0,saving=false;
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
  function paintScheduleButtons(open){
    document.querySelectorAll(
      'button[data-label="Đăng kí lịch tháng"]')
    .forEach(function(btn){
      btn.disabled=!open;
      btn.classList.toggle("vt-btn-disabled",!open);
      if(open){
        btn.removeAttribute("aria-disabled");
        btn.removeAttribute("title");
      }else{
        btn.setAttribute("aria-disabled","true");
        btn.title="Đăng kí lịch đang khóa";
      }
    });
  }
  window.vitotPaintScheduleButtons=paintScheduleButtons;
  function paintBanner(open,busy){
    paintScheduleButtons(open);
    document.querySelectorAll(".sched-banner").forEach(function(banner){
      banner.classList.toggle("locked",!open);
      banner.setAttribute("data-sched-open",open?"1":"0");
      var title=banner.querySelector("[data-sched-title]");
      if(title)title.textContent="Đăng kí lịch "
        +(open?"đang mở":"đang khóa");
      var sub=banner.querySelector("[data-sched-sub]");
      if(sub){
        var pend=(state.schedPending||[]).length;
        sub.textContent=(open
          ?"Nhân viên đăng kí được ngay"
          :"Nhân viên chưa đăng kí được · Admin bật để mở")
          +(pend?" · "+pend+" yêu cầu đổi đang chờ duyệt":"");
      }
      var label=banner.querySelector("[data-sched-label]");
      if(label)label.textContent=open?"Mở":"Khóa";
      var sw=banner.querySelector(".sched-switch");
      if(sw){
        sw.setAttribute("aria-checked",String(open));
        sw.setAttribute("aria-busy",busy?"true":"false");
        sw.disabled=!!busy;
      }
    });
  }
  function loadPolicy(force){
    if(loading||saving||!window.vitotApiFetch
      ||!document.body.classList.contains("authed"))return;
    if(!force&&Date.now()-loadedAt<15000)return;
    loading=true;
    var seq=toggleSeq;
    window.vitotApiFetch("/api/schedule-policy").then(function(j){
      loading=false;
      if(seq!==toggleSeq||saving)return;
      loadedAt=Date.now();
      var before=state.schedOpen;
      applyPolicy(j&&j.schedulePolicy);
      if(before!==state.schedOpen){
        paintBanner(state.schedOpen!==false,false);
        paintScheduleButtons(state.schedOpen!==false);
      }
    }).catch(function(){loading=false;});
  }
  window.vitotLoadSchedulePolicy=loadPolicy;
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(function(){loadPolicy(true);});
  schedBannerHTML=function(){
    loadPolicy(false);
    if(!adminLike())return "";
    var open=state.schedOpen!==false;
    var pend=(state.schedPending||[]).length;
    return '<div class="sched-banner'+(open?"":" locked")+'" '
      +'data-sched-open="'+(open?"1":"0")+'">'
      +'<div class="sb-main"><b data-sched-title>Đăng kí lịch '
      +(open?"đang mở":"đang khóa")+'</b>'
      +'<span data-sched-sub>'+(open
        ?"Nhân viên đăng kí được ngay"
        :"Nhân viên chưa đăng kí được · Admin bật để mở")
      +(pend?" · "+pend+" yêu cầu đổi đang chờ duyệt":"")
      +'</span></div>'
      +'<div class="sched-ctl">'
      +'<span class="sched-auto"><span data-sched-label>'
      +(open?"Mở":"Khóa")+'</span>'
      +'<button type="button" class="sched-switch" '
      +'role="switch" aria-checked="'+open+'" aria-busy="'+saving+'" '
      +(saving?"disabled ":"")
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
      if(saving)return;
      var next=state.schedOpen===false;
      var before=state.schedOpen;
      var seq=++toggleSeq;
      saving=true;loadedAt=Date.now();
      state.schedOpen=next;state.schedAuto=false;
      delete state.schedAutoDate;
      /* Khóa/mở ngay tại chỗ: chỉ sơn lại banner, giữ nguyên
         màn, cuộn, sidebar và mọi ô đang thao tác. */
      paintBanner(next,true);
      window.vitotApiFetch("/api/schedule-policy",{open:next})
      .then(function(j){
        if(seq!==toggleSeq)return;
        saving=false;
        applyPolicy(j&&j.schedulePolicy);loadedAt=Date.now();
        paintBanner(state.schedOpen!==false,false);
        pushActivity(DEPTS[state.dept].user,
          next?"Mở đăng kí lịch":"Khóa đăng kí lịch",
          next?"Nhân viên đăng kí được ngay":"Admin đã khóa đăng kí lịch");
        toast(next?"ok":"err",next
          ?"Đã mở đăng kí lịch"
          :"Đã khóa đăng kí lịch");
      }).catch(function(err){
        if(seq!==toggleSeq)return;
        saving=false;
        state.schedOpen=before;
        paintBanner(before!==false,false);
        toast("err",(err&&err.message)||"Chưa thực hiện được, đã báo Admin");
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
    var out=origRenderScreen(opts);
    paintScheduleButtons(state.schedOpen!==false);
    return out;
  };
  window.renderScreen=renderScreen;
})();
