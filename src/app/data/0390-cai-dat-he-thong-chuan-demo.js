"use strict";
/* ============================================================
   CÀI ĐẶT HỆ THỐNG CHUẨN DEMO (v1.191226.19)
   Đối chiếu demo giao-dien-admin-vitot-xem-truoc từng màn 01-08:
   mỗi màn đúng nội dung/cấu hình mẫu, dữ liệu thật vào đúng ô,
   giá trị cấu hình lưu server (/api/settings, kho bền mã hóa).
   Không đổ danh sách dữ liệu bộ phận khác vào màn cấu hình:
   Cấu hình nghiệp vụ là form Kho/Cân/Chấm công & vị trí/Cập
   nhật app theo tab mẫu, không phải danh sách chấm công.
   ============================================================ */
(function(){
  var SET_SCREENS=["cai-dat","cai-dat-tai-khoan","cai-dat-phan-quyen",
    "cai-dat-bao-mat","cai-dat-ket-noi","cai-dat-nghiep-vu",
    "cai-dat-du-lieu","cai-dat-nhat-ky","cai-dat-giao-dien"];
  var cache=null,cacheAt=0,renderSeq=0;
  function isSet(){return (state.dept==="admin"||state.dept==="giamdoc")
    &&SET_SCREENS.indexOf(state.screen)>=0;}
  function e(s){return esc(String(s==null?"":s));}
  function fmt(n){return Number(n||0).toLocaleString("vi-VN");}
  function api(path,body){
    if(window.vitotApiFetch)
      return window.vitotApiFetch(path,body,{headers:{"X-Vitot-Request":"1"}});
    return fetch(path,{method:body?"POST":"GET",credentials:"same-origin",
      headers:body?{"Content-Type":"application/json","X-Vitot-Request":"1"}:{},
      body:body?JSON.stringify(body):undefined})
      .then(function(r){return r.json().catch(function(){return{};})
        .then(function(j){if(!r.ok||j.ok===false)
          throw new Error(j.error||("Máy chủ trả lỗi "+r.status));return j;});});
  }
  function load(force){
    if(!force&&cache&&Date.now()-cacheAt<900000)return Promise.resolve(cache);
    var keys={"cai-dat":"hr.people,hr.attendance,ops.today",
      "cai-dat-tai-khoan":"hr.people","cai-dat-phan-quyen":"hr.people",
      "cai-dat-du-lieu":"ops.today"}[state.screen]||"";
    return Promise.all([api("/api/settings"),
      keys?api("/api/data?keys="+encodeURIComponent(keys))
          .catch(function(err){return{datasets:{},dataError:err.message};})
        :Promise.resolve({datasets:{}})])
      .then(function(x){
        var ctx={set:x[0],data:x[1],dataError:x[1].dataError||""};
        /* v21: không đệm lỗi/rỗng 15 phút (cache độc). */
        var ds=x[1].datasets||{};
        var useful=!keys||Object.keys(ds).some(function(k){
          return ds[k]&&!ds[k].missing
            &&((ds[k].rows&&ds[k].rows.length)||Number(ds[k].total)>0
              ||Number(ds[k].orders)>0||ds[k].workflow);});
        if(useful&&!ctx.dataError){cache=ctx;cacheAt=Date.now();}
        return ctx;});
  }
  function people(ctx){
    var hr=ctx.data.datasets&&ctx.data.datasets["hr.people"];
    var rows=hr&&hr.rows?hr.rows.slice():[];
    var adds=ctx.set.settings.organization.staffAdditions||[];
    adds.forEach(function(a){if(!rows.some(function(r){return r.name===a.name;}))
      rows.push({name:a.name,dept:a.dept,role:a.role,phone:a.phone,status:"Đang làm"});});
    return {hr:hr,rows:rows};
  }
  function by(rows,key){var o={};rows.forEach(function(r){
    var k=r[key]||"Chưa rõ";o[k]=(o[k]||0)+1;});return o;}
  function pill(t,c){return '<span class="pill '+(c||"grey")+'">'+e(t)+'</span>';}
  function head(icon,title,sum,badge){
    return '<div class="set-head"><span class="chip green">'+ic(icon)+'</span>'
      +'<div class="set-head-txt"><h3>'+e(title)+'</h3>'
      +'<p class="set-sum">'+e(sum)+'</p></div>'+(badge||"")+'</div>';
  }
  function panel(icon,title,sum,badge,body,foot){
    return '<section class="panel set-panel">'+head(icon,title,sum,badge)
      +'<div class="set-body">'+body+'</div>'+(foot||"")+'</section>';
  }
  function sub(t){return '<div class="set-sub">'+e(t)+'</div>';}
  function row(title,subText,ctl,search){
    return '<div class="set-row set-item" data-vt-set-item data-search="'
      +e(search||(title+" "+subText))+'"><div><b>'+e(title)+'</b><span>'
      +e(subText)+'</span></div>'+(ctl||"")+'</div>';
  }
  function goBtn(label,screen,icon){
    return '<button type="button" class="btn tinted sm" data-go="'+screen+'">'
      +ic(icon||"chev","sm")+'<span class="btn-label">'+e(label)+'</span></button>';
  }
  function switchRow(key,label,subText,on,disabled){
    return row(label,subText,'<div class="set-ctl"><span class="set-state'
      +(on?" on":"")+'" data-vt-set-state>'+(on?"Bật":"Tắt")+'</span>'
      +'<label class="switch"><input type="checkbox" data-vt-set="'+key+'"'
      +(on?" checked":"")+(disabled?" disabled":"")
      +' aria-label="'+e(label)+'"><span class="tr"></span></label></div>');
  }
  function inputRow(key,label,subText,val,type,unit,disabled){
    return row(label,subText,'<div class="set-ctl"><input type="'+(type||"text")
      +'" data-vt-set="'+key+'" value="'+e(val==null?"":val)+'"'
      +(disabled?" disabled":"")+' aria-label="'+e(label)+'">'
      +(unit?'<span class="set-unit">'+e(unit)+'</span>':"")+'</div>');
  }
  function foot(section,label,canEdit){
    if(!canEdit)return '<div class="set-foot"><span class="set-foot-st">'
      +ic("eye","sm")+'Chỉ xem · sửa báo Admin</span></div>';
    return '<div class="set-foot"><span class="set-foot-st" data-vt-foot>'
      +ic("check","sm")+'Đã lưu trên máy chủ</span>'
      +'<button type="button" class="btn primary sm" data-vt-save="'+section+'">'
      +ic("check")+'<span class="btn-label">'+e(label)+'</span></button></div>';
  }
  function locked(title){
    return panel("lock",title,"Chỉ Admin thấy đầy đủ",
      pill("Chỉ Admin","grey"),
      '<div class="set-locked-note set-item">'+ic("lock")
      +'<span><b>Mục này chỉ Admin thấy đầy đủ.</b> Giám đốc không xem chi tiết '
      +e(title)+' tại đây; cần thay đổi thì báo Admin xử lí.</span></div>');
  }
  /* 01 Tài khoản & tổ chức — mẫu demo: tổng quan, bộ phận, PIN & Key */
  function html01(ctx){
    var p=people(ctx),rows=p.rows,depts=by(rows,"dept");
    var extra=ctx.set.settings.organization.departments||[];
    extra.forEach(function(d){if(depts[d]==null)depts[d]=0;});
    var active=rows.filter(function(r){return !/nghỉ/i.test(r.status||"");}).length;
    var body=row("Nhân sự toàn công ty",
        "Họ tên, SĐT, bộ phận, vai trò, trạng thái Đang làm/Nghỉ việc",
        goBtn("Mở Nhân sự","nhan-su","users"))
      +(ctx.set.canEdit?'<div class="set-actions set-item">'
        +'<button type="button" class="btn primary sm" data-vt-add="staff">'
        +ic("plus")+'<span class="btn-label">Thêm nhân sự</span></button>'
        +'<button type="button" class="btn gray sm" data-vt-add="dept">'
        +ic("plus")+'<span class="btn-label">Thêm bộ phận</span></button></div>':"")
      +sub("Bộ phận")
      +(Object.keys(depts).sort().map(function(k){
          return row(k,depts[k]+" người",pill(depts[k]+" người","grey"));}).join("")
        ||row("Chưa có bộ phận","Kết nối Neon Nhân Viên để hiện tổ chức thật",pill("Trống","grey")))
      +sub("Danh sách tài khoản")
      +'<div class="vt-hr-tools"><input type="search" data-vt-people-q '
      +'placeholder="Tìm nhân sự theo tên, vai trò…" aria-label="Tìm nhân sự">'
      +'<select data-vt-people-dept aria-label="Lọc bộ phận">'
      +'<option value="">Tất cả bộ phận</option>'
      +Object.keys(depts).sort().map(function(k){
          return '<option value="'+e(k)+'">'+e(k)+' ('+depts[k]+')</option>';}).join("")
      +'</select><span data-vt-people-count>'+fmt(rows.length)+' người</span></div>'
      +(rows.map(function(r){
          return '<div class="set-row set-item" data-vt-person data-dept="'
            +e(r.dept||"")+'" data-search="'+e((r.name+" "+r.dept+" "+r.role+" "+r.status).toLowerCase())
            +'"><div><b>'+e(r.name)+'</b><span>'+e([r.dept,r.role,r.phone].filter(Boolean).join(" · "))
            +'</span></div>'+pill(r.status||"Đang làm",
              /nghỉ/i.test(r.status||"")?"grey":"green")+'</div>';}).join("")
        ||row("Chưa có tài khoản","Chưa kết nối Neon Nhân Viên hoặc bảng nhân sự trống",pill("Trống","grey")))
      +sub("PIN & Key POS")
      +row("PIN nhân viên","Cấp PIN tạm tại Bảo mật & thiết bị",
          goBtn("Bảo mật & thiết bị","cai-dat-bao-mat","shield"))
      +row("Key POS","Chỉ quản lý tại Kết nối & đồng bộ",
          goBtn("Kết nối & đồng bộ","cai-dat-ket-noi","globe"))
      +row("Tài khoản đang online","Ai đang đăng nhập xem tại Bảo mật & thiết bị",
          goBtn("Xem online","cai-dat-bao-mat","eye"));
    return panel("users","Tài khoản & tổ chức",
      fmt(rows.length)+" tài khoản · "+Object.keys(depts).length
        +" bộ phận có nhân sự · "+fmt(active)+" đang làm",
      pill(fmt(rows.length)+" người","green"),body);
  }
  /* 02 Vai trò & phân quyền — mẫu demo: 4 mức, chuẩn bộ phận, từng người */
  function html02(ctx){
    if(ctx.set.isDirector)return locked("Vai trò & phân quyền");
    var rows=people(ctx).rows,levels=ctx.set.settings.permissions.levels||{};
    var std=function(r){return levels[r.name]||(/admin/i.test(r.dept+" "+r.role)
      ?"Admin toàn quyền":/giám đốc/i.test(r.dept+" "+r.role)?"Giám đốc"
      :/quản lí|quản lý|trưởng/i.test(r.role||"")?"Quản lí bộ phận":"Nhân viên");};
    var counts={"Admin toàn quyền":0,"Giám đốc":0,"Quản lí bộ phận":0,"Nhân viên":0};
    rows.forEach(function(r){counts[std(r)]=(counts[std(r)]||0)+1;});
    var desc={"Admin toàn quyền":"Toàn bộ quyền, kể cả quyền mới sau này",
      "Giám đốc":"Xem toàn bộ như Admin · Cài đặt giới hạn",
      "Quản lí bộ phận":"Quản lí việc và người trong bộ phận của mình",
      "Nhân viên":"Làm việc của mình đúng bộ phận được giao"};
    var depts=by(rows,"dept");
    var body=sub("Bốn mức quyền")
      +Object.keys(counts).map(function(l){
          return row(l,desc[l],pill(counts[l]+" người",
            l==="Admin toàn quyền"?"blue":l==="Giám đốc"?"green":"grey"));}).join("")
      +sub("Chuẩn theo bộ phận")
      +Object.keys(depts).sort().map(function(k){
          var mgr=rows.filter(function(r){return r.dept===k&&std(r)==="Quản lí bộ phận";})
            .map(function(r){return r.name;});
          return row(k,"Chuẩn nhân viên"+(mgr.length?" · quản lí: "+mgr.join(", ")
            :" · chưa chỉ định quản lí")+" · "+depts[k]+" người",
            pill("Chuẩn","green"));}).join("")
      +sub("Mức quyền từng người")
      +rows.map(function(r){
          return row(r.name,[r.dept,r.role].filter(Boolean).join(" · "),
            '<div class="set-ctl"><select data-vt-perm="'+e(r.name)
            +'" aria-label="Mức quyền của '+e(r.name)+'">'
            +Object.keys(counts).map(function(l){
              return '<option'+(std(r)===l?" selected":"")+'>'+e(l)+'</option>';}).join("")
            +'</select></div>');}).join("");
    return panel("key","Vai trò & phân quyền",
      "4 mức quyền · "+fmt(rows.length)+" người từ Neon Nhân Viên",
      pill(Object.keys(counts).filter(function(k){return counts[k];}).length+" vai trò","green"),
      body,foot("permissions","Lưu phân quyền",ctx.set.canEdit));
  }
  /* 03 Bảo mật & thiết bị — form cấu hình mẫu, không danh sách chấm công */
  function html03(ctx){
    if(ctx.set.isDirector)return locked("Bảo mật & thiết bị");
    var s=ctx.set.settings.security,dis=!ctx.set.canEdit;
    var ipRows=(s.ipAllowlist||[]).map(function(ip){
      return row(ip,"IP nội bộ được phép đăng nhập",
        pill("Được phép","green")
        +(dis?"":'<button type="button" class="btn danger-tinted sm" data-vt-ip-del="'
          +e(ip)+'"><span class="btn-label">Xóa IP</span></button>'));}).join("");
    var body=sub("Truy cập & IP")
      +switchRow("blockForeignIp","Giới hạn đăng nhập IP nước ngoài",
        "Đăng nhập từ IP ngoài Việt Nam chưa vào được và có ghi nhật ký",s.blockForeignIp,dis)
      +row("Chỉ dùng IP nội bộ theo bộ phận",
        "Bật bộ phận nào thì bộ phận đó chỉ đăng nhập được từ danh sách IP nội bộ dưới · Admin luôn mở mọi nơi","")
      +'<div class="set-pair">'
      +[["ipDept_sale","Sale"],["ipDept_kho","Kho"],["ipDept_vandon","Vận đơn"],["ipDept_ship","Ship"]]
        .map(function(x){return switchRow(x[0],"IP nội bộ · "+x[1],
          s[x[0]]?"Đang giới hạn "+x[1]+" theo danh sách IP":"Chưa giới hạn "+x[1],
          s[x[0]],dis);}).join("")+'</div>'
      +(ipRows||row("Chưa có IP nội bộ nào",
          "Thêm IP hiện tại tại văn phòng để bắt đầu giới hạn theo bộ phận",pill("Trống","grey")))
      +(dis?"":'<div class="set-actions set-item">'
        +'<button type="button" class="btn tinted sm" data-vt-ip-add>'
        +ic("pin")+'<span class="btn-label">Thêm IP</span></button></div>')
      +sub("Phiên đăng nhập")
      +switchRow("autoLogout","Tự đăng xuất khi không dùng",
        "Báo trước 60 giây kèm nút Tiếp tục sử dụng",s.autoLogout,dis)
      +'<div class="set-pair">'
      +inputRow("autoLogoutMins","Thời gian không dùng thì đăng xuất",
        "Áp mọi thiết bị, mọi bộ phận",s.autoLogoutMins,"number","phút",dis)
      +inputRow("sessionDays","Giữ phiên đăng nhập",
        "Lên bản mới không đăng xuất, giữ nguyên tác vụ đang làm",s.sessionDays,"number","ngày",dis)
      +'</div>'
      +switchRow("pinThrottle","Tạm dừng khi đoán PIN",
        "Sai PIN 5 lần trong 10 phút theo IP sẽ tạm dừng đăng nhập",s.pinThrottle,dis)
      +sub("Thiết bị chấm công")
      +switchRow("deviceRegister","Đăng ký thiết bị chấm công",
        "Thiết bị đầu tự ghi nhận, thiết bị mới chờ Admin duyệt",s.deviceRegister,dis)
      +switchRow("shipDeviceExempt","Miễn đăng ký thiết bị cho Ship",
        "Ship nhà được miễn mặc định, không phải đăng ký thiết bị",s.shipDeviceExempt,dis)
      +row("Không có thiết bị chờ duyệt","Thiết bị mới đăng ký sẽ hiện tại đây",pill("Trống","grey"))
      +sub("PIN nhân viên · cấp PIN tạm")
      +row("Không có yêu cầu quên PIN","Nhân viên quên PIN gửi yêu cầu sẽ hiện tại đây",pill("Trống","grey"))
      +'<p class="set-note set-item">PIN tạm dùng một lần, hết hạn 30 phút, đăng nhập xong đổi PIN mới ngay · không gửi PIN qua Facebook.</p>'
      +sub("Tài khoản đang online")
      +row((DEPTS[state.dept]&&DEPTS[state.dept].user)||"Tài khoản hiện tại",
        "Đang xem Bảo mật & thiết bị trên máy này",pill("Đang online","green"))
      +sub("PIN cá nhân của tôi")
      +row("PIN cá nhân của tôi",
        "PIN đăng nhập của chính bạn · khác PIN nhân viên cấp tạm · đổi tại Cài đặt cá nhân",
        goBtn("Cài đặt cá nhân","cai-dat-ca-nhan","user"));
    return panel("shield","Truy cập, phiên & thiết bị",
      "Giới hạn IP nước ngoài "+(s.blockForeignIp?"bật":"tắt")
        +" · tự đăng xuất "+(s.autoLogout?s.autoLogoutMins+" phút":"tắt"),
      null,body,foot("security","Lưu bảo mật",ctx.set.canEdit));
  }
  /* 05 Cấu hình nghiệp vụ — form Kho/Cân/Chấm công/Cập nhật theo tab mẫu */
  function html05(ctx){
    var s=ctx.set.settings.business,dis=!ctx.set.canEdit;
    function tab(name,inner){
      return '<div data-vt-biz-tab="'+name+'">'+inner+'</div>';
    }
    var kho=sub("Cài đặt Kho")
      +row("Đơn vị tính",(s.units||[]).join(" · "),
          pill((s.units||[]).length+" đơn vị","green")
          +(dis?"":'<button type="button" class="btn tinted sm" data-vt-biz-add="units">'
            +'<span class="btn-label">Thêm đơn vị</span></button>'))
      +row("Công đoạn chế biến",(s.stages||[]).join(" · "),
          pill((s.stages||[]).length+" công đoạn","green")
          +(dis?"":'<button type="button" class="btn tinted sm" data-vt-biz-add="stages">'
            +'<span class="btn-label">Thêm công đoạn</span></button>'))
      +((s.norms||[]).map(function(n){
          return row("Định mức · "+n.prod,
            "1 "+n.from+" quy đổi "+n.ratio+" "+n.to,pill("Định mức","grey"));}).join("")
        ||row("Chưa có định mức quy đổi","Thêm định mức khi Kho chốt quy đổi sản phẩm",pill("Trống","grey")))
      +(dis?"":'<div class="set-actions set-item">'
        +'<button type="button" class="btn tinted sm" data-vt-biz-add="norms">'
        +ic("plus")+'<span class="btn-label">Thêm định mức</span></button></div>')
      +sub("Mức tồn tối thiểu")
      +((s.minStock||[]).map(function(x){
          return row(x.prod,"Tối thiểu "+x.min+" "+x.unit,pill("Mức tồn","grey"));}).join("")
        ||row("Chưa cài mức tồn tối thiểu",
          "Cài theo mặt hàng để cảnh báo dưới tồn; tồn thực tế lấy từ Kho/POS khi kết nối",
          pill("Trống","grey")))
      +(dis?"":'<div class="set-actions set-item">'
        +'<button type="button" class="btn tinted sm" data-vt-biz-add="minStock">'
        +ic("plus")+'<span class="btn-label">Thêm mức tồn</span></button></div>');
    var can=sub("Cân hàng")
      +inputRow("weighHoldMins","Giữ giỏ hàng cân xong",
        "Để 0 = không giới hạn, không tự hết hạn",s.weighHoldMins,"number","phút",dis)
      +switchRow("weighSpeaker","Loa Kho báo phiếu cân",
        "Đọc “Có một đơn chờ cân”, nhắc tới khi Kho xác nhận nhận việc",s.weighSpeaker,dis)
      +switchRow("geminiKg","Máy đọc kg từ ảnh cân",
        "Đọc số kg điền sẵn cho Kho kiểm tra · không chắc thì nhập tay, không chốt mù",s.geminiKg,dis)
      +row("Kiểm tra đọc số cân","Kiểm tra máy đọc kg còn sẵn sàng trước ca cân",
          '<button type="button" class="btn gray sm" data-vt-weigh-check>'
          +'<span class="btn-label">Kiểm tra</span></button>');
    var cham=sub("Chấm công & vị trí")
      +switchRow("locGate","Cổng vị trí vào app",
        "Mọi bộ phận cần bật vị trí mới vào được app, trừ Admin · tắt vị trí thì app tạm khóa",s.locGate,dis)
      +switchRow("gpsPrimary","Chấm công Offline",
        "Offline chấm công bằng wifi công ty · GPS ghi tọa độ, khoảng cách · thiếu 1 lần nhấn = 0 giờ",s.gpsPrimary,dis)
      +switchRow("onlineCheckin","Sale online chấm trong app",
        "Ghi vị trí khi chấm để đối chiếu hoạt động · Sale không thấy chi tiết lỗi vị trí",s.onlineCheckin,dis)
      +switchRow("wifiRequire","Wifi công ty",
        "Yêu cầu wifi/IP công ty khi chấm công tại công ty",s.wifiRequire,dis)
      +inputRow("wifiName","Tên wifi công ty","SSID wifi tại văn phòng/cửa hàng",
        s.wifiName,"text","",dis)
      +'<div class="set-pair">'
      +inputRow("locPingMins","Ghi vị trí Sale online",
        "Chu kỳ ghi vị trí trong ca khi app đang mở",s.locPingMins,"number","phút/lần",dis)
      +inputRow("randomCheck","Kiểm tra vị trí ngẫu nhiên",
        "Số lần kiểm tra trong một ca online",s.randomCheck,"number","lần/ca",dis)
      +inputRow("randomTimeoutMins","Quá hạn phản hồi thành cờ",
        "Không phản hồi kiểm tra vị trí quá thời gian này",s.randomTimeoutMins,"number","phút",dis)
      +inputRow("locRadiusM","Ngưỡng lệch xa điểm chấm vào",
        "Lệch xa hơn ngưỡng này hiện cờ trên bảng giám sát",s.locRadiusM,"number","m",dis)
      +'</div>'
      +'<div class="set-pair">'
      +inputRow("companyLat","Vĩ độ công ty","Tọa độ điểm chấm công chuẩn",s.companyLat,"text","",dis)
      +inputRow("companyLng","Kinh độ công ty","Tọa độ điểm chấm công chuẩn",s.companyLng,"text","",dis)
      +'</div>';
    var upd=sub("Cập nhật app")
      +switchRow("instantUpdate","Cập nhật ngay khi có bản mới",
        "Không chờ banner · giữ nháp form, chờ quét/xác nhận/ghi xong mới cập nhật",s.instantUpdate,dis)
      +row("Phiên bản hiện tại",window.VITOT_APP_VERSION||"",
          pill(window.VITOT_APP_VERSION||"","green"));
    return panel("settings","Kho · Cân hàng · Chấm công",
      "Cài đặt Kho, cân hàng, cổng vị trí chấm công"
        +(ctx.set.isDirector?" · chỉ xem, sửa báo Admin":""),
      ctx.set.isDirector?pill("Chỉ xem","blue"):null,
      tab("Kho",kho)+tab("Cân hàng",can)
        +tab("Chấm công & vị trí",cham)+tab("Cập nhật app",upd),
      foot("business","Lưu vận hành",ctx.set.canEdit));
  }
  /* 06 Dữ liệu & sao lưu — nguồn/sao lưu/hạn mức mẫu, không bảng thô */
  function html06(ctx){
    var s=ctx.set.settings.data,dis=!ctx.set.canEdit;
    var conns=ctx.set.connections||[];
    var run=conns.filter(function(c){return c.status==="Đang chạy";}).length;
    var err=conns.filter(function(c){return /Lỗi|Mất quyền/.test(c.status);}).length;
    var ops=ctx.data.datasets&&ctx.data.datasets["ops.today"];
    var body=row("Sao lưu Sheets & Drive",
        conns.some(function(c){return /sheets|drive/i.test(c.type+" "+c.name)&&c.status==="Đang chạy";})
          ?"Sheets lưu trữ và Drive ảnh chứng từ đang kết nối"
          :"Chưa kết nối Google · kiểm tra cổng tại Kết nối & đồng bộ",
        goBtn("Kết nối & đồng bộ","cai-dat-ket-noi","globe"))
      +sub("Nguồn dữ liệu")
      +(conns.map(function(c){
          return row(c.name,(c.typeLabel||c.type)+" · "+(c.dept||"Toàn hệ thống"),
            pill(c.status,c.status==="Đang chạy"?"green":/Lỗi|Mất/.test(c.status)?"red":"grey"));}).join("")
        ||row("Chưa có cổng kết nối","Thêm cổng tại Kết nối & đồng bộ",pill("Trống","grey")))
      +sub("Sao lưu")
      +switchRow("nightlyBackup","Sao lưu hằng đêm",
        "Sao lưu dữ liệu vận hành theo giờ cài đặt",s.nightlyBackup,dis)
      +inputRow("backupTime","Giờ sao lưu","Giờ chạy sao lưu hằng đêm",
        s.backupTime,"time","",dis)
      +switchRow("sheetMirror","Gương Sheets",
        "Ghi bản chụp báo cáo sang Google Sheets khi đã kết nối",s.sheetMirror,dis)
      +switchRow("drivePhotos","Ảnh chứng từ Drive",
        "Lưu ảnh bill/ảnh cân lên Google Drive khi đã kết nối",s.drivePhotos,dis)
      +sub("Hoạt động hôm nay")
      +(ops?row("Đơn POS hôm nay",ops.pos?fmt(ops.pos.orders)+" đơn · doanh thu "
            +fmt(ops.pos.revenue)+"đ":"Chưa kết nối POS",
            pill(ops.pos?"POS":"Chưa nối",ops.pos?"green":"grey"))
          +row("Thao tác workflow hôm nay",fmt(ops.workflow.actionsToday)+" thao tác",
            pill(fmt(ops.workflow.actionsToday),"grey"))
          +row("Chấm công hôm nay",fmt(ops.attendance.workflowToday)+" lượt workflow"
            +(ops.attendance.neonToday!=null?" · Neon "+fmt(ops.attendance.neonToday)+" lượt":""),
            pill(fmt(ops.attendance.workflowToday),"grey"))
        :row("Chưa có số đo hôm nay","Bấm Làm mới để lấy số hoạt động hệ thống",pill("Trống","grey")));
    return panel("box","Dữ liệu & sao lưu",
      "Một chỗ duy nhất cho nguồn dữ liệu, sao lưu và hạn mức · "
        +run+" cổng đang chạy"+(err?" · "+err+" lỗi":""),
      pill(run+" nguồn đã nối",run?"green":"grey"),body,
      foot("data","Lưu dữ liệu & sao lưu",ctx.set.canEdit));
  }
  /* 07 Nhật ký & giám sát — nhật ký thao tác thật */
  function html07(ctx){
    var items=ctx.set.audit||[];
    var body='<div class="vt-hr-tools"><input type="search" data-vt-log-q '
      +'placeholder="Tìm theo tên tài khoản người thực hiện…" aria-label="Tìm nhật ký">'
      +'<span data-vt-log-count>'+fmt(items.length)+' thao tác</span></div>'
      +(items.map(function(a){
          var when=a.at?new Date(a.at).toLocaleString("vi-VN",
            {timeZone:"Asia/Bangkok",hour12:false}):"";
          return '<div class="set-row set-item" data-vt-log-row data-search="'
            +e((a.actor+" "+a.action+" "+a.detail).toLowerCase())
            +'"><div><b>'+e(a.action)+'</b><span>'
            +e([a.actor,a.detail,when].filter(Boolean).join(" · "))
            +'</span></div>'+pill(a.source||"Thao tác","grey")+'</div>';}).join("")
        ||row("Chưa có thao tác nào","Thao tác ghi hệ thống sẽ hiện tại đây",pill("Trống","grey")));
    return panel("history","Nhật ký thao tác",
      "Mọi thao tác đều ghi tên tài khoản người thực hiện",
      pill(fmt(items.length)+" thao tác","grey"),body);
  }
  /* 08 Giao diện & menu — mẫu demo */
  function html08(ctx){
    var dark=document.documentElement.getAttribute("data-theme")==="dark";
    var me=DEPTS[state.dept]||{};
    var body='<div class="set-row set-item"><div><b>Giao diện tối</b>'
      +'<span>Đổi sáng / tối cho máy này</span></div>'
      +'<div class="set-ctl"><span class="set-state'+(dark?" on":"")
      +'" data-theme-state>'+(dark?"Bật":"Tắt")+'</span>'
      +'<label class="switch"><input type="checkbox" id="setTheme"'
      +(dark?" checked":"")+' aria-label="Giao diện tối">'
      +'<span class="tr"></span></label></div></div>'
      +row("Tùy chỉnh giao diện & menu",
        ctx.set.isDirector?"Chỉ Admin tùy chỉnh trên PC, Mobile tự theo"
          :"Sửa chữ, màu, tên và thứ tự menu trên PC · Mobile tự theo cùng cấu hình",
        ctx.set.isDirector?pill("Chỉ Admin","grey"):"")
      +row("Đổi tên mục menu",
        "Chuột phải hoặc giữ lâu trên mục Sidebar rồi chọn Đổi tên · áp dụng mọi tài khoản","")
      +row("Cài đặt cá nhân",
        "Họ tên, SĐT, ngày sinh, địa chỉ, Gmail và PIN cá nhân của tôi",
        goBtn("Mở cá nhân","cai-dat-ca-nhan","user"))
      +row("Đăng xuất","Thoát khỏi app trên máy này · "+(me.user||""),
        '<button type="button" class="btn danger-tinted sm" data-act="confirm" data-arg="'
        +e((me.user||"")+" đã đăng xuất khỏi app")+'"><span class="btn-label">Đăng xuất</span></button>');
    return panel("monitor","Giao diện & menu",
      "Sáng/tối, menu và tùy chỉnh hiển thị",null,body);
  }
  function overviewBadges(ctx){
    var rows=people(ctx).rows,conns=ctx.set.connections||[];
    var run=conns.filter(function(c){return c.status==="Đang chạy";}).length;
    var err=conns.filter(function(c){return /Lỗi|Mất quyền/.test(c.status);}).length;
    var att=ctx.data.datasets&&ctx.data.datasets["hr.attendance"];
    var ops=ctx.data.datasets&&ctx.data.datasets["ops.today"];
    var biz=ctx.set.settings.business,sec=ctx.set.settings.security;
    var map={"Tài khoản & tổ chức":fmt(rows.length)+" tài khoản",
      "Vai trò & phân quyền":fmt(Object.keys(by(rows,"role")).length)+" vai trò",
      "Bảo mật & thiết bị":sec.autoLogout?"Tự đăng xuất "+sec.autoLogoutMins+" phút":"Tự đăng xuất tắt",
      "Kết nối & đồng bộ":err?err+" cổng lỗi":run+" cổng đang chạy",
      "Cấu hình nghiệp vụ":biz.wifiRequire?"Wifi công ty bật"
        :(biz.locGate?"Cổng vị trí bật":"Wifi công ty tắt"),
      "Dữ liệu & sao lưu":run+" nguồn đã nối",
      "Nhật ký & giám sát":ops?fmt(ops.workflow.actionsToday)+" thao tác hôm nay"
        :fmt((ctx.set.audit||[]).length)+" thao tác",
      "Giao diện & menu":document.documentElement.getAttribute("data-theme")==="dark"
        ?"Giao diện tối":"Giao diện sáng"};
    content.querySelectorAll(".vt-set-row").forEach(function(r){
      var t=r.querySelector(".vt-set-main b"),p=r.querySelector(".pill");
      if(t&&p&&map[t.textContent.trim()]){
        p.textContent=map[t.textContent.trim()];
        p.className="pill "+(/lỗi/.test(p.textContent)?"red":"green");
      }
    });
    void att;
  }
  function collect(section){
    var values={};
    content.querySelectorAll("[data-vt-set]").forEach(function(el){
      var k=el.getAttribute("data-vt-set");
      values[k]=el.type==="checkbox"?el.checked
        :el.type==="number"?(el.value===""?0:Number(el.value)):el.value;
    });
    if(section==="permissions"){
      var levels={};
      content.querySelectorAll("[data-vt-perm]").forEach(function(sel){
        levels[sel.getAttribute("data-vt-perm")]=sel.value;});
      values={levels:levels};
    }
    return values;
  }
  function save(section,extra){
    var values=Object.assign(collect(section),extra||{});
    return api("/api/settings",{section:section,values:values})
      .then(function(j){cache=null;
        if(typeof toast==="function")toast("ok","Đã lưu cài đặt trên máy chủ.");
        return j;});
  }
  function bind(ctx){
    content.querySelectorAll("[data-vt-save]").forEach(function(btn){
      btn.addEventListener("click",function(){
        btn.disabled=true;
        save(btn.getAttribute("data-vt-save"))
          .then(function(){return load(true);})
          .then(function(c){render(c);})
          .catch(function(err){btn.disabled=false;
            if(typeof toast==="function")toast("err",err.message);});
      });
    });
    content.querySelectorAll("[data-vt-set]").forEach(function(el){
      el.addEventListener("change",function(){
        if(el.type==="checkbox"){
          var st=el.closest(".set-ctl");
          st=st&&st.querySelector("[data-vt-set-state]");
          if(st){st.textContent=el.checked?"Bật":"Tắt";
            st.classList.toggle("on",el.checked);}
        }
        var f=content.querySelector("[data-vt-foot]");
        if(f)f.innerHTML=ic("alert","sm")+"Có thay đổi chưa lưu";
      });
    });
    /* Tab Cấu hình nghiệp vụ đúng mẫu: Kho/Cân/Chấm/Cập nhật */
    var chips=content.querySelectorAll("[data-vt-set-anchor]");
    function showTab(name){
      content.querySelectorAll("[data-vt-biz-tab]").forEach(function(x){
        x.hidden=x.getAttribute("data-vt-biz-tab")!==name;});
      chips.forEach(function(c){
        c.classList.toggle("on",c.getAttribute("data-vt-set-anchor")===name
          ||(name==="Chấm công & vị trí"&&c.getAttribute("data-vt-set-anchor")==="Chấm công"));});
    }
    if(chips.length&&state.screen==="cai-dat-nghiep-vu"){
      chips.forEach(function(c){
        c.addEventListener("click",function(ev){
          ev.preventDefault();ev.stopPropagation();
          var a=c.getAttribute("data-vt-set-anchor");
          showTab(a==="Chấm công"?"Chấm công & vị trí":a);
        },true);});
      showTab("Kho");
    }
    var q=content.querySelector("[data-vt-people-q]"),
        sel=content.querySelector("[data-vt-people-dept]");
    function filterPeople(){
      var text=q?q.value.trim().toLowerCase():"",dept=sel?sel.value:"",n=0;
      content.querySelectorAll("[data-vt-person]").forEach(function(r){
        var ok=(!text||r.getAttribute("data-search").indexOf(text)>=0)
          &&(!dept||r.getAttribute("data-dept")===dept);
        r.style.display=ok?"":"none"; if(ok)n++;
      });
      var c=content.querySelector("[data-vt-people-count]");
      if(c)c.textContent=fmt(n)+" người";
    }
    if(q)q.addEventListener("input",filterPeople);
    if(sel)sel.addEventListener("change",filterPeople);
    var lq=content.querySelector("[data-vt-log-q]");
    if(lq)lq.addEventListener("input",function(){
      var text=lq.value.trim().toLowerCase(),n=0;
      content.querySelectorAll("[data-vt-log-row]").forEach(function(r){
        var ok=!text||r.getAttribute("data-search").indexOf(text)>=0;
        r.style.display=ok?"":"none"; if(ok)n++;
      });
      var c=content.querySelector("[data-vt-log-count]");
      if(c)c.textContent=fmt(n)+" thao tác";
    });
    content.querySelectorAll("[data-vt-add]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var kind=btn.getAttribute("data-vt-add");
        if(typeof window.vitotRealModal!=="function")return;
        var f=function(id,label){return '<div class="field"><label for="vt_'+id+'">'
          +label+'</label><input id="vt_'+id+'"></div>';};
        var val=function(id){var el=document.getElementById("vt_"+id);
          return el?el.value.trim():"";};
        if(kind==="dept"){
          window.vitotRealModal("Thêm bộ phận","Lưu vào tổ chức trên máy chủ",
            f("dept","Tên bộ phận"),"Thêm bộ phận",function(){
              var org=ctx.set.settings.organization;
              return save("organization",{departments:(org.departments||[]).concat([val("dept")])})
                .then(function(){return load(true);}).then(render);
            });
        }else{
          window.vitotRealModal("Thêm nhân sự","Lưu tài khoản vào tổ chức trên máy chủ",
            f("name","Họ tên")+f("dept","Bộ phận")+f("role","Vai trò")+f("phone","SĐT"),
            "Thêm nhân sự",function(){
              var org=ctx.set.settings.organization;
              return save("organization",{staffAdditions:(org.staffAdditions||[])
                .concat([{name:val("name"),dept:val("dept"),role:val("role"),phone:val("phone")}])})
                .then(function(){return load(true);}).then(render);
            });
        }
      });
    });
    content.querySelectorAll("[data-vt-biz-add]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var key=btn.getAttribute("data-vt-biz-add");
        if(typeof window.vitotRealModal!=="function")return;
        var f=function(id,label){return '<div class="field"><label for="vt_'+id+'">'
          +label+'</label><input id="vt_'+id+'"></div>';};
        var val=function(id){var el=document.getElementById("vt_"+id);
          return el?el.value.trim():"";};
        var biz=ctx.set.settings.business;
        var titles={units:"Thêm đơn vị tính",stages:"Thêm công đoạn",
          norms:"Thêm định mức",minStock:"Thêm mức tồn tối thiểu"};
        var body=key==="norms"?f("prod","Sản phẩm")+f("from","Từ đơn vị")
            +f("ratio","Tỷ lệ quy đổi")+f("to","Sang đơn vị")
          :key==="minStock"?f("prod","Sản phẩm")+f("min","Mức tối thiểu")+f("unit","Đơn vị")
          :f("name","Tên");
        window.vitotRealModal(titles[key],"Lưu vào Cấu hình nghiệp vụ trên máy chủ",
          body,"Thêm",function(){
            var item=key==="norms"?{prod:val("prod"),from:val("from"),
                ratio:val("ratio"),to:val("to")}
              :key==="minStock"?{prod:val("prod"),min:val("min"),unit:val("unit")}
              :val("name");
            var extra={}; extra[key]=(biz[key]||[]).concat([item]);
            return save("business",extra).then(function(){return load(true);}).then(render);
          });
      });
    });
    var ipAdd=content.querySelector("[data-vt-ip-add]");
    if(ipAdd)ipAdd.addEventListener("click",function(){
      if(typeof window.vitotRealModal!=="function")return;
      window.vitotRealModal("Thêm IP nội bộ","IP được phép đăng nhập theo bộ phận đã bật giới hạn",
        '<div class="field"><label for="vt_ip">Địa chỉ IP</label><input id="vt_ip"></div>',
        "Thêm IP",function(){
          var el=document.getElementById("vt_ip");
          var sec=ctx.set.settings.security;
          return save("security",{ipAllowlist:(sec.ipAllowlist||[])
            .concat([el?el.value.trim():""])})
            .then(function(){return load(true);}).then(render);
        });
    });
    content.querySelectorAll("[data-vt-ip-del]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var ip=btn.getAttribute("data-vt-ip-del");
        var sec=ctx.set.settings.security;
        save("security",{ipAllowlist:(sec.ipAllowlist||[]).filter(function(x){return x!==ip;})})
          .then(function(){return load(true);}).then(render)
          .catch(function(err){if(typeof toast==="function")toast("err",err.message);});
      });
    });
    var weighCheck=content.querySelector("[data-vt-weigh-check]");
    if(weighCheck)weighCheck.addEventListener("click",function(){
      api("/api/actions",{kind:"settings-gemini-check",label:"Kiểm tra đọc số cân",
        dept:state.dept,screen:state.screen,
        detail:ctx.set.settings.business.geminiKg?"Máy đọc kg đang bật":"Máy đọc kg đang tắt"})
        .then(function(){if(typeof toast==="function")
          toast("ok",ctx.set.settings.business.geminiKg
            ?"Máy đọc kg đang bật, sẵn sàng kiểm tra ảnh cân."
            :"Máy đọc kg đang tắt trong Cấu hình nghiệp vụ.");})
        .catch(function(err){if(typeof toast==="function")toast("err",err.message);});
    });
    /* Tìm trong nhóm Cài đặt lọc tại chỗ đúng hàng mẫu */
    var search=content.querySelector("[data-vt-group-search]");
    if(search)search.addEventListener("input",function(){
      var text=search.value.trim().toLowerCase();
      content.querySelectorAll("[data-vt-set-item]").forEach(function(r){
        r.style.display=(!text||r.textContent.toLowerCase().indexOf(text)>=0)?"":"none";});
    });
  }
  function render(ctx){
    if(!isSet())return;
    if(state.screen==="cai-dat"){overviewBadges(ctx);return;}
    if(state.screen==="cai-dat-ket-noi")return; /* 04 do 0386 cấp đúng mẫu */
    var host=content.querySelector(".vt-set-group-body");
    if(!host)return;
    var html={"cai-dat-tai-khoan":html01,"cai-dat-phan-quyen":html02,
      "cai-dat-bao-mat":html03,"cai-dat-nghiep-vu":html05,
      "cai-dat-du-lieu":html06,"cai-dat-nhat-ky":html07,
      "cai-dat-giao-dien":html08}[state.screen];
    if(!html)return;
    host.innerHTML=(ctx.dataError
      ?panel("alert","Dữ liệu thật chưa về được",ctx.dataError,
        pill("Lỗi","red"),row("Khung cấu hình vẫn giữ nguyên",
          "Bấm Thử lại để lấy dữ liệu thật",
          '<button type="button" class="btn tinted sm" data-vt-set-retry>'
          +'<span class="btn-label">Thử lại</span></button>'))
      :"")+html(ctx);
    bind(ctx);
    var rb=host.querySelector("[data-vt-set-retry]");
    if(rb)rb.addEventListener("click",function(){refresh(true);});
  }
  var setAuthRetry=function(){refresh(false);};
  function refresh(force){
    if(!document.body.classList.contains("authed")){
      if(window.vitotWhenAuthed)window.vitotWhenAuthed(setAuthRetry);
      return;
    }
    if(!isSet())return;
    var seq=++renderSeq,forScreen=state.screen;
    load(force).then(function(ctx){
      if(seq===renderSeq&&state.screen===forScreen&&isSet())render(ctx);
    }).catch(function(err){
      if(state.screen!==forScreen)return;
      var host=content.querySelector(".vt-set-group-body");
      if(host)host.innerHTML=panel("alert","Cài đặt chưa về được",
        err.message||"Lỗi kết nối máy chủ cấu hình",pill("Lỗi","red"),
        row("Chưa hiện được cấu hình thật","Bấm Làm mới để thử lại",
          '<button type="button" class="btn tinted sm" data-vt-set-retry>'
          +'<span class="btn-label">Thử lại</span></button>'));
      var b=content.querySelector("[data-vt-set-retry]");
      if(b)b.addEventListener("click",function(){refresh(true);});
    });
  }
  var prevRender=renderScreen;
  renderScreen=function(opts){
    var out=prevRender(opts);
    setTimeout(function(){refresh(false);},80);
    return out;
  };
  window.renderScreen=renderScreen;
  window.vitotSettingsRefresh=function(){cache=null;refresh(true);};
})();
