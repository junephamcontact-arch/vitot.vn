"use strict";
/* v6.311226.7 (June 31/12/2026): bỏ nút thu gọn sidebar trên
   PC/Tablet, đưa tiêu đề tab/màn chính lên topbar tại vị trí đó.
   Tiêu đề trong nội dung được đánh dấu để CSS ẩn chữ lặp trên
   PC; breadcrumb, nút hướng dẫn/làm mới và thao tác của màn giữ
   nguyên. Mobile giữ nút menu drawer + tiêu đề trong nội dung,
   không đổi chức năng/logic/phân quyền. */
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
  function fallbackTitle(){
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
    var current=document.querySelector(
      "#content .breadcrumb .bc-cur");
    return cleanText(current);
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

    var h1=document.querySelector("#content .page-head h1");
    var titleText=cleanText(h1)||fallbackTitle();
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
    if(h1&&titleText&&cleanText(h1)===titleText)
      h1.classList.add("vt-title-in-topbar");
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
