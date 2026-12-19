"use strict";
/* v58 Lưới an toàn icon: use trỏ symbol không tồn tại hoặc nút
   icon-only trống tự hiện icon dự phòng, không để ô trống. */
(function(){
  function repair(root){
    (root||document).querySelectorAll("svg.ic use").forEach(function(use){
      var href=use.getAttribute("href")||use.getAttribute("xlink:href")||"";
      if(href.charAt(0)==="#"&&!document.getElementById(href.slice(1))){
        use.setAttribute("href","#i-bulb");
        var svg=use.closest("svg"); if(svg)svg.setAttribute("data-vt-icon-fallback",href);
      }
    });
    (root||document).querySelectorAll("button.icon-only,.btn.icon-only").forEach(function(btn){
      if(!btn.querySelector("svg,img")&&!btn.textContent.trim()
        &&typeof ic==="function"){
        btn.innerHTML=ic("bulb","sm");
        btn.setAttribute("data-vt-icon-fallback","empty-button");
      }
    });
  }
  window.vitotRepairIcons=repair;
  var timer=0;
  new MutationObserver(function(){
    clearTimeout(timer);timer=setTimeout(function(){repair(document);},40);
  }).observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener("DOMContentLoaded",function(){repair(document);});
  setTimeout(function(){repair(document);},600);
})();
