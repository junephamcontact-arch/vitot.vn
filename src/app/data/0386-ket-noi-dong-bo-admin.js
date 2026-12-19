"use strict";
/* ============================================================
   KẾT NỐI & ĐỒNG BỘ — Admin tự thêm cổng (v1.191226.5)
   Tên nền tảng Admin tự điền · mục đích · bộ phận · địa chỉ API
   · cách gửi khóa · API Key ẩn (không hiện lại sau khi lưu)
   · kiểm tra đọc thử · trạng thái. Giữ giao diện demo, chỉ màn
   cai-dat-ket-noi của Admin/Giám đốc có dữ liệu thật; các màn
   khác vẫn trống chưa kết nối như lớp 0385.
   ============================================================ */
(function(){
  var data=null, loading=false, loadErr="", formOpen=false, editingId="",
      busy="", confirmDeleteId="", formMsg="", formMsgKind="",
      draftScan=null, draftSelected=[], draftKeepData=true, lastAutoScanKey="", advancedOpen=false, detectedDraft=null;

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
    var cls=c.status==="Đang chạy"?"ok"
      :(c.status==="Lỗi kết nối"||c.status.indexOf("Mất quyền")===0)?"err"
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

  function scopeCapableType(type){
    return type==="pancake-pos"||type==="pancake-inbox"||type==="api"||type==="khac";
  }
  function scopeWord(type){
    return type==="pancake-pos"?"shop":type==="pancake-inbox"?"trang":"tài khoản";
  }
  function scopeListHTML(scopes,selectedIds,word,disabled,nameAttr){
    var selected={};
    (selectedIds||[]).forEach(function(id){selected[String(id)]=true;});
    if(!scopes||!scopes.length){
      return '<p class="vt-conn-note">Chưa quét thấy '+esc(word)+' nào. Nhập API Key rồi bấm Quét, app không tự kết nối tất cả.</p>';
    }
    return '<div class="vt-conn-scopes">'+scopes.map(function(x){
      var lost=x.permission&&x.permission!=="ok";
      return '<label class="vt-conn-scope'+(lost?" lost":"")+'">'
        +'<input type="checkbox" '+nameAttr+' value="'+esc(x.id)+'"'
        +(selected[String(x.id)]?" checked":"")+((disabled||lost)?" disabled":"")+'>'
        +'<span><b>'+esc(x.name)+'</b><small>ID '+esc(x.id)
        +(x.detail?" · "+esc(x.detail):"")
        +(lost?" · Mất quyền — đã ngừng đồng bộ":"")+'</small></span></label>';
    }).join("")+'</div>';
  }
  function keepDataHTML(id,value){
    return '<div class="field vt-conn-wide"><label for="'+id+'">Khi bỏ chọn shop/tài khoản</label>'
      +'<select id="'+id+'"><option value="keep"'+(value!==false?" selected":"")
      +'>Ngắt đồng bộ, giữ dữ liệu cũ</option><option value="delete"'
      +(value===false?" selected":"")+'>Ngắt đồng bộ và xóa dữ liệu đã đồng bộ của mục bỏ chọn</option></select></div>';
  }
  function draftScopeHTML(v){
    if(!scopeCapableType(v.type))return "";
    var word=scopeWord(v.type);
    var scopes=draftScan&&draftScan.scopes?draftScan.scopes:(v.scopes||[]);
    var msg=draftScan?draftScan.message:(v.scopeScan?v.scopeScan.message:"");
    return '<div class="field vt-conn-wide vt-conn-scope-panel">'
      +'<label>Chọn '+esc(word)+' kết nối *</label>'
      +'<p class="vt-conn-note">Sau khi nhập API Key, app tự quét '+esc(word)
      +' khóa có quyền. Admin tick đúng mục cần dùng; chỉ mục đã tick mới đồng bộ, app không tự chọn tất cả.</p>'
      +(detectedDraft?'<p class="vt-conn-note">Đã tự nhận: <b>'+esc(detectedDraft.typeLabel)+'</b> · '+esc(detectedDraft.address)+' · '+esc(detectedDraft.authLabel)+'</p>':"")
      +(msg?'<p class="vt-conn-note"><b>'+esc(msg)+'</b></p>':"")
      +scopeListHTML(scopes,draftSelected,word,!canEdit(),'data-draft-scope="1"')
      +'<div class="vt-conn-actions"><button type="button" class="btn gray sm" id="vtConnScanDraft"'
      +(busy?" disabled":"")+'>'+ic("refresh","sm")
      +'<span class="btn-label">Quét '+esc(word)+'</span></button>'
      +'<span class="vt-conn-note">Đã chọn '+draftSelected.length+' / '+scopes.length+' '+esc(word)+'</span></div>'
      +'</div>';
  }
  function formHTML(){
    var c=editingId&&data?data.connections.filter(function(x){return x.id===editingId;})[0]:null;
    var v=c||{type:"pancake-pos",name:"",purpose:"",dept:"Toàn hệ thống",address:"",
      authType:"x-api-key",headerName:"X-Api-Key",enabled:true,note:"",hasSecret:false};
    return '<section class="panel vt-conn-form-panel"><div class="panel-head">'
      +'<span class="chip">'+ic("globe")+'</span><h3>'
      +(c?"Sửa kết nối":"Thêm kết nối")+'</h3></div>'
      +'<p class="vt-conn-note">Chỉ cần dán API Key. App tự nhận nền tảng, địa chỉ và cách gửi khóa, rồi quét shop để bạn tick chọn.</p>'
      +(formMsg?'<div class="ov-'+(formMsgKind==="err"?"err":"ok")+' on" role="alert">'+esc(formMsg)+'</div>':"")
      +'<form id="vtConnForm" autocomplete="off"><div class="vt-conn-grid">'
      +'<div class="field vt-conn-wide"><label for="vtConnName">Tên nền tảng (không bắt buộc)</label>'
      +'<input id="vtConnName" type="text" maxlength="80" placeholder="Để trống, app tự đặt tên" value="'+esc(v.name)+'"></div>'
      +'<div class="field vt-conn-wide"><label for="vtConnSecret">API Key'+(c?" (để trống = giữ khóa cũ)":"")+'</label>'
      +'<input id="vtConnSecret" type="password" autocomplete="new-password" maxlength="2000" placeholder="'
      +(c&&v.hasSecret?"Đã lưu mã hóa — không hiện lại":"Dán API Key tại đây")+'"></div>'
      +draftScopeHTML(v)
      +'</div>'
      +'<details class="vt-conn-advanced" id="vtConnAdvanced"'+(advancedOpen?" open":"")+'>'
      +'<summary>Nâng cao</summary><div class="vt-conn-grid">'
      +'<div class="field"><label for="vtConnType">Loại kết nối</label><select id="vtConnType">'
      +options(data?data.types:{api:"API HTTPS"},v.type)+'</select></div>'
      +'<div class="field"><label for="vtConnDept">Bộ phận</label><select id="vtConnDept">'
      +deptOptions(v.dept)+'</select></div>'
      +'<div class="field vt-conn-wide"><label for="vtConnPurpose">Mục đích</label>'
      +'<input id="vtConnPurpose" type="text" maxlength="240" value="'+esc(v.purpose)+'"></div>'
      +'<div class="field vt-conn-wide"><label for="vtConnAddress">Địa chỉ API</label>'
      +'<input id="vtConnAddress" type="text" maxlength="600" placeholder="https://…" value="'+esc(v.address)+'"></div>'
      +'<div class="field"><label for="vtConnAuth">Cách gửi khóa</label><select id="vtConnAuth">'
      +options(data?data.authTypes:{none:"Không gửi khóa"},v.authType)+'</select></div>'
      +'<div class="field" id="vtConnHeaderWrap"><label for="vtConnHeader">Tên header chứa khóa</label>'
      +'<input id="vtConnHeader" type="text" maxlength="60" placeholder="X-Api-Key" value="'+esc(v.headerName||"X-Api-Key")+'"></div>'
      +'<div class="field vt-conn-wide"><label for="vtConnNote">Ghi chú</label>'
      +'<input id="vtConnNote" type="text" maxlength="300" value="'+esc(v.note||"")+'"></div>'
      +(c&&v.hasSecret?'<label class="vt-conn-check"><input id="vtConnClearSecret" type="checkbox"> Xóa API Key đã lưu</label>':"")
      +'<label class="vt-conn-check"><input id="vtConnEnabled" type="checkbox"'+(v.enabled?" checked":"")+'> Bật cổng này</label>'
      +keepDataHTML("vtConnKeepData",draftKeepData)
      +'</div></details>'
      +'<div class="vt-conn-actions">'
      +'<button type="submit" class="btn primary"'+(busy?" disabled":"")+'>'+ic("check","sm")+'<span class="btn-label">'
      +(busy==="save"?"Đang kết nối…":c?"Lưu thay đổi":"Kết nối")+'</span></button>'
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

    var scopeSection="";
    if(c.scopeKind){
      var selectedNames=(c.scopes||[]).filter(function(x){return x.selected;})
        .map(function(x){return x.name;});
      scopeSection='<div class="vt-conn-card-scopes"><div class="vt-conn-scope-head"><b>'
        +esc(c.scopeLabel.charAt(0).toUpperCase()+c.scopeLabel.slice(1))+' đồng bộ: '
        +c.selectedScopeCount+' / '+((c.scopes||[]).length)+'</b>'
        +(c.scopeScan?'<small>Quét quyền: '+esc(fmtTime(c.scopeScan.at))+' · '+esc(c.scopeScan.message)+'</small>'
          :'<small>Chưa quét quyền</small>')+'</div>'
        +(selectedNames.length?'<p class="vt-conn-note">Chỉ đồng bộ: '+esc(selectedNames.join(", "))+'</p>'
          :'<p class="vt-conn-note"><b>Chưa chọn '+esc(c.scopeLabel)+' nào — chưa đồng bộ mục nào.</b></p>')
        +(c.lastSync?'<p class="vt-conn-note vt-conn-sync'+(c.lastSync.ok?" ok":" err")+'"><b>'
          +esc(c.lastSync.message)+'</b> · '+esc(fmtTime(c.lastSync.at))
          +((c.lastSync.shops||[]).length?' · '+c.lastSync.shops.map(function(x){
              return esc(x.name)+": "+(x.ok?("đơn đọc được "+(x.ordersTotal!=null?x.ordersTotal:x.ordersSample)
                +" · sản phẩm/nhóm "+(x.productsTotal!=null?x.productsTotal:x.productsSample))
                :"lỗi "+esc(x.error||""));}).join(" · "):"")+'</p>':"")
        +(canEdit()
          ?scopeListHTML(c.scopes,c.selectedScopeIds,c.scopeLabel,false,'data-card-scope="'+esc(c.id)+'"')
           +'<div class="vt-conn-scope-foot">'+keepDataHTML("vtKeepData-"+c.id,c.keepDataOnUnselect)
           +'<div class="vt-conn-actions"><button type="button" class="btn gray sm" data-conn-scan="'+esc(c.id)+'"'
           +(busy?" disabled":"")+'>Quét lại quyền</button>'
           +'<button type="button" class="btn primary sm" data-conn-scopes-save="'+esc(c.id)+'"'
           +(busy?" disabled":"")+'>Lưu lựa chọn '+esc(c.scopeLabel)+'</button></div></div>'
          :"")
        +'</div>';
    }
    return '<article class="panel vt-conn-card"><div class="panel-head vt-conn-card-head">'
      +'<span class="chip">'+ic("globe")+'</span><h3>'+esc(c.name)+'</h3>'
      +statusPill(c)
      +'<span class="vt-conn-head-meta">'+esc(c.typeLabel)+' · '+esc(c.dept)
      +(c.lastSync?' · Đồng bộ: '+esc(fmtTime(c.lastSync.at)):'')+'</span></div>'
      +'<div class="vt-conn-body"><dl class="vt-conn-meta">'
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
      +'</dl>'+(scopeSection||'<div></div>')+'</div>'+actions+'</article>';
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
          +(canEdit()?"Bấm Thêm kết nối, dán API Key là app tự nhận nền tảng.":"Admin chưa thêm cổng kết nối nào.")
          +'</p></div></section>';
      body+=auditHTML();
      if(data&&data.storage)body+='<p class="vt-conn-note">'+esc(data.storage)+'</p>';
    }
    content.innerHTML=head+body;
    bind();
  }
  function readForm(){
    var selected=Array.prototype.map.call(
      content.querySelectorAll("[data-draft-scope]:checked"),
      function(x){return x.value;});
    var base={
      name:$("vtConnName").value.trim(),
      secret:$("vtConnSecret").value,
      selectedScopeIds:selected,
      keepDataOnUnselect:!$("vtConnKeepData")||$("vtConnKeepData").value!=="delete"
    };
    if(!advancedOpen){
      base.autoDetect=true;
      return base;
    }
    var auth=$("vtConnAuth").value;
    return Object.assign(base,{
      autoDetect:false,
      type:$("vtConnType").value,
      purpose:$("vtConnPurpose").value.trim(),
      dept:$("vtConnDept").value,
      address:$("vtConnAddress").value.trim(),
      authType:auth,
      headerName:auth==="api-key"?$("vtConnHeader").value.trim():"",
      clearSecret:!!($("vtConnClearSecret")&&$("vtConnClearSecret").checked),
      enabled:$("vtConnEnabled").checked,
      note:$("vtConnNote").value.trim()
    });
  }
  function syncHeaderField(){
    var wrap=$("vtConnHeaderWrap"),auth=$("vtConnAuth");
    if(wrap&&auth)wrap.style.display=auth.value==="api-key"?"":"none";
  }

  function restoreForm(payload){
    var map={vtConnType:"type",vtConnName:"name",vtConnPurpose:"purpose",
      vtConnDept:"dept",vtConnAddress:"address",vtConnAuth:"authType",
      vtConnHeader:"headerName",vtConnSecret:"secret",vtConnNote:"note"};
    Object.keys(map).forEach(function(id){
      var el=$(id); if(el&&payload[map[id]]!=null)el.value=payload[map[id]];
    });
    var en=$("vtConnEnabled"); if(en)en.checked=!!payload.enabled;
    syncHeaderField();
  }
  function runDraftScan(payload,auto){
    // Form rút gọn gửi autoDetect và KHÔNG có payload.type: vẫn phải quét.
    // (Bản .3 chặn tại đây nên bấm Quét shop không có phản ứng gì.)
    if(!payload.autoDetect&&!scopeCapableType(payload.type))return;
    if(editingId&&!payload.secret&&!payload.clearSecret){
      busy="scan"; formMsg="Đang quét quyền bằng khóa đã lưu…"; formMsgKind="ok"; paint(); restoreForm(payload);
      api("/api/connections/"+editingId+"/scan",{method:"POST",body:{}})
        .then(function(r){
          data=r; busy="";
          var c=r.connection||{};
          draftScan=r.scan||c.scopeScan;
          if(draftScan&&!draftScan.scopes)draftScan.scopes=c.scopes||[];
          draftSelected=(payload.selectedScopeIds||[]).filter(function(id){
            return (c.scopes||[]).some(function(x){return String(x.id)===String(id)&&x.permission==="ok";});
          });
          formMsg=(r.scan&&r.scan.message)||"Đã quét quyền.";
          formMsgKind=r.scan&&r.scan.ok?"ok":"err"; formOpen=true; paint(); restoreForm(payload);
        })
        .catch(function(e){
          busy=""; formMsg=e.message; formMsgKind="err"; formOpen=true; paint(); restoreForm(payload);
        });
      return;
    }
    if(!payload.secret){
      if(!auto){
        formMsg="Nhập API Key trước, app sẽ quét shop/tài khoản khóa có quyền.";
        formMsgKind="err"; paint(); restoreForm(payload);
      }
      return;
    }
    busy="scan"; formMsg="Đang quét shop/tài khoản API Key có quyền…";
    formMsgKind="ok"; paint(); restoreForm(payload);
    api("/api/connections/scan-draft",{method:"POST",body:payload})
      .then(function(r){
        busy=""; draftScan=r.scan; detectedDraft=r.detected||detectedDraft;
        draftSelected=(payload.selectedScopeIds||[]).filter(function(id){
          return ((r.scan&&r.scan.scopes)||[]).some(function(x){
            return String(x.id)===String(id);
          });
        });
        formMsg=r.scan.message; formMsgKind=r.scan.ok?"ok":"err";
        formOpen=true; paint(); restoreForm(payload);
      })
      .catch(function(e){
        busy=""; formMsg=e.message; formMsgKind="err";
        formOpen=true; paint(); restoreForm(payload);
      });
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
    draftScan=null; draftSelected=[]; draftKeepData=true; lastAutoScanKey=""; advancedOpen=false; detectedDraft=null;
    formMsg=""; paint();
    if(msg&&typeof toast==="function")toast("ok",msg);
  }
  function bind(){
    var add=$("vtConnAdd");
    if(add)add.addEventListener("click",function(){
      formOpen=true; editingId=""; formMsg=""; draftScan=null; draftSelected=[]; draftKeepData=true; lastAutoScanKey=""; advancedOpen=false; detectedDraft=null; paint();
      var n=$("vtConnName"); if(n)n.focus({preventScroll:true});
    });
    var reload=$("vtConnReload");
    if(reload)reload.addEventListener("click",function(){load(true);});
    var cancel=$("vtConnCancel");
    if(cancel)cancel.addEventListener("click",function(){
      formOpen=false; editingId=""; formMsg=""; draftScan=null; draftSelected=[]; advancedOpen=false; detectedDraft=null; paint();
    });
    var auth=$("vtConnAuth");
    if(auth){syncHeaderField();auth.addEventListener("change",syncHeaderField);}
    var adv=$("vtConnAdvanced");
    if(adv)adv.addEventListener("toggle",function(){advancedOpen=adv.open;});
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
          if(r.scan){draftScan=r.scan;detectedDraft=r.detected||detectedDraft; detectedDraft=r.detected||detectedDraft;draftSelected=(payload.selectedScopeIds||[]).filter(function(id){
            return (r.scan.scopes||[]).some(function(x){return String(x.id)===String(id);});});}
          formOpen=true; paint(); restoreForm(payload);
        })
        .catch(function(e){
          busy=""; formMsg=e.message; formMsgKind="err"; formOpen=true; paint(); restoreForm(payload);
        });
    });
    var scanDraft=$("vtConnScanDraft");
    if(scanDraft)scanDraft.addEventListener("click",function(){runDraftScan(readForm(),false);});
    var secretEl=$("vtConnSecret");
    if(secretEl)secretEl.addEventListener("change",function(){
      var payload=readForm();
      var key=[payload.autoDetect,payload.type,payload.address,payload.authType,payload.headerName,payload.secret].join("|");
      if(payload.secret&&key!==lastAutoScanKey){lastAutoScanKey=key;runDraftScan(payload,true);}
    });
    content.querySelectorAll("[data-draft-scope]").forEach(function(box){
      box.addEventListener("change",function(){
        draftSelected=Array.prototype.map.call(
          content.querySelectorAll("[data-draft-scope]:checked"),
          function(x){return x.value;});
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
        busy=""; formMsg=err.message; formMsgKind="err"; formOpen=true; paint(); restoreForm(payload);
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
        var ec=data.connections.filter(function(x){return x.id===editingId;})[0]||{};
        draftScan=ec.scopeScan?Object.assign({},ec.scopeScan,{scopes:ec.scopes||[]}):null;
        draftSelected=(ec.selectedScopeIds||[]).slice();
        draftKeepData=ec.keepDataOnUnselect!==false; lastAutoScanKey="";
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
    content.querySelectorAll("[data-conn-scan]").forEach(function(btn){
      btn.addEventListener("click",function(){
        busy="scan"; paint();
        api("/api/connections/"+btn.getAttribute("data-conn-scan")+"/scan",
          {method:"POST",body:{}})
          .then(function(r){refreshFrom(r,r.scan.message);})
          .catch(function(e){busy="";paint();toast("err",e.message);});
      });
    });
    content.querySelectorAll("[data-conn-scopes-save]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var id=btn.getAttribute("data-conn-scopes-save");
        var selected=Array.prototype.map.call(
          content.querySelectorAll('[data-card-scope="'+id+'"]:checked'),
          function(x){return x.value;});
        var keepEl=$("vtKeepData-"+id);
        busy="scopes"; paint();
        api("/api/connections/"+id+"/scopes",{method:"POST",body:{
          selectedScopeIds:selected,
          keepDataOnUnselect:!keepEl||keepEl.value!=="delete"
        }})
          .then(function(r){
            refreshFrom(r,"Đã lưu lựa chọn. Chỉ mục đã tick mới đồng bộ.");
          })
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
