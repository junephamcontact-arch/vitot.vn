"use strict";
/* HRM đợt 1+2 v2.221226.49: nối backend Neon Nhân viên vào đúng
   màn HCNS/tài khoản demo sẵn có. Giữ sidebar, 5 số chính,
   nút 10px; không dựng giao diện song song. */
(function(){
  if(window.__vt48Hrm)return; window.__vt48Hrm=true;
  var data=null,loading=false,error="",lastLoadAt=0,loadQueued=false,anomalyPage=0;
  function esc48(v){return typeof esc==="function"?esc(v):String(v==null?"":v).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function pill48(t,tone){return typeof pill==="function"?pill(t,tone):'<span class="pill '+(tone||"grey")+'">'+esc48(t)+'</span>';}
  function today(){return new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"});}
  function rerender(){if(typeof renderPreservingScroll==="function")renderPreservingScroll();}
  function load(force){
    if(!window.vitotApiFetch)return;
    if(data&&!force)return;
    /* v57 delta: lượt làm tươi HRM giãn tối thiểu 10 giây, đang tải
       thì xếp hàng một lượt sau, không kéo Neon Nhân viên dồn dập. */
    if(loading){if(force)loadQueued=true;return;}
    if(force&&data&&Date.now()-lastLoadAt<10000){
      if(!loadQueued){loadQueued=true;
        setTimeout(function(){loadQueued=false;load(true);},
          10000-(Date.now()-lastLoadAt));}
      return;
    }
    loading=true;lastLoadAt=Date.now();
    window.vitotApiFetch("/api/legacy/hrm",null,{timeout:30000}).then(function(j){
      data=j;window.__vtHrmData=j;error="";loading=false;rerender();
      if(loadQueued){loadQueued=false;load(true);}
    }).catch(function(e){
      loading=false;error=(e&&e.message)||"Chưa tải được HRM";rerender();
      if(loadQueued){loadQueued=false;load(true);}
    });
  }
  function post(body,okMsg){
    if(!window.vitotApiFetch)return;
    window.vitotApiFetch("/api/legacy/hrm",body,{timeout:30000}).then(function(){
      if(typeof toast==="function")toast("ok",okMsg||"Đã lưu HRM");
      load(true);
      if(window.vitotReloadData)window.vitotReloadData("people").catch(function(){});
    }).catch(function(e){
      if(typeof toast==="function")toast("err",(e&&e.message)||"Chưa thực hiện được, đã báo Admin");
    });
  }
  function val(root,name){var el=root&&root.querySelector('[name="'+name+'"]');return el?String(el.value||"").trim():"";}
  function peopleOptions(selected){
    if(!data)return"";
    return data.people.filter(function(p){return p.active;}).map(function(p){
      return '<option value="'+esc48(p.id)+'"'+(String(p.id)===String(selected||"")?" selected":"")+'>'
        +esc48(p.employeeCode+" · "+p.name+" · "+p.boPhan)+'</option>';
    }).join("");
  }
  function statusPill(s){
    return pill48(s==="pending"?"Chờ duyệt":s==="approved"?"Đã duyệt":s==="rejected"?"Từ chối":s==="cancelled"?"Đã hủy":s,
      s==="approved"?"green":s==="pending"?"amber":s==="rejected"?"red":"grey");
  }
  function requestRows(list){
    if(!list.length)return '<div class="hrm48-empty">Chưa có đơn.</div>';
    return '<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Đơn</th><th>Nhân viên</th><th>Thời gian</th><th>Lý do</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>'
      +list.slice(0,60).map(function(r){
        var acts="";
        if(r.canDecide)acts='<div class="hrm48-actions"><button type="button" class="btn primary sm" data-hrm-act="decide-ok" data-id="'+r.id+'">Duyệt</button>'
          +'<button type="button" class="btn danger-tinted sm" data-hrm-act="decide-no" data-id="'+r.id+'">Từ chối</button></div>';
        else if(r.status==="pending"&&data.me&&String(r.staffId)===String(data.me.id))
          acts='<button type="button" class="btn gray sm" data-hrm-act="cancel" data-id="'+r.id+'">Hủy đơn</button>';
        return '<tr><td><b>'+esc48(r.code)+'</b><br>'+esc48(r.typeLabel)+'</td>'
          +'<td>'+esc48(r.employeeCode+" · "+r.name)+'<br><span class="hrm48-muted">'+esc48(r.boPhan)+'</span></td>'
          +'<td>'+esc48(r.from)+(r.to&&r.to!==r.from?" – "+esc48(r.to):"")
          +(r.days?"<br>"+esc48(r.days)+" ngày":"")+(r.hours?"<br>"+esc48(r.hours)+" giờ":"")+'</td>'
          +'<td>'+esc48(r.reason||"—")+(r.applied&&r.applied.length?'<br><span class="hrm48-muted">'+esc48(r.applied.join("; "))+'</span>':"")+'</td>'
          +'<td>'+statusPill(r.status)+(r.status==="pending"?'<br><span class="hrm48-muted">Chờ '+esc48(r.approverRole)+'</span>':"")
          +(r.decidedBy?'<br><span class="hrm48-muted">'+esc48(r.decidedBy)+'</span>':"")+'</td><td>'+acts+'</td></tr>';
      }).join("")+'</tbody></table></div>';
  }
  function requestForm(personal){
    if(!data)return"";
    var types=data.requestTypes.filter(function(t){return t.key!=="profile_change";}).map(function(t){return '<option value="'+esc48(t.key)+'">'+esc48(t.label)+'</option>';}).join("");
    return '<div class="panel"><div class="panel-head"><h3>'+(personal?"Tạo đơn của tôi":"Tạo đơn / gửi hộ")+'</h3></div>'
      +'<form class="hrm48-form" data-hrm-form="request">'
      +(personal?'<input type="hidden" name="staffId" value="'+esc48(data.me?data.me.id:"")+'">'
        :'<label>Nhân viên<select name="staffId">'+peopleOptions(data.me&&data.me.id)+'</select></label>')
      +'<label>Loại đơn<select name="type">'+types+'</select></label>'
      +'<label>Từ ngày<input type="date" name="from" value="'+today()+'"></label>'
      +'<label>Đến ngày<input type="date" name="to" value="'+today()+'"></label>'
      +'<label>Số giờ (tăng ca/muộn sớm)<input type="number" name="hours" min="0" step="0.5"></label>'
      +'<label>Nhân viên đổi ca<select name="targetStaffId"><option value="">Không chọn</option>'+peopleOptions("")+'</select></label>'
      +'<label>Lý do<textarea name="reason" required></textarea></label>'
      +'<button type="submit" class="btn primary">Gửi đơn</button></form></div>';
  }
  function balancePanel(){
    if(!data||!data.balances.length)return '<div class="panel"><div class="panel-head"><h3>Phép năm</h3></div><div class="hrm48-empty">Chưa cấp phép. HCNS cấp phép tại màn Nghỉ phép.</div></div>';
    return '<div class="panel"><div class="panel-head"><h3>Phép cấp / đã dùng / còn lại</h3></div><div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Nhân viên</th><th>Được cấp</th><th>Đã dùng</th><th>Chờ duyệt</th><th>Còn khả dụng</th></tr></thead><tbody>'
      +data.balances.map(function(b){return '<tr><td>'+esc48(b.employeeCode+" · "+b.name)+'</td><td>'+esc48(b.granted)+'</td><td>'+esc48(b.used)+'</td><td>'+esc48(b.pending)+'</td><td><b>'+esc48(b.available)+'</b></td></tr>';}).join("")
      +'</tbody></table></div></div>';
  }
  function announcementPanel(canCreate){
    if(!data)return"";
    var rows=data.announcements.length?data.announcements.map(function(a){
      return '<div class="row"><div class="r-main"><b>'+esc48(a.title)+'</b><span>'
        +esc48((a.kind==="regulation"?"Quy định":"Thông báo")+" · bản "+a.version+" · "+(a.createdBy||""))
        +'</span><span>'+esc48(a.body||"")+'</span></div><div class="row-actions">'
        +(a.read?pill48("Đã xác nhận đọc","green")
          :'<button type="button" class="btn tinted sm" data-hrm-act="ack" data-id="'+a.id+'">Xác nhận đọc</button>')
        +'</div></div>';
    }).join(""):'<div class="hrm48-empty">Chưa có thông báo/quy định.</div>';
    var form=canCreate?'<form class="hrm48-form" data-hrm-form="announcement">'
      +'<label>Tiêu đề<input name="title" required></label>'
      +'<label>Loại<select name="kind"><option value="announcement">Thông báo</option><option value="regulation">Quy định</option></select></label>'
      +'<label>Đối tượng<select name="dept"><option value="all">Toàn công ty</option><option value="sale">Sale</option><option value="kho">Kho</option><option value="ship">Ship</option><option value="hcns">HCNS</option></select></label>'
      +'<label>Nội dung<textarea name="body"></textarea></label>'
      +'<button type="submit" class="btn primary">Ban hành</button></form>':"";
    return '<div class="panel"><div class="panel-head"><h3>Thông báo & quy định</h3>'
      +pill48(data.dashboard.unreadAnnouncements+" chưa xác nhận",data.dashboard.unreadAnnouncements?"amber":"green")
      +'</div><div class="rows">'+rows+'</div>'+form+'</div>';
  }
  function auditPanel(){
    if(!data||!data.canViewAll)return"";
    return '<div class="panel"><div class="panel-head"><h3>Nhật ký HRM</h3></div>'
      +(data.audit.length?'<div class="rows">'+data.audit.slice(0,30).map(function(a){
        return '<div class="row"><div class="r-main"><b>'+esc48(a.action)+'</b><span>'
          +esc48(a.at+" · "+a.actor+" · "+a.objectType+" "+a.objectId+(a.reason?" · "+a.reason:""))+'</span></div></div>';
      }).join("")+'</div>':'<div class="hrm48-empty">Chưa có nhật ký HRM.</div>')+'</div>';
  }
  function dashboardPanel(){
    if(!data)return loadingPanel();
    var d=data.dashboard;
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>HRM đợt 1</h3>'
      +pill48(data.isTest?"TEST tách dữ liệu thật":"Dữ liệu thật",data.isTest?"amber":"green")+'</div>'
      +'<div class="hrm48-grid">'
      +[["Quân số",d.total],["Đang làm hôm nay",d.workingToday],["Đơn chờ duyệt",d.pendingRequests],
        ["Bất thường chấm công",d.anomalies],["Thiếu hồ sơ",d.missingProfiles]]
        .map(function(x){return '<div class="card"><span class="hrm48-muted">'+esc48(x[0])+'</span><h3>'+esc48(x[1])+'</h3></div>';}).join("")
      +'</div><p class="hrm48-muted">Hợp đồng sắp hết: '+esc48(d.contractSoon)
      +' · Lịch hôm nay: '+esc48(d.scheduleToday)+' · Chưa chấm vào: '+esc48(d.notCheckedIn)+'</p>'
      +(data.canManage?'<div class="hrm48-actions"><button type="button" class="btn gray sm" data-hrm-act="seed-test">Tạo/kiểm tra TEST Nguyễn Anh Thư</button></div>':"")
      +'</div>'+balancePanel()+announcementPanel(data.canManage)+auditPanel()+'</section>';
  }
  function loadingPanel(){
    load(false);
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>HRM đợt 1</h3></div><div class="hrm48-empty">'
      +esc48(error||"Đang tải dữ liệu HRM…")+'</div></div></section>';
  }
  function staffPanel(){
    if(!data)return loadingPanel();
    var rows=data.people.map(function(p){
      return '<tr><td><b>'+esc48(p.employeeCode)+'</b><br>'+esc48(p.name)+'</td><td>'+esc48(p.boPhan+" · "+p.role)
        +'</td><td>'+esc48(p.attendanceCode)+'</td><td>'+esc48(p.status||(p.active?"Đang làm":"Đã nghỉ"))
        +'</td><td>'+(p.missing.length?pill48("Thiếu "+p.missing.join(", "),"amber"):pill48("Đủ hồ sơ gốc","green"))+'</td></tr>';
    }).join("");
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>Hồ sơ gốc & mã nhân viên duy nhất</h3></div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Mã / nhân viên</th><th>Bộ phận / vai trò</th><th>Mã chấm công</th><th>Trạng thái</th><th>Hồ sơ</th></tr></thead><tbody>'
      +rows+'</tbody></table></div></div>'+profileForm()+'</section>';
  }
  function profileForm(){
    if(!data||!data.me)return"";
    var p=data.me;
    return '<div class="panel"><div class="panel-head"><h3>'+(data.canManage?"Cập nhật hồ sơ gốc":"Đề xuất sửa hồ sơ của tôi")+'</h3></div>'
      +'<form class="hrm48-form" data-hrm-form="profile">'
      +(data.canManage?'<label>Nhân viên<select name="staffId">'+peopleOptions(p.id)+'</select></label>'
        :'<input type="hidden" name="staffId" value="'+esc48(p.id)+'">')
      +'<label>SĐT<input name="phone" value="'+esc48(p.phone)+'"></label>'
      +'<label>Ngày sinh<input type="date" name="dob" value="'+esc48(p.dob)+'"></label>'
      +'<label>Gmail<input name="gmail" value="'+esc48(p.gmail)+'"></label>'
      +'<label>Địa chỉ<input name="address" value="'+esc48(p.address)+'"></label>'
      +'<label>Người liên hệ khẩn cấp<input name="emergencyName" value="'+esc48(p.emergencyName)+'"></label>'
      +'<label>SĐT khẩn cấp<input name="emergencyPhone" value="'+esc48(p.emergencyPhone)+'"></label>'
      +'<label>Quan hệ<input name="emergencyRelation" value="'+esc48(p.emergencyRelation)+'"></label>'
      +'<label>Ngân hàng<input name="bankName" value="'+esc48(p.bankName)+'"></label>'
      +'<label>Số tài khoản<input name="bankAccount" value="'+esc48(p.bankAccount)+'"></label>'
      +'<label>Chủ tài khoản<input name="bankHolder" value="'+esc48(p.bankHolder)+'"></label>'
      +'<label>Lý do<input name="reason"></label>'
      +'<button type="submit" class="btn primary">'+(data.canManage?"Lưu hồ sơ":"Gửi đề xuất")+'</button></form></div>';
  }
  function schedulePanel(){
    if(!data)return loadingPanel();
    var rows=data.schedule.slice(0,80).map(function(s){
      return '<tr><td>'+esc48(s.date)+'</td><td>'+esc48(s.employeeCode+" · "+s.name)+'</td><td>'+esc48(s.boPhan)
        +'</td><td>'+esc48(s.shiftCode+" · "+s.mode)+'</td><td>'+esc48(s.source)+'</td></tr>';
    }).join("");
    var form=(data.canManage||data.role==="manager")
      ?'<form class="hrm48-form" data-hrm-form="schedule"><label>Nhân viên<select name="staffId">'+peopleOptions("")+'</select></label>'
        +'<label>Ngày<input type="date" name="date" value="'+today()+'"></label>'
        +'<label>Ca<select name="shiftCode">'+data.shifts.map(function(s){return '<option value="'+esc48(s.code)+'">'+esc48(s.code+" · "+s.name)+'</option>';}).join("")+'</select></label>'
        +'<label>Hình thức<select name="mode"><option value="office">Offline</option><option value="online">Online</option><option value="parttime">Parttime</option><option value="partner">Đối tác</option><option value="off">OFF</option></select></label>'
        +'<label>Ghi chú<input name="note"></label><button type="submit" class="btn primary">Xếp lịch</button></form>':"";
    var lock=data.canManage?'<form class="hrm48-form" data-hrm-form="lock"><label>Khóa từ<input type="date" name="from" value="'+today()+'"></label>'
      +'<label>Đến<input type="date" name="to" value="'+today()+'"></label><label>Lý do<input name="reason"></label>'
      +'<button type="submit" class="btn gray">Khóa lịch</button></form>'
      +(data.locks.length?'<div class="rows">'+data.locks.map(function(l){
        return '<div class="row"><div class="r-main"><b>Đã khóa '+esc48(l.from+" – "+l.to)+'</b><span>'+esc48(l.dept+" · "+l.reason)+'</span></div>'
          +'<button type="button" class="btn tinted sm" data-hrm-act="unlock" data-id="'+l.id+'">Mở khóa</button></div>';
      }).join("")+'</div>':""):"";
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>Lịch / ca HRM</h3>'
      +pill48(data.schedule.length+" lượt lịch","grey")+'</div>'+form+lock
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Ngày</th><th>Nhân viên</th><th>Bộ phận</th><th>Ca</th><th>Nguồn</th></tr></thead><tbody>'
      +(rows||'<tr><td colspan="5">Chưa có lịch HRM.</td></tr>')+'</tbody></table></div></div></section>';
  }
  function attendancePanel(){
    if(!data)return loadingPanel();
    /* June 28/12/2026: danh sách giải trình phân trang 10 dòng/trang,
       bỏ khối Tạo đơn/gửi hộ khỏi màn này. */
    var total=data.anomalies.length,pages=Math.max(1,Math.ceil(total/10));
    if(anomalyPage>=pages)anomalyPage=pages-1;
    if(anomalyPage<0)anomalyPage=0;
    var pageRows=data.anomalies.slice(anomalyPage*10,anomalyPage*10+10);
    var rows=pageRows.length?pageRows.map(function(a){
      return '<div class="row"><div class="r-main"><b>'+esc48(a.employeeCode+" · "+a.name+" — "+a.label)+'</b><span>'
        +esc48(a.date+(a.detail?" · "+a.detail:""))+'</span></div><div class="row-actions">'
        +'<button type="button" class="btn tinted sm" data-hrm-act="explain" data-id="'+esc48(a.id||"")
        +'" data-staff="'+esc48(a.staffId)
        +'" data-date="'+esc48(a.date)+'" data-label="'+esc48(a.label)+'">Giải trình</button></div></div>';
    }).join(""):'<div class="hrm48-empty">Không có bất thường chấm công đang mở.</div>';
    var pager=total>10?'<div class="hrm48-actions" style="justify-content:flex-end;align-items:center;margin-top:10px">'
      +'<button type="button" class="btn gray sm" data-hrm-page="prev"'+(anomalyPage<=0?" disabled":"")+'>Trước</button>'
      +'<span class="hrm48-muted">Trang '+(anomalyPage+1)+'/'+pages+'</span>'
      +'<button type="button" class="btn gray sm" data-hrm-page="next"'+(anomalyPage>=pages-1?" disabled":"")+'>Sau</button></div>':"";
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>Bất thường & giải trình chấm công</h3>'
      +pill48(total+" việc",total?"amber":"green")+'</div><div class="rows">'+rows
      +'</div>'+pager+'<p class="hrm48-muted">Duyệt giải trình ghi điều chỉnh công riêng, không sửa bản chấm gốc.</p></div></section>';
  }
  function leavePanel(){
    if(!data)return loadingPanel();
    var grant=data.canManage?'<div class="panel"><div class="panel-head"><h3>Cấp / điều chỉnh phép</h3></div>'
      +'<form class="hrm48-form" data-hrm-form="leave-grant"><label>Nhân viên<select name="staffId">'+peopleOptions("")+'</select></label>'
      +'<label>Số ngày<input type="number" name="days" step="0.5" required></label>'
      +'<label>Năm<input type="number" name="year" value="'+today().slice(0,4)+'"></label>'
      +'<label>Lý do<input name="reason"></label><button type="submit" class="btn primary">Cấp phép</button></form></div>':"";
    return '<section class="hrm48">'+balancePanel()+grant+requestForm(!data.canManage&&data.role!=="manager")
      +'<div class="panel"><div class="panel-head"><h3>Đơn từ & phê duyệt</h3></div>'
      +requestRows(data.requests)+'</div></section>';
  }
  function personalPanel(){
    if(!data)return loadingPanel();
    var p=data.me||{};
    var mine=data.requests.filter(function(r){return String(r.staffId)===String(p.id);});
    var mySchedule=data.schedule.filter(function(s){return String(s.staffId)===String(p.id);});
    var bal=data.balances.filter(function(b){return String(b.staffId)===String(p.id);})[0];
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>Cổng nhân viên</h3>'
      +pill48(p.employeeCode||"Chưa có mã","grey")+'</div><div class="hrm48-grid">'
      +[["Họ tên",p.name||"—"],["Bộ phận",p.boPhan||"—"],["Chức vụ",p.role||"—"],
        ["Phép còn khả dụng",bal?bal.available:"Chưa cấp"],["Đơn của tôi",mine.length],
        ["Lịch sắp tới",mySchedule.length]]
        .map(function(x){return '<div class="card"><span class="hrm48-muted">'+esc48(x[0])+'</span><h3>'+esc48(x[1])+'</h3></div>';}).join("")
      +'</div></div>'+profileForm()+requestForm(true)
      +'<div class="panel"><div class="panel-head"><h3>Đơn của tôi</h3></div>'+requestRows(mine)+'</div>'
      +'<div class="panel"><div class="panel-head"><h3>Lịch của tôi</h3></div>'
      +(mySchedule.length?'<div class="rows">'+mySchedule.slice(0,31).map(function(s){
        return '<div class="row"><div class="r-main"><b>'+esc48(s.date)+'</b><span>'+esc48(s.shiftCode+" · "+s.mode)+'</span></div></div>';
      }).join("")+'</div>':'<div class="hrm48-empty">Chưa có lịch HRM sắp tới.</div>')+'</div>'
      +announcementPanel(false)+'</section>';
  }
  function wrap(name,extra){
    if(typeof CUSTOM==="undefined"||typeof CUSTOM[name]!=="function")return;
    var orig=CUSTOM[name];
    CUSTOM[name]=function(sc){load(false);return orig.apply(this,arguments)+extra();};
  }
  wrap("ktHrHome",dashboardPanel);
  wrap("ktStaff",staffPanel);
  wrap("ktWeek",schedulePanel);
  wrap("ktAttendance",attendancePanel);
  wrap("ktLeave",leavePanel);
  wrap("notifications",function(){return data?'<section class="hrm48">'+announcementPanel(data.canManage)+'</section>':loadingPanel();});
  /* June 27/12/2026: Quy trình & Quy định không gắn khối Thông báo & quy định; thông báo giữ ở màn Thông báo. */
  /* Cài đặt cá nhân chỉ giữ Thông tin cá nhân + Bảo mật/Đổi PIN (June 27/12/2026). */
  document.addEventListener("submit",function(e){
    var form=e.target.closest&&e.target.closest("[data-hrm-form]");
    if(!form)return;
    e.preventDefault();
    var kind=form.getAttribute("data-hrm-form");
    if(kind==="request"){
      post({action:"request-create",staffId:val(form,"staffId"),type:val(form,"type"),
        from:val(form,"from"),to:val(form,"to"),hours:Number(val(form,"hours"))||0,
        targetStaffId:val(form,"targetStaffId"),reason:val(form,"reason"),
        idempotencyKey:"ui-"+Date.now()+"-"+Math.random().toString(36).slice(2,8)},"Đã gửi đơn");
    }else if(kind==="profile"){
      var body={action:"profile-update",staffId:val(form,"staffId"),reason:val(form,"reason")};
      ["phone","dob","gmail","address","emergencyName","emergencyPhone","emergencyRelation","bankName","bankAccount","bankHolder"]
        .forEach(function(k){body[k]=val(form,k);});
      post(body,data&&data.canManage?"Đã cập nhật hồ sơ gốc":"Đã gửi đề xuất sửa hồ sơ");
    }else if(kind==="schedule"){
      post({action:"schedule-assign",staffId:val(form,"staffId"),date:val(form,"date"),
        shiftCode:val(form,"shiftCode"),mode:val(form,"mode"),note:val(form,"note")},"Đã xếp lịch");
    }else if(kind==="lock"){
      post({action:"schedule-lock",from:val(form,"from"),to:val(form,"to"),reason:val(form,"reason")},"Đã khóa lịch");
    }else if(kind==="leave-grant"){
      post({action:"leave-grant",staffId:val(form,"staffId"),days:Number(val(form,"days")),
        year:Number(val(form,"year")),reason:val(form,"reason")},"Đã cấp/điều chỉnh phép");
    }else if(kind==="announcement"){
      post({action:"announcement-create",title:val(form,"title"),kind:val(form,"kind"),
        dept:val(form,"dept"),body:val(form,"body")},"Đã ban hành");
    }
  },true);
  document.addEventListener("click",function(e){
    var pg=e.target.closest&&e.target.closest("[data-hrm-page]");
    if(pg){e.preventDefault();
      anomalyPage+=pg.getAttribute("data-hrm-page")==="next"?1:-1;
      if(anomalyPage<0)anomalyPage=0;
      rerender();return;}
    var btn=e.target.closest&&e.target.closest("[data-hrm-act]");
    if(!btn)return;
    e.preventDefault();
    var act=btn.getAttribute("data-hrm-act"),id=btn.getAttribute("data-id");
    if(act==="decide-ok")post({action:"request-decide",id:Number(id),approve:true,reason:""},"Đã duyệt đơn");
    else if(act==="decide-no"){
      var reason=window.prompt("Lý do từ chối đơn:","");
      if(reason)post({action:"request-decide",id:Number(id),approve:false,reason:reason},"Đã từ chối đơn");
    }else if(act==="cancel")post({action:"request-cancel",id:Number(id),reason:"Người gửi hủy"},"Đã hủy đơn");
    else if(act==="ack")post({action:"announcement-ack",id:Number(id)},"Đã xác nhận đọc");
    else if(act==="unlock")post({action:"schedule-unlock",id:Number(id)},"Đã mở khóa lịch");
    else if(act==="seed-test")post({action:"seed-test",test:true},"Đã kiểm tra dữ liệu TEST tách thật");
    else if(act==="explain"){
      var text=window.prompt("Giải trình: "+btn.getAttribute("data-label"),"");
      if(text&&window.vitotApiFetch){
        var aId=btn.getAttribute("data-id"),aStaff=btn.getAttribute("data-staff"),
          aDate=btn.getAttribute("data-date"),aLabel=btn.getAttribute("data-label");
        btn.disabled=true;
        window.vitotApiFetch("/api/legacy/hrm",{action:"request-create",staffId:aStaff,type:"explain",
          from:aDate,to:aDate,reason:text,
          payload:{anomaly:aLabel,anomalyId:aId},
          idempotencyKey:"explain-"+aStaff+"-"+aDate+"-"+Date.now()},{timeout:30000}).then(function(){
          /* Giải trình xong rời danh sách chờ ngay; lịch sử nằm ở đơn explain. */
          if(data&&data.anomalies)data.anomalies=data.anomalies.filter(function(x){
            return aId?String(x.id)!==String(aId)
              :!(String(x.staffId)===String(aStaff)&&x.date===aDate&&x.label===aLabel);});
          if(typeof toast==="function")toast("ok","Đã gửi giải trình");
          rerender();load(true);
          if(window.vitotReloadData)window.vitotReloadData("people").catch(function(){});
        }).catch(function(e){
          btn.disabled=false;
          if(typeof toast==="function")toast("err",(e&&e.message)||"Chưa thực hiện được, đã báo Admin");
        });
      }
    }
  },true);
  window.__vtHrmPost=post;window.__vtHrmLoad=load;
  /* v57: lớp 0460 quản lí HCNS/Admin dùng lại đúng panel HRM này
     thay vì ghi đè mất nút giải trình/xếp lịch/khóa lịch. */
  window.__vtHrmPanels={attendance:attendancePanel,
    schedule:schedulePanel,staff:staffPanel,leave:leavePanel};
  /* v106: không kéo HRM full cho mọi tài khoản lúc đăng nhập.
     Panel HRM tự gọi load(false) khi vẽ (wrap ở trên); Ship/Kho/
     Sale ở màn vận hành không chạm Neon Nhân viên thừa. */
})();
