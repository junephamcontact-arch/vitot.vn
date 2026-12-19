/* v74/v75/v76/v81: hồ Ship chỉ kéo POS Đang đóng hàng (8) + Chờ chuyển
   hàng (9). Kéo làm mới giữ nguyên đơn đang hiện tới khi lượt mới
   đủ cả mine/packing/waiting/exceptions; payload lỗi, stale hoặc
   thiếu trường không được làm mất thông tin đơn. */
(function(){
  "use strict";
  var busy=false,pendingFresh=false,sig="",timer=null,lastGood=null,inFlight=null,autoReleaseSeen={};
  function authed(){return document.body.classList.contains("authed")&&window.vitotApiFetch;}
  function sixDigit(code){return /^\d{6}$/.test(String(code||"").replace(/^#/,"").trim());}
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
      /* v81: stage theo trạng thái POS thật. Đã quét/chụp ảnh ở
         8/9 vẫn là Đang đóng/Chờ chuyển; chỉ POS 2 mới là sent và
         mới hiện nút Đã nhận/kết quả. */
      stage:stageOf(o,ship?"sent":stage),posStatusCode:Number(o.status)||0,
      picked:!!(o.holdStage==="picked"||o.pickedAt||o.proofPhotoId),
      state:o.statusName||o.state||(stage==="dong"?"Đang đóng hàng":"Chờ chuyển hàng"),
      posStatus:([8,9,2].indexOf(Number(o.status))<0?(o.statusName||o.state||""):""),
      ship:ship||o.ship||"",sale:o.saleCreatorName||o.saleName||o.sale||"",
      createdAt:o.createdAt||"",day:"today",history:o.history||[],
      receive:ship?"hold":"",photo:!!o.proofPhotoId,
      proofPhotoId:o.proofPhotoId||"",holdStage:o.holdStage||"",
      holder:o.holder||null,infoMissing:!!o.infoMissing};
  }
  function mergeOld(card,old){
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
    return card;
  }
  function completePayload(j){
    return !!j&&j.connected!==false&&j.complete!==false&&!j.stale
      &&Array.isArray(j.mine)&&Array.isArray(j.packing)
      &&Array.isArray(j.waiting)&&Array.isArray(j.exceptions);
  }
  function apply(j){
    if(!completePayload(j)){
      /* Lượt mới chưa đủ: giữ nguyên state.orders đang hiện. */
      return false;
    }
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
        if(typeof toast==="function")toast("info","Đơn "+code+" đã tự nhả giữ — POS đang "
          +(r.statusName||"ở trạng thái khác")+".");
      }
    });
    var mine=(j.mine||[]).concat(j.exceptions||[])
      .filter(function(o){
        var code=String(o.code||o.id||"").replace(/\D/g,"");
        var st=Number(o.status);
        /* v81 June đính chính: chỉ ĐÃ THU TIỀN (16) tự biến mất.
           Mọi trạng thái khác vẫn ở Đơn của tôi, không tự nhả. */
        return !releasedIds[code]&&st!==16;
      })
      .map(function(o){
        return mergeOld(mapCard(o,"cho",typeof MY_SHIP!=="undefined"?MY_SHIP:""),
          oldBy[String(o.code||o.id)]);
      });
    var pool=(j.packing||[]).filter(function(o){return sixDigit(o.code||o.id);}).map(function(o){
        return mergeOld(mapCard(o,"dong",""),oldBy[String(o.code||o.id)]);})
      .concat((j.waiting||[]).filter(function(o){return sixDigit(o.code||o.id);}).map(function(o){
        return mergeOld(mapCard(o,"cho",""),oldBy[String(o.code||o.id)]);}));
    var seen={},fresh=[];
    mine.concat(pool).forEach(function(o){
      if(!o.code||seen[o.code])return;seen[o.code]=1;fresh.push(o);
    });
    var nextSig=JSON.stringify(fresh.map(function(o){
      return [o.code,o.stage,o.posStatusCode,o.picked,o.photo,o.ship,o.cod,o.phone,o.cust,o.addr,
        JSON.stringify(o.items||[])];}));
    var keep=(state.orders||[]).filter(function(o){
      return o.stage==="done"&&!seen[o.code];});
    /* Chỉ thay một lần sau khi đã dựng đủ danh sách mới. */
    state.orders=fresh.concat(keep);
    lastGood=state.orders.slice();
    window.__vtShipPoolLoaded=true;
    try{
      SNAP.dangDong=fresh.filter(function(o){return o.stage==="dong"&&!o.ship;}).length;
      SNAP.choChuyen=fresh.filter(function(o){return o.stage==="cho"&&!o.ship;}).length;
    }catch(e){}
    if(nextSig!==sig){
      sig=nextSig;
      if(typeof renderPreservingScroll==="function")renderPreservingScroll();
      else if(typeof render==="function")render();
    }
    return true;
  }
  function load(fresh){
    if(!authed()||state.dept!=="ship")return Promise.resolve(false);
    if(busy){
      if(fresh)pendingFresh=true;
      return inFlight||Promise.resolve(false);
    }
    busy=true;
    inFlight=window.vitotApiFetch("/api/legacy/ship-pos/orders"+(fresh?"?fresh=1":""))
      .then(apply).catch(function(){
        if(lastGood&&lastGood.length)state.orders=lastGood.slice();
        return false;
      }).then(function(ok){
        busy=false;inFlight=null;
        if(pendingFresh){pendingFresh=false;return load(true);}
        return ok;
      });
    return inFlight;
  }
  window.vitotLoadShipPool89=load;
  window.vitotApplyShipPool89=apply;

  function notifyClaimError(code,e){
    var msg=(e&&e.message)||"Chưa thực hiện được, đã báo Admin";
    if(!/đơn/i.test(msg))msg="Đơn "+code+": "+msg;
    if(typeof toast==="function")toast("err",msg);
    return msg;
  }
  function claim(code,reserve){
    var raw=String(code||"").replace(/^#/,"").trim();
    if(!sixDigit(raw)){notifyClaimError(code,new Error("Ship chỉ nhận đơn POS có mã 6 số."));return Promise.resolve(false);}
    var id=Number(raw);
    var old=(state.orders||[]).filter(function(o){
      return Number(String(o.code).replace(/\D/g,""))===id;})[0];
    if(old&&old.ship&&typeof MY_SHIP!=="undefined"&&old.ship!==MY_SHIP){
      notifyClaimError(id,new Error("Đơn đang được Ship "+old.ship+" giữ."));
      return Promise.resolve(false);
    }
    if(old&&!old.ship&&old.stage!=="dong"&&old.stage!=="cho"){
      notifyClaimError(id,new Error("Đơn đang ở trạng thái "+(old.state||old.stage)
        +" — Ship chỉ nhận đơn Đang đóng hàng hoặc Chờ chuyển hàng."));
      return Promise.resolve(false);
    }
    return window.vitotApiFetch("/api/legacy/ship-pos/claim",
      {orderId:id,reserve:!!reserve,fromPacking:!!reserve})
      .then(function(j){
        if(j&&j.order){
          var card=mergeOld(mapCard(j.order,"cho",
            typeof MY_SHIP!=="undefined"?MY_SHIP:""),old);
          card.receive=reserve?"hold":"qr";
          if(!reserve)card.picked=true; /* POS còn 8/9 thì chưa hiện Đã nhận */
          var found=false;
          state.orders=(state.orders||[]).map(function(o){
            if(Number(String(o.code).replace(/\D/g,""))===id){found=true;return card;}
            return o;
          });
          if(!found)state.orders.unshift(card);
          lastGood=state.orders.slice();
          window.__vtShipPoolLoaded=true;
        }
        state.shipTab="mine";state.dept="ship";state.screen="don-cua-toi";
        if(typeof syncDeptSeg==="function")syncDeptSeg();
        if(typeof renderScreen==="function")renderScreen();
        if(typeof toast==="function")toast("ok",reserve
          ?"Đã giữ đơn "+id+" — chụp ảnh đơn hàng, POS sang Đã gửi hàng mới hiện nút Đã nhận"
          :(j&&j.order&&Number(j.order.status)===2
            ?"Đã nhận đơn "+id+" — chọn kết quả giao hàng"
            :"Đã nhận đơn "+id+" — POS sang Đã gửi hàng mới hiện nút Đã nhận"));
        return load(true).then(function(){return true;});
      }).catch(function(e){
        notifyClaimError(id,e);
        return load(true).then(function(){return false;});
      });
  }
  window.vitotShipClaim89=claim;

  function unclaim(code){
    var raw=String(code||"").replace(/\D/g,""),id=Number(raw);
    if(!id){toast("err","Chưa hủy giữ được: mã đơn không hợp lệ.");return;}
    var old=(state.orders||[]).filter(function(o){
      return Number(String(o.code||"").replace(/\D/g,""))===id;})[0]||{};
    var me=window.VITOT_AUTH_USER||{};
    var myName=me.name||(typeof MY_SHIP!=="undefined"?MY_SHIP:"");
    var isShip=me.dept==="ship"||state.dept==="ship";
    if(isShip&&old.ship&&myName&&old.ship!==myName){
      toast("err","Đơn "+raw+" đang được Ship "+old.ship+" giữ — bạn chỉ hủy giữ đơn của mình.");
      return;
    }
    openModal("Hủy giữ đơn "+raw+"?",
      "Đơn rời Đơn của tôi và quay về hồ Đang đóng hàng/Chờ chuyển hàng. Thao tác này không hủy đơn trên POS.",
      '<div class="d-row"><span>Khách</span><b>'+esc(old.cust||"")+(old.phone?" · "+esc(old.phone):"")+'</b></div>'
      +(old.state?'<div class="d-row"><span>Trạng thái</span><b>'+esc(old.state)+'</b></div>':""),
      "Hủy giữ",function(){
        var ok=document.getElementById("modalOk");
        if(ok){ok.disabled=true;ok.textContent="Đang hủy giữ…";}
        window.vitotApiFetch("/api/legacy/ship-pos/unclaim",{orderId:id})
        .then(function(){
          closeModal();
          state.orders=(state.orders||[]).filter(function(o){
            return Number(String(o.code||"").replace(/\D/g,""))!==id;});
          lastGood=state.orders.slice();
          if(typeof renderScreen==="function")renderScreen({preserve:true});
          toast("ok","Đã hủy giữ đơn "+raw+" — đơn đã quay về hồ Ship");
          return load(true);
        }).catch(function(e){
          closeModal();
          var msg=(e&&e.message)||"máy chủ chưa trả lý do";
          toast("err","Chưa hủy giữ được đơn "+raw+": "+msg);
          return load(true);
        });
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
      if(kind==="ship-hold"&&state.dept==="ship"){
        claim(arg,true);return;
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
        "Ship chỉ nhận đơn Đang đóng hàng hoặc Chờ chuyển hàng",
        '<div class="photo-box" style="margin-bottom:10px"><div>'+ic("scan")
        +'<div>Đưa mã đơn vào khung quét</div></div></div>'
        +fieldHTML(["code","Hoặc nhập mã đơn","text","","Ví dụ: 252068",1]),
        "Quét / Nhận đơn",function(){
          var v=readForm([["code","Mã","text","","",1]]);
          if(!v){toast("err","Chưa nhập mã");return;}
          closeModal();claim(v.code,false);
        });
    };
    try{openScan=window.openScan;}catch(e){}
  }

  /* Poll nhẹ 15 giây: backend dùng đệm hồ 20 giây, chỉ claim sang
     Đã thu tiền (16) mới tự nhả và trả autoReleased để báo một lần. */
  function tick(){load(false);}
  timer=setInterval(tick,15000);
  document.addEventListener("visibilitychange",function(){
    if(!document.hidden)load(false);});
  setTimeout(function(){load(true);},800);
})();
