"use strict";
/* Chuẩn tiêu đề Vitot (June chốt 01/01/2027): tên tab/màn chính
   chỉ hiện MỘT lần trên topbar, PC lẫn Mobile. Không lặp lại tên
   ở đầu nội dung, đầu panel, đầu khối Cài đặt hay băng chữ đánh số
   kiểu "02 · Tên màn". Nút hướng dẫn/làm mới đi cạnh tiêu đề
   topbar; tìm kiếm, bộ lọc, Xuất Excel và thao tác thật của màn
   giữ nguyên. Không đổi chức năng/logic/phân quyền/dữ liệu. */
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
  function normalizedTitle(text){
    return String(text||"").replace(/\s+/g," ").trim()
      .replace(/^\d{1,3}\s*[·.\-–—]\s*/,"")
      .toLocaleLowerCase("vi-VN");
  }
  function isDuplicateTitle(el,titleText){
    return !!titleText
      &&normalizedTitle(cleanText(el))===normalizedTitle(titleText);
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
  function ensurePcTitleEl(head){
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
  function ensureMobileTitleEl(head){
    if(!head) return null;
    var brandText=null;
    Array.prototype.forEach.call(head.children,function(el){
      if(!brandText&&el.tagName==="DIV"
        &&!el.classList.contains("brand-mark")
        &&!el.classList.contains("sp")
        &&el.querySelector("#mVer"))
        brandText=el;
    });
    if(brandText)brandText.classList.add("m-brand-txt");
    var title=head.querySelector("#mScreenTitle");
    if(!title){
      title=document.createElement("div");
      title.id="mScreenTitle";
      title.className="m-screen-title";
      title.setAttribute("aria-live","polite");
      var spacer=head.querySelector(".sp");
      if(spacer)head.insertBefore(title,spacer);
      else head.appendChild(title);
    }
    head.classList.add("vt-has-screen-title");
    return title;
  }
  function headContainer(el){
    return el.closest(
      ".page-head,.sm-top,.panel-head,.set-head,.hero")
      ||el.parentElement;
  }
  function headHasMeaningfulContent(head,duplicateEl){
    if(!head) return false;
    var clone=head.cloneNode(true);
    clone.querySelectorAll(
      ".vt-title-in-topbar,.vt-duplicate-title-text,"
      +".breadcrumb,.crumb,.chip,.guide-btn,.refresh-btn,svg")
      .forEach(function(x){ x.remove(); });
    if(String(clone.textContent||"").replace(/\s+/g," ").trim())
      return true;
    return !!clone.querySelector(
      "button,input,select,textarea,a[href]");
  }
  function syncTopbarActions(pcHead,mHead,pcTitle,mTitle,
      duplicateHeads,pageHead,sig,mobile){
    var heads=[];
    if(pageHead)heads.push(pageHead);
    duplicateHeads.forEach(function(head){
      if(head&&heads.indexOf(head)<0)heads.push(head);
    });
    var current=[];
    heads.forEach(function(head){
      head.querySelectorAll(".guide-btn,.refresh-btn")
        .forEach(function(btn){
          if(current.indexOf(btn)<0)current.push(btn);
        });
    });
    var targetHead=mobile?mHead:pcHead;
    var targetTitle=mobile?mTitle:pcTitle;
    [pcHead,mHead].forEach(function(head){
      if(!head)return;
      Array.prototype.slice.call(
        head.querySelectorAll(".vt-topbar-action"))
        .forEach(function(btn){
          if(current.indexOf(btn)<0
            &&(current.length||btn.dataset.vtScreen!==sig
              ||head!==targetHead))
            btn.remove();
          else if(current.indexOf(btn)<0&&head===targetHead)
            current.push(btn);
        });
    });
    if(!targetHead||!targetTitle)return;
    var anchor=targetTitle;
    current.forEach(function(btn){
      btn.classList.add("vt-topbar-action");
      btn.dataset.vtScreen=sig;
      if(btn.parentNode!==targetHead
        ||btn.previousSibling!==anchor)
        targetHead.insertBefore(btn,anchor.nextSibling);
      anchor=btn;
    });
  }
  function sync(){
    scheduled=false;
    var pcHead=document.querySelector(".pc-header");
    var mHead=document.querySelector(".m-header");
    var shell=document.getElementById("shell");
    if(!pcHead||!shell) return;

    /* June bỏ hẳn phần thu gọn: gỡ nút khỏi DOM, PC luôn hiện
       sidebar đầy đủ. Tablet giữ rail icon điều hướng; Mobile
       dùng drawer riêng nên không mất lối mở menu. */
    pcHead.querySelectorAll(".side-toggle").forEach(function(btn){
      btn.remove();
    });
    if(window.innerWidth>=1024)
      shell.classList.remove("rail","rail-open");

    var bcTitle=cleanText(document.querySelector(
      "#content .breadcrumb .bc-cur"));
    document.querySelectorAll(
      "#content .breadcrumb,#content .page-head .crumb")
      .forEach(function(bc){ bc.remove(); });

    /* Dọn dấu của lượt vẽ trước khi màn/DOM được tái sử dụng. */
    document.querySelectorAll(
      "#content .vt-title-in-topbar,"
      +"#content .vt-duplicate-title-text,"
      +"#content .vt-duplicate-title-head,"
      +"#content .vt-duplicate-title-empty")
      .forEach(function(el){
        el.classList.remove(
          "vt-title-in-topbar","vt-duplicate-title-text",
          "vt-duplicate-title-head","vt-duplicate-title-empty");
      });

    var candidates=Array.prototype.slice.call(
      document.querySelectorAll(
        "#content .page-head h1,#content .sm-top h2,"
        +"#content .panel-head h3,#content .set-head h3,"
        +"#content .screen>h1,#content .screen>h2,"
        +"#content .hero h1,#content .hero h2"))
      .filter(function(el){
        return !el.closest(
          '[role="dialog"],.modal,.drawer,.vt471-modal,'
          +'.notification-overlay');
      });
    var pageH1=document.querySelector("#content .page-head h1");
    var titleText=cleanText(pageH1)
      ||fallbackTitle(bcTitle)
      ||cleanText(candidates[0]);
    var dept="",screen="";
    try{
      dept=String((typeof state!=="undefined"&&state.dept)||"");
      screen=String((typeof state!=="undefined"&&state.screen)||"");
    }catch(e){}
    var sig=dept+":"+screen+":"+titleText;
    var pcTitle=ensurePcTitleEl(pcHead);
    var mTitle=ensureMobileTitleEl(mHead);
    if(sig!==lastSig){
      lastSig=sig;
      [pcTitle,mTitle].forEach(function(titleEl){
        if(!titleEl)return;
        titleEl.textContent=titleText;
        titleEl.title=titleText;
        titleEl.hidden=!titleText;
      });
    }

    var duplicateHeads=[];
    candidates.forEach(function(el){
      if(!isDuplicateTitle(el,titleText))return;
      el.classList.add("vt-title-in-topbar");
      var head=headContainer(el);
      if(head){
        head.classList.add("vt-duplicate-title-head");
        if(duplicateHeads.indexOf(head)<0)duplicateHeads.push(head);
      }
    });

    /* Băng chữ/dòng dẫn đầu lặp tên, kể cả dạng đánh số
       "02 · Tên màn": ẩn riêng chữ lặp, giữ mô tả và nhãn trạng
       thái/thao tác đi kèm. */
    Array.prototype.slice.call(document.querySelectorAll(
      "#content .vt-perm02-banner>b,"
      +"#content .vt-perm02-banner>strong,"
      +"#content .admin-note>b,#content .admin-note>strong,"
      +"#content .page-head b,#content .page-head strong,"
      +"#content .sm-top b,#content .sm-top strong,"
      +"#content .panel-head b,#content .panel-head strong,"
      +"#content .set-head b,#content .set-head strong"))
      .forEach(function(el){
        if(el.closest("h1,h2,h3"))return;
        if(!isDuplicateTitle(el,titleText))return;
        el.classList.add("vt-duplicate-title-text");
        var head=headContainer(el);
        if(head){
          head.classList.add("vt-duplicate-title-head");
          if(duplicateHeads.indexOf(head)<0)
            duplicateHeads.push(head);
        }
      });

    duplicateHeads.forEach(function(head){
      var duplicateEl=head.querySelector(
        ".vt-title-in-topbar,.vt-duplicate-title-text");
      head.classList.toggle(
        "vt-duplicate-title-empty",
        !headHasMeaningfulContent(head,duplicateEl));
    });

    var mobile=shell.classList.contains("mobile")
      ||window.innerWidth<768;
    syncTopbarActions(
      pcHead,mHead,pcTitle,mTitle,duplicateHeads,
      document.querySelector("#content .page-head"),
      sig,mobile);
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
