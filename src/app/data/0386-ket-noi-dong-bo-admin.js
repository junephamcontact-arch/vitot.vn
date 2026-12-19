"use strict";
/* ============================================================
   KẾT NỐI & ĐỒNG BỘ — Admin tự thêm cổng (v1.191226.6)
   Tên nền tảng Admin tự điền · mục đích · bộ phận · địa chỉ API
   · cách gửi khóa · API Key ẩn (không hiện lại sau khi lưu)
   · kiểm tra đọc thử · trạng thái. Giữ giao diện demo, chỉ màn
   cai-dat-ket-noi của Admin/Giám đốc có dữ liệu thật; các màn
   khác vẫn trống chưa kết nối như lớp 0385.
   ============================================================ */
(function(){
  var data=null, loading=false, loadErr="", formOpen=false, editingId="",
      busy="", confirmDeleteId="", formMsg="", formMsgKind="",
      draftScan=null, draftSelected=[], draftKeepData=true, lastAutoScanKey="", advancedOpen=false, detectedDraft=null, formPlatform="pancake-pos", runMsg="", runMsgKind="",
      dbView=null, dbForm=null, dbConfirmDelete="", dbMsg="", dbMsgKind="";
  /* Loading Vitot từng nguồn (0387): bước hiện tại, lỗi + Thử lại,
     xong ở lại đúng màn đang thao tác. */
  function loadTask(title,steps){
    if(window.vitotLoading&&window.vitotLoading.task)
      return window.vitotLoading.task(title,steps);
    return {step:function(){},done:function(){},error:function(){},close:function(){}};
  }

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

  var PLATFORMS=[
    ["pancake-pos","Pancake POS","API Key → quét shop"],
    ["pancake-inbox","Pancake Inbox","Tên + khóa → trang"],
    ["neon","Neon","Tên + chuỗi kết nối → tất cả bảng"],
    ["google-sheets","Google Sheets","Link + tab"],
    ["google-drive","Google Drive","Thư mục Drive"],
    ["shopee","Shopee","Tên + khóa → shop"],
    ["khac","Khác","Tên + khóa"]
  ];
  function platformOf(type){
    if(type==="postgres")return "neon";
    if(type==="api"||type==="webhook")return "khac";
    return PLATFORMS.some(function(x){return x[0]===type;})?type:"khac";
  }
  function scopeCapableType(type){ return true; }
  function scopeWord(type){
    return {"pancake-pos":"shop","pancake-inbox":"trang","neon":"bảng",
      "postgres":"bảng","google-sheets":"tab","google-drive":"file/thư mục",
      "shopee":"shop"}[type]||"tài khoản";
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
    return '<div class="field vt-conn-wide"><label for="'+id+'">Khi bỏ chọn mục đã tick</label>'
      +'<select id="'+id+'"><option value="keep"'+(value!==false?" selected":"")
      +'>Ngắt đồng bộ, giữ dữ liệu cũ</option><option value="delete"'
      +(value===false?" selected":"")+'>Ngắt đồng bộ và xóa dữ liệu đã đồng bộ của mục bỏ chọn</option></select></div>';
  }
  function draftScopeHTML(v){
    /* Neon (v1.191226.11): bỏ hoàn toàn chọn/tick bảng — form chỉ
       tên + chuỗi kết nối + Kết nối, tất cả bảng tự kết nối. */
    if(formPlatform==="neon"||v.type==="neon"||v.type==="postgres"){
      var scopes=draftScan&&draftScan.scopes?draftScan.scopes:(v.scopes||[]);
      var msg=draftScan?draftScan.message:(v.scopeScan?v.scopeScan.message:"");
      return '<div class="field vt-conn-wide vt-conn-scope-panel">'
        +'<label>Tất cả bảng tự kết nối</label>'
        +'<p class="vt-conn-note">Không chọn bảng: app kết nối <b>tất cả database/schema/bảng</b> '
        +'chuỗi kết nối chạm tới được, <b>đọc/ghi/thêm/sửa/xóa theo đúng quyền của khóa</b>. '
        +'Bảng thêm sau tự nhận khi mở/làm mới, không cần tick lại.</p>'
        +(msg?'<p class="vt-conn-note"><b>'+esc(msg)+'</b></p>':"")
        +(scopes.length?'<div class="vt-conn-scopes">'+scopes.map(function(x){
            return '<div class="vt-conn-scope"><span><b>'+esc(x.name)+'</b><small>'
              +esc(x.id)+(x.detail?" · "+esc(x.detail):"")+'</small></span></div>';
          }).join("")+'</div>'
          +'<p class="vt-conn-note">Đã kết nối tất cả '+scopes.length+' bảng.</p>':"")
        +'<div class="vt-conn-actions"><button type="button" class="btn gray sm" id="vtConnScanDraft"'
        +(busy?" disabled":"")+'>'+ic("refresh","sm")
        +'<span class="btn-label">Quét tất cả bảng</span></button></div>'
        +'</div>';
    }
    if(!scopeCapableType(v.type))return "";
    var word=scopeWord(v.type);
    var scopes=draftScan&&draftScan.scopes?draftScan.scopes:(v.scopes||[]);
    var msg=draftScan?draftScan.message:(v.scopeScan?v.scopeScan.message:"");
    return '<div class="field vt-conn-wide vt-conn-scope-panel">'
      +'<label>Chọn '+esc(word)+' kết nối *</label>'
      +'<p class="vt-conn-note">App quét '+esc(word)
      +' của nền tảng đã chọn. Admin tick đúng mục cần dùng; chỉ mục đã tick mới đồng bộ, app không tự chọn tất cả.</p>'
      +(detectedDraft?'<p class="vt-conn-note">Đã tự nhận: <b>'+esc(detectedDraft.typeLabel)+'</b> · '+esc(detectedDraft.address)+' · '+esc(detectedDraft.authLabel)+'</p>':"")
      +(msg?'<p class="vt-conn-note"><b>'+esc(msg)+'</b></p>':"")
      +scopeListHTML(scopes,draftSelected,word,!canEdit(),'data-draft-scope="1"')
      +'<div class="vt-conn-actions"><button type="button" class="btn gray sm" id="vtConnScanDraft"'
      +(busy?" disabled":"")+'>'+ic("refresh","sm")
      +'<span class="btn-label">Quét '+esc(word)+'</span></button>'
      +'<span class="vt-conn-note">Đã chọn '+draftSelected.length+' / '+scopes.length+' '+esc(word)+'</span></div>'
      +'</div>';
  }
  function platformFieldsHTML(v,c){
    var keep=c&&v.hasSecret?"Đã lưu mã hóa — không hiện lại":"";
    function secretField(label,placeholder){
      return '<div class="field vt-conn-wide"><label for="vtConnSecret">'+label
        +(c?" (để trống = giữ khóa cũ)":"")+'</label>'
        +'<input id="vtConnSecret" type="password" autocomplete="new-password" maxlength="2000" placeholder="'
        +esc(keep||placeholder)+'"></div>';
    }
    function extra(id,label,placeholder,value){
      return '<div class="field"><label for="'+id+'">'+label+'</label>'
        +'<input id="'+id+'" type="text" maxlength="300" placeholder="'+esc(placeholder)
        +'" value="'+esc(value||"")+'"></div>';
    }
    function addressField(label,placeholder){
      return '<div class="field vt-conn-wide"><label for="vtConnAddress">'+label+'</label>'
        +'<input id="vtConnAddress" type="text" maxlength="600" placeholder="'+esc(placeholder)
        +'" value="'+esc(v.address||"")+'"></div>';
    }
    if(formPlatform==="pancake-pos"){
      return '<p class="vt-conn-note">Dán API Key Pancake POS, app quét shop khóa có quyền để tick chọn.</p>'
        +secretField("API Key Pancake POS","Dán API Key Pancake POS");
    }
    if(formPlatform==="pancake-inbox"){
      return '<p class="vt-conn-note">Chỉ 2 trường: tên + khóa. Dán khóa dạng <b>PageID|AccessToken</b> của trang.</p>'
        +secretField("Khóa Pancake Inbox","PageID|AccessToken");
    }
    if(formPlatform==="neon"){
      return '<p class="vt-conn-note">Chỉ tên + chuỗi kết nối rồi bấm <b>Kết nối</b>: app kết nối <b>tất cả database/schema/bảng</b>, không tick chọn; <b>đọc/ghi/thêm/sửa/xóa theo đúng quyền của chuỗi kết nối</b>, bảng thêm sau tự nhận.</p>'
        +secretField("Chuỗi kết nối Neon","postgresql://…");
    }
    if(formPlatform==="google-sheets"){
      return '<p class="vt-conn-note">Dán link Google Sheets. Có API Key Google thì app quét đủ mọi tab để tick.</p>'
        +addressField("Link Google Sheets","https://docs.google.com/spreadsheets/d/…")
        +secretField("API Key Google (không bắt buộc)","Dán API Key Google nếu có");
    }
    if(formPlatform==="google-drive"){
      return '<p class="vt-conn-note">Dán link thư mục Google Drive. Có API Key Google thì app quét file/thư mục con để tick.</p>'
        +addressField("Link thư mục Google Drive","https://drive.google.com/drive/folders/…")
        +secretField("API Key Google (không bắt buộc)","Dán API Key Google nếu có");
    }
    if(formPlatform==="shopee"){
      return '<p class="vt-conn-note">Chỉ 2 trường: tên + khóa. Dán khóa dạng <b>PartnerID|PartnerKey|ShopID|AccessToken</b>.</p>'
        +secretField("Khóa Shopee","PartnerID|PartnerKey|ShopID|AccessToken");
    }
    return '<p class="vt-conn-note">Chỉ 2 trường: tên + khóa. Dán khóa dạng <b>https://địa-chỉ-API|APIKey</b>.</p>'
      +secretField("Khóa kết nối","https://…|APIKey");
  }

  function advancedPlatformFieldsHTML(v,c){
    function extra(id,label,placeholder){
      return '<div class="field"><label for="'+id+'">'+label+'</label>'
        +'<input id="'+id+'" type="text" maxlength="300" placeholder="'+esc(placeholder)+'"></div>';
    }
    if(formPlatform==="pancake-inbox")
      return extra("vtConnExtra1","Page ID (nếu không gói trong khóa)","Ví dụ 123456789");
    if(formPlatform==="google-sheets")
      return extra("vtConnExtra1","Tên tab (không bắt buộc)","Ví dụ TỒN_KHO");
    if(formPlatform==="shopee")
      return extra("vtConnExtra1","Shop ID (nếu không gói trong khóa)","")
        +extra("vtConnExtra2","Partner ID","")
        +'<div class="field"><label for="vtConnExtra3">Partner Key</label>'
        +'<input id="vtConnExtra3" type="password" autocomplete="new-password" maxlength="500"></div>';
    if(formPlatform==="khac")
      return '<div class="field vt-conn-wide"><label for="vtConnAddress">Địa chỉ API (nếu không gói trong khóa)</label>'
        +'<input id="vtConnAddress" type="text" maxlength="600" placeholder="https://…" value="'+esc(v.address||"")+'"></div>'
        +'<div class="field"><label for="vtConnAuth">Cách gửi khóa</label><select id="vtConnAuth">'
        +options(data?data.authTypes:{none:"Không gửi khóa"},v.authType)+'</select></div>'
        +'<div class="field" id="vtConnHeaderWrap"><label for="vtConnHeader">Tên header chứa khóa</label>'
        +'<input id="vtConnHeader" type="text" maxlength="60" placeholder="X-Api-Key" value="'
        +esc(v.headerName||"X-Api-Key")+'"></div>';
    return "";
  }
  function formHTML(){
    var c=editingId&&data?data.connections.filter(function(x){return x.id===editingId;})[0]:null;
    if(c)formPlatform=platformOf(c.type);
    var v=c||{type:formPlatform,name:"",purpose:"",dept:"Toàn hệ thống",address:"",
      authType:"x-api-key",headerName:"X-Api-Key",enabled:true,note:"",hasSecret:false};
    v=Object.assign({},v,{type:formPlatform});
    return '<section class="panel vt-conn-form-panel"><div class="panel-head">'
      +'<span class="chip">'+ic("globe")+'</span><h3>'
      +(c?"Sửa kết nối":"Thêm kết nối")+'</h3></div>'
      +'<p class="vt-conn-note">Chọn nền tảng, điền tên + khóa là kết nối full quyền của khóa đó; dữ liệu tự đổ vào màn liên quan.</p>'
      +(formMsg?'<div class="ov-'+(formMsgKind==="err"?"err":"ok")+' on" role="alert">'+esc(formMsg)+'</div>':"")
      +'<div class="vt-platform-grid" role="group" aria-label="Chọn nền tảng kết nối">'
      +PLATFORMS.map(function(x){
          return '<button type="button" class="vt-platform'+(formPlatform===x[0]?" on":"")
            +'" data-platform="'+x[0]+'" aria-pressed="'+(formPlatform===x[0])+'"><b>'
            +esc(x[1])+'</b><small>'+esc(x[2])+'</small></button>';
        }).join("")
      +'</div>'
      +'<form id="vtConnForm" autocomplete="off"><div class="vt-conn-grid">'
      +'<div class="field vt-conn-wide"><label for="vtConnName">Tên kết nối (không bắt buộc)</label>'
      +'<input id="vtConnName" type="text" maxlength="80" placeholder="Để trống, app tự đặt tên theo nền tảng" value="'+esc(v.name)+'"></div>'
      +platformFieldsHTML(v,c)
      +draftScopeHTML(v)
      +'</div>'
      +(formPlatform==="neon"?"":'<details class="vt-conn-advanced" id="vtConnAdvanced"'+(advancedOpen?" open":"")+'>'
      +'<summary>Nâng cao</summary><div class="vt-conn-grid">'+advancedPlatformFieldsHTML(v,c)
      +'<div class="field"><label for="vtConnDept">Bộ phận</label><select id="vtConnDept">'
      +deptOptions(v.dept)+'</select></div>'
      +'<div class="field vt-conn-wide"><label for="vtConnPurpose">Mục đích</label>'
      +'<input id="vtConnPurpose" type="text" maxlength="240" value="'+esc(v.purpose)+'"></div>'
      +'<div class="field vt-conn-wide"><label for="vtConnNote">Ghi chú</label>'
      +'<input id="vtConnNote" type="text" maxlength="300" value="'+esc(v.note||"")+'"></div>'
      +(c&&v.hasSecret?'<label class="vt-conn-check"><input id="vtConnClearSecret" type="checkbox"> Xóa khóa đã lưu</label>':"")
      +'<label class="vt-conn-check"><input id="vtConnEnabled" type="checkbox"'+(v.enabled?" checked":"")+'> Bật cổng này</label>'
      +(formPlatform==="neon"?"":keepDataHTML("vtConnKeepData",draftKeepData))
      +'</div></details>')
      +'<div class="vt-conn-actions">'
      +'<button type="submit" class="btn primary"'+(busy?" disabled":"")+'>'+ic("check","sm")+'<span class="btn-label">'
      +(busy==="save"?"Đang kết nối…":c?"Lưu thay đổi":"Kết nối")+'</span></button>'
      +'<button type="button" class="btn plain" id="vtConnCancel">Hủy</button>'
      +'</div></form></section>';
  }

  /* ---------- Neon: xem/thêm/sửa/xóa dòng mọi bảng đã kết nối ---------- */
  function dbCell(v){
    if(v==null)return "—";
    if(typeof v==="object")return JSON.stringify(v);
    return String(v);
  }
  function dbRowKey(row){
    var key={};
    (dbView.primaryKey||[]).forEach(function(col){key[col]=row[col];});
    if(!(dbView.primaryKey||[]).length&&row.__ctid)key.__ctid=row.__ctid;
    return key;
  }
  function dbViewHTML(c){
    var v=dbView;
    var cols=(v.columns||[]).map(function(x){return x.name;});
    var head='<div class="vt-db-head"><b>Bảng '+esc(v.table)+'</b>'
      +'<span class="vt-conn-note">'+(v.total!=null?v.total+" dòng · ":"")
      +'quyền đọc/ghi theo chuỗi kết nối</span>'
      +'<span class="vt-conn-actions">'
      +(canEdit()&&!v.isView?'<button type="button" class="btn primary sm" data-db-add="1">Thêm dòng</button>':"")
      +'<button type="button" class="btn gray sm" data-db-reload="1">Tải lại</button>'
      +'<button type="button" class="btn plain sm" data-db-close="1">Đóng</button></span></div>';
    var msg=dbMsg?'<p class="vt-conn-note vt-conn-sync '+(dbMsgKind==="err"?"err":"ok")+'"><b>'+esc(dbMsg)+'</b></p>':"";
    var form="";
    if(dbForm&&canEdit()){
      form='<form id="vtDbForm" class="vt-db-form"><b>'
        +(dbForm.mode==="insert"?"Thêm dòng mới":"Sửa dòng")+' · '+esc(v.table)+'</b>'
        +'<div class="vt-conn-grid">'+(v.columns||[]).map(function(col){
          var isPk=(v.primaryKey||[]).indexOf(col.name)>=0;
          var val=dbForm.values&&dbForm.values[col.name]!=null?dbCell(dbForm.values[col.name]):"";
          if(val==="—")val="";
          return '<div class="field"><label for="vtDbCol-'+esc(col.name)+'">'
            +esc(col.name)+' <small>'+esc(col.type)+(isPk?" · khóa chính":"")
            +(col.hasDefault?" · có mặc định":"")+'</small></label>'
            +'<input id="vtDbCol-'+esc(col.name)+'" data-db-col="'+esc(col.name)
            +'" type="text" value="'+esc(val)+'"'
            +(dbForm.mode==="edit"&&isPk?" disabled":"")
            +' placeholder="'+(col.nullable?"Để trống = NULL":"")+'"></div>';
        }).join("")+'</div>'
        +'<div class="vt-conn-actions"><button type="submit" class="btn primary sm">'
        +(dbForm.mode==="insert"?"Thêm dòng":"Lưu sửa")+'</button>'
        +'<button type="button" class="btn plain sm" data-db-form-cancel="1">Hủy</button></div></form>';
    }
    var table;
    if(!(v.rows||[]).length){
      table='<div class="empty vt-empty-state"><b>Bảng chưa có dòng</b>'
        +(canEdit()&&!v.isView?'<p>Bấm Thêm dòng để ghi dòng đầu tiên.</p>':"")+'</div>';
    }else{
      table='<div class="vt-db-scroll"><table class="vt-db-table"><thead><tr>'
        +cols.map(function(col){return '<th>'+esc(col)+'</th>';}).join("")
        +(canEdit()&&!v.isView?'<th>Thao tác</th>':"")+'</tr></thead><tbody>'
        +v.rows.map(function(row,i){
          var keyId=JSON.stringify(dbRowKey(row));
          return '<tr>'+cols.map(function(col){
              return '<td>'+esc(dbCell(row[col]))+'</td>';}).join("")
            +(canEdit()&&!v.isView?'<td class="vt-db-row-actions">'
              +'<button type="button" class="btn gray sm" data-db-edit="'+i+'">Sửa</button>'
              +(dbConfirmDelete===keyId
                ?'<button type="button" class="btn danger sm" data-db-del-confirm="'+i+'">Xác nhận xóa</button>'
                 +'<button type="button" class="btn plain sm" data-db-del-cancel="1">Không xóa</button>'
                :'<button type="button" class="btn danger-tinted sm" data-db-del="'+i+'">Xóa</button>')
              +'</td>':"")+'</tr>';
        }).join("")+'</tbody></table></div>'
        +'<div class="vt-conn-actions">'
        +'<button type="button" class="btn gray sm" data-db-page="-1"'
        +(v.offset>0?"":" disabled")+'>Trang trước</button>'
        +'<span class="vt-conn-note">Dòng '+(v.offset+1)+'–'
        +(v.offset+v.rows.length)+' / '+v.total+'</span>'
        +'<button type="button" class="btn gray sm" data-db-page="1"'
        +(v.offset+v.rows.length<v.total?"":" disabled")+'>Trang sau</button></div>';
    }
    return '<section class="vt-db-panel">'+head+msg+form+table+'</section>';
  }
  function dbLoadRows(connId,table,offset){
    var lt=loadTask("Đang lấy dữ liệu bảng "+table+"…",
      ["Đang kết nối Neon","Đang lấy dòng bảng "+table,"Đang cập nhật màn hình"]);
    return api("/api/connections/"+connId+"/db/rows?table="
      +encodeURIComponent(table)+"&limit=50&offset="+(offset||0))
      .then(function(r){
        lt.step(2,"Đang cập nhật màn hình");
        dbView=Object.assign({connId:connId},r);
        dbForm=null; dbConfirmDelete="";
        paint();
        lt.done("Đã lấy dữ liệu bảng "+table);
        return r;
      })
      .catch(function(e){
        dbMsg=e.message; dbMsgKind="err"; paint();
        lt.error("Chưa lấy được dữ liệu bảng "+table+": "+e.message,
          function(){dbLoadRows(connId,table,offset);});
        throw e;
      });
  }
  function dbWrite(action,body,okMsg){
    var connId=dbView.connId, table=dbView.table, offset=dbView.offset;
    var verb={insert:"thêm",update:"sửa",delete:"xóa"}[action];
    var lt=loadTask("Đang "+verb+" dòng bảng "+table+"…",
      ["Đang kết nối Neon","Đang "+verb+" dòng (quyền theo chuỗi kết nối)",
       "Đang cập nhật dữ liệu màn liên quan"]);
    return api("/api/connections/"+connId+"/db/rows/"+action,
      {method:"POST",body:Object.assign({table:table},body)})
      .then(function(r){
        data=r; dbMsg=okMsg; dbMsgKind="ok";
        if(window.vitotDataRefresh)window.vitotDataRefresh();
        return dbLoadRows(connId,table,offset).then(function(){
          dbMsg=okMsg; dbMsgKind="ok"; paint();
        });
      })
      .catch(function(e){
        dbMsg=e.message; dbMsgKind="err"; paint();
        lt.error("Chưa "+verb+" được dòng: "+e.message,
          function(){dbWrite(action,body,okMsg);});
      });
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
    if((c.type==="neon"||c.type==="postgres")&&c.scopeKind){
      /* Thẻ cổng Neon: không checkbox, không Lưu lựa chọn — tất cả
         bảng đã kết nối, mỗi bảng một nút Xem dòng (CRUD theo khóa). */
      var allTables=c.scopes||[];
      scopeSection='<div class="vt-conn-card-scopes"><div class="vt-conn-scope-head"><b>'
        +'Bảng kết nối: tất cả '+allTables.length+' bảng</b>'
        +(c.scopeScan?'<small>Quét bảng: '+esc(fmtTime(c.scopeScan.at))+' · '+esc(c.scopeScan.message)+'</small>'
          :'<small>Chưa quét bảng</small>')+'</div>'
        +'<p class="vt-conn-note">Kết nối tất cả database/schema/bảng, không tick chọn; '
        +'bảng thêm sau tự nhận khi mở/làm mới. Đọc/ghi/thêm/sửa/xóa theo đúng quyền chuỗi kết nối'
        +(canEdit()?'':' (chỉ Admin ghi)')+'.</p>'
        +(c.lastSync?'<p class="vt-conn-note vt-conn-sync'+(c.lastSync.ok?" ok":" err")+'"><b>'
          +esc(c.lastSync.message)+'</b> · '+esc(fmtTime(c.lastSync.at))+'</p>':"")
        +(allTables.length?'<div class="vt-conn-scopes">'+allTables.map(function(x){
            return '<div class="vt-conn-scope"><span><b>'+esc(x.name)+'</b><small>'
              +esc(x.id)+(x.detail?" · "+esc(x.detail):"")+'</small></span>'
              +'<button type="button" class="btn gray sm" data-db-view="'+esc(c.id)
              +'" data-db-table="'+esc(x.id)+'">Xem dòng</button></div>';
          }).join("")+'</div>'
          :'<p class="vt-conn-note">Chưa thấy bảng nào. Kiểm tra chuỗi kết nối rồi bấm Quét tất cả bảng.</p>')
        +(canEdit()?'<div class="vt-conn-actions"><button type="button" class="btn gray sm" data-conn-scan="'
          +esc(c.id)+'"'+(busy?" disabled":"")+'>Quét tất cả bảng</button></div>':"")
        +'</div>';
    }else if(c.scopeKind){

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
        +""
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
      +'</dl>'+(scopeSection||'<div></div>')+'</div>'
      +(dbView&&dbView.connId===c.id?dbViewHTML(c):"")
      +actions+'</article>';
  }

  function shopeeScheduleHTML(){
    var sch=(data&&data.shopeeSchedule)||{enabled:true,time:"23:00",
      timezone:"Asia/Bangkok",selectedShopeeShops:[],history:[]};
    var shops=sch.selectedShopeeShops||[];
    var last=sch.lastRun;
    var hist=(sch.history||[]).slice(0,5).map(function(r){
      return '<div class="vt-conn-audit-row"><div><b>'
        +(r.trigger==="auto"?"Tự động":"Cập nhật ngay")+" · "
        +(r.status==="success"?"Thành công":r.status==="skipped"?"Chưa chạy":"Lỗi")
        +'</b><p>'+esc(r.message||"")+'</p></div><small>'
        +esc(fmtTime(r.finishedAt||r.startedAt))+'</small></div>';
    }).join("");
    return '<section class="panel vt-shopee-schedule"><div class="panel-head">'
      +'<span class="chip">'+ic("clock")+'</span><h3>Cập nhật shop hằng ngày</h3>'
      +'<span class="pill '+(sch.running?"warn":sch.enabled?"ok":"grey")+'">'
      +(sch.running?"Đang cập nhật":sch.enabled?"Đang bật":"Đã tắt")+'</span></div>'
      +'<div class="vt-shopee-grid">'
      +'<div class="field"><label for="vtShopeeTime">Giờ cập nhật (Asia/Bangkok)</label>'
      +'<input id="vtShopeeTime" type="time" value="'+esc(sch.time||"23:00")+'"'
      +(canEdit()?"":" disabled")+'></div>'
      +'<label class="vt-conn-check vt-shopee-toggle"><input id="vtShopeeEnabled" type="checkbox"'
      +(sch.enabled?" checked":"")+(canEdit()?"":" disabled")+'> Tự cập nhật hằng ngày</label>'
      +'<div class="vt-shopee-meta"><span>Lần chạy kế tiếp</span><b>'
      +esc(sch.enabled?fmtTime(sch.nextRunAt):"Đã tắt")+'</b></div>'
      +'<div class="vt-shopee-meta"><span>Shop đã chọn đồng bộ</span><b>'
      +esc(shops.length?shops.map(function(x){return x.name+" · ID "+x.id;}).join(", ")
        :sch.connectionState==="no-connection"
          ?"Chưa có cổng Pancake POS trên máy chủ này"
          :sch.connectionState==="no-shopee-selected"
            ?"Đã tick shop, chưa đồng bộ được"
             :"Chưa tick shop nào")+'</b></div>'
      +'</div>'
      +((sch.selectedShops&&sch.selectedShops.length)
        ?'<p class="vt-conn-note">Shop đã tick ở cổng Pancake POS: <b>'
          +esc(sch.selectedShops.map(function(x){
              var counts=x.ok==null?"":x.ok
                ?" — đơn đọc được "+(x.ordersTotal!=null?x.ordersTotal:x.ordersSample)
                 +" · sản phẩm/nhóm "+(x.productsTotal!=null?x.productsTotal:x.productsSample)
                :" — lỗi "+(x.error||"");
              return x.name+" · ID "+x.id+(x.shopee?" (Shopee)":"")+counts;}).join(", "))
          +'</b></p>':"")
      +(sch.connectionState==="no-connection"
        ?'<p class="vt-conn-note vt-conn-sync err"><b>Chưa thấy cổng Pancake POS.</b> '
          +'Nếu đã gắn API Key và tick shop trước đây, cổng có thể đã mất khi máy chủ cập nhật (kho tạm). '
          +'Gắn lại API Key 1 lần ở <b>Thêm kết nối</b> rồi tick shop cần đồng bộ — sau đó cổng được lưu bền.</p>'
        :'<p class="vt-conn-note">Chỉ cập nhật shop Admin đã tick ở cổng Pancake POS đang bật (mọi shop, không riêng Shopee); '
          +'không tự chọn thêm shop. Giờ đã qua hôm nay sẽ chạy ở lượt kiểm tra kế tiếp.</p>')
      +(last?'<p class="vt-conn-note vt-conn-sync '+(last.ok?"ok":"err")+'"><b>Lần chạy gần nhất: </b>'
        +esc(last.message||"")+' · '+esc(fmtTime(last.finishedAt||last.startedAt))+'</p>'
        :'<p class="vt-conn-note">Chưa có lần cập nhật Shopee nào.</p>')
      +(canEdit()?'<div class="vt-conn-actions">'
        +'<button type="button" class="btn primary sm" id="vtShopeeSave"'+(busy?" disabled":"")+'>Lưu giờ cập nhật</button>'
        +'<button type="button" class="btn gray sm" id="vtShopeeRunNow"'+(busy||sch.running?" disabled":"")+'>'
        +(sch.running||busy==="shopee-run"?"Đang cập nhật…":"Cập nhật ngay")+'</button></div>'
        +(runMsg?'<p class="vt-conn-note vt-conn-sync '+(runMsgKind==="err"?"err":"ok")+'"><b>'
          +esc(runMsg)+'</b></p>':""):"")
      +(hist?'<div class="vt-shopee-history"><b>Lịch sử cập nhật shop</b>'+hist+'</div>':"")
      +'</section>';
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
      body+=shopeeScheduleHTML();
      var list=(data&&data.connections)||[];
      body+=list.length?'<div class="vt-conn-list">'+list.map(cardHTML).join("")+'</div>'
        :'<section class="panel"><div class="empty vt-empty-state"><span class="chip grey">'+ic("globe")
          +'</span><b>Chưa có cổng kết nối</b><p>'
          +(canEdit()?"Bấm Thêm kết nối, dán API Key là app tự nhận nền tảng.":"Admin chưa thêm cổng kết nối nào.")
          +'</p></div></section>';
      body+=auditHTML();
      if(data&&data.storage)body+='<p class="vt-conn-note'
        +(data.storage.durable?" vt-conn-sync ok":" vt-conn-sync err")+'">'
        +esc(data.storage.message||data.storage)+'</p>';
      try{
        if(list.length)localStorage.setItem("vt-conn-seen","1");
        else if(localStorage.getItem("vt-conn-seen"))
          body='<p class="admin-note"><b>Cổng kết nối trước đây không còn trên máy chủ này</b> '
            +'(có thể đã mất khi máy chủ cập nhật). Gắn lại API Key 1 lần ở Thêm kết nối.</p>'+body;
      }catch(e){}
    }
    content.innerHTML=head+body;
    bind();
  }
  function fieldVal(id){ var el=$(id); return el?el.value.trim():""; }
  function readForm(){
    var selected=Array.prototype.map.call(
      content.querySelectorAll("[data-draft-scope]:checked"),
      function(x){return x.value;});
    var labels={"pancake-pos":"Pancake POS","pancake-inbox":"Pancake Inbox",
      "neon":"Neon","google-sheets":"Google Sheets","google-drive":"Google Drive",
      "shopee":"Shopee","khac":"Kết nối khác"};
    var purposes={"pancake-pos":"Đồng bộ shop đã chọn",
      "pancake-inbox":"Đọc hội thoại trang đã chọn","neon":"Kết nối tất cả bảng, đọc/ghi theo quyền chuỗi kết nối",
      "google-sheets":"Đọc tab đã chọn","google-drive":"Đọc thư mục/file đã chọn",
      "shopee":"Đồng bộ shop Shopee","khac":"Đồng bộ dữ liệu mục đã chọn"};
    var secret=fieldVal("vtConnSecret");
    if(formPlatform==="neon"){
      selected=((draftScan&&draftScan.scopes)||[]).map(function(x){return String(x.id);});
    }
    var payload={
      autoDetect:false, type:formPlatform,
      name:fieldVal("vtConnName")||labels[formPlatform],
      purpose:fieldVal("vtConnPurpose")||purposes[formPlatform],
      dept:$("vtConnDept")?$("vtConnDept").value:"Toàn hệ thống",
      note:fieldVal("vtConnNote"),
      enabled:$("vtConnEnabled")?$("vtConnEnabled").checked:true,
      clearSecret:!!($("vtConnClearSecret")&&$("vtConnClearSecret").checked),
      selectedScopeIds:selected,
      keepDataOnUnselect:!$("vtConnKeepData")||$("vtConnKeepData").value!=="delete",
      address:"", authType:"none", headerName:"", secret:secret
    };
    if(formPlatform==="pancake-pos"){
      payload.address="https://mcp-pos.pancake.biz/mcp";
      payload.authType="x-api-key";
    }else if(formPlatform==="pancake-inbox"){
      var pageId=fieldVal("vtConnExtra1");
      if(pageId){
        payload.address="https://pages.fm/api/public_api/v1/pages/"
          +encodeURIComponent(pageId)+"/conversations";
      }
      payload.authType="query";
    }else if(formPlatform==="neon"){
      payload.address=secret; payload.authType="none";
    }else if(formPlatform==="google-sheets"){
      var tab=fieldVal("vtConnExtra1");
      payload.address=fieldVal("vtConnAddress")
        +(tab?"#sheet="+encodeURIComponent(tab):"");
      payload.authType=secret?"query":"none";
    }else if(formPlatform==="google-drive"){
      payload.address=fieldVal("vtConnAddress");
      payload.authType=secret?"query":"none";
    }else if(formPlatform==="shopee"){
      payload.address="https://partner.shopeemobile.com";
      payload.authType="none";
      payload.secret=(secret.indexOf("|")>=0||secret.charAt(0)==="{")?secret
        :(secret||fieldVal("vtConnExtra3"))?JSON.stringify({
        shopId:fieldVal("vtConnExtra1"), partnerId:fieldVal("vtConnExtra2"),
        partnerKey:fieldVal("vtConnExtra3"), accessToken:secret
      }):"";
    }else{
      payload.address=fieldVal("vtConnAddress");
      payload.authType=$("vtConnAuth")?$("vtConnAuth").value
        :(secret.indexOf("|")>=0?"bearer":"none");
      payload.headerName=payload.authType==="api-key"?fieldVal("vtConnHeader"):"";
    }
    return payload;
  }
  function syncHeaderField(){
    var wrap=$("vtConnHeaderWrap"),auth=$("vtConnAuth");
    if(wrap&&auth)wrap.style.display=auth.value==="api-key"?"":"none";
  }

  function restoreForm(payload){
    var map={vtConnName:"name",vtConnPurpose:"purpose",
      vtConnDept:"dept",vtConnAddress:"address",vtConnAuth:"authType",
      vtConnHeader:"headerName",vtConnNote:"note"};
    var sec=$("vtConnSecret");
    if(sec&&payload.type!=="shopee")sec.value=payload.secret||"";
    Object.keys(map).forEach(function(id){
      var el=$(id); if(el&&payload[map[id]]!=null)el.value=payload[map[id]];
    });
    var en=$("vtConnEnabled"); if(en)en.checked=!!payload.enabled;
    syncHeaderField();
  }
  function runDraftScan(payload,auto){
    // Form rút gọn gửi autoDetect và KHÔNG có payload.type: vẫn phải quét.
    // (Bản .3 chặn tại đây nên bấm Quét shop không có phản ứng gì.)
    if(!scopeCapableType(payload.type))return;
    if(editingId&&!payload.secret&&!payload.clearSecret){
      busy="scan"; formMsg="Đang quét quyền bằng khóa đã lưu…"; formMsgKind="ok"; paint(); restoreForm(payload);
      var lt1=loadTask("Đang quét "+scopeWord(payload.type)+"…",
        ["Đang kết nối nguồn bằng khóa đã lưu","Đang quét "+scopeWord(payload.type)+" khóa có quyền",payload.type==="neon"||payload.type==="postgres"?"Đang kết nối tất cả bảng":"Đang đối chiếu lựa chọn đã tick"]);
      api("/api/connections/"+editingId+"/scan",{method:"POST",body:{}})
        .then(function(r){
          lt1.step(2,payload.type==="neon"?"Đang kết nối tất cả bảng":"Đang đối chiếu lựa chọn đã tick");
          data=r; busy="";
          var c=r.connection||{};
          draftScan=r.scan||c.scopeScan;
          if(draftScan&&!draftScan.scopes)draftScan.scopes=c.scopes||[];
          draftSelected=(payload.type==="neon"||payload.type==="postgres")
            ?(c.scopes||[]).map(function(x){return String(x.id);})
            :(payload.selectedScopeIds||[]).filter(function(id){
            return (c.scopes||[]).some(function(x){return String(x.id)===String(id)&&x.permission==="ok";});
          });
          formMsg=(r.scan&&r.scan.message)||"Đã quét quyền.";
          formMsgKind=r.scan&&r.scan.ok?"ok":"err"; formOpen=true; paint(); restoreForm(payload);
          if(r.scan&&r.scan.ok)lt1.done("Đã quét "+scopeWord(payload.type));
          else lt1.error(formMsg,function(){runDraftScan(payload,auto);});
        })
        .catch(function(e){
          busy=""; formMsg=e.message; formMsgKind="err"; formOpen=true; paint(); restoreForm(payload);
          lt1.error("Chưa quét được: "+e.message,function(){runDraftScan(payload,auto);});
        });
      return;
    }
    if(!payload.secret&&payload.type!=="google-sheets"&&payload.type!=="google-drive"){
      if(!auto){
        formMsg="Nhập khóa của nền tảng trước, app sẽ quét mục khóa có quyền.";
        formMsgKind="err"; paint(); restoreForm(payload);
      }
      return;
    }
    busy="scan"; formMsg="Đang quét "+scopeWord(payload.type)+" của nền tảng…";
    formMsgKind="ok"; paint(); restoreForm(payload);
    var lt2=loadTask("Đang kết nối và quét "+scopeWord(payload.type)+"…",
      ["Đang kết nối nền tảng bằng khóa","Đang quét "+scopeWord(payload.type)+" khóa có quyền",payload.type==="neon"||payload.type==="postgres"?"Đang kết nối tất cả bảng":"Đang đối chiếu lựa chọn đã tick"]);
    api("/api/connections/scan-draft",{method:"POST",body:payload})
      .then(function(r){
        lt2.step(2,payload.type==="neon"?"Đang kết nối tất cả bảng":"Đang đối chiếu lựa chọn đã tick");
        busy=""; draftScan=r.scan; detectedDraft=r.detected||detectedDraft;
        draftSelected=(payload.type==="neon"||payload.type==="postgres")
          ?((r.scan&&r.scan.scopes)||[]).map(function(x){return String(x.id);})
          :(payload.selectedScopeIds||[]).filter(function(id){
          return ((r.scan&&r.scan.scopes)||[]).some(function(x){
            return String(x.id)===String(id);
          });
        });
        formMsg=r.scan.message; formMsgKind=r.scan.ok?"ok":"err";
        formOpen=true; paint(); restoreForm(payload);
        if(r.scan.ok)lt2.done(payload.type==="neon"?"Đã quét và kết nối tất cả bảng":"Đã quét "+scopeWord(payload.type)+" — tick mục cần kết nối");
        else lt2.error(r.scan.message,function(){runDraftScan(payload,auto);});
      })
      .catch(function(e){
        busy=""; formMsg=e.message; formMsgKind="err";
        formOpen=true; paint(); restoreForm(payload);
        lt2.error("Chưa kết nối/quét được: "+e.message,function(){runDraftScan(payload,auto);});
      });
  }
  function load(force){
    if(loading)return;
    if(data&&!force){paint();return;}
    loading=true; loadErr=""; paint();
    /* Mở/làm mới màn là quét lại nguồn (Neon: tất cả bảng, bảng mới
       tự hiện) kèm màn chờ loading Vitot. */
    var ltLoad=loadTask("Đang lấy cổng kết nối…",
      ["Đang kết nối các nguồn đã gắn","Đang quét tất cả bảng Neon và mục đã kết nối",
       "Đang cập nhật màn hình"]);
    api("/api/connections").then(function(r){
      data=r; loading=false; paint();
      ltLoad.done("Đã lấy cổng kết nối");
    }).catch(function(e){
      loading=false; loadErr=e.message; paint();
      ltLoad.error("Chưa lấy được cổng kết nối: "+e.message,
        function(){load(true);});
    });
  }
  function refreshFrom(r,msg){
    data=r; busy=""; formOpen=false; editingId=""; confirmDeleteId="";
    draftScan=null; draftSelected=[]; draftKeepData=true; lastAutoScanKey=""; advancedOpen=false; detectedDraft=null;
    formMsg=""; paint();
    if(msg&&typeof toast==="function")toast("ok",msg);
  }
  function bind(){

    content.querySelectorAll("[data-db-view]").forEach(function(btn){
      btn.addEventListener("click",function(){
        dbMsg=""; dbLoadRows(btn.getAttribute("data-db-view"),
          btn.getAttribute("data-db-table"),0).catch(function(){});
      });
    });
    var dbClose=content.querySelector("[data-db-close]");
    if(dbClose)dbClose.addEventListener("click",function(){
      dbView=null; dbForm=null; dbMsg=""; paint();
    });
    var dbReload=content.querySelector("[data-db-reload]");
    if(dbReload)dbReload.addEventListener("click",function(){
      if(dbView)dbLoadRows(dbView.connId,dbView.table,dbView.offset).catch(function(){});
    });
    content.querySelectorAll("[data-db-page]").forEach(function(btn){
      btn.addEventListener("click",function(){
        if(!dbView)return;
        var next=Math.max(0,dbView.offset
          +Number(btn.getAttribute("data-db-page"))*dbView.limit);
        dbLoadRows(dbView.connId,dbView.table,next).catch(function(){});
      });
    });
    var dbAdd=content.querySelector("[data-db-add]");
    if(dbAdd)dbAdd.addEventListener("click",function(){
      dbForm={mode:"insert",values:{}}; dbMsg=""; paint();
    });
    content.querySelectorAll("[data-db-edit]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var row=dbView.rows[Number(btn.getAttribute("data-db-edit"))];
        dbForm={mode:"edit",key:dbRowKey(row),values:Object.assign({},row)};
        dbMsg=""; paint();
      });
    });
    content.querySelectorAll("[data-db-del]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var row=dbView.rows[Number(btn.getAttribute("data-db-del"))];
        dbConfirmDelete=JSON.stringify(dbRowKey(row)); paint();
      });
    });
    var dbDelCancel=content.querySelector("[data-db-del-cancel]");
    if(dbDelCancel)dbDelCancel.addEventListener("click",function(){
      dbConfirmDelete=""; paint();
    });
    content.querySelectorAll("[data-db-del-confirm]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var row=dbView.rows[Number(btn.getAttribute("data-db-del-confirm"))];
        dbWrite("delete",{key:dbRowKey(row),confirm:true},
          "Đã xóa dòng khỏi bảng "+dbView.table+".");
      });
    });
    var dbFormCancel=content.querySelector("[data-db-form-cancel]");
    if(dbFormCancel)dbFormCancel.addEventListener("click",function(){
      dbForm=null; paint();
    });
    var dbFormEl=$("vtDbForm");
    if(dbFormEl)dbFormEl.addEventListener("submit",function(e){
      e.preventDefault();
      var values={};
      dbFormEl.querySelectorAll("[data-db-col]").forEach(function(el){
        if(el.disabled)return;
        if(dbForm.mode==="insert"&&el.value==="")return; /* cột mặc định/NULL */
        values[el.getAttribute("data-db-col")]=el.value;
      });
      if(dbForm.mode==="insert")
        dbWrite("insert",{values:values},"Đã thêm dòng vào bảng "+dbView.table+".");
      else
        dbWrite("update",{key:dbForm.key,values:values},
          "Đã sửa dòng bảng "+dbView.table+".");
    });
    var schSave=$("vtShopeeSave");
    if(schSave)schSave.addEventListener("click",function(){
      busy="shopee-save"; paint();
      api("/api/connections/shopee-schedule",{method:"POST",body:{
        time:$("vtShopeeTime").value,
        enabled:$("vtShopeeEnabled").checked
      }}).then(function(r){refreshFrom(r,r.message);})
        .catch(function(e){busy="";paint();toast("err",e.message);});
    });
    var schRun=$("vtShopeeRunNow");
    if(schRun)schRun.addEventListener("click",function(){
      if(busy==="shopee-run")return;
      busy="shopee-run";
      runMsg="Đang cập nhật shop đã tick từ Pancake POS…"; runMsgKind="ok"; paint();
      var shopNames=((data.shopeeSchedule||{}).selectedShops||[])
        .map(function(x){return x.name;});
      var ltRun=loadTask("Đang cập nhật dữ liệu shop đã tick…",
        ["Đang kết nối Pancake POS",
         "Đang lấy dữ liệu "+(shopNames.length?shopNames.join(", "):"shop đã tick"),
         "Đang cập nhật dashboard và màn liên quan"]);
      api("/api/connections/shopee-schedule/run-now",{method:"POST",body:{}})
        .then(function(r){
          var msg=r.run?r.run.message:"Đã cập nhật shop.";
          runMsg=msg; runMsgKind=r.run&&!r.run.ok?"err":"ok";
          ltRun.step(2,"Đang cập nhật dashboard và màn liên quan");
          refreshFrom(r,msg);
          if(window.vitotDataRefresh)window.vitotDataRefresh();
          if(r.run&&!r.run.ok)ltRun.error(msg,function(){
            var b=$("vtShopeeRunNow"); if(b)b.click();
          });
          else ltRun.done("Đã cập nhật dữ liệu shop");
        })
        .catch(function(e){
          busy="";
          runMsg="Cập nhật ngay chưa được: "+e.message; runMsgKind="err";
          paint(); toast("err",runMsg);
          ltRun.error(runMsg,function(){
            var b=$("vtShopeeRunNow"); if(b)b.click(); else load(true);
          });
        });
    });
    if(data&&data.shopeeSchedule&&data.shopeeSchedule.running&&!busy){
      setTimeout(function(){ if(isConnScreen())load(true); },5000);
    }
    var add=$("vtConnAdd");
    if(add)add.addEventListener("click",function(){
      formOpen=true; editingId=""; formMsg=""; draftScan=null; draftSelected=[]; draftKeepData=true; lastAutoScanKey=""; advancedOpen=false; detectedDraft=null; formPlatform="pancake-pos"; paint();
      var n=$("vtConnName"); if(n)n.focus({preventScroll:true});
    });
    var reload=$("vtConnReload");
    if(reload)reload.addEventListener("click",function(){load(true);});
    content.querySelectorAll("[data-platform]").forEach(function(btn){
      btn.addEventListener("click",function(){
        formPlatform=btn.getAttribute("data-platform");
        draftScan=null; draftSelected=[]; formMsg=""; lastAutoScanKey="";
        paint();
      });
    });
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
    ["vtConnSecret","vtConnAddress","vtConnExtra1"].forEach(function(id){
    var secretEl=$(id);
    if(secretEl)secretEl.addEventListener("change",function(){
      var payload=readForm();
      var key=[payload.autoDetect,payload.type,payload.address,payload.authType,payload.headerName,payload.secret].join("|");
      if((payload.secret||payload.type==="google-sheets"||payload.type==="google-drive")
        &&key!==lastAutoScanKey){lastAutoScanKey=key;runDraftScan(payload,true);}
    });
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
      var ltSave=loadTask(editingId?"Đang lưu kết nối…":"Đang kết nối nguồn…",
        ["Đang kết nối nền tảng bằng khóa",
         formPlatform==="neon"?"Đang quét và kết nối tất cả bảng Neon"
           :"Đang quét "+scopeWord(payload.type)+" và đồng bộ mục đã tick",
         "Đang lấy dữ liệu đổ vào màn liên quan"]);
      var req=editingId
        ?api("/api/connections/"+editingId,{method:"PUT",body:payload})
        :api("/api/connections",{method:"POST",body:payload});
      req.then(function(r){
        ltSave.step(2,"Đang lấy dữ liệu đổ vào màn liên quan");
        refreshFrom(r,editingId?"Đã lưu cổng kết nối.":"Đã kết nối — dữ liệu tự đổ vào màn liên quan.");
        if(window.vitotDataRefresh)window.vitotDataRefresh();
        ltSave.done("Đã kết nối, dữ liệu đã đổ vào màn liên quan");
      }).catch(function(err){
        busy=""; formMsg=err.message; formMsgKind="err"; formOpen=true; paint(); restoreForm(payload);
        ltSave.error("Chưa kết nối được: "+err.message,function(){
          var f=$("vtConnForm");
          if(f)f.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));
        });
      });
    });
    content.querySelectorAll("[data-conn-test]").forEach(function(btn){
      btn.addEventListener("click",function(){
        busy="test"; paint();
        var ltTest=loadTask("Đang kiểm tra kết nối…",
          ["Đang kết nối nguồn bằng khóa đã lưu","Đang lấy dữ liệu mục đã tick","Đang cập nhật màn hình"]);
        api("/api/connections/"+btn.getAttribute("data-conn-test")+"/test",
          {method:"POST",body:{}})
          .then(function(r){
            refreshFrom(r,r.result.message);
            if(r.result.ok)ltTest.done("Kết nối đang chạy");
            else ltTest.error(r.result.message,function(){btn.click();});
          })
          .catch(function(e){busy="";paint();toast("err",e.message);
            ltTest.error("Chưa kiểm tra được: "+e.message,function(){btn.click();});});
      });
    });
    content.querySelectorAll("[data-conn-edit]").forEach(function(btn){
      btn.addEventListener("click",function(){
        editingId=btn.getAttribute("data-conn-edit");
        var ec=data.connections.filter(function(x){return x.id===editingId;})[0]||{};
        formPlatform=platformOf(ec.type);
        draftScan=ec.scopeScan?Object.assign({},ec.scopeScan,{scopes:ec.scopes||[]}):null;
        draftSelected=(ec.type==="neon"||ec.type==="postgres")
          ?(ec.scopes||[]).map(function(x){return String(x.id);})
          :(ec.selectedScopeIds||[]).slice();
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
        var ltScan=loadTask("Đang quét lại quyền…",
          ["Đang kết nối nguồn bằng khóa đã lưu","Đang quét mục khóa có quyền",payload.type==="neon"||payload.type==="postgres"?"Đang kết nối tất cả bảng":"Đang đối chiếu lựa chọn đã tick"]);
        api("/api/connections/"+btn.getAttribute("data-conn-scan")+"/scan",
          {method:"POST",body:{}})
          .then(function(r){
            refreshFrom(r,r.scan.message);
            if(r.scan.ok)ltScan.done("Đã quét lại quyền");
            else ltScan.error(r.scan.message,function(){btn.click();});
          })
          .catch(function(e){busy="";paint();toast("err",e.message);
            ltScan.error("Chưa quét được: "+e.message,function(){btn.click();});});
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
        var ltScopes=loadTask("Đang đồng bộ mục đã tick…",
          ["Đang kết nối nguồn","Đang lấy dữ liệu "+selected.length+" mục đã tick",
           "Đang cập nhật dashboard và màn liên quan"]);
        api("/api/connections/"+id+"/scopes",{method:"POST",body:{
          selectedScopeIds:selected,
          keepDataOnUnselect:!keepEl||keepEl.value!=="delete"
        }})
          .then(function(r){
            ltScopes.step(2,"Đang cập nhật dashboard và màn liên quan");
            refreshFrom(r,"Đã lưu lựa chọn. Chỉ mục đã tick mới đồng bộ.");
            if(window.vitotDataRefresh)window.vitotDataRefresh();
            ltScopes.done("Đã đồng bộ mục đã tick");
          })
          .catch(function(e){busy="";paint();toast("err",e.message);
            ltScopes.error("Chưa đồng bộ được: "+e.message,function(){btn.click();});});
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
    if(isConnScreen())load(true);
    return out;
  };
  window.renderScreen=renderScreen;
})();
