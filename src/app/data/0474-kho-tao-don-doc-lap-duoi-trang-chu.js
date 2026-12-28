"use strict";
/* June 28/12/2026: sidebar Kho — Trang chủ đứng độc lập,
   không tab con; Tạo đơn xuống mục độc lập ngay dưới Trang
   chủ, trước Vận hành. Giữ route/form Tạo đơn, badge Vận
   hành/Tiện ích chung, bottom nav Kho và Phiếu cân nguyên vẹn.
   Rà bộ phận khác: Sale/HCNS/Ship còn mục nghiệp vụ dưới
   Trang chủ theo cấu trúc đã duyệt, không tự chuyển trong
   đợt này để tránh đổi luồng đang vận hành. */
(function(){
  if(window.__vtKhoTaoDon474)return;
  window.__vtKhoTaoDon474=true;
  var d=(typeof DEPTS!=="undefined")?DEPTS.kho:null;
  if(!d||!d.groups||!d.groups.length)return;

  /* Gỡ Tạo đơn khỏi nhóm Trang chủ, chèn nhóm độc lập một
     mục ngay dưới Trang chủ. Nhóm một mục được vẽ như mục
     sidebar thường ở decorate() bên dưới. */
  var item=null;
  d.groups.forEach(function(g){
    g[1]=(g[1]||[]).filter(function(it){
      if(it[0]==="tao-don"&&!item)item=it.slice();
      return it[0]!=="tao-don";
    });
  });
  if(!item)item=["tao-don","Tạo đơn","plus"];
  d.groups.splice(1,0,["Tạo đơn",[item],"plus"]);

  function decorate(nav){
    if(!nav||typeof state==="undefined"||state.dept!=="kho")return;
    /* Trang chủ: không mũi tên, không tab con. */
    var home=nav.querySelector('[data-nav-toggle="0"]');
    if(home){
      home.classList.add("vt-nav-single");
      home.setAttribute("aria-expanded","false");
      home.querySelectorAll(".nav-chev").forEach(function(el){
        el.remove();
      });
    }
    nav.querySelectorAll(
      '.nav-item.in-group[data-go="trang-chu"]')
      .forEach(function(el){el.remove();});
    /* Tạo đơn độc lập: đầu nhóm là chính mục, bỏ dòng con
       trùng tên, bỏ mũi tên; đang ở màn Tạo đơn thì sáng. */
    var btn=nav.querySelector('[data-nav-toggle="1"]');
    if(btn){
      btn.classList.add("vt-nav-single","vt-kho-tao-don");
      btn.setAttribute("aria-expanded","false");
      btn.querySelectorAll(".nav-chev").forEach(function(el){
        el.remove();
      });
      var on=state.screen==="tao-don";
      btn.classList.toggle("current",on);
      if(on)btn.setAttribute("aria-current","page");
      else btn.removeAttribute("aria-current");
    }
    nav.querySelectorAll(
      '.nav-item.in-group[data-go="tao-don"]')
      .forEach(function(el){el.remove();});
  }

  if(typeof renderNav==="function"){
    var origRenderNav=renderNav;
    renderNav=function(){
      var r=origRenderNav.apply(this,arguments);
      decorate(document.getElementById("sideNav"));
      decorate(document.querySelector(".ds-nav-body"));
      return r;
    };
    window.renderNav=renderNav;
  }

  /* Bấm Tạo đơn độc lập: đi đúng route cũ. Drawer Mobile
     đóng sau khi chọn như các mục thường. */
  document.addEventListener("click",function(e){
    if(!e.target.closest)return;
    if(e.target.closest("[data-cfg-act],.cfg-ctl"))return;
    var btn=e.target.closest(".vt-kho-tao-don");
    if(!btn||!btn.closest("#sideNav,.ds-nav-drawer"))return;
    if(typeof state==="undefined"||state.dept!=="kho")return;
    e.preventDefault();
    e.stopPropagation();
    var inDrawer=!!btn.closest(".ds-nav-drawer");
    if(typeof go==="function")go("tao-don");
    if(inDrawer){
      var bd=document.querySelector(
        ".ds-nav-backdrop:not(.vt-nc-backdrop)");
      if(bd&&!bd.hidden)bd.click();
    }
  },true);

  if(typeof renderNav==="function")renderNav();
})();
