"use strict";
/* ============================================================
   KẾT NỐI & ĐỒNG BỘ — Admin tự thêm cổng (v1.191226.2)
   Tên nền tảng Admin tự điền · mục đích · bộ phận · địa chỉ API
   · cách gửi khóa · API Key ẩn (không hiện lại sau khi lưu)
   · kiểm tra đọc thử · trạng thái. Giữ giao diện demo, chỉ màn
   cai-dat-ket-noi của Admin/Giám đốc có dữ liệu thật; các màn
   khác vẫn trống chưa kết nối như lớp 0385.
   ============================================================ */
(function(){
  var data=null, loading=false, loadErr="", formOpen=false, editingId="",
      busy="", confirmDeleteId="", formMsg="", formMsgKind="";

  function isConnScreen(){
    return (state.dept==="admin"||state.dept==="giamdoc")
      && state.screen==="cai-dat-ket-noi";
  }
  function canEdit(){ return !!(data&&data.canEdit); }
  function api(path,opts){
    opts=opts||{};
    return fetch(path,{
      method:opts.method||"GET", credentials:"same-origin",
      headers:{"Content-Type":"application/json","X-Vitot-Request":"1"},
      body:opts.body==null?undefined:JSON.stringify(opts.body)
    }).then(function(r){
      return r.json().catch(function(){return {};}).then(function(j){
        if(!r.ok)throw new Error(j.error||"Chưa thực hiện được, đã báo Admin.");
        return j;
      });
    });
  }
  function statusPill(c){
    var cls=c.status==="Đang chạy"?"ok":c.status==="Lỗi kết nối"?"err"
      :c.status==="Đã tắt"?"grey":"warn";
    return '<span class="pill '+cls+'">'+esc(c.status)+'</span>';
  }
  function fmtTime(iso){
    if(!iso)return "Chưa kiểm tra";
    var d=new Date(iso);
    if(isNaN(d))return "—";
    return d.toLocaleString("vi-VN",{hour12:false});
  }
  function options(map,selected){
    return Object.keys(map||{}).map(function(k){
      return '<option value="'+esc(k)+'"'+(k===selected?" selected":"")+'>'
        +esc(map[k])+'</option>';
    }).join("");
  }
  function deptOptions(selected){
    return ((data&&data.departments)||["Toàn hệ thống"]).map(function(d){
      return '<option value="'+esc(d)+'"'+(d===selected?" selected":"")+'>'
        +esc(d)+'</option>';
    }).join("");
  }
  function formHTML(){
    var c=editingId&&data?data.connections.filter(function(x){return x.id===editingId;})[0]:null;
    var v=c||{type:"api",name:"",purpose:"",dept:"Toàn hệ thống",address:"",
      authType:"bearer",headerName:"X-Api-Key",enabled:true,note:"",hasSecret:false};
    return '<section class="panel vt-conn-form-panel"><div class="panel-head">'
      +'<span class="chip">'+ic("globe")+'</span><h3>'
      +(c?"Sửa cổng kết nối":"Thêm kết nối")+'</h3></div>'
      +'<p class="vt-conn-note">Admin tự điền tên nền tảng. API Key chỉ gửi lên máy chủ một lần, lưu mã hóa phía máy chủ và không hiện lại sau khi lưu.</p>'
      +(formMsg?'<div class="ov-'+(formMsgKind==="err"?"err":"ok")+' on" role="alert">'+esc(formMsg)+'</div>':"")
      +'<form id="vtConnForm" autocomplete="off"><div class="vt-conn-grid">'
      +'<div class="field"><label for="vtConnType">Loại kết nối</label><select id="vtConnType">'
      +options(data?data.types:{api:"API HTTPS"},v.type)+'</select></div>'
      +'<div class="field"><label for="vtConnName">Tên nền tảng *</label>'
      +'<input id="vtConnName" type="text" maxlength="80" placeholder="Ví dụ: Pancake POS — VITOT FOOD" value="'+esc(v.name)+'"></div>'
      +'<div class="field"><label for="vtConnPurpose">Mục đích *</label>'
      +'<input id="vtConnPurpose" type="text" maxlength="240" placeholder="Ví dụ: Đọc đơn hàng cho Vận đơn/Ship" value="'+esc(v.purpose)+'"></div>'
      +'<div class="field"><label for="vtConnDept">Bộ phận</label><select id="vtConnDept">'
      +deptOptions(v.dept)+'</select></div>'
      +'<div class="field vt-conn-wide"><label for="vtConnAddress">Địa chỉ API *</label>'
      +'<input id="vtConnAddress" type="text" maxlength="600" placeholder="https://… (Neon/PostgreSQL: postgresql://…)" value="'+esc(v.address)+'"></div>'
      +'<div class="field"><label for="vtConnAuth">Cách gửi khóa</label><select id="vtConnAuth">'
      +options(data?data.authTypes:{none:"Không gửi khóa"},v.authType)+'</select></div>'
      +'<div class="field" id="vtConnHeaderWrap"><label for="vtConnHeader">Tên header chứa khóa</label>'
      +'<input id="vtConnHeader" type="text" maxlength="60" placeholder="X-Api-Key" value="'+esc(v.headerName||"X-Api-Key")+'"></div>'
      +'<div class="field vt-conn-wide"><label for="vtConnSecret">API Key '+(c?"(để trống = giữ khóa cũ)":"")+'</label>'
      +'<input id="vtConnSecret" type="password" autocomplete="new-password" maxlength="2000" placeholder="'
      +(c&&v.hasSecret?"Đã lưu mã hóa — không hiện lại":"Nhập API Key (ẩn khi gõ)")+'">'
      +(c&&v.hasSecret?'<label class="vt-conn-check"><input id="vtConnClearSecret" type="checkbox"> Xóa API Key đã lưu</label>':"")
      +'</div>'
      +'<div class="field vt-conn-wide"><label for="vtConnNote">Ghi chú</label>'
      +'<input id="vtConnNote" type="text" maxlength="300" placeholder="Ghi chú nội bộ (không ghi khóa tại đây)" value="'+esc(v.note||"")+'"></div>'
      +'<label class="vt-conn-check"><input id="vtConnEnabled" type="checkbox"'+(v.enabled?" checked":"")+'> Bật cổng này</label>'
      +'</div><div class="vt-conn-actions">'
      +'<button type="button" class="btn gray" id="vtConnTestDraft"'+(busy?" disabled":"")+'>'+ic("refresh","sm")+'<span class="btn-label">Kiểm tra đọc thử</span></button>'
      +'<button type="submit" class="btn primary"'+(busy?" disabled":"")+'>'+ic("check","sm")+'<span class="btn-label">'
      +(busy==="save"?"Đang lưu…":c?"Lưu thay đổi":"Thêm kết nối")+'</span></button>'
      +'<button type="button" class="btn plain" id="vtConnCancel">Hủy</button>'
      +'</div></form></section>';
  }
  function cardHTML(c){
    var actions="";
    if(canEdit()){
      actions='<div class="vt-conn-actions">'
        +'<button type="button" class="btn gray sm" data-conn-test="'+esc(c.id)+'"'+(busy?" disabled":"")+'>Kiểm tra đọc thử</button>'
        +'<button type="button" class="btn gray sm" data-conn-edit="'+esc(c.id)+'">Sửa</button>'
        +'<button type="button" class="btn gray sm" data-conn-toggle="'+esc(c.id)+'">'+(c.enabled?"Tắt":"Bật")+'</button>'
        +(confirmDeleteId===c.id
          ?'<button type="button" class="btn danger sm" data-conn-delete-confirm="'+esc(c.id)+'">Xác nhận xóa</button>'
           +'<button type="button" class="btn plain sm" data-conn-delete-cancel="1">Không xóa</button>'
          :'<button type="button" class="btn danger-tinted sm" data-conn-delete="'+esc(c.id)+'">Xóa</button>')
        +'</div>';
    }
    return '<article class="panel vt-conn-card"><div class="panel-head">'
      +'<span class="chip">'+ic("globe")+'</span><h3>'+esc(c.name)+'</h3>'
      +statusPill(c)+'</div>'
      +'<dl class="vt-conn-meta">'
      +'<div><dt>Loại</dt><dd>'+esc(c.typeLabel)+'</dd></div>'
      +'<div><dt>Mục đích</dt><dd>'+esc(c.purpose)+'</dd></div>'
      +'<div><dt>Bộ phận</dt><dd>'+esc(c.dept)+'</dd></div>'
      +'<div><dt>Địa chỉ API</dt><dd class="vt-conn-addr">'+esc(c.address)+'</dd></div>'
      +'<div><dt>Cách gửi khóa</dt><dd>'+esc(c.authLabel)
      +(c.headerName?" ("+esc(c.headerName)+")":"")+'</dd></div>'
      +'<div><dt>API Key</dt><dd>'+(c.hasSecret?"Đã lưu mã hóa · không hiện lại":"Chưa có khóa")+'</dd></div>'
      +'<div><dt>Kiểm tra gần nhất</dt><dd>'+esc(fmtTime(c.lastTest&&c.lastTest.at))
      +(c.lastTest?" · "+esc(c.lastTest.message):"")+'</dd></div>'
      +(c.note?'<div><dt>Ghi chú</dt><dd>'+esc(c.note)+'</dd></div>':"")
      +'</dl>'+actions+'</article>';
  }
  function auditHTML(){
    var rows=(data&&data.audit)||[];
    var body=rows.length?rows.map(function(a){
      return '<div class="vt-conn-audit-row"><div><b>'+esc(a.action)
        +(a.name?" · "+esc(a.name):"")+'</b><p>'+esc(a.detail)+'</p></div>'
        +'<small>'+esc(fmtTime(a.at))+'<br>'+esc(a.actor)+'</small></div>';
    }).join("")
      :'<div class="empty vt-empty-state"><b>Chưa có nhật ký</b><p>Thêm, sửa, kiểm tra, bật/tắt và xóa cổng sẽ ghi tại đây.</p></div>';
    return '<section class="panel"><div class="panel-head"><span class="chip">'
      +ic("history")+'</span><h3>Nhật ký kết nối</h3></div>'+body+'</section>';
  }
  function paint(){
    if(!isConnScreen())return;
    var head='<div class="page-head"><div><div class="crumb"><b>Cài đặt</b> › Kết nối &amp; đồng bộ</div>'
      +'<h1>Kết nối &amp; đồng bộ</h1><div class="sub">Cổng kết nối Admin tự thêm · khóa lưu mã hóa phía máy chủ</div></div>'
      +(canEdit()?'<button type="button" class="btn primary" id="vtConnAdd">'+ic("plus","sm")
        +'<span class="btn-label">Thêm kết nối</span></button>':"")
      +'</div>';
    var body="";
    if(loading&&!data){
      body='<section class="panel"><div class="empty vt-empty-state"><b>Đang tải cổng kết nối…</b></div></section>';
    }else if(loadErr&&!data){
      body='<section class="panel"><div class="empty vt-empty-state"><b>Chưa tải được cổng kết nối</b><p>'
        +esc(loadErr)+'</p><button type="button" class="btn gray sm" id="vtConnReload">Thử lại</button></div></section>';
    }else{
      if(!canEdit())body+='<p class="admin-note"><b>Giám đốc xem tổng quan:</b> chỉ Admin mới thêm/sửa cổng và khóa kết nối.</p>';
      if(formOpen&&canEdit())body+=formHTML();
      var list=(data&&data.connections)||[];
      body+=list.length?'<div class="vt-conn-list">'+list.map(cardHTML).join("")+'</div>'
        :'<section class="panel"><div class="empty vt-empty-state"><span class="chip grey">'+ic("globe")
          +'</span><b>Chưa có cổng kết nối</b><p>'
          +(canEdit()?"Bấm Thêm kết nối để Admin tự điền nền tảng đầu tiên.":"Admin chưa thêm cổng kết nối nào.")
          +'</p></div></section>';
      body+=auditHTML();
      if(data&&data.storage)body+='<p class="vt-conn-note">'+esc(data.storage)+'</p>';
    }
    content.innerHTML=head+body;
    bind();
  }
  function readForm(){
    var auth=$("vtConnAuth").value;
    return {
      type:$("vtConnType").value,
      name:$("vtConnName").value.trim(),
      purpose:$("vtConnPurpose").value.trim(),
      dept:$("vtConnDept").value,
      address:$("vtConnAddress").value.trim(),
      authType:auth,
      headerName:auth==="api-key"?$("vtConnHeader").value.trim():"",
      secret:$("vtConnSecret").value,
      clearSecret:!!($("vtConnClearSecret")&&$("vtConnClearSecret").checked),
      enabled:$("vtConnEnabled").checked,
      note:$("vtConnNote").value.trim()
    };
  }
  function syncHeaderField(){
    var wrap=$("vtConnHeaderWrap"),auth=$("vtConnAuth");
    if(wrap&&auth)wrap.style.display=auth.value==="api-key"?"":"none";
  }
  function load(force){
    if(loading)return;
    if(data&&!force){paint();return;}
    loading=true; loadErr=""; paint();
    api("/api/connections").then(function(r){
      data=r; loading=false; paint();
    }).catch(function(e){
      loading=false; loadErr=e.message; paint();
    });
  }
  function refreshFrom(r,msg){
    data=r; busy=""; formOpen=false; editingId=""; confirmDeleteId="";
    formMsg=""; paint();
    if(msg&&typeof toast==="function")toast("ok",msg);
  }
  function bind(){
    var add=$("vtConnAdd");
    if(add)add.addEventListener("click",function(){
      formOpen=true; editingId=""; formMsg=""; paint();
      var n=$("vtConnName"); if(n)n.focus({preventScroll:true});
    });
    var reload=$("vtConnReload");
    if(reload)reload.addEventListener("click",function(){load(true);});
    var cancel=$("vtConnCancel");
    if(cancel)cancel.addEventListener("click",function(){
      formOpen=false; editingId=""; formMsg=""; paint();
    });
    var auth=$("vtConnAuth");
    if(auth){syncHeaderField();auth.addEventListener("change",syncHeaderField);}
    var testDraft=$("vtConnTestDraft");
    if(testDraft)testDraft.addEventListener("click",function(){
      var payload=readForm();
      if(editingId&&!payload.secret&&!payload.clearSecret){
        formMsg="Sửa cổng đã lưu: bấm Kiểm tra đọc thử ở thẻ cổng để dùng khóa đã lưu, hoặc nhập API Key mới tại đây.";
        formMsgKind="err"; paint(); return;
      }
      busy="test"; formMsg="Đang kiểm tra đọc thử…"; formMsgKind="ok"; paint();
      api("/api/connections/test-draft",{method:"POST",body:payload})
        .then(function(r){
          busy=""; formMsg=r.result.message; formMsgKind=r.result.ok?"ok":"err";
          formOpen=true; paint();
          var s=$("vtConnSecret"); if(s)s.value=payload.secret;
        })
        .catch(function(e){
          busy=""; formMsg=e.message; formMsgKind="err"; formOpen=true; paint();
          var s=$("vtConnSecret"); if(s)s.value=payload.secret;
        });
    });
    var form=$("vtConnForm");
    if(form)form.addEventListener("submit",function(e){
      e.preventDefault();
      var payload=readForm(); payload.test=true;
      busy="save"; formMsg=""; paint();
      var req=editingId
        ?api("/api/connections/"+editingId,{method:"PUT",body:payload})
        :api("/api/connections",{method:"POST",body:payload});
      req.then(function(r){
        refreshFrom(r,editingId?"Đã lưu cổng kết nối.":"Đã thêm cổng kết nối.");
      }).catch(function(err){
        busy=""; formMsg=err.message; formMsgKind="err"; formOpen=true; paint();
        var s=$("vtConnSecret"); if(s)s.value=payload.secret;
      });
    });
    content.querySelectorAll("[data-conn-test]").forEach(function(btn){
      btn.addEventListener("click",function(){
        busy="test"; paint();
        api("/api/connections/"+btn.getAttribute("data-conn-test")+"/test",
          {method:"POST",body:{}})
          .then(function(r){refreshFrom(r,r.result.message);})
          .catch(function(e){busy="";paint();toast("err",e.message);});
      });
    });
    content.querySelectorAll("[data-conn-edit]").forEach(function(btn){
      btn.addEventListener("click",function(){
        editingId=btn.getAttribute("data-conn-edit");
        formOpen=true; formMsg=""; paint();
        var n=$("vtConnName"); if(n)n.focus({preventScroll:true});
      });
    });
    content.querySelectorAll("[data-conn-toggle]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var id=btn.getAttribute("data-conn-toggle");
        var c=data.connections.filter(function(x){return x.id===id;})[0];
        busy="toggle"; paint();
        api("/api/connections/"+id+"/toggle",
          {method:"POST",body:{enabled:!(c&&c.enabled)}})
          .then(function(r){refreshFrom(r,c&&c.enabled?"Đã tắt cổng kết nối.":"Đã bật cổng kết nối.");})
          .catch(function(e){busy="";paint();toast("err",e.message);});
      });
    });
    content.querySelectorAll("[data-conn-delete]").forEach(function(btn){
      btn.addEventListener("click",function(){
        confirmDeleteId=btn.getAttribute("data-conn-delete"); paint();
      });
    });
    content.querySelectorAll("[data-conn-delete-cancel]").forEach(function(btn){
      btn.addEventListener("click",function(){confirmDeleteId="";paint();});
    });
    content.querySelectorAll("[data-conn-delete-confirm]").forEach(function(btn){
      btn.addEventListener("click",function(){
        busy="delete"; paint();
        api("/api/connections/"+btn.getAttribute("data-conn-delete-confirm"),
          {method:"DELETE",body:{confirm:true}})
          .then(function(r){refreshFrom(r,"Đã xóa cổng kết nối.");})
          .catch(function(e){busy="";paint();toast("err",e.message);});
      });
    });
  }

  var origRenderScreen=renderScreen;
  renderScreen=function(opts){
    var out=origRenderScreen(opts);
    if(isConnScreen())load(false);
    return out;
  };
  window.renderScreen=renderScreen;
})();
