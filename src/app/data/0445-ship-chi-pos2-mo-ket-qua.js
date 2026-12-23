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
    /* v69: stage là nhãn hiển thị/fallback, không phải bằng chứng
       POS 2. Thẻ snapshot status null không được suy ra Đã gửi. */
    return 0;
  }
  function normalize(){
    try{
      (state.orders||[]).forEach(function(o){
        if(!o)return;
        var pos=posOf(o);
        if(pos)o.posStatusCode=pos;
        o.resultReady=pos===2&&o.claimMethod!=="vandon-wait";
        if(o.claimMethod==="vandon-wait"){o.proofRequired=true;o.proofAttachRequired=false;}
        else if(pos===2){o.proofRequired=false;o.proofAttachRequired=false;}
        else if(o.claimMethod==="reserve"&&!o.photo&&!o.proofPhotoId&&!o.proofAt) /* v70 pickedAt không thay ảnh */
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
        if(!o||posOf(o)!==2||o.claimMethod==="vandon-wait"){
          if(typeof toast==="function")
            toast("err",o&&posOf(o)===8?"Chờ đóng hàng xong.":o&&posOf(o)===9?"Chưa chuyển ĐÃ GỬI HÀNG, liên hệ Kho chuyển.":"Trạng thái không đúng, liên hệ Kho.");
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
        if(pos!==2||(o&&o.claimMethod==="vandon-wait")){
          var e=new Error(pos===8?"Chờ đóng hàng xong.":pos===9?"Chưa chuyển ĐÃ GỬI HÀNG, liên hệ Kho chuyển.":"Trạng thái không đúng, liên hệ Kho.");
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
  var loading=false,lastAt=0,emptyUntil=0;
  function esc48(x){return String(x==null?"":x).replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function canSee(){
    var u=window.VITOT_AUTH_USER||{};
    return u.dept==="vandon"||u.admin||u.director||state.dept==="vandon"||state.dept==="admin";
  }
  function mount(){
    /* v40: hàng chờ rỗng đệm 5 phút, không hỏi pos-queue mỗi
       15s ở màn Vận đơn/Giám sát khi không có việc. Có dòng
       chờ thì giữ nhịp 15s để xử lí ngay. */
    if(Date.now()<emptyUntil
        &&!document.getElementById("vtVandonOutcomeQueue48"))return;
    if(!canSee()||loading||Date.now()-lastAt<15000)return;
    if(["giam-sat-ship","dieu-phoi","tong-quan-dvvc","doi-soat-cod"].indexOf(state.screen)<0)return;
    var host=document.getElementById("content")||document.querySelector("main");
    if(!host||document.getElementById("vtVandonOutcomeQueue48"))return;
    loading=true;lastAt=Date.now();
    /* v21: máy chủ chỉ nhận GET; trước đây gửi POST {} nên 15
       giây/lượt rơi 404 và hộp hàng chờ không bao giờ hiện. */
    window.vitotApiFetch("/api/legacy/vandon/pos-queue").then(function(j){
      loading=false;
      /* v23: hiện cả pending cũ trước v18 để Vận đơn xử lí tay
         từng dòng, kèm tuổi chờ; không tự ghi bù nền. */
      var rows=((j&&j.pending)||[]).slice();
      if(!rows.length){emptyUntil=Date.now()+5*60*1000;return;}
      emptyUntil=0;
      if(document.getElementById("vtVandonOutcomeQueue48"))return;
      var box=document.createElement("section");
      box.id="vtVandonOutcomeQueue48";
      box.className="card";
      box.setAttribute("data-vt-preserve","1");
      box.style.cssText="margin:12px 0;padding:12px";
      var oldRows=rows.filter(function(r){return r.queueStatus==="pending";});
      box.innerHTML='<h3 style="margin:0 0 8px">Chờ Vận đơn xử lí trên POS ('+rows.length
        +(oldRows.length?' · pending cũ '+oldRows.length:"")+')</h3>'
        +rows.map(function(r){
          var isOld=r.queueStatus==="pending";
          var age=Number(r.ageMin)||0;
          var ageTxt=age>=1440?Math.round(age/1440)+" ngày":age>=60?Math.round(age/60)+" giờ":age+" phút";
          return '<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid var(--border,#dfe8df)">'
            +'<div><b>Đơn '+esc48(r.orderId)+'</b> · '+esc48(r.outcomeLabel||"")+' · Ship '+esc48(r.shipName||"")
            +' · chờ '+esc48(ageTxt)+(isOld?' · pending cũ':"")
            +(r.outcomeReason?'<div>'+esc48(r.outcomeReason)+'</div>':"")
            +(r.lastError?'<div>'+esc48(r.lastError)+'</div>':"")
            +(isOld?'<input type="text" placeholder="Lý do đã xử lí" data-vandon-note48="'+esc48(r.id)+'" style="margin-top:6px;max-width:260px">':"")
            +'</div><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">'
            +(isOld
              ?'<button type="button" class="btn primary sm" data-vandon-retry48="'+esc48(r.id)+'">Ghi lại POS</button>'
               +'<button type="button" class="btn gray sm" data-vandon-close48="'+esc48(r.id)+'">Đã xử lí</button>'
              :'<button type="button" class="btn primary sm" data-vandon-write48="'+esc48(r.id)+'">Xử lí POS</button>')
            +'</div></div>';
        }).join("");
      host.insertBefore(box,host.firstChild);
      box.querySelectorAll("[data-vandon-write48]").forEach(function(btn){
        btn.addEventListener("click",function(){
          btn.disabled=true;btn.textContent="Đang ghi POS…";
          window.vitotApiFetch("/api/legacy/vandon/pos-queue/resolve",
            {id:Number(btn.getAttribute("data-vandon-write48")),action:"vandon-write"})
          .then(function(){
            if(typeof toast==="function")toast("ok","Đã xử lí trạng thái trên POS");
            box.remove();lastAt=0;emptyUntil=0;mount();
          }).catch(function(e){
            btn.disabled=false;btn.textContent="Xử lí POS";
            if(typeof toast==="function")toast("err",(e&&e.message)||"Chưa xử lí được POS");
          });
        });
      });
      function resolveOld(btn,action){
        var id=btn.getAttribute(action==="retry-write"
          ?"data-vandon-retry48":"data-vandon-close48");
        var noteEl=box.querySelector('[data-vandon-note48="'+id+'"]');
        var note=noteEl?String(noteEl.value||"").trim():"";
        if(action==="close"&&!note){
          if(typeof toast==="function")toast("err","Ghi lý do đã xử lí trước");
          if(noteEl)noteEl.focus();
          return;
        }
        var row=btn.closest("div");
        box.querySelectorAll("button").forEach(function(b){
          if(b.closest("div")===row)b.disabled=true;});
        btn.textContent="Đang xử lí…";
        window.vitotApiFetch("/api/legacy/vandon/pos-queue/resolve",
          {id:Number(id),action:action,note:note})
        .then(function(){
          if(typeof toast==="function")toast("ok","Đã xử lí dòng hàng chờ");
          box.remove();lastAt=0;emptyUntil=0;mount();
        }).catch(function(e){
          box.querySelectorAll("button").forEach(function(b){b.disabled=false;});
          btn.textContent=action==="retry-write"?"Ghi lại POS":"Đã xử lí";
          if(typeof toast==="function")toast("err",(e&&e.message)||"Chưa xử lí được");
        });
      }
      box.querySelectorAll("[data-vandon-retry48]").forEach(function(btn){
        btn.addEventListener("click",function(){resolveOld(btn,"retry-write");});
      });
      box.querySelectorAll("[data-vandon-close48]").forEach(function(btn){
        btn.addEventListener("click",function(){resolveOld(btn,"close");});
      });
    }).catch(function(){loading=false;});
  }
  setInterval(function(){if(!document.hidden&&(!window.vitotInOperatingWindow||window.vitotInOperatingWindow()))mount();},15000);
  setTimeout(mount,800);
})();
