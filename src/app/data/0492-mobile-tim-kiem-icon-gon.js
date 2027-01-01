"use strict";
/* v6.010127.57 (June 19:35 01/01/2027): Mobile bỏ ô tìm
   kiếm dài trên thanh tab cố định, chỉ để icon 30x30 bên
   phải; bấm icon mở ô tìm kiếm gọn phủ kín thanh, đóng
   bằng X/Esc/bấm ngoài. PC giữ ô tìm kiếm như cũ.
   Chỉ trình bày thanh tab; không đổi dữ liệu/vận hành. */
(function(){
  if(window.__vtMobileSearchIcon492)return;
  window.__vtMobileSearchIcon492=true;
  var SEL=".vt-fixed-tabbar .list-search,"
    +".vt-fixed-tabbar .vt-weigh-search,"
    +".vt-fixed-tabbar .g-search,"
    +".vt-fixed-tabbar .set-search";
  function isMobile(){
    return window.matchMedia("(max-width:767px)").matches;
  }
  function inputOf(box){return box.querySelector("input");}
  function syncState(box){
    var input=inputOf(box);
    box.classList.toggle("vt-msearch-has-value",
      !!(input&&input.value.trim()));
    var btn=box.querySelector(":scope > .vt-msearch-btn,"
      +":scope > label > .vt-msearch-btn");
    if(btn)btn.setAttribute("aria-expanded",
      box.classList.contains("vt-msearch-open")?"true":"false");
  }
  function closeBox(box,focusBtn){
    box.classList.remove("vt-msearch-open");
    var bar=box.closest(".vt-fixed-tabbar");
    if(bar)bar.classList.remove("vt-search-open");
    syncState(box);
    if(focusBtn&&isMobile()){
      var btn=box.querySelector(".vt-msearch-btn");
      if(btn)btn.focus();
    }
  }
  function openBox(box){
    document.querySelectorAll(".vt-msearch-open").forEach(
      function(other){if(other!==box)closeBox(other,false);});
    box.classList.add("vt-msearch-open");
    var bar=box.closest(".vt-fixed-tabbar");
    if(bar)bar.classList.add("vt-search-open");
    syncState(box);
    var input=inputOf(box);
    if(input){
      input.focus();
      try{input.setSelectionRange(input.value.length,
        input.value.length);}catch(err){}
    }
  }
  function decorate(box){
    if(box.dataset.vtMsearch492)return;
    var input=inputOf(box);
    if(!input)return;
    box.dataset.vtMsearch492="1";
    box.classList.add("vt-msearch");
    var host=box.querySelector(":scope > label")||box;
    var btn=document.createElement("button");
    btn.type="button";
    btn.className="vt-msearch-btn";
    btn.setAttribute("aria-label","Tìm kiếm");
    btn.setAttribute("aria-expanded","false");
    btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" '
      +'stroke="currentColor" stroke-width="2.2" '
      +'stroke-linecap="round" aria-hidden="true">'
      +'<circle cx="11" cy="11" r="7"></circle>'
      +'<path d="m20 20-3.8-3.8"></path></svg>'
      +'<span class="vt-msearch-dot" aria-hidden="true"></span>';
    host.insertBefore(btn,host.firstChild);
    var close=document.createElement("button");
    close.type="button";
    close.className="vt-msearch-close";
    close.setAttribute("aria-label","Đóng tìm kiếm");
    close.innerHTML='<svg viewBox="0 0 24 24" fill="none" '
      +'stroke="currentColor" stroke-width="2.2" '
      +'stroke-linecap="round" aria-hidden="true">'
      +'<path d="M6 6l12 12M18 6L6 18"></path></svg>';
    host.appendChild(close);
    btn.addEventListener("click",function(ev){
      if(!isMobile())return;
      ev.preventDefault();ev.stopPropagation();
      if(box.classList.contains("vt-msearch-open"))
        closeBox(box,true);
      else openBox(box);
    });
    close.addEventListener("click",function(ev){
      ev.preventDefault();ev.stopPropagation();
      closeBox(box,true);
    });
    input.addEventListener("input",function(){syncState(box);});
    input.addEventListener("keydown",function(ev){
      if(ev.key==="Escape"){ev.preventDefault();closeBox(box,true);}
    });
    syncState(box);
  }
  function scan(){
    document.querySelectorAll(SEL).forEach(decorate);
  }
  var queued=false;
  function queue(){
    if(queued)return;
    queued=true;
    (window.queueMicrotask||function(fn){
      Promise.resolve().then(fn);})(function(){
        queued=false;try{scan();}catch(err){}
      });
  }
  if(window.MutationObserver){
    new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){
        if(muts[i].addedNodes.length){queue();return;}
      }
    }).observe(document.body,{childList:true,subtree:true});
  }
  document.addEventListener("pointerdown",function(ev){
    if(!isMobile())return;
    document.querySelectorAll(".vt-msearch-open").forEach(
      function(box){
        if(!box.contains(ev.target))closeBox(box,false);
      });
  },true);
  window.addEventListener("resize",function(){
    if(!isMobile()){
      document.querySelectorAll(".vt-msearch-open").forEach(
        function(box){closeBox(box,false);});
    }
    queue();
  });
  scan();
})();
