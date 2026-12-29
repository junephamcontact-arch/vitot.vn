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
  var cache={at:0,loading:null,slips:null,total:0,meta:null,inv:null,error:""};
  var ui={status:"pending",type:"in",period:"today",from:"",to:"",q:"",warehouse:"",shown:20};
  var loadSeq=0,pendingReload=null;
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
  function shiftKey(days){var p=todayKey().split("-").map(Number);
    var d=new Date(Date.UTC(p[0],p[1]-1,p[2]+days));
    return d.toISOString().slice(0,10);}
  function periodRange(){
    var t=todayKey();
    if(ui.period==="today")return [t,t];
    if(ui.period==="yesterday"){var y=shiftKey(-1);return [y,y];}
    if(ui.period==="7d")return [shiftKey(-6),t];
    if(ui.period==="month")return [t.slice(0,8)+"01",t];
    if(ui.period==="custom")return [ui.from||"",ui.to||""];
    return ["",""];
  }
  function listUrl(page,size){
    var r=periodRange(),q=[];
    if(ui.type!=="all")q.push("type="+encodeURIComponent(ui.type));
    if(ui.status!=="all")q.push("acctStatus="+encodeURIComponent(ui.status));
    if(r[0])q.push("from="+encodeURIComponent(r[0]));
    if(r[1])q.push("to="+encodeURIComponent(r[1]));
    if(ui.q.trim())q.push("q="+encodeURIComponent(ui.q.trim()));
    if(ui.warehouse)q.push("warehouse="+encodeURIComponent(ui.warehouse));
    q.push("page="+page,"size="+size);
    return "/api/legacy/kho/slips?"+q.join("&");
  }
  function loadList(keepShown){
    var want=keepShown?Math.max(20,ui.shown):20,pages=Math.ceil(want/20),rows=[],meta=null,total=0;
    function next(page){
      return api(listUrl(page,20)).then(function(j){
        rows=rows.concat(slipsOf(j));meta=j.acctMeta||meta;total=Number(j.total)||0;
        if(page<pages&&rows.length<total)return next(page+1);
        return {rows:rows,meta:meta,total:total};
      });
    }
    return next(1);
  }
  function load(force,keepShown){
    if(!authed())return Promise.resolve();
    if(cache.loading){
      if(force){pendingReload={keepShown:!!keepShown};loadSeq++;}
      return cache.loading;
    }
    if(cache.slips&&!force&&Date.now()-cache.at<20000)return Promise.resolve();
    var seq=++loadSeq;
    cache.loading=Promise.all([loadList(keepShown),loadInv()]).then(function(r){
      if(seq!==loadSeq)return; /* lượt cũ: bộ lọc đã đổi, không ghi đè */
      cache.slips=r[0].rows;cache.total=r[0].total;cache.meta=r[0].meta;cache.inv=r[1]||[];
      cache.at=Date.now();cache.error="";
    }).catch(function(e){if(seq===loadSeq)cache.error=(e&&e.message)||"Chưa tải được dữ liệu Kho";})
    .then(function(){cache.loading=null;
      if(pendingReload){var pr=pendingReload;pendingReload=null;return load(true,pr.keepShown);}
      if(onScreen()&&!document.querySelector(".modal.open,#modal.open,.scrim.on"))rerender();});
    return cache.loading;
  }
  function reloadKeeping(){cache.at=0;return load(true,true);}
  var origReload=window.vitotReloadKhoStandard;
  window.vitotReloadKhoStandard=function(){
    var jobs=[];
    if(typeof origReload==="function")jobs.push(Promise.resolve(origReload()));
    if(onScreen()){cache.at=0;jobs.push(load(true,true));}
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
      if(pc.confirmed&&pc.posSlipId){meta.push(["ID phiếu POS",pc.posSlipId]);meta.push(["Người xác nhận Kế toán",pc.by||"Chưa ghi nhận"]);meta.push(["Thời gian xác nhận",pc.at||"Chưa ghi nhận"]);}
      else if(pc.returned||pc.status==="returned_to_warehouse"){meta.push(["Lý do trả sửa",pc.reason||"—"]);meta.push(["Người xác nhận Kế toán",pc.by||"Chưa ghi nhận"]);meta.push(["Thời gian xác nhận",pc.at||"Chưa ghi nhận"]);}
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
    return (cache.slips||[]).filter(function(s){return s.code===code;})[0];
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
      if(pc.confirmed&&pc.posSlipId){meta.push(["ID phiếu POS",pc.posSlipId]);meta.push(["Người xác nhận Kế toán",pc.by||"Chưa ghi nhận"]);meta.push(["Thời gian xác nhận",pc.at||"Chưa ghi nhận"]);}
      else if(pc.returned||pc.status==="returned_to_warehouse"){meta.push(["Lý do trả sửa",pc.reason||"—"]);meta.push(["Người xác nhận Kế toán",pc.by||"Chưa ghi nhận"]);meta.push(["Thời gian xác nhận",pc.at||"Chưa ghi nhận"]);}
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
      fieldHTML(field),confirm?"Xác nhận hoàn thành":"Trả Kho sửa",function(){
        var els=document.querySelectorAll('#scrim.on #modalBody [data-field="'+field[0]+'"] input,#scrim.on #modalBody [data-field="'+field[0]+'"] textarea');
        var el=els.length?els[els.length-1]:document.getElementById("f_"+field[0]);
        var val=el?String(el.value||"").trim():"";
        if(!val){toast("err",confirm?"Kế toán phải điền ID phiếu POS":"Chưa nhập lý do trả Kho sửa");return;}
        var payload={code:code,action:action};
        if(confirm)payload.posSlipId=val;else payload.reason=val;
        api("/api/legacy/kho/slips/pos-confirm",payload).then(function(j){
          closeModal();toast("ok",confirm?"Đã đẩy POS · ID phiếu "+(j.posSlipId||payload.posSlipId):"Đã trả Kho sửa phiếu "+code);
          cache.at=0;return load(true,true);
        }).catch(function(e){toast("err",(e&&e.message)||"Chưa xác nhận được, đã báo Admin");});
      });
  }
  function checkAction(code,approve){
    function send(reason){
      api("/api/legacy/kho/slips/kiem-approve",{code:code,id:code,approve:approve,
        action:approve?"approve":"reject",decision:approve?"approved":"rejected",reason:reason||""})
      .then(function(){toast("ok",approve?"Đã duyệt phiếu kiểm "+code:"Đã từ chối phiếu kiểm "+code);cache.at=0;return load(true,true);})
      .catch(function(e){toast("err",(e&&e.message)||"Chưa duyệt được phiếu kiểm");});
    }
    if(approve){openConfirm("Duyệt phiếu kiểm","Duyệt phiếu kiểm "+code+"? Tồn sẽ điều chỉnh theo số đếm thực tế.",function(){send("");});return;}
    openModal("Từ chối phiếu kiểm "+code,"",fieldHTML(["reason","Lý do từ chối","textarea","","",1]),"Từ chối",function(){
      var v=readForm([["reason","Lý do từ chối","textarea","","",1]]);
      if(!v){toast("err","Từ chối phiếu kiểm bắt buộc ghi lý do");return;}
      closeModal();send(String(v.reason||"").trim());
    });
  }
  function readFiltersFromDom(){
    document.querySelectorAll("[data-vt479-filter]").forEach(function(el){
      ui[el.getAttribute("data-vt479-filter")]=el.value||"";});
    var q=document.querySelector("[data-vt479-q]");if(q)ui.q=q.value||"";
  }
  document.addEventListener("keydown",function(e){
    if(!onScreen()||e.key!=="Enter")return;
    if(e.target&&e.target.hasAttribute&&e.target.hasAttribute("data-vt479-q")){
      e.preventDefault();clearTimeout(qTimer);readFiltersFromDom();resetAndLoad();}
  });
  function resetAndLoad(){ui.shown=20;cache.at=0;load(true,false);}
  document.addEventListener("click",function(e){
    var el=e.target.closest?e.target.closest("[data-vt479-detail],[data-vt479-confirm],[data-vt479-return],[data-vt479-check-ok],[data-vt479-check-no],[data-vt479-reload],[data-vt479-more],[data-vt479-kpi],[data-vt479-search]"):null;
    if(!el||!onScreen())return;
    if(el.hasAttribute("data-vt479-detail"))detail(el.getAttribute("data-vt479-detail"));
    else if(el.hasAttribute("data-vt479-confirm"))posAction(el.getAttribute("data-vt479-confirm"),"confirm");
    else if(el.hasAttribute("data-vt479-return"))posAction(el.getAttribute("data-vt479-return"),"return");
    else if(el.hasAttribute("data-vt479-check-ok"))checkAction(el.getAttribute("data-vt479-check-ok"),true);
    else if(el.hasAttribute("data-vt479-check-no"))checkAction(el.getAttribute("data-vt479-check-no"),false);
    else if(el.hasAttribute("data-vt479-reload"))reloadKeeping();
    else if(el.hasAttribute("data-vt479-more")){ui.shown+=20;reloadKeeping();}
    else if(el.hasAttribute("data-vt479-search")){readFiltersFromDom();resetAndLoad();}
    else if(el.hasAttribute("data-vt479-kpi")){
      var k=el.getAttribute("data-vt479-kpi");
      if(k==="pending"){ui.status="pending";ui.type="in";ui.period="today";}
      else if(k==="check"){ui.status="pending";ui.type="check";ui.period="today";}
      else {ui.status="all";ui.type=k;ui.period="today";}
      resetAndLoad();
    }
  });
  document.addEventListener("change",function(e){
    if(!onScreen()||!e.target||!e.target.hasAttribute)return;
    var a=e.target.getAttribute("data-vt479-filter");if(!a)return;
    ui[a]=e.target.value||"";resetAndLoad();
  });
  var qTimer=null;
  document.addEventListener("input",function(e){
    if(!onScreen()||!e.target||!e.target.hasAttribute||!e.target.hasAttribute("data-vt479-q"))return;
    ui.q=e.target.value||"";clearTimeout(qTimer);
    qTimer=setTimeout(function(){ui.shown=20;cache.at=0;load(true,false);},350);
  });
  function actionsFor(s){
    if(s.type==="in"&&statusOf(s)[0]==="Chờ Kế toán xác nhận"&&canConfirm())
      return '<button type="button" class="btn primary sm" data-vt479-confirm="'+escHtml(s.code)+'">Điền ID phiếu POS</button>'
        +'<button type="button" class="btn danger sm" data-vt479-return="'+escHtml(s.code)+'">Trả Kho sửa</button>';
    if(s.type==="check"&&statusOf(s)[0]==="Chờ duyệt kiểm"&&canApproveCheck())
      return '<button type="button" class="btn primary sm" data-vt479-check-ok="'+escHtml(s.code)+'">Duyệt kiểm</button>'
        +'<button type="button" class="btn gray sm" data-vt479-check-no="'+escHtml(s.code)+'">Từ chối</button>';
    return "";
  }
  function opt(v,label,cur){return '<option value="'+v+'"'+(cur===v?" selected":"")+'>'+label+'</option>';}
  CUSTOM.ktKhoControl=function(){
    if(authed()&&(!cache.slips||Date.now()-cache.at>=20000)&&!cache.loading)load(false,true);
    var head='<div class="panel vt479-panel"><div class="panel-head vt479-head"><span class="chip green">'+ic("box")+'</span><div class="vt479-title"><h3>Kiểm soát kho</h3><span>'+todayLabel()+' · Một nguồn Neon Kho</span></div><button type="button" class="btn gray sm" data-vt479-reload>Làm mới</button></div>';
    if(!cache.slips)return head+'<div class="empty">Đang tải phiếu và tồn Kho…</div></div>';
    if(cache.error&&!cache.slips.length)return head+'<div class="empty"><b>Chưa tải được dữ liệu Kho</b><p>'+escHtml(cache.error)+'</p></div></div>';
    var meta=cache.meta||{pendingPos:0,checkPending:0,today:{in:0,out:0,process:0},warehouses:[]};
    var inv=cache.inv||[];
    var mismatch=inv.filter(function(r){return r.mismatch===true;}).length;
    var pendingPosQty=inv.filter(function(r){return num(r.pendingPosIn)>0;}).length;
    var kpis=[
      [meta.pendingPos,"Chờ xác nhận POS","pending","amber"],
      [meta.checkPending,"Phiếu kiểm chờ duyệt","check","blue"],
      [meta.today.in,"Nhập hôm nay","in","green"],
      [meta.today.out,"Xuất hôm nay","out","violet"],
      [meta.today.process,"Chế biến hôm nay","process","teal"]];
    var h=head+'<div class="vt479-kpis" aria-label="Số chính kiểm soát kho">'
      +kpis.map(function(x){return '<button type="button" class="vt479-kpi '+x[3]+'" data-vt479-kpi="'+x[2]+'"><b>'+x[0]+'</b><span>'+x[1]+'</span></button>';}).join("")
      +'</div><div class="vt479-stockline"><span><b>'+inv.length+'</b> mặt hàng tồn Kho</span><span>Lệch tồn POS <b>'+mismatch+'</b></span><span>Chưa đẩy POS <b>'+pendingPosQty+'</b> mặt hàng</span></div></div>';
    var shown=cache.slips||[];
    h+='<div class="panel vt479-panel"><div class="panel-head vt479-list-head"><div class="vt479-title"><h3>Danh sách phiếu Kho</h3><span>Hiển thị '+shown.length+' / '+cache.total+' phiếu phù hợp</span></div><span class="vt479-count">'+cache.total+'</span></div>'
      +'<div class="vt479-filters">'
      +'<label><span>Trạng thái</span><select data-vt479-filter="status">'
      +opt("pending","Chờ xác nhận",ui.status)+opt("confirmed","Đã đẩy POS / Đã duyệt",ui.status)
      +opt("returned","Kho cần sửa / Từ chối",ui.status)+opt("all","Tất cả trạng thái",ui.status)+'</select></label>'
      +'<label><span>Loại phiếu</span><select data-vt479-filter="type">'
      +opt("all","Tất cả loại",ui.type)+opt("in","Nhập",ui.type)+opt("out","Xuất",ui.type)
      +opt("process","Chế biến",ui.type)+opt("check","Kiểm",ui.type)+'</select></label>'
      +'<label><span>Kỳ</span><select data-vt479-filter="period">'
      +opt("today","Hôm nay",ui.period)+opt("all","Tất cả kỳ",ui.period)+opt("yesterday","Hôm qua",ui.period)
      +opt("7d","7 ngày",ui.period)+opt("month","Tháng này",ui.period)+opt("custom","Tùy chọn",ui.period)+'</select></label>'
      +'<label><span>Kho</span><select data-vt479-filter="warehouse">'+opt("","Tất cả kho",ui.warehouse)
      +(meta.warehouses||[]).map(function(w){return opt(escHtml(w),escHtml(w),ui.warehouse);}).join("")+'</select></label>'
      +'<label class="vt479-search"><span>Tìm kiếm</span><input type="search" data-vt479-q value="'+escHtml(ui.q)+'" placeholder="Mã phiếu, sản phẩm, người tạo, ID POS…"></label>'
      +(ui.period==="custom"?'<label><span>Từ ngày</span><input type="date" data-vt479-filter="from" value="'+escHtml(ui.from)+'"></label><label><span>Đến ngày</span><input type="date" data-vt479-filter="to" value="'+escHtml(ui.to)+'"></label>':"")
      +'<button type="button" class="btn primary sm vt479-clear" data-vt479-search>Tìm kiếm</button></div>'
      +(shown.length?'<div class="vt452-slip-list">'+shown.map(function(s){return card(s,actionsFor(s));}).join("")+'</div>'
        :'<div class="empty">Không có phiếu phù hợp bộ lọc.</div>')
      +(shown.length<cache.total?'<div class="vt479-more"><button type="button" class="btn primary sm" data-vt479-more>Tải thêm 20 phiếu</button><span>Còn '+(cache.total-shown.length)+' phiếu</span></div>':"")
      +'</div>';
    var q=ui.q.toLowerCase();
    var invShown=inv.filter(function(r){
      if(ui.warehouse&&r.warehouse!==ui.warehouse)return false;
      if(!q)return true;
      return (r.name+" "+(r.sampleCode||r.code||"")+" "+(r.warehouse||"")).toLowerCase().indexOf(q)>=0;
    }).slice(0,200);
    h+='<div class="panel vt479-panel"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>Tồn kho theo mặt hàng · '
      +todayLabel()+'</h3>'+pill(inv.length+" mặt hàng","grey")+'</div>'
      +(invShown.length?'<div class="dt-wrap"><table class="dt-table"><thead><tr><th>Mặt hàng</th><th>Tồn thực tế Kho</th><th>Chưa đẩy POS</th><th>Tồn POS</th><th>Có thể bán POS</th><th>Chênh lệch</th><th>Trạng thái</th></tr></thead><tbody>'
        +invShown.map(function(r){
          var diff=r.diff!=null?num(r.diff):Math.round((num(r.stock)-num(r.posStock))*1000)/1000;
          var st=r.mismatch?["Lệch tồn","amber"]:(num(r.stock)<=0?["Hết hàng","red"]:["Khớp","green"]);
          return '<tr><td data-label="Mặt hàng"><b>'+escHtml(r.name)+'</b>'
            +((r.sampleCode||r.code)?'<span class="dt-sub">Mã mẫu '+escHtml(r.sampleCode||r.code)+'</span>':"")
            +(r.warehouse?'<span class="dt-sub">'+escHtml(r.warehouse)+'</span>':"")+'</td>'
            +'<td data-label="Tồn thực tế Kho">'+fmt(r.stock)+' '+escHtml(r.unit||"")+'</td>'
            +'<td data-label="Chưa đẩy POS">'+(num(r.pendingPosIn)>0?fmt(r.pendingPosIn)+" "+escHtml(r.unit||""):"—")+'</td>'
            +'<td data-label="Tồn POS">'+(r.posStock==null?"—":fmt(r.posStock)+" "+escHtml(r.unit||""))+'</td>'
            +'<td data-label="Có thể bán POS">'+((r.posSellable!=null?r.posSellable:r.sellable)==null?"—":fmt(r.posSellable!=null?r.posSellable:r.sellable)+" "+escHtml(r.unit||""))+'</td>'
            +'<td data-label="Chênh lệch">'+(diff?fmt(diff)+" "+escHtml(r.unit||""):"—")+'</td>'
            +'<td data-label="Trạng thái">'+pill(st[0],st[1])+'</td></tr>';
        }).join("")+'</tbody></table></div>'
        :'<div class="empty">Chưa có dữ liệu tồn Kho phù hợp.</div>')+'</div>';
    return h;
  };
})();
