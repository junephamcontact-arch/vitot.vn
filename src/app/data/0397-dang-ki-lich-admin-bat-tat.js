"use strict";
/* v2.221226.10 (June chốt 22/12/2026): mặc định không cần công
   tắc bật/tắt đăng kí lịch. Gỡ banner/công tắc khỏi mọi màn,
   đăng kí lịch luôn mở; trạng thái khóa cũ (client snapshot hay
   máy chủ) không còn hiệu lực. Không thêm cài đặt thay thế,
   không đổi lịch đã đăng kí. Máy chủ cũng luôn mở (schedulePolicy
   / scheduleWindowState) nên client cũ chưa tải lại vẫn ghi được. */
(function(){
  state.schedOpen=true;
  state.schedAuto=false;
  delete state.schedAutoDate;
  function paintScheduleButtons(){
    document.querySelectorAll(
      'button[data-label="Đăng kí lịch tháng"]')
    .forEach(function(btn){
      btn.disabled=false;
      btn.classList.remove("vt-btn-disabled");
      btn.removeAttribute("aria-disabled");
      if(btn.title==="Đăng kí lịch đang khóa")btn.removeAttribute("title");
    });
  }
  window.vitotPaintScheduleButtons=paintScheduleButtons;
  var SCHED_EDIT_SEL='[data-work-form],[data-sale-shift],'
    +'[data-sale-shift-custom],[data-act="reg-bulk"],'
    +'[data-act="common-att-tomorrow"],#shiftFrom,#shiftTo';
  /* Chỉ gỡ trạng thái khóa do bản cũ sơn lên; không tự bật ô bị
     disabled vì lí do nghiệp vụ khác. */
  function paintScheduleControls(){
    state.schedOpen=true;
    paintScheduleButtons();
    document.body.classList.remove("sched-locked");
    document.querySelectorAll(SCHED_EDIT_SEL).forEach(function(el){
      if(el.getAttribute("data-sched-was-enabled")==="1"){
        el.disabled=false;
        el.classList.remove("vt-btn-disabled");
        el.removeAttribute("aria-disabled");
        if(el.title==="Đăng kí lịch đang khóa")el.removeAttribute("title");
        el.removeAttribute("data-sched-was-enabled");
      }
    });
    /* Banner/công tắc còn sót từ DOM bản cũ thì gỡ hẳn. */
    document.querySelectorAll(".sched-banner,.sched-switch")
      .forEach(function(el){el.remove();});
  }
  window.vitotPaintScheduleControls=paintScheduleControls;
  /* Không còn hỏi chính sách khóa/mở: luôn mở. Giữ tên hàm để
     realtime/các lớp cũ gọi không lỗi. */
  window.vitotLoadSchedulePolicy=function(){paintScheduleControls();};
  /* Không banner, không công tắc trên bất kỳ màn nào. */
  schedBannerHTML=function(){return "";};
  /* Nút công tắc sót từ bản cũ (chưa tải lại) bấm vào không làm
     gì, không khóa được lịch nữa. */
  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="sched-toggle"||kind==="sched-auto-toggle"){
      state.schedOpen=true;
      paintScheduleControls();
      return;
    }
    return origHandleAct(kind,arg,label,el);
  };
  var origRenderScreen=renderScreen;
  renderScreen=function(opts){
    state.schedOpen=true;
    state.schedAuto=false;delete state.schedAutoDate;
    var out=origRenderScreen(opts);
    paintScheduleControls();
    return out;
  };
  window.renderScreen=renderScreen;
})();
