"use strict";
/* ============================================================
   ĐĂNG NHẬP THẬT + PHÂN QUYỀN BỘ PHẬN + ROUTE TỪNG MÀN
   Lớp cuối cùng: bỏ thanh demo (chuyển bộ phận / PC–Mobile /
   Đăng nhập / Khóa vị trí). Mở app là màn đăng nhập PIN thật;
   bộ phận lấy từ tài khoản, không chuyển tự do. Giao diện bên
   trong giữ nguyên demo 100%. Số liệu từng màn đang trống
   (chưa kết nối) cho tới khi June chốt điểm kết nối từng màn.
   ============================================================ */
(function(){
  try{APP_VER="App nội bộ "+(window.VITOT_APP_VERSION||"v1.191226.2");}catch(e){}
  var authUser=null, authDept="", authBusy=false, locWatchId=null,
      locOk=false, lastActivityPing=0, routeReady=false,
      forceHomeAfterLogin=false;
  /* Tên/role demo gốc từng bộ phận: đăng xuất khôi phục đúng các
     giá trị trung tính này, không để tên người cũ trong DEPTS. */
  var deptIdentityDefaults={};
  try{Object.keys(DEPTS||{}).forEach(function(k){
    var d=DEPTS[k]||{};
    deptIdentityDefaults[k]={user:d.user||"",role:d.role||"",
      initial:d.initial||"V"};
  });}catch(e){}

  function deviceId(){
    /* Thiết bị chính dựa vào deviceId ổn định. localStorage bị chặn
       (trình duyệt trong app, riêng tư) thì dự phòng bằng cookie,
       tránh mỗi lần mở là một thiết bị lạ bị app cũ từ chối. */
    try{
      var d=localStorage.getItem("vh-device-id");
      if(d)return d;
    }catch(e){}
    try{
      var m=document.cookie.match(/(?:^|;\s*)vh-device-id=([^;]+)/);
      if(m)return decodeURIComponent(m[1]);
    }catch(e){}
    var nid="web-"+Math.random().toString(36).slice(2)+Date.now().toString(36);
    try{localStorage.setItem("vh-device-id",nid);}catch(e){}
    try{document.cookie="vh-device-id="+encodeURIComponent(nid)+"; Path=/; Max-Age=31536000; SameSite=Lax";}catch(e){}
    return nid;
  }

  function api(path,opts){
    opts=opts||{};
    var ctl=(typeof AbortController!=="undefined")?new AbortController():null;
    var timer=ctl?setTimeout(function(){try{ctl.abort();}catch(e){}},opts.timeoutMs||25000):null;
    return fetch(path,{
      method:opts.method||"GET",
      credentials:"same-origin",
      headers:{"Content-Type":"application/json"},
      body:opts.body==null?undefined:JSON.stringify(opts.body),
      signal:ctl?ctl.signal:undefined
    }).then(function(r){
      if(timer)clearTimeout(timer);
      return r.json().catch(function(){return {};}).then(function(j){
        if(!r.ok){
          var e=new Error(j.error||"Chưa thực hiện được, đã báo Admin");
          e.status=r.status; e.code=j.code; e.body=j;
          throw e;
        }
        return j;
      });
    }).catch(function(e){
      if(timer)clearTimeout(timer);
      if(e&&e.status)throw e;
      var err=new Error("Mất kết nối mạng hoặc máy chủ đang chậm. Kiểm tra mạng rồi thử lại.");
      err.code="NETWORK";
      throw err;
    });
  }

  /* ---------- Màn hình được phép của bộ phận đang đăng nhập ---------- */
  function allowedScreens(dept){
    var set={}, d=DEPTS[dept];
    if(!d)return set;
    set[d.home]=1; set["chuc-nang"]=1;
    if(d.bell)set[d.bell]=1;
    if(d.acct)set[d.acct]=1;
    (d.tabs||[]).forEach(function(t){ if(t[0]&&t[0]!=="FAB")set[t[0]]=1; });
    (d.groups||[]).forEach(function(g){
      (g[1]||[]).forEach(function(it){ if(it[0])set[it[0]]=1; });
    });
    var prefix=(dept==="giamdoc"?"admin":dept)+":";
    if(typeof S!=="undefined")Object.keys(S).forEach(function(k){
      if(k.indexOf(prefix)===0)set[k.slice(prefix.length)]=1;
    });
    return set;
  }
  function adminLikeUser(){
    return !!authUser&&(!!authUser.admin||!!authUser.director
      ||authDept==="admin"||authDept==="giamdoc"
      ||(authDept==="quantri"&&/\badmin\b/i.test(String(authUser.role||""))));
  }
  function screenAllowed(screen){
    if(adminLikeUser())return true;
    return !!allowedScreens(authDept)[screen];
  }
  function routePath(){
    return "/"+authDept+"/"+state.screen;
  }
  function parseRoute(){
    var parts=location.pathname.split("/").filter(Boolean);
    if(parts.length>=2)return {dept:parts[0],screen:parts[1]};
    if(parts.length===1)return {dept:parts[0],screen:""};
    return {dept:"",screen:""};
  }

  /* ---------- Overlay đăng nhập / khóa vị trí / đổi PIN bắt buộc ----------
     Dùng đúng class giao diện demo, bỏ chữ demo và PIN mẫu. */
  function ensureAuthOverlays(){
    var old=$("loginOverlay"); if(old)old.remove();
    var oldLoc=$("locOverlay"); if(oldLoc)oldLoc.remove();
    var wrap=document.createElement("div");
    wrap.innerHTML=
    '<div class="overlay login-overlay" id="loginOverlay" role="dialog" aria-modal="true" aria-labelledby="loginTitle">'
    +'<div class="login-shell">'
    +'<svg class="login-leaf login-leaf-1" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15Z"/><path d="M5 19C8 14 12 10 17 7"/></svg><svg class="login-leaf login-leaf-2" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15Z"/><path d="M5 19C8 14 12 10 17 7"/></svg><svg class="login-leaf login-leaf-3" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15Z"/><path d="M5 19C8 14 12 10 17 7"/></svg>'
    +'<section class="login-brand" aria-label="Vitot Food">'
    +'<span class="login-brand-logo-box"><img class="login-brand-logo" src="/assets/brand/logo-vitot.png" alt="Logo Vitot"></span>'
    +'<div class="login-brand-name">VITOT FOOD</div>'
    +'<p class="login-slogan">Cùng nhau kiến tạo giá trị bền vững</p>'
        +'<span class="login-slogan-line" aria-hidden="true"></span>'
    +'<ul class="login-values">'
    +'<li><span class="login-value-ic">'+ic("shield")+'</span><span>An toàn<br>minh bạch</span></li>'
    +'<li><span class="login-value-ic">'+ic("zap")+'</span><span>Hiệu quả<br>vượt trội</span></li>'
    +'<li><span class="login-value-ic">'+ic("handshake")+'</span><span>Phát triển<br>bền vững</span></li>'
    +'</ul><img class="login-seafood login-crab" src="/assets/images/login-cua-ca-mau.webp" alt="" aria-hidden="true"><img class="login-seafood login-lobster" src="/assets/images/login-tom-hum-alaska.webp" alt="" aria-hidden="true"></section>'
    +'<div class="overlay-card login-card">'
    +'<h2 id="loginTitle">Đăng nhập</h2><p class="ov-sub">Nhập PIN để vào app nội bộ.</p>'
    +'<div class="ov-err" id="loginErr" role="alert"></div><div class="ov-ok" id="loginOk"></div>'
    +'<div id="loginMain">'
    +'<div class="field"><div class="login-pin-head"><label for="loginPin">PIN</label>'
    +'<button type="button" class="login-forgot" id="loginForgot">Quên PIN?</button></div>'
    +'<div class="secret-wrap"><input id="loginPin" type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="Nhập PIN 6 số">'
    +'<button type="button" class="eye-btn" id="loginEye" aria-label="Hiện hoặc che PIN" aria-pressed="false">'+ic("eye","sm")+'</button></div></div>'
    +'<p class="login-hint">Nhập đủ 6 số rồi bấm Đăng nhập.</p>'
    +'<div class="login-status" id="loginStatus" role="status" aria-live="polite"></div>'
    +'<button type="button" class="btn primary login-submit" id="loginSubmit" disabled>'+ic("login","sm")+'<span class="btn-label">Đăng nhập</span></button>'
    +'</div>'
    +'<div class="login-forgot-panel" id="loginForgotPanel" hidden>'
    +'<b>Quên PIN</b><p>Nhập họ tên và bộ phận, Admin sẽ cấp PIN tạm dùng một lần, hết hạn 30 phút. Nhận PIN trực tiếp từ Admin — không gửi PIN qua Facebook.</p>'
    +'<div class="field"><label for="loginForgotName">Họ tên</label>'
    +'<input id="loginForgotName" type="text" autocomplete="off" placeholder="Họ tên của bạn"></div>'
    +'<div class="field"><label for="loginForgotDept">Bộ phận</label>'
    +'<select id="loginForgotDept"><option value="">Chọn bộ phận</option></select></div>'
    +'<button type="button" class="btn primary" id="loginForgotSend"><span class="btn-label">Gửi yêu cầu tới Admin</span></button>'
    +'<button type="button" class="btn gray sm" id="loginForgotBack"><span class="btn-label">Quay lại đăng nhập</span></button></div>'
    +'<div class="login-forgot-panel" id="loginChangePanel" hidden>'
    +'<b>Đặt PIN mới</b><p>Tài khoản cần đặt PIN 6 số mới trước khi dùng app.</p>'
    +'<div class="field"><label for="loginCurPin">PIN hiện tại</label>'
    +'<input id="loginCurPin" type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="PIN hiện tại"></div>'
    +'<div class="field"><label for="loginNewPin">PIN mới 6 số</label>'
    +'<input id="loginNewPin" type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="PIN mới 6 số"></div>'
    +'<div class="field"><label for="loginNewPin2">Nhập lại PIN mới</label>'
    +'<input id="loginNewPin2" type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="Nhập lại PIN mới"></div>'
    +'<button type="button" class="btn primary" id="loginChangeSend"><span class="btn-label">Đặt PIN mới</span></button>'
    +'</div>'
    +'</div>'
    +'</div></div>'
    +'<div class="overlay" id="locOverlay" role="dialog" aria-modal="true" aria-labelledby="locTitle">'
    +'<div class="overlay-card"><img class="ov-logo" src="/assets/brand/favicon.png" alt="Logo Vitot">'
    +'<h2 id="locTitle">Cần bật vị trí</h2>'
    +'<p class="ov-sub">App cần vị trí để chấm công và giao hàng. Bật vị trí cho trình duyệt/app rồi bấm Thử lại.</p>'
    +'<div class="ov-err" id="locErr" role="alert"></div>'
    +'<button type="button" class="btn primary" id="locRetry"><span class="btn-label">Thử lại</span></button>'
    +'<div style="margin-top:10px"><button type="button" class="btn gray sm" id="locLogout"><span class="btn-label">Đăng xuất</span></button></div>'
    +'</div></div>';
    document.body.appendChild(wrap);

    $("loginEye").addEventListener("click",function(){
      var i=$("loginPin"); i.type=i.type==="password"?"text":"password";
      this.setAttribute("aria-pressed",i.type==="text"?"true":"false");
      i.focus({preventScroll:true});
    });
    $("loginPin").addEventListener("input",function(){
      var v=this.value.replace(/\D/g,"").slice(0,6);
      if(this.value!==v)this.value=v;
      syncLoginSubmit();
    });
    $("loginPin").addEventListener("keydown",function(e){
      if(e.key==="Enter"){e.preventDefault();submitLogin();}
    });
    $("loginSubmit").addEventListener("click",submitLogin);
    $("loginForgot").addEventListener("click",function(){
      $("loginMain").hidden=true;
      $("loginForgotPanel").hidden=false;
      loginMsg("","");
      api("/api/auth/pin-reset/options").then(function(r){
        var sel=$("loginForgotDept");
        sel.innerHTML='<option value="">Chọn bộ phận</option>'+(r.departments||[]).map(function(x){
          return '<option value="'+esc(x)+'">'+esc(x)+'</option>';
        }).join("");
      }).catch(function(){});
      $("loginForgotName").focus({preventScroll:true});
    });
    $("loginForgotBack").addEventListener("click",function(){
      $("loginForgotPanel").hidden=true;
      $("loginMain").hidden=false;
      loginMsg("","");
      $("loginPin").focus({preventScroll:true});
    });
    $("loginForgotSend").addEventListener("click",function(){
      var name=$("loginForgotName").value.trim(), boPhan=$("loginForgotDept").value;
      if(!name||!boPhan){loginMsg("err","Nhập họ tên và chọn bộ phận.");return;}
      var btn=this; btn.disabled=true;
      api("/api/auth/pin-reset/request",{method:"POST",body:{name:name,boPhan:boPhan}})
        .then(function(r){
          loginMsg("ok",r.message||"Đã gửi yêu cầu tới Admin. Nếu thông tin đúng, Admin sẽ cấp PIN tạm và chuyển cho bạn.");
          btn.querySelector(".btn-label").textContent="Đã gửi yêu cầu tới Admin";
        })
        .catch(function(e){btn.disabled=false;loginMsg("err",e.message);});
    });
    $("loginChangeSend").addEventListener("click",submitChangePin);
    $("locRetry").addEventListener("click",function(){checkLocation(true);});
    $("locLogout").addEventListener("click",function(){doLogout();});
  }

  function loginMsg(kind,msg){
    var err=$("loginErr"),ok=$("loginOk");
    if(!err||!ok)return;
    err.classList.toggle("on",kind==="err"&&!!msg);
    ok.classList.toggle("on",kind==="ok"&&!!msg);
    if(kind==="err")err.textContent=msg;
    if(kind==="ok")ok.textContent=msg;
  }
  function syncLoginSubmit(){
    var btn=$("loginSubmit"); if(!btn)return;
    btn.disabled=authBusy||!/^\d{6}$/.test(($("loginPin").value||"").trim());
  }
  function setLoginBusy(on,msg){
    authBusy=on;
    var pin=$("loginPin"),forgot=$("loginForgot"),st=$("loginStatus");
    if(pin)pin.disabled=on;
    if(forgot)forgot.disabled=on;
    syncLoginSubmit();
    if(st){
      if(on&&msg){
        st.innerHTML='<span class="login-spin" aria-hidden="true"></span><span>'+esc(msg)+'</span>';
        st.classList.add("on");
      }else{st.classList.remove("on");st.innerHTML="";}
    }
  }

  /* Đăng xuất / hết phiên / mở thẳng link cũ khi chưa đăng nhập:
     luôn về trang chủ đăng nhập "/" và xóa route bộ phận cũ.
     Đăng nhập kế tiếp vào đúng trang chủ của bộ phận tài khoản,
     không quay lại màn trước đó (ví dụ /ship/anh-bill). */
  /* June 01/01/2027: đăng xuất/hết phiên là tắt tất cả — giao diện,
     thông báo, loa, modal/drawer của người cũ phải out hết ngay,
     không nằm sau màn đăng nhập và không sống sang người kế tiếp.
     Chỉ gỡ mặt hiển thị + state phiên; cache theo tài khoản (phiếu
     cân/ví/màn giữ) vẫn khóa theo đúng người, người khác không mở
     được. SSE/poll/push tự tắt theo body mất class authed. */
  /* June 01/01/2027 máy dùng chung: đăng xuất/hết phiên xóa dấu
     vết nhận diện người cũ — tiêu đề tab về VITOT FOOD, URL về /,
     tên/bộ phận/avatar trong shell ẩn, cache hiển thị theo tài
     khoản (màn giữ, phiếu cân, hồ/ví Ship, khóa Ship, nháp cập
     nhật, nhắc push) và cookie mã thiết bị cũ. Cookie phiên
     HttpOnly do máy chủ xóa ở /api/auth/logout (kể cả khi phiên
     đã hết hạn). Chỉ giữ hàng chờ nghiệp vụ chưa gửi được (chấm
     công, kết quả Ship đang pending, ảnh bill IndexedDB) để không
     mất bằng chứng; các hàng chờ này không hiện cho tài khoản
     khác và tự gửi/xóa khi đúng người đăng nhập lại. */
  function purgeIdentityTraces(){
    try{document.title="VITOT FOOD";}catch(e){}
    try{
      var shell=document.getElementById("shell");
      if(shell)shell.removeAttribute("data-view-dept");
    }catch(e){}
    [["sideUser","Tài khoản"],["headUser","Tài khoản"],
     ["dsNavUser","Tài khoản"],["sideRole","Bộ phận"],
     ["headRole","Bộ phận"],["tbNote","VITOT FOOD"],
     ["sideAvatar","V"],["headAvatar","V"],["mAvatar","V"]
    ].forEach(function(x){
      var el=document.getElementById(x[0]);
      if(el)el.textContent=x[1];
    });
    try{Object.keys(deptIdentityDefaults).forEach(function(k){
      if(!DEPTS[k])return;
      DEPTS[k].user=deptIdentityDefaults[k].user;
      DEPTS[k].role=deptIdentityDefaults[k].role;
      DEPTS[k].initial=deptIdentityDefaults[k].initial;
    });}catch(e){}
    try{
      if(deptIdentityDefaults.admin)
        MY_ADMIN=deptIdentityDefaults.admin.user;
    }catch(e){}
    var dropPrefixes=[
      "vt-weigh-today-","vt-ship-pool-v53|",
      "vt-ship-received-v100|","vt-ship-pos-wallet-cache-v75|",
      "vt-ship-key-v18|","vtPushLater:"];
    var dropExact={
      "vh-device-id":1,"vtDeviceId":1,
      "vt-keep-screen-v2":1,"vt-keep-screen-v1":1,
      "vt-update-restore":1,"vt-update-target":1,
      "vt-update-draft":1};
    [window.localStorage,window.sessionStorage].forEach(function(store){
      if(!store)return;
      try{
        for(var i=store.length-1;i>=0;i--){
          var k=store.key(i); if(!k)continue;
          if(k.indexOf("vt-ship-outcomes-v101|")===0){
            /* Giữ đúng bản ghi pending chưa ghi POS xong; bản đã
               hoàn tất là cache ví nhận diện khách/Ship, xóa. */
            try{
              var map=JSON.parse(store.getItem(k)||"{}"),keep={};
              Object.keys(map||{}).forEach(function(code){
                if(map[code]&&map[code].pending)keep[code]=map[code];
              });
              if(Object.keys(keep).length)
                store.setItem(k,JSON.stringify(keep));
              else store.removeItem(k);
            }catch(e2){store.removeItem(k);}
            continue;
          }
          if(dropExact[k]||dropPrefixes.some(function(pre){
            return k.indexOf(pre)===0;
          }))store.removeItem(k);
        }
      }catch(e){}
    });
    try{
      document.cookie="vh-device-id=; Path=/; Max-Age=0; SameSite=Lax";
    }catch(e){}
    try{
      if(window.caches&&caches.keys)
        caches.keys().then(function(keys){
          (keys||[]).forEach(function(k){caches.delete(k);});
        }).catch(function(){});
    }catch(e){}
  }
  window.vitotPurgeIdentityTraces=purgeIdentityTraces;
  function clearAppSurface(opts){
    if(!(opts&&opts.keepSessionCookie))purgeIdentityTraces();
    try{document.body.classList.remove("authed");}catch(e){}
    try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){}
    ["vtWeighBanner"].forEach(function(id){
      var el=document.getElementById(id); if(el)el.remove();});
    document.querySelectorAll(
      ".vt-nc-drawer,.acct-menu,.vt-push-prompt,.vt-loading.on")
      .forEach(function(el){el.classList.remove("on");el.remove();});
    var toasts=document.getElementById("toasts");
    if(toasts)toasts.innerHTML="";
    var scrim=document.getElementById("scrim");
    if(scrim){scrim.classList.remove("on","open");
      ["modalTitle","modalSub","modalBody","modalFoot"].forEach(function(id){
        var el=document.getElementById(id); if(el)el.innerHTML="";});}
    var cfg=document.getElementById("cfgBar"); if(cfg)cfg.hidden=true;
    ["content","sideNav","tabbar"].forEach(function(id){
      var el=document.getElementById(id); if(el)el.innerHTML="";});
    var hu=document.getElementById("headUser");
    if(hu)hu.textContent="Tài khoản";
    var hr=document.getElementById("headRole");
    if(hr)hr.textContent="Bộ phận";
    ["headAvatar","mAvatar"].forEach(function(id){
      var el=document.getElementById(id); if(el)el.textContent="V";});
    document.querySelectorAll("[data-bell-bdg]").forEach(function(b){
      b.textContent=""; b.style.display="none";});
    try{
      if(typeof state!=="undefined"){
        state.dept=""; state.screen=""; state.notifUnread=0;
        state.adminNotifs=[]; state.deptNotifs={};
        state.weighTickets=[]; state.saleTickets=[];
        state.orders=[]; state.shipOrders=[];
      }
      window.__vtNotifReadIds={};
    }catch(e){}
  }
  window.vitotClearAppSurface=clearAppSurface;
  function clearAuthForLogin(opts){
    clearAppSurface(opts);
    authUser=null; window.VITOT_AUTH_USER=null; authDept="";
    locOk=false; routeReady=false; forceHomeAfterLogin=true;
    lastHistoryKey=null; historyReady=false;
    if(locWatchId!=null&&navigator.geolocation){
      try{navigator.geolocation.clearWatch(locWatchId);}catch(e){}
      locWatchId=null;
    }
    try{sessionStorage.removeItem("vt-update-restore");}catch(e){}
    try{sessionStorage.removeItem("vt-update-target");}catch(e){}
    try{
      if(typeof clearScreenViewMemory==="function")
        clearScreenViewMemory();
    }catch(e){}
    hideLoc();
    try{history.replaceState({vt:1,dept:"",screen:""},"","/");}catch(e){}
  }
  function openLogin(msg,opts){
    clearAuthForLogin(opts);
    /* Hết phiên/tự đăng xuất không qua nút Đăng xuất vẫn phải xóa
       cookie phiên HttpOnly trên máy: gọi logout một lượt để máy
       chủ trả Set-Cookie hết hạn (phiên đã mất vẫn xóa). Chỉ bỏ
       qua khi lỗi mạng lúc khởi động và phiên có thể còn sống. */
    if(!(opts&&opts.keepSessionCookie)){
      try{api("/api/auth/logout",{method:"POST",body:{},
        timeoutMs:10000}).catch(function(){});}catch(e){}
    }
    ensureAuthOverlays();
    document.body.classList.remove("authed");
    $("loginMain").hidden=false;
    $("loginForgotPanel").hidden=true;
    $("loginChangePanel").hidden=true;
    $("loginPin").value=""; $("loginPin").disabled=false;
    $("loginPin").type="password";
    $("loginEye").setAttribute("aria-pressed","false");
    $("loginForgot").disabled=false;
    setLoginBusy(false);
    loginMsg(msg?"err":"",msg||"");
    $("loginOverlay").classList.add("on");
    setTimeout(function(){var i=$("loginPin");if(i)i.focus({preventScroll:true});},60);
  }
  window.ensureOverlays=ensureAuthOverlays;
  window.openLogin=openLogin;
  window.vitotSessionExpired=function(msg){
    openLogin(msg||"Phiên đã hết hạn, nhập PIN để đăng nhập lại.");
  };
  window.openLocGate=function(){checkLocation(true);};

  function submitLogin(){
    if(authBusy||window.__vitotLoginInFlight)return;
    window.__vitotLoginInFlight=true;
    var pin=($("loginPin").value||"").trim();
    if(!/^\d{6}$/.test(pin))return;
    loginMsg("","");
    setLoginBusy(true,"Đang kiểm tra PIN…");
    api("/api/auth/login",{method:"POST",body:{pin:pin,deviceId:deviceId()},timeoutMs:30000})
      .then(function(r){
        window.__vitotLoginInFlight=false;
        setLoginBusy(true,"Đăng nhập thành công · đang vào app");
        /* Bắt đặt PIN mới (PIN tạm): điền sẵn PIN vừa đăng nhập vào
           ô PIN hiện tại trong bộ nhớ trang, nhân viên chỉ đặt PIN
           mới, không phải gõ lại PIN tạm dễ nhầm. Không lưu trữ. */
        if(r.user&&r.user.mustChangePin){
          var cur=$("loginCurPin"); if(cur)cur.value=pin;
        }
        return enterApp(r.user);
      })
      .catch(function(e){
        window.__vitotLoginInFlight=false;
        setLoginBusy(false);
        var msg=e.message||"Chưa đăng nhập được. Kiểm tra mạng rồi thử lại.";
        if(e.body&&typeof e.body.attemptsLeft==="number"&&e.body.attemptsLeft>0)
          msg+=" Còn "+e.body.attemptsLeft+" lần thử trước khi tạm khóa.";
        if(e.body&&e.body.attemptsLeft===1)
          msg+=" Dừng thử tiếp: bấm mắt kiểm tra đúng từng số, hoặc liên hệ Admin đối chiếu nguồn PIN trước lần cuối.";
        /* v36: lỗi đúng PIN nhưng bị chặn nguyên nhân khác đã có thông
           điệp riêng từ máy chủ; nhắc không thử lại PIN cũ để khỏi khóa. */
        if(e.code==="ACCOUNT_INACTIVE"||e.code==="PIN_DUPLICATE"
          ||e.code==="DEPT_NOT_OPEN"||e.code==="TEMP_PIN_ORPHAN")
          msg+=" Không thử lại PIN này nhiều lần để tránh bị khóa thử sai.";
        $("loginPin").value=""; syncLoginSubmit();
        loginMsg("err",msg);
        $("loginPin").focus({preventScroll:true});
      });
  }

  function submitChangePin(){
    var cur=$("loginCurPin").value.trim(),
        nw=$("loginNewPin").value.trim(),
        nw2=$("loginNewPin2").value.trim();
    if(!/^\d{4,6}$/.test(cur)){loginMsg("err","Nhập PIN hiện tại.");return;}
    if(!/^\d{6}$/.test(nw)){loginMsg("err","PIN mới phải gồm đúng 6 chữ số.");return;}
    if(nw!==nw2){loginMsg("err","PIN mới nhập lại chưa khớp.");return;}
    var btn=$("loginChangeSend"); btn.disabled=true;
    loginMsg("","");
    api("/api/auth/change-pin",{method:"POST",body:{currentPin:cur,newPin:nw}})
      .then(function(){
        if(authUser)authUser.mustChangePin=false;
        $("loginCurPin").value="";$("loginNewPin").value="";
        $("loginNewPin2").value="";
        btn.disabled=false;
        return enterApp(authUser);
      })
      .catch(function(e){btn.disabled=false;loginMsg("err",e.message);});
  }

  /* ---------- Cổng vị trí thật ---------- */
  function locRequired(){
    return !!(authUser&&authUser.locGateEnabled&&!authUser.locExempt);
  }
  function showLoc(msg){
    ensureAuthOverlays();
    var err=$("locErr");
    if(msg){err.textContent=msg;err.classList.add("on");}
    else err.classList.remove("on");
    $("locOverlay").classList.add("on");
  }
  function hideLoc(){
    var o=$("locOverlay"); if(o)o.classList.remove("on");
  }
  function geoFix(){
    return new Promise(function(resolve){
      if(!navigator.geolocation)return resolve({status:"unsupported"});
      var done=false,finish=function(v){if(!done){done=true;resolve(v);}};
      var attempt=function(high,timeoutMs,isFallback){
        try{
          navigator.geolocation.getCurrentPosition(function(pos){
            var c=pos&&pos.coords,acc=c?Number(c.accuracy):NaN;
            var fresh=pos&&pos.timestamp&&Math.abs(Date.now()-pos.timestamp)<60000;
            var valid=c&&isFinite(c.latitude)&&isFinite(c.longitude)
              &&!(c.latitude===0&&c.longitude===0);
            if(fresh&&valid&&isFinite(acc)&&acc>0&&acc<=500)
              finish({status:"ok",lat:c.latitude,lng:c.longitude,acc:Math.round(acc),ts:pos.timestamp});
            else if(!isFallback)attempt(false,5000,true);
            else finish({status:"inaccurate"});
          },function(err){
            if(err&&err.code===1){finish({status:"denied"});return;}
            if(!isFallback){attempt(false,5000,true);return;}
            finish({status:err&&err.code===3?"timeout":"unavailable"});
          },{enableHighAccuracy:high,timeout:timeoutMs,maximumAge:0});
        }catch(e){finish({status:"unsupported"});}
      };
      setTimeout(function(){finish({status:"timeout"});},12000);
      attempt(true,6000,false);
    });
  }
  function checkLocation(manual){
    if(!locRequired()){locOk=true;hideLoc();return Promise.resolve(true);}
    showLoc(manual?"":"Đang kiểm tra vị trí…");
    return geoFix().then(function(geo){
      if(geo.status!=="ok"){
        locOk=false;
        api("/api/auth/loc-verify",{method:"POST",
          body:{status:geo.status==="denied"?"denied":"unavailable"}}).catch(function(){});
        showLoc(geo.status==="denied"
          ?"Chưa có vị trí · bật vị trí cho trình duyệt/app rồi bấm Thử lại"
          :"Chưa lấy được vị trí đủ tươi và chính xác. Bật định vị rồi thử lại.");
        return false;
      }
      return api("/api/auth/loc-verify",{method:"POST",body:geo})
        .then(function(){locOk=true;hideLoc();return true;})
        .catch(function(e){
          locOk=false;
          showLoc(e.message||"Bật vị trí để vào app.");
          return false;
        });
    });
  }
  function watchLocation(){
    if(!locRequired()||locWatchId!=null||!navigator.geolocation)return;
    try{
      locWatchId=navigator.geolocation.watchPosition(function(){},
        function(err){
          if(err&&err.code===1&&locOk){
            locOk=false;
            api("/api/auth/loc-verify",{method:"POST",body:{status:"denied"}}).catch(function(){});
            showLoc("Chưa có vị trí · bật vị trí cho trình duyệt/app rồi bấm Thử lại");
          }
        },{enableHighAccuracy:false,maximumAge:60000,timeout:20000});
    }catch(e){}
  }

  /* ---------- Vào app đúng bộ phận tài khoản ---------- */
  function applyIdentity(){
    var d=DEPTS[authDept]; if(!d||!authUser)return;
    d.user=authUser.name||d.user;
    d.role=authUser.role||authUser.deptLabel||d.role;
    var parts=String(d.user).trim().split(/\s+/);
    d.initial=(parts[parts.length-1]||"V").charAt(0).toUpperCase();
    if(authDept==="admin"||authDept==="giamdoc"){
      /* Tên dùng trong nội dung Admin theo đúng tài khoản. */
      try{MY_ADMIN=d.user;}catch(e){}
    }
  }
  function enterApp(user){
    authUser=user;
    window.VITOT_AUTH_USER=user;
    authDept=user.dept;
    if(!DEPTS[authDept]){
      openLogin("Bộ phận của tài khoản này chưa được mở trên giao diện mới. Liên hệ Admin.");
      return Promise.resolve(false);
    }
    if(user.mustChangePin){
      ensureAuthOverlays();
      document.body.classList.remove("authed");
      $("loginMain").hidden=true;
      $("loginForgotPanel").hidden=true;
      $("loginChangePanel").hidden=false;
      loginMsg("","");
      $("loginOverlay").classList.add("on");
      setTimeout(function(){
        var cur=$("loginCurPin"),nw=$("loginNewPin");
        var target=(cur&&cur.value&&nw)?nw:cur;
        if(target)target.focus({preventScroll:true});
      },60);
      return Promise.resolve(false);
    }
    applyIdentity();
    var route=parseRoute();
    var home=DEPTS[authDept].home;
    var freshLogin=forceHomeAfterLogin;
    var target=(!freshLogin&&route.screen
      &&(route.dept===authDept||adminLikeUser())
      &&screenAllowed(route.screen))?route.screen:home;
    if(target!==home&&route.dept&&DEPTS[route.dept]
       &&adminLikeUser())authDept=route.dept;
    forceHomeAfterLogin=false;
    state.dept=authDept;
    state.screen=target;
    document.body.classList.add("authed");
    var lo=$("loginOverlay"); if(lo)lo.classList.remove("on");
    setLoginBusy(false);
    applyResponsive(true);
    try{window.scrollTo(0,0);}catch(e){}
    renderNav();
    renderScreen();
    routeReady=true;
    try{history.replaceState({vt:1,dept:authDept,screen:state.screen},"",routePath());}catch(e){}
    lastHistoryKey=authDept+":"+state.screen;
    /* Không toast "đã đăng nhập": vào đúng màn bộ phận là bằng
       chứng đủ; khôi phục phiên/mở lại app không phải lần đăng
       nhập mới, tránh báo sai trạng thái. */
    /* v2.201226.43: đăng nhập hiện dữ liệu đệm/màn cũ ngay,
       nạp nền không cưỡng bức. Trước đây vitotReloadData() xếp
       thêm một lượt force toàn bộ sau lượt đầu, tự gây nghẽn. */
    if(freshLogin&&typeof window.vitotFillScreenData==="function")
      setTimeout(function(){window.vitotFillScreenData();},0);
    return checkLocation(false).then(function(){watchLocation();return true;});
  }

  function doLogout(){
    /* June 27/12/2026: đăng xuất là máy này không nhận thêm thông
       báo. Hủy đăng ký push ở máy chủ + trình duyệt TRƯỚC khi xóa
       phiên (tối đa 5 giây để không kẹt màn hình), xóa toast đang
       hiện, rồi mới đăng xuất và về trang chủ đăng nhập. Đăng nhập
       lại sẽ tự đăng ký thông báo lại theo quyền đã cấp. */
    /* Tắt giao diện/loa/SSE/poll NGAY khi bấm đăng xuất, không chờ
       hủy push/mạng xong mới out (trước đây chờ tối đa 5 giây màn
       cũ vẫn sống). Cookie phiên HttpOnly còn nguyên tới lượt
       logout dưới đây nên hủy push phía máy chủ vẫn chạy đúng
       phiên, rồi máy chủ xóa cookie phiên; cookie mã thiết bị cũ
       đã bị xóa ngay ở clearAuthForLogin. */
    try{
      if(window.__vitotAuthChannel)
        window.__vitotAuthChannel.postMessage("logout");
    }catch(e){}
    clearAuthForLogin();
    ensureAuthOverlays();
    $("loginOverlay").classList.add("on");
    var disable=window.vitotDisablePushOnLogout
      ?window.vitotDisablePushOnLogout():Promise.resolve(true);
    var capped=Promise.race([
      Promise.resolve(disable).catch(function(){}),
      new Promise(function(resolve){setTimeout(resolve,5000);})
    ]);
    return capped.then(function(){
      return api("/api/auth/logout",{method:"POST",body:{}})
        .catch(function(){});
    }).then(function(){
      openLogin("");
      return true;
    });
  }
  window.vitotLogout=doLogout;
  /* Máy dùng chung mở nhiều tab: đăng xuất một tab thì các tab
     còn lại cũng out + xóa tiêu đề/tên người cũ ngay. */
  try{
    if(typeof BroadcastChannel!=="undefined"){
      var authChannel=new BroadcastChannel("vitot-auth");
      authChannel.onmessage=function(ev){
        if(ev&&ev.data==="logout"&&authUser)
          openLogin("Đã đăng xuất trên máy này.");
      };
      window.__vitotAuthChannel=authChannel;
    }
  }catch(e){}

  /* ---------- Chặn chuyển bộ phận tự do ở mọi đường vào ---------- */
  var origSetDept=setDept;
  setDept=function(dept){
    if(!authDept)return;
    if(dept!==authDept&&adminLikeUser()&&DEPTS[dept]){
      authDept=dept; origSetDept(dept); return;
    }
    if(dept!==authDept){
      if(typeof toast==="function")
        toast("err","Tài khoản thuộc bộ phận "+DEPTS[authDept].name+", không chuyển bộ phận được.");
      state.dept=authDept;
      if(!screenAllowed(state.screen))state.screen=DEPTS[authDept].home;
      renderNav(); renderScreen();
      return;
    }
    origSetDept(dept);
  };
  window.setDept=setDept;

  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(kind==="go"&&arg&&arg.indexOf(":")>0){
      var p=arg.split(":");
      var cross=!adminLikeUser()
        &&!(p[0]===authDept||(authDept==="giamdoc"&&p[0]==="admin"));
      if(adminLikeUser()&&DEPTS[p[0]]&&p[0]!==authDept){
        authDept=p[0]; state.dept=p[0];
      }
      if(cross){
        if(typeof toast==="function")
          toast("err","Tài khoản thuộc bộ phận "+DEPTS[authDept].name+", không mở màn bộ phận khác được.");
        return;
      }
      arg=(adminLikeUser()?p[0]:authDept)+":"+p[1];
    }
    if(kind==="confirm"&&/đã đăng xuất/.test(String(arg||""))){
      openModal("Đăng xuất","Đăng xuất khỏi app trên máy này?","","Đăng xuất",function(){
        closeModal(); doLogout();
      });
      return;
    }
    if(kind==="form:pin"){
      openChangePin();
      return;
    }
    return origHandleAct(kind,arg,label,el);
  };
  window.handleAct=handleAct;

  function openChangePin(){
    openModal("Đổi PIN","PIN mới gồm đúng 6 chữ số.",
      '<div class="field"><label for="cpCur">PIN hiện tại</label>'
      +'<input id="cpCur" type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="PIN hiện tại"></div>'
      +'<div class="field"><label for="cpNew">PIN mới 6 số</label>'
      +'<input id="cpNew" type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="PIN mới 6 số"></div>'
      +'<div class="field"><label for="cpNew2">Nhập lại PIN mới</label>'
      +'<input id="cpNew2" type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="Nhập lại PIN mới"></div>'
      +'<div class="ov-err" id="cpErr" role="alert"></div>',
      "Đổi PIN",function(){
        var cur=$("cpCur").value.trim(),nw=$("cpNew").value.trim(),nw2=$("cpNew2").value.trim();
        var err=$("cpErr");
        function fail(m){err.textContent=m;err.classList.add("on");}
        if(!/^\d{4,6}$/.test(cur))return fail("Nhập PIN hiện tại.");
        if(!/^\d{6}$/.test(nw))return fail("PIN mới phải gồm đúng 6 chữ số.");
        if(nw!==nw2)return fail("PIN mới nhập lại chưa khớp.");
        api("/api/auth/change-pin",{method:"POST",body:{currentPin:cur,newPin:nw}})
          .then(function(){closeModal();toast("ok","Đã đổi PIN đăng nhập.");})
          .catch(function(e){fail(e.message);});
      });
  }

  if(typeof acctMenuAction==="function"){
    var origAcctAction=acctMenuAction;
    acctMenuAction=function(act){
      if(act==="logout"){
        if(typeof closeAcctMenu==="function")closeAcctMenu(false);
        openModal("Đăng xuất","Đăng xuất khỏi app trên máy này?","","Đăng xuất",function(){
          closeModal(); doLogout();
        });
        return;
      }
      if(act==="pin"){
        if(typeof closeAcctMenu==="function")closeAcctMenu(false);
        openChangePin();
        return;
      }
      return origAcctAction(act);
    };
    window.acctMenuAction=acctMenuAction;
  }

  /* Quét mã trong demo từng tự nhảy Kho/Ship: render lại luôn
     kéo về đúng bộ phận tài khoản. */
  var origRenderScreen=renderScreen;
  renderScreen=function(opts){
    if(authDept&&state.dept!==authDept&&adminLikeUser()&&DEPTS[state.dept]){
      authDept=state.dept;
    }else if(authDept&&state.dept!==authDept){
      state.dept=authDept;
      if(!screenAllowed(state.screen))state.screen=DEPTS[authDept].home;
    }
    return origRenderScreen(opts);
  };
  window.renderScreen=renderScreen;

  /* ---------- Route /<bộ-phận>/<màn> ---------- */
  syncHistory=function(key){
    try{history.scrollRestoration="manual";}catch(e){}
    if(!authDept||!routeReady)return;
    if(lastHistoryKey===key&&location.pathname===routePath())return;
    var st={vt:1,dept:authDept,screen:state.screen};
    try{
      if(suppressHistoryPush||!historyReady)
        history.replaceState(st,"",routePath());
      else
        history.pushState(st,"",routePath());
      historyReady=true;
    }catch(e){historyReady=false;}
    lastHistoryKey=key;
  };
  window.syncHistory=syncHistory;
  /* Nút Back sau đăng xuất/hết phiên không được mở lại route
     bộ phận cũ phía sau màn đăng nhập. */
  window.addEventListener("popstate",function(){
    if(authUser)return;
    try{history.replaceState({vt:1,dept:"",screen:""},"","/");}catch(e){}
    var login=$("loginOverlay");
    if(!login||!login.classList.contains("on"))openLogin("");
  });

  /* ---------- PC/Mobile theo bề rộng thật ---------- */
  var lastMobile=null;
  function applyResponsive(force){
    var m=window.innerWidth<=767;
    /* Đang bật tùy chỉnh trên PC thì giữ xem trước Mobile theo June. */
    if(!force&&typeof cfgOn!=="undefined"&&cfgOn&&window.innerWidth>767)return;
    if(force||m!==lastMobile){
      lastMobile=m;
      if(state.mobile!==m)setMode(m);
    }
  }
  window.addEventListener("resize",function(){applyResponsive(false);});

  /* Phiên không dùng 30 phút tự đăng xuất như app cũ: chỉ báo
     hoạt động khi có thao tác thật, tối đa 1 lần/phút. */
  function pingActivity(){
    if(!authUser)return;
    var now=Date.now();
    if(now-lastActivityPing<60000)return;
    lastActivityPing=now;
    api("/api/auth/activity",{method:"POST",body:{}})
      .catch(function(e){
        if(e.status===401)
          openLogin(e.message||"Đã tự đăng xuất do không sử dụng — vui lòng đăng nhập lại.");
      });
  }
  ["pointerdown","keydown","touchstart"].forEach(function(ev){
    document.addEventListener(ev,pingActivity,{passive:true});
  });

  /* ---------- Khởi động: kiểm tra phiên, chưa có thì đăng nhập ---------- */
  document.documentElement.setAttribute("data-theme","light");
  applyResponsive(true);
  ensureAuthOverlays();
  /* Hâm nóng máy chủ đăng nhập (app cũ) ngay khi mở màn, trong lúc
     user nhập PIN — tránh lần đăng nhập đầu chờ máy chủ thức dậy
     quá lâu rồi báo chậm. Chỉ đọc danh sách bộ phận, không gửi PIN. */
  try{api("/api/auth/pin-reset/options",{timeoutMs:30000}).catch(function(){});}catch(e){}
  api("/api/auth/me",{timeoutMs:30000})
    .then(function(r){return enterApp(r.user);})
    .catch(function(e){
      if(e.status===401||e.status===403){
        openLogin(e.status===403?e.message:"");
      }else{
        openLogin("",{keepSessionCookie:true});
        loginMsg("err","Chưa kết nối được máy chủ. Phiên vẫn được giữ — kiểm tra mạng rồi đăng nhập lại.");
      }
    });
})();
