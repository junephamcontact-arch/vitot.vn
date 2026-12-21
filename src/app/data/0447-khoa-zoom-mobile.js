"use strict";
/* v2.201226.50 (June 21/12/2026): mobile khóa zoom MỌI CÁCH
   toàn app — chụm hai ngón (pinch), chạm đúp, iOS gesture và
   tự phóng khi chạm ô nhập. Lớp viewport (index.html:
   maximum-scale=1, user-scalable=no) + CSS touch-action
   pan-x pan-y (0076) + chặn sự kiện ở đây. Chỉ áp dụng máy
   cảm ứng; PC chuột/bàn phím giữ nguyên. Cuộn một ngón,
   kéo xuống làm mới, kéo sắp xếp đơn Ship không đổi. */
(function(){
  if(window.__vtLockZoom50)return;
  window.__vtLockZoom50=true;
  var touch=(typeof navigator!=="undefined"
    &&(navigator.maxTouchPoints>0||"ontouchstart" in window));
  if(!touch)return;

  /* iOS Safari bỏ qua user-scalable=no từ iOS 10: chặn thẳng
     gesture chụm ngón ở mọi màn, kể cả khung xem ảnh/modal. */
  ["gesturestart","gesturechange","gestureend"].forEach(function(t){
    document.addEventListener(t,function(e){e.preventDefault();},
      {passive:false,capture:true});
  });

  /* Android/Chrome: hai ngón chạm là pinch zoom — chặn
     touchmove đa điểm. Một ngón cuộn/kéo giữ nguyên. */
  document.addEventListener("touchmove",function(e){
    if(e.touches&&e.touches.length>1)e.preventDefault();
  },{passive:false,capture:true});

  /* Chạm đúp phóng to: hai lần chạm nhanh cùng vùng thì chặn
     lần thứ hai. Nút bấm liên tục (tăng/giảm, quét) vẫn chạy
     vì chỉ chặn hành vi zoom mặc định, không chặn click. */
  var lastTouchEnd=0,lastX=0,lastY=0;
  document.addEventListener("touchend",function(e){
    var now=Date.now();
    var t=e.changedTouches&&e.changedTouches[0];
    var x=t?t.clientX:0,y=t?t.clientY:0;
    if(now-lastTouchEnd<350
      &&Math.abs(x-lastX)<40&&Math.abs(y-lastY)<40){
      e.preventDefault();
    }
    lastTouchEnd=now;lastX=x;lastY=y;
  },{passive:false,capture:true});
  document.addEventListener("dblclick",function(e){
    e.preventDefault();
  },{capture:true});

  /* Chặn Ctrl + lăn chuột / chụm trên trackpad khi máy cảm ứng
     kiêm PC; lăn thường không đổi. */
  document.addEventListener("wheel",function(e){
    if(e.ctrlKey)e.preventDefault();
  },{passive:false,capture:true});
})();
