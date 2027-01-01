"use strict";
/* DONE — June chốt 01/01/2027 16:57, đóng gói/khóa:
   docs/dong-goi-phong-ban/CHUAN-TAB-CHINH-CO-DINH-2027-01-01.md
   Không tự sửa; chỉ mở khi June yêu cầu riêng hoặc lỗi
   hỏng chặn vận hành.
   v6.010127.50 (June 01/01/2027):
   - Bỏ Báo cáo Sale khỏi Admin/Giám đốc (sidebar, hub, panel,
     deep-link). Sale tự báo cáo + luồng dữ liệu giữ nguyên.
   - Thanh tab chính cố định thật dưới topbar theo mẫu
     Marketing: tab trái, ngày/lọc lịch cạnh phải cùng hàng.
     Thanh được đưa ra khỏi #content (vùng cuộn) vào slot riêng
     trong .main, nên render/chuyển tab/cuộn không đẩy xuống.
   Chỉ giao diện/điều hướng hiển thị, không đổi backend,
   dữ liệu, quyền hay luồng vận hành Ship/Vận đơn/Thu ngân. */
(function(){
  if(window.__vtMainTabBar491)return;
  window.__vtMainTabBar491=true;

  function adminLike(){
    return typeof state!=="undefined"
      &&(state.dept==="admin"||state.dept==="giamdoc");
  }
  function pruneItems(items){
    return (items||[]).filter(function(it){
      return it&&it[0]!=="bao-cao-sale";
    });
  }
  /* Bỏ lối vào Báo cáo Sale ở Admin/Giám đốc ngay từ dữ liệu
     menu/hub; bộ phận Sale không bị động vào. */
  if(typeof DEPTS!=="undefined"){
    ["admin","giamdoc"].forEach(function(dept){
      var d=DEPTS[dept];
      if(!d)return;
      (d.groups||[]).forEach(function(g){g[1]=pruneItems(g[1]);});
      if(d.tabs)d.tabs=pruneItems(d.tabs);
    });
  }
  if(typeof TREE_HUBS!=="undefined"&&TREE_HUBS["kd-sale"])
    TREE_HUBS["kd-sale"].items=
      pruneItems(TREE_HUBS["kd-sale"].items);
  if(typeof go==="function"){
    var origGo=go;
    go=function(screen){
      if(screen==="bao-cao-sale"&&adminLike())
        screen="tong-quan-sale";
      return origGo(screen);
    };
    window.go=go;
  }

  var BAR_SEL=".vt473-bar,.vt471-bar,.vt-weigh-filter,"
    +".vt-conn-tabs,.vt-promo-tabs,.vt-k5-tabs";
  function tabListOf(bar){
    if(bar.getAttribute("role")==="tablist")return bar;
    return bar.querySelector('[role="tablist"]');
  }
  function rightSlot(bar){
    var slot=bar.querySelector(":scope > .vt-tabbar-right");
    if(!slot){
      slot=document.createElement("div");
      slot.className="vt-tabbar-right";
      bar.appendChild(slot);
    }
    return slot;
  }
  /* Ngày/lọc lịch luôn cạnh phải thanh tab: nút lịch 0484
     (vt-df-wrap) và thanh ngày Marketing (mkt483-bar) dời
     vào ô phải của thanh tab chính, giữ nguyên id/handler. */
  function moveDateControls(content,bar){
    var slot=rightSlot(bar);
    content.querySelectorAll(".vt-df-wrap").forEach(function(w){
      if(!bar.contains(w))slot.appendChild(w);
    });
    content.querySelectorAll(".mkt483-bar").forEach(function(m){
      while(m.firstChild)slot.appendChild(m.firstChild);
      m.remove();
    });
    /* Lịch sát lề phải nhất: mọi vt-df-wrap dồn cuối ô
       phải, nút Điền báo cáo giữ cạnh lịch phía trái. */
    slot.querySelectorAll(".vt-df-wrap").forEach(function(w){
      slot.appendChild(w);
    });
    if(!slot.children.length)slot.remove();
  }
  function slotEl(create){
    var content=document.getElementById("content");
    var main=content&&content.parentElement;
    if(!main)return null;
    var slot=main.querySelector(":scope > .vt-fixed-tabbar-slot");
    if(!slot&&create){
      slot=document.createElement("div");
      slot.className="vt-fixed-tabbar-slot";
      main.insertBefore(slot,content);
    }
    return slot;
  }
  function clearSlot(){
    var slot=slotEl(false);
    if(slot)slot.remove();
    document.body.classList.remove("vt-has-fixed-tabbar");
  }
  function screenKey(){
    return typeof state!=="undefined"
      ?String(state.dept||"")+":"+String(state.screen||""):"";
  }
  function mountBar(bar){
    var slot=slotEl(true);
    if(!slot)return;
    if(slot.firstElementChild!==bar){
      slot.replaceChildren(bar);
    }
    slot.dataset.vtTabKey=screenKey();
    document.body.classList.add("vt-has-fixed-tabbar");
  }
  function decorate(bar){
    bar.classList.add("vt-fixed-tabbar");
    var list=tabListOf(bar);
    if(list){
      list.classList.add("vt-fixed-tabs");
      list.querySelectorAll("button").forEach(function(tab){
        tab.classList.add("vt-fixed-tab");
        var on=tab.classList.contains("on")
          ||tab.getAttribute("aria-selected")==="true";
        tab.setAttribute("aria-selected",on?"true":"false");
      });
    }
  }
  function normalize(fromRender){
    var content=document.getElementById("content");
    if(!content)return;
    if(!document.body.classList.contains("authed")){
      clearSlot();return;
    }
    if(adminLike()){
      document.querySelectorAll(
        '#sideNav [data-go="bao-cao-sale"],'
        +'.m-nav [data-go="bao-cao-sale"],'
        +'#content [data-go="bao-cao-sale"],'
        +'#content [data-arg="admin:bao-cao-sale"],'
        +'#content [data-arg="giamdoc:bao-cao-sale"]')
        .forEach(function(el){
          var row=el.closest(".nav-item,button,a")||el;
          row.remove();
        });
      content.querySelectorAll(".panel").forEach(function(p){
        var h=p.querySelector(":scope > .panel-head h3,"
          +":scope > .panel-head .panel-title");
        if(h&&h.textContent.trim()==="Báo cáo Sale")p.remove();
      });
    }
    /* Không chạm luồng khóa Ship/Vận đơn/Thu ngân. */
    if(typeof state!=="undefined"
      &&["ship","vandon","thungan"].indexOf(state.dept)>=0){
      clearSlot();return;
    }
    var bars=Array.prototype.filter.call(
      content.querySelectorAll(BAR_SEL),
      function(bar){return !bar.closest(".modal");});
    if(!bars.length){
      /* Delta/lịch chèn muộn khi thanh đã ở slot: vẫn dời
         ngày/lịch vào cạnh phải thanh cố định. Chỉ lượt render
         màn mới không có thanh mới gỡ slot cũ. */
      var slot=slotEl(false);
      var mounted=slot&&slot.querySelector(".vt-fixed-tabbar");
      var key=screenKey();
      if(mounted&&(!fromRender||slot.dataset.vtTabKey===key))
        moveDateControls(content,mounted);
      else if(fromRender)clearSlot();
      return;
    }
    bars.forEach(decorate);
    moveDateControls(content,bars[0]);
    /* Gốc lỗi June báo: sticky trong #content bị render lại/
       scroll-anchor/cha ngắn đẩy xuống khi ấn chức năng.
       Đưa thanh chính ra slot ngoài vùng cuộn, sát dưới topbar;
       các thanh phụ còn lại giữ sticky trong nội dung. */
    mountBar(bars[0]);
  }
  if(typeof renderScreen==="function"){
    var origRender=renderScreen;
    renderScreen=function(opts){
      var out=origRender(opts);
      try{normalize(true);}catch(err){}
      return out;
    };
    window.renderScreen=renderScreen;
  }
  /* Delta/render lại ngoài renderScreen (phiếu cân, lịch):
     chuẩn lại thanh tab, không sinh nút/ngày trùng. */
  var queued=false;
  function queue(){
    if(queued)return;
    queued=true;
    /* Microtask: gắn thanh vào slot trước khung hình sơn kế
       tiếp, không nháy một nhịp trong vùng cuộn. */
    (window.queueMicrotask||function(fn){Promise.resolve().then(fn);})
      (function(){
        queued=false;
        try{normalize(false);}catch(err){}
      });
  }
  var contentEl=document.getElementById("content");
  if(contentEl&&window.MutationObserver){
    new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){
        if(muts[i].addedNodes.length){queue();return;}
      }
    }).observe(contentEl,{childList:true,subtree:true});
  }
  try{normalize(true);}catch(err){}
})();
