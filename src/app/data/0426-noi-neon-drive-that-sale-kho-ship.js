"use strict";
/* v2.201226.2 (June 20/12/2026): rà Sale/Kho/Ship nối Neon + Drive.
   Backend cũ đã có endpoint thật nhưng client mới nhiều nút chỉ sửa
   state + snapshot dùng chung (một bản ghi toàn cục, người lưu sau
   thắng, payload lớn bị cắt) nên tải lại mất / người khác không thấy.
   Lớp này chặn các nút đó, gọi endpoint thật, chỉ báo thành công
   sau khi máy chủ xác nhận, rồi tải lại dữ liệu thật:
   - Ship: kết quả Đã nhận/Hủy/Hoàn/Hoàn 1 phần (POS + Neon Ship),
     nộp COD, làm mới hồ, Ví tiền + Ảnh bill đọc Neon Ship.
   - Sale: báo cáo ngày, OT đăng ký/duyệt/hủy, vào/ra ca.
   - Kho: phiếu nhập/xuất nhiều dòng (+ảnh Drive gắn phiếu, bỏ dòng
     demo), phiếu đơn lẻ nhập/xuất/kiểm, đề xuất + duyệt, phiếu cân
     xác nhận lấy/báo hết/gọi lại, hủy phiếu.
   Chưa nối trong đợt này (ghi rõ checklist): chế biến mẻ, đối soát
   chốt phiên, KH cũ, lead MKT, đơn Sale POS, quét QR camera. */
(function(){
  /* v23 đo lag Ship: mẫu nhẹ hành động + ms, không mã đơn/khách. */
  var lagLast={};
  window.vitotShipLag=function(action,ms,ok){
    if(!window.vitotApiFetch)return;
    /* v40: mẫu ok giãn 30 giây -> 5 phút mỗi action (pool/giữ/
       hủy/xác nhận), không thêm POST tranh đường hồ. Mẫu lỗi
       vẫn gửi nhưng gộp 30 giây để không spam khi mạng hỏng. */
    var lagGap=ok===false?30000:5*60*1000;
    if(Date.now()-(lagLast[action]||0)<lagGap)return;
    lagLast[action]=Date.now();
    window.vitotApiFetch("/api/legacy/ship-pos/lag-sample",
      {action:action,ms:Math.round(ms),ok:ok!==false}).catch(function(){});
  };
  function api(path,body,opts){
    if(!window.vitotApiFetch)return Promise.reject(new Error("Chưa đăng nhập"));
    var m=String(path||"").match(/\/ship-pos\/(confirm|outcome)$/);
    if(!m)return window.vitotApiFetch(path,body||{},opts||{});
    var t0=Date.now();
    return window.vitotApiFetch(path,body||{},opts||{}).then(function(j){
      window.vitotShipLag(m[1]==="confirm"?"confirm":"outcome",Date.now()-t0,true);
      return j;
    },function(e){
      window.vitotShipLag(m[1]==="confirm"?"confirm":"outcome",Date.now()-t0,false);
      throw e;
    });
  }
  function err(e,prefix){
    var m=(e&&e.message)||"Chưa thực hiện được, đã báo Admin";
    if(typeof toast==="function")toast("err",(prefix?prefix+": ":"")+m);
  }
  var reloadTimer=null,reloadScopes={};
  function reloadAll(scope){
    /* Selective theo đúng thao tác vừa làm, gộp 800ms (nhiều
       scope trong một nhịp thì chạy mỗi scope một lượt):
       ship = hồ POS + ví/bill (tự chặn theo màn), kho = tồn/
       phiếu Kho, sale = OT/lịch Sale, attendance = chấm công,
       weigh = phiếu cân. Trước đây mọi thao tác (kể cả phiếu
       Kho, OT Sale) đều kéo tươi hồ Ship POS + cân + Kho +
       fillScreenData (hết đệm 15 phút là full load db.*). */
    if(!scope)scope=state.dept==="kho"?"kho"
      :state.dept==="sale"?"sale":"ship";
    reloadScopes[scope]=1;
    if(reloadTimer)return;
    reloadTimer=setTimeout(function(){
      reloadTimer=null;
      var sc=reloadScopes;reloadScopes={};
      if(sc.ship){
        /* v18: thẻ đã cập nhật tại chỗ sau ghi trực tiếp; lượt
           đối chiếu hồ dùng đệm/throttle, không kéo tươi toàn hồ. */
        if(window.vitotLoadShipPool89)window.vitotLoadShipPool89(false);
        loadShipWalletBills(false);
      }
      if(sc.weigh&&window.vitotLoadWeighNeon)
        window.vitotLoadWeighNeon();
      if(sc.kho&&window.vitotReloadKhoStandard)
        window.vitotReloadKhoStandard();
      if(sc.sale){
        if(window.vitotReloadSaleStandard)
          window.vitotReloadSaleStandard();
        else if(window.vitotReloadData)window.vitotReloadData("sale");
      }
      if(sc.attendance&&window.vitotReloadData)
        window.vitotReloadData("attendance");
    },800);
  }
  function render(){ if(typeof renderScreen==="function")renderScreen({preserve:true}); }
  function todayIso(){
    try{return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
    catch(e){var d=new Date();return d.getFullYear()+"-"
      +String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
  }
  function num(v){var n=Number(String(v==null?"":v).replace(/[.\s]/g,"").replace(",","."));return isNaN(n)?0:n;}

  /* ---------- SHIP: kết quả giao thật ---------- */
  /* v28 June: bấm xác nhận ghi luôn trên màn hình, gửi máy chủ
     nền. Hàng chờ bền trong máy: mất mạng/tải lại vẫn tự gửi lại;
     chỉ lỗi dứt khoát 400/403/404/409 mới hoàn tác thẻ. */
  function shipStatusMessage51(pos){
    pos=Number(pos)||0;
    /* v88 June: Đã gửi hàng không hiện thông báo trạng thái;
       Đang đóng hàng chờ đóng, Chờ chuyển hàng liên hệ Kho. */
    if(pos===2)return "";
    if(pos===8)return "Chờ đóng hàng.";
    if(pos===9)return "Liên hệ Kho chuyển trạng thái Đã gửi hàng.";
    if(pos===6)return "Đơn đã hủy trên POS.";
    if(pos===7)return "Đơn đã xóa trên POS.";
    return "Liên hệ Kho chuyển trạng thái Đã gửi hàng.";
  }
  /* v18 June chốt 13:59 22/12/2026 BỎ hàng chờ ghi Ship: bấm
     kết quả khóa nút, ghi POS trực tiếp (Đã nhận: chuyển POS +
     phí ĐVVC; Hủy/Hoàn: ghi lý do), thành công mới ghi thẻ/ví
     tại chỗ, lỗi hiện ngắn và mở nút cho thử lại. Hàng chờ cũ
     trên máy (nếu còn từ bản trước) gửi một lượt trực tiếp rồi
     xóa, không xếp hàng/thử lại nền nữa. */
  var shipResultLocks={};
  function shipResultLegacyFlush(){
    try{
      var q=JSON.parse(localStorage.getItem("vt-ship-result-queue-v1")||"[]");
      if(!Array.isArray(q)||!q.length)return;
      localStorage.removeItem("vt-ship-result-queue-v1");
      q.forEach(function(item){
        if(item&&item.path&&item.body)api(item.path,item.body).catch(function(){});
      });
    }catch(e){}
  }
  /* v79 POS 6/7: loại thẻ ngay, không retry chụp/xác nhận. */
  function shipTerminalRemove79(code,status){
    state.orders=(state.orders||[]).filter(function(o){
      return String(o.code)!==String(code);});
    if(typeof toast==="function")toast("info",
      Number(status)===7?"Đơn "+code+" đã xóa trên POS, đã rời Đơn của tôi."
      :"Đơn "+code+" đã hủy trên POS, đã rời Đơn của tôi.");
    if(typeof render==="function")render();
    if(window.vitotLoadShipPool89)window.vitotLoadShipPool89(true,true);
    else if(typeof reloadAll==="function")reloadAll("ship");
  }
  function shipResultError(code,e){
    /* v95: lỗi xác nhận phải đóng modal trước toast; modal phủ
       toàn màn hình còn mở sẽ chặn tab Đơn của tôi phía sau. */
    if(typeof closeModal==="function")closeModal();
    if(e&&e.code==="POS_CANCELED_DELETED"){
      shipTerminalRemove79(code,e.posStatus!=null?e.posStatus:(e.body&&e.body.posStatus));
      return;
    }
    if(typeof toast!=="function")return;
    /* v98: hiện đúng lỗi máy chủ/POS trả về, không nuốt thành câu chung. */
    var posError98=String((e&&e.body&&e.body.error)||(e&&e.message)||"").trim();
    toast("err",e&&e.code==="SHIP_POS_KEY_REQUIRED"?"Chưa có Key POS, liên hệ quản lí."
      :e&&(e.code==="POS_NOT_SHIPPED"||e.code==="POS_STATUS_UNVERIFIED"
        ||e.code==="ORDER_OTHER_STATUS"||e.code==="POS_WRONG_STATUS")
        ?(shipStatusMessage51(e.posStatus!=null?e.posStatus:(e.body&&e.body.posStatus))
          ||posError98||"Chưa ghi được kết quả đơn "+code+", thử lại sau.")
      :posError98||"Chưa ghi được kết quả đơn "+code+", thử lại sau.");
  }

  /* v100 June: ấn Đã nhận là ẩn + tính ví ngay trên máy, không
     chờ API/Neon. Bản ghi bền theo tài khoản để tải lại không
     hiện lại/cộng trùng; POS lỗi dứt khoát mới hoàn tác, timeout/
     mất mạng giữ nguyên và thử lại idempotent nền. */
  function receivedLocalKey100(){
    var u=window.VITOT_AUTH_USER||{};
    return "vt-ship-received-v100|"+String(u.id||u.name||"");
  }
  function receivedLocalLoad100(){
    try{var j=JSON.parse(localStorage.getItem(receivedLocalKey100())||"{}");
      return j&&typeof j==="object"&&!Array.isArray(j)?j:{};}catch(e){return {};}
  }
  function receivedLocalSave100(map){
    try{localStorage.setItem(receivedLocalKey100(),JSON.stringify(map||{}));}catch(e){}
  }
  function receivedLocalPut100(rec){
    var map=receivedLocalLoad100();map[String(rec.code)]=rec;receivedLocalSave100(map);
  }
  function receivedLocalDelete100(code){
    var map=receivedLocalLoad100();delete map[String(code)];receivedLocalSave100(map);
  }
  function receivedOrder100(rec){
    return {code:String(rec.code),cust:rec.cust||"",phone:rec.phone||"",
      addr:rec.addr||"",note:"",items:[],total:rec.cod,cod:rec.cod,
      codCollected:rec.cod,fee:rec.fee,feeCollected:rec.fee,
      shippingFee:rec.shippingFee,partnerFee:rec.partnerFee,
      stage:"done",result:"Đã nhận",ship:rec.ship||"",sale:rec.sale||"",
      day:"today",history:[],localReceived100:true};
  }
  function receivedRestore100(){
    var map=receivedLocalLoad100(),changed=false;
    Object.keys(map).forEach(function(code){
      var rec=map[code];
      if(!rec||rec.day!==todayIso()){delete map[code];changed=true;return;}
      var hit=(state.orders||[]).filter(function(o){return String(o.code)===String(code);})[0];
      if(hit&&hit.stage==="done")return;
      state.orders=(state.orders||[]).filter(function(o){return String(o.code)!==String(code);});
      state.orders.push(receivedOrder100(rec));changed=true;
    });
    if(changed)receivedLocalSave100(map);
    return changed;
  }
  function receivedDefinitive100(e){
    if(!e)return false;
    if(e.code==="SHIP_ACTION_IN_PROGRESS"||e.code==="POS_WRITE_UNVERIFIED"
      ||e.code==="POS_WRITE_FAILED"||e.code==="UPSTREAM_DOWN")return false;
    return [400,403,404,409].indexOf(Number(e.status||e.httpStatus))>=0;
  }
  function shipResultRecordNow(o,code,label,reason,codGot,path,body){
    /* v72 không chặn theo trạng thái đệm client; máy chủ đọc POS
       tươi bằng Key Ship riêng và trả lỗi ngắn nếu chưa đạt. */
    if(shipResultLocks[code])return shipResultLocks[code];
    var okBtn=document.getElementById("modalOk");
    var oldText=okBtn?okBtn.textContent:"";
    if(okBtn){okBtn.disabled=true;okBtn.textContent="Đang ghi…";}
    var optimistic100=/\/ship-pos\/confirm$/.test(path)&&label==="Đã nhận";
    var before100=null,rec100=null;
    if(optimistic100){
      before100={stage:o.stage,result:o.result,reason:o.reason,day:o.day,
        time:o.time,codCollected:o.codCollected,feeCollected:o.feeCollected,
        posStatus:o.posStatus,posStatusCode:o.posStatusCode};
      rec100={code:String(code),cust:o.cust||"",phone:o.phone||"",addr:o.addr||"",
        cod:o.cod==null?null:Number(o.cod),
        fee:o.fee==null?(o.partnerFee==null?null:Number(o.partnerFee)):Number(o.fee),
        shippingFee:o.shippingFee==null?null:Number(o.shippingFee),
        partnerFee:o.partnerFee==null?(o.fee==null?null:Number(o.fee)):Number(o.partnerFee),
        ship:o.ship||((window.VITOT_AUTH_USER||{}).name||""),sale:o.sale||"",
        day:todayIso(),at:Date.now(),body:body,pending:true};
      receivedLocalPut100(rec100);
      if(window.vitotShipDoneRemember)window.vitotShipDoneRemember(code);
      o.posStatus="";o.stage="done";o.result="Đã nhận";o.reason="";
      o.day="today";o.codCollected=o.cod;o.feeCollected=rec100.fee;
      o.localReceived100=true;
      closeModal();render();
    }
    var attempt100=function(triesLeft){
      return api(path,body,optimistic100?{timeout:45000}:null).then(function(j){
        if(optimistic100&&rec100){
          rec100.pending=false;receivedLocalPut100(rec100);
        }
        return j;
      }).catch(function(e){
        if(optimistic100&&!receivedDefinitive100(e)&&triesLeft>0){
          return new Promise(function(res){setTimeout(res,triesLeft>2?5000:15000);})
            .then(function(){return attempt100(triesLeft-1);});
        }
        throw e;
      });
    };
    var job=attempt100(optimistic100?3:0).then(function(){
      if(window.vitotShipDoneRemember)window.vitotShipDoneRemember(code);
      if(!optimistic100){
        o.posStatus="";
        if(typeof completeOrder==="function")completeOrder(o,label,reason||"",codGot);
      }
      closeModal();render();
      if(typeof toast==="function")
        toast("ok","Đã ghi nhận "+label+" đơn "+code);
      reloadAll("ship");
      return true;
    }).catch(function(e){
      if(optimistic100&&!receivedDefinitive100(e)){
        /* Timeout/mất đáp: POS có thể đã ghi. Giữ ẩn + ví, không
           báo lỗi 20 giây; bản ghi bền sẽ thử lại khi mở ví/app. */
        return true;
      }
      if(optimistic100&&before100){
        receivedLocalDelete100(code);
        if(window.vitotShipDoneForget)window.vitotShipDoneForget(code);
        Object.keys(before100).forEach(function(k){o[k]=before100[k];});
        delete o.localReceived100;render();
      }
      shipResultError(code,e);
      return false;
    }).then(function(done){
      delete shipResultLocks[code];
      if(okBtn&&document.body.contains(okBtn)){
        okBtn.disabled=false;okBtn.textContent=oldText;
      }
      return done;
    });
    shipResultLocks[code]=job;
    return job;
  }
  setTimeout(shipResultLegacyFlush,1200);

  function shipResult(code,label,el){
    var o=(typeof findOrder==="function")?findOrder(code):null;
    /* v26 June chốt cứng: nút xác nhận đã hiện là bấm xong, handler
       không kiểm tra lại điều kiện phụ (ảnh/POS lệch/gắn ảnh).
       v99 June chốt: bỏ hộp xác nhận Đã nhận, ấn là ghi POS ngay
       bằng Key Ship, đơn tính ngay; khóa bấm đúp shipResultLocks
       trong shipResultRecordNow giữ nguyên, nút khóa tới khi xong. */
    if(!o){toast("err","Không thấy đơn "+code+" trên màn hình");return;}
    if(el&&el.disabled)return;
    if(el)el.disabled=true;
    shipResultRecordNow(o,code,label,"",o.cod,
      "/api/legacy/ship-pos/confirm",
      {orderId:Number(code),posStatusCode:Number(o.posStatusCode)||0,cod:o.cod==null?null:Number(o.cod),shippingFee:o.shippingFee==null?null:Number(o.shippingFee),partnerFee:o.partnerFee==null?(o.fee==null?null:Number(o.fee)):Number(o.partnerFee)})
      .then(function(done){
        if(!done&&el&&document.body.contains(el))el.disabled=false;
      });
  }
  function shipOutcome(code,label){
    var o=(typeof findOrder==="function")?findOrder(code):null;
    /* v26 June chốt cứng: nút xác nhận đã hiện là bấm xong, handler
       không kiểm tra lại điều kiện phụ (ảnh/POS lệch/gắn ảnh). */
    if(!o){toast("err","Không thấy đơn "+code+" trên màn hình");return;}
    var outcome=label==="Hủy"?"cancel":label==="Hoàn 1 phần"?"partial":"return";
    var isPartial=outcome==="partial";
    var body='<div class="d-row"><span>Khách</span><b>'+esc(o.cust||"")+" · "+esc(o.phone||"")+"</b></div>"
      +'<div class="d-row"><span>COD cần thu</span><b>'+esc(fmtMoney(o.cod))+"</b></div>"
      +(isPartial?'<div style="margin-top:10px">'
        +fieldHTML(["codGot","COD đã thu được (đ)","number",
          String(Math.round((o.cod||0)/2/1000)*1000),"",1])+"</div>":"")
      +fieldHTML(["reason","Lý do (cần nhập)","textarea","","Nhập lý do cụ thể",1]);
    openModal(label+" đơn "+code,"Ghi lý do rồi bấm Xác nhận.",body,
      "Xác nhận",function(){
        var v=readForm([["reason","Lý do","textarea","","",1]]);
        if(!v){toast("err","Chưa nhập lý do");return;}
        var codGot=0;
        if(isPartial){
          var cg=document.getElementById("f_codGot");codGot=cg?Number(cg.value):0;
          if(isNaN(codGot)||codGot<0||codGot>(o.cod||0)){
            toast("err","COD đã thu cần từ 0 đến "+fmtMoney(o.cod));return;
          }
        }
        shipResultRecordNow(o,code,label,v.reason,codGot,
          "/api/legacy/ship-pos/outcome",
          {orderId:Number(code),outcome:outcome,reason:v.reason,codCollected:codGot,posStatusCode:Number(o.posStatusCode)||0});
      });
  }


  /* v63 June chốt 23/12/2026: ảnh Ship CHỈ lưu trên máy Ship,
     không tải Drive nữa — nhận/giao thành công app + POS đã ghi
     nhận. Giữ đơn chụp ảnh xong hiện 4 nút NGAY như cũ; tín hiệu
     nhẹ proof-captured vẫn ghi pickedAt/proofAt + kích hoạt hố
     chờ Vận đơn (ghi POS bằng key Ship), ảnh nén lưu IndexedDB
     trên máy, tự dọn sau 3 ngày. Quét trực tiếp không qua đây. */
  var proofPendingJobs={};
  /* v23 ảnh bill lưu IndexedDB trên máy Ship ngay khi chụp;
     v63 bỏ hẳn lượt gửi Drive: bản ghi máy là bản duy nhất,
     xem offline ở tab Ảnh bill, quá 3 ngày tự dọn khỏi máy.
     Ảnh Drive cũ trên máy chủ không đụng, vẫn xem được như cũ. */
  var VT_PHOTO_DB="vitot-ship-photos-v23",VT_PHOTO_STORE="pending",VT_PHOTO_KEEP_MS=3*86400000;
  function photoDb(){
    return new Promise(function(res,rej){
      if(typeof indexedDB==="undefined"){rej(new Error("Máy không hỗ trợ lưu ảnh tạm"));return;}
      var rq=indexedDB.open(VT_PHOTO_DB,1);
      rq.onupgradeneeded=function(){
        var db=rq.result;
        if(!db.objectStoreNames.contains(VT_PHOTO_STORE))
          db.createObjectStore(VT_PHOTO_STORE,{keyPath:"id"});
      };
      rq.onsuccess=function(){res(rq.result);};
      rq.onerror=function(){rej(rq.error||new Error("Không mở được bộ nhớ ảnh"));};
      rq.onblocked=function(){rej(new Error("Bộ nhớ ảnh đang bị tab khác giữ, đóng tab cũ rồi Thử lại"));};
    });
  }
  function photoDbTx(mode,fn){
    return photoDb().then(function(db){
      return new Promise(function(res,rej){
        var tx=db.transaction(VT_PHOTO_STORE,mode);
        var store=tx.objectStore(VT_PHOTO_STORE);
        var out;
        try{out=fn(store);}catch(e){rej(e);return;}
        tx.oncomplete=function(){db.close();res(out&&out.result!==undefined?out.result:out);};
        tx.onerror=function(){db.close();rej(tx.error||new Error("Lưu ảnh tạm lỗi"));};
        tx.onabort=function(){db.close();rej(tx.error||new Error("Lưu ảnh tạm bị hủy"));};
      });
    });
  }
  function photoDbPut(rec){
    return photoDbTx("readwrite",function(st){return st.put(rec);})
      .then(function(){
        /* v86: ghi xong đọc lại đúng id + blob mới coi là đã lưu
           thật trên máy; put không lỗi chưa đủ bằng chứng. */
        return photoDbTx("readonly",function(st){return st.get(rec.id);});
      }).then(function(row){
        if(!row||!row.blob||!row.blob.size)
          throw new Error("Ảnh chưa lưu được vào máy");
        return row;
      });
  }
  function photoDbDel(id){return photoDbTx("readwrite",function(st){return st.delete(id);});}
  function photoDbAll(){
    return photoDbTx("readonly",function(st){return st.getAll();})
      .then(function(rows){
        return (rows||[]).sort(function(a,b){
          return (Number(a.capturedMs)||0)-(Number(b.capturedMs)||0)
            ||String(a.id).localeCompare(String(b.id));});
      });
  }
  function photoStorageWarn(){
    if(!(navigator.storage&&navigator.storage.estimate))return;
    navigator.storage.estimate().then(function(e){
      if(e&&e.quota&&e.usage/e.quota>0.85&&typeof toast==="function")
        toast("err","Bộ nhớ máy gần đầy, ảnh có thể không lưu thêm được trên máy");
    }).catch(function(){});
  }
  function unsentPhotoCount(){
    return Object.keys(proofPendingJobs).filter(function(id){
      return !proofPendingJobs[id].localDone;}).length;
  }
  function unsentSignalCount(){
    return Object.keys(proofPendingJobs).filter(function(id){
      var j=proofPendingJobs[id];
      return j.localDone&&!j.signalDone&&!j.billOnly;}).length;
  }
  function renderUnsentBadge(){
    var n=unsentPhotoCount(),ns=unsentSignalCount();
    var el=document.getElementById("vtUnsentPhotos");
    var u=window.VITOT_AUTH_USER||{};
    if(u.dept!=="ship"||(!n&&!ns)){if(el)el.remove();return;}
    if(!el){
      el=document.createElement("button");
      el.id="vtUnsentPhotos";el.type="button";
      el.style.cssText="position:fixed;right:12px;bottom:84px;z-index:60;"
        +"border:0;border-radius:999px;padding:8px 12px;"
        +"background:#1F6B2E;color:#fff;font-size:13px;"
        +"box-shadow:0 4px 14px rgba(0,0,0,.25)";
      el.addEventListener("click",function(){
        window.vitotRetryShipPhotos();
      });
      document.body.appendChild(el);
    }
    el.textContent=n?n+" ảnh chưa lưu xong trên máy · Thử lại"
      :ns+" ảnh đã lưu trên máy · chưa ghi POS · Thử lại";
  }
  window.vitotUnsentShipPhotos=unsentPhotoCount;
  function proofOnline(){return typeof navigator==="undefined"||navigator.onLine!==false;}
  function proofConnError(e){
    if(!proofOnline())return true;
    var st=e&&Number(e.status);
    if(!st)return true; /* fetch TypeError / AbortError: không tới máy chủ */
    return st===408||st===429||st>=500;
  }
  function proofLock(o,job,notify){
    /* v28 June: đã chụp ảnh/hiện nút thì không khóa lại vì mạng
       hay POS. v63 ảnh chỉ lưu máy, không còn lượt gửi nền. */
    if(!o||job.attached)return;
    job.connectionLost=true;
    o.proofPending=true;o.proofAttachRequired=false;
    o.proofConnectionLost=false;o.proofRequired=false;
    o.resultReady=Number(o.posStatusCode)===2;
  }
  function proofUnlock(o,job,j){
    job.attached=true;job.connectionLost=false;
    o.proofPending=false;o.proofAttachRequired=false;
    o.proofConnectionLost=false;o.proofRequired=false;
    o.proofUploadFailed=false;o.photo=true;o.picked=true;
    o.resultReady=Number(o.posStatusCode)===2;
    if(j&&j.id)o.proofPhotoId=j.id;
    if(j&&j.proofAt)o.proofAt=j.proofAt;
  }
  function proofSignalWait(code){
    /* v26 June chốt cứng: đã hiện nút xác nhận là xong — không chờ
       tín hiệu chụp/lưu ảnh trên máy. */
    return Promise.resolve(true);
  }
  /* Ảnh của Ship xếp theo THỜI GIAN CHỤP. Dòng ảnh: [mã đơn,
     chữ giờ chụp, url, khóa cục bộ/fileId cũ, capturedMs,
     tên Ship, id bản ghi cũ, trạng thái, id ảnh trên máy]. */
  function billCaptureText(ms){
    var d=new Date(Number(ms)||Date.now());
    try{
      var p={};new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
        day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",
        hour12:false}).formatToParts(d).forEach(function(x){p[x.type]=x.value;});
      var t=new Date();var tp={};
      new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
        day:"2-digit",month:"2-digit"}).formatToParts(t)
        .forEach(function(x){tp[x.type]=x.value;});
      return (p.day===tp.day&&p.month===tp.month?"Hôm nay "
        :p.day+"/"+p.month+" ")+p.hour+":"+p.minute;
    }catch(e){return "Vừa xong";}
  }
  function sortShipBills(){
    (state.shipProofBills||[]).sort(function(a,b){
      return (Number(b[4])||0)-(Number(a[4])||0);});
  }
  function upsertLocalBill(code,capturedMs,url,photoId,shipName){
    var me=window.VITOT_AUTH_USER||{};
    var key="bill-local-"+String(photoId||(capturedMs+"-"+String(code||"")));
    state.shipProofBills=(state.shipProofBills||[])
      .filter(function(b){return b[3]!==key&&!(photoId&&b[8]===photoId);});
    var entry=[String(code||""),billCaptureText(capturedMs),url||"",
      key,capturedMs,shipName||me.name||"",0,"Đang lưu trên máy",photoId||""];
    state.shipProofBills.push(entry);sortShipBills();
    return entry;
  }
  function startShipProofBackground(o,file,capturedMs,opts){
    opts=opts||{};
    var photoId=String(opts.photoId||("photo-"+Date.now()+"-"
      +Math.random().toString(36).slice(2,10)));
    if(proofPendingJobs[photoId])return proofPendingJobs[photoId];
    var code=String(o.code);
    var wasVandonWait=o.claimMethod==="vandon-wait";
    o.photo=true;o.picked=true;o.proofUploadFailed=false;
    o.proofPending=true;
    o.proofAttachRequired=false;
    o.proofConnectionLost=false;
    o.proofRequired=false;
    o.resultReady=Number(o.posStatusCode)===2;
    capturedMs=Number(capturedMs)||Date.now();
    o.proofCapturedMs=capturedMs;
    o.proofAt=new Date(capturedMs).toISOString();
    var localBill=upsertLocalBill(code,capturedMs,
      (typeof URL!=="undefined"&&URL.createObjectURL)
        ?URL.createObjectURL(file):"",photoId);
    var job={file:file,blob:opts.blob||null,photoId:photoId,code:code,
      wasVandonWait:wasVandonWait,billOnly:!!opts.billOnly,
      capturedMs:capturedMs,localBill:localBill,
      signal:null,signalDone:!!opts.billOnly,signalFailed:false,
      localDone:false,localFailed:false,attached:false,
      connectionLost:false,signalRunning:false,persistRunning:false};
    proofPendingJobs[photoId]=job;
    renderUnsentBadge();
    function setPhotoStatus(txt){
      if(job.localBill)job.localBill[7]=txt;
      renderUnsentBadge();
      if(state.screen==="anh-bill")render();
    }
    job.setStatus=setPhotoStatus;
    function current(){return proofPendingJobs[photoId]===job;}
    function finishJob(){
      if(!current()||!job.localDone||!(job.signalDone||job.signalFailed))return;
      job.attached=true;
      o.proofPending=false;o.proofAttachRequired=false;
      o.proofConnectionLost=false;o.proofRequired=false;
      o.resultReady=Number(o.posStatusCode)===2;
      delete proofPendingJobs[photoId];
      renderUnsentBadge();
      if(state.screen==="anh-bill"||state.screen==="don-cua-toi")render();
    }
    /* Nén + lưu IndexedDB trên máy Ship. Đây là bản duy nhất của
       ảnh (v63 không tải Drive); lỗi bộ nhớ giữ blob trong RAM +
       badge Thử lại, không gửi đi đâu thay thế. */
    function persistLocal(){
      if(job.localDone||job.persistRunning)return job.persisted;
      job.persistRunning=true;job.localFailed=false;
      setPhotoStatus("Đang lưu trên máy");
      var me=window.VITOT_AUTH_USER||{};
      function putBlob(blob){
        return photoDbPut({id:photoId,orderId:Number(code)||0,
          orderCode:code,shipId:String(me.id||""),shipName:me.name||"",
          billOnly:job.billOnly,capturedMs:capturedMs,blob:blob,
          type:blob.type||file.type||"image/jpeg",
          status:"local",attempt:0,posState:job.billOnly?"not-needed":"pending"});
      }
      /* v86 gốc ảnh không lưu: trước đây phải nén xong mới put;
         nén lỗi/quá 450KB/HEIC treo là không có bản nào trong
         IndexedDB, Thử lại lặp đúng lỗi. Nay lưu bản gốc (Blob)
         vào máy + đọc lại kiểm chứng TRƯỚC, rồi nén thay bản nhẹ
         ở nền; nén lỗi vẫn giữ bản gốc 3 ngày. */
      var original=job.blob||(file&&file.slice
        ?file.slice(0,file.size,file.type||"image/jpeg"):file);
      job.persisted=putBlob(original).then(function(){
          job.blob=original;job.localDone=true;o.photoLocalSaved=true;
          o.proofPending=!(job.signalDone||job.billOnly);
          setPhotoStatus("Đã lưu trên máy");
          photoStorageWarn();finishJob();
          if(!job.blobCompressed&&window.vitotCompressPhoto){
            job.blobCompressed=true;
            window.vitotCompressPhoto(file).then(function(blob){
              if(blob&&blob.size&&blob.size<original.size)
                return putBlob(blob).then(function(){job.blob=blob;});
            }).catch(function(){/* giữ bản gốc đã lưu */});
          }
          return original;
        }).then(function(){
          job.persistRunning=false;
          return job.blob;
        }).catch(function(e){
          job.persistRunning=false;job.localFailed=true;
          o.photoLocalSaved=false;o.proofUploadFailed=true;
          setPhotoStatus("Chưa lưu được trên máy");
          if(typeof toast==="function")
            toast("err","Chưa lưu được ảnh vào máy, giữ app mở rồi bấm Thử lại");
          renderUnsentBadge();
          return null;
        });
      return job.persisted;
    }
    function runSignal(){
      if(job.signalDone||job.signalRunning||job.attached)return job.signal;
      if(!proofOnline()){proofLock(o,job,false);return null;}
      job.signalRunning=true;
      job.signal=api("/api/legacy/ship-pos/proof-captured",
        {orderId:Number(code)}).then(function(j){
          job.signalRunning=false;job.signalDone=true;
          if(!current())return true;
          if(j&&j.proofAt)o.proofAt=j.proofAt;
          if(j&&Number(j.posStatus))o.posStatusCode=Number(j.posStatus);
          if(j&&j.claimMethod)o.claimMethod=j.claimMethod;
          o.photo=true;o.picked=true;o.proofRequired=false;
          o.resultReady=j&&typeof j.resultReady==="boolean"
            ?j.resultReady:Number(o.posStatusCode)===2;
          if(j&&(Number(j.posStatus)===8||Number(j.posStatus)===9)
              &&typeof toast==="function")
            toast("ok",shipStatusMessage51(j.posStatus));
          finishJob();
          return true;
        }).catch(function(e){
          job.signalRunning=false;
          if(!current())return true;
          if(e&&e.code==="POS_CANCELED_DELETED"){
            job.signalDone=true;job.signalFailed=true;
            o.proofPending=false;o.proofRequired=false;o.resultReady=false;
            delete proofPendingJobs[photoId];
            shipTerminalRemove79(code,e.posStatus!=null?e.posStatus:(e.body&&e.body.posStatus));
            renderUnsentBadge();
            return false;
          }
          if(proofConnError(e)){
            /* Mất kết nối: ảnh vẫn lưu máy, ghi nhận chụp thử lại
               bằng badge; nút kết quả giữ nguyên như cũ. */
            proofLock(o,job,true);
            if(typeof toast==="function")toast("err","Chưa ghi được ảnh đơn "+code+", thử lại sau.");
            renderUnsentBadge();
            return false;
          }
          job.signalFailed=true;
          if(e&&["SHIP_POS_KEY_REQUIRED","SHIP_POS_KEY_INVALID","POS_WRITE_FAILED",
              "SHIP_KEY_CANNOT_READ_ORDER","SHIP_KEY_WRITE_UNVERIFIED",
              "POS_IGNORED_NOTE_WRITE","SHIP_KEY_NO_EDIT_PERMISSION",
              "SHIP_KEY_WRITE_FAILED","CLAIM_REQUIRED","CLAIM_CHANGED",
              "SHIPNOTE_SKIPPED_AFTER_UNCLAIM"].indexOf(e.code)>=0){
            /* Ghi POS lỗi: vẫn hố chờ, hiện lại nút Chụp ảnh. */
            o.claimMethod=job.wasVandonWait?"vandon-wait":"reserve";
            o.picked=false;o.photo=false;o.proofAt="";
            o.proofPending=false;o.proofRequired=true;o.resultReady=false;
            job.signalFailed=false; /* v70 giữ job để Thử lại ghi POS, không báo chụp xong giả */
            if(typeof toast==="function")toast("err",e.code==="SHIP_POS_KEY_REQUIRED"
              ?"Chưa có Key POS, liên hệ quản lí."
              :e.code==="SHIP_POS_KEY_INVALID"?"Key POS không còn hiệu lực, liên hệ quản lí."
              :(e.message||"Chưa ghi được POS, thử lại sau."));
            render();renderUnsentBadge();return false;
          }
          if(e&&e.code==="SHIP_POS_KEY_REQUIRED"){
            o.proofPending=false;
            if(typeof toast==="function")toast("err","Chưa có Key POS, liên hệ quản lí.");
            finishJob();return false;
          }
          job.connectionLost=true;
          o.picked=false;o.photo=false;o.proofAt="";
          o.proofPending=false;o.proofRequired=true;o.resultReady=false;
          if(typeof toast==="function")toast("err",(e&&e.message)||("Chưa ghi được ảnh đơn "+code+", thử lại sau."));
          render();renderUnsentBadge();
          return false;
        });
      return job.signal;
    }
    job.retryNow=function(){
      if(job.attached)return job.persisted;
      if(!job.localDone)persistLocal();
      if(!job.signalDone){job.signalFailed=false;runSignal();}
      renderUnsentBadge();
      return job.persisted;
    };
    persistLocal();
    runSignal();
    return job;
  }
  window.vitotQueueShipPhoto=function(code,file,capturedMs,photoId){
    return startShipProofBackground(
      {code:String(code||"0"),posStatusCode:0},file,
      capturedMs||Date.now(),{billOnly:true,photoId:photoId||""});
  };
  window.addEventListener("online",function(){
    window.vitotRetryShipPhotosOnline86=true;
    if(window.vitotRetryShipPhotos)window.vitotRetryShipPhotos();});
  window.vitotRetryShipPhotos=function(){
    Object.keys(proofPendingJobs).forEach(function(id){
      var job=proofPendingJobs[id];
      if(job&&job.retryNow)job.retryNow();
    });
    renderUnsentBadge();
  };
  /* Mở lại app / vào tab Ảnh bill: nạp ảnh còn hạn từ IndexedDB
     của đúng Ship đang đăng nhập, ảnh quá 3 ngày tự dọn khỏi máy.
     Bản ghi pending đời cũ (chưa kịp gửi Drive) từ v63 cũng chỉ
     ở lại máy theo chốt mới, không gửi đi nữa. */
  var localPhotosLoading=false;
  function loadLocalShipPhotos(){
    var u=window.VITOT_AUTH_USER||{};
    if(u.dept!=="ship"||localPhotosLoading)return Promise.resolve(false);
    localPhotosLoading=true;
    var cutoff=Date.now()-VT_PHOTO_KEEP_MS;
    return photoDbAll().then(function(rows){
      var mine=[];
      (rows||[]).forEach(function(r){
        if(!r||!r.id)return;
        if((Number(r.capturedMs)||0)<cutoff){
          photoDbDel(r.id).catch(function(){});return;
        }
        if(r.shipId&&u.id&&String(r.shipId)!==String(u.id))return;
        if(!r.blob)return;
        mine.push(r);
      });
      var seen={};
      mine.forEach(function(r){seen[r.id]=1;});
      /* Giữ dòng ảnh Drive cũ đã có trong state (nếu có), bỏ dòng
         cục bộ đã hết hạn/không còn trong máy. */
      state.shipProofBills=(state.shipProofBills||[]).filter(function(b){
        return !/^bill-local-/.test(String(b[3]||""))||seen[b[8]]||proofPendingJobs[b[8]];
      });
      mine.forEach(function(r){
        var code=String(r.orderCode||r.orderId||"");
        var entry=upsertLocalBill(code,Number(r.capturedMs)||Date.now(),
          (typeof URL!=="undefined"&&URL.createObjectURL)
            ?URL.createObjectURL(r.blob):"",r.id,r.shipName||u.name||"");
        entry[7]="Đã lưu trên máy";
        (state.orders||[]).forEach(function(o){
          if(String(o.code)===code){o.photoLocalSaved=true;
            if(o.proofAt||o.photo)o.proofPending=false;}});
      });
      sortShipBills();
      if(state.screen==="anh-bill")render();
      return true;
    }).catch(function(){return false;})
      .then(function(v){localPhotosLoading=false;return v;});
  }
  window.vitotLoadLocalShipPhotos=loadLocalShipPhotos;
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(loadLocalShipPhotos);
  setTimeout(loadLocalShipPhotos,1500);
  setInterval(function(){
    if(document.hidden)return;
    loadLocalShipPhotos(); /* dọn ảnh quá 3 ngày khi app đang mở */
    renderUnsentBadge();
  },60*60*1000);
  function openShipProofPhoto(o){
    if(!o)return;
    var body='<div class="d-row"><span>Khách</span><b>'+esc(o.cust||"")+" · "+esc(o.phone||"")+"</b></div>"
      +'<div class="d-row"><span>COD cần thu</span><b>'+esc(fmtMoney(o.cod))+"</b></div>"
      +'<div class="photo-box" id="vtShipProofBox" style="margin-top:10px"><div id="vtShipProofInner">'
      +ic("camera")+'<div>Chưa có ảnh đơn hàng</div>'
      +'<div class="proof-actions"><button type="button" class="btn tinted sm" id="vtShipProofCapture">'
      +ic("camera")+'Chụp ảnh</button><button type="button" class="btn gray sm" id="vtShipProofUpload">'
      +ic("img")+'Tải ảnh</button></div></div></div>'
      +'<input type="file" id="vtShipProofCaptureInput" accept="image/*" capture="environment" hidden>'
      +'<input type="file" id="vtShipProofUploadInput" accept="image/*" hidden>';
    openModal("Chụp ảnh đơn hàng "+o.code,
      shipStatusMessage51(o.posStatusCode||(o.stage==="dong"?8:o.stage==="cho"?9:0)),body,"Đóng",function(){
        closeModal();
      });
    function bind(){
      var c=document.getElementById("vtShipProofCapture"),
          u=document.getElementById("vtShipProofUpload");
      if(c)c.onclick=function(){var i=document.getElementById("vtShipProofCaptureInput");i.value="";i.click();};
      if(u)u.onclick=function(){var i=document.getElementById("vtShipProofUploadInput");i.value="";i.click();};
    }
    function onFile(input){
      if(window.vitotShipReadOnly&&window.vitotShipReadOnly()){
        input.value="";toast("err","Chưa có Key POS, liên hệ quản lí.");return;
      }
      var f=input.files&&input.files[0];if(!f)return;
      if(f.type&&f.type.indexOf("image/")!==0){
        toast("err","Ảnh chưa đúng định dạng, chụp hoặc tải ảnh khác");return;}
      /* v47 June chốt: chụp xong hiện 4 nút NGAY, không xem lại/
         xác nhận lưu ảnh. Mở nút trước, ảnh chạy nền; nền lỗi
         cũng không khóa/mất nút. */
      o.photo=true;o.picked=true;o.proofPending=true;
      o.proofAttachRequired=false;o.proofConnectionLost=false;
      o.proofRequired=false;o.resultReady=Number(o.posStatusCode)===2;
      var capturedMs=Date.now();
      o.proofAt=new Date(capturedMs).toISOString();
      try{startShipProofBackground(o,f,capturedMs);}catch(_e){
        o.proofPending=false;o.resultReady=Number(o.posStatusCode)===2;o.proofRequired=false;
      }
      closeModal();render();
      toast("ok",Number(o.posStatusCode)===2?"Đã chụp ảnh đơn "+o.code:shipStatusMessage51(o.posStatusCode||(o.stage==="dong"?8:o.stage==="cho"?9:0)));
    }
    bind();
    document.getElementById("vtShipProofCaptureInput").addEventListener("change",function(){onFile(this);});
    document.getElementById("vtShipProofUploadInput").addEventListener("change",function(){onFile(this);});
  }
  window.vitotOpenShipProofPhoto=openShipProofPhoto;

  /* ---------- SHIP: Ví tiền đọc Neon Ship, Ảnh bill trên máy ---------- */
  var walletAt=0,billAt=0;
  function loadShipWalletBills(force,which){
    var u=window.VITOT_AUTH_USER||{};
    if(u.dept!=="ship"||!window.vitotApiFetch)return;
    receivedRestore100(); /* v100 ví hiện ngay bản ghi máy */
    /* v63: màn Ví kéo my-today như cũ; màn Ảnh bill chỉ đọc
       IndexedDB trên máy Ship, không gọi bill-photos/Drive nữa
       (tiết kiệm một lượt API + ảnh không qua đường truyền). */
    var onWallet=state.screen==="tien-cua-toi";
    var onBill=state.screen==="anh-bill";
    if(!force&&!onWallet&&!onBill)return;
    var wantWallet=which?which==="wallet":(onWallet||(!onBill&&force));
    var wantBill=which?which==="bill":(onBill||(!onWallet&&force));
    var now=Date.now();
    if(wantWallet&&!force&&now-walletAt<120000)wantWallet=false;
    if(wantBill&&!force&&now-billAt<120000)wantBill=false;
    if(!wantWallet&&!wantBill)return;
    if(wantWallet)walletAt=now;
    if(wantBill)billAt=now;
    if(wantWallet)api("/api/legacy/ship-pos/my-today?day=today").then(function(j){
      if(!j||!Array.isArray(j.rows))return;
      var rows=j.rows;
      var done=rows.map(function(r){
        return {code:String(r.orderId),cust:r.customer||"",phone:r.phone||"",
          addr:r.address||"",note:"",items:[],total:r.cod,cod:r.cod,
          codCollected:r.cod,fee:r.partnerFee,stage:"done",
          result:r.resultLabel||"Đã nhận",ship:u.name||"",
          sale:r.saleCreatorName||"",day:"today",history:[]};
      });
      var serverDone={};done.forEach(function(o){serverDone[String(o.code)]=1;});
      var localMap=receivedLocalLoad100(),localDone=[];
      Object.keys(localMap).forEach(function(code){
        var rec=localMap[code];
        if(!rec||rec.day!==todayIso()){delete localMap[code];return;}
        if(serverDone[code]){delete localMap[code];return;}
        localDone.push(receivedOrder100(rec));
        if(rec.pending&&rec.body&&!shipResultLocks[code]){
          var ro=receivedOrder100(rec);
          shipResultRecordNow(ro,code,"Đã nhận","",ro.cod,
            "/api/legacy/ship-pos/confirm",rec.body);
        }
      });
      receivedLocalSave100(localMap);
      var keep=(state.orders||[]).filter(function(o){return o.stage!=="done";});
      var seen={};keep.forEach(function(o){seen[o.code]=1;});
      state.orders=keep.concat(done.concat(localDone).filter(function(o){
        if(seen[o.code])return false;seen[o.code]=1;return true;}));
      if(state.screen==="tien-cua-toi")render();
    }).catch(function(){});
    if(wantBill)loadLocalShipPhotos();
  }
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(loadShipWalletBills);
  setInterval(function(){if(document.hidden)return;/* v100 màn Ví đang mở thì đối soát cả ngoài 21:00, throttle 120s trong load */loadShipWalletBills();},120000);
  document.addEventListener("click",function(e){
    if(e.target&&e.target.closest&&e.target.closest("[data-screen]"))
      setTimeout(function(){
        if(["tien-cua-toi","anh-bill"].indexOf(state.screen)>=0)loadShipWalletBills(false);
      },80);
  },true);

  /* ---------- VẬN ĐƠN: gán/đổi/hủy gán thật ----------
     Trước đây Điều phối chỉ sửa state cục bộ + workflow cũ
     (order-assign) nên Ship không thấy đơn trong Đơn của tôi,
     tải lại mất gán. Nay gọi đúng /vandon/assign (claim reserve,
     chờ chụp ảnh như Giữ đơn) + /ship-pos/unclaim; SSE
     pool-changed báo Ship/Admin/Vận đơn cùng nạp lại hồ. */
  /* v61 gốc Vận đơn không hiện tên Ship để gán: SHIP5 bị làm
     trống lúc khởi động và Vận đơn không nạp hr.people (bộ phận
     nào Neon đó) nên dropdown gán đơn lẻ/hàng loạt trống trơn.
     Nay mở hộp gán mới gọi /vandon/ships (RAM máy chủ, vài trăm
     byte, không Neon/POS): hiện đủ 5 Ship, chưa key ghi rõ
     "Chưa có Key POS" ngay trên lựa chọn nhưng vẫn chọn/đẩy hố
     chờ được (key chỉ xét lúc Ship chụp ảnh như v60). */
  var vandonShipsCache=null,vandonShipsAt=0,vandonShipsJob=null;
  function vandonShipKeyMap(){
    var m={};(vandonShipsCache||[]).forEach(function(x){m[x.name]=!!x.hasPosKey;});
    return m;
  }
  function loadVandonShips(force){
    if(!force&&vandonShipsCache&&Date.now()-vandonShipsAt<60000)
      return Promise.resolve(vandonShipsCache);
    if(vandonShipsJob)return vandonShipsJob;
    vandonShipsJob=window.vitotApiFetch("/api/legacy/vandon/ships").then(function(j){
      var ships=(j&&j.ships)||[];
      if(ships.length){
        vandonShipsCache=ships;vandonShipsAt=Date.now();
        try{
          var names=ships.map(function(x){return x.name;});
          if(typeof SHIP5!=="undefined")
            SHIP5.splice.apply(SHIP5,[0,SHIP5.length].concat(names));
        }catch(e){}
      }
      vandonShipsJob=null;
      return vandonShipsCache||[];
    }).catch(function(){vandonShipsJob=null;return vandonShipsCache||[];});
    return vandonShipsJob;
  }
  function annotateShipSelect(sel){
    if(!sel)return;
    var ships=vandonShipsCache||[];
    if(!ships.length)return;
    var cur=sel.value;
    sel.innerHTML=ships.map(function(x){
      return '<option value="'+esc(x.name)+'">'+esc(x.name)
        +(x.hasPosKey?"":" — Chưa có Key POS")+"</option>";
    }).join("");
    if(cur&&ships.some(function(x){return x.name===cur;}))sel.value=cur;
    sel.disabled=false;
  }
  function annotateAssignModal(){
    annotateShipSelect(document.getElementById("f_ship"));
    annotateShipSelect(document.getElementById("f_bulkShip"));
  }
  /* Mở hộp Gán ship/Đổi ship/Gán hàng loạt: nạp danh sách Ship
     trước rồi mới mở, hộp hiện đủ tên ngay lần đầu. Lỗi nạp vẫn
     mở hộp với danh sách sẵn có, không chặn thao tác. */
  document.addEventListener("click",function(e){
    var el=e.target&&e.target.closest?e.target.closest("[data-act]"):null;
    if(!el)return;
    var act=el.getAttribute("data-act")||"";
    if(act!=="form:assign"&&act!=="dispatch-bulk-assign")return;
    /* v93: mở hộp ngay, danh sách Ship bổ sung song song. */
    setTimeout(annotateAssignModal,0);
    if(!(vandonShipsCache&&Date.now()-vandonShipsAt<60000))
      loadVandonShips(true).then(annotateAssignModal).catch(function(){});
  },true);
  var vandonAssignLocks={};
  function vandonAssign(ids,shipName,prevShip){
    var clean=(ids||[]).map(function(x){
      return Number(String(x).replace(/\D/g,""));})
      .filter(function(n){return /^\d{6}$/.test(String(n));});
    if(!clean.length){toast("err","Chưa chọn đơn POS mã 6 số nào để gán");return Promise.resolve(false);}
    if(!shipName){toast("err","Chưa chọn ship nhận đơn");return Promise.resolve(false);}
    var assignLockKey=clean.join(",")+"|"+shipName+"|"+(prevShip||"");
    if(vandonAssignLocks[assignLockKey])return vandonAssignLocks[assignLockKey];
    var doAssign=function(){
      return api("/api/legacy/vandon/assign",
        {orderIds:clean,shipName:shipName});
    };
    var chain=Promise.resolve(null);
    var current90=(state.orders||[]).filter(function(o){
      return Number(String(o.code||"").replace(/\D/g,""))===clean[0];})[0];
    if(prevShip&&prevShip!==shipName&&current90
        &&(Number(current90.posStatusCode)===2||current90.stage==="sent")){
      toast("err","Trạng thái Đã gửi hàng không hủy giữ được.");
      return Promise.resolve(false);
    }
    if(prevShip&&prevShip!==shipName&&clean.length===1){
      /* Đổi ship: gỡ claim cũ trước (Vận đơn/Admin gỡ hộ được),
         rồi gán nguyên tử cho ship mới. Gán không được thì đơn
         quay về hồ chung và báo rõ, không hiện gán giả. */
      chain=api("/api/legacy/ship-pos/unclaim",{orderId:clean[0],posStatusCode:current90?Number(current90.posStatusCode)||0:0});
    }
    var assignJob=chain.then(doAssign).then(function(j){
      var assigned=(j&&j.assigned)||[],skipped=(j&&j.skipped)||[];
      assigned.forEach(function(id){
        if(state.dispatchSelected)delete state.dispatchSelected[String(id)];
      });
      if(assigned.length)toast("ok","Đã đẩy "+assigned.length+" đơn vào hố chờ của "
        +shipName+" — Ship khác không thấy ở hồ chung, Ship chụp ảnh mới nhận đơn");
      if(assigned.length&&vandonShipsCache
          &&vandonShipKeyMap()[shipName]===false)
        toast("warn",shipName+" chưa có Key POS — đơn vẫn nằm hố chờ, "
          +"Ship chụp ảnh sẽ chưa ghi POS được, liên hệ quản lí nhập lại key");
      if(skipped.length&&skipped.every(function(x){return x.code==="SHIP_POS_KEY_REQUIRED"||x.code==="SHIP_POS_KEY_INVALID";}))
        toast("err",(skipped[0]&&skipped[0].reason)||("Chưa gán được cho "+shipName+": chưa có Key POS dùng được, liên hệ quản lí nhập lại key."));
      else if(skipped.length)toast("err","Chưa gán được "+skipped.length+" đơn: "
        +skipped.map(function(s){return s.orderId+" ("+(s.reason||"thử lại")+")";}).join(", "));
      reloadAll("ship");render();
      return assigned.length>0;
    }).catch(function(e){
      err(e,prevShip&&prevShip!==shipName
        ?"Chưa đổi được ship đơn "+clean[0]+" — kiểm tra lại hồ đơn"
        :"Chưa gán được đơn cho "+shipName);
      reloadAll("ship");render();
      return false;
    }).then(function(done){delete vandonAssignLocks[assignLockKey];return done;});
    vandonAssignLocks[assignLockKey]=assignJob;
    return assignJob;
  }
  var vandonUnassignLocks={};
  function vandonUnassign(code){
    var o=(typeof findOrder==="function")?findOrder(code):null;
    if(!o||!o.ship){toast("err","Đơn "+code+" hiện không có ship nào đang giữ");return;}
    if(Number(o.posStatusCode)===2||o.stage==="sent"){
      toast("err","Trạng thái Đã gửi hàng không hủy giữ được.");return;
    }
    if(vandonUnassignLocks[code])return;
    var prev=o.ship;
    openModal("Hủy gán đơn "+o.code+"?",
      "Đơn sẽ rời Đơn của tôi của "+prev+" và quay về hồ "
      +(o.stage==="sent"?"Chờ chuyển hàng":(typeof stageLabel==="function"?stageLabel(o):o.state||""))
      +".",
      '<div class="d-row"><span>Khách</span><b>'+esc(o.cust||"")+" · "+esc(o.phone||"")+"</b></div>"
      +'<div class="d-row"><span>COD cần thu</span><b>'+esc(fmtMoney(o.cod))+"</b></div>",
      "Hủy gán",function(){
        var ok=document.getElementById("modalOk");
        if(ok){ok.disabled=true;ok.textContent="Đang hủy gán…";}
        vandonUnassignLocks[code]=true;
        api("/api/legacy/ship-pos/unclaim",
          {orderId:Number(String(o.code).replace(/\D/g,"")),posStatusCode:Number(o.posStatusCode)||0})
        .then(function(j){
          var oid=String(o.code).replace(/\D/g,"");
          window.__vtShipUnclaimedIds=window.__vtShipUnclaimedIds||{};
          window.__vtShipUnclaimedIds[oid]={ship:prev,at:new Date().toISOString()};
          o.ship="";o.mine=false;o.picked=false;o.photo=false;
          o.proofRequired=false;o.proofPending=false;o.resultReady=false;
          o.claimMethod="";o.receive="";o.claimedAt="";
          var st=j&&Number(j.posStatus);
          if(st===8||st===9){o.posStatusCode=st;o.stage=st===8?"dong":"cho";
            o.state=st===8?"Đang đóng hàng":"Chờ chuyển hàng";}
          else if(o.stage!=="dong")o.stage="cho";
          closeModal();
          if(j&&(j.posShipnoteClear==="cleared"||j.posShipnoteClear==="waiting-cleared"))
            toast("ok","Đã hủy gán đơn "+o.code+" của "+prev+" — đơn đã quay về hồ Ship");
          else
            toast("warn","Đã hủy gán đơn "+o.code+" của "+prev+" — ghi chú POS đang cập nhật, app tự thử lại.");
          reloadAll("ship");render();
        }).catch(function(e){
          delete vandonUnassignLocks[code];
          closeModal();err(e,"Chưa hủy gán được đơn "+o.code+" — thử lại");
          reloadAll("ship");render();
        });
      });
  }
  /* Modal Gán ship hàng loạt của demo: chặn nút Lưu, gọi backend
     thật thay cho assignOrder cục bộ trong openDispatchBulkAssign. */
  document.addEventListener("click",function(e){
    var ok=e.target&&e.target.closest?e.target.closest("#modalOk"):null;
    if(!ok)return;
    var title=(document.getElementById("modalTitle")||{}).textContent||"";
    if(title!=="Gán ship hàng loạt")return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    var shipEl=document.getElementById("f_bulkShip");
    var ship=shipEl?shipEl.value:"";
    var ids=(state.orders||[]).filter(function(o){
      return state.dispatchSelected&&state.dispatchSelected[o.code]&&!o.ship;
    }).map(function(o){return o.code;});
    if(!ship){toast("err","Chưa chọn ship nhận loạt đơn");return;}
    if(!ids.length){toast("err","Chưa chọn đơn nào để gán ship hàng loạt");return;}
    ok.disabled=true;ok.textContent="Đang gán…";
    vandonAssign(ids,ship,"").then(function(done){
      ok.disabled=false;
      if(done)closeModal();
      else ok.textContent="Gán ship cho "+ids.length+" đơn";
    });
  },true);

  /* ---------- Chặn handleAct ---------- */
  if(typeof window.handleAct==="function"&&!window.__vtNeonDriveWrapped){
    window.__vtNeonDriveWrapped=true;
    var origAct=window.handleAct;
    window.handleAct=function(kind,arg,label,el){
      try{
        if(kind==="ship-confirm-photo"){
          var po=(typeof findOrder==="function")?findOrder(arg):null;
          openShipProofPhoto(po);return;
        }
        if(kind==="ship-result"){
          var p=String(arg||"").split("|");shipResult(p[0],p[1]||"Đã nhận",el);return;
        }
        if(kind==="ship-result-reason"){
          var p2=String(arg||"").split("|");shipOutcome(p2[0],p2[1]||"Hoàn");return;
        }
        if(kind==="ship-refresh"){
          if(window.vitotLoadShipPool89)window.vitotLoadShipPool89(true,true);
          loadShipWalletBills(true);return;
        }
        if(kind==="dispatch-unassign"){vandonUnassign(arg);return;}
        if(kind==="cod-pay-self"){
          if(el&&el.disabled)return;
          if(el)el.disabled=true;
          api("/api/legacy/ship-pos/cod-deposit",{date:todayIso()})
          .then(function(j){
            toast("ok",j&&j.already?"COD hôm nay đã nộp rồi"
              :"Đã ghi nhận nộp COD hôm nay — Thu ngân đối soát");
            loadShipWalletBills(true,"wallet");render();
          }).catch(function(e){if(el)el.disabled=false;err(e,"Chưa ghi được nộp COD");});
          return;
        }
        if(kind==="save-report"){
          var d=document.getElementById("repDate"),o=document.getElementById("repOrders"),
              l=document.getElementById("repLead"),n=document.getElementById("repNew"),
              r=document.getElementById("repRevenue");
          if(!d||!o||o.value===""||!l||l.value===""||!n||n.value===""||!r||r.value===""){
            toast("err","Chưa đủ ngày, số đơn, lead và doanh thu, kiểm tra lại");return;
          }
          var repBody={date:d.value,orders:Number(o.value),
            leads:Number(l.value),newOrders:Number(n.value),
            revenue:num(r.value)};
          api("/api/legacy/sale/report",repBody)
          .then(function(){
            toast("ok","Đã lưu báo cáo ngày "+d.value.split("-").reverse().join("/")
              +" vào Neon Sale");
            /* Cap nhat ngay state hien thi (khong cong don: ghi de
               dung ngay), khong keo lai db.sale toan bo chi de thay
               so vua nhap — truoc day reloadAll bi dem 15 phut chan
               nen so tren man cu toi 15 phut. */
            var meName=(window.VITOT_AUTH_USER||{}).name||"";
            state.myReports=state.myReports||{};
            var prevRep=state.myReports[repBody.date]||{};
            state.myReports[repBody.date]={orders:repBody.orders,
              lead:repBody.leads,newOrders:repBody.newOrders,
              rev:repBody.revenue,reported:true,
              reportTime:prevRep.reportTime||"",note:prevRep.note||"",
              edited:new Date().toISOString()};
            (state.salePeople||[]).forEach(function(x){
              if(x.name!==meName)return;
              if(repBody.date===todayIso())
                x.today={orders:repBody.orders,lead:repBody.leads,
                  newOrders:repBody.newOrders,rev:repBody.revenue,
                  reported:true,reportTime:(x.today||{}).reportTime||"",
                  note:(x.today||{}).note||"",
                  edited:new Date().toISOString(),
                  reportId:(x.today||{}).reportId||"",
                  reportDate:repBody.date};
              if(x.month&&repBody.date.slice(0,7)===todayIso().slice(0,7)){
                x.month.orders+=repBody.orders-(prevRep.orders||0);
                x.month.lead+=repBody.leads-(prevRep.lead||0);
                x.month.newOrders+=repBody.newOrders-(prevRep.newOrders||0);
                x.month.rev+=repBody.revenue-(prevRep.rev||0);
              }});
            render();
          }).catch(function(e){err(e,"Chưa lưu được báo cáo");});
          return;
        }
        if(kind==="check-in"||kind==="check-out"){
          var act=kind==="check-in"?"in":"out";
          var send=function(geo){
            api("/api/legacy/attendance",{action:act,
              deviceId:localStorage.getItem("vtDeviceId")||"",geo:geo||null})
            .then(function(j){
              toast("ok",act==="in"?"Đã vào ca "+((j.today||{}).in||"")
                :"Đã ra ca "+((j.today||{}).out||""));
              reloadAll("attendance");render();
            }).catch(function(e){err(e,act==="in"?"Chưa vào ca được":"Chưa ra ca được");});
          };
          if(navigator.geolocation){
            navigator.geolocation.getCurrentPosition(function(pos){
              send({status:"ok",lat:pos.coords.latitude,lng:pos.coords.longitude,
                accuracy:pos.coords.accuracy});
            },function(){send({status:"denied"});},{timeout:4000,maximumAge:60000});
          }else send(null);
          return;
        }
        if(kind==="weigh-out"||kind==="weigh-recall"||kind==="weigh-restock"||kind==="weigh-ordered"){
          var parts=String(arg||"").split("|");
          var t=(typeof weighTicket==="function")?weighTicket(parts[0]):null;
          var line=t&&t.lines?t.lines[Number(parts[1])]:null;
          var lineId=line&&(line.id||line.lineId);
          if(!lineId){toast("err","Chưa có mã dòng cân thật — tải lại phiếu cân rồi thử lại");
            if(window.vitotLoadWeighNeon)window.vitotLoadWeighNeon();return;}
          var path=kind==="weigh-out"?"/api/legacy/weigh/line/out"
            :kind==="weigh-restock"?"/api/legacy/weigh/line/restock"
            :kind==="weigh-ordered"?"/api/legacy/weigh/line/ordered"
            :"/api/legacy/weigh/line/reweigh";
          api(path,{lineId:Number(lineId),reason:kind==="weigh-recall"?"Sale gọi lại cân":""})
          .then(function(){
            toast("ok",kind==="weigh-out"?"Kho đã báo hết hàng vào phiếu cân"
              :kind==="weigh-restock"?"Đã báo có hàng — phiếu quay về Chờ cân"
              :kind==="weigh-ordered"?"Đã ghi đã đặt hàng vào phiếu cân"
              :"Đã gọi lại cân — Kho cân lại giúp nhé");
            if(window.vitotLoadWeighNeon)window.vitotLoadWeighNeon();
          }).catch(function(e){err(e,"Chưa ghi được phiếu cân");});
          return;
        }
        if(kind==="approve-suggest"||kind==="reject-suggest"){
          var sg=(state.khoSuggests||[]).filter(function(x){
            return String(x.id)===String(arg);})[0];
          var sid=sg&&(sg.dbId||sg.id);
          if(!sid||isNaN(Number(sid))){
            toast("err","Đề xuất này chưa có mã Neon — tải lại danh sách đề xuất");return;
          }
          var decide=function(note){
            api("/api/legacy/kho/proposals/decide",{id:Number(sid),
              decision:kind==="approve-suggest"?"approved":"rejected",note:note||""})
            .then(function(){
              toast("ok",kind==="approve-suggest"?"Đã duyệt đề xuất nhập"
                :"Đã từ chối đề xuất nhập");reloadAll("kho");
            }).catch(function(e){err(e,"Chưa xử lí được đề xuất");});
          };
          if(kind==="reject-suggest"){
            openModal("Từ chối đề xuất","Nhập lý do từ chối",
              fieldHTML(["reason","Lý do","textarea","","",1]),"Từ chối",function(){
                var v=readForm([["reason","Lý do","textarea","","",1]]);
                if(!v){toast("err","Chưa nhập lý do");return;}
                closeModal();decide(v.reason);
              });
          }else decide("");
          return;
        }
        if(kind==="ot-approve"||kind==="ot-reject"||kind==="ot-cancel"){
          var ot=(state.otList||[]).filter(function(x){
            return String(x.id)===String(arg);})[0];
          var oid=ot&&(ot.dbId||ot.id);
          if(!oid||String(oid).indexOf("OT-")===0){
            toast("err","OT này chưa có mã Neon — tải lại danh sách OT");return;
          }
          var call=kind==="ot-cancel"
            ?api("/api/legacy/sale/ot",{cancel:true,id:oid})
            :api("/api/legacy/sale/ot/approve",
              {id:oid,decision:kind==="ot-approve"?"approved":"rejected"});
          call.then(function(){
            toast("ok","Đã xử lí OT vào Neon Sale");reloadAll("sale");
          }).catch(function(e){err(e,"Chưa xử lí được OT");});
          return;
        }
        if(kind==="slip-cancel"){
          var cp=String(arg||"").split("|");
          var list=cp[0]==="in"?state.stockIn:state.stockOut;
          var slip=(list||[]).filter(function(x){return String(x.id)===cp[1];})[0];
          if(!slip||!/^[A-Z]{2}-/.test(String(slip.id))){
            toast("err","Phiếu này chưa có mã Neon — tải lại lịch sử phiếu");return;
          }
          openModal("Xóa phiếu "+slip.id,
            "Xóa mềm giữ vết để đối soát, tồn được hoàn lại. Bắt buộc nhập lý do xóa.",
            fieldHTML(["reason","Lý do xóa","textarea","","Ví dụ: tạo nhầm, trùng phiếu, sai số lượng…",1]),"Xóa phiếu",function(){
              var v=readForm([["reason","Lý do xóa","textarea","","",1]]);
              var reason=v?String(v.reason||"").trim():"";
              if(!reason){toast("err","Chưa nhập lý do xóa");return;}
              closeModal();
              api("/api/legacy/kho/slips/void",{code:slip.id,reason:reason})
              .then(function(){toast("ok","Đã xóa phiếu "+slip.id);reloadAll("kho");})
              .catch(function(e){err(e,"Chưa xóa được phiếu");});
            });
          return;
        }
      }catch(e){err(e);return;}
      return origAct(kind,arg,label,el);
    };
    try{handleAct=window.handleAct;}catch(e){}
  }

  /* ---------- Chặn formSaveHook ---------- */
  if(typeof formSaveHook==="function"&&!window.__vtNeonDriveFormWrapped){
    window.__vtNeonDriveFormWrapped=true;
    var origHook=formSaveHook;
    formSaveHook=function(name,arg,v,photoState){
      try{
        if(name==="assign"&&arg){
          var ao=(typeof findOrder==="function")?findOrder(arg):null;
          var prevShip=ao?ao.ship:"";
          if(prevShip&&prevShip===v.ship){
            toast("err","Đơn "+arg+" đã gán cho "+v.ship+" rồi");return "stop";
          }
          vandonAssign([arg],v.ship,prevShip).then(function(done){
            if(done)closeModal();
          });
          return "stop";
        }
        if(name==="ot"){
          var from=v.from,to=v.to;
          var mins=function(s){var p=String(s||"").split(":");return Number(p[0])*60+Number(p[1]||0);};
          var hours=Math.max(0,(mins(to)-mins(from))/60);
          if(!(hours>0)){toast("err","Giờ OT chưa đúng");return "stop";}
          api("/api/legacy/sale/ot",{date:v.day,hours:hours,reason:v.why||"",
            mode:/online/i.test(v.mode||"")?"online":"office"})
          .then(function(){toast("ok","Đã đăng ký OT vào Neon Sale");reloadAll("sale");})
          .catch(function(e){err(e,"Chưa đăng ký được OT");});
          return "act";
        }
        if(name==="report-edit"&&arg){
          var p=(typeof salePerson==="function")?salePerson(arg):null;
          var rid=p&&p.today&&(p.today.reportId||p.today.id);
          if(!rid){
            toast("err","Báo cáo này chưa có mã Neon — Sale nộp báo cáo trước, Admin mới sửa được");
            return "stop";
          }
          api("/api/legacy/sale/report-edit",{id:rid,date:v.date,
            orders:Number(v.orders),leads:Number(v.lead),
            newOrders:Number(v.newOrders),revenue:num(v.rev)})
          .then(function(){toast("ok","Đã sửa báo cáo của "+arg+" (giữ vết)");
            if(p&&p.today){var oldT=p.today;
              p.today={orders:Number(v.orders),lead:Number(v.lead),
                newOrders:Number(v.newOrders),rev:num(v.rev),
                reported:true,reportTime:oldT.reportTime||"",
                note:oldT.note||"",edited:new Date().toISOString(),
                reportId:rid,reportDate:v.date};
              if(p.month&&String(v.date).slice(0,7)===todayIso().slice(0,7)){
                p.month.orders+=Number(v.orders)-(oldT.orders||0);
                p.month.lead+=Number(v.lead)-(oldT.lead||0);
                p.month.newOrders+=Number(v.newOrders)-(oldT.newOrders||0);
                p.month.rev+=num(v.rev)-(oldT.rev||0);
              }}
            render();})
          .catch(function(e){err(e,"Chưa sửa được báo cáo");});
          return "act";
        }
        if(name==="weigh-take"&&arg){
          var wp=String(arg).split("|");
          var t=(typeof weighTicket==="function")?weighTicket(wp[0]):null;
          var line=t&&t.lines?t.lines[Number(wp[1])]:null;
          var lineId=line&&(line.id||line.lineId);
          var reqId=t&&(t.dbId||t.requestId);
          if(!lineId){toast("err","Chưa có mã dòng cân thật — tải lại phiếu cân");
            return "stop";}
          var confirm=function(){
            api("/api/legacy/weigh/line/confirm",{lineId:Number(lineId)})
            .then(function(j){
              toast("ok","Đã xác nhận lấy + trừ kho"
                +(j&&j.deductSlipCode?" · phiếu xuất "+j.deductSlipCode:""));
              if(window.vitotLoadWeighNeon)window.vitotLoadWeighNeon();reloadAll("kho");
            }).catch(function(e){err(e,"Chưa xác nhận lấy được");});
          };
          if(reqId&&v.order){
            api("/api/legacy/weigh/pos",{requestId:Number(reqId),
              posOrderId:String(v.order).replace(/\D/g,"")})
            .then(confirm).catch(function(e){err(e,"Chưa gắn được mã POS");});
          }else confirm();
          return "act";
        }
        if(name==="suggest"){
          var exp=v.expect||v.date||todayIso();
          api("/api/legacy/kho/proposals",{productName:v.prod,qty:Number(v.qty),
            unit:v.unit,expectedDate:exp,supplier:v.supplier||"",note:v.why||""})
          .then(function(){toast("ok","Đã gửi đề xuất nhập vào Neon Kho");reloadAll("kho");})
          .catch(function(e){err(e,"Chưa gửi được đề xuất");});
          return "act";
        }
        if(name==="stock-check"){
          api("/api/legacy/kho/slips",{type:"check",
            warehouse:state.khoDefaultWarehouse||"Hà Nội - 263 Hoàng Văn Thái, Thanh Xuân",
            note:v.note||"",
            lines:[{name:v.prod,counted:Number(v.real)}]})
          .then(function(j){
            toast("ok","Đã tạo phiếu kiểm "+((j&&j.code)||"")+" vào Neon Kho");
            reloadAll("kho");
          }).catch(function(e){err(e,"Chưa tạo được phiếu kiểm");});
          return "act";
        }
        if(name==="stock-in"||name==="stock-out"){
          var isIn=name==="stock-in";
          var khoJob=window.vitotLatestPhotoJob
            ?window.vitotLatestPhotoJob("kho"):null;
          if(photoState&&photoState.done&&!photoState.fileId
              &&khoJob&&!khoJob.result&&Date.now()-khoJob.at<600000){
            toast("info","Ảnh đang lưu…");
            khoJob.promise.then(function(up){
              photoState.fileId=up.fileId;photoState.photoUrl=up.photoUrl;
              v.__vtPhotoWaited=true;formSaveHook(name,arg,v,photoState);
            }).catch(function(){
              toast("err","Ảnh chưa lưu được · bấm Thử lại rồi lưu lại");});
            return "stop";
          }
          var photos=(photoState&&photoState.fileId)
            ?[{fileId:photoState.fileId,url:photoState.photoUrl||photoState.url}]:[];
          api("/api/legacy/kho/slips",{type:isIn?"in":"out",
            warehouse:state.khoDefaultWarehouse||"Hà Nội - 263 Hoàng Văn Thái, Thanh Xuân",
            supplier:isIn?(v.supplier||"Chưa ghi nhà cung cấp"):"",
            expectedDate:isIn?(v.expect||""):"",
            exportType:isIn?"":(v.why||"Theo nhu cầu hôm nay"),
            recipient:isIn?"":(v.recipient||""),
            note:v.note||"",photos:photos,
            clientRequestId:"vt"+Date.now()+Math.floor(Math.random()*1e6),
            lines:[{name:v.prod,qty:Number(v.qty),unit:v.unit,
              weighings:Number(v.qty)>0&&v.unit==="kg"
                ?[{gross:Number(v.qty),tare:0}]:[]}]})
          .then(function(j){
            if(v.__vtPhotoWaited&&typeof closeModal==="function")closeModal();
            toast("ok","Đã tạo phiếu "+(isIn?"nhập ":"xuất ")
              +((j&&j.code)||"")+" vào Neon Kho");reloadAll("kho");
          }).catch(function(e){err(e,"Chưa tạo được phiếu Kho");});
          return v.__vtPhotoWaited?"stop":"act";
        }
      }catch(e){err(e);return "stop";}
      return origHook(name,arg,v,photoState);
    };
    try{window.formSaveHook=formSaveHook;}catch(e){}
  }

  /* ---------- Phiếu Kho nhiều dòng: bỏ seed demo, ghi Neon ---------- */
  if(typeof openKhoMulti==="function"&&!window.__vtKhoMultiWrapped){
    window.__vtKhoMultiWrapped=true;
    var origOpen=openKhoMulti;
    var multiKind="",multiArg="";
    openKhoMulti=function(kind,arg){
      multiKind=kind;multiArg=arg||"";
      origOpen(kind,arg);
      var body=document.getElementById("khoLinesBody");
      if(body&&typeof khoLineHTML==="function"
          &&!(arg&&String(arg).indexOf("suggest|")===0)){
        body.innerHTML=khoLineHTML({});
        if(typeof khoRefreshTotals==="function")khoRefreshTotals();
      }
      if(kind==="in"&&!document.getElementById("khoSupplier")){
        var wh=document.getElementById("khoWarehouse");
        if(wh&&wh.closest(".field")){
          var div=document.createElement("div");
          div.className="field";
          div.innerHTML='<label for="khoSupplier">Nhà cung cấp</label>'
            +'<input id="khoSupplier" type="text" placeholder="Tên nhà cung cấp">';
          wh.closest(".field").insertAdjacentElement("afterend",div);
        }
      }
    };
    try{window.openKhoMulti=openKhoMulti;}catch(e){}
    document.addEventListener("click",function(e){
      var ok=e.target&&e.target.closest?e.target.closest("#modalOk"):null;
      if(!ok||!document.getElementById("khoLinesBody"))return;
      var title=(document.getElementById("modalTitle")||{}).textContent||"";
      if(!/phiếu (nhập|xuất) nhiều/.test(title))return;
      e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
      var isIn=multiKind==="in";
      var lines=(typeof khoReadLines==="function"?khoReadLines():[])
        .filter(function(l){return l.prod;});
      if(!lines.length){toast("err","Chưa có dòng hàng nào");return;}
      var bad=lines.filter(function(l){
        return (l.qty<=0&&l.kg<=0)||(l.kg>0&&l.bi>l.kg);})[0];
      if(bad){toast("err","Dòng "+bad.prod+" chưa đúng số lượng/kg/bì");return;}
      var supplierEl=document.getElementById("khoSupplier");
      if(isIn&&supplierEl&&!supplierEl.value.trim()){
        toast("err","Phiếu nhập phải có nhà cung cấp");supplierEl.focus();return;
      }
      var hasPreview=!!document.querySelector("#khoPhotoInner img");
      var photos=[];
      if(hasPreview)document.querySelectorAll(
        "#khoPhotoCaptureInput,#khoPhotoUploadInput")
        .forEach(function(inp){
          if(inp.dataset.vtDriveFile)photos.push({fileId:inp.dataset.vtDriveFile,
            url:inp.dataset.vtDriveUrl||""});
        });
      if(hasPreview&&!photos.length&&window.vitotPhotoJobById){
        var pendingJob=null;
        document.querySelectorAll(
          "#khoPhotoCaptureInput,#khoPhotoUploadInput")
          .forEach(function(inp){
            var j=window.vitotPhotoJobById(inp.dataset.vtPhotoJob);
            if(j&&!j.result)pendingJob=j;});
        if(pendingJob){
          ok.disabled=true;ok.textContent="Đang lưu ảnh Drive…";
          pendingJob.promise.then(function(){ok.disabled=false;ok.click();})
            .catch(function(){ok.disabled=false;
              ok.textContent=isIn?"Lưu phiếu nhập":"Lưu phiếu xuất";
              toast("err","Ảnh chưa lưu được · bấm Thử lại rồi lưu lại");});
          return;
        }
      }
      ok.disabled=true;ok.textContent="Đang lưu Neon…";
      api("/api/legacy/kho/slips",{type:isIn?"in":"out",
        warehouse:(document.getElementById("khoWarehouse")||{}).value
          ||"Hà Nội - 263 Hoàng Văn Thái, Thanh Xuân",
        supplier:isIn&&supplierEl?supplierEl.value.trim():"",
        exportType:isIn?"":((document.getElementById("f_why")||{}).value
          ||"Theo nhu cầu hôm nay"),
        recipient:"",photos:photos,
        clientRequestId:"vt"+Date.now()+Math.floor(Math.random()*1e6),
        lines:lines.map(function(l){
          return {name:l.prod,sampleCode:l.code||"",
            qty:l.kg>0?Math.max(0,l.kg-l.bi):l.qty,unit:l.unit,
            weighings:l.kg>0?[{gross:l.kg,tare:l.bi}]:[]};
        })})
      .then(function(j){
        closeModal();
        toast("ok","Đã tạo phiếu "+(isIn?"nhập ":"xuất ")
          +((j&&j.code)||"")+" · "+lines.length+" dòng vào Neon Kho");
        reloadAll("kho");
      }).catch(function(er){
        ok.disabled=false;ok.textContent=isIn?"Lưu phiếu nhập":"Lưu phiếu xuất";
        err(er,"Chưa tạo được phiếu Kho");
      });
    },true);
  }
})();
