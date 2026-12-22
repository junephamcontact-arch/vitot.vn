"use strict";
/* 0453 — SIDEBAR CHA/CON (v2.221226.8, June duyệt 22/12/2026).
   Chuẩn preview: PC cấp cha icon+chữ+mũi tên xổ, cấp con bỏ icon
   chỉ chữ thụt lề, một nhóm mở, mục đang chọn nổi bật; Tablet
   rail icon cấp cha (CSS 0079); Mobile giữ Bottom Navigation.
   Chỉ trình bày sidebar dùng chung 13 bộ phận: giữ nguyên 100%
   tên mục, route (data-go), chức năng, phân quyền, dữ liệu/API.
   Không đổi renderer gốc: bọc renderNav để gỡ icon cấp con và
   đánh dấu nhóm chứa mục đang chọn sau mỗi lần vẽ. */
(function(){
  if(window.__vt453Sidebar) return;
  window.__vt453Sidebar=true;

  function decorate(nav){
    if(!nav) return;
    nav.querySelectorAll(".nav-item.in-group>svg.ic")
      .forEach(function(s){ s.remove(); });
    var parent=null;
    Array.prototype.forEach.call(nav.children,function(el){
      if(el.classList.contains("nav-group-btn")){
        parent=el; el.classList.remove("has-active");
      }else if(parent&&el.classList.contains("nav-item")
          &&el.classList.contains("active")){
        parent.classList.add("has-active");
      }
    });
  }

  if(typeof renderNav==="function"){
    var origRenderNav=renderNav;
    renderNav=function(){
      var r=origRenderNav.apply(this,arguments);
      decorate(document.getElementById("sideNav"));
      return r;
    };
    window.renderNav=renderNav;
  }

  /* Một nhóm mở: bấm cấp cha ở sidebar PC thì đóng các nhóm khác
     của cùng bộ phận trước khi handler gốc gập/mở nhóm được bấm.
     Drawer Mobile giữ nguyên hành vi cũ. */
  document.addEventListener("click",function(e){
    var btn=e.target.closest
      &&e.target.closest("#sideNav [data-nav-toggle]");
    if(!btn||typeof state==="undefined"||!state.navOpen) return;
    var gi=btn.getAttribute("data-nav-toggle");
    Object.keys(state.navOpen).forEach(function(k){
      if(k.indexOf(state.dept+":")===0
          &&k!==state.dept+":"+gi) state.navOpen[k]=false;
    });
  },true);

  /* Drawer Mobile sao chép HTML sidebar: gỡ icon cấp con và đánh
     dấu nhóm chứa mục đang chọn mỗi khi nội dung drawer thay. */
  var drawerBody=document.getElementById("dsNavBody");
  if(drawerBody&&window.MutationObserver){
    new MutationObserver(function(){ decorate(drawerBody); })
      .observe(drawerBody,{childList:true});
  }
  decorate(document.getElementById("sideNav"));
})();
