"use strict";
/* v6.010127.58 (June 19:47 01/01/2027): dữ liệu một lúc sau
   mới hiện nút/dữ liệu. Khung màn + nút vẽ ngay; nếu nội dung
   thật chưa về và màn trống thì hiện skeleton đúng bố cục thẻ,
   dữ liệu về tự thay. Không thêm polling/truy vấn/đường truyền:
   chỉ nghe sự kiện nạp dữ liệu đã có. */
(function(){
  if(window.__vtInstantSkeleton493)return;
  window.__vtInstantSkeleton493=true;
  function content(){return document.getElementById("content");}
  function meaningful(c){
    if(!c)return false;
    var clone=c.cloneNode(true);
    clone.querySelectorAll(".vt-skeleton493").forEach(function(el){el.remove();});
    return clone.children.length>0
      &&clone.textContent.replace(/\s+/g," ").trim().length>=12;
  }
  function show(){
    var c=content();
    if(!c||!document.body.classList.contains("authed"))return;
    if(meaningful(c)||c.querySelector(".vt-skeleton493"))return;
    var box=document.createElement("div");
    box.className="vt-skeleton493";
    box.setAttribute("aria-busy","true");
    box.setAttribute("aria-label","Đang tải dữ liệu");
    box.innerHTML='<div class="vt-skel493-bar"></div>'
      +'<div class="vt-skel493-grid">'
      +'<div class="vt-skel493-card"></div><div class="vt-skel493-card"></div>'
      +'<div class="vt-skel493-card"></div><div class="vt-skel493-card"></div>'
      +'</div>';
    c.appendChild(box);
  }
  function hide(){
    document.querySelectorAll(".vt-skeleton493").forEach(function(el){el.remove();});
  }
  function queueShow(){
    (window.queueMicrotask||function(fn){Promise.resolve().then(fn);})(show);
  }
  window.addEventListener("vitot:data-loading",queueShow);
  window.addEventListener("vitot:data-ready",hide);
  document.addEventListener("click",function(e){
    if(e.target&&e.target.closest&&e.target.closest("[data-go]"))queueShow();
  },true);
  var c=content();
  if(c&&window.MutationObserver){
    new MutationObserver(function(){
      if(meaningful(c))hide();
    }).observe(c,{childList:true,subtree:true});
  }
  window.__vtInstantSkeleton493Diag={show:show,hide:hide};
})();
