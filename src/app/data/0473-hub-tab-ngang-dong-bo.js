"use strict";
/* June 28/12/2026: hub điều hướng dạng danh sách dòng -> tab ngang
   như Đơn từ (ảnh 2). Áp cho mọi TREE_HUBS (Sàn TMĐT, Marketing,
   Sale, Kho, Vận đơn, Nhân sự, Lương·Thưởng·Phạt, Kế toán,
   Thu ngân, Quản trị app) + panel chức năng bộ phận Admin +
   Cây vận hành. Hub mở thẳng tab đầu, màn con giữ tab bar active.
   Không đổi chức năng/dữ liệu/quyền/route gốc. Danh sách dữ liệu
   thật và Cài đặt (mô tả + trạng thái + tìm kiếm) giữ nguyên. */
(function(){
  if(window.__vtHubTabs473)return;
  window.__vtHubTabs473=true;
  if(!document.getElementById("vt473-style")){
    var st=document.createElement("style");st.id="vt473-style";
    st.textContent=
      ".vt473-bar{display:flex;align-items:center;gap:10px;padding:10px 12px;margin:0 0 12px}"
      +".vt473-tabs{display:flex;gap:6px;flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none;padding:2px}"
      +".vt473-tabs::-webkit-scrollbar{display:none}"
      +".vt473-tab{appearance:none;border:1px solid var(--border,#dfe7df);background:var(--surface,#fff);color:var(--text,#1c2b1e);"
      +"border-radius:10px;padding:7px 11px;font:inherit;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer;"
      +"display:inline-flex;align-items:center;gap:7px}"
      +".vt473-tab:hover{border-color:#1F6B2E}"
      +".vt473-tab.on{background:#1F6B2E;border-color:#1F6B2E;color:#fff}"
      +".vt473-badge{font-size:11px;font-weight:700;line-height:1;padding:3px 6px;border-radius:999px;"
      +"background:#eef4ee;color:#1F6B2E}"
      +".vt473-tab.on .vt473-badge{background:rgba(255,255,255,.22);color:#fff}"
      +"@media(max-width:640px){.vt473-bar{padding:10px}.vt473-tab{padding:8px 11px}}";
    document.head.appendChild(st);
  }
  function e(v){return typeof esc==="function"?esc(v):String(v==null?"":v);}
  function label(it){
    return typeof navLabel==="function"?navLabel(it[0],it[1]):it[1];
  }
  function tabBar(items,active,hubId){
    return '<div class="panel vt473-bar" data-vt473-hub="'+e(hubId||"")+'">'
      +'<div class="vt473-tabs" role="tablist">'
      +items.map(function(it){
        var badge=(typeof adminBadge==="function")?adminBadge(it[0]):0;
        var on=it[0]===active;
        return '<button type="button" role="tab" class="vt473-tab'+(on?" on":"")+'"'
          +' data-go="'+e(it[0])+'" data-rename="item" data-rename-key="'+e(it[0])+'"'
          +' data-rename-label="'+e(label(it))+'" aria-selected="'+on+'">'
          +e(label(it))
          +(badge?'<span class="vt473-badge">'+badge+'</span>':"")
          +'</button>';
      }).join("")+'</div></div>';
  }
  function hubs(){
    return (typeof TREE_HUBS!=="undefined"&&TREE_HUBS)?TREE_HUBS:{};
  }
  /* Màn con thuộc hub nào: ưu tiên hub chuyên trách khi trùng
     (vd loi-phat thuộc Lương·Thưởng·Phạt). */
  var PREFER={"giam-sat-cham-cong":"luong-thuong-phat",
    "luong":"luong-thuong-phat","loi-phat":"luong-thuong-phat",
    "cay-van-hanh":"cay-luong-kin","luong-kin-van-hanh":"cay-luong-kin"};
  var EXTRA={"cay-luong-kin":{title:"Cây vận hành · Luồng kín",
    items:[["cay-van-hanh","Cây vận hành","tree"],
      ["luong-kin-van-hanh","Luồng kín","route"]]}};
  function hubOf(screen){
    var all=Object.assign({},hubs(),EXTRA);
    if(PREFER[screen]&&all[PREFER[screen]])
      return {id:PREFER[screen],hub:all[PREFER[screen]]};
    var ids=Object.keys(all);
    for(var i=0;i<ids.length;i++){
      var items=all[ids[i]].items||[];
      for(var j=0;j<items.length;j++)
        if(items[j][0]===screen)return {id:ids[i],hub:all[ids[i]]};
    }
    return null;
  }
  window.__vtHubTabs473Api={tabBar:tabBar,hubOf:hubOf};

  /* Hub: tab ngang + mở thẳng tab đầu như Đơn từ mặc định tab 1. */
  var going="";
  if(window.CUSTOM&&typeof CUSTOM.treeHub==="function"){
    CUSTOM.treeHub=function(sc){
      var hub=hubs()[sc.hub];
      if(!hub||!hub.items||!hub.items.length)return "";
      var first=hub.items[0][0];
      if(going!==sc.hub&&typeof go==="function"){
        going=sc.hub;
        setTimeout(function(){
          if(typeof state!=="undefined"&&state.screen===sc.hub)go(first);
          going="";
        },0);
      }
      if(sc.hub==="hcns-nhan-su"||sc.hub==="kd-sale")return "";
      return tabBar(hub.items,first,sc.hub);
    };
  }
  if(window.CUSTOM&&typeof CUSTOM.cayLuongKin==="function"){
    CUSTOM.cayLuongKin=function(){
      var hub=EXTRA["cay-luong-kin"],first=hub.items[0][0];
      if(going!=="cay-luong-kin"&&typeof go==="function"){
        going="cay-luong-kin";
        setTimeout(function(){
          if(typeof state!=="undefined"
            &&(state.screen==="cay-luong-kin"))go(first);
          going="";
        },0);
      }
      return tabBar(hub.items,first,"cay-luong-kin");
    };
  }

  /* Panel chức năng bộ phận Admin (func-row điều hướng thuần)
     -> tab ngang tại chỗ, giữ metrics/nhận định phía trên. */
  function transformFuncPanels(){
    var content=document.getElementById("content");
    if(!content)return;
    content.querySelectorAll(".panel").forEach(function(panel){
      if(panel.classList.contains("vt473-bar"))return;
      var rows=panel.querySelectorAll(":scope > div > button.func-row[data-go]");
      if(rows.length<2)return;
      /* Chỉ panel điều hướng thuần: mọi nút con đều func-row */
      var btns=panel.querySelectorAll("button");
      if(btns.length!==rows.length)return;
      var items=[];
      rows.forEach(function(r){
        var main=r.querySelector(".fr-main b");
        items.push([r.getAttribute("data-go"),
          main?main.textContent.trim():r.textContent.trim(),""]);
      });
      var wrap=document.createElement("div");
      wrap.innerHTML=tabBar(items,"","admin-dept");
      panel.replaceWith(wrap.firstChild);
    });
  }
  /* June 28/12/2026: màn đã là tab chính sidebar (Hồ sơ nhân
     sự, Nhân sự online, Tổng quan hệ thống...) không hiện thêm
     thanh tab hub trùng chính nó. Hub Nhân sự và Sale bỏ hẳn tab bar (June 31/12/2026: tab Sale thừa, lối vào ở sidebar Kinh doanh);
     3 tab Lương·Thưởng·Phạt giữ nguyên. */
  function isSidebarMain(screen){
    if(screen==="nhan-su")return true;
    try{
      var d=(typeof DEPTS!=="undefined")?DEPTS[state.dept]:null;
      return !!d&&(d.groups||[]).some(function(g){
        return (g[1]||[]).some(function(it){return it[0]===screen;});
      });
    }catch(err){return false;}
  }
  function skipTabs(screen,found){
    if(!found)return true;
    if(found.id==="hcns-nhan-su"||found.id==="kd-sale")return true;
    if(found.id!=="luong-thuong-phat"&&isSidebarMain(screen))
      return true;
    return false;
  }
  /* Dọn breadcrumb/tab bar sót của màn cũ sau morph: chỉ một
     breadcrumb trong page-head, không .crumb trùng, tab bar
     đúng hub hiện tại. */
  function cleanupStale(){
    var content=document.getElementById("content");
    if(!content||typeof state==="undefined")return;
    var crumbs=content.querySelectorAll(".breadcrumb");
    if(crumbs.length>1){
      var keep=null;
      crumbs.forEach(function(bc){
        if(!keep&&bc.closest(".page-head"))keep=bc;
      });
      keep=keep||crumbs[0];
      crumbs.forEach(function(bc){if(bc!==keep)bc.remove();});
    }
    if(content.querySelector(".breadcrumb"))
      content.querySelectorAll(".crumb").forEach(function(c){
        c.remove();
      });
    if(state.dept!=="admin"&&state.dept!=="giamdoc")return;
    var found=hubOf(state.screen);
    content.querySelectorAll(".vt473-bar").forEach(function(bar){
      var hubId=bar.getAttribute("data-vt473-hub");
      if(hubId==="admin-dept")return;
      if(!found||skipTabs(state.screen,found)||hubId!==found.id)
        bar.remove();
    });
  }
  /* Màn con của hub: chèn tab bar active sau page-head. */
  function injectChildTabs(){
    if(typeof state==="undefined")return;
    if(state.dept!=="admin"&&state.dept!=="giamdoc")return;
    var found=hubOf(state.screen);
    if(!found||skipTabs(state.screen,found))return;
    var content=document.getElementById("content");
    if(!content||content.querySelector('[data-vt473-hub="'+found.id+'"]'))return;
    var head=content.querySelector(".page-head");
    var wrap=document.createElement("div");
    wrap.innerHTML=tabBar(found.hub.items,state.screen,found.id);
    var bar=wrap.firstChild;
    if(head&&head.parentNode)head.after(bar);
    else{
      var screen=content.querySelector(".screen")||content;
      screen.insertBefore(bar,screen.firstChild);
    }
  }
  function afterRender(){
    try{cleanupStale();transformFuncPanels();injectChildTabs();
      cleanupStale();}catch(err){}
  }
  if(typeof renderScreen==="function"){
    var orig=renderScreen;
    renderScreen=function(opts){
      var r=orig(opts);
      afterRender();
      return r;
    };
    window.renderScreen=renderScreen;
  }
})();
