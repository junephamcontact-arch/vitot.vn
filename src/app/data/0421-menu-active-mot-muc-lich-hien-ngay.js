"use strict";
/* v92 (June 20/12/2026): menu chỉ sáng một mục đúng màn;
   đổi đăng ký lịch hiện ngay và giữ sau tải lại. */
(function(){
  var lastPaintKey="";
  function paintNav(){
    var paintKey=state.dept+":"+state.screen;
    if(paintKey===lastPaintKey
       &&document.querySelector("#sideNav .nav-item.active"))return;
    lastPaintKey=paintKey;
    var items=Array.prototype.slice.call(
      document.querySelectorAll("#sideNav .nav-item[data-go]"));
    if(!items.length)return;
    var exact=items.filter(function(el){
      return el.getAttribute("data-go")===state.screen;})[0];
    var hub=(typeof TREE_SCREEN_HUB!=="undefined")
      ?TREE_SCREEN_HUB[state.screen]:null;
    var chosen=exact||items.filter(function(el){
      return hub&&el.getAttribute("data-go")===hub;})[0]||null;
    items.forEach(function(el){
      var on=el===chosen;
      el.classList.toggle("active",on);
      if(on){if(el.getAttribute("aria-current")!=="page")
        el.setAttribute("aria-current","page");}
      else if(el.hasAttribute("aria-current"))
        el.removeAttribute("aria-current");
    });
  }
  if(typeof renderNav==="function"){
    var origRenderNav=renderNav;
    renderNav=function(){
      var out=origRenderNav();
      paintNav();
      return out;
    };
    window.renderNav=renderNav;
  }
  if(typeof renderScreen==="function"){
    var origRenderScreen=renderScreen;
    renderScreen=function(opts){
      var out=origRenderScreen(opts);
      if(!window.__vtLastRenderSkipped)paintNav();
      return out;
    };
    window.renderScreen=renderScreen;
  }
  /* Sau khi form lịch lưu, vẽ lại ngay từ state vừa đổi;
     snapshot dùng chung ở 0394 giữ saleShiftCodes/wsCal*. */
  if(typeof formSaveHook==="function"){
    var origHook=formSaveHook;
    formSaveHook=function(name,arg,v,photoState){
      var out=origHook(name,arg,v,photoState);
      if(name==="schedule-edit"&&out!=="stop"){
        setTimeout(function(){
          if(typeof renderPreservingScroll==="function")
            renderPreservingScroll();
          else if(typeof renderScreen==="function")
            renderScreen({preserve:true});
          paintNav();
        },0);
      }
      return out;
    };
    window.formSaveHook=formSaveHook;
  }
  window.vitotPaintSingleActiveNav=paintNav;
})();
