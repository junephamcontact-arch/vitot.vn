"use strict";
/* June 28/12/2026: bỏ Thông báo & quy định khỏi HCNS (đã có ở
   Tiện ích chung); Đơn từ gồm đúng 5 loại, dữ liệu thật hrm_requests,
   giải trình giữ panel phân trang 10 của 0456. */
(function(){
  var TABS=[
    ["phep","Đơn xin nghỉ phép",["leave_paid","leave_unpaid","sick","maternity","personal","comp"]],
    ["purchase","Đề xuất mua hàng",["purchase"]],
    ["ot","Đăng kí OT",["overtime"]],
    ["resign","Đơn xin nghỉ việc",["resign"]],
    ["explain","Giải trình chấm công",["explain"]]
  ];
  var tab="phep",khoRows=null,khoLoading=false;
  function e(v){return typeof esc==="function"?esc(v):String(v==null?"":v).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function pl(t,tone){return typeof pill==="function"?pill(t,tone):'<span class="pill '+(tone||"grey")+'">'+e(t)+'</span>';}
  function data(){return window.__vtHrmData||null;}
  function statusPill(s){
    var map={pending:["Chờ duyệt","amber"],approved:["Đã duyệt","green"],rejected:["Từ chối","red"],cancelled:["Đã hủy","grey"]};
    var x=map[s]||[s||"—","grey"];return pl(x[0],x[1]);
  }
  function loadKho(){
    if(khoRows!==null||khoLoading||!window.vitotApiFetch)return;
    khoLoading=true;
    window.vitotApiFetch("/api/legacy/kho/proposals",null,{timeout:30000}).then(function(j){
      khoRows=(j&&j.proposals)||[];khoLoading=false;
      if(typeof renderPreservingScroll==="function")renderPreservingScroll();
    }).catch(function(){khoRows=[];khoLoading=false;});
  }
  function khoHTML(){
    loadKho();
    if(khoRows===null)return '<div class="hrm48-empty">Đang tải đề xuất mua hàng…</div>';
    if(!khoRows.length)return "";
    var rows=khoRows.slice(0,60).map(function(r){
      var st=r.status==="pending"?"Chờ duyệt":r.status==="approved"?"Đã duyệt":r.status==="rejected"?"Từ chối":(r.status||"—");
      return '<tr><td><b>'+e(r.code||("#"+r.id))+'</b><br>Đề xuất nhập Kho</td>'
        +'<td>'+e(r.createdBy||"—")+'<br><span class="hrm48-muted">Kho</span></td>'
        +'<td>'+e(r.expectedDate||r.createdAtText||"—")+'</td>'
        +'<td>'+e((r.productName||"")+(r.qty?" · "+r.qty+" "+(r.unit||""):"")+(r.note?" · "+r.note:""))+'</td>'
        +'<td>'+pl(st,r.status==="approved"?"green":r.status==="pending"?"amber":"grey")+'</td><td></td></tr>';
    }).join("");
    return '<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Đơn</th><th>Người đề xuất</th><th>Ngày</th><th>Nội dung</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
  }
  function rowsHTML(list){
    if(!list.length)return '<div class="hrm48-empty">Chưa có đơn thuộc loại này.</div>';
    var rows=list.slice(0,60).map(function(r){
      var acts="";
      if(r.canDecide)acts='<div class="hrm48-actions"><button type="button" class="btn primary sm" data-hrm-act="decide-ok" data-id="'+r.id+'">Duyệt</button>'
        +'<button type="button" class="btn danger-tinted sm" data-hrm-act="decide-no" data-id="'+r.id+'">Từ chối</button></div>';
      else if(r.status==="pending"&&data()&&data().me&&String(r.staffId)===String(data().me.id))
        acts='<button type="button" class="btn gray sm" data-hrm-act="cancel" data-id="'+r.id+'">Hủy đơn</button>';
      return '<tr><td><b>'+e(r.code)+'</b><br>'+e(r.typeLabel)+'</td>'
        +'<td>'+e(r.employeeCode+" · "+r.name)+'<br><span class="hrm48-muted">'+e(r.boPhan)+'</span></td>'
        +'<td>'+e(r.from)+(r.to&&r.to!==r.from?" – "+e(r.to):"")+(r.days?"<br>"+e(r.days)+" ngày":"")+(r.hours?"<br>"+e(r.hours)+" giờ":"")+'</td>'
        +'<td>'+e(r.reason||"—")+'</td>'
        +'<td>'+statusPill(r.status)+(r.decidedBy?'<br><span class="hrm48-muted">'+e(r.decidedBy)+'</span>':"")+'</td>'
        +'<td>'+acts+'</td></tr>';
    }).join("");
    return '<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Đơn</th><th>Nhân viên</th><th>Thời gian</th><th>Lý do</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
  }
  function createForm(){
    var d=data();if(!d||!d.me)return "";
    var today=new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"});
    var typeMap={phep:"leave_paid",purchase:"purchase",ot:"overtime",resign:"resign",explain:"explain"};
    return '<details class="panel"><summary style="cursor:pointer;font-weight:700">Tạo đơn của tôi</summary>'
      +'<form class="hrm48-form" data-vt471-form style="margin-top:12px">'
      +'<label>Loại đơn<select name="type">'
      +TABS.map(function(t){return '<option value="'+typeMap[t[0]]+'"'+(t[0]===tab?" selected":"")+'>'+e(t[1])+'</option>';}).join("")
      +'</select></label>'
      +'<label>Từ ngày<input type="date" name="from" value="'+today+'"></label>'
      +'<label>Đến ngày<input type="date" name="to" value="'+today+'"></label>'
      +'<label>Số giờ OT<input type="number" name="hours" min="0" step="0.5"></label>'
      +'<label>Lý do<textarea name="reason" required></textarea></label>'
      +'<button type="submit" class="btn primary">Gửi đơn</button></form></details>';
  }
  CUSTOM.vtDonTu5=function(){
    if(window.__vtHrmLoad)window.__vtHrmLoad(false);
    var d=data();
    var chips='<div class="panel"><div class="filter-row" role="group" aria-label="Loại đơn từ">'
      +TABS.map(function(t){
        var n=d?(d.requests||[]).filter(function(r){return t[2].indexOf(r.type)>=0;}).length:0;
        if(t[0]==="explain"&&d)n+=(d.anomalies||[]).length;
        if(t[0]==="purchase"&&khoRows)n+=khoRows.length;
        return '<button type="button" class="fchip'+(tab===t[0]?" on":"")+'" data-vt471-tab="'+t[0]+'" aria-pressed="'+(tab===t[0])+'">'+e(t[1])+(d?" · "+n:"")+'</button>';
      }).join("")+'</div></div>';
    if(!d)return chips+'<section class="hrm48"><div class="panel"><div class="hrm48-empty">Đang tải đơn từ…</div></div></section>';
    var cur=TABS.filter(function(t){return t[0]===tab;})[0]||TABS[0];
    var list=(d.requests||[]).filter(function(r){return cur[2].indexOf(r.type)>=0;});
    var body="";
    if(tab==="explain"){
      body=(window.__vtHrmPanels&&window.__vtHrmPanels.attendance?window.__vtHrmPanels.attendance():"")
        +'<section class="hrm48"><div class="panel"><div class="panel-head"><h3>Đơn giải trình đã gửi</h3>'+pl(list.length+" đơn","grey")+'</div>'+rowsHTML(list)+'</div></section>';
    }else if(tab==="purchase"){
      var kh=khoHTML();
      body='<section class="hrm48"><div class="panel"><div class="panel-head"><h3>'+e(cur[1])+'</h3>'+pl((list.length+(khoRows?khoRows.length:0))+" đơn","grey")+'</div>'
        +(list.length?rowsHTML(list):"")+kh+(!list.length&&!kh?'<div class="hrm48-empty">Chưa có đơn thuộc loại này.</div>':"")
        +'</div></section>';
    }else{
      body='<section class="hrm48"><div class="panel"><div class="panel-head"><h3>'+e(cur[1])+'</h3>'+pl(list.length+" đơn","grey")+'</div>'+rowsHTML(list)+'</div></section>';
    }
    return chips+createForm()+body;
  };
  document.addEventListener("click",function(ev){
    var b=ev.target.closest&&ev.target.closest("[data-vt471-tab]");
    if(!b)return;ev.preventDefault();tab=b.getAttribute("data-vt471-tab");
    if(typeof renderPreservingScroll==="function")renderPreservingScroll();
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
      if(typeof toast==="function")toast("ok","Đã gửi đơn");
      if(window.__vtHrmLoad)window.__vtHrmLoad(true);
    }).catch(function(err){
      if(typeof toast==="function")toast("err",(err&&err.message)||"Chưa thực hiện được, đã báo Admin");
    });
  },true);
  ["hcns","admin","giamdoc"].forEach(function(dept){
    var d=window.DEPTS&&DEPTS[dept];
    if(d&&d.groups)d.groups.forEach(function(g){
      g[1]=g[1].filter(function(it){return it[0]!=="thong-bao-quy-dinh";});
    });
    if(window.S){
      delete S[dept+":thong-bao-quy-dinh"];
      if(S[dept+":don-tu"])S[dept+":don-tu"]=Object.assign({},S[dept+":don-tu"],{custom:"vtDonTu5",title:"Đơn từ"});
    }
    if(window.TITLES)delete TITLES[dept+":thong-bao-quy-dinh"];
  });
  if(typeof renderNav==="function")renderNav();
})();
