"use strict";
/* June duyệt 20:58 01/01/2027 — 9 mục đánh số:
   sidebar Kinh doanh chỉ Sale/Marketing/Shopee; thanh Sale
   cố định Tổng quan/Kế hoạch/Chương trình Sale/Đánh giá trái,
   chức năng riêng phải, lịch thật sát lề phải; bỏ lịch giả/
   thanh trống; Kế hoạch KPI chức năng lên thanh. Không chạm
   Ship/Vận đơn/Thu ngân khóa. */
(function(){
  if(window.__vtSaleBar497)return;
  window.__vtSaleBar497=true;
  var LOCKED={ship:1,vandon:1,thungan:1};
  var SALE_TABS=[["tong-quan-sale","Tổng quan"],
    ["ke-hoach-kpi","Kế hoạch"],
    ["chuong-trinh-sale","Chương trình Sale"],
    ["danh-gia","Đánh giá"]];
  var SALE_SCREENS={};
  SALE_TABS.forEach(function(x){SALE_SCREENS[x[0]]=1;});
  function adminLike(dept){return dept==="admin"||dept==="giamdoc";}
  /* Mục 5: sidebar Kinh doanh gọn Sale/Marketing/Shopee.
     Deep-link/quyền 4 màn Sale giữ nguyên, chỉ đổi lối vào. */
  ["admin","giamdoc"].forEach(function(dept){
    var d=(typeof DEPTS!=="undefined")&&DEPTS[dept];
    if(!d||!d.groups)return;
    d.groups.forEach(function(g){
      if(g[0]!=="Kinh doanh")return;
      var byScreen={};
      (g[1]||[]).forEach(function(it){byScreen[it[0]]=it;});
      function item(screen,label,icon){
        var it=(byScreen[screen]||[screen,label,icon]).slice();
        it[0]=screen;it[1]=label;if(icon)it[2]=icon;
        return it;
      }
      g[1]=[item("tong-quan-sale","Sale","chart"),
        item("marketing","Marketing","megaphone"),
        item("san-tmdt","Shopee","store")];
    });
  });
  if(typeof TREE_SCREEN_GROUP!=="undefined"
      &&typeof DEPTS!=="undefined"&&DEPTS.admin){
    var gi=-1;
    DEPTS.admin.groups.forEach(function(g,i){
      if(g[0]==="Kinh doanh")gi=i;});
    if(gi>=0)SALE_TABS.forEach(function(x){
      TREE_SCREEN_GROUP[x[0]]=gi;});
  }
  /* Mục 2/3/4/6/7: registry 4 màn Sale. Lịch chỉ khai báo
     ở Tổng quan (có lọc ngày thật); Kế hoạch/Đánh giá không
     lịch giả. Chương trình Sale: Danh sách/Tạo ở ô phải. */
  var REG=window.__vtAppShellRegistry||{};
  window.__vtAppShellRegistry=REG;
  function saleDef(screen){
    var def={active:screen,tabs:SALE_TABS.map(function(x){
      return {label:x[1],go:x[0]};})};
    if(screen==="tong-quan-sale")def.date="Hôm nay";
    if(screen==="ke-hoach-kpi")def.actions=[
      ["Tháng","kpi-period-kind","","month"],
      ["Quý","kpi-period-kind","","quarter"],
      ["Chọn kỳ","kpi-period-cal"],
      ["Tạo kế hoạch kỳ mới","kpi-period-create"]];
    if(screen==="chuong-trinh-sale")def.rightTabs=[
      {label:"Danh sách",act:"promo-tab-list",on:true},
      {label:"Tạo chương trình",act:"promo-tab-create"}];
    return def;
  }
  ["admin","giamdoc"].forEach(function(dept){
    SALE_TABS.forEach(function(x){
      REG[dept+":"+x[0]]=saleDef(x[0]);});
  });
  function slot(){
    return document.querySelector(
      ".main > .vt-fixed-tabbar-slot");
  }
  function ensureSaleTabs(bar,screen){
    var list=bar.querySelector(":scope > .vt-fixed-tabs");
    if(!list){
      list=document.createElement("div");
      list.className="vt-fixed-tabs";
      list.setAttribute("role","tablist");
      bar.insertBefore(list,bar.firstChild);
    }
    var current=Array.prototype.map.call(
      list.querySelectorAll("[data-go]"),
      function(b){return b.dataset.go;}).join(",");
    var wanted=SALE_TABS.map(function(x){return x[0];}).join(",");
    if(current!==wanted){
      /* Tab phụ Chương trình Sale của renderer dời sang phải
         trước khi thay vùng trái bằng 4 tab Sale. */
      var promo=Array.prototype.slice.call(
        list.querySelectorAll(
          '[data-act="promo-tab-list"],'
          +'[data-act="promo-tab-create"]'));
      /* Chip kỳ thật Tổng quan Sale (data-sale-period) giữ
         ở ô phải ẩn để lịch chuẩn 0484 sinh nút lịch sát
         phải; thay tab trái không được xóa chip kỳ. */
      var periodChips=Array.prototype.slice.call(
        list.querySelectorAll("[data-sale-period]"));
      list.replaceChildren();
      SALE_TABS.forEach(function(x){
        var b=document.createElement("button");
        b.type="button";
        b.className="vt-fixed-tab"+(x[0]===screen?" on":"");
        b.setAttribute("role","tab");
        b.setAttribute("aria-selected",
          x[0]===screen?"true":"false");
        b.dataset.go=x[0];b.textContent=x[1];
        list.appendChild(b);
      });
      if(periodChips.length){
        var pright=bar.querySelector(":scope > .vt-tabbar-right");
        if(!pright){
          pright=document.createElement("div");
          pright.className="vt-tabbar-right";
          bar.appendChild(pright);
        }
        var src=pright.querySelector(".vt-sale-period-src");
        if(!src){
          src=document.createElement("span");
          src.className="vt-sale-period-src";
          pright.appendChild(src);
        }
        periodChips.forEach(function(el){src.appendChild(el);});
      }
      if(promo.length){
        var right=bar.querySelector(":scope > .vt-tabbar-right");
        if(!right){
          right=document.createElement("div");
          right.className="vt-tabbar-right";
          bar.appendChild(right);
        }
        right.querySelectorAll(".vt-shell-right-tab")
          .forEach(function(el){el.remove();});
        promo.forEach(function(el){
          el.classList.add("vt-fixed-tab","vt-shell-right-tab");
          right.appendChild(el);
        });
      }
    }else{
      list.querySelectorAll("[data-go]").forEach(function(b){
        var on=b.dataset.go===screen;
        b.classList.toggle("on",on);
        b.setAttribute("aria-selected",on?"true":"false");
      });
    }
  }
  function normalize(){
    if(typeof state==="undefined")return;
    var dept=String(state.dept||""),screen=String(state.screen||"");
    if(LOCKED[dept])return;
    var content=document.getElementById("content");
    var el=slot();
    var bar=el&&el.querySelector(".vt-fixed-tabbar");
    if(adminLike(dept)&&SALE_SCREENS[screen]){
      if(!bar&&typeof window.__vtAppShellMount==="function"){
        window.__vtAppShellMount(dept,screen);
        el=slot();bar=el&&el.querySelector(".vt-fixed-tabbar");
      }
      if(bar){
        ensureSaleTabs(bar,screen);
        /* Mục 2: Kế hoạch/Đánh giá/Chương trình không lịch giả. */
        if(screen!=="tong-quan-sale")
          bar.querySelectorAll(".vt-shell-date")
            .forEach(function(x){x.remove();});
        /* Mục 4: chức năng Kỳ kế hoạch thật lên ô phải thanh,
           panel Kỳ kế hoạch bên dưới bỏ (lịch chọn kỳ mở thì
           giữ riêng lưới lịch gọn dưới thanh). */
        if(screen==="ke-hoach-kpi"&&content){
          var periodBar=content.querySelector(".kpi-period-bar");
          if(periodBar){
            var right=bar.querySelector(
              ":scope > .vt-tabbar-right");
            if(!right){
              right=document.createElement("div");
              right.className="vt-tabbar-right";
              bar.appendChild(right);
            }
            right.querySelectorAll(".vt-shell-action")
              .forEach(function(x){x.remove();});
            /* Cụm kỳ thật mới thay cụm cũ đã dời lên thanh ở
               lượt render trước: chỉ một cụm Tháng/Quý/chọn
               kỳ/Tạo kế hoạch, không nhân bản nút. */
            right.querySelectorAll(".kpi-period-bar")
              .forEach(function(x){
                if(x!==periodBar)x.remove();});
            periodBar.classList.add("vt-kpi-period-bar497");
            right.appendChild(periodBar);
            var panel=content.querySelector(".kpi-period-panel");
            if(panel){
              var cal=panel.querySelector(".kpi-cal");
              if(cal){
                panel.replaceChildren(cal);
                panel.classList.add("vt-kpi-cal-only497");
              }else panel.remove();
            }
          }
        }
      }
    }
    /* Mục 3: lịch thật sát lề phải nhất toàn app. */
    if(bar){
      var rightSlot=bar.querySelector(":scope > .vt-tabbar-right");
      if(rightSlot)rightSlot.querySelectorAll(
        ".vt-df-wrap,.vt-shell-date").forEach(function(x){
          rightSlot.appendChild(x);});
    }
    /* Mục 2/8: thanh trống hoặc chỉ còn lịch giả disabled
       thì gỡ hẳn, không để thanh trống chiếm khoảng cách. */
    el=slot();bar=el&&el.querySelector(".vt-fixed-tabbar");
    if(bar){
      var controls=bar.querySelectorAll(
        "button:not(.vt-shell-date),input,select,a");
      var onlyFake=bar.querySelector(".vt-shell-date")
        &&!controls.length;
      if(!controls.length||onlyFake){
        el.replaceChildren();
        document.body.classList.remove("vt-has-fixed-tabbar");
      }
    }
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
