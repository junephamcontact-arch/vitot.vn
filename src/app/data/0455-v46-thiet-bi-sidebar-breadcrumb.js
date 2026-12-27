"use strict";
/* Sidebar/Drawer chỉ một mục con đang chọn + một nhóm cha chứa nó.
   Breadcrumb chuẩn June 27/12/2026: gốc là nhóm Sidebar (không bấm),
   cấp giữa bấm về đúng cấp đó, màn hiện tại không bấm. Không dùng
   tên bộ phận/Admin làm gốc. Cài đặt/Bảo mật không biểu đồ đo. */
(function(){
  if(window.__vt46Nav) return;
  window.__vt46Nav=true;
  var style=document.createElement("style");
  style.textContent=
    ".breadcrumb .bc-link{appearance:none;border:0;background:none;padding:0;margin:0;"
    +"font:inherit;color:inherit;cursor:pointer;text-decoration:none}"
    +".breadcrumb .bc-link:hover,.breadcrumb .bc-link:focus-visible{text-decoration:underline;text-underline-offset:2px}"
    +".breadcrumb .bc-root{color:var(--vt-accent-strong,var(--brand-strong));font-weight:600}"
    +".breadcrumb .bc-cur{color:var(--text);font-weight:600}";
  document.head.appendChild(style);

  function dept(){ return (typeof DEPTS!=="undefined"&&typeof state!=="undefined")?DEPTS[state.dept]:null; }
  function groupOf(screen){
    var d=dept(); if(!d) return null;
    var found=null;
    (d.groups||[]).forEach(function(g,gi){
      (g[1]||[]).forEach(function(it){
        if(it[0]===screen&&!found) found={group:g,gi:gi,item:it};
      });
    });
    return found;
  }
  function hubScreen(){
    return (typeof TREE_SCREEN_HUB!=="undefined")?TREE_SCREEN_HUB[state.screen]:null;
  }

  function enforceOneActive(root){
    if(!root||typeof state==="undefined") return;
    var items=Array.prototype.slice.call(root.querySelectorAll(".nav-item[data-go]"));
    var parents=Array.prototype.slice.call(root.querySelectorAll(".nav-group-btn"));
    if(!items.length&&!parents.length) return;
    var d=dept();
    var homeParent=null;
    parents.forEach(function(p){
      if(p.classList.contains("vt-home-parent")||p.getAttribute("data-home-go")===((d||{}).home))
        homeParent=p;
    });
    var chosen=null;
    if(d&&state.screen===d.home&&homeParent){
      chosen=homeParent;
    }else{
      var exact=items.filter(function(el){return el.getAttribute("data-go")===state.screen;});
      /* Trùng route ở HCNS/Chung: ưu tiên mục thuộc nhóm đang mở,
         vẫn chỉ một mục sáng. */
      chosen=exact.filter(function(el){
        var prev=el.previousElementSibling,parent=null;
        while(prev){ if(prev.classList&&prev.classList.contains("nav-group-btn")){parent=prev;break;} prev=prev.previousElementSibling; }
        return parent&&parent.getAttribute("aria-expanded")==="true";
      })[0]||exact[0]||null;
      if(!chosen){
        var hub=hubScreen();
        chosen=items.filter(function(el){return hub&&el.getAttribute("data-go")===hub;})[0]||null;
      }
    }
    items.forEach(function(el){
      var on=el===chosen;
      el.classList.toggle("active",on);
      if(on) el.setAttribute("aria-current","page");
      else el.removeAttribute("aria-current");
      /* Cấp con bỏ icon theo chuẩn cha/con, kể cả Drawer sao chép. */
      if(el.classList.contains("in-group"))
        el.querySelectorAll(":scope>svg.ic").forEach(function(s){s.remove();});
    });
    var activeParent=null;
    if(chosen&&chosen.classList.contains("nav-group-btn")){
      activeParent=chosen;
    }else if(chosen){
      var prev=chosen.previousElementSibling;
      while(prev){
        if(prev.classList&&prev.classList.contains("nav-group-btn")){activeParent=prev;break;}
        prev=prev.previousElementSibling;
      }
    }
    parents.forEach(function(p){
      var on=p===activeParent;
      p.classList.toggle("has-active",on);
      if(p!==chosen){
        p.classList.remove("active","current");
        if(p.getAttribute("aria-current")==="page") p.removeAttribute("aria-current");
      }else{
        p.classList.add("current");
        p.setAttribute("aria-current","page");
      }
    });
  }
  function enforceTabbar(){
    var bar=document.getElementById("tabbar"); if(!bar||typeof state==="undefined") return;
    var items=Array.prototype.slice.call(bar.querySelectorAll("[data-go]"));
    var chosen=items.filter(function(el){return el.getAttribute("data-go")===state.screen;})[0]||null;
    if(!chosen){
      var hub=hubScreen(),found=groupOf(state.screen);
      chosen=items.filter(function(el){
        return (hub&&el.getAttribute("data-go")===hub)
          ||(found&&found.group[1].some(function(it){return it[0]===el.getAttribute("data-go");}));
      })[0]||null;
    }
    items.forEach(function(el){
      var on=el===chosen;
      el.classList.toggle("active",on);
      if(on) el.setAttribute("aria-current","page");
      else el.removeAttribute("aria-current");
    });
  }

  function bcLabel(screen,fallback){
    return (typeof navLabel==="function")
      ?navLabel(screen,fallback):fallback;
  }
  function bcGroupLabel(name){
    return (typeof navGroupLabel==="function")
      ?navGroupLabel(name):name;
  }
  function bcTitle(screen){
    var t=(typeof TITLES!=="undefined"
      &&TITLES[state.dept+":"+screen])||"";
    if(!t&&typeof S!=="undefined"&&S[state.dept+":"+screen])
      t=S[state.dept+":"+screen].title||"";
    return bcLabel(screen,t||screen);
  }
  function findSidebarItem(screen){
    var d=dept(); if(!d) return null;
    var matches=[];
    (d.groups||[]).forEach(function(g,gi){
      (g[1]||[]).forEach(function(it){
        if(it[0]===screen)
          matches.push({group:g,gi:gi,item:it});
      });
    });
    if(!matches.length) return null;
    /* Trùng route: ưu tiên nhóm Sidebar đang chứa màn theo
       bản đồ cây Admin; không có bản đồ thì mục đầu tiên. */
    if((state.dept==="admin"||state.dept==="giamdoc")
        &&typeof TREE_SCREEN_GROUP!=="undefined"
        &&TREE_SCREEN_GROUP[screen]!=null){
      var preferred=matches.filter(function(x){
        return x.gi===TREE_SCREEN_GROUP[screen];
      })[0];
      if(preferred) return preferred;
    }
    return matches[0];
  }
  function hubForScreen(screen){
    var hub=hubScreen();
    if(hub&&hub!==screen) return hub;
    if(typeof TREE_HUBS!=="undefined"){
      var ids=Object.keys(TREE_HUBS);
      for(var i=0;i<ids.length;i++){
        var items=TREE_HUBS[ids[i]].items||[];
        if(items.some(function(it){return it[0]===screen;}))
          return ids[i];
      }
    }
    return null;
  }
  function breadcrumbTargets(){
    var d=dept(); if(!d||!state.screen) return [];
    var screen=state.screen;
    var settings={
      "cai-dat-tai-khoan":"Tài khoản & tổ chức",
      "cai-dat-phan-quyen":"Vai trò & phân quyền",
      "cai-dat-bao-mat":"Bảo mật & thiết bị",
      "cai-dat-ket-noi":"Kết nối & đồng bộ",
      "cai-dat-nghiep-vu":"Cấu hình nghiệp vụ",
      "cai-dat-du-lieu":"Dữ liệu & sao lưu",
      "cai-dat-nhat-ky":"Nhật ký & giám sát",
      "cai-dat-giao-dien":"Giao diện"
    };
    if(screen==="cai-dat")
      return [{label:bcGroupLabel("Cài đặt"),cls:"bc-root"},
        {label:"Tổng quan cài đặt",cls:"bc-cur"}];
    if(settings[screen])
      return [{label:bcGroupLabel("Cài đặt"),cls:"bc-root"},
        {label:"Tổng quan cài đặt",screen:"cai-dat",cls:"bc-group"},
        {label:bcTitle(screen),cls:"bc-cur"}];
    if(screen==="cai-dat-ca-nhan")
      return [{label:"Tài khoản",cls:"bc-root"},
        {label:"Cài đặt cá nhân",cls:"bc-cur"}];
    if(state.dept==="kho"&&screen==="tao-don")
      return [{label:bcGroupLabel("Vận hành"),cls:"bc-root"},
        {label:"Tạo đơn",cls:"bc-cur"}];
    if(screen==="chuc-nang")
      return [{label:"Chức năng",cls:"bc-cur"}];

    var exact=findSidebarItem(screen);
    if(exact){
      var root=bcGroupLabel(exact.group[0]);
      var current=bcLabel(screen,exact.item[1]||bcTitle(screen));
      if(root===current
          ||(screen===d.home
            &&(root==="Trang chủ"||root==="Tổng quan")))
        return [{label:current,cls:"bc-cur"}];
      return [{label:root,cls:"bc-root"},
        {label:current,cls:"bc-cur"}];
    }

    var hub=hubForScreen(screen);
    var hubItem=hub?findSidebarItem(hub):null;
    if(hubItem){
      var hubLabel=bcLabel(hub,hubItem.item[1]||bcTitle(hub));
      var curLabel=bcTitle(screen);
      if(hubLabel===curLabel)
        return [{label:bcGroupLabel(hubItem.group[0]),cls:"bc-root"},
          {label:curLabel,cls:"bc-cur"}];
      return [{label:bcGroupLabel(hubItem.group[0]),cls:"bc-root"},
        {label:hubLabel,screen:hub,cls:"bc-group"},
        {label:curLabel,cls:"bc-cur"}];
    }
    if((state.dept==="admin"||state.dept==="giamdoc")
        &&typeof TREE_SCREEN_GROUP!=="undefined"
        &&TREE_SCREEN_GROUP[screen]!=null
        &&d.groups[TREE_SCREEN_GROUP[screen]]){
      return [{label:bcGroupLabel(
          d.groups[TREE_SCREEN_GROUP[screen]][0]),cls:"bc-root"},
        {label:bcTitle(screen),cls:"bc-cur"}];
    }
    /* Màn không thuộc Sidebar: chỉ hiện tên màn, không bịa gốc
       Admin/bộ phận. */
    return [{label:bcTitle(screen),cls:"bc-cur"}];
  }
  function decorateBreadcrumb(){
    var bc=document.querySelector("#content .breadcrumb");
    if(!bc) return;
    var targets=breadcrumbTargets();
    if(!targets.length) return;
    var sig=state.dept+":"+state.screen+":"+targets.map(function(x){
      return x.label+"="+(x.screen||"");
    }).join("|");
    if(bc.getAttribute("data-vt-bc")===sig
        &&bc.querySelector(".bc-root,.bc-cur")) return;
    bc.setAttribute("data-vt-bc",sig);
    bc.removeAttribute("data-vt46-bc");
    bc.innerHTML=targets.map(function(x,i){
      var label=String(x.label).replace(/&/g,"&amp;")
        .replace(/</g,"&lt;").replace(/>/g,"&gt;");
      var sep=i?'<span class="bc-sep" aria-hidden="true">›</span>':"";
      /* Chỉ cấp giữa mới là nút điều hướng. Gốc Sidebar và màn
         hiện tại là chữ thường, không bấm/không tải lại màn. */
      if(i>0&&i<targets.length-1&&x.screen)
        return sep+'<button type="button" class="bc-link '+x.cls
          +'" data-vt-bc-go="'
          +String(x.screen).replace(/"/g,"&quot;")
          +'" aria-label="Về '+label+'">'+label+"</button>";
      return sep+'<span class="'+x.cls+'"'
        +(i===targets.length-1?' aria-current="page"':"")
        +">"+label+"</span>";
    }).join("");
  }
  function removeSettingsChart(){
    if(typeof state==="undefined"||!/^cai-dat($|-)/.test(String(state.screen||""))) return;
    document.querySelectorAll("#content .vt-rchart").forEach(function(el){el.remove();});
  }
  function decorateAll(){
    enforceOneActive(document.getElementById("sideNav"));
    enforceOneActive(document.getElementById("dsNavBody"));
    enforceTabbar();
    decorateBreadcrumb();
    removeSettingsChart();
  }
  window.vitotV46Decorate=decorateAll;

  document.addEventListener("click",function(e){
    var btn=e.target.closest&&e.target.closest("[data-vt-bc-go]");
    if(!btn) return;
    e.preventDefault();
    var screen=btn.getAttribute("data-vt-bc-go");
    if(screen&&typeof go==="function") go(screen);
  },true);

  if(typeof dsBreadcrumb==="function"){
    var origBreadcrumb=dsBreadcrumb;
    dsBreadcrumb=function(){
      var r=origBreadcrumb.apply(this,arguments);
      decorateBreadcrumb();
      return r;
    };
    window.dsBreadcrumb=dsBreadcrumb;
  }
  if(typeof renderNav==="function"){
    var origNav=renderNav;
    renderNav=function(){ var r=origNav.apply(this,arguments); decorateAll(); return r; };
    window.renderNav=renderNav;
  }
  if(typeof renderScreen==="function"){
    var origScreen=renderScreen;
    renderScreen=function(opts){
      var r=origScreen.apply(this,arguments);
      decorateAll();
      if(window.requestAnimationFrame) requestAnimationFrame(decorateAll);
      return r;
    };
    window.renderScreen=renderScreen;
  }
  var drawer=document.getElementById("dsNavBody");
  if(drawer&&window.MutationObserver){
    new MutationObserver(function(){ enforceOneActive(drawer); })
      .observe(drawer,{childList:true});
  }
  decorateAll();
})();
