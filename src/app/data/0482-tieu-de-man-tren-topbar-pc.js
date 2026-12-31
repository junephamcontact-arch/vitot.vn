"use strict";
/* v6.311226.7 (June 31/12/2026): bỏ nút thu gọn sidebar trên
   PC/Tablet, đưa tiêu đề tab/màn chính lên topbar tại vị trí đó.
   Tiêu đề trong nội dung được đánh dấu để CSS ẩn chữ lặp trên
   PC. v6.311226.14: bỏ breadcrumb toàn app PC/Mobile; nút hướng
   dẫn/làm mới của màn lên cạnh tiêu đề topbar PC để không chiếm
   dòng riêng. Mobile giữ nút menu drawer + tiêu đề/nút hướng dẫn
   trong nội dung, không đổi chức năng/logic/phân quyền.
   v6.311226.19: rà toàn app, tiêu đề lặp ngoài .page-head
   (.sm-top h2 Vận đơn/Kho, panel đầu màn) cũng ẩn trên PC;
   nút hướng dẫn lên topbar, Xuất Excel giữ cạnh phải nội dung. */
(function(){
  if(window.__vtTopbarTitle) return;
  window.__vtTopbarTitle=true;

  var lastSig="";
  var scheduled=false;

  function cleanText(el){
    if(!el) return "";
    var clone=el.cloneNode(true);
    clone.querySelectorAll(
      "button,.cfg-ctl,.guide-btn,.refresh-btn,svg")
      .forEach(function(x){ x.remove(); });
    return String(clone.textContent||"")
      .replace(/\s+/g," ").trim();
  }
  function fallbackTitle(bcTitle){
    var dept="",screen="";
    try{
      dept=String((typeof state!=="undefined"&&state.dept)||"");
      screen=String((typeof state!=="undefined"&&state.screen)||"");
    }catch(e){}
    var lookup=(dept==="giamdoc"?"admin":dept)+":"+screen;
    var title="";
    try{
      title=(typeof TITLES!=="undefined"&&TITLES[lookup])||"";
      if(!title&&typeof S!=="undefined"&&S[lookup])
        title=S[lookup].title||"";
      if(title&&typeof navLabel==="function")
        title=navLabel(screen,title);
    }catch(e){}
    if(title) return String(title).replace(/\s+/g," ").trim();

    var active=document.querySelector(
      "#sideNav .nav-item.active,#sideNav .nav-group-btn.current");
    if(active){
      var label=active.querySelector(
        "span:not(.bdg):not(.nav-chev)");
      title=cleanText(label||active);
      if(title) return title;
    }
    return bcTitle||"";
  }
  function ensureTitleEl(head){
    var title=head.querySelector("#pcScreenTitle");
    if(!title){
      title=document.createElement("div");
      title.id="pcScreenTitle";
      title.className="pc-screen-title";
      title.setAttribute("aria-live","polite");
      head.insertBefore(title,head.firstChild);
    }else if(head.firstChild!==title){
      head.insertBefore(title,head.firstChild);
    }
    return title;
  }
  function syncTopbarActions(head,titleEl,h1,sig){
    var pageHead=h1?h1.closest(
      ".page-head,.sm-top,.panel-head"):null;
    var current=pageHead?Array.prototype.slice.call(
      pageHead.querySelectorAll(
        ".guide-btn,.refresh-btn")):[];
    var inTopbar=Array.prototype.slice.call(
      head.querySelectorAll(".vt-topbar-action"));
    if(window.innerWidth<768){
      inTopbar.forEach(function(btn){
        btn.classList.remove("vt-topbar-action");
        if(h1)h1.appendChild(btn);else btn.remove();
      });
      return;
    }
    inTopbar.forEach(function(btn){
      if(current.indexOf(btn)<0
        &&(current.length||btn.dataset.vtScreen!==sig))
        btn.remove();
      else if(current.indexOf(btn)<0)current.push(btn);
    });
    var anchor=titleEl;
    current.forEach(function(btn){
      btn.classList.add("vt-topbar-action");
      btn.dataset.vtScreen=sig;
      if(btn.parentNode!==head||btn.previousSibling!==anchor)
        head.insertBefore(btn,anchor.nextSibling);
      anchor=btn;
    });
  }
  function sync(){
    scheduled=false;
    var head=document.querySelector(".pc-header");
    var shell=document.getElementById("shell");
    if(!head||!shell) return;

    /* June bỏ hẳn phần thu gọn: gỡ nút khỏi DOM, PC luôn hiện
       sidebar đầy đủ. Tablet giữ rail icon điều hướng; Mobile
       dùng drawer riêng nên không mất lối mở menu. */
    head.querySelectorAll(".side-toggle").forEach(function(btn){
      btn.remove();
    });
    if(window.innerWidth>=1024)
      shell.classList.remove("rail","rail-open");

    var bcTitle=cleanText(document.querySelector(
      "#content .breadcrumb .bc-cur"));
    document.querySelectorAll(
      "#content .breadcrumb,#content .page-head .crumb")
      .forEach(function(bc){ bc.remove(); });
    var candidates=Array.prototype.slice.call(
      document.querySelectorAll(
        "#content .page-head h1,#content .sm-top h2,"
        +"#content .screen>.panel:first-child .panel-head h3"));
    var h1=candidates[0]||null;
    var titleText=(h1&&h1.matches(".page-head h1")
      ?cleanText(h1):fallbackTitle(bcTitle))
      ||cleanText(h1);
    var dept="",screen="";
    try{
      dept=String((typeof state!=="undefined"&&state.dept)||"");
      screen=String((typeof state!=="undefined"&&state.screen)||"");
    }catch(e){}
    var sig=dept+":"+screen+":"+titleText;
    var titleEl=ensureTitleEl(head);
    if(sig!==lastSig){
      lastSig=sig;
      titleEl.textContent=titleText;
      titleEl.title=titleText;
      titleEl.hidden=!titleText;
    }
    var duplicate=null;
    candidates.forEach(function(el){
      if(!duplicate&&titleText&&cleanText(el)===titleText)
        duplicate=el;
      el.classList.toggle("vt-title-in-topbar",el===duplicate);
    });
    syncTopbarActions(head,titleEl,duplicate||h1,sig);
  }
  function schedule(){
    if(scheduled) return;
    scheduled=true;
    if(window.requestAnimationFrame)
      window.requestAnimationFrame(sync);
    else setTimeout(sync,0);
  }

  var content=document.getElementById("content");
  if(content&&window.MutationObserver){
    new MutationObserver(schedule).observe(content,{
      childList:true,subtree:true
    });
  }
  var sideNav=document.getElementById("sideNav");
  if(sideNav&&window.MutationObserver){
    new MutationObserver(schedule).observe(sideNav,{
      childList:true,subtree:true,
      attributes:true,attributeFilter:["class"]
    });
  }
  document.addEventListener("click",function(){
    setTimeout(schedule,0);
    setTimeout(schedule,80);
  },true);
  window.addEventListener("resize",schedule);
  window.addEventListener("popstate",schedule);
  schedule();
  setTimeout(schedule,300);
})();
