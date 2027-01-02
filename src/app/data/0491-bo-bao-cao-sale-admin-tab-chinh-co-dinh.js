"use strict";
/* DONE — June chốt 01/01/2027 16:57, đóng gói/khóa:
   docs/dong-goi-phong-ban/CHUAN-TAB-CHINH-CO-DINH-2027-01-01.md
   June mở lại 18:19 01/01/2027: mọi màn chức năng chính
   một thanh tab cố định cùng hàng như mẫu KPI, chip lọc
   cấp màn + nút chức năng (Thêm nhân sự/bộ phận...) nằm
   cùng thanh, nội dung thay đổi bên dưới.
   v6.010127.50 (June 01/01/2027):
   - Bỏ Báo cáo Sale khỏi Admin/Giám đốc (sidebar, hub, panel,
     deep-link). Sale tự báo cáo + luồng dữ liệu giữ nguyên.
   - Thanh tab chính cố định thật dưới topbar theo mẫu
     Marketing: tab trái, ngày/lọc lịch cạnh phải cùng hàng.
     Thanh được đưa ra khỏi #content (vùng cuộn) vào slot riêng
     trong .main, nên render/chuyển tab/cuộn không đẩy xuống.
   Chỉ giao diện/điều hướng hiển thị, không đổi backend,
   dữ liệu, quyền hay luồng vận hành Ship/Vận đơn/Thu ngân.
   v6.010127.67 Đợt 3 App Shell (June duyệt 21:28
   01/01/2027): bỏ registry DOM/preMount trùng 0495/0496.
   Khung thanh do App Shell registry gắn đồng bộ trước dữ
   liệu; lớp này chỉ nhận thanh thật (số lượng/nút/tìm kiếm/
   lịch) của renderer vào slot cố định và chống trùng cụm
   phải. Chống nháy 0437/0440/0472 nằm trong, chỉ hoãn/gộp
   nội dung #content, không hoãn khung App Shell. */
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
    +".vt-conn-tabs,.vt-promo-tabs,.vt-k5-tabs,"
    +".filter-row";
  function tabListOf(bar){
    if(bar.getAttribute("role")==="tablist")return bar;
    return bar.querySelector('[role="tablist"]');
  }
  function rightSlot(bar){
    /* Tra cứu tồn: cụm tìm kiếm/Tải lại tồn (.vt-weigh-tools)
       chính là ô phải của thanh, không tạo ô phải thứ hai. */
    var tools=bar.querySelector(":scope > .vt-weigh-tools");
    if(tools){tools.classList.add("vt-tabbar-right");return tools;}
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
    if(content.querySelector(".vt-df-wrap,.mkt483-bar"))
      bar.querySelectorAll(".vt-shell-date").forEach(
        function(el){el.remove();});
    content.querySelectorAll(".vt-df-wrap").forEach(function(w){
      if(!bar.contains(w))slot.appendChild(w);
    });
    content.querySelectorAll(".mkt483-bar").forEach(function(m){
      while(m.firstChild)slot.appendChild(m.firstChild);
      m.remove();
    });
    /* Lịch sát lề phải nhất: mọi vt-df-wrap dồn cuối ô
       phải, nút Điền báo cáo giữ cạnh lịch phía trái.
       Đã đúng cuối ô thì giữ nguyên node, không append lại
       mỗi lượt normalize làm click rơi giữa hai lần dời. */
    var dateWraps=Array.prototype.slice.call(
      slot.querySelectorAll(":scope > .vt-df-wrap"));
    var slotChildren=Array.prototype.slice.call(slot.children);
    var dateSuffix=slotChildren.slice(
      slotChildren.length-dateWraps.length);
    var dateOrdered=dateSuffix.length===dateWraps.length
      &&dateSuffix.every(function(el,i){
        return el===dateWraps[i];});
    if(!dateOrdered)
      dateWraps.forEach(function(w){slot.appendChild(w);});
    if(!slot.children.length)slot.remove();
  }
  /* Nút chức năng ở page-head (headActs: Thêm nhân sự,
     Thêm bộ phận, Tạo phiếu...) đưa vào ô phải cùng hàng
     thanh tab cố định, không lệch dòng dưới tiêu đề. */
  function headActions(content){
    return Array.prototype.filter.call(
      content.querySelectorAll(
        ".page-head .row-actions > .btn,"
        +".page-head .row-actions > button,"
        +".page-head .row-actions > a"),
      function(el){return !el.closest(".modal");});
  }
  function moveHeadActions(content,bar){
    var acts=headActions(content);
    if(!acts.length)return;
    var slot=rightSlot(bar);
    /* Nút thật về thay nút khung registry cùng act/nhãn,
       không nhân đôi nút chức năng trên thanh cố định. */
    acts.forEach(function(el){
      bar.querySelectorAll(".vt-shell-action").forEach(
        function(ph){
          if((el.dataset.act&&ph.dataset.act===el.dataset.act)
              ||ph.textContent.trim()===el.textContent.trim())
            ph.remove();
        });
    });
    var date=slot.querySelector(".vt-df-wrap");
    acts.forEach(function(el){
      el.classList.add("vt-tabbar-action");
      if(date)slot.insertBefore(el,date);
      else slot.appendChild(el);
    });
  }
  function makeActionBar(){
    var bar=document.createElement("div");
    bar.className="vt-fixed-tabbar vt-action-tabbar";
    var tabs=document.createElement("div");
    tabs.className="vt-fixed-tabs";
    tabs.setAttribute("role","tablist");
    bar.appendChild(tabs);
    return bar;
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
    if(slot)slot.replaceChildren();
    document.body.classList.remove("vt-has-fixed-tabbar");
  }
  function screenKey(){
    return typeof state!=="undefined"
      ?String(state.dept||"")+":"+String(state.screen||""):"";
  }
  function mountBar(bar,keyOverride){
    var slot=slotEl(true);
    if(!slot)return;
    if(slot.firstElementChild!==bar){
      slot.replaceChildren(bar);
    }
    var key=keyOverride||screenKey();
    slot.dataset.vtTabKey=key;
    document.body.classList.add("vt-has-fixed-tabbar");
  }
  function decorate(bar){
    bar.classList.add("vt-fixed-tabbar");
    var list=tabListOf(bar);
    if(!list&&bar.classList.contains("filter-row")){
      /* Hàng chip lọc cấp màn (Hồ sơ nhân sự: chip bộ phận)
         thành vùng tab cuộn ngang bên trái thanh cố định. */
      list=document.createElement("div");
      list.className="vt-fixed-tabs";
      list.setAttribute("role","tablist");
      Array.prototype.slice.call(bar.childNodes).forEach(
        function(n){
          if(!(n.classList
            &&(n.classList.contains("vt-tabbar-right")
              ||n.classList.contains("list-search")
              ||n.classList.contains("vt-weigh-tools")
              ||n.classList.contains("vt-df-wrap"))))
            list.appendChild(n);
        });
      bar.insertBefore(list,bar.firstChild);
    }
    if(list){
      list.classList.add("vt-fixed-tabs");
      list.querySelectorAll("button").forEach(function(tab){
        tab.classList.add("vt-fixed-tab");
        var on=tab.classList.contains("on")
          ||tab.classList.contains("active")
          ||tab.getAttribute("aria-selected")==="true";
        tab.setAttribute("aria-selected",on?"true":"false");
      });
    }
    /* Mọi cụm còn lại trong thanh (tìm kiếm, nút chức năng,
       công cụ) dồn vào ô phải cùng hàng như mẫu KPI; tab
       luôn trái, không căn giữa/xếp dọc lệch hàng. */
    var slot=rightSlot(bar);
    Array.prototype.slice.call(bar.children).forEach(function(el){
      if(el!==list&&el!==slot)slot.appendChild(el);
    });
    var searches=slot.querySelectorAll(".list-search");
    for(var i=0;i<searches.length-1;i++)searches[i].remove();
    dedupeRightCluster(bar);
    if(!slot.children.length)slot.remove();
  }
  /* Màn chỉ có ô tìm kiếm cấp màn (Kiểm kho): tìm kiếm lên
     ô phải thanh cố định, nội dung gọn bên dưới. Tìm kiếm
     trong panel/bảng/form giữ nguyên tại chỗ. */
  /* Chỉ một ô tìm kiếm cấp màn ở ô phải: render/delta sinh
     ô mới thì thay ô cũ (giữ chữ đang gõ + focus), không
     cộng dồn nhiều ô trùng trên thanh cố định. */
  function mountSearch(bar,search){
    if(!search)return;
    var slot=rightSlot(bar);
    var olds=slot.querySelectorAll(".list-search");
    var value="",focused=false;
    olds.forEach(function(old){
      if(old===search)return;
      var inp=old.querySelector("input");
      if(inp){
        if(inp.value)value=inp.value;
        if(document.activeElement===inp)focused=true;
      }
      old.remove();
    });
    slot.appendChild(search);
    var input=search.querySelector("input");
    if(input&&value&&!input.value)input.value=value;
    if(input&&focused&&document.activeElement!==input){
      input.focus();
      try{input.setSelectionRange(input.value.length,
        input.value.length);}catch(err){}
    }
  }
  /* Chống nhân bản cụm chức năng ô phải toàn app: mỗi lượt
     render/delta, nút/cụm thật mới dời lên thanh thay cụm
     cũ cùng danh tính (act+arg+nhãn hoặc loại cụm), giữ
     cụm mới nhất, chỉ một cụm chức năng phải. */
  function dedupeRightCluster(bar){
    if(!bar)return;
    [".kpi-period-bar",".vt-df-wrap",".list-search",
     ".mkt483-bar",".report-date-bar"].forEach(function(sel){
      var els=bar.querySelectorAll(sel);
      for(var i=0;i<els.length-1;i++)els[i].remove();
    });
    var slot=bar.querySelector(":scope > .vt-tabbar-right");
    if(!slot)return;
    var seen={};
    Array.prototype.slice.call(slot.children).forEach(
      function(el){
        var key=null;
        if(el.matches("button,a")){
          key="btn:"+(el.dataset.act||"")+"|"
            +(el.dataset.arg||"")+"|"
            +el.textContent.trim().replace(/\s+/g," ");
        }else if(el.classList.contains("vt-shell-action")){
          key="btn:"+(el.dataset.act||"")+"|"
            +(el.dataset.arg||"")+"|"
            +el.textContent.trim().replace(/\s+/g," ");
        }
        if(!key)return;
        if(seen[key])seen[key].remove();
        seen[key]=el;
      });
  }
  function topSearch(content){
    var found=null;
    content.querySelectorAll(".list-search").forEach(function(el){
      if(found||el.closest(".panel,.modal,form,.vt-fixed-tabbar"))
        return;
      found=el;
    });
    return found;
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
      function(bar){
        if(bar.closest(".modal"))return false;
        /* Chip lọc trong panel/form là lọc phụ, giữ tại chỗ;
           chỉ hàng chip cấp màn mới thành thanh chính. */
        if(bar.classList.contains("filter-row")
          &&bar.closest(".panel,form,.hrm48-form"))
          return false;
        return true;
      });
    /* Ưu tiên thanh tab thật; không có thì hàng chip lọc. */
    bars.sort(function(a,b){
      var af=a.classList.contains("filter-row")?1:0;
      var bf=b.classList.contains("filter-row")?1:0;
      return af-bf;
    });
    if(!bars.length){
      /* App Shell đã gắn khung registry đồng bộ trước render.
         Thanh thật chưa sinh (dữ liệu chưa về) thì giữ khung;
         nút/lịch/tìm kiếm thật chèn muộn được nhận vào ô phải.
         Màn bar:null đã được 0495 gỡ khung trước render. */
      var slot=slotEl(false);
      var mounted=slot&&slot.querySelector(".vt-fixed-tabbar");
      var key=screenKey();
      if(mounted&&slot.dataset.vtTabKey===key){
        moveHeadActions(content,mounted);
        moveDateControls(content,mounted);
        mountSearch(mounted,topSearch(content));
        dedupeRightCluster(mounted);
      }else if(headActions(content).length||topSearch(content)
        ||content.querySelector(".vt-df-wrap,.mkt483-bar")){
        var created=makeActionBar();
        moveHeadActions(content,created);
        moveDateControls(content,created);
        mountSearch(created,topSearch(content));
        dedupeRightCluster(created);
        mountBar(created);
      }else if(fromRender&&slot
          &&slot.dataset.vtTabKey!==key){
        /* Thanh còn sót của màn trước, màn đích không khai báo
           khung: gỡ để không hiện nút sai màn/quyền. */
        clearSlot();
        slot.dataset.vtTabKey=key;
      }
      return;
    }
    bars.forEach(decorate);
    moveHeadActions(content,bars[0]);
    moveDateControls(content,bars[0]);
    var straySearch=topSearch(content);
    mountSearch(bars[0],straySearch);
    dedupeRightCluster(bars[0]);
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
    var LATE_SEL=BAR_SEL+",.page-head .row-actions,"
      +".list-search,.vt-df-wrap,.mkt483-bar";
    new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){
        var nodes=muts[i].addedNodes;
        for(var j=0;j<nodes.length;j++){
          var n=nodes[j];
          if(n.nodeType===1&&(n.matches(LATE_SEL)
              ||n.querySelector(LATE_SEL))){queue();return;}
        }
      }
    }).observe(contentEl,{childList:true,subtree:true});
  }
  try{normalize(true);}catch(err){}
})();
