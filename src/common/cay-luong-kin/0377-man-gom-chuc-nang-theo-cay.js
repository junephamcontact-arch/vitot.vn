"use strict";
(function(){
  var root=document.documentElement;
  var keyboardOpen=false, preKeyboard=null;
  var maxLayoutH=window.innerHeight||0, lastWidth=window.innerWidth||0;
  var stableAnchor=null, stableTimer=null, resizeTimer=null;
  var touchScrolling=false;
  var overlayLocked=false, lockReturnInfo=null, lockScrollY=0;
  var lockAnchor=null, lockRenderSerial=0;
  var returnOverride=null, returnOverrideAt=0;
  var touchStartX=0, touchStartY=0;

  function isEditable(el){
    if(!el||!el.tagName) return false;
    if(el.isContentEditable) return true;
    if(el.tagName==="TEXTAREA"||el.tagName==="SELECT") return true;
    if(el.tagName!=="INPUT") return false;
    return ["checkbox","radio","file","color","range","button",
      "submit","reset","hidden","image"].indexOf(
        (el.type||"").toLowerCase())<0;
  }
  function closeFloatingMenus(refocus){
    if(typeof acctMenuOpen==="function"&&acctMenuOpen())
      closeAcctMenu(!!refocus);
    if(typeof navMenuEl!=="undefined"&&navMenuEl) closeNavMenu();
  }
  function restoreAfterKeyboard(){
    var pre=preKeyboard; preKeyboard=null;
    if(!pre||pre.manual||pre.dirty||!pre.wasVisible) return;
    setTimeout(function(){
      if(keyboardOpen||renderSerial!==pre.renderSerial) return;
      if(pre.inModal){
        var body=$("modalBody");
        if(body&&Math.abs(body.scrollTop-pre.modalScroll)>2)
          body.scrollTop=pre.modalScroll;
        return;
      }
      if(Math.abs((window.scrollY||0)-pre.scrollY)>2)
        alignAnchor(pre.anchor,pre.scrollY);
    },90);
  }
  function updateViewport(){
    var vv=window.visualViewport;
    var w=vv?vv.width:window.innerWidth;
    var h=vv?vv.height:window.innerHeight;
    var top=vv?vv.offsetTop:0, left=vv?vv.offsetLeft:0;
    root.style.setProperty("--vt-vvh",h+"px");
    root.style.setProperty("--vt-vv-top",top+"px");
    root.style.setProperty("--vt-vv-left",left+"px");
    var layoutH=window.innerHeight||h;
    var ae=document.activeElement;
    if(!isEditable(ae)) maxLayoutH=Math.max(maxLayoutH,layoutH);
    var inset=Math.max(0,layoutH-h-top);
    var layoutShrink=Math.max(0,maxLayoutH-layoutH);
    var scale=vv?vv.scale:1;
    var isKb=!!(isEditable(ae)&&scale<1.05
      &&(inset>120||layoutShrink>120));
    root.style.setProperty("--vt-keyboard",
      (isKb?inset:0)+"px");
    if(isKb&&!keyboardOpen){
      keyboardOpen=true;
      document.body.classList.add("vt-keyboard-open");
      closeFloatingMenus(false);
    }else if(!isKb&&keyboardOpen){
      keyboardOpen=false;
      document.body.classList.remove("vt-keyboard-open");
      root.style.setProperty("--vt-keyboard","0px");
      restoreAfterKeyboard();
    }
  }
  function measureChrome(){
    var toolbar=document.querySelector(".toolbar");
    var tabbar=$("tabbar");
    if(toolbar) root.style.setProperty("--vt-toolbar-h",
      Math.round(toolbar.getBoundingClientRect().height)+"px");
    if(tabbar){
      var shown=getComputedStyle(tabbar).display!=="none"
        &&getComputedStyle(tabbar).visibility!=="hidden";
      root.style.setProperty("--vt-tabbar-h",
        (shown?Math.round(tabbar.getBoundingClientRect().height):0)
        +"px");
    }
  }
  if(window.visualViewport){
    window.visualViewport.addEventListener("resize",updateViewport);
    window.visualViewport.addEventListener("scroll",updateViewport);
  }
  if(window.ResizeObserver){
    var chromeObserver=new ResizeObserver(measureChrome);
    var toolbarEl=document.querySelector(".toolbar");
    if(toolbarEl) chromeObserver.observe(toolbarEl);
    if($("tabbar")) chromeObserver.observe($("tabbar"));
  }

  /* Neo ổn định cho xoay máy / đổi bề rộng / thu mở sidebar */
  function captureStable(){
    if(overlayLocked||keyboardOpen) return;
    stableAnchor=viewportAnchorInfo();
  }
  window.addEventListener("scroll",function(e){
    if(typeof navMenuEl!=="undefined"&&navMenuEl
        &&!(e.target&&navMenuEl.contains(e.target)))
      closeNavMenu();
    clearTimeout(stableTimer);
    stableTimer=setTimeout(captureStable,140);
  },{capture:true,passive:true});
  window.addEventListener("resize",function(){
    updateViewport(); measureChrome();
    var w=window.innerWidth||0;
    if(Math.abs(w-lastWidth)>2){
      lastWidth=w; maxLayoutH=window.innerHeight||0;
      preKeyboard=null;
      clearTimeout(resizeTimer);
      resizeTimer=setTimeout(function(){
        if(!overlayLocked&&!keyboardOpen&&!touchScrolling
            &&stableAnchor)
          alignAnchor(stableAnchor,null);
        captureStable();
      },170);
    }
  });
  window.addEventListener("orientationchange",function(){
    setTimeout(function(){
      updateViewport(); measureChrome();
      if(!overlayLocked&&stableAnchor)
        alignAnchor(stableAnchor,null);
      captureStable();
    },260);
  });
  document.addEventListener("touchstart",function(){
    touchScrolling=true;
  },{passive:true});
  ["touchend","touchcancel"].forEach(function(ev){
    document.addEventListener(ev,function(){
      touchScrolling=false;
      setTimeout(captureStable,120);
    },{passive:true});
  });

  /* Focus chỉ cuộn khi phần tử thật sự bị che/ngoài vùng nhìn.
     Đang pinch zoom thủ công thì không giành vị trí của người dùng. */
  function ensureFocusVisible(el){
    if(!el||!el.isConnected||!el.getBoundingClientRect) return;
    /* Focus tiêu đề/modal chỉ để giữ ngữ cảnh đọc màn hình,
       không được kéo trang về tiêu đề khi đang ở sâu trong list */
    if(/^H[1-6]$/.test(el.tagName)
        ||(el.classList&&(el.classList.contains("modal")
          ||el.classList.contains("overlay-card")))) return;
    setTimeout(function(){
      if(document.activeElement!==el||!el.isConnected) return;
      var vv=window.visualViewport;
      if(vv&&vv.scale>1.05) return;
      if(el.closest&&el.closest(
          ".toolbar,.tabbar,.pc-header,.m-header,.cfg-bar")) return;
      var r=el.getBoundingClientRect();
      if(!r.width&&!r.height) return;
      var topLimit=vv?vv.offsetTop:0;
      var bottomLimit=topLimit+(vv?vv.height:window.innerHeight);
      var inOverlay=el.closest&&el.closest(
        "#scrim,.ds-nav-drawer,.overlay,.acct-menu,.nav-ctx-menu");
      if(!inOverlay){
        var toolbar=document.querySelector(".toolbar");
        if(toolbar&&getComputedStyle(toolbar).position==="sticky")
          topLimit=Math.max(topLimit,
            toolbar.getBoundingClientRect().bottom+6);
        var tabbar=$("tabbar");
        if(tabbar&&!keyboardOpen
            &&getComputedStyle(tabbar).display!=="none")
          bottomLimit=Math.min(bottomLimit,
            tabbar.getBoundingClientRect().top-8);
      }
      if(r.top<topLimit||r.bottom>bottomLimit)
        el.scrollIntoView({block:"nearest",inline:"nearest",
          behavior:"auto"});
    },70);
  }
  document.addEventListener("focusin",function(e){
    var el=e.target;
    if(isEditable(el)){
      if(!keyboardOpen){
        var r=el.getBoundingClientRect();
        var vv=window.visualViewport;
        var top=vv?vv.offsetTop:0;
        var bottom=top+(vv?vv.height:window.innerHeight);
        var tabbar=$("tabbar");
        if(tabbar&&getComputedStyle(tabbar).display!=="none")
          bottom=Math.min(bottom,
            tabbar.getBoundingClientRect().top-4);
        preKeyboard={control:el,scrollY:window.scrollY||0,
          anchor:viewportAnchorInfo(),
          modalScroll:$("modalBody")?$("modalBody").scrollTop:0,
          inModal:!!(el.closest&&el.closest("#scrim")),
          renderSerial:renderSerial,manual:false,dirty:false,
          wasVisible:r.top>=top&&r.bottom<=bottom};
      }else if(preKeyboard){
        preKeyboard.control=el;
      }
    }
    ensureFocusVisible(el);
  },true);
  ["input","change"].forEach(function(ev){
    document.addEventListener(ev,function(e){
      if(preKeyboard&&isEditable(e.target)) preKeyboard.dirty=true;
    },true);
  });
  ["wheel","touchmove"].forEach(function(ev){
    window.addEventListener(ev,function(){
      if(keyboardOpen&&preKeyboard) preKeyboard.manual=true;
    },{passive:true});
  });

  /* Không submit nào được tải lại trang demo */
  document.addEventListener("submit",function(e){
    e.preventDefault();
  },true);

  function visibleAcctChip(){
    return ["headAcct","mAcct","sideAcct"].map(function(id){
      return $(id);
    }).filter(function(el){
      return el&&el.offsetParent!==null;
    })[0]||$("headAcct")||$("mAcct");
  }
  document.addEventListener("click",function(e){
    if(!e.target.closest) return;
    if(e.target.closest("[data-acct-act]")){
      var chip=visibleAcctChip();
      if(chip){
        returnOverride=controlInfoOf(chip);
        returnOverrideAt=Date.now();
      }
    }else if(e.target.closest("[data-nav-menu]")
        &&typeof navMenuTarget!=="undefined"
        &&navMenuTarget&&navMenuTarget.el){
      returnOverride=controlInfoOf(navMenuTarget.el);
      returnOverrideAt=Date.now();
    }else if(e.target.closest(".ds-nav-drawer [data-go]")){
      var menuBtn=document.querySelector(".m-menu-btn");
      if(menuBtn){
        returnOverride=controlInfoOf(menuBtn);
        returnOverrideAt=Date.now();
      }
    }
    /* Mở/thu thanh tùy chỉnh hoặc sidebar không xô thẻ đang xem */
    if(e.target.closest(
        ".side-toggle,#cfgOffBtn,[data-act='demo-cfg-toggle']")){
      var anchor=viewportAnchorInfo();
      var y=window.scrollY||0;
      setTimeout(function(){ alignAnchor(anchor,y); },90);
      setTimeout(function(){ alignAnchor(anchor,null); },340);
    }
  },true);

  function topOverlay(){
    var login=$("loginOverlay"), loc=$("locOverlay");
    if(login&&login.classList.contains("on"))
      return {kind:"login",el:login,
        focusEl:login.querySelector(".overlay-card")};
    if(loc&&loc.classList.contains("on"))
      return {kind:"loc",el:loc,
        focusEl:loc.querySelector(".overlay-card")};
    var drawer=document.querySelector(".ds-nav-drawer.on");
    if(drawer) return {kind:"drawer",el:drawer,
      focusEl:drawer.querySelector(".ds-nav-close")};
    var scrim=$("scrim");
    if(scrim&&scrim.classList.contains("on"))
      return {kind:"modal",el:scrim,
        focusEl:scrim.querySelector(".modal")};
    var shellEl=$("shell");
    if(shellEl&&shellEl.classList.contains("rail-open")){
      var sidebar=shellEl.querySelector(".sidebar");
      return {kind:"rail",el:sidebar,
        focusEl:document.querySelector(".side-toggle")};
    }
    return null;
  }
  function resolveReturnInfo(){
    if(returnOverride&&Date.now()-returnOverrideAt<10000)
      return returnOverride;
    if(lastControlInfo&&Date.now()-lastControlAt<10000){
      if(lastControlInfo.root==="acct"){
        var chip=visibleAcctChip();
        return chip?controlInfoOf(chip):null;
      }
      if(lastControlInfo.root==="drawer"){
        var menuBtn=document.querySelector(".m-menu-btn");
        return menuBtn?controlInfoOf(menuBtn):null;
      }
      if(lastControlInfo.root==="navctx"
          &&typeof navMenuTarget!=="undefined"
          &&navMenuTarget&&navMenuTarget.el)
        return controlInfoOf(navMenuTarget.el);
      if(lastControlInfo.root==="modal"
          ||lastControlInfo.root==="overlay") return null;
      return lastControlInfo;
    }
    var ae=document.activeElement;
    return ae&&ae!==document.body?controlInfoOf(ae):null;
  }
  function setBackgroundInert(on){
    [document.querySelector(".toolbar"),
     document.querySelector(".stage"),$("cfgBar")]
      .forEach(function(el){
        if(el&&"inert" in el) el.inert=!!on;
      });
  }
  function focusOverlay(top){
    if(!top) return;
    var target=top.focusEl;
    if(target&&target.classList
        &&target.classList.contains("overlay-card"))
      target.setAttribute("tabindex","-1");
    if(target) focusNoScroll(target);
  }
  function syncOverlay(){
    var top=topOverlay();
    if(top&&!overlayLocked){
      overlayLocked=true;
      lockReturnInfo=resolveReturnInfo();
      lockScrollY=window.scrollY||0;
      lockAnchor=viewportAnchorInfo()||lastAnchorInfo;
      lockRenderSerial=renderSerial;
      root.classList.add("vt-scroll-locked");
      document.body.classList.add("vt-scroll-locked");
      if(top.kind!=="rail") setBackgroundInert(true);
      setTimeout(function(){
        var current=topOverlay();
        var ae=document.activeElement;
        if(current&&(!ae||ae===document.body
            ||!current.el.contains(ae)))
          focusOverlay(current);
      },0);
    }else if(!top&&overlayLocked){
      overlayLocked=false;
      root.classList.remove("vt-scroll-locked");
      document.body.classList.remove("vt-scroll-locked");
      setBackgroundInert(false);
      if(renderSerial===lockRenderSerial
          &&Math.abs((window.scrollY||0)-lockScrollY)>2)
        alignAnchor(lockAnchor,lockScrollY);
      var ae2=document.activeElement;
      var focusLost=!ae2||ae2===document.body
        ||(ae2.closest&&ae2.closest(
          "#scrim,.ds-nav-drawer,.overlay"))
        ||(ae2!==document.body&&ae2.offsetParent===null
          &&getComputedStyle(ae2).position!=="fixed");
      if(focusLost){
        var target=findNavReplacement(lockReturnInfo)
          ||findControl(lockReturnInfo);
        if(!target) target=($("tabbar")
            &&$("tabbar").querySelector("button.active"))
          ||($("sideNav")
            &&$("sideNav").querySelector(".nav-item.active"))
          ||document.querySelector(".m-menu-btn")
          ||content.querySelector(".page-head h1");
        if(target){
          if(target.tagName==="H1")
            target.setAttribute("tabindex","-1");
          focusNoScroll(target);
        }
      }
      lockReturnInfo=null; returnOverride=null;
    }else if(top){
      setBackgroundInert(top.kind!=="rail");
      var ae3=document.activeElement;
      if(top.kind!=="rail"&&ae3&&ae3!==document.body
          &&!top.el.contains(ae3)
          &&!(ae3.closest&&ae3.closest(
            "#toasts,.acct-menu,.nav-ctx-menu,.prod-menu")))
        focusOverlay(top);
    }
  }
  if(window.MutationObserver){
    new MutationObserver(syncOverlay).observe(document.body,{
      subtree:true,attributes:true,
      attributeFilter:["class","hidden"]});
  }
  function trapFocusables(top){
    var roots=top.kind==="rail"
      ?[document.querySelector(".side-toggle"),top.el]:[top.el];
    var out=[];
    roots.forEach(function(r){
      if(!r) return;
      if(r.tagName==="BUTTON") out.push(r);
      r.querySelectorAll(
        "button:not([disabled]),input:not([disabled])"
        +":not([type='hidden']),select:not([disabled]),"
        +"textarea:not([disabled]),a[href],[tabindex]:not([tabindex='-1'])")
        .forEach(function(el){
          if(el.offsetParent!==null
              ||getComputedStyle(el).position==="fixed")
            out.push(el);
        });
    });
    return out;
  }
  function closeTopOverlay(top){
    if(!top) return;
    if(top.kind==="login"||top.kind==="loc")
      top.el.classList.remove("on");
    else if(top.kind==="drawer"){
      var close=top.el.querySelector(".ds-nav-close");
      if(close) close.click();
    }else if(top.kind==="modal") closeModal();
    else if(top.kind==="rail"){
      var toggle=document.querySelector(".side-toggle");
      if(toggle) toggle.click();
    }
  }
  document.addEventListener("keydown",function(e){
    var top=topOverlay();
    if(!top) return;
    if(e.key==="Escape"){
      if(typeof acctMenuOpen==="function"&&acctMenuOpen()){
        e.preventDefault(); e.stopPropagation();
        closeAcctMenu(true); return;
      }
      if(typeof navMenuEl!=="undefined"&&navMenuEl){
        e.preventDefault(); e.stopPropagation();
        closeNavMenu(); return;
      }
      e.preventDefault(); e.stopPropagation();
      closeTopOverlay(top);
      return;
    }
    if(e.key!=="Tab") return;
    var f=trapFocusables(top);
    if(!f.length) return;
    var first=f[0], last=f[f.length-1];
    var ae=document.activeElement;
    var inside=f.indexOf(ae)>=0;
    if(e.shiftKey&&(!inside||ae===first)){
      e.preventDefault(); e.stopPropagation();
      focusNoScroll(last);
    }else if(!e.shiftKey&&(!inside||ae===last)){
      e.preventDefault(); e.stopPropagation();
      focusNoScroll(first);
    }
  },true);

  /* Cuộn nền không xuyên qua overlay; cuộn trong thân modal/
     drawer/thẻ đăng nhập vẫn bình thường, chạm biên thì dừng */
  function scrollableAncestor(el,stopEl){
    var node=el;
    while(node&&node!==stopEl){
      if(node.nodeType===1){
        var st=getComputedStyle(node);
        if((st.overflowY==="auto"||st.overflowY==="scroll")
            &&node.scrollHeight>node.clientHeight+1)
          return node;
      }
      node=node.parentElement;
    }
    if(stopEl&&stopEl.scrollHeight>stopEl.clientHeight+1){
      var sst=getComputedStyle(stopEl);
      if(sst.overflowY==="auto"||sst.overflowY==="scroll")
        return stopEl;
    }
    return null;
  }
  function guardOverlayScroll(e,deltaY,deltaX){
    if(!overlayLocked) return;
    if(e.touches&&e.touches.length>1) return;
    if(e.ctrlKey) return;
    if(Math.abs(deltaX||0)>Math.abs(deltaY||0)) return;
    var top=topOverlay();
    if(!top) return;
    var target=e.target;
    if(target.closest&&target.closest(
        "#toasts,.acct-menu,.nav-ctx-menu")) return;
    if(!top.el.contains(target)){ e.preventDefault(); return; }
    var scroller=scrollableAncestor(target,top.el);
    if(!scroller){ e.preventDefault(); return; }
    if(deltaY<0&&scroller.scrollTop<=0) e.preventDefault();
    if(deltaY>0&&scroller.scrollTop+scroller.clientHeight
        >=scroller.scrollHeight-1) e.preventDefault();
  }
  window.addEventListener("wheel",function(e){
    guardOverlayScroll(e,e.deltaY,e.deltaX);
  },{capture:true,passive:false});
  document.addEventListener("touchstart",function(e){
    if(e.touches&&e.touches[0]){
      touchStartX=e.touches[0].clientX;
      touchStartY=e.touches[0].clientY;
    }
  },{capture:true,passive:true});
  document.addEventListener("touchmove",function(e){
    if(!e.touches||!e.touches[0]) return;
    guardOverlayScroll(e,
      touchStartY-e.touches[0].clientY,
      touchStartX-e.touches[0].clientX);
  },{capture:true,passive:false});

  /* Quay lại: đóng overlay/menu trước; sau đó về màn trước và
     phục hồi đúng vị trí của màn đó. Lịch sử không đổi URL. */
  window.addEventListener("popstate",function(e){
    var st=e.state;
    if(!st||st.vt!==1||!DEPTS[st.dept]) return;
    var top=topOverlay();
    if(top||(typeof acctMenuOpen==="function"&&acctMenuOpen())
        ||(typeof navMenuEl!=="undefined"&&navMenuEl)){
      if(typeof acctMenuOpen==="function"&&acctMenuOpen())
        closeAcctMenu(true);
      else if(typeof navMenuEl!=="undefined"&&navMenuEl)
        closeNavMenu();
      else closeTopOverlay(top);
      try{ history.pushState(
        {vt:1,dept:state.dept,screen:state.screen},""); }
      catch(err){}
      lastHistoryKey=state.dept+":"+state.screen;
      return;
    }
    if(st.dept===state.dept&&st.screen===state.screen) return;
    function navigate(){
      suppressHistoryPush=true;
      try{
        if(st.dept!==state.dept){
          rememberCurrentView();
          suppressViewRemember=true;
          try{
            setDept(st.dept);
            if(state.screen!==st.screen) go(st.screen);
          }finally{ suppressViewRemember=false; }
        }else go(st.screen);
      }finally{
        suppressHistoryPush=false;
        lastHistoryKey=state.dept+":"+state.screen;
      }
      setTimeout(function(){
        if(document.activeElement
            &&document.activeElement!==document.body) return;
        var target=($("tabbar")
            &&$("tabbar").querySelector("button.active"))
          ||($("sideNav")
            &&$("sideNav").querySelector(".nav-item.active"))
          ||content.querySelector(".page-head h1");
        if(target){
          if(target.tagName==="H1")
            target.setAttribute("tabindex","-1");
          focusNoScroll(target);
        }
      },0);
    }
    if(typeof confirmLeaveSettings==="function"
        &&st.screen!=="cai-dat"
        &&confirmLeaveSettings(navigate)){
      try{ history.pushState(
        {vt:1,dept:state.dept,screen:state.screen},""); }
      catch(err){}
      lastHistoryKey=state.dept+":"+state.screen;
      return;
    }
    navigate();
  });

  if(window.MutationObserver&&content){
    new MutationObserver(function(){
      clearTimeout(stableTimer);
      stableTimer=setTimeout(captureStable,180);
    }).observe(content,{childList:true});
  }
  updateViewport();
  measureChrome();
  captureStable();
  syncOverlay();
})();

/* Mặc định sáng cho mọi bộ phận kể cả khi mở lại demo: không tự bật tối theo hệ thống */
setTheme(false);
if(window.innerWidth<=767) setMode(true); else renderScreen();

/* ============================================================
   UNIFIED NOTIFICATION SYSTEM (19/12/2026, CHỈ DEMO)
   Lớp chuẩn hóa cuối: mọi bộ phận dùng chung toast / dialog
   xác nhận / inline alert / loading / trung tâm thông báo này.
   Không đổi logic nghiệp vụ, điều kiện kích hoạt, dữ liệu,
   quyền phê duyệt; không thêm/bỏ thông báo nghiệp vụ; không
   dùng hộp thoại mặc định của trình duyệt. Nút giữ chiều cao đang
   dùng: PC 28px (nhỏ 24px), Mobile 32px (nhỏ 28px).
   ============================================================ */
(function(){
  "use strict";

  /* ---------- Toast: tối đa 3, còn lại xếp hàng ----------
     v61 June chốt: mọi thông báo tự tắt 3–4 giây, lỗi quan
     trọng tối đa 5 giây, không treo màn hình (kể cả khi rê
     chuột/focus hay toast có nút thao tác). */
  var VT_DUR={ok:3200,info:3400,warn:3800,err:4750,loading:4000};
  var VT_ICON={ok:"check",warn:"alert",err:"x",info:"info"};
  var vtQueue=[], vtActive=[];
  function vtKind(k){
    k=String(k||"ok").toLowerCase();
    if(k==="success") return "ok";
    if(k==="warning") return "warn";
    if(k==="error") return "err";
    return VT_DUR.hasOwnProperty(k)?k:"info";
  }
  function vtIconHTML(kind){
    if(kind==="loading")
      return '<span class="vt-spinner" aria-hidden="true"></span>';
    return ic(VT_ICON[kind]||"check","xs");
  }
  function vtStartTimer(item){
    vtStopTimer(item);
    if(!item.dur||item.closed) return;
    item.started=Date.now();
    item.timer=setTimeout(function(){ vtDismiss(item); },
      item.remaining!=null?item.remaining:item.dur);
  }
  function vtStopTimer(item){
    if(item.timer){ clearTimeout(item.timer); item.timer=null; }
  }
  function vtPause(item){
    if(!item.timer) return;
    var left=(item.remaining!=null?item.remaining:item.dur)
      -(Date.now()-item.started);
    item.remaining=Math.max(400,left);
    vtStopTimer(item);
  }
  function vtResume(item){
    if(item.dur&&!item.timer&&!item.closed) vtStartTimer(item);
  }
  function vtShow(item){
    var box=$("toasts"); if(!box) return;
    var t=document.createElement("div");
    t.className="toast "+item.kind;
    t.setAttribute("role",item.kind==="err"?"alert":"status");
    t.innerHTML='<span class="t-ic">'+vtIconHTML(item.kind)+'</span>'
      +'<b>'+esc(item.msg)+'</b>'
      +(item.opts.actionLabel
        ?'<button type="button" class="btn tinted sm vt-toast-act">'
          +esc(item.opts.actionLabel)+'</button>':"")
      +'<button type="button" class="t-x" aria-label="Đóng thông báo">'
      +ic("x","sm")+'</button>';
    item.el=t;
    t.querySelector(".t-x").addEventListener("click",function(){
      vtDismiss(item);
    });
    var act=t.querySelector(".vt-toast-act");
    if(act) act.addEventListener("click",function(){
      if(typeof item.opts.onAction==="function") item.opts.onAction();
      if(!item.opts.keepOnAction) vtDismiss(item);
    });
    box.appendChild(t);
    vtActive.push(item);
    vtStartTimer(item);
  }
  function vtPump(){
    while(vtActive.length<3&&vtQueue.length){
      var next=vtQueue.shift();
      if(!next.closed) vtShow(next);
    }
  }
  function vtDismiss(item){
    if(item.closed) return;
    item.closed=true;
    vtStopTimer(item);
    var qi=vtQueue.indexOf(item);
    if(qi>=0) vtQueue.splice(qi,1);
    var ai=vtActive.indexOf(item);
    if(ai>=0) vtActive.splice(ai,1);
    if(item.el&&item.el.isConnected){
      item.el.classList.add("out");
      var el=item.el;
      setTimeout(function(){ el.remove(); },180);
    }
    vtPump();
  }
  function vtClearToasts(){
    vtQueue.slice().forEach(function(i){ i.closed=true; });
    vtQueue.length=0;
    vtActive.slice().forEach(function(i){
      i.closed=true; vtStopTimer(i);
      if(i.el&&i.el.isConnected) i.el.remove();
    });
    vtActive.length=0;
  }
  /* Đổi vai/đặt lại demo xóa hộp toast từ bên ngoài: hàng chờ
     của vai trước không được hiện sang vai mới */
  var vtToastBox=$("toasts");
  if(vtToastBox&&window.MutationObserver){
    new MutationObserver(function(){
      var orphan=vtActive.some(function(i){
        return i.el&&!i.el.isConnected&&!i.closed;
      });
      if(orphan) vtClearToasts();
    }).observe(vtToastBox,{childList:true});
  }
  function vtToast(kind,msg,opts){
    opts=opts||{};
    kind=vtKind(kind); msg=String(msg==null?"":msg);
    /* Trùng đúng loại + nội dung: làm mới thời gian, không chồng */
    var dup=vtActive.concat(vtQueue).filter(function(i){
      return !i.closed&&i.kind===kind&&i.msg===msg;
    })[0];
    if(dup){
      dup.remaining=null;
      if(vtActive.indexOf(dup)>=0) vtStartTimer(dup);
      return dup.handle;
    }
    var item={kind:kind,msg:msg,opts:opts,el:null,timer:null,
      remaining:null,started:0,closed:false,
      dur:Math.min(opts.duration!=null?opts.duration:VT_DUR[kind],
        kind==="err"?4750:4000)};
    item.handle={
      close:function(){ vtDismiss(item); },
      update:function(nextKind,nextMsg){
        item.kind=vtKind(nextKind);
        if(nextMsg!=null) item.msg=String(nextMsg);
        item.dur=VT_DUR[item.kind]; item.remaining=null;
        if(item.el&&item.el.isConnected){
          item.el.className="toast "+item.kind;
          item.el.setAttribute("role",
            item.kind==="err"?"alert":"status");
          item.el.querySelector(".t-ic").innerHTML=vtIconHTML(item.kind);
          item.el.querySelector("b").textContent=item.msg;
        }
        if(vtActive.indexOf(item)>=0) vtStartTimer(item);
      }
    };
    vtQueue.push(item);
    vtPump();
    return item.handle;
  }
  toast=vtToast;

  /* ---------- Inline Alert + Loading dùng chung ---------- */
  function vtInlineHTML(kind,title,msg){
    kind=vtKind(kind);
    return '<div class="vt-inline '+kind+'" role="'
      +(kind==="err"?"alert":"status")+'">'
      +'<span class="vt-inline-ic">'+vtIconHTML(kind)+'</span>'
      +'<div><b>'+esc(title||"")+'</b>'
      +(msg?'<span>'+esc(msg)+'</span>':"")+'</div></div>';
  }
  function vtSetLoading(btn,on,label){
    if(!btn) return;
    if(on){
      if(btn.classList.contains("is-loading")) return;
      btn.classList.add("is-loading");
      btn.setAttribute("aria-busy","true");
      btn.disabled=true;
      var sp=document.createElement("span");
      sp.className="vt-spinner"; sp.setAttribute("aria-hidden","true");
      btn.insertBefore(sp,btn.firstChild);
      var lbl=btn.querySelector(".btn-label");
      if(label&&lbl){
        btn.setAttribute("data-vt-label",lbl.textContent);
        lbl.textContent=label;
      }
    }else{
      btn.classList.remove("is-loading");
      btn.removeAttribute("aria-busy");
      btn.disabled=false;
      var old=btn.querySelector(".vt-spinner");
      if(old) old.remove();
      var saved=btn.getAttribute("data-vt-label");
      var lbl2=btn.querySelector(".btn-label");
      if(saved&&lbl2) lbl2.textContent=saved;
      btn.removeAttribute("data-vt-label");
    }
  }
  /* Thao tác đang xử lí sẵn có (kiểm tra kết nối 600ms) hiện
     spinner cùng chuẩn, giữ nguyên logic và thời gian cũ */
  document.addEventListener("click",function(e){
    var btn=e.target.closest
      ?e.target.closest("#connCheckBtn,[data-act='settings-conn']")
      :null;
    if(!btn||btn.disabled) return;
    setTimeout(function(){
      if(!btn.isConnected||btn.classList.contains("is-loading")) return;
      btn.classList.add("is-loading");
      btn.setAttribute("aria-busy","true");
      var sp=document.createElement("span");
      sp.className="vt-spinner"; sp.setAttribute("aria-hidden","true");
      btn.insertBefore(sp,btn.firstChild);
      setTimeout(function(){
        btn.classList.remove("is-loading");
        btn.removeAttribute("aria-busy");
        if(sp.isConnected) sp.remove();
      },650);
    },0);
  },true);

  /* Lỗi biểu mẫu: đã đánh dấu ngay dưới trường; đưa focus về
     trường lỗi đầu tiên, giữ nguyên dữ liệu và vị trí cuộn */
  var vtOrigReadForm=readForm;
  readForm=function(fields){
    var out=vtOrigReadForm(fields);
    if(!out){
      var bad=document.querySelector(
        ".modal .field.invalid input,.modal .field.invalid select,"
        +".modal .field.invalid textarea");
      if(bad){
        bad.setAttribute("aria-invalid","true");
        try{ bad.scrollIntoView({block:"nearest"}); }catch(err){}
        if(typeof focusNoScroll==="function") focusNoScroll(bad);
      }
    }
    return out;
  };

  /* ---------- Confirmation Dialog trên modal dùng chung ----------
     Một modal duy nhất, không chồng modal: mở dialog mới thay
     nội dung dialog cũ, đóng trung tâm thông báo trước. */
  var VT_DANGER=/xóa|xoá|hủy|huỷ|hoàn tiền|đặt lại|reset|thu hồi|gỡ bỏ|loại bỏ/i;
  var VT_CONFIRM=/^(xóa|xoá|hủy|huỷ|chốt|duyệt|hoàn tiền|xuất kho|đặt lại|khóa|mở khóa|reset|thu hồi|gỡ|loại bỏ|xác nhận)/i;
  function vtDecorateModal(title,sub,bodyHTML,okLabel){
    var modal=document.querySelector(".modal");
    var scrim=$("scrim");
    if(!modal||!scrim||!scrim.classList.contains("on")) return;
    var bodyEmpty=!String(bodyHTML||"").trim();
    var isConfirm=!!okLabel&&(bodyEmpty
      ||VT_CONFIRM.test(String(title||"")+" "+String(okLabel||"")));
    var isDanger=isConfirm
      &&VT_DANGER.test(String(title||"")+" "+String(okLabel||""));
    modal.classList.toggle("vt-confirm",isConfirm);
    modal.classList.toggle("vt-danger",isDanger);
    modal.classList.toggle("vt-body-empty",bodyEmpty);
    modal.querySelectorAll(".vt-modal-ic").forEach(function(el){
      el.remove();
    });
    if(isConfirm){
      var titleEl=$("modalTitle");
      if(titleEl){
        var row=titleEl.parentElement;
        if(!row||!row.classList.contains("modal-title-row")){
          row=document.createElement("div");
          row.className="modal-title-row";
          titleEl.parentNode.insertBefore(row,titleEl);
          row.appendChild(titleEl);
        }
        var icn=document.createElement("span");
        icn.className="vt-modal-ic";
        icn.setAttribute("aria-hidden","true");
        icn.innerHTML=ic(isDanger?"alert":"check");
        row.insertBefore(icn,row.firstChild);
      }
    }
    var cancel=$("modalCancel"), ok=$("modalOk");
    if(okLabel&&cancel&&cancel.textContent.trim()==="Đóng")
      cancel.textContent="Hủy";
    if(ok&&isDanger){
      ok.classList.remove("primary");
      ok.classList.add("danger");
    }
    if(sub) modal.setAttribute("aria-describedby","modalSub");
    else modal.removeAttribute("aria-describedby");
  }
  var vtOrigOpenModal=openModal;
  openModal=function(title,sub,bodyHTML,okLabel,onOk){
    vtCloseNotifCenter(false,true);
    vtOrigOpenModal(title,sub,bodyHTML,okLabel,onOk);
    document.body.classList.add("vt-modal-open");
    vtDecorateModal(title,sub,bodyHTML,okLabel);
  };
  var vtOrigCloseModal=closeModal;
  closeModal=function(){
    vtOrigCloseModal();
    var scrim=$("scrim");
    if(!scrim||!scrim.classList.contains("on"))
      document.body.classList.remove("vt-modal-open");
  };
  function vtConfirm(opts){
    opts=opts||{};
    openModal(opts.title||"Xác nhận thao tác",opts.desc||"","",
      opts.okLabel||"Xác nhận",opts.onOk||null);
    var modal=document.querySelector(".modal");
    if(modal){
      modal.classList.add("vt-confirm","vt-body-empty");
      modal.classList.toggle("vt-danger",!!opts.danger);
      var icn=modal.querySelector(".vt-modal-ic");
      if(icn) icn.innerHTML=ic(opts.danger?"alert":"check");
      var ok=$("modalOk");
      if(ok){
        ok.classList.toggle("danger",!!opts.danger);
        ok.classList.toggle("primary",!opts.danger);
      }
      var cancel=$("modalCancel");
      if(cancel&&opts.cancelLabel) cancel.textContent=opts.cancelLabel;
    }
  }

  /* ---------- Notification Center ----------
     Dùng đúng dữ liệu thông báo hiện có của bộ phận đang đóng
     vai (tin bộ phận + phạt), không tạo nội dung giả. PC drawer
     phải, Mobile bottom sheet; dùng chung cơ chế overlay sẵn
     có (khóa cuộn nền, Esc, focus trap, quay lại đóng trước). */
  var vtNcBackdrop=document.createElement("div");
  vtNcBackdrop.className="ds-nav-backdrop vt-nc-backdrop";
  vtNcBackdrop.hidden=true;
  var vtNc=document.createElement("aside");
  vtNc.className="ds-nav-drawer vt-nc-drawer";
  vtNc.hidden=true;
  vtNc.setAttribute("role","dialog");
  vtNc.setAttribute("aria-modal","true");
  vtNc.setAttribute("aria-label","Trung tâm thông báo");
  document.body.appendChild(vtNcBackdrop);
  document.body.appendChild(vtNc);
  var vtNcOpen=false, vtNcCloseTimer=null, vtNcBell=null;

  function vtNcList(){
    return (typeof commonNotifList==="function")
      ?commonNotifList(state.dept):[];
  }
  function vtUpdateBells(){
    var unread=unreadFor(state.dept);
    ["pcBell","mBell"].forEach(function(id){
      var bell=$(id); if(!bell) return;
      [["aria-haspopup","dialog"],
       ["aria-expanded",vtNcOpen?"true":"false"],
       ["aria-label",unread?"Thông báo, "+unread+" chưa đọc":"Thông báo"]
      ].forEach(function(x){
        if(bell.getAttribute(x[0])!==x[1])bell.setAttribute(x[0],x[1]);});
    });
  }
  var vtOrigRenderNav=renderNav;
  renderNav=function(){
    vtOrigRenderNav();
    vtUpdateBells();
  };
  function vtNcRender(keepScroll){
    var listEl=vtNc.querySelector(".vt-nc-list");
    var scrollTop=(keepScroll&&listEl)?listEl.scrollTop:0;
    var list=vtNcList();
    var unread=list.filter(function(n){ return n.unread; }).length;
    var h='<div class="vt-nc-head"><div class="vt-nc-head-main">'
      +'<h3>Thông báo</h3><p>'+unread+' chưa đọc · '
      +esc(DEPTS[state.dept].name)+'</p></div>'
      +'<button type="button" class="btn gray sm" data-vt-nc-readall'
      +(unread?"":" disabled")+'>'+ic("check","sm")
      +'<span class="btn-label">Đã đọc tất cả</span></button>'
      +'<button type="button" class="ds-nav-close vt-nc-close" '
      +'aria-label="Đóng thông báo">'+ic("x","sm")+'</button></div>'
      +'<div class="vt-nc-list">';
    if(!list.length){
      h+='<div class="vt-nc-empty"><span class="vt-nc-ic">'
        +ic("bell")+'</span><b>Chưa có thông báo</b>'
        +'<p>Mục này đang trống.</p></div>';
    }
    list.forEach(function(n,i){
      var isPhat=n.type==="phat";
      var canReply=!isPhat&&n.fromDept&&n.fromDept!==state.dept
        &&!(isAdminLike()&&isAdminLike(n.fromDept));
      h+='<div class="vt-nc-item'+(n.unread?" unread":"")
        +(isPhat?" is-phat":"")+'">'
        +'<span class="vt-nc-ic">'+ic(isPhat?"alert":"megaphone")
        +'</span><div class="vt-nc-main">'
        +'<button type="button" class="vt-nc-open" data-vt-nc-open="'
        +i+'" aria-label="Mở thông báo: '+esc(n.t)+'">'
        +'<b>'+esc(n.t)+'</b>'
        +(n.s?'<span class="vt-nc-sub">'+esc(n.s)+'</span>':"")
        +'</button>'
        +'<div class="vt-nc-meta">'
        +(n.unread?pill("Chưa đọc","blue"):"")
        +pill(isPhat?"Phạt":"Tin bộ phận",isPhat?"red":"blue")
        +'<span>'+esc(n.from||"")
        +(n.time?" · "+esc(n.time):"")+'</span></div>'
        +((n.unread||canReply)?'<div class="vt-nc-acts">'
          +(n.unread?'<button type="button" class="btn gray sm" '
            +'data-vt-nc-read="'+i+'">'+ic("check","sm")
            +'<span class="btn-label">Đã đọc</span></button>':"")
          +(canReply?'<button type="button" class="btn tinted sm" '
            +'data-vt-nc-reply="'+esc(n.fromDept)+'">'
            +ic("megaphone","sm")
            +'<span class="btn-label">Trả lời</span></button>':"")
          +'</div>':"")
        +'</div>'
        +(n.unread?'<span class="vt-nc-dot" aria-label="Chưa đọc">'
          +'</span>':"")
        +'</div>';
    });
    h+='</div><div class="vt-nc-foot">'
      +'<button type="button" class="btn primary" data-vt-nc-compose>'
      +ic("megaphone","sm")
      +'<span class="btn-label">Nhắn bộ phận</span></button>'
      +'<button type="button" class="btn gray" data-vt-nc-all>'
      +'<span class="btn-label">Xem tất cả</span></button></div>';
    vtNc.innerHTML=h;
    var newList=vtNc.querySelector(".vt-nc-list");
    if(newList) newList.scrollTop=scrollTop;
    vtUpdateBells();
  }
  function vtNcAfterRead(){
    state.notifUnread=unreadFor("admin");
    renderNav();
    vtNcRender(true);
    if(state.screen==="thong-bao") renderPreservingScroll();
  }
  function vtOpenNotifCenter(bell){
    if(vtNcOpen) return;
    vtNcBell=bell||null;
    vtNcOpen=true;
    if(vtNcCloseTimer){ clearTimeout(vtNcCloseTimer); vtNcCloseTimer=null; }
    vtNcRender(false);
    vtNcBackdrop.hidden=false;
    vtNc.hidden=false;
    void vtNc.offsetWidth;
    vtNcBackdrop.classList.add("on");
    vtNc.classList.add("on");
    vtUpdateBells();
    var close=vtNc.querySelector(".vt-nc-close");
    if(close) close.focus({preventScroll:true});
  }
  function vtCloseNotifCenter(refocus,instant){
    if(!vtNcOpen) return;
    vtNcOpen=false;
    vtNcBackdrop.classList.remove("on");
    vtNc.classList.remove("on");
    vtUpdateBells();
    if(instant){
      vtNcBackdrop.hidden=true;
      vtNc.hidden=true;
    }else{
      if(vtNcCloseTimer) clearTimeout(vtNcCloseTimer);
      vtNcCloseTimer=setTimeout(function(){
        if(!vtNcOpen){ vtNcBackdrop.hidden=true; vtNc.hidden=true; }
      },240);
    }
    if(refocus&&vtNcBell&&vtNcBell.isConnected)
      vtNcBell.focus({preventScroll:true});
  }
  vtNcBackdrop.addEventListener("click",function(){
    vtCloseNotifCenter(true);
  });
  vtNc.addEventListener("click",function(e){
    var close=e.target.closest?e.target.closest(".vt-nc-close"):null;
    if(close){ vtCloseNotifCenter(true); return; }
    var read=e.target.closest?e.target.closest("[data-vt-nc-read]"):null;
    if(read){
      var n=vtNcList()[Number(read.getAttribute("data-vt-nc-read"))];
      if(n) n.unread=false;
      vtNcAfterRead();
      return;
    }
    var readAll=e.target.closest
      ?e.target.closest("[data-vt-nc-readall]"):null;
    if(readAll){
      var count=0;
      vtNcList().forEach(function(item){
        if(item.unread){ item.unread=false; count++; }
      });
      if(count&&typeof pushActivity==="function")
        pushActivity(DEPTS[state.dept].user,"Đã đọc tất cả thông báo",
          DEPTS[state.dept].name+" · "+count+" thông báo");
      vtNcAfterRead();
      return;
    }
    var reply=e.target.closest
      ?e.target.closest("[data-vt-nc-reply]"):null;
    if(reply){
      var toDept=reply.getAttribute("data-vt-nc-reply");
      vtCloseNotifCenter(false,true);
      if(typeof commonCompose==="function") commonCompose(toDept);
      return;
    }
    var compose=e.target.closest
      ?e.target.closest("[data-vt-nc-compose]"):null;
    if(compose){
      vtCloseNotifCenter(false,true);
      if(typeof commonCompose==="function") commonCompose("");
      return;
    }
    var all=e.target.closest?e.target.closest("[data-vt-nc-all]"):null;
    if(all){
      vtCloseNotifCenter(false,true);
      if(state.screen!=="thong-bao") go("thong-bao");
      return;
    }
    var open=e.target.closest?e.target.closest("[data-vt-nc-open]"):null;
    if(open){
      var item=vtNcList()[Number(open.getAttribute("data-vt-nc-open"))];
      if(item&&item.unread){
        item.unread=false;
        state.notifUnread=unreadFor("admin");
        renderNav();
      }
      vtCloseNotifCenter(false,true);
      if(state.screen!=="thong-bao") go("thong-bao");
      else renderPreservingScroll();
    }
  });
  /* Chuông Header mở trung tâm thông báo thay vì rời màn đang
     thao tác; đóng drawer trở lại đúng vị trí cuộn cũ */
  document.addEventListener("click",function(e){
    var bell=e.target.closest?e.target.closest("#pcBell,#mBell"):null;
    if(!bell) return;
    e.preventDefault();
    e.stopPropagation();
    vtOpenNotifCenter(bell);
  },true);
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&vtNcOpen) vtCloseNotifCenter(true);
  });
  vtUpdateBells();

  window.VTNotify={
    toast:vtToast,
    success:function(msg,opts){ return vtToast("ok",msg,opts); },
    warning:function(msg,opts){ return vtToast("warn",msg,opts); },
    error:function(msg,opts){ return vtToast("err",msg,opts); },
    info:function(msg,opts){ return vtToast("info",msg,opts); },
    loading:function(msg,opts){ return vtToast("loading",msg,opts); },
    confirm:vtConfirm,
    inlineHTML:vtInlineHTML,
    setLoading:vtSetLoading,
    openCenter:function(){ vtOpenNotifCenter(null); },
    closeCenter:function(){ vtCloseNotifCenter(true); },
    clearToasts:vtClearToasts
  };
})();


/* ============================================================
   SETTINGS NAVIGATION RESTRUCTURE (19/12/2026, CHỈ DEMO)
   Kiểm kê đường dẫn cũ → mới (không xóa chức năng, không đổi
   quyền/dữ liệu, đường dẫn cũ vẫn mở đúng chỗ mới):
   - Cài đặt (5 mục Kết nối/Bảo mật/Phân quyền/Vận hành/Cá
     nhân, chôn dưới App & kết nối → Quản trị app) → Tổng quan
     Cài đặt hệ thống + 8 nhóm trực tiếp ở Sidebar mục CÀI ĐẶT:
     01 Tài khoản & tổ chức · 02 Vai trò & phân quyền (khối
     Phân quyền cũ) · 03 Bảo mật & thiết bị (khối Bảo mật cũ)
     · 04 Kết nối & đồng bộ (khối Kết nối cũ + Key POS) ·
     05 Cấu hình nghiệp vụ (khối Vận hành cũ: Kho/Cân/Chấm
     công) · 06 Dữ liệu & sao lưu (màn Dữ liệu hệ thống cũ)
     · 07 Nhật ký & giám sát (màn Nhật ký thao tác cũ) ·
     08 Giao diện (sáng/tối, cá nhân).
   - App & kết nối / Cài đặt kết nối → 04. Phân quyền (màn tóm
     tắt cũ) → 02. Nhật ký thao tác → 07. Dữ liệu hệ thống và
     App & dữ liệu kết nối (Admin) → 06.
   - Tổng quan hệ thống · Luồng kín – Điểm nghẽn · Vấn đề hệ
     thống · Cải tiến rời khỏi Cài đặt → nhóm Giám sát vận
     hành riêng ở Sidebar (Quản trị & Tối ưu giữ nguyên).
   - Một chỗ duy nhất: Kết nối và Key POS chỉ ở 04 (bảng Nhân
     sự chỉ còn trạng thái Key POS), Phân quyền chỉ ở 02,
     Nhật ký chỉ ở 07, Dữ liệu hệ thống chỉ ở 06, Cài đặt Kho
     chỉ ở 05 → Kho. PIN nhân viên (cấp PIN tạm, 03) phân
     biệt rõ với PIN cá nhân của tôi (Cài đặt cá nhân).
   - Giám đốc giữ nguyên phạm vi cũ: 02/03 khóa, 04 xem tổng
     quan, 05 chỉ xem, còn lại như trước. Lưu riêng từng khối,
     nháp chưa lưu, cảnh báo và tìm kiếm cũ giữ nguyên cơ chế.
   ============================================================ */
(function(){
  var VT_GROUPS=[
    {id:"tai-khoan",screen:"cai-dat-tai-khoan",num:"01",
     icon:"users",title:"Tài khoản & tổ chức",
     desc:"Tài khoản nhân viên, bộ phận và tổ chức"},
    {id:"phan-quyen",screen:"cai-dat-phan-quyen",num:"02",
     icon:"key",title:"Vai trò & phân quyền",
     desc:"Ma trận quyền theo bộ phận và từng người",block:"phan-quyen",
     panelTitle:"Vai trò & phân quyền"},
    {id:"bao-mat",screen:"cai-dat-bao-mat",num:"03",
     icon:"shield",title:"Bảo mật & thiết bị",
     desc:"IP, phiên đăng nhập, thiết bị và PIN",block:"bao-mat",
     panelTitle:"Truy cập, phiên & thiết bị"},
    {id:"ket-noi",screen:"cai-dat-ket-noi",num:"04",
     icon:"globe",title:"Kết nối & đồng bộ",
     desc:"Cổng kết nối, đồng bộ và Key POS",block:"ket-noi",
     panelTitle:"Cổng kết nối & đồng bộ"},
    {id:"nghiep-vu",screen:"cai-dat-nghiep-vu",num:"05",
     icon:"settings",title:"Cấu hình nghiệp vụ",
     desc:"Kho, cân hàng, chấm công và vận hành",block:"van-hanh",
     panelTitle:"Kho · Cân hàng · Chấm công"},
    {id:"du-lieu",screen:"cai-dat-du-lieu",num:"06",
     icon:"box",title:"Dữ liệu & sao lưu",
     desc:"Nguồn dữ liệu, sao lưu và hạn mức"},
    {id:"nhat-ky",screen:"cai-dat-nhat-ky",num:"07",
     icon:"history",title:"Nhật ký & giám sát",
     desc:"Nhật ký thao tác toàn hệ thống"},
    {id:"giao-dien",screen:"cai-dat-giao-dien",num:"08",
     icon:"monitor",title:"Giao diện",
     desc:"Sáng/tối và cài đặt cá nhân"}
  ];
  var VT_BLOCK_SCREEN={"ket-noi":"cai-dat-ket-noi",
    "bao-mat":"cai-dat-bao-mat","phan-quyen":"cai-dat-phan-quyen",
    "van-hanh":"cai-dat-nghiep-vu","ca-nhan":"cai-dat-giao-dien"};
  var VT_OLD_ROUTE={"app-ket-noi":"cai-dat-ket-noi",
    "phan-quyen":"cai-dat-phan-quyen",
    "theo-doi":"cai-dat-nhat-ky",
    "du-lieu-ket-noi":"cai-dat-du-lieu",
    "app-du-lieu-ket-noi":"cai-dat-du-lieu"};
  var VT_SET_SCREENS=["cai-dat"].concat(VT_GROUPS.map(
    function(g){ return g.screen; }));
  function vtGroup(id){
    return VT_GROUPS.filter(function(g){ return g.id===id; })[0];
  }
  function vtRoster(){ return state.ktRoster||[]; }
  function vtPendingDevices(){
    var n=0;
    Object.keys(state.devices||{}).forEach(function(name){
      (state.devices[name]||[]).forEach(function(dev){
        if(dev.status==="Chờ duyệt") n++;
      });
    });
    return n;
  }
  function vtConnErr(){
    return (state.connections||[]).filter(function(c){
      return typeof connStatus==="function"
        ?connStatus(c)==="error":c.status==="error";
    }).length;
  }
  function vtPermDiff(){
    try{
      var d=settingsDraft();
      return (state.staffList||[]).filter(function(p){
        return permLevelOf(d.permLevels,p)!==permStdLevel(p);
      }).length;
    }catch(e){ return 0; }
  }
  /* Trạng thái cấu hình thật của từng nhóm cho trang tổng quan */
  function vtStatus(g){
    var dir=isDirector(), s=state.settings||{};
    if(g.id==="tai-khoan"){
      if(dir) return ["Chỉ Admin xem PIN/Key","grey",false];
      var noPin=vtRoster().filter(function(p){
        return p.pin!=="Đã đặt"; }).length;
      return noPin?[noPin+" chưa đặt PIN","amber",true]
        :[vtRoster().length+" tài khoản","green",false];
    }
    if(g.id==="phan-quyen"){
      if(dir) return ["Chỉ Admin","grey",true];
      var diff=vtPermDiff();
      return diff?[diff+" khác chuẩn","amber",true]
        :["Đúng chuẩn","green",false];
    }
    if(g.id==="bao-mat"){
      if(dir) return ["Chỉ Admin","grey",true];
      var wait=(state.pinRequests||[]).length;
      return wait?[wait+" chờ duyệt","amber",true]
        :[(state.onlineUsers||[]).length+" đang online","green",false];
    }
    if(g.id==="ket-noi"){
      var err=vtConnErr();
      var run=(state.connections||[]).length-err;
      return err?[err+" cổng lỗi","red",true]
        :[run+" cổng đang chạy","green",false];
    }
    if(g.id==="nghiep-vu"){
      return [s.wifiRequire?"Wifi công ty bật":"Wifi công ty tắt",
        s.wifiRequire?"green":"grey",false];
    }
    if(g.id==="du-lieu")
      return s.googleConnected
        ?["Sheets · Drive đã nối","green",false]
        :["Sheets · Drive chưa nối","amber",true];
    if(g.id==="nhat-ky")
      return [(state.activityLog||[]).length+" thao tác","grey",false];
    var dark=document.documentElement
      .getAttribute("data-theme")==="dark";
    return [dark?"Giao diện tối":"Giao diện sáng","grey",false];
  }
  function vtStatusPill(g){
    var st=vtStatus(g);
    return '<span class="pill '+st[1]+(st[2]?" keep":"")+'">'
      +esc(st[0])+'</span>';
  }
  /* Lấy đúng panel khối cũ từ màn Cài đặt 5 mục: giữ nguyên
     công tắc, lưu riêng từng mục, khóa Giám đốc và cảnh báo */
  var vtOrigSettings=CUSTOM.settings;
  function vtSettingsDoc(){
    return new DOMParser().parseFromString(
      "<div>"+vtOrigSettings()+"</div>","text/html");
  }
  function vtAlertsHTML(doc,onlyBlock){
    var box=doc.querySelector(".set-alerts");
    if(!box) return "";
    if(onlyBlock){
      var rows=Array.prototype.slice.call(
        box.querySelectorAll(".set-alert-row"));
      var keep=rows.filter(function(r){
        var b=r.querySelector("[data-set-jump]");
        return b&&b.getAttribute("data-set-jump")===onlyBlock;
      });
      if(!keep.length) return "";
      rows.forEach(function(r){
        if(keep.indexOf(r)<0) r.remove();
      });
      var head=box.querySelector(".set-alerts-head .pill");
      if(head) head.textContent=keep.length+" việc";
    }
    return box.outerHTML;
  }
  function vtBlockHTML(g,extraHTML){
    var doc=vtSettingsDoc();
    var panel=doc.getElementById("set-"+g.block);
    if(!panel) return "";
    var h3=panel.querySelector(".set-head h3");
    if(h3&&g.panelTitle) h3.textContent=g.panelTitle;
    if(g.id==="bao-mat"){
      panel.querySelectorAll(".set-sub").forEach(function(el){
        if(el.textContent.indexOf("Cấp PIN tạm")===0)
          el.textContent="PIN nhân viên · cấp PIN tạm"
            +el.textContent.slice("Cấp PIN tạm".length);
      });
    }
    if(extraHTML){
      var body=panel.querySelector(".set-body");
      if(body) body.insertAdjacentHTML("beforeend",extraHTML);
    }
    return vtAlertsHTML(doc,g.block)+panel.outerHTML;
  }
  function vtSearchBox(placeholder,attr){
    return '<div class="vt-set-search">'+ic("search")
      +'<input type="search" '+attr+' placeholder="'
      +esc(placeholder)+'" aria-label="'+esc(placeholder)
      +'" autocomplete="off">'
      +'<button type="button" class="vt-set-clear" '
      +'data-vt-set-clear aria-label="Xóa tìm kiếm" hidden>'
      +ic("x","sm")+'</button></div>';
  }
  function vtBackTools(g,withSearch){
    return '<div class="vt-set-tools">'
      +'<button type="button" class="btn gray sm vt-set-back" '
      +'data-go="cai-dat">'+ic("chev","sm")
      +'<span class="btn-label">Tất cả cài đặt</span></button>'
      +(withSearch?vtSearchBox("Tìm trong mục này…",
          "data-vt-group-search"):"")
      +'</div>'
      +(withSearch?'<div class="vt-set-info" data-vt-group-info '
          +'hidden></div>':"");
  }
  /* Chỉ mục tìm kiếm cài đặt: nhãn thật của chức năng hiện có,
     bấm kết quả mở đúng nhóm và neo tới đúng dòng */
  var VT_INDEX=[
    ["Nhân sự & tài khoản","tai-khoan","nhan su tai khoan nguoi dung","Bảng nhân sự mọi bộ phận"],
    ["Thêm nhân sự","tai-khoan","them nhan su tai khoan moi","Tạo tài khoản nhân viên mới"],
    ["Thêm bộ phận","tai-khoan","them bo phan to chuc phong ban","Tổ chức bộ phận trong hệ thống"],
    ["PIN nhân viên","bao-mat","pin nhan vien cap pin tam quen pin","Cấp PIN tạm dùng một lần, hết hạn 30 phút"],
    ["Vai trò & phân quyền","phan-quyen","phan quyen vai tro muc quyen quan li","Ma trận Xem/Tạo/Sửa/Xóa/Duyệt/Xuất + phạm vi"],
    ["Khác chuẩn phân quyền","phan-quyen","khac chuan ngoai le quyen","Người có quyền khác chuẩn bộ phận"],
    ["Giới hạn IP nước ngoài","bao-mat","ip nuoc ngoai dang nhap truy cap","Chặn đăng nhập từ IP ngoài Việt Nam"],
    ["IP nội bộ theo bộ phận","bao-mat","ip noi bo danh sach ip van phong","Chỉ đăng nhập từ IP nội bộ đã thêm"],
    ["Tự đăng xuất","bao-mat","tu dang xuat phien khong dung","Đăng xuất khi không dùng, báo trước 60 giây"],
    ["Thiết bị đang dùng","bao-mat","thiet bi dang dung cham cong","Tự ghi nhận khi đăng nhập, Ship miễn đăng ký"],
    ["Tài khoản đang online","bao-mat","dang online ai dang lam dang xuat","Ai đang đăng nhập và đang làm gì"],
    ["PIN cá nhân của tôi","bao-mat","pin ca nhan doi pin cua toi","PIN đăng nhập của chính bạn, khác PIN nhân viên"],
    ["Kết nối POS Pancake","ket-noi","pos pancake dong bo don hang","Cổng POS, kiểm tra và sửa cấu hình"],
    ["Key POS nhân viên","ket-noi","key pos khoa pos nhap key sua key","Chỉ quản lý tại Kết nối & đồng bộ"],
    ["Cơ sở dữ liệu Neon","ket-noi","neon co so du lieu han muc","4 dự án Neon, hạn mức truyền tháng"],
    ["Google Sheets & Drive","ket-noi","google sheets drive dong bo sao luu","Cổng Sheets gương và Drive ảnh"],
    ["Thêm cổng kết nối","ket-noi","them cong ket noi khoa ket noi","Thêm cổng, khóa chỉ hiện dạng che"],
    ["Cài đặt Kho","nghiep-vu","kho don vi tinh cong doan dinh muc","Đơn vị tính, công đoạn chế biến, định mức"],
    ["Cân hàng","nghiep-vu","can hang loa kho doc kg anh can giu gio","Loa Kho, máy đọc kg từ ảnh cân"],
    ["Chấm công wifi công ty","nghiep-vu","cham cong wifi gps vi tri cong ty","Wifi/IP/tọa độ công ty, cổng vị trí"],
    ["Cập nhật app","nghiep-vu","cap nhat app ban moi","Cập nhật nền im lặng"],
    ["Dữ liệu hệ thống","du-lieu","du lieu he thong nguon du lieu luot goi","Nguồn POS, Neon, Sheets, Drive, hạn mức"],
    ["Sao lưu Sheets & Drive","du-lieu","sao luu luu tru sheets drive anh","Sheets lưu trữ và Drive ảnh chứng từ"],
    ["Nhật ký thao tác","nhat-ky","nhat ky thao tac theo doi lich su","Mọi thao tác ghi tên tài khoản"],
    ["Giao diện sáng / tối","giao-dien","giao dien sang toi theme mau","Đổi sáng/tối cho máy này"],
    ["Cài đặt cá nhân","giao-dien","ca nhan ho ten sdt gmail pin ca nhan","Họ tên, SĐT, ngày sinh, Gmail, PIN cá nhân"]
  ];
  function vtOverviewHTML(){
    var doc=vtSettingsDoc();
    var note=doc.querySelector(".admin-note");
    var h=(note?note.outerHTML:"")+vtAlertsHTML(doc,null)
      +vtSearchBox("Tìm cài đặt: Key POS, PIN, Kho, IP, sao lưu…",
        "data-vt-set-search")
      +'<div class="vt-set-info" data-vt-set-info hidden></div>'
      +'<div class="vt-set-grid" data-vt-set-grid>'
      +VT_GROUPS.map(function(g){
        return '<button type="button" class="vt-set-row" '
          +'data-go="'+g.screen+'">'
          +'<span class="vt-set-num" aria-hidden="true">'
          +g.num+'</span>'
          +'<span class="chip">'+ic(g.icon)+'</span>'
          +'<span class="vt-set-main"><b>'+esc(g.title)
          +'</b><span>'+esc(g.desc)+'</span></span>'
          +vtStatusPill(g)
          +'<span class="fr-chev">'+ic("chev","sm")
          +'</span></button>';
      }).join("")+'</div>'
      +'<div class="vt-set-results" data-vt-set-results hidden>'
      +VT_INDEX.map(function(x){
        var g=vtGroup(x[1]);
        return '<button type="button" class="func-row" '
          +'data-vt-set-go="'+g.screen+'" data-vt-set-find="'
          +esc(x[0])+'" data-vt-set-keys="'
          +esc(normText(x[0]+" "+x[2]+" "+g.title))+'">'
          +'<span class="chip">'+ic(g.icon)+'</span>'
          +'<span class="fr-main"><b>'+esc(x[0])+'</b><span>'
          +'<b>'+g.num+" · "+esc(g.title)+'</b> · '
          +esc(x[3])+'</span></span>'
          +'<span class="fr-chev">'+ic("chev","sm")
          +'</span></button>';
      }).join("")+'</div>'
      +'<div class="vt-set-empty" data-vt-set-empty hidden>'
      +'<b>Không tìm thấy cài đặt nào</b>'
      +'Thử từ khóa khác, ví dụ: Key POS, PIN, Kho, IP, sao lưu.'
      +'</div>';
    return h;
  }
  function vtRow(title,sub,btnHTML){
    return '<div class="set-row set-item"><div><b>'+esc(title)
      +'</b><span>'+esc(sub)+'</span></div>'+(btnHTML||"")+'</div>';
  }
  function vtGoBtn(label,screen,icon){
    return '<button type="button" class="btn tinted sm" data-go="'
      +screen+'">'+ic(icon||"chev","sm")
      +'<span class="btn-label">'+esc(label)+'</span></button>';
  }
  /* 01 · Tài khoản & tổ chức */
  function vtAccountsHTML(){
    var dir=isDirector(), roster=vtRoster();
    var deptRows=(typeof hrDeptKeys==="function"?hrDeptKeys():[])
      .map(function(k){
        var n=roster.filter(function(p){ return p.dept===k; }).length;
        return n?[k,n]:null;
      }).filter(Boolean);
    var noPin=roster.filter(function(p){
      return p.pin!=="Đã đặt"; }).length;
    var noKey=roster.filter(function(p){
      return p.key!=="Đã cài"; }).length;
    var h='<section class="panel set-panel">'
      +'<div class="set-head"><span class="chip green">'+ic("users")
      +'</span><div class="set-head-txt"><h3>Tài khoản & tổ chức</h3>'
      +'<p class="set-sum">'+roster.length+' tài khoản · '
      +deptRows.length+' bộ phận có nhân sự</p></div>'
      +pill(roster.length+" người","green")+'</div>'
      +'<div class="set-body">'
      +vtRow("Nhân sự toàn công ty",
        "Họ tên, SĐT, bộ phận, vai trò, trạng thái Đang làm/Nghỉ việc",
        vtGoBtn("Mở Nhân sự","nhan-su","users"))
      +(dir?"":'<div class="set-actions set-item">'
        +actBtn(["Thêm nhân sự","kt-add-staff","","primary","plus"],true)
        +actBtn(["Thêm bộ phận","form:department","","gray","plus"],true)
        +'</div>')
      +setSub("Bộ phận")
      +deptRows.map(function(x){
        return vtRow(typeof hrDeptLabel==="function"
            ?hrDeptLabel(x[0]):x[0],
          x[1]+" người",pill(x[1]+" người","grey"));
      }).join("")
      +setSub("PIN & Key POS")
      +vtRow(dir?"PIN nhân viên"
          :"PIN nhân viên · "+(roster.length-noPin)+" đã đặt · "
            +noPin+" chưa đặt · "+(state.pinRequests||[]).length
            +" chờ duyệt",
        dir?"Cấp PIN tạm và trạng thái PIN chỉ Admin thấy đầy đủ"
          :"Cấp PIN tạm tại Bảo mật & thiết bị",
        vtGoBtn("Bảo mật & thiết bị","cai-dat-bao-mat","shield"))
      +vtRow(dir?"Key POS"
          :"Key POS · "+(roster.length-noKey)+" đã cài · "
            +noKey+" chưa cài",
        "Chỉ quản lý tại Kết nối & đồng bộ",
        vtGoBtn("Kết nối & đồng bộ","cai-dat-ket-noi","globe"))
      +vtRow(dir?"Tài khoản đang online"
          :"Tài khoản đang online · "
            +(state.onlineUsers||[]).length+" tài khoản",
        dir?"Chỉ Admin thấy đầy đủ tại Bảo mật & thiết bị"
          :"Ai đang đăng nhập và đang làm gì",
        vtGoBtn("Xem online","cai-dat-bao-mat","eye"))
      +'</div></section>';
    return h;
  }
  /* Dòng bổ sung trong khối Bảo mật: PIN cá nhân phân biệt rõ */
  function vtPersonalPinHTML(){
    if(isDirector()) return "";
    return setSub("PIN cá nhân của tôi")
      +vtRow("PIN cá nhân của tôi",
        "PIN đăng nhập của chính bạn · khác PIN nhân viên cấp tạm ở trên · đổi tại Cài đặt cá nhân",
        vtGoBtn("Cài đặt cá nhân","cai-dat-ca-nhan","user"));
  }
  /* Dòng bổ sung trong khối Kết nối: Key POS một chỗ duy nhất */
  function vtKeyPosHTML(){
    if(isDirector())
      return setSub("Key POS")
        +vtRow("Key POS nhân viên",
          "Chỉ Admin quản lý Key POS tại đây · Giám đốc xem tổng quan kết nối",
          pill("Chỉ Admin","grey"));
    var roster=vtRoster();
    var noKey=roster.filter(function(p){
      return p.key!=="Đã cài"; }).length;
    return setSub("Key POS nhân viên · "
        +(roster.length-noKey)+" đã cài · "+noKey+" chưa cài")
      +'<p class="set-note set-item">Key POS chỉ quản lý tại '
      +'Kết nối & đồng bộ. Bảng Nhân sự chỉ hiện trạng thái, '
      +'không sửa key tại đó. Key chỉ hiện 4 ký tự cuối.</p>'
      +'<div class="vt-keypos-wrap set-item">'
      +'<table class="vt-keypos-table" '
      +'aria-label="Bảng Key POS nhân viên">'
      +'<colgroup><col class="vt-kp-c-name"><col class="vt-kp-c-dept">'
      +'<col class="vt-kp-c-status"><col class="vt-kp-c-act"></colgroup>'
      +'<thead><tr><th scope="col">Nhân viên</th>'
      +'<th scope="col">Bộ phận</th>'
      +'<th scope="col">Trạng thái</th>'
      +'<th scope="col">Thao tác</th></tr></thead><tbody>'
      +roster.map(function(p){
        var id=typeof hrId==="function"?hrId(p):p.dept+"|"+p.name;
        var txt=typeof v187KeyTxt==="function"
          ?v187KeyTxt(p):p.key;
        var deptLbl=typeof hrDeptLabel==="function"
          ?hrDeptLabel(p.dept):p.dept;
        return '<tr class="set-item" data-search="'
          +esc(p.name+" "+deptLbl+" "+p.role+" Key POS "+txt)
          +'"><td data-label="Nhân viên"><b>'+esc(p.name)
          +'</b><span>'+esc(p.role)+'</span></td>'
          +'<td data-label="Bộ phận">'+esc(deptLbl)+'</td>'
          +'<td data-label="Trạng thái">'
          +pill(txt,p.key==="Đã cài"?"green":"grey")+'</td>'
          +'<td data-label="Thao tác">'
          +actBtn([(p.key==="Đã cài"?"Sửa key":"Nhập key"),
            "key-pos",id,"tinted","key"],true)
          +'</td></tr>';
      }).join("")
      +'</tbody></table></div>';
  }
  /* 06 · Dữ liệu & sao lưu: màn Dữ liệu hệ thống cũ + đặt lại demo */
  function vtDataHTML(){
    var s=state.settings||{};
    var h='<section class="panel set-panel">'
      +'<div class="set-head"><span class="chip green">'+ic("box")
      +'</span><div class="set-head-txt"><h3>Dữ liệu & sao lưu</h3>'
      +'<p class="set-sum">Một chỗ duy nhất cho nguồn dữ liệu, '
      +'sao lưu và hạn mức</p></div>'
      +pill(s.googleConnected?"Sheets · Drive đã nối"
        :"Sheets · Drive chưa nối",
        s.googleConnected?"green":"amber")+'</div>'
      +'<div class="set-body">'
      +vtRow("Sao lưu Sheets & Drive",
        s.googleConnected
          ?"Sheets lưu trữ và Drive ảnh chứng từ đang kết nối"
          :"Chưa kết nối Google · kiểm tra cổng tại Kết nối & đồng bộ",
        vtGoBtn("Kết nối & đồng bộ","cai-dat-ket-noi","globe"))
      +'</div></section>'
      +(typeof CUSTOM.dataConn==="function"
        ?CUSTOM.dataConn({}):"");
    return h;
  }
  /* 07 · Nhật ký & giám sát: bảng gọn một dòng/thao tác.
     Tên màn đã ở topbar nên không lặp tiêu đề trong nội dung. */
  function vtLogHTML(){
    var logs=state.activityLog||[];
    function deptKey(v){
      var t=normText(v||"");
      if(/ke toan/.test(t)) return "ketoan";
      if(/thu ngan/.test(t)) return "thungan";
      if(/van don/.test(t)) return "vandon";
      if(/quan tri/.test(t)) return "quantri";
      if(/giam doc/.test(t)) return "giamdoc";
      if(/hcns|nhan su/.test(t)) return "hcns";
      if(/mkt|ads|marketing/.test(t)) return "mkt";
      if(/shopee/.test(t)) return "shopee";
      if(/ship|giao hang/.test(t)) return "ship";
      if(/kho/.test(t)) return "kho";
      if(/sale|ban hang|cskh/.test(t)) return "sale";
      if(/admin/.test(t)) return "admin";
      return t.replace(/\s+/g,"-")||"khac";
    }
    var labels={admin:"Admin",sale:"Sale",ketoan:"Kế toán",
      kho:"Kho",ship:"Ship",vandon:"Vận đơn",thungan:"Thu ngân",
      hcns:"HCNS",giamdoc:"Giám đốc",quantri:"Quản trị & Tối ưu",
      mkt:"MKT Ads",shopee:"Shopee",khac:"Khác"};
    var counts={}, order=["admin","sale","ketoan","kho","ship"];
    logs.forEach(function(a){
      var k=deptKey(a.dept);
      counts[k]=(counts[k]||0)+1;
      if(order.indexOf(k)<0) order.push(k);
      if(!labels[k]) labels[k]=String(a.dept||"Khác").trim()||"Khác";
    });
    var chips='<div class="filter-row vt-audit-filters" role="group" '
      +'aria-label="Lọc theo bộ phận">'
      +'<button type="button" class="fchip" data-filter="all" '
      +'data-audit-filter="all" aria-pressed="true">Tất cả '
      +'<span class="vt-audit-count">'+logs.length+'</span></button>'
      +order.map(function(k){
        return '<button type="button" class="fchip" data-filter="'
          +esc(k)+'" data-audit-filter="'+esc(k)
          +'" aria-pressed="false">'+esc(labels[k])+' '
          +'<span class="vt-audit-count">'+(counts[k]||0)
          +'</span></button>';
      }).join("")+'</div>';
    var rows=logs.map(function(a){
      var actor=String(a.actor||"—"), dept=String(a.dept||"—");
      var action=String(a.action||"—"), detail=String(a.detail||"");
      var time=String(a.time||"—");
      var search=actor+" "+action+" "+dept+" "+time+" "+detail;
      var detailArg="Nhật ký thao tác|Người thực hiện:"+actor
        +" ("+dept+")|Thao tác:"+action
        +(detail?"|Chi tiết:"+detail:"")+"|Lúc:"+time;
      return '<tr data-cat="'+esc(deptKey(dept))
        +'" data-dept-label="'+esc(dept)+'" data-search="'
        +esc(search)+'">'
        +'<td data-label="Người thực hiện" class="vt-audit-actor"><b>'
        +esc(actor)+'</b></td>'
        +'<td data-label="Hành động" class="vt-audit-action"><span>'
        +esc(action)+'</span>'
        +(detail?'<small>'+esc(detail)+'</small>':"")+'</td>'
        +'<td data-label="Bộ phận" class="vt-audit-dept">'
        +pill(dept,"blue")+'</td>'
        +'<td data-label="Thời gian" class="vt-audit-time">'
        +esc(time)+'</td>'
        +'<td data-label="Chi tiết" class="vt-audit-detail">'
        +actBtn(["Chi tiết","detail",detailArg,"gray","eye","icon"],true)
        +'</td></tr>';
    }).join("");
    return '<section class="panel vt-audit-panel" data-audit-panel>'
      +'<div class="vt-audit-toolbar">'
      +listSearchHTML("Tìm theo tên tài khoản người thực hiện…")
        .replace('data-list-search',
          'data-list-search data-audit-search')
      +'<span class="pill grey" data-audit-total>'
      +logs.length+' thao tác</span></div>'
      +chips
      +'<div class="vt-audit-wrap" data-paged data-audit-box '
      +'data-paged-unit="thao tác" '
      +'data-filter="all" data-per-page="30">'
      +'<table class="dt-table vt-audit-table" '
      +'aria-label="Danh sách thao tác"><thead><tr>'
      +'<th scope="col">Người thực hiện</th>'
      +'<th scope="col">Hành động</th>'
      +'<th scope="col">Bộ phận</th>'
      +'<th scope="col">Thời gian</th>'
      +'<th scope="col"><span class="sr-only">Chi tiết</span></th>'
      +'</tr></thead><tbody>'+rows+'</tbody></table>'
      +'<div class="empty" data-empty hidden><span class="chip grey">'
      +ic("history")+'</span><b>Không có thao tác phù hợp</b>'
      +'<p>Thử từ khóa hoặc bộ phận khác.</p></div></div></section>';
  }
  /* 08 · Giao diện: sáng/tối, cá nhân, đăng xuất */
  function vtUiHTML(){
    var me=DEPTS[state.dept];
    var dark=document.documentElement
      .getAttribute("data-theme")==="dark";
    return '<section class="panel set-panel">'
      +'<div class="set-head"><span class="chip green">'+ic("monitor")
      +'</span><div class="set-head-txt"><h3>Giao diện</h3>'
      +'<p class="set-sum">Sáng/tối và cài đặt cá nhân</p>'
      +'</div></div><div class="set-body">'
      +'<div class="set-row set-item"><div><b>Bật giao diện tối</b>'
      +'<span>Đổi sáng / tối cho máy này</span></div>'
      +'<div class="set-ctl"><span class="set-state'
      +(dark?" on":"")+'" data-theme-state style="display:inline-block">'
      +(dark?"Bật":"Tắt")+'</span>'
      +'<label class="switch"><input type="checkbox" id="setTheme" '
      +(dark?"checked":"")+' aria-label="Giao diện tối">'
      +'<span class="tr"></span></label></div></div>'
      +vtRow("Cài đặt cá nhân",
        "Họ tên, SĐT, ngày sinh, địa chỉ, Gmail và PIN cá nhân của tôi",
        vtGoBtn("Mở cá nhân","cai-dat-ca-nhan","user"))
      +vtRow("Đăng xuất","Thoát khỏi app trên máy này · "
          +me.user,
        actBtn(["Đăng xuất","confirm",
          me.user+" đã đăng xuất khỏi app",
          "danger-tinted","x"],true))
      +'</div></section>';
  }
  function vtGroupHTML(sc){
    var g=vtGroup(sc&&sc.setGroup)||VT_GROUPS[0];
    var body="";
    if(g.id==="tai-khoan") body=vtAccountsHTML();
    else if(g.id==="du-lieu") body=vtDataHTML();
    else if(g.id==="nhat-ky") body=vtLogHTML();
    else if(g.id==="giao-dien") body=vtUiHTML();
    else if(g.id==="bao-mat") body=vtBlockHTML(g,vtPersonalPinHTML());
    else if(g.id==="ket-noi") body=vtBlockHTML(g,vtKeyPosHTML());
    else body=vtBlockHTML(g,"");
    var chips="";
    if(g.id==="nghiep-vu")
      chips='<div class="vt-set-chips" role="group" '
        +'aria-label="Đi tới phần cấu hình nghiệp vụ">'
        +[["Kho","Cài đặt Kho"],["Cân hàng","Cân hàng"],
          ["Chấm công & vị trí","Chấm công"],
          ["Cập nhật app","Cập nhật app"]].map(function(x){
          return '<button type="button" class="fchip" '
            +'data-vt-set-anchor="'+esc(x[1])+'">'
            +esc(x[0])+'</button>';
        }).join("")+'</div>';
    return vtBackTools(g,g.id!=="nhat-ky")+chips
      +'<div class="vt-set-group-body">'+body+'</div>'
      +'<div class="vt-set-empty" data-vt-group-empty hidden>'
      +'<b>Không tìm thấy trong '+esc(g.title)+'</b>'
      +'Thử từ khóa khác hoặc xóa tìm kiếm.</div>';
  }
  /* ----- Đăng kí màn: tổng quan + 8 nhóm, đường dẫn trực tiếp ----- */
  CUSTOM.settings=function(){ return vtOverviewHTML(); };
  CUSTOM.settingsGroup=function(sc){ return vtGroupHTML(sc); };
  def("admin:cai-dat",{sub:"8 nhóm cài đặt · tìm và mở trực tiếp, tối đa 2 lần nhấn từ Sidebar",
    src:"demo",custom:"settings"});
  TITLES["admin:cai-dat"]="Cài đặt hệ thống";
  TITLES["giamdoc:cai-dat"]="Cài đặt hệ thống";
  VT_GROUPS.forEach(function(g){
    def("admin:"+g.screen,{sub:g.desc,src:"demo",
      custom:"settingsGroup",setGroup:g.id});
    TITLES["admin:"+g.screen]=g.title;
    TITLES["giamdoc:"+g.screen]=g.title;
    if(typeof ADMIN_FUNC_DESC!=="undefined")
      ADMIN_FUNC_DESC[g.screen]=g.desc;
  });
  if(typeof ADMIN_FUNC_DESC!=="undefined")
    ADMIN_FUNC_DESC["cai-dat"]="Tổng quan 8 nhóm cài đặt";

  /* ----- Sidebar: Giám sát vận hành tách riêng, CÀI ĐẶT 8 nhóm ----- */
  (function(){
    var groups=DEPTS.admin.groups;
    var idx=-1;
    groups.forEach(function(g,i){
      if(g[0]==="Quản trị hệ thống") idx=i;
    });
    var monitor=["Giám sát vận hành",[
      ["tong-quan-he-thong","Tổng quan hệ thống","chart"],
      ["luong-kin-diem-nghen","Luồng kín · Điểm nghẽn","route"],
      ["van-de-he-thong","Vấn đề hệ thống","alert"],
      ["cai-tien","Cải tiến","refresh"]],"chart"];
    var settings=["Cài đặt",
      [["cai-dat","Tổng quan cài đặt","grid"]].concat(
        VT_GROUPS.map(function(g){
          return [g.screen,g.title,g.icon];
        })),"settings"];
    if(idx>=0) groups.splice(idx,1,monitor,settings);
    else groups.splice(Math.max(groups.length-1,0),0,
      monitor,settings);
    DEPTS.giamdoc.groups=DEPTS.admin.groups;
    DEPTS.giamdoc.tabs=DEPTS.admin.tabs;
    /* Menu tài khoản mở thẳng Cài đặt cá nhân, phân biệt với
       Cài đặt hệ thống ở Sidebar */
    DEPTS.admin.acct="cai-dat-ca-nhan";
    DEPTS.giamdoc.acct="cai-dat-ca-nhan";
    /* Màn con sáng đúng nhóm mới ở Sidebar/Drawer */
    if(typeof TREE_SCREEN_GROUP!=="undefined"){
      var giMonitor=groups.indexOf(monitor);
      var giSettings=groups.indexOf(settings);
      ["tong-quan-he-thong","luong-kin-diem-nghen",
       "van-de-he-thong","cai-tien"].forEach(function(s){
        TREE_SCREEN_GROUP[s]=giMonitor;
      });
      VT_SET_SCREENS.forEach(function(s){
        TREE_SCREEN_GROUP[s]=giSettings;
      });
      Object.keys(VT_OLD_ROUTE).forEach(function(s){
        TREE_SCREEN_GROUP[s]=giSettings;
      });
    }
    if(typeof TREE_SCREEN_HUB!=="undefined"){
      ["tong-quan-he-thong","luong-kin-diem-nghen",
       "van-de-he-thong","cai-tien","cai-dat",
       "du-lieu-ket-noi","phan-quyen","theo-doi"].forEach(
        function(s){ delete TREE_SCREEN_HUB[s]; });
    }
    /* Hub cũ Quản trị app chỉ còn liên kết tới vị trí chính */
    if(typeof TREE_HUBS!=="undefined"
        &&TREE_HUBS["app-ket-noi-links"]){
      TREE_HUBS["app-ket-noi-links"].title="Cài đặt & giám sát";
      TREE_HUBS["app-ket-noi-links"].items=[
        ["cai-dat-ket-noi","Kết nối & đồng bộ","globe"],
        ["cai-dat-du-lieu","Dữ liệu & sao lưu","box"],
        ["tong-quan-he-thong","Tổng quan hệ thống","chart"],
        ["luong-kin-diem-nghen","Luồng kín · Điểm nghẽn","route"],
        ["van-de-he-thong","Vấn đề hệ thống","alert"],
        ["cai-tien","Cải tiến","refresh"]];
    }
  })();

  /* Huy hiệu việc chờ xử lí theo nhóm mới */
  var vtOrigAdminBadge=adminBadge;
  adminBadge=function(screen){
    if(screen==="cai-dat-bao-mat"&&!isDirector())
      return (state.pinRequests||[]).length;
    if(screen==="cai-dat-ket-noi") return vtConnErr();
    if(screen==="cai-dat-phan-quyen"&&!isDirector())
      return vtPermDiff();
    return vtOrigAdminBadge(screen);
  };

  /* Bảng Nhân sự chỉ còn trạng thái Key POS; sửa key chỉ ở 04 */
  var vtOrigStaffList=CUSTOM.staffList;
  if(vtOrigStaffList) CUSTOM.staffList=function(sc){
    return vtOrigStaffList(sc).replace(
      /<button[^>]*data-act="key-pos"[^>]*>[\s\S]*?<\/button>/g,"");
  };

  /* ----- Điều hướng: đường dẫn cũ về đúng nhóm mới, giữ nháp ----- */
  var vtLeaveOk=false;
  function vtConfirmLeave(next){
    if(vtLeaveOk||window.__vtSettingsLeaveOk||!isAdminLike()) return false;
    if(VT_SET_SCREENS.indexOf(state.screen)<0) return false;
    var dirty=typeof dirtySetBlocks==="function"
      ?dirtySetBlocks():[];
    if(!dirty.length) return false;
    if($("scrim")&&$("scrim").classList.contains("on")) return true;
    openModal("Cài đặt chưa lưu",
      "Mục "+dirty.map(function(b){
        return SET_BLOCKS[b].label; }).join(", ")
      +" có thay đổi chưa lưu. Rời đi sẽ bỏ các thay đổi này.",
      "","Rời đi và bỏ thay đổi",function(){
        closeModal();
        try{
          var d=settingsDraft();
          dirty.forEach(function(b){
            SET_BLOCKS[b].keys.forEach(function(k){
              var v=state.settings?state.settings[k]:undefined;
              d[k]=(v===undefined?undefined
                :JSON.parse(JSON.stringify(v)));
            });
          });
          if(typeof clearSettingsTouched==="function")
            dirty.forEach(clearSettingsTouched);
        }catch(err){}
        vtLeaveOk=true;
        window.__vtSettingsLeaveOk=true;
        if(typeof settingsLeaveOk!=="undefined") settingsLeaveOk=true;
        try{ next(); }finally{
          vtLeaveOk=false; window.__vtSettingsLeaveOk=false;
          if(typeof settingsLeaveOk!=="undefined") settingsLeaveOk=false;
        }
      });
    return true;
  }
  var vtOrigGo=go;
  go=function(screen){
    if(isAdminLike()&&VT_OLD_ROUTE[screen])
      screen=VT_OLD_ROUTE[screen];
    /* Trong khu Cài đặt đi lại tự do, nháp giữ nguyên; rời hẳn
       khu Cài đặt mới hỏi bỏ thay đổi chưa lưu */
    if(VT_SET_SCREENS.indexOf(screen)<0
        &&vtConfirmLeave(function(){ go(screen); })) return;
    vtOrigGo(screen);
  };
  var vtOrigSetDept=setDept;
  setDept=function(dept){
    if(dept!==state.dept
        &&vtConfirmLeave(function(){ setDept(dept); })) return;
    vtOrigSetDept(dept);
  };
  var vtOrigHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="settings-jump"&&VT_BLOCK_SCREEN[arg]){
      go(VT_BLOCK_SCREEN[arg]);
      return;
    }
    vtOrigHandleAct(kind,arg,label,el);
  };
  /* Nút Xử lí ở cảnh báo: panel chưa có trên màn thì mở đúng nhóm */
  document.addEventListener("click",function(e){
    if(!e.target.closest) return;
    var jump=e.target.closest("[data-set-jump]");
    if(jump){
      var block=jump.getAttribute("data-set-jump");
      if(!$("set-"+block)&&VT_BLOCK_SCREEN[block]){
        e.preventDefault(); e.stopPropagation();
        go(VT_BLOCK_SCREEN[block]);
      }
      return;
    }
    var anchor=e.target.closest("[data-vt-set-anchor]");
    if(anchor){
      var want=anchor.getAttribute("data-vt-set-anchor");
      var subs=content.querySelectorAll(".set-sub");
      for(var i=0;i<subs.length;i++){
        if(subs[i].textContent.indexOf(want)===0){
          subs[i].scrollIntoView({block:"start",
            behavior:(window.matchMedia
              &&window.matchMedia(
                "(prefers-reduced-motion: reduce)").matches)
              ?"auto":"smooth"});
          break;
        }
      }
      return;
    }
    var clear=e.target.closest("[data-vt-set-clear]");
    if(clear){
      var wrap=clear.closest(".vt-set-search");
      var input=wrap?wrap.querySelector("input"):null;
      if(input){
        input.value="";
        input.dispatchEvent(new Event("input",{bubbles:true}));
        input.focus({preventScroll:true});
      }
      return;
    }
    var goBtn=e.target.closest("[data-vt-set-go]");
    if(goBtn){
      var find=goBtn.getAttribute("data-vt-set-find")||"";
      go(goBtn.getAttribute("data-vt-set-go"));
      setTimeout(function(){
        var words=normText(find).split(/\s+/).filter(Boolean);
        var phrase=normText(find);
        var cands=content.querySelectorAll(
          ".set-sub,.set-item,.rows > .row,.conn-card,.func-row");
        var best=null,bestScore=-1;
        cands.forEach(function(el){
          if(el.style.display==="none") return;
          var t=normText(el.textContent);
          var score=t.indexOf(phrase)>=0?100:0;
          words.forEach(function(w){
            if(t.indexOf(w)>=0) score++;
          });
          if(el.classList.contains("set-sub")) score+=2;
          if(score>bestScore){ bestScore=score; best=el; }
        });
        if(best&&bestScore>0){
          best.scrollIntoView({block:"center"});
          best.classList.add("vt-set-flash");
          setTimeout(function(){
            best.classList.remove("vt-set-flash");
          },1800);
        }
      },90);
    }
  },true);

  /* Tìm kiếm tổng quan: lọc chỉ mục tại chỗ, giữ vị trí cuộn */
  document.addEventListener("input",function(e){
    var input=e.target;
    if(!input.hasAttribute) return;
    if(input.hasAttribute("data-vt-set-search")){
      var q=normText(input.value.trim());
      var words=q.split(/\s+/).filter(Boolean);
      var grid=content.querySelector("[data-vt-set-grid]");
      var results=content.querySelector("[data-vt-set-results]");
      var empty=content.querySelector("[data-vt-set-empty]");
      var info=content.querySelector("[data-vt-set-info]");
      var clear=input.closest(".vt-set-search")
        .querySelector("[data-vt-set-clear]");
      if(clear) clear.hidden=!input.value;
      if(!words.length){
        if(grid) grid.hidden=false;
        if(results) results.hidden=true;
        if(empty) empty.hidden=true;
        if(info) info.hidden=true;
        return;
      }
      var n=0;
      if(results){
        results.hidden=false;
        results.querySelectorAll("[data-vt-set-go]")
          .forEach(function(row){
            var keys=row.getAttribute("data-vt-set-keys")||"";
            var show=words.every(function(w){
              return keys.indexOf(w)>=0; });
            row.style.display=show?"":"none";
            if(show) n++;
          });
      }
      if(grid) grid.hidden=true;
      if(empty) empty.hidden=n>0;
      if(info){
        info.hidden=false;
        info.textContent=n
          ?"Tìm thấy "+n+" chức năng cài đặt"
          :"Không tìm thấy chức năng nào";
      }
      return;
    }
    if(input.hasAttribute("data-vt-group-search")){
      var gq=normText(input.value.trim());
      var gwords=gq.split(/\s+/).filter(Boolean);
      var body=content.querySelector(".vt-set-group-body");
      var ginfo=content.querySelector("[data-vt-group-info]");
      var gempty=content.querySelector("[data-vt-group-empty]");
      var gclear=input.closest(".vt-set-search")
        .querySelector("[data-vt-set-clear]");
      if(gclear) gclear.hidden=!input.value;
      if(!body) return;
      var rows=body.querySelectorAll(
        ".set-item,.rows > .row,.conn-card,"
        +".dt-table tbody tr[data-search]");
      var shown=0;
      rows.forEach(function(row){
        var t=normText(row.textContent+" "
          +(row.getAttribute("data-search")||""));
        var show=!gwords.length||gwords.every(function(w){
          return t.indexOf(w)>=0; });
        row.style.display=show?"":"none";
        if(show) shown++;
      });
      /* Tiêu đề phần chỉ hiện khi còn dòng thuộc phần đó */
      body.querySelectorAll(".set-sub").forEach(function(sub){
        var el=sub.nextElementSibling,any=false;
        while(el&&!el.classList.contains("set-sub")){
          if(el.style.display!=="none"
              &&(el.classList.contains("set-item")
                ||el.querySelector(
                  ".set-item,.row,.conn-card,tr[data-search]")))
            any=true;
          el=el.nextElementSibling;
        }
        sub.style.display=(!gwords.length||any)?"":"none";
      });
      if(gempty) gempty.hidden=!(gwords.length&&!shown);
      if(ginfo){
        ginfo.hidden=!gwords.length;
        ginfo.textContent=gwords.length
          ?(shown?"Tìm thấy "+shown+" dòng":"Không tìm thấy dòng nào")
          :"";
      }
    }
  });

  /* Quy trình Admin ghi rõ cấu trúc Cài đặt mới */
  if(typeof RULES!=="undefined"&&RULES.admin
      &&!RULES.admin.rules.some(function(r){
        return r.indexOf("8 nhóm trực tiếp")>=0; }))
    RULES.admin.rules.push("Cài đặt hệ thống có 8 nhóm trực tiếp "
      +"ở Sidebar mục Cài đặt: Tài khoản & tổ chức, Vai trò & "
      +"phân quyền, Bảo mật & thiết bị, Kết nối & đồng bộ, Cấu "
      +"hình nghiệp vụ, Dữ liệu & sao lưu, Nhật ký & giám sát, "
      +"Giao diện. Tổng quan hệ thống, Luồng kín – Điểm "
      +"nghẽn, Vấn đề hệ thống và Cải tiến nằm ở Giám sát vận "
      +"hành, không nằm trong Cài đặt. Key POS chỉ quản lý tại "
      +"Kết nối & đồng bộ; Cài đặt Kho chỉ tại Cấu hình nghiệp "
      +"vụ → Kho; PIN nhân viên cấp tạm khác PIN cá nhân của tôi.");
  /* Sidebar/Drawer vẽ lại ngay theo cấu trúc mới, giữ màn đang xem */
  renderNav();
})();


/* ============================================================
   GLOBAL SIDEBAR RESTRUCTURE (19/12/2026, CHỈ DEMO/PREVIEW)
   Cấu trúc menu chính toàn ứng dụng, giữ nguyên chức năng,
   quyền, đường dẫn, dữ liệu và logic — chỉ đổi hiển thị và
   điều hướng:
   1 Tổng quan · 2 Kinh doanh (Sale, Marketing, Shopee) ·
   3 Vận hành (Kho, Vận đơn, Ship) · 4 HCNS · 5 Tài chính ·
   6 Giám sát vận hành (Tổng quan, Luồng kín, Điểm nghẽn,
   Vấn đề hệ thống, Cải tiến) · 7 Cài đặt (một mục, mở thẳng
   trang tổng quan 8 nhóm cài đặt) · 8 Tiện ích chung
   (Lịch làm việc, Chấm công, Thông báo, Quy trình & Quy
   định, Đề xuất, Đơn từ).
   - Dashboard gộp vào Tổng quan, không còn hai mục trùng.
   - Cài đặt cá nhân rời Sidebar, chỉ ở menu tài khoản cuối
     Sidebar (đã có sẵn Cài đặt cá nhân · Đổi PIN · Đăng xuất).
   - Bộ phận khác theo cùng nguyên tắc: nhóm nghiệp vụ của
     bộ phận + Tiện ích chung cuối, một chức năng một
     vị trí chính; Nhắc việc/Lỗi & phạt của tôi và Cây vận
     hành · Luồng kín giữ nguyên vị trí trong nhóm cuối
     (Quản trị & Tối ưu đưa Luồng kín vào Giám sát vận hành).
   - Accordion: chỉ mở một nhóm — nhóm đang làm việc; mở
     nhóm khác thì nhóm cũ tự thu gọn. Drawer Mobile giữ
     nguyên trạng thái nhóm khi đóng/mở.
   - Badge: chỉ hiện khi có việc chờ xử lí/thông báo chưa
     đọc; nhóm đóng hiện tổng ở menu cha, nhóm mở hiện số ở
     từng chức năng con, không trùng cả hai.
   ============================================================ */
