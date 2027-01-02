/* v60: PHIẾU CÂN SALE -> KHO + THÔNG BÁO ĐỌC BỀN.
   Nguyên nhân June báo:
   (1) Sale tạo phiếu chỉ ghi hộp workflow/snapshot, Kho đọc bảng
       cân Neon riêng + đệm dữ liệu 15 phút -> Kho không thấy.
   (2) Đọc tất cả chỉ đổi state demo/snapshot, tải lại nguồn cũ
       ghi đè -> chưa đọc sống lại.
   Lớp này dùng đúng API backend cũ đã có:
   - Cân: /api/legacy/weigh (Neon Kho weigh_requests/weigh_lines),
     ack, line/weigh; Kho/Sale tải lại 4 giây khi đang mở app.
   - Thông báo: /api/legacy/messages + read/read-all (Neon Nhân
     viên notifications theo đúng tài khoản), badge theo đáp máy chủ.
   Không đổi giao diện demo; chỉ điền đúng state demo sẵn có. */
(function(){
  "use strict";
  var weighSig="",notifSig="",weighBusy=false,notifBusy=false,remindMs=5000,lastNotifAt=0,
    submitBusy=false,submitOpId="",submitOpSig="",ackBusy={},prevLines={},seenUnacked={},
    lastSpeakAt=0,firstWeigh=true,firstNotif=true,audioReady=false,pendingWeigh=[],
    weighRev=0,weighSinceToken="",lastRequests=null,lastWeighRangeKey="",
    lastHeartbeatAt=0,notifLoadSeq=0,notifAgain=false,weighAgain=false,weighAgainForce=false,
    speechQueue=[],speechBusy=false,speechUnlocked=false,lastTickets=[],
    lastQueuedAt=0,wakeLock=null,lastSpeechError="";
  function me(){return window.VITOT_AUTH_USER||{};}
  function authed(){return document.body.classList.contains("authed")
    &&window.vitotApiFetch;}
  function todayKeyBkk(){
    try{return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
    catch(e){var d=new Date();return d.getFullYear()+"-"
      +String(d.getMonth()+1).padStart(2,"0")+"-"
      +String(d.getDate()).padStart(2,"0");}
  }
  function dateKeyOf(s){
    s=String(s||"");
    var m=s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if(m)return m[1]+"-"+m[2]+"-"+m[3];
    m=s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if(m)return m[3]+"-"+String(m[2]).padStart(2,"0")+"-"
      +String(m[1]).padStart(2,"0");
    return "";
  }
  function hmOf(s){
    var m=String(s||"").match(/(\d{1,2}):(\d{2})/);
    return m?String(m[1]).padStart(2,"0")+":"+m[2]:"";
  }
  /* v2.201226.80: MỘT AudioContext dùng chung toàn app, tạo/
     resume ngay trong cử chỉ chạm. Trước đây 0404 tạo context
     riêng lúc poll (ngoài cử chỉ) nên context kẹt "suspended",
     resume() không chạy, chuông im; 0408 lại giữ context khác.
     Chuông WebAudio là tiếng báo chính (không phụ thuộc máy có
     giọng đọc tiếng Việt hay không), giọng đọc là phần bổ sung. */
  function sharedCtx(create){
    var ctx=window.__vtAudioCtx;
    if(!ctx&&create){
      var AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return null;
      try{ctx=window.__vtAudioCtx=new AC();}catch(e){return null;}
    }
    return ctx||null;
  }
  function chime(ctx){
    [988,1319,988].forEach(function(f,i){
      var o=ctx.createOscillator(),g=ctx.createGain();
      o.type="sine";o.frequency.value=f;
      o.connect(g);g.connect(ctx.destination);
      g.gain.setValueAtTime(0.5,ctx.currentTime+i*0.2);
      g.gain.exponentialRampToValueAtTime(0.001,
        ctx.currentTime+i*0.2+0.18);
      o.start(ctx.currentTime+i*0.2);
      o.stop(ctx.currentTime+i*0.2+0.19);});
  }
  function beep(){
    try{
      /* Đã có cử chỉ người dùng thì tạo context tại đây vẫn
         được trình duyệt cho chạy; chưa có cử chỉ thì không
         tạo để tránh context suspended không bao giờ mở. */
      var ua=navigator.userActivation;
      var ctx=sharedCtx(speechUnlocked||!!(ua&&ua.hasBeenActive));
      if(!ctx)return Promise.resolve(false);
      if(ctx.state==="running"){chime(ctx);audioReady=true;
        return Promise.resolve(true);}
      return ctx.resume().then(function(){
        audioReady=ctx.state==="running";
        if(audioReady)chime(ctx);
        return audioReady;
      }).catch(function(){audioReady=false;return false;});
    }catch(e){return Promise.resolve(false);}
  }
  function speakerDiag(){
    var ctx=sharedCtx(false);
    window.__vtWeighSpeakerDiag={
      dept:state.dept,screen:state.screen,authDept:me().dept||"",
      pending:pendingWeigh.length,queue:speechQueue.length,
      busy:speechBusy,unlocked:speechUnlocked,audioReady:audioReady,
      ctxState:ctx?ctx.state:"none",policyOff:speakerOff(),
      lastError:lastSpeechError,lastSpeakAt:lastSpeakAt,
      voices:(window.speechSynthesis
        ?(window.speechSynthesis.getVoices()||[]).length:0)};
  }
  function speakerOff(){
    var pol=window.__vtRuntimePolicy;
    return !!(pol&&pol.weighSpeaker===false);
  }
  function processSpeechQueue(){
    if(speechBusy||!speechQueue.length||speakerOff())return;
    if(!window.speechSynthesis){speechQueue.length=0;return;}
    /* Trình duyệt chặn tiếng trước chạm đầu tiên. Giữ hàng chờ,
       không đánh dấu đã đọc; chạm/phím bất kỳ sẽ mở khóa và đọc
       ngay trong chính cử chỉ đó. Sau khi đã tương tác một lần,
       các phiếu tới nền được đọc tiếp không cần chạm lại. */
    var ua=navigator.userActivation;
    if(!speechUnlocked&&!(ua&&ua.hasBeenActive))return;
    var item=speechQueue.shift();
    speechBusy=true;
    try{
      var u=new SpeechSynthesisUtterance(item.text);
      u.lang="vi-VN";u.rate=0.95;u.volume=1;
      var voices=window.speechSynthesis.getVoices()||[];
      var vi=voices.filter(function(v){return /^vi/i.test(v.lang);})[0];
      if(vi){try{u.voice=vi;}catch(e){/* giọng lỗi không được chặn câu đọc */}}
      var settled=false,started=false;
      /* Chrome hay kẹt speechSynthesis ở trạng thái paused và
         không bắn onend: resume định kỳ trong lúc đang đọc. */
      var resumeTimer=setInterval(function(){
        try{if(window.speechSynthesis.paused)
          window.speechSynthesis.resume();}catch(e){}
      },4000);
      var done=function(ok,err){
        if(settled)return;settled=true;speechBusy=false;
        clearInterval(resumeTimer);
        if(ok){
          audioReady=true;speechUnlocked=true;lastSpeechError="";
          if(item.weigh)lastSpeakAt=Date.now();
        }else{
          lastSpeechError=String(err||"unknown");
          if(err==="not-allowed"||err==="audio-busy"){
            speechUnlocked=false;audioReady=false;
          }
          /* Phiếu chờ cân không bỏ câu sau vài lần lỗi: giữ lại
             để cử chỉ chạm kế tiếp / lượt nhắc sau đọc tiếp. */
          var cap=item.weigh?20:3;
          if(item.retries<cap){item.retries++;speechQueue.unshift(item);}
        }
        speakerDiag();
        processSpeechQueue();
      };
      u.onstart=function(){
        started=true;audioReady=true;speechUnlocked=true;
        if(item.weigh)lastSpeakAt=Date.now();
      };
      u.onend=function(){done(true);};
      u.onerror=function(e){done(false,e&&e.error);};
      beep();
      try{window.speechSynthesis.resume();}catch(e){}
      window.speechSynthesis.speak(u);
      speakerDiag();
      /* Một số trình duyệt không bắn onend khi bị chặn: mở khóa
         hàng chờ sau thời lượng ước tính để câu sau không kẹt. */
      setTimeout(function(){
        if(started)done(true);
        else{
          try{window.speechSynthesis.cancel();}catch(e){}
          done(false,"not-allowed");
        }
      },Math.min(20000,2500+item.text.length*90));
    }catch(e){
      speechBusy=false;lastSpeechError=String(e&&e.message||e);
      if(item.retries<(item.weigh?20:3)){
        item.retries++;speechQueue.unshift(item);}
      speakerDiag();
    }
  }
  function speak(text,opts){
    /* v2.201226.14: Admin tắt Loa Kho báo phiếu cân
       (runtime-policy weighSpeaker=false) thì loa cân im hẳn,
       kể cả tiếng bíp; banner/toast phiếu cân vẫn hiện. */
    if(speakerOff()){speechQueue.length=0;return false;}
    opts=opts||{};
    var key=opts.key||text;
    var old=speechQueue.filter(function(x){return x.key===key;})[0];
    if(old){old.text=text;old.weigh=!!opts.weigh;}
    else speechQueue.push({key:key,text:text,weigh:!!opts.weigh,retries:0});
    if(opts.weigh)lastQueuedAt=Date.now();
    processSpeechQueue();speakerDiag();
    return true;
  }
  function cancelWeighSpeech(){
    speechQueue=speechQueue.filter(function(x){return !x.weigh;});
    try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){}
    speechBusy=false;
  }
  function unlockAudio(test){
    /* Gọi từ cử chỉ chạm/phím: tạo + resume AudioContext ngay
       tại đây và phát một xung rất nhỏ để iOS/Android mở khóa
       tiếng cho các lượt báo nền sau đó. */
    speechUnlocked=true;
    var ctx=sharedCtx(true);
    var ready=Promise.resolve(false);
    if(ctx){
      try{
        var o=ctx.createOscillator(),g=ctx.createGain();
        o.frequency.value=880;o.connect(g);g.connect(ctx.destination);
        g.gain.setValueAtTime(0.001,ctx.currentTime);
        o.start();o.stop(ctx.currentTime+0.03);
      }catch(e){}
      ready=ctx.resume().then(function(){
        audioReady=ctx.state==="running";return audioReady;
      }).catch(function(){audioReady=false;return false;});
    }
    processSpeechQueue();
    return ready.then(function(ok){
      try{localStorage.setItem("vtWeighAudioReady",ok?"1":"0");}catch(e){}
      if(test)speak("Loa Kho đã bật. Có đơn chờ cân sẽ đọc tại đây.");
      paintWeighBanner();speakerDiag();
      return ok;
    });
  }
  /* Thiết bị được nghe loa Kho: tài khoản Kho mọi màn; Admin/
     Giám đốc/Quản trị Admin khi đang mở màn phiếu cân (June
     kiểm tra trên máy Admin cũng phải nghe). Sale/Ship không
     nghe loa Kho. */
  function speakerEligible(){
    if(!authed())return false; /* đăng xuất: loa/banner tắt ngay */
    if(state.dept==="kho"||me().dept==="kho")return true;
    return (me().admin||["admin","giamdoc","quantri"].indexOf(state.dept)>=0)
      &&(state.screen==="phieu-can"||state.screen==="phieu-can-admin");
  }
  function syncWakeLock(){
    try{
      if(speakerEligible()&&pendingWeigh.length&&!document.hidden
          &&navigator.wakeLock&&!wakeLock){
        navigator.wakeLock.request("screen").then(function(lock){
          wakeLock=lock;
          lock.addEventListener("release",function(){wakeLock=null;});
        }).catch(function(){});
      }else if(!pendingWeigh.length&&wakeLock){
        var lock=wakeLock;wakeLock=null;lock.release();
      }
    }catch(e){}
  }
  function paintWeighBanner(){
    var old=document.getElementById("vtWeighBanner");
    if(!speakerEligible()||!pendingWeigh.length){
      if(old)old.remove();return;
    }
    var t=pendingWeigh[0];
    if(!old){
      old=document.createElement("div");old.id="vtWeighBanner";
      old.className="vt-weigh-banner";document.body.appendChild(old);
      old.setAttribute("role","link");old.tabIndex=0;
      old.setAttribute("aria-label","Mở phiếu chờ cân");
      old.addEventListener("click",function(){
        var t0=pendingWeigh[0];
        if(window.__vtWeighFilter&&t0){
          window.__vtWeighFilter.tab="cho";
          window.__vtWeighFilter.tabKho="cho";
          window.__vtWeighFilter.tabAdmin="cho";
          window.__vtWeighFilter.q="";}
        if(typeof go==="function")go("phieu-can");
      });
      old.addEventListener("keydown",function(e){
        if(e.key==="Enter"||e.key===" "){
          e.preventDefault();old.click();
        }
      });
    }
    old.setAttribute("aria-label","Mở phiếu cân đồ, có "
      +pendingWeigh.length+" phiếu chờ cân");
    var bannerHtml='<div class="vt-weigh-banner-main">'
      +ic("bell")+'<span class="vt-weigh-count">'
      +pendingWeigh.length+'</span><div><b>CÓ '+pendingWeigh.length
      +' ĐƠN CHỜ CÂN</b><span>'+esc(t.id)+' · Sale '+esc(t.sale)
      +' · '+esc(t.lines.map(function(l){return l.prod;}).join(", "))
      +'</span></div></div>';
    /* v2.201226.33: banner giống hệt thì không ghi lại DOM. */
    /* v97: so chuỗi nguồn, không so innerHTML đã serialize
       (svg/use bị trình duyệt viết lại) để banner không ghi
       DOM mỗi lượt poll/loa 5 giây. */
    if(old.__vtBannerHtml!==bannerHtml){
      old.__vtBannerHtml=bannerHtml;old.innerHTML=bannerHtml;}
  }
  ["pointerdown","keydown","touchstart","touchend","click"]
  .forEach(function(ev){
    document.addEventListener(ev,function(){
      var ctx=sharedCtx(false);
      if(!speechUnlocked||speechQueue.length||!ctx
          ||ctx.state!=="running")unlockAudio(false);
    },{passive:true});
  });
  try{
    if(window.speechSynthesis)
      window.speechSynthesis.onvoiceschanged=function(){
        processSpeechQueue();speakerDiag();};
  }catch(e){}

  /* ---------- THÔNG BÁO NEON THEO TÀI KHOẢN ---------- */
  function notifListRef(){
    if(typeof isAdminLike==="function"&&isAdminLike(state.dept)){
      if(!Array.isArray(state.adminNotifs))state.adminNotifs=[];
      return state.adminNotifs;
    }
    state.deptNotifs=state.deptNotifs||{};
    if(!Array.isArray(state.deptNotifs[state.dept]))
      state.deptNotifs[state.dept]=[];
    return state.deptNotifs[state.dept];
  }
  function readIds(){return window.__vtNotifReadIds=window.__vtNotifReadIds||{};}
  function paintNotifDom(unread){
    state.notifUnread=unread;
    if(typeof renderNav==="function")renderNav();
    document.querySelectorAll("#pcBell,#mBell").forEach(function(b){
      b.setAttribute("aria-label",unread
        ?"Thông báo, "+unread+" chưa đọc":"Thông báo");
      var badge=b.querySelector(".bell-badge,.badge,[data-badge]");
      if(badge){badge.textContent=unread||"";badge.hidden=!unread;}
    });
    /* Drawer đang mở: cập nhật tại chỗ, không đóng/mất cuộn. */
    var drawer=document.querySelector(".vt-nc-drawer");
    if(drawer&&!drawer.hidden){
      var head=drawer.querySelector(".vt-nc-head p");
      if(head)head.textContent=unread+" chưa đọc · "
        +((typeof DEPTS!=="undefined"&&DEPTS[state.dept])
          ?DEPTS[state.dept].name:"");
      var all=drawer.querySelector("[data-vt-nc-readall]");
      if(all)all.disabled=!unread;
      if(!unread){
        drawer.querySelectorAll(".vt-nc-item.unread")
          .forEach(function(x){x.classList.remove("unread");});
        drawer.querySelectorAll(".vt-nc-dot,[data-vt-nc-read]")
          .forEach(function(x){x.remove();});
      }
    }
    if(state.screen==="thong-bao"
        &&typeof renderPreservingScroll==="function")
      renderPreservingScroll();
  }
  function applyMessages(j){
    if(!j||!Array.isArray(j.messages))return;
    var myName=me().name||"";
    var today=todayKeyBkk();
    var rows=(j&&j.messages||[]).filter(function(m){
      if(myName&&m.to!==myName)return false;
      var k=dateKeyOf(m.time);
      /* Retention hiển thị: trước hôm nay (Bangkok) không hiện nữa;
         máy chủ xóa dòng notifications tương ứng, không đụng việc/
         chứng từ liên quan. Ngày không đọc được thì giữ, không ẩn mù. */
      return k===today; /* June 01/01/2027: thông báo chỉ trong ngày */
    });
    var mapped=rows.map(function(m){
      var phat=m.kind==="phat"
        ||/tiền phạt|bị ghi lỗi|mức phạt/i.test(m.content||"");
      return {id:m.id||m.row,row:m.row||m.id,
        type:phat?"phat":"tin",t:String(m.content||""),
        s:String(m.from||""),from:String(m.from||""),
        time:String(m.time||""),unread:!m.read&&!readIds()[String(m.row||m.id)],_neon:true};
    });
    var unread=mapped.filter(function(x){return x.unread;}).length;
    var sig=JSON.stringify(mapped.map(function(x){
      return [x.row,x.unread,x.t];}));
    var list=notifListRef();
    list.length=0;
    mapped.forEach(function(x){list.push(x);});
    if(sig!==notifSig||firstNotif){
      notifSig=sig;firstNotif=false;
      paintNotifDom(unread);
    }else state.notifUnread=unread;
    return unread;
  }
  function loadNotifs(force){
    if(!authed())return Promise.resolve();
    if(notifBusy){if(force)notifAgain=true;return Promise.resolve();}
    if(!force&&Date.now()-lastNotifAt<15000)return Promise.resolve(); /* v40 TTL notifs 15s */
    lastNotifAt=Date.now();notifBusy=true;
    var seq=++notifLoadSeq;
    return window.vitotApiFetch("/api/legacy/messages?scope=inbox-today")
      .then(function(j){if(seq===notifLoadSeq)return applyMessages(j);})
      .catch(function(){})
      .then(function(){notifBusy=false;
        if(notifAgain){notifAgain=false;loadNotifs(true);}});
  }
  function markReadAll(){
    var list=notifListRef();
    var before=list.map(function(x){return x.unread;});
    notifLoadSeq++; /* lượt nạp cũ đang bay không được ghi đè */
    list.forEach(function(x){x.unread=false;
      if(x.row||x.id)readIds()[String(x.row||x.id)]=1;});
    paintNotifDom(0);
    return window.vitotApiFetch("/api/legacy/messages/read-all",{})
      .then(function(j){
        /* Chỉ tin badge 0 khi máy chủ xác nhận còn 0 chưa đọc;
           tải lại từ Neon để chứng minh không sống lại. */
        return loadNotifs(true).then(function(){
          if(j&&Number(j.unread)>0)
            toast("warn","Còn "+j.unread+" thông báo chưa đọc");
          else toast("ok","Đã đọc tất cả thông báo");
        });
      })
      .catch(function(e){
        list.forEach(function(x,i){x.unread=before[i];
          if(before[i]&&(x.row||x.id))delete readIds()[String(x.row||x.id)];});
        paintNotifDom(list.filter(function(x){
          return x.unread;}).length);
        toast("err","Chưa đánh dấu đã đọc được: "+(e.message||e));
      });
  }
  function markReadOne(item){
    if(!item||!item.row)return Promise.resolve();
    notifLoadSeq++;readIds()[String(item.row)]=1;
    item.unread=false;
    paintNotifDom(notifListRef().filter(function(x){
      return x.unread;}).length);
    return window.vitotApiFetch("/api/legacy/messages/read",
      {row:item.row}).then(function(){return loadNotifs(true);})
      .catch(function(e){
        delete readIds()[String(item.row)];item.unread=true;
        paintNotifDom(notifListRef().filter(function(x){
          return x.unread;}).length);
        toast("err","Chưa đánh dấu đã đọc được: "+(e.message||e));
      });
  }

  /* ---------- PHIẾU CÂN NEON KHO ---------- */
  function lineSt(s){
    var raw=String(s||"").toLowerCase();
    if(/cancel|huy/.test(raw))return "huy-lay";
    if(raw==="backordered")return "da-dat-hang";
    if(/out|het/.test(raw))return "het";
    if(raw==="ordered"||raw==="da-dat")return "da-dat";
    if(/weighed|da-can|done/.test(raw))return "da-can";
    if(/confirmed|da-lay|taken/.test(raw))return "da-lay";
    return "cho";
  }
  function mapWeigh(requests){
    var today=todayKeyBkk();
    return (requests||[]).filter(function(r){
      var ms=Number(r.createdMs)||0;
      if(ms)return new Date(ms).toLocaleDateString("en-CA",
        {timeZone:"Asia/Bangkok"})===today;
      var m=String(r.code||"").match(/CAN-(\d{2})(\d{2})(\d{2})-/i);
      return !!m&&("20"+m[3]+"-"+m[2]+"-"+m[1])===today;
    }).map(function(r){
      var lines=(r.lines||[]).map(function(l){
        return {lineId:l.id,prod:l.productName||"",
          code:l.productCode||"",sampleCode:l.sampleCode||"",
          warehouse:l.warehouse||"",note:l.saleNote||"",
          st:(String(l.status||"").toLowerCase()==="weighed"||(String(l.status||"").toLowerCase()==="waiting"&&(l.backupPhotoFileId||l.backupPhotoUrl||l.photoFileId||l.photoUrl)))?"cho-xac-nhan":lineSt(l.status),rawStatus:l.status,
          kg:(Number(l.qty)>0?String(l.qty):((String(l.backupPhotoCode||"").match(/\d+(?:[.,]\d+)?/)||[""])[0])).replace(".",","),
          khoBy:l.weighedBy||"",weighedAt:l.weighedAt||"",weighedMs:l.weighedMs||0,
          photo:l.photoFileId?"/api/legacy/weigh/photo-file?size=full&fileId="
            +encodeURIComponent(l.photoFileId):"",
          photoFileId:l.photoFileId||"",photoUrl:l.photoUrl||"",
          backupPhoto:l.backupPhotoFileId
            ?"/api/legacy/weigh/photo-file?size=full&fileId="
            +encodeURIComponent(l.backupPhotoFileId):"",
          backupPhotoFileId:l.backupPhotoFileId||"",
          backupPhotoUrl:l.backupPhotoUrl||"",
          backupPhotoBy:l.backupPhotoBy||"",
          backupPhotoAt:l.backupPhotoAt||"",
          backupPhotoCode:l.backupPhotoCode||"",
          order:r.posOrderId||"",recall:l.reweighCount||0,
          takenBy:l.confirmedBy||"",
          hetReason:l.status==="out"?"Kho báo hết hàng":"",
          cancelReason:l.cancelReason||"",cancelledBy:l.cancelledBy||""};
      });
      var t={id:r.code,requestId:r.id,sale:r.saleName||"",
        saleId:r.saleId||"",created:hmOf(r.createdAt),
        createdAt:r.createdAt||"",createdMs:r.createdMs||0,
        createdMin:0,wait:"Chờ cân",
        status:"Chờ cân",prod:"",kg:"",khoBy:"",
        ackBy:r.ackBy||"",unacked:!!r.unacked,lines:lines,
        photo:(lines.filter(function(l){return l.photo;})[0]||{}).photo||"",
        photoFileId:(lines.filter(function(l){
          return l.photoFileId;})[0]||{}).photoFileId||"",
        photoUrl:(lines.filter(function(l){
          return l.photoUrl;})[0]||{}).photoUrl||""};
      if(typeof updateWeighStatus==="function")updateWeighStatus(t);
      return t;
    }).sort(function(a,b){
      return (b.createdMs||0)-(a.createdMs||0);});
  }
  function speakPending(){
    if(!speakerEligible()||!pendingWeigh.length||speakerOff())return;
    if(speechBusy)return; /* không chồng tiếng; lượt 5 giây sau đọc tiếp */
    speak("Có "+pendingWeigh.length+" đơn chờ cân",
      {weigh:true,key:"weigh-pending"});
  }
  function announceWeigh(tickets){
    var dept=state.dept,myName=me().name||"";
    /* v96: không còn Nhận cân. Còn dòng waiting là còn nhắc,
       bất kể ack cũ; cân xong/báo hết/hủy thì dòng rời waiting. */
    var waiting=tickets.filter(function(t){
      return t.lines.some(function(l){return l.st==="cho";});});
    var wasPending=pendingWeigh.length;
    pendingWeigh=speakerEligible()?waiting:[];
    paintWeighBanner();syncWakeLock();speakerDiag();
    if(!waiting.length)cancelWeighSpeech();
    else if(speakerEligible()){
      var fresh=waiting.filter(function(t){return !seenUnacked[t.id];});
      if(fresh.length||!wasPending)speakPending();
      if(fresh.length)toast("warn","Có phiếu cân mới "+waiting[0].id
        +" · Sale "+waiting[0].sale);
    }
    waiting.forEach(function(t){seenUnacked[t.id]=1;});
    Object.keys(seenUnacked).forEach(function(id){
      if(!waiting.some(function(t){return t.id===id;}))
        delete seenUnacked[id];
    });
    if(!firstWeigh&&dept==="sale"){
      tickets.forEach(function(t){
        if(myName&&t.sale!==myName)return;
        t.lines.forEach(function(l){
          var key=t.id+"|"+l.lineId,prev=prevLines[key]||{};
          var hasPhoto=!!(l.photoFileId||l.photoUrl||l.photo);
          if(l.rawStatus==="weighed"&&hasPhoto
              &&!(prev.status==="weighed"&&prev.photo)){
            toast("ok","Kho đã chụp ảnh "+l.prod
              +" · phiếu "+t.id+" · xem ảnh rồi Xác nhận mua điền mã POS + kg");
            speak("Kho đã chụp ảnh "+l.prod
              +". Xem ảnh rồi xác nhận mua phiếu "+t.id);
            loadNotifs();
          }else if((prev.status==="waiting"||prev.status==="pending")
              &&l.rawStatus==="out"){
            toast("warn","Kho báo hết hàng "+l.prod+" · phiếu "+t.id);
            loadNotifs();
          }
        });
      });
    }
    prevLines={};
    tickets.forEach(function(t){t.lines.forEach(function(l){
      prevLines[t.id+"|"+l.lineId]={status:l.rawStatus,
        photo:!!(l.photoFileId||l.photoUrl||l.photo)};});});
    firstWeigh=false;
  }
  /* v22 delta phiếu cân theo id phiếu: gộp upsert/remove vào
     danh sách đầy đủ cuối rồi mapWeigh như cũ. Delta lỗi/thiếu
     bản nền → bỏ token + rev, lượt poll sau tải đầy đủ. */
  function mergeWeighDelta(oldList,d){
    if(!Array.isArray(oldList)||!d||!Array.isArray(d.upsert)
        ||!Array.isArray(d.remove))return null;
    var byId={},order=[];
    oldList.forEach(function(o){
      var id=String(o&&o.id);
      if(id&&id!=="undefined"&&!(id in byId)){byId[id]=o;order.push(id);}
    });
    d.remove.forEach(function(id){delete byId[String(id)];});
    d.upsert.forEach(function(o){
      var id=String(o&&o.id);
      if(!id||id==="undefined")return;
      if(!(id in byId))order.push(id);
      byId[id]=o;
    });
    if(Array.isArray(d.order))order=d.order.map(String);
    return order.filter(function(id){return byId[id];})
      .map(function(id){return byId[id];});
  }
  window.vitotWeighMergeDelta=mergeWeighDelta;
  function weighCacheKey(){var u=me();return "vt-weigh-today-"+String(u.id||u.name||"")+"-"+todayKeyBkk();}
  function loadWeigh(force){
    if(!authed())return Promise.resolve(); /* đăng xuất không nạp lại cache người cũ */
    try{var cached=JSON.parse(localStorage.getItem(weighCacheKey())||"null");if(cached&&Array.isArray(cached.tickets)&&!state.weighTickets.length)
        state.weighTickets=cached.tickets.filter(function(t){
          return t.createdMs&&new Date(Number(t.createdMs))
            .toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"})
            ===todayKeyBkk();});}catch(e){}
    /* v66: xóa mã cân xong gọi loadWeigh(true); lượt poll cũ đang
       bay mang dữ liệu trước xóa không được nuốt lượt tải lại,
       xếp hàng chạy ngay sau để mã đã xóa không hiện lại.
       v81: delta realtime (không force) tới lúc GET cũ đang bay
       cũng xếp đúng một lượt tải lại, không chờ poll 60 giây. */
    if(weighBusy){weighAgain=true;
      if(force)weighAgainForce=true;return Promise.resolve();}
    if(state.screen!=="phieu-can"&&["sale","kho","admin","giamdoc","quantri"]
        .indexOf(state.dept)<0)return Promise.resolve();
    weighBusy=true;
    /* June 01/01/2027: chỉ tải/hiển thị phiếu cân hôm nay;
       phiếu qua ngày chưa hoàn tất máy chủ tự hủy. */
    var F=window.__vtWeighFilter||{range:"today",from:"",to:""};
    F.range="today";F.from="";F.to="";
    var today=todayKeyBkk();
    var bounds=[today,today];
    var rangeKey=bounds[0]+"|"+bounds[1];
    if(rangeKey!==lastWeighRangeKey){
      lastWeighRangeKey=rangeKey;weighRev=0;weighSinceToken="";
      lastRequests=null;weighSig="";
    }
    if(force){weighRev=0;weighSinceToken="";lastRequests=null;}
    var wqs=["from="+bounds[0],"to="+bounds[1]];
    if(weighRev)wqs.push("rev="+weighRev);
    if(weighSinceToken&&lastRequests)
      wqs.push("weighSince="+encodeURIComponent(weighSinceToken));
    var jobs=[window.vitotApiFetch("/api/legacy/weigh"
      +(wqs.length?"?"+wqs.join("&"):""))];
    if(state.dept==="kho"&&Date.now()-lastHeartbeatAt>60000){
      lastHeartbeatAt=Date.now();
      jobs.push(window.vitotApiFetch("/api/legacy/weigh/heartbeat",{})
        .catch(function(){return null;}));
    }
    return Promise.all(jobs).then(function(res){
      var j=res[0]||{};
      if(j.unchanged){
        firstWeigh=false;
        /* Revision không đổi vẫn phải nhắc loa theo remindMs.
           Trước đây return tại đây nên phiếu đã hiện một lần
           rồi im hẳn, nhất là khi lần đọc đầu bị chặn quyền phát. */
        if(lastTickets.length)announceWeigh(lastTickets);
        return;
      }
      if(j.delta){
        var mergedReq=mergeWeighDelta(lastRequests,j.deltaRequests);
        if(!mergedReq){
          weighSinceToken="";lastRequests=null;weighRev=0;return;
        }
        j=Object.assign({},j,{requests:mergedReq});
        delete j.delta;delete j.deltaRequests;
      }
      if(j.weighRev)weighRev=Number(j.weighRev)||weighRev;
      if(j.weighSince)weighSinceToken=String(j.weighSince);
      if(Array.isArray(j.requests))lastRequests=j.requests;
      remindMs=5000; /* June chốt 21/12: đọc lại mỗi 5 giây */
      if(j.dbReady===false){
        if(firstWeigh)toast("err",
          "Chưa kết nối được dữ liệu cân, báo Admin");
        firstWeigh=false;return;
      }
      if(!Array.isArray(j.requests))return;
      /* Gương/API trả rỗng nhưng đếm hôm nay có phiếu: bỏ rev/token
         tải lại đầy đủ một lượt, không giữ tab 0. */
      if(!j.requests.length&&j.counts&&Number(j.counts.today)>0
          &&!window.__vtWeighEmptyRetry){
        window.__vtWeighEmptyRetry=true;
        weighRev=0;weighSinceToken="";lastRequests=null;
        setTimeout(function(){loadWeigh(true);},50);
        return;
      }
      if(j.requests.length)window.__vtWeighEmptyRetry=false;
      var tickets=mapWeigh(j.requests);
      var sig=JSON.stringify(tickets.map(function(t){
        return [t.id,t.ackBy,t.lines.map(function(l){
          return [l.lineId,l.rawStatus,l.kg,l.photoFileId||l.photoUrl||"",
            l.backupPhotoFileId||"",l.backupPhotoCode||"",
            l.cancelReason||"",l.order||"",l.khoBy||""];})];}));
      lastTickets=tickets;
      announceWeigh(tickets);
      window.__vtWeighNeonLoaded=true;
      /* Nguồn duy nhất Neon Kho: banner và tab/danh sách cùng
         state.weighTickets này, luôn gán lại mỗi lượt tải. */
      state.weighTickets=tickets;
      try{localStorage.setItem(weighCacheKey(),JSON.stringify({at:Date.now(),tickets:tickets}));}catch(e){}
      if(sig!==weighSig||force){
        weighSig=sig;
        state.saleTickets=tickets.map(function(t){
          return {id:t.id,prod:t.prod,status:t.status,khoBy:t.khoBy,
            lines:t.lines.map(function(l){
              return [l.prod,l.st==="da-can"
                ?"Đã cân "+l.kg+" kg":"Chưa cân"];})};});
        if(typeof renderNav==="function")renderNav();
        if(typeof renderPreservingScroll==="function"
            &&!document.querySelector(".modal.open,#modal.open"))
          renderPreservingScroll();
      }
    }).catch(function(){
      /* Lỗi tải phiếu cân: giữ phiếu đang hiện, báo rõ thay vì
         im lặng để tab về 0 tưởng mất dữ liệu. */
      if(!window.__vtWeighErrAt||Date.now()-window.__vtWeighErrAt>60000){
        window.__vtWeighErrAt=Date.now();
        toast("err","Chưa kết nối được dữ liệu cân, báo Admin");}
    }).then(function(){weighBusy=false;
      if(weighAgain){var againForce=weighAgainForce;
        weighAgain=false;weighAgainForce=false;
        return loadWeigh(againForce);}});
  }
  function submitWeigh(btn){
    if(submitBusy)return;
    var lines=[];
    document.querySelectorAll(".weigh-line").forEach(function(le){
      var prodEl=le.querySelector(".weigh-prod,input,select");
      var noteEl=le.querySelector(".weigh-note");
      var name=prodEl?String(prodEl.getAttribute("data-selected")
        ||prodEl.value||"").trim():"";
      if(!name)return;
      lines.push({name:name,
        code:prodEl.getAttribute("data-code")||"",
        sampleCode:prodEl.getAttribute("data-sample-code")
          ||prodEl.getAttribute("data-sample")||"",
        warehouse:prodEl.getAttribute("data-warehouse")||"",
        catalogUnit:prodEl.getAttribute("data-unit")||"",
        photoFileId:prodEl.getAttribute("data-photo-file")||"",
        photoUrl:prodEl.getAttribute("data-photo-url")||"",
        saleNote:noteEl?noteEl.value.trim():""});
    });
    if(!lines.length){
      toast("err","Chọn ít nhất 1 sản phẩm cần cân");return;}
    /* v6.311226.4: giữ mã chống trùng cho cùng nội dung khi gửi
       lại sau mất mạng; đổi sản phẩm/note mới sinh mã mới. */
    var opSig=JSON.stringify(lines);
    if(!submitOpId||submitOpSig!==opSig){
      submitOpSig=opSig;
      submitOpId="weigh-"+Date.now().toString(36)+"-"
        +Math.random().toString(36).slice(2,10);
    }
    submitBusy=true;
    if(btn){btn.disabled=true;
      var lb=btn.querySelector(".btn-label");
      if(lb)lb.textContent="Đang gửi Kho…";}
    window.vitotApiFetch("/api/legacy/weigh",{lines:lines,clientOpId:submitOpId})
      .then(function(j){
        submitOpId="";submitOpSig="";
        toast("ok","Đã gửi phiếu cân "+(j.code||"")
          +" vào Kho · Kho nghe loa báo chờ cân");
        weighSig="";weighRev=0;return loadWeigh();
      })
      .catch(function(e){
        toast("err",e.message||"Chưa gửi được phiếu cân, báo Admin");
      })
      .then(function(){
        submitBusy=false;
        if(btn&&btn.isConnected){btn.disabled=false;
          var lb2=btn.querySelector(".btn-label");
          if(lb2)lb2.textContent="Gửi phiếu cân";}
      });
  }

  /* Chặn ở capture trước handler demo/snapshot. */
  document.addEventListener("click",function(e){
    if(!authed())return;
    var t=e.target;
    var submit=t.closest&&t.closest('[data-act="submit-weigh"]');
    if(submit){
      e.preventDefault();e.stopPropagation();
      e.stopImmediatePropagation();
      submitWeigh(submit);return;
    }
    var readAll=t.closest&&(t.closest("[data-vt-nc-readall]")
      ||t.closest('[data-act="common-notif-readall"]'));
    if(readAll){
      e.preventDefault();e.stopPropagation();
      e.stopImmediatePropagation();
      if(!readAll.disabled)markReadAll();
      return;
    }
    var readOne=t.closest&&(t.closest("[data-vt-nc-read]")
      ||t.closest('[data-act="common-notif-read"]')
      ||t.closest('[data-act="notif-read"]')
      ||t.closest('[data-act="notif-done"]'));
    if(readOne){
      e.preventDefault();e.stopPropagation();
      e.stopImmediatePropagation();
      var list=notifListRef(),item=null;
      var idx=readOne.getAttribute("data-vt-nc-read");
      if(idx!=null)item=list[Number(idx)];
      else{
        var arg=String(readOne.getAttribute("data-arg")||"");
        item=list[Number(arg.split("|").pop())];
      }
      markReadOne(item);return;
    }
    var open=t.closest&&t.closest("[data-vt-nc-open]");
    if(open){
      var it=notifListRef()[Number(
        open.getAttribute("data-vt-nc-open"))];
      if(it&&it.unread)markReadOne(it);
      /* Không chặn: drawer tự đóng và sang màn Thông báo. */
    }
  },true);

  /* Kho cân xong: ghi đúng dòng Neon + ảnh Drive, Sale nhận
     thông báo máy chủ (weighNotify) và poll thấy kg ngay. */
  if(typeof formSaveHook==="function"){
    var origHook=formSaveHook;
    formSaveHook=function(name,arg,v,photoState){
      if(name==="weigh-do"&&arg){
        toast("err","Luồng cân mới: Kho chỉ chụp ảnh cân, Sale nhập kg khi Xác nhận mua — tải lại app");
        return "stop";
        var t=(state.weighTickets||[]).filter(function(x){
          return x.id===arg;})[0];
        if(!t||!t.requestId)return origHook(name,arg,v,photoState);
        var idx=Number(String(v.line||"")
          .replace(/^Dòng (\d+).*/,"$1"))-1;
        var line=t.lines[idx]&&t.lines[idx].st==="cho"
          ?t.lines[idx]
          :t.lines.filter(function(l){return l.st==="cho";})[0];
        if(!line||!line.lineId){
          toast("err","Dòng này không còn chờ cân");return "stop";}
        var kg=Number(String(v.kg||"").replace(",","."));
        if(!(kg>0)){
          toast("err","Chưa quét được số cân, chụp lại ảnh cân");
          return "stop";}
        var fileId=photoState&&photoState.fileId||"";
        var photoUrl=photoState&&(photoState.photoUrl
          ||photoState.url)||"";
        var photoJob=window.vitotLatestPhotoJob
          ?window.vitotLatestPhotoJob("weigh"):null;
        var hasLocalPhoto=!!(photoState&&photoState.done&&photoState.url);
        if(!hasLocalPhoto){
          toast("err","Cần chụp ảnh cân rõ sản phẩm và số cân");
          return "stop";}
        var photoPending=!fileId;
        var machine=window.__vtWeighMachine
          &&Date.now()-window.__vtWeighMachine.at<600000
          ?window.__vtWeighMachine:null;
        window.vitotApiFetch("/api/legacy/weigh/line/weigh",
          {lineId:line.lineId,qty:kg,photoFileId:fileId,
           machineQty:machine?machine.qty:null,
           machineConf:machine?machine.conf:null,
           machineSource:machine?machine.source:"",
           photoUrl:photoPending?"":photoUrl,photoPending:photoPending,
           code:t.id})
          .then(function(){
            if(typeof closeModal==="function")closeModal();
            toast("ok","Đã lưu "+line.prod+" · "
              +String(kg).replace(".",",")+" kg"
              +(photoPending?" · ảnh đang lưu Drive nền"
                :" · đã báo Sale "+t.sale));
            if(photoPending&&photoJob&&photoJob.promise)
              photoJob.promise.catch(function(){
                toast("err","Phiếu cân đã lưu kg, ảnh chưa gắn được Drive · "
                  +"bấm Thử lại ở thẻ ảnh để gắn vào phiếu "+t.id);});
            if(photoPending&&photoJob&&window.vitotPhotoJobDone){
              window.vitotPhotoJobDone(photoJob,function(up){
                window.vitotApiFetch("/api/legacy/weigh/line/photo",
                  {lineId:line.lineId,photoFileId:up.fileId,
                   photoUrl:up.photoUrl,code:t.id})
                .then(function(){toast("ok","Đã gắn ảnh cân vào phiếu "+t.id);
                  weighSig="";weighRev=0;loadWeigh();})
                .catch(function(e){toast("err",
                  "Phiếu cân đã lưu, chưa gắn được ảnh · "
                  +((e&&e.message)||"thử lại ảnh"));});
              });
            }
            weighSig="";weighRev=0;
            return Promise.all([loadWeigh(),loadNotifs()]);
          })
          .catch(function(e){
            toast("err",e.message||"Chưa lưu được kết quả cân");
          });
        return "stop";
      }
      return origHook(name,arg,v,photoState);
    };
  }

  var lastWeighPoll=0;
  function realtimeOn(){
    return typeof window.vitotRealtimeConnected==="function"
      &&window.vitotRealtimeConnected("weigh");
  }
  function tick(){
    if(!authed()||document.hidden)return;
    if(window.vitotInOperatingWindow&&!window.vitotInOperatingWindow())return; /* v97 ngoài giờ không poll cân */
    /* v99: màn cân/Kho 4s giữ loa; màn khác Sale 10s, Admin 20s.
       Realtime (0435 scope weigh) đang nối thì delta tự gọi
       loadWeigh ngay khi phiếu đổi, poll chỉ còn lưới an toàn:
       Kho 30s (vẫn kịp nhịp loa nhắc 30s), Sale 60s, khác 120s.
       Realtime đứt thì tick 4s kế tiếp về nhịp cũ ngay. */
    var onWeigh=/can|kho/.test(String(state.screen||""));
    var gap=onWeigh||state.dept==="kho"?4000
      :state.dept==="sale"?10000:20000;
    /* v40 SSE sống: poll an toàn cân Kho 30->60s, Sale 60->120s
       (delta vẫn gọi ngay, loa local 5s không đổi). SSE đứt
       về nhịp cũ 4/10/20s ở trên. */
    if(realtimeOn())gap=onWeigh||state.dept==="kho"?60000
      :state.dept==="sale"?120000:180000;
    if(Date.now()-lastWeighPoll<gap)return;
    lastWeighPoll=Date.now();loadWeigh();
  }
  var lastStartAt=0;
  function start(){
    if(!authed())return;
    /* focus + visibilitychange thuong ban cung luc: mot luot thoi. */
    if(Date.now()-lastStartAt<30000)return; /* v39 focus dedupe 30s */
    lastStartAt=Date.now();
    loadWeigh();loadNotifs();
  }
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(start);
  setInterval(tick,4000);
  setInterval(function(){
    if(!authed()||document.hidden)return;
    if(window.vitotInOperatingWindow&&!window.vitotInOperatingWindow())return;
    /* Realtime scope notifs đang nối: thông báo mới tự về qua
       delta, poll giãn 30s -> 120s làm lưới an toàn. Đứt
       realtime thì lượt 30s kế tiếp poll như cũ. Lượt loadNotifs
       đích danh (đọc/đã cân xong) không bị giãn này chặn. */
    if(realtimeOn()&&Date.now()-lastNotifAt<120000)return;
    loadNotifs();
  },30000);
  document.addEventListener("visibilitychange",function(){
    if(document.hidden)return;
    var ctx=sharedCtx(false);
    if(ctx&&ctx.state!=="running")ctx.resume().catch(function(){});
    try{if(window.speechSynthesis)window.speechSynthesis.resume();}
    catch(e){}
    syncWakeLock();processSpeechQueue();start();
  });
  window.addEventListener("focus",start);
  /* Loa 5 giây chỉ phát tiếng local từ pendingWeigh đã có,
     tuyệt đối không gọi Neon/POS theo nhịp này. */
  setInterval(function(){
    if(!authed()||document.hidden)return;
    if(window.vitotInOperatingWindow&&!window.vitotInOperatingWindow())return; /* v97 ngoài giờ loa/banner nền dừng */
    speakPending();
  },5000);
  window.vitotLoadWeighNeon=loadWeigh;
  window.vitotLoadNotifsNeon=loadNotifs;
})();
