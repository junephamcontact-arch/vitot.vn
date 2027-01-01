"use strict";
/* v2.201226.3 (June 20/12/2026): rà toàn bộ Sale/Kho/Ship.
   - Ca mặc định thật (att/staff-shifts) nạp một lần sau đăng nhập:
     hết cảnh tất cả Offline; lịch đăng ký thật (sale?part=schedule)
     áp vào ô lịch, OT thật áp vào otList.
   - Đăng ký lịch ghi kép vào nguồn chấm công thật (att/mode +
     sale/schedule cho Sale) ngoài bản ghi workflow hiển thị.
   - Chấm công bộ phận khác (common-att-in/out) đi cùng đường Neon.
   - Hồ Ship nạp sẵn ngay khi đăng nhập tài khoản Ship/Vận đơn/Admin
     (không chờ mở đúng màn), vào là có đơn đi luôn. */
(function(){
  function authed(){return document.body.classList.contains("authed")
    &&window.vitotApiFetch;}
  function me(){return window.VITOT_AUTH_USER||{};}
  var loaded=false;
  function applyShifts(rows){
    state.workForms=state.workForms||{};
    (rows||[]).forEach(function(r){
      if(!r||!r.name)return;
      var form={online:"Online",office:"Offline",parttime:"Parttime",
        partner:"Partner",off:"Off"}[r.defaultMode]||"Offline";
      /* Chỉ ghi đè khi backend có mặc định riêng hoặc chưa có;
         tránh mặc định office chung xóa hình thức đã đăng ký. */
      if(r.defaultModeCustom||!state.workForms[r.name])
        state.workForms[r.name]=form;
      var label=r.label||((r.segments||[]).map(function(s){
        return s.in+"–"+s.out;}).join(" · "));
      (state.salePeople||[]).forEach(function(p){
        if(p.name===r.name){p.mode=state.workForms[r.name];
          if(label)p.workHours=label;}});
      (state.staffList||[]).forEach(function(p){
        if(p.name===r.name){p.form=state.workForms[r.name];
          if(label)p.workTime=label;}});
    });
  }
  function applySchedule(j){
    if(!j)return;
    state.wsCalModes=state.wsCalModes||{};
    state.calModes=state.calModes||{};
    state.saleShiftCodes=state.saleShiftCodes||{};
    state.wsCalRegistered=state.wsCalRegistered||{};
    /* 27/12/2026 Quỳnh: sale_schedule + att_modes là nguồn chuẩn
       chấm công; lịch tuần phải ghi đè snapshot/workflow theo
       đúng thứ tự dòng, Xoá/trống = mặc định. Trước đây guard
       ==null để mã trống workflow thắng P thật ở chấm công. */
    window.__vtSaleScheduleAuthKeys=
      window.__vtSaleScheduleAuthKeys||{};
    (j.modes||[]).forEach(function(m){
      if(!m.name||!m.date)return;
      var key={online:"online",office:"cty",parttime:"parttime",
        partner:"partner",off:"off"}[m.mode]||"cty";
      var approved=m.status==="approved";
      if(approved||state.wsCalModes["sale|"+m.name+"|"+m.date]==null)
        state.wsCalModes["sale|"+m.name+"|"+m.date]=key;
      if(approved||state.calModes[m.name+"|"+m.date]==null)
        state.calModes[m.name+"|"+m.date]=key;
      if(approved)window.__vtSaleScheduleAuthKeys[m.name+"|"+m.date]=1;
      state.wsCalRegistered["sale|"+m.name]=true;
    });
    (j.schedule||[]).forEach(function(r){
      var m=String(r.shift||"").match(/^(\d{4}-\d{2}-\d{2}):?(.*)$/);
      if(!r.name||!m||r.deletedAt)return;
      var code=String(m[2]||"").trim();
      state.saleShiftCodes[r.name+"|"+m[1]]=
        ["P","Đ","S","C"].indexOf(code)>=0?code:"";
      /* 28/12: giờ ca nằm cùng nguồn chuẩn sale_schedule;
         Admin sửa/Sale đăng kí đều ghi đè, rỗng = xóa giờ cũ. */
      state.shiftTimes=state.shiftTimes||{};
      if(r.hours)state.shiftTimes[r.name+"|"+m[1]]=r.hours;
      else if(Object.prototype.hasOwnProperty.call(r,"hours"))
        delete state.shiftTimes[r.name+"|"+m[1]];
      window.__vtSaleScheduleAuthKeys[r.name+"|"+m[1]]=1;
      state.wsCalRegistered["sale|"+r.name]=true;
    });
    /* 01/01/2027 22:34: backend OT dùng name + pending/approved/
       rejected, giao diện lịch sử/queue dùng who + Chờ duyệt/Đã duyệt/
       Từ chối. Map đủ who/from/to/by/rejectReason và áp cả mảng rỗng
       để phiếu đã đăng ký hiện ngay, dữ liệu cũ không còn sót. */
    if(Array.isArray(j.ot)){
      state.otList=j.ot.map(function(o){
        return {id:o.id,dbId:o.id,who:o.name||o.who||"",
          name:o.name||o.who||"",day:o.date||o.day||"",
          date:o.date||o.day||"",from:o.from||"",to:o.to||"",
          hours:o.hours,why:o.reason||o.why||"",
          status:{pending:"Chờ duyệt",approved:"Đã duyệt",
            rejected:"Từ chối"}[o.status]||o.status||"Chờ duyệt",
          mode:{online:"Online",office:"Offline",parttime:"Parttime",partner:"Partner"}[o.mode]||"Offline",
          by:o.decidedBy||o.by||"",decidedBy:o.decidedBy||"",
          decidedAt:o.decidedAt||"",rejectReason:o.rejectReason||"",
          createdBy:o.by||"",at:o.at||""};});
    }
    applyShifts(j.staffShifts);
  }
  /* v40 cắt truyền Kho: inventory/slips (phân trang, nặng) chỉ
     nạp khi đang màn tồn/phiếu/lịch sử/trang chủ Kho. Màn khác
     (Admin tổng quan, Sale, HCNS...) chỉ đánh dấu bẩn; vào đúng
     màn mới nạp một lượt. Summary nhẹ (0454) vẫn cập nhật số thẻ. */
  var KHO_DATA_SCREENS=["trang-chu","tra-cuu-ton","ton-kho","kho-so",
    "lich-su","nhap-hang","xuat-hang","kiem-kho","che-bien","doi-soat",
    "de-xuat-nhap","can-hang","phieu-can","kiem-soat-nhap-xuat-kho"];
  function khoDataScreen(){
    var sc=String(state.screen||"");
    if(KHO_DATA_SCREENS.indexOf(sc)<0)return false;
    /* Trang chủ chỉ Kho cần tồn/phiếu; Admin/Giám đốc ở trang chủ
       đọc summary, mở màn Kho cụ thể mới nạp chi tiết. */
    if(sc==="trang-chu")return state.dept==="kho"||me().dept==="kho";
    return true;
  }
  window.vitotKhoDataScreen=khoDataScreen;
  /* Một loader tồn dùng chung 0427+0451: delta trước đây kéo
     inventory phân trang hai lần (state.inventory + INV.rows).
     Nay một flight, một cache raw; 0451 đọc raw, 0427 map state. */
  var invRaw=null,invFlight=null,invAt=0;
  function mapInventoryState(all){
    window.__vtKhoInventoryApiLoaded=true;
    state.inventory=all.map(function(r){
                return {prod:r.name||"",unit:r.unit||"",
                  qty:r.posStock,book:r.posStock,real:r.posStock,
                  diff:null,min:r.threshold||0,threshold:r.threshold,
                  outStock:r.outStock===true,lowStock:r.lowStock===true,
                  mismatch:false,
                  stockAlert:r.stockAlert===true,
                  posStock:r.posStock,stock:r.posStock,posSellable:r.posSellable!=null?r.posSellable:r.sellable,checkedBy:"",checkTime:"",
                  attribute:r.attribute||r.variant||"",variant:r.variant||"",
                  sellable:r.sellable!=null?r.sellable:r.posSellable,
                  price:r.price||r.retailPrice||0,
                  imageUrl:r.imageUrl||r.image||"",
                  incoming:r.incoming!=null?r.incoming:r.sapVe,
                  weight:r.weight||r.kl||"",
                  warehouse:r.warehouse||"",
                  code:String(r.sampleCode||"").trim(),
                  sku:r.sku||"",barcode:r.barcode||"",sampleCode:String(r.sampleCode||"").trim(),
                  posActive:r.posActive,posStatus:r.posStatus||"",
                  history:[]};});
  }
  function loadInventoryRaw(force){
    if(invFlight)return invFlight;
    if(!force&&invRaw)return Promise.resolve(invRaw);
    var all=[],page=1;
    function step(){
      return window.vitotApiFetch(
        "/api/legacy/kho/inventory?compact=1&size=100&page="+page)
        .then(function(j){
          var rows=(j&&Array.isArray(j.rows))?j.rows:[];
          all=all.concat(rows);
          if(rows.length===100&&page<20
            &&(!j.total||all.length<j.total)){page++;return step();}
          return all;
        });
    }
    invFlight=step().then(function(rows){
      invRaw=rows;invAt=Date.now();
      mapInventoryState(rows);
      invFlight=null;
      return rows;
    }).catch(function(e){invFlight=null;throw e;});
    return invFlight;
  }
  window.vitotLoadKhoInventoryRaw=loadInventoryRaw;
  window.vitotKhoInventoryRawAt=function(){return invAt;};
  var khoLoadFlight=null,khoDirty=false;
  function loadKhoStandard(){
    if(!khoDataScreen()){
      khoDirty=true;window.__vtKhoDirty=true;
      return Promise.resolve();
    }
    khoDirty=false;window.__vtKhoDirty=false;
    if(khoLoadFlight)return khoLoadFlight;
    khoLoadFlight=Promise.all([
      loadInventoryRaw(true).catch(function(){}),
      loadKhoSlipsOnly()
    ]).then(function(){khoLoadFlight=null;});
    return khoLoadFlight;
  }
  var khoSlipsFlight=null;
  function loadKhoSlipsOnly(){
    if(khoSlipsFlight)return khoSlipsFlight;
    khoSlipsFlight=window.vitotApiFetch("/api/legacy/kho/slips?page=1&size=100")
        .then(function(j){
          var slips=j&&(Array.isArray(j.slips)?j.slips
            :Array.isArray(j.rows)?j.rows
            :Array.isArray(j.items)?j.items:null);
          if(!Array.isArray(slips))return;
          window.__vtKhoSlipsApiLoaded=true;
          var mapped=slips.map(function(r){
            var ls=r.lines||[],first=ls[0]||{};
            var photos=(Array.isArray(r.photos)?r.photos:[]).map(function(ph){
              return typeof ph==="string"
                ?{fileId:ph.split("|")[0]||"",url:ph.split("|")[1]||""}
                :{fileId:ph.fileId||ph.photoFileId||"",
                  url:ph.url||ph.photoUrl||ph.webViewLink||""};
            }).filter(function(ph){return ph.fileId||ph.url;});
            var ph0=photos[0]||{};
            return {id:r.code||String(r.id||""),
              prod:ls.map(function(l){return l.name||l.product_name||"";})
                .filter(Boolean).join(", ")||r.note||"Phiếu kho",
              qty:first.qty==null?"":String(first.qty),
              unit:first.unit||"",warehouse:r.warehouse||"",
              lines:ls.map(function(l){
                return {prod:l.name||l.product_name||"",
                  code:l.sampleCode||l.code||l.product_code||"",qty:l.qty,
                  unit:l.unit||"",
                  kg:l.kg||(/^(kg|khối lượng)$/i.test(l.unit||"")?l.qty:""),
                  bi:l.bi||l.tare||0};}),
              exportType:r.type==="out"?(r.exportType||r.purpose||""):"",
              purpose:r.type==="out"?(r.exportType||r.purpose||""):"",
              why:r.type==="out"?(r.exportType||r.purpose||"")
                :(r.supplier||r.recipient||""),
              by:r.creatorName||r.creator_name||"",
              time:r.createdAt||r.created_text||"",
              status:r.voidAll?"Đã hủy":((r.type==="in"||r.type==="out")
                ?((r.posConfirm&&r.posConfirm.status==="not_required")
                  ?"POS tự trừ tồn"
                  :((r.posConfirm&&r.posConfirm.confirmed&&r.posConfirm.posSlipId)
                  ?"Đã đẩy POS · ID "+r.posConfirm.posSlipId
                  :((r.posConfirm&&(r.posConfirm.returned||r.posConfirm.status==="returned_to_warehouse"))
                    ?"Kho cần sửa":"Chờ Kế toán xác nhận")))
                :(r.stage||"Đã ghi")),
              tone:r.voidAll?"red":((r.type==="in"||r.type==="out")
                ?((r.posConfirm&&r.posConfirm.status==="not_required")
                  ?"green":((r.posConfirm&&r.posConfirm.confirmed&&r.posConfirm.posSlipId)
                  ?"green":((r.posConfirm&&(r.posConfirm.returned||r.posConfirm.status==="returned_to_warehouse"))?"red":"amber")))
                :"green"),note:r.note||"",posConfirm:r.posConfirm||null,
              cancelled:r.voidAll?"Đã hủy toàn bộ":"",
              photos:photos,hasPhoto:photos.length>0,
              photo:ph0.fileId?"/api/legacy/photo-file?kind=kho&fileId="
                +encodeURIComponent(ph0.fileId)+"&size=view":"",
              photoFileId:ph0.fileId||"",photoUrl:ph0.url||"",
              photoLabel:photos.length?"Ảnh phiếu "+(r.code||""):"",
              expect:r.expectedDate||"",_type:r.type};});
          state.stockIn=mapped.filter(function(x){return x._type==="in";});
          state.stockOut=mapped.filter(function(x){return x._type==="out";});
        }).catch(function(){})
      .then(function(){khoSlipsFlight=null;});
    return khoSlipsFlight;
  }
  window.vitotReloadKhoSlips=function(){
    if(["kho","admin","giamdoc","quantri","ketoan","ketoanth","ketoannb","ketoan-th","ketoan-nb"].indexOf(state.dept)<0
        &&["kho","ketoan","ketoanth","ketoannb"].indexOf(me().dept)<0)return Promise.resolve();
    return loadKhoSlipsOnly().then(function(){
      if(typeof renderPreservingScroll==="function"
          &&!document.querySelector(".modal.open,#modal.open"))
        renderPreservingScroll();});};
  window.vitotReloadKhoStandard=function(){
    if(["kho","admin","giamdoc","quantri","ketoan","ketoanth","ketoannb","ketoan-th","ketoan-nb"].indexOf(state.dept)<0
        &&["kho","ketoan","ketoanth","ketoannb"].indexOf(me().dept)<0)return Promise.resolve();
    return loadKhoStandard().then(function(){
      if(typeof renderPreservingScroll==="function"
          &&!document.querySelector(".modal.open,#modal.open"))
        renderPreservingScroll();});};
  /* Vào màn Kho sau khi bị đánh dấu bẩn lúc ở màn khác: nạp
     một lượt (click điều hướng xong state.screen đã đổi). */
  document.addEventListener("click",function(){
    if(!khoDirty)return;
    setTimeout(function(){
      if(khoDirty&&khoDataScreen()&&authed())
        window.vitotReloadKhoStandard();
    },60);
  },true);
  function loadStandard(){
    if(!authed()||loaded)return;
    loaded=true;
    var u=me();
    var jobs=[];
    /* Ca mặc định: quản lí/Admin xem cả đội, nhân viên xem của mình. */
    var dept=(u.admin||u.director||["admin","giamdoc","hcns","quantri"]
      .indexOf(state.dept)>=0)?"?dept=all":"";
    /* Sale thuong da nhan staffShifts trong sale?part=schedule,
       khong goi them att/staff-shifts trung du lieu. */
    if(u.dept!=="sale"||dept)
      jobs.push(window.vitotApiFetch("/api/legacy/att/staff-shifts"+dept)
        .then(function(j){applyShifts(j&&j.rows);})
        .catch(function(){}));
    /* v106: HCNS boot không kéo Sale schedule/OT chéo Neon Sale;
       delta/thao tác lịch vẫn gọi vitotReloadSaleStandard. */
    if(["sale","admin","giamdoc","quantri"].indexOf(state.dept)>=0
        ||u.dept==="sale"){
      jobs.push(window.vitotApiFetch("/api/legacy/sale?part=schedule")
        .then(applySchedule).catch(function(){}));
      jobs.push(window.vitotApiFetch("/api/legacy/sale?part=ot")
        .then(function(j){if(j)applySchedule({ot:j.ot,
          staffShifts:j.staffShifts});}).catch(function(){}));
    }
    if(hcnsManagementScreen())jobs.push(loadOtOnly());
    if(["kho","admin","giamdoc","quantri","ketoan","ketoanth","ketoannb","ketoan-th","ketoan-nb"].indexOf(state.dept)>=0
        ||["kho","ketoan","ketoanth","ketoannb"].indexOf(u.dept)>=0)jobs.push(loadKhoStandard());
    Promise.all(jobs).then(function(){
      if(typeof renderPreservingScroll==="function"
          &&!document.querySelector(".modal.open,#modal.open"))
        renderPreservingScroll();
    });
    /* Hồ Ship đẩy sẵn: nạp ngay sau đăng nhập, không chờ mở màn. */
    if(window.vitotLoadShipPool89
        &&(u.dept==="ship"||u.dept==="vandon"||u.admin||u.director
          ||state.dept==="ship"||state.dept==="vandon"))
      window.vitotLoadShipPool89(true);
  }
  /* Refresh đúng phần Sale sau thao tác OT/lịch: chỉ kéo
     sale?part=ot + part=schedule, không kéo hồ Ship/phiếu cân/
     Kho như reloadAll cũ. Tự chặn bộ phận không liên quan. */
  var saleLoadFlight=null;
  window.vitotReloadSaleStandard=function(){
    if(!authed())return Promise.resolve();
    if(["sale","admin","giamdoc","quantri","hcns"].indexOf(state.dept)<0
        &&me().dept!=="sale")return Promise.resolve();
    if(saleLoadFlight)return saleLoadFlight;
    saleLoadFlight=Promise.all([
      window.vitotApiFetch("/api/legacy/sale?part=schedule")
        .then(applySchedule).catch(function(){}),
      window.vitotApiFetch("/api/legacy/sale?part=ot")
        .then(function(j){if(j)applySchedule({ot:j.ot,
          staffShifts:j.staffShifts});}).catch(function(){})
    ]).then(function(){
      saleLoadFlight=null;
      if(typeof renderPreservingScroll==="function"
          &&!document.querySelector(".modal.open,#modal.open"))
        renderPreservingScroll();
    });
    return saleLoadFlight;
  };
  /* HCNS boot không kéo OT chéo Neon Sale. Chỉ khi mở Chấm công
     quản lí mới nạp đúng sale?part=ot một lượt, không kéo lịch Sale. */
  var otLoadFlight=null,otLoadedFor="";
  function hcnsManagementScreen(){
    return authed()&&(me().dept==="hcns"||state.dept==="hcns")
      &&["cham-cong","cham-cong-hcns","giam-sat-cham-cong"]
        .indexOf(String(state.screen||""))>=0;
  }
  function loadOtOnly(){
    if(!authed())return Promise.resolve();
    if(otLoadFlight)return otLoadFlight;
    otLoadedFor=String(state.dept||"")+":"+String(state.screen||"");
    otLoadFlight=window.vitotApiFetch("/api/legacy/sale?part=ot")
      .then(function(j){if(j)applySchedule({ot:j.ot});})
      .catch(function(){otLoadedFor="";})
      .then(function(){
        otLoadFlight=null;
        if(hcnsManagementScreen()
            &&typeof renderPreservingScroll==="function"
            &&!document.querySelector(".modal.open,#modal.open"))
          renderPreservingScroll();
      });
    return otLoadFlight;
  }
  window.vitotLoadOtOnly=loadOtOnly;
  document.addEventListener("click",function(){
    setTimeout(function(){
      if(!hcnsManagementScreen()){otLoadedFor="";return;}
      var key=String(state.dept||"")+":"+String(state.screen||"");
      if(key!==otLoadedFor)loadOtOnly();
    },60);
  },true);
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(loadStandard);

  /* 27/12/2026: một đường lưu chuẩn duy nhất cho mọi bộ phận.
     POST work-schedule ghi sale_schedule + att_modes cùng lúc;
     thành công mới lưu workflow/snapshot hiển thị, rồi force
     nạp lại lịch chuẩn + bảng chấm công (bỏ TTL 15 giây).
     Trước đây Sale đi sale/schedule (HCNS/Giám đốc bị chặn),
     bộ phận khác chỉ ghi att/mode (thiếu mã ca, đã chấm vào
     thì bị attDayLocked chặn) nên lịch/chấm công lệch nhau. */
  if(window.vitotSaveScheduleEntries
      &&!window.__vtScheduleDualWrapped){
    window.__vtScheduleDualWrapped=true;
    var origSave=window.vitotSaveScheduleEntries;
    function refreshAfterSchedule(){
      var jobs=[];
      if(window.vitotReloadSaleStandard)
        jobs.push(window.vitotReloadSaleStandard());
      if(window.vitotReloadWorkingAttendance)
        jobs.push(window.vitotReloadWorkingAttendance(true));
      return Promise.all(jobs).then(function(){
        if(typeof renderPreservingScroll==="function"
            &&!document.querySelector(".modal.open,#modal.open"))
          renderPreservingScroll();
      });
    }
    window.vitotSaveScheduleEntries=function(entries,label){
      var list=(entries||[]).filter(Boolean);
      if(!list.length){origSave(entries,label);return;}
      var jobs=list.map(function(e){
        var mode={online:"online",off:"off",parttime:"parttime",
          partner:"partner"}[e.modeKey]||"office";
        var body={date:e.date,code:e.code||"",mode:mode,hours:e.hours||""};
        if(me().name!==e.name)body.forName=e.name;
        return window.vitotApiFetch(
          "/api/legacy/work-schedule",body)
          .then(function(){return {e:e,ok:true};})
          .catch(function(err){return {e:e,ok:false,err:err};});
      });
      Promise.all(jobs).then(function(results){
        var failed=results.filter(function(r){return !r.ok;});
        if(!failed.length){
          origSave(entries,label);
          /* Toast chỉ sau khi máy chủ xác nhận nguồn chuẩn;
             trước đây đường này không toast thành công và
             toast form bị gate giữ/bỏ khi API lỗi. */
          if(typeof toast==="function")toast("ok",
            "Đã lưu lịch "+list.map(function(e){
              var p=String(e.date).split("-");
              return e.name+" "+p[2]+"/"+p[1]+"/"+p[0];
            }).join(", "));
          return refreshAfterSchedule();
        }
        failed.forEach(function(r){
          if(typeof toast==="function")toast("err",
            "Chưa sửa được ca "+r.e.name+" "+r.e.date+": "
            +((r.err&&r.err.message)||r.err));
        });
        /* Nguồn chuẩn không nhận thì nạp lại để ô lịch trở về
           đúng dữ liệu thật, không hiện ca chưa lưu bền. */
        return refreshAfterSchedule();
      });
    };
  }
  /* Chấm công chung mọi bộ phận vào Neon thật. */
  if(typeof window.handleAct==="function"
      &&!window.__vtCommonAttWrapped){
    window.__vtCommonAttWrapped=true;
    var origAct=window.handleAct;
    window.handleAct=function(kind,arg,label,el){
      if(kind==="common-att-in"||kind==="common-att-out"){
        var act=kind==="common-att-in"?"in":"out";
        var send=function(geo){
          window.vitotApiFetch("/api/legacy/attendance",
            {action:act,
             deviceId:localStorage.getItem("vtDeviceId")||"",
             geo:geo||null})
          .then(function(j){
            if(typeof toast==="function")toast("ok",
              act==="in"?"Đã vào ca "+((j.today||{}).in||"")
              :"Đã ra ca "+((j.today||{}).out||""));
            if(window.vitotFillScreenData)window.vitotFillScreenData();
            if(typeof renderScreen==="function")
              renderScreen({preserve:true});
          }).catch(function(e){
            if(typeof toast==="function")toast("err",
              (act==="in"?"Chưa vào ca được: ":"Chưa ra ca được: ")
              +((e&&e.message)||e));
          });
        };
        if(navigator.geolocation){
          navigator.geolocation.getCurrentPosition(function(pos){
            send({status:"ok",lat:pos.coords.latitude,
              lng:pos.coords.longitude,
              accuracy:pos.coords.accuracy});
          },function(){send({status:"denied"});},
          {timeout:4000,maximumAge:60000});
        }else send(null);
        return;
      }
      return origAct(kind,arg,label,el);
    };
    try{handleAct=window.handleAct;}catch(e){}
  }
})();
