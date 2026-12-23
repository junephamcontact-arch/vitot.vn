"use strict";
/* v2.221226.46 (June 23/12/2026):
   - Sidebar/Drawer chỉ một mục con đang chọn + một nhóm cha chứa nó.
   - Breadcrumb từng cấp bấm quay lại đúng cấp.
   - Cài đặt/Bảo mật không biểu đồ đo, giữ chức năng/cảnh báo gọn.
   Không đổi diện mạo ngoài các điểm June chốt. */
(function(){
  if(window.__vt46Nav) return;
  window.__vt46Nav=true;
  var style=document.createElement("style");
  style.textContent=
    ".breadcrumb .bc-link{appearance:none;border:0;background:none;padding:0;margin:0;"
    +"font:inherit;color:inherit;cursor:pointer;text-decoration:none}"
    +".breadcrumb .bc-link:hover,.breadcrumb .bc-link:focus-visible{text-decoration:underline;text-underline-offset:2px}"
    +".breadcrumb .bc-link.bc-dept{color:var(--vt-accent-strong,var(--brand-strong))}"
    +".breadcrumb .bc-link.bc-cur{color:var(--text);font-weight:600}";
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

  function breadcrumbTargets(){
    var d=dept(); if(!d) return [];
    var found=groupOf(state.screen);
    var title=(typeof TITLES!=="undefined"&&TITLES[state.dept+":"+state.screen])||"";
    var out=[{label:d.name,screen:d.home,cls:"bc-dept"}];
    if(found&&found.group[0]!==d.name&&found.group[0]!==title){
      var kids=(found.group[1]||[]).filter(function(it){return it[0]!==d.home;});
      /* Cấp nhóm quay về màn đầu của nhóm; riêng Kinh doanh về Sale. */
      var target=(found.group[0]==="Kinh doanh"&&kids.some(function(it){return it[0]==="kd-sale";}))
        ?"kd-sale":(kids[0]?kids[0][0]:d.home);
      if(!(state.screen===d.home&&found.group[0]==="Trang chủ"))
        out.push({label:found.group[0],screen:target,cls:"bc-group"});
    }
    if(title) out.push({label:title,screen:state.screen,cls:"bc-cur"});
    return out;
  }
  function decorateBreadcrumb(){
    var bc=document.querySelector("#content .breadcrumb");
    if(!bc) return;
    var targets=breadcrumbTargets();
    if(!targets.length) return;
    var sig=state.dept+":"+state.screen+":"+targets.map(function(x){return x.label+"="+x.screen;}).join("|");
    if(bc.getAttribute("data-vt46-bc")===sig&&bc.querySelector(".bc-link")) return;
    bc.setAttribute("data-vt46-bc",sig);
    bc.innerHTML=targets.map(function(x,i){
      return (i?'<span class="bc-sep" aria-hidden="true">›</span>':"")
        +'<button type="button" class="bc-link '+x.cls+'" data-vt-bc-go="'
        +String(x.screen).replace(/"/g,"&quot;")+'"'
        +(i===targets.length-1?' aria-current="page"':"")
        +' aria-label="Về '+String(x.label).replace(/"/g,"&quot;")+'">'
        +String(x.label).replace(/&/g,"&amp;").replace(/</g,"&lt;")
        +"</button>";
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
