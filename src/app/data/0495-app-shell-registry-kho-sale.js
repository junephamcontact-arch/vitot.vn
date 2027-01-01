"use strict";
/* App Shell Đợt 1 (June duyệt 20:36 01/01/2027):
   slot thanh cố định thật trong index.html + registry khai báo
   Kho/Sale/Chương trình Sale. Khung tab/nút/tìm kiếm hiện đồng
   bộ ngay khi chuyển màn, trước dữ liệu; nội dung cũ giữ nguyên,
   thanh thật có số lượng của renderer thay vào khi dữ liệu về.
   Ship/Vận đơn/Thu ngân khóa không chạm. */
(function(){
  if(window.__vtAppShell495)return;
  window.__vtAppShell495=true;
  var LOCKED={ship:1,vandon:1,thungan:1};
  function tabs(items,attr){
    return {tabs:items.map(function(x){
      return {label:x[1],attr:attr,value:x[0]};})};
  }
  var WEIGH=tabs([["cho","Chờ cân"],["het-hang","Hết hàng"],
    ["cho-xac-nhan","Chờ xác nhận"],["da-dat","Đã mua"],
    ["huy","Hủy"]],"data-vt-weigh-tab");
  var PROMO={tabs:[
    {label:"Danh sách chương trình",act:"promo-tab-list"},
    {label:"Tạo chương trình",act:"promo-tab-create"}]};
  var REGISTRY={
    "kho:nhap-hang":{actions:[["Tạo phiếu nhập","form:stock-in"]],
      search:"Tìm mã phiếu, sản phẩm, người"},
    "kho:xuat-hang":{actions:[["Tạo phiếu xuất","form:stock-out"]],
      search:"Tìm mã phiếu, sản phẩm, người"},
    "kho:kiem-kho":{actions:[["Tạo phiếu kiểm kho","form:stock-check"]],
      search:"Tìm phiếu kiểm, sản phẩm, tên tài khoản người kiểm..."},
    "kho:che-bien":{actions:[["Tạo phiếu chế biến","form:process"]],
      search:"Tìm mã phiếu, sản phẩm, người"},
    "kho:phieu-can":{select:{label:"Phiếu cân Kho",
      attr:"data-vt-weigh-kho-tab",value:"cho",
      options:[["cho","Chờ cân"],["cho-xac-nhan","Chờ xác nhận"],
        ["da-dat","Đã mua"],["het-hang","Hết hàng"],["huy","Hủy"]]}},
    "kho:tra-cuu-ton":Object.assign(
      tabs([["all","Tất cả"],["con","Còn hàng"],
        ["sap-het","Sắp hết"],["het","Hết hàng"]],
        "data-vt451-inv-tab"),
      {search:"Tìm Tên sản phẩm, Mã mẫu",
       searchAttr:"data-vt451-inv-q",
       actions:[["Tải lại tồn","","data-vt451-inv-reload"]]}),
    "kho:lich-su":Object.assign(
      tabs([["all","Tất cả"],["in","Nhập"],["out","Xuất"],
        ["process","Chế biến"],["weigh","Cân"],["check","Kiểm"],
        ["proposal","Đề xuất"]],"data-vt451-hist-type"),
      {search:"Tìm mã phiếu, người tạo, sản phẩm…",
       searchAttr:"data-vt451-hist-q"}),
    "kho:de-xuat-nhap":{bar:null},
    "kho:doi-soat":{bar:null},
    "kho:trang-chu":{bar:null},
    "sale:phieu-can":WEIGH,
    /* June 22:13 01/01/2027: tài khoản Sale bỏ hẳn Tạo
       chương trình, chỉ danh sách + tìm kiếm trong nội dung. */
    "sale:chuong-trinh":{bar:null},
    "sale:chuong-trinh-sale":{bar:null},
    "admin:chuong-trinh-sale":PROMO,
    "giamdoc:chuong-trinh-sale":PROMO,
    "admin:phieu-can-admin":WEIGH,
    "giamdoc:phieu-can-admin":WEIGH,
    "sale:tong-quan-sale":{bar:null},
    "sale:ke-hoach-kpi":{bar:null},
    "sale:danh-gia":{bar:null}
  };
  window.__vtAppShellRegistry=REGISTRY;
  function slot(){
    var content=document.getElementById("content");
    var main=content&&content.parentElement;
    if(!main)return null;
    var el=main.querySelector(":scope > .vt-fixed-tabbar-slot");
    if(!el){
      el=document.createElement("div");
      el.className="vt-fixed-tabbar-slot";
      main.insertBefore(el,content);
    }
    return el;
  }
  function buildBar(def,key){
    var bar=document.createElement("div");
    bar.className="vt-fixed-tabbar vt-shell495-bar";
    bar.dataset.vtShellKey=key;
    var list=document.createElement("div");
    list.className="vt-fixed-tabs";
    list.setAttribute("role","tablist");
    (def.tabs||[]).forEach(function(t,i){
      var on=def.active
        ?(t.value===def.active||t.go===def.active||t.act===def.active)
        :i===0;
      var b=document.createElement("button");
      b.type="button";b.className="vt-fixed-tab"+(on?" on":"");
      b.setAttribute("role","tab");
      b.setAttribute("aria-selected",on?"true":"false");
      if(t.act)b.dataset.act=t.act;
      if(t.go)b.dataset.go=t.go;
      if(t.attr)b.setAttribute(t.attr,t.value);
      b.textContent=t.label;
      list.appendChild(b);
    });
    if(def.select){
      var wrap=document.createElement("label");
      wrap.className="vt499-kho-select";
      var cap=document.createElement("span");
      cap.textContent=def.select.label;wrap.appendChild(cap);
      var sel=document.createElement("select");
      sel.setAttribute(def.select.attr,"");
      sel.setAttribute("aria-label","Chọn trạng thái phiếu cân Kho");
      def.select.options.forEach(function(x){
        var o=document.createElement("option");
        o.value=x[0];o.textContent=x[1];
        if(x[0]===def.select.value)o.selected=true;
        sel.appendChild(o);
      });
      wrap.appendChild(sel);list.appendChild(wrap);
    }
    bar.appendChild(list);
    var right=document.createElement("div");
    right.className="vt-tabbar-right";
    (def.rightTabs||[]).forEach(function(t){
      var b=document.createElement("button");
      b.type="button";
      b.className="vt-fixed-tab vt-shell-right-tab"+(t.on?" on":"");
      if(t.act)b.dataset.act=t.act;
      if(t.go)b.dataset.go=t.go;
      if(t.attr)b.setAttribute(t.attr,t.value);
      b.textContent=t.label;
      right.appendChild(b);
    });
    if(def.search){
      var label=document.createElement("label");
      label.className="list-search vt-shell495-search";
      var input=document.createElement("input");
      input.type="search";input.placeholder=def.search;
      input.setAttribute("aria-label",def.search);
      if(def.searchAttr)input.setAttribute(def.searchAttr,"");
      label.appendChild(input);right.appendChild(label);
    }
    (def.actions||[]).forEach(function(a){
      var b=document.createElement("button");
      b.type="button";
      b.className="btn primary sm vt-tabbar-action vt-shell-action";
      if(a[1])b.dataset.act=a[1];
      if(a[2])b.setAttribute(a[2],"");
      if(a[3])b.dataset.arg=a[3];
      if(a[4])b.dataset.go=a[4];
      b.innerHTML='<span class="btn-label"></span>';
      b.firstChild.textContent=a[0];
      right.appendChild(b);
    });
    if(def.date){
      var date=document.createElement("button");
      date.type="button";
      date.className="btn sm vt-shell-date";
      date.disabled=true;
      date.textContent=def.date;
      right.appendChild(date);
    }
    if(right.children.length)bar.appendChild(right);
    return bar;
  }
  function mountShell(dept,screen){
    if(!document.body.classList.contains("authed"))return false;
    if(LOCKED[dept])return false;
    var key=dept+":"+screen;
    var def=REGISTRY[key];
    if(!def)return false;
    var el=slot();
    if(!el)return false;
    if(def.bar===null){
      if(el.dataset.vtTabKey!==key)el.replaceChildren();
      el.dataset.vtTabKey=key;
      document.body.classList.remove("vt-has-fixed-tabbar");
      return true;
    }
    var current=el.querySelector(".vt-fixed-tabbar");
    if(current&&el.dataset.vtTabKey===key)return true;
    el.replaceChildren(buildBar(def,key));
    el.dataset.vtTabKey=key;
    document.body.classList.add("vt-has-fixed-tabbar");
    return true;
  }
  window.__vtAppShellMount=mountShell;
  if(typeof go==="function"){
    var origGo=go;
    go=function(screen){
      if(typeof state!=="undefined"){
        var target=String(screen||"");
        if((state.dept==="admin"||state.dept==="giamdoc")
            &&(target==="chuong-trinh"||target==="sale:chuong-trinh"))
          target="chuong-trinh-sale";
        mountShell(String(state.dept||""),target);
      }
      return origGo(screen);
    };
    window.go=go;
  }
  if(typeof renderScreen==="function"){
    var origRender=renderScreen;
    renderScreen=function(opts){
      if(typeof state!=="undefined")
        mountShell(String(state.dept||""),
          String(state.screen||""));
      var out=origRender(opts);
      /* Renderer chưa sinh thanh thật (dữ liệu chưa về) thì
         giữ khung registry; thanh thật đã có thì 0491 đã thay. */
      if(typeof state!=="undefined"){
        var el=slot();
        if(el&&!el.querySelector(".vt-fixed-tabbar"))
          mountShell(String(state.dept||""),
            String(state.screen||""));
      }
      return out;
    };
    window.renderScreen=renderScreen;
  }
  if(typeof state!=="undefined")
    mountShell(String(state.dept||""),String(state.screen||""));
})();
