"use strict";
/* HRM đợt 2 v2.221226.49: hợp đồng/pháp lý, bàn giao nghỉ việc,
   tài sản, BHXH, báo cáo CSV, cảnh báo dashboard. Nối vào màn
   demo sẵn có (Hợp đồng/Nhân sự/Trang chủ HCNS/Lương/Tài khoản),
   dùng chung dữ liệu HRM đợt 1, nút bo 10px. */
(function(){
  if(window.__vt49Hrm)return; window.__vt49Hrm=true;
  function D(){return window.__vtHrmData||null;}
  function esc(v){return typeof esc==="function"?esc(v):String(v==null?"":v).replace(/[&<>\"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function pill(t,tone){return typeof pill==="function"?pill(t,tone):'<span class="pill '+(tone||"grey")+'">'+esc(t)+'</span>';}
  function today(){return new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"});}
  function money(v){return v==null?"—":Number(v||0).toLocaleString("vi-VN")+"đ";}
  function post(body,msg){if(window.__vtHrmPost)window.__vtHrmPost(body,msg);}
  function val(root,name){var el=root&&root.querySelector('[name="'+name+'"]');return el?String(el.value||"").trim():"";}
  function peopleOptions(){
    var d=D(); if(!d)return"";
    return d.people.filter(function(p){return p.active;}).map(function(p){
      return '<option value="'+esc(p.id)+'">'+esc(p.employeeCode+" · "+p.name+" · "+p.boPhan)+'</option>';
    }).join("");
  }
  function statusLabel(s){
    return {pending_approval:"Chờ duyệt",active:"Đang hiệu lực",draft:"Nháp/bị từ chối",
      expired:"Hết hạn",terminated:"Đã chấm dứt",superseded:"Đã thay thế",
      open:"Đang bàn giao",in_progress:"Đang bàn giao",completed:"Hoàn tất",cancelled:"Đã hủy",
      enrolled:"Đang tham gia",not_enrolled:"Chưa tham gia",suspended:"Tạm dừng",stopped:"Đã báo giảm"}[s]||s;
  }
  function statusPill(s){
    return pill(statusLabel(s),["active","completed","enrolled"].includes(s)?"green":
      ["pending_approval","open","in_progress","suspended"].includes(s)?"amber":
      ["expired","terminated","stopped"].includes(s)?"red":"grey");
  }
  function alertsPanel(){
    var d=D(); if(!d||!d.alerts)return"";
    var rows=d.alerts.length?d.alerts.slice(0,40).map(function(a){
      return '<div class="row"><div class="r-main"><b>'+esc(a.name||"—")+'</b><span>'
        +esc(a.label+(a.date?" · "+a.date:""))+'</span></div><div class="row-actions">'
        +pill(a.level==="red"?"Khẩn":"Cần xử lí",a.level==="red"?"red":"amber")+'</div></div>';
    }).join(""):'<div class="hrm48-empty">Không có cảnh báo HRM.</div>';
    var c=d.dashboard||{};
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>Cảnh báo HRM</h3>'
      +pill((c.alerts||0)+" cảnh báo"+(c.alertsRed?" · "+c.alertsRed+" khẩn":""),
        c.alertsRed?"red":c.alerts?"amber":"green")+'</div>'
      +'<div class="hrm48-grid">'
      +[["Hợp đồng sắp hết",c.contractsExpiring||0],["Hợp đồng hết hạn",c.contractsExpired||0],
        ["Thử việc sắp/đã hết",c.probationEnding||0],["Thiếu hồ sơ pháp lý",c.missingLegalDocs||0],
        ["Bàn giao đang mở",c.offboardingOpen||0],["Tài sản hỏng/mất",c.assetsDamagedLost||0],
        ["Đang đóng BHXH",c.insuranceEnrolled||0],["Chưa đóng BHXH",c.insuranceNotEnrolled||0]]
        .map(function(x){return '<div class="card"><span class="hrm48-muted">'+esc(x[0])+'</span><h3>'+esc(x[1])+'</h3></div>';}).join("")
      +'</div><div class="rows">'+rows+'</div></div>'+reportPanel()+'</section>';
  }
  function reportPanel(){
    var d=D(); if(!d||!d.reportTypes)return"";
    var usable=d.reportTypes.filter(function(r){return r.canExport;});
    if(!usable.length)return"";
    var logs=(d.exportLogs&&d.exportLogs.length)
      ?'<div class="rows">'+d.exportLogs.slice(0,10).map(function(l){
          return '<div class="row"><div class="r-main"><b>Xuất '+esc(l.report)+'</b><span>'
            +esc(l.at+" · "+l.actor+" · "+l.rowCount+" dòng")+'</span></div></div>';
        }).join("")+'</div>':"";
    return '<div class="panel"><div class="panel-head"><h3>Báo cáo HCNS / vận hành / Kế toán</h3></div>'
      +'<form class="hrm48-form" data-hrm49-form="report">'
      +'<label>Báo cáo<select name="report">'+usable.map(function(r){
          return '<option value="'+esc(r.key)+'">'+esc(r.label)+'</option>';}).join("")+'</select></label>'
      +'<label>Bộ phận<select name="dept"><option value="all">Tất cả</option>'
      +'<option value="sale">Sale</option><option value="kho">Kho</option><option value="ship">Ship</option>'
      +'<option value="hcns">HCNS</option><option value="vandon">Vận đơn</option></select></label>'
      +'<label>Từ ngày<input type="date" name="from"></label>'
      +'<label>Đến ngày<input type="date" name="to"></label>'
      +'<label>Trạng thái<input name="status" placeholder="Để trống = tất cả"></label>'
      +'<button type="submit" class="btn primary">Xuất CSV</button></form>'
      +'<p class="hrm48-muted">Xuất theo quyền, hệ thống ghi nhật ký người xuất/thời gian/bộ lọc.</p>'
      +logs+'</div>';
  }
  function contractPanel(){
    var d=D(); if(!d)return"";
    var canDecide=["system_admin","director","hr_admin"].includes(d.role);
    var rows=(d.contracts||[]).length?d.contracts.map(function(c){
      var acts="";
      if(canDecide&&c.status==="pending_approval")
        acts='<div class="hrm48-actions"><button type="button" class="btn primary sm" data-hrm49-act="contract-ok" data-id="'+c.id+'">Duyệt hiệu lực</button>'
          +'<button type="button" class="btn danger-tinted sm" data-hrm49-act="contract-no" data-id="'+c.id+'">Từ chối</button></div>';
      return '<tr><td><b>'+esc(c.employeeCode+" · "+c.name)+'</b><br><span class="hrm48-muted">'+esc(c.boPhan)+'</span></td>'
        +'<td>'+esc(c.kindLabel+(c.code?" · "+c.code:""))+'<br>'+statusPill(c.status)+'</td>'
        +'<td>'+esc(c.startDate+" → "+(c.endDate||"không thời hạn"))
        +(c.probationEnd?'<br><span class="hrm48-muted">Hết thử việc '+esc(c.probationEnd)+'</span>':"")
        +(c.daysLeft!=null?'<br><span class="hrm48-muted">Còn '+esc(c.daysLeft)+' ngày</span>':"")+'</td>'
        +'<td>'+(c.docUrl?'<a href="'+esc(c.docUrl)+'" target="_blank" rel="noopener">File hợp đồng</a>':pill("Chưa có file","amber"))
        +(c.missingDocs&&c.missingDocs.length?'<br><span class="hrm48-muted">Thiếu: '+esc(c.missingDocs.join(", "))+'</span>':"")+'</td>'
        +'<td>'+acts+(c.approvedBy?'<span class="hrm48-muted">'+esc(c.approvedBy)+'</span>':"")+'</td></tr>';
    }).join(""):'<tr><td colspan="5">Chưa có hợp đồng.</td></tr>';
    var form=d.canManage?'<div class="panel"><div class="panel-head"><h3>Lập hợp đồng / hồ sơ pháp lý</h3></div>'
      +'<form class="hrm48-form" data-hrm49-form="contract">'
      +'<label>Nhân viên<select name="staffId">'+peopleOptions()+'</select></label>'
      +'<label>Loại<select name="kind"><option value="probation">Thử việc</option>'
      +'<option value="fixed">Xác định thời hạn</option><option value="indefinite">Không xác định thời hạn</option>'
      +'<option value="seasonal">Thời vụ</option><option value="other">Khác</option></select></label>'
      +'<label>Số hợp đồng<input name="code"></label>'
      +'<label>Bắt đầu<input type="date" name="startDate" value="'+today()+'"></label>'
      +'<label>Hết hạn<input type="date" name="endDate"></label>'
      +'<label>Hết thử việc<input type="date" name="probationEnd"></label>'
      +'<label>Link file Drive<input name="docUrl" placeholder="https://…"></label>'
      +'<label>Hồ sơ còn thiếu<input name="missingDocs" placeholder="CCCD, bằng cấp…"></label>'
      +'<label>Ghi chú<input name="note"></label>'
      +'<button type="submit" class="btn primary">Lập chờ duyệt</button></form>'
      +'<p class="hrm48-muted">Không tự chuyển chính thức: Giám đốc/HCNS quản trị duyệt mới có hiệu lực.</p></div>':"";
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>Hợp đồng & hồ sơ pháp lý</h3>'
      +pill(((d.dashboard||{}).contractsExpiring||0)+" sắp hết hạn","amber")+'</div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Nhân viên</th><th>Loại</th>'
      +'<th>Thời hạn</th><th>Hồ sơ</th><th>Duyệt</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'
      +form+insurancePanel()+'</section>';
  }
  function insurancePanel(){
    var d=D(); if(!d)return"";
    var cfg=d.insuranceConfig||{};
    var cfgText=cfg.configured
      ?"Tỷ lệ cấu hình: NLĐ "+cfg.employeeTotalRate+"% · Công ty "+cfg.employerTotalRate+"%"
        +(cfg.effectiveFrom?" · hiệu lực "+cfg.effectiveFrom:"")
      :"Chưa cấu hình tỷ lệ BHXH — chưa tính tiền đóng.";
    var rows=(d.insurance||[]).length?d.insurance.map(function(x){
      return '<tr><td><b>'+esc(x.employeeCode+" · "+x.name)+'</b><br><span class="hrm48-muted">'+esc(x.boPhan)+'</span></td>'
        +'<td>'+esc(x.insuranceNo||"—")+'<br>'+statusPill(x.status)+'</td>'
        +'<td>'+money(x.salaryBase)+'</td><td>'+money(x.employeeAmount)+'</td>'
        +'<td>'+money(x.employerAmount)+'</td><td><b>'+money(x.totalAmount)+'</b></td></tr>';
    }).join(""):'<tr><td colspan="6">Chưa có dữ liệu BHXH.</td></tr>';
    var events=(d.insuranceEvents||[]).length?'<div class="rows">'+d.insuranceEvents.slice(0,20).map(function(e){
      return '<div class="row"><div class="r-main"><b>'+esc(e.name+" — "+e.kindLabel)+'</b><span>'
        +esc(e.effectiveDate+" · mức "+money(e.oldBase)+" → "+money(e.newBase)
          +(e.reason?" · "+e.reason:"")+" · "+e.actor)+'</span></div></div>';
    }).join("")+'</div>':"";
    var canEdit=d.canManage||d.role==="accountant";
    var form=canEdit?'<form class="hrm48-form" data-hrm49-form="insurance">'
      +'<label>Nhân viên<select name="staffId">'+peopleOptions()+'</select></label>'
      +'<label>Thao tác<select name="kind"><option value="enroll">Tham gia mới</option>'
      +'<option value="increase">Báo tăng</option><option value="decrease">Báo giảm</option>'
      +'<option value="suspend">Tạm dừng</option><option value="resume">Đóng lại</option>'
      +'<option value="adjust_base">Điều chỉnh mức đóng</option></select></label>'
      +'<label>Số BHXH<input name="insuranceNo"></label>'
      +'<label>Mức đóng<input type="number" name="salaryBase" min="0" step="1000"></label>'
      +'<label>Hiệu lực<input type="date" name="effectiveDate" value="'+today()+'"></label>'
      +'<label>Lý do<input name="reason"></label>'
      +'<button type="submit" class="btn primary">Ghi BHXH</button></form>':"";
    var cfgForm=["system_admin","hr_admin"].includes(d.role)
      ?'<form class="hrm48-form" data-hrm49-form="insurance-config">'
        +'<label>BHXH NLĐ %<input type="number" name="employeeRate" step="0.1" value="'+esc(cfg.employeeRate==null?"":cfg.employeeRate)+'"></label>'
        +'<label>BHXH công ty %<input type="number" name="employerRate" step="0.1" value="'+esc(cfg.employerRate==null?"":cfg.employerRate)+'"></label>'
        +'<label>BHYT NLĐ %<input type="number" name="bhytEmployeeRate" step="0.1" value="'+esc(cfg.bhytEmployeeRate==null?"":cfg.bhytEmployeeRate)+'"></label>'
        +'<label>BHYT công ty %<input type="number" name="bhytEmployerRate" step="0.1" value="'+esc(cfg.bhytEmployerRate==null?"":cfg.bhytEmployerRate)+'"></label>'
        +'<label>BHTN NLĐ %<input type="number" name="bhtnEmployeeRate" step="0.1" value="'+esc(cfg.bhtnEmployeeRate==null?"":cfg.bhtnEmployeeRate)+'"></label>'
        +'<label>BHTN công ty %<input type="number" name="bhtnEmployerRate" step="0.1" value="'+esc(cfg.bhtnEmployerRate==null?"":cfg.bhtnEmployerRate)+'"></label>'
        +'<label>Hiệu lực từ<input type="date" name="effectiveFrom" value="'+esc(cfg.effectiveFrom||"")+'"></label>'
        +'<label>Ghi chú quy định<input name="note" value="'+esc(cfg.note||"")+'"></label>'
        +'<button type="submit" class="btn gray">Lưu tỷ lệ</button></form>':"";
    return '<div class="panel"><div class="panel-head"><h3>BHXH tham gia / tăng giảm</h3>'
      +pill(cfg.configured?"Đã cấu hình tỷ lệ":"Chưa cấu hình tỷ lệ",cfg.configured?"green":"amber")+'</div>'
      +'<p class="hrm48-muted">'+esc(cfgText)+'</p>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Nhân viên</th><th>Số BHXH</th>'
      +'<th>Mức đóng</th><th>NLĐ</th><th>Công ty</th><th>Tổng</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
      +form+cfgForm+events+'</div>';
  }
  function offboardingPanel(){
    var d=D(); if(!d)return"";
    var rows=(d.offboarding||[]).length?d.offboarding.map(function(o){
      var items=o.checklist.map(function(it){
        return '<div class="row"><div class="r-main"><b>'+esc(it.label)+'</b><span>'
          +esc(it.status==="done"?"Đã xong · "+it.doneBy+" · "+it.doneAt:"Chờ "+it.ownerRole)
          +(it.note?" · "+it.note:"")+'</span></div><div class="row-actions">'
          +(o.status!=="completed"&&o.status!=="cancelled"
            ?'<button type="button" class="btn '+(it.status==="done"?"gray":"tinted")+' sm" data-hrm49-act="off-item" data-id="'+o.id+'" data-key="'+esc(it.key)+'" data-done="'+(it.status==="done"?"0":"1")+'">'
              +(it.status==="done"?"Mở lại":"Xác nhận xong")+'</button>':"")
          +'</div></div>';
      }).join("");
      return '<div class="panel"><div class="panel-head"><h3>'+esc(o.employeeCode+" · "+o.name)+'</h3>'
        +statusPill(o.status)+pill(o.doneCount+"/"+o.totalCount+" mục","grey")+'</div>'
        +'<p class="hrm48-muted">'+esc(o.boPhan+" · ngày cuối "+(o.lastWorkingDay||"chưa chốt")
          +(o.reason?" · "+o.reason:""))+'</p><div class="rows">'+items+'</div></div>';
    }).join(""):'<div class="hrm48-empty">Chưa có bàn giao nghỉ việc.</div>';
    var form=(d.canManage||d.role==="manager"||d.role==="director")
      ?'<div class="panel"><div class="panel-head"><h3>Tạo bàn giao nghỉ việc</h3></div>'
        +'<form class="hrm48-form" data-hrm49-form="offboarding">'
        +'<label>Nhân viên<select name="staffId">'+peopleOptions()+'</select></label>'
        +'<label>Ngày làm cuối<input type="date" name="lastWorkingDay"></label>'
        +'<label>Lý do<input name="reason"></label>'
        +'<button type="submit" class="btn primary">Mở checklist 6 mục</button></form>'
        +'<p class="hrm48-muted">Đủ quản lí/HCNS/Kế toán/IT/tài sản/BGĐ mới chuyển Đã nghỉ, giữ hồ sơ.</p></div>':"";
    return '<div class="panel"><div class="panel-head"><h3>Nghỉ việc & bàn giao</h3></div>'+rows+'</div>'+form;
  }
  function assetPanel(){
    var d=D(); if(!d)return"";
    var canEdit=d.canManage||d.role==="accountant";
    var rows=(d.assets||[]).length?d.assets.map(function(a){
      var acts="";
      if(canEdit){
        if(["in_stock","returned"].includes(a.status))
          acts+='<button type="button" class="btn tinted sm" data-hrm49-act="asset-assign" data-id="'+a.id+'">Cấp phát</button>';
        if(a.status==="assigned")
          acts+='<button type="button" class="btn tinted sm" data-hrm49-act="asset-return" data-id="'+a.id+'">Thu hồi</button>';
        if(!["damaged","lost","retired"].includes(a.status))
          acts+='<button type="button" class="btn gray sm" data-hrm49-act="asset-damaged" data-id="'+a.id+'">Hỏng</button>'
            +'<button type="button" class="btn danger-tinted sm" data-hrm49-act="asset-lost" data-id="'+a.id+'">Mất</button>';
      }
      return '<tr><td><b>'+esc(a.code+" · "+a.name)+'</b><br><span class="hrm48-muted">'
        +esc([a.category,a.serial].filter(Boolean).join(" · "))+'</span></td>'
        +'<td>'+pill(a.statusLabel,a.status==="assigned"?"amber":["damaged","lost"].includes(a.status)?"red":"green")+'</td>'
        +'<td>'+esc(a.assignedName||"—")+(a.assignedAt?'<br><span class="hrm48-muted">'+esc(a.assignedAt)+'</span>':"")+'</td>'
        +'<td>'+money(a.purchaseValue)+(a.conditionNote?'<br><span class="hrm48-muted">'+esc(a.conditionNote)+'</span>':"")+'</td>'
        +'<td><div class="hrm48-actions">'+acts+'</div></td></tr>';
    }).join(""):'<tr><td colspan="5">Chưa có tài sản.</td></tr>';
    var form=canEdit?'<form class="hrm48-form" data-hrm49-form="asset">'
      +'<label>Mã tài sản<input name="code" required></label>'
      +'<label>Tên<input name="name" required></label>'
      +'<label>Loại<input name="category" placeholder="Laptop, điện thoại, đồng phục…"></label>'
      +'<label>Serial<input name="serial"></label>'
      +'<label>Giá trị<input type="number" name="purchaseValue" min="0" step="1000"></label>'
      +'<label>Ghi chú<input name="note"></label>'
      +'<button type="submit" class="btn primary">Thêm tài sản</button></form>':"";
    var events=(d.assetEvents||[]).length?'<div class="rows">'+d.assetEvents.slice(0,15).map(function(e){
      return '<div class="row"><div class="r-main"><b>'+esc(e.assetCode+" — "+e.action)+'</b><span>'
        +esc(e.at+" · "+(e.staffName||"")+" · "+e.actor+(e.note?" · "+e.note:""))+'</span></div></div>';
    }).join("")+'</div>':"";
    return '<div class="panel"><div class="panel-head"><h3>Tài sản cấp phát / thu hồi</h3>'
      +pill(((d.dashboard||{}).assetsAssigned||0)+" đang cấp","grey")+'</div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Tài sản</th><th>Trạng thái</th>'
      +'<th>Người giữ</th><th>Giá trị/tình trạng</th><th>Thao tác</th></tr></thead><tbody>'+rows
      +'</tbody></table></div>'+form+events+'</div>';
  }
  function staffExtra(){
    var d=D(); if(!d)return"";
    return '<section class="hrm48">'+offboardingPanel()+assetPanel()+'</section>';
  }
  function personalExtra(){
    var d=D(); if(!d||!d.me)return"";
    var mine=function(list){return (list||[]).filter(function(x){
      return String(x.staffId||x.assignedStaffId)===String(d.me.id);});};
    var contracts=mine(d.contracts), assets=mine(d.assets), ins=mine(d.insurance), off=mine(d.offboarding);
    if(!contracts.length&&!assets.length&&!ins.length&&!off.length)return"";
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>Hợp đồng / tài sản / BHXH của tôi</h3></div>'
      +'<div class="rows">'
      +contracts.map(function(c){return '<div class="row"><div class="r-main"><b>'+esc(c.kindLabel)+'</b><span>'
        +esc(c.startDate+" → "+(c.endDate||"không thời hạn"))+'</span></div>'+statusPill(c.status)+'</div>';}).join("")
      +assets.map(function(a){return '<div class="row"><div class="r-main"><b>'+esc(a.code+" · "+a.name)+'</b><span>'
        +esc(a.statusLabel)+'</span></div></div>';}).join("")
      +ins.map(function(x){return '<div class="row"><div class="r-main"><b>BHXH '+esc(x.insuranceNo||"")+'</b><span>'
        +esc("Mức đóng "+money(x.salaryBase))+'</span></div>'+statusPill(x.status)+'</div>';}).join("")
      +off.map(function(o){return '<div class="row"><div class="r-main"><b>Bàn giao nghỉ việc</b><span>'
        +esc(o.doneCount+"/"+o.totalCount+" mục · ngày cuối "+(o.lastWorkingDay||""))+'</span></div>'
        +statusPill(o.status)+'</div>';}).join("")
      +'</div></div></section>';
  }
  function wrap(name,extra){
    if(typeof CUSTOM==="undefined"||typeof CUSTOM[name]!=="function")return;
    var orig=CUSTOM[name];
    CUSTOM[name]=function(sc){if(window.__vtHrmLoad)window.__vtHrmLoad(false);return orig.apply(this,arguments)+extra();};
  }
  wrap("ktHrHome",alertsPanel);
  wrap("ktContract",contractPanel);
  wrap("ktStaff",staffExtra);
  wrap("ktSalary",function(){var d=D();return d?'<section class="hrm48">'+insurancePanel()+reportPanel()+'</section>':"";});
  wrap("account",personalExtra);
  document.addEventListener("submit",function(e){
    var form=e.target.closest&&e.target.closest("[data-hrm49-form]");
    if(!form)return;
    e.preventDefault();
    var kind=form.getAttribute("data-hrm49-form");
    if(kind==="contract")post({action:"contract-save",staffId:val(form,"staffId"),kind:val(form,"kind"),
      code:val(form,"code"),startDate:val(form,"startDate"),endDate:val(form,"endDate"),
      probationEnd:val(form,"probationEnd"),docUrl:val(form,"docUrl"),
      missingDocs:val(form,"missingDocs"),note:val(form,"note")},"Đã lập hợp đồng chờ duyệt");
    else if(kind==="offboarding")post({action:"offboarding-create",staffId:val(form,"staffId"),
      lastWorkingDay:val(form,"lastWorkingDay"),reason:val(form,"reason")},"Đã mở checklist bàn giao");
    else if(kind==="asset")post({action:"asset-save",code:val(form,"code"),name:val(form,"name"),
      category:val(form,"category"),serial:val(form,"serial"),
      purchaseValue:Number(val(form,"purchaseValue"))||0,note:val(form,"note")},"Đã thêm tài sản");
    else if(kind==="insurance")post({action:"insurance-event",staffId:val(form,"staffId"),
      kind:val(form,"kind"),insuranceNo:val(form,"insuranceNo"),
      salaryBase:val(form,"salaryBase")===""?null:Number(val(form,"salaryBase")),
      effectiveDate:val(form,"effectiveDate"),reason:val(form,"reason")},"Đã ghi BHXH");
    else if(kind==="insurance-config"){
      var body={action:"insurance-config",effectiveFrom:val(form,"effectiveFrom"),note:val(form,"note")};
      ["employeeRate","employerRate","bhytEmployeeRate","bhytEmployerRate","bhtnEmployeeRate","bhtnEmployerRate"]
        .forEach(function(k){body[k]=val(form,k)===""?null:Number(val(form,k));});
      post(body,"Đã lưu tỷ lệ BHXH");
    }else if(kind==="report"){
      if(!window.vitotApiFetch)return;
      window.vitotApiFetch("/api/legacy/hrm",{action:"report-export",report:val(form,"report"),
        dept:val(form,"dept"),from:val(form,"from"),to:val(form,"to"),status:val(form,"status")},
        {timeout:30000}).then(function(j){
          var blob=new Blob([j.csv||""],{type:"text/csv;charset=utf-8"});
          var a=document.createElement("a");
          a.href=URL.createObjectURL(blob);a.download=j.filename||"bao-cao-hrm.csv";
          document.body.appendChild(a);a.click();a.remove();
          setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
          if(typeof toast==="function")toast("ok","Đã xuất "+(j.rows||0)+" dòng CSV");
          if(window.__vtHrmLoad)window.__vtHrmLoad(true);
        }).catch(function(err){
          if(typeof toast==="function")toast("err",(err&&err.message)||"Chưa xuất được báo cáo");
        });
    }
  },true);
  document.addEventListener("click",function(e){
    var btn=e.target.closest&&e.target.closest("[data-hrm49-act]");
    if(!btn)return;
    e.preventDefault();
    var act=btn.getAttribute("data-hrm49-act"),id=Number(btn.getAttribute("data-id"));
    if(act==="contract-ok")post({action:"contract-decide",id:id,approve:true},"Đã duyệt hợp đồng");
    else if(act==="contract-no"){
      var r=window.prompt("Lý do từ chối duyệt hợp đồng:","");
      if(r)post({action:"contract-decide",id:id,approve:false,reason:r},"Đã từ chối duyệt hợp đồng");
    }else if(act==="off-item"){
      var done=btn.getAttribute("data-done")==="1";
      var note=window.prompt(done?"Ghi chú xác nhận bàn giao:":"Lý do mở lại mục bàn giao:","");
      if(note!==null)post({action:"offboarding-item",id:id,key:btn.getAttribute("data-key"),
        done:done,note:note||""},done?"Đã xác nhận bàn giao":"Đã mở lại mục bàn giao");
    }else if(act==="asset-assign"){
      var d=D(),list=(d?d.people:[]).filter(function(p){return p.active;});
      var pick=window.prompt("Nhập mã nhân viên nhận tài sản:\n"
        +list.slice(0,30).map(function(p){return p.employeeCode+" "+p.name;}).join("\n"),"");
      if(pick){
        var target=list.find(function(p){return p.employeeCode===pick.trim()||String(p.id)===pick.trim();});
        if(target)post({action:"asset-move",id:id,move:"assign",staffId:target.id},"Đã cấp phát tài sản");
        else if(typeof toast==="function")toast("err","Không tìm thấy mã nhân viên");
      }
    }else if(act==="asset-return")post({action:"asset-move",id:id,move:"return",note:""},"Đã thu hồi tài sản");
    else if(act==="asset-damaged"||act==="asset-lost"){
      var why=window.prompt(act==="asset-damaged"?"Tình trạng hỏng:":"Lý do mất tài sản:","");
      if(why)post({action:"asset-move",id:id,move:act==="asset-damaged"?"damaged":"lost",note:why},
        act==="asset-damaged"?"Đã ghi tài sản hỏng":"Đã ghi tài sản mất");
    }
  },true);
})();
