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
      được thông báo (luật iOS).
   v2.201226.29 (June 20/12/2026): bỏ nút nổi Bật thông báo vì
      vướng màn hình. Vào app mà chưa bật thì hiện một hộp hỏi gọn
      Bật / Để sau; đã bật và đăng ký máy chủ xong thì không hỏi.
      Để sau chỉ hoãn trong phiên vào app hiện tại của đúng tài
      khoản. Lỗi quyền/trình duyệt/máy chủ hiện rõ trong hộp để
      thử lại, không báo chung chung. */
(function(){
  function api(path,body){
    if(!window.vitotApiFetch)return Promise.reject(new Error("Chưa đăng nhập"));
    /* Không truyền {} cho GET: vitotApiFetch thấy body sẽ đổi thành
       POST, trong khi /push/config chỉ nhận GET nên đăng ký lỗi. */
    return window.vitotApiFetch(path,body);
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
            if(window.vitotShipDoneRemember)window.vitotShipDoneRemember(o.code);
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
                if(!/đã có kết quả/.test(String(x.reason||""))
                    &&window.vitotShipDoneForget)window.vitotShipDoneForget(x.orderId);});
              toast("err","Chưa xác nhận "+skipped.length+" đơn: "
                +skipped.slice(0,5).map(function(x){
                  return x.orderId+" ("+x.reason+")";}).join(", "));
            }
            if(window.vitotLoadShipPool89)window.vitotLoadShipPool89(true);
            if(typeof renderScreen==="function")renderScreen({preserve:true});
          }).catch(function(e){
            var st=e&&Number(e.status);
            if(st===400||st===403||st===404||st===409){
              ids.forEach(function(id){if(window.vitotShipDoneForget)window.vitotShipDoneForget(id);});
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
  var PUSH_LATER_PREFIX="vtPushLater:";
  var swReg=null,pushSubscribePromise=null,pushPrompt=null;
  var pushPromptTimer=null,pushInitTimer=null,pushWasAuthed=false;
  var pushLastAccountKey="",pushLaterMemory={};
  var pushDisabledForLogout=false,pushDisablePromise=null;

  function pushAccountKey(){
    var u=window.VITOT_AUTH_USER||{};
    return String(u.id||u.name||u.dept||"tai-khoan");
  }
  function pushLaterKey(){return PUSH_LATER_PREFIX+pushAccountKey();}
  function pushWasLater(){
    var key=pushLaterKey();
    if(pushLaterMemory[key])return true;
    try{return sessionStorage.getItem(key)==="1";}catch(e){return false;}
  }
  function pushMarkLater(){
    var key=pushLaterKey();pushLaterMemory[key]=1;
    try{sessionStorage.setItem(key,"1");}catch(e){}
  }
  function pushClearLater(accountKey){
    var key=PUSH_LATER_PREFIX+(accountKey||pushAccountKey());
    delete pushLaterMemory[key];
    try{sessionStorage.removeItem(key);}catch(e){}
  }
  function pushIsIos(){
    var ua=String(navigator.userAgent||"");
    return /iPad|iPhone|iPod/i.test(ua)
      ||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  }
  function pushIsStandalone(){
    return !!navigator.standalone
      ||(window.matchMedia
        &&window.matchMedia("(display-mode: standalone)").matches);
  }
  function pushBlockReason(){
    if(window.isSecureContext===false)return {
      code:"insecure",
      message:"Trang chưa chạy bằng kết nối bảo mật HTTPS nên trình duyệt không cho bật thông báo. Hãy mở đúng địa chỉ app rồi thử lại."
    };
    if(!("serviceWorker" in navigator)||!("PushManager" in window)
        ||!("Notification" in window)){
      if(pushIsIos()&&!pushIsStandalone())return {
        code:"ios-not-installed",
        message:"iPhone chưa cho bật thông báo khi mở app trong trình duyệt. Hãy thêm VITOT FOOD vào màn hình chính, mở app từ biểu tượng đó rồi bấm Bật."
      };
      return {
        code:"unsupported",
        message:"Trình duyệt hoặc máy này chưa hỗ trợ thông báo khi thoát app. Hãy mở app bằng trình duyệt mới nhất hoặc thêm app vào màn hình chính rồi thử lại."
      };
    }
    return null;
  }
  function pushSupported(){return !pushBlockReason();}
  function pushError(message,code){
    var e=new Error(message);e.userMessage=message;e.code=code||"push";
    return e;
  }
  function pushCleanMessage(e){
    return String((e&&e.message)||e||"").replace(/\s+/g," ").trim()
      .slice(0,180);
  }
  function pushMapError(e,stage){
    if(e&&e.userMessage)return e;
    var status=e&&Number(e.status),name=String((e&&e.name)||"");
    var raw=pushCleanMessage(e);
    if(status===401)return pushError(
      "Phiên đăng nhập đã hết nên chưa lưu được đăng ký thông báo. Đăng nhập lại rồi bấm Bật.","session");
    /* v38: lỗi kỹ thuật máy chủ (tên bảng/SQL/mã lỗi) không hiện
       cho nhân viên — chỉ câu gọn + Thử lại. */
    if(stage==="config")return pushError(
      "Chưa sẵn sàng bật thông báo. Bấm Thử lại sau ít phút.","config");
    if(stage==="server")return pushError(
      "Chưa lưu được đăng ký thông báo. Bấm Thử lại sau ít phút.","server");
    if(name==="NotAllowedError")return pushError(
      "Trình duyệt đang chặn thông báo của VITOT FOOD. Vào cài đặt trang web/trình duyệt, cho phép Thông báo rồi quay lại bấm Thử lại.","denied");
    if(name==="InvalidStateError")return pushError(
      "Đăng ký thông báo cũ trên máy đang xung đột. Tải lại app rồi bấm Bật; nếu vẫn lỗi, xóa dữ liệu trang VITOT FOOD trong trình duyệt rồi đăng nhập lại.","invalid-state");
    if(name==="AbortError")return pushError(
      "Dịch vụ thông báo của trình duyệt chưa đăng ký được, thường do mạng chập chờn. Kiểm tra mạng rồi bấm Thử lại.","abort");
    if(name==="TypeError"&&/applicationServerKey|key/i.test(raw))return pushError(
      "Khóa thông báo phía máy chủ chưa đúng nên trình duyệt từ chối đăng ký. Báo Admin kiểm tra cấu hình thông báo.","bad-key");
    if(stage==="service-worker")return pushError(
      "Chưa khởi động được bộ nhận thông báo trên máy. Tải lại app rồi bấm Thử lại.","service-worker");
    return pushError(
      "Chưa bật được thông báo. Bấm Thử lại sau ít phút.","unknown");
  }
  function b64ToBytes(b64){
    var pad="=".repeat((4-b64.length%4)%4);
    var raw=atob((b64+pad).replace(/-/g,"+").replace(/_/g,"/"));
    var out=new Uint8Array(raw.length);
    for(var i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
    return out;
  }
  function bytesToB64u(bytes){
    var raw="";
    for(var i=0;i<bytes.length;i++)raw+=String.fromCharCode(bytes[i]);
    return btoa(raw).replace(/\+/g,"-").replace(/\//g,"_")
      .replace(/=+$/,"");
  }
  function ensureSw(){
    if(swReg&&swReg.active)return Promise.resolve(swReg);
    return navigator.serviceWorker.register("/sw.js",{scope:"/"})
      .then(function(reg){
        swReg=reg;
        if(reg.active)return reg;
        var worker=reg.installing||reg.waiting;
        if(!worker)return navigator.serviceWorker.ready.then(function(r){
          swReg=r;return r;
        });
        return new Promise(function(resolve,reject){
          var done=false;
          var timer=setTimeout(function(){
            if(done)return;done=true;
            reject(pushError(
              "Bộ nhận thông báo trên máy khởi động quá lâu. Tải lại app rồi bấm Thử lại.","service-worker-timeout"));
          },10000);
          function check(){
            if(done)return;
            if(worker.state==="activated"||reg.active){
              done=true;clearTimeout(timer);resolve(reg);
            }else if(worker.state==="redundant"){
              done=true;clearTimeout(timer);
              reject(pushError(
                "Bộ nhận thông báo trên máy bị trình duyệt hủy. Tải lại app rồi bấm Thử lại.","service-worker-redundant"));
            }
          }
          worker.addEventListener("statechange",check);check();
        });
      }).catch(function(e){throw pushMapError(e,"service-worker");});
  }
  function subscribePush(){
    if(pushDisabledForLogout)return Promise.reject(pushError(
      "Đã đăng xuất nên thông báo trên máy này đang tắt.","logged-out"));
    if(pushSubscribePromise)return pushSubscribePromise;
    var block=pushBlockReason();
    if(block)return Promise.reject(pushError(block.message,block.code));
    if(Notification.permission!=="granted")return Promise.reject(pushError(
      Notification.permission==="denied"
        ?"Thông báo đang bị chặn. Vào cài đặt trang web/trình duyệt, cho phép Thông báo rồi quay lại bấm Thử lại."
        :"Chưa chọn Cho phép thông báo. Bấm Bật rồi chọn Cho phép khi trình duyệt hỏi.",
      Notification.permission==="denied"?"denied":"permission-default"));
    pushSubscribePromise=ensureSw().then(function(reg){
      return api("/api/legacy/push/config").catch(function(e){
        throw pushMapError(e,"config");
      }).then(function(cfg){
        if(!cfg||!cfg.publicKey)throw pushError(
          "Máy chủ chưa sẵn sàng gửi thông báo. Báo Admin kiểm tra cấu hình thông báo.","config-empty");
        var keyBytes;
        try{keyBytes=b64ToBytes(String(cfg.publicKey));}catch(e){
          throw pushError(
            "Khóa thông báo phía máy chủ chưa đúng định dạng. Báo Admin kiểm tra cấu hình thông báo.","bad-key");
        }
        if(keyBytes.length!==65||keyBytes[0]!==4)throw pushError(
          "Khóa thông báo phía máy chủ chưa đúng định dạng. Báo Admin kiểm tra cấu hình thông báo.","bad-key");
        return reg.pushManager.getSubscription().then(function(old){
          var oldKey=old&&old.options&&old.options.applicationServerKey;
          var sameKey=!old||!oldKey
            ||bytesToB64u(new Uint8Array(oldKey))===String(cfg.publicKey)
              .replace(/=+$/,"");
          var ready=old&&sameKey?Promise.resolve(old)
            :(old?old.unsubscribe().then(function(){return null;})
              :Promise.resolve(null));
          return ready.then(function(existing){
            if(existing)return existing;
            return reg.pushManager.subscribe({
              userVisibleOnly:true,
              applicationServerKey:keyBytes
            });
          });
        });
      });
    }).then(function(sub){
      if(!sub||!sub.endpoint)throw pushError(
        "Trình duyệt chưa tạo được đăng ký thông báo. Kiểm tra mạng rồi bấm Thử lại.","subscription-empty");
      return api("/api/legacy/push/subscribe",{subscription:sub.toJSON()})
        .catch(function(e){throw pushMapError(e,"server");})
        .then(function(res){
          if(!pushDisabledForLogout)return res;
          return api("/api/legacy/push/unsubscribe",{endpoint:sub.endpoint})
            .catch(function(){}).then(function(){
              return sub.unsubscribe().catch(function(){});
            }).then(function(){
              throw pushError("Đã đăng xuất nên thông báo trên máy này đang tắt.","logged-out");
            });
        });
    }).then(function(res){
      if(!res||res.ok===false)throw pushError(
        "Máy chủ chưa xác nhận đã lưu đăng ký thông báo. Bấm Thử lại sau ít phút.","server-empty");
      pushClearLater();
      return true;
    }).catch(function(e){
      throw pushMapError(e,"subscribe");
    }).then(function(v){
      pushSubscribePromise=null;return v;
    },function(e){
      pushSubscribePromise=null;throw e;
    });
    return pushSubscribePromise;
  }
  function requestAndSubscribePush(){
    var block=pushBlockReason();
    if(block)return Promise.reject(pushError(block.message,block.code));
    if(Notification.permission==="denied")return Promise.reject(pushError(
      "Thông báo đang bị chặn. Vào cài đặt trang web/trình duyệt, cho phép Thông báo của VITOT FOOD rồi quay lại bấm Thử lại.","denied"));
    if(Notification.permission==="granted")return subscribePush();
    var ask;
    try{ask=Notification.requestPermission();}
    catch(e){return Promise.reject(pushMapError(e,"permission"));}
    return Promise.resolve(ask).then(function(p){
      if(p==="granted")return subscribePush();
      if(p==="denied")throw pushError(
        "Bạn vừa chặn thông báo. Muốn bật lại, vào cài đặt trang web/trình duyệt, cho phép Thông báo của VITOT FOOD rồi quay lại bấm Thử lại.","denied");
      throw pushError(
        "Chưa chọn Cho phép nên thông báo chưa bật. Bấm Thử lại rồi chọn Cho phép khi trình duyệt hỏi.","permission-default");
    }).catch(function(e){throw pushMapError(e,"permission");});
  }
  function removeLegacyPushButton(){
    var b=document.getElementById("vtPushEnableBtn");
    if(b)b.remove();
  }
  function pushPromptBlocker(){
    var loading=document.getElementById("vtLoad");
    if(loading&&loading.classList.contains("on"))return "loading";
    var scrim=document.getElementById("scrim");
    if(scrim&&scrim.classList.contains("on"))return "modal";
    if(document.querySelector(".overlay.on"))return "overlay";
    return "";
  }
  function closePushPrompt(markLater){
    if(pushPromptTimer){clearTimeout(pushPromptTimer);pushPromptTimer=null;}
    if(!pushPrompt)return;
    var prompt=pushPrompt;pushPrompt=null;
    if(markLater)pushMarkLater();
    if(prompt.root&&prompt.root.parentNode)prompt.root.remove();
    var scrim=document.getElementById("scrim");
    if(!scrim||!scrim.classList.contains("on"))
      document.body.classList.remove("vt-modal-open");
    if(prompt.previousFocus&&prompt.previousFocus.focus){
      try{prompt.previousFocus.focus({preventScroll:true});}catch(e){}
    }
  }
  function showPushPrompt(opts){
    opts=opts||{};
    removeLegacyPushButton();
    if(pushPrompt||!document.body.classList.contains("authed"))return;
    var blocker=pushPromptBlocker();
    if(blocker){
      var waited=Number(opts.waited||0);
      if(blocker!=="loading"||waited<20000){
        if(pushPromptTimer)clearTimeout(pushPromptTimer);
        pushPromptTimer=setTimeout(function(){
          pushPromptTimer=null;
          if(document.body.classList.contains("authed")&&!pushWasLater())
            showPushPrompt(Object.assign({},opts,{waited:waited+500}));
        },500);
        return;
      }
    }
    var root=document.createElement("div");
    root.className="scrim on vt-push-prompt";
    root.id="vtPushPrompt";
    root.setAttribute("role","dialog");
    root.setAttribute("aria-modal","true");
    root.setAttribute("aria-labelledby","vtPushPromptTitle");
    root.setAttribute("aria-describedby","vtPushPromptSub");
    root.innerHTML='<div class="modal vt-push-modal" tabindex="-1">'
      +'<div class="vt-push-head"><span class="vt-push-ic" aria-hidden="true">'
      +(typeof ic==="function"?ic("bell"):"")+'</span><div>'
      +'<h3 id="vtPushPromptTitle"></h3>'
      +'<p class="m-sub" id="vtPushPromptSub"></p></div></div>'
      +'<div class="vt-push-error" id="vtPushPromptError" role="alert" hidden></div>'
      +'<div class="modal-foot vt-push-foot">'
      +'<button type="button" class="btn gray" id="vtPushLater">Để sau</button>'
      +'<button type="button" class="btn primary" id="vtPushEnable"></button>'
      +'</div></div>';
    document.body.appendChild(root);
    document.body.classList.add("vt-modal-open");
    var title=root.querySelector("#vtPushPromptTitle");
    var sub=root.querySelector("#vtPushPromptSub");
    var errorBox=root.querySelector("#vtPushPromptError");
    var laterBtn=root.querySelector("#vtPushLater");
    var enableBtn=root.querySelector("#vtPushEnable");
    title.textContent=opts.title||"Bật thông báo?";
    sub.textContent=opts.sub
      ||"Nhận tin mới ngay cả khi đã thoát app.";
    enableBtn.textContent=opts.okLabel||"Bật";
    if(opts.error){
      errorBox.textContent=opts.error;errorBox.hidden=false;
    }
    pushPrompt={root:root,previousFocus:document.activeElement,busy:false};
    laterBtn.addEventListener("click",function(){
      if(pushPrompt&&pushPrompt.busy)return;
      closePushPrompt(true);
    });
    enableBtn.addEventListener("click",function(){
      if(!pushPrompt||pushPrompt.busy)return;
      pushPrompt.busy=true;
      laterBtn.disabled=true;enableBtn.disabled=true;
      enableBtn.textContent="Đang bật…";
      errorBox.hidden=true;errorBox.textContent="";
      requestAndSubscribePush().then(function(){
        closePushPrompt(false);
        if(typeof toast==="function")
          toast("ok","Đã bật thông báo — thoát app vẫn nhận được tin mới");
      }).catch(function(e){
        if(!pushPrompt)return;
        pushPrompt.busy=false;
        laterBtn.disabled=false;enableBtn.disabled=false;
        enableBtn.textContent="Thử lại";
        errorBox.textContent=(e&&e.userMessage)||pushMapError(e).userMessage;
        errorBox.hidden=false;
        try{enableBtn.focus({preventScroll:true});}catch(err){}
      });
    });
    root.addEventListener("click",function(e){
      if(e.target===root&&pushPrompt&&!pushPrompt.busy)
        closePushPrompt(true);
    });
    root.addEventListener("keydown",function(e){
      if(!pushPrompt||pushPrompt.busy)return;
      if(e.key==="Escape"){e.preventDefault();closePushPrompt(true);}
      else if(e.key==="Tab"){
        var first=laterBtn,last=enableBtn;
        if(e.shiftKey&&document.activeElement===first){
          e.preventDefault();last.focus();
        }else if(!e.shiftKey&&document.activeElement===last){
          e.preventDefault();first.focus();
        }
      }
    });
    setTimeout(function(){
      var modal=root.querySelector(".modal");
      if(modal)try{modal.focus({preventScroll:true});}catch(e){}
    },60);
  }
  function initPush(){
    removeLegacyPushButton();
    if(pushDisabledForLogout||!document.body.classList.contains("authed")||pushPrompt)return;
    pushLastAccountKey=pushAccountKey();
    var block=pushBlockReason();
    if(block){
      if(!pushWasLater())showPushPrompt({
        title:"Bật thông báo?",
        sub:"Nhận tin mới ngay cả khi đã thoát app.",
        error:block.message,okLabel:"Bật"
      });
      return;
    }
    if(Notification.permission==="granted"){
      /* Đã bật: tự đăng ký/gán đúng tài khoản, không hỏi. Chỉ khi
         đăng ký thật lỗi mới hiện hộp lỗi rõ để thử lại. */
      subscribePush().catch(function(e){
        if(document.body.classList.contains("authed")&&!pushWasLater())
          showPushPrompt({
            title:"Chưa bật được thông báo",
            sub:"Quyền thông báo đã mở nhưng đăng ký chưa hoàn tất.",
            error:(e&&e.userMessage)||pushMapError(e).userMessage,
            okLabel:"Thử lại"
          });
      });
      return;
    }
    if(pushWasLater())return;
    showPushPrompt({
      title:"Bật thông báo?",
      sub:Notification.permission==="denied"
        ?"Thông báo đang bị chặn trên máy này."
        :"Nhận tin mới ngay cả khi đã thoát app.",
      error:Notification.permission==="denied"
        ?"Vào cài đặt trang web/trình duyệt, cho phép Thông báo của VITOT FOOD rồi bấm Thử lại."
        :"",
      okLabel:Notification.permission==="denied"?"Thử lại":"Bật"
    });
  }
  function clearDeviceNotifications(){
    var box=document.getElementById("toasts");
    if(box)box.innerHTML="";
    if(!("serviceWorker" in navigator)||!navigator.serviceWorker.getRegistration)
      return Promise.resolve();
    return navigator.serviceWorker.getRegistration("/").then(function(reg){
      if(!reg||!reg.getNotifications)return null;
      return reg.getNotifications().then(function(list){
        (list||[]).forEach(function(n){try{n.close();}catch(e){}});
      });
    }).catch(function(){});
  }
  /* June 27/12/2026: đăng xuất là máy này không nhận thêm bất kỳ
     thông báo nào. Hủy đăng ký ở máy chủ TRƯỚC khi phiên bị xóa,
     rồi hủy subscription của trình duyệt và đóng thông báo đang hiện.
     Đăng nhập lại: initPush tự đăng ký lại nếu quyền đã được cấp;
     chưa cấp quyền thì hiện hộp hỏi Bật như cũ. */
  function disablePushOnLogout(){
    pushDisabledForLogout=true;
    if(pushInitTimer){clearTimeout(pushInitTimer);pushInitTimer=null;}
    if(pushPromptTimer){clearTimeout(pushPromptTimer);pushPromptTimer=null;}
    closePushPrompt(false);
    removeLegacyPushButton();
    if(pushDisablePromise)return pushDisablePromise;
    var pending=pushSubscribePromise
      ?pushSubscribePromise.catch(function(){}):Promise.resolve();
    pushDisablePromise=pending.then(function(){
      if(!("serviceWorker" in navigator)||!navigator.serviceWorker.getRegistration)
        return clearDeviceNotifications();
      return navigator.serviceWorker.getRegistration("/").then(function(reg){
        if(!reg||!reg.pushManager)return clearDeviceNotifications();
        swReg=reg;
        return reg.pushManager.getSubscription().then(function(sub){
          if(!sub)return clearDeviceNotifications();
          var endpoint=sub.endpoint;
          return api("/api/legacy/push/unsubscribe",{endpoint:endpoint})
            .catch(function(){})
            .then(function(){return sub.unsubscribe().catch(function(){});})
            .then(clearDeviceNotifications);
        });
      }).catch(function(){return clearDeviceNotifications();});
    }).then(function(){
      pushDisablePromise=null;return true;
    },function(){
      pushDisablePromise=null;return false;
    });
    return pushDisablePromise;
  }
  window.vitotDisablePushOnLogout=disablePushOnLogout;
  function scheduleInitPush(delay){
    if(pushInitTimer)clearTimeout(pushInitTimer);
    pushInitTimer=setTimeout(function(){
      pushInitTimer=null;initPush();
    },delay==null?700:delay);
  }
  pushWasAuthed=document.body.classList.contains("authed");
  if(pushWasAuthed)pushLastAccountKey=pushAccountKey();
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(function(){
    pushWasAuthed=true;pushLastAccountKey=pushAccountKey();
    pushDisabledForLogout=false;
    scheduleInitPush(3000);
  });
  if(typeof MutationObserver!=="undefined"){
    new MutationObserver(function(){
      var authed=document.body.classList.contains("authed");
      if(authed&&!pushWasAuthed){
        pushWasAuthed=true;pushLastAccountKey=pushAccountKey();
        pushDisabledForLogout=false;
        scheduleInitPush(3000);
      }else if(!authed&&pushWasAuthed){
        pushWasAuthed=false;
        /* Hết phiên/bị đăng xuất nơi khác cũng tắt push trên máy;
           đăng xuất chủ động đã hủy ở máy chủ trước khi tới đây. */
        disablePushOnLogout();
        if(pushLastAccountKey)pushClearLater(pushLastAccountKey);
        pushLastAccountKey="";
      }
    }).observe(document.body,{attributes:true,attributeFilter:["class"]});
  }
  window.vitotEnablePush=function(){
    if(!document.body.classList.contains("authed"))return Promise.resolve(false);
    pushDisabledForLogout=false;
    removeLegacyPushButton();
    pushClearLater();
    if(pushPrompt){
      var btn=document.getElementById("vtPushEnable");
      if(btn)try{btn.focus({preventScroll:true});}catch(e){}
      return Promise.resolve(false);
    }
    if(pushSupported()&&Notification.permission==="granted"){
      return subscribePush().then(function(){
        if(typeof toast==="function")
          toast("ok","Đã bật thông báo — thoát app vẫn nhận được tin mới");
        return true;
      }).catch(function(e){
        showPushPrompt({
          title:"Chưa bật được thông báo",
          sub:"Quyền thông báo đã mở nhưng đăng ký chưa hoàn tất.",
          error:(e&&e.userMessage)||pushMapError(e).userMessage,
          okLabel:"Thử lại"
        });
        return false;
      });
    }
    initPush();
    return Promise.resolve(false);
  };
})();
