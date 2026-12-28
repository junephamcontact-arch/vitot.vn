"use strict";
/* June 28/12/2026: Trang chủ Admin/Giám đốc đứng độc lập,
   không tab con; Phê duyệt chuyển xuống nhóm HCNS; bỏ mục
   Kiểm soát ngoại lệ khỏi sidebar/badge. Chỉ điều hướng:
   màn/dữ liệu gốc Báo cáo doanh thu, Kiểm soát ngoại lệ và
   Phê duyệt giữ nguyên. */
(function(){
  if(window.__vtHomeStandalone281226) return;
  window.__vtHomeStandalone281226=true;

  var seen=[];
  ["admin","giamdoc"].forEach(function(dept){
    var d=window.DEPTS&&DEPTS[dept];
    if(!d) return;
    if(d.tabs&&seen.indexOf(d.tabs)<0){
      seen.push(d.tabs);
      var kept=d.tabs.filter(function(t){
        return t[0]!=="kiem-soat-ngoai-le"
          &&t[0]!=="phe-duyet";
      });
      d.tabs.splice.apply(d.tabs,
        [0,d.tabs.length].concat(kept));
    }
    if(!d.groups||seen.indexOf(d.groups)>=0) return;
    seen.push(d.groups);
    var approval=null;
    d.groups.forEach(function(g){
      g[1]=(g[1]||[]).filter(function(it){
        if(it[0]==="phe-duyet"&&!approval)
          approval=it.slice();
        return it[0]!=="doanh-thu-3-luong"
          &&it[0]!=="kiem-soat-ngoai-le"
          &&it[0]!=="phe-duyet";
      });
    });
    if(d.groups[0]) d.groups[0][0]="Trang chủ";
    var hcns=d.groups.filter(function(g){
      return g[0]==="HCNS";
    })[0];
    if(hcns&&!hcns[1].some(function(it){
      return it[0]==="phe-duyet";
    })){
      var item=approval||["phe-duyet","Phê duyệt","check"];
      var at=-1;
      hcns[1].forEach(function(it,i){
        if(it[0]==="nhan-su"||it[0]==="hcns-nhan-su")
          at=i;
      });
      hcns[1].splice(at+1,0,item);
    }
    if(typeof TREE_SCREEN_GROUP!=="undefined"){
      var hi=d.groups.indexOf(hcns);
      if(hi>=0) TREE_SCREEN_GROUP["phe-duyet"]=hi;
      TREE_SCREEN_GROUP["doanh-thu-3-luong"]=0;
      TREE_SCREEN_GROUP["kiem-soat-ngoai-le"]=0;
    }
  });

  if(typeof adminBadge==="function"){
    var origBadge=adminBadge;
    adminBadge=function(screen){
      if(screen==="kiem-soat-ngoai-le") return 0;
      return origBadge(screen);
    };
    window.adminBadge=adminBadge;
  }

  /* Trang chủ là tổng quản dữ liệu các phòng: bỏ hai nút
     tắt Ngoại lệ/Phê duyệt trên dải chào, số liệu phía dưới
     giữ nguyên. */
  if(window.CUSTOM&&typeof CUSTOM.adminHome==="function"){
    var origHome=CUSTOM.adminHome;
    CUSTOM.adminHome=function(sc){
      return origHome(sc).replace(
        /<button[^>]*data-go="(?:kiem-soat-ngoai-le|phe-duyet)"[^>]*>[\s\S]*?<\/button>/g,
        "");
    };
  }

  if(typeof go==="function"){
    var origGo=go;
    go=function(screen){
      if(screen==="kiem-soat-ngoai-le"
          &&(state.dept==="admin"
            ||state.dept==="giamdoc"))
        screen="tong-quan";
      return origGo(screen);
    };
    window.go=go;
  }
  if(state.screen==="kiem-soat-ngoai-le"
      &&(state.dept==="admin"||state.dept==="giamdoc"))
    state.screen="tong-quan";

  if(typeof renderNav==="function"){
    var origRenderNav=renderNav;
    renderNav=function(){
      var r=origRenderNav.apply(this,arguments);
      if(state.dept==="admin"||state.dept==="giamdoc"){
        document.querySelectorAll(
          "#sideNav .vt-home-parent,#dsNavBody .vt-home-parent")
          .forEach(function(btn){
            btn.classList.add("vt-nav-single");
            btn.setAttribute("aria-expanded","false");
            btn.querySelectorAll(".nav-chev,.bdg")
              .forEach(function(el){ el.remove(); });
          });
        document.querySelectorAll(
          '#sideNav [data-go="kiem-soat-ngoai-le"],'
          +'#dsNavBody [data-go="kiem-soat-ngoai-le"],'
          +'#tabbar [data-go="kiem-soat-ngoai-le"],'
          +'#tabbar [data-go="phe-duyet"]')
          .forEach(function(el){ el.remove(); });
      }
      return r;
    };
    window.renderNav=renderNav;
    renderNav();
  }
  if(typeof renderScreen==="function")
    renderScreen({preserve:true});
})();
