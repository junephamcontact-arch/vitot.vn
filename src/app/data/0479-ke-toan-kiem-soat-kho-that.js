"use strict";
/* 0479 — KẾ TOÁN/KẾ TOÁN NỘI BỘ KIỂM SOÁT KHO THẬT (29/12/2026).
   Thay màn demo 15/12 bằng một nguồn Neon Kho: phiếu nhập/xuất/
   chế biến/kiểm + tồn. Hàng đợi nhập chờ ID POS và phiếu kiểm
   chờ duyệt hiện ngay khi mở màn; cache 20 giây, delta Kho làm
   bẩn cache qua vitotReloadKhoStandard. Không động Ship/Vận đơn/
   Thu ngân/phiếu cân. */
(function(){
  if(window.__vt479KtKho) return;
  window.__vt479KtKho=true;
  var cache={at:0,loading:null,slips:null,pending:null,checks:null,inv:null,error:""};
  var ui={tab:"all",q:""};
  function me(){return window.VITOT_AUTH_USER||{};}
  function authed(){return document.body.classList.contains("authed")&&typeof window.vitotApiFetch==="function";}
  function api(p,b){return window.vitotApiFetch(p,b);}
  function escHtml(s){return typeof esc==="function"?esc(s==null?"":s):String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function num(v){var n=Number(String(v==null?"":v).replace(",","."));return isFinite(n)?n:0;}
  function fmt(v){return typeof fmtQty==="function"?fmtQty(v):String(Math.round(num(v)*1000)/1000).replace(".",",");}
  function rerender(){if(typeof renderPreservingScroll==="function")renderPreservingScroll();else if(typeof renderScreen==="function")renderScreen({preserve:true});}
  function onScreen(){return state.screen==="kiem-soat-nhap-xuat-kho";}
  function todayKey(){try{return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Bangkok",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}catch(e){return new Date().toISOString().slice(0,10);}}
  function todayLabel(){var p=todayKey().split("-");return p[2]+"/"+p[1]+"/"+p[0];}
  function canConfirm(){var u=me();return u.admin===true||["ketoan","ketoanth","ketoannb","ketoan-th","ketoan-nb"].indexOf(u.dept)>=0||["admin","ketoan","ketoanth","ketoannb"].indexOf(state.dept)>=0;}
  function canApproveCheck(){var u=me();return canConfirm()||u.director===true||state.dept==="giamdoc";}
  function slipsOf(j){return (j&&(j.slips||j.rows||j.items))||[];}
  function loadInv(){
    var rows=[],page=1;
    function next(){return api("/api/legacy/kho/inventory?compact=1&size=100&page="+page).then(function(j){
      var list=(j&&j.rows)||[];rows=rows.concat(list);
      if(list.length===100&&page<20&&(!j.total||rows.length<j.total)){page++;return next();}
      return rows;});}
    return next();
  }
  function load(force){
    if(!authed())return Promise.resolve();
    if(cache.loading)return cache.loading;
    if(cache.slips&&!force&&Date.now()-cache.at<20000)return Promise.resolve();
    cache.loading=Promise.all([
      api("/api/legacy/kho/slips?page=1&size=100"),
      api("/api/legacy/kho/slips?type=in&posUnconfirmed=1&page=1&size=100"),
      api("/api/legacy/kho/slips?type=check&page=1&size=100"),
      loadInv()
    ]).then(function(r){
      cache.slips=slipsOf(r[0]);cache.pending=slipsOf(r[1]);cache.checks=slipsOf(r[2]);cache.inv=r[3]||[];
      cache.at=Date.now();cache.error="";
    }).catch(function(e){cache.error=(e&&e.message)||"Chưa tải được dữ liệu Kho";})
    .then(function(){cache.loading=null;if(onScreen()&&!document.querySelector(".modal.open,#modal.open,.scrim.on"))rerender();});
    return cache.loading;
  }
  var origReload=window.vitotReloadKhoStandard;
  window.vitotReloadKhoStandard=function(){
    var jobs=[];
    if(typeof origReload==="function")jobs.push(Promise.resolve(origReload()));
    if(onScreen()){cache.at=0;jobs.push(load(true));}
    else cache.at=0;
    return Promise.all(jobs);
  };
  function typeLabel(t){return {in:"Phiếu nhập",out:"Phiếu xuất",process:"Phiếu chế biến",check:"Phiếu kiểm",recon:"Phiếu đối soát"}[t]||"Phiếu kho";}
  function statusOf(s){
    if(s.voidAll||s.cancelled)return ["Đã hủy","red"];
    if(s.type==="in"){var pc=s.posConfirm||{};
      if(pc.confirmed&&pc.posSlipId)return ["Đã đẩy POS","green"];
      if(pc.returned||pc.status==="returned_to_warehouse")return ["Kho cần sửa","red"];
      return ["Chờ Kế toán xác nhận","amber"];}
    if(s.type==="check"){var v=String(s.checkStatus||s.approvalStatus||"").toLowerCase();
      if(v==="approved")return ["Đã duyệt kiểm","green"];
      if(v==="rejected")return ["Đã từ chối kiểm","red"];
      return ["Chờ duyệt kiểm","amber"];}
    return [s.stage||s.status||"Đã ghi","green"];
  }
  function lineName(l){return l.name||l.prod||l.finishedName||l.productName||"Sản phẩm";}
  function summary(s){var by={},order=[];(s.lines||[]).forEach(function(l){
    var q=num(l.qty!=null?l.qty:(l.counted!=null?l.counted:(l.finishedQty!=null?l.finishedQty:l.inputQty)));
    var u=String(l.unit||l.finishedUnit||"ĐVT");if(q){if(by[u]==null){by[u]=0;order.push(u);}by[u]+=q;}});
    return order.slice(0,3).map(function(u){return fmt(by[u])+" "+u;}).join(" · ");}
  function card(s,actions){
    var lines=s.lines||[],first=lines[0]||{},st=statusOf(s),pc=s.posConfirm||{};
    var meta=[["Kho",s.warehouse],["Người tạo",s.creatorName||s.by],["Thời gian",s.createdAt||s.time],["Nguồn",s.supplier||s.exportType||s.recipient]];
    if(s.type==="in"){
      if(pc.confirmed&&pc.posSlipId){meta.push(["ID phiếu POS",pc.posSlipId]);meta.push(["Kế toán xác nhận",[pc.by,pc.at].filter(Boolean).join(" · ")]);}
      else if(pc.returned||pc.status==="returned_to_warehouse"){meta.push(["Lý do trả sửa",pc.reason||"—"]);meta.push(["Kế toán trả",[pc.by,pc.at].filter(Boolean).join(" · ")]);}
      else meta.push(["POS","Chưa đẩy POS"]);
    }
    return '<article class="vt452-slip-card vt-slip-list-card"><div class="vt-slip-card-head"><div class="vt-slip-card-id"><span>'
      +escHtml(typeLabel(s.type))+'</span><b>'+escHtml(s.code)+'</b></div>'+pill(st[0],st[1])+'</div>'
      +'<div class="vt-slip-card-main"><div class="vt-slip-card-product"><h4>'+escHtml(lineName(first))
      +(lines.length>1?' <span>+'+(lines.length-1)+' sản phẩm</span>':"")+'</h4><div class="vt-slip-card-summary"><span>'
      +lines.length+' dòng</span>'+(summary(s)?'<b>'+escHtml(summary(s))+'</b>':"")+'</div></div></div>'
      +'<dl class="vt-slip-card-meta">'+meta.filter(function(r){return r[1];}).map(function(r){
        return '<div><dt>'+escHtml(r[0])+'</dt><dd>'+escHtml(r[1])+'</dd></div>';}).join("")+'</dl>'
      +'<div class="row-actions vt-slip-card-actions"><button type="button" class="btn gray sm" data-vt479-detail="'
      +escHtml(s.code)+'">Chi tiết</button>'+(actions||"")+'</div></article>';
  }
  function findSlip(code){
    return (cache.pending||[]).concat(cache.checks||[],cache.slips||[]).filter(function(s){return s.code===code;})[0];
  }
  function detail(code){
    var s=findSlip(code);if(!s){toast("err","Chưa tải được phiếu "+code);return;}
    var pc=s.posConfirm||{},st=statusOf(s);
    var rows=(s.lines||[]).map(function(l){
      var q=l.qty!=null?l.qty:(l.counted!=null?l.counted:(l.inputQty!=null?l.inputQty:""));
      var extra=[];
      if(l.finishedQty!=null)extra.push("Thành phẩm "+fmt(l.finishedQty)+" "+(l.finishedUnit||""));
      if(l.discard!=null&&num(l.discard)>0)extra.push("Hủy "+fmt(l.discard));
      if(l.leftover!=null&&num(l.leftover)>0)extra.push("Dư "+fmt(l.leftover));
      if(l.systemStock!=null)extra.push("Tồn phần mềm "+fmt(l.systemStock));
      if(l.variance!=null)extra.push("Chênh lệch "+fmt(l.variance));
      return '<div class="vt466-full-line"><b>'+escHtml(lineName(l))+'</b>'
        +((l.sampleCode||l.code)?' <span class="vt450-code">Mã mẫu: '+escHtml(l.sampleCode||l.code)+'</span>':"")
        +'<div class="vt450-sub">'+escHtml(q===""?"—":fmt(q)+" "+(l.unit||""))
        +(extra.length?" · "+escHtml(extra.join(" · ")):"")+'</div></div>';
    }).join("");
    var meta=[["Loại phiếu",typeLabel(s.type)],["Trạng thái",st[0]],["Kho",s.warehouse],
      ["Người tạo",s.creatorName||s.by],["Thời gian",s.createdAt||s.time],
      ["Nguồn",s.supplier||s.exportType||s.recipient]];
    if(s.type==="in"){
      if(pc.confirmed&&pc.posSlipId){meta.push(["ID phiếu POS",pc.posSlipId]);meta.push(["Kế toán xác nhận",[pc.by,pc.at].filter(Boolean).join(" · ")]);}
      else if(pc.returned||pc.status==="returned_to_warehouse"){meta.push(["Lý do trả sửa",pc.reason||"—"]);meta.push(["Kế toán trả",[pc.by,pc.at].filter(Boolean).join(" · ")]);}
      else meta.push(["POS","Chưa đẩy POS"]);
    }
    if(s.note)meta.push(["Ghi chú",s.note]);
    openModal(s.code,typeLabel(s.type)+" · "+st[0],
      '<div class="vt466-full-lines">'+rows+'</div><dl class="vt466-full-meta">'
      +meta.filter(function(r){return r[1];}).map(function(r){
        return '<div><dt>'+escHtml(r[0])+'</dt><dd>'+escHtml(r[1])+'</dd></div>';}).join("")+'</dl>',"",null);
  }
  function posAction(code,action){
    var s=findSlip(code);if(!s)return;
    var confirm=action==="confirm";
    var field=confirm?["posSlipId","ID phiếu POS","text","","",1]:["reason","Lý do trả Kho sửa","textarea","","",1];
    openModal(confirm?"Kế toán xác nhận đẩy POS":"Trả Kho sửa","Phiếu nhập "+code,
      fieldHTML([field]),confirm?"Xác nhận hoàn thành":"Trả Kho sửa",function(){
        var v=readForm([field]);if(!v){toast("err",confirm?"Kế toán phải điền ID phiếu POS":"Chưa nhập lý do trả Kho sửa");return;}
        var payload={code:code,action:action};
        if(confirm)payload.posSlipId=String(v.posSlipId||"").trim();else payload.reason=String(v.reason||"").trim();
        api("/api/legacy/kho/slips/pos-confirm",payload).then(function(j){
          closeModal();toast("ok",confirm?"Đã đẩy POS · ID phiếu "+(j.posSlipId||payload.posSlipId):"Đã trả Kho sửa phiếu "+code);
          cache.at=0;return load(true);
        }).catch(function(e){toast("err",(e&&e.message)||"Chưa xác nhận được, đã báo Admin");});
      });
  }
  function checkAction(code,approve){
    function send(reason){
      api("/api/legacy/kho/slips/kiem-approve",{code:code,id:code,approve:approve,
        action:approve?"approve":"reject",decision:approve?"approved":"rejected",reason:reason||""})
      .then(function(){toast("ok",approve?"Đã duyệt phiếu kiểm "+code:"Đã từ chối phiếu kiểm "+code);cache.at=0;return load(true);})
      .catch(function(e){toast("err",(e&&e.message)||"Chưa duyệt được phiếu kiểm");});
    }
    if(approve){openConfirm("Duyệt phiếu kiểm","Duyệt phiếu kiểm "+code+"? Tồn sẽ điều chỉnh theo số đếm thực tế.",function(){send("");});return;}
    openModal("Từ chối phiếu kiểm "+code,"",fieldHTML([["reason","Lý do từ chối","textarea","","",1]]),"Từ chối",function(){
      var v=readForm([["reason","Lý do từ chối","textarea","","",1]]);
      if(!v){toast("err","Từ chối phiếu kiểm bắt buộc ghi lý do");return;}
      closeModal();send(String(v.reason||"").trim());
    });
  }
  document.addEventListener("click",function(e){
    var el=e.target.closest?e.target.closest("[data-vt479-detail],[data-vt479-confirm],[data-vt479-return],[data-vt479-check-ok],[data-vt479-check-no],[data-vt479-tab],[data-vt479-reload]"):null;
    if(!el)return;
    if(el.hasAttribute("data-vt479-detail"))detail(el.getAttribute("data-vt479-detail"));
    else if(el.hasAttribute("data-vt479-confirm"))posAction(el.getAttribute("data-vt479-confirm"),"confirm");
    else if(el.hasAttribute("data-vt479-return"))posAction(el.getAttribute("data-vt479-return"),"return");
    else if(el.hasAttribute("data-vt479-check-ok"))checkAction(el.getAttribute("data-vt479-check-ok"),true);
    else if(el.hasAttribute("data-vt479-check-no"))checkAction(el.getAttribute("data-vt479-check-no"),false);
    else if(el.hasAttribute("data-vt479-tab")){ui.tab=el.getAttribute("data-vt479-tab");rerender();}
    else if(el.hasAttribute("data-vt479-reload")){cache.at=0;load(true);}
  });
  document.addEventListener("change",function(e){
    if(e.target&&e.target.hasAttribute&&e.target.hasAttribute("data-vt479-q")){ui.q=e.target.value||"";rerender();}
  });
  CUSTOM.ktKhoControl=function(){
    if(authed()&&(!cache.slips||Date.now()-cache.at>=20000)&&!cache.loading)load(false);
    var head='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("box")+'</span><h3>Kiểm soát kho · '
      +todayLabel()+'</h3><button type="button" class="btn gray sm" data-vt479-reload>Làm mới</button></div>';
    if(!cache.slips)return head+'<div class="empty">Đang tải phiếu và tồn Kho…</div></div>';
    if(cache.error&&!cache.slips.length)return head+'<div class="empty"><b>Chưa tải được dữ liệu Kho</b><p>'+escHtml(cache.error)+'</p></div></div>';
    var tk=todayKey();
    var today=(cache.slips||[]).filter(function(s){return s.dateKey===tk;});
    var counts={in:0,out:0,process:0,check:0};
    today.forEach(function(s){if(counts[s.type]!=null)counts[s.type]++;});
    var pending=(cache.pending||[]).filter(function(s){var pc=s.posConfirm||{};
      return !s.voidAll&&!(pc.confirmed&&pc.posSlipId)&&!(pc.returned||pc.status==="returned_to_warehouse");});
    var checkPending=(cache.checks||[]).filter(function(s){return statusOf(s)[0]==="Chờ duyệt kiểm"&&!s.voidAll;});
    var inv=cache.inv||[];
    var mismatch=inv.filter(function(r){return r.mismatch===true;}).length;
    var pendingPosQty=inv.filter(function(r){return num(r.pendingPosIn)>0;}).length;
    var h=head+'<div class="vt452-hist-sum">'
      +[[pending.length,"Chờ Kế toán xác nhận POS"],[checkPending.length,"Phiếu kiểm chờ duyệt"],
        [counts.in,"Nhập hôm nay"],[counts.out,"Xuất hôm nay"],[counts.process,"Chế biến hôm nay"],
        [inv.length,"Mặt hàng tồn Kho"]].map(function(x){
          return '<div class="vt452-sum-cell"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>';}).join("")
      +'</div><p class="report-note">Một nguồn Neon Kho · lệch tồn POS '+mismatch
      +' mặt hàng · chưa đẩy POS '+pendingPosQty+' mặt hàng</p></div>';
    h+='<div class="panel"><div class="panel-head"><h3>Phiếu nhập chờ Kế toán xác nhận POS</h3>'
      +(pending.length?'<span class="vt452-queue-count">'+pending.length+'</span>':"")+'</div>'
      +(pending.length?'<div class="vt452-slip-list">'+pending.map(function(s){
          return card(s,canConfirm()?'<button type="button" class="btn primary sm" data-vt479-confirm="'+escHtml(s.code)+'">Điền ID phiếu POS</button>'
            +'<button type="button" class="btn danger sm" data-vt479-return="'+escHtml(s.code)+'">Trả Kho sửa</button>':"");
        }).join("")+'</div>':'<div class="empty">Không có phiếu nhập chờ Kế toán xác nhận.</div>')+'</div>';
    h+='<div class="panel"><div class="panel-head"><h3>Phiếu kiểm chờ duyệt</h3>'
      +(checkPending.length?'<span class="vt452-queue-count">'+checkPending.length+'</span>':"")+'</div>'
      +(checkPending.length?'<div class="vt452-slip-list">'+checkPending.map(function(s){
          return card(s,canApproveCheck()?'<button type="button" class="btn primary sm" data-vt479-check-ok="'+escHtml(s.code)+'">Duyệt kiểm</button>'
            +'<button type="button" class="btn gray sm" data-vt479-check-no="'+escHtml(s.code)+'">Từ chối</button>':"");
        }).join("")+'</div>':'<div class="empty">Không có phiếu kiểm chờ duyệt.</div>')+'</div>';
    var tabs=[["all","Tất cả"],["in","Nhập"],["out","Xuất"],["process","Chế biến"],["check","Kiểm"]];
    var q=ui.q.toLowerCase();
    var shown=(cache.slips||[]).filter(function(s){
      if(ui.tab!=="all"&&s.type!==ui.tab)return false;
      if(!q)return true;
      return (s.code+" "+(s.creatorName||"")+" "+(s.lines||[]).map(lineName).join(" ")).toLowerCase().indexOf(q)>=0;
    }).slice(0,100);
    h+='<div class="panel"><div class="panel-head"><h3>Phiếu Kho gần nhất</h3></div>'
      +'<div class="vt-weigh-filter"><div class="vt-weigh-tabs" role="tablist">'
      +tabs.map(function(t){return '<button type="button" role="tab" aria-selected="'+(ui.tab===t[0])
        +'" class="vt-weigh-tab'+(ui.tab===t[0]?" on":"")+'" data-vt479-tab="'+t[0]+'">'+t[1]+'</button>';}).join("")
      +'</div><div class="vt-weigh-tools"><label class="vt-weigh-search">'+ic("search","sm")
      +'<input type="search" data-vt479-q value="'+escHtml(ui.q)+'" placeholder="Tìm mã phiếu, người tạo, sản phẩm…" aria-label="Tìm phiếu Kho"></label></div></div>'
      +(shown.length?'<div class="vt452-slip-list">'+shown.map(function(s){return card(s,"");}).join("")+'</div>'
        :'<div class="empty">Không có phiếu phù hợp.</div>')+'</div>';
    var invShown=inv.filter(function(r){
      if(!q)return true;
      return (r.name+" "+(r.sampleCode||r.code||"")+" "+(r.warehouse||"")).toLowerCase().indexOf(q)>=0;
    }).slice(0,200);
    h+='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>Tồn kho theo mặt hàng · '
      +todayLabel()+'</h3>'+pill(inv.length+" mặt hàng","grey")+'</div>'
      +(invShown.length?'<div class="dt-wrap"><table class="dt-table"><thead><tr><th>Mặt hàng</th><th>Tồn thực tế Kho</th><th>Chưa đẩy POS</th><th>Tồn POS</th><th>Chênh lệch</th><th>Trạng thái</th></tr></thead><tbody>'
        +invShown.map(function(r){
          var diff=r.diff!=null?num(r.diff):Math.round((num(r.stock)-num(r.posStock))*1000)/1000;
          var st=r.mismatch?["Lệch tồn","amber"]:(num(r.stock)<=0?["Hết hàng","red"]:["Khớp","green"]);
          return '<tr><td data-label="Mặt hàng"><b>'+escHtml(r.name)+'</b>'
            +((r.sampleCode||r.code)?'<span class="dt-sub">Mã mẫu '+escHtml(r.sampleCode||r.code)+'</span>':"")
            +(r.warehouse?'<span class="dt-sub">'+escHtml(r.warehouse)+'</span>':"")+'</td>'
            +'<td data-label="Tồn thực tế Kho">'+fmt(r.stock)+' '+escHtml(r.unit||"")+'</td>'
            +'<td data-label="Chưa đẩy POS">'+(num(r.pendingPosIn)>0?fmt(r.pendingPosIn)+" "+escHtml(r.unit||""):"—")+'</td>'
            +'<td data-label="Tồn POS">'+(r.posStock==null?"—":fmt(r.posStock)+" "+escHtml(r.unit||""))+'</td>'
            +'<td data-label="Chênh lệch">'+(diff?fmt(diff)+" "+escHtml(r.unit||""):"—")+'</td>'
            +'<td data-label="Trạng thái">'+pill(st[0],st[1])+'</td></tr>';
        }).join("")+'</tbody></table></div>'
        :'<div class="empty">Chưa có dữ liệu tồn Kho.</div>')+'</div>';
    return h;
  };
})();
