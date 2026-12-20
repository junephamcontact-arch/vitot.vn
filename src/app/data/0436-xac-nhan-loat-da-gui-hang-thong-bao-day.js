"use strict";
/* v2.201226.25 (June 20/12/2026):
   1) Đơn ĐÃ GỬI HÀNG (POS 2) Ship đang giữ hiện lên màn Ship của
      Admin/Vận đơn kèm nút xác nhận một loạt — June bấm một lần,
      app ghi nhận Đã nhận + đối soát COD/phí theo đúng Ship giữ.
   2) Thoát app vẫn nhận thông báo: Web Push thật (service worker
      + đăng ký push theo tài khoản). Trước đây app chỉ có chuông
      trong app/SSE khi đang mở, đóng app là không có kênh gửi nào
      nên thông báo bị chặn luôn. Nhân viên bấm "Bật thông báo"
      một lần (trình duyệt bắt thao tác thật mới cho phép), sau đó
      máy chủ tự gửi khi có thông báo mới kể cả khi đã thoát app.
      iPhone cần thêm app vào màn hình chính rồi mở từ đó mới bật
      được thông báo (luật iOS). */
(function(){
  function api(path,body){
    if(!window.vitotApiFetch)return Promise.reject(new Error("Chưa đăng nhập"));
    return window.vitotApiFetch(path,body||{});
  }
  function sentOrders(){
    return (state.orders||[]).filter(function(o){
      return o&&o.ship&&Number(o.posStatusCode)===2&&o.stage!=="done";
    });
  }
  /* ---------- Xác nhận một loạt đơn Đã gửi hàng ---------- */
  if(typeof CUSTOM!=="undefined"&&CUSTOM.shipOrders&&!window.__vtBulkSentWrapped){
    window.__vtBulkSentWrapped=true;
    var origShipOrders=CUSTOM.shipOrders;
    CUSTOM.shipOrders=function(){
      var h=origShipOrders();
      var viewer=window.vitotShipViewerKind?window.vitotShipViewerKind():"";
      if(viewer!=="admin"&&viewer!=="vandon")return h;
      var sent=sentOrders();
      if(!sent.length)return h;
      var byShip={};
      sent.forEach(function(o){byShip[o.ship]=(byShip[o.ship]||0)+1;});
      var detail=Object.keys(byShip).map(function(n){
        return n+" "+byShip[n]+" đơn";}).join(" · ");
      var bar='<div class="card" style="margin-bottom:10px">'
        +'<div class="ship-sale">'+ic("truck","xs")
        +'<span><b>'+sent.length+' đơn ĐÃ GỬI HÀNG</b> đang chờ xác nhận · '
        +esc(detail)+'</span></div>'
        +'<div class="row-actions" style="margin-top:8px">'
        +'<button type="button" class="btn primary" data-act="admin-confirm-sent">'
        +ic("check")+'Xác nhận một loạt '+sent.length+' đơn Đã nhận</button>'
        +'</div></div>';
      return bar+h;
    };
  }
  if(typeof window.handleAct==="function"&&!window.__vtBulkSentActWrapped){
    window.__vtBulkSentActWrapped=true;
    var origAct=window.handleAct;
    window.handleAct=function(kind,arg,label,el){
      if(kind!=="admin-confirm-sent")return origAct(kind,arg,label,el);
      var sent=sentOrders();
      if(!sent.length){toast("info","Không còn đơn Đã gửi hàng nào chờ xác nhận");return;}
      var ids=sent.map(function(o){return Number(String(o.code).replace(/\D/g,""));});
      openModal("Xác nhận một loạt "+ids.length+" đơn Đã gửi hàng?",
        "App ghi nhận Đã nhận + đối soát COD/phí theo đúng Ship đang giữ từng đơn ngay; POS ghi nền tự động.",
        sent.slice(0,30).map(function(o){
          return '<div class="d-row"><span>'+esc(o.code)+" · "+esc(o.ship)
            +'</span><b>'+esc(fmtMoney(o.cod))+"</b></div>";
        }).join("")+(sent.length>30
          ?'<div class="d-row"><span>…</span><b>'+(sent.length-30)+" đơn nữa</b></div>":""),
        "Xác nhận "+ids.length+" đơn",function(){
          /* v28: ghi luôn trên màn hình, máy chủ ghi sổ/POS nền. */
          closeModal();
          sent.forEach(function(o){
            window.__vtShipDoneIds=window.__vtShipDoneIds||{};
            window.__vtShipDoneIds[String(o.code).replace(/\D/g,"")]=1;
            o.posStatus="";
            if(typeof completeOrder==="function")completeOrder(o,"Đã nhận","",o.cod);
          });
          toast("ok","Đã xác nhận "+ids.length+" đơn Đã nhận — POS ghi nền");
          if(typeof renderScreen==="function")renderScreen({preserve:true});
          api("/api/legacy/ship-pos/admin-confirm-sent",{orderIds:ids})
          .then(function(j){
            var skipped=(j&&j.skipped)||[];
            if(skipped.length){
              skipped.forEach(function(x){
                delete (window.__vtShipDoneIds||{})[String(x.orderId)];});
              toast("err","Chưa xác nhận "+skipped.length+" đơn: "
                +skipped.slice(0,5).map(function(x){
                  return x.orderId+" ("+x.reason+")";}).join(", "));
            }
            if(window.vitotLoadShipPool89)window.vitotLoadShipPool89(true);
            if(typeof renderScreen==="function")renderScreen({preserve:true});
          }).catch(function(e){
            var st=e&&Number(e.status);
            if(st===400||st===403||st===404||st===409){
              ids.forEach(function(id){delete (window.__vtShipDoneIds||{})[String(id)];});
              toast("err","Chưa xác nhận loạt được: "+((e&&e.message)||"thử lại sau"));
            }
            if(window.vitotLoadShipPool89)window.vitotLoadShipPool89(true);
          });
        });
      return;
    };
    try{handleAct=window.handleAct;}catch(e){}
  }

  /* ---------- Web Push: thoát app vẫn nhận thông báo ---------- */
  function pushSupported(){
    return "serviceWorker" in navigator&&"PushManager" in window
      &&"Notification" in window;
  }
  function b64ToBytes(b64){
    var pad="=".repeat((4-b64.length%4)%4);
    var raw=atob((b64+pad).replace(/-/g,"+").replace(/_/g,"/"));
    var out=new Uint8Array(raw.length);
    for(var i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
    return out;
  }
  var swReg=null,subscribing=false;
  function ensureSw(){
    if(swReg)return Promise.resolve(swReg);
    return navigator.serviceWorker.register("/sw.js",{scope:"/"})
      .then(function(reg){swReg=reg;return reg;});
  }
  function subscribePush(){
    if(subscribing||!pushSupported())return Promise.resolve(false);
    subscribing=true;
    return ensureSw().then(function(reg){
      return api("/api/legacy/push/config").then(function(cfg){
        if(!cfg||!cfg.publicKey)throw new Error("Máy chủ chưa sẵn sàng gửi thông báo");
        return reg.pushManager.getSubscription().then(function(old){
          if(old)return old;
          return reg.pushManager.subscribe({
            userVisibleOnly:true,
            applicationServerKey:b64ToBytes(cfg.publicKey)
          });
        });
      });
    }).then(function(sub){
      return api("/api/legacy/push/subscribe",{subscription:sub.toJSON()});
    }).then(function(){
      subscribing=false;hidePushButton();return true;
    }).catch(function(e){
      subscribing=false;
      if(typeof console!=="undefined")console.warn("[push]",e&&e.message);
      return false;
    });
  }
  function hidePushButton(){
    var b=document.getElementById("vtPushEnableBtn");
    if(b)b.remove();
  }
  function showPushButton(){
    if(!pushSupported()||Notification.permission!=="default")return;
    if(document.getElementById("vtPushEnableBtn"))return;
    if(!document.body.classList.contains("authed"))return;
    var b=document.createElement("button");
    b.id="vtPushEnableBtn";b.type="button";b.className="btn primary sm";
    b.textContent="Bật thông báo khi thoát app";
    b.style.cssText="position:fixed;right:12px;bottom:76px;z-index:9999;"
      +"border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.18)";
    b.onclick=function(){
      b.disabled=true;b.textContent="Đang bật thông báo…";
      Notification.requestPermission().then(function(p){
        if(p!=="granted"){
          b.disabled=false;b.textContent="Bật thông báo khi thoát app";
          toast("err","Chưa được phép gửi thông báo — vào cài đặt trình duyệt cho phép thông báo của trang này");
          return;
        }
        subscribePush().then(function(ok){
          if(ok)toast("ok","Đã bật thông báo — thoát app vẫn nhận được tin mới");
          else{b.disabled=false;b.textContent="Bật thông báo khi thoát app";
            toast("err","Chưa bật được thông báo, thử lại sau");}
        });
      });
    };
    document.body.appendChild(b);
  }
  function initPush(){
    if(!pushSupported())return;
    ensureSw().catch(function(){});
    if(Notification.permission==="granted")subscribePush();
    else if(Notification.permission==="default")showPushButton();
  }
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(initPush);
  document.addEventListener("click",function(){
    setTimeout(showPushButton,300);
  },true);
  window.vitotEnablePush=function(){
    if(!pushSupported()){
      toast("err","Máy này chưa hỗ trợ thông báo đẩy — iPhone hãy thêm app vào màn hình chính rồi mở từ đó");
      return Promise.resolve(false);
    }
    return Notification.requestPermission().then(function(p){
      return p==="granted"?subscribePush():false;
    });
  };
})();
