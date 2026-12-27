"use strict";
/* v2.201226.10 + v2.201226.14 (P0): Cài đặt cá nhân và Nhân sự
   dùng chung dòng staff Neon. Sửa 3 lỗi: (1) vitotApiFetch nhận
   body trực tiếp — bản cũ gửi {method,body} thành body nên máy
   chủ không thấy name/phone…; (2) cache hồ sơ phải theo đúng
   tài khoản, xóa khi đăng xuất/đổi user, đáp về muộn của user
   cũ không áp lên user mới; (3) chỉ áp hồ sơ khớp id (hoặc
   tên+bộ phận) của tài khoản đang đăng nhập. */
(function(){
  var cache={at:0,loading:false,profile:null,userKey:""};
  var seenKey=null;
  function auth(){return window.VITOT_AUTH_USER||null;}
  function userKey(u){
    if(!u)return "";
    return u.id?("id:"+u.id):("nd:"+(u.name||"")+"|"+(u.dept||""));
  }
  function normDept(d){return d==="ketoan-th"?"ketoanth":String(d||"");}
  function clearCache(){
    cache={at:0,loading:false,profile:null,userKey:""};
    /* Xóa hồ sơ đang hiện của user cũ khỏi mọi bộ phận: user
       mới đăng nhập cùng máy không thấy tên/SĐT người trước
       trong lúc chờ nạp hồ sơ của mình. */
    try{
      Object.keys(state.profiles||{}).forEach(function(dk){
        state.profiles[dk]={name:"",phone:"",dob:"",
          address:"",gmail:"",joined:""};
      });
    }catch(e){}
  }
  function watchUser(){
    var key=document.body.classList.contains("authed")
      ?userKey(auth()):"";
    if(seenKey===null){seenKey=key;return key;}
    if(key!==seenKey){seenKey=key;clearCache();}
    return key;
  }
  function isMine(p){
    var u=auth(); if(!u||!p)return false;
    if(p.id&&u.id)return String(p.id)===String(u.id);
    return !!p.name&&p.name===u.name
      &&normDept(p.dept||u.dept)===normDept(u.dept);
  }
  function rosterProfile(){
    var u=auth(); if(!u)return null;
    var rows=state.ktRoster||[];
    return rows.filter(function(p){
        return u.id&&String(p.sourceId||p.legacyId||p.id||"")
          ===String(u.id);})[0]
      ||rows.filter(function(p){
        return p.name===u.name
          &&normDept(p.dept)===normDept(u.dept);})[0]
      ||null;
  }
  function apply(p){
    if(!p||!isMine(p))return false;
    var key=watchUser();
    if(!key)return false;
    cache.profile=p; cache.userKey=key;
    state.profiles=state.profiles||{};
    var dept=state.dept||auth().dept;
    var oldProfile=state.profiles[dept]||{};
    state.profiles[dept]=Object.assign({},oldProfile,{
      name:p.name||auth().name||oldProfile.name||"",
      phone:p.phone!==undefined?p.phone:(oldProfile.phone||""),
      dob:p.dob!==undefined?String(p.dob||"").slice(0,10):(oldProfile.dob||""),
      address:p.address!==undefined?p.address:(oldProfile.address||""),
      gmail:p.gmail!==undefined?p.gmail:(oldProfile.gmail||""),
      joined:(p.joined||p.startDate)!==undefined
        ?String(p.joined||p.startDate||"").slice(0,10)
        :(oldProfile.joined||"")});
    (state.ktRoster||[]).forEach(function(x){
      var same=(p.id&&String(x.sourceId||x.legacyId||x.id||"")
          ===String(p.id))
        ||(x.name===auth().name
          &&normDept(x.dept)===normDept(auth().dept));
      if(same){
        x.name=p.name||x.name;
        if(p.phone!==undefined)x.phone=p.phone;
        if(p.dob!==undefined)x.dob=String(p.dob||"").slice(0,10);
        if(p.address!==undefined)x.address=p.address;
        if(p.gmail!==undefined)x.gmail=p.gmail;
        if(p.joined)x.joined=String(p.joined).slice(0,10);
      }});
    if(p.name&&window.VITOT_AUTH_USER)window.VITOT_AUTH_USER.name=p.name;
    if(p.name&&typeof DEPTS!=="undefined"&&DEPTS[dept])
      DEPTS[dept].user=p.name;
    return true;
  }
  function load(force){
    var key=watchUser();
    if(!key||!window.vitotApiFetch)return;
    if(cache.loading||(!force&&cache.userKey===key
        &&Date.now()-cache.at<60000 /* v39 */))return;
    cache.loading=true;
    var reqKey=key;
    window.vitotApiFetch("/api/legacy/staff/profile")
      .then(function(j){
        if(watchUser()!==reqKey)return; /* đã đổi user: bỏ đáp cũ */
        cache.at=Date.now();cache.loading=false;
        if(j&&j.profile&&apply(j.profile)
            &&document.getElementById("profileName")
            &&typeof renderPreservingScroll==="function")
          renderPreservingScroll();
      }).catch(function(){
        if(watchUser()===reqKey){
          cache.at=Date.now();cache.loading=false;
        }
      });
  }
  var origAccount=CUSTOM.account;
  CUSTOM.account=function(){
    var key=watchUser();
    if(key&&cache.userKey===key)apply(cache.profile);
    else apply(rosterProfile());
    load(false);
    return origAccount();
  };
  document.addEventListener("click",function(e){
    var btn=e.target&&e.target.closest
      &&e.target.closest("[data-profile-save]");
    if(!btn)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    var val=function(id){
      var x=document.getElementById(id);
      return x?x.value.trim():"";};
    var body={name:val("profileName"),phone:val("profilePhone"),
      dob:val("profileDob"),gmail:val("profileGmail").toLowerCase(),
      address:val("profileAddress")};
    if(body.name.length<2||!body.phone||!body.address){
      toast("err","Chưa đủ Họ và tên, SĐT và Địa chỉ bắt buộc");
      return;}
    if(!/^(0|\+84)[35789]\d{8}$/
        .test(body.phone.replace(/[\s.()-]/g,""))){
      toast("err","SĐT Việt Nam chưa đúng");return;}
    if(body.gmail&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.gmail)){
      toast("err","Gmail chưa đúng dạng");return;}
    var reqKey=watchUser();
    if(!reqKey){toast("err","Phiên đã hết hạn, đăng nhập lại");return;}
    btn.disabled=true;
    /* vitotApiFetch(path, body): body là chính dữ liệu hồ sơ. */
    window.vitotApiFetch("/api/legacy/staff/profile",body)
      .then(function(j){
        if(watchUser()!==reqKey)return;
        cache.at=Date.now();
        apply((j&&j.profile)||Object.assign({id:auth().id,
          dept:auth().dept},body));
        toast("ok","Đã lưu thông tin cá nhân");
        if(typeof syncAcctChips==="function")syncAcctChips();
        renderPreservingScroll();
      }).catch(function(err){
        btn.disabled=false;
        toast("err","Chưa lưu được: "
          +((err&&err.message)||"lỗi kết nối"));
      });
  },true);
  /* Đăng xuất/hết phiên: xóa cache ngay, không chờ vòng kiểm. */
  ["vitotLogout","openLogin","vitotSessionExpired"].forEach(function(k){
    var orig=window[k];
    if(typeof orig!=="function")return;
    window[k]=function(){
      seenKey=""; clearCache();
      return orig.apply(this,arguments);
    };
  });
  setInterval(function(){
    watchUser();
    if(!document.hidden&&document.getElementById("profileName")&&(!window.vitotInOperatingWindow||window.vitotInOperatingWindow()))load(false); /* v39 tab ẩn dừng */
  },1000);
})();
