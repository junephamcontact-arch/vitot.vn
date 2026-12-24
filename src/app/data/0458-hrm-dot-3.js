"use strict";
/* HRM đợt 3 v2.221226.50: lương/thưởng/chuyên cần nối vào màn
   Lương + Tài khoản demo sẵn có. HCNS chốt công, Kế toán có
   quyền lương chi tiết tính/đối chiếu/thanh toán, Giám đốc/Admin
   duyệt lương, quản lí chỉ thấy công không thấy tiền. */
(function(){
  if(window.__vt50Hrm)return; window.__vt50Hrm=true;
  function D(){return window.__vtHrmData||null;}
  function P(){var d=D();return d&&d.payroll?d.payroll:null;}
  function esc(v){return typeof esc==="function"?esc(v):String(v==null?"":v).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function pill(t,tone){return typeof pill==="function"?pill(t,tone):'<span class="pill '+(tone||"grey")+'">'+esc(t)+'</span>';}
  function today(){return new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"});}
  function monthStart(){return today().slice(0,8)+"01";}
  function money(v){return v==null?"—":Number(v||0).toLocaleString("vi-VN")+"đ";}
  function post(body,msg){if(window.__vtHrmPost)window.__vtHrmPost(body,msg);}
  function val(root,name){var el=root&&root.querySelector('[name="'+name+'"]');return el?String(el.value||"").trim():"";}
  function numOrNull(v){return v===""?null:Number(v);}
  function peopleOptions(){
    var d=D(); if(!d)return"";
    return d.people.filter(function(p){return p.active;}).map(function(p){
      return '<option value="'+esc(p.id)+'">'+esc(p.employeeCode+" · "+p.name+" · "+p.boPhan)+'</option>';
    }).join("");
  }
  function periodOptions(){
    var p=P(); if(!p)return"";
    return p.periods.map(function(x){
      return '<option value="'+x.id+'">'+esc(x.code+" · "+x.statusLabel)+'</option>';
    }).join("");
  }
  function statusTone(s){
    return ["paid","locked","approved"].includes(s)?"green":
      ["pending_approval","attendance_locked","calculated","reconciled"].includes(s)?"amber":
      s==="rejected"?"red":"grey";
  }
  function periodActions(x){
    var d=D(),p=P(),role=d.role,acts=[];
    function btn(act,label,cls){acts.push('<button type="button" class="btn '+(cls||"tinted")+' sm" data-hrm50-act="'+act+'" data-id="'+x.id+'">'+label+'</button>');}
    if(role==="manager"&&["open","attendance_locked"].includes(x.status))btn("manager-confirm","Xác nhận vận hành");
    if(d.canManage&&x.status==="open")btn("attendance-lock","HCNS chốt công","primary");
    if((role==="hr_admin"||role==="system_admin")&&["attendance_locked","calculated","reconciled","rejected"].includes(x.status))btn("attendance-unlock","Mở lại chốt công","gray");
    if(((role==="accountant"&&p.canDetail)||role==="system_admin")&&["attendance_locked","calculated","reconciled","rejected"].includes(x.status))btn("calculate","Kế toán tính lương","primary");
    if(((role==="accountant"&&p.canDetail)||role==="system_admin")&&x.status==="calculated")btn("reconcile","Đối chiếu","primary");
    if(((role==="accountant"&&p.canDetail)||role==="system_admin")&&x.status==="reconciled")btn("submit","Trình duyệt lương","primary");
    if(["director","system_admin"].includes(role)&&x.status==="pending_approval"){
      btn("approve","Duyệt lương","primary");btn("reject","Từ chối","danger-tinted");
    }
    if(((role==="accountant"&&p.canDetail)||role==="system_admin")&&x.status==="approved")btn("pay","Thanh toán","primary");
    if(["system_admin","director","hr_admin"].includes(role)&&x.status==="paid")btn("lock","Khóa kỳ","gray");
    if(["system_admin","director"].includes(role)&&x.status==="locked")btn("unlock","Mở khóa kỳ","gray");
    return acts.length?'<div class="hrm48-actions">'+acts.join("")+'</div>':"";
  }
  function periodsPanel(){
    var d=D(),p=P(); if(!p)return"";
    var rows=p.periods.length?p.periods.map(function(x){
      var t=x.totals||{};
      var moneyCells=p.canDetail
        ?'<td>'+money(t.gross)+'</td><td><b>'+money(t.net)+'</b></td><td>'+money(t.employerCost)+'</td>'
        :'<td colspan="3"><span class="hrm48-muted">Không có quyền lương chi tiết</span></td>';
      var confirms=(x.managerConfirms||[]).map(function(c){return c.dept+" ("+c.by+")";}).join(", ");
      var rec=x.reconcile&&x.reconcile.errors&&x.reconcile.errors.length
        ?'<br><span class="hrm48-muted">Đối chiếu lỗi: '+esc(x.reconcile.errors.join("; "))+'</span>'
        :(x.reconcile&&x.reconcile.warnings&&x.reconcile.warnings.length
          ?'<br><span class="hrm48-muted">Cảnh báo: '+esc(x.reconcile.warnings.slice(0,3).join("; "))+'</span>':"");
      return '<tr><td><b>'+esc(x.code)+'</b><br><span class="hrm48-muted">'+esc(x.fromDate+" – "+x.toDate)+'</span></td>'
        +'<td>'+pill(x.statusLabel,statusTone(x.status))
        +'<br><span class="hrm48-muted">'+esc([x.attendanceLockedBy?"Chốt công: "+x.attendanceLockedBy:"",
          x.calculatedBy?"Tính: "+x.calculatedBy:"",x.approvedBy?"Duyệt: "+x.approvedBy:"",
          x.paidBy?"Thanh toán: "+x.paidBy:""].filter(Boolean).join(" · "))+'</span>'
        +(confirms?'<br><span class="hrm48-muted">Quản lí xác nhận: '+esc(confirms)+'</span>':"")+rec+'</td>'
        +'<td>'+esc(t.people||0)+' người<br>'+esc(t.workDays||0)+' công</td>'
        +moneyCells+'<td>'+periodActions(x)+'</td></tr>';
    }).join(""):'<tr><td colspan="7">Chưa có kỳ lương. Mở kỳ, HCNS chốt công, Kế toán tính/đối chiếu.</td></tr>';
    var form=(d.canManage||d.role==="accountant")
      ?'<form class="hrm48-form" data-hrm50-form="period">'
        +'<label>Mã kỳ<input name="code" placeholder="LUONG-'+today().slice(0,7)+'"></label>'
        +'<label>Từ ngày<input type="date" name="fromDate" value="'+monthStart()+'"></label>'
        +'<label>Đến ngày<input type="date" name="toDate" value="'+today()+'"></label>'
        +'<label>Tên kỳ<input name="name" placeholder="Kỳ lương tháng"></label>'
        +'<button type="submit" class="btn primary">Mở kỳ lương</button></form>':"";
    return '<div class="panel"><div class="panel-head"><h3>Kỳ lương: chốt công → tính → đối chiếu → duyệt → thanh toán → khóa</h3>'
      +pill(p.canDetail?"Có quyền lương chi tiết":"Chưa có quyền lương chi tiết",p.canDetail?"green":"amber")
      +'</div><div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Kỳ</th><th>Trạng thái / người xử lí</th>'
      +'<th>Quân số/công</th><th>Tổng thu nhập</th><th>Thực lĩnh</th><th>Chi phí nhân sự</th><th>Thao tác</th></tr></thead>'
      +'<tbody>'+rows+'</tbody></table></div>'+form+'</div>';
  }
  function attendancePanel(){
    var d=D(),p=P(); if(!p||!p.periods.length)return"";
    var latest=p.periods[0];
    var rows=p.attendance.filter(function(a){return a.periodId===latest.id;});
    var body=rows.length?rows.map(function(a){
      return '<tr><td><b>'+esc(a.employeeCode+" · "+a.name)+'</b><br><span class="hrm48-muted">'+esc(a.boPhan)+'</span></td>'
        +'<td>'+esc(a.workDays)+'</td><td>'+esc(a.paidLeaveDays)+'</td><td>'+esc(a.unpaidDays)+'</td>'
        +'<td>'+esc(a.overtimeHours)+'</td><td>'+esc(a.lateCount)+'</td>'
        +'<td>'+pill(a.source==="manual"?"HCNS nhập tay":"Tự động",a.source==="manual"?"amber":"grey")
        +(a.note?'<br><span class="hrm48-muted">'+esc(a.note)+'</span>':"")+'</td></tr>';
    }).join(""):'<tr><td colspan="7">Chưa chốt công kỳ gần nhất.</td></tr>';
    var form=d.canManage&&latest.status==="open"
      ?'<form class="hrm48-form" data-hrm50-form="attendance-adjust">'
        +'<input type="hidden" name="periodId" value="'+latest.id+'">'
        +'<label>Nhân viên<select name="staffId">'+peopleOptions()+'</select></label>'
        +'<label>Ngày công<input type="number" name="workDays" min="0" step="0.5" required></label>'
        +'<label>Phép có lương<input type="number" name="paidLeaveDays" min="0" step="0.5" value="0"></label>'
        +'<label>Nghỉ không lương<input type="number" name="unpaidDays" min="0" step="0.5" value="0"></label>'
        +'<label>Tăng ca (giờ)<input type="number" name="overtimeHours" min="0" step="0.5" value="0"></label>'
        +'<label>Số lần muộn<input type="number" name="lateCount" min="0" step="1" value="0"></label>'
        +'<label>Lý do điều chỉnh<input name="reason" required></label>'
        +'<button type="submit" class="btn gray">Lưu công tay</button></form>'
        +'<p class="hrm48-muted">Chỉ nhập tay trường hợp đặc biệt/TEST trước khi HCNS chốt công; chấm công gốc không bị sửa.</p>':"";
    return '<div class="panel"><div class="panel-head"><h3>Bảng công chốt lương kỳ '+esc(latest.code)+'</h3>'
      +pill(latest.statusLabel,statusTone(latest.status))+'</div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Nhân viên</th><th>Công</th>'
      +'<th>Phép</th><th>Không lương</th><th>Tăng ca</th><th>Muộn</th><th>Nguồn</th></tr></thead>'
      +'<tbody>'+body+'</tbody></table></div>'+form+'</div>';
  }
  function linesPanel(){
    var p=P(); if(!p||!p.periods.length)return"";
    var latest=p.periods[0];
    var rows=p.lines.filter(function(l){return l.periodId===latest.id;});
    if(!rows.length)return"";
    var body=rows.map(function(l){
      if(l.net==null)return '<tr><td><b>'+esc(l.employeeCode+" · "+l.name)+'</b><br><span class="hrm48-muted">'+esc(l.boPhan)+'</span></td>'
        +'<td>'+esc(l.workDays)+' công · '+esc(l.overtimeHours)+'h OT</td>'
        +'<td colspan="4"><span class="hrm48-muted">Lương chi tiết: quyền riêng</span></td></tr>';
      return '<tr><td><b>'+esc(l.employeeCode+" · "+l.name)+'</b><br><span class="hrm48-muted">'+esc(l.boPhan)+'</span></td>'
        +'<td>'+esc(l.paidDays)+' ngày lương<br><span class="hrm48-muted">Cơ bản '+money(l.baseSalary)+'</span></td>'
        +'<td>'+money(l.salaryAmount)+'<br><span class="hrm48-muted">Phụ cấp '+money((l.allowanceTotal||0)+(l.itemAllowance||0))+'</span></td>'
        +'<td>Thưởng '+money(l.bonus)+'<br>Chuyên cần '+money(l.attendanceBonus)+'<br>OT '+money(l.overtimeAmount)+'</td>'
        +'<td>'+money(l.deductionTotal)+'<br><span class="hrm48-muted">BHXH '+money(l.insuranceEmployee)+'</span></td>'
        +'<td><b>'+money(l.net)+'</b><br><span class="hrm48-muted">Chi phí '+money(l.employerCost)+'</span>'
        +(l.warnings&&l.warnings.length?'<br><span class="hrm48-muted">'+esc(l.warnings.join("; "))+'</span>':"")+'</td></tr>';
    }).join("");
    var itemForm=(D().canManage||(D().role==="accountant"&&p.canDetail))
      &&!["pending_approval","approved","paid","locked"].includes(latest.status)
      ?'<form class="hrm48-form" data-hrm50-form="item">'
        +'<input type="hidden" name="periodId" value="'+latest.id+'">'
        +'<label>Nhân viên<select name="staffId">'+peopleOptions()+'</select></label>'
        +'<label>Khoản kỳ<select name="kind">'+p.itemKinds.map(function(k){
            return '<option value="'+k.key+'">'+esc(k.label)+'</option>';}).join("")+'</select></label>'
        +'<label>Số tiền<input type="number" name="amount" min="0" step="1000" required></label>'
        +'<label>Lý do<input name="reason"></label>'
        +'<button type="submit" class="btn gray">Thêm khoản kỳ</button></form>'
        +'<p class="hrm48-muted">Thưởng/chuyên cần/phụ cấp/tạm ứng/khấu trừ nhập trước khi Kế toán tính lại.</p>':"";
    return '<div class="panel"><div class="panel-head"><h3>Bảng lương kỳ '+esc(latest.code)+'</h3></div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Nhân viên</th><th>Công</th>'
      +'<th>Lương/phụ cấp</th><th>Thưởng/chuyên cần/OT</th><th>Khấu trừ</th><th>Thực lĩnh</th></tr></thead>'
      +'<tbody>'+body+'</tbody></table></div>'+itemForm+'</div>';
  }
  function profilePanel(){
    var d=D(),p=P(); if(!p)return"";
    var rows=p.profiles.length?p.profiles.slice(0,60).map(function(x){
      var acts="";
      if(["director","system_admin","hr_admin"].includes(d.role)&&x.status==="pending_approval")
        acts='<div class="hrm48-actions"><button type="button" class="btn primary sm" data-hrm50-act="profile-ok" data-id="'+x.id+'">Duyệt</button>'
          +'<button type="button" class="btn danger-tinted sm" data-hrm50-act="profile-no" data-id="'+x.id+'">Từ chối</button></div>';
      return '<tr><td><b>'+esc(x.employeeCode+" · "+x.name)+'</b><br><span class="hrm48-muted">'+esc(x.boPhan)+'</span></td>'
        +'<td>'+(x.baseSalary==null?'<span class="hrm48-muted">Quyền riêng</span>':money(x.baseSalary)
          +(x.allowances&&x.allowances.length?'<br><span class="hrm48-muted">'
            +esc(x.allowances.map(function(a){return a.name+" "+money(a.amount);}).join("; "))+'</span>':""))+'</td>'
        +'<td>'+esc(x.effectiveFrom)+'</td>'
        +'<td>'+pill(x.status==="active"?"Đang áp dụng":x.status==="pending_approval"?"Chờ duyệt":x.status,
            x.status==="active"?"green":x.status==="pending_approval"?"amber":"grey")+'</td>'
        +'<td>'+acts+'</td></tr>';
    }).join(""):'<tr><td colspan="5">Chưa có cấu trúc lương.</td></tr>';
    var form=d.canManage?'<form class="hrm48-form" data-hrm50-form="profile">'
      +'<label>Nhân viên<select name="staffId">'+peopleOptions()+'</select></label>'
      +'<label>Lương cơ bản<input type="number" name="baseSalary" min="0" step="1000" required></label>'
      +'<label>Phụ cấp (Tên: số tiền; …)<input name="allowances" placeholder="Ăn trưa: 500000; Xăng xe: 300000"></label>'
      +'<label>Hiệu lực từ<input type="date" name="effectiveFrom" value="'+today()+'"></label>'
      +'<label>Ghi chú<input name="note"></label>'
      +'<button type="submit" class="btn primary">Lập chờ duyệt</button></form>':"";
    return '<div class="panel"><div class="panel-head"><h3>Cấu trúc lương cơ bản / phụ cấp</h3></div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Nhân viên</th><th>Lương/phụ cấp</th>'
      +'<th>Hiệu lực</th><th>Trạng thái</th><th>Duyệt</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
      +form+'</div>';
  }
  function configPanel(){
    var d=D(),p=P(); if(!p)return"";
    var c=p.config||{};
    var head='<div class="panel"><div class="panel-head"><h3>Công thức lương cấu hình</h3>'
      +pill(c.configured?"Bản "+(c.version||0):"Chưa cấu hình ngày công chuẩn",c.configured?"green":"amber")+'</div>'
      +'<p class="hrm48-muted">Tỷ lệ/phụ cấp/chuyên cần chưa chốt để trống; hệ thống không tự điền. Kỳ đã tính giữ ảnh chụp công thức.</p>';
    if(!["system_admin","hr_admin"].includes(d.role))return head+'</div>';
    function field(label,name,step){
      return '<label>'+label+'<input type="number" name="'+name+'" min="0" step="'+(step||"0.1")+'" value="'
        +esc(c[name]==null?"":c[name])+'"></label>';
    }
    var history=p.configHistory&&p.configHistory.length
      ?'<div class="rows">'+p.configHistory.slice(0,8).map(function(h){
          return '<div class="row"><div class="r-main"><b>Công thức bản '+esc(h.version)+'</b><span>'
            +esc(h.at+" · "+h.actor+(h.note?" · "+h.note:""))+'</span></div>'
            +'<button type="button" class="btn gray sm" data-hrm50-act="config-restore" data-id="'+h.version+'">Khôi phục</button></div>';
        }).join("")+'</div>':"";
    return head+'<form class="hrm48-form" data-hrm50-form="config">'
      +field("Ngày công chuẩn","standardWorkDays","0.5")
      +field("Giờ chuẩn/ngày","standardHoursPerDay","0.5")
      +field("Hệ số tăng ca","overtimeRate","0.1")
      +field("Thưởng chuyên cần (đ)","attendanceBonusAmount","1000")
      +field("Chuyên cần: công tối thiểu","attendanceBonusMinDays","0.5")
      +field("Chuyên cần: muộn tối đa","attendanceBonusMaxLate","1")
      +field("Trừ muộn (đ/phút)","lateDeductionPerMinute","100")
      +field("Làm tròn (đ)","roundingStep","100")
      +'<label>Hiệu lực từ<input type="date" name="effectiveFrom" value="'+esc(c.effectiveFrom||"")+'"></label>'
      +'<label>Ghi chú quy định<input name="note" value="'+esc(c.note||"")+'"></label>'
      +'<button type="submit" class="btn primary">Lưu phiên bản mới</button></form>'+history+'</div>';
  }
  function accessPanel(){
    var d=D(),p=P(); if(!p||!["system_admin","director"].includes(d.role))return"";
    var granted={};(p.grants||[]).forEach(function(g){granted[String(g.staffId)]=g;});
    var candidates=d.people.filter(function(x){return x.active&&["hcns","ketoan","ketoanth","ketoannb","ketoan-th","ketoan-nb"].includes(x.dept);});
    var rows=candidates.length?candidates.map(function(x){
      var g=granted[String(x.id)];
      return '<div class="row"><div class="r-main"><b>'+esc(x.employeeCode+" · "+x.name)+'</b><span>'
        +esc(x.boPhan+(g?" · được cấp bởi "+g.grantedBy:""))+'</span></div>'
        +'<button type="button" class="btn '+(g?"danger-tinted":"tinted")+' sm" data-hrm50-act="'
        +(g?"access-revoke":"access-grant")+'" data-id="'+esc(x.id)+'">'
        +(g?"Thu hồi quyền lương":"Cấp quyền lương chi tiết")+'</button></div>';
    }).join(""):'<div class="hrm48-empty">Chưa có HCNS/Kế toán để cấp quyền.</div>';
    return '<div class="panel"><div class="panel-head"><h3>Quyền lương chi tiết riêng</h3></div>'
      +'<p class="hrm48-muted">Chỉ cấp HCNS/Kế toán. Quản lí bộ phận không xem lương chi tiết người khác.</p>'
      +'<div class="rows">'+rows+'</div></div>';
  }
  function costPanel(){
    var p=P(); if(!p||!p.canDetail||!p.costByDept.length)return"";
    var latest=p.periods[0];
    var rows=p.costByDept.filter(function(x){return !latest||x.periodId===latest.id;})
      .map(function(x){
        return '<tr><td>'+esc(x.boPhan)+'</td><td>'+esc(x.people)+'</td><td>'+money(x.gross)
          +'</td><td>'+money(x.net)+'</td><td><b>'+money(x.employerCost)+'</b></td></tr>';
      }).join("");
    if(!rows)return"";
    return '<div class="panel"><div class="panel-head"><h3>Chi phí nhân sự theo bộ phận'
      +(latest?" kỳ "+esc(latest.code):"")+'</h3></div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Bộ phận</th><th>Người</th>'
      +'<th>Tổng thu nhập</th><th>Thực lĩnh</th><th>Chi phí nhân sự</th></tr></thead><tbody>'
      +rows+'</tbody></table></div>'
      +'<p class="hrm48-muted">Xuất chi tiết tại Báo cáo → Báo cáo chi phí nhân sự / lương.</p></div>';
  }
  function queriesPanel(){
    var d=D(),p=P(); if(!p||!p.queries.length)return"";
    if(!p.canDetail&&!d.canManage)return"";
    var rows=p.queries.slice(0,30).map(function(q){
      return '<div class="row"><div class="r-main"><b>'+esc(q.employeeCode+" · "+q.name)+'</b><span>'
        +esc(q.message+(q.answer?" · Trả lời: "+q.answer:""))+'</span></div>'
        +pill(q.status==="open"?"Chờ trả lời":q.status==="closed"?"Đã đóng":"Đã trả lời",
          q.status==="open"?"amber":"green")
        +(q.status!=="closed"?'<button type="button" class="btn tinted sm" data-hrm50-act="query-answer" data-id="'+q.id+'" data-period="'+q.periodId+'">Trả lời</button>':"")
        +'</div>';
    }).join("");
    return '<div class="panel"><div class="panel-head"><h3>Thắc mắc phiếu lương</h3></div>'
      +'<div class="rows">'+rows+'</div></div>';
  }
  function salaryPanel(){
    var p=P(); if(!p)return"";
    return '<section class="hrm48">'+periodsPanel()+attendancePanel()+linesPanel()
      +costPanel()+profilePanel()+configPanel()+accessPanel()+queriesPanel()+'</section>';
  }
  function myPayslipPanel(){
    var p=P(); if(!p)return"";
    var slips=p.myPayslips||[];
    var myQueries=(p.queries||[]).filter(function(q){
      return D()&&D().me&&String(q.staffId)===String(D().me.id);});
    if(!slips.length&&!myQueries.length)return"";
    var rows=slips.map(function(l){
      var per=l.period||{};
      return '<div class="panel"><div class="panel-head"><h3>Phiếu lương '+esc(per.code||"")+'</h3>'
        +pill(per.statusLabel||"",statusTone(per.status))+'</div>'
        +'<div class="hrm48-grid">'
        +[["Ngày lương",l.paidDays],["Lương theo công",money(l.salaryAmount)],
          ["Phụ cấp",money((l.allowanceTotal||0)+(l.itemAllowance||0))],
          ["Thưởng",money(l.bonus)],["Chuyên cần",money(l.attendanceBonus)],
          ["Tăng ca",money(l.overtimeAmount)],["Khấu trừ",money(l.deductionTotal)],
          ["Thực lĩnh",money(l.net)]]
          .map(function(x){return '<div class="card"><span class="hrm48-muted">'+esc(x[0])
            +'</span><h3>'+esc(x[1])+'</h3></div>';}).join("")
        +'</div>'
        +(l.deductions&&l.deductions.length?'<p class="hrm48-muted">Khấu trừ: '
          +esc(l.deductions.map(function(x){return x.label+" "+money(x.amount);}).join("; "))+'</p>':"")
        +'<form class="hrm48-form" data-hrm50-form="query">'
        +'<input type="hidden" name="periodId" value="'+l.periodId+'">'
        +'<label>Thắc mắc lương<input name="message" required placeholder="Nội dung cần HCNS/Kế toán kiểm tra"></label>'
        +'<button type="submit" class="btn tinted">Gửi thắc mắc</button></form></div>';
    }).join("");
    var qs=myQueries.length?'<div class="panel"><div class="panel-head"><h3>Thắc mắc lương của tôi</h3></div>'
      +'<div class="rows">'+myQueries.map(function(q){
          return '<div class="row"><div class="r-main"><b>'+esc(q.message)+'</b><span>'
            +esc(q.answer?"Trả lời: "+q.answer+" · "+q.answeredBy:"Đang chờ HCNS/Kế toán trả lời")
            +'</span></div>'+pill(q.status==="open"?"Chờ trả lời":"Đã trả lời",
              q.status==="open"?"amber":"green")+'</div>';
        }).join("")+'</div></div>':"";
    return '<section class="hrm48">'+rows+qs+'</section>';
  }
  function wrap(name,extra){
    if(typeof CUSTOM==="undefined"||typeof CUSTOM[name]!=="function")return;
    var orig=CUSTOM[name];
    CUSTOM[name]=function(sc){if(window.__vtHrmLoad)window.__vtHrmLoad(false);return orig.apply(this,arguments)+extra();};
  }
  wrap("ktSalary",salaryPanel);
  wrap("account",myPayslipPanel);
  document.addEventListener("submit",function(e){
    var form=e.target.closest&&e.target.closest("[data-hrm50-form]");
    if(!form)return;
    e.preventDefault();
    var kind=form.getAttribute("data-hrm50-form");
    if(kind==="period")post({action:"payroll-period-create",code:val(form,"code"),
      fromDate:val(form,"fromDate"),toDate:val(form,"toDate"),name:val(form,"name")},"Đã mở kỳ lương");
    else if(kind==="attendance-adjust")post({action:"payroll-attendance-adjust",
      periodId:Number(val(form,"periodId")),staffId:val(form,"staffId"),
      workDays:Number(val(form,"workDays"))||0,paidLeaveDays:Number(val(form,"paidLeaveDays"))||0,
      unpaidDays:Number(val(form,"unpaidDays"))||0,overtimeHours:Number(val(form,"overtimeHours"))||0,
      lateCount:Number(val(form,"lateCount"))||0,reason:val(form,"reason")},"Đã lưu công điều chỉnh");
    else if(kind==="item")post({action:"payroll-item-save",periodId:Number(val(form,"periodId")),
      staffId:val(form,"staffId"),kind:val(form,"kind"),amount:Number(val(form,"amount"))||0,
      reason:val(form,"reason")},"Đã thêm khoản kỳ lương");
    else if(kind==="profile")post({action:"salary-profile-save",staffId:val(form,"staffId"),
      baseSalary:Number(val(form,"baseSalary"))||0,allowances:val(form,"allowances"),
      effectiveFrom:val(form,"effectiveFrom"),note:val(form,"note")},"Đã lập cấu trúc lương chờ duyệt");
    else if(kind==="config"){
      var body={action:"payroll-config-save",effectiveFrom:val(form,"effectiveFrom"),note:val(form,"note")};
      ["standardWorkDays","standardHoursPerDay","overtimeRate","attendanceBonusAmount",
       "attendanceBonusMinDays","attendanceBonusMaxLate","lateDeductionPerMinute","roundingStep"]
        .forEach(function(k){body[k]=numOrNull(val(form,k));});
      post(body,"Đã lưu công thức lương phiên bản mới");
    }else if(kind==="query")post({action:"payslip-query-create",
      periodId:Number(val(form,"periodId")),message:val(form,"message")},"Đã gửi thắc mắc lương");
  },true);
  document.addEventListener("click",function(e){
    var btn=e.target.closest&&e.target.closest("[data-hrm50-act]");
    if(!btn)return;
    e.preventDefault();
    var act=btn.getAttribute("data-hrm50-act"),id=btn.getAttribute("data-id");
    var periodId=Number(id);
    if(act==="manager-confirm")post({action:"payroll-manager-confirm",periodId:periodId,note:""},"Đã xác nhận vận hành bộ phận");
    else if(act==="attendance-lock")post({action:"payroll-attendance-lock",periodId:periodId},"HCNS đã chốt công");
    else if(act==="attendance-unlock"){
      var r1=window.prompt("Lý do mở lại chốt công:","");
      if(r1)post({action:"payroll-attendance-unlock",periodId:periodId,reason:r1},"Đã mở lại chốt công");
    }
    else if(act==="calculate")post({action:"payroll-calculate",periodId:periodId},"Kế toán đã tính lương");
    else if(act==="reconcile")post({action:"payroll-reconcile",periodId:periodId},"Đã đối chiếu lương");
    else if(act==="submit")post({action:"payroll-submit",periodId:periodId},"Đã trình duyệt lương");
    else if(act==="approve")post({action:"payroll-approve",periodId:periodId,approve:true},"Đã duyệt lương");
    else if(act==="reject"){
      var r2=window.prompt("Lý do từ chối duyệt lương:","");
      if(r2)post({action:"payroll-approve",periodId:periodId,approve:false,reason:r2},"Đã từ chối duyệt lương");
    }
    else if(act==="pay"){
      var ref=window.prompt("Mã/chứng từ thanh toán (để trống nếu chưa có):","");
      if(ref!==null)post({action:"payroll-pay",periodId:periodId,paymentRef:ref||""},"Đã thanh toán lương");
    }
    else if(act==="lock")post({action:"payroll-lock",periodId:periodId},"Đã khóa kỳ lương");
    else if(act==="unlock"){
      var r3=window.prompt("Lý do mở khóa kỳ lương:","");
      if(r3)post({action:"payroll-unlock",periodId:periodId,reason:r3},"Đã mở khóa kỳ lương");
    }
    else if(act==="profile-ok")post({action:"salary-profile-decide",id:Number(id),approve:true},"Đã duyệt cấu trúc lương");
    else if(act==="profile-no"){
      var r4=window.prompt("Lý do từ chối cấu trúc lương:","");
      if(r4)post({action:"salary-profile-decide",id:Number(id),approve:false,reason:r4},"Đã từ chối cấu trúc lương");
    }
    else if(act==="config-restore")post({action:"payroll-config-restore",version:Number(id)},"Đã khôi phục công thức thành phiên bản mới");
    else if(act==="access-grant")post({action:"salary-access-grant",staffId:id},"Đã cấp quyền lương chi tiết");
    else if(act==="access-revoke")post({action:"salary-access-revoke",staffId:id},"Đã thu hồi quyền lương chi tiết");
    else if(act==="query-answer"){
      var ans=window.prompt("Trả lời thắc mắc lương:","");
      if(ans)post({action:"payroll-query-answer",periodId:Number(btn.getAttribute("data-period")),
        queryId:Number(id),answer:ans,close:true},"Đã trả lời thắc mắc lương");
    }
  },true);
})();
