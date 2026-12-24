"use strict";
/* v2.201226.49 (June 21/12/2026): Ship chưa có Key POS riêng chỉ
   xem hồ đơn bằng key đồng bộ. Giữ/Quét/Chụp/Xác nhận/Hủy giữ mờ
   và không bấm được; chặn trước mọi thay đổi cục bộ nên đơn không
   biến mất. Máy chủ cũng chặn 403 SHIP_POS_KEY_REQUIRED.
   Thông báo duy nhất một dòng: Chưa có Key POS, liên hệ quản lí. */
(function(){
  if(window.__vtShipNoKeyReadOnly49)return;
  window.__vtShipNoKeyReadOnly49=true;

  var known=null,knownUserId="",keyFetchAt=0,keyFetching=false,lastToastAt=0,keyRetryMs=5000,keyRetryTimer=null;
  /* v18: nhớ trạng thái key đã xác nhận của đúng tài khoản trên
     máy (chỉ true/false + giờ, không giá trị key) để mở lại app
     không khóa nút chờ kiểm tra; máy chủ vẫn chặn ghi nếu key
     đã bị gỡ và lượt kiểm tra kế tiếp tự khóa lại. */
  function keyCacheLoad(id){
    try{
      var j=JSON.parse(localStorage.getItem("vt-ship-key-v18|"+id)||"null");
      if(j&&typeof j.hasKey==="boolean"&&Date.now()-Number(j.at||0)<12*60*60*1000)
        return j.hasKey;
    }catch(e){}
    return null;
  }
  function keyCacheSave(id,value){
    try{localStorage.setItem("vt-ship-key-v18|"+id,
      JSON.stringify({hasKey:!!value,at:Date.now()}));}catch(e){}
  }
  var ACTION_SELECTOR=[
    '[data-act="ship-hold"]','[data-act="ship-unhold"]',
    '[data-act="ship-confirm-photo"]','[data-act="ship-result"]',
    '[data-act="ship-result-reason"]','[data-act="bill-capture"]',
    '.ship-unhold-x','.ship-drag','.ship-move',
    '#vtShipProofCapture','#vtShipProofUpload','#vtScanRetry'
  ].join(",");
  var WRITE_PATH=/\/ship-pos\/(claim|unclaim|proof-captured|bill-photo|reorder|confirm|outcome)(?:\?|$)/;

  function authUser(){return window.VITOT_AUTH_USER||{};}
  function isShip(){return authUser().dept==="ship";}
  function syncUser(){
    var id=String(authUser().id||"");
    if(id!==knownUserId){knownUserId=id;known=id?keyCacheLoad(id):null;keyFetchAt=0;}
    return id;
  }
  function readOnly(){
    syncUser();
    /* Chưa xác nhận được key cũng khóa tạm (fail-closed): tránh
       bấm Giữ/Xác nhận lạc quan làm thẻ biến mất rồi mới bị chặn.
       Admin cài key xong lượt kiểm tra kế tiếp tự mở lại nút. */
    return isShip()&&known!==true;
  }
  function confirmedNoKey(){syncUser();return isShip()&&known===false;}
  window.vitotShipReadOnly=readOnly;
  window.vitotShipHasPosKey=function(){syncUser();return known;};

  function notify(){
    if(Date.now()-lastToastAt<2000)return;
    lastToastAt=Date.now();
    if(typeof toast==="function")toast("err","Chưa có Key POS, liên hệ quản lí.");
  }
  function setKnown(value){
    syncUser();
    var next=value===true?true:value===false?false:null;
    if(next===null)return;
    var changed=known!==next;
    known=next;keyRetryMs=5000;
    if(knownUserId)keyCacheSave(knownUserId,next);
    applyDom();
    if(changed&&typeof renderScreen==="function"){
      try{renderScreen({preserve:true});}catch(e){}
      setTimeout(applyDom,0);
    }
  }

  function scanButton(el){
    if(!el||!el.closest)return null;
    var btn=el.closest('[data-act="scan"]');
    if(!btn)return null;
    var arg=btn.getAttribute("data-arg")||"";
    return (!arg||arg==="ship"||isShip())?btn:null;
  }
  function actionButton(el){
    if(!el||!el.closest)return null;
    return el.closest(ACTION_SELECTOR)||scanButton(el);
  }
  function disableEl(el){
    if(!el)return;
    if(!el.disabled)el.dataset.vtNoKeyDisabled="1";
    el.disabled=true;
    el.setAttribute("aria-disabled","true");
    el.setAttribute("title","Chưa có Key POS, liên hệ quản lí.");
    el.classList.add("vt-ship-readonly-disabled");
  }
  function enableEl(el){
    if(!el||el.dataset.vtNoKeyDisabled!=="1")return;
    delete el.dataset.vtNoKeyDisabled;
    el.disabled=false;
    el.removeAttribute("aria-disabled");
    if(el.getAttribute("title")==="Chưa có Key POS, liên hệ quản lí.")el.removeAttribute("title");
    el.classList.remove("vt-ship-readonly-disabled");
  }
  var NAV_SELECTOR='[data-ship-tab],[data-go],[data-nav-toggle],#tabbar button:not([data-act="scan"])';
  function applyDom(){
    var ro=readOnly();
    /* v58: chưa Key POS chỉ khóa nút GHI POS. Tab hồ đơn, bottom
       nav, sidebar/drawer luôn bấm xem được; gỡ mọi khóa sót từ
       DOM đệm/ảnh màn cũ trên nút điều hướng. */
    document.querySelectorAll(NAV_SELECTOR).forEach(function(el){
      el.disabled=false;
      el.removeAttribute("aria-disabled");
      el.classList.remove("vt-ship-readonly-disabled");
      if(el.dataset)delete el.dataset.vtNoKeyDisabled;
      if(el.getAttribute("title")==="Chưa có Key POS, liên hệ quản lí.")
        el.removeAttribute("title");
    });
    var scope=document.getElementById("content")||document;
    scope.querySelectorAll(ACTION_SELECTOR).forEach(function(el){
      if(ro)disableEl(el);else enableEl(el);
    });
    scope.querySelectorAll('[data-act="scan"]').forEach(function(el){
      if(ro&&scanButton(el))disableEl(el);else if(!ro)enableEl(el);
    });
    var tabbar=document.getElementById("tabbar");
    if(tabbar)tabbar.querySelectorAll('[data-act="scan"]').forEach(function(el){
      if(ro&&scanButton(el))disableEl(el);else if(!ro)enableEl(el);
    });
    var scrim=document.getElementById("scrim");
    if(scrim)scrim.querySelectorAll(ACTION_SELECTOR).forEach(function(el){
      if(ro)disableEl(el);else enableEl(el);
    });
    /* Hộp quét/chụp đã mở trước khi biết trạng thái key: khóa
       nút gửi/camera, vẫn đóng hộp được; đơn giữ nguyên. */
    var title=(document.getElementById("modalTitle")||{}).textContent||"";
    if(ro&&/Quét mã|Chụp ảnh đơn hàng/.test(title)){
      disableEl(document.getElementById("modalOk"));
      var code=document.getElementById("f_code");
      if(code){code.disabled=true;code.dataset.vtNoKeyDisabled="1";}
      if(window.vitotStopScanCamera)window.vitotStopScanCamera();
    }else{
      enableEl(document.getElementById("modalOk"));
    }
    var old=document.getElementById("vtShipNoKeyNotice");
    if(!confirmedNoKey()){
      if(old)old.remove();
      return;
    }
    var shipScreen=["don-cua-toi","anh-bill"].indexOf(state.screen)>=0;
    var host=document.getElementById("content")||document.querySelector("main");
    if(!shipScreen||!host){
      if(old)old.remove();
      return;
    }
    if(!old){
      old=document.createElement("div");
      old.id="vtShipNoKeyNotice";
      old.className="vt-ship-no-key-notice";
      old.setAttribute("data-vt-preserve","1");
      old.setAttribute("role","status");
      old.textContent="Chưa có Key POS, liên hệ quản lí.";
    }
    if(old.parentNode!==host||host.firstChild!==old)
      host.insertBefore(old,host.firstChild);
  }
  window.vitotApplyShipReadOnly=applyDom;

  /* v22: đã biết có key thì giãn kiểm mạng 30s→120s (key ít
     khi bị gỡ giữa ca; máy chủ vẫn chặn ghi nếu key đã gỡ).
     Chưa có key/chưa rõ giữ 30s để Admin cài key xong nút mở
     sớm. Vào màn Ship/visibilitychange/focus vẫn kiểm ngay. */
  /* v40: đã có key giãn 120s -> 300s; chưa key giữ 30s. */
  function keyFetchGapMs(){return known===true?300000:30000;}
  window.__vtShipKeyFetchGapMs=keyFetchGapMs;
  function fetchKey(force){
    syncUser();
    if(!isShip()||!window.vitotApiFetch||keyFetching)return;
    if(!force&&Date.now()-keyFetchAt<keyFetchGapMs())return;
    keyFetching=true;keyFetchAt=Date.now();
    /* v18 GỐC KHÓA NÚT: bản cũ gọi my-key kèm body {} nên
       vitotApiFetch gửi POST, máy chủ chỉ nhận GET -> 404 mãi,
       known không bao giờ xác nhận, nút Giữ/Xác nhận mờ khóa
       tới khi lượt tải hồ về. Nay gọi GET (không body), lỗi thì
       thử lại giãn dần 5->15->30 giây thay vì im 30 giây. */
    window.vitotApiFetch("/api/legacy/ship-pos/my-key")
      .then(function(j){setKnown(!!(j&&(j.hasKey||j.connected)));})
      .catch(function(){
        if(!keyRetryTimer){
          keyRetryTimer=setTimeout(function(){
            keyRetryTimer=null;fetchKey(true);
          },keyRetryMs);
          keyRetryMs=Math.min(30000,keyRetryMs*3);
        }
      })
      .then(function(){keyFetching=false;applyDom();});
  }

  if(typeof window.vitotApiFetch==="function"&&!window.__vtShipNoKeyFetch49){
    window.__vtShipNoKeyFetch49=true;
    var origFetch=window.vitotApiFetch;
    window.vitotApiFetch=function(path,body,opts){
      var p=String(path||"");
      if(readOnly()&&WRITE_PATH.test(p)){
        var e=new Error("Chưa có Key POS, liên hệ quản lí.");
        e.status=403;e.code="SHIP_POS_KEY_REQUIRED";
        notify();
        return Promise.reject(e);
      }
      return origFetch.call(this,path,body,opts).then(function(j){
        if(/\/ship-pos\/my-key(?:\?|$)/.test(p)&&j)
          setKnown(!!(j.hasKey||j.connected));
        else if(/\/ship-pos\/orders(?:\?|$)/.test(p)&&j&&j.viewer
            &&typeof j.viewer.hasPosKey==="boolean")
          setKnown(j.viewer.hasPosKey);
        return j;
      },function(e){
        if(e&&e.code==="SHIP_POS_KEY_REQUIRED"){
          setKnown(false);notify();
          e.message="Chưa có Key POS, liên hệ quản lí.";
        }
        throw e;
      });
    };
  }

  if(typeof window.handleAct==="function"&&!window.__vtShipNoKeyAct49){
    window.__vtShipNoKeyAct49=true;
    var origAct=window.handleAct;
    window.handleAct=function(kind,arg,label,el){
      var blocked=["ship-hold","ship-unhold","ship-confirm-photo",
        "ship-result","ship-result-reason","bill-capture"].indexOf(kind)>=0
        ||(kind==="scan"&&(!arg||arg==="ship"));
      if(blocked&&readOnly()){notify();applyDom();return;}
      return origAct.apply(this,arguments);
    };
    try{handleAct=window.handleAct;}catch(e){}
  }

  if(typeof window.openScan==="function"&&!window.__vtShipNoKeyScan49){
    window.__vtShipNoKeyScan49=true;
    var origOpenScan=window.openScan;
    window.openScan=function(dept){
      if((!dept||dept==="ship")&&readOnly()){notify();applyDom();return;}
      return origOpenScan.apply(this,arguments);
    };
    try{openScan=window.openScan;}catch(e){}
  }
  ["vitotShipClaim89","vitotShipUnclaim","vitotOpenShipProofPhoto"]
    .forEach(function(name){
      var orig=window[name];
      if(typeof orig!=="function"||orig.__vtNoKey49)return;
      var wrapped=function(){
        if(readOnly()){notify();applyDom();return Promise.resolve(false);}
        return orig.apply(this,arguments);
      };
      wrapped.__vtNoKey49=true;
      window[name]=wrapped;
    });

  if(typeof renderScreen==="function"&&!window.__vtShipNoKeyRender49){
    window.__vtShipNoKeyRender49=true;
    var origRender=renderScreen,lastKeyScreen="";
    renderScreen=function(opts){
      var out=origRender.apply(this,arguments);
      applyDom();
      /* v22: vừa vào màn Ship thì kiểm key ngay, không chờ nhịp. */
      var scr=String((typeof state!=="undefined"&&state.screen)||"");
      if(scr!==lastKeyScreen){
        lastKeyScreen=scr;
        if(["don-cua-toi","anh-bill"].indexOf(scr)>=0)fetchKey(true);
      }
      return out;
    };
    try{window.renderScreen=renderScreen;}catch(e){}
  }

  document.addEventListener("click",function(e){
    if(!readOnly())return;
    /* Điều hướng xem đơn không bao giờ bị khóa chưa-key chặn. */
    if(e.target&&e.target.closest
        &&e.target.closest('[data-ship-tab],[data-go],[data-nav-toggle]'))
      return;
    var btn=actionButton(e.target);
    if(!btn)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    notify();applyDom();
  },true);
  /* v40 focus/hiện tab nhịp thường (non-force): đã có key
     không hỏi my-key mỗi lần chạm app, chờ đủ 300s. Vào màn
     Ship lần đầu vẫn kiểm ngay ở render wrap phía trên. */
  document.addEventListener("visibilitychange",function(){
    if(!document.hidden){fetchKey(false);applyDom();}
  });
  window.addEventListener("focus",function(){fetchKey(false);applyDom();});
  setInterval(function(){if(!document.hidden&&(!window.vitotInOperatingWindow||window.vitotInOperatingWindow())){fetchKey(false);applyDom();}},30000);
  setTimeout(function(){fetchKey(true);applyDom();},0);
  setTimeout(function(){fetchKey(true);applyDom();},800);
})();
