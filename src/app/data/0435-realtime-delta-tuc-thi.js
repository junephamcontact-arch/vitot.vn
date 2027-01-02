"use strict";
/* Realtime delta tức thì (client): một EventSource duy nhất tới
   /api/realtime/events. Máy chủ chỉ báo SCOPE nào vừa đổi; client
   gọi đúng hook refresh sẵn có của scope đó — không tải lại
   trang, không vitotReloadData toàn bộ, không vẽ lại màn hình
   ngoài phần hook tự vẽ giữ cuộn.
   - Gộp (debounce) nhiều delta trong 300ms thành một lượt/scope;
     scope đang refresh mà có delta mới thì chạy lại đúng một
     lượt sau khi lượt hiện tại xong.
   - Tab ẩn: giữ kết nối, xếp hàng scope, không gọi API; hiện
     lại tab mới flush một lượt.
   - SSE đứt: nối lại giãn dần 1s→30s; trong lúc đứt, poll dự
     phòng giãn dần 15s→120s chỉ các scope liên quan tới bộ
     phận/màn đang xem. Nối lại được thì so rev trong hello
     (nếu máy chủ gửi) để chỉ refresh scope đã đổi lúc đứt;
     không có rev thì refresh các scope liên quan một lượt. */
(function(){
  var URL="/api/realtime/events";
  var DEBOUNCE_MS=300,RETRY_MIN=1000,RETRY_MAX=30000;
  var POLL_MIN=15000,POLL_MAX=120000;
  var SCOPES=["weigh","notifs","kho","kho-config","promos","schedule",
    "attendance","default-shifts","runtime","ship-monitor",
    "sale","people","workflow","cod","connections"];
  var ALIAS={
    weigh:"weigh",weighing:"weigh","phieu-can":"weigh",
    "weigh-tickets":"weigh","can-hang":"weigh",
    notif:"notifs",notifs:"notifs",notification:"notifs",
    notifications:"notifs",messages:"notifs","thong-bao":"notifs",
    kho:"kho",warehouse:"kho",inventory:"kho",stock:"kho",
    slips:"kho","kho-slips":"kho","ton-kho":"kho",
    /* v2.221226.5: cấu hình Kho scope hẹp riêng. */
    "kho-config":"kho-config","kho-cau-hinh":"kho-config",
    "unit-thresholds":"kho-config",thresholds:"kho-config",
    warehouses:"kho-config",units:"kho-config",
    "units-config":"kho-config",catalog:"kho-config",
    promo:"promos",promos:"promos","sale-promos":"promos",
    "chuong-trinh":"promos","chuong-trinh-sale":"promos",
    schedule:"schedule",sched:"schedule",
    "schedule-policy":"schedule",lich:"schedule",
    "dang-ki-lich":"schedule",
    attendance:"attendance",att:"attendance",
    "cham-cong":"attendance",working:"attendance",
    "working-attendance":"attendance",
    "default-shifts":"default-shifts",
    "default-shift":"default-shifts",
    "staff-shifts":"default-shifts",
    "hinh-thuc-mac-dinh":"default-shifts",
    runtime:"runtime","runtime-policy":"runtime",
    policy:"runtime","cai-dat":"runtime",settings:"runtime",
    "ship-monitor":"ship-monitor",shipmonitor:"ship-monitor",
    "ship-mon":"ship-monitor","giam-sat-ship":"ship-monitor",
    "ship-stats":"ship-monitor",vandon:"ship-monitor",
    "ship-orders":"ship-monitor",orders:"ship-monitor",
    "legacy-messages":"notifs",sale:"sale",cod:"cod",
    connections:"connections",
    "hr-staff":"people","hr-contract":"people",
    "hr-payroll":"people",people:"people",staff:"people",
    "shared-state":"workflow",record:"workflow",
    proposal:"workflow",improvement:"workflow",
    leave:"people",photo:"notifs",shopee:"workflow"
  };
  var es=null,connected=false,everConnected=false,closedByUs=false;
  var retryMs=RETRY_MIN,reconnectTimer=null;
  var pollMs=POLL_MIN,pollTimer=null,downSince=0;
  var pending={},inFlight={},again={},flushTimer=null;
  var lastRev={},helloSeen=false,userKey="",sawHeartbeat=false;
  var lastSeq=0;
  var diag={connected:false,lastEventAt:0,lastScope:"",
    refreshes:{},reconnects:0,fallbackPolls:0,queued:[]};
  window.__vtRealtimeDiag=diag;

  function authed(){
    return document.body
      &&document.body.classList.contains("authed");
  }
  function dept(){
    try{return String((typeof state!=="undefined"&&state.dept)
      ||(window.VITOT_AUTH_USER||{}).dept||"");}catch(e){return "";}
  }
  function screen(){
    try{return String((typeof state!=="undefined"
      &&state.screen)||"");}catch(e){return "";}
  }
  function curUserKey(){
    var u=window.VITOT_AUTH_USER||{};
    return String(u.id||u.name||"")+"|"+String(u.dept||dept());
  }
  function normScope(raw){
    if(raw==null)return "";
    var s=String(raw).trim().toLowerCase()
      .replace(/[\s_]+/g,"-");
    if(s==="all"||s==="*"||s==="full")return "all";
    return ALIAS[s]||"";
  }
  /* Scope liên quan tới người/màn hiện tại — dùng cho poll dự
     phòng và lượt bù sau khi nối lại, để không kéo dữ liệu của
     bộ phận khác. Delta đích danh từ máy chủ thì luôn chạy
     (hook tự chặn theo quyền), trừ giám sát Ship nặng 4 API
     nên chỉ chạy khi đang mở màn giám sát. */
  function relevant(scope){
    var d=dept(),sc=screen();
    if(scope==="notifs"||scope==="runtime")return true;
    /* 28/12: delta lịch tới mọi bộ phận (Admin<->Sale), nhưng
       chỉ màn lịch/chấm công hoặc vai trò quản lí/Sale mới kéo
       dữ liệu; bộ phận khác ở màn khác không tốn đường truyền,
       vào màn lịch sẽ nạp tươi. */ 
    if(scope==="schedule")
      return ["sale","admin","giamdoc","hcns","quantri"].indexOf(d)>=0
        ||/lich|cham-cong/.test(sc);
    if(scope==="weigh")
      return ["sale","kho","admin","giamdoc","quantri"]
        .indexOf(d)>=0;
    if(scope==="kho"||scope==="kho-config")
      return ["kho","admin","giamdoc","quantri"].indexOf(d)>=0
        ||/kho/.test(sc);
    if(scope==="promos")
      return sc==="chuong-trinh"||sc==="chuong-trinh-sale"
        ||["sale","admin","giamdoc","quantri"].indexOf(d)>=0;
    if(scope==="sale")
      return ["sale","admin","giamdoc","quantri"].indexOf(d)>=0;
    if(scope==="people")
      return ["admin","giamdoc","hcns","quantri","ketoan",
        "ketoan-th"].indexOf(d)>=0||/luong|nhan-su/.test(sc);
    if(scope==="cod")
      return ["admin","giamdoc","quantri","thungan","ketoan",
        "ketoan-th","vandon","ship"].indexOf(d)>=0
        ||/cod|doi-soat|thu-ngan|ke-toan/.test(sc);
    if(scope==="connections")
      return ["admin","giamdoc","quantri"].indexOf(d)>=0;
    if(scope==="workflow")return true;
    if(scope==="attendance")
      return ["admin","giamdoc","hcns","quantri"].indexOf(d)>=0
        ||/cham-cong|lich/.test(sc)
        ||!!document.querySelector("[data-vt-working-att]");
    if(scope==="default-shifts")
      return ["admin","giamdoc","hcns","quantri"].indexOf(d)>=0
        ||/lich|cham-cong/.test(sc)
        ||!!document.querySelector("[data-vt-default-shift]");
    if(scope==="ship-monitor")
      return sc==="giam-sat-ship"||sc==="van-don-giam-sat"
        ||(["vandon","ship","admin","giamdoc","quantri"]
          .indexOf(d)>=0&&/giam-sat|van-don|ship/.test(sc));
    return false;
  }
  /* v40 khóa màn scope nặng: promos/security/connections/cod/
     people/db.sale chỉ nạp khi đang đúng màn; ngoài màn đánh
     dấu bẩn, vào màn nạp một lượt (force qua TTL vì đã bẩn).
     Cân/thông báo/lịch/chấm công giữ đường riêng ở dưới. */
  var dirty={},dirtySecurity=false;
  function onScopeScreen(scope){
    var sc=screen(),d=dept();
    if(scope==="promos")
      return sc==="chuong-trinh"||sc==="chuong-trinh-sale";
    if(scope==="connections")
      return /ket-noi|cai-dat/.test(sc);
    if(scope==="cod")
      return /cod|doi-soat|thu-ngan|ke-toan|tong-quan-dvvc/.test(sc);
    if(scope==="people")
      return /nhan-su|luong|hop-dong|nghi-phep|cham-cong|lich|nhan-vien|theo-doi|ca-chuan|danh-gia|loi-phat/.test(sc);
    if(scope==="sale")
      return /kd-sale|bao-cao-sale|tong-quan-sale|lich-sale|ke-hoach-kpi|bo-phan-sale|chuong-trinh/.test(sc)
        ||(d==="sale"&&sc==="trang-chu");
    return true;
  }
  var SCREEN_LOCKED={promos:1,connections:1,cod:1,people:1,sale:1};
  function flushDirty(){
    if(!authed()||document.hidden)return;
    Object.keys(dirty).forEach(function(scope){
      if(onScopeScreen(scope)){delete dirty[scope];queue(scope,true);}
    });
    if(dirtySecurity&&/cai-dat/.test(screen())){
      dirtySecurity=false;
      if(typeof window.vitotLoadSettingsSecurity==="function")
        window.vitotLoadSettingsSecurity(true);
    }
  }
  function khoSummaryJob(){
    /* v31: delta đổi 1 phiếu/tồn/ngưỡng/đề xuất phải cập nhật
       mọi màn — summary một nguồn/một mốc vẽ lại thẻ, khối
       lượng việc, Admin home, sổ Kho. */
    return typeof window.vitotKhoSummaryRefresh==="function"
      ?Promise.resolve(window.vitotKhoSummaryRefresh(true))
      :Promise.resolve();
  }
  function callHook(scope,fromDirty){
    var fn=null,arg;
    if(scope==="weigh"){
      var wjobs=[];
      if(typeof window.vitotLoadWeighNeon==="function")
        wjobs.push(Promise.resolve(window.vitotLoadWeighNeon()));
      wjobs.push(khoSummaryJob());
      /* Xác nhận mua tạo phiếu xuất XH: màn Kho đang mở phải
         nạp lại phiếu để thẻ Xuất hàng không đứng số cũ. */
      if(["trang-chu","xuat-hang","nhap-hang","lich-su-phieu"]
          .indexOf(String(state.screen||""))>=0
          &&typeof window.vitotReloadKhoSlips==="function")
        wjobs.push(Promise.resolve(window.vitotReloadKhoSlips()));
      return Promise.all(wjobs);
    }
    else if(scope==="notifs"){
      /* v40 notifs non-force: TTL 15s trong 0404 chặn cụm delta. */
      fn=window.vitotLoadNotifsNeon;arg=false;}
    else if(scope==="kho"){
      /* v2.221226.5: phiếu/tồn đổi chỉ nạp tồn+phiếu, không kéo
         thêm cấu hình ĐVT/kho/ngưỡng. */
      var kjobs=[khoSummaryJob()];
      if(typeof window.vitotReloadKhoStandard==="function")
        kjobs.push(Promise.resolve(window.vitotReloadKhoStandard()));
      /* v39: tồn 451 chỉ nạp khi đang xem màn tồn/trang chủ/sổ
         Kho (trước kéo phân trang tồn lần 2 mỗi delta ở mọi màn);
         đề xuất chỉ màn đề xuất/trang chủ. Vào màn có lượt nạp
         riêng nên số không cũ. */
      var ksc=String(state.screen||"");
      if(["tra-cuu-ton","trang-chu","kho-so"].indexOf(ksc)>=0
          &&typeof window.vitot451ReloadInventory==="function")
        kjobs.push(Promise.resolve(window.vitot451ReloadInventory()));
      if(["de-xuat-nhap","trang-chu"].indexOf(ksc)>=0
          &&typeof window.vitot451ReloadProposals==="function")
        kjobs.push(Promise.resolve(window.vitot451ReloadProposals()));
      return Promise.all(kjobs);
    }
    else if(scope==="kho-config"){
      /* Ngưỡng/thêm kho/ĐVT đổi: chỉ nạp cấu hình + ngưỡng +
         danh sách kho/ĐVT của form, KHÔNG kéo tồn+phiếu. */
      var cjobs=[khoSummaryJob()];
      if(typeof window.vitotLoadKhoConfig==="function")
        cjobs.push(window.vitotLoadKhoConfig(true));
      if(typeof window.vitot451ReloadThresholds==="function")
        cjobs.push(window.vitot451ReloadThresholds());
      if(typeof window.vitot450RefreshKhoConfig==="function")
        cjobs.push(window.vitot450RefreshKhoConfig());
      return Promise.all(cjobs);
    }
    else if(scope==="promos"){fn=window.vitotLoadPromos;arg=!!fromDirty;}
    else if(scope==="schedule"){
      /* v72: chính sách + lịch + OT chạy song song nền, không
         cộng dồn thời gian chờ; render gộp ở lớp chống nháy. */
      var sjobs=[];
      if(typeof window.vitotLoadSchedulePolicy==="function")
        sjobs.push(Promise.resolve(window.vitotLoadSchedulePolicy(true)));
      if(typeof window.vitotReloadData==="function")
        sjobs.push(Promise.resolve(window.vitotReloadData("schedule")));
      if(typeof window.vitotReloadSaleStandard==="function")
        sjobs.push(Promise.resolve(window.vitotReloadSaleStandard()));
      return Promise.all(sjobs);}
    else if(scope==="attendance"){
      fn=window.vitotReloadWorkingAttendance;}
    else if(scope==="default-shifts"){
      fn=window.vitotReloadDefaultShifts;}
    else if(scope==="runtime"){
      /* Scope settings của máy chủ: chính sách vận hành áp
         ngay; khối Bảo mật chỉ nạp lại khi đang ở màn Cài
         đặt (hook tự chặn). */
      var rjobs=[];
      if(typeof window.vitotReloadRuntimePolicy==="function")
        rjobs.push(window.vitotReloadRuntimePolicy());
      /* Bảo mật chỉ màn Cài đặt; ngoài màn đánh dấu bẩn. */
      if(/cai-dat/.test(screen())
          &&typeof window.vitotLoadSettingsSecurity==="function")
        rjobs.push(window.vitotLoadSettingsSecurity(!!fromDirty));
      else dirtySecurity=true;
      return Promise.all(rjobs);
    }
    else if(scope==="sale"){
      var saleJobs=[];
      if(typeof window.vitotReloadSaleStandard==="function")
        saleJobs.push(Promise.resolve(window.vitotReloadSaleStandard()));
      if(typeof window.vitotReloadData==="function")
        saleJobs.push(Promise.resolve(window.vitotReloadData("sale")));
      return Promise.all(saleJobs);}
    else if(scope==="cod"||scope==="connections"){
      if(scope==="connections"
          &&typeof window.vitotReloadConnections==="function")
        return Promise.resolve(
          window.vitotReloadConnections(!!fromDirty));
      return typeof window.vitotReloadData==="function"
        ?Promise.resolve(window.vitotReloadData(scope))
        :Promise.resolve();}
    else if(scope==="people"||scope==="workflow"){
      var pjobs=[];
      if(typeof window.vitotReloadData==="function")
        pjobs.push(Promise.resolve(window.vitotReloadData(scope)));
      /* Đề xuất nhập đi scope workflow: summary phải tươi theo. */
      if(scope==="workflow")pjobs.push(khoSummaryJob());
      return Promise.all(pjobs);}
    else if(scope==="ship-monitor"){
      if(!relevant(scope))return Promise.resolve();
      fn=window.vitotLoadShipMonitor97;
      var period="today";
      try{period=(state.shipMon&&state.shipMon.period)
        ||"today";}catch(e){}
      return typeof fn==="function"
        ?Promise.resolve(fn(period,false)):Promise.resolve(); /* v39 bỏ force, TTL giám sát 20/60s */
    }
    if(typeof fn!=="function")return Promise.resolve();
    return Promise.resolve(fn(arg));
  }
  /* v39: scope nặng (kéo dataset/tồn/báo cáo full) gộp tối
     thiểu 15-20s/lượt/client — delta cụm cao điểm trước đây
     kéo full mỗi ~300ms. Cân/thông báo/chấm công giữ tức thì. */
  var SCOPE_MIN_GAP={kho:15000,"kho-config":15000,sale:15000,
    schedule:15000,people:15000,workflow:15000,cod:15000,
    connections:15000,"ship-monitor":20000,promos:15000,
    "default-shifts":15000,runtime:15000,
    notifs:15000,attendance:15000};
  /* Weigh min-gap 15s chỉ bộ phận xem gián tiếp (Admin/Giám
     đốc/Quản trị); Kho cân + Sale phiếu giữ ngay cho chuông. */
  function scopeGap(scope){
    if(scope==="weigh")
      return ["kho","sale"].indexOf(dept())>=0?0:15000;
    return SCOPE_MIN_GAP[scope]||0;
  }
  var lastRunAt={},gapTimers={};
  function runScope(scope,fromDirty){
    var gap=scopeGap(scope);
    if(gap&&lastRunAt[scope]&&Date.now()-lastRunAt[scope]<gap){
      if(!gapTimers[scope]){
        gapTimers[scope]=setTimeout(function(){
          gapTimers[scope]=null;queue(scope,fromDirty);
        },gap-(Date.now()-lastRunAt[scope]));
      }
      return;
    }
    if(inFlight[scope]){again[scope]=true;return;}
    lastRunAt[scope]=Date.now();
    inFlight[scope]=true;
    diag.refreshes[scope]=(diag.refreshes[scope]||0)+1;
    var done=function(){
      inFlight[scope]=false;
      if(again[scope]){again[scope]=false;queue(scope);}
    };
    try{callHook(scope,fromDirty).then(done,done);}
    catch(e){done();}
  }
  function flush(){
    flushTimer=null;
    if(!authed()||document.hidden)return;
    var list=Object.keys(pending);
    var flags=pending;pending={};diag.queued=[];
    list.forEach(function(scope){runScope(scope,flags[scope]);});
  }
  function queue(scope,fromDirty){
    if(scope==="all"){
      SCOPES.forEach(function(x){queue(x,fromDirty);});return;}
    if(!scope)return;
    /* 31/12 June chốt A: delta cân/Kho/đề xuất báo ngay cho KPI
       Admin Kho (tự gộp 5 giây, chỉ khi màn đó mở/tab hiện),
       không chờ gap 15 giây của hook nặng phía dưới. Chỉ gọi
       summary nhẹ, không kéo dataset Kho/cân. */
    if((scope==="weigh"||scope==="kho"||scope==="workflow")
        &&typeof window.vitotAdminKho5DeltaRefresh==="function")
      window.vitotAdminKho5DeltaRefresh();
    if(SCREEN_LOCKED[scope]&&authed()&&!onScopeScreen(scope)){
      dirty[scope]=true;diag.dirty=Object.keys(dirty);return;
    }
    /* v85: delta bộ phận khác không kéo dữ liệu/vẽ lại màn này.
       Trước đây mọi delta đều chạy hook, hook tự chặn muộn sau
       khi đã gọi API. Scope liên quan mới vào hàng chờ. */
    if(authed()&&!relevant(scope)){
      diag.skipped=(diag.skipped||0)+1;return;
    }
    pending[scope]=pending[scope]||!!fromDirty;
    diag.queued=Object.keys(pending);
    if(document.hidden||!authed())return;
    if(flushTimer)return;
    flushTimer=setTimeout(flush,DEBOUNCE_MS);
  }
  function queueRelevant(){
    /* v81 June 11:28 02/01/2027: reconnect/resync/poll dự phòng
       bù cả weigh/notifs. Trước đây hai scope này bị loại nên
       delta lỡ quá vòng đệm phải chờ poll riêng tới 60 giây. */
    ["weigh","notifs","kho","kho-config","promos","default-shifts",
     "runtime","sale","people","workflow","cod","connections"]
      .forEach(function(s){if(relevant(s))queue(s);});
  }
  /* Rev từng scope (nếu máy chủ gửi): delta cũ/trùng bị bỏ;
     hello lúc nối lại chỉ queue scope có rev mới hơn. */
  function revOf(j,scope){
    if(!j||typeof j!=="object")return null;
    var maps=[j.revs,j.revByScope,j.versions,j.scopes];
    for(var i=0;i<maps.length;i++){
      var m=maps[i];
      if(m&&typeof m==="object"&&!Array.isArray(m)
        &&m[scope]!=null&&isFinite(Number(m[scope])))
        return Number(m[scope]);
    }
    /* Không dùng j.seq ở đây: seq là số thứ tự toàn cục của
       máy chủ, dùng làm rev từng scope sẽ làm hello lúc nối
       lại tưởng mọi scope đều đổi. Seq xử lí riêng ở onDelta/
       onHello. */
    var single=j.rev!=null?j.rev:j.version;
    return single!=null&&isFinite(Number(single))
      ?Number(single):null;
  }
  function acceptRev(j,scope){
    var rev=revOf(j,scope);
    if(rev==null)return true;
    if(lastRev[scope]!=null&&rev<=lastRev[scope])return false;
    lastRev[scope]=rev;return true;
  }
  function scopesOf(j,eventName){
    var out=[],seen={};
    function add(raw){
      var s=normScope(raw);
      if(s&&!seen[s]){seen[s]=true;out.push(s);}
      /* Nghỉ phép đổi cả lịch/chấm công/lương: nạp people
         (hr.leave/payroll/attendance/schedule) + schedule. */
      if(String(raw||"").toLowerCase()==="leave"
          &&!seen.schedule){seen.schedule=true;out.push("schedule");}
    }
    if(typeof j==="string"){add(j);}
    else if(j&&typeof j==="object"){
      [j.scope,j.type,j.kind,j.area,j.name].forEach(add);
      [j.scopes,j.changed,j.deltas,j.changes].forEach(
        function(list){
          if(Array.isArray(list))list.forEach(function(x){
            add(x&&typeof x==="object"
              ?(x.scope||x.type||x.kind||x.name):x);
          });
          else if(list&&typeof list==="object")
            Object.keys(list).forEach(add);
        });
      if(j.delta&&typeof j.delta==="object")
        add(j.delta.scope||j.delta.type||j.delta.kind);
    }
    if(!out.length)add(eventName);
    return out;
  }
  function onDelta(eventName,data){
    diag.lastEventAt=Date.now();
    var j=null;
    try{j=data?JSON.parse(data):null;}catch(e){j=data;}
    /* Chống trùng khi máy chủ phát lại vòng đệm lúc nối lại:
       seq toàn cục tăng dần, delta seq cũ hơn đã thấy thì bỏ. */
    if(j&&typeof j==="object"&&j.seq!=null
      &&isFinite(Number(j.seq))){
      var seq=Number(j.seq);
      if(lastSeq&&seq<=lastSeq)return;
      lastSeq=seq;
    }
    var scopes=scopesOf(j,eventName);
    /* Ánh xạ scope+action thật của máy chủ sang hook:
       sale/promos là chương trình Sale (sale khác không có
       hook trong danh sách, bỏ qua); att/staff-shifts là giờ
       mặc định dù scope ghi attendance; default-mode-* là
       hình thức mặc định dù scope ghi schedule; phiếu cân
       kèm thông báo nên làm tươi cả huy hiệu thông báo.
       Scope còn lại (shared-state, record, hr, cod, shopee,
       photo...) không có hook chọn lọc thì bỏ qua, tuyệt đối
       không full reload. */
    if(j&&typeof j==="object"){
      var rawScope=String(j.scope||"").toLowerCase();
      var action=String(j.action||"").toLowerCase();
      if(rawScope==="sale")
        scopes=/promo/.test(action)?["promos"]:["sale"];
      else if(action==="att/staff-shifts")
        scopes=["default-shifts","attendance"];
      else if(/^default-mode-/.test(action))
        scopes=["default-shifts","schedule"];
      else if(rawScope==="weigh"&&scopes.indexOf("notifs")<0)
        scopes.push("notifs");
      else if(rawScope==="orders"||rawScope==="ship-orders"
          ||rawScope==="cod"){
        /* Đơn/COD đổi: Thu ngân/Kế toán/Vận đơn/Ship nạp lại
           db.ship+workflow đúng màn COD/đối soát; màn giám sát
           nạp thêm hook giám sát. */
        scopes=relevant("cod")?["cod"]:[];
        if(screen()==="giam-sat-ship"
            ||screen()==="van-don-giam-sat")
          scopes.push("ship-monitor");
      }
      else if(rawScope==="shared-state"
          &&Array.isArray(j.keys)&&j.keys.length){
        var keyDepts={
          tnTien:["thungan","ketoan","ketoan-th"],
          tnDoiSoat:["thungan","ketoan","ketoan-th"],
          tnPhiQuay:["thungan","ketoan","ketoan-th"],
          tnCa:["thungan","ketoan","ketoan-th"],
          ktCod:["thungan","ketoan","ketoan-th"],
          ktCashier:["thungan","ketoan","ketoan-th"],
          ktDaily:["ketoan","ketoan-th"],
          ktShipPay:["ketoan","ketoan-th","ketoan-nb","ketoanth","ketoannb"],
          recon:["kho","thungan","ketoan","ketoan-th"],
          spOrders:["shopee","kho"],spReturns:["shopee","kho"],
          spBatches:["shopee","kho"],
          spRecon:["shopee","ketoan","ketoan-th"],
          mktCampaigns:["mkt","quantri"],
          mktChannels:["mkt","quantri"],mktDaily:["mkt","quantri"],
          mktLeads:["mkt","quantri","sale"],
          qtIssues:["quantri","giamdoc"],
          qtBottlenecks:["quantri","giamdoc"],
          kpiPlan:["quantri","sale"],
          codPaid:["thungan","ketoan","ketoan-th","vandon","ship"]};
        var d0=dept();
        var hit=j.keys.some(function(k){
          var v=keyDepts[k];
          return !v||["admin","giamdoc","quantri"].indexOf(d0)>=0
            ||v.indexOf(d0)>=0;});
        if(!hit)scopes=[];
        else if(j.keys.indexOf("codPaid")>=0
            &&relevant("cod")&&scopes.indexOf("cod")<0)
          scopes.push("cod");
      }
    }
    scopes.forEach(function(scope){
      if(scope==="all"){queueRelevant();return;}
      if(!acceptRev(j,scope))return;
      diag.lastScope=scope;queue(scope);
    });
  }
  function onHello(data){
    connected=true;diag.connected=true;
    retryMs=RETRY_MIN;pollMs=POLL_MIN;stopPoll();
    diag.lastEventAt=Date.now();
    var j=null;
    try{j=data?JSON.parse(data):null;}catch(e){j=null;}
    var wasDown=downSince>0;downSince=0;
    if(j&&typeof j==="object"&&j.seq!=null
      &&isFinite(Number(j.seq))){
      /* Hello seq nhỏ hơn seq đã thấy = máy chủ khởi động lại,
         đặt lại mốc để delta mới không bị coi là trùng. */
      if(Number(j.seq)<lastSeq)lastSeq=Number(j.seq);
      else if(!lastSeq)lastSeq=Number(j.seq);
    }
    if(j&&typeof j==="object"){
      var changed=[];
      SCOPES.forEach(function(scope){
        var rev=revOf(j,scope);
        if(rev==null)return;
        if(helloSeen&&lastRev[scope]!=null
          &&rev>lastRev[scope])changed.push(scope);
        if(lastRev[scope]==null||rev>lastRev[scope])
          lastRev[scope]=rev;
      });
      if(changed.length){
        changed.forEach(queue);helloSeen=true;
        everConnected=true;return;
      }
      /* Máy chủ gửi rev đầy đủ mà không scope nào đổi:
         không cần lượt bù. */
      if(helloSeen&&SCOPES.some(function(s){
        return revOf(j,s)!=null;})){
        helloSeen=true;everConnected=true;return;
      }
    }
    helloSeen=true;
    /* Nối lại sau khi đứt (không phải lần đầu): có thể đã lỡ
       delta, bù một lượt các scope liên quan — vẫn chọn lọc,
       không full reload. Lần đầu nối thì dữ liệu vừa nạp lúc
       đăng nhập nên không refresh thừa. */
    if(wasDown&&everConnected)queueRelevant();
    everConnected=true;
  }
  /* Poll dự phòng khi SSE đứt: giãn dần, tab ẩn thì nghỉ,
     chỉ scope liên quan. */
  function stopPoll(){
    if(pollTimer){clearTimeout(pollTimer);pollTimer=null;}
  }
  function schedulePoll(){
    if(pollTimer||connected||!authed())return;
    pollTimer=setTimeout(function(){
      pollTimer=null;
      if(connected||!authed())return;
      if(window.vitotInOperatingWindow&&!window.vitotInOperatingWindow())return;
      if(!document.hidden){
        diag.fallbackPolls++;queueRelevant();
      }
      pollMs=Math.min(POLL_MAX,pollMs*2);
      schedulePoll();
    },pollMs);
  }
  function scheduleReconnect(){
    if(reconnectTimer||!authed())return;
    reconnectTimer=setTimeout(function(){
      reconnectTimer=null;connect();
    },retryMs);
    retryMs=Math.min(RETRY_MAX,retryMs*2);
  }
  function connect(){
    if(window.vitotInOperatingWindow&&!window.vitotInOperatingWindow())return; /* v97 ngoài giờ không giữ SSE */
    if(es||!authed()||typeof EventSource==="undefined")return;
    closedByUs=false;
    sawHeartbeat=false;
    userKey=curUserKey();
    try{es=new EventSource(lastSeq
      ?URL+"?since="+lastSeq:URL);}catch(e){
      es=null;schedulePoll();scheduleReconnect();return;
    }
    es.onopen=function(){
      /* onopen chưa chắc có hello; coi như đã nối để dừng
         poll, hello (nếu có) xử lí lượt bù. Máy chủ không
         gửi hello thì lần nối lại vẫn bù ở đây. */
      if(!connected&&downSince&&everConnected
        &&Date.now()-downSince>RETRY_MIN){
        /* Chờ hello một nhịp ngắn; không có thì bù. */
        setTimeout(function(){
          if(connected&&downSince){downSince=0;
            queueRelevant();}
        },800);
      }
      connected=true;diag.connected=true;diag.lastEventAt=Date.now();
      retryMs=RETRY_MIN;pollMs=POLL_MIN;stopPoll();
    };
    es.onmessage=function(e){onDelta("message",e.data);};
    ["delta","change","changed","update","realtime",
     "scope","invalidate"].concat(SCOPES).forEach(
      function(name){
        es.addEventListener(name,function(e){
          onDelta(name,e.data);});
      });
    es.addEventListener("hello",function(e){onHello(e.data);});
    es.addEventListener("ping",function(){
      sawHeartbeat=true;diag.lastEventAt=Date.now();});
    es.addEventListener("heartbeat",function(){
      sawHeartbeat=true;diag.lastEventAt=Date.now();});
    es.onerror=function(){
      if(es){try{es.close();}catch(e){}es=null;}
      var wasConnected=connected;
      connected=false;diag.connected=false;
      if(closedByUs||!authed())return;
      if(!downSince)downSince=Date.now();
      if(wasConnected)diag.reconnects++;
      schedulePoll();scheduleReconnect();
    };
  }
  function disconnect(){
    closedByUs=true;
    if(es){try{es.close();}catch(e){}es=null;}
    connected=false;diag.connected=false;
    if(reconnectTimer){clearTimeout(reconnectTimer);
      reconnectTimer=null;}
    stopPoll();
    pending={};diag.queued=[];
    if(flushTimer){clearTimeout(flushTimer);flushTimer=null;}
  }
  /* Đăng nhập/đăng xuất/đổi tài khoản: body.authed + user đổi
     thì đóng kênh cũ, mở kênh đúng phiên, xóa rev cũ. */
  function syncAuth(){
    if(window.vitotInOperatingWindow&&!window.vitotInOperatingWindow()){
      if(es||connected)disconnect();stopPoll();
      if(reconnectTimer){clearTimeout(reconnectTimer);reconnectTimer=null;}
      return;
    }
    if(!authed()){
      if(es||connected)disconnect();
      helloSeen=false;everConnected=false;lastRev={};
      downSince=0;userKey="";lastSeq=0;
      return;
    }
    if(userKey&&curUserKey()!==userKey){
      disconnect();helloSeen=false;everConnected=false;
      lastRev={};downSince=0;lastSeq=0;
    }
    if(!es&&!reconnectTimer)connect();
  }
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(syncAuth);
  if(document.body&&typeof MutationObserver!=="undefined"){
    new MutationObserver(syncAuth).observe(document.body,
      {attributes:true,attributeFilter:["class"]});
  }
  /* Watchdog nhẹ: bắt đăng nhập muộn/đổi user mà observer lỡ,
     và kênh chết im lặng (không sự kiện quá lâu thì nối lại). */
  setInterval(function(){
    syncAuth();flushDirty();
    /* Chỉ canh kênh chết im lặng khi máy chủ có heartbeat;
       không có heartbeat thì 90 giây yên tĩnh là bình thường,
       không tự cắt kênh đang tốt. */
    if(authed()&&connected&&sawHeartbeat&&diag.lastEventAt
      &&Date.now()-diag.lastEventAt>90000
      &&!document.hidden){
      /* Không heartbeat/delta 90 giây: kênh có thể đã chết
         giữa đường (proxy cắt). Đóng và nối lại; hello/onopen
         sẽ bù scope liên quan. */
      if(es){try{es.close();}catch(e){}es=null;}
      connected=false;diag.connected=false;
      if(!downSince)downSince=Date.now();
      diag.reconnects++;schedulePoll();scheduleReconnect();
    }
  },5000);
  document.addEventListener("visibilitychange",function(){
    if(document.hidden)return;
    syncAuth();
    /* Hiện lại tab: flush scope đã xếp lúc ẩn; kênh đã đứt
       thì nối ngay thay vì chờ hết giãn cách. */
    if(Object.keys(pending).length&&!flushTimer)
      flushTimer=setTimeout(flush,DEBOUNCE_MS);
    if(authed()&&!es){
      if(reconnectTimer){clearTimeout(reconnectTimer);
        reconnectTimer=null;}
      retryMs=RETRY_MIN;connect();
    }
  });
  document.addEventListener("click",function(){
    setTimeout(flushDirty,60);
  },true);
  window.addEventListener("online",function(){
    if(authed()&&!es){retryMs=RETRY_MIN;connect();}
  });
  window.vitotRealtime={
    refresh:function(scope){queue(normScope(scope)||scope);},
    reconnect:function(){disconnect();syncAuth();},
    status:function(){
      return {connected:connected,queued:Object.keys(pending),
        lastEventAt:diag.lastEventAt,lastScope:diag.lastScope,
        reconnects:diag.reconnects,
        fallbackPolls:diag.fallbackPolls,
        dirty:Object.keys(dirty)};
    }
  };
  syncAuth();
})();
