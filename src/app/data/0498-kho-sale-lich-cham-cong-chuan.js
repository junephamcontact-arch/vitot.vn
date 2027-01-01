"use strict";
/* June chốt dựng 21:16 01/01/2027 theo phân tích 7 mục:
   Kho bỏ khối trắng thừa + số liệu một nguồn thẻ/bảng;
   lịch Tổng quan Sale sát lề phải; bảng Chấm công STT hẹp
   không cắt cột; rà toàn app khối trống/lịch trùng.
   Chỉ giao diện, không chạm Ship/Vận đơn/Thu ngân khóa,
   không đổi backend/dữ liệu/quyền. */
(function(){
  if(window.__vtKhoSale498)return;
  window.__vtKhoSale498=true;
  var LOCKED={ship:1,vandon:1,thungan:1};
  function visible(el){
    if(!el||el.hidden)return false;
    if(el.classList&&(el.classList.contains("vt-df-hidden")
      ||el.classList.contains("vt498-empty")))return false;
    try{
      var cs=window.getComputedStyle(el);
      if(cs.display==="none"||cs.visibility==="hidden")
        return false;
    }catch(e){}
    return true;
  }
  /* Mục 1/5: panel/card chỉ còn vỏ sau khi chip kỳ/nút đã
     dời lên thanh cố định (tiêu đề trùng bị ẩn, chip ẩn)
     thì thu gọn hẳn, không để khối trắng thừa. Chỉ ẩn khi
     không còn chữ/nút/bảng/ảnh đang hiện. */
  function hideEmptyBlocks(content){
    content.querySelectorAll(
      ".panel,.sm-card,.vt494-shape,.card").forEach(
      function(el){
        if(el.closest(".modal"))return;
        if(el.getAttribute("aria-busy")==="true")return;
        if(el.querySelector(
          ".vt-skeleton493,.skeleton,[data-loading]"))return;
        var has=false;
        el.querySelectorAll(
          "button,input,select,textarea,table,img,a")
          .forEach(function(c){if(visible(c))has=true;});
        if(!has){
          var walker=document.createTreeWalker(
            el,NodeFilter.SHOW_TEXT);
          var node;
          while((node=walker.nextNode())){
            if(!(node.textContent||"").trim())continue;
            if(visible(node.parentElement)){has=true;break;}
          }
        }
        el.classList.toggle("vt498-empty",!has);
      });
  }
  /* Mục 2: thẻ Kho và bảng tỉ lệ cùng một số. Bảng là nơi
     chi tiết thật đồng bộ về (kho5SyncKpi); thẻ lấy đúng
     số bảng, đang tải giữ … không hiện 0 giả. */
  function syncKhoNumbers(content){
    var kinds=["out","in","process","weigh","proposal"];
    kinds.forEach(function(kind){
      var row=content.querySelector(
        'tr[data-kho5-detail="'+kind+'"] .vt-k5-count');
      var card=content.querySelector(
        'button.kpi[data-kho5-detail="'+kind+'"] .num');
      if(!row||!card)return;
      var rv=(row.textContent||"").trim();
      var cv=(card.textContent||"").trim();
      if(rv&&rv!=="…"&&cv!==rv)card.textContent=rv;
      else if(cv&&cv!=="…"&&(!rv||rv==="…"))
        row.textContent=cv;
    });
  }
  /* Mục 3/5: lịch thật (vt-df-wrap) đã có thì bỏ nút lịch
     khung registry (vt-shell-date) cùng thanh, tránh trùng;
     lịch thật luôn cuối ô phải = sát lề phải. */
  function dedupeCalendar(){
    var bar=document.querySelector(
      ".vt-fixed-tabbar-slot .vt-fixed-tabbar");
    if(!bar)return;
    var right=bar.querySelector(":scope > .vt-tabbar-right");
    if(!right)return;
    var wraps=right.querySelectorAll(".vt-df-wrap");
    if(wraps.length){
      bar.querySelectorAll(".vt-shell-date")
        .forEach(function(x){x.remove();});
      wraps.forEach(function(w){right.appendChild(w);});
    }
  }
  function normalize(){
    if(typeof state==="undefined")return;
    if(LOCKED[String(state.dept||"")])return;
    var content=document.getElementById("content");
    if(!content)return;
    syncKhoNumbers(content);
    hideEmptyBlocks(content);
    dedupeCalendar();
  }
  var queued=false;
  function queue(){
    if(queued)return;queued=true;
    (window.queueMicrotask||function(fn){
      Promise.resolve().then(fn);})(function(){
        queued=false;try{normalize();}catch(err){}
      });
  }
  if(typeof renderScreen==="function"){
    var origRender=renderScreen;
    renderScreen=function(opts){
      var out=origRender(opts);
      try{normalize();}catch(err){}
      /* Lịch 0484 sinh ở khung hình kế tiếp: rà lại sau đó
         để bỏ lịch giả trùng và ẩn vỏ lọc kỳ còn lại. */
      if(window.requestAnimationFrame)
        window.requestAnimationFrame(function(){
          window.requestAnimationFrame(queue);});
      return out;
    };
    window.renderScreen=renderScreen;
  }
  var contentEl=document.getElementById("content");
  if(contentEl&&window.MutationObserver){
    new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++)
        if(muts[i].addedNodes.length){queue();return;}
    }).observe(contentEl,{childList:true,subtree:true});
  }
  try{normalize();}catch(err){}
})();
