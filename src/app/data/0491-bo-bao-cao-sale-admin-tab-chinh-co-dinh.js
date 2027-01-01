"use strict";
/* v6.010127.49 (June 01/01/2027):
   - Bỏ Báo cáo Sale khỏi Admin/Giám đốc (sidebar, hub, panel,
     deep-link). Sale tự báo cáo + luồng dữ liệu giữ nguyên.
   - Thanh tab chính cố định (sticky dưới topbar) theo mẫu
     Marketing: tab trái, ngày/lọc lịch cạnh phải cùng hàng.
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
  function normalize(){
    var content=document.getElementById("content");
    if(!content)return;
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
      &&["ship","vandon","thungan"].indexOf(state.dept)>=0)
      return;
    var bars=content.querySelectorAll(BAR_SEL);
    bars.forEach(function(bar,index){
      if(bar.closest(".modal"))return;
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
      if(index===0)moveDateControls(content,bar);
    });
  }
  if(typeof renderScreen==="function"){
    var origRender=renderScreen;
    renderScreen=function(opts){
      var out=origRender(opts);
      try{normalize();}catch(err){}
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
    requestAnimationFrame(function(){
      queued=false;
      try{normalize();}catch(err){}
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
  try{normalize();}catch(err){}
})();
