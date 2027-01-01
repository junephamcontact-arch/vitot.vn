"use strict";
/* ============================================================
   NỀN DEMO 01-admin.html — LÀM TRỐNG DỮ LIỆU MẪU MỘT LẦN (v26)
   Chuẩn chức năng/bảng/form lấy nguyên demo June gửi 22:23
   19/12/2026. Lớp này KHÔNG chặn nút, KHÔNG chặn modal,
   KHÔNG làm trống DOM sau mỗi lần vẽ và KHÔNG chèn panel.
   Chỉ xóa số/tên/dòng mẫu trong bộ nhớ trước khi dữ liệu
   thật đổ vào đúng state/bảng/form demo sẵn có (lớp 0394).
   ============================================================ */
(function(){
  /* v97 June chốt: app chỉ vận hành 08:00–21:00 Asia/Bangkok.
     Ngoài khung người dùng chủ động mở/thao tác vẫn vào được,
     nhưng poll/SSE/loa nền dừng để không kéo Neon/POS thừa.
     __vtFakeNow chỉ để harness kiểm giờ biên. */
  window.vitotInOperatingWindow=function(date){
    try{
      var base=date||(window.__vtFakeNow?new Date(window.__vtFakeNow()):new Date());
      var parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
        hour:"2-digit",minute:"2-digit",hour12:false}).formatToParts(base);
      var g={};parts.forEach(function(x){g[x.type]=x.value;});
      var mins=Number(g.hour)*60+Number(g.minute);
      return mins>=8*60&&mins<21*60;
    }catch(e){return true;}
  };
  /* v21 (June 22/12/2026): một thao tác một lệnh toàn app.
     Lệnh giống hệt đang bay (cùng đường + cùng nội dung) dùng
     chung một lượt gọi: bấm đúp nút ghi, poll chồng delta, hai
     lớp cùng kéo một scope không còn gửi trùng. Lệnh tuần tự
     sau khi lượt trước xong vẫn đi bình thường. opts.noDedupe
     để thoát khi thật sự cần hai lượt song song giống hệt. */
  /* v40 đo hoạt động: header màn/thiết bị/bản cho máy chủ tổng
     hợp theo giờ/bộ phận/nhân viên/màn/thao tác. Chỉ mã màn
     (dept:screen), PC/Mobile, version — không PIN, không nội
     dung form, không mã đơn/khách. */
  window.vitotActivityHeaders=function(){
    var scr="";
    try{
      scr=String((typeof state!=="undefined"&&state.dept)||"")
        +":"+String((typeof state!=="undefined"&&state.screen)||"");
    }catch(e){scr="";}
    scr=scr.replace(/[^a-zA-Z0-9:_-]/g,"").slice(0,80);
    var mobile=false;
    try{mobile=(typeof state!=="undefined"&&state.mobile===true)
      ||window.innerWidth<=767;}catch(e){}
    return {"x-vh-screen":scr||"unknown",
      "x-vh-device":mobile?"Mobile":"PC",
      "x-vh-version":String(window.VITOT_APP_VERSION||"")
        .replace(/[^a-zA-Z0-9._-]/g,"").slice(0,32)};
  };
  var apiInFlight={};
  window.vitotApiFetch=function(path,body,opts){
    opts=opts||{};
    var dedupeKey=opts.noDedupe?null:(body?"POST ":"GET ")+path
      +(body?" "+JSON.stringify(body):"");
    if(dedupeKey&&apiInFlight[dedupeKey])return apiInFlight[dedupeKey];
    var job=vitotApiFetchOnce(path,body,opts);
    if(dedupeKey){
      apiInFlight[dedupeKey]=job;
      var clear=function(){if(apiInFlight[dedupeKey]===job)delete apiInFlight[dedupeKey];};
      job.then(clear,clear);
    }
    return job;
  };
  function vitotApiFetchOnce(path,body,opts){
    opts=opts||{};
    var timeout=opts.timeout||20000;
    /* v106: GET nặng lỗi không tự retry nhân đôi lượt đọc lớn;
       endpoint nhỏ giữ retry một lần như cũ. */
    var heavy106=/^\/api\/(data|workflow)(\?|$)|^\/api\/legacy\/(hrm|kho\/(inventory|slips)|ship-pos\/(ship-history|my-today)|vandon\/(detail|overview))/.test(path);
    var tries=body||heavy106?1:2;
    function once(n){
      var ctl=(typeof AbortController!=="undefined")?new AbortController():null;
      var timer=ctl?setTimeout(function(){ctl.abort();},timeout):null;
      return fetch(path,{method:body?"POST":"GET",credentials:"same-origin",
        /* v50: server bắt x-vitot-request cho ghi Cài đặt/kết nối,
           client chưa từng gửi nên lưu Bảo mật explicit luôn 403. */
        headers:Object.assign({"x-vitot-request":"1","x-vitot-gateway-retry":"0"},
          window.vitotActivityHeaders(),
          body?{"Content-Type":"application/json"}:{},opts.headers||{}),
        body:body?JSON.stringify(body):undefined,
        signal:ctl?ctl.signal:undefined})
        .then(function(r){
          if(timer)clearTimeout(timer);
          return r.json().catch(function(){return {};}).then(function(j){
            if(!r.ok||j.ok===false){
              /* v88: chặn câu cũ từ máy chủ/đệm bản trước ở một cổng,
                 đổi theo trạng thái POS thật trong body lỗi. */
              var errPos88=j.posStatus!=null?Number(j.posStatus)
                :(typeof j.status==="number"&&j.status<100?j.status:null);
              var errText=String(j.error||("Máy chủ trả lỗi "+r.status));
              if(errText==="Trạng thái không đúng, liên hệ Kho."
                  ||errText==="Liên hệ Kho chuyển trạng thái để xác nhận.")
                errText=errPos88===8?"Chờ đóng hàng."
                  :errPos88===2?"Đơn không còn ở Đơn chờ lấy."
                  :"Liên hệ Kho chuyển trạng thái Đã gửi hàng.";
              var e=new Error(errText);
              e.status=r.status; e.httpStatus=r.status; e.code=j.code; e.body=j;
              /* v87: e.status là HTTP (409...), trạng thái POS nằm
                 ở posStatus/status nhỏ trong body. Tách rõ để client
                 không sinh thông báo trạng thái sai. */
              e.posStatus=j.posStatus!=null?Number(j.posStatus)
                :(typeof j.status==="number"&&j.status<100?j.status:null);
              if(r.status===401&&document.body.classList.contains("authed")
                  &&typeof window.vitotSessionExpired==="function")
                window.vitotSessionExpired(j.error);
              throw e;
            }
            return j;
          });
        })
        .catch(function(e){
          if(timer)clearTimeout(timer);
          var retryable=!body&&n<tries&&(!e.status||e.status>=500);
          if(retryable)return new Promise(function(res){setTimeout(res,600);})
            .then(function(){return once(n+1);});
          if(e&&e.name==="AbortError")
            throw new Error("Nguồn dữ liệu trả lời quá chậm, đã dừng chờ sau "
              +Math.round(timeout/1000)+" giây.");
          throw e;
        });
    }
    return once(1);
  };
  var authWaiters=[];
  window.vitotWhenAuthed=function(fn){
    if(document.body.classList.contains("authed")){fn();return;}
    if(authWaiters.indexOf(fn)>=0)return;
    authWaiters.push(fn);
    var started=Date.now();
    (function poll(){
      if(document.body.classList.contains("authed")){
        var list=authWaiters.slice();authWaiters=[];
        list.forEach(function(f){try{f();}catch(e){}});
        return;
      }
      if(Date.now()-started<20000)setTimeout(poll,150);
      else authWaiters=[];
    })();
  };
  function blankScreenDef(sc){
    if(!sc||typeof sc!=="object")return sc;
    sc.src="none";
    if(sc.sub!=null)sc.sub="Chưa kết nối dữ liệu";
    if(sc.hero)sc.hero=[sc.hero[0],"—","Chưa kết nối dữ liệu"];
    if(sc.kpis)sc.kpis=sc.kpis.map(function(k){
      var c=k.slice(); c[2]="—"; c[3]="Chưa kết nối"; if(c.length>6)c[6]="";
      return c;
    });
    sc.attention=[]; sc.insight=[]; sc.items=[];
    if(sc.panels)sc.panels=sc.panels.map(function(p){
      var c=p.slice(); c[3]=[]; return c;
    });
    if(sc.filters)sc.filters=sc.filters.map(function(f){
      var c=f.slice();
      c[1]=String(c[1]).replace(/\s*\(\d+\)\s*$/,"");
      return c;
    });
    return sc;
  }
  var KEEP_STATE={
    dept:1,screen:1,mobile:1,navOpen:1,navLabels:1,shipTab:1,rulesDept:1,
    wsDept:1,wsWeekOffset:1,wsCalYear:1,wsCalMonth:1,ktWeekDept:1,
    calYear:1,calMonth:1,departments:1,settings:1,khoSettings:1,
    kpiPlan:1,ktPayCfg:1,ktPayroll:1,dataPeriod:1,partnerFrom:1,partnerTo:1
  };
  function blankStateOnce(){
    try{
      Object.keys(DEPTS).forEach(function(k){
        var d=DEPTS[k];
        d.user=d.name; d.role=d.name;
        d.initial=(d.name||"V").charAt(0).toUpperCase();
        (d.groups||[]).forEach(function(g){
          (g[1]||[]).forEach(function(it){ if(it.length>3)it[3]=0; });
        });
        (d.tabs||[]).forEach(function(t){ if(t.length>3)t[3]=0; });
      });
    }catch(e){}
    try{ Object.keys(S).forEach(function(k){ blankScreenDef(S[k]); }); }catch(e){}
    try{
      Object.keys(state).forEach(function(k){
        if(KEEP_STATE[k])return;
        var v=state[k];
        if(Array.isArray(v))state[k]=[];
        else if(v&&typeof v==="object")state[k]={};
        else if(typeof v==="number")state[k]=0;
        else if(typeof v==="boolean")state[k]=false;
      });
      state.navLabels={}; state.notifUnread=0; state.settingsDraft=null;
      state.shipMon={query:"",ship:"all",period:"today",range:""};
      state.shipMonDetail=null; state.shipItemsOpen={};
      state.recon={by:"",closed:false,closedBy:"",slipId:"",
        matchedCount:0,matched:[],mismatch:[]};
      state.myReports={}; state.locAsk={}; state.partnerOpen="";
      state.saleWeek={rev:0,orders:0,lead:0,newOrders:0};
      state.saleWeekPrev={rev:0,orders:0,lead:0,newOrders:0};
      try{ state.salePeople=[{name:MY_SALE,workHours:"",mode:"",
        today:{orders:0,lead:0,newOrders:0,rev:0,reported:false,
          reportTime:"",note:"",edited:""},
        month:{orders:0,lead:0,newOrders:0,rev:0,revTarget:0,
          ordersTarget:0,profit:0,profitTarget:0},
        attitude:[0,0,0,0],attitudeBy:"",errors:[],review:null}];
      }catch(e){}
      state.spRecon=[{id:"ds0",day:"",rev:0,fee:0,shipFee:0,returns:0,
        real:0,st:"Chưa có dữ liệu sàn",tone:"grey",cat:"cho"}];
      state.attendanceIn=false; state.checkedOut=false;
      var bp0={}; new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).forEach(function(x){bp0[x.type]=x.value;});
      state.calYear=Number(bp0.year); state.calMonth=Number(bp0.month)-1;
      state.wsCalYear=state.calYear; state.wsCalMonth=state.calMonth;
      state.wsWeekOffset=0; if(!state.wsDept)state.wsDept="all";
      var iso=bp0.year+"-"+bp0.month+"-"+bp0.day;
      state.partnerFrom=iso; state.partnerTo=iso;
      if(state.ktPayroll){
        state.ktPayroll.locked=false; state.ktPayroll.lockedBy="";
        state.ktPayroll.lockedAt=""; state.ktPayroll.history=[];
      }
    }catch(e){}
    try{ if(typeof SNAP!=="undefined")Object.keys(SNAP).forEach(function(k){
      SNAP[k]=(k==="label")?"Chưa kết nối dữ liệu":0;
    }); }catch(e){}
    try{ SALE9.length=0; }catch(e){}
    try{ SHIP5.length=0; }catch(e){}
    try{ KHO_STAFF.length=0; }catch(e){}
    try{ ORDER_CUSTOMERS.length=0; ORDER_ADDRESSES.length=0;
      ORDER_PRODUCTS.length=0; ORDER_NOTES.length=0; }catch(e){}
    try{ PARTNERS_TODAY.length=0; }catch(e){}
    try{ SHIP_MON_BASE.forEach(function(x){
      Object.keys(x).forEach(function(k){
        if(typeof x[k]==="number")x[k]=0;
      });
    }); }catch(e){}
    try{ LK_EXCEPTIONS.length=0; }catch(e){}
    try{ DATA_SHEETS.length=0; DATA_CALLS.length=0; }catch(e){}
    try{ Object.keys(REV3_DAYS).forEach(function(k){delete REV3_DAYS[k];}); }catch(e){}
    try{ var bp={}; new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).forEach(function(x){bp[x.type]=x.value;});
      WS_TODAY=new Date(Number(bp.year),Number(bp.month)-1,Number(bp.day)); }catch(e){}
    try{ cfgOn=false; document.body.classList.remove("cfg-on"); }catch(e){}
  }
  blankStateOnce();
  try{ var bar=document.getElementById("cfgBar"); if(bar)bar.remove(); }catch(e){}
  var origRenderScreen=renderScreen;
  var lastGoodRender={key:"",html:""};
  renderScreen=function(opts){
    try{
      var out=origRenderScreen(opts);
      if(content&&content.innerHTML)
        lastGoodRender={key:state.dept+":"+state.screen,
          html:content.innerHTML};
      return out;
    }
    catch(e){
      if(window.console)console.error("renderScreen",state.dept,state.screen,e);
      /* Lỗi vẽ lại không xóa màn đang tốt của cùng màn hình. */
      if(lastGoodRender.html
          &&lastGoodRender.key===state.dept+":"+state.screen){
        content.innerHTML=lastGoodRender.html;
        return undefined;
      }
      var d=DEPTS[state.dept]||{}, title="Chưa có dữ liệu";
      try{
        var def=S[(state.dept==="giamdoc"?"admin":state.dept)+":"+state.screen];
        if(def&&def.title)title=def.title;
      }catch(_){}
      content.innerHTML='<div class="page-head"><div><div class="crumb"><b>'
        +esc(d.label||d.name||state.dept)+'</b> › '+esc(title)+'</div>'
        +'<h1>'+esc(title)+'</h1><div class="sub">Chưa kết nối dữ liệu</div></div></div>'
        +'<div class="empty"><b>Chưa có dữ liệu</b>'
        +'<p>Màn này chưa có dữ liệu thật để hiển thị.</p></div>';
      return undefined;
    }
  };
  window.renderScreen=renderScreen;
  window.VITOT_DATA_CONNECTED=false;
})();
