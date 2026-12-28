"use strict";
/* v5.281226.28 — CHẶN NHÁY TOÀN APP (June 28/12/2026).
   Mỗi lần ấn nhiều lớp cùng gọi renderScreen: handler chính,
   lớp trang trí, delta/poll về ngay sau chạm. Vẽ 2-3 nhịp trong
   vài chục ms làm màn nháy dù dữ liệu không đổi.
   Lớp ngoài cùng này:
   - Lượt bấm/chuyển màn đầu tiên vẽ ngay (phản hồi tức thì).
   - Lượt vẽ trùng cùng màn trong 90ms sau đó gộp thành một
     lượt cuối ở khung hình kế tiếp; lõi morph bỏ qua nếu HTML
     giống hệt, nên không thay DOM lần hai.
   - Trong lúc thay DOM tắt transition/animation của nội dung,
     sidebar, tabbar (CSS 0091) để nút/thẻ không nhấp nháy màu.
   - Không hoãn thao tác người dùng, không polling thêm,
     không đổi dữ liệu/quyền/chức năng. */
(function(){
  if(typeof renderScreen!=="function"||window.__vtAntiFlicker28)return;
  window.__vtAntiFlicker28=true;
  var orig=renderScreen;
  var lastAt=0,lastKey="",queued=null,rafId=0,rendering=false;
  var diag={executed:0,coalesced:0,queued:0};
  window.__vtAntiFlickerDiag=diag;
  function key(){
    try{return typeof state!=="undefined"
      ?String(state.dept||"")+":"+String(state.screen||""):"";}
    catch(e){return "";}
  }
  function execute(opts){
    rendering=true;
    document.documentElement.classList.add("vt-rendering");
    try{return orig(opts);}
    finally{
      rendering=false;
      lastAt=Date.now();lastKey=key();diag.executed++;
      /* Giữ khóa transition qua khung hình sơn đầu tiên rồi thả,
         tránh nút active/thẻ chuyển màu hai nhịp. */
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){
          if(!rendering)
            document.documentElement.classList.remove("vt-rendering");
        });
      });
    }
  }
  function flush(){
    rafId=0;
    if(!queued)return;
    var opts=queued;queued=null;
    if(key()!==lastKey)return; /* lượt chờ thuộc màn cũ */
    execute(opts);
  }
  renderScreen=function(opts){
    opts=opts||{};
    var now=Date.now(),k=key();
    var urgent=!!(opts.user||opts.force||opts.preserve===false)
      ||k!==lastKey;
    if(!urgent&&now-lastAt<90){
      queued=opts;diag.coalesced++;diag.queued++;
      if(!rafId)rafId=requestAnimationFrame(flush);
      return undefined;
    }
    if(rafId){cancelAnimationFrame(rafId);rafId=0;queued=null;}
    return execute(opts);
  };
  window.renderScreen=renderScreen;
})();
