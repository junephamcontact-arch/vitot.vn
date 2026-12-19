"use strict";
function ensureOverlays(){
  if($("loginOverlay")) return;
  var wrap=document.createElement("div");
  wrap.innerHTML=
  '<div class="overlay login-overlay" id="loginOverlay" role="dialog" aria-modal="true" aria-labelledby="loginTitle">'
  +'<div class="login-shell">'
  +'<svg class="login-leaf login-leaf-1" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15Z"/><path d="M5 19C8 14 12 10 17 7"/></svg><svg class="login-leaf login-leaf-2" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15Z"/><path d="M5 19C8 14 12 10 17 7"/></svg><svg class="login-leaf login-leaf-3" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15Z"/><path d="M5 19C8 14 12 10 17 7"/></svg>'
  +'<section class="login-brand" aria-label="Vitot Food">'
  +'<img class="login-brand-logo" src="assets/brand/logo-vitot.png" alt="Logo Vitot">'
  +'<div class="login-brand-name">VITOT FOOD</div>'
  +'<p class="login-slogan">Cùng nhau kiến tạo giá trị bền vững</p>'
  +'<span class="login-slogan-line" aria-hidden="true"></span>'
  +'<ul class="login-values">'
  +'<li><span class="login-value-ic">'+ic("shield")+'</span><span>An toàn<br>minh bạch</span></li>'
  +'<li><span class="login-value-ic">'+ic("zap")+'</span><span>Hiệu quả<br>vượt trội</span></li>'
  +'<li><span class="login-value-ic">'+ic("handshake")+'</span><span>Phát triển<br>bền vững</span></li>'
  +'</ul></section>'
  +'<div class="overlay-card login-card"><img class="ov-logo" src="assets/brand/logo-vitot.png" alt="Logo Vitot">'
  +'<h2 id="loginTitle">VITOT FOOD</h2><p class="ov-sub">Món ngon nổi tiếng</p>'
  +'<div class="ov-err" id="loginErr" role="alert"></div><div class="ov-ok" id="loginOk"></div>'
  +'<div class="field"><div class="login-pin-head"><label for="loginPin">PIN</label>'
  +'<button type="button" class="login-forgot" id="loginForgot">Quên PIN?</button></div>'
  +'<div class="secret-wrap"><input id="loginPin" type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="Nhập PIN 6 số">'
  +'<button type="button" class="eye-btn" id="loginEye" aria-label="Hiện hoặc che PIN" aria-pressed="false">'+ic("eye","sm")+'</button></div></div>'
  +'<p class="login-hint">Nhập đủ 6 số rồi bấm Đăng nhập.</p>'
  +'<div class="login-status" id="loginStatus" role="status" aria-live="polite"></div>'
  +'<button type="button" class="btn primary login-submit" id="loginSubmit" disabled>'+ic("login","sm")+'<span class="btn-label">Đăng nhập</span></button>'
  +'<div class="login-forgot-panel" id="loginForgotPanel" hidden>'
  +'<b>Quên PIN</b><p>Báo Admin cấp PIN tạm dùng một lần, hết hạn 30 phút. Đăng nhập bằng PIN tạm xong cần đổi PIN mới ngay. Nhận PIN trực tiếp từ Admin — không gửi PIN qua Facebook.</p>'
  +'<button type="button" class="btn primary" id="loginForgotSend"><span class="btn-label">Gửi yêu cầu tới Admin</span></button>'
  +'<button type="button" class="btn gray sm" id="loginForgotBack"><span class="btn-label">Quay lại đăng nhập</span></button></div>'
  +'<div class="ov-demo">Demo để bấm thử: PIN đúng <b>123456</b> — nhập đủ 6 số rồi bấm Đăng nhập. Nhập sai để xem báo số lần thử còn lại.'
  +'</div>'
  +'</div>'
  +'<img class="login-seafood" src="assets/images/hero-hai-san.webp" alt="" aria-hidden="true">'
  +'</div></div>'
  +'<div class="overlay" id="locOverlay" role="dialog" aria-modal="true" aria-labelledby="locTitle">'
  +'<div class="overlay-card"><img class="ov-logo" src="assets/brand/favicon.png" alt="Logo Vitot">'
  +'<h2 id="locTitle">Cần bật vị trí</h2>'
  +'<p class="ov-sub">App cần vị trí để chấm công và giao hàng. Bật vị trí cho trình duyệt/app rồi bấm Thử lại.</p>'
  +'<div class="ov-err" id="locErr" role="alert"></div>'
  +'<button type="button" class="btn primary" id="locRetry"><span class="btn-label">Thử lại</span></button>'
  +'<div class="ov-demo"><label><input type="checkbox" id="locSim"> Mô phỏng: đã bật vị trí trên máy này</label>'
  +'<div style="margin-top:10px"><button type="button" class="btn gray sm" id="locClose"><span class="btn-label">Đóng màn khóa demo</span></button></div></div>'
  +'</div></div>';
  document.body.appendChild(wrap);
  $("loginEye").addEventListener("click",function(){
    var i=$("loginPin"); i.type=i.type==="password"?"text":"password";
    this.setAttribute("aria-pressed",i.type==="text"?"true":"false");
    i.focus({preventScroll:true});
  });
  $("locClose").addEventListener("click",function(){ $("locOverlay").classList.remove("on"); });
  /* Nhập đủ 6 số chỉ kích hoạt nút Đăng nhập, người dùng bấm nút
     (hoặc Enter) mới xác thực; sai PIN xóa ô PIN và báo số lần
     thử còn lại */
  var loginBusy=false;
  function syncLoginSubmit(){
    var btn=$("loginSubmit"); if(!btn) return;
    btn.disabled=loginBusy
      ||($("loginPin").value||"").replace(/\D/g,"").length!==6;
  }
  function setLoginBusy(on,msg){
    loginBusy=on;
    $("loginPin").disabled=on;
    $("loginForgot").disabled=on;
    syncLoginSubmit();
    var st=$("loginStatus");
    if(on){
      st.innerHTML='<span class="login-spin" aria-hidden="true"></span><span>'+esc(msg||"Đang đăng nhập…")+'</span>';
      st.classList.add("on");
    }else{ st.classList.remove("on"); st.innerHTML=""; }
  }
  function submitLogin(){
    if(loginBusy) return;
    var pin=($("loginPin").value||"").replace(/\D/g,"");
    if(pin.length!==6) return;
    var err=$("loginErr"),ok=$("loginOk");
    err.classList.remove("on"); ok.classList.remove("on");
    setLoginBusy(true,"Đang đăng nhập…");
    setTimeout(function(){ if(loginBusy) setLoginBusy(true,"Đang kiểm tra PIN…"); },450);
    setTimeout(function(){
      if(pin==="123456"){
        loginTries=5;
        setLoginBusy(true,"Đăng nhập thành công · đang vào app");
        var dept=state.dept;
        pushActivity(DEPTS[dept].user,"Đăng nhập app",DEPTS[dept].name+" · đăng nhập bằng PIN");
        setTimeout(function(){
          setLoginBusy(false);
          $("loginOverlay").classList.remove("on");
          $("loginPin").value=""; syncLoginSubmit();
          setDept(dept);
          toast("ok",DEPTS[dept].user+" đã đăng nhập · "+DEPTS[dept].name);
        },500);
        return;
      }
      loginTries=Math.max(0,loginTries-1);
      setLoginBusy(false);
      $("loginPin").value=""; syncLoginSubmit();
      err.textContent=loginTries>0
        ?"PIN chưa đúng · còn "+loginTries+" lần thử · nhập lại PIN"
        :"PIN chưa đúng · đã hết lần thử, bấm Quên PIN để báo Admin cấp PIN tạm";
      err.classList.add("on");
      if(loginTries===0) loginTries=5;
      $("loginPin").focus({preventScroll:true});
    },950);
  }
  $("loginPin").addEventListener("input",function(){
    var v=this.value.replace(/\D/g,"").slice(0,6);
    if(this.value!==v) this.value=v;
    syncLoginSubmit();
  });
  $("loginSubmit").addEventListener("click",submitLogin);
  $("loginPin").addEventListener("keydown",function(e){
    if(e.key==="Enter"){ e.preventDefault(); submitLogin(); }
  });
  /* Quên PIN: gửi yêu cầu tới Admin, Admin cấp PIN tạm dùng một
     lần hết hạn 30 phút, không gửi PIN qua Facebook */
  $("loginForgot").addEventListener("click",function(){
    var panel=$("loginForgotPanel");
    panel.hidden=!panel.hidden;
    if(!panel.hidden) $("loginForgotSend").focus({preventScroll:true});
  });
  $("loginForgotBack").addEventListener("click",function(){
    $("loginForgotPanel").hidden=true;
    $("loginPin").focus({preventScroll:true});
  });
  $("loginForgotSend").addEventListener("click",function(){
    var dept=state.dept,name=DEPTS[dept].user;
    var ok=$("loginOk"),err=$("loginErr");
    err.classList.remove("on");
    var existed=state.pinRequests.some(function(r){return r.name===name;});
    if(!existed){
      state.pinRequests.push({name:name,dept:DEPTS[dept].name,time:"vừa xong",status:"Chờ duyệt"});
      pushActivity(name,"Gửi yêu cầu quên PIN",
        DEPTS[dept].name+" · chờ Admin cấp PIN tạm dùng một lần, hết hạn 30 phút");
      pushNotif("admin","he-thong",name+" gửi yêu cầu quên PIN",
        DEPTS[dept].name+" · chờ June (Admin) cấp PIN tạm dùng một lần, hết hạn 30 phút · không gửi PIN qua Facebook");
    }
    ok.textContent=(existed?"Đã có yêu cầu quên PIN của ":"Đã gửi yêu cầu quên PIN cho ")+name
      +" · Admin cấp PIN tạm dùng một lần, hết hạn 30 phút · nhận PIN trực tiếp từ Admin, không qua Facebook · đăng nhập xong đổi PIN mới ngay";
    ok.classList.add("on");
    this.disabled=true;
    this.querySelector(".btn-label").textContent="Đã gửi yêu cầu tới Admin";
  });
  $("locRetry").addEventListener("click",function(){
    var btn=this,label=btn.querySelector(".btn-label"),err=$("locErr");
    if(btn.disabled) return;
    btn.disabled=true; label.textContent="Đang kiểm tra vị trí…";
    err.classList.remove("on");
    setTimeout(function(){
      btn.disabled=false; label.textContent="Thử lại";
      if($("locSim").checked){
        $("locOverlay").classList.remove("on");
        toast("ok","Đã có vị trí · vào app bình thường");
      }else{
        err.textContent="Chưa có vị trí · bật vị trí cho trình duyệt/app rồi bấm Thử lại";
        err.classList.add("on");
      }
    },650);
  });
}
