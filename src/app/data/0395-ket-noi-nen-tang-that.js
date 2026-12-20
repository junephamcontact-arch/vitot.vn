"use strict";
/* ============================================================
   KẾT NỐI NỀN TẢNG THẬT TRONG CÀI ĐẶT DEMO (v28)
   - Giữ nguyên panel/thẻ/nút/hộp thoại demo ở màn 04.
   - Admin tự thêm/sửa/tắt/xóa cổng; Giám đốc chỉ xem trạng thái.
   - POS: nhập API Key -> quét shop -> Admin tick shop -> kết nối.
   - Neon: tên + chuỗi kết nối, full quyền của khóa, không tick bảng.
   - Khóa chỉ gửi lên server, lưu mã hóa bền phía server; trình
     duyệt không nhận lại khóa. Không tự nối lại POS đã gỡ.
   - Chỉ tải danh sách cổng khi mở Cài đặt, đệm 15 phút; dữ liệu
     màn liên quan dùng lớp 0394, cũng đệm 15 phút.
   ============================================================ */
(function(){
  var TTL=15*60*1000;
  var payload=null, loadedAt=0, loading=false, loadError="", neonHealth=null, neonHealthBusy=false;
  var PLATFORMS=[
    ["pancake-pos","Pancake POS","API Key Pancake POS",
      "Nhập API Key rồi bấm Quét shop. App chỉ hiện shop khóa có quyền, Admin tick đúng shop cần đồng bộ."],
    ["neon","Neon / PostgreSQL","Chuỗi kết nối Neon",
      "Dán chuỗi kết nối Neon. App kết nối tất cả bảng theo đúng quyền đọc/ghi/thêm/sửa/xóa của chuỗi này, không tick chọn bảng."],
    ["pancake-inbox","Pancake Inbox","PageID|Access Token",
      "Nhập theo dạng PageID|Access Token của trang Pancake."],
    ["google-sheets","Google Sheets","ID bảng tính|API Key",
      "Nhập theo dạng ID bảng tính|API Key Google Sheets."],
    ["google-drive","Google Drive","ID thư mục|API Key",
      "Nhập theo dạng ID thư mục|API Key Google Drive."],
    ["shopee","Shopee","PartnerID|PartnerKey|ShopID|AccessToken",
      "Nhập theo dạng PartnerID|PartnerKey|ShopID|AccessToken."],
    ["khac","Khác","https://địa-chỉ-api|API Key",
      "Nhập theo dạng https://địa-chỉ-api|API Key."]
  ];
  function platformOf(type){
    return PLATFORMS.filter(function(p){return p[0]===type;})[0]
      ||PLATFORMS[PLATFORMS.length-1];
  }
  function platformByLabel(label){
    return PLATFORMS.filter(function(p){return p[1]===label;})[0]
      ||PLATFORMS[0];
  }
  function isAdmin(){ return state.dept==="admin"&&!isDirector(); }
  function canView(){ return state.dept==="admin"||state.dept==="giamdoc"; }
  function realConns(){ return payload&&Array.isArray(payload.connections)
    ?payload.connections:[]; }
  function realById(id){
    return realConns().filter(function(c){return c.id===id;})[0]||null;
  }
  function fmtAt(iso){
    if(!iso)return "chưa kiểm tra";
    var d=new Date(iso);
    if(isNaN(d.getTime()))return String(iso);
    return d.toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",
      day:"2-digit",month:"2-digit",year:"numeric"});
  }
  function statusOf(c){
    if(c.enabled===false)return ["Đã tắt","grey","wait"];
    if(c.status==="Đang chạy")return ["Kết nối thành công","green","run"];
    if(c.status==="Lỗi kết nối"||/^Mất quyền/.test(c.status||""))
      return ["Lỗi kết nối","red","error"];
    if(/^Chờ chọn/.test(c.status||""))return [c.status,"amber","wait"];
    return ["Chưa kiểm tra","grey","wait"];
  }
  function mapDemo(c){
    var st=statusOf(c);
    return {id:c.id,name:c.name,
      type:(c.type==="neon"||c.type==="postgres")
        ?"Cơ sở dữ liệu Neon":(c.typeLabel||c.type),
      dept:c.dept||"Toàn hệ thống",note:c.note||c.purpose||"",
      status:st[2],quota:null,lastKind:"kiểm tra",
      last:fmtAt((c.lastSync&&c.lastSync.at)||(c.lastTest&&c.lastTest.at)),
      masked:c.hasSecret?"•••• đã cấu hình":"chưa có khóa"};
  }
  function applyPayload(j){
    /* Lượt mới thiếu danh sách cổng không xóa cổng đang hiện. */
    if(!j||!Array.isArray(j.connections))return payload;
    payload=j;
    loadedAt=Date.now(); loadError="";
    state.connections=realConns().map(mapDemo);
    return payload;
  }
  function api(path,method,body){
    var ctl=(typeof AbortController!=="undefined")?new AbortController():null;
    var timer=ctl?setTimeout(function(){ctl.abort();},45000):null;
    return fetch(path,{method:method||"GET",credentials:"same-origin",
      headers:Object.assign({"X-Vitot-Request":"1"},
        body?{"Content-Type":"application/json"}:{}),
      body:body?JSON.stringify(body):undefined,
      signal:ctl?ctl.signal:undefined})
      .then(function(r){
        if(timer)clearTimeout(timer);
        return r.json().catch(function(){return {};}).then(function(j){
          if(!r.ok||j.ok===false){
            var e=new Error(j.error||("Máy chủ trả lỗi "+r.status));
            e.status=r.status; e.code=j.code; e.payload=j;
            if(r.status===401&&document.body.classList.contains("authed")
                &&typeof window.vitotSessionExpired==="function")
              window.vitotSessionExpired(j.error);
            throw e;
          }
          return j;
        });
      }).catch(function(e){
        if(timer)clearTimeout(timer);
        if(e&&e.name==="AbortError")
          throw new Error("Nền tảng trả lời quá chậm, đã dừng chờ sau 45 giây.");
        throw e;
      });
  }
  function load(force){
    if(!canView()||!document.body.classList.contains("authed"))
      return Promise.resolve(payload);
    if(loading)return Promise.resolve(payload);
    if(!force&&loadedAt&&Date.now()-loadedAt<TTL)
      return Promise.resolve(payload);
    loading=true;
    return api("/api/connections").then(function(j){
      loading=false; return applyPayload(j);
    }).catch(function(e){
      loading=false; loadedAt=Date.now()-TTL+30000;
      loadError=e.message||String(e);
      return payload;
    });
  }
  function afterMutation(j,message){
    applyPayload(j);
    closeModal();
    if(typeof renderPreservingScroll==="function")renderPreservingScroll();
    else renderScreen({preserve:true});
    if(message&&typeof toast==="function")toast("ok",message);
    if(window.vitotReloadData)window.vitotReloadData();
  }
  function busyModal(on,text){
    ["modalOk","modalCancel"].forEach(function(id){
      var b=document.getElementById(id); if(b)b.disabled=!!on;
    });
    var ok=document.getElementById("modalOk");
    if(ok&&text){
      if(on){ok.dataset.oldText=ok.textContent;ok.textContent=text;}
      else if(ok.dataset.oldText){ok.textContent=ok.dataset.oldText;
        delete ok.dataset.oldText;}
    }
  }
  function fail(e){
    busyModal(false);
    if(typeof toast==="function")
      toast("err","Chưa thực hiện được: "+(e.message||e));
  }
  function inferDept(name,fallback){
    var t=String(name||"").toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
    if(/nhan\s*(su|vien)|hcns/.test(t))return "HCNS";
    if(/\bkho\b/.test(t))return "Kho";
    if(/ship|van\s*don/.test(t))return "Ship";
    if(/\bsale\b/.test(t))return "Sale";
    return fallback||"Toàn hệ thống";
  }
  function buildPayload(type,name,secret,existing){
    var dept=inferDept(name,existing&&existing.dept);
    var base={type:type,name:name||"",dept:dept,
      purpose:(existing&&existing.purpose)||"Đồng bộ dữ liệu nền tảng đã kết nối",
      note:(existing&&existing.note)||""};
    if(type==="pancake-pos")
      return Object.assign(base,{autoDetect:true,secret:secret});
    if(type==="neon")
      return Object.assign(base,{address:secret,authType:"none",secret:secret});
    if(type==="pancake-inbox"){
      if(secret.indexOf("|")<0)
        throw new Error("Nhập Pancake Inbox theo dạng PageID|Access Token.");
      return Object.assign(base,{secret:secret});
    }
    if(type==="google-sheets"||type==="google-drive"){
      var at=secret.indexOf("|");
      if(at<1)throw new Error("Nhập theo dạng ID|API Key.");
      return Object.assign(base,{address:secret.slice(0,at).trim(),
        authType:"query",secret:secret.slice(at+1).trim()});
    }
    if(type==="shopee"){
      if(secret.split("|").length<4)
        throw new Error("Nhập Shopee theo dạng PartnerID|PartnerKey|ShopID|AccessToken.");
      return Object.assign(base,{dept:"Shopee",secret:secret});
    }
    if(secret.indexOf("|")<0)
      throw new Error("Nhập theo dạng https://địa-chỉ-api|API Key.");
    return Object.assign(base,{secret:secret});
  }
  function selectAllScopes(j){
    var c=j&&j.connection;
    if(!c||c.type==="pancake-pos"||c.type==="neon"||c.type==="postgres"
        ||!Array.isArray(c.scopes)||!c.scopes.length)
      return Promise.resolve(j);
    return api("/api/connections/"+c.id+"/scopes","POST",
      {selectedScopeIds:c.scopes.map(function(s){return s.id;})});
  }
  function openShopPicker(scopes,selected,okLabel,onSave){
    var chosen={};
    (selected||[]).forEach(function(id){chosen[String(id)]=true;});
    var body='<p class="set-note">Tick đúng shop cần đồng bộ. '
      +'Shop không tick sẽ không đổ dữ liệu vào app.</p>'
      +(scopes.length?scopes.map(function(s){
        return '<label class="set-row set-item" style="cursor:pointer">'
          +'<span><b>'+esc(s.name||s.id)+'</b><span>Mã shop '
          +esc(s.id)+(s.detail?" · "+esc(s.detail):"")+'</span></span>'
          +'<input type="checkbox" data-vt-shop="'+esc(s.id)+'"'
          +(chosen[String(s.id)]?" checked":"")
          +' aria-label="Đồng bộ shop '+esc(s.name||s.id)+'"></label>';
      }).join("")
      :'<div class="empty"><b>Chưa thấy shop nào</b>'
        +'<p>Kiểm tra lại API Key và quyền shop của khóa.</p></div>');
    openModal("Chọn shop Pancake POS",
      "Quét thấy "+scopes.length+" shop khóa có quyền",
      body,okLabel,function(){
        var ids=Array.prototype.slice.call(
          document.querySelectorAll("[data-vt-shop]:checked"))
          .map(function(x){return x.getAttribute("data-vt-shop");});
        if(!ids.length){
          if(typeof toast==="function")
            toast("err","Tick ít nhất một shop cần đồng bộ");
          return;
        }
        busyModal(true,"Đang kết nối…");
        onSave(ids);
      });
    var cancel=document.getElementById("modalCancel");
    if(cancel)cancel.textContent="Hủy";
  }
  function openAdd(){
    if(!isAdmin()){toast("err","Chỉ Admin mới thêm kết nối");return;}
    var body=fieldHTML(["connPlatform","Nền tảng","select",
        PLATFORMS.map(function(p){return p[1];}),PLATFORMS[0][1]])
      +fieldHTML(["connName","Tên kết nối (có thể để trống)","text","",
        "Ví dụ: Pancake POS Vitot, Neon Sale, Neon Nhân viên",0])
      +fieldHTML(["connPassword","API Key Pancake POS","password","",
        "Dán API Key, khóa chỉ gửi lên máy chủ và lưu mã hóa",1])
      +'<div class="conn-conseq" id="vtConnHint">'+esc(PLATFORMS[0][3])+'</div>';
    openModal("Thêm kết nối","Chọn nền tảng, nhập tên và API Key/chuỗi kết nối",
      body,"Quét shop",function(){
        var type=platformByLabel(($("f_connPlatform")||{}).value)[0];
        var name=(($("f_connName")||{}).value||"").trim();
        var secret=(($("f_connPassword")||{}).value||"").trim();
        if(!secret){toast("err","Nhập API Key/chuỗi kết nối");return;}
        var data;
        try{data=buildPayload(type,name,secret,null);}
        catch(e){toast("err",e.message);return;}
        if(type==="pancake-pos"){
          busyModal(true,"Đang quét shop…");
          api("/api/connections/scan-draft","POST",data).then(function(j){
            busyModal(false);
            var scopes=(j.scan&&j.scan.scopes)||[];
            openShopPicker(scopes,[],"Kết nối shop đã tick",function(ids){
              api("/api/connections","POST",
                Object.assign({},data,{selectedScopeIds:ids}))
                .then(function(out){
                  afterMutation(out,"Đã kết nối Pancake POS · "
                    +ids.length+" shop đang đồng bộ");
                }).catch(fail);
            });
          }).catch(fail);
          return;
        }
        busyModal(true,"Đang kết nối…");
        api("/api/connections","POST",data)
          .then(selectAllScopes)
          .then(function(j){
            var c=j.connection||{};
            afterMutation(j,(c.status==="Lỗi kết nối"
              ?"Đã lưu cổng nhưng kết nối đang lỗi, kiểm tra lại khóa"
              :"Đã kết nối "+(c.name||platformOf(type)[1])));
          }).catch(fail);
      });
    var cancel=document.getElementById("modalCancel");
    if(cancel)cancel.textContent="Hủy";
    var sel=$("f_connPlatform");
    if(sel)sel.addEventListener("change",function(){
      var p=platformByLabel(sel.value);
      var label=document.querySelector('[data-field="connPassword"] label');
      if(label)label.textContent=p[2];
      var hint=$("vtConnHint"); if(hint)hint.textContent=p[3];
      var ok=document.getElementById("modalOk");
      if(ok)ok.textContent=p[0]==="pancake-pos"?"Quét shop":"Kết nối";
    });
  }
  function openEdit(c){
    if(!isAdmin()){toast("err","Chỉ Admin mới sửa kết nối");return;}
    if(!c){toast("err","Chưa tải được cổng kết nối, bấm Làm mới");return;}
    var p=platformOf(c.type);
    var body='<div class="conn-conseq"><b>'+esc(c.name)+'</b> · '
      +esc(c.typeLabel||p[1])+' · '+esc(statusOf(c)[0])
      +'<br>Khóa hiện tại: <span class="conn-masked">'
      +(c.hasSecret?"•••• đã cấu hình":"chưa có khóa")
      +'</span> · để trống ô khóa nếu giữ nguyên.</div>'
      +fieldHTML(["connName","Tên kết nối","text",c.name,"",1])
      +fieldHTML(["connPassword",p[2]+" mới (có thể để trống)",
        "password","","Để trống nếu giữ khóa hiện tại",0])
      +(c.type==="neon"||c.type==="postgres"
        ?'<div class="conn-conseq">Neon kết nối tất cả bảng theo quyền của chuỗi kết nối, không tick chọn bảng.</div>':"");
    openModal("Sửa kết nối "+c.name,c.typeLabel||p[1],body,"Lưu kết nối",
      function(){
        var name=(($("f_connName")||{}).value||"").trim();
        var secret=(($("f_connPassword")||{}).value||"").trim();
        if(!name){toast("err","Nhập tên kết nối");return;}
        var data;
        try{
          data=secret?buildPayload(c.type,name,secret,c)
            :{name:name,dept:c.dept,purpose:c.purpose,note:c.note||""};
        }catch(e){toast("err",e.message);return;}
        if(c.type==="pancake-pos")
          data.selectedScopeIds=c.selectedScopeIds||[];
        busyModal(true,"Đang lưu…");
        api("/api/connections/"+c.id,"PUT",data)
          .then(selectAllScopes)
          .then(function(j){
            afterMutation(j,"Đã lưu kết nối "+name);
          }).catch(fail);
      });
    var cancel=document.getElementById("modalCancel");
    if(cancel)cancel.textContent="Hủy";
  }
  function openShops(c){
    if(!c)return;
    api("/api/connections/"+c.id+"/scan","POST",{}).then(function(j){
      applyPayload(j);
      var fresh=realById(c.id)||c;
      openShopPicker(fresh.scopes||[],fresh.selectedScopeIds||[],
        "Lưu shop đã chọn",function(ids){
          api("/api/connections/"+c.id+"/scopes","POST",
            {selectedScopeIds:ids}).then(function(out){
              afterMutation(out,"Đã đồng bộ "+ids.length+" shop đã tick");
            }).catch(fail);
        });
    }).catch(fail);
  }
  function confirmDelete(c){
    openModal("Xóa kết nối "+c.name,
      "Cổng này sẽ ngừng đồng bộ. Dữ liệu đã có trong app không bị xóa.",
      "","Xóa kết nối",function(){
        busyModal(true,"Đang xóa…");
        api("/api/connections/"+c.id,"DELETE",{confirm:true})
          .then(function(j){afterMutation(j,"Đã xóa kết nối "+c.name);})
          .catch(fail);
      });
    var cancel=document.getElementById("modalCancel");
    if(cancel)cancel.textContent="Hủy";
  }
  function actBtnReal(label,kind,id,tone,icon){
    return '<button type="button" class="btn '+(tone||"gray")+' sm" '
      +'data-act="'+kind+'" data-arg="'+esc(id)+'">'+ic(icon||"check","sm")
      +'<span class="btn-label">'+esc(label)+'</span></button>';
  }
  connCard=function(c,overview){
    var real=realById(c.id);
    if(!real)return "";
    var st=statusOf(real);
    var selected=(real.scopes||[]).filter(function(s){return s.selected;});
    var detail="";
    if(real.type==="pancake-pos")
      detail=selected.length
        ?"Shop đang đồng bộ: "+selected.map(function(s){return s.name;}).join(", ")
        :"Chưa tick shop nào";
    else if(real.type==="neon"||real.type==="postgres")
      detail="Kết nối tất cả "+(real.selectedScopeCount||0)
        +" bảng · full quyền của chuỗi kết nối · không tick chọn bảng";
    else if(selected.length)
      detail="Đang kết nối: "+selected.map(function(s){return s.name;}).join(", ");
    var last=(real.lastSync&&real.lastSync.message)
      ||(real.lastTest&&real.lastTest.message)||"Chưa kiểm tra kết nối";
    var h='<article class="conn-card set-item" data-conn-card="'+esc(real.id)+'">'
      +'<div class="conn-head"><div class="conn-title"><b>'+esc(real.name)
      +'</b><span class="pill grey">'+esc(real.typeLabel||real.type)
      +'</span></div>'+pill(st[0],st[1])+'</div>'
      +'<p class="conn-dept">Phục vụ: <b>'+esc(real.dept||"Toàn hệ thống")
      +'</b>'+(real.note?" · "+esc(real.note):"")+'</p>'
      +(detail?'<div class="conn-foot">'+pill(detail,st[2]==="error"?"red":"green")+'</div>':"")
      +'<div class="conn-dept">'+esc(last)
      +'<br>Kiểm tra gần nhất: '+esc(fmtAt(
          (real.lastSync&&real.lastSync.at)||(real.lastTest&&real.lastTest.at)))
      +(!overview?'<br>Khóa kết nối: <span class="conn-masked">'
          +(real.hasSecret?"•••• đã cấu hình":"chưa có khóa")+'</span>':"")
      +'</div>';
    if(!overview&&isAdmin()){
      h+='<div class="conn-foot">'
        +actBtnReal("Kiểm tra","settings-conn",real.id,
          st[2]==="error"?"tinted":"gray","refresh")
        +(real.type==="pancake-pos"
          ?actBtnReal("Chọn shop","conn-shops",real.id,"tinted","grid"):"")
        +actBtnReal("Sửa","conn-edit",real.id,"gray","edit")
        +actBtnReal(real.enabled===false?"Bật":"Tắt","conn-toggle",
          real.id,"gray",real.enabled===false?"check":"x")
        +actBtnReal("Xóa","conn-delete",real.id,"danger-tinted","trash")
        +'</div>';
    }
    return h+'</article>';
  };
  connCardsHTML=function(overview){
    var conns=realConns();
    var neon=conns.filter(function(c){
      return c.type==="neon"||c.type==="postgres";});
    var rest=conns.filter(function(c){
      return c.type!=="neon"&&c.type!=="postgres";});
    var storage=payload&&payload.storage?payload.storage.message:"";
    var h='<p class="conn-dept set-item">'
      +(overview
        ?"Tổng quan trạng thái kết nối. Thêm, sửa, tắt và xóa cổng chỉ Admin thực hiện."
        :"Admin tự gắn nền tảng tại đây. POS quét shop rồi tick shop; Neon kết nối tất cả bảng, không tick chọn. Khóa lưu mã hóa phía máy chủ, không hiện lại.")
      +(storage?'<br>'+esc(storage):"")
      +(loadError?'<br><b>Chưa tải được cổng kết nối:</b> '+esc(loadError):"")
      +'</p>';
    if(!overview&&isAdmin())
      h+='<div class="set-actions set-item">'
        +actBtnReal("Thêm kết nối","conn-add","","primary","plus")
        +actBtnReal("Làm mới","conn-refresh","","gray","refresh")
        +actBtnReal(neonHealthBusy?"Đang kiểm tra Neon":"Kiểm tra 4 Neon","conn-neon-health","","tinted","shield")
        +'</div>';
    if(neonHealth&&!overview){
      h+=setSub("Kiểm tra 4 Neon Sale · Kho · Ship · Nhân viên");
      (neonHealth.groups||[]).forEach(function(g){
        var lines=(g.connections||[]).map(function(c){
          if(!c.ok)return esc(c.name)+" · "+esc(c.status)+(c.error?" · "+esc(c.error):"");
          var pr=c.privileges||{};
          var line=esc(c.name)+" · "+esc(c.status)+" · "+esc(c.latencyMs)+"ms · database "+esc(c.database)
            +" · "+esc(c.schemas)+" schema · "+esc(c.tables)+" bảng · "+esc(c.views)+" view"
            +" · quyền "+[pr.read?"đọc":"",pr.insert?"thêm":"",pr.update?"sửa":"",pr.delete?"xóa":""].filter(Boolean).join("/");
          if(c.staff)line+=" · bảng nhân sự "+esc(c.staff.table)
            +(c.staff.pinFormats?" · PIN mã hóa "+esc(c.staff.pinFormats.encrypted||0)
              +" · băm "+esc(c.staff.pinFormats.scrypt||0)
              +" · rõ "+esc(c.staff.pinFormats.plain||0)
              +" · thiếu "+esc(c.staff.pinFormats.missing||0):" · chưa thấy cột PIN");
          if(c.writeTest)line+=" · ghi thử "+(c.writeTest.ok?"đạt, đã hoàn tác":"lỗi"+(c.writeTest.error?" · "+esc(c.writeTest.error):""));
          return line;
        }).join("<br>");
        h+='<div class="set-row set-item"><div><b>Neon '+esc(g.group)+'</b><span>'
          +(g.configured?lines:"Chưa gắn cổng Neon cho nhóm này")
          +'</span></div>'+pill(g.ok?"Kết nối thành công":(g.configured?"Lỗi kết nối":"Chưa gắn"),
            g.ok?"green":(g.configured?"red":"grey"))+'</div>';
      });
      if(neonHealth.pinSource)
        h+='<p class="conn-dept set-item">'+esc(neonHealth.pinSource)+'</p>';
    }
    if(!conns.length)
      h+='<div class="set-row set-item"><div><b>Chưa có kết nối nào</b>'
        +'<span>'+(overview?"Admin chưa gắn nền tảng nào."
          :"Bấm Thêm kết nối, chọn Pancake POS hoặc Neon để bắt đầu.")
        +'</span></div></div>';
    if(rest.length)
      h+=setSub("Nền tảng bán hàng & đồng bộ")
        +'<div class="conn-grid">'+rest.map(function(c){
          return connCard(mapDemo(c),overview);}).join("")+'</div>';
    if(neon.length)
      h+=setSub("Cơ sở dữ liệu Neon · kết nối tất cả bảng")
        +'<div class="conn-grid">'+neon.map(function(c){
          return connCard(mapDemo(c),overview);}).join("")+'</div>';
    if(!overview&&isAdmin()&&payload&&payload.shopeeSchedule){
      var sch=payload.shopeeSchedule;
      h+=setSub("Cập nhật Shopee trong POS")
        +'<div class="set-row set-item"><div><b>Tự cập nhật Shopee hằng ngày</b>'
        +'<span>'+(sch.enabled?"Đang bật lúc "+esc(sch.time)
            :"Đang tắt")+' · giờ Việt Nam'
        +(sch.lastRunAt?" · chạy gần nhất "+esc(fmtAt(sch.lastRunAt)):"")
        +'</span></div><div class="set-ctl">'
        +'<input type="time" id="vtShopeeTime" value="'+esc(sch.time||"23:00")
        +'" aria-label="Giờ cập nhật Shopee">'
        +actBtnReal("Lưu giờ","conn-shopee-save","","gray","check")
        +actBtnReal("Cập nhật ngay","conn-shopee-run","","tinted","refresh")
        +'</div></div>';
    }
    return h;
  };
  openConnForm=function(c){ c?openEdit(realById(c.id)||c):openAdd(); };

  var origHandleAct=handleAct;
  handleAct=function(kind,arg,label,el){
    if(["conn-add","conn-edit","settings-conn","conn-shops",
        "conn-toggle","conn-delete","conn-refresh","conn-neon-health",
        "conn-shopee-save","conn-shopee-run"].indexOf(kind)<0)
      return origHandleAct(kind,arg,label,el);
    if(!isAdmin()){
      if(typeof toast==="function")
        toast("err","Chỉ Admin mới quản lí cổng kết nối");
      return;
    }
    var c=realById(arg);
    if(kind==="conn-add"){openAdd();return;}
    if(kind==="conn-edit"){openEdit(c);return;}
    if(kind==="conn-shops"){openShops(c);return;}
    if(kind==="conn-delete"){if(c)confirmDelete(c);return;}
    if(kind==="conn-neon-health"){
      if(neonHealthBusy)return;
      neonHealthBusy=true; renderScreen({preserve:true});
      api("/api/connections/neon-health","GET")
        .then(function(j){neonHealth=j;neonHealthBusy=false;renderScreen({preserve:true});
          if(typeof toast==="function")toast("ok","Đã kiểm tra 4 Neon");})
        .catch(function(e){neonHealthBusy=false;renderScreen({preserve:true});fail(e);});
      return;
    }
    if(kind==="conn-refresh"){
      load(true).then(function(){
        renderScreen({preserve:true});
        if(typeof toast==="function")
          toast(loadError?"err":"ok",
            loadError||"Đã làm mới danh sách kết nối");
      });
      return;
    }
    if(kind==="conn-shopee-save"||kind==="conn-shopee-run"){
      var time=(($("vtShopeeTime")||{}).value||"23:00");
      var path=kind==="conn-shopee-save"
        ?"/api/connections/shopee-schedule"
        :"/api/connections/shopee-schedule/run-now";
      api(path,"POST",kind==="conn-shopee-save"
        ?{time:time,enabled:true}:{})
        .then(function(j){
          afterMutation(j,j.message||"Đã cập nhật Shopee");
        }).catch(fail);
      return;
    }
    if(!c){toast("err","Chưa tải được cổng kết nối, bấm Làm mới");return;}
    if(el)el.disabled=true;
    var req=kind==="settings-conn"
      ?api("/api/connections/"+c.id+"/test","POST",{})
      :api("/api/connections/"+c.id+"/toggle","POST",
        {enabled:c.enabled===false});
    req.then(function(j){
      var fresh=(j.connections||[]).filter(function(x){
        return x.id===c.id;})[0]||c;
      afterMutation(j,kind==="settings-conn"
        ?(fresh.status==="Đang chạy"
          ?"Kết nối thành công: "+c.name
          :"Lỗi kết nối: "+c.name)
        :(fresh.enabled===false?"Đã tắt "+c.name:"Đã bật "+c.name));
    }).catch(function(e){
      if(el)el.disabled=false; fail(e);
    });
  };
  window.handleAct=handleAct;

  var origRenderScreen=renderScreen;
  renderScreen=function(opts){
    var out=origRenderScreen(opts);
    if(canView()&&document.body.classList.contains("authed")
        &&(state.screen==="cai-dat"||state.screen==="cai-dat-ket-noi")
        &&!loading&&(!loadedAt||Date.now()-loadedAt>=TTL)){
      var screen=state.screen;
      load(false).then(function(){
        if(state.screen===screen)origRenderScreen({preserve:true});
      });
    }
    return out;
  };
  window.renderScreen=renderScreen;
  window.vitotReloadConnections=function(){return load(true);};
})();
