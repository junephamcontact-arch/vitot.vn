"use strict";
/* ============================================================
   LOADING DÙNG CHUNG — mở app / lỗi / kết nối lại.
   Cùng modal vòng tròn % + thanh tiến trình + bước hiện tại
   với 0465; không còn thẻ thương hiệu/danh sách bước cũ.
   Chỉ là lớp phủ trạng thái: không đổi chức năng, dữ liệu,
   đăng nhập hay phân quyền.

   - Mở app: hiện tới khi màn đăng nhập / app sẵn sàng.
   - Có bản mới (June chốt 21/12/2026): cập nhật im lặng tuyệt
     đối với MỌI người dùng kể cả Admin. Không overlay, banner,
     toast, loading hay reload giữa thao tác/camera/form/ghi dữ
     liệu. Asset bản mới tải nền; chỉ kích hoạt khi người dùng
     tự chuyển màn, tab ẩn đủ lâu, đăng nhập lại hoặc mở app
     lần sau, giữ route/cuộn/nháp/focus.
   - Mất kết nối / máy chủ lỗi khi đang dùng: hiện
     "Đang kết nối lại…", tự kiểm tra lại; nối được thì
     tự đóng, có bản mới thì cập nhật như trên.
   ============================================================ */
(function(){
  var box=document.getElementById("vtLoad");
  if(!box)return;
  var statusEl=document.getElementById("vtLoadStatus");
  var barEl=document.getElementById("vtLoadBar");
  var fillEl=document.getElementById("vtLoadFill");
  var pctEl=document.getElementById("vtLoadPct");
  var titleEl=document.getElementById("vtLoadTitle");
  var ringEl=document.getElementById("vtLoadRing");
  var countEl=document.getElementById("vtLoadCount");
  var btn=document.getElementById("vtLoadSkip");
  var closeBtn=document.getElementById("vtLoadClose");
  var stepLabels=[];
  var THRESHOLDS=[38,72,100];
  var reduced=window.matchMedia
    &&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CURRENT=window.VITOT_APP_VERSION||"";
  var mode="boot";           /* boot | update | error */
  var pct=0, rafId=0, timers=[], finishTimer=0, bootStartedAt=Date.now();
  var bootDone=false, updating=false, failCount=0, lastHealthAt=0;
  var healthTimer=0, retryTimer=0;
  var updateFrom="", updateTo="";
  /* v1.191226.14: người dùng luôn thoát được bằng nút X/Esc ở mọi
     trạng thái; đóng xong tác vụ/kiểm tra nền không tự mở lại
     màn chờ đè lên màn đang thao tác. */
  var userClosed=false, closedUpdateVersion="", taskSeq=0, activeTaskId=0;
  var pendingUpdateVersion="", authWaitTimer=0;
  /* v98 cập nhật im lặng tuyệt đối. */
  var pendingVersion="", pendingPrefetched=false, activating=false;
  var writeInFlight=0, hiddenSince=0, lastInteractionAt=Date.now();
  var updateDiag={checks:0,queued:0,prefetched:0,activations:0,
    blocked:0,overlayForUpdate:0,toastForUpdate:0,restoredFields:0,lastReason:""};
  window.__vtSilentUpdateDiag=updateDiag;
  try{pendingVersion=localStorage.getItem("vt-pending-update")||"";}catch(e){}
  if(pendingVersion===CURRENT)pendingVersion="";
  ["pointerdown","keydown","touchstart","input"].forEach(function(ev){
    document.addEventListener(ev,function(){lastInteractionAt=Date.now();},
      {passive:true,capture:true});
  });
  document.addEventListener("input",function(e){
    var el=e.target;
    if(el&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)
      &&el.type!=="password")el.setAttribute("data-vt-dirty","1");
  },true);
  /* Đếm ghi dữ liệu đang bay để tuyệt đối không reload giữa ghi.
     Không bọc lại nếu lớp khác đã bọc (tránh đếm đôi). */
  if(window.fetch&&!window.__vtFetchWriteGuard){
    window.__vtFetchWriteGuard=true;
    var rawFetch=window.fetch.bind(window);
    window.fetch=function(input,init){
      var method=String((init&&init.method)
        ||(input&&input.method)||"GET").toUpperCase();
      var url=String((input&&input.url)||input||"");
      var isWrite=method!=="GET"&&method!=="HEAD"
        &&url.indexOf("/api/version")<0;
      if(isWrite)writeInFlight++;
      var done=function(){if(isWrite)writeInFlight=Math.max(0,writeInFlight-1);};
      return rawFetch(input,init).then(function(r){done();return r;},
        function(e){done();throw e;});
    };
  }
  /* v85: lượt tải lại nền của nhân viên — không hiện overlay
     boot/cập nhật khi mở lại, chỉ khôi phục màn đang làm. */
  var bootSnap=null;
  try{bootSnap=JSON.parse(sessionStorage.getItem("vt-update-restore")||"null");}catch(e){}
  var silentBoot=!!(bootSnap&&bootSnap.silent
    &&Date.now()-(bootSnap.at||0)<10*60*1000);
  /* Admin-like thật theo tài khoản đăng nhập (June Quản trị +
     vai trò Admin, cờ admin có thể false). Chưa biết tài khoản
     (chưa qua /api/auth/me) trả null để chờ, không đoán theo
     state.dept mặc định của demo. */
  function adminLikeState(){
    var u=window.VITOT_AUTH_USER;
    if(!u)return null;
    var dept=u.dept||"";
    return !!(u.admin||u.director||dept==="admin"||dept==="giamdoc"
      ||(dept==="quantri"&&/\badmin\b/i.test(String(u.role||""))));
  }

  function later(fn,ms){var id=setTimeout(fn,ms);timers.push(id);return id;}
  function clearTimers(){
    timers.forEach(function(id){clearTimeout(id);});timers=[];
    if(rafId)cancelAnimationFrame(rafId);rafId=0;
  }
  function setSteps(labels){
    if(labels&&labels.length)stepLabels=labels.slice();
  }
  function currentStepIndex(){
    if(mode==="task"||mode==="task-error")
      return Math.max(0,Math.min(taskSteps.length-1,taskCurrent||0));
    var active=0;
    while(active<THRESHOLDS.length-1&&pct>=THRESHOLDS[active])active++;
    return active;
  }
  function paint(p){
    pct=Math.max(0,Math.min(100,p));
    var shown=Math.round(pct);
    fillEl.style.width=pct+"%";
    pctEl.textContent=(mode==="error"||mode==="task-error")?"!":shown+"%";
    barEl.setAttribute("aria-valuenow",String(shown));
    if(ringEl){
      var circumference=2*Math.PI*56;
      ringEl.style.strokeDasharray=String(circumference);
      ringEl.style.strokeDashoffset=String(circumference*(1-pct/100));
    }
    var total=Math.max(1,(mode==="task"||mode==="task-error")
      ?taskSteps.length:(stepLabels.length||3));
    var active=currentStepIndex();
    if(countEl)countEl.textContent=pct>=100
      ?"Đã xong"
      :("Bước "+Math.min(total,active+1)+"/"+total);
    return active;
  }
  /* Tiến trình chạy nhanh đầu, chậm dần, dừng ở trần cho tới
     khi trạng thái thật xong (không báo 100% giả). */
  function animateTo(cap,duration){
    if(rafId)cancelAnimationFrame(rafId);
    var from=pct,t0=null;
    function frame(now){
      if(t0===null)t0=now;
      var p=Math.min(1,(now-t0)/duration);
      paint(from+(cap-from)*(1-Math.pow(1-p,2.2)));
      if(p<1)rafId=requestAnimationFrame(frame);else rafId=0;
    }
    rafId=requestAnimationFrame(frame);
  }
  function show(nextMode,status,labels,btnLabel){
    mode=nextMode;
    box.classList.remove("done");
    box.classList.toggle("error",nextMode==="error");
    box.classList.add("on");
    document.body.classList.add("vt-load-open");
    if(titleEl)titleEl.textContent=nextMode==="error"
      ?"Chưa kết nối được":"Đang mở Vitot Food";
    statusEl.textContent=status;
    setSteps(labels);
    /* Retry chỉ hiện ở trạng thái lỗi/timeout thật, không hiện
       trong lúc đang kết nối/chạy %. */
    if(btnLabel&&(nextMode==="error"||nextMode==="task-error")){
      btn.textContent=btnLabel;btn.hidden=false;
    }else btn.hidden=true;
    paint(pct);
  }
  function close(){
    clearTimers();
    if(finishTimer)clearTimeout(finishTimer);
    finishTimer=0;
    box.classList.remove("on","done","error");
    document.body.classList.remove("vt-load-open");
  }
  function dismissOverlay(){
    if(!box.classList.contains("on"))return;
    userClosed=true;
    if(mode==="boot")bootDone=true;
    if(mode==="update"||updating){
      closedUpdateVersion=updateTo||closedUpdateVersion;
      updating=false;
    }
    taskRetry=null;
    activeTaskId=0;
    taskSeq++;
    close();
  }
  function finish(status){
    clearTimers();
    mode="done";
    if(titleEl)titleEl.textContent="Đã sẵn sàng";
    paint(100);
    statusEl.textContent=status||"Đã sẵn sàng";
    box.classList.remove("error");
    box.classList.add("done");
    btn.hidden=true;
    /* Timer riêng, không bị clearTimers của tác vụ khác xóa:
       100% chỉ hiện thoáng qua rồi tự đóng, không treo. */
    if(finishTimer)clearTimeout(finishTimer);
    finishTimer=setTimeout(close,reduced?80:220);
  }

  /* ---------- Mở app ---------- */
  function appReady(){
    var login=document.getElementById("loginOverlay");
    var loc=document.getElementById("locOverlay");
    if((login&&login.classList.contains("on"))
      ||(loc&&loc.classList.contains("on")))return true;
    if(!document.body.classList.contains("authed"))return false;
    /* v2.201226.27: đã đăng nhập chưa đủ để bỏ màn chờ. Chỉ mở
       khi màn cũ đã khôi phục hoặc dữ liệu mới đã áp xong; tránh
       lộ màn trống/0 trong lúc Neon/POS đang trả về. */
    return !!window.__vtStaleScreenShown||!!window.__vtDataReadyAt;
  }
  function bootWait(startedAt){
    if(bootDone)return;
    if(appReady()){
      bootDone=true;
      var snap=readRestore();
      var justUpdated=snap&&snap.to===CURRENT&&snap.from&&snap.from!==CURRENT
        &&Date.now()-(snap.at||0)<10*60*1000;
      if(justUpdated&&snap.silent){
        /* Nhân viên: cập nhật nền xong, giữ màn, không loading. */
        box.classList.remove("on");
        document.body.classList.remove("vt-load-open");
        restoreWork(snap);
        try{
          sessionStorage.removeItem("vt-update-restore");
          sessionStorage.removeItem("vt-update-target");
        }catch(e){}
        return;
      }
      if(justUpdated){
        /* Mọi người dùng: không màn/toast đã cập nhật. */
        box.classList.remove("on");
        document.body.classList.remove("vt-load-open");
        restoreWork(snap);
        try{
          sessionStorage.removeItem("vt-update-restore");
          sessionStorage.removeItem("vt-update-target");
          localStorage.removeItem("vt-pending-update");
        }catch(e){}
        return;
      }
      statusEl.textContent="Chuẩn bị không gian làm việc…";
      animateTo(99,reduced?80:260);
      later(function(){finish("Đã sẵn sàng");},reduced?100:300);
      return;
    }
    if(Date.now()-startedAt>20000){
      bootDone=true;
      showError("Chưa kết nối được máy chủ. Đang thử kết nối lại…");
      scheduleRetry(3000);
      return;
    }
    later(function(){bootWait(startedAt);},120);
  }
  if(silentBoot){
    box.classList.remove("on");
    document.body.classList.remove("vt-load-open");
  }else{
    bootStartedAt=Date.now();
    show("boot","Kết nối hệ thống…",
      ["Kết nối hệ thống","Tải dữ liệu vận hành","Chuẩn bị không gian làm việc"],"");
    paint(0);
    animateTo(88,reduced?600:9000);
    later(function(){
      if(!bootDone&&mode==="boot")
        statusEl.textContent="Tải dữ liệu vận hành…";
    },reduced?250:1100);
  }
  bootWait(Date.now());

  /* ---------- Kiểm tra bản mới / kết nối lại ---------- */
  function health(){
    var ctl=(typeof AbortController!=="undefined")?new AbortController():null;
    var timer=ctl?setTimeout(function(){try{ctl.abort();}catch(e){}},8000):null;
    return fetch("/api/version",{credentials:"same-origin",cache:"no-store",
      signal:ctl?ctl.signal:undefined})
      .then(function(r){
        if(timer)clearTimeout(timer);
        if(!r.ok)throw new Error("health "+r.status);
        return r.json();
      })
      .catch(function(e){if(timer)clearTimeout(timer);throw e;});
  }

  /* Lưu thao tác đang làm trước khi tải lại bản mới: màn hiện tại
     (URL), vị trí cuộn, ô nhập/lọc/tick chọn. Tuyệt đối không lưu
     mật khẩu/PIN/API Key (ô type=password và ô khóa). */
  function fieldKey(el,i){
    if(el.id)return "#"+el.id;
    var sig=[el.tagName,el.getAttribute("name")||"",
      el.getAttribute("data-act")||"",el.getAttribute("data-arg")||"",
      el.getAttribute("data-draft-scope")?"draft-scope":"",
      el.getAttribute("data-card-scope")||"",el.getAttribute("placeholder")||""].join("|");
    return (el.getAttribute("name")||el.getAttribute("placeholder")
      ||el.getAttribute("data-act"))?sig:(sig+"|"+i);
  }
  function snapshotWork(){
    var fields=[];
    document.querySelectorAll("#content input,#content select,#content textarea,.overlay.on input,.overlay.on select,.overlay.on textarea,.modal.on input,.modal.on select,.modal.on textarea")
      .forEach(function(el,i){
        if(el.type==="password"||el.type==="file"||el.type==="hidden")return;
        if(/pin|secret|password|api[-_ ]?key/i.test(el.id||""))return;
        fields.push({k:fieldKey(el,i),v:el.value,
          c:(el.type==="checkbox"||el.type==="radio")?!!el.checked:null});
      });
    var active=document.activeElement;
    return {from:CURRENT,path:location.pathname+location.search,
      scrollY:window.scrollY||0,fields:fields,
      focusId:active&&active.id?active.id:"",at:Date.now()};
  }
  function restoreWork(snap){
    if(!snap)return;
    updateDiag.restoredFields=(snap.fields||[]).length;
    /* Ở lại đúng màn đang thao tác: nếu route hiện tại lệch màn
       trước cập nhật (auth kéo về trang chủ) thì quay lại đúng
       bộ phận + màn + route đã lưu trước khi điền ô nhập dở. */
    if(snap.path&&location.pathname+location.search!==snap.path){
      var parts=snap.path.split("?")[0].split("/").filter(Boolean);
      try{
        history.replaceState({vt:1,dept:parts[0]||"",screen:parts[1]||""},"",snap.path);
        window.dispatchEvent(new PopStateEvent("popstate",
          {state:{vt:1,dept:parts[0]||"",screen:parts[1]||""}}));
      }catch(e){}
    }
    var pending=(snap.fields||[]).slice();
    function apply(){
      var byKey={};
      document.querySelectorAll("#content input,#content select,#content textarea,.overlay.on input,.overlay.on select,.overlay.on textarea,.modal.on input,.modal.on select,.modal.on textarea")
        .forEach(function(el,i){byKey[fieldKey(el,i)]=el;});
      pending=pending.filter(function(f){
        var el=byKey[f.k]; if(!el)return true;
        if(f.c!==null&&f.c!==undefined)el.checked=!!f.c;
        else if(el.value!==f.v)el.value=f.v;
        el.dispatchEvent(new Event("input",{bubbles:true}));
        el.dispatchEvent(new Event("change",{bubbles:true}));
        return false;
      });
      return pending.length;
    }
    apply();
    /* Render dữ liệu sau reload có thể ghi đè nháp vừa khôi phục:
       áp lại tối đa 10 giây, dừng ngay khi người dùng chạm/gõ. */
    var restoreAt=Date.now(),restoreTries=0;
    var restoreTimer=setInterval(function(){
      restoreTries++;
      if(restoreTries>25||lastInteractionAt>restoreAt+100){
        clearInterval(restoreTimer);return;
      }
      var byKey2={};
      document.querySelectorAll("#content input,#content select,#content textarea,.overlay.on input,.overlay.on select,.overlay.on textarea,.modal.on input,.modal.on select,.modal.on textarea")
        .forEach(function(el,i){byKey2[fieldKey(el,i)]=el;});
      (snap.fields||[]).forEach(function(f){
        var el=byKey2[f.k];if(!el)return;
        if(f.c!==null&&f.c!==undefined){if(el.checked!==!!f.c)el.checked=!!f.c;}
        else if(el.value!==f.v){
          el.value=f.v;
          el.dispatchEvent(new Event("input",{bubbles:true}));
          el.dispatchEvent(new Event("change",{bubbles:true}));
        }
      });
      if(snap.scrollY&&Math.abs(window.scrollY-snap.scrollY)>4)
        window.scrollTo(0,snap.scrollY);
    },400);
    if(snap.scrollY)window.scrollTo(0,snap.scrollY);
    if(snap.focusId){
      var t=document.getElementById(snap.focusId);
      if(t&&t.focus)t.focus({preventScroll:true});
    }
    /* Ô đang nhập dở có thể nằm trong form/modal đóng sau khi tải
       lại: chờ form mở lại rồi điền nốt, tối đa 60 giây. */
    if(pending.length&&window.MutationObserver){
      var content=document.getElementById("content");
      if(!content)return;
      var obs=new MutationObserver(function(){
        if(!apply())obs.disconnect();
      });
      obs.observe(content,{childList:true,subtree:true});
      setTimeout(function(){obs.disconnect();},60000);
    }
  }
  function readRestore(){
    try{
      var raw=sessionStorage.getItem("vt-update-restore");
      return raw?JSON.parse(raw):null;
    }catch(e){return null;}
  }
  var draftSaveTimer=0;
  function saveDraftSnapshot(){
    if(draftSaveTimer)clearTimeout(draftSaveTimer);
    draftSaveTimer=setTimeout(function(){
      try{sessionStorage.setItem("vt-update-draft",
        JSON.stringify(snapshotWork()));}catch(e){}
    },400);
  }
  document.addEventListener("input",saveDraftSnapshot,true);
  document.addEventListener("change",saveDraftSnapshot,true);
  function instantUpdateOff(){
    var pol=window.__vtRuntimePolicy;
    return !!(pol&&pol.instantUpdate===false);
  }
  function cameraBusy(){
    var videos=document.querySelectorAll("video");
    for(var i=0;i<videos.length;i++){
      var st=videos[i].srcObject;
      if(st&&st.getTracks&&st.getTracks().some(function(t){
        return t.readyState==="live";}))return true;
    }
    return !!document.querySelector(
      ".camera-overlay.on,.scanner-overlay.on,[data-camera-open='1']");
  }
  function busyReason(forNavigation){
    if(activating)return "activating";
    if(writeInFlight>0)return "writing";
    if(cameraBusy())return "camera";
    if(forNavigation)return "";
    var a=document.activeElement;
    if(a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)
      ||a.isContentEditable))return "form-focus";
    if(document.querySelector("[data-vt-dirty='1']"))return "form-dirty";
    if(document.querySelector(".overlay.on:not(#vtLoad):not(#loginOverlay),.modal.on"))
      return "modal";
    return "";
  }
  function prefetchAssets(version){
    if(pendingPrefetched||instantUpdateOff())return Promise.resolve(false);
    /* Tải index bản mới nền để lấy URL asset có hash, rồi tải
       JS/CSS vào HTTP cache. Không chạm DOM màn đang dùng. */
    return fetch("/?vt-prefetch="+encodeURIComponent(version),
      {credentials:"same-origin",cache:"no-store"})
      .then(function(r){return r.ok?r.text():"";})
      .then(function(html){
        var urls=[],seen={};
        String(html||"").replace(/(?:src|href)="([^"]+)"/g,function(m,u){
          if(/\/assets\/[^"]+\.(?:js|css)(?:\?|$)/.test(u)&&!seen[u]){
            seen[u]=1;urls.push(u);
          }
          return m;
        });
        return Promise.all(urls.map(function(u){
          return fetch(u,{credentials:"same-origin",cache:"force-cache"})
            .then(function(r){return r.arrayBuffer();}).catch(function(){});
        })).then(function(){return urls.length;});
      })
      .then(function(n){
        if(pendingVersion===version){
          pendingPrefetched=true;updateDiag.prefetched++;
        }
        if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration){
          navigator.serviceWorker.getRegistration().then(function(reg){
            if(reg&&reg.update)reg.update().catch(function(){});
          }).catch(function(){});
        }
        return true;
      }).catch(function(){return false;});
  }
  function queueUpdate(serverVersion){
    if(!serverVersion||serverVersion===CURRENT||activating)return;
    if(pendingVersion!==serverVersion){
      pendingVersion=serverVersion;pendingPrefetched=false;
      updateDiag.queued++;
      try{localStorage.setItem("vt-pending-update",serverVersion);}catch(e){}
    }
    /* Không UI nào ở đây: không overlay/banner/toast/loading. */
    prefetchAssets(serverVersion);
  }
  function activatePending(reason,destinationPath){
    if(!pendingVersion||pendingVersion===CURRENT||activating)return false;
    if(instantUpdateOff())return false;
    var tried="";
    try{tried=sessionStorage.getItem("vt-update-target")||"";}catch(e){}
    if(tried===pendingVersion)return false; /* tránh vòng reload */
    var busy=busyReason(reason==="navigation");
    if(busy){updateDiag.blocked++;updateDiag.lastReason=busy;return false;}
    if(!pendingPrefetched&&reason!=="login"){
      prefetchAssets(pendingVersion);return false;
    }
    activating=true;updating=true;
    updateFrom=CURRENT;updateTo=pendingVersion;
    var snap=snapshotWork();
    try{
      var draft=JSON.parse(sessionStorage.getItem("vt-update-draft")||"null");
      if(draft&&draft.fields){
        var have={};snap.fields.forEach(function(f){have[f.k]=1;});
        draft.fields.forEach(function(f){
          if(!have[f.k]&&f.v)snap.fields.push(f);});
        if(!snap.focusId&&draft.focusId)snap.focusId=draft.focusId;
      }
    }catch(e){}
    snap.to=pendingVersion;snap.silent=true;
    if(destinationPath){
      snap.path=destinationPath;
      if(destinationPath!==location.pathname+location.search)snap.scrollY=0;
    }
    try{
      sessionStorage.setItem("vt-update-target",pendingVersion);
      sessionStorage.setItem("vt-update-restore",JSON.stringify(snap));
      localStorage.removeItem("vt-pending-update");
    }catch(e){activating=false;updating=false;return false;}
    updateDiag.activations++;updateDiag.lastReason=reason;
    /* Điểm chuyển tự nhiên: thay trang tại đúng đích, boot sau
       reload bị ẩn overlay và khôi phục route/cuộn/nháp/focus. */
    if(destinationPath&&destinationPath!==location.pathname+location.search)
      location.replace(destinationPath);
    else location.reload();
    return true;
  }
  function startUpdate(serverVersion){queueUpdate(serverVersion);}
  /* Tự chuyển màn: kích hoạt tại đích người dùng vừa chọn. */
  document.addEventListener("click",function(e){
    if(!pendingVersion||instantUpdateOff())return;
    var btn=e.target&&e.target.closest?e.target.closest("[data-go]"):null;
    if(!btn)return;
    var screen=btn.getAttribute("data-go")||"";
    var parts=location.pathname.split("/").filter(Boolean);
    if(!screen||!parts[0]||parts[1]===screen)return;
    if(busyReason(true)){updateDiag.blocked++;return;}
    if(!pendingPrefetched){prefetchAssets(pendingVersion);return;}
    e.preventDefault();e.stopPropagation();
    activatePending("navigation","/"+parts[0]+"/"+screen);
  },true);
  window.addEventListener("popstate",function(){
    if(!pendingVersion)return;
    later(function(){activatePending("navigation",
      location.pathname+location.search);},350);
  });
  /* Tab ẩn đủ lâu mới kích hoạt; màn đang nhìn không bao giờ
     tự reload. Form/camera/ghi dữ liệu vẫn chặn. */
  setInterval(function(){
    if(!pendingVersion)return;
    if(document.visibilityState==="hidden"){
      if(!hiddenSince)hiddenSince=Date.now();
      if(Date.now()-hiddenSince>=30000)activatePending("hidden");
      return;
    }
    hiddenSince=0;
    var login=document.getElementById("loginOverlay");
    if(login&&login.classList.contains("on")
      &&!document.querySelector("#loginOverlay [data-vt-dirty='1']")
      &&Date.now()-lastInteractionAt>=3000)
      activatePending("login","/");
  },5000);
  function showError(status){
    if(userClosed||updating||mode==="task"||mode==="task-error")return;
    show("error",status||"Mất kết nối. Đang kết nối lại…",
      ["Kết nối hệ thống","Kết nối lại máy chủ","Chuẩn bị không gian làm việc"],
      "Thử kết nối lại");
    paint(Math.max(Math.min(pct,64),24));
    animateTo(64,reduced?300:1400);
  }
  function scheduleRetry(ms){
    if(retryTimer)clearTimeout(retryTimer);
    retryTimer=setTimeout(function(){checkHealth(true);},ms||5000);
  }
  function checkHealth(isRetry){
    if(updating||activating)return;
    if(window.vitotInOperatingWindow&&!window.vitotInOperatingWindow())return;
    var now=Date.now();
    if(!isRetry&&now-lastHealthAt<5*60*1000)return;
    lastHealthAt=now;updateDiag.checks++;
    health().then(function(j){
      failCount=0;
      if(j&&j.version&&CURRENT&&j.version!==CURRENT){
        queueUpdate(j.version); /* im lặng, không UI */
        return;
      }
      try{sessionStorage.removeItem("vt-update-target");}catch(e){}
      if(mode==="task"||mode==="task-error")return;
      if(mode==="error"){
        mode="boot";
        statusEl.textContent="Đã kết nối lại";
        animateTo(100,reduced?150:450);
        later(function(){finish("Đã kết nối lại");},reduced?180:520);
      }
    }).catch(function(){
      /* Kiểm version lỗi/deploy đang restart: im lặng thử lại
         thưa, không overlay/toast trên màn đang dùng. Đang ở màn
         lỗi kết nối thì lúc này mới hiện lại nút Thử kết nối lại. */
      failCount++;
      if(mode==="error")btn.hidden=false;
      scheduleRetry(5*60*1000);
    });
  }
  function armHealthPoll(){
    if(healthTimer)clearInterval(healthTimer);
    healthTimer=setInterval(function(){checkHealth(false);},15*60*1000);
  }
  if(pendingVersion)prefetchAssets(pendingVersion);
  armHealthPoll();
  later(function(){checkHealth(true);},45000);
  document.addEventListener("visibilitychange",function(){
    if(document.visibilityState==="visible")checkHealth(false);
  });
  window.addEventListener("focus",function(){checkHealth(false);});
  window.addEventListener("offline",function(){scheduleRetry(5*60*1000);});
  window.addEventListener("online",function(){checkHealth(false);});

  btn.addEventListener("click",function(){
    if(mode==="task-error"&&taskRetry){
      var retry=taskRetry; taskRetry=null;
      btn.hidden=true;
      retry();
      return;
    }
    if(mode==="error"){
      try{sessionStorage.removeItem("vt-update-target");}catch(e){}
      btn.hidden=true; /* đang thử lại: ẩn nút tới khi lỗi thật */
      statusEl.textContent="Đang kết nối lại…";
      checkHealth(true);
      /* Vẫn lỗi sau khi thử: tải lại trang để lấy bản mới nhất. */
      later(function(){
        if(mode==="error"&&failCount>=3)location.reload();
      },9000);
    }
  });
  if(closeBtn)closeBtn.addEventListener("click",dismissOverlay);
  /* Capture trên window: lớp cũ có handler keydown chặn Esc ở
     document, màn chờ phải luôn thoát được. */
  window.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&box.classList.contains("on")){
      e.preventDefault(); e.stopPropagation(); dismissOverlay();
    }
  },true);

  /* ---------- Loading từng nguồn dữ liệu (v1.191226.10) ----------
     Mọi luồng kết nối/quét/lấy/cập nhật: hiện màn chờ Vitot với
     bước hiện tại từng nguồn, lỗi rõ + nút Thử lại, xong đóng và
     ở lại đúng màn đang thao tác (không tải lại trang). */
  var taskRetry=null, taskSteps=[], taskCurrent=0;
  function paintTask(idx){
    taskCurrent=Math.max(0,Math.min(taskSteps.length-1,idx||0));
    var total=Math.max(1,taskSteps.length);
    statusEl.textContent=taskSteps[taskCurrent]||statusEl.textContent;
    paint(Math.min(99,Math.round(taskCurrent/total*100)));
  }
  function taskShow(title,labels){
    userClosed=false;
    var taskId=++taskSeq;
    activeTaskId=taskId;
    taskSteps=(labels&&labels.length)?labels.slice():[title||"Đang tải dữ liệu…"];
    taskCurrent=0;
    taskRetry=null;
    mode="task";
    box.classList.remove("done","error");
    box.classList.add("on");
    document.body.classList.add("vt-load-open");
    if(titleEl)titleEl.textContent=title||"Đang xử lí";
    btn.hidden=true;
    paint(0);
    paintTask(0);
    return {
      step:function(idx,label){
        if(taskId!==activeTaskId)return;
        if(label)taskSteps[idx]=label;
        paintTask(idx);
      },
      done:function(msg){
        if(taskId!==activeTaskId)return;
        activeTaskId=0;
        taskRetry=null;
        finish(msg||"Đã cập nhật dữ liệu");
      },
      error:function(msg,retryFn){
        if(taskId!==activeTaskId)return;
        mode="task-error";
        taskRetry=typeof retryFn==="function"?retryFn:null;
        box.classList.add("error");
        box.classList.remove("done");
        if(titleEl)titleEl.textContent="Chưa xử lí được";
        statusEl.textContent=msg||"Chưa lấy được dữ liệu.";
        btn.textContent="Thử lại";
        btn.hidden=!taskRetry;
        paint(pct);
      },
      close:function(){
        if(taskId!==activeTaskId)return;
        activeTaskId=0;
        taskRetry=null;
        close();
      }
    };
  }

  /* Cho lớp khác gọi khi cần hiện loading (không đổi logic cũ). */
  window.vitotLoading={
    show:function(status){userClosed=false;show("boot",status||"Đang tải…",null,"");paint(0);},
    error:function(status){userClosed=false;showError(status);scheduleRetry(5000);},
    done:function(status){finish(status);},
    checkUpdate:function(){checkHealth(true);},
    task:taskShow,
    close:dismissOverlay
  };
})();
