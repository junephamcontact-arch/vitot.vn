"use strict";
/* v87/v89 (June 20/12/2026): Nhân sự online không trắng.
   Online thật theo heartbeat phiên đăng nhập. June đã tìm thấy
   chức năng chấm công ở nơi khác nên HCNS không thêm menu trùng. */
(function(){
  var presenceState={status:"loading",error:"",at:0,loading:false};
  var lastBeat=0,lastFetch=0,beatBusy=false;

  function authUser(){return window.VITOT_AUTH_USER||null;}
  function canSeeOnline(){
    var u=authUser(); if(!u)return false;
    return !!u.admin||!!u.director||u.dept==="admin"
      ||u.dept==="giamdoc"||u.dept==="hcns"
      ||(u.dept==="quantri"&&/\badmin\b/i.test(String(u.role||"")));
  }
  function screenTitle(){
    var key=state.dept+":"+state.screen;
    return (typeof TITLES!=="undefined"&&TITLES[key])
      ||state.screen||"Đang dùng app";
  }
  function apiJson(path,opts){
    opts=opts||{};
    return fetch(path,{
      method:opts.method||"GET",
      credentials:"same-origin",
      headers:Object.assign({"Content-Type":"application/json"},
        window.vitotActivityHeaders?window.vitotActivityHeaders():{}),
      body:opts.body==null?undefined:JSON.stringify(opts.body)
    }).then(function(r){
      return r.json().catch(function(){return {};}).then(function(j){
        if(!r.ok)throw new Error(j.error||"Chưa tải được trạng thái online");
        return j;
      });
    });
  }
  function realtimeOn(){
    return typeof window.vitotRealtimeConnected==="function"
      &&window.vitotRealtimeConnected("online");
  }
  function deviceLabel(){
    var ua=String(navigator.userAgent||"");
    var mobile=/Mobi|Android|iPhone|iPad|iPod|Tablet/i.test(ua);
    var os=/iPhone|iPad|iPod/i.test(ua)?"iPhone/iPad"
      :/Android/i.test(ua)?"Android"
      :/Windows/i.test(ua)?"Windows"
      :/Macintosh|Mac OS/i.test(ua)?"Mac"
      :/Linux/i.test(ua)?"Linux":"";
    var browser=/Edg\//i.test(ua)?"Edge"
      :/OPR\/|Opera/i.test(ua)?"Opera"
      :/Firefox\//i.test(ua)?"Firefox"
      :/CriOS|Chrome\//i.test(ua)?"Chrome"
      :/Safari\//i.test(ua)?"Safari":"";
    return [(mobile?"Điện thoại":"PC"),os,browser].filter(Boolean).join(" · ");
  }
  function heartbeat(force){
    if(!authUser()||beatBusy)return;
    /* v40: tab ẩn dừng heartbeat (Admin thấy lastSeen cũ dần,
       đúng là không đang dùng); hiện tab/focus dedupe 15s,
       không bắn 3 lượt visibility+focus+pageshow cùng lúc. */
    if(document.hidden&&!force)return; /* v56: ẩn tab vẫn cho một lượt force báo dấu cuối */
    var now=Date.now();
    if(force&&lastBeat&&now-lastBeat<15000)return;
    /* Realtime đang nối: heartbeat giãn 18s -> 30s, vẫn dưới nửa
       TTL presence 75s phía máy chủ nên không bị coi offline.
       Đứt realtime về 18s. Force (focus/hiện tab) không giãn. */
    if(!force&&now-lastBeat<(realtimeOn()?30000:18000))return;
    lastBeat=now; beatBusy=true;
    apiJson("/api/auth/presence",{method:"POST",body:{
      dept:state.dept,screen:state.screen,doing:screenTitle(),device:deviceLabel()
    }}).catch(function(){}).then(function(){beatBusy=false;});
  }
  function ago(ts){
    var sec=Math.max(0,Math.round((Date.now()-Number(ts||0))/1000));
    if(sec<8)return "vừa xong";
    if(sec<60)return sec+" giây trước";
    return Math.round(sec/60)+" phút trước";
  }
  function deptCat(dept){
    /* v56: khóa bộ phận thật phải khớp chip lọc — Kế toán tổng
       hợp (ketoan-th) vào chip Kế toán, Giám đốc vào chip Admin,
       không bị lọc mất khi June chọn chip bộ phận. */
    if(dept==="ketoan-th"||dept==="ketoanth"||dept==="ketoan-nb"
      ||dept==="ketoannb")return "ketoan";
    if(dept==="giamdoc")return "admin";
    return dept||"all";
  }
  function fetchOnline(force){
    if(document.hidden)return;
    if(!canSeeOnline()||presenceState.loading)return;
    var now=Date.now();
    /* v56: màn đang mở chỉ kéo tối đa 8 giây/lượt bất kể
       realtime (payload nhỏ, không Neon) — trước đây giãn 25s
       nên nhân viên vừa vào/ra hiện chậm, June tưởng không hiện. */
    if(!force&&now-lastFetch<15000)return; /* v106 màn online 15 giây */
    lastFetch=now; presenceState.loading=true;
    apiJson("/api/auth/presence").then(function(j){
      if(!j||!Array.isArray(j.users))throw new Error("Chưa tải được trạng thái online");
      var prevOnlineSig=JSON.stringify((state.onlineUsers||[]).map(
        function(u){return [u.name,u.dept,u.doing,u.device,u.sessions,
          Math.floor((u.lastSeenAt||0)/30000)];}));
      state.onlineUsers=j.users.map(function(u){
        return {
          name:u.name||"Nhân viên",
          dept:u.deptLabel||u.dept||"",
          deptKey:u.dept||"",
          role:u.role||"",
          doing:u.doing||u.screen||"Đang dùng app",
          last:ago(u.lastSeenAt),
          lastSeenAt:u.lastSeenAt,
          sessions:u.sessions||1,
          device:u.device||"Chưa rõ thiết bị"
        };
      });
      presenceState.status="ok"; presenceState.error="";
      presenceState.at=Date.now();
      presenceState.changed=prevOnlineSig!==JSON.stringify(
        state.onlineUsers.map(function(u){
          return [u.name,u.dept,u.doing,u.device,u.sessions,
            Math.floor((u.lastSeenAt||0)/30000)];}));
    }).catch(function(e){
      presenceState.status="error"; presenceState.changed=true;
      presenceState.error=e&&e.message?e.message:"Chưa tải được trạng thái online";
    }).then(function(){
      presenceState.loading=false;
      if(state.screen==="nhan-vien-dang-lam"
          &&presenceState.changed!==false
          &&typeof renderScreen==="function")
        renderScreen({preserve:true});
    });
  }

  /* Menu Admin/Giám đốc: HCNS chỉ thêm Nhân sự online.
     Chấm công đã có lối vào riêng, không tạo menu trùng. */
  try{
    var hcns=(DEPTS.admin.groups||[]).filter(function(g){
      return g[0]==="HCNS";
    })[0];
    if(hcns){
      var addAfter=function(after,item){
        if(hcns[1].some(function(x){return x[0]===item[0];}))return;
        var i=hcns[1].findIndex(function(x){return x[0]===after;});
        hcns[1].splice(i<0?hcns[1].length:i+1,0,item);
      };
      addAfter("hcns-nhan-su",
        ["nhan-vien-dang-lam","Nhân sự online","users"]);
      DEPTS.giamdoc.groups=DEPTS.admin.groups;
    }
    if(typeof TREE_SCREEN_GROUP!=="undefined"){
      TREE_SCREEN_GROUP["nhan-vien-dang-lam"]=3;
    }
  }catch(e){}

  var FILTERS=[["all","Tất cả"],["sale","Sale"],["kho","Kho"],
    ["ship","Ship"],["vandon","Vận đơn"],["hcns","HCNS"],
    ["admin","Admin"],["ketoan","Kế toán"],
    ["thungan","Thu ngân"],["quantri","Quản trị"],
    ["mkt","MKT Ads"],["shopee","Shopee"]];
  ["admin:nhan-vien-dang-lam","giamdoc:nhan-vien-dang-lam"]
    .forEach(function(k){
      if(typeof S!=="undefined"&&S[k])S[k].filters=FILTERS;
    });

  function onlineDynamic(){
    var users=Array.isArray(state.onlineUsers)?state.onlineUsers:[];
    var items=users.map(function(o){
      return {
        t:o.name,
        s:(o.dept||"")+" · Thiết bị: "+(o.device||"Chưa rõ thiết bị")
          +" · "+(o.doing||"Đang dùng app")
          +" · hoạt động "+(o.last||"vừa xong")
          +((o.sessions||1)>1?" · "+o.sessions+" phiên":""),
        badge:["Đang online","green"],
        cat:deptCat(o.deptKey),
        acts:[
          ["Xem nhân sự","go","admin:nhan-su","tinted","users"]
        ]
      };
    });
    if(!items.length){
      var loading=presenceState.status==="loading";
      var error=presenceState.status==="error";
      items=[{
        t:loading?"Đang tải nhân viên online"
          :error?"Chưa tải được nhân viên online"
          :"Chưa có nhân viên online",
        s:error?presenceState.error
          :"Nhân viên đăng nhập app sẽ hiện tại đây",
        badge:[loading?"Đang tải":error?"Lỗi":"Trống",
          error?"red":loading?"amber":"grey"],
        cat:"all",
        acts:[]
      }];
    }
    return {
      sub:"Đang online trên app",
      headActs:[],
      items:items
    };
  }
  if(typeof DYNAMIC!=="undefined"){
    DYNAMIC["admin:nhan-vien-dang-lam"]=onlineDynamic;
    DYNAMIC["giamdoc:nhan-vien-dang-lam"]=onlineDynamic;
  }

  if(typeof renderScreen==="function"){
    var origRenderScreen=renderScreen;
    renderScreen=function(opts){
      var out=origRenderScreen(opts);
      heartbeat(false);
      if(state.screen==="nhan-vien-dang-lam")fetchOnline(false);
      return out;
    };
    window.renderScreen=renderScreen;
  }

  /* Heartbeat nhẹ 20 giây/lần, không kéo POS/Neon. Mở lại tab,
     quay lại app hoặc đổi màn thì báo ngay để Admin thấy đúng. */
  setInterval(function(){
    if(window.vitotInOperatingWindow&&!window.vitotInOperatingWindow())return;
    heartbeat(false);
    if(state.screen==="nhan-vien-dang-lam")fetchOnline(false);
  },5000);
  document.addEventListener("visibilitychange",function(){
    if(!document.hidden){heartbeat(true);
      if(state.screen==="nhan-vien-dang-lam")fetchOnline(true);}
    else{
      /* v56: báo dấu cuối ngay khi ẩn tab (một lượt), sau đó
         phiên thật phía máy chủ giữ người này trong danh sách
         tới hết hạn hoạt động — không biến mất sau 75 giây. */
      lastBeat=0; heartbeat(true);
    }
  });
  window.addEventListener("focus",function(){heartbeat(true);});
  window.addEventListener("pageshow",function(){heartbeat(true);});
  setTimeout(function(){heartbeat(true);},800);
  window.vitotPresenceHeartbeat=heartbeat;
  window.vitotFetchOnlineUsers=fetchOnline;
})();
