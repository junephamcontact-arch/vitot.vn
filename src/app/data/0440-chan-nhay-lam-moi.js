"use strict";
/* ============================================================
   v2.201226.33 — CHẶN NHÁY LÀM MỚI TOÀN APP
   June 20/12/2026: màn hình lúc nào cũng nháy làm mới.

   Nguyên nhân: nhiều nguồn nền (realtime delta, poll phiếu
   cân/thông báo/chấm công/online, tải lại dữ liệu) gọi
   renderScreen({preserve:true}) vô điều kiện kể cả dữ liệu
   không đổi; mỗi lượt thay toàn bộ DOM #content + sidebar,
   biểu đồ/ảnh vẽ lại, cuộn/focus bị khôi phục — mắt thấy nháy.

   Lớp này là chốt cuối dùng chung:
   - Dữ liệu không đổi đã bị chặn ở nguồn (0394 so chữ ký
     dataset/workflow/settings, 0418/0425 so chữ ký poll).
   - Vẽ lại nền cùng màn được gộp (coalesce): tối đa 1 lượt
     trong 1,2 giây, nhiều lượt dồn thành một lượt cuối.
   - Đang mở hộp thoại hoặc đang gõ trong ô nhập: hoãn vẽ lại
     nền tới khi đóng hộp/rời ô, không giật màn dưới tay.
   - Thao tác của người dùng (bấm/gõ trong 1 giây) và chuyển
     màn vẽ ngay như cũ, không thêm độ trễ cảm nhận.
   - Nội dung/sidebar/tabbar giống hệt lần vẽ trước bị bỏ qua
     ngay ở lõi render (0086 so chuỗi HTML), không thay DOM.
   ============================================================ */
(function(){
  var THROTTLE_MS=1200, GESTURE_MS=1000;
  var lastGestureAt=0, lastRenderAt=0, lastKey="";
  var pendingOpts=null, pendingTimer=null;
  var diag={executed:0,coalesced:0,deferred:0,navSkipped:0};
  window.__vtNoFlickerDiag=diag;

  ["pointerdown","keydown","click","touchstart"].forEach(function(ev){
    document.addEventListener(ev,function(){
      lastGestureAt=Date.now();
    },true);
  });

  function screenKey(){
    try{
      return (typeof state!=="undefined")
        ?String(state.dept||"")+":"+String(state.screen||""):"";
    }catch(e){return "";}
  }
  function modalOpen(){
    return !!document.querySelector("#scrim.on");
  }
  function typing(){
    var a=document.activeElement;
    if(!a||a===document.body)return false;
    var tag=String(a.tagName||"").toUpperCase();
    if(tag!=="INPUT"&&tag!=="TEXTAREA"&&tag!=="SELECT"
        &&!a.isContentEditable)return false;
    var content=document.getElementById("content");
    return !!(content&&content.contains(a));
  }
  function blocked(){
    return modalOpen()||typing();
  }

  var origRenderScreen=(typeof renderScreen==="function")
    ?renderScreen:null;
  function execute(opts,force){
    if(force)window.__vtForceNextRender=true;
    lastRenderAt=Date.now();
    lastKey=screenKey();
    diag.executed++;
    return origRenderScreen(opts);
  }
  function flushPending(){
    if(pendingTimer){clearTimeout(pendingTimer);pendingTimer=null;}
    if(!pendingOpts)return;
    if(blocked()){
      pendingTimer=setTimeout(flushPending,400);
      return;
    }
    var opts=pendingOpts; pendingOpts=null;
    /* Màn đã đổi trong lúc chờ: lượt chờ thuộc màn cũ, bỏ. */
    if(screenKey()!==lastKey&&lastKey)return;
    execute(opts);
  }
  function schedulePending(opts,delay){
    pendingOpts=opts||{preserve:true};
    if(pendingTimer)return;
    pendingTimer=setTimeout(flushPending,delay);
  }

  if(origRenderScreen&&!window.__vtNoFlickerWrapped){
    window.__vtNoFlickerWrapped=true;
    renderScreen=function(opts){
      opts=opts||{};
      var key=screenKey();
      var userDriven=Date.now()-lastGestureAt<GESTURE_MS;
      /* Chuyển màn / vẽ mới rõ ràng / thao tác người dùng:
         vẽ ngay, hủy lượt nền đang chờ của màn cũ. */
      /* v53: thao tác người dùng cùng màn vẽ ngay nhưng không ép
         thay DOM khi HTML giống hệt — poll/delta về trong 1 giây
         sau chạm từng bị coi là userDriven và gây nháy thi thoảng. */
      if(opts.preserve===false||opts.force
          ||!lastKey||key!==lastKey){
        if(pendingTimer){clearTimeout(pendingTimer);
          pendingTimer=null;}
        pendingOpts=null;
        return execute(opts,opts.preserve===false||!!opts.force||key!==lastKey);
      }
      /* Vẽ lại nền cùng màn: đang mở hộp/đang gõ thì hoãn,
         dồn dập thì gộp thành một lượt cuối. */
      if(blocked()){
        diag.deferred++;
        schedulePending(opts,400);
        return undefined;
      }
      var wait=THROTTLE_MS-(Date.now()-lastRenderAt);
      if(wait>0){
        diag.coalesced++;
        schedulePending(opts,wait);
        return undefined;
      }
      return execute(opts);
    };
    window.renderScreen=renderScreen;
  }

  /* Đóng hộp thoại / rời ô nhập: xả lượt vẽ nền đang chờ. */
  document.addEventListener("focusout",function(){
    if(pendingOpts)setTimeout(flushPending,120);
  },true);
  if(document.body&&typeof MutationObserver!=="undefined"){
    var scrim=document.getElementById("scrim");
    if(scrim){
      new MutationObserver(function(){
        if(pendingOpts&&!modalOpen())
          setTimeout(flushPending,80);
      }).observe(scrim,{attributes:true,attributeFilter:["class"]});
    }
  }

})();
