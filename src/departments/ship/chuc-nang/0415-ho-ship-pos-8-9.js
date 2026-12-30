/* v74/v75/v76/v81/v82/v94: hồ Ship chỉ kéo POS Đang đóng hàng (8) + Chờ chuyển
   hàng (9). Kéo làm mới giữ nguyên đơn đang hiện tới khi lượt mới
   đủ cả mine/packing/waiting/exceptions; payload lỗi, stale hoặc
   thiếu trường không được làm mất thông tin đơn. */
(function(){
  "use strict";
  /* v119: xin trình duyệt giữ bền dữ liệu trên máy Ship (ví/ảnh/
     tombstone) khỏi bị dọn khi máy đầy bộ nhớ; không Neon. */
  try{
    if(navigator.storage&&navigator.storage.persist)
      navigator.storage.persist().catch(function(){});
  }catch(e){}
  var busy=false,pendingFresh=false,sig="",timer=null,lastGood=null,inFlight=null,autoReleaseSeen={},lastDiagToast=0,retryDelay=5000,lastLoadAttemptAt=0,pollMs=5000; /* v27 nhịp thích ứng máy chủ báo */
  /* v18: khóa thao tác theo đơn (bấm 5 lần = 1 POST), hoãn vẽ
     lại hồ khi ngón đang chạm để thẻ/nút không bị thay giữa
     chừng làm mất chạm, gộp lượt tải tươi nền tối thiểu 4 giây. */
  var actionLocks={},lastFreshAt=0;
  /* v22 delta hồ Ship: giữ bản đầy đủ cuối + poolRev của đúng
     tài khoản; lượt sau gửi since=<poolRev> nhận upsert/remove
     rồi gộp vào bản đầy đủ, apply như cũ (giữ cuộn/thẻ, sig
     chống render thừa). Delta lỗi/thiếu bản nền → bỏ rev, lượt
     sau tải đầy đủ. fresh=2 tay bấm luôn tải đầy đủ. */
  var poolRev="",poolRevOwner="",lastFullLists=null,deltaMismatch=false,emptyPoolStreak=0; /* v71 chống payload rỗng bất thường làm mất hết đơn */
  function mergeDeltaList(oldList,d){
    if(!Array.isArray(oldList)||!d||!Array.isArray(d.upsert)
        ||!Array.isArray(d.remove))return null;
    var byId={},order=[];
    oldList.forEach(function(o){
      var id=String(o&&o.id!=null?o.id:(o&&o.code));
      if(id&&!(id in byId)){byId[id]=o;order.push(id);}
    });
    d.remove.forEach(function(id){delete byId[String(id)];});
    d.upsert.forEach(function(o){
      var id=String(o&&o.id!=null?o.id:(o&&o.code));
      if(!id)return;
      if(!(id in byId))order.push(id);
      byId[id]=o;
    });
    if(Array.isArray(d.order))order=d.order.map(String);
    return order.filter(function(id){return byId[id];})
      .map(function(id){return byId[id];});
  }
  window.vitotShipMergeDeltaList=mergeDeltaList;
  window.vitotShipPoolDeltaState=function(){
    return {poolRev:poolRev,hasFull:!!lastFullLists};};
  /* v76 một state một render: state.orders/state.shipTab vẽ thẳng,
     không hàng chờ render, không ảnh màn/đệm DOM quyết định thay. */
  function syncShipSnap(){
    try{
      var orders=state.orders||[];
      /* v81 một nguồn state.orders: assignable (chưa gán) và
         common (hồ chung) đếm cùng vandonPoolStats với Vận đơn. */
      if(typeof vandonPoolStats==="function"){
        var pool81=vandonPoolStats();
        SNAP.dangDong=pool81.commonDong;
        SNAP.choChuyen=pool81.commonCho;
        SNAP.assignable=pool81.unassigned;
        SNAP.common=pool81.common.length;
        SNAP.blocked=pool81.blockedCount;
      }else{
        SNAP.dangDong=orders.filter(function(o){
          return o.stage==="dong"&&!o.ship&&!o.dispatchOnly;}).length;
        SNAP.choChuyen=orders.filter(function(o){
          return o.stage==="cho"&&!o.ship&&!o.dispatchOnly;}).length;
        SNAP.assignable=orders.filter(function(o){
          return o.assignable&&!o.ship;}).length;
      }
      SNAP.daGui=orders.filter(function(o){
        return o.stage==="sent"&&o.ship;}).length;
      SNAP.shipMine=orders.filter(function(o){
        return o.ship&&[6,7].indexOf(Number(o.posStatusCode))<0
          &&(o.stage==="dong"||o.stage==="cho"||o.stage==="sent");}).length;
    }catch(e){}
  }
  window.vitotSyncShipSnapFromState=syncShipSnap;
  function renderPool(){
    syncShipSnap();
    if(typeof renderScreen==="function")
      renderScreen({preserve:true,user:true,force:true});
    else if(typeof render==="function")render();
  }
  function lockBtn(el,label){
    if(!el||!el.tagName)return function(){};
    var oldText=el.textContent,oldDisabled=el.disabled;
    el.disabled=true;el.setAttribute("aria-busy","true");
    if(label)el.textContent=label;
    return function(){
      el.disabled=oldDisabled;el.removeAttribute("aria-busy");
      if(label)el.textContent=oldText;
    };
  }
  /* v53: hồ đơn cũ của đúng tài khoản hiện ngay khi mở/đăng nhập
     lại, lượt POS/Neon mới thay nền khi về; không chờ 10 giây. */
  function poolCacheKey(){
    var u=window.VITOT_AUTH_USER||{};
    return "vt-ship-pool-v53|"+String(u.id||u.name||"")+"|"+String(u.dept||state.dept||"");
  }
  function tombKey(){return poolCacheKey()+"|unclaimed";}
  function loadTombs(){
    try{
      var j=JSON.parse(localStorage.getItem(tombKey())||"{}");
      var now=Date.now(),out={};
      Object.keys(j||{}).forEach(function(k){
        if(j[k]&&now-Date.parse(j[k].at||0)<7*24*60*60*1000)out[k]=j[k];});
      window.__vtShipUnclaimedIds=out;return out;
    }catch(e){window.__vtShipUnclaimedIds=window.__vtShipUnclaimedIds||{};return window.__vtShipUnclaimedIds;}
  }
  function saveTombs(){
    try{localStorage.setItem(tombKey(),JSON.stringify(window.__vtShipUnclaimedIds||{}));}catch(e){}
  }
  loadTombs();
  /* v82 (June 21/12/2026): giao xong xác nhận rồi không đẩy về hồ.
     Tombstone kết quả bền trên máy 7 ngày theo tài khoản: Neon Ship
     chập chờn/POS ghi nền chưa xong/tải lại app đều không làm đơn
     đã xác nhận hiện lại hồ chung hay Đơn của tôi. Chỉ gỡ khi máy
     chủ trả lỗi dứt khoát (400/403/404/409) ở hàng chờ kết quả. */
  function doneKey(){return poolCacheKey()+"|done";}
  function loadDoneIds(){
    try{
      var j=JSON.parse(localStorage.getItem(doneKey())||"{}");
      var now=Date.now(),out=window.__vtShipDoneIds||{};
      Object.keys(j||{}).forEach(function(k){
        if(now-Number(j[k]||0)<7*24*60*60*1000)out[k]=1;});
      window.__vtShipDoneIds=out;return out;
    }catch(e){window.__vtShipDoneIds=window.__vtShipDoneIds||{};return window.__vtShipDoneIds;}
  }
  function saveDoneIds(){
    try{
      var j={};Object.keys(window.__vtShipDoneIds||{}).forEach(function(k){j[k]=Date.now();});
      localStorage.setItem(doneKey(),JSON.stringify(j));
    }catch(e){}
  }
  window.vitotShipDoneRemember=function(code){
    var c=String(code||"").replace(/\D/g,"");if(!c)return;
    loadDoneIds();window.__vtShipDoneIds[c]=1;saveDoneIds();
  };
  window.vitotShipDoneForget=function(code){
    var c=String(code||"").replace(/\D/g,"");if(!c)return;
    loadDoneIds();delete window.__vtShipDoneIds[c];saveDoneIds();
  };
  loadDoneIds();
  function savePoolCache(){
    try{
      var u=window.VITOT_AUTH_USER||{}; if(!u.id&&!u.name)return;
      localStorage.setItem(poolCacheKey(),JSON.stringify({
        at:Date.now(),orders:(state.orders||[]).slice(0,250)}));
    }catch(e){}
  }
  function restorePoolCache(){
    try{
      if(lastGood&&lastGood.length)return false;
      var raw=localStorage.getItem(poolCacheKey()); if(!raw)return false;
      var j=JSON.parse(raw);
      if(!j||Date.now()-Number(j.at||0)>12*60*60*1000
          ||!Array.isArray(j.orders)||!j.orders.length)return false;
      var tombs=loadTombs();
      var authName=String((window.VITOT_AUTH_USER||{}).name||"");
      var doneCache=loadDoneIds();
      state.orders=j.orders.filter(function(o){
        if([6,7].indexOf(Number(o&&o.posStatusCode))>=0)return false; /* v79 */
        if(doneCache[String(o&&o.code||"").replace(/\D/g,"")])return false; /* v82 */
        var tomb0=tombs[String(o&&o.code||"").replace(/\D/g,"")];
        /* v18 hủy giữ ở POS 2: thẻ không hồi sinh ở Đơn của tôi
           lẫn hồ chung sau tải lại/đăng nhập lại. */
        if(tomb0&&Number(o.posStatusCode)!==8&&Number(o.posStatusCode)!==9)
          return false;
        /* v71 cache cũ: đơn đã có Ship giữ không nằm hồ chung. */
        return !(o&&o.ship&&(o.stage==="dong"||o.stage==="cho")
          &&viewerKind()==="ship"&&authName&&o.ship!==authName);
      }).map(function(o){
        var code=String(o.code||"").replace(/\D/g,""),t=tombs[code];
        if(t&&o.ship&&(!t.ship||o.ship===t.ship)
            &&(!o.claimedAt||String(o.claimedAt)<=t.at)){
          o=Object.assign({},o);o.ship="";o.mine=false;o.picked=false;
          o.photo=false;o.resultReady=false;o.claimMethod="";o.receive="";
          o.claimedAt="";o.stage=Number(o.posStatusCode)===8?"dong":"cho";
          o.state=o.stage==="dong"?"Đang đóng hàng":"Chờ chuyển hàng";
        }
        return o;});
      lastGood=state.orders.slice(); sig=""; syncShipSnap();
      return true;
    }catch(e){return false;}
  }
  function authed(){return document.body.classList.contains("authed")&&window.vitotApiFetch;}
  /* v95 GỐC HỒ TRỐNG: bản cũ chỉ nạp khi state.dept==="ship".
     Từ v66 Admin ở nguyên giao diện Admin (dept admin, màn
     don-ship-admin), Vận đơn ở dept vandon → không bao giờ gọi
     hồ, dù POS có đơn 8/9. Điều kiện nạp theo người xem + màn
     Ship thật, không theo một dept duy nhất. */
  function viewerKind(){
    var u=window.VITOT_AUTH_USER||{};
    if(state.dept==="ship"||u.dept==="ship")return "ship";
    if(state.dept==="vandon"||u.dept==="vandon")return "vandon";
    if(u.admin||u.director||state.dept==="admin"||state.dept==="giamdoc"
      ||(u.dept==="quantri"&&/\badmin\b/i.test(u.role||"")))return "admin";
    return "";
  }
  function shipScreen(){
    return state.dept==="ship"||state.dept==="vandon"
      ||["don-cua-toi","don-ship-admin","anh-bill","anh-bill-admin",
        "van-don-giam-sat","giam-sat-ship","dieu-phoi","vh-van-don",
        "vh-ship","tong-quan-dvvc","doi-soat-cod","doi-soat-dvvc"]
        .indexOf(state.screen)>=0; /* v76 mọi màn Ship/Vận đơn cùng một hồ */
  }
  function shouldLoad(){
    if(!authed()||!viewerKind())return false;
    /* v2.201226.3: Ship/Vận đơn nạp sẵn hồ ngay khi đăng nhập,
       mọi màn; Admin chỉ nạp khi mở màn Ship (tiết kiệm POS). */
    if(viewerKind()==="ship"||viewerKind()==="vandon")return true;
    return shipScreen();
  }
  window.vitotShipViewerKind=viewerKind;
  function sixDigit(code){return /^\d{6}$/.test(String(code||"").replace(/^#/,"").trim());}
  function stateLabelVi(code,stage,raw){
    var c=Number(code);
    if(c===8)return "Đang đóng hàng";
    if(c===9)return "Chờ chuyển hàng";
    if(c===2)return "Đã gửi hàng";
    if(c===6)return "Đã hủy";
    if(c===7)return "Đã xóa";
    var s=String(raw||"").trim();
    /* v87: status null/không rõ không suy nhãn từ stage cache và
       không hiện câu cũ; nhãn thẻ là Chưa rõ trạng thái, thao tác
       xác nhận sẽ báo theo POS 8/9; POS 2 không báo trạng thái.
       statusName POS thô (pending...) không hiện cho Ship. */
    return /[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(s)&&s!=="Trạng thái không đúng, liên hệ Kho."?s:"Chưa rõ trạng thái";
  }
  function stageOf(o,fallback){
    var st=Number(o&&o.status);
    return st===8?"dong":st===9?"cho":st===2?"sent":fallback;
  }
  function mapCard(o,stage,ship){
    var items=(Array.isArray(o.items)?o.items:[]).map(function(it){
      if(Array.isArray(it))return it;
      return [String(it.name||it.product_name||"Sản phẩm"),
        "x"+(Number(it.qty||it.quantity)||1)];
    });
    return {code:String(o.code||o.id),cust:o.customer||o.cust||"",
      phone:o.phone||"",phoneStatus:o.phoneStatus||"",
      addr:o.address||o.addr||"",note:o.printNote||o.note||"",
      items:items,total:o.cod==null?null:Number(o.cod),
      cod:o.cod==null?null:Number(o.cod),
      fee:o.partnerFee==null?(o.fee==null?null:Number(o.fee)):Number(o.partnerFee),
      shippingFee:o.shippingFee==null?null:Number(o.shippingFee),
      partnerFee:o.partnerFee==null?(o.fee==null?null:Number(o.fee)):Number(o.partnerFee),
      /* v2.201226.5: stage theo POS thật; điều kiện mở 4 nút theo
         hình thức nhận: quét trực tiếp ở 9 mở ngay, Giữ đơn phải
         chụp/lưu ảnh xong mới mở. */
      stage:stageOf(o,ship?"cho":stage),posStatusCode:Number(o.status)||0,
      picked:!!(o.holdStage==="picked"||o.pickedAt||o.proofPhotoId),
      state:stateLabelVi(o.status,stageOf(o,ship?"cho":stage),o.statusName||o.state),
      posStatus:([8,9,2].indexOf(Number(o.status))<0?(o.statusName||o.state||""):""),
      ship:(o.claimedBy&&o.claimedBy.name)||ship||o.ship||"",sale:o.saleCreatorName||o.saleName||o.sale||"",
      createdAt:o.createdAt||"",claimedAt:o.claimedAt||"",day:"today",history:o.history||[],
      receive:o.claimMethod==="scan"?"qr":ship?"hold":"",photo:!!(o.proofPhotoId||o.proofAt),
      claimMethod:o.claimMethod||"",assignedBy:o.assignedBy||"",
      /* v26 June: ĐÃ GỬI HÀNG (2) bỏ chặn ảnh — nút đã hiện là xác nhận được. */
      /* v79 chỉ POS 8/9/2 (hoặc chưa biết) mới yêu cầu chụp. */
      proofRequired:[0,8,9,2].indexOf(Number(o.status)||0)>=0
        &&(o.claimMethod==="vandon-wait"||o.claimMethod==="reserve")&&!(o.proofAt||o.proofPhotoId),
      assignable:!!o.assignable,dispatchOnly:!!o.dispatchOnly,
      hiddenReason:o.hiddenReason||"",flow:o.flow||"",
      internalNote:o.internalNote||"",partnerName:o.partnerName||"",
      proofPending:!!o.proofPending,
      /* v47 June: ảnh còn chờ gắn nền vẫn hiện 4 nút,
         nền lỗi/mất mạng không khóa xác nhận. */
      proofAttachRequired:false,
      proofConnectionLost:false,
            resultReady:Number(o.status)===2&&o.claimMethod!=="vandon-wait"&&(o.claimMethod==="scan"||!!(o.proofAt||o.proofPhotoId)),proofAt:o.proofAt||"",
      proofPhotoId:o.proofPhotoId||"",holdStage:o.holdStage||"",
      holder:o.holder||null,infoMissing:!!o.infoMissing};
  }
  function mergeOld(card,old){
    if([6,7].indexOf(Number(card.posStatusCode))>=0){
      card.proofRequired=false;card.proofPending=false;card.resultReady=false;
      return card; /* v79 không hồi sinh nút từ cache cũ */
    }
    if(!old)return card;
    ["cust","phone","phoneStatus","addr","note","sale","createdAt"].forEach(function(k){
      if(!card[k]&&old[k])card[k]=old[k];
    });
    if((!card.items||!card.items.length)&&old.items&&old.items.length)
      card.items=old.items;
    if(card.cod==null&&old.cod!=null){card.cod=old.cod;card.total=old.total;}
    if(card.fee==null&&old.fee!=null)card.fee=old.fee;
    if(!card.history.length&&old.history&&old.history.length)
      card.history=old.history;
    if(old.photo&&!card.proofPhotoId)card.photo=true;
    /* v2.201226.8 + v2.201226.12: đã chụp có mạng, ảnh đang tải
       nền thì lượt nạp hồ mới không khóa lại 4 nút đang mở.
       Nhưng đã mất kết nối / phải chờ gắn ảnh thì giữ khóa,
       không để payload máy chủ (proofPending) mở oan. */
    if(old.proofPending&&!card.proofPhotoId&&!card.proofAt){
      card.proofPending=true;card.photo=true;card.picked=true;
      card.proofConnectionLost=false;
      card.proofAttachRequired=false;
      card.resultReady=card.posStatusCode===2&&card.claimMethod!=="vandon-wait"&&(card.claimMethod==="scan"||!!(card.proofAt||card.proofPhotoId||card.photo));
      card.proofRequired=(card.claimMethod==="vandon-wait"||card.claimMethod==="reserve")&&!(card.proofAt||card.proofPhotoId||card.photo);
      if(!card.proofAt)card.proofAt=old.proofAt||"";
    }
    if(card.proofPhotoId){
      card.proofPending=false;card.proofAttachRequired=false;
      card.proofConnectionLost=false;card.proofRequired=false;
    }
    if(!card.claimMethod&&old.claimMethod)card.claimMethod=old.claimMethod;
    if(!card.assignedBy&&old.assignedBy)card.assignedBy=old.assignedBy;
    if(old.photoLocalSaved)card.photoLocalSaved=true;
    /* v56: quét/chụp ở POS 8/9 không mở kết quả; chỉ POS 2. */
    if(old.picked&&(old.claimMethod==="scan"||old.proofAt||old.photo||old.proofPending)
      &&(!card.ship||!old.ship||card.ship===old.ship)){
      card.picked=true;card.resultReady=card.posStatusCode===2&&card.claimMethod!=="vandon-wait"&&(card.claimMethod==="scan"||!!(card.proofAt||card.proofPhotoId||card.photo));card.proofRequired=(card.claimMethod==="vandon-wait"||card.claimMethod==="reserve")&&!(card.proofAt||card.proofPhotoId||card.photo);
      if(!card.claimMethod)card.claimMethod=old.claimMethod;
    }
    if(card.claimMethod==="vandon-wait"){card.resultReady=false;
      card.proofRequired=!(card.proofAt||card.proofPhotoId||card.photo||old.proofAt||old.photo);
      if(!old.proofAt&&!old.photo){card.picked=false;card.photo=false;card.proofPending=false;}}
    else if(card.posStatusCode===2){
      card.resultReady=card.claimMethod==="scan"||!!(card.proofAt||card.proofPhotoId||card.photo);
      card.proofRequired=card.claimMethod==="reserve"&&!card.resultReady;
      card.proofAttachRequired=false;card.proofConnectionLost=false;}
    if(card.resultReady)card.proofRequired=false;
    return card;
  }
  function completePayload(j){
    if(!j||j.connected===false||!Array.isArray(j.mine)||!Array.isArray(j.packing)
      ||!Array.isArray(j.waiting)||!Array.isArray(j.exceptions))return false;
    if(!Array.isArray(j.assignable))j.assignable=[];
    var total=j.mine.length+j.packing.length+j.waiting.length+j.exceptions.length+j.assignable.length;
    /* v91: payload stale/chưa complete nhưng CÓ đơn vẫn phải hiện;
       chỉ giữ màn cũ khi payload rỗng mà đang có đơn, tránh mất thẻ. */
    if((j.complete===false||j.stale)&&total===0&&lastGood&&lastGood.length)return false;
    return true;
  }
  function apply(j){
    if(j&&j.delta){
      var merged={},okDelta=!!(lastFullLists&&j.deltaLists
        &&poolRevOwner===poolCacheKey());
      if(okDelta){
        ["packing","waiting","mine","exceptions","assignable"].forEach(function(name){
          var m=mergeDeltaList(lastFullLists[name],j.deltaLists[name]);
          if(!m)okDelta=false;else merged[name]=m;
        });
      }
      if(okDelta&&j.counts){
        ["packing","waiting","mine","exceptions","assignable"].forEach(function(name){
          if(j.counts[name]!=null&&merged[name].length!==j.counts[name])
            okDelta=false;
        });
      }
      if(!okDelta){poolRev="";poolRevOwner="";lastFullLists=null;deltaMismatch=true;return false;} /* v68 delta lệch: tải đầy đủ ngay ở load */
      j=Object.assign({},j,merged);
      delete j.delta;delete j.deltaLists;
    }
    if(!completePayload(j)){
      /* Lượt mới chưa đủ: giữ nguyên state.orders đang hiện. */
      return false;
    }
    /* v73 một nguồn số: counts máy chủ phải khớp đúng 4 danh sách.
       Lệch counts/list (delta/cache/viewer khác) không áp, tải đầy đủ
       lại; tab/KPI/Vận đơn cùng đếm từ state.orders sau apply. */
    if(j.counts&&["packing","waiting","mine","exceptions","assignable"].some(function(name){
        return j.counts[name]!=null&&j[name].length!==j.counts[name];})){
      deltaMismatch=true;poolRev="";poolRevOwner="";lastFullLists=null;
      return false;
    }
    var payloadTotal=j.mine.length+j.packing.length+j.waiting.length+j.exceptions.length+(j.assignable||[]).length;
    if(payloadTotal===0&&lastGood&&lastGood.length){
      /* v73: payload rỗng không tự ghi đè hồ đang có. Chỉ chấp nhận
         trống khi máy chủ complete, không stale và diag chứng minh
         POS 8/9/2 + claim đều rỗng; diag còn mã (252579/252578) mà
         list rỗng là lệch nguồn, giữ lastGood/cache và tải đầy đủ. */
      var flows=(j.poolDiag&&j.poolDiag.flows)||{};
      var raw=flows.rawByStatus||{};
      var diagHasOrders=["packing","waiting","shipped"].some(function(k){
          return Array.isArray(raw[k])&&raw[k].length;})
        ||(Array.isArray(flows.claimedIds)&&flows.claimedIds.length)
        ||(Array.isArray(flows.mineIds)&&flows.mineIds.length)
        ||(Array.isArray(flows.commonWaitingIds)&&flows.commonWaitingIds.length)
        ||(Array.isArray(flows.commonPackingIds)&&flows.commonPackingIds.length);
      var terminalReleased=(j.autoReleased||[]).some(function(r){
        return [6,7].indexOf(Number(r.status))>=0;});
      var provenEmpty=j.complete!==false&&!j.stale&&!diagHasOrders
        &&flows.rawByStatus&&Array.isArray(flows.claimedIds);
      if(!terminalReleased&&(!provenEmpty||emptyPoolStreak<1)){
        emptyPoolStreak++;deltaMismatch=true;poolRev="";poolRevOwner="";lastFullLists=null;
        return false;
      }
    }
    emptyPoolStreak=0;
    lastFullLists={packing:j.packing,waiting:j.waiting,
      mine:j.mine,exceptions:j.exceptions,assignable:j.assignable||[]};
    if(j.poolRev){poolRev=String(j.poolRev);poolRevOwner=poolCacheKey();}
    var oldBy={};
    (state.orders||[]).forEach(function(o){if(o&&o.code)oldBy[String(o.code)]=o;});
    var released=Array.isArray(j.autoReleased)?j.autoReleased:[];
    var releasedIds={};
    released.forEach(function(r){
      var code=String(r.code||r.orderId||"").replace(/\D/g,"");
      if(!code)return;
      releasedIds[code]=1;
      var key=code+":"+(r.status==null?"gone":r.status);
      if(!autoReleaseSeen[key]){
        autoReleaseSeen[key]=1;
        /* v101 POS hủy/xóa: chuyển Hủy + trừ COD/phí ở Ví. */
        var moved101=[6,7].indexOf(Number(r.status))>=0&&viewerKind()==="ship"
          &&window.vitotShipPosCancelled101
          &&window.vitotShipPosCancelled101(code,r.status);
        if(!moved101&&[6,7].indexOf(Number(r.status))>=0&&viewerKind()==="ship"
          &&window.vitotLoadShipWalletBills101)
          window.vitotLoadShipWalletBills101(true,"wallet");
        if(typeof toast==="function")toast("info",
          Number(r.status)===6?"Đơn "+code+" đã hủy trên POS, đã chuyển Hủy và trừ COD/phí."
          :Number(r.status)===7?"Đơn "+code+" đã xóa trên POS, đã chuyển Hủy và trừ COD/phí."
          :"Đơn "+code+" đã rời Đơn của tôi.");
      }
    });
    window.__vtShipPoolDiag={connected:true,complete:j.complete!==false,
      stale:!!j.stale,keySource:j.keySource||"",shopId:j.shopId||null,
      counts:j.counts||null,viewer:j.viewer||null,poolDiag:j.poolDiag||null,at:Date.now()};
    var unclaimedIds=loadTombs();
    var staleMine=[];
    var authName=String((window.VITOT_AUTH_USER||{}).name||"");
    function poolOwnerName(o){
      return String((o&&o.claimedBy&&o.claimedBy.name)||(o&&o.noteOwner&&o.noteOwner.name)
        ||(o&&o.holder&&o.holder.name)||(o&&o.ship)||"");
    }
    var ownerPoolMine=(j.packing||[]).concat(j.waiting||[]).filter(function(o){
      var owner=poolOwnerName(o);
      return owner&&viewerKind()==="ship"&&authName&&owner===authName;
    });
    var mine=(j.mine||[]).concat(j.exceptions||[]).concat(ownerPoolMine)
      .filter(function(o){
        var ucode=String(o.code||o.id||"").replace(/\D/g,"");
        var tomb=unclaimedIds[ucode];
        var holder=(o.claimedBy&&o.claimedBy.name)||o.ship||"";
        if(tomb&&(!tomb.ship||!holder||holder===tomb.ship)
            &&(!o.claimedAt||String(o.claimedAt)<=tomb.at)){
          staleMine.push(o);return false; /* payload cũ sau hủy giữ */
        }
        var code=String(o.code||o.id||"").replace(/\D/g,"");
        var st=Number(o.status);
        /* v23 (June 20/12/2026): đơn đã xác nhận kết quả rời Đơn
           của tôi ngay — trạng thái kết thúc 3/5/6/7/15/16 và mã
           đã xác nhận trong phiên (tombstone) không quay lại dù
           payload/đệm cũ còn chứa. Chỉ còn ở đối soát COD/phí. */
        var doneIds=loadDoneIds();
        return !releasedIds[code]&&!doneIds[code]
          &&[3,5,6,7,15,16].indexOf(st)<0;
      })
      .map(function(o){
        var c=mergeOld(mapCard(o,"cho",
          viewerKind()==="ship"&&typeof MY_SHIP!=="undefined"?MY_SHIP:""),
          oldBy[String(o.code||o.id)]);
        /* v2.201226.25: thẻ Đơn của tôi theo máy chủ, không chỉ
           khớp tên MY_SHIP (lệch tên/id là mất nút xác nhận). */
        c.mine=true;
        /* v71: máy chủ đã xác định đây là Đơn của tôi; tên hiển thị
           theo tài khoản Ship đang xem để shipPool('mine') không lọc
           mất vì lệch tên claimedBy/id đời cũ. */
        if(viewerKind()==="ship"&&typeof MY_SHIP!=="undefined"&&MY_SHIP)c.ship=MY_SHIP;
        return c;
      });
    /* v82: đơn Ship này đã xác nhận kết quả (tombstone bền) không
       hiện lại hồ chung dù máy chủ/POS/Neon đang lệch; máy chủ vẫn
       là nguồn lọc claim/kết quả cho mọi tài khoản khác. */
    function poolCard(o,stage){
      var c=mergeOld(mapCard(o,stage,""),oldBy[String(o.code||o.id)]);
      /* v70: máy chủ gửi trong hồ nghĩa là chưa ai nhận; không thừa
         hưởng picked/ảnh/method của lượt giữ trước qua mergeOld. */
      c.ship="";c.mine=false;c.picked=false;c.photo=false;
      c.proofRequired=false;c.proofPending=false;c.resultReady=false;
      c.claimMethod="";c.receive="";c.claimedAt="";c.holder=null;
      if(o.assignable===undefined){c.assignable=true;c.dispatchOnly=false;}
      /* v71 stage hồ chung theo POS thật của thẻ, không theo mảng
         cache cũ chứa thẻ. */
      if(c.posStatusCode===8)c.stage="dong";
      else if(c.posStatusCode===9)c.stage="cho";
      return c;
    }
    var donePool=viewerKind()==="ship"?loadDoneIds():{}; /* v83 tombstone máy chỉ ẩn hồ của chính Ship; Admin/Vận đơn vẫn thấy/tìm đủ 8/9 kèm lý do */
    var pool=(j.packing||[]).filter(function(o){
        return sixDigit(o.code||o.id)&&!poolOwnerName(o)
          &&!donePool[String(o.code||o.id||"").replace(/\D/g,"")];}).map(function(o){
        return poolCard(o,"dong");})
      .concat((j.waiting||[]).filter(function(o){
        return sixDigit(o.code||o.id)&&!poolOwnerName(o)
          &&!donePool[String(o.code||o.id||"").replace(/\D/g,"")];}).map(function(o){
        return poolCard(o,"cho");}));
    /* Đơn vừa hủy giữ về đúng hồ theo trạng thái POS 8/9, kể cả
       payload máy chủ còn stale xếp nó ở mine. */
    staleMine.forEach(function(o){
      var st=Number(o.status);
      if(st!==8&&st!==9)return;
      if(donePool[String(o.code||o.id||"").replace(/\D/g,"")])return; /* v82 */
      var c=mergeOld(mapCard(o,st===8?"dong":"cho",""),
        oldBy[String(o.code||o.id)]);
      c.ship="";c.mine=false;c.picked=false;c.photo=false;
      c.proofRequired=false;c.proofPending=false;c.resultReady=false;
      c.claimMethod="";c.receive="";c.claimedAt="";
      c.assignable=true;c.dispatchOnly=false;c.hiddenReason="";
      c.flow=st===8?"common-packing":"common-waiting";
      pool.push(c);
    });
    (j.packing||[]).concat(j.waiting||[]).forEach(function(o){
      delete unclaimedIds[String(o.code||o.id||"").replace(/\D/g,"")];
    });saveTombs();
    /* v68 June: hồ Đang đóng/Chờ chuyển mã đơn cao xuống thấp;
       Đơn của tôi giữ thứ tự chuyến Ship tự sắp. */
    pool.sort(function(a,b){return Number(String(b.code).replace(/\D/g,""))-Number(String(a.code).replace(/\D/g,""));});
    /* v79 Vận đơn/Admin: đơn dispatch-only (ghi chú thường/bị chặn
       kèm lý do) vào state.orders cho Điều phối, nhưng dispatchOnly
       giữ chúng ngoài hồ chung Ship/KPI hồ chung. */
    var dispatch=(j.assignable||[]).filter(function(o){
        return [8,9].indexOf(Number(o.status))>=0
          &&!donePool[String(o.code||o.id||"").replace(/\D/g,"")];})
      .map(function(o){
        var c=poolCard(o,Number(o.status)===8?"dong":"cho");
        c.assignable=!!o.assignable;
        c.dispatchOnly=!!o.dispatchOnly||!o.assignable;
        c.hiddenReason=o.hiddenReason||"";c.flow=o.flow||"";
        c.internalNote=o.internalNote||"";c.partnerName=o.partnerName||"";
        return c;});
    /* v81: Đơn của tôi theo thứ tự chuyến máy chủ trả (claim.seq
       của đúng Ship). Lượt tải cũ đang bay trước khi lưu thứ tự
       không được trả thẻ về chỗ cũ. */
    if(viewerKind()==="ship"){
      var pend81=window.__vtShipOrderPending;
      if(!(pend81&&pend81.until>Date.now()
          &&Array.isArray(pend81.codes)&&pend81.codes.length))
        state.shipSeq=mine.map(function(o){return o.code;});
    }
    var seen={},fresh=[];
    /* v80 một mã một thẻ, classify máy chủ ở dispatch thắng thẻ hồ
       trùng: không mất assignable/dispatchOnly làm Vận đơn chưa gán
       lệch hồ và tìm mã ra 0. */
    mine.concat(pool).concat(dispatch).forEach(function(o){
      if(!o.code)return;
      if(seen[o.code]){
        var prev=seen[o.code];
        if(o.assignable!==undefined)prev.assignable=!!o.assignable;
        if(o.dispatchOnly!==undefined)prev.dispatchOnly=!!o.dispatchOnly;
        if(o.hiddenReason)prev.hiddenReason=o.hiddenReason;
        if(o.flow)prev.flow=o.flow;
        if(o.internalNote)prev.internalNote=o.internalNote;
        if(o.partnerName)prev.partnerName=o.partnerName;
        return;
      }
      seen[o.code]=o;fresh.push(o);
    });
    var nextSig=JSON.stringify(fresh.map(function(o){
      return [o.code,o.stage,o.posStatusCode,o.picked,o.photo,o.claimMethod,o.proofRequired,o.proofPending,o.proofAttachRequired,o.proofConnectionLost,o.resultReady,o.ship,o.cod,o.phone,o.cust,o.addr,o.assignable,o.dispatchOnly,o.hiddenReason,o.internalNote,o.partnerName,
        JSON.stringify(o.items||[])];}));
    var keep=(state.orders||[]).filter(function(o){
      return o.stage==="done"&&!seen[o.code];});
    /* Chỉ thay một lần sau khi đã dựng đủ danh sách mới. */
    state.orders=fresh.concat(keep);
    lastGood=state.orders.slice(); if(nextSig!==sig)savePoolCache();
    window.__vtShipPoolLoaded=true;
    lastLoadAt=Date.now();
    syncShipSnap(); /* v76 KPI/tab/Vận đơn một nguồn state.orders */
    /* v76: sig không đổi vẫn vẽ trực tiếp khi đang ở màn Ship;
       DOM hiện tại không phải nguồn sự thật. */
    if(nextSig!==sig||shipScreen()){
      sig=nextSig;
      renderPool();
    }
    return true;
  }
  function load(fresh,force,immediate90){
    if(!shouldLoad())return Promise.resolve(false);
    /* v73: cache hồ khôi phục vào state.orders trước mọi cổng nhịp,
       để số tab/KPI/Vận đơn cùng một nguồn ngay khi mở màn Admin. */
    if(restorePoolCache()&&shipScreen())renderPool();
    if(!fresh&&window.__vtShipPoolLoaded&&Date.now()-lastLoadAttemptAt<pollMs
        &&(state.orders||[]).length)
      return Promise.resolve(true); /* v74 state rỗng không bị cổng nhịp chặn nạp lại */
    /* v18/v39: SSE báo đổi liên tục giờ cao điểm từng kéo tươi
       toàn hồ mỗi 150ms. Delta đã áp tại chỗ; lượt đối chiếu nền
       gộp tối thiểu 12 giây (v39, trước 4s — panel 19:06 Ship
       356,8MB), chỉ nút Làm mới tay (force) mới đi ngay. */
    if(fresh&&!force&&!immediate90&&Date.now()-lastFreshAt<12000){
      if(!pendingFresh){
        pendingFresh=true;
        setTimeout(function(){
          if(pendingFresh&&!busy){pendingFresh=false;load(true);}
        },12000-(Date.now()-lastFreshAt));
      }
      return inFlight||Promise.resolve(true);
    }
    if(busy){
      if(fresh)pendingFresh=true;
      return inFlight||Promise.resolve(false);
    }
    busy=true;lastLoadAttemptAt=Date.now();
    if(fresh)lastFreshAt=Date.now();
    var qs=[];
    if(fresh)qs.push(force?"fresh=2":"fresh=1");
    if(!force&&poolRev&&lastFullLists&&poolRevOwner===poolCacheKey())
      qs.push("since="+encodeURIComponent(poolRev));
    var lagT0=Date.now();
    inFlight=window.vitotApiFetch("/api/legacy/ship-pos/orders"
      +(qs.length?"?"+qs.join("&"):""))
      .then(function(j){
        if(window.vitotShipLag)window.vitotShipLag("pool",Date.now()-lagT0,true);
        if(j&&j.connected===false){
          poolRev="";poolRevOwner="";lastFullLists=null;
          window.__vtShipPoolDiag={connected:false,complete:false,
            keySource:j.keySource||"none",shopId:j.shopId||null,
            viewer:j.viewer||null,at:Date.now()};
          if(Date.now()-lastDiagToast>60000&&typeof toast==="function"){
            lastDiagToast=Date.now();
            toast("err","Chưa có Key POS, liên hệ quản lí.");
          }
          return false;
        }
        return apply(j);
      }).catch(function(e){
        /* v24: lượt đầu lỗi (delta/đệm/mạng chập) thử lại MỘT lượt
           đầy đủ fresh=2 bỏ since trước khi báo lỗi cho Ship. */
        if(!force&&!window.__vtShipPoolRetried){
          window.__vtShipPoolRetried=true;busy=false;inFlight=null;
          return load(true,true).then(function(ok){
            window.__vtShipPoolRetried=false;return ok;});
        }
        window.__vtShipPoolRetried=false;
        if(window.vitotShipLag)window.vitotShipLag("pool",Date.now()-lagT0,false);
        window.__vtShipPoolDiag={connected:false,complete:false,
          error:String(e&&e.message||e).slice(0,180),at:Date.now()};
        if(lastGood&&lastGood.length){
          var doneIds2=loadDoneIds();
          state.orders=lastGood.filter(function(o){
            return o.stage==="done"||!doneIds2[String(o.code||"").replace(/\D/g,"")];});
        }
        if(Date.now()-lastDiagToast>60000&&typeof toast==="function"){
          lastDiagToast=Date.now();
          toast("err","Chưa tải được, thử lại."); /* v20 lỗi DB/mạng: giữ màn cũ lastGood, không suy chưa giữ/chưa kết quả */
        }
        return false;
      }).then(function(ok){
        busy=false;inFlight=null;
        if(!ok&&deltaMismatch&&!force){deltaMismatch=false;return load(true,true);} /* v68 không chờ retry, đơn không note hiện ngay lượt đầy đủ */
        deltaMismatch=false;
        if(ok)retryDelay=5000;
        if(pendingFresh){pendingFresh=false;return load(true);}
        /* POS/mạng lỗi: thử lại giãn dần 5→60 giây, tab ẩn thì
           dừng (quay lại tab đã có lượt nạp riêng) — trước đây
           retry fresh mỗi 5 giây vô hạn cộng boot mỗi 1 giây. */
        /* v100: màn đang mở là tín hiệu vận hành; lỗi thử lại
           giãn 5→60s cả ngoài 21:00, đóng màn/tab ẩn thì dừng. */
        if(!ok&&shouldLoad()&&!document.hidden){ /* v100 màn Ship/Vận đơn mở thì thử lại cả ngoài 21:00 */
          var wait=retryDelay;
          retryDelay=Math.min(60000,retryDelay*2);
          setTimeout(function(){load(true);},wait);
        }
        return ok;
      });
    return inFlight;
  }
  if(typeof shipPool==="function"&&!window.__vtShipPoolViewerWrapped){
    window.__vtShipPoolViewerWrapped=true;
    var origShipPool=shipPool;
    shipPool=function(tab){
      if(tab==="mine"&&viewerKind()!=="ship")
        return (state.orders||[]).filter(function(o){
          return !!o.ship&&[6,7].indexOf(Number(o.posStatusCode))<0
            &&(o.stage==="dong"||o.stage==="cho"||o.stage==="sent");});
      var list=origShipPool(tab).filter(function(o){
        return [6,7].indexOf(Number(o.posStatusCode))<0
          &&!((tab==="waiting"||tab==="dong"||tab==="cho")&&o.dispatchOnly);});
      if(tab==="waiting"||tab==="dong"||tab==="cho")list=list.slice().sort(function(a,b){
        return Number(String(b.code).replace(/\D/g,""))-Number(String(a.code).replace(/\D/g,""));});
      return list;
    };
    window.shipPool=shipPool;
  }
  window.vitotLoadShipPool89=load;
  window.vitotApplyShipPool89=apply;
  /* v72 một cổng client duy nhất, khớp máy chủ:
     POS 2 + (scan cầm hàng trực tiếp hoặc đã chụp) mới mở kết quả. */
  window.vitotShipHasProof=function(o){
    return !!o&&!!(o.proofAt||o.proofPhotoId||o.photo);
  };
  window.vitotShipResultReady=function(o){
    return !!o&&!!o.ship&&Number(o.posStatusCode)===2;
  };
  window.vitotShipProofRequired=function(o){return false;};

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
  function notifyClaimError(code,e){
    if(e&&e.code==="SHIP_POS_KEY_REQUIRED"){
      if(typeof toast==="function")toast("err","Chưa có Key POS, liên hệ quản lí.");
      return "Chưa có Key POS, liên hệ quản lí.";
    }
    if(e&&(e.code==="POS_NOT_SHIPPED"||e.code==="POS_STATUS_UNVERIFIED"
        ||e.code==="ORDER_OTHER_STATUS"||e.code==="POS_WRONG_STATUS")){
      var statusMsg=shipStatusMessage51(e.posStatus!=null?e.posStatus:(e.body&&e.body.posStatus));
      if(typeof toast==="function")toast("err",statusMsg);
      return statusMsg;
    }
    var msg=(e&&e.message)||"Chưa thực hiện được, đã báo Admin";
    /* v52: lỗi kỹ thuật không hiện cho Ship. */
    if(/is not defined|Cannot read propert|Cannot set propert|is not a function|TypeError|ReferenceError|SyntaxError|fetch failed|NetworkError/i.test(msg))
      msg="Chưa thực hiện được, đã báo Admin.";
    else if(!/đơn/i.test(msg))msg="Đơn "+code+": "+msg;
    if(typeof toast==="function")toast("err",msg);
    return msg;
  }
  function claim(code,reserve,el){
    var raw=String(code||"").replace(/^#/,"").trim();
    if(!sixDigit(raw)){notifyClaimError(code,new Error("Ship chỉ nhận đơn POS có mã 6 số."));return Promise.resolve(false);}
    var id=Number(raw);
    var old=(state.orders||[]).filter(function(o){
      return Number(String(o.code).replace(/\D/g,""))===id;})[0];
    if(old&&old.ship&&typeof MY_SHIP!=="undefined"&&old.ship!==MY_SHIP){
      notifyClaimError(id,new Error("Đơn đang được Ship "+old.ship+" giữ."));
      return Promise.resolve(false);
    }
    /* v103 June: quét POS 8/9 vào thẳng Đơn của tôi luôn; stage
       thẻ cũ lệch mã POS 8/9 không chặn quét, máy chủ chốt POS thật. */
    if(old&&!old.ship&&old.stage!=="dong"&&old.stage!=="cho"
        &&[8,9].indexOf(Number(old.posStatusCode))<0){
      var wrongErr=new Error(Number(old.posStatusCode)===2?"Đơn không còn ở Đơn chờ lấy.":shipStatusMessage51(old.posStatusCode));wrongErr.code="ORDER_OTHER_STATUS";wrongErr.posStatus=Number(old.posStatusCode)||null;
      notifyClaimError(id,wrongErr);
      return Promise.resolve(false);
    }
    /* v18 June chốt bỏ hàng chờ: bấm một lần khóa nút, máy chủ
       ghi tên Ship vào ghi chú POS trực tiếp; thành công mới
       hiện đã giữ/sang Đơn của tôi, lỗi thẻ giữ nguyên ở hồ và
       nút mở lại cho thử lại. Không hiện thành công lạc quan. */
    if(actionLocks["claim:"+id])return actionLocks["claim:"+id];
    var unlock=lockBtn(el,reserve?"Đang giữ…":"Đang nhận…");
    /* v111 June: giữ/quét hiện Đơn của tôi NGAY khi bấm như
       v104-v106, hồ chung mất đơn tức thì; máy chủ ghi POS +
       kiểm chứng nền, lỗi dứt khoát mới hoàn thẻ về hồ chung. */
    var optimistic111=null;
    if(typeof MY_SHIP!=="undefined"&&MY_SHIP){
      optimistic111={orders:(state.orders||[]).slice(),tab:state.shipTab,screen:state.screen};
      /* v113 quét mã chưa có thẻ trong hồ vẫn nhảy Đơn của tôi ngay bằng thẻ tối thiểu, máy chủ trả thẻ POS đầy đủ thay thế; lỗi hoàn nguyên. */
      var oc=Object.assign({},old||{code:String(id),stage:"cho",posStatusCode:9,customer:"",phone:"",address:"",cod:null,items:[],note:""});
      oc.ship=MY_SHIP;oc.mine=true;oc.flow="mine";oc.dispatchOnly=false;
      oc.claimMethod=reserve?"reserve":"scan";oc.picked=!reserve;
      oc.receive=reserve?"hold":"qr";
      var found111=false;
      state.orders=(state.orders||[]).map(function(o){
        if(Number(String(o.code).replace(/\D/g,""))===id){found111=true;return oc;}return o;});
      if(!found111)state.orders.unshift(oc);
      lastGood=state.orders.slice();savePoolCache();syncShipSnap();
      state.shipTab="mine";state.dept="ship";state.screen="don-cua-toi";
      if(typeof syncDeptSeg==="function")syncDeptSeg();
      if(typeof renderScreen==="function")renderScreen();
    }
    var lagT0=Date.now();
    var job=window.vitotApiFetch("/api/legacy/ship-pos/claim",
      {orderId:id,reserve:!!reserve,fromPacking:!!reserve},{timeout:10000}) /* v118 không chờ 20 giây */
      .then(function(j){
        if(window.vitotShipLag)window.vitotShipLag("claim",Date.now()-lagT0,true);
        loadTombs();delete window.__vtShipUnclaimedIds[String(id)];saveTombs();
        if(j&&j.order){
          var card=mergeOld(mapCard(j.order,"cho",
            typeof MY_SHIP!=="undefined"?MY_SHIP:""),old);
          card.receive=reserve?"hold":"qr";
          if(reserve&&(j.proofRequired||(j.order&&j.order.proofRequired))){card.proofRequired=true;card.resultReady=false;card.picked=false;}
          /* v103 June: quét 8 Đang đóng/9 Chờ chuyển vào thẳng
             Đơn của tôi luôn; chỉ POS 2 Đã gửi hàng mới xác nhận
             được (8 Chờ đóng hàng, 9 Liên hệ Kho chuyển Đã gửi). */
          card.mine=true;card.flow="mine";card.dispatchOnly=false;
          if(!reserve){card.claimMethod="scan";card.picked=true;card.proofRequired=false;card.proofAttachRequired=false;card.resultReady=card.posStatusCode===2;}
          var found=false;
          state.orders=(state.orders||[]).map(function(o){
            if(Number(String(o.code).replace(/\D/g,""))===id){found=true;return card;}
            return o;
          });
          if(!found)state.orders.unshift(card);
          lastGood=state.orders.slice();savePoolCache();syncShipSnap();
          window.__vtShipPoolLoaded=true;
        }
        state.shipTab="mine";state.dept="ship";state.screen="don-cua-toi";
        if(typeof syncDeptSeg==="function")syncDeptSeg();
        if(typeof renderScreen==="function")renderScreen();
        if(typeof toast==="function"){
          var claimPos=j&&j.order?Number(j.order.status):Number(j&&j.posStatus);
          toast("ok",claimPos===2?"Đã nhận đơn "+id:shipStatusMessage51(claimPos));
        }
        return true;
      }).catch(function(e){
        if(optimistic111){
          state.orders=optimistic111.orders;lastGood=state.orders.slice();
          savePoolCache();syncShipSnap();
          state.shipTab=optimistic111.tab;state.screen=optimistic111.screen;
          if(typeof syncDeptSeg==="function")syncDeptSeg();
          if(typeof renderScreen==="function")renderScreen();
        }
        notifyClaimError(id,e);
        return false;
      }).then(function(ok){
        delete actionLocks["claim:"+id];unlock();
        return ok;
      });
    actionLocks["claim:"+id]=job;
    return job;
  }
  window.vitotShipClaim89=claim;

  function unclaim(code){
    var raw=String(code||"").replace(/\D/g,""),id=Number(raw);
    if(!id){toast("err","Chưa hủy giữ được: mã đơn không hợp lệ.");return;}
    if(actionLocks["unclaim:"+id])return;
    var old=(state.orders||[]).filter(function(o){
      return Number(String(o.code||"").replace(/\D/g,""))===id;})[0]||{};
    var me=window.VITOT_AUTH_USER||{};
    var myName=me.name||(typeof MY_SHIP!=="undefined"?MY_SHIP:"");
    var isShip=me.dept==="ship"||state.dept==="ship";
    /* v90 June: Đã gửi hàng không hủy giữ/thay đổi được. */
    if(Number(old.posStatusCode)===2||old.stage==="sent"){
      toast("err","Trạng thái Đã gửi hàng không hủy giữ được.");return;
    }
    if(isShip&&old.ship&&myName&&old.ship!==myName){
      toast("err","Đơn "+raw+" đang được Ship "+old.ship+" giữ — bạn chỉ hủy giữ đơn của mình.");
      return;
    }
    openModal("Hủy giữ đơn "+raw+"?",
      "Đơn rời Đơn của tôi và quay về hồ Đang đóng hàng/Chờ chuyển hàng. Thao tác này không hủy đơn trên POS.",
      '<div class="d-row"><span>Khách</span><b>'+esc(old.cust||"")+(old.phone?" · "+esc(old.phone):"")+'</b></div>'
      +'<div class="d-row"><span>Trạng thái</span><b>'+esc(stateLabelVi(old.posStatusCode,old.stage,old.state))+'</b></div>',
      "Hủy giữ",function(){
        /* v18 June chốt bỏ hàng chờ: khóa nút, máy chủ ghi đè
           "Đã hủy giữ" vào ghi chú POS trực tiếp; thành công
           mới chuyển thẻ về hồ, lỗi thẻ vẫn ở Đơn của tôi và
           nút mở lại cho thử lại. */
        if(actionLocks["unclaim:"+id])return;
        var unlock=lockBtn(document.getElementById("modalOk"),"Đang hủy giữ…");
        var card=(state.orders||[]).filter(function(o){
          return Number(String(o.code||"").replace(/\D/g,""))===id;})[0];
        var lagT0=Date.now();
        var job=window.vitotApiFetch("/api/legacy/ship-pos/unclaim",{orderId:id,posStatusCode:Number(old.posStatusCode)||0})
        .then(function(j){
          if(window.vitotShipLag)window.vitotShipLag("unclaim",Date.now()-lagT0,true);
          loadTombs();
          window.__vtShipUnclaimedIds[String(id)]={
            ship:old.ship||myName,at:new Date().toISOString()};saveTombs();
          if(card){
            var posSt=j&&Number(j.posStatus)?Number(j.posStatus)
              :Number(card.posStatusCode);
            if(posSt!==8&&posSt!==9){
              /* Hủy giữ ở Đã gửi hàng (2): rời Đơn của tôi ngay,
                 không vào hồ chung 8/9, không nhảy về Đơn của tôi. */
              state.orders=(state.orders||[]).filter(function(o){
                return Number(String(o.code||"").replace(/\D/g,""))!==id;});
              card=null;
            }else{
            card.ship="";card.mine=false;card.picked=false;card.photo=false;
            card.proofRequired=false;card.proofPending=false;
            card.proofAttachRequired=false;card.proofConnectionLost=false;
            card.resultReady=false;card.claimMethod="";card.receive="";
            card.assignable=true;card.dispatchOnly=false;card.hiddenReason="";
            card.flow=posSt===8?"common-packing":"common-waiting";
            card.claimedAt="";card.proofAt="";card.proofPhotoId="";
            card.posStatusCode=posSt===8?8:9;
            card.stage=posSt===8?"dong":"cho";
            card.state=posSt===8?"Đang đóng hàng":"Chờ chuyển hàng";
            card.posStatus="";
            }
          }
          lastGood=(state.orders||[]).slice();sig="";savePoolCache();syncShipSnap();
          closeModal();
          if(typeof renderScreen==="function")renderScreen({preserve:true});
          toast("ok",card?"Đã hủy giữ đơn "+raw+" — đơn đã quay về hồ "+card.state
            :"Đã hủy giữ đơn "+raw);
          return true;
        })
        .catch(function(e){
          if(window.vitotShipLag)window.vitotShipLag("unclaim",Date.now()-lagT0,false);
          closeModal(); /* v34: lỗi thật cũng đóng modal, thẻ ở Đơn của tôi bấm lại được */
          toast("err",e&&e.code==="POS_SHIPPED_UNCLAIM_LOCKED"?"Trạng thái Đã gửi hàng không hủy giữ được."
            :e&&e.code==="SHIP_POS_KEY_REQUIRED"?"Chưa có Key POS, liên hệ quản lí."
            :e&&(e.code==="POS_NOT_SHIPPED"||e.code==="POS_STATUS_UNVERIFIED"
              ||e.code==="ORDER_OTHER_STATUS"||e.code==="POS_WRONG_STATUS")
              ?shipStatusMessage51(e.posStatus!=null?e.posStatus:(e.body&&e.body.posStatus))
            :"Chưa hủy giữ được đơn "+raw+", thử lại sau.");
          return false;
        })
        .then(function(ok){
          delete actionLocks["unclaim:"+id];unlock();
          return ok;
        });
        actionLocks["unclaim:"+id]=job;
        return job;
      });
  }
  window.vitotShipUnclaim=unclaim;

  document.addEventListener("click",function(e){
    var x=e.target&&e.target.closest?e.target.closest(".ship-unhold-x"):null;
    if(!x)return;
    e.preventDefault();e.stopPropagation();
    var card=x.closest?x.closest("[data-ship-code]"):null;
    unclaim(x.getAttribute("data-arg")||(card&&card.getAttribute("data-ship-code"))||"");
  },true);

  /* Nút Giữ đơn phải qua máy chủ kiểm tra status 8/9 + người giữ,
     không còn đổi trạng thái cục bộ rồi mất khi làm mới. */
  if(typeof window.handleAct==="function"&&!window.__vtShipClaimWrapped){
    window.__vtShipClaimWrapped=true;
    var origHandleAct=window.handleAct;
    window.handleAct=function(kind,arg,label,el){
      if(kind==="ship-hold"){
        if(viewerKind()!=="ship"){
          if(typeof toast==="function")
            toast("err","Admin/Vận đơn chỉ theo dõi hồ, Ship tự giữ đơn của mình.");
          return;
        }
        claim(arg,true,el);return;
      }
      if(kind==="ship-unhold"){
        unclaim(arg);return;
      }
      return origHandleAct(kind,arg,label,el);
    };
    try{handleAct=window.handleAct;}catch(e){}
  }

  /* Quét mã Ship: đơn ngoài hồ 8/9 vẫn hỏi máy chủ để báo đúng
     trạng thái khác hoặc Ship đang giữ, thay vì "không tìm thấy". */
  if(typeof window.openScan==="function"&&!window.__vtShipScanWrapped){
    window.__vtShipScanWrapped=true;
    var origOpenScan=window.openScan;
    window.openScan=function(dept){
      if(dept!=="ship")return origOpenScan(dept);
      openModal("Quét mã QR nhận hàng",
        "Quét mã đơn POS",
        '<div class="photo-box" style="margin-bottom:10px"><div>'+ic("scan")
        +'<div>Đưa mã đơn vào khung quét</div></div></div>'
        +fieldHTML(["code","Hoặc nhập mã đơn","text","","Ví dụ: 252068",1]),
        "Quét / Nhận đơn",function(){
          var v=readForm([["code","Mã","text","","",1]]);
          if(!v){toast("err","Chưa nhập mã");return;}
          var okBtn=document.getElementById("modalOk");
          claim(v.code,false,okBtn).then(function(done){
            if(done)closeModal();
          });
        });
    };
    try{openScan=window.openScan;}catch(e){}
  }

  /* v82: SSE nhận delta trạng thái từ poll chung (v27 không webhook) của máy
     chủ. Không còn mỗi Ship poll toàn hồ 15 giây. Delta áp ngay lên
     thẻ đang hiện; một lượt load tươi gộp sau 150ms lấy thẻ mới/thông
     tin đầy đủ. SSE đứt mới poll dự phòng 15 giây tới khi nối lại;
     màn mở lâu có lượt an toàn 5 phút và khi quay lại tab sau 60s. */
  var eventSource=null,eventRetry=1000,lastLoadAt=Date.now(),refreshTimer=null,helloSeen=0;
  var freshWhileHidden=false;
  function scheduleFresh(){
    /* v40: tab ẩn không fresh hồ; đánh dấu, hiện tab nạp 1 lần. */
    if(document.hidden){freshWhileHidden=true;return;}
    if(refreshTimer)return;
    refreshTimer=setTimeout(function(){
      refreshTimer=null;
      if(document.hidden){freshWhileHidden=true;return;}
      lastLoadAt=Date.now();load(true,false,true);},150); /* v90 SSE đẩy ngay, delta since poolRev, không chờ ấn tab/gộp 12 giây */
  }
  function applyStatusDelta(orders){
    var changed=false;
    (orders||[]).forEach(function(o){
      var id=Number(o.id||o.orderId),st=o.status==null?null:Number(o.status);
      if(!id)return;
      if(st==null||o.removed||[8,9,2,3,5,6,7,15,16].indexOf(st)<0){
        /* v100 đơn rời 8/9/2 sang trạng thái khác: hồ chung ẩn
           ngay, Đơn của tôi giữ tới lượt delta đối chiếu classify;
           luôn hẹn tải tươi, không nằm lại thẻ cũ. */
        var beforeRemoved100=(state.orders||[]).length;
        state.orders=(state.orders||[]).filter(function(x){
          return Number(String(x.code||"").replace(/\D/g,""))!==id||!!x.ship;});
        if(state.orders.length!==beforeRemoved100)changed=true;
        else changed=true;
        return;
      }
      if([3,5,6,7,15,16].indexOf(st)>=0){
        window.vitotShipDoneRemember(id); /* v82 bền trên máy */
        /* v101 POS hủy/xóa không xóa dòng Ví: chuyển Hủy, COD/phí
           về 0 ở ngày nhận gốc. Máy không có thẻ/bản ghi local thì
           tải Ví Hôm nay/Hôm qua từ Neon. */
        if([6,7].indexOf(st)>=0&&viewerKind()==="ship"){
          var moved101=window.vitotShipPosCancelled101
            &&window.vitotShipPosCancelled101(id,st);
          if(!moved101&&window.vitotLoadShipWalletBills101)
            window.vitotLoadShipWalletBills101(true,"wallet");
          changed=true;
          if(typeof toast==="function")
            toast("info",st===7
              ?"Đơn "+id+" đã xóa trên POS, đã chuyển Hủy và trừ COD/phí."
              :"Đơn "+id+" đã hủy trên POS, đã chuyển Hủy và trừ COD/phí.");
          return;
        }
        var before=(state.orders||[]).length;
        state.orders=(state.orders||[]).filter(function(x){
          return Number(String(x.code||"").replace(/\D/g,""))!==id||x.stage==="done";});
        if(state.orders.length!==before){
          changed=true;
          if(typeof toast==="function")
            toast("info","Đơn "+id+" đã rời Đơn của tôi.");
        }
        if(window.vitotLoadShipWalletBills101)
          window.vitotLoadShipWalletBills101(true,"wallet");
        return;
      }
      /* v82: POS còn 8/9/2 do ghi nền chưa xong không gỡ tombstone
         kết quả; đơn đã xác nhận rời màn và không quay lại hồ. */
      if(loadDoneIds()[String(id)]){
        var beforeDone=(state.orders||[]).length;
        state.orders=(state.orders||[]).filter(function(x){
          return Number(String(x.code||"").replace(/\D/g,""))!==id;});
        if(state.orders.length!==beforeDone)changed=true;
        return;
      }
      var found=false;
      /* v90 hồ chung chuyển Đã gửi hàng thì ẩn ngay; chỉ đơn có
         Ship giữ mới ở lại Đơn của tôi với stage sent. */
      if(st===2){
        var beforeCommon90=(state.orders||[]).length;
        state.orders=(state.orders||[]).filter(function(x){
          return Number(String(x.code||"").replace(/\D/g,""))!==id||!!x.ship;});
        if(state.orders.length!==beforeCommon90)changed=true;
      }
      (state.orders||[]).forEach(function(x){
        if(Number(String(x.code||"").replace(/\D/g,""))!==id)return;
        found=true;
        if(st!=null&&Number(x.posStatusCode)!==st){x.posStatusCode=st;x.state=stateLabelVi(st,st===8?"dong":st===9?"cho":st===2?"sent":x.stage,o.statusName); /* v70 delta không mang nhãn sai */
          x.stage=st===8?"dong":st===9?"cho":st===2?"sent":x.stage;
          x.posStatus=([8,9,2].indexOf(st)<0?(o.statusName||""):"");
          x.resultReady=st===2;x.proofRequired=false;changed=true;}
      });
      if(!found&&[8,9,2].indexOf(st)>=0)changed=true;
    });
    if(changed){syncShipSnap();renderPool();}
    if(changed)scheduleFresh();
  }
  function connectEvents(){
    /* v100 June: màn Ship/Vận đơn đang mở thì SSE chạy cả ngoài
       21:00; shouldLoad() là cổng duy nhất, đóng màn là không mở. */
    /* v40: chỉ Ship/Vận đơn/Admin-màn-Ship mới mở SSE hồ Ship;
       Sale/Kho/HCNS không giữ kết nối + delta hồ. Tab ẩn chưa
       mở mới (kết nối đang có giữ nguyên, fresh đã chặn ở trên). */
    if(!shouldLoad())return;
    if(document.hidden&&!eventSource)return;
    if(eventSource||!window.EventSource||!authed())return;
    eventSource=new EventSource("/api/ship-pos/events");
    eventSource.addEventListener("hello",function(e){
      window.__vtShipSseOk=true;
      eventRetry=1000;
      if(timer){clearInterval(timer);timer=null;}
      helloSeen++;
      try{var j=JSON.parse(e.data||"{}");
        if(j.pollMs)pollMs=Math.max(5000,Math.min(30000,Number(j.pollMs)||5000));
        var sigChanged=!!(j.signature
          &&j.signature!==window.__vtShipStatusSig); /* v100 restart/chữ ký lạ nạp tươi */
        if(j.signature)window.__vtShipStatusSig=j.signature;
        /* v70: nối lại SSE có thể đã lỡ pool-changed lúc đứt; nạp
           tươi ngay thay vì chờ an toàn 5 phút. */
        if(!window.__vtShipPoolLoaded||helloSeen>1||sigChanged)scheduleFresh();
      }catch(err){scheduleFresh();}
    });
    eventSource.addEventListener("pos-status",function(e){
      try{var j=JSON.parse(e.data||"{}");
        pollMs=5000; /* có delta = cao điểm, nhịp 5s */
        if(j.signature)window.__vtShipStatusSig=j.signature;
        applyStatusDelta(j.orders||[]);}catch(err){scheduleFresh();}
    });
    eventSource.addEventListener("pool-changed",function(e){
      try{
        var j=JSON.parse(e.data||"{}");
        var ids=(Array.isArray(j.orderIds)?j.orderIds:[j.orderId])
          .map(Number).filter(function(n){return n>0;});
        if(ids.length&&["claim","assign","confirm","outcome"].indexOf(j.action)>=0){
          var before=(state.orders||[]).length;
          state.orders=(state.orders||[]).filter(function(o){
            var id=Number(String(o.code||"").replace(/\D/g,""));
            if(ids.indexOf(id)<0)return true;
            /* Claim/gán: gỡ ngay khỏi hồ chưa ai nhận; lượt tươi
               tiếp theo đưa vào Đơn của tôi đúng người giữ. */
            if(j.action==="claim"||j.action==="assign")
              return !(o.stage==="dong"||o.stage==="cho")||!!o.ship;
            return false;
          });
          if(state.orders.length!==before){
            lastGood=state.orders.slice();savePoolCache();syncShipSnap();
            renderPool();
          }
        }
      }catch(err){}
      scheduleFresh();
    });
    eventSource.onerror=function(){
      window.__vtShipSseOk=false;
      if(eventSource){eventSource.close();eventSource=null;}
      if(!timer)timer=setInterval(function(){if(document.hidden)return;/* v100 tab ẩn dừng, màn mở poll dự phòng cả ngoài 21:00 */if(!shouldLoad())return;load(false);},15000); /* v85 poll chỉ khi SSE đứt, load gate pollMs */
      setTimeout(connectEvents,eventRetry);
      eventRetry=Math.min(30000,eventRetry*2);
    };
  }
  setInterval(function(){
    if(!eventSource&&!document.hidden)connectEvents(); /* v100 tự nối lại cả ngoài 21:00 khi màn mở */
    if(!document.hidden&&shouldLoad()&&Date.now()-lastLoadAt>5*60*1000){
      lastLoadAt=Date.now();load(false);}
  },60000);
  document.addEventListener("visibilitychange",function(){
    if(document.hidden)return;
    if(shouldLoad())connectEvents();
    /* v40: hiện tab nạp đúng 1 lần nếu có delta lúc ẩn hoặc
       hồ đã cũ >60s; hai điều kiện gộp một lượt. */
    if(shouldLoad()&&(freshWhileHidden
        ||Date.now()-lastLoadAt>60000)){
      freshWhileHidden=false;lastLoadAt=Date.now();load(true);}
  });
  /* v76 BOOT MỘT CỔNG: route trực tiếp/tải lại/đăng nhập/data-ready/
     điều hướng đều vào bootShipPool. Cache hồ (nếu có) vào
     state.orders và vẽ ngay; load hồ tươi bổ sung một lượt gộp
     busy/cổng nhịp hiện có, không tăng polling. Không chờ bấm tab. */
  var bootRenderedKey="";
  function bootShipPool(renderNow){
    if(!shipScreen()||document.hidden)return Promise.resolve(false);
    var restored=restorePoolCache();
    syncShipSnap();
    var key=state.dept+":"+state.screen+":"+state.shipTab;
    if(renderNow||restored||bootRenderedKey!==key){
      bootRenderedKey=key;
      if(authed())renderPool();
    }
    if(!shouldLoad())return Promise.resolve(false);
    connectEvents();
    return load(false).then(function(ok){
      if(shipScreen())renderPool();
      return ok;
    });
  }
  window.vitotBootShipPool76=bootShipPool;
  var bootTries=0,bootTimer=setInterval(function(){
    bootTries++;
    if(shouldLoad()&&!document.hidden){
      bootShipPool(false).then(function(ok){
        if(ok)clearInterval(bootTimer);});
    }
    if(bootTries>=12)clearInterval(bootTimer);
  },5000); /* v85 boot 5s, không quét 1s */
  window.addEventListener("vitot:data-ready",function(){
    bootShipPool(true);
  });
  if(typeof window.vitotWhenAuthed==="function")
    window.vitotWhenAuthed(function(){bootShipPool(true);});
  setTimeout(function(){bootShipPool(true);},0);
  document.addEventListener("click",function(e){
    if(!e.target||!e.target.closest)return;
    var tabBtn=e.target.closest("[data-ship-tab]");
    if(tabBtn){
      /* v76 handler tab duy nhất: đổi state, vẽ trực tiếp ngay,
         chặn mọi handler tab trùng phía sau. Nạp nền chỉ bổ sung
         dữ liệu rồi vẽ lại đúng tab nếu người dùng chưa chuyển. */
      var tab=tabBtn.getAttribute("data-ship-tab");
      if(["mine","waiting"].indexOf(tab)<0)return;
      e.preventDefault();e.stopPropagation();
      if(e.stopImmediatePropagation)e.stopImmediatePropagation();
      state.shipTab=tab;
      restorePoolCache();
      renderPool();
      var tabAtClick=state.shipTab,screenAtClick=state.screen;
      load(false).then(function(){
        if(state.screen===screenAtClick&&state.shipTab===tabAtClick)
          renderPool();
      });
      return;
    }
    if(!viewerKind()||!authed())return;
    /* Sidebar/drawer data-go, bottom nav data-screen: vào màn
       Ship/Vận đơn là boot cùng một cổng, số không lệch theo đường vào. */
    if(e.target.closest("[data-screen],[data-go]"))
      setTimeout(function(){bootShipPool(true);},50);
  },true);
})();
