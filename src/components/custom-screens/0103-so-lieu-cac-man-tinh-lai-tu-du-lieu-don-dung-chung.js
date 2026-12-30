"use strict";
CUSTOM.adminKho=function(){
  var wait=weighWaitCount();
  var h='<div class="kpi-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">'
    +[["scale","Phiếu cân chờ",wait+" <small>phiếu</small>","Chờ Kho cân","","",""],
      ["in","Đề xuất nhập chờ duyệt",state.khoSuggests.length+" <small>đề xuất</small>",
        state.khoSuggests.length?state.khoSuggests.map(function(g){return g.prodLabel;}).join(", "):"Không còn đề xuất chờ duyệt","","",""],
      ["alert","Dòng không khớp","2 <small>dòng</small>","Chờ June (Admin) xử lí","warn","",""]].map(kpiHTML).join("")+'</div>';
  var items=[];
  sortedWeighTickets().forEach(function(t){
    items.push({t:t.id+" · "+t.prod,
      s:"Phiếu cân · Sale "+t.sale+" tạo phiếu lúc "+(t.created||"")+(t.wait?" · "+t.wait:"")+(t.note?" · "+t.note:"")
        +(t.khoBy?" · Kho cân: "+t.khoBy:" · chờ Kho cân")+(t.kg?" · "+t.kg+" kg":""),
      badge:[t.status,t.status==="Đã cân xong"?"green":(t.status==="Đang cân"?"blue":"amber")],cat:"can",
      acts:[t.status==="Đã cân xong"
              ?["Xem ảnh cân","weigh-photo",t.id,"tinted","img"]
              :["Chi tiết","detail","Phiếu cân "+t.id+"|Sản phẩm:"+t.prod+"|Sale tạo phiếu:"+t.sale+"|Tạo lúc:"+(t.created||"")+"|Trạng thái:"+t.status,"gray","eye"]]});
  });
  state.stockIn.forEach(function(x){
    items.push({t:x.id+" · Phiếu nhập "+x.prod.charAt(0).toLowerCase()+x.prod.slice(1),
      s:x.by+" tạo · "+x.time+" · "+x.qty+" "+x.unit+" · có ảnh chụp",
      badge:[x.status,x.tone],cat:"nhap",
      acts:[["Chi tiết","stock-detail","in|"+x.id,"gray","eye"]]});
  });
  state.stockOut.forEach(function(x){
    items.push({t:x.id+" · Phiếu xuất "+x.prod.charAt(0).toLowerCase()+x.prod.slice(1),
      s:x.by+" tạo · "+x.time+" · "+x.qty+" "+x.unit+(x.why?" · "+x.why:"")+" · có ảnh chụp",
      badge:[x.status,x.tone],cat:"xuat",
      acts:[["Chi tiết","stock-detail","out|"+x.id,"gray","eye"]]});
  });
  state.khoChecks.forEach(function(c){
    items.push({t:c.id+" · Kiểm "+c.prod.charAt(0).toLowerCase()+c.prod.slice(1),
      s:c.s,amt:c.amt,badge:c.badge,cat:"kiem",
      acts:[["Chi tiết","detail","Phiếu kiểm "+c.prod+"|Người kiểm:"+c.by+"|Kết quả:"+c.badge[0],"gray","eye"]]});
  });
  state.khoProcess.forEach(function(c){
    items.push({t:c.id+" · "+c.title,s:c.s,badge:c.badge,cat:"che-bien",
      acts:[["Chi tiết","detail","Phiếu chế biến "+c.id+"|Nội dung:"+c.title+"|Người chế biến:"+c.by+"|Trạng thái:"+c.badge[0],"gray","eye"]]});
  });
  state.khoSuggests.forEach(function(g){
    items.push({t:g.id+" · Đề xuất nhập "+g.prod,
      s:g.by+" (Kho) đề xuất · "+g.qty+(g.note?" · "+g.note:""),
      badge:[g.status,"amber"],cat:"de-xuat",
      acts:[["Duyệt","go","admin:de-xuat-nhap","tinted","check"]]});
  });
  items.push({t:"Hàng chờ dòng không khớp",s:"Đoàn Thị Phương Mai quét đối soát · dòng không khớp chờ June (Admin) xử lí, chưa trừ kho",amt:"2 dòng",badge:["Chờ Admin","red"],cat:"doi-soat",
    acts:[["Xử lí","form:mismatch","primary","check"],["Chi tiết","detail","Dòng không khớp|Người quét đối soát:Đoàn Thị Phương Mai|Dòng 1:Chưa khớp tên sản phẩm|Dòng 2:Chưa khớp đơn vị tính|Trạng thái:Chưa trừ kho, chờ June (Admin)","gray","eye"]]});
  h+=itemsPanel({search:"Tìm phiếu, sản phẩm, tên tài khoản người tạo…",
    filters:[["all","Tất cả"],["can","Phiếu cân"],["nhap","Nhập"],["xuat","Xuất"],["kiem","Kiểm"],["che-bien","Chế biến"],["de-xuat","Đề xuất"],["doi-soat","Đối soát"]],
    items:items});
  return h;
};
/* Cài đặt Admin đúng 5 mục, mỗi chức năng nằm đúng một chỗ:
   Cài đặt hệ thống.
   Nhân sự và nhật ký thao tác ở menu Nhân sự & Hệ thống riêng.
   Cài đặt Kho chỉ nằm trong Vận hành, menu Kho chỉ giữ phiếu và số.
   Mục có công tắc/ô nhập thì lưu riêng từng mục, chưa lưu có nhãn;
   mục hành động (Kết nối, Cá nhân) áp dụng ngay khi bấm. */
var SET_BLOCKS={
  "ket-noi":{label:"Kết nối",keys:[]},
  "bao-mat":{label:"Bảo mật",keys:["blockForeignIp","ipDept_sale","ipDept_kho","ipDept_vandon","ipDept_ship","ipAllowlist","autoLogout","autoLogoutMins","sessionDays","pinThrottle","deviceRegister","shipDeviceExempt"]},
  "phan-quyen":{label:"Phân quyền",keys:["permLevels"]},
  "van-hanh":{label:"Vận hành",keys:["weighHoldMins","weighSpeaker","geminiKg","locGate","gpsPrimary","onlineCheckin","locPingMins","randomCheck","randomTimeoutMins","locRadiusM","instantUpdate","wifiRequire","wifiName","wifiIp","otCapMonthHours","companyLat","companyLng"]},
  "ca-nhan":{label:"Cá nhân",keys:[]}
};
/* Phân quyền 4 mức. Giám đốc nhìn thấy toàn bộ như Admin, chỉ
   Cài đặt không đầy đủ: Bảo mật, Phân quyền chỉ Admin thấy;
   Giám đốc xem tổng quan Kết nối, chỉ xem Vận hành và dùng
   Cá nhân của mình.
   Chuẩn từng bộ phận: mức mặc định của bộ phận + quản lí được
   chỉ định; ai khác hai thứ đó là khác chuẩn. */
var PERM_LEVELS=["Admin toàn quyền","Giám đốc","Quản lí bộ phận","Nhân viên"];
var PERM_STD={
  sale:{def:"Nhân viên",mgrs:[]},
  kho:{def:"Nhân viên",mgrs:["Đoàn Thị Phương Mai"]},
  vandon:{def:"Nhân viên",mgrs:["Vận đơn trực ca"]},
  ship:{def:"Nhân viên",mgrs:[]}
};
function permStdLevel(p){
  var std=PERM_STD[p.dept];
  if(!std) return "Nhân viên";
  return std.mgrs.indexOf(p.name)>=0?"Quản lí bộ phận":std.def;
}
function permLevelOf(levels,p){ return levels[p.name]||permStdLevel(p); }
var settingsQuery="";
/* Chỉ khóa June thật chạm vào mới tính chưa lưu. Dữ liệu tải về
   thay state.settings sau khi nháp đã tạo từ mặc định không được
   biến Bảo mật/Vận hành thành thay đổi giả mỗi lần tải lại. */
var settingsTouchedKeys={};
function markSettingsTouched(key){ if(key)settingsTouchedKeys[key]=true; }
function clearSettingsTouched(block){
  if(!block){ settingsTouchedKeys={}; return; }
  (SET_BLOCKS[block]?SET_BLOCKS[block].keys:[]).forEach(function(k){
    delete settingsTouchedKeys[k]; });
}
function syncSettingsDraftFromSaved(){
  var touched=Object.keys(settingsTouchedKeys);
  var old=state.settingsDraft||{};
  var next=JSON.parse(JSON.stringify(state.settings||{}));
  touched.forEach(function(k){
    if(Object.prototype.hasOwnProperty.call(old,k))
      next[k]=JSON.parse(JSON.stringify(old[k]));
  });
  state.settingsDraft=next;
  return next;
}
function settingsDraft(){
  if(!state.settingsDraft)
    state.settingsDraft=JSON.parse(JSON.stringify(state.settings));
  return state.settingsDraft;
}
function setBlockDirty(block){
  var d=settingsDraft();
  return SET_BLOCKS[block].keys.some(function(k){
    return !!settingsTouchedKeys[k]
      &&JSON.stringify(d[k])!==JSON.stringify(state.settings[k]);
  });
}
function dirtySetBlocks(){
  return Object.keys(SET_BLOCKS).filter(setBlockDirty);
}
function setOnOff(v){ return v?"Bật":"Tắt"; }
function setSwitchCtl(key,label,on){
  return '<span class="set-state'+(on?" on":"")+'" data-set-state>'+setOnOff(on)+'</span>'
    +'<label class="switch"><input type="checkbox" data-set-key="'+key+'"'
    +(on?" checked":"")+' aria-label="'+esc(label)+'"><span class="tr"></span></label>';
}
function setSwitchRow(key,label,sub){
  var d=settingsDraft();
  return '<div class="set-row set-item"><div><b>'+esc(label)+'</b><span>'+esc(sub)+'</span></div>'
    +'<div class="set-ctl">'+setSwitchCtl(key,label,!!d[key])+'</div></div>';
}
function setInputRow(key,label,sub,type,unit){
  var d=settingsDraft();
  return '<div class="set-row set-item"><div><b>'+esc(label)+'</b><span>'+esc(sub)+'</span></div>'
    +'<div class="set-ctl"><input type="'+type+'" data-set-key="'+key+'" value="'+esc(d[key])+'" aria-label="'+esc(label)+'">'
    +(unit?'<span class="set-unit">'+esc(unit)+'</span>':"")+'</div></div>';
}
function setActionRow(label,sub,ctl){
  return '<div class="set-row set-item"><div><b>'+esc(label)+'</b><span>'+esc(sub)+'</span></div>'+ctl+'</div>';
}
function setSub(t){ return '<div class="set-sub">'+esc(t)+'</div>'; }
/* Cổng kết nối: thẻ nhỏ gọn trong mục Kết nối duy nhất.
   Admin thấy đầy đủ hạn mức, khóa dạng che, nút kiểm tra và icon
   bút sửa cấu hình. Giám đốc chỉ xem tổng quan trạng thái.
   Nhân viên không có màn Cài đặt nên không thấy các cổng này. */
var CONN_TYPES=["Cơ sở dữ liệu Neon","POS bán hàng","Bảng tính","Lưu trữ đám mây","Dự phòng đám mây","Khác"];
function connById(id){
  return state.connections.filter(function(c){return c.id===id;})[0]||null;
}
function connStatus(c){
  if((c.id==="drive"||c.id==="sheets")&&!state.settings.googleConnected) return "error";
  return c.status||"run";
}
function connOk(c){ return connStatus(c)==="run"; }
function connQuotaPct(q){ return q&&q.limit?Math.round(q.used/q.limit*100):0; }
function connMaxPct(c){
  if(!c.quota||!c.quota.length) return 0;
  return Math.max.apply(null,c.quota.map(connQuotaPct));
}
function connTone(pct){ return pct>=90?"red":pct>=70?"amber":"green"; }
function fmtQuotaNum(n){ return String(n).replace(".",","); }
function connStatusPill(c){
  var st=connStatus(c);
  return st==="run"?pill("Đang chạy","green")
    :st==="wait"?pill("Đang chờ","amber"):pill("Lỗi kết nối","red");
}
function connCard(c,overview){
  var st=connStatus(c), maxPct=connMaxPct(c);
  var h='<article class="conn-card set-item" data-conn-card="'+esc(c.id)+'">'
    +'<div class="conn-head"><div class="conn-title"><b>'+esc(c.name)+'</b>'
    +'<span class="pill grey">'+esc(c.type)+'</span></div>'
    +connStatusPill(c)
    +(!overview&&maxPct>=90?pill("Gần hết hạn mức","red")
      :!overview&&maxPct>=70?pill("Sắp chạm hạn mức","amber"):"")
    +'</div>'
    +'<p class="conn-dept">Phục vụ: <b>'+esc(c.dept||"Toàn hệ thống")+'</b> · '+esc(c.note||"")+'</p>';
  if(overview){
    /* Giám đốc: chỉ mức cảnh báo chung, không số hạn mức chi tiết,
       không khóa dạng che, không nút kiểm tra/sửa */
    if(c.quota&&c.quota.length)
      h+='<div class="conn-meta">Hạn mức tháng: <b>'
        +(maxPct>=90?"gần hết":maxPct>=70?"sắp chạm":"bình thường")
        +'</b> · chi tiết chỉ Admin thấy</div>';
  }else if(c.quota&&c.quota.length){
    h+=c.quota.map(function(q){
      var pct=connQuotaPct(q), tone=connTone(pct);
      return '<div class="conn-q"><div class="conn-q-top"><span>'+esc(q.label)
        +'</span><b>'+fmtQuotaNum(q.used)+'/'+fmtQuotaNum(q.limit)+' '+esc(q.unit)
        +' · '+pct+'%</b></div></div>';
    }).join("");
  }else if(c.id!=="oracle"){
    h+='<div class="conn-meta">Hạn mức tháng: không áp hạn mức trong demo</div>';
  }
  h+='<div class="conn-meta">'
    +(st==="error"?"Lỗi kết nối mẫu minh họa · ":"")
    +esc(c.lastKind||"kiểm tra")+' gần nhất '+esc(c.last||"—")
    +(!overview?'<br>Khóa kết nối: <span class="conn-masked">'+esc(c.masked||"•••••••• · đã cấu hình")+'</span>':"")
    +'</div>';
  if(!overview){
    h+='<div class="conn-foot">'
      +'<button type="button" class="btn gray sm icon-only" data-act="conn-edit" data-arg="'+esc(c.id)
      +'" aria-label="Sửa cấu hình cổng '+esc(c.name)+'" title="Sửa cấu hình">'+ic("edit","sm")+'</button>'
      +actBtn(["Kiểm tra kết nối","settings-conn",c.id,st==="error"?"tinted":"gray","refresh"],true)
      +'</div>';
  }
  return h+'</article>';
}
function connCardsHTML(overview){
  var neon=state.connections.filter(function(c){return c.type==="Cơ sở dữ liệu Neon";});
  var rest=state.connections.filter(function(c){return c.type!=="Cơ sở dữ liệu Neon";});
  var h='<p class="set-note set-item">'
    +(overview
      ?"Tổng quan trạng thái các cổng kết nối. Chi tiết hạn mức, khóa kết nối và sửa cấu hình chỉ Admin thấy đầy đủ."
      :"Hạn mức Neon số thật 08:14 18/12/2026 · vàng từ 70%, đỏ từ 90% hạn mức tháng. Khóa kết nối chỉ hiện dạng che, không hiện đầy đủ.")
    +'</p>';
  if(neon.length)
    h+=setSub("Cơ sở dữ liệu Neon · 4 dự án một tài khoản")
      +'<div class="conn-grid">'+neon.map(function(c){return connCard(c,overview);}).join("")+'</div>';
  if(rest.length)
    h+=setSub("Cổng ngoài & dự phòng")
      +'<div class="conn-grid">'+rest.map(function(c){return connCard(c,overview);}).join("")+'</div>';
  if(!overview)
    h+='<div class="set-actions set-item">'
      +actBtn(["Thêm cổng kết nối","conn-add","","tinted","plus"],true)+'</div>';
  return h;
}
/* Sửa/thêm cổng kết nối (chỉ Admin): hiện đối tượng + hậu quả,
   nhập lại PIN 6 số, ghi nhật ký. Khóa mới không lưu giá trị vào
   state/nhật ký, chỉ ghi đã thay khóa; thẻ vẫn hiện dạng che. */
function openConnForm(c){
  var fields=[
    ["connName","Tên cổng kết nối","text",c?c.name:"","Ví dụ: Neon · Sale, POS Pancake",1],
    ["connType","Loại cổng","select",CONN_TYPES,c?c.type:"Khác"],
    ["connDept","Bộ phận phục vụ","text",c?(c.dept||""):"","Ví dụ: Sale, Kho, Ship · Vận đơn, Toàn hệ thống",1],
    ["connNote","Ghi chú","text",c?(c.note||""):"","Cổng này dùng để làm gì",0],
    ["connKey","Khóa kết nối mới (có thể để trống)","password","","Để trống nếu giữ khóa hiện tại · không hiện lại sau khi lưu",0],
    ["connPin","Nhập lại PIN Admin (6 số)","password","","Nhập PIN để xác nhận thay đổi cấu hình",1]
  ];
  var conseq='<div class="conn-conseq"><b>Đối tượng:</b> '
    +(c?esc(c.name)+" · phục vụ "+esc(c.dept||"Toàn hệ thống")
       :"cổng kết nối mới")
    +'<br><b>Hậu quả:</b> thay đổi cấu hình có thể làm '
    +esc(c?(c.dept||"bộ phận liên quan"):"bộ phận liên quan")
    +' mất kết nối tới khi kiểm tra lại thành công; dữ liệu hiện có không bị xóa. '
    +'Khóa hiện tại: <span class="conn-masked">'+esc(c?(c.masked||"•••••••• · đã cấu hình"):"chưa cấu hình")
    +'</span> · thay đổi được ghi nhật ký tên tài khoản Admin, không ghi giá trị khóa/PIN.</div>';
  openModal(c?"Sửa cấu hình cổng kết nối":"Thêm cổng kết nối",
    c?c.name+" · "+(connStatus(c)==="run"?"đang chạy":connStatus(c)==="wait"?"đang chờ":"lỗi kết nối")
      :"Cổng mới hiện ngay trong mục Kết nối kèm trạng thái",
    conseq+fields.map(fieldHTML).join(""),
    c?"Lưu cấu hình":"Thêm cổng",
    function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa đủ thông tin cổng kết nối"); return; }
      if(!/^\d{6}$/.test(v.connPin)){
        var wrap=document.querySelector('[data-field="connPin"]');
        if(wrap) wrap.classList.add("invalid");
        toast("err","PIN chưa đúng định dạng 6 số, chưa lưu cấu hình");
        return;
      }
      var name=v.connName.trim();
      var dup=state.connections.some(function(x){
        return x!==c&&x.name.toLowerCase()===name.toLowerCase();
      });
      if(dup){ toast("err","Đã có cổng kết nối tên “"+name+"” rồi"); return; }
      var keyChanged=!!v.connKey;
      if(c){
        c.name=name; c.type=v.connType; c.dept=v.connDept.trim(); c.note=v.connNote.trim();
        if(keyChanged) c.masked="•••••••• · đã cấu hình";
        closeModal();
        pushActivity(MY_ADMIN,"Sửa cấu hình cổng kết nối "+name,
          "Phục vụ "+c.dept+" · "+(keyChanged?"đã thay khóa kết nối (không ghi giá trị)":"giữ khóa hiện tại")
          +" · đã nhập lại PIN");
        toast("ok","Đã lưu cấu hình "+name+" · bấm Kiểm tra kết nối để xác nhận");
      }else{
        var nc={id:"conn-"+Date.now(),name:name,type:v.connType,dept:v.connDept.trim(),
          note:v.connNote.trim(),status:"run",lastKind:"kiểm tra",
          last:nowTime()+" hôm nay",masked:"•••••••• · đã cấu hình",quota:null};
        state.connections.push(nc);
        closeModal();
        pushActivity(MY_ADMIN,"Thêm cổng kết nối "+name,
          "Phục vụ "+nc.dept+" · đã nhập lại PIN · khóa chỉ hiện dạng che");
        toast("ok","Đã thêm cổng "+name+" · đang chạy");
      }
      renderPreservingScroll();
    });
}
function setBlockPanel(meta,body){
  var dirty=meta.saveable&&setBlockDirty(meta.block);
  var h='<section class="panel set-panel'+(dirty?" set-dirty":"")+(meta.locked?" set-locked":"")+'" id="set-'+meta.block+'" data-set-block="'+meta.block+'">'
    +'<div class="set-head"><span class="chip '+meta.color+'">'+ic(meta.icon)+'</span>'
    +'<div class="set-head-txt"><h3>'+esc(meta.title)+'</h3>'
    +'<p class="set-sum">'+esc(meta.sum)+'</p></div>'
    +(meta.badge?pill(meta.badge[0],meta.badge[1]):"")
    +(meta.saveable?'<span data-set-dirty'+(dirty?"":" hidden")+'>'+pill("Chưa lưu","amber")+'</span>':"")
    +'</div><div class="set-body">'+body+'</div>';
  if(meta.saveable){
    h+='<div class="set-foot"><span class="set-foot-st" data-set-foot-st>'
      +ic(dirty?"alert":"check","sm")+(dirty?"Có thay đổi chưa lưu":"Đã lưu")+'</span>'
      +'<button type="button" class="btn gray sm" data-act="settings-revert" data-arg="'+meta.block+'"'
      +(dirty?"":" disabled")+'>'+ic("refresh")+'<span class="btn-label">Hoàn tác</span></button>'
      +'<button type="button" class="btn primary sm" data-act="settings-save" data-arg="'+meta.block+'"'
      +(dirty?"":" disabled")+'>'+ic("check")+'<span class="btn-label">'+esc(meta.save)+'</span></button>'
      +'</div>';
  }
  return h+'</section>';
}
CUSTOM.settings=function(){
  var isDir=isDirector(), me=DEPTS[state.dept];
  var s=state.settings, d=settingsDraft();
  var pendingDevices=[],primaryDevices=[];
  Object.keys(state.devices||{}).forEach(function(name){
    (state.devices[name]||[]).forEach(function(dev,i){
      if(dev.status==="Đang dùng") primaryDevices.push({name:name,dev:dev,idx:i});
    });
  });
  var pinCount=state.pinRequests.length;
  var ipOn=ERR_DEPTS.filter(function(dept){return s["ipDept_"+dept[0]];})
    .map(function(dept){return dept[1];});
  var ipDraft=Array.isArray(d.ipAllowlist)?d.ipAllowlist:(state.ipAllowlist||[]);
  var ipWarn=ipOn.length>0&&!ipDraft.length;
  var belowMin=0;
  var ks=state.khoSettings;
  var googleOk=!!s.googleConnected;
  var connErrList=state.connections.filter(function(c){return connStatus(c)==="error";});
  var connErr=connErrList.length;
  var connWait=state.connections.filter(function(c){return connStatus(c)==="wait";}).length;
  var connRun=state.connections.filter(function(c){return connStatus(c)==="run";}).length;
  var connNear=state.connections.filter(function(c){return connMaxPct(c)>=70;}).length;
  var waitTotal=pinCount;
  /* Ai khác chuẩn phân quyền, tính theo bản nháp đang sửa */
  var permDiff=state.staffList.filter(function(p){
    return permLevelOf(d.permLevels,p)!==permStdLevel(p);
  });
  var permCount={};
  PERM_LEVELS.forEach(function(l){ permCount[l]=0; });
  permCount["Admin toàn quyền"]=1; /* June */
  permCount["Giám đốc"]=1; /* tài khoản Giám đốc */
  state.staffList.forEach(function(p){ var lv=permLevelOf(d.permLevels,p); if(permCount[lv]!=null)permCount[lv]++; });

  var groups=[
    {block:"ket-noi",icon:"globe",color:"blue",title:"Kết nối",saveable:false,
     badge:connErr?[connErr+" lỗi","red"]:connNear?[connNear+" sắp chạm hạn mức","amber"]:null,
     navBadge:connErr||null,
     sum:connRun+" cổng đang chạy"
       +(connErr?" · "+connErr+" lỗi":"")+(connWait?" · "+connWait+" đang chờ":"")
       +(connNear?" · "+connNear+" sắp chạm hạn mức":"")},
    {block:"bao-mat",icon:"shield",color:"orange",title:"Bảo mật",
     saveable:true,save:"Lưu bảo mật",
     badge:waitTotal?[waitTotal+" chờ duyệt","amber"]:null,navBadge:waitTotal||null,
     sum:"Giới hạn IP nước ngoài "+setOnOff(s.blockForeignIp).toLowerCase()
       +" · tự đăng xuất "+(s.autoLogout?s.autoLogoutMins+" phút":"tắt")
       +" · "+state.onlineUsers.length+" đang online"},
    {block:"phan-quyen",icon:"key",color:"purple",title:"Phân quyền",
     saveable:true,save:"Lưu phân quyền",
     badge:permDiff.length?[permDiff.length+" khác chuẩn","amber"]:null,
     navBadge:permDiff.length||null,
     sum:"4 mức quyền · Giám đốc xem như Admin, Cài đặt giới hạn"
       +(permDiff.length?" · "+permDiff.length+" người khác chuẩn bộ phận":"")},
    {block:"van-hanh",icon:"settings",color:"green",title:"Vận hành",
     saveable:true,save:"Lưu vận hành",
     badge:belowMin?[belowMin+" mặt hàng dưới tồn tối thiểu","amber"]:null,
     sum:"Cài đặt Kho, cân hàng, cổng vị trí chấm công"
       +(belowMin?" · "+belowMin+" mặt hàng dưới tồn tối thiểu":"")},
    {block:"ca-nhan",icon:"user",color:"teal",title:"Cá nhân",saveable:false,
     sum:(me.user===me.role?me.user:me.user+" · "+me.role)+" · sáng/tối, đổi PIN, đăng xuất"}
  ];

  var bodies={};

  /* 1 · Kết nối: thẻ cổng kết nối (Neon theo bộ phận, POS, Sheets,
     Drive, Oracle chờ). Admin thấy đầy đủ; Giám đốc bị thay bằng
     bản tổng quan ở khối phạm vi Giám đốc phía dưới. */
  bodies["ket-noi"]=connCardsHTML(false);

  /* 2 · Bảo mật: ai được vào hệ thống */
  bodies["bao-mat"]=setSub("Truy cập & IP")
    +setSwitchRow("blockForeignIp","Giới hạn đăng nhập IP nước ngoài","Đăng nhập từ IP ngoài Việt Nam chưa vào được và có ghi nhật ký")
    +setActionRow("Chỉ dùng IP nội bộ theo bộ phận",
      "Bật bộ phận nào thì bộ phận đó chỉ đăng nhập được từ danh sách IP nội bộ dưới · Admin luôn mở mọi nơi · chỉ xét lúc đăng nhập","")
    +'<div class="set-pair">'
    +ERR_DEPTS.map(function(dept){
      return setSwitchRow("ipDept_"+dept[0],"IP nội bộ · "+dept[1],
        d["ipDept_"+dept[0]]?"Đang giới hạn "+dept[1]+" theo danh sách IP":"Chưa giới hạn "+dept[1]);
    }).join("")
    +'</div>'
    +(ipWarn?setActionRow("Danh sách IP nội bộ đang trống",
        "Đã bật giới hạn nhưng chưa có IP nào nên chưa giới hạn ai · thêm IP tại văn phòng rồi mới áp dụng thật",
        pill("Chưa giới hạn ai","amber")):"")
    +'<div class="rows">'
    +(ipDraft.length?ipDraft.map(function(ip){
        return rowHTML({t:ip,s:"IP nội bộ được phép đăng nhập · June (Admin) thêm",
          badge:["Được phép","green"],
          acts:[["Xóa IP "+ip,"settings-del-ip",ip,"danger-tinted","trash"]]});
      }).join("")
      :rowHTML({t:"Chưa có IP nội bộ nào",s:"Thêm IP hiện tại tại văn phòng để bắt đầu giới hạn theo bộ phận",badge:["Trống","grey"],acts:[]}))
    +'</div><div class="set-actions set-item">'
    +actBtn(["Thêm IP hiện tại","settings-add-my-ip","","tinted","pin"],true)
    +actBtn(["Thêm IP","form:ip-add","","gray","plus"],true)+'</div>'
    +setSub("Phiên đăng nhập")
    +setSwitchRow("autoLogout","Tự đăng xuất khi không dùng","Báo trước 60 giây kèm nút Tiếp tục sử dụng · đang thao tác thì bình thường")
    +'<div class="set-pair">'
    +setInputRow("autoLogoutMins","Thời gian không dùng thì đăng xuất","Áp mọi thiết bị, mọi bộ phận","number","phút")
    +setInputRow("sessionDays","Giữ phiên đăng nhập","Lên bản mới không đăng xuất, giữ nguyên tác vụ đang làm","number","ngày")
    +'</div>'
    +setSwitchRow("pinThrottle","Tạm dừng khi đoán PIN","Sai PIN 5 lần trong 10 phút theo IP sẽ tạm dừng đăng nhập")
    +setSub("Thiết bị đang dùng")
    +setSwitchRow("deviceRegister","Ghi nhận thiết bị đang dùng","Đăng nhập đúng PIN tự ghi nhận thiết bị hiện tại và đăng xuất phiên cũ · đổi trình duyệt cùng máy không cần Admin duyệt · Ship miễn đăng ký")
    +'<div class="rows">'
    +(primaryDevices.length
      ?primaryDevices.map(function(x){
        return rowHTML({t:x.name+" · "+x.dev.name,
          s:"Thiết bị đang dùng · thấy gần nhất "+(x.dev.time||"—")
            +(x.dev.ip?" · IP "+x.dev.ip:""),
          badge:["Đang dùng","green"],
          acts:[["Thu hồi","device-revoke",x.name+"|"+x.idx,"danger-tinted","trash"]]});
      }).join("")
      :rowHTML({t:"Chưa ghi nhận thiết bị đang dùng",s:"Đăng nhập đúng PIN sẽ tự ghi nhận thiết bị hiện tại · Ship miễn đăng ký",badge:["Trống","grey"],acts:[]}))
    +'</div>'
    +setSub("Cấp PIN tạm"+(pinCount?" · "+pinCount+" chờ duyệt":""))
    +'<div class="rows">'
    +(pinCount?state.pinRequests.map(function(r){
        return rowHTML({t:r.name,s:r.dept+" · gửi yêu cầu "+r.time+" · chờ June (Admin) duyệt cấp PIN tạm",
          badge:["Chờ duyệt","amber"],
          acts:[["Cấp PIN tạm","pin-approve",r.id||r.name,"primary","key"],
                ["Từ chối","pin-reject",r.id||r.name,"danger-tinted","x"]]});
      }).join("")
      :rowHTML({t:"Không có yêu cầu quên PIN",s:"Nhân viên quên PIN gửi yêu cầu sẽ hiện tại đây",badge:["Trống","grey"],acts:[]}))
    +'</div><div class="set-actions set-item">'
    +actBtn(["Cấp PIN tạm","form:temp-pin","","tinted","key"],true)+'</div>'
    +'<p class="set-note set-item">PIN tạm dùng một lần, hết hạn 30 phút, đăng nhập xong đổi PIN mới ngay · không gửi PIN qua Facebook.</p>'
    +(state.pinStorage?'<p class="set-note set-item">Dạng lưu PIN: lưu thẳng '
      +(state.pinStorage.plain||0)+' · mã hóa hai chiều còn '
      +(state.pinStorage.encrypted||0)+' · băm một chiều '
      +(state.pinStorage.hashedWaitingLogin||0)+' · chưa đặt '
      +(state.pinStorage.empty||0)
      +((state.pinStorage.other||0)?' · sai định dạng '
        +state.pinStorage.other:'')
      +((state.pinStorage.temp&&(state.pinStorage.temp.total||0))
        ?' · PIN tạm: thẳng '+(state.pinStorage.temp.plain||0)
          +' · hai chiều '+(state.pinStorage.temp.encrypted||0)
          +' · băm một chiều '+(state.pinStorage.temp.hashed||0):'')
      +'</p>':"")
    +(state.pinHealth&&state.pinHealth.issues&&state.pinHealth.issues.length
      ?setSub("Tài khoản lỗi PIN ("+state.pinHealth.issues.length+")")
        +'<div class="rows">'
        +state.pinHealth.issues.map(function(x){
          return rowHTML({t:x.name+(x.boPhan?" · "+x.boPhan:""),
            s:x.reason,badge:["Cần xử lí","amber"],acts:[]});
        }).join("")+'</div>'
      :(state.pinHealth
        ?'<p class="set-note set-item">Không có tài khoản lỗi PIN.</p>':""))
    +setSub("Tài khoản đang online ("+state.onlineUsers.length+")")
    +'<div class="rows">'
    +(state.onlineUsers.length?state.onlineUsers.map(function(o){
      return rowHTML({t:o.name,
        s:o.dept+" · "+o.doing+" · "+o.device+" · hoạt động "+o.last,
        badge:["Đang online","green"],
        acts:[["Chi tiết","detail",o.name+"|Bộ phận:"+o.dept+"|Đang làm:"+o.doing+"|Thiết bị:"+o.device+"|Hoạt động gần nhất:"+o.last,"gray","eye"]]
          .concat(o.isMe?[]:[["Đăng xuất","force-logout",o.id||o.name,"danger-tinted","x"]])});
    }).join("")
    :rowHTML({t:"Không có ai đang online",s:"Tài khoản đăng nhập sẽ hiện tại đây",badge:["Trống","grey"],acts:[]}))
    +'</div>';

  /* 3 · Phân quyền: 4 mức, chuẩn theo bộ phận, ngoại lệ hiện rõ */
  var permLevelDesc={
    "Admin toàn quyền":"June · toàn bộ quyền, kể cả quyền mới sau này",
    "Giám đốc":"Nhìn thấy toàn bộ như Admin · Cài đặt xem tổng quan Kết nối, chỉ xem Vận hành và Cá nhân; không thấy Bảo mật, Phân quyền",
    "Quản lí bộ phận":"Quản lí việc và người trong bộ phận của mình",
    "Nhân viên":"Làm việc của mình đúng bộ phận được giao"
  };
  bodies["phan-quyen"]=setSub("Bốn mức quyền")
    +'<div class="rows">'
    +PERM_LEVELS.map(function(l){
      return rowHTML({t:l,s:permLevelDesc[l],
        badge:[permCount[l]+" người",l==="Admin toàn quyền"?"blue":l==="Giám đốc"?"green":"grey"],acts:[]});
    }).join("")
    +'</div>'
    +setSub("Chuẩn theo bộ phận")
    +'<div class="rows">'
    +state.departments.map(function(dept){
      var std=PERM_STD[dept.key];
      var n=state.staffList.filter(function(p){return p.dept===dept.key;}).length;
      return rowHTML({t:dept.label,
        s:"Chuẩn "+std.def.toLowerCase()
          +(std.mgrs.length?" · quản lí: "+std.mgrs.join(", "):" · chưa chỉ định quản lí")
          +" · "+n+" người",
        badge:["Chuẩn","green"],acts:[]});
    }).join("")
    +'</div>'
    +setSub("Khác chuẩn"+(permDiff.length?" ("+permDiff.length+")":""))
    +'<div class="rows">'
    +(permDiff.length?permDiff.map(function(p){
        return rowHTML({t:p.name,
          s:deptByKey(p.dept).label+" · đang "+permLevelOf(d.permLevels,p)
            +" · chuẩn "+permStdLevel(p),
          badge:["Khác chuẩn","amber"],
          acts:[["Về chuẩn","perm-reset",p.name,"tinted","refresh"]]});
      }).join("")
      :rowHTML({t:"Mọi người đúng chuẩn",s:"Không có ngoại lệ phân quyền nào",badge:["Đúng chuẩn","green"],acts:[]}))
    +'</div>'
    +setSub("Mức quyền từng người")
    +setActionRow("June","Admin · mức cao nhất, không đổi được",
        pill("Admin toàn quyền","blue"))
    +setActionRow("Giám đốc","Xem toàn bộ như Admin · Cài đặt giới hạn, không đổi tại đây",
        pill("Giám đốc","green"))
    +state.staffList.map(function(p){
      var cur=permLevelOf(d.permLevels,p);
      var diff=cur!==permStdLevel(p);
      return '<div class="set-row set-item'+(diff?" set-diff":"")+'"><div><b>'+esc(p.name)
        +(diff?' '+pill("Khác chuẩn","amber"):"")
        +'</b><span>'+esc((p.role===deptByKey(p.dept).label?p.role
            :deptByKey(p.dept).label+" · "+p.role)+" · chuẩn "+permStdLevel(p))+'</span></div>'
        +'<div class="set-ctl"><select data-perm-level="'+esc(p.name)+'" aria-label="Mức quyền của '+esc(p.name)+'">'
        +(["Quản lí bộ phận","Nhân viên"].indexOf(cur)>=0?[]:[cur]).map(function(l){
          return '<option selected disabled>'+esc(l)+'</option>';
        }).join("")
        +["Quản lí bộ phận","Nhân viên"].map(function(l){
          return '<option'+(cur===l?" selected":"")+'>'+esc(l)+'</option>';
        }).join("")+'</select></div></div>';
    }).join("");

  /* 4 · Vận hành: Cài đặt Kho duy nhất tại đây + cân hàng + chấm công */
  bodies["van-hanh"]=setSub("Cài đặt Kho")
    +'<div class="rows">'
    +'<div class="vt-unit-card"><div class="vt-unit-head"><div>'
    +'<b>Đơn vị tính kho</b>'
    +'<span>Danh mục đơn vị tính được sử dụng trong các biểu mẫu kho.</span>'
    +'</div><span class="vt-unit-badge" data-vt-units-count>'
    +ks.units.length+' đơn vị</span></div>'
    +'<div class="vt-unit-grid" data-vt-units></div>'
    +'<div class="vt-unit-add" data-vt-unit-addbox>'
    +'<b>Thêm đơn vị tính</b><div class="vt-unit-addrow">'
    +'<input type="text" data-vt-unit-new maxlength="40"'
    +' placeholder="Nhập tên đơn vị tính..." aria-label="Tên đơn vị tính mới">'
    +'<button type="button" class="vt-unit-addbtn" data-vt-unit-add-inline>'
    +'<span aria-hidden="true">+</span> Thêm</button></div>'
    +'<span class="vt-unit-perm">Chỉ Admin, Giám đốc và Quản lí kho được phép quản lí danh mục.</span>'
    +'</div></div>'
    +'<div class="row"><div class="r-main"><b>Kho nhập mặc định '
    +pill("Mặc định","green")+'</b><div class="vt-warehouse-default">'
    +esc(state.khoDefaultWarehouse||"Hà Nội - 263 Hoàng Văn Thái, Thanh Xuân")
    +' · như POS, đổi được trên từng phiếu nhập</div></div></div>' 
    +rowHTML({t:"Công đoạn chế biến",s:ks.stages.join(" · "),
      badge:[ks.stages.length+" công đoạn","green"],
      acts:[["Thêm công đoạn","form:kho-stage","","tinted","plus"]]})
    +ks.norms.map(function(n){
      return rowHTML({t:"Định mức · "+n.prod,
        s:"1 "+n.from+" quy đổi "+n.ratio+" "+n.to+" · "+n.by+" cài đặt",
        badge:["Định mức","grey"],acts:[]});
    }).join("")
    +'</div><div class="set-actions set-item">'
    +actBtn(["Thêm định mức","form:kho-norm","","tinted","plus"],true)+'</div>'
    +setInputRow("weighHoldMins","Giữ giỏ hàng cân xong","Để 0 = không giới hạn, không tự hết hạn","number","phút")
    +setSub("Cân hàng")
    +setSwitchRow("weighSpeaker","Loa Kho báo phiếu cân","Đọc “Có một đơn chờ cân”, lặp mỗi 5 giây tới khi cân xong, báo hết hoặc hủy")
    +setSwitchRow("geminiKg","Máy đọc kg từ ảnh cân","Đọc số kg điền sẵn cho Kho kiểm tra · không chắc thì nhập tay, không chốt mù")
    +setActionRow("Kiểm tra đọc số cân","Kiểm tra máy đọc kg còn sẵn sàng trước ca cân",
        actBtn(["Kiểm tra","settings-gemini-check","","gray","eye"],true)
        +actBtn(["Tải nhật ký quét","settings-gemini-log","","gray","doc"],true))
    +setSub("Chấm công & vị trí")
    +setSwitchRow("locGate","Cổng vị trí vào app","Mọi bộ phận cần bật vị trí mới vào được app, trừ Admin · tắt vị trí thì app tạm khóa")
    +setSwitchRow("gpsPrimary","Chấm công Offline","Offline chấm công bằng wifi công ty · GPS ghi tọa độ, khoảng cách · thiếu 1 lần nhấn = 0 giờ")
    +setSwitchRow("onlineCheckin","Sale online chấm trong app","Ghi vị trí khi chấm để đối chiếu hoạt động · Sale không thấy chi tiết lỗi vị trí")
    +'<div class="set-pair">'
    +setInputRow("locPingMins","Ghi vị trí Sale online","Chu kỳ ghi vị trí trong ca khi app đang mở","number","phút/lần")
    +setInputRow("randomCheck","Kiểm tra vị trí ngẫu nhiên","Số lần kiểm tra trong một ca online","number","lần/ca")
    +setInputRow("randomTimeoutMins","Quá hạn phản hồi thành cờ","Không phản hồi kiểm tra vị trí quá thời gian này","number","phút")
    +setInputRow("locRadiusM","Ngưỡng lệch xa điểm chấm vào","Lệch xa hơn ngưỡng này hiện cờ trên bảng giám sát","number","m")
    +'</div>'
    +setSub("Cập nhật app")
    +setSwitchRow("instantUpdate","Cập nhật nền im lặng","Tải bản mới nền · không hiện gì trên màn đang dùng, chỉ áp dụng khi chuyển màn/mở lại");

  /* 5 · Cá nhân */
  var dark=document.documentElement.getAttribute("data-theme")==="dark";
  bodies["ca-nhan"]=
    '<div class="set-row set-item"><div><b>Giao diện tối</b><span>Đổi sáng / tối cho máy này</span></div>'
    +'<div class="set-ctl"><span class="set-state'+(dark?" on":"")+'" data-theme-state>'+setOnOff(dark)+'</span>'
    +'<label class="switch"><input type="checkbox" id="setTheme" '+(dark?"checked":"")
    +' aria-label="Giao diện tối"><span class="tr"></span></label></div></div>'
    +setActionRow("Đổi PIN","PIN 6 số dùng để đăng nhập app · đổi PIN có ghi nhật ký, không ghi giá trị PIN",
      actBtn(["Đổi PIN","form:pin","","tinted","key"],true))
    +setActionRow("Đăng xuất","Thoát khỏi app trên máy này",
      actBtn(["Đăng xuất","confirm",me.user+" đã đăng xuất khỏi app","danger-tinted","x"],true));

  /* Giám đốc: Bảo mật, Phân quyền khóa hẳn (không hiện chi tiết,
     không cảnh báo xử lí của 2 mục này); Kết nối chỉ xem tổng quan
     trạng thái cổng; Vận hành chỉ xem; Cá nhân dùng bình thường. */
  if(isDir){
    var lockedSum={
      "bao-mat":"IP, phiên đăng nhập, thiết bị, PIN tạm và tài khoản đang online chỉ Admin thấy đầy đủ",
      "phan-quyen":"Mức quyền từng người chỉ Admin thấy và sửa"
    };
    groups.forEach(function(g){
      if(lockedSum[g.block]){
        g.locked=true; g.saveable=false; g.badge=["Chỉ Admin","grey"];
        g.navBadge=null; g.sum=lockedSum[g.block];
        bodies[g.block]='<div class="set-locked-note set-item">'+ic("lock")
          +'<span><b>Mục này chỉ Admin thấy đầy đủ.</b> Giám đốc không xem chi tiết '
          +esc(g.title)+' tại đây; cần thay đổi thì báo Admin xử lí.</span></div>';
      }else if(g.block==="ket-noi"){
        g.saveable=false; g.badge=["Tổng quan","blue"];
        g.navBadge=connErr||null;
        g.sum=connRun+" cổng đang chạy"
          +(connErr?" · "+connErr+" lỗi":"")+(connWait?" · "+connWait+" đang chờ":"")
          +" · chi tiết chỉ Admin thấy";
        bodies["ket-noi"]=connCardsHTML(true);
      }else if(g.block==="van-hanh"){
        g.saveable=false; g.badge=["Chỉ xem","blue"];
        g.sum="Cài đặt Kho, cân hàng, cổng vị trí chấm công · chỉ xem, sửa báo Admin";
      }
    });
    bodies["van-hanh"]=setSub("Kho & cân hàng · chỉ xem")
      +setActionRow("Đơn vị tính",ks.units.join(" · "),pill(ks.units.length+" đơn vị","green"))
      +setActionRow("Công đoạn chế biến",ks.stages.join(" · "),pill(ks.stages.length+" công đoạn","green"))
      +setActionRow("Định mức quy đổi",ks.norms.map(function(n){
          return n.prod+": 1 "+n.from+" = "+n.ratio+" "+n.to;}).join(" · "),
          pill(ks.norms.length+" định mức","grey"))
      +setActionRow("Giữ giỏ hàng cân xong",
          Number(s.weighHoldMins)>0?"Giữ "+s.weighHoldMins+" phút":"Không giới hạn thời gian giữ",
          pill(Number(s.weighHoldMins)>0?s.weighHoldMins+" phút":"Không giới hạn","grey"))
      +setActionRow("Loa Kho báo phiếu cân","Đọc “Có một đơn chờ cân” lặp mỗi 5 giây tới khi hết chờ cân",
          pill(setOnOff(s.weighSpeaker),s.weighSpeaker?"green":"grey"))
      +setActionRow("Máy đọc kg từ ảnh cân","Điền sẵn số kg cho Kho kiểm tra, không chốt mù",
          pill(setOnOff(s.geminiKg),s.geminiKg?"green":"grey"))
      +setSub("Chấm công & vị trí · chỉ xem")
      +setActionRow("Cổng vị trí vào app","Mọi bộ phận cần bật vị trí mới vào được app, trừ Admin và Giám đốc",
          pill(setOnOff(s.locGate),s.locGate?"green":"grey"))
      +setActionRow("Chấm công Offline","Offline chấm công bằng wifi công ty · GPS ghi tọa độ, khoảng cách · thiếu 1 lần nhấn = 0 giờ",
          pill(setOnOff(s.gpsPrimary),s.gpsPrimary?"green":"grey"))
      +setActionRow("Sale online chấm trong app","Ghi vị trí khi chấm để đối chiếu hoạt động",
          pill(setOnOff(s.onlineCheckin),s.onlineCheckin?"green":"grey"))
      +setActionRow("Cập nhật app","Cập nhật nền im lặng, không hiện gì trên màn đang dùng",
          pill(setOnOff(s.instantUpdate),s.instantUpdate?"green":"grey"));
  }

  /* Cảnh báo: chỉ hiện khi có việc thật cần xử lí */
  var alerts=[];
  if(pinCount) alerts.push([pinCount+" yêu cầu quên PIN đang chờ duyệt cấp PIN tạm","bao-mat"]);
  if(ipWarn) alerts.push(["Đã bật giới hạn IP nội bộ ("+ipOn.join(", ")+") nhưng danh sách IP đang trống nên chưa giới hạn ai","bao-mat"]);
  if(connErr) alerts.push([connErr+" cổng kết nối đang lỗi ("+connErrList.map(function(c){return c.name;}).join(", ")+") · kiểm tra ở mục Kết nối","ket-noi"]);
  if(isDir) alerts=connErr?[[connErr+" cổng kết nối đang lỗi ("+connErrList.map(function(c){return c.name;}).join(", ")+") · xem tổng quan ở mục Kết nối, Admin xử lí","ket-noi"]]:[];
  var h="";
  if(isDir) h+='<p class="admin-note"><b>Phạm vi Giám đốc:</b> xem toàn bộ như Admin, riêng Cài đặt xem tổng quan Kết nối, chỉ xem Vận hành và dùng Cá nhân của mình. Bảo mật, Phân quyền chỉ Admin thấy đầy đủ.</p>';
  if(alerts.length){
    h+='<div class="set-alerts" data-set-alerts><div class="set-alerts-head">'
      +ic("alert")+'Cần xử lí '+pill(alerts.length+" việc","amber")+'</div>'
      +alerts.map(function(a){
        return '<div class="set-alert-row"><p>'+esc(a[0])+'</p>'
          +'<button type="button" class="btn tinted sm" data-set-jump="'+a[1]+'"><span class="btn-label">Xử lí</span></button></div>';
      }).join("")+'</div>';
  }

  /* Điều hướng 5 mục cố định + tìm kiếm lọc tại chỗ */
  var nav='<aside class="set-nav" aria-label="Mục cài đặt">'
    +'<div class="set-search"><label>'+ic("search","sm")
    +'<input type="search" id="settingsSearch" placeholder="Tìm cài đặt: IP, PIN, đồng bộ, kho…" aria-label="Tìm cài đặt" autocomplete="off" value="'+esc(settingsQuery)+'">'
    +'<button type="button" class="set-search-clear" data-settings-clear aria-label="Xóa tìm kiếm"'
    +(settingsQuery?"":" hidden")+'>'+ic("x","sm")+'</button></label>'
    +'<div class="set-search-info" data-settings-info hidden></div></div>'
    +'<label class="set-nav-select"><span>Mục</span>'
    +'<select data-settings-jump-select aria-label="Đi tới mục cài đặt">'
    +groups.map(function(g){
      return '<option value="'+g.block+'">'+esc(g.title)
        +(g.navBadge?" ("+g.navBadge+" chờ xử lí)":"")+'</option>';
    }).join("")+'</select></label>'
    +'<nav class="set-nav-list">';
  groups.forEach(function(g){
    var dirty=g.saveable&&setBlockDirty(g.block);
    nav+='<button type="button" class="set-nav-item" data-set-jump="'+g.block+'" data-set-nav="'+g.block+'">'
      +'<span class="chip '+g.color+'">'+ic(g.icon)+'</span>'
      +'<span class="set-nav-txt"><b>'+esc(g.title)+'</b><span>'+esc(g.sum)+'</span></span>'
      +(g.navBadge?'<span class="set-badge">'+g.navBadge+'</span>':"")
      +(g.locked?ic("lock","sm"):"")
      +'<span class="set-dot" data-set-dot title="Có thay đổi chưa lưu"'+(dirty?"":" hidden")+'></span>'
      +'</button>';
  });
  nav+='</nav></aside>';

  var main='<div class="set-main">'
    +groups.map(function(g){ return setBlockPanel(g,bodies[g.block]); }).join("")
    +'<div class="panel set-empty-search" data-settings-empty hidden>'
    +'<b>Không tìm thấy cài đặt nào</b>Thử từ khóa khác, ví dụ: IP, PIN, đồng bộ, kho, vị trí.</div>'
    +'</div>';

  return h+'<div class="set-layout">'+nav+main+'</div>';
};
/* Tìm kiếm cài đặt: lọc tại chỗ theo nhãn + mô tả + tên nhóm,
   không vẽ lại màn nên nháp chưa lưu và vị trí cuộn giữ nguyên */
function applySettingsSearch(){
  var input=$("settingsSearch");
  if(!input) return;
  settingsQuery=input.value;
  var words=normText(input.value.trim()).split(/\s+/).filter(Boolean);
  var totalItems=0,totalPanels=0;
  content.querySelectorAll("[data-set-block]").forEach(function(panel){
    var head=panel.querySelector(".set-head h3");
    var headText=normText(head?head.textContent:"");
    var panelMatch=words.length>0&&words.every(function(w){
      return headText.indexOf(w)>=0;
    });
    var seq=Array.prototype.slice.call(
      panel.querySelectorAll(".set-sub,.set-item,.rows > .row"));
    var visible=0;
    seq.forEach(function(el){
      if(el.classList.contains("set-sub")) return;
      var t=normText(el.textContent+" "+(el.getAttribute("data-search")||""));
      var show=!words.length||panelMatch||words.every(function(w){
        return t.indexOf(w)>=0;
      });
      el.style.display=show?"":"none";
      if(show) visible++;
    });
    var belowVisible=false;
    for(var i=seq.length-1;i>=0;i--){
      var el=seq[i];
      if(el.classList.contains("set-sub")){
        el.style.display=(!words.length||panelMatch||belowVisible)?"":"none";
        belowVisible=false;
      }else if(el.style.display!=="none"){
        belowVisible=true;
      }
    }
    var showPanel=!words.length||visible>0;
    panel.style.display=showPanel?"":"none";
    if(words.length&&visible>0){ totalItems+=visible; totalPanels++; }
    var navItem=content.querySelector('[data-set-nav="'+panel.getAttribute("data-set-block")+'"]');
    if(navItem) navItem.classList.toggle("dim",!showPanel);
  });
  content.querySelectorAll("[data-set-section-blocks]").forEach(function(sec){
    var blocks=sec.getAttribute("data-set-section-blocks").split(",");
    var any=blocks.some(function(b){
      var p=$("set-"+b);
      return p&&p.style.display!=="none";
    });
    sec.style.display=any?"":"none";
  });
  var info=content.querySelector("[data-settings-info]");
  if(info){
    info.hidden=!words.length;
    info.textContent=words.length
      ?(totalItems?"Tìm thấy "+totalItems+" dòng trong "+totalPanels+" mục"
                  :"Không tìm thấy mục nào")
      :"";
  }
  var empty=content.querySelector("[data-settings-empty]");
  if(empty) empty.hidden=!(words.length&&!totalItems);
  var clear=content.querySelector("[data-settings-clear]");
  if(clear) clear.hidden=!input.value;
}

CUSTOM.account=function(){
  var d=DEPTS[state.dept];
  return '<div class="panel"><div class="set-row"><div><b>'+esc(d.user)+'</b><span>'+esc(d.role)+' · Vitot Food</span></div><span class="avatar" aria-hidden="true">'+esc(d.initial)+'</span></div>'
    +'<div class="set-row"><div><b>Đổi PIN</b><span>PIN dùng để đăng nhập app</span></div>'+actBtn(["Đổi PIN","form:pin","","tinted","key"],true)+'</div>'
    +'<div class="set-row"><div><b>Giao diện tối</b><span>Đổi sáng / tối cho máy này</span></div><label class="switch"><input type="checkbox" id="setTheme" '+(document.documentElement.getAttribute("data-theme")==="dark"?"checked":"")+' aria-label="Giao diện tối"><span class="tr"></span></label></div>'
    +'<div class="set-row"><div><b>Đăng xuất</b><span>Thoát khỏi app trên máy này</span></div>'+actBtn(["Đăng xuất","confirm","Đã đăng xuất khỏi app","danger-tinted","x"],true)+'</div></div>';
};

CUSTOM.saleReport=function(){
  return '<div class="panel"><div class="form-grid report-grid">'
    +'<div class="field"><label for="repDate">Ngày báo cáo</label><input type="date" id="repDate" value="2026-12-15"></div>'
    +'<div class="field"><label for="repOrders">Tổng đơn</label><input type="number" id="repOrders" min="0" value="9"></div>'
    +'<div class="field"><label for="repLead">Lead</label><input type="number" id="repLead" min="0" value="30"></div>'
    +'<div class="field"><label for="repNew">Đơn lead mới</label><input type="number" id="repNew" min="0" value="7"></div>'
    +'<div class="field"><label for="repRevenue">Doanh thu (đ)</label><input type="text" inputmode="numeric" data-money="1" id="repRevenue" value="7.450.000" placeholder="Ví dụ: 1.000.000"></div>'
    +'</div><div class="row-actions">'+actBtn(["Lưu báo cáo","save-report","","primary","check"])+'</div></div>'
    +'<div class="panel"><div class="panel-head"><span class="chip green">'+ic("history")+'</span><h3>Báo cáo gần đây</h3></div><div class="rows">'
    +rowHTML({t:"14/12/2026",s:MY_SALE+" đã nộp · 15 đơn · 11.200.000đ",badge:["Đã nộp","green"],acts:[["Sửa","sale-report-edit-date","2026-12-14","tinted","edit"]]})
    +rowHTML({t:"13/12/2026",s:MY_SALE+" đã nộp · 12 đơn · 8.900.000đ",badge:["Đã nộp","green"],acts:[["Sửa","sale-report-edit-date","2026-12-13","tinted","edit"]]})
    +'</div></div>';
};
/* Lịch tháng Sale: lưới Thứ 2–Chủ nhật, màu + chữ ngắn theo hình thức,
   hôm nay nổi bật, bấm ô ngày để đăng ký / đổi, chuyển tháng trước/sau */
var CAL_TODAY={y:2026,m:11,d:15};
var CAL_MODES={cty:["Offline","Offline"],online:["Online","Online"],parttime:["Parttime","Parttime"],partner:["Partner","Partner"],off:["Nghỉ","Nghỉ"]};
function calKey(y,m,d){return y+"-"+(m+1)+"-"+d;}
function calDefaultMode(y,m,d){
  var dow=new Date(y,m,d).getDay(); /* 0=CN */
  if(dow===0) return "off";
  if(dow===6) return "online";
  if(y===2026&&m===11&&d===15) return "cty";
  return (dow===3||dow===5)?"online":"cty";
}
function calMode(y,m,d){ return state.calModes[calKey(y,m,d)]||calDefaultMode(y,m,d); }
function calFmt(y,m,d){ return (d<10?"0":"")+d+"/"+(m+1<10?"0":"")+(m+1)+"/"+y; }
CUSTOM.mySchedule=function(){
  var y=state.calYear,m=state.calMonth;
  var first=new Date(y,m,1), startOffset=(first.getDay()+6)%7; /* Thứ 2 đầu tuần */
  var daysInMonth=new Date(y,m+1,0).getDate();
  var prevDays=new Date(y,m,0).getDate();
  var counts={cty:0,online:0,off:0};
  for(var d=1;d<=daysInMonth;d++) counts[calMode(y,m,d)]++;
  var h='<div class="panel"><div class="cal-head">'
    +'<button type="button" class="btn gray sm" data-cal-nav="-1" aria-label="Tháng trước">‹ Trước</button>'
    +'<h3>Tháng '+(m+1)+'/'+y+'</h3>'
    +'<button type="button" class="btn gray sm" data-cal-nav="1" aria-label="Tháng sau">Sau ›</button></div>'
    +'<div class="cal-legend" style="margin-bottom:10px">'
    +'<span class="lg"><span class="sw cty"></span>Offline</span>'
    +'<span class="lg"><span class="sw online"></span>Online</span>'
    +'<span class="lg"><span class="sw off"></span>Nghỉ</span>'
    +'<span class="lg">Bấm ô ngày để đăng ký / đổi hình thức</span></div>'
    +'<div class="cal-grid" role="grid" aria-label="Lịch tháng '+(m+1)+'/'+y+'">'
    +["Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7","CN"].map(function(x){return '<div class="cal-dow">'+x+'</div>';}).join("");
  function cell(cy,cm,cd,other){
    var mode=calMode(cy,cm,cd);
    var isToday=cy===CAL_TODAY.y&&cm===CAL_TODAY.m&&cd===CAL_TODAY.d;
    return '<button type="button" class="cal-day '+mode+(other?" other":"")+(isToday?" today":"")+'" data-cal-day="'+cy+'|'+cm+'|'+cd+'"'
      +' aria-label="'+calFmt(cy,cm,cd)+' · '+CAL_MODES[mode][0]+(isToday?' · hôm nay':'')+'. Bấm để đổi hình thức">'
      +'<span class="dnum">'+cd+'</span>'
      +(isToday?'<span class="today-tag">Hôm nay</span>':"")
      +'<span class="dmode">'+CAL_MODES[mode][1]+'</span></button>';
  }
  for(var i=startOffset-1;i>=0;i--){
    var pm=m===0?11:m-1, py=m===0?y-1:y;
    h+=cell(py,pm,prevDays-i,true);
  }
  for(var dd=1;dd<=daysInMonth;dd++) h+=cell(y,m,dd,false);
  var total=startOffset+daysInMonth, tail=(7-(total%7))%7;
  for(var j=1;j<=tail;j++){
    var nm=m===11?0:m+1, ny=m===11?y+1:y;
    h+=cell(ny,nm,j,true);
  }
  h+='</div><div class="cal-summary">'
    +'<div class="cs"><b>'+counts.cty+' ngày</b><span>Offline trong tháng</span></div>'
    +'<div class="cs"><b>'+counts.online+' ngày</b><span>Online trong tháng</span></div>'
    +'<div class="cs"><b>'+counts.off+' ngày</b><span>Nghỉ trong tháng</span></div>'
    +'<div class="cs"><b>Hôm nay 15/12</b><span>'+CAL_MODES[calMode(2026,11,15)][0]+'</span></div>'
    +'</div></div>';
  return h;
};
function openCalDay(y,m,d){
  var cur=calMode(y,m,d);
  var dowTxt=["Chủ nhật","Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7"][new Date(y,m,d).getDay()];
  openModal(dowTxt+" · "+calFmt(y,m,d),"Đăng ký hình thức làm việc",
    '<div class="rows">'+Object.keys(CAL_MODES).map(function(k){
      return '<div class="row"><div class="r-main"><b>'+CAL_MODES[k][0]+'</b><span>'+(k===cur?"Đang đăng ký ngày này":"Bấm để đổi sang hình thức này")+'</span></div>'
        +'<button type="button" class="btn '+(k===cur?"primary":"tinted")+' sm" data-cal-mode="'+k+'" data-cal-date="'+y+'|'+m+'|'+d+'">'+(k===cur?"Đang chọn":"Chọn")+'</button></div>';
    }).join("")+'</div>',"",null);
}
CUSTOM.myAttendance=function(){
  var inTxt = state.attendanceIn && !state.checkedOut;
  return '<div class="panel" style="text-align:center;padding:18px 14px">'
    +'<span class="chip '+(inTxt?"green":"grey")+'" style="width:44px;height:44px;margin:0 auto 8px">'+ic("clock")+'</span>'
    +'<h3 style="margin:0 0 4px;font-size:17px">'+(state.checkedOut?"Đã ra ca hôm nay":(inTxt?"Đang trong ca":"Chưa vào ca"))+'</h3>'
    +'<p style="color:var(--muted);margin:0 0 10px">'+(state.checkedOut?"Vào 08:02 · ra 17:31 · tổng 9 giờ 29 phút":(inTxt?"Vào ca 08:02 · Offline":"Bấm vào ca khi bắt đầu làm việc"))+'</p>'
    +'<div class="row-actions" style="justify-content:center">'
    +(state.checkedOut?actBtn(["Xem lịch làm","go","sale:lich-lam","tinted","cal"])
      : inTxt?actBtn(["Ra ca","check-out","","danger","clock"])
      : actBtn(["Vào ca","check-in","","primary","clock"]))
    +'</div></div>';
};
CUSTOM.saleWeigh=function(){if(window.vitotLoadWeighNeon)window.vitotLoadWeighNeon(true);
  var h='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("scale")+'</span><h3>Tạo phiếu cân mới</h3></div>'
    +'<div id="weighLines">'
    +weighLineHTML("Cua thịt Y8","Cân đúng con lớn")
    +weighLineHTML("Bào ngư sống","Đếm đủ con")
    +'</div><div class="row-actions" style="margin-top:6px">'
    +actBtn(["Thêm sản phẩm","add-weigh-line","","gray","plus"])
    +actBtn(["Gửi phiếu cân","submit-weigh","","primary","check"])
    +'</div></div>';
  h+='<div class="panel"><div class="panel-head"><span class="chip orange">'+ic("list")+'</span><h3>Phiếu cân của tôi</h3></div><div class="rows">';
  state.saleTickets.forEach(function(t){
    h+=rowHTML({t:t.id+" · "+t.prod,s:MY_SALE+" tạo phiếu · "+t.status+(t.khoBy?" · Kho: "+t.khoBy:" · chờ Kho cân"),badge:[t.status,"blue"],acts:[]});
    t.lines.forEach(function(l){
      h+=rowHTML({t:"Dòng: "+l[0],s:l[1],acts:[["Xác nhận lấy","form:weigh-take","Xác nhận lấy "+l[0],"primary","check"]]});
    });
  });
  return h+'</div></div>';
};
function weighLineHTML(prod,note){
  return '<div class="form-grid weigh-line"><div class="field"><label>Sản phẩm</label><select>'
    +["Cua thịt Y8","Bào ngư sống","Tôm sú","Mực ống","Cá hồi"].map(function(p){return '<option'+(p===prod?" selected":"")+'>'+p+'</option>';}).join("")
    +'</select></div><div class="field"><label>Ghi chú cho Kho</label><input type="text" value="'+esc(note||"")+'" placeholder="Ví dụ: cân đúng con lớn"></div></div>';
}
/* Phiếu cân chờ lâu nhất (tạo sớm nhất) ở đầu; đã cân xong xuống sau */
function sortedWeighTickets(){
  function rank(t){
    if(t.lines&&t.lines.some(function(l){return l.st==="cho";})) return 0;
    if(t.status==="Đã cân xong") return 2;
    return 1;
  }
  return state.weighTickets.slice().sort(function(a,b){
    var da=rank(a), db=rank(b);
    if(da!==db) return da-db;
    return (a.createdMin||0)-(b.createdMin||0);
  });
}
function weighTimeHTML(t){
  var wait=t.status==="Đã cân xong"?" · đã cân xong":(t.wait?" · "+esc(t.wait):"");
  return '<div class="weigh-time">'+ic("clock","xs")+'<span>Tạo lúc <b>'+esc(t.created||"")+'</b>'+wait+'</span></div>';
}
CUSTOM.khoWeigh=function(){
  var h='<div class="weigh-grid" data-paged>';
  sortedWeighTickets().forEach(function(t){
    /* Kho không tự xóa phiếu: thẻ phiếu cân phía Kho không có
       icon thùng rác / nút xóa; chỉ Admin xóa được ở màn Kho của Admin */
    h+='<div class="weigh-card">'
      +'<h4>'+esc(t.id)+' · '+esc(t.prod)+'</h4><div class="c-sub">Sale '+esc(t.sale)+' tạo phiếu'+(t.note?' · '+esc(t.note):"")+'</div>'
      +weighTimeHTML(t)
      +actorLineHTML([t.khoBy?"Kho cân: <b>"+esc(t.khoBy)+"</b>":"Chờ Kho cân"])
      +'<div class="kg">'+(t.kg?esc(t.kg):"—")+' <small>kg</small></div>'+pill(t.status,t.status==="Đã cân xong"?"green":(t.status==="Đang cân"?"blue":"amber"));
    /* Bấm Cân + chụp ảnh là cân và chụp luôn, không qua bước nhận
       việc; hai nút thẳng hàng một dòng, chia đều trong thẻ */
    if(t.status!=="Đã cân xong")
      h+='<div class="weigh-actions">'
        +actBtn(["Cân + chụp ảnh","form:weigh-do",t.id,"primary","camera"],true)
        +actBtn(["Báo hết hàng","reason",MY_KHO+" đã báo hết hàng cho phiếu "+t.id+" của "+t.sale,"danger-tinted","alert"],true)
        +'</div>';
    else
      h+='<div class="weigh-actions single">'
        +actBtn(["Xem ảnh cân","weigh-photo",t.id,"tinted","img"],true)
        +'</div>';
    h+='</div>';
  });
  return h+'</div>';
};
/* Phiếu nhập / xuất hàng: ảnh chụp hiện ngay trên thẻ phiếu, bấm
   ảnh hoặc Chi tiết để xem ảnh lớn kèm tên tài khoản người tạo */
function stockPhotoHTML(kind,s){
  var label=(kind==="in"?"Ảnh nhập hàng ":"Ảnh xuất hàng ")+s.prod+" · phiếu "+s.id+" · "+s.by+" tạo";
  return '<button type="button" class="stock-photo" data-act="stock-detail" data-arg="'+kind+'|'+esc(s.id)
    +'" data-label="Chi tiết phiếu '+esc(s.id)+'" aria-label="Xem chi tiết phiếu '+esc(s.id)+', '+esc(s.prod)+'">'
    +(s.photo?'<img src="'+esc(s.photo)+'" alt="'+esc(label)+'">'
             :'<span class="sp-inner">'+ic("img")+'<span>'+esc(s.photoLabel||label)+'</span></span>')
    +'</button>';
}
function stockCardHTML(kind,s){
  var title=(kind==="in"?"Phiếu nhập ":"Phiếu xuất ")+s.prod;
  var sub=s.qty+" "+s.unit+(s.warehouse?" · Kho nhập: "+s.warehouse:"")+(s.why?" · "+s.why:"")+" · "+s.time;
  var acts=[["Chi tiết","stock-detail",kind+"|"+s.id,"gray","eye"]];
  if(kind==="out"&&s.why==="Sang chế biến"&&s.status==="Còn tồn")
    acts.unshift(["Mở chế biến","go","kho:che-bien","tinted","refresh"]);
  return '<div class="card item-card stock-card" data-search="'+esc(s.id+" "+title+" "+s.prod+" "+s.by+" "+(s.why||"")+" "+s.status+" "+s.time)+'">'
    +'<div class="stock-main">'+stockPhotoHTML(kind,s)
    +'<div class="stock-info"><h4>'+esc(s.id)+' · '+esc(s.prod)+' '+pill(s.status,s.tone)+'</h4>'
    +'<div class="c-sub">'+esc(sub)+'</div>'
    +actorLineHTML([(kind==="in"?"Người nhập: ":"Người xuất: ")+"<b>"+esc(s.by)+"</b>","Đã có ảnh chụp"])
    +'</div></div>'
    +'<div class="row-actions">'+acts.map(function(a){return actBtn(a,true);}).join("")+'</div></div>';
}
function khoStockScreen(kind){
  var list=kind==="in"?state.stockIn:state.stockOut;
  var h=listSearchHTML("Tìm phiếu, sản phẩm, tên tài khoản người tạo…")
    +'<div class="cards" data-paged data-filter="all">'
    +list.map(function(s){return stockCardHTML(kind,s);}).join("");
  if(kind==="in")
    h+='<div class="card item-card stock-card" data-search="Sản phẩm chưa có trong danh mục Bùi Thúy Hằng Đoàn Thị Phương Mai">'
      +'<div class="stock-main"><div class="stock-info"><h4>Sản phẩm chưa có trong danh mục '+pill("Báo quản lí","amber")+'</h4>'
      +'<div class="c-sub">Bùi Thúy Hằng báo Đoàn Thị Phương Mai · nhân viên không tự tạo sản phẩm</div>'
      +actorLineHTML(["Người báo: <b>Bùi Thúy Hằng</b>","Quản lí Kho: <b>Đoàn Thị Phương Mai</b>"])
      +'</div></div><div class="row-actions">'
      +actBtn(["Báo quản lí","kho-report-manager","Bùi Thúy Hằng","tinted","bell"],true)
      +'</div></div>';
  return h+'<div class="empty" data-empty hidden><span class="chip grey">'+ic("list")+'</span><b>Chưa có phiếu nào</b><p>Không có phiếu nào khớp tìm kiếm.</p></div></div>';
}
CUSTOM.khoStockIn=function(){ return khoStockScreen("in"); };
CUSTOM.khoStockOut=function(){ return khoStockScreen("out"); };
function findStockSlip(kind,id){
  var list=kind==="in"?state.stockIn:state.stockOut;
  return list.filter(function(s){return s.id===id;})[0];
}
function openStockDetail(kind,id){
  var s=findStockSlip(kind,id);
  if(!s){ toast("err","Chưa mở được phiếu này, đã báo Admin"); reportToAdmin(MY_KHO+" mở phiếu không thấy: "+id); return; }
  var title=(kind==="in"?"Phiếu nhập ":"Phiếu xuất ")+s.prod+" · "+s.id;
  var photo=s.photo
    ?'<img src="'+esc(s.photo)+'" alt="'+esc(s.photoLabel||title)+'">'
    :'<div class="photo-box done"><div>'+ic("img")+'<div>'+esc(s.photoLabel||title)+'</div></div></div>';
  var rows='<div class="d-row"><span>Sản phẩm</span><b>'+esc(s.prod)+'</b></div>'
    +'<div class="d-row"><span>Số lượng</span><b>'+esc(s.qty+" "+s.unit)+'</b></div>'
    +(s.why?'<div class="d-row"><span>Lý do xuất</span><b>'+esc(s.why)+'</b></div>':"")
    +'<div class="d-row"><span>Người tạo phiếu</span><b>'+esc(s.by)+'</b></div>'
    +'<div class="d-row"><span>Thời gian tạo</span><b>'+esc(s.time)+'</b></div>'
    +'<div class="d-row"><span>Trạng thái</span><b>'+esc(s.status)+'</b></div>'
    +'<div class="d-row"><span>Ảnh chụp</span><b>Đã có ảnh kèm phiếu</b></div>';
  openModal(title,(kind==="in"?"Nhập hàng":"Xuất hàng")+" · "+s.by+" tạo phiếu · "+s.time,
    '<div class="stock-detail-photo">'+photo+'</div>'+rows,"",null);
  var modal=document.querySelector(".modal");
  if(modal&&s.photo) modal.classList.add("wide");
}
function nextSlipId(prefix,list){
  var n=list.length+1, id=prefix+"-1512-"+(n<10?"0":"")+n;
  while(list.some(function(s){return s.id===id;})){ n++; id=prefix+"-1512-"+(n<10?"0":"")+n; }
  return id;
}
CUSTOM.khoRecon=function(){
  return '<div class="panel"><div class="panel-head"><span class="chip green">'+ic("scan")+'</span><h3>Phiên đối soát trừ kho</h3></div><div class="rows">'
    +rowHTML({t:"Dòng hàng đã quét khớp",s:"Đoàn Thị Phương Mai quét đối soát hàng hóa trong phiên",amt:"32 dòng",badge:["Khớp","green"],acts:[["Quét thêm","scan","kho","tinted","scan"]]})
    +rowHTML({t:"Dòng không khớp sản phẩm",s:"Chuyển hàng chờ June (Admin) xử lí, chưa trừ kho",amt:"2 dòng",badge:["Chờ Admin","red"],acts:[["Chi tiết","detail","Dòng không khớp|Người quét đối soát:Đoàn Thị Phương Mai|Số dòng:2|Trạng thái:Chưa trừ kho, chờ June (Admin)","gray","eye"]]})
    +rowHTML({t:"Trừ kho",s:"Chỉ trừ khi Đoàn Thị Phương Mai chốt phiên, trong lúc quét không trừ gì",badge:["Chưa chốt","amber"],acts:[]})
    +'</div><div class="row-actions" style="margin-top:14px">'+actBtn(["Chốt phiên đối soát","confirm","Đoàn Thị Phương Mai đã chốt phiên, phiếu xuất trừ kho đã được tạo","primary","check"])+'</div></div>';
};
function shipItemsHTML(o){
  var items=Array.isArray(o.items)?o.items:[]; if(!items.length) return "";
  if(!state.shipItemsOpen||typeof state.shipItemsOpen!=="object")
    state.shipItemsOpen={};
  var open=!!state.shipItemsOpen[o.code];
  return '<button type="button" class="ship-items-toggle" data-act="ship-items" data-arg="'+esc(o.code)
    +'" aria-expanded="'+open+'" aria-label="'+(open?"Thu gọn":"Xem")+' sản phẩm đơn '+esc(o.code)+'">'
    +ic("box","xs")+'<span class="st-label">Sản phẩm ('+items.length+' món)</span>'
    +'<span class="st-chev">'+ic("chev","xs")+'</span></button>'
    +'<div class="ship-items'+(open?" open":"")+'">'
    +items.map(function(it){var a=Array.isArray(it)?it:[it&&it.name||it&&it.title||"",it&&it.qty||""];return '<div class="si-row"><span>'+esc(a[0])+'</span><b>'+esc(a[1])+'</b></div>';}).join("")
    +'</div>';
}
function shipNoteHTML(o){
  if(!o.note) return "";
  return '<div class="ship-note">'+ic("note","xs")
    +'<span class="note-text"><span class="note-label">Ghi chú:</span> '+esc(o.note)+'</span></div>';
}
/* Tên Sale tạo đơn hiện ngay trên thẻ Ship, đúng vị trí hộp cảnh báo
   POS đỏ trước đây (dưới ghi chú, trên dòng COD) để ship biết liên hệ ai */
function shipSaleHTML(o){
  if(!o.sale) return "";
  return '<div class="ship-sale">'+ic("user","xs")
    +'<span>Sale tạo đơn: <b>'+esc(o.sale)+'</b></span></div>';
}
function shipCard(o,idx,total){
  o=o||{}; o.code=String(o.code||""); o.cust=String(o.cust||"");
  o.phone=String(o.phone||""); o.addr=String(o.addr||"");
  /* v95: Admin/Vận đơn xem hồ chung — thẻ hiện Ship đang giữ,
     không nút Giữ đơn/kết quả thay Ship; X gỡ hộ vẫn có. */
  var viewer=typeof window!=="undefined"&&window.vitotShipViewerKind
    ?window.vitotShipViewerKind():"ship";
  var watch=viewer!=="ship";
  var mine=(watch?!!o.ship:(o.mine||o.ship===MY_SHIP))&&o.stage!=="done";
  /* Nhãn đầu thẻ chỉ là trạng thái ở POS; hình thức nhận (Quét QR / Giữ đơn /
     Vận đơn gán) thể hiện qua luồng nút bấm, không ghi nhãn. */
  var pos=stageLabel(o);
  var terminal79=[6,7].indexOf(Number(o.posStatusCode))>=0;
  var posTone=terminal79||o.posStatus?"red":o.stage==="sent"?"green":o.stage==="dong"?"blue":"amber";
  var posNo=(idx||0)+1, posTotal=total||1;
  var showResult=mine&&!watch&&(window.vitotShipResultReady
    ?window.vitotShipResultReady(o)
    :Number(o.posStatusCode)===2); /* v2.201226.8 quét 9 mở ngay; giữ đơn chụp ảnh mở luôn, ảnh tải nền */
  var h='<div class="card ship-card'+(mine?" has-unhold":"")+'" data-ship-code="'+esc(o.code)+'">'
    +'<div class="ship-rail"><span class="ship-seq" aria-hidden="true">'+posNo+'</span>'
    +'<button type="button" class="ship-drag" data-ship-drag aria-label="Kéo để sắp xếp đơn '+esc(o.code)+' theo chuyến, đang ở vị trí '+posNo+'/'+posTotal+'" title="Kéo lên/xuống để xếp theo chuyến">'+ic("grip")+'</button>'
    +'<button type="button" class="ship-move" data-ship-move="-1" aria-label="Đưa đơn '+esc(o.code)+' lên một vị trí" title="Đưa lên"'+(posNo<=1?" disabled":"")+'>'+ic("chev-up")+'</button>'
    +'<button type="button" class="ship-move" data-ship-move="1" aria-label="Đưa đơn '+esc(o.code)+' xuống một vị trí" title="Đưa xuống"'+(posNo>=posTotal?" disabled":"")+'>'+ic("chev-down")+'</button></div>'
    +'<div class="ship-head"><h4>'+esc(o.code)+' '+pill(pos,posTone)+'</h4>'
    +(mine&&!terminal79?'<button type="button" class="ship-unhold ship-unhold-x" data-act="ship-unhold" data-arg="'+esc(o.code)+'" aria-label="Hủy giữ đơn '+esc(o.code)+'">'+ic("x")+'</button>':"")
    +'</div>'
    +'<div class="ship-cust">'+ic("user","xs")+'<b>'+esc(o.cust)+'</b>'
    +(o.phone?'<a class="ship-call" href="tel:'+esc(o.phone.replace(/[^0-9+]/g,""))+'" aria-label="Gọi khách '+esc(o.cust)+' '+esc(o.phone)+'" title="Bấm để gọi khách">'+ic("call")+'<span>'+esc(o.phone)+'</span></a>':'<span class="ship-call" aria-label="Chưa có số điện thoại khách">'+ic("call")+'<span>Chưa có SĐT</span></span>')+'</div>'
    +'<div class="ship-addr">'+ic("pin","xs")+'<span class="addr-text">'+esc(o.addr)+'</span></div>'
    +shipItemsHTML(o)
    +shipNoteHTML(o)
    +shipSaleHTML(o)
    +(o.assignedBy?'<div class="ship-sale">'+ic("user","xs")
      +'<span>Người gán: <b>'+esc(o.assignedBy)+'</b></span></div>':"")
    +(o.photoLocalSaved?'<div class="ship-sale">'+ic("camera","xs")
      +'<span>Đã lưu ảnh trên máy · giữ 3 ngày</span></div>'
      :o.proofPending?'<div class="ship-sale">'+ic("camera","xs")
      +'<span>Đang lưu ảnh trên máy…</span></div>'
      :(o.proofAt||o.photo)?'<div class="ship-sale">'+ic("camera","xs")
      +'<span>Ảnh lưu trên máy Ship · giữ 3 ngày</span></div>':"")
    +(watch&&o.ship?'<div class="ship-sale">'+ic("truck","xs")
      +'<span>Ship đang giữ: <b>'+esc(o.ship)+'</b></span></div>':"")
    +'<div class="ship-cod"><span>COD cần thu'+(o.paid?" · đã thanh toán":"")+'</span><b>'+esc(o.cod==null||o.cod===""?"—":fmtMoney(o.cod))+'</b></div>' /* v96 COD rỗng hiện —, không làm lỗi vẽ thẻ */
    +'<div class="row-actions'+((showResult||(mine&&!watch))?" ship-result-actions":"")+'">';
  if(terminal79){
    /* v79 POS 6/7 thắng mọi nhánh: không Chụp ảnh/xác nhận/giữ. */
    h+='<button type="button" class="btn gray" disabled>'
      +(Number(o.posStatusCode)===6?"Đơn đã hủy trên POS.":"Đơn đã xóa trên POS.")+'</button>';
  }
  else if(watch&&!mine){
    h+='<button type="button" class="btn gray" disabled>Chưa có Ship giữ</button>';
  }
  else if(!mine){
    /* Giữ đơn từ Đang đóng hàng / Chờ chuyển hàng: sang Đơn của tôi,
       chụp/lưu ảnh xong mới mở 4 nút xác nhận POS. */
    h+=actBtn(["Giữ đơn","ship-hold",o.code,"primary","check"],true);
  }
  else if(watch){
    /* v77 Admin/Vận đơn chỉ theo dõi, không chụp/kết quả thay Ship;
       vẫn hiện rõ bước đang chờ theo chuẩn POS 8/9/2. */
    if(Number(o.posStatusCode)===2)
      /* v88 June: Đã gửi hàng không hiện thông báo trạng thái,
         chỉ hiện bước chờ Ship xác nhận cho Admin/Vận đơn. */
      h+='<button type="button" class="btn gray" disabled>Chờ Ship xác nhận</button>';
    else if(Number(o.posStatusCode)===8)
      h+='<button type="button" class="btn gray" disabled>Chờ đóng hàng.</button>';
    else
      h+='<button type="button" class="btn gray" disabled>Liên hệ Kho chuyển trạng thái Đã gửi hàng.</button>';
  }
  else if(mine){
    /* v91 June: Đơn của tôi chỉ 4 nút xác nhận, không nút
       Chụp ảnh. Chỉ POS Đã gửi hàng mới ấn được kết quả;
       POS 8 bấm nút báo Chờ đóng hàng, POS 9 báo Liên hệ Kho
       chuyển trạng thái Đã gửi hàng (0445 + máy chủ). */
    h+=actBtn(["Đã nhận","ship-result",o.code+"|Đã nhận","primary","check"],true)
      +actBtn(["Hủy","ship-result-reason",o.code+"|Hủy","danger-tinted","x"],true)
      +actBtn(["Hoàn","ship-result-reason",o.code+"|Hoàn","gray","refresh"],true)
      +actBtn(["Hoàn 1 phần","ship-result-reason",o.code+"|Hoàn 1 phần","gray","refresh"],true);
  }
  return h+'</div></div>';
}
CUSTOM.shipOrders=function(){
  if(!Array.isArray(state.orders))state.orders=[];
  if(!Array.isArray(state.shipSeq))state.shipSeq=[];
  if(!state.shipItemsOpen||typeof state.shipItemsOpen!=="object")
    state.shipItemsOpen={};
  /* v86: bỏ 2 tab Đang đóng/Chờ chuyển, chỉ Đơn chờ lấy (POS 8+9).
     Tab cũ còn trong state/session tự chuyển về Đơn chờ lấy. */
  if(state.shipTab==="dong"||state.shipTab==="cho")state.shipTab="waiting";
  if(["mine","waiting"].indexOf(state.shipTab)<0)state.shipTab="mine";
  var tabs=[["mine","Đơn của tôi"],["waiting","Đơn chờ lấy"]];
  var h='<div class="seg tab-seg ship-tab-seg" role="group" aria-label="Hồ đơn của ship">'
    +tabs.map(function(t){
      var n=shipPool(t[0]).length;
      return '<button type="button" data-ship-tab="'+t[0]+'" aria-pressed="'+(state.shipTab===t[0])+'">'+t[1]+' <span class="tab-count">('+n+')</span></button>';
    }).join("")+'</div>';
  var list=shipPool(state.shipTab);
  if(!list.length) h+='<div class="empty"><span class="chip grey">'+ic("receipt")+'</span><b>Chưa có đơn ở mục này</b><p>'
    +(state.shipTab==="mine"?"Giữ/quét đơn ở Đơn chờ lấy để nhận đơn.":"Đơn Đang đóng hàng và Chờ chuyển hàng mới sẽ hiện tại đây.")
    +'</p></div>';
  else h+='<div class="ship-list" data-ship-list="'+state.shipTab+'">'+list.map(function(o,i){return shipCard(o,i,list.length);}).join("")+'</div>';
  return h;
};
/* ===== Sắp xếp thẻ đơn Ship theo chuyến =====
   Thứ tự Đơn của tôi nằm trong state.shipSeq nên giữ nguyên khi chuyển tab qua lại;
   kéo/mũi tên chỉ đổi thứ tự trong cùng một hồ, không đụng trạng thái thẻ
   (ảnh đã chụp, nút thao tác, sản phẩm đang mở đều giữ nguyên vì không vẽ lại). */
function shipListCards(list){
  return Array.prototype.slice.call(list.querySelectorAll(".ship-card"));
}
function refreshShipList(list){
  var cards=shipListCards(list);
  cards.forEach(function(c,i){
    var code=c.getAttribute("data-ship-code");
    var seq=c.querySelector(".ship-seq"); if(seq) seq.textContent=String(i+1);
    var drag=c.querySelector("[data-ship-drag]");
    if(drag) drag.setAttribute("aria-label","Kéo để sắp xếp đơn "+code+" theo chuyến, đang ở vị trí "+(i+1)+"/"+cards.length);
    var up=c.querySelector('[data-ship-move="-1"]'), down=c.querySelector('[data-ship-move="1"]');
    if(up){ up.disabled=i===0; up.setAttribute("aria-label","Đưa đơn "+code+" lên một vị trí"); }
    if(down){ down.disabled=i===cards.length-1; down.setAttribute("aria-label","Đưa đơn "+code+" xuống một vị trí"); }
  });
}
function commitShipOrder(list){
  var pool=list.getAttribute("data-ship-list");
  var codes=shipListCards(list).map(function(c){return c.getAttribute("data-ship-code");});
  if(pool==="mine"){
    state.shipSeq=codes;
    /* v81 June 30/12: thứ tự chuyến lưu theo từng Ship ở máy chủ
       (claim.seq qua /ship-pos/reorder). Trước đây chỉ ghi
       state.shipSeq dùng chung mọi Ship trong snapshot, lượt đồng
       bộ sau ghi đè nên đổi chỗ một lúc lại về như cũ. */
    window.__vtShipOrderPending={codes:codes.slice(),
      until:Date.now()+20000};
    if(window.vitotApiFetch){
      var ids=codes.map(function(c){
        return Number(String(c).replace(/\D/g,""));})
        .filter(function(n){return n>0;});
      window.vitotApiFetch("/api/legacy/ship-pos/reorder",
        {orderIds:ids},{timeout:10000}).catch(function(){
          if(typeof toast==="function")
            toast("err","Chưa lưu được thứ tự, đã báo Admin");
          if(typeof reportToAdmin==="function")
            reportToAdmin("Ship sắp xếp đơn chưa lưu được thứ tự");
        });
    }
    return;
  }
  var ordered=codes.map(findOrder).filter(function(o){return !!o;});
  var k=0;
  state.orders=state.orders.map(function(o){
    return (o.stage===pool&&!o.ship)?ordered[k++]:o;
  });
}
function moveShipCard(card,dir){
  var list=card.closest("[data-ship-list]"); if(!list) return;
  var cards=shipListCards(list), idx=cards.indexOf(card), swap=idx+dir;
  if(idx<0||swap<0||swap>=cards.length) return;
  var other=cards[swap];
  var cardTopBefore=card.getBoundingClientRect().top;
  var tops={}; tops[card.getAttribute("data-ship-code")]=card.offsetTop;
  tops[other.getAttribute("data-ship-code")]=other.offsetTop;
  if(dir<0) list.insertBefore(card,other);
  else list.insertBefore(other,card);
  commitShipOrder(list); refreshShipList(list);
  var cardDelta=card.getBoundingClientRect().top-cardTopBefore;
  if(Math.abs(cardDelta)>1)
    window.scrollTo(window.scrollX||0,(window.scrollY||0)+cardDelta);
  if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
    [card,other].forEach(function(c){
      var delta=tops[c.getAttribute("data-ship-code")]-c.offsetTop;
      if(!delta) return;
      c.style.transition="none"; c.style.transform="translateY("+delta+"px)";
      requestAnimationFrame(function(){
        c.style.transition="transform .18s var(--ease)"; c.style.transform="";
        setTimeout(function(){ c.style.transition=""; },200);
      });
    });
  }
  var ae=document.activeElement;
  if(ae&&ae.disabled){ var h=card.querySelector("[data-ship-drag]"); if(h) focusNoScroll(h); }
}
/* Kéo thả bằng Pointer Events: chuột và cảm ứng dùng chung một đường.
   Chỉ tay cầm 6 chấm nhận kéo (touch-action:none) nên vuốt chỗ khác vẫn cuộn
   trang bình thường và không kích hoạt nhầm nút gọi/địa chỉ/sản phẩm. */
var shipDrag=null, shipSuppressClick=false;
function shipDragUpdate(){
  var d=shipDrag; if(!d) return;
  var raw=(d.lastClientY-d.startClientY)+(window.scrollY-d.startScrollY);
  var last=d.cards.length-1;
  var minDy=d.tops[0]-d.tops[d.startIndex];
  var maxDy=(d.tops[last]+d.heights[last])-(d.tops[d.startIndex]+d.heights[d.startIndex]);
  d.dy=Math.max(minDy,Math.min(maxDy,raw));
  if(Math.abs(d.dy)>3) d.moved=true;
  d.card.style.transform="translateY("+d.dy+"px)";
  var center=d.tops[d.startIndex]+d.dy+d.heights[d.startIndex]/2, target=0;
  d.cards.forEach(function(c,i){
    if(i!==d.startIndex&&d.tops[i]+d.heights[i]/2<center) target++;
  });
  d.targetIndex=target;
  var shift=d.heights[d.startIndex]+d.gap;
  d.cards.forEach(function(c,i){
    if(i===d.startIndex) return;
    var t=0;
    if(d.startIndex<target&&i>d.startIndex&&i<=target) t=-shift;
    else if(target<d.startIndex&&i>=target&&i<d.startIndex) t=shift;
    c.style.transform=t?"translateY("+t+"px)":"";
  });
  /* Số thứ tự xem trước theo vị trí đang kéo tới */
  var preview=d.cards.filter(function(c){return c!==d.card;});
  preview.splice(target,0,d.card);
  preview.forEach(function(c,i){
    var seq=c.querySelector(".ship-seq"); if(seq) seq.textContent=String(i+1);
  });
}
function shipDragAutoScroll(){
  var d=shipDrag; if(!d) return;
  var y=d.lastClientY, h=window.innerHeight, sp=0;
  if(y<84) sp=-Math.ceil((84-y)/6);
  else if(y>h-84) sp=Math.ceil((y-(h-84))/6);
  if(sp){ window.scrollBy(0,sp); shipDragUpdate(); }
  d.raf=requestAnimationFrame(shipDragAutoScroll);
}
function shipDragFinish(commit){
  var d=shipDrag; if(!d) return;
  shipDrag=null;
  cancelAnimationFrame(d.raf);
  window.removeEventListener("pointermove",shipDragMove);
  window.removeEventListener("pointerup",shipDragUp);
  window.removeEventListener("pointercancel",shipDragCancel);
  d.cards.forEach(function(c){ c.classList.remove("dragging","shift"); c.style.transform=""; });
  document.body.classList.remove("ship-dragging");
  if(commit&&d.targetIndex!==d.startIndex){
    var others=d.cards.filter(function(c){return c!==d.card;});
    d.list.insertBefore(d.card,others[d.targetIndex]||null);
    commitShipOrder(d.list);
  }
  refreshShipList(d.list);
  if(d.moved){
    shipSuppressClick=true;
    setTimeout(function(){ shipSuppressClick=false; },350);
  }
}
function shipDragMove(e){
  if(!shipDrag||e.pointerId!==shipDrag.pointerId) return;
  e.preventDefault();
  shipDrag.lastClientY=e.clientY;
  shipDragUpdate();
}
function shipDragUp(e){ if(shipDrag&&e.pointerId===shipDrag.pointerId) shipDragFinish(true); }
function shipDragCancel(e){ if(shipDrag&&e.pointerId===shipDrag.pointerId) shipDragFinish(false); }
document.addEventListener("pointerdown",function(e){
  var handle=e.target.closest?e.target.closest("[data-ship-drag]"):null;
  if(!handle||shipDrag) return;
  if(e.button!==undefined&&e.button!==0) return;
  var card=handle.closest(".ship-card");
  var list=card?card.closest("[data-ship-list]"):null;
  if(!card||!list) return;
  var cards=shipListCards(list);
  if(cards.length<2) return;
  e.preventDefault();
  shipDrag={pointerId:e.pointerId,card:card,list:list,cards:cards,
    startIndex:cards.indexOf(card),targetIndex:cards.indexOf(card),
    tops:cards.map(function(c){return c.offsetTop;}),
    heights:cards.map(function(c){return c.offsetHeight;}),
    gap:6,startClientY:e.clientY,lastClientY:e.clientY,
    startScrollY:window.scrollY,dy:0,moved:false,raf:0};
  card.classList.add("dragging");
  cards.forEach(function(c){ if(c!==card) c.classList.add("shift"); });
  document.body.classList.add("ship-dragging");
  try{ handle.setPointerCapture(e.pointerId); }catch(err){}
  window.addEventListener("pointermove",shipDragMove,{passive:false});
  window.addEventListener("pointerup",shipDragUp);
  window.addEventListener("pointercancel",shipDragCancel);
  shipDrag.raf=requestAnimationFrame(shipDragAutoScroll);
});
document.addEventListener("click",function(e){
  if(shipSuppressClick&&e.target.closest&&e.target.closest("[data-ship-drag]")){
    e.preventDefault(); e.stopPropagation(); return;
  }
  var mv=e.target.closest?e.target.closest("[data-ship-move]"):null;
  if(!mv||mv.disabled) return;
  var card=mv.closest(".ship-card");
  if(card) moveShipCard(card,Number(mv.getAttribute("data-ship-move"))||0);
},true);
document.addEventListener("keydown",function(e){
  if(e.key!=="ArrowUp"&&e.key!=="ArrowDown") return;
  var handle=e.target.closest?e.target.closest("[data-ship-drag]"):null;
  if(!handle) return;
  var card=handle.closest(".ship-card");
  if(!card) return;
  e.preventDefault();
  moveShipCard(card,e.key==="ArrowUp"?-1:1);
});
CUSTOM.shipMoney=function(){
  var h='<div class="seg tab-seg" role="group" aria-label="Ví tiền theo ngày">'
    +'<button type="button" data-money-tab="today" aria-pressed="true">Hôm nay</button>'
    +'<button type="button" data-money-tab="yesterday" aria-pressed="false">Hôm qua</button></div>'
    +'<div class="panel" id="moneyPanel">'+moneyRows(true)+'</div>';
  return h;
};
/* Ví tiền: đơn đã giao của chính ship này, lấy thẳng từ dữ liệu đơn
   dùng chung nên bấm kết quả ở Đơn của tôi là đơn vào đây ngay,
   tổng COD/phí luôn khớp danh sách và khớp Giám sát ship. */
var COD_TONE={"Đã nhận":"green","Hủy":"red","Hoàn":"amber","Hoàn 1 phần":"blue"};
function moneyRows(today){
  var orders=state.orders.filter(function(o){
    return o.ship===MY_SHIP&&o.stage==="done"&&o.day===(today?"today":"yesterday");
  }).slice().sort(function(a,b){return (a.time||"")<(b.time||"")?-1:1;});
  var codTotal=0,feeTotal=0,nNhan=0,nHuy=0,nHoan=0;
  orders.forEach(function(o){
    codTotal+=o.codCollected||0; feeTotal+=o.feeCollected||0;
    if(o.result==="Đã nhận") nNhan++; else if(o.result==="Hủy") nHuy++; else nHoan++;
  });
  var paid=today?Math.min(codTotal,state.codPaid[MY_SHIP]||0):codTotal;
  var remain=codTotal-paid;
  var dayLbl=today?"hôm nay":"hôm qua";
  var rows=[["COD đã thu",fmtMoney(codTotal),"Từ các đơn đã giao "+dayLbl],
            today?(remain>0?["COD còn cần nộp trước 22:00",fmtMoney(remain),"Đã nộp "+fmtMoney(paid)+" · nộp đủ 100% COD theo bill"]
                            :["COD đã nộp đủ",fmtMoney(codTotal),"Đã đối soát với thu ngân"])
                 :["COD đã nộp đủ",fmtMoney(codTotal),"Đã đối soát với thu ngân"],
            [today?"Phí ship được trả riêng":"Phí ship đã nhận",fmtMoney(feeTotal),"Trả riêng, không trừ vào COD"],
            ["Đơn đã nhận / hủy / hoàn",nNhan+" / "+nHuy+" / "+nHoan,"Kết quả giao "+dayLbl]];
  var list='<div class="cod-head"><h4>Đơn đã giao '+dayLbl+' ('+orders.length+' đơn)</h4></div>'
    +'<div class="cod-list wallet-order-list" data-wallet-orders="'+orders.length+'">'+orders.map(function(o){
      var itemsText=(o.items||[]).map(function(it){return it.name+" x"+it.qty;}).join(", ");
      var detail=o.code+"|Khách:"+o.cust+(o.phone?" · "+o.phone:"")+"|Địa chỉ:"+o.addr
        +(itemsText?"|Sản phẩm:"+itemsText:"")
        +"|Tổng tiền đơn:"+fmtMoney(o.total||0)
        +(o.statusLabel?"|Trạng thái POS:"+o.statusLabel:"")
        +(o.partnerName?"|Đơn vị giao:"+o.partnerName:"")
        +(o.sourceName?"|Nguồn đơn:"+o.sourceName:"")
        +"|Ship:"+MY_SHIP+(o.assignedBy?"|Người gán:"+o.assignedBy:"|Hình thức nhận:Tự giữ / quét QR")
        +(o.packedBy?"|Đóng gói:"+o.packedBy:"")+(o.sale?"|Sale tạo đơn:"+o.sale:"")
        +"|Giờ giao:"+(o.time||"")+" "+dayLbl+"|Kết quả:"+o.result
        +"|COD đã thu:"+fmtMoney(o.codCollected||0)+"|Phí ship:"+fmtMoney(o.feeCollected||0)
        +(o.reason?"|Ghi chú:"+o.reason:"");
      return '<div role="button" tabindex="0" class="cod-row wallet-order-row" data-wallet-order="'+esc(o.code)+'" data-act="detail" data-arg="'+esc(detail)
        +'" data-label="Chi tiết đơn '+esc(o.code)+'" aria-label="Xem chi tiết đơn '+esc(o.code)+', '+esc(o.cust)+', '+esc(o.result)+'">'
        +'<span class="cod-main"><b>'+esc(o.code)+' '+pill(o.result,COD_TONE[o.result])+'</b>'
        +'<span>'+esc(o.cust)+(o.phone?' · '+esc(o.phone):'')+' · '+esc(o.time||"")+'</span>'
        +(o.addr?'<span>'+esc(o.addr)+'</span>':'')+'<span>'+esc(o.result)+(o.statusLabel?' · '+esc(o.statusLabel):'')+(o.time?' · '+esc(o.time):'')+'</span></span>'
        +'<span class="cod-amt"><b'+((o.codCollected||0)===0?' class="zero"':"")+'>'+fmtMoney(o.codCollected||0)+'</b>'
        +'<span>Phí ship '+fmtMoney(o.feeCollected||0)+'</span></span>'
        +'<span class="cod-chev">'+ic("chev","sm")+'</span></div>';
    }).join("")+'</div>'
    +'<div class="cod-total"><b>Tổng COD đã thu · '+orders.length+' đơn</b>'
    +'<span class="cod-amt"><b>'+fmtMoney(codTotal)+'</b>'
    +'<span>Phí ship '+fmtMoney(feeTotal)+'</span></span></div>';
  return (today?'<div class="snap-line"><span>Đã thu tiền <b>'+esc(fmtMoney(SNAP.collected))+'</b></span><span>Số đơn đã thu <b>'+SNAP.collectedOrders+' đơn</b></span><span>Chưa thu COD <b>'+esc(fmtMoney(SNAP.codDeliveredUnpaid))+'</b></span><span>Số đơn chưa thu <b>'+SNAP.codDeliveredUnpaidN+' đơn</b></span></div>':"")
    +'<div class="rows">'+rows.map(function(r){return rowHTML({t:r[0],s:r[2],amt:r[1]});}).join("")
    +'</div>'+list
    +(today?'<div class="row-actions" style="margin-top:12px">'
      +(remain>0?actBtn(["Xác nhận đã nộp COD","cod-pay-self","","primary","check"])
                :'<span style="color:var(--muted);font-size:13px">Đã nộp đủ COD hôm nay</span>')
      +'</div>':"")
    ;
}
CUSTOM.shipBills=function(){
  /* v2.201226.50 June: Ảnh của Ship chỉ ảnh thật của Ship, xếp
     mới nhất trước theo THỜI GIAN CHỤP (b[4]=capturedMs); bỏ 5
     ảnh mẫu cứng từng nối cuối danh sách. */
  var bills=(state.shipProofBills||[]).slice().sort(function(a,b){
    return (Number(b[4])||0)-(Number(a[4])||0);});
  return '<p class="bill-note">'+ic("clock","xs")+(state.dept==="ship"
    ?'Ảnh lưu trên máy Ship 3 ngày rồi tự xóa · bấm ảnh để xem lớn.'
    :'Ảnh Drive cũ lưu 3 ngày rồi tự xóa · bấm ảnh để xem lớn.')+'</p>'
    +'<div class="bill-grid">'+bills.map(function(b){
      var code=b[0]||"Chưa gắn mã", url=b[2]||"", id=b[3]||"";
      var time=b[1]||"Vừa xong";
      if(Number(b[4])>0){try{
        var pp={};new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
          day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",
          hour12:false}).formatToParts(new Date(Number(b[4])))
          .forEach(function(x){pp[x.type]=x.value;});
        var tp={};new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
          day:"2-digit",month:"2-digit"}).formatToParts(new Date())
          .forEach(function(x){tp[x.type]=x.value;});
        time=(pp.day===tp.day&&pp.month===tp.month?"Hôm nay "
          :pp.day+"/"+pp.month+" ")+pp.hour+":"+pp.minute;
      }catch(e){}}
      var act=url?"bill-view":"photo-view";
      var arg=url?id:("Ảnh bill đơn "+code);
      return '<button type="button" class="bill-thumb" data-act="'+act+'" data-arg="'+esc(arg)
        +'" aria-label="Xem ảnh bill '+(b[0]?"đơn "+esc(code):"chưa gắn mã")+', '+esc(time)+'"><span class="bill-img">'
        +(url?'<img src="'+esc(url)+'" alt="Ảnh bill '+(b[0]?"đơn "+esc(code):"chưa gắn mã")+'">':ic("receipt"))
        +'</span><span class="b-meta"><b>'+esc(code)+'</b><span class="b-time">'+esc(time)+' · '+esc(b[5]||MY_SHIP)+(b[7]?' · '+esc(b[7]):'')+'</span></span></button>';
    }).join("")+'</div>';
};
function openBillCapture(){
  var proof={done:false,url:"",file:null,capturedMs:0};
  var body='<div class="photo-box" id="billBox"><div id="billInner">'+ic("camera")
    +'<div>Chưa có ảnh bill</div>'
    +'<div class="proof-actions"><button type="button" class="btn tinted sm" id="billCapture">'+ic("camera")+'Chụp ảnh</button>'
    +'<button type="button" class="btn gray sm" id="billUpload">'+ic("img")+'Tải ảnh</button></div></div></div>'
    +'<input type="file" id="billCaptureInput" accept="image/*" capture="environment" hidden>'
    +'<input type="file" id="billUploadInput" accept="image/*" hidden>'
    +'<div style="margin-top:10px">'+fieldHTML(["billCode","Mã đơn (có thể để trống)","text","","Ví dụ: 251102",0])+'</div>'
    +'';
  openModal("Chụp ảnh bill","Lưu trữ bill của "+MY_SHIP+" trong ngày",body,"Lưu ảnh bill",function(){
    if(!proof.done){ toast("err","Chưa chụp ảnh bill — chụp hoặc tải ảnh rồi mới lưu được"); return; }
    var raw=($("f_billCode")?$("f_billCode").value:"").trim().replace(/^#/,"").replace(/\s+/g,"");
    if(raw&&!/^[A-Za-z0-9-]+$/.test(raw)){ toast("err","Mã đơn chưa đúng, kiểm tra lại hoặc để trống"); return; }
    var code=raw?"#"+raw:"";
    /* v63 June: ảnh chụp ở tab Ảnh bill chỉ lưu IndexedDB trên
       máy Ship (3 ngày), không tải Drive/Neon. Hiện ngay đúng
       vị trí mốc chụp, mở lại app vẫn xem được trên máy này. */
    var capturedMs=proof.capturedMs||Date.now();
    var photoId="bill-"+capturedMs+"-"
      +Math.random().toString(36).slice(2,10);
    var entry=[code,"Vừa xong",proof.url,
      "bill-local-"+photoId,
      capturedMs,MY_SHIP,0,"Đang lưu trên máy",photoId];
    state.shipProofBills=(state.shipProofBills||[])
      .filter(function(b){return b[3]!==entry[3];});
    state.shipProofBills.push(entry);
    state.shipProofBills.sort(function(a,b){
      return (Number(b[4])||0)-(Number(a[4])||0);});
    closeModal();
    pushActivity(MY_SHIP,"Chụp lưu ảnh bill"+(code?" đơn "+code:" chưa gắn mã"),"");
    toast("ok",code?MY_SHIP+" đã lưu ảnh bill đơn "+code:MY_SHIP+" đã lưu ảnh bill chưa gắn mã");
    renderScreen();
    if(proof.file&&window.vitotQueueShipPhoto){
      /* v63: lưu IndexedDB trên máy Ship, không gửi Drive. */
      window.vitotQueueShipPhoto(raw||"0",proof.file,capturedMs,photoId);
    }
  });
  function pick(input){ input.value=""; input.click(); }
  function bindBillButtons(){
    $("billCapture").addEventListener("click",function(){ pick($("billCaptureInput")); });
    $("billUpload").addEventListener("click",function(){ pick($("billUploadInput")); });
  }
  function onFile(input){
    var file=input.files&&input.files[0]; if(!file) return;
    if(file.type&&file.type.indexOf("image/")!==0){ toast("err","Ảnh chưa đúng định dạng, chụp hoặc tải ảnh khác"); return; }
    if(proof.url) URL.revokeObjectURL(proof.url);
    proof.url=URL.createObjectURL(file); proof.done=true;
    proof.file=file; proof.capturedMs=Date.now();
    $("billBox").className="photo-box done";
    $("billInner").innerHTML='<img class="bill-capture-preview" src="'+proof.url+'" alt="Ảnh bill vừa chụp">'
      +'<div>Đã có ảnh bill</div>'
      +'<div class="proof-actions"><button type="button" class="btn tinted sm" id="billCapture">'+ic("camera")+'Chụp lại</button>'
      +'<button type="button" class="btn gray sm" id="billUpload">'+ic("img")+'Tải ảnh khác</button></div>';
    bindBillButtons();
  }
  bindBillButtons();
  $("billCaptureInput").addEventListener("change",function(){ onFile(this); });
  $("billUploadInput").addEventListener("change",function(){ onFile(this); });
}
