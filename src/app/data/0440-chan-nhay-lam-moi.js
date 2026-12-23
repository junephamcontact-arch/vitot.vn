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
     trong 120ms, nhiều lượt dồn thành một lượt cuối.
   - Đang mở hộp thoại hoặc đang gõ trong ô nhập: hoãn vẽ lại
     nền tới khi đóng hộp/rời ô, không giật màn dưới tay.
   - Thao tác của người dùng (bấm/gõ trong 1 giây) và chuyển
     màn vẽ ngay như cũ, không thêm độ trễ cảm nhận.
   - Nội dung/sidebar/tabbar giống hệt lần vẽ trước bị bỏ qua
     ngay ở lõi render (0086 so chuỗi HTML), không thay DOM.
   ============================================================ */
(function(){
  var THROTTLE_MS=250, GESTURE_MS=1000;
  var lastGestureAt=0, lastRenderAt=0, lastKey="";
  var lastScrollAt=0;
  var pendingOpts=null, pendingTimer=null;
  var diag={executed:0,coalesced:0,deferred:0,navSkipped:0,
    shipDirect:0};
  var SHIP_DIRECT_SCREENS={"don-cua-toi":1,"don-ship-admin":1,
    "anh-bill":1,"anh-bill-admin":1,"dieu-phoi":1,
    "giam-sat-ship":1,"van-don-giam-sat":1,"tong-quan-dvvc":1,
    "vh-van-don":1,"vh-ship":1,"doi-soat-cod":1,
    "doi-soat-dvvc":1};
  function shipDirect(){
    try{
      return typeof state!=="undefined"
        &&(state.dept==="ship"||state.dept==="vandon"
          ||!!SHIP_DIRECT_SCREENS[state.screen||""]);
    }catch(e){return false;}
  }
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
  /* v42: vẽ nền hoãn khi đang cuộn (đổi chiều cao thẻ giữa
     chừng làm nhảy), camera quét/cân đang mở, tab ẩn. Xả một
     lượt duy nhất khi yên/đóng/hiện lại. Thao tác người dùng
     và chuyển màn vẫn vẽ ngay ở nhánh trên. */
  function cameraOpen(){
    if(document.querySelector(
        "#scrim.on video,video[data-vt-camera],.vt-cam-on"))
      return true;
    var vids=document.querySelectorAll("video");
    for(var i=0;i<vids.length;i++){
      if(vids[i].srcObject&&!vids[i].paused)return true;
    }
    return false;
  }
  function blocked(){
    return modalOpen()||typing()||cameraOpen()
      ||document.hidden
      ||Date.now()-lastScrollAt<350;
  }
  window.addEventListener("scroll",function(){
    lastScrollAt=Date.now();
    if(pendingOpts)schedulePending(pendingOpts,400);
  },{passive:true,capture:true});
  document.addEventListener("visibilitychange",function(){
    if(!document.hidden&&pendingOpts)
      setTimeout(flushPending,120);
  });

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
      if(shipDirect()){
        /* v76 Ship/Vận đơn một state một render: không gộp/hoãn
           vì cuộn/modal/gõ; tab và dữ liệu hồ vẽ trực tiếp. */
        if(pendingTimer){clearTimeout(pendingTimer);
          pendingTimer=null;}
        pendingOpts=null; diag.shipDirect++;
        return execute(opts,true);
      }
      var userDriven=Date.now()-lastGestureAt<GESTURE_MS;
      /* Chuyển màn / vẽ mới rõ ràng / thao tác người dùng:
         vẽ ngay, hủy lượt nền đang chờ của màn cũ. */
      /* v53: thao tác người dùng cùng màn vẽ ngay nhưng không ép
         thay DOM khi HTML giống hệt — poll/delta về trong 1 giây
         sau chạm từng bị coi là userDriven và gây nháy thi thoảng. */
      if(opts.preserve===false||opts.force||opts.user
          ||(userDriven&&!blocked())
          ||!lastKey||key!==lastKey){
        if(pendingTimer){clearTimeout(pendingTimer);
          pendingTimer=null;}
        pendingOpts=null;
        return execute(opts,opts.preserve===false||!!opts.force||key!==lastKey);
      }
      /* v58: lượt vẽ do người dùng bấm tab/điều hướng (opts.user)
         vẽ ngay kể cả vừa cuộn; chỉ vẽ nền mới hoãn/gộp. */
      if(opts.user)return execute(opts);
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
