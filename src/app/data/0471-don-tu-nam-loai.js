"use strict";
/* June 28/12/2026: bỏ Thông báo & quy định khỏi HCNS (đã có ở
   Tiện ích chung); Đơn từ gồm đúng 5 loại, dữ liệu thật hrm_requests,
   giải trình giữ panel phân trang 10 của 0456.
   v26: thiết kế lại gọn — một breadcrumb HCNS > Đơn từ (dọn bản
   breadcrumb morph giữ lại trong panel đè tab), toolbar 5 tab +
   nút Tạo đơn, form thu gọn mặc định, bảng responsive. */
(function(){
  var TABS=[
    ["phep","Đơn xin nghỉ phép",["leave_paid","leave_unpaid","sick","maternity","personal","comp"]],
    ["purchase","Đề xuất mua hàng",["purchase"]],
    ["ot","Đăng kí OT",["overtime"]],
    ["resign","Đơn xin nghỉ việc",["resign"]],
    ["explain","Giải trình chấm công",["explain"]]
  ];
  var tab="phep",khoRows=null,khoLoading=false,createOpen=false;
  function e(v){return typeof esc==="function"?esc(v):String(v==null?"":v).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function pl(t,tone){return typeof pill==="function"?pill(t,tone):'<span class="pill '+(tone||"grey")+'">'+e(t)+'</span>';}
  function data(){return window.__vtHrmData||null;}
  function statusPill(s){
    var map={pending:["Chờ duyệt","amber"],approved:["Đã duyệt","green"],rejected:["Từ chối","red"],cancelled:["Đã hủy","grey"]};
    var x=map[s]||[s||"—","grey"];return pl(x[0],x[1]);
  }
  if(!document.getElementById("vt471-style")){
    var st=document.createElement("style");st.id="vt471-style";
    st.textContent=
      ".vt471{display:grid;gap:12px;min-width:0}"
      +".vt471 .panel{margin:0}"
      +".vt471-bar{display:flex;align-items:center;gap:10px;padding:10px 12px}"
      +".vt471-tabs{display:flex;gap:6px;flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none;padding:2px}"
      +".vt471-tabs::-webkit-scrollbar{display:none}"
      +".vt471-tab{appearance:none;border:1px solid var(--border,#dfe7df);background:var(--surface,#fff);color:var(--text,#1c2b1e);"
      +"border-radius:10px;padding:7px 11px;font:inherit;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer;"
      +"display:inline-flex;align-items:center;gap:7px}"
      +".vt471-tab:hover{border-color:#1F6B2E}"
      +".vt471-tab.on{background:#1F6B2E;border-color:#1F6B2E;color:#fff}"
      +".vt471-count{font-size:11px;font-weight:700;line-height:1;padding:3px 6px;border-radius:999px;"
      +"background:#eef4ee;color:#1F6B2E}"
      +".vt471-tab.on .vt471-count{background:rgba(255,255,255,.22);color:#fff}"
      +".vt471-create{flex:0 0 auto;border-radius:10px}"
      +".vt471-modal-back{position:fixed;inset:0;background:rgba(10,30,16,.45);z-index:1200;display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box}"
      +".vt471-modal{background:var(--surface,#fff);border-radius:20px;width:min(760px,100%);max-height:92dvh;overflow:auto;padding:16px;box-sizing:border-box;box-shadow:0 18px 50px rgba(0,0,0,.25)}"
      +".vt471-modal-x{border:0;background:#fdecec;color:#c00000;width:32px;height:32px;border-radius:10px;font-size:18px;cursor:pointer}"
      +".vt471-modal-actions{display:flex;gap:8px;justify-content:flex-end;grid-column:1/-1}"
      +".vt471-form-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}"
      +".vt471-form-head h3{margin:0;font-size:15px}"
      +".vt471-form{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-items:end}"
      +".vt471-form label{display:grid;gap:5px;font-size:12px;font-weight:600;color:var(--muted,#667085);min-width:0}"
      +".vt471-form input,.vt471-form select,.vt471-form textarea{width:100%;box-sizing:border-box;border:1px solid var(--border,#dfe7df);"
      +"border-radius:10px;padding:9px 10px;font:inherit;background:var(--surface,#fff);color:var(--text,#1c2b1e)}"
      +".vt471-form .vt471-reason{grid-column:span 3}"
      +".vt471-form textarea{min-height:42px;resize:vertical}"
      +".vt471-form .btn{border-radius:10px;min-height:40px}"
      +".vt471-list{padding:0;overflow:hidden}"
      +".vt471-list .panel-head{padding:12px 14px;margin:0;border-bottom:1px solid var(--border,#e5eae6)}"
      +".vt471-scroll{overflow-x:auto}"
      +".vt471-table{width:100%;border-collapse:collapse;font-size:13px}"
      +".vt471-table th{font-size:11px;text-transform:uppercase;letter-spacing:.02em;color:var(--muted,#667085);"
      +"text-align:left;padding:9px 12px;background:#f2f7f2;white-space:nowrap}"
      +".vt471-table td{padding:10px 12px;border-top:1px solid var(--border,#e5eae6);vertical-align:top}"
      +".vt471-table tbody tr:hover{background:#f7faf7}"
      +".vt471-muted{color:var(--muted,#667085);font-size:12px}"
      +".vt471-empty{padding:22px 14px;text-align:center;color:var(--muted,#667085)}"
      +".vt471 .hrm48{margin:0}"
      +".vt471 .hrm48 .panel{padding:0;overflow:hidden}"
      +".vt471 .hrm48 .panel-head{padding:12px 14px;margin:0;border-bottom:1px solid var(--border,#e5eae6)}"
      +".vt471 .hrm48 .rows{padding:2px 14px}"
      +".vt471 .hrm48 .hrm48-actions{padding:0 14px 12px}"
      +".vt471 .hrm48 .hrm48-muted{padding:0 14px 12px;margin:0}"
      +"@media(max-width:900px){.vt471-form{grid-template-columns:repeat(2,minmax(0,1fr))}"
      +".vt471-form .vt471-reason{grid-column:span 2}}"
      +"@media(max-width:640px){.vt471-bar{align-items:stretch;flex-direction:column;padding:10px}"
      +".vt471-create{width:100%}.vt471-form{grid-template-columns:1fr}"
      +".vt471-form .vt471-reason{grid-column:auto}"
      +".vt471-table thead{display:none}.vt471-table,.vt471-table tbody,.vt471-table tr,.vt471-table td{display:block;width:100%;box-sizing:border-box}"
      +".vt471-table tr{padding:8px 0;border-top:1px solid var(--border,#e5eae6)}"
      +".vt471-table td{border:0;padding:4px 14px;display:flex;justify-content:space-between;gap:16px;text-align:right}"
      +".vt471-table td::before{content:attr(data-label);font-size:11px;font-weight:700;text-transform:uppercase;"
      +"color:var(--muted,#667085);text-align:left;padding-top:2px}"
      +".vt471-table td:empty{display:none}}";
    document.head.appendChild(st);
  }
  /* Morph giữ breadcrumb lớp phụ qua vẽ nền; khi cấu trúc màn đổi,
     bản cũ có thể nằm lại trong panel đầu và đè tab. Chỉ giữ đúng
     một breadcrumb trong page-head, gốc HCNS. */
  function cleanBreadcrumb(){
    if(typeof state==="undefined"||state.screen!=="don-tu")return;
    var all=document.querySelectorAll("#content .breadcrumb");
    var kept=null;
    all.forEach(function(bc){
      if(!kept&&bc.closest(".page-head")){kept=bc;return;}
      bc.remove();
    });
    if(kept){
      var root=kept.querySelector(".bc-root,.bc-dept");
      if(root&&root.textContent.trim()!=="HCNS")root.textContent="HCNS";
    }
  }
  function scheduleClean(){
    if(window.requestAnimationFrame)requestAnimationFrame(cleanBreadcrumb);
    setTimeout(cleanBreadcrumb,120);
    setTimeout(cleanBreadcrumb,400);
  }
  function loadKho(){
    if(khoRows!==null||khoLoading||!window.vitotApiFetch)return;
    khoLoading=true;
    window.vitotApiFetch("/api/legacy/kho/proposals?limit=60",null,{timeout:30000}).then(function(j){
      khoRows=(j&&j.proposals)||[];khoLoading=false;
      if(typeof renderPreservingScroll==="function")renderPreservingScroll();
    }).catch(function(){khoRows=[];khoLoading=false;});
  }
  function tableHTML(rows){
    return '<div class="vt471-scroll"><table class="vt471-table"><thead><tr>'
      +'<th>Đơn</th><th>Nhân viên</th><th>Thời gian</th><th>Lý do / nội dung</th><th>Trạng thái</th><th>Thao tác</th>'
      +'</tr></thead><tbody>'+rows+'</tbody></table></div>';
  }
  function khoHTML(){
    loadKho();
    if(khoRows===null)return '<div class="vt471-empty">Đang tải đề xuất mua hàng…</div>';
    if(!khoRows.length)return "";
    var rows=khoRows.slice(0,60).map(function(r){
      var st=r.status==="pending"?"Chờ duyệt":r.status==="approved"?"Đã duyệt":r.status==="rejected"?"Từ chối":(r.status||"—");
      return '<tr><td data-label="Đơn"><b>'+e(r.code||("#"+r.id))+'</b><br><span class="vt471-muted">Đề xuất nhập Kho</span></td>'
        +'<td data-label="Nhân viên">'+e(r.createdBy||"—")+'<br><span class="vt471-muted">Kho</span></td>'
        +'<td data-label="Thời gian">'+e(r.expectedDate||r.createdAtText||"—")+'</td>'
        +'<td data-label="Nội dung">'+e((r.productName||"")+(r.qty?" · "+r.qty+" "+(r.unit||""):"")+(r.note?" · "+r.note:""))+'</td>'
        +'<td data-label="Trạng thái">'+pl(st,r.status==="approved"?"green":r.status==="pending"?"amber":"grey")+'</td><td data-label="Thao tác"></td></tr>';
    }).join("");
    return tableHTML(rows);
  }
  function rowsHTML(list){
    if(!list.length)return '<div class="vt471-empty">Chưa có đơn thuộc loại này.</div>';
    var rows=list.slice(0,60).map(function(r){
      var acts="";
      if(r.canDecide)acts='<div class="hrm48-actions"><button type="button" class="btn primary sm" data-hrm-act="decide-ok" data-id="'+r.id+'">Duyệt</button>'
        +'<button type="button" class="btn danger-tinted sm" data-hrm-act="decide-no" data-id="'+r.id+'">Từ chối</button></div>';
      else if(r.status==="pending"&&data()&&data().me&&String(r.staffId)===String(data().me.id))
        acts='<button type="button" class="btn gray sm" data-hrm-act="cancel" data-id="'+r.id+'">Hủy đơn</button>';
      return '<tr><td data-label="Đơn"><b>'+e(r.code)+'</b><br><span class="vt471-muted">'+e(r.typeLabel)+'</span></td>'
        +'<td data-label="Nhân viên">'+e(r.employeeCode+" · "+r.name)+'<br><span class="vt471-muted">'+e(r.boPhan)+'</span></td>'
        +'<td data-label="Thời gian">'+e(r.from)+(r.to&&r.to!==r.from?" – "+e(r.to):"")+(r.days?"<br>"+e(r.days)+" ngày":"")+(r.hours?"<br>"+e(r.hours)+" giờ":"")+'</td>'
        +'<td data-label="Lý do">'+e(r.reason||"—")+'</td>'
        +'<td data-label="Trạng thái">'+statusPill(r.status)+(r.decidedBy?'<br><span class="vt471-muted">'+e(r.decidedBy)+'</span>':"")+'</td>'
        +'<td data-label="Thao tác">'+acts+'</td></tr>';
    }).join("");
    return tableHTML(rows);
  }
  function createForm(){
    var d=data();if(!d||!d.me||!createOpen)return "";
    var today=new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"});
    var typeMap={phep:"leave_paid",purchase:"purchase",ot:"overtime",resign:"resign",explain:"explain"};
    return '<div class="vt471-modal-back" data-vt471-back><section class="vt471-modal" role="dialog" aria-modal="true" aria-label="Tạo đơn của tôi"><div class="vt471-form-head"><h3>Tạo đơn của tôi</h3>'
      +'<button type="button" class="vt471-modal-x" data-vt471-create-close aria-label="Đóng">×</button></div>'
      +'<form class="vt471-form" data-vt471-form>'
      +'<label>Loại đơn<select name="type">'
      +TABS.map(function(t){return '<option value="'+typeMap[t[0]]+'"'+(t[0]===tab?" selected":"")+'>'+e(t[1])+'</option>';}).join("")
      +'</select></label>'
      +'<label>Từ ngày<input type="date" name="from" value="'+today+'"></label>'
      +'<label>Đến ngày<input type="date" name="to" value="'+today+'"></label>'
      +'<label>Số giờ OT<input type="number" name="hours" min="0" step="0.5"></label>'
      +'<label class="vt471-reason">Lý do<textarea name="reason" required></textarea></label>'
      +'<div class="vt471-modal-actions"><button type="button" class="btn gray" data-vt471-create-close>Hủy</button>'
      +'<button type="submit" class="btn primary">Gửi đơn</button></div></form></section></div>';
  }
  CUSTOM.vtDonTu5=function(){
    if(window.__vtHrmLoad)window.__vtHrmLoad(false);
    scheduleClean();
    var d=data();
    var bar='<div class="panel vt471-bar"><div class="vt471-tabs" role="tablist" aria-label="Loại đơn từ">'
      +TABS.map(function(t){
        var n=d?(d.requests||[]).filter(function(r){return t[2].indexOf(r.type)>=0;}).length:0;
        if(t[0]==="explain"&&d)n+=(d.anomalies||[]).length;
        if(t[0]==="purchase"&&khoRows)n+=khoRows.length;
        return '<button type="button" role="tab" class="vt471-tab'+(tab===t[0]?" on":"")+'" data-vt471-tab="'+t[0]
          +'" aria-selected="'+(tab===t[0])+'">'+e(t[1])
          +(d?'<span class="vt471-count">'+n+'</span>':"")+'</button>';
      }).join("")+'</div>'
      +(d&&d.me?'<button type="button" class="btn primary vt471-create" data-vt471-create aria-expanded="'+createOpen+'">'
        +"+ Tạo đơn của tôi"+'</button>':"")
      +'</div>';
    if(!d)return '<div class="vt471">'+bar+'<section class="panel vt471-list"><div class="vt471-empty">Đang tải đơn từ…</div></section></div>';
    var cur=TABS.filter(function(t){return t[0]===tab;})[0]||TABS[0];
    var list=(d.requests||[]).filter(function(r){return cur[2].indexOf(r.type)>=0;});
    var body="";
    if(tab==="explain"){
      body=(window.__vtHrmPanels&&window.__vtHrmPanels.attendance?window.__vtHrmPanels.attendance():"")
        +'<section class="panel vt471-list"><div class="panel-head"><h3>Đơn giải trình đã gửi</h3>'+pl(list.length+" đơn","grey")+'</div>'+rowsHTML(list)+'</section>';
    }else if(tab==="purchase"){
      var kh=khoHTML();
      body='<section class="panel vt471-list"><div class="panel-head"><h3>'+e(cur[1])+'</h3>'+pl((list.length+(khoRows?khoRows.length:0))+" đơn","grey")+'</div>'
        +(list.length?rowsHTML(list):"")+kh+(!list.length&&!kh?'<div class="vt471-empty">Chưa có đơn thuộc loại này.</div>':"")
        +'</section>';
    }else{
      body='<section class="panel vt471-list"><div class="panel-head"><h3>'+e(cur[1])+'</h3>'+pl(list.length+" đơn","grey")+'</div>'+rowsHTML(list)+'</section>';
    }
    return '<div class="vt471">'+bar+createForm()+body+'</div>';
  };
  document.addEventListener("click",function(ev){
    var b=ev.target.closest&&ev.target.closest("[data-vt471-tab]");
    if(b){ev.preventDefault();tab=b.getAttribute("data-vt471-tab");
      if(typeof renderPreservingScroll==="function")renderPreservingScroll();return;}
    if(ev.target.closest&&ev.target.closest("[data-vt471-create]")){
      ev.preventDefault();createOpen=!createOpen;
      if(typeof renderPreservingScroll==="function")renderPreservingScroll();return;}
    if(ev.target.closest&&ev.target.closest("[data-vt471-create-close]")){
      ev.preventDefault();createOpen=false;
      if(typeof renderPreservingScroll==="function")renderPreservingScroll();return;}
    if(ev.target.hasAttribute&&ev.target.hasAttribute("data-vt471-back")){
      createOpen=false;
      if(typeof renderPreservingScroll==="function")renderPreservingScroll();}
  },true);
  document.addEventListener("keydown",function(ev){
    if(ev.key==="Escape"&&createOpen){createOpen=false;
      if(typeof renderPreservingScroll==="function")renderPreservingScroll();}
  },true);
  document.addEventListener("submit",function(ev){
    var f=ev.target.closest&&ev.target.closest("[data-vt471-form]");
    if(!f)return;ev.preventDefault();
    var d=data();if(!d||!d.me||!window.vitotApiFetch)return;
    function v(n){var el=f.querySelector('[name="'+n+'"]');return el?String(el.value||"").trim():"";}
    window.vitotApiFetch("/api/legacy/hrm",{action:"request-create",staffId:d.me.id,type:v("type"),
      from:v("from"),to:v("to"),hours:Number(v("hours"))||0,reason:v("reason"),
      idempotencyKey:"ui471-"+Date.now()+"-"+Math.random().toString(36).slice(2,8)},{timeout:30000})
    .then(function(){
      createOpen=false;
      if(typeof toast==="function")toast("ok","Đã gửi đơn");
      if(window.__vtHrmLoad)window.__vtHrmLoad(true);
      if(typeof renderPreservingScroll==="function")renderPreservingScroll();
    }).catch(function(err){
      if(typeof toast==="function")toast("err",(err&&err.message)||"Chưa thực hiện được, đã báo Admin");
    });
  },true);
  ["hcns","admin","giamdoc"].forEach(function(dept){
    var d=window.DEPTS&&DEPTS[dept];
    if(d&&d.groups){
      var hcns=null;
      d.groups.forEach(function(g){if(g[0]==="HCNS")hcns=g;});
      d.groups.forEach(function(g){
        g[1]=g[1].filter(function(it){
          if(it[0]==="thong-bao-quy-dinh")return false;
          if(it[0]==="don-tu"&&g!==hcns)return false;
          return true;
        });
      });
      if(hcns&&dept!=="hcns"&&typeof TREE_SCREEN_GROUP!=="undefined")
        TREE_SCREEN_GROUP["don-tu"]=d.groups.indexOf(hcns);
    }
    if(window.S){
      delete S[dept+":thong-bao-quy-dinh"];
      if(S[dept+":don-tu"])S[dept+":don-tu"]=Object.assign({},S[dept+":don-tu"],{custom:"vtDonTu5",title:"Đơn từ",sub:""});
    }
    if(window.TITLES)delete TITLES[dept+":thong-bao-quy-dinh"];
  });
  if(typeof renderNav==="function")renderNav();
})();
