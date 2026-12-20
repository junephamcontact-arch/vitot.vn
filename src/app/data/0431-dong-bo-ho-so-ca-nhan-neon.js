"use strict";
/* v2.201226.10: Cài đặt cá nhân và Nhân sự dùng chung dòng staff Neon.
   Trước đây form đọc state.profiles theo bộ phận (demo trống), còn
   Admin nhập ở Nhân sự vào ktRoster/Neon nên hai nơi lệch nhau. */
(function(){
  var cache={at:0,loading:false,profile:null};
  function auth(){return window.VITOT_AUTH_USER||{};}
  function normDept(d){return d==="ketoan-th"?"ketoanth":String(d||"");}
  function rosterProfile(){
    var u=auth(), rows=state.ktRoster||[];
    return rows.filter(function(p){return u.id&&String(p.sourceId||p.legacyId||p.id||"")===String(u.id);})[0]
      ||rows.filter(function(p){return p.name===u.name&&normDept(p.dept)===normDept(u.dept);})[0]
      ||rows.filter(function(p){return p.name===u.name;})[0]||null;
  }
  function apply(p){
    if(!p)return;
    cache.profile=p;
    state.profiles=state.profiles||{};
    var dept=state.dept||auth().dept;
    state.profiles[dept]=Object.assign({},state.profiles[dept]||{},{
      name:p.name||auth().name||"",phone:p.phone||"",dob:String(p.dob||"").slice(0,10),
      address:p.address||"",gmail:p.gmail||"",joined:String(p.joined||p.startDate||"").slice(0,10)});
    (state.ktRoster||[]).forEach(function(x){
      if((p.id&&String(x.sourceId||x.legacyId||x.id||"")===String(p.id))
          ||x.name===(auth().name||p.name)){
        x.name=p.name||x.name;x.phone=p.phone||"";x.dob=String(p.dob||"").slice(0,10);
        x.address=p.address||"";x.gmail=p.gmail||"";
        if(p.joined)x.joined=String(p.joined).slice(0,10);
      }});
    if(p.name&&window.VITOT_AUTH_USER)window.VITOT_AUTH_USER.name=p.name;
    if(p.name&&typeof DEPTS!=="undefined"&&DEPTS[dept])DEPTS[dept].user=p.name;
  }
  function load(force){
    if(!window.vitotApiFetch||!document.body.classList.contains("authed"))return;
    if(cache.loading||(!force&&Date.now()-cache.at<15000))return;
    cache.loading=true;
    window.vitotApiFetch("/api/legacy/staff/profile").then(function(j){
      cache.at=Date.now();cache.loading=false;
      if(j&&j.profile){apply(j.profile);
        if(document.getElementById("profileName")
            &&typeof renderPreservingScroll==="function")renderPreservingScroll();}
    }).catch(function(){cache.at=Date.now();cache.loading=false;});
  }
  var origAccount=CUSTOM.account;
  CUSTOM.account=function(){
    apply(cache.profile||rosterProfile());
    load(false);
    return origAccount();
  };
  document.addEventListener("click",function(e){
    var btn=e.target&&e.target.closest&&e.target.closest("[data-profile-save]");
    if(!btn)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    var val=function(id){var x=document.getElementById(id);return x?x.value.trim():"";};
    var body={name:val("profileName"),phone:val("profilePhone"),
      dob:val("profileDob"),gmail:val("profileGmail").toLowerCase(),
      address:val("profileAddress")};
    if(body.name.length<2){toast("err","Nhập họ và tên");return;}
    if(body.phone&&!/^(0|\+84)[35789]\d{8}$/.test(body.phone.replace(/[\s.()-]/g,""))){
      toast("err","SĐT Việt Nam chưa đúng");return;}
    if(body.gmail&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.gmail)){
      toast("err","Gmail chưa đúng dạng");return;}
    btn.disabled=true;
    window.vitotApiFetch("/api/legacy/staff/profile",{method:"POST",body:body})
      .then(function(j){
        cache.at=Date.now();apply(j.profile||body);
        toast("ok","Đã lưu thông tin cá nhân");
        if(typeof syncAcctChips==="function")syncAcctChips();
        renderPreservingScroll();
      }).catch(function(err){
        btn.disabled=false;
        toast("err","Chưa lưu được: "+((err&&err.message)||"lỗi kết nối"));
      });
  },true);
  setInterval(function(){
    if(document.getElementById("profileName"))load(false);
  },5000);
})();
