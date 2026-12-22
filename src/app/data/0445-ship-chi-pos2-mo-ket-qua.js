"use strict";
/* v2.201226.48 (June 21/12/2026): đảo luật v47.
   POS 8 Đang đóng hàng / 9 Chờ chuyển hàng: Ship chỉ giữ, quét,
   chụp ảnh; app báo Kho chuyển Đã gửi hàng. Không hiện 4 nút,
   không ghi kết quả/ví/đối soát. Chỉ POS 2 Đã gửi hàng mới hiện
   Đã nhận/Hủy/Hoàn/Hoàn 1 phần. Máy chủ cũng chặn cứng. */
(function(){
  if(window.__vtShipPos2Only48)return;
  window.__vtShipPos2Only48=true;

  function posOf(o){
    if(!o)return 0;
    var n=Number(o.posStatusCode||o.status||0);
    if(n)return n;
    if(o.stage==="dong")return 8;
    if(o.stage==="cho")return 9;
    if(o.stage==="sent")return 2;
    return 0;
  }
  function normalize(){
    try{
      (state.orders||[]).forEach(function(o){
        if(!o)return;
        var pos=posOf(o);
        if(pos)o.posStatusCode=pos;
        o.resultReady=pos===2;
        if(pos===2){o.proofRequired=false;o.proofAttachRequired=false;}
        else if(o.claimMethod==="reserve"&&!o.photo&&!o.proofPhotoId&&!o.proofAt&&!o.picked)
          o.proofRequired=true;
        else o.proofRequired=false;
      });
    }catch(e){}
  }
  window.vitotNormalizeShipPos2Only=normalize;

  if(typeof renderScreen==="function"&&!window.__vtShipPos2Render48){
    window.__vtShipPos2Render48=true;
    var origRender=renderScreen;
    renderScreen=function(opts){
      normalize();
      var out=origRender.apply(this,arguments);
      normalize();
      return out;
    };
    try{window.renderScreen=renderScreen;}catch(e){}
  }

  if(typeof window.handleAct==="function"&&!window.__vtShipPos2Act48){
    window.__vtShipPos2Act48=true;
    var origAct=window.handleAct;
    window.handleAct=function(kind,arg,label,el){
      if(kind==="ship-result"||kind==="ship-result-reason"){
        normalize();
        var code=String(arg||"").split("|")[0];
        var o=(typeof findOrder==="function")?findOrder(code):null;
        if(!o||posOf(o)!==2){
          if(typeof toast==="function")
            toast("err",o&&posOf(o)===8?"Chờ đóng hàng xong.":o&&posOf(o)===9?"Chưa chuyển ĐÃ GỬI HÀNG, liên hệ Kho chuyển.":"Sai trạng thái, liên hệ Kho.");
          return;
        }
      }
      return origAct.apply(this,arguments);
    };
  }

  /* Hàng chờ kết quả cũ trên máy: nếu lúc bấm chưa POS 2 thì
     không tự gửi khi đơn đổi trạng thái sau này. Trả 409 để lớp
     hàng chờ cũ dừng lượt sai và báo Ship; ví máy chủ không đổi. */
  if(typeof window.vitotApiFetch==="function"&&!window.__vtShipPos2Fetch48){
    window.__vtShipPos2Fetch48=true;
    var origFetch=window.vitotApiFetch;
    window.vitotApiFetch=function(path,body){
      if(/\/ship-pos\/(confirm|outcome)$/.test(String(path||""))){
        normalize();
        var code=body&&body.orderId;
        var o=(typeof findOrder==="function")?findOrder(code):null;
        var pos=o?posOf(o):Number(body&&body.posStatusCode)||0;
        if(pos!==2){
          var e=new Error(pos===8?"Chờ đóng hàng xong.":pos===9?"Chưa chuyển ĐÃ GỬI HÀNG, liên hệ Kho chuyển.":"Sai trạng thái, liên hệ Kho.");
          e.status=409;e.code=pos===8||pos===9?"POS_NOT_SHIPPED":"POS_WRONG_STATUS";e.posStatus=pos;
          return Promise.reject(e);
        }
        body=Object.assign({},body,{posStatusCode:2});
      }
      return origFetch.call(this,path,body);
    };
  }

  normalize();
  setInterval(function(){if(!document.hidden&&(!window.vitotInOperatingWindow||window.vitotInOperatingWindow()))normalize();},15000);
})();

/* v48 C: Vận đơn xử lí Hủy/Hoàn/Hoàn 1 phần trên POS. */
(function(){
  var loading=false,lastAt=0;
  function esc48(x){return String(x==null?"":x).replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function canSee(){
    var u=window.VITOT_AUTH_USER||{};
    return u.dept==="vandon"||u.admin||u.director||state.dept==="vandon"||state.dept==="admin";
  }
  function mount(){
    if(!canSee()||loading||Date.now()-lastAt<15000)return;
    if(["giam-sat-ship","dieu-phoi","tong-quan-dvvc","doi-soat-cod"].indexOf(state.screen)<0)return;
    var host=document.getElementById("content")||document.querySelector("main");
    if(!host||document.getElementById("vtVandonOutcomeQueue48"))return;
    loading=true;lastAt=Date.now();
    /* v21: máy chủ chỉ nhận GET; trước đây gửi POST {} nên 15
       giây/lượt rơi 404 và hộp hàng chờ không bao giờ hiện. */
    window.vitotApiFetch("/api/legacy/vandon/pos-queue").then(function(j){
      loading=false;
      var rows=((j&&j.pending)||[]).filter(function(r){
        return r.queueStatus==="pending-vandon"||[6,5,15].indexOf(Number(r.outcomeStatus))>=0;
      });
      if(!rows.length||document.getElementById("vtVandonOutcomeQueue48"))return;
      var box=document.createElement("section");
      box.id="vtVandonOutcomeQueue48";
      box.className="card";
      box.style.cssText="margin:12px 0;padding:12px";
      box.innerHTML='<h3 style="margin:0 0 8px">Chờ Vận đơn xử lí Hủy/Hoàn trên POS ('+rows.length+')</h3>'
        +rows.map(function(r){
          return '<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid var(--border,#dfe8df)">'
            +'<div><b>Đơn '+esc48(r.orderId)+'</b> · '+esc48(r.outcomeLabel||"")+' · Ship '+esc48(r.shipName||"")
            +(r.outcomeReason?'<div>'+esc48(r.outcomeReason)+'</div>':"")+'</div>'
            +'<button type="button" class="btn primary sm" data-vandon-write48="'+esc48(r.id)+'">Xử lí POS</button></div>';
        }).join("");
      host.insertBefore(box,host.firstChild);
      box.querySelectorAll("[data-vandon-write48]").forEach(function(btn){
        btn.addEventListener("click",function(){
          btn.disabled=true;btn.textContent="Đang ghi POS…";
          window.vitotApiFetch("/api/legacy/vandon/pos-queue/resolve",
            {id:Number(btn.getAttribute("data-vandon-write48")),action:"vandon-write"})
          .then(function(){
            if(typeof toast==="function")toast("ok","Đã xử lí trạng thái trên POS");
            box.remove();lastAt=0;mount();
          }).catch(function(e){
            btn.disabled=false;btn.textContent="Xử lí POS";
            if(typeof toast==="function")toast("err",(e&&e.message)||"Chưa xử lí được POS");
          });
        });
      });
    }).catch(function(){loading=false;});
  }
  setInterval(function(){if(!document.hidden&&(!window.vitotInOperatingWindow||window.vitotInOperatingWindow()))mount();},15000);
  setTimeout(mount,800);
})();
