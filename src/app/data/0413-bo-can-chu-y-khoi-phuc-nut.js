"use strict";
/* v73 June 20/12/2026: bỏ khối Cần chú ý thừa trên toàn giao diện.
   Chỉ bỏ khối tiêu đề đúng Cần chú ý; giữ cảnh báo nghiệp vụ khác
   như Xác nhận vị trí, lỗi, trạng thái và nút thao tác của chúng. */
(function(){
  var queued=false;
  function clean(){
    if(queued)return;queued=true;
    requestAnimationFrame(function(){
      queued=false;
      document.querySelectorAll(".attention").forEach(function(el){
        var h=el.querySelector(":scope > h3");
        if(h&&h.textContent.trim()==="Cần chú ý")el.remove();
      });
      document.querySelectorAll(".vt-hero-slogan").forEach(function(el){
        el.remove();
      });
    });
  }
  new MutationObserver(clean).observe(document.documentElement,
    {childList:true,subtree:true});
  clean();
})();
