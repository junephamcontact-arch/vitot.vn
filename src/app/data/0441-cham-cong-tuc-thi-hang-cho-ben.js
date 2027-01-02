"use strict";
/* v2.201226.34 — VÀO/RA CA TỨC THÌ + HÀNG CHỜ BỀN
   June 20/12/2026: Phạm Nhật vào ca phản hồi rất chậm, ra ca
   báo máy chủ lỗi 502.
   Nguyên nhân client: chờ GPS tối đa 4 giây mới gửi, không hiện
   kết quả ngay, lỗi mạng/502 là mất lượt chấm.
   Nay: bấm là hiện giờ vào/ra ngay, ghi hàng chờ bền trên máy
   (localStorage theo tài khoản) rồi gửi nền; GPS chỉ chờ tối đa
   800ms (ưu tiên vị trí đệm); mất mạng/502 tự gửi lại giãn dần
   với đúng giờ bấm gốc, máy chủ nhận trùng là thành công. */
(function(){
  var KEY="vtPunchQueueV1";
  var flushing=false, flushTimer=null;
  function me(){return window.VITOT_AUTH_USER||{};}
  function pad(n){return String(n).padStart(2,"0");}
  function nowParts(){
    try{
      var p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Bangkok",
        year:"numeric",month:"2-digit",day:"2-digit",
        hour:"2-digit",minute:"2-digit",hour12:false})
        .formatToParts(new Date()),o={};
      p.forEach(function(x){o[x.type]=x.value;});
      return {date:o.year+"-"+o.month+"-"+o.day,
        hm:pad(Number(o.hour)%24)+":"+o.minute};
    }catch(e){
      var d=new Date();
      return {date:d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()),
        hm:pad(d.getHours())+":"+pad(d.getMinutes())};
    }
  }
  function loadQ(){
    try{var q=JSON.parse(localStorage.getItem(KEY)||"[]");
      return Array.isArray(q)?q:[];}catch(e){return [];}
  }
  function saveQ(q){
    try{localStorage.setItem(KEY,JSON.stringify(q.slice(-20)));}catch(e){}
  }
  function applyOptimistic(item){
    var name=item.user; if(!name)return;
    try{
      state.attendanceToday=state.attendanceToday||{};
      var rec=state.attendanceToday[name]||{mode:"",in:"",out:"",flag:""};
      if(item.action==="in"){rec.in=rec.in||item.hm;}
      else{rec.out=item.hm;}
      state.attendanceToday[name]=rec;
      var dept=(me().dept==="giamdoc"?"admin":me().dept)||"sale";
      var key=dept+"|"+name;
      state.commonAttIn=state.commonAttIn||{};
      state.commonAttOut=state.commonAttOut||{};
      if(item.action==="in")state.commonAttIn[key]=rec.in;
      else state.commonAttOut[key]=item.hm;
      if(name===me().name){
        state.attendanceIn=!!(rec.in&&!rec.out);
        state.checkedOut=!!rec.out;
        var hist=Array.isArray(state.myAttendanceHistory)
          ?state.myAttendanceHistory:[];
        var dmy=item.date.split("-").reverse().join("/");
        var row=hist.filter(function(r){return r.day===dmy;})[0];
        if(!row){row={day:dmy,mode:rec.mode||"",in:"",out:"",
          hours:"—",badge:"Đang làm"};hist.unshift(row);}
        if(item.action==="in")row.in=rec.in; else row.out=item.hm;
        row.badge=row.in&&row.out?"Đủ giờ":"Đang làm";
        state.myAttendanceHistory=hist;
      }
    }catch(e){}
    if(typeof renderScreen==="function")renderScreen({preserve:true});
  }
  function geoFast(){
    return new Promise(function(resolve){
      if(!navigator.geolocation){resolve(null);return;}
      var done=false;
      var finish=function(g){if(!done){done=true;resolve(g);}};
      setTimeout(function(){finish({status:"timeout"});},800);
      try{
        navigator.geolocation.getCurrentPosition(function(pos){
          finish({status:"ok",lat:pos.coords.latitude,
            lng:pos.coords.longitude,accuracy:pos.coords.accuracy});
        },function(){finish({status:"denied"});},
        {timeout:800,maximumAge:120000});
      }catch(e){finish({status:"unavailable"});}
    });
  }
  function scheduleFlush(delay){
    if(flushTimer)clearTimeout(flushTimer);
    flushTimer=setTimeout(function(){flushTimer=null;flush();},delay||0);
  }
  function flush(){
    if(flushing)return;
    var q=loadQ(), name=me().name;
    var item=q.filter(function(x){return x.user===name;})[0];
    if(!item||!window.vitotApiFetch)return;
    flushing=true;
    var send=function(){
      window.vitotApiFetch("/api/legacy/attendance",{
        action:item.action,deviceId:item.deviceId||"",
        geo:item.geo||null,clientDate:item.date,clientHm:item.hm,
        clientPunchId:item.id
      }).then(function(j){
        var q2=loadQ().filter(function(x){return x.id!==item.id;});
        saveQ(q2); flushing=false;
        if(j&&j.today){
          item.hm=(item.action==="in"?j.today.in:j.today.out)||item.hm;
          applyOptimistic(item);
        }
        if(q2.some(function(x){return x.user===name;}))scheduleFlush(0);
      }).catch(function(e){
        flushing=false;
        var status=Number(e&&e.status)||0;
        var msg=String((e&&e.message)||e||"");
        var definitive=status>=400&&status<500&&status!==408&&status!==429;
        if(definitive){
          saveQ(loadQ().filter(function(x){return x.id!==item.id;}));
          if(typeof toast==="function")toast("err",
            (item.action==="in"?"Chưa vào ca được: ":"Chưa ra ca được: ")+msg);
          if(window.vitotFillScreenData)window.vitotFillScreenData();
          return;
        }
        /* Mất mạng/502: giữ nguyên lượt chấm trong hàng chờ bền,
           tự gửi lại giãn dần, không báo lỗi làm nhân viên bấm lại. */
        var q3=loadQ();
        q3.forEach(function(x){if(x.id===item.id)x.attempts=(x.attempts||0)+1;});
        saveQ(q3);
        var att=q3.filter(function(x){return x.id===item.id;})[0];
        var wait=Math.min(60000,2000*Math.pow(2,Math.min(5,(att&&att.attempts)||1)));
        scheduleFlush(wait);
      });
    };
    if(item.geo===undefined){
      geoFast().then(function(g){
        item.geo=g;
        var q2=loadQ();
        q2.forEach(function(x){if(x.id===item.id)x.geo=g;});
        saveQ(q2); send();
      });
    }else send();
  }
  function punch(action){
    var user=me(), name=user.name;
    if(!name)return;
    var t=nowParts();
    var q=loadQ();
    var dup=q.filter(function(x){
      return x.user===name&&x.date===t.date&&x.action===action;})[0];
    if(dup){applyOptimistic(dup);scheduleFlush(0);return;}
    var rec=(state.attendanceToday||{})[name]||{};
    if(action==="in"&&rec.in){
      if(typeof toast==="function")toast("ok","Đã vào ca "+rec.in);return;}
    if(action==="out"&&rec.out){
      if(typeof toast==="function")toast("ok","Đã ra ca "+rec.out);return;}
    /* v6.020127.84 (June 18:05 02/01/2027 Sale không thoát ca):
       state máy này thiếu giờ Vào (đệm dữ liệu cũ/chưa nạp) không
       được chặn Ra ca. Luôn xếp hàng gửi máy chủ ghi giờ Ra thật;
       thiếu giờ Vào máy chủ đánh dấu để HCNS/Admin bổ sung,
       không bịa giờ Vào, giờ công vẫn 0 tới khi đủ cặp. */
    var item={id:"p"+Date.now().toString(36)
        +Math.random().toString(36).slice(2,8),
      user:name,action:action,date:t.date,hm:t.hm,
      deviceId:(function(){try{
        return localStorage.getItem("vtDeviceId")||"";}catch(e){return "";}})(),
      attempts:0,createdAt:Date.now()};
    q.push(item); saveQ(q);
    applyOptimistic(item);
    if(typeof toast==="function")toast("ok",
      (action==="in"?"Đã vào ca ":"Đã ra ca ")+t.hm);
    scheduleFlush(0);
  }
  if(typeof window.handleAct==="function"&&!window.__vtPunchFastWrapped){
    window.__vtPunchFastWrapped=true;
    var origAct=window.handleAct;
    window.handleAct=function(kind,arg,label,el){
      if(kind==="check-in"||kind==="common-att-in"){punch("in");return;}
      if(kind==="check-out"||kind==="common-att-out"){punch("out");return;}
      return origAct(kind,arg,label,el);
    };
    try{handleAct=window.handleAct;}catch(e){}
  }
  window.addEventListener("online",function(){scheduleFlush(0);});
  /* Vào app/tải lại: hiện lại lượt đang chờ và gửi tiếp. */
  var tries=0;
  var boot=setInterval(function(){
    tries++;
    if(me().name){
      loadQ().filter(function(x){return x.user===me().name;})
        .forEach(applyOptimistic);
      scheduleFlush(0);
      clearInterval(boot);
    }else if(tries>40)clearInterval(boot);
  },500);
  window.__vtPunchQueue={load:loadQ,flush:flush,punch:punch};
})();
