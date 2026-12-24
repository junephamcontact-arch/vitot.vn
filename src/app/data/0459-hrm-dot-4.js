"use strict";
/* HRM đợt 4 v2.221226.51: tuyển dụng/đào tạo/KPI/khen thưởng-kỷ luật/
   phúc lợi/tài sản nâng cao nối màn HCNS + Nhân sự + Tài khoản demo
   sẵn có. Cổng nhân viên chỉ xem của mình; chấm công không đụng. */
(function(){
  if(window.__vt51Hrm)return; window.__vt51Hrm=true;
  function D(){return window.__vtHrmData||null;}
  function F(){var d=D();return d&&d.phase4?d.phase4:null;}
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
  function tone(s){
    return ["approved","hired","finalized","done","pass","ok"].includes(s)?"green":
      ["pending_approval","pending","interview","offer","running","planned","self_review","manager_review"].includes(s)?"amber":
      ["rejected","withdrawn","fail","damaged","missing","mismatch","lost"].includes(s)?"red":"grey";
  }
  function btn(act,label,id,cls){
    return '<button type="button" class="btn '+(cls||"tinted")+' sm" data-hrm51-act="'+act+'" data-id="'+id+'">'+label+'</button>';
  }
  function dashboardPanel(){
    var d=D(),f=F(); if(!f)return"";
    var db=d.dashboard||{};
    var cards=[["Nhu cầu chờ duyệt",db.recruitNeedsPending||0],["Đang tuyển",db.recruitNeedsOpen||0],
      ["Ứng viên đang xử lí",db.candidatesActive||0],["Lớp đang mở",db.trainingClassesOpen||0],
      ["KPI chờ duyệt",db.kpiPending||0],["Khen thưởng/kỷ luật chờ",db.recognitionPending||0],
      ["Phúc lợi chờ duyệt",db.benefitRegsPending||0],["Bảo trì đến hạn",db.assetMaintenanceDue||0]];
    var alerts=(f.alerts||[]).slice(0,20).map(function(a){
      return '<div class="row"><div class="r-main"><b>'+esc(a.label)+'</b><span>'
        +esc([a.name,a.date].filter(Boolean).join(" · "))+'</span></div>'
        +pill(a.level==="red"?"Khẩn":"Chú ý",a.level==="red"?"red":"amber")+'</div>';
    }).join("");
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>HRM đợt 4</h3>'
      +pill((db.alerts4Red||0)+" cảnh báo khẩn",(db.alerts4Red||0)?"red":"green")+'</div>'
      +'<div class="hrm48-grid">'+cards.map(function(x){
        return '<div class="card"><span class="hrm48-muted">'+esc(x[0])+'</span><h3>'+esc(x[1])+'</h3></div>';
      }).join("")+'</div>'
      +(alerts?'<div class="rows">'+alerts+'</div>':'<p class="hrm48-muted">Chưa có cảnh báo tuyển dụng/đào tạo/KPI/phúc lợi/tài sản.</p>')
      +'</div></section>';
  }
  function recruitPanel(){
    var d=D(),f=F(); if(!f)return"";
    if(!d.canManage&&d.role!=="manager"&&d.role!=="director")return"";
    var canApprove=["system_admin","director","hr_admin"].includes(d.role);
    var needRows=f.needs.length?f.needs.map(function(n){
      var acts="";
      if(canApprove&&n.status==="pending_approval")
        acts+=btn("need-ok","Duyệt nhu cầu",n.id,"primary")+btn("need-no","Từ chối",n.id,"danger-tinted");
      if(d.canManage&&n.status==="approved")acts+=btn("need-close","Đóng tuyển",n.id,"gray");
      return '<tr><td><b>'+esc(n.code+" · "+n.position)+'</b><br><span class="hrm48-muted">'
        +esc(n.boPhan+" · cần "+n.quantity+" người"+(n.neededBy?" · trước "+n.neededBy:""))+'</span></td>'
        +'<td>'+pill(n.statusLabel,tone(n.status))+'<br><span class="hrm48-muted">'
        +esc("Đề xuất: "+n.requestedBy+(n.decidedBy?" · Duyệt: "+n.decidedBy:""))+'</span></td>'
        +'<td><div class="hrm48-actions">'+acts+'</div></td></tr>';
    }).join(""):'<tr><td colspan="3">Chưa có nhu cầu tuyển dụng.</td></tr>';
    var needForm=(d.canManage||d.role==="manager")
      ?'<form class="hrm48-form" data-hrm51-form="need">'
        +'<label>Vị trí<input name="position" required></label>'
        +'<label>Bộ phận<input name="boPhan" placeholder="HCNS, Sale, Kho…"></label>'
        +'<label>Số lượng<input type="number" name="quantity" min="1" value="1"></label>'
        +'<label>Cần trước<input type="date" name="neededBy"></label>'
        +'<label>Lý do<input name="reason"></label>'
        +'<button type="submit" class="btn primary">Đề xuất nhu cầu</button></form>':"";
    var openNeeds=f.needs.filter(function(n){return n.status==="approved";});
    var candForm=openNeeds.length&&(d.canManage||d.role==="manager")
      ?'<form class="hrm48-form" data-hrm51-form="candidate">'
        +'<label>Nhu cầu<select name="needId">'+openNeeds.map(function(n){
          return '<option value="'+n.id+'">'+esc(n.code+" · "+n.position+" · "+n.boPhan)+'</option>';}).join("")+'</select></label>'
        +'<label>Tên ứng viên<input name="name" required></label>'
        +'<label>Điện thoại<input name="phone"></label>'
        +'<label>Email<input name="email"></label>'
        +'<label>Nguồn<input name="source" placeholder="Giới thiệu, Facebook…"></label>'
        +'<button type="submit" class="btn primary">Thêm ứng viên</button></form>':"";
    var candRows=f.candidates.length?f.candidates.map(function(c){
      var acts="";
      if(!["hired","rejected","withdrawn"].includes(c.stage)){
        if(c.stage==="applied")acts+=btn("cand-screening","Sàng lọc",c.id);
        if(["applied","screening"].includes(c.stage))acts+=btn("cand-interview","Phỏng vấn",c.id);
        if(c.stage==="interview")acts+=btn("cand-offer","Đề nghị nhận việc",c.id,"primary");
        acts+=btn("cand-reject","Không phù hợp",c.id,"danger-tinted");
        if(d.canManage&&(c.stage==="offer"||c.stage==="interview"))
          acts+=btn("cand-hire","Tiếp nhận thành hồ sơ",c.id,"primary");
      }
      return '<tr><td><b>'+esc(c.name)+'</b><br><span class="hrm48-muted">'
        +esc([c.phone,c.email,c.source].filter(Boolean).join(" · "))+'</span></td>'
        +'<td>'+esc(c.needCode+" · "+c.position)+'<br><span class="hrm48-muted">'+esc(c.boPhan)+'</span></td>'
        +'<td>'+pill(c.stageLabel,tone(c.stage))
        +(c.employeeCode?'<br><span class="hrm48-muted">'+esc(c.employeeCode)+'</span>':"")+'</td>'
        +'<td><div class="hrm48-actions">'+acts+'</div></td></tr>';
    }).join(""):'<tr><td colspan="4">Chưa có ứng viên.</td></tr>';
    var activeCands=f.candidates.filter(function(c){return !["hired","rejected","withdrawn"].includes(c.stage);});
    var ivForm=activeCands.length&&(d.canManage||d.role==="manager")
      ?'<form class="hrm48-form" data-hrm51-form="interview">'
        +'<label>Ứng viên<select name="candidateId">'+activeCands.map(function(c){
          return '<option value="'+c.id+'">'+esc(c.name+" · "+c.position)+'</option>';}).join("")+'</select></label>'
        +'<label>Lịch phỏng vấn<input type="datetime-local" name="scheduledAt" required></label>'
        +'<label>Người phỏng vấn<input name="interviewer"></label>'
        +'<label>Vòng<input type="number" name="round" min="1" value="1"></label>'
        +'<button type="submit" class="btn primary">Xếp phỏng vấn</button></form>':"";
    var candName={}; f.candidates.forEach(function(c){candName[c.id]=c.name;});
    var ivRows=f.interviews.length?f.interviews.slice(0,30).map(function(iv){
      var acts=iv.result==="pending"
        ?btn("iv-pass","Đạt",iv.id,"primary")+btn("iv-fail","Không đạt",iv.id,"danger-tinted"):"";
      return '<div class="row"><div class="r-main"><b>'+esc((candName[iv.candidateId]||"Ứng viên")+" · vòng "+iv.round)
        +'</b><span>'+esc(iv.scheduledAt+" · "+(iv.interviewer||"")+(iv.score!=null?" · "+iv.score+" điểm":""))+'</span></div>'
        +pill(iv.result==="pass"?"Đạt":iv.result==="fail"?"Không đạt":"Chờ kết quả",tone(iv.result))
        +'<div class="hrm48-actions">'+acts+'</div></div>';
    }).join(""):'<p class="hrm48-muted">Chưa có lịch phỏng vấn.</p>';
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>Tuyển dụng: nhu cầu → duyệt → ứng viên → phỏng vấn → tiếp nhận</h3></div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Nhu cầu</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>'
      +needRows+'</tbody></table></div>'+needForm
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Ứng viên</th><th>Vị trí</th><th>Giai đoạn</th><th>Thao tác</th></tr></thead><tbody>'
      +candRows+'</tbody></table></div>'+candForm+ivForm+'<div class="rows">'+ivRows+'</div>'
      +'<p class="hrm48-muted">Tiếp nhận tạo đúng một hồ sơ gốc + mã nhân viên duy nhất, chưa cấp PIN tại bước này.</p></div></section>';
  }
  function trainingPanel(){
    var d=D(),f=F(); if(!f)return"";
    var canApprove=["system_admin","director","hr_admin"].includes(d.role);
    var planRows=f.plans.length?f.plans.map(function(p){
      var acts="";
      if(p.status==="draft"&&(d.canManage||d.role==="manager"))acts+=btn("plan-submit","Trình duyệt",p.id,"primary");
      if(canApprove&&p.status==="pending_approval")
        acts+=btn("plan-ok","Duyệt kế hoạch",p.id,"primary")+btn("plan-no","Trả lại",p.id,"danger-tinted");
      return '<tr><td><b>'+esc(p.code+" · "+p.title)+'</b><br><span class="hrm48-muted">'
        +esc([p.boPhan,p.fromDate+" → "+p.toDate].filter(Boolean).join(" · "))+'</span></td>'
        +'<td>'+pill(p.statusLabel,tone(p.status))+'</td>'
        +'<td><div class="hrm48-actions">'+acts+'</div></td></tr>';
    }).join(""):'<tr><td colspan="3">Chưa có kế hoạch đào tạo.</td></tr>';
    var planForm=(d.canManage||d.role==="manager")
      ?'<form class="hrm48-form" data-hrm51-form="plan">'
        +'<label>Kế hoạch<input name="title" required></label>'
        +'<label>Bộ phận<input name="boPhan" placeholder="Để trống = toàn công ty"></label>'
        +'<label>Từ ngày<input type="date" name="fromDate" value="'+today()+'"></label>'
        +'<label>Đến ngày<input type="date" name="toDate"></label>'
        +'<label>Mục tiêu<input name="objective"></label>'
        +'<button type="submit" class="btn primary">Lập + trình duyệt</button></form>':"";
    var classRows=f.classes.length?f.classes.map(function(c){
      var enrolled=f.enrollments.filter(function(e){return e.classId===c.id;});
      var acts="";
      if(d.canManage||d.role==="manager"){
        if(c.status==="planned")acts+=btn("class-running","Bắt đầu lớp",c.id,"primary");
        if(c.status==="running")acts+=btn("class-done","Kết thúc lớp",c.id,"gray");
      }
      return '<tr><td><b>'+esc(c.code+" · "+c.title)+'</b><br><span class="hrm48-muted">'
        +esc([c.trainer,c.location,c.startDate+" → "+c.endDate].filter(Boolean).join(" · "))+'</span></td>'
        +'<td>'+pill(c.statusLabel,tone(c.status))+'<br><span class="hrm48-muted">'
        +esc(enrolled.length+" học viên"+(c.capacity?"/"+c.capacity:"")
          +(c.passScore!=null?" · đạt từ "+c.passScore:""))+'</span></td>'
        +'<td><div class="hrm48-actions">'+acts+'</div></td></tr>';
    }).join(""):'<tr><td colspan="3">Chưa có lớp đào tạo.</td></tr>';
    var approvedPlans=f.plans.filter(function(p){return ["approved","running"].includes(p.status);});
    var classForm=(d.canManage||d.role==="manager")
      ?'<form class="hrm48-form" data-hrm51-form="class">'
        +'<label>Kế hoạch<select name="planId"><option value="">Không gắn kế hoạch</option>'
        +approvedPlans.map(function(p){return '<option value="'+p.id+'">'+esc(p.code+" · "+p.title)+'</option>';}).join("")+'</select></label>'
        +'<label>Tên lớp<input name="title" required></label>'
        +'<label>Giảng viên<input name="trainer"></label>'
        +'<label>Địa điểm<input name="location"></label>'
        +'<label>Bắt đầu<input type="date" name="startDate" value="'+today()+'"></label>'
        +'<label>Kết thúc<input type="date" name="endDate"></label>'
        +'<label>Sĩ số<input type="number" name="capacity" min="0" value="0"></label>'
        +'<label>Điểm đạt<input type="number" name="passScore" step="0.5" placeholder="Chưa chốt để trống"></label>'
        +'<button type="submit" class="btn primary">Mở lớp</button></form>':"";
    var openClasses=f.classes.filter(function(c){return ["planned","running"].includes(c.status);});
    var enrollForm=openClasses.length
      ?'<form class="hrm48-form" data-hrm51-form="enroll">'
        +'<label>Lớp<select name="classId">'+openClasses.map(function(c){
          return '<option value="'+c.id+'">'+esc(c.code+" · "+c.title)+'</option>';}).join("")+'</select></label>'
        +(d.canManage||d.role==="manager"
          ?'<label>Học viên<select name="staffId">'+peopleOptions()+'</select></label>'
          :'<input type="hidden" name="staffId" value="'+esc(d.me?d.me.id:"")+'">')
        +'<button type="submit" class="btn tinted">Đăng ký học</button></form>':"";
    var className={}; f.classes.forEach(function(c){className[c.id]=c.code+" · "+c.title;});
    var enrRows=f.enrollments.length?f.enrollments.slice(0,50).map(function(e){
      var acts="";
      if(d.canManage||d.role==="manager"){
        acts+='<button type="button" class="btn tinted sm" data-hrm51-act="att-present" data-id="'+e.classId+'" data-staff="'+esc(e.staffId)+'">Có mặt</button>'
          +'<button type="button" class="btn gray sm" data-hrm51-act="att-absent" data-id="'+e.classId+'" data-staff="'+esc(e.staffId)+'">Vắng</button>'
          +'<button type="button" class="btn primary sm" data-hrm51-act="att-score" data-id="'+e.classId+'" data-staff="'+esc(e.staffId)+'">Nhập điểm</button>';
      }
      return '<tr><td><b>'+esc(e.employeeCode+" · "+e.name)+'</b><br><span class="hrm48-muted">'+esc(e.boPhan)+'</span></td>'
        +'<td>'+esc(className[e.classId]||"")+'</td>'
        +'<td>'+pill(e.attendanceStatus==="present"?"Có mặt":e.attendanceStatus==="absent"?"Vắng":
            e.attendanceStatus==="excused"?"Vắng có phép":"Đã đăng ký",
            e.attendanceStatus==="present"?"green":e.attendanceStatus==="absent"?"red":"grey")
        +(e.score!=null?'<br><span class="hrm48-muted">'+esc(e.score+" điểm")+'</span>':"")+'</td>'
        +'<td>'+pill(e.result==="pass"?"Đạt":e.result==="fail"?"Chưa đạt":"Chờ kết quả",tone(e.result))+'</td>'
        +'<td><div class="hrm48-actions">'+acts+'</div></td></tr>';
    }).join(""):'<tr><td colspan="5">Chưa có học viên đăng ký.</td></tr>';
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>Đào tạo: kế hoạch → lớp → điểm danh → kết quả</h3></div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Kế hoạch</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>'
      +planRows+'</tbody></table></div>'+planForm
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Lớp</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>'
      +classRows+'</tbody></table></div>'+classForm+enrollForm
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Học viên</th><th>Lớp</th><th>Điểm danh</th><th>Kết quả</th><th>Thao tác</th></tr></thead><tbody>'
      +enrRows+'</tbody></table></div></div></section>';
  }
  function kpiPanel(){
    var d=D(),f=F(); if(!f)return"";
    var rows=f.kpiGoals.length?f.kpiGoals.map(function(g){
      var own=d.me&&String(g.staffId)===String(d.me.id);
      var acts="";
      if(["draft","rejected"].includes(g.status)&&(own||d.canManage||d.role==="manager"))
        acts+=btn("kpi-submit","Trình duyệt KPI",g.id,"primary");
      if(g.status==="pending_approval"&&!own&&(d.canManage||d.role==="manager"||d.role==="director"))
        acts+=btn("kpi-ok","Duyệt KPI",g.id,"primary")+btn("kpi-no","Từ chối",g.id,"danger-tinted");
      if(["approved","self_review","manager_review"].includes(g.status)){
        if(own||d.canManage||d.role==="manager")acts+=btn("kpi-actual","Nhập kết quả",g.id);
        if(own)acts+=btn("kpi-self","Tự đánh giá",g.id);
        if(!own&&(d.canManage||d.role==="manager"))acts+=btn("kpi-mgr","Quản lí đánh giá",g.id);
        if(d.canManage||d.role==="director")acts+=btn("kpi-final","Chốt đánh giá",g.id,"primary");
      }
      var items=g.items.map(function(it){
        return esc(it.name+": "+(it.actualValue==null?"—":it.actualValue)+"/"+it.targetValue+" "+it.unit
          +(it.achievement!=null?" ("+Math.round(it.achievement)+"%)":"")
          +(it.weight?" · trọng số "+it.weight:""));
      }).join("<br>");
      return '<tr><td><b>'+esc(g.employeeCode+" · "+g.name)+'</b><br><span class="hrm48-muted">'
        +esc(g.boPhan+" · kỳ "+g.periodLabel)+'</span></td>'
        +'<td>'+items+'</td>'
        +'<td>'+pill(g.statusLabel,tone(g.status))
        +'<br><span class="hrm48-muted">'+esc("Tính: "+(g.computedScore==null?"—":g.computedScore)
          +" · Tự: "+(g.selfScore==null?"—":g.selfScore)
          +" · Quản lí: "+(g.managerScore==null?"—":g.managerScore)
          +" · Chốt: "+(g.finalScore==null?"—":g.finalScore))+'</span></td>'
        +'<td><div class="hrm48-actions">'+acts+'</div></td></tr>';
    }).join(""):'<tr><td colspan="4">Chưa có mục tiêu KPI.</td></tr>';
    var form='<form class="hrm48-form" data-hrm51-form="kpi">'
      +(d.canManage||d.role==="manager"
        ?'<label>Nhân viên<select name="staffId">'+peopleOptions()+'</select></label>'
        :'<input type="hidden" name="staffId" value="'+esc(d.me?d.me.id:"")+'">')
      +'<label>Kỳ<input name="periodLabel" value="'+today().slice(0,7)+'"></label>'
      +'<label>Từ ngày<input type="date" name="fromDate"></label>'
      +'<label>Đến ngày<input type="date" name="toDate"></label>'
      +'<label>Chỉ tiêu (mỗi dòng: tên | mục tiêu | đơn vị | trọng số)<textarea name="items" rows="3" placeholder="Doanh thu | 100 | triệu | 60"></textarea></label>'
      +'<button type="submit" class="btn primary">Lập mục tiêu KPI</button></form>';
    return '<div class="panel"><div class="panel-head"><h3>KPI: mục tiêu → chỉ tiêu → duyệt → đánh giá</h3></div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Nhân viên</th><th>Chỉ tiêu</th><th>Đánh giá</th><th>Thao tác</th></tr></thead><tbody>'
      +rows+'</tbody></table></div>'+form+'</div>';
  }
  function recognitionPanel(){
    var d=D(),f=F(); if(!f)return"";
    var canApprove=["system_admin","director","hr_admin"].includes(d.role);
    var rows=f.recognition.length?f.recognition.map(function(r){
      var acts=canApprove&&r.status==="pending_approval"
        ?btn("rec-ok","Duyệt",r.id,"primary")+btn("rec-no","Từ chối",r.id,"danger-tinted"):"";
      return '<tr><td><b>'+esc(r.employeeCode+" · "+r.name)+'</b><br><span class="hrm48-muted">'+esc(r.boPhan)+'</span></td>'
        +'<td>'+pill(r.kindLabel,r.kind==="discipline"?"red":"green")+' <b>'+esc(r.title)+'</b>'
        +'<br><span class="hrm48-muted">'+esc(r.reason+(r.amount?" · "+money(r.amount):""))+'</span></td>'
        +'<td>'+pill(r.statusLabel,tone(r.status))+'<br><span class="hrm48-muted">'
        +esc("Lập: "+r.createdBy+(r.decidedBy?" · Duyệt: "+r.decidedBy:""))+'</span></td>'
        +'<td><div class="hrm48-actions">'+acts+'</div></td></tr>';
    }).join(""):'<tr><td colspan="4">Chưa có hồ sơ khen thưởng/kỷ luật.</td></tr>';
    var form=(d.canManage||d.role==="manager")
      ?'<form class="hrm48-form" data-hrm51-form="recognition">'
        +'<label>Nhân viên<select name="staffId">'+peopleOptions()+'</select></label>'
        +'<label>Loại<select name="kind"><option value="reward">Khen thưởng</option><option value="discipline">Kỷ luật</option></select></label>'
        +'<label>Tiêu đề<input name="title" required></label>'
        +'<label>Lý do<input name="reason" required></label>'
        +'<label>Số tiền<input type="number" name="amount" min="0" step="1000"></label>'
        +'<label>Hiệu lực<input type="date" name="effectiveDate" value="'+today()+'"></label>'
        +'<button type="submit" class="btn primary">Lập hồ sơ chờ duyệt</button></form>':"";
    return '<div class="panel"><div class="panel-head"><h3>Khen thưởng / kỷ luật</h3></div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Nhân viên</th><th>Hồ sơ</th><th>Duyệt</th><th>Thao tác</th></tr></thead><tbody>'
      +rows+'</tbody></table></div>'+form+'</div>';
  }
  function benefitPanel(){
    var d=D(),f=F(); if(!f)return"";
    var benName={}; f.benefits.forEach(function(b){benName[b.id]=b.name;});
    var rows=f.benefits.length?f.benefits.map(function(b){
      var regs=f.benefitRegs.filter(function(r){return r.benefitId===b.id&&["pending","approved"].includes(r.status);});
      var mine=d.me&&regs.some(function(r){return String(r.staffId)===String(d.me.id);});
      return '<tr><td><b>'+esc(b.code+" · "+b.name)+'</b><br><span class="hrm48-muted">'
        +esc([b.description,b.eligibility].filter(Boolean).join(" · "))+'</span></td>'
        +'<td>'+money(b.valueAmount)+'<br><span class="hrm48-muted">'
        +esc(regs.length+" đăng ký"+(b.capacity?"/"+b.capacity+" suất":"")
          +(b.registerTo?" · đóng "+b.registerTo:""))+'</span></td>'
        +'<td>'+pill(b.active?"Đang mở":"Đã ngừng",b.active?"green":"grey")+'</td>'
        +'<td>'+(b.active&&!mine?btn("ben-register","Đăng ký",b.id,"primary")
          :mine?pill("Đã đăng ký","amber"):"")+'</td></tr>';
    }).join(""):'<tr><td colspan="4">Chưa cấu hình phúc lợi.</td></tr>';
    var form=d.canManage
      ?'<form class="hrm48-form" data-hrm51-form="benefit">'
        +'<label>Tên phúc lợi<input name="name" required></label>'
        +'<label>Mô tả<input name="description"></label>'
        +'<label>Điều kiện<input name="eligibility"></label>'
        +'<label>Giá trị<input type="number" name="valueAmount" min="0" step="1000"></label>'
        +'<label>Suất<input type="number" name="capacity" min="0" value="0"></label>'
        +'<label>Mở đăng ký<input type="date" name="registerFrom"></label>'
        +'<label>Đóng đăng ký<input type="date" name="registerTo"></label>'
        +'<button type="submit" class="btn primary">Cấu hình phúc lợi</button></form>':"";
    var regRows=f.benefitRegs.length?f.benefitRegs.slice(0,50).map(function(r){
      var acts="";
      if(r.status==="pending"&&(d.canManage||d.role==="director"))
        acts+=btn("ben-ok","Duyệt",r.id,"primary")+btn("ben-no","Từ chối",r.id,"danger-tinted");
      if(r.status==="pending"&&d.me&&String(r.staffId)===String(d.me.id))
        acts+=btn("ben-cancel","Hủy đăng ký",r.id,"gray");
      return '<div class="row"><div class="r-main"><b>'+esc(r.employeeCode+" · "+r.name+" — "+(benName[r.benefitId]||"Phúc lợi"))
        +'</b><span>'+esc(r.boPhan+(r.decidedBy?" · Duyệt: "+r.decidedBy:""))+'</span></div>'
        +pill(r.statusLabel,tone(r.status))+'<div class="hrm48-actions">'+acts+'</div></div>';
    }).join(""):'<p class="hrm48-muted">Chưa có đăng ký phúc lợi.</p>';
    return '<div class="panel"><div class="panel-head"><h3>Phúc lợi: cấu hình → đăng ký → duyệt</h3></div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Phúc lợi</th><th>Giá trị/suất</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>'
      +rows+'</tbody></table></div>'+form+'<div class="rows">'+regRows+'</div></div>';
  }
  function assetAdvancedPanel(){
    var d=D(),f=F(); if(!f)return"";
    var canEdit=d.canManage||d.role==="accountant";
    var rows=f.assetsAdvanced.length?f.assetsAdvanced.map(function(a){
      var acts="";
      if(canEdit){
        acts+=btn("asset-maint","Lên lịch bảo trì",a.id)+btn("asset-check","Kiểm kê",a.id)
          +btn("asset-advanced","Vị trí/bảo hành",a.id,"gray");
      }
      return '<tr><td><b>'+esc(a.code+" · "+a.name)+'</b><br><span class="hrm48-muted">'
        +esc([a.location,a.assignedName].filter(Boolean).join(" · ")||"Trong kho")+'</span></td>'
        +'<td>'+pill(a.maintenanceState==="overdue"?"Quá hạn bảo trì":a.maintenanceState==="due_soon"?"Sắp bảo trì":"Bảo trì ổn",
            a.maintenanceState==="overdue"?"red":a.maintenanceState==="due_soon"?"amber":"green")
        +'<br><span class="hrm48-muted">'+esc(a.nextMaintenance||"Chưa hẹn bảo trì")+'</span></td>'
        +'<td>'+esc(a.warrantyEnd||"—")+(a.warrantyDaysLeft!=null&&a.warrantyDaysLeft>=0
          ?'<br><span class="hrm48-muted">còn '+a.warrantyDaysLeft+' ngày</span>':"")+'</td>'
        +'<td>'+pill(a.checkStatus?("Kiểm kê: "+a.checkStatus):"Chưa kiểm kê",tone(a.checkStatus||"pending"))
        +'<br><span class="hrm48-muted">'+esc(a.lastCheckedAt||"")+'</span></td>'
        +'<td><div class="hrm48-actions">'+acts+'</div></td></tr>';
    }).join(""):'<tr><td colspan="5">Chưa có tài sản.</td></tr>';
    var maintRows=f.maintenance.length?f.maintenance.slice(0,30).map(function(m){
      return '<div class="row"><div class="r-main"><b>'+esc(m.assetCode+" · "+m.kind)+'</b><span>'
        +esc(m.scheduledDate+(m.vendor?" · "+m.vendor:"")+(m.cost?" · "+money(m.cost):""))+'</span></div>'
        +pill(m.status==="done"?"Đã bảo trì":m.status==="cancelled"?"Đã hủy":"Kế hoạch",tone(m.status))
        +(canEdit&&m.status==="planned"?btn("maint-done","Hoàn thành",m.id,"primary"):"")+'</div>';
    }).join(""):'<p class="hrm48-muted">Chưa có lịch bảo trì.</p>';
    var checkRows=f.assetChecks.length?f.assetChecks.slice(0,20).map(function(c){
      return '<div class="row"><div class="r-main"><b>'+esc(c.assetCode+" · kiểm kê "+c.result)+'</b><span>'
        +esc(c.checkDate+" · "+(c.location||"")+" · "+c.actor+(c.note?" · "+c.note:""))+'</span></div></div>';
    }).join(""):"";
    return '<div class="panel"><div class="panel-head"><h3>Tài sản nâng cao: bảo trì / kiểm kê / bảo hành</h3></div>'
      +'<div class="hrm48-scroll"><table class="hrm48-table"><thead><tr><th>Tài sản</th><th>Bảo trì</th><th>Bảo hành</th><th>Kiểm kê</th><th>Thao tác</th></tr></thead><tbody>'
      +rows+'</tbody></table></div><div class="rows">'+maintRows+checkRows+'</div></div>';
  }
  function staffPanel(){
    var f=F(); if(!f)return"";
    return '<section class="hrm48">'+kpiPanel()+recognitionPanel()+benefitPanel()+assetAdvancedPanel()+'</section>';
  }
  function myPanel(){
    var d=D(),f=F(); if(!f||!d.me)return"";
    var mine=function(list,key){return (list||[]).filter(function(x){
      return String(x[key||"staffId"])===String(d.me.id);});};
    var training=mine(f.enrollments), kpi=mine(f.kpiGoals), rec=mine(f.recognition),
      regs=mine(f.benefitRegs), assets=mine(f.assetsAdvanced,"assignedStaffId");
    var className={}; f.classes.forEach(function(c){className[c.id]=c.title;});
    var benName={}; f.benefits.forEach(function(b){benName[b.id]=b.name;});
    var rows=[]
      .concat(training.map(function(e){return '<div class="row"><div class="r-main"><b>Đào tạo: '
        +esc(className[e.classId]||"")+'</b><span>'+esc(e.attendanceStatus
        +(e.score!=null?" · "+e.score+" điểm":""))+'</span></div>'
        +pill(e.result==="pass"?"Đạt":e.result==="fail"?"Chưa đạt":"Chờ kết quả",tone(e.result))+'</div>';}))
      .concat(kpi.map(function(g){return '<div class="row"><div class="r-main"><b>KPI '+esc(g.periodLabel)
        +'</b><span>'+esc("Tính: "+(g.computedScore==null?"—":g.computedScore)
        +" · Chốt: "+(g.finalScore==null?"—":g.finalScore))+'</span></div>'
        +pill(g.statusLabel,tone(g.status))+'</div>';}))
      .concat(rec.map(function(r){return '<div class="row"><div class="r-main"><b>'+esc(r.kindLabel+": "+r.title)
        +'</b><span>'+esc(r.reason+(r.amount?" · "+money(r.amount):""))+'</span></div>'
        +pill(r.statusLabel,tone(r.status))+'</div>';}))
      .concat(regs.map(function(r){return '<div class="row"><div class="r-main"><b>Phúc lợi: '
        +esc(benName[r.benefitId]||"")+'</b><span>'+esc(r.createdAt||"")+'</span></div>'
        +pill(r.statusLabel,tone(r.status))+'</div>';}))
      .concat(assets.map(function(a){return '<div class="row"><div class="r-main"><b>Tài sản: '
        +esc(a.code+" · "+a.name)+'</b><span>'+esc(a.nextMaintenance?"Bảo trì "+a.nextMaintenance:"")
        +'</span></div>'+pill(a.maintenanceState==="overdue"?"Quá hạn bảo trì":"Đang giữ",
        a.maintenanceState==="overdue"?"red":"grey")+'</div>';}))
      .join("");
    return '<section class="hrm48"><div class="panel"><div class="panel-head"><h3>Đào tạo / KPI / khen thưởng / phúc lợi của tôi</h3></div>'
      +(rows?'<div class="rows">'+rows+'</div>':'<p class="hrm48-muted">Chưa có đào tạo/KPI/khen thưởng/phúc lợi của bạn.</p>')
      +'</div>'+benefitPanel()+'</section>';
  }
  function wrap(name,extra){
    if(typeof CUSTOM==="undefined"||typeof CUSTOM[name]!=="function")return;
    var orig=CUSTOM[name];
    CUSTOM[name]=function(sc){if(window.__vtHrmLoad)window.__vtHrmLoad(false);return orig.apply(this,arguments)+extra();};
  }
  wrap("ktHrHome",function(){return dashboardPanel()+recruitPanel()+trainingPanel();});
  wrap("ktStaff",staffPanel);
  wrap("account",myPanel);
  document.addEventListener("submit",function(e){
    var form=e.target.closest&&e.target.closest("[data-hrm51-form]");
    if(!form)return;
    e.preventDefault();
    var kind=form.getAttribute("data-hrm51-form");
    if(kind==="need")post({action:"recruit-need-create",position:val(form,"position"),
      boPhan:val(form,"boPhan"),quantity:Number(val(form,"quantity"))||1,
      neededBy:val(form,"neededBy"),reason:val(form,"reason")},"Đã đề xuất nhu cầu tuyển dụng");
    else if(kind==="candidate")post({action:"candidate-create",needId:Number(val(form,"needId")),
      name:val(form,"name"),phone:val(form,"phone"),email:val(form,"email"),
      source:val(form,"source")},"Đã thêm ứng viên");
    else if(kind==="interview")post({action:"interview-create",
      candidateId:Number(val(form,"candidateId")),scheduledAt:val(form,"scheduledAt").replace("T"," "),
      interviewer:val(form,"interviewer"),round:Number(val(form,"round"))||1},"Đã xếp lịch phỏng vấn");
    else if(kind==="plan")post({action:"training-plan-save",title:val(form,"title"),
      boPhan:val(form,"boPhan"),fromDate:val(form,"fromDate"),toDate:val(form,"toDate"),
      objective:val(form,"objective"),submit:true},"Đã lập và trình duyệt kế hoạch đào tạo");
    else if(kind==="class")post({action:"training-class-save",
      planId:val(form,"planId")?Number(val(form,"planId")):null,title:val(form,"title"),
      trainer:val(form,"trainer"),location:val(form,"location"),startDate:val(form,"startDate"),
      endDate:val(form,"endDate"),capacity:Number(val(form,"capacity"))||0,
      passScore:val(form,"passScore")===""?null:Number(val(form,"passScore"))},"Đã mở lớp đào tạo");
    else if(kind==="enroll")post({action:"training-enroll",classId:Number(val(form,"classId")),
      staffId:val(form,"staffId")},"Đã đăng ký học");
    else if(kind==="kpi"){
      var items=val(form,"items").split(/\n/).map(function(line){
        var p=line.split("|").map(function(x){return x.trim();});
        return {name:p[0]||"",targetValue:Number(p[1])||0,unit:p[2]||"",weight:Number(p[3])||0};
      }).filter(function(x){return x.name;});
      post({action:"kpi-goal-save",staffId:val(form,"staffId"),periodLabel:val(form,"periodLabel"),
        fromDate:val(form,"fromDate"),toDate:val(form,"toDate"),items:items},"Đã lập mục tiêu KPI");
    }
    else if(kind==="recognition")post({action:"recognition-create",staffId:val(form,"staffId"),
      kind:val(form,"kind"),title:val(form,"title"),reason:val(form,"reason"),
      amount:Number(val(form,"amount"))||0,effectiveDate:val(form,"effectiveDate")},
      "Đã lập hồ sơ chờ duyệt");
    else if(kind==="benefit")post({action:"benefit-save",name:val(form,"name"),
      description:val(form,"description"),eligibility:val(form,"eligibility"),
      valueAmount:Number(val(form,"valueAmount"))||0,capacity:Number(val(form,"capacity"))||0,
      registerFrom:val(form,"registerFrom"),registerTo:val(form,"registerTo")},
      "Đã cấu hình phúc lợi");
  },true);
  document.addEventListener("click",function(e){
    var btnEl=e.target.closest&&e.target.closest("[data-hrm51-act]");
    if(!btnEl)return;
    e.preventDefault();
    var act=btnEl.getAttribute("data-hrm51-act"),id=Number(btnEl.getAttribute("data-id"));
    var staffId=btnEl.getAttribute("data-staff")||"";
    function ask(label){var r=window.prompt(label,"");return r;}
    if(act==="need-ok")post({action:"recruit-need-decide",id:id,approve:true},"Đã duyệt nhu cầu tuyển dụng");
    else if(act==="need-no"){var r1=ask("Lý do từ chối nhu cầu:");if(r1)post({action:"recruit-need-decide",id:id,approve:false,reason:r1},"Đã từ chối nhu cầu");}
    else if(act==="need-close")post({action:"recruit-need-close",id:id},"Đã đóng tuyển");
    else if(act==="cand-screening")post({action:"candidate-stage",id:id,stage:"screening"},"Đã chuyển sàng lọc CV");
    else if(act==="cand-interview")post({action:"candidate-stage",id:id,stage:"interview"},"Đã chuyển phỏng vấn");
    else if(act==="cand-offer")post({action:"candidate-stage",id:id,stage:"offer"},"Đã đề nghị nhận việc");
    else if(act==="cand-reject"){var r2=ask("Lý do không phù hợp:");if(r2)post({action:"candidate-stage",id:id,stage:"rejected",reason:r2},"Đã loại ứng viên");}
    else if(act==="cand-hire"){
      if(window.confirm("Tiếp nhận ứng viên thành hồ sơ nhân viên? Hồ sơ gốc mới, chưa cấp PIN."))
        post({action:"candidate-hire",id:id},"Đã tiếp nhận thành hồ sơ nhân viên");
    }
    else if(act==="iv-pass")post({action:"interview-result",id:id,result:"pass"},"Đã ghi phỏng vấn đạt");
    else if(act==="iv-fail")post({action:"interview-result",id:id,result:"fail"},"Đã ghi phỏng vấn không đạt");
    else if(act==="plan-submit")post({action:"training-plan-decide",id:id,submit:true},"Đã trình duyệt kế hoạch");
    else if(act==="plan-ok")post({action:"training-plan-decide",id:id,approve:true},"Đã duyệt kế hoạch đào tạo");
    else if(act==="plan-no"){var r3=ask("Lý do trả lại kế hoạch:");if(r3)post({action:"training-plan-decide",id:id,approve:false,reason:r3},"Đã trả lại kế hoạch");}
    else if(act==="class-running")post({action:"training-class-status",id:id,status:"running"},"Lớp đang học");
    else if(act==="class-done")post({action:"training-class-status",id:id,status:"done"},"Lớp đã kết thúc");
    else if(act==="att-present")post({action:"training-attendance",classId:id,staffId:staffId,attendanceStatus:"present"},"Đã điểm danh có mặt");
    else if(act==="att-absent")post({action:"training-attendance",classId:id,staffId:staffId,attendanceStatus:"absent"},"Đã điểm danh vắng");
    else if(act==="att-score"){var sc=ask("Điểm kết quả:");if(sc!==null&&sc!=="")post({action:"training-attendance",classId:id,staffId:staffId,attendanceStatus:"present",score:Number(sc)},"Đã ghi điểm đào tạo");}
    else if(act==="kpi-submit")post({action:"kpi-submit",id:id},"Đã trình duyệt KPI");
    else if(act==="kpi-ok")post({action:"kpi-decide",id:id,approve:true},"Đã duyệt mục tiêu KPI");
    else if(act==="kpi-no"){var r4=ask("Lý do từ chối KPI:");if(r4)post({action:"kpi-decide",id:id,approve:false,reason:r4},"Đã từ chối KPI");}
    else if(act==="kpi-actual"){
      var f=F(),g=f&&f.kpiGoals.find(function(x){return x.id===id;});
      if(!g)return;
      var items=g.items.map(function(it){
        var v=window.prompt(it.name+" — kết quả thực tế (mục tiêu "+it.targetValue+" "+it.unit+"):",it.actualValue==null?"":it.actualValue);
        return {id:it.id,actualValue:v===""||v===null?null:Number(v)};
      });
      post({action:"kpi-actual",id:id,items:items},"Đã cập nhật kết quả KPI");
    }
    else if(act==="kpi-self"){var s1=ask("Điểm tự đánh giá:");if(s1!==null)post({action:"kpi-self-review",id:id,score:s1===""?null:Number(s1),comment:""},"Đã tự đánh giá KPI");}
    else if(act==="kpi-mgr"){var s2=ask("Điểm quản lí đánh giá:");if(s2!==null)post({action:"kpi-manager-review",id:id,score:s2===""?null:Number(s2),comment:""},"Đã đánh giá KPI");}
    else if(act==="kpi-final")post({action:"kpi-finalize",id:id},"Đã chốt đánh giá KPI");
    else if(act==="rec-ok")post({action:"recognition-decide",id:id,approve:true},"Đã duyệt hồ sơ");
    else if(act==="rec-no"){var r5=ask("Lý do từ chối hồ sơ:");if(r5)post({action:"recognition-decide",id:id,approve:false,reason:r5},"Đã từ chối hồ sơ");}
    else if(act==="ben-register")post({action:"benefit-register",benefitId:id},"Đã đăng ký phúc lợi, chờ duyệt");
    else if(act==="ben-ok")post({action:"benefit-decide",id:id,approve:true},"Đã duyệt phúc lợi");
    else if(act==="ben-no"){var r6=ask("Lý do từ chối phúc lợi:");if(r6)post({action:"benefit-decide",id:id,approve:false,reason:r6},"Đã từ chối phúc lợi");}
    else if(act==="ben-cancel")post({action:"benefit-cancel",id:id},"Đã hủy đăng ký phúc lợi");
    else if(act==="asset-maint"){var d1=ask("Ngày bảo trì (YYYY-MM-DD):");if(d1)post({action:"asset-maint-create",assetId:id,scheduledDate:d1,kind:"maintenance"},"Đã lên lịch bảo trì");}
    else if(act==="maint-done")post({action:"asset-maint-done",id:id},"Đã hoàn thành bảo trì");
    else if(act==="asset-check"){
      var res=ask("Kết quả kiểm kê: ok / damaged / missing / mismatch");
      if(res){var note=res==="ok"?"":ask("Ghi chú kiểm kê:");if(res==="ok"||note)post({action:"asset-check-create",assetId:id,result:res,note:note||""},"Đã kiểm kê tài sản");}
    }
    else if(act==="asset-advanced"){
      var loc=ask("Vị trí tài sản:");if(loc===null)return;
      var war=ask("Hết bảo hành (YYYY-MM-DD, để trống nếu chưa rõ):");if(war===null)return;
      var nxt=ask("Bảo trì tiếp theo (YYYY-MM-DD, để trống nếu chưa hẹn):");if(nxt===null)return;
      post({action:"asset-advanced-save",assetId:id,location:loc,warrantyEnd:war,nextMaintenance:nxt},"Đã cập nhật tài sản");
    }
  },true);
})();
