"use strict";
function payParseMoney(v){
  var digits=String(v==null?"":v).replace(/\D/g,"");
  return digits?Number(digits):null;
}
function payClosePeriod(){
  if(!payCanEdit()){
    toast("err","Chỉ HCNS/Admin chốt lương kỳ được");
    return;
  }
  if(state.ktPayroll.locked){
    toast("err","Lương kỳ 12/2026 đã chốt rồi"); return;
  }
  /* Chốt kỳ: khóa (1) theo Lương cơ bản ở Nhân sự lúc chốt */
  state.ktSalary.forEach(function(x){
    var person=state.ktRoster.filter(function(p){
      return p.name===x.name&&p.dept===x.dept; })[0];
    if(person) x.base=wcBaseSalary(person);
  });
  var net=state.ktSalary.reduce(function(t,x){
    return t+payNetOf(x); },0);
  var conPhat=state.ktSalary.filter(function(x){
    return payFineOf(x)>0; }).map(function(x){
      return x.name+" "+fmtMoney(payFineOf(x));
    }).join(", ");
  var by=payActorLabel();
  openModal("Chốt lương kỳ 12/2026",
    "Bảng lương "+state.ktSalary.length+" người"
    +" · (13) TỔNG TIỀN "+fmtMoney(net)
    +(conPhat?" · còn (11) phạt chưa nộp: "+conPhat
      :" · không còn phạt chưa nộp")
    +" · chốt xong khóa sửa lương và cấu hình",
    "","Chốt lương kỳ",function(){
      state.ktPayroll.locked=true;
      state.ktPayroll.lockedBy=by;
      state.ktPayroll.lockedAt=nowTime()+" hôm nay";
      state.ktPayroll.history.push({act:"chot",by:by,
        at:state.ktPayroll.lockedAt,net:net});
      closeModal();
      pushActivity(DEPTS[state.dept].user,
        "Chốt lương kỳ 12/2026",
        state.ktSalary.length+" người · (13) TỔNG TIỀN "
        +fmtMoney(net)+" · chốt bởi "+by);
      toast("ok","Đã chốt lương kỳ 12/2026 · "
        +fmtMoney(net)+" · khóa sửa");
      renderPreservingScroll();
    });
}
function payReopenPeriod(){
  if(!payCanEdit()){
    toast("err","Mở lại lương kỳ chỉ Admin/HCNS");
    return;
  }
  if(!state.ktPayroll.locked){
    toast("ok","Lương kỳ 12/2026 chưa chốt"); return;
  }
  var by=payActorLabel();
  openModal("Mở lại lương kỳ 12/2026",
    "Đã chốt bởi "+state.ktPayroll.lockedBy
    +(state.ktPayroll.lockedAt
      ?" · "+state.ktPayroll.lockedAt:"")
    +" · mở lại để sửa lương/cấu hình, cần ghi lý do",
    fieldHTML(["reason","Lý do mở lại (cần nhập)",
      "textarea","","Nhập lý do cụ thể",1]),
    "Mở lại lương kỳ",function(){
      var v=readForm([["reason","Lý do","textarea",
        "","",1]]);
      if(!v||!v.reason.trim()){
        toast("err","Chưa nhập lý do mở lại lương kỳ");
        return;
      }
      state.ktPayroll.locked=false;
      state.ktPayroll.reopenedBy=by;
      state.ktPayroll.reopenedAt=nowTime()+" hôm nay";
      state.ktPayroll.reopenReason=v.reason.trim();
      state.ktPayroll.history.push({act:"mo-lai",by:by,
        at:state.ktPayroll.reopenedAt,
        reason:v.reason.trim()});
      closeModal();
      pushActivity(DEPTS[state.dept].user,
        "Mở lại lương kỳ 12/2026",
        "Lý do: "+v.reason.trim()+" · mở bởi "+by);
      toast("ok","Đã mở lại lương kỳ 12/2026"
        +" · lý do đã ghi vết");
      renderPreservingScroll();
    });
}
/* June chốt 15:03 + 15:04 18/12/2026: bảng lương chỉ hiện
   icon bút từng dòng, bấm mới mở sửa trường HCNS điền rồi
   Lưu; trường tự lấy/tự tính khóa, hiện nguồn trong hộp. */
var PAY_EDIT_FIELDS=[
  ["lunchH","(5) Số giờ trực trưa","hours"],
  ["kpi","(7) KPI thưởng doanh thu (đ)","money"],
  ["mgr","(8) Đánh giá của quản lí (đ)","money"],
  ["allow","(9) Phụ cấp (đ)","money"],
  ["advance","(10) Tạm ứng (đ)","money"],
  ["bhxh","(12) BHXH (đ)","money"]];
function payOpenEdit(id){
  if(!payCanEdit()){
    toast("err","Chỉ HCNS/Admin sửa lương được"); return;
  }
  if(state.ktPayroll.locked){
    toast("err","Lương kỳ 12/2026 đã chốt, khóa sửa"
      +" · mở lại chỉ Admin/HCNS kèm lý do"); return;
  }
  var x=state.ktSalary.filter(function(v){
    return v.id===id; })[0];
  if(!x) return;
  var c=payCalc(x);
  var fields=PAY_EDIT_FIELDS.map(function(f){
    return [f[0],f[1],"number",String(x[f[0]]||0),
      f[2]==="hours"?"Ví dụ: 6":"Ví dụ: 1.000.000",
      f[0]==="base"?1:0];
  });
  openModal("Sửa lương · "+x.name,
    "Kỳ 12/2026 · khóa tự lấy: (1) "+fmtMoney(c.base)
    +" ở Nhân sự · (2) "+payDec(c.days)
    +" ngày công · (3) "+fmtMoney(c.dayPay)
    +" · (4) "+payDec(c.otH)+" giờ OT · (6) "
    +fmtMoney(c.otPay)+" · (11) phạt "+fmtMoney(c.fine)
    +" · (13) TỔNG TIỀN hiện tại "+fmtMoney(c.total),
    fields.map(fieldHTML).join(""),
    "Lưu lương",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa đủ thông tin lương của "
        +x.name); return; }
      var next={}, bad="";
      PAY_EDIT_FIELDS.forEach(function(f){
        var raw=String(v[f[0]]==null?"":v[f[0]]).trim();
        if(f[2]==="hours"){
          var n=raw===""?0:Number(raw.replace(",","."));
          if(isNaN(n)||n<0) bad=f[1];
          next[f[0]]=Math.round(n*10)/10;
        }else{
          var m=raw===""?0:payParseMoney(raw);
          if(m==null||m<0) bad=f[1];
          next[f[0]]=m||0;
        }
      });
      if(bad){
        toast("err",bad+" của "+x.name+" chưa đúng số");
        return;
      }
      var changes=[];
      PAY_EDIT_FIELDS.forEach(function(f){
        if(next[f[0]]!==x[f[0]])
          changes.push(f[1].replace(" (đ)","")+" "
            +(f[2]==="hours"
              ?payDec(x[f[0]])+" → "+payDec(next[f[0]])
                +" giờ"
              :fmtMoney(x[f[0]])+" → "
                +fmtMoney(next[f[0]])));
      });
      if(!changes.length){
        closeModal();
        toast("ok","Lương của "+x.name+" chưa thay đổi");
        return;
      }
      var by=payActorLabel(), at=nowTime()+" hôm nay";
      var totalOld=payCalc(x).total;
      PAY_EDIT_FIELDS.forEach(function(f){
        x[f[0]]=next[f[0]]; });
      x.bonus=x.kpi;
      x.editedBy=by; x.editedAt=at;
      var totalNew=payCalc(x).total;
      x.payHist=x.payHist||[];
      x.payHist.push({by:by,at:at,
        changes:changes.join(" · ")
          +" · (13) "+fmtMoney(totalOld)+" → "
          +fmtMoney(totalNew)});
      closeModal();
      pushActivity(DEPTS[state.dept].user,
        "Sửa lương "+x.name+" kỳ 12/2026",
        changes.join(" · ")+" · (13) TỔNG TIỀN "
        +fmtMoney(totalNew)+" · sửa bởi "+by);
      toast("ok","Đã lưu lương "+x.name
        +" · (13) TỔNG TIỀN "+fmtMoney(totalNew)
        +" · sửa bởi "+by);
      renderPreservingScroll();
    });
}
function payOpenCfg(){
  if(!payCanEdit()){
    toast("err","Chỉ HCNS/Admin cấu hình lương được");
    return;
  }
  if(state.ktPayroll.locked){
    toast("err","Lương kỳ 12/2026 đã chốt, khóa cấu hình"
      +" · mở lại chỉ Admin/HCNS kèm lý do"); return;
  }
  var cfg=payCfg();
  var fields=[
    ["stdDays","Ngày công chuẩn trong kỳ (ngày)","number",
      String(cfg.stdDays),"Ví dụ: 26",1],
    ["otRate","Đơn giá làm thêm OT (đ/giờ)","number",
      String(cfg.otRate),"Ví dụ: 50.000"],
    ["lunchRate","Đơn giá trực trưa (đ/giờ)","number",
      String(cfg.lunchRate),"Ví dụ: 30.000"],
    ["partRate","Đơn giá giờ Parttime (đ/giờ)","number",
      String(cfg.partRate),"Ví dụ: 30.000"],
    ["reason","Lý do đổi cấu hình (ghi vết)","textarea",
      "","Ví dụ: chốt đơn giá kỳ 12/2026"]];
  openModal("Cấu hình lương kỳ 12/2026",
    "(3) Lương ngày công = (1) / ngày công chuẩn × (2)"
    +" · (6) Tiền làm thêm = (4) × đơn giá OT"
    +" + (5) × đơn giá trực trưa · Lương Parttime = giờ"
    +" đăng kí/chấm công × đơn giá giờ Parttime"
    +" · đổi xong toàn bảng tự tính lại",
    fields.map(fieldHTML).join(""),
    "Lưu cấu hình",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa điền ngày công chuẩn");
        return; }
      var std=Number(String(v.stdDays).replace(",","."));
      var ot=payParseMoney(v.otRate);
      var lunch=payParseMoney(v.lunchRate);
      var part=payParseMoney(v.partRate);
      if(!(std>0)||std>31){
        toast("err","Ngày công chuẩn cần từ 1 đến 31");
        return;
      }
      if(ot==null||lunch==null||part==null){
        toast("err","Đơn giá OT/trực trưa/Parttime "
          +"chưa đúng số tiền");
        return;
      }
      if(std===cfg.stdDays&&ot===cfg.otRate
          &&lunch===cfg.lunchRate
          &&part===cfg.partRate){
        closeModal();
        toast("ok","Cấu hình lương chưa thay đổi");
        return;
      }
      var by=payActorLabel(), at=nowTime()+" hôm nay";
      var old="ngày chuẩn "+cfg.stdDays+" · OT "
        +fmtMoney(cfg.otRate)+"/giờ · trực trưa "
        +fmtMoney(cfg.lunchRate)+"/giờ · Parttime "
        +fmtMoney(cfg.partRate)+"/giờ";
      cfg.stdDays=Math.round(std*10)/10;
      cfg.otRate=ot; cfg.lunchRate=lunch;
      cfg.partRate=part;
      cfg.hist=cfg.hist||[];
      cfg.hist.push({by:by,at:at,old:old,
        reason:(v.reason||"").trim()});
      closeModal();
      pushActivity(DEPTS[state.dept].user,
        "Cấu hình lương kỳ 12/2026",
        old+" → ngày chuẩn "+cfg.stdDays+" · OT "
        +fmtMoney(ot)+"/giờ · trực trưa "
        +fmtMoney(lunch)+"/giờ · Parttime "
        +fmtMoney(part)+"/giờ · sửa bởi "+by
        +((v.reason||"").trim()
          ?" · lý do: "+v.reason.trim():""));
      toast("ok","Đã lưu cấu hình lương · toàn bảng "
        +"tự tính lại · sửa bởi "+by);
      renderPreservingScroll();
    });
}
/* Tên biến riêng: dùng lại payOrigHandleAct của lớp lương
   trước sẽ ghi đè biến lớp đó đang giữ, chuỗi handleAct tự
   gọi vòng tròn và mọi nút thao tác chết (Kho không tạo
   được phiếu) */
var pay2OrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="kt-salary-edit"){ payOpenEdit(arg); return; }
  if(kind==="kt-pay-cfg"){ payOpenCfg(); return; }
  if(kind==="kt-payroll"){ payClosePeriod(); return; }
  if(kind==="kt-payroll-reopen"){
    payReopenPeriod(); return;
  }
  return pay2OrigHandleAct(kind,arg,label,el);
};
if(RULES.hcns&&!RULES.hcns.rules.some(function(r){
    return r.indexOf("(13) TỔNG TIỀN")>=0; }))
  RULES.hcns.rules.push("Bảng lương 13 cột: (1) Lương"
    +" cơ bản HCNS điền, (2) ngày làm việc tự lấy chấm"
    +" công, (3) lương ngày công theo ngày công chuẩn cấu"
    +" hình, (4) giờ OT tự lấy OT duyệt, (5) giờ trực"
    +" trưa, (6) tiền làm thêm theo đơn giá cấu hình,"
    +" lương Parttime = giờ đăng kí/chấm công × đơn giá"
    +" giờ Parttime trong cấu hình, nguồn hiện ở chi"
    +" tiết dòng,"
    +" (7) KPI thưởng doanh thu, (8) đánh giá quản lí,"
    +" (9) phụ cấp, (10) tạm ứng, (11) phạt âm kho/âm quỹ"
    +" tự lấy lỗi chưa nộp, (12) BHXH, (13) TỔNG TIỀN ="
    +" (3)+(6)+lương Parttime+(7)+(8)+(9)−(10)−(11)−(12). Chỉ icon bút"
    +" sửa trường HCNS điền rồi Lưu, giữ vết người sửa;"
    +" trường tự lấy/tự tính khóa. Chốt kỳ khóa sửa và"
    +" cấu hình, mở lại chỉ Admin/HCNS kèm lý do.");


/* ============================================================
   HCNS · MỌI DÒNG CÓ THAO TÁC THẬT (June 18/12/2026)
   Rà Tổng quan / Nhân sự / Giám sát tính lương / Nghỉ phép /
   Hợp đồng & hồ sơ / Lương: thêm-sửa nhân sự, sửa hợp đồng,
   gia hạn, cập nhật hồ sơ thiếu-đủ, nhắc bổ sung, chi tiết mở
   ngay dưới dòng, duyệt nghỉ đúng quyền, sửa công và lương.
   HCNS/Admin thao tác; Giám đốc xem + nhắc + duyệt nghỉ từ
   3 ngày. Mọi sửa lưu vào dữ liệu dùng chung, hiện ở các màn
   liên quan, kèm vết người sửa + nhật ký + thông báo bộ phận.
   ============================================================ */
state.hrPayAdjust=state.hrPayAdjust||{};
state.hrContractFilter=state.hrContractFilter||"all";
state.hrStaffPreset=state.hrStaffPreset||"";
var HR_TODAY=new Date(2026,11,15);
var HR_CONTRACT_TYPES=["Xác định thời hạn",
  "Không xác định thời hạn","Thử việc",
  "Cộng tác viên / Parttime","Chưa có hợp đồng"];
var HR_DOC_OPTS=["Đủ hồ sơ","Thiếu bản sao CCCD",
  "Thiếu giấy khám sức khỏe","Thiếu sơ yếu lí lịch",
  "Thiếu ảnh thẻ","Thiếu hồ sơ"];
/* Hồ sơ = ô tick từng giấy tờ: tick = đã có, chưa tick = còn
   thiếu. Lưu xong ô nào chưa tick thì tự nhắc nhân sự bổ
   sung đúng ô đó (June 18/12/2026). */
var HR_DOC_ITEMS=["Bản sao CCCD","Giấy khám sức khỏe",
  "Sơ yếu lí lịch","Ảnh thẻ"];
function hrDocLow(it){
  return it.charAt(0).toLowerCase()+it.slice(1);
}
function hrDocMissing(p){
  return HR_DOC_ITEMS.filter(function(it){
    return !(p.docItems&&p.docItems[it]); });
}
function hrDocText(p){
  var m=hrDocMissing(p).map(hrDocLow);
  if(p.docExtra) m.push(p.docExtra);
  return m.length?"Thiếu "+m.join(", "):"Đủ hồ sơ";
}
function hrDocNoteHTML(missing){
  return missing.length
    ?"Chưa tick = còn thiếu: <b>"
      +missing.map(hrDocLow).join(", ")
      +"</b> · lưu xong hệ thống tự nhắc nhân sự "
      +"bổ sung đúng các mục này."
    :"Đã tick đủ "+HR_DOC_ITEMS.length
      +" mục · hồ sơ đủ, không cần nhắc bổ sung.";
}
function hrDocChecksHTML(p){
  if(p) hrInit(p);
  var missing=p?hrDocMissing(p):HR_DOC_ITEMS.slice();
  return '<div class="field"><label>Hồ sơ — tick mục đã có</label>'
    +'<div class="doc-checks">'
    +HR_DOC_ITEMS.map(function(it){
      var has=p?!!p.docItems[it]:false;
      return '<label class="doc-check'+(has?"":" missing")+'">'
        +'<input type="checkbox" data-doc-item="'
        +esc(it)+'" aria-label="Đã có '+esc(it)+'"'
        +(has?" checked":"")+'>'
        +'<span>'+esc(it)+'</span>'
        +'<span class="doc-state">'
        +(has?"Đã có":"Còn thiếu")+'</span></label>';
    }).join("")
    +'</div><div class="doc-check-note" data-doc-note>'
    +hrDocNoteHTML(missing)+'</div></div>';
}
function hrDocRead(){
  var items={},missing=[];
  document.querySelectorAll("[data-doc-item]")
    .forEach(function(el){
      var it=el.getAttribute("data-doc-item");
      items[it]=!!el.checked;
      if(!el.checked) missing.push(it);
    });
  return {items:items,missing:missing};
}
document.addEventListener("change",function(e){
  var el=e.target;
  if(!el||!el.getAttribute
      ||!el.getAttribute("data-doc-item")) return;
  var row=el.closest(".doc-check");
  if(row){
    row.classList.toggle("missing",!el.checked);
    var st=row.querySelector(".doc-state");
    if(st) st.textContent=el.checked?"Đã có":"Còn thiếu";
  }
  var note=document.querySelector("[data-doc-note]");
  if(note) note.innerHTML
    =hrDocNoteHTML(hrDocRead().missing);
});
function hrCanEdit(){
  return state.dept==="hcns"||state.dept==="admin"
    ||!!(window.VITOT_AUTH_USER&&window.VITOT_AUTH_USER.admin);
}
function hrCanDeleteStaff(){ return hrCanEdit(); }
function hrStaffDeleteArg(p){
  return encodeURIComponent(JSON.stringify({
    id:p.sourceId||p.legacyId||p.id||"",sourceId:p.sourceId||p.legacyId||"",
    name:p.name||"",dept:p.dept||"",role:p.role||"",phone:p.phone||"",
    status:hrEmploymentStatus(p)}));
}
function hrActor(){
  var d=DEPTS[state.dept];
  return {name:d.user,
    label:d.user===d.role?d.user:d.user+" ("+d.role+")"};
}
function hrId(p){ return p.dept+"|"+p.name; }
function hrPerson(arg){
  var q=String(arg||"").split("|");
  return state.ktRoster.filter(function(p){
    return p.dept===q[0]&&p.name===q.slice(1).join("|");
  })[0]||null;
}
function hrDeptLabel(k){
  if(KT_DEPT_LBL[k]) return KT_DEPT_LBL[k];
  var d=(state.departments||[]).filter(function(x){
    return x.key===k; })[0];
  return d?d.label:k;
}
function hrDeptKeys(){
  var out=Object.keys(KT_DEPT_LBL);
  state.ktRoster.forEach(function(p){
    if(out.indexOf(p.dept)<0) out.push(p.dept); });
  (state.departments||[]).forEach(function(d){
    if(out.indexOf(d.key)<0) out.push(d.key); });
  return out;
}
function hrTone(k){ return KT_DEPT_TONE[k]||"grey"; }
function hrInit(p){
  if(p.phone==null) p.phone="";
  if(p.dob==null) p.dob="";
  if(p.address==null) p.address="";
  if(p.gmail==null) p.gmail="";
  if(p.joined==null) p.joined=p.startDate||"";
  if(p.employmentStatus!=="Nghỉ việc")
    p.employmentStatus="Đang làm";
  if(!p.contractType)
    p.contractType=p.contractEnd&&p.contractEnd!=="—"
      ?"Xác định thời hạn":"Chưa có hợp đồng";
  if(p.docDue==null) p.docDue="";
  if(!p.docItems){
    var d=p.doc||"Đủ hồ sơ";
    p.docItems={};
    HR_DOC_ITEMS.forEach(function(it){
      p.docItems[it]=d==="Đủ hồ sơ"?true
        :d!=="Thiếu hồ sơ"
          &&d.indexOf(hrDocLow(it))<0;
    });
    if(d!=="Đủ hồ sơ"&&d!=="Thiếu hồ sơ"
        &&!hrDocMissing(p).length)
      p.docExtra=d.replace(/^Thiếu /,"");
  }
  p.doc=hrDocText(p);
  if(!p.hrHist) p.hrHist=[];
  return p;
}
state.ktRoster.forEach(hrInit);
/* Thông tin nhân viên tự điền ở Cài đặt cá nhân; HCNS hiện
   đầy đủ tại Nhân sự, chưa điền thì ghi rõ Chưa điền */
function hrInfoTxt(v){ return v?String(v):"Chưa điền"; }
function hrDateTxt(v){
  if(!v) return "Chưa điền";
  var q=String(v).split("-");
  return q.length===3&&q[0].length===4
    ?q[2]+"/"+q[1]+"/"+q[0]:String(v);
}
function hrProfileMissing(p){
  hrInit(p);
  return [["phone","SĐT"],["dob","ngày sinh"],
    ["address","địa chỉ"],["gmail","Gmail"],
    ["joined","ngày vào làm"]]
    .filter(function(f){ return !p[f[0]]; })
    .map(function(f){ return f[1]; });
}
function hrEmploymentStatus(p){
  hrInit(p);
  return p.employmentStatus==="Nghỉ việc"
    ?"Nghỉ việc":"Đang làm";
}
function hrValidateProfileFields(v){
  var phone=String(v.phone||"").trim();
  var gmail=String(v.gmail||"").trim().toLowerCase();
  var dob=String(v.dob||"").trim();
  var joined=String(v.joined||"").trim();
  if(phone&&!/^(0|\+84)[35789]\d{8}$/
      .test(phone.replace(/[\s.()-]/g,"")))
    return "SĐT Việt Nam chưa đúng, ví dụ 0912 345 678";
  if(gmail&&!/^[a-z0-9][a-z0-9._%+-]*@gmail\.com$/
      .test(gmail))
    return "Gmail làm việc nhập dạng ten@gmail.com";
  function badDate(s){
    if(!s) return false;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(s)) return true;
    var q=s.split("-").map(Number);
    var d=new Date(q[0],q[1]-1,q[2]);
    return d.getFullYear()!==q[0]
      ||d.getMonth()!==q[1]-1||d.getDate()!==q[2]
      ||d>HR_TODAY;
  }
  if(badDate(dob)) return "Ngày sinh chưa đúng";
  if(badDate(joined)) return "Ngày vào làm chưa đúng";
  if(dob&&joined&&joined<=dob)
    return "Ngày vào làm cần sau ngày sinh";
  return "";
}
function hrTrace(p,act,detail){
  hrInit(p);
  p.hrHist.push({t:nowTime()+" hôm nay",
    by:hrActor().label,act:act,detail:detail||""});
  p.editedBy=hrActor().label;
  p.editedAt=nowTime()+" hôm nay";
}
function hrNotify(p,title,detail){
  var seen={};
  [p.dept,"hcns"].forEach(function(dk){
    if(!dk||dk===state.dept||seen[dk]) return;
    seen[dk]=1;
    pushNotif(dk,"he-thong",title,detail);
  });
}
function hrGuard(){
  if(hrCanEdit()) return true;
  toast("err",state.dept==="giamdoc"
    ?"Giám đốc xem và nhắc HCNS xử lí · sửa hồ sơ do HCNS/Admin thực hiện"
    :"Chỉ HCNS/Admin thao tác được mục này");
  return false;
}
function hrParseDate(s){
  var q=String(s||"").split("/");
  if(q.length!==3) return null;
  var d=new Date(Number(q[2]),Number(q[1])-1,Number(q[0]));
  return isNaN(d.getTime())?null:d;
}
function hrFmtDate(d){
  function z(n){ return (n<10?"0":"")+n; }
  return z(d.getDate())+"/"+z(d.getMonth()+1)+"/"+d.getFullYear();
}
function hrIsoOf(s){
  var iso=String(s||"").slice(0,10);
  if(/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  var d=hrParseDate(s); if(!d) return "";
  function z(n){ return (n<10?"0":"")+n; }
  return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate());
}
function hrFromIso(iso){
  var q=String(iso||"").split("-");
  return q.length===3?q[2]+"/"+q[1]+"/"+q[0]:"";
}
function hrDaysLeft(p){
  hrInit(p);
  if(p.contractType==="Không xác định thời hạn"
      ||p.contractType==="Chưa có hợp đồng") return null;
  var d=hrParseDate(p.contractEnd);
  if(!d) return null;
  return Math.round((d-HR_TODAY)/86400000);
}
function hrRemainTxt(p){
  var n=hrDaysLeft(p);
  if(n==null) return "—";
  if(n<0) return "Quá hạn "+Math.abs(n)+" ngày";
  if(n===0) return "Hết hạn hôm nay";
  return "Còn "+n+" ngày";
}
function hrIsSoon(p){
  var n=hrDaysLeft(p); return n!=null&&n<=45;
}
ktContractSoon=function(){
  return state.ktRoster.filter(hrIsSoon);
};
ktStatusOf=function(p){
  if(p.mode==="Nghỉ phép"||p.mode==="Nghỉ")
    return ["Nghỉ","grey","nghi"];
  if(p.in&&p.out) return ["Đã hoàn thành","blue","hoan-thanh"];
  if(p.in) return ["Đang làm","green","dang-lam"];
  return ["Chưa vào ca","amber","chua-vao"];
};
function hrHistRows(p){
  hrInit(p);
  return p.hrHist.slice().reverse().map(function(h){
    return ["Vết · "+h.t+" · "+h.by,
      h.act+(h.detail?" · "+h.detail:"")];
  });
}
function hrDetailPanel(title,sub,rows,acts){
  var h='<div class="panel kt-detail"><div class="panel-head">'
    +'<span class="chip green">'+ic("eye")+'</span><h3>'
    +esc(title)+'</h3>'+(sub?pill(sub,"grey"):"")+'</div>'
    +rows.map(function(r){
      return '<div class="d-row"><span>'+esc(r[0])
        +'</span><b>'+esc(r[1])+'</b></div>';
    }).join("");
  if(acts&&acts.length)
    h+='<div class="row-actions" style="margin-top:10px">'
      +acts.map(function(a){ return actBtn(a,true); })
        .join("")+'</div>';
  return h+'</div>';
}
function hrDetailBtn(screen,id,open){
  return [open?"Thu gọn":"Chi tiết","kt-detail",
    screen+"|"+id,open?"gray":"tinted",
    open?"chev-up":"eye"];
}
function hrGo(screen,openKey,openId){
  if(openKey) state.ktOpen[openKey]=openId||"";
  go(screen);
}

/* ---------- Tổng quan nhân sự: số động + thao tác từng dòng ---------- */
CUSTOM.ktHrHome=function(){
  var dangLam=state.ktRoster.filter(function(p){
    return ktStatusOf(p)[2]==="dang-lam"; });
  var chuaVao=state.ktRoster.filter(function(p){
    return ktStatusOf(p)[2]==="chua-vao"; });
  var nghi=state.ktRoster.filter(function(p){
    return ktStatusOf(p)[2]==="nghi"; });
  var wait=ktLeaveWait(), soon=ktContractSoon();
  var thieuHoSo=state.ktRoster.filter(function(p){
    return p.doc!=="Đủ hồ sơ"; });
  var thieuThongTin=state.ktRoster.filter(function(p){
    return hrProfileMissing(p).length; });
  var deptSub=hrDeptKeys().map(function(k){
    var n=state.ktRoster.filter(function(p){
      return p.dept===k; }).length;
    return n?hrDeptLabel(k)+" "+n:"";
  }).filter(Boolean).join(" · ");
  var h=ktKpis([
    ["users","Tổng nhân viên",
      state.ktRoster.length+" <small>người</small>",
      deptSub,"","",""],
    ["check","Đang làm hôm nay",
      dangLam.length+" <small>người</small>",
      "Đã vào ca, đang trong giờ làm","","",""],
    ["clock","Chưa vào ca",
      chuaVao.length+" <small>người</small>",
      chuaVao.length?chuaVao.map(function(p){
        return p.name; }).join(", ")
        :"Mọi người đã vào ca hoặc đang nghỉ",
      chuaVao.length?"warn":"","",""],
    ["flag","Nghỉ chờ duyệt",
      wait.length+" <small>đơn</small>",
      wait.length?wait.map(function(x){
        return x.name+(x.days>=3?" · Giám đốc duyệt":"");
      }).join(", "):"Không còn đơn chờ duyệt",
      wait.length?"warn":"","",""],
    ["file","Hợp đồng sắp hết",
      soon.length+" <small>người</small>",
      soon.length?soon.map(function(p){
        return p.name+" "+p.contractEnd
          +" ("+hrRemainTxt(p).toLowerCase()+")";
      }).join(" · "):"Không có hợp đồng sắp hết hạn",
      soon.length?"warn":"","",""]
  ]);
  var att=[];
  if(wait.length) att.push([
    wait.length+" đơn nghỉ phép chờ duyệt",
    wait.map(function(x){
      return x.name+" "+x.from
        +(x.days>=3?" · chờ Giám đốc duyệt":"");
    }).join(" · "),
    "nghi-phep","Duyệt nghỉ phép"]);
  soon.slice(0,3).forEach(function(p){
    att.push(["Hợp đồng "+p.name+" hết hạn "+p.contractEnd,
      hrRemainTxt(p)
        +(p.doc!=="Đủ hồ sơ"?" · hồ sơ: "+p.doc:" · hồ sơ đủ")
        +" · gia hạn và cập nhật hồ sơ tại màn Hợp đồng",
      "hop-dong","Xử lí hợp đồng",hrId(p)]);
  });
  thieuHoSo.forEach(function(p){
    if(hrIsSoon(p)) return;
    att.push(["Hồ sơ "+p.name+" còn thiếu",
      p.doc+(p.docDue?" · hạn bổ sung "+p.docDue:"")
        +" · cập nhật khi đã nhận đủ giấy tờ",
      "hop-dong","Cập nhật hồ sơ",hrId(p)]);
  });
  thieuThongTin.slice(0,3).forEach(function(p){
    att.push([p.name+" chưa điền đủ thông tin cá nhân",
      hrDeptLabel(p.dept)+" · "+p.role
        +" · còn thiếu "+hrProfileMissing(p).join(", ")
        +" · nhắc nhân viên tự điền ở Cài đặt cá nhân",
      "nhan-su","Xem nhân sự",hrId(p)]);
  });
  if(!att.length) att.push([
    "Không còn việc HCNS cần xử lí",
    "Nghỉ phép, hợp đồng, hồ sơ và thông tin nhân sự đều đã đủ",
    "nhan-su","Xem nhân sự",""]);
  h+='<div class="attention"><h3>'+ic("alert")
    +'Cần chú ý</h3><div class="rows">'
    +att.map(function(a){
      return '<div class="row"><div class="r-main"><b>'
        +esc(a[0])+'</b><span>'+esc(a[1])+'</span></div>'
        +'<div class="row-actions">'
        +actBtn([a[3],"hr-go",a[2]+"|"+(a[4]||""),
          "tinted","chev"],true)
        +'</div></div>';
    }).join("")+'</div></div>';
  var deptRows=hrDeptKeys().map(function(k){
    var list=state.ktRoster.filter(function(p){
      return p.dept===k; });
    if(!list.length) return "";
    var on=list.filter(function(p){
      return ktStatusOf(p)[2]==="dang-lam"; }).length;
    return '<div class="row"><div class="r-main"><span>'
      +esc(hrDeptLabel(k))+'</span></div>'
      +'<div class="r-amt">'+on+"/"+list.length
      +' đang làm</div><div class="row-actions">'
      +actBtn(["Xem nhân sự","hr-go-dept",k,
        "tinted","users"],true)
      +'</div></div>';
  }).join("");
  function workRow(label,value,act,arg,btn,icon){
    return '<div class="row"><div class="r-main"><span>'
      +esc(label)+'</span></div><div class="r-amt">'
      +esc(value)+'</div><div class="row-actions">'
      +actBtn([btn,act,arg,"tinted",icon],true)
      +'</div></div>';
  }
  h+='<div class="bento">'
    +'<div class="panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("users")+'</span>'
    +'<h3>Nhân sự theo bộ phận</h3>'
    +'<button type="button" class="link-btn" '
    +'data-go="nhan-su">Xem '+ic("chev","xs")
    +'</button></div><div class="rows">'+deptRows
    +'</div></div>'
    +'<div class="panel"><div class="panel-head">'
    +'<span class="chip blue">'+ic("clock")+'</span>'
    +'<h3>Việc HCNS hôm nay</h3>'
    +'<button type="button" class="link-btn" '
    +'data-go="cham-cong">Xem '+ic("chev","xs")
    +'</button></div><div class="rows">'
    +workRow("Chưa vào ca",chuaVao.length+" người",
      "hr-go","cham-cong|","Giám sát","clock")
    +workRow("Đang nghỉ phép",
      nghi.length+" người"
        +(nghi.length?" · "+nghi.map(function(p){
          return p.name; }).join(", "):""),
      "hr-go","nghi-phep|","Nghỉ phép","flag")
    +workRow("Hồ sơ còn thiếu giấy tờ",
      thieuHoSo.length+" người",
      "hr-go","hop-dong|","Hợp đồng & hồ sơ","file")
    +workRow("Chưa điền đủ thông tin cá nhân",
      thieuThongTin.length+" người",
      "hr-go","nhan-su|","Nhân sự","users")
    +workRow("Lương kỳ 12/2026",
      state.ktPayroll&&state.ktPayroll.locked
        ?"Đã chốt · khóa sửa":"Chưa chốt · 13 cột, icon bút sửa trường HCNS điền",
      "hr-go","luong|","Lương","money")
    +'</div></div></div>';
  return h;
};

/* ---------- Nhân sự: thông tin tự điền đầy đủ, bấm dòng
   mở chi tiết; trạng thái chỉ Đang làm/Nghỉ việc. PIN và
   Key POS chỉ Admin hệ thống thấy (June 15:29 18/12/2026) ---------- */
function hrStaffHTML(admin){
  var showSystem=!!admin&&(state.dept==="admin"||!!(window.VITOT_AUTH_USER&&window.VITOT_AUTH_USER.admin));
  var open=state.ktOpen["nhan-su"]||"";
  /* 28/12/2026: lọc bộ phận là trạng thái nguồn duy nhất của
     màn này. Trước đây chip chỉ đổi DOM (data-filter/ẩn dòng),
     vẽ lại nền là bảng về "all" trong khi chip vẫn sáng Sale. */
  var preset=state.hrStaffPreset||state.hrStaffFilter||"all";
  if(preset!=="all"&&!state.ktRoster.some(function(p){
    return p.dept===preset; })) preset="all";
  state.hrStaffFilter=preset;
  var staffShown=state.ktRoster.filter(function(p){
    return preset==="all"||p.dept===preset; });
  var rows=staffShown.map(function(p){
    hrInit(p);
    var status=hrEmploymentStatus(p), id=hrId(p);
    var isOpen=open===id, acts=[];
    if(showSystem){
      acts.push(["PIN","pin-view",id,"tinted","eye"]);
      acts.push(["Key POS","key-pos",id,"gray","key"]);
    }
    if(hrCanEdit())
      acts.push(["Sửa","hr-staff-edit",id,"tinted","edit"]);
    if(hrCanDeleteStaff())
      acts.push(["Xóa","hr-staff-delete",hrStaffDeleteArg(p),
        "danger-tinted","trash","text"]);
    acts.push(["Nhắc","hr-remind","profile|"+id,
      "gray","bell"]);
    var sub=p.role+(p.editedBy
      ?" · Sửa bởi "+p.editedBy:"");
    var search=(p.employeeCode||"")+" "+p.name+" "+hrDeptLabel(p.dept)+" "+p.role
      +" "+status+" "+wcWorkForm(p)+" "+wcWorkTime(p)
      +" "+wcBaseTxt(p)+" "+(p.phone||"")+" "+hrDateTxt(p.dob)
      +" "+(p.address||"")+" "+(p.gmail||"")
      +" "+hrDateTxt(p.joined)+" "+p.contractEnd+" "+p.doc
      +"";
    var phone=p.phone
      ?'<a class="map-link" href="tel:'
        +esc(String(p.phone).replace(/[^0-9+]/g,""))+'">'
        +esc(p.phone)+'</a>'
      :esc(hrInfoTxt(p.phone));
    var gmail=p.gmail
      ?'<a class="map-link" href="mailto:'
        +esc(p.gmail)+'">'+esc(p.gmail)+'</a>'
      :esc(hrInfoTxt(p.gmail));
    return '<tr data-cat="'+esc(p.dept)
      +'" data-kt-row="nhan-su|'+esc(id)+'"'
      +(isOpen?' class="kt-open"':"")
      +' data-search="'+esc(search)+'">'
      +dtCell("Mã nhân viên",
        esc(p.employeeCode||"Chưa có mã"),"dt-center")
      +dtNameCell("Họ và tên",p.name,sub)
      +dtCell("Ngày sinh",esc(hrDateTxt(p.dob)),"dt-center")
      +dtCell("Địa chỉ",esc(hrInfoTxt(p.address)),
        "dt-left dt-wrap staff-contact")
      +dtCell("Bộ phận",
        pill(hrDeptLabel(p.dept),hrTone(p.dept)),"dt-left")
      +dtCell("Ngày vào làm",esc(hrDateTxt(p.joined)),
        "dt-center")
      +dtActsCell(acts)+'</tr>';
  }).join("");
  var detail=""; /* June 27/12/2026: chi tiết mở centered modal (0467), không inline. */
  var filters=[["all","Tất cả"]].concat(
    hrDeptKeys().filter(function(k){
      return state.ktRoster.some(function(p){
        return p.dept===k; });
    }).map(function(k){ return [k,hrDeptLabel(k)]; }));
  var h='<div class="filter-row" role="group" '
    +'aria-label="Lọc nhân sự theo bộ phận">'
    +filters.map(function(f){
      return '<button type="button" class="fchip" '
        +'data-hr-staff-filter="'+esc(f[0])+'" '
        +'data-filter="'+esc(f[0])+'" aria-pressed="'
        +(preset===f[0])+'">'+esc(f[1])+'</button>';
    }).join("")+'</div>';
  var cols=[["Mã nhân viên","dt-center"],
    ["Họ và tên","dt-left"],["Ngày sinh","dt-center"],
    ["Địa chỉ","dt-left"],["Bộ phận","dt-left"],
    ["Ngày vào làm","dt-center"]];
  cols.push(["Thao tác"]);
  var foot='<tr>'+dtTotalName("người",staffShown.length,
      "Cộng các dòng đang hiện sau lọc/tìm")
    +dtCell("Họ và tên","—","dt-left")
    +dtCell("Ngày sinh","—","dt-center")
    +dtCell("Địa chỉ","—","dt-left")
    +dtCell("Bộ phận","—","dt-left")
    +dtCell("Ngày vào làm","—","dt-center")
    +dtCell("Thao tác","","dt-actions")+'</tr>';
  var wrap=dtPagedWrap(dtTable("Bảng nhân sự",cols,rows,foot),
    "Bộ phận này chưa có nhân sự nào");
  if(preset!=="all")
    wrap=wrap.replace('data-filter="all"',
      'data-filter="'+esc(preset)+'"');
  state.hrStaffPreset="";
  var dangLam=staffShown.filter(function(p){
    return hrEmploymentStatus(p)==="Đang làm"; }).length;
  var nghiViec=staffShown.length-dangLam;
  return h+dtPanel("users","green",
    admin?"Hồ sơ nhân sự mọi bộ phận":"Hồ sơ nhân sự",
    pill(staffShown.length+" người","grey")
      +pill(dangLam+" đang làm","green")
      +(nghiViec?pill(nghiViec+" nghỉ việc","grey"):"")
      +(hrCanEdit()?pill("HCNS/Admin thêm · sửa · xóa","blue")
        :pill("Chỉ xem · nhắc HCNS","amber")),
    listSearchHTML(
      "Tìm họ tên, SĐT, Gmail, bộ phận không dấu…")
      +wrap)+detail;
}
CUSTOM.ktStaff=function(){ return hrStaffHTML(false); };
CUSTOM.staffList=function(){ return hrStaffHTML(true); };
if(!window.__vtHrStaffFilterBound){
  window.__vtHrStaffFilterBound=true;
  document.addEventListener("click",function(e){
    var chip=e.target&&e.target.closest
      ?e.target.closest("[data-hr-staff-filter]"):null;
    if(!chip) return;
    var val=chip.getAttribute("data-hr-staff-filter")||"all";
    if(state.hrStaffFilter===val) return;
    state.hrStaffFilter=val;
    if(typeof renderPreservingScroll==="function")
      renderPreservingScroll();
    else if(typeof renderScreen==="function")
      renderScreen({preserve:true});
  });
}

/* ---------- Hợp đồng & hồ sơ: sửa / gia hạn / hồ sơ / nhắc ---------- */
function hrContractHTML(){
  var open=state.ktOpen["hop-dong"]||"";
  var f=state.hrContractFilter||"all";
  function catOf(p){
    if(hrIsSoon(p)) return "sap-het";
    if(p.doc!=="Đủ hồ sơ") return "thieu-ho-so";
    return "on-dinh";
  }
  var counts={all:state.ktRoster.length,"sap-het":0,
    "thieu-ho-so":0,"on-dinh":0};
  state.ktRoster.forEach(function(p){
    if(hrIsSoon(p)) counts["sap-het"]++;
    if(p.doc!=="Đủ hồ sơ") counts["thieu-ho-so"]++;
    if(!hrIsSoon(p)&&p.doc==="Đủ hồ sơ") counts["on-dinh"]++;
  });
  var list=state.ktRoster.filter(function(p){
    if(f==="sap-het") return hrIsSoon(p);
    if(f==="thieu-ho-so") return p.doc!=="Đủ hồ sơ";
    if(f==="on-dinh")
      return !hrIsSoon(p)&&p.doc==="Đủ hồ sơ";
    return true;
  });
  var rows=list.map(function(p){
    hrInit(p);
    var id=hrId(p), isOpen=open===id, n=hrDaysLeft(p);
    var acts=[hrDetailBtn("hop-dong",id,isOpen)];
    if(hrCanEdit()){
      acts.push(["Sửa","hr-contract-edit",id,
        "tinted","edit"]);
      acts.push(["Gia hạn","hr-contract-renew",id,
        "primary","refresh"]);
      acts.push(["Hồ sơ","hr-doc-edit",id,"gray","check"]);
    }
    if(p.doc!=="Đủ hồ sơ")
      acts.push(["Nhắc bổ sung","hr-remind","doc|"+id,
        "gray","bell"]);
    else if(hrIsSoon(p))
      acts.push(["Nhắc gia hạn","hr-remind","renew|"+id,
        "gray","bell"]);
    else if(!hrCanEdit())
      acts.push(["Nhắc HCNS","hr-remind","hcns|"+id,
        "gray","bell"]);
    var sub=hrDeptLabel(p.dept)+" · "+p.role
      +(p.editedBy?" · Sửa bởi "+p.editedBy:"");
    return '<tr data-cat="'+catOf(p)
      +'" data-kt-row="hop-dong|'+esc(id)+'"'
      +(isOpen?' class="kt-open"':"")
      +' data-search="'+esc(p.name+" "+hrDeptLabel(p.dept)
        +" "+p.role+" "+p.contractType+" "
        +p.contractEnd+" "+p.doc)+'">'
      +dtNameCell("Nhân viên",p.name,sub)
      +dtCell("Loại hợp đồng",esc(p.contractType),
        "dt-center")
      +dtCell("Hết hạn",
        esc(p.contractEnd&&p.contractEnd!=="—"
          ?p.contractEnd:"—"),"dt-center")
      +dtCell("Còn lại",n==null?"—":pill(hrRemainTxt(p),
        n<0||n<=16?"red":n<=45?"amber":"green"),
        "dt-center")
      +dtCell("Hồ sơ",pill(p.doc
          +(p.docDue&&p.doc!=="Đủ hồ sơ"
            ?" · hạn "+p.docDue:""),
        p.doc==="Đủ hồ sơ"?"green":"amber"),"dt-center")
      +dtActsCell(acts)+'</tr>';
  }).join("");
  var cur=hrPerson(open), detail="";
  if(cur){
    hrInit(cur);
    var dacts=[];
    if(hrCanEdit()){
      dacts.push(["Sửa hợp đồng","hr-contract-edit",
        hrId(cur),"tinted","edit"]);
      dacts.push(["Gia hạn hợp đồng","hr-contract-renew",
        hrId(cur),"primary","refresh"]);
      dacts.push(["Cập nhật hồ sơ","hr-doc-edit",
        hrId(cur),"tinted","check"]);
    }
    if(cur.doc!=="Đủ hồ sơ")
      dacts.push(["Nhắc bổ sung hồ sơ","hr-remind",
        "doc|"+hrId(cur),"gray","bell"]);
    else if(hrIsSoon(cur))
      dacts.push(["Nhắc gia hạn","hr-remind",
        "renew|"+hrId(cur),"gray","bell"]);
    dacts.push(["Xem nhân sự","hr-go",
      "nhan-su|"+hrId(cur),"gray","users"]);
    detail=hrDetailPanel("Hợp đồng của "+cur.name,
      hrDeptLabel(cur.dept)+" · "+cur.role,
      [["Loại hợp đồng",cur.contractType],
       ["Hết hạn",cur.contractEnd&&cur.contractEnd!=="—"
          ?cur.contractEnd:"—"],
       ["Còn lại",hrRemainTxt(cur)
          +(hrIsSoon(cur)?" · nhắc gia hạn trước 45 ngày":"")],
       ["Hồ sơ",cur.doc],
       ["Giấy tờ hồ sơ",HR_DOC_ITEMS.map(function(it){
          return (cur.docItems[it]?"✓ ":"✗ ")+it;
        }).join(" · ")
        +(cur.docExtra?" · ✗ Thiếu "+cur.docExtra:"")],
       ["Hạn bổ sung hồ sơ",cur.docDue||"—"],
       ["Việc cần làm",cur.doc!=="Đủ hồ sơ"
          ?"Bổ sung "+cur.doc.replace(/^Thiếu /,"")
            .toLowerCase()
            +(cur.docDue?" trước "+cur.docDue:"")
          :hrIsSoon(cur)?"Chuẩn bị gia hạn hợp đồng"
          :"Theo dõi định kỳ"],
       ["Đã nhắc gần nhất",cur.remindedAt
          ?cur.remindedAt+" · "+(cur.remindedBy||"")
          :"Chưa nhắc"],
       ["Người sửa gần nhất",cur.editedBy
          ?cur.editedBy+" · "+(cur.editedAt||"")
          :"Chưa sửa trong kỳ này"]]
        .concat(hrHistRows(cur)),dacts);
  }
  var chips='<div class="filter-row" role="group" '
    +'aria-label="Lọc hợp đồng và hồ sơ">'
    +[["all","Tất cả"],["sap-het","Sắp hết hạn"],
      ["thieu-ho-so","Thiếu hồ sơ"],["on-dinh","Ổn định"]]
      .map(function(x){
        return '<button type="button" class="fchip" '
          +'data-act="hr-contract-filter" data-arg="'
          +x[0]+'" aria-pressed="'+(f===x[0])+'">'
          +x[1]+" ("+counts[x[0]]+")</button>";
      }).join("")+'</div>';
  return chips+dtPanel("file","blue","Hợp đồng & hồ sơ",
    pill(ktContractSoon().length+" sắp hết hạn","amber")
      +pill(counts["thieu-ho-so"]+" thiếu hồ sơ",
        counts["thieu-ho-so"]?"amber":"green"),
    listSearchHTML("Tìm theo tên tài khoản nhân sự…")
    +dtPagedWrap(dtTable(
      "Bảng hợp đồng và hồ sơ nhân sự",
      [["Nhân viên","dt-left"],
       ["Loại hợp đồng","dt-center"],
       ["Hết hạn","dt-center"],["Còn lại","dt-center"],
       ["Hồ sơ","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("người",list.length,
        "Nhắc gia hạn trước 45 ngày · hồ sơ thiếu ghi rõ hạn bổ sung")
      +dtCell("Loại hợp đồng","—","dt-center")
      +dtCell("Hết hạn","—","dt-center")
      +dtCell("Còn lại","—","dt-center")
      +dtCell("Hồ sơ","—","dt-center")
      +dtCell("Thao tác","","dt-actions")+'</tr>'),
      "Không có hợp đồng nào ở bộ lọc này"))+detail;
}
CUSTOM.ktContract=hrContractHTML;

/* ---------- Nghỉ phép: duyệt đúng quyền, chi tiết dưới dòng ---------- */
function hrLeaveCanDecide(x){
  if(!x||x.st!=="Chờ duyệt") return false;
  if(x.name===DEPTS[state.dept].user) return false;
  if(x.days>=3) return state.dept==="giamdoc";
  return isAdminLike()||state.dept==="hcns"||state.dept==="admin";
}
CUSTOM.ktLeave=function(){
  var open=state.ktOpen["nghi-phep"]||"";
  var rows=state.ktLeave.map(function(x){
    var cat=x.st==="Chờ duyệt"?"cho-duyet"
      :(x.st==="Đã duyệt"||x.st==="Đã ghi nhận")?"da-duyet":"tu-choi";
    var isOpen=open===x.id;
    var acts=[hrDetailBtn("nghi-phep",x.id,isOpen)];
    if(x.st==="Chờ duyệt"&&hrLeaveCanDecide(x)){
      acts.push(["Duyệt","kt-leave-ok",x.id,
        "primary","check"]);
      acts.push(["Từ chối","kt-leave-no",x.id,
        "danger-tinted","x"]);
    }else if(x.st==="Chờ duyệt"&&x.days>=3
        &&state.dept!=="giamdoc"){
      acts.push(["Nhắc Giám đốc","hr-remind-leave",x.id,
        "gray","bell"]);
    }
    var stTxt=x.st==="Chờ duyệt"&&x.days>=3
      ?"Chờ Giám đốc duyệt":x.st;
    return '<tr data-cat="'+cat
      +'" data-kt-row="nghi-phep|'+esc(x.id)+'"'
      +(isOpen?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "
        +hrDeptLabel(x.dept)+" "+x.reason+" "+stTxt)
      +'" data-days="'+x.days+'">'
      +dtNameCell("Nhân viên",x.name,hrDeptLabel(x.dept))
      +dtCell("Thời gian nghỉ",
        esc(x.from===x.to?x.from:x.from+" – "+x.to),
        "dt-center")
      +dtCell("Số ngày",x.days+" ngày")
      +dtCell("Lý do",esc(x.reason),"dt-left dt-wrap")
      +dtCell("Trạng thái",pill(stTxt,
        x.st==="Chờ duyệt"?"amber"
        :(x.st==="Đã duyệt"||x.st==="Đã ghi nhận")?"green":"red"),"dt-center")
      +dtCell("Người duyệt",x.by?esc(x.by):"—",
        "dt-center")
      +dtActsCell(acts)+'</tr>';
  }).join("");
  var cur=state.ktLeave.filter(function(x){
    return x.id===open; })[0];
  var detail="";
  if(cur){
    var linked=(state.donTu||[]).filter(function(d){
      return d.linkId===cur.id; })[0];
    var dacts=[];
    if(cur.st==="Chờ duyệt"&&hrLeaveCanDecide(cur)){
      dacts.push(["Duyệt đơn","kt-leave-ok",cur.id,
        "primary","check"]);
      dacts.push(["Từ chối đơn","kt-leave-no",cur.id,
        "danger-tinted","x"]);
    }else if(cur.st==="Chờ duyệt"&&cur.days>=3
        &&state.dept!=="giamdoc"){
      dacts.push(["Nhắc Giám đốc duyệt",
        "hr-remind-leave",cur.id,"tinted","bell"]);
    }
    dacts.push(["Xem nhân sự","hr-go",
      "nhan-su|"+cur.dept+"|"+cur.name,"gray","users"]);
    var rows2=[["Bộ phận",hrDeptLabel(cur.dept)],
      ["Thời gian nghỉ",cur.from===cur.to?cur.from
        :cur.from+" – "+cur.to],
      ["Số ngày",cur.days+" ngày"],
      ["Lý do xin nghỉ",cur.reason],
      ["Trạng thái",cur.st==="Chờ duyệt"&&cur.days>=3
        ?"Chờ Giám đốc duyệt (nghỉ từ 3 ngày liên tục)"
        :cur.st],
      ["Người duyệt",cur.by||"Chưa duyệt"]];
    if(linked){
      rows2.push(["Đơn từ",linked.id+" · "+linked.status]);
      if(linked.approveReason)
        rows2.push(["Lý do duyệt",linked.approveReason]);
      if(linked.rejectReason)
        rows2.push(["Lý do từ chối",linked.rejectReason]);
      if(linked.applied&&linked.applied.length)
        rows2.push(["Đã cập nhật",
          linked.applied.join("; ")]);
      (linked.history||[]).forEach(function(hh,i){
        rows2.push(["Vết "+(i+1),
          hh.t+" · "+hh.by+" · "+hh.act
          +(hh.note?" · "+hh.note:"")]);
      });
    }
    detail=hrDetailPanel("Đơn nghỉ của "+cur.name,
      cur.st,rows2,dacts);
  }
  return ktTableScreen({
    icon:"flag",tone:"orange",title:"Đơn nghỉ phép",
    headPill:pill(ktLeaveWait().length+" chờ duyệt","amber")
      +pill("Nghỉ từ 3 ngày: Giám đốc duyệt","grey"),
    search:"Tìm theo tên tài khoản nhân sự…",
    filters:[["all","Tất cả"],["cho-duyet","Chờ duyệt"],
      ["da-duyet","Đã duyệt"],["tu-choi","Từ chối"]],
    empty:"Chưa có đơn nghỉ nào",
    table:dtTable("Bảng đơn nghỉ phép",
      [["Nhân viên","dt-left"],
       ["Thời gian nghỉ","dt-center"],["Số ngày"],
       ["Lý do","dt-left"],["Trạng thái","dt-center"],
       ["Người duyệt","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("đơn",state.ktLeave.length,
        "Cộng các dòng đang hiện")
      +dtCell("Thời gian nghỉ","—","dt-center")
      +'<td class="dt-num" data-label="Số ngày" '
      +'data-total="days" data-total-format="ngay">'
      +ktSum(state.ktLeave,"days")+' ngày</td>'
      +dtCell("Lý do","—","dt-left")
      +dtCell("Trạng thái","—","dt-center")
      +dtCell("Người duyệt","—","dt-center")
      +dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:detail
  });
};

/* ---------- Giám sát chấm công hôm nay: sửa / nhắc / chi tiết ---------- */
function hrHoursTxt(p){
  if(!p.in||!p.out) return "—";
  function m(x){
    var q=x.split(":"); return Number(q[0])*60+Number(q[1]);
  }
  var mins=Math.max(0,m(p.out)-m(p.in));
  return Math.floor(mins/60)+" giờ"
    +(mins%60?" "+(mins%60)+" phút":"");
}
function hrAttendanceHTML(){
  var counts={all:0,"dang-lam":0,"chua-vao":0,
    "hoan-thanh":0,nghi:0};
  state.ktRoster.forEach(function(p){
    counts.all++; counts[ktStatusOf(p)[2]]++; });
  var open=state.ktOpen["cham-cong"]||"";
  var rows=state.ktRoster.map(function(p){
    hrInit(p);
    var st=ktStatusOf(p), id=hrId(p), isOpen=open===id;
    var acts=[hrDetailBtn("cham-cong",id,isOpen)];
    if(hrCanEdit())
      acts.push(["Sửa","hr-att-edit",id,"tinted","edit"]);
    if(st[2]==="chua-vao")
      acts.push(["Nhắc vào ca","hr-remind","att|"+id,
        "gray","bell"]);
    else if(p.flag)
      acts.push(["Nhắc xử lí","hr-remind","att|"+id,
        "gray","bell"]);
    else if(!hrCanEdit())
      acts.push(["Nhắc HCNS","hr-remind","hcns|"+id,
        "gray","bell"]);
    return '<tr data-cat="'+st[2]
      +'" data-kt-row="cham-cong|'+esc(id)+'"'
      +(isOpen?' class="kt-open"':"")
      +' data-search="'+esc(p.name+" "
        +hrDeptLabel(p.dept)+" "+p.mode+" "+st[0]
        +" "+(p.flag||""))+'">'
      +dtNameCell("Nhân viên",p.name,
        hrDeptLabel(p.dept)+" · "+p.role
        +(p.editedBy?" · Sửa bởi "+p.editedBy:""))
      +dtCell("Hình thức",p.mode?pill(p.mode,
        p.mode==="Online"?"blue"
        :p.mode==="Offline"?"green":"grey"):"—",
        "dt-center")
      +dtCell("Vào ca",p.in?esc(p.in):"—","dt-center")
      +dtCell("Ra ca",p.out?esc(p.out):"—","dt-center")
      +dtCell("Trạng thái",pill(st[0],st[1]),"dt-center")
      +dtCell("Ghi chú",p.flag?esc(p.flag):"—",
        "dt-left dt-wrap")
      +dtActsCell(acts)+'</tr>';
  }).join("");
  var cur=hrPerson(open), detail="";
  if(cur){
    var dacts=[];
    if(hrCanEdit())
      dacts.push(["Sửa chấm công","hr-att-edit",
        hrId(cur),"primary","edit"]);
    if(ktStatusOf(cur)[2]==="chua-vao"||cur.flag)
      dacts.push(["Nhắc nhân viên","hr-remind",
        "att|"+hrId(cur),"tinted","bell"]);
    dacts.push(["Xem nhân sự","hr-go",
      "nhan-su|"+hrId(cur),"gray","users"]);
    detail=hrDetailPanel("Chấm công của "+cur.name,
      hrDeptLabel(cur.dept)+" · "+cur.role,
      [["Hình thức",cur.mode||"—"],
       ["Vào ca",cur.in||"Chưa vào ca"],
       ["Ra ca",cur.out||"Chưa ra ca"],
       ["Tổng giờ",hrHoursTxt(cur)
          +(cur.in&&!cur.out
            ?" · thiếu lượt ra tính 0 giờ":"")],
       ["Trạng thái",ktStatusOf(cur)[0]],
       ["Ghi chú / cờ",cur.flag||"Không có cờ"],
       ["Người sửa gần nhất",cur.editedBy
          ?cur.editedBy+" · "+(cur.editedAt||"")
          :"Chưa sửa trong kỳ này"]]
        .concat(hrHistRows(cur)),dacts);
  }
  return ktTableScreen({
    icon:"clock",tone:"teal",
    title:"Chấm công hôm nay · 15/12/2026",
    headPill:pill(counts["dang-lam"]+" đang làm","green")
      +pill(counts["chua-vao"]+" chưa vào ca",
        counts["chua-vao"]?"amber":"grey"),
    search:"Tìm theo tên tài khoản nhân sự…",
    filters:[["all","Tất cả ("+counts.all+")"],
      ["dang-lam","Đang làm ("+counts["dang-lam"]+")"],
      ["chua-vao","Chưa vào ca ("+counts["chua-vao"]+")"],
      ["hoan-thanh","Đã hoàn thành ("
        +counts["hoan-thanh"]+")"],
      ["nghi","Nghỉ ("+counts.nghi+")"]],
    empty:"Chưa có ai ở trạng thái này",
    table:dtTable("Bảng chấm công toàn công ty",
      [["Nhân viên","dt-left"],["Hình thức","dt-center"],
       ["Vào ca","dt-center"],["Ra ca","dt-center"],
       ["Trạng thái","dt-center"],
       ["Ghi chú","dt-left"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("người",counts.all,
        "Giờ làm = ra ca − vào ca, thiếu 1 lần nhấn = 0 giờ")
      +dtCell("Hình thức","—","dt-center")
      +dtCell("Vào ca","—","dt-center")
      +dtCell("Ra ca","—","dt-center")
      +dtCell("Tổng giờ","—")
      +dtCell("Trạng thái","—","dt-center")
      +dtCell("Ghi chú","—","dt-left")
      +dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:detail
  });
}

/* ---------- Giờ làm tính lương: sửa công / nhắc / chốt công ---------- */
var hrOrigPayRows=payRows;
payRows=function(){
  var rows=hrOrigPayRows();
  rows.forEach(function(r){
    /* OT đăng kí/giải trình được duyệt cộng tự động vào
       công + (4) lương; giờ dư chưa duyệt không cộng */
    var bonusMin=(state.otBonusMin||{})[r.dept+"|"+r.name]||0;
    if(bonusMin){
      r.ot=Math.round((r.ot+bonusMin/60)*1000)/1000;
      r.hours=Math.round((r.hours+bonusMin/60)*1000)/1000;
    }
    r.excessMin=wcExcessPendingMin(r.dept,r.name);
    var adj=state.hrPayAdjust[r.dept+"|"+r.name];
    if(adj){
      ["days","hours","ot","leave","missing"]
        .forEach(function(k){
          if(adj[k]!=null) r[k]=adj[k]; });
      r.editedBy=adj.editedBy||"";
      r.editedAt=adj.editedAt||"";
      r.confirmedBy=adj.confirmedBy||"";
      r.confirmedAt=adj.confirmedAt||"";
    }
    r.status=r.confirmedBy?"Đã chốt công"
      :r.missing>0?"Cần bổ sung chấm":"Đủ để chốt";
  });
  return rows;
};
payrollHTML=function(){
  var rows=payRows();
  var dept=state.payDept||"all";
  var shown=rows.filter(function(r){
    return dept==="all"||r.dept===dept; });
  var open=state.ktOpen["tinh-luong"]||"";
  var h='<div class="panel pay-panel">'
    +'<div class="panel-head"><span class="chip teal">'
    +ic("wallet")+'</span>'
    +'<h3>Giờ làm tính lương · kỳ 01–15/12/2026</h3>'
    +pill("HCNS chốt lương","green")+'</div>'
    +'<p class="report-note">Hệ thống tự tính công theo '
    +'thời gian đăng kí: chấm quá giờ mà không đăng kí OT '
    +'thì phần dư không tính công, HCNS vẫn thấy giờ dư để '
    +'duyệt thêm OT khi có giải trình. Thiếu 1 lần nhấn '
    +'= 0 giờ. Sửa công cần ghi lý do, giữ vết.</p>'
    +'<div class="kpi-grid admin-kpis">'
    +[["clock","Tổng giờ làm kỳ",
        payFmtHours(paySum(rows,"hours"))
          +" <small>giờ</small>",
        rows.length+" nhân viên · mọi bộ phận","","",""],
      ["cal","Ngày công",
        paySum(rows,"days")+" <small>ngày</small>",
        "Cộng ngày công từng nhân viên","","",""],
      ["history","Giờ OT đã duyệt",
        payFmtHours(paySum(rows,"ot"))+" <small>giờ</small>",
        "OT chờ duyệt chưa tính","","",""],
      ["flag","Nghỉ đã duyệt",
        paySum(rows,"leave")+" <small>ngày</small>",
        "Chỉ tính đơn đã duyệt trong kỳ","","",""],
      ["alert","Lượt thiếu chấm",
        paySum(rows,"missing")+" <small>lượt</small>",
        "Thiếu vào hoặc ra ca tính 0 giờ","warn","",""],
      ["history","Giờ dư chưa tính",
        wcFmt(paySum(rows,"excessMin")),
        "Quá giờ chưa đăng kí OT · chờ giải trình/duyệt",
        paySum(rows,"excessMin")?"warn":"","",""]
     ].map(kpiHTML).join("")+'</div>';
  var deptKeys=hrDeptKeys().filter(function(k){
    return rows.some(function(r){ return r.dept===k; }); });
  var deptRows=deptKeys.map(function(k){
    var list=rows.filter(function(r){ return r.dept===k; });
    return '<tr data-search="'+esc(hrDeptLabel(k))+'">'
      +dtNameCell("Bộ phận",hrDeptLabel(k),
        list.length+" nhân viên")
      +dtCell("Ngày công",paySum(list,"days")+" ngày",
        "dt-num")
      +dtCell("Tổng giờ",
        payFmtHours(paySum(list,"hours"))+" giờ","dt-num")
      +dtCell("OT đã duyệt",
        payFmtHours(paySum(list,"ot"))+" giờ","dt-num")
      +dtCell("Ngày nghỉ",paySum(list,"leave")+" ngày",
        "dt-num")
      +dtCell("Thiếu chấm",paySum(list,"missing")+" lượt",
        "dt-num")
      +dtCell("Giờ dư chưa tính",
        paySum(list,"excessMin")
          ?wcFmt(paySum(list,"excessMin")):"—","dt-num")
      +dtActsCell([[dept===k?"Xem tất cả":"Xem nhân viên",
        "pay-dept",dept===k?"all":k,
        dept===k?"gray":"tinted","users"]])
      +'</tr>';
  }).join("");
  h+=dtPanel("users","teal","Giờ làm theo bộ phận",
    pill(deptKeys.length+" bộ phận","grey"),
    dtTable("Bảng giờ làm theo bộ phận",
      [["Bộ phận","dt-left"],["Ngày công"],["Tổng giờ"],
       ["OT đã duyệt"],["Ngày nghỉ"],["Thiếu chấm"],
       ["Giờ dư chưa tính"],["Thao tác"]],
      deptRows,
      '<tr>'+dtTotalName("bộ phận",deptKeys.length,
        rows.length+" nhân viên")
      +dtCell("Ngày công",paySum(rows,"days")+" ngày",
        "dt-num")
      +dtCell("Tổng giờ",
        payFmtHours(paySum(rows,"hours"))+" giờ","dt-num")
      +dtCell("OT đã duyệt",
        payFmtHours(paySum(rows,"ot"))+" giờ","dt-num")
      +dtCell("Ngày nghỉ",paySum(rows,"leave")+" ngày",
        "dt-num")
      +dtCell("Thiếu chấm",paySum(rows,"missing")+" lượt",
        "dt-num")
      +dtCell("Giờ dư chưa tính",
        paySum(rows,"excessMin")
          ?wcFmt(paySum(rows,"excessMin")):"—","dt-num")
      +dtCell("Thao tác","","dt-actions")+'</tr>'));
  var empRows=shown.map(function(r){
    var id=r.dept+"|"+r.name, isOpen=open===id;
    var acts=[hrDetailBtn("tinh-luong",id,isOpen)];
    if(hrCanEdit()&&!r.confirmedBy)
      acts.push(["Sửa công","hr-pay-edit",id,
        "tinted","edit"]);
    if(r.excessMin>0&&hrCanEdit())
      acts.push(["Duyệt OT phần dư","wc-excess-open",id,
        "primary","check"]);
    if(r.missing>0)
      acts.push(["Nhắc bổ sung","hr-remind","pay|"+id,
        "gray","bell"]);
    else if(hrCanEdit()&&!r.confirmedBy)
      acts.push(["Chốt công","hr-pay-confirm",id,
        "primary","check"]);
    else if(hrCanEdit()&&r.confirmedBy)
      acts.push(["Mở chốt","hr-pay-reopen",id,
        "gray","key"]);
    else if(!hrCanEdit())
      acts.push(["Nhắc HCNS","hr-remind","hcns|"+id,
        "gray","bell"]);
    return '<tr data-kt-row="tinh-luong|'+esc(id)+'"'
      +(isOpen?' class="kt-open"':"")
      +' data-search="'+esc(r.name+" "
        +hrDeptLabel(r.dept)+" "+r.role+" "+r.status)+'">'
      +dtNameCell("Nhân viên",r.name,
        hrDeptLabel(r.dept)+" · "+r.role
        +(r.editedBy?" · Sửa bởi "+r.editedBy:""))
      +dtCell("Ngày công",r.days+" ngày","dt-num")
      +dtCell("Tổng giờ",payFmtHours(r.hours)+" giờ",
        "dt-num")
      +dtCell("OT đã duyệt",payFmtHours(r.ot)+" giờ",
        "dt-num")
      +dtCell("Ngày nghỉ",r.leave+" ngày","dt-num")
      +dtCell("Thiếu chấm",r.missing+" lượt","dt-num")
      +dtCell("Giờ dư chưa tính",
        r.excessMin?wcFmt(r.excessMin):"—","dt-num")
      +dtCell("Chốt",pill(r.status,
        r.confirmedBy?"green"
        :r.missing?"amber":"blue"),"dt-center")
      +dtActsCell(acts)+'</tr>';
  }).join("");
  var chips='<div class="pay-tools">'
    +'<div class="filter-row" role="group" '
    +'aria-label="Lọc bảng tính lương theo bộ phận">'
    +[["all","Tất cả bộ phận"]].concat(deptKeys.map(
        function(k){ return [k,hrDeptLabel(k)]; }))
      .map(function(f){
        return '<button type="button" class="fchip" '
          +'data-act="pay-dept" data-arg="'+esc(f[0])
          +'" aria-pressed="'+(dept===f[0])+'">'
          +esc(f[1])+'</button>';
      }).join("")+'</div>'
    +actBtn(["Xuất bảng tính lương (CSV)","pay-export","",
      "primary","download"],true)
    +'</div>';
  h+=dtPanel("wallet","green","Giờ làm tính lương",
    pill(shown.length+" nhân viên","grey"),
    chips+listSearchHTML("Tìm theo tên tài khoản nhân sự…")
    +dtPagedWrap(dtTable("Giờ làm tính lương",
      [["Nhân viên","dt-left"],["Ngày công"],
       ["Tổng giờ"],["OT đã duyệt"],["Ngày nghỉ"],
       ["Thiếu chấm"],["Giờ dư chưa tính"],
       ["Chốt","dt-center"],["Thao tác"]],
      empRows,
      '<tr>'+dtTotalName("nhân viên",shown.length,
        dept==="all"?"Mọi bộ phận"
          :"Bộ phận "+hrDeptLabel(dept))
      +dtCell("Ngày công",paySum(shown,"days")+" ngày",
        "dt-num")
      +dtCell("Tổng giờ",
        payFmtHours(paySum(shown,"hours"))+" giờ","dt-num")
      +dtCell("OT đã duyệt",
        payFmtHours(paySum(shown,"ot"))+" giờ","dt-num")
      +dtCell("Ngày nghỉ",paySum(shown,"leave")+" ngày",
        "dt-num")
      +dtCell("Thiếu chấm",paySum(shown,"missing")+" lượt",
        "dt-num")
      +dtCell("Giờ dư chưa tính",
        paySum(shown,"excessMin")
          ?wcFmt(paySum(shown,"excessMin")):"—","dt-num")
      +dtCell("Chốt","—","dt-center")
      +dtCell("Thao tác","","dt-actions")+'</tr>'),
      "Bộ phận này chưa có nhân sự nào"));
  var cur=rows.filter(function(r){
    return r.dept+"|"+r.name===open; })[0];
  if(cur){
    var adj=state.hrPayAdjust[open]||{};
    var dacts=[];
    if(cur.excessMin>0&&hrCanEdit()){
      dacts.push(["Duyệt OT phần dư","wc-excess-open",open,
        "primary","check"]);
      dacts.push(["Từ chối giờ dư","wc-excess-reject",open,
        "danger-tinted","x"]);
    }
    if(hrCanEdit()&&!cur.confirmedBy)
      dacts.push(["Sửa công","hr-pay-edit",open,
        "primary","edit"]);
    if(cur.missing>0)
      dacts.push(["Nhắc bổ sung chấm","hr-remind",
        "pay|"+open,"tinted","bell"]);
    else if(hrCanEdit()&&!cur.confirmedBy)
      dacts.push(["Chốt công kỳ","hr-pay-confirm",open,
        "primary","check"]);
    else if(hrCanEdit()&&cur.confirmedBy)
      dacts.push(["Mở chốt công","hr-pay-reopen",open,
        "gray","key"]);
    dacts.push(["Xem lương","hr-go","luong|",
      "gray","money"]);
    var drows=[["Kỳ tính lương","01–15/12/2026"],
      ["Ngày công",cur.days+" ngày"],
      ["Tổng giờ làm",payFmtHours(cur.hours)+" giờ"],
      ["OT đã duyệt",payFmtHours(cur.ot)+" giờ"],
      ["Ngày nghỉ đã duyệt",cur.leave+" ngày"],
      ["Lượt thiếu chấm",cur.missing+" lượt"
        +(cur.missing?" · thiếu lượt tính 0 giờ":"")],
      ["Giờ dư chưa tính",cur.excessMin
        ?wcFmt(cur.excessMin)
          +" · quá giờ chưa đăng kí OT, không tính công/lương"
        :"Không có giờ dư chờ giải trình"]].concat(
        wcExcessRows(cur.dept,cur.name)).concat([
      ["Trạng thái chốt",cur.status
        +(cur.confirmedBy?" · "+cur.confirmedBy
          +" · "+(cur.confirmedAt||""):"")],
      ["Người sửa công gần nhất",cur.editedBy
        ?cur.editedBy+" · "+(cur.editedAt||"")
        :"Chưa sửa trong kỳ này"]]);
    (adj.hist||[]).slice().reverse().forEach(function(hh){
      drows.push(["Vết · "+hh.t+" · "+hh.by,
        hh.act+(hh.detail?" · "+hh.detail:"")]);
    });
    h+=hrDetailPanel("Công lương của "+cur.name,
      hrDeptLabel(cur.dept)+" · "+cur.role,drows,dacts);
  }
  return h+"</div>";
};
/* June chốt 15:25 18/12/2026: Giám sát tính lương chỉ tổng
   quan tính lương; chi tiết chấm công từng ngày ở CHUNG ·
   Chấm công, không lặp bảng Chấm công hôm nay tại đây. */
CUSTOM.ktAttendance=function(){
  return payrollHTML();
};
var hrOrigAttendance=CUSTOM.attendance;
CUSTOM.attendance=function(sc){
  return payrollHTML();
};

/* ---------- Lương: khoản công từ đơn cũng có thao tác ---------- */
var hrOrigKtSalary=CUSTOM.ktSalary;
CUSTOM.ktSalary=function(sc){
  var h=hrOrigKtSalary(sc);
  var open=state.ktOpen["cong-luong"]||"";
  /* Thêm cột Thao tác vào bảng Công lương kỳ 12/2026 */
  var head='<th scope="col">Người duyệt</th></tr>';
  var idx=h.lastIndexOf(head);
  if(idx>=0&&state.donTuPay.length)
    h=h.slice(0,idx)
      +'<th scope="col">Người duyệt</th>'
      +'<th scope="col">Thao tác</th></tr>'
      +h.slice(idx+head.length);
  /* Gắn nút theo thứ tự dòng công trong state.donTuPay:
     tìm từng dòng theo tên + mã đơn trong phần bảng công */
  var marker="Công lương kỳ 12/2026 từ đơn từ đã duyệt";
  var pos=h.indexOf(marker);
  if(pos>=0&&state.donTuPay.length){
    var before=h.slice(0,pos), after=h.slice(pos);
    var n=0;
    after=after.replace(/<tr data-search="([^"]*)">([\s\S]*?)<\/tr>/g,
      function(row,search,inner){
        var x=state.donTuPay[n++];
        if(!x) return row;
        var id=String(n-1);
        var isOpen=open===id;
        var acts=[hrDetailBtn("cong-luong",id,isOpen)];
        if(hrCanEdit())
          acts.push(["Sửa","hr-cong-edit",id,
            "tinted","edit"]);
        else
          acts.push(["Nhắc HCNS","hr-remind",
            "hcns|"+x.dept+"|"+x.who,"gray","bell"]);
        return '<tr data-search="'+search
          +'" data-kt-row="cong-luong|'+id+'"'
          +(isOpen?' class="kt-open"':"")+'>'
          +inner+dtActsCell(acts)+'</tr>';
      });
    h=before+after;
  }
  var cur=open!==""?state.donTuPay[Number(open)]:null;
  if(cur){
    var dacts=[];
    if(hrCanEdit())
      dacts.push(["Sửa khoản công","hr-cong-edit",open,
        "primary","edit"]);
    dacts.push(["Xem đơn từ","hr-go","don-tu|",
      "gray","file"]);
    var drows=[["Khoản công",cur.kind],
      ["Số lượng",cur.qty],
      ["Đơn",cur.don],
      ["Kỳ lương",cur.period||"12/2026"],
      ["Người duyệt",cur.by],
      ["Người sửa gần nhất",cur.editedBy
        ?cur.editedBy+" · "+(cur.editedAt||"")
        :"Chưa sửa"]];
    (cur.hist||[]).slice().reverse().forEach(function(hh){
      drows.push(["Vết · "+hh.t+" · "+hh.by,
        hh.act+(hh.detail?" · "+hh.detail:"")]);
    });
    h+=hrDetailPanel("Khoản công của "+cur.who,
      hrDeptLabel(cur.dept),drows,dacts);
  }
  return h;
};

/* ---------- Biểu mẫu nhân sự ---------- */
function hrDeptOptions(selected){
  return hrDeptKeys().map(function(k){
    return {k:k,label:hrDeptLabel(k)};
  });
}
function hrRenamePerson(p,newName){
  var old=p.name;
  if(old===newName) return true;
  var dup=state.ktRoster.filter(function(x){
    return x!==p&&x.name===newName; })[0];
  if(dup){
    toast("err","Tên tài khoản “"+newName
      +"” đã có ở bộ phận "+hrDeptLabel(dup.dept)
      +" · không đổi trùng tên");
    return false;
  }
  var same=state.ktRoster.filter(function(x){
    return x.name===old; }).length;
  if(same>1){
    toast("err","Tên “"+old+"” đang dùng cho "+same
      +" tài khoản · giữ nguyên tên, chỉ sửa bộ phận/chức vụ");
    return false;
  }
  function walk(o,seen){
    if(!o||typeof o!=="object"||seen.has(o)) return;
    seen.add(o);
    Object.keys(o).forEach(function(k){
      var nk=k;
      if(k===old) nk=newName;
      else if(k.indexOf(old+"|")===0)
        nk=newName+k.slice(old.length);
      else if(k.indexOf("|"+old+"|")>=0)
        nk=k.split("|"+old+"|").join("|"+newName+"|");
      else if(k.slice(-(old.length+1))==="|"+old)
        nk=k.slice(0,k.length-old.length)+newName;
      if(nk!==k&&!(nk in o)){
        o[nk]=o[k]; delete o[k]; k=nk;
      }
      if(typeof o[k]==="string"&&o[k]===old) o[k]=newName;
      else walk(o[k],seen);
    });
  }
  walk(state,new WeakSet());
  p.name=newName;
  return true;
}
function hrOpenAddStaff(){
  if(!hrGuard()) return;
  state.__staffEditSource=null;
  var depts=hrDeptOptions();
  var fields=[
    ["employeeCode","Mã nhân viên","text","",
      "Ví dụ: NV001 · để trống hệ thống tự cấp"],
    ["name","Họ và tên *","text","",
      "Ví dụ: Nguyễn Văn A",1],
    ["dept","Bộ phận","select",
      depts.map(function(d){ return d.label; })],
    ["role","Chức vụ","text","","Ví dụ: Nhân viên Sale"],
    ["phone","SĐT *","tel","","Ví dụ: 0912 345 678",1],
    ["dob","Ngày sinh","date","",""],
    ["address","Địa chỉ *","text","",
      "Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành",1],
    ["gmail","Gmail làm việc","email","",
      "Ví dụ: ten@gmail.com"],
    ["joined","Ngày vào làm","date","",""],
    ["employmentStatus","Trạng thái","select",
      ["Đang làm","Nghỉ việc"]],
    ["workForm","Hình thức làm việc","select",
      ["Online","Offline","Parttime","Partner"]],
    ["workTime","Thời gian làm việc","text","08:30–18:00",
      "Ví dụ: 08:00–18:00 · Parttime đăng kí giờ từng ngày · Partner không lịch làm việc, không chấm công"],
    ["contractType","Loại hợp đồng","select",
      HR_CONTRACT_TYPES],
    ["contractEnd","Ngày hết hạn hợp đồng","date",
      "2027-12-31",""],
    ["docDue","Hạn bổ sung hồ sơ (nếu thiếu)","date","",""],
    ["base","Lương cơ bản (đ/tháng)","number",
      "","Ví dụ: 8.000.000 · bảng lương tự lấy"],
    ["kpi","(7) KPI thưởng doanh thu kỳ lương (đ)","number",
      "","Ví dụ: 1.000.000"]
  ];
  openModal("Thêm nhân sự",
    "Chỉ bắt buộc Họ và tên, SĐT, Địa chỉ; các trường còn lại "
    +"có thể bổ sung sau. Nhân sự mới hiện ngay ở Nhân sự, Hợp đồng & hồ sơ "
    +"và Lương. Đối tác (như Ship) không lịch làm việc, "
    +"không chấm công; dòng lương của đối tác tính theo "
    +"chuyến/phí, không tính giờ chấm công",
    '<div class="vt-staff-form-grid">'
      +fields.slice(0,15).map(fieldHTML).join("")
      +hrDocChecksHTML(null)
      +fields.slice(15).map(fieldHTML).join("")+'</div>', 
    "Thêm nhân sự",function(){
      var v=readForm(fields);
      if(!v){ toast("err",
          "Chưa đủ Họ và tên, SĐT và Địa chỉ bắt buộc");
        return; }
      var dc=hrDocRead();
      v.docItems=dc.items; v.docMissing=dc.missing;
      v.doc=dc.missing.length
        ?"Thiếu "+dc.missing.map(hrDocLow).join(", ")
        :"Đủ hồ sơ";
      var profileErr=hrValidateProfileFields(v);
      if(profileErr){ toast("err",profileErr); return; }
      var wtErr=String(v.workTime||"").trim()
        ?wcValidateWorkTime(v.workForm,v.workTime):"";
      if(wtErr){ toast("err",wtErr); return; }
      var name=v.name.trim(), role=v.role.trim();
      var dept=(depts.filter(function(d){
        return d.label===v.dept; })[0]||depts[0]).k;
      var employeeCode=(v.employeeCode||"").trim();
      if(employeeCode&&state.ktRoster.some(function(p){
          return String(p.employeeCode||"").toLowerCase()
            ===employeeCode.toLowerCase(); })){
        toast("err","Mã nhân viên "+employeeCode
          +" đã có người dùng"); return;
      }
      if(state.ktRoster.some(function(p){
          return p.name===name&&p.dept===dept; })){
        toast("err",name+" đã có trong bộ phận "
          +hrDeptLabel(dept)); return;
      }
      var needEnd=v.contractType==="Xác định thời hạn"
        ||v.contractType==="Thử việc"
        ||v.contractType==="Cộng tác viên / Parttime";
      /* v4.271226.94 (June 27/12/2026): ngoài Họ tên/SĐT/Địa chỉ,
         mọi trường đều không bắt buộc — ngày hết hạn hợp đồng và
         hạn bổ sung hồ sơ để trống vẫn lưu, bổ sung sau. */
      var p=ktPerson(name,dept,role,"Chưa đặt","Chưa cài",
        "Offline","","Mới thêm, chưa vào ca",
        needEnd&&v.contractEnd?hrFromIso(v.contractEnd):"—",v.doc);
      p.employeeCode=employeeCode;
      p.phone=(v.phone||"").trim();
      p.dob=v.dob||"";
      p.address=(v.address||"").trim();
      p.gmail=(v.gmail||"").trim().toLowerCase();
      p.joined=v.joined||"";
      p.employmentStatus=v.employmentStatus==="Nghỉ việc"
        ?"Nghỉ việc":"Đang làm";
      p.contractType=v.contractType;
      p.workTime=(v.workTime||"").trim();
      state.workForms=state.workForms||{};
      state.workForms[name]=v.workForm;
      p.docItems=v.docItems; p.docExtra="";
      p.docDue=v.doc!=="Đủ hồ sơ"&&v.docDue
        ?hrFromIso(v.docDue):"";
      if(v.docMissing.length){
        p.remindedTitle="Nhắc bổ sung hồ sơ: "+name;
        p.remindedDay="15/12/2026";
        p.remindedAt=nowTime()+" hôm nay";
        p.remindedBy=hrActor().label;
        pushNotif(dept,"he-thong",p.remindedTitle,
          "Còn thiếu: "
          +v.docMissing.map(hrDocLow).join(", ")
          +(p.docDue?" · hạn bổ sung "+p.docDue:"")
          +" · "+hrActor().label+" nhắc");
      }
      p.hrHist=[];
      hrTrace(p,"Thêm nhân sự",
        hrDeptLabel(dept)+" · "+role+" · "
        +v.contractType+" · hồ sơ: "+v.doc);
      state.ktRoster.push(p);
      var base=Number(String(v.base||"").replace(/\D/g,""))
        ||0;
      p.baseSalary=base;
      var kpi=Number(String(v.kpi||"").replace(/\D/g,""))
        ||0;
      state.ktSalary.push({
        id:"l"+Date.now(),name:name,dept:dept,
        base:base,bonus:kpi,kpi:kpi,mgr:0,allow:0,
        advance:0,bhxh:0,lunchH:0,fine:0,
        st:"Chưa chi",tone:"blue",
        editedBy:hrActor().label,
        editedAt:nowTime()+" hôm nay"});
      if(state.staffList) state.staffList.push(
        {name:name,role:role,dept:dept});
      closeModal();
      pushActivity(hrActor().name,"Thêm nhân sự "+name,
        hrDeptLabel(dept)+" · "+role
        +" · (1) "+fmtMoney(base)
        +" · (7) KPI "+fmtMoney(kpi));
      hrNotify(p,hrActor().label+" đã thêm nhân sự "+name,
        hrDeptLabel(dept)+" · "+role
        +" · nhắc nhân viên tự điền họ tên, SĐT, ngày sinh, địa chỉ, Gmail và ngày vào làm");
      state.ktOpen["nhan-su"]=hrId(p);
      toast("ok","Đã thêm nhân sự "+name+" vào "
        +hrDeptLabel(dept)
        +" · hiện ở Nhân sự, Chấm công, Hợp đồng và Lương");
      renderPreservingScroll();
    });
}
function hrOpenEditStaff(arg){
  if(!hrGuard()) return;
  var p=hrPerson(arg); if(!p) return;
  hrInit(p);
  state.__staffEditSource={
    sourceId:p.sourceId||p.legacyId||p.id||"",
    origName:p.name,origDept:p.dept,origRole:p.role};
  var depts=hrDeptOptions();
  /* v4.271226.94 (June 27/12/2026): chỉ Họ và tên, SĐT, Địa chỉ
     bắt buộc khi thêm/sửa; mọi trường còn lại để trống vẫn lưu,
     bổ sung sau. */
  var fields=[
    ["employeeCode","Mã nhân viên","text",
      p.employeeCode||"","Ví dụ: NV001"],
    ["name","Họ và tên *","text",p.name,"",1],
    ["dept","Bộ phận","select",
      depts.map(function(d){ return d.label; }),
      hrDeptLabel(p.dept)],
    ["role","Chức vụ","text",p.role||"",""],
    ["phone","SĐT *","tel",p.phone||"",
      "Ví dụ: 0912 345 678",1],
    ["dob","Ngày sinh","date",hrIsoOf(p.dob)||"",""],
    ["address","Địa chỉ *","text",p.address||"",
      "Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành",1],
    ["gmail","Gmail làm việc","email",p.gmail||"",
      "Ví dụ: ten@gmail.com"],
    ["joined","Ngày vào làm","date",
      hrIsoOf(p.joined||p.startDate)||"",""],
    ["employmentStatus","Trạng thái","select",
      ["Đang làm","Nghỉ việc"],hrEmploymentStatus(p)],
    ["workForm","Hình thức làm việc","select",
      ["Online","Offline","Parttime","Partner"],wcWorkForm(p)],
    ["workTime","Thời gian làm việc","text",
      p.workTime||fixedShiftOf(p)||"",
      "Ví dụ: 08:00–18:00 · Parttime đăng kí giờ từng ngày · Partner không lịch làm việc, không chấm công"],
    ["baseSalary","Lương cơ bản (đ/tháng)","number",
      String(wcBaseSalary(p)||""),
      "Bảng lương tự lấy · kỳ chưa chốt cập nhật ngay"],
    ["contractType","Loại hợp đồng","select",
      HR_CONTRACT_TYPES,
      HR_CONTRACT_TYPES.indexOf(p.contractType)>=0
        ?p.contractType:"Chưa có hợp đồng"],
    ["contractEnd","Ngày hết hạn hợp đồng","date",
      hrIsoOf(p.contractEnd)||"",""],
    ["docOther","Mục hồ sơ thiếu khác (nếu có)","text",
      p.docExtra||"","Ví dụ: bản sao bằng cấp"],
    ["docDue","Hạn bổ sung hồ sơ (nếu thiếu)","date",
      hrIsoOf(p.docDue)||"",""],
    ["note","Lý do sửa (ghi vết)","textarea","",
      "Ví dụ: chuyển bộ phận theo quyết định…"]
  ];
  openModal("Sửa nhân sự · "+p.name,
    hrDeptLabel(p.dept)+" · "+(p.role||"Chưa điền chức vụ")
    +" · chỉ bắt buộc Họ và tên, SĐT, Địa chỉ"
    +" · sửa xong hiện ngay ở các màn liên quan",
    '<div class="vt-staff-form-grid">'
      +fields.slice(0,-1).map(fieldHTML).join("")
      +hrDocChecksHTML(p)
      +fields.slice(-1).map(fieldHTML).join("")+'</div>',
    "Cập nhật",function(){
      var v=readForm(fields);
      if(!v){ toast("err",
          "Chưa đủ Họ và tên, SĐT và Địa chỉ bắt buộc");
        return; }
      var profileErr=hrValidateProfileFields(v);
      if(profileErr){ toast("err",profileErr); return; }
      /* Ngoài 3 trường bắt buộc, trường còn lại để trống vẫn lưu;
         mã nhân viên để trống giữ mã cũ, không xóa danh tính. */
      var newBase=Number(String(v.baseSalary||"")
        .replace(/\D/g,""))||0;
      var newName=(v.name||"").trim();
      var role=(v.role||"").trim();
      var dept=(depts.filter(function(d){
        return d.label===v.dept; })[0]||depts[0]).k;
      var oldName=p.name, oldDept=p.dept, oldRole=p.role;
      var oldCode=p.employeeCode||"";
      var employeeCode=(v.employeeCode||"").trim()||oldCode;
      var oldStatus=hrEmploymentStatus(p);
      var oldForm=wcWorkForm(p), oldTime=wcWorkTime(p);
      var oldBase=wcBaseSalary(p);
      var oldContract=[p.contractType||"",p.contractEnd||"",
        p.doc||"",p.docDue||""].join("|");
      var oldProfile=[p.phone,p.dob,p.address,p.gmail,
        p.joined].join("|");
      if(state.ktRoster.some(function(x){
          return x!==p&&x.name===newName
            &&x.dept===dept; })){
        toast("err",newName+" đã có trong bộ phận "
          +hrDeptLabel(dept)); return;
      }
      if(employeeCode&&state.ktRoster.some(function(x){
          return x!==p&&String(x.employeeCode||"").toLowerCase()
            ===employeeCode.toLowerCase(); })){
        toast("err","Mã nhân viên "+employeeCode
          +" đã có người dùng"); return;
      }
      if(newName!==oldName&&!hrRenamePerson(p,newName))
        return;
      p.employeeCode=employeeCode;
      p.dept=dept; p.role=role;
      p.phone=(v.phone||"").trim();
      p.dob=v.dob||"";
      p.address=(v.address||"").trim();
      p.gmail=(v.gmail||"").trim().toLowerCase();
      p.joined=v.joined||"";
      p.employmentStatus=v.employmentStatus==="Nghỉ việc"
        ?"Nghỉ việc":"Đang làm";
      p.workTime=(v.workTime||"").trim();
      p.baseSalary=newBase;
      /* Bổ sung mọi trường đang hiện ở chi tiết ngay trong form
         sửa; hợp đồng/hồ sơ/hạn bổ sung đều không bắt buộc. */
      var dc=hrDocRead();
      var docExtra=(v.docOther||"").trim()
        .replace(/^Thiếu\s+/i,"");
      var docMissing=dc.missing.map(hrDocLow)
        .concat(docExtra?[docExtra]:[]);
      p.contractType=v.contractType||"Chưa có hợp đồng";
      p.contractEnd=v.contractEnd?hrFromIso(v.contractEnd):"—";
      p.docItems=dc.items;
      p.docExtra=docExtra;
      p.doc=docMissing.length
        ?"Thiếu "+docMissing.join(", "):"Đủ hồ sơ";
      p.docDue=docMissing.length&&v.docDue
        ?hrFromIso(v.docDue):"";
      state.workForms=state.workForms||{};
      state.workForms[newName]=v.workForm;
      /* Bảng/chi tiết/menu liên quan dùng nhiều danh sách gương:
         cập nhật tất cả ngay, không chờ tải lại mới đổi bộ phận. */
      state.staffList=(state.staffList||[]).filter(function(x){
        return x.name!==oldName; });
      state.staffList.push({name:newName,role:role,dept:dept,
        employeeCode:employeeCode});
      function syncDeptNames(list,deptKey){
        if(!Array.isArray(list))return;
        var i=list.indexOf(oldName);
        if(i>=0)list.splice(i,1);
        if(dept===deptKey&&list.indexOf(newName)<0)list.push(newName);
      }
      try{syncDeptNames(SALE9,"sale");}catch(e){}
      try{syncDeptNames(SHIP5,"ship");}catch(e){}
      try{syncDeptNames(KHO_STAFF,"kho");}catch(e){}
      if(dept==="sale"){
        var sp=(state.salePeople||[]).filter(function(x){
          return x.name===newName; })[0];
        if(!sp&&Array.isArray(state.salePeople)){
          sp={name:newName,workHours:p.workTime||"",mode:v.workForm,
            today:{orders:0,lead:0,newOrders:0,rev:0,
              reported:false,reportTime:"",note:"",edited:""},
            month:{orders:0,lead:0,newOrders:0,rev:0,revTarget:0,
              ordersTarget:0,profit:0,profitTarget:0},
            attitude:[0,0,0,0],attitudeBy:"",errors:[],review:null};
          state.salePeople.push(sp);
        }
        if(sp){ sp.mode=v.workForm;
          if(p.workTime) sp.workHours=p.workTime; }
      }else if(Array.isArray(state.salePeople)){
        state.salePeople=state.salePeople.filter(function(x){
          return x.name!==newName; });
      }
      /* Lương cơ bản ở Nhân sự là nguồn của cột (1):
         kỳ chưa chốt cập nhật ngay, kỳ đã chốt giữ số cũ */
      var salRow=state.ktSalary.filter(function(x){
        return x.name===newName&&x.dept===dept; })[0];
      if(salRow&&!(state.ktPayroll
          &&state.ktPayroll.locked))
        salRow.base=newBase;
      if(dept!==oldDept||newName!==oldName){
        state.ktSalary.forEach(function(x){
          if(x.name===newName) x.dept=dept; });
        state.ktLeave.forEach(function(x){
          if(x.name===newName) x.dept=dept; });
        (state.donTu||[]).forEach(function(d){
          if(d.who===newName) d.dept=dept; });
        (state.donTuPay||[]).forEach(function(x){
          if(x.who===newName) x.dept=dept; });
        if(state.hrPayAdjust[oldDept+"|"+newName]
            &&oldDept!==dept){
          state.hrPayAdjust[dept+"|"+newName]
            =state.hrPayAdjust[oldDept+"|"+newName];
          delete state.hrPayAdjust[oldDept+"|"+newName];
        }
        ["pinValues","keyLast"].forEach(function(store){
          if(state[store]
              &&state[store][oldDept+"|"+newName]!=null
              &&oldDept!==dept){
            state[store][dept+"|"+newName]
              =state[store][oldDept+"|"+newName];
            delete state[store][oldDept+"|"+newName];
          }
        });
      }
      var changes=[];
      if(newName!==oldName)
        changes.push("tên "+oldName+" → "+newName);
      if(dept!==oldDept)
        changes.push("bộ phận "+hrDeptLabel(oldDept)
          +" → "+hrDeptLabel(dept));
      if(employeeCode!==oldCode)
        changes.push("mã nhân viên "+(oldCode||"chưa có")
          +" → "+employeeCode);
      if(role!==oldRole)
        changes.push("chức vụ "+oldRole+" → "+role);
      if([p.phone,p.dob,p.address,p.gmail,p.joined]
          .join("|")!==oldProfile)
        changes.push("thông tin cá nhân");
      if(p.employmentStatus!==oldStatus)
        changes.push("trạng thái "+oldStatus+" → "
          +p.employmentStatus);
      if(v.workForm!==oldForm)
        changes.push("hình thức làm việc "+oldForm+" → "
          +v.workForm);
      if(wcWorkTime(p)!==oldTime)
        changes.push("thời gian làm việc "+oldTime+" → "
          +wcWorkTime(p));
      if([p.contractType||"",p.contractEnd||"",p.doc||"",
          p.docDue||""].join("|")!==oldContract)
        changes.push("hợp đồng/hồ sơ "+p.contractType
          +" · hết hạn "+p.contractEnd+" · "+p.doc
          +(p.docDue?" · hạn bổ sung "+p.docDue:""));
      if(newBase!==oldBase)
        changes.push("lương cơ bản "+fmtMoney(oldBase)
          +" → "+fmtMoney(newBase)
          +(state.ktPayroll&&state.ktPayroll.locked
            ?" · lương kỳ 12/2026 đã chốt, áp từ kỳ sau"
            :" · bảng lương kỳ chưa chốt đã cập nhật"));
      p.remindedTitle="";
      var detail=(changes.length?changes.join(" · ")
        :"cập nhật thông tin nhân sự")
        +((v.note||"").trim()?" · lý do: "+v.note.trim():"");
      hrTrace(p,"Sửa nhân sự",detail);
      closeModal();
      pushActivity(hrActor().name,
        "Sửa nhân sự "+newName,detail);
      hrNotify(p,hrActor().label+" đã sửa nhân sự "
        +newName,detail);
      state.ktOpen["nhan-su"]=hrId(p);
      toast("ok","Đã lưu nhân sự "+newName+" · "+detail);
      renderPreservingScroll();
    });
}

/* ---------- Biểu mẫu hợp đồng / gia hạn / hồ sơ ---------- */
function hrContractFields(p,onlyDoc){
  var fields=[];
  if(!onlyDoc){
    fields.push(["contractType","Loại hợp đồng","select",
      HR_CONTRACT_TYPES,p.contractType]);
    fields.push(["contractEnd","Ngày hết hạn hợp đồng",
      "date",hrIsoOf(p.contractEnd),""]);
  }
  fields.push(["docOther","Mục thiếu khác (nếu có)","text",
    p.docExtra||"","Ví dụ: bản sao bằng cấp"]);
  fields.push(["docDue","Hạn bổ sung hồ sơ","date",
    hrIsoOf(p.docDue),""]);
  fields.push(["note","Ghi chú / lý do (ghi vết)",
    "textarea","","Ví dụ: đã nhận bản sao CCCD ngày…"]);
  return fields;
}
function hrSaveContract(p,v,onlyDoc,actLabel){
  var missing=v.docMissing||[];
  var extra=(v.docOther||"").trim()
    .replace(/^Thiếu\s+/i,"");
  var missTxt=missing.map(hrDocLow)
    .concat(extra?[extra]:[]);
  var doc=missTxt.length
    ?"Thiếu "+missTxt.join(", "):"Đủ hồ sơ";
  if(missTxt.length&&!v.docDue){
    toast("err","Còn thiếu "+missTxt.join(", ")
      +" · chưa chọn hạn bổ sung");
    return false;
  }
  var oldType=p.contractType, oldEnd=p.contractEnd,
      oldDoc=p.doc;
  if(!onlyDoc){
    var needEnd=v.contractType==="Xác định thời hạn"
      ||v.contractType==="Thử việc"
      ||v.contractType==="Cộng tác viên / Parttime";
    if(needEnd&&!v.contractEnd){
      toast("err","Chưa chọn ngày hết hạn hợp đồng");
      return false;
    }
    p.contractType=v.contractType;
    p.contractEnd=needEnd?hrFromIso(v.contractEnd):"—";
  }
  p.docItems=v.docItems||p.docItems;
  p.docExtra=extra;
  p.doc=doc;
  p.docDue=doc!=="Đủ hồ sơ"?hrFromIso(v.docDue):"";
  var changes=[];
  if(p.contractType!==oldType)
    changes.push("loại "+oldType+" → "+p.contractType);
  if(p.contractEnd!==oldEnd)
    changes.push("hết hạn "+oldEnd+" → "+p.contractEnd);
  if(doc!==oldDoc)
    changes.push("hồ sơ "+oldDoc+" → "+doc);
  p.remindedTitle="";
  var detail=(changes.length?changes.join(" · ")
    :"giữ nguyên thông tin")
    +(p.docDue?" · hạn bổ sung "+p.docDue:"")
    +(v.note&&v.note.trim()
      ?" · "+v.note.trim():"");
  hrTrace(p,actLabel,detail);
  pushActivity(hrActor().name,
    actLabel+" của "+p.name,detail);
  if(missTxt.length){
    /* Ô nào chưa tick thì nhắc đúng ô đó cho nhân sự */
    var rTitle="Nhắc bổ sung hồ sơ: "+p.name;
    var rDetail="Còn thiếu: "+missTxt.join(", ")
      +" · hạn bổ sung "+p.docDue
      +" · "+hrActor().label+" nhắc";
    p.remindedTitle=rTitle;
    p.remindedDay="15/12/2026";
    p.remindedAt=nowTime()+" hôm nay";
    p.remindedBy=hrActor().label;
    hrTrace(p,rTitle,rDetail);
    pushNotif(p.dept,"he-thong",rTitle,rDetail);
    if(p.dept!=="hcns"&&state.dept!=="hcns")
      pushNotif("hcns","he-thong",rTitle,rDetail);
    pushActivity(hrActor().name,rTitle,rDetail);
    detail+=" · đã nhắc "+p.name+" bổ sung: "
      +missTxt.join(", ");
  }else{
    hrNotify(p,hrActor().label+" đã "
      +actLabel.toLowerCase()+" của "+p.name,detail);
  }
  return detail;
}
function hrOpenContractEdit(arg,onlyDoc){
  if(!hrGuard()) return;
  var p=hrPerson(arg); if(!p) return;
  hrInit(p);
  var fields=hrContractFields(p,onlyDoc);
  var splitAt=onlyDoc?0:2;
  openModal((onlyDoc?"Cập nhật hồ sơ · "
      :"Sửa hợp đồng · ")+p.name,
    hrDeptLabel(p.dept)+" · "+p.role+" · "
    +p.contractType+" · hết hạn "
    +(p.contractEnd||"—")+" · hồ sơ: "+p.doc,
    fields.slice(0,splitAt).map(fieldHTML).join("")
      +hrDocChecksHTML(p)
      +fields.slice(splitAt).map(fieldHTML).join(""),
    onlyDoc?"Lưu hồ sơ":"Lưu hợp đồng",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa đủ thông tin"); return; }
      var dc=hrDocRead();
      v.docItems=dc.items; v.docMissing=dc.missing;
      var detail=hrSaveContract(p,v,onlyDoc,
        onlyDoc?"Cập nhật hồ sơ":"Sửa hợp đồng");
      if(detail===false) return;
      closeModal();
      state.ktOpen["hop-dong"]=hrId(p);
      toast("ok","Đã lưu "+(onlyDoc?"hồ sơ":"hợp đồng")
        +" của "+p.name+" · "+detail);
      renderPreservingScroll();
    });
}
