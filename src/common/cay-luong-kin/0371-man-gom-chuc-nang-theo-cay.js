"use strict";
document.addEventListener("click",function(e){
  var btn=e.target.closest?e.target.closest(".info-bulb-btn"):null;
  if(!btn) return;
  e.preventDefault();
  e.stopPropagation();
  if(btn.id==="cfgInfoBulb"){
    infoBulbModalOpen=true;
    openModal("Hướng dẫn tùy chỉnh giao diện","",
      '<div class="info-bulb-body"><ul><li>'
      +esc(infoCfgHintText)+"</li></ul></div>","",null);
    infoBulbModalOpen=false;
    return;
  }
  if(btn.classList.contains("modal-info-bulb")){
    var box=document.querySelector(".modal-info-box");
    if(box){
      box.hidden=!box.hidden;
      btn.setAttribute("aria-expanded",String(!box.hidden));
    }
    return;
  }
  infoOpenBulb();
},true);


/* ===== Tính công theo thời gian đăng kí + Lương cơ bản
   ở Nhân sự (June chốt 15:44–15:45 18/12/2026) =====
   Ca đăng kí 08:00–18:00, chấm ra 18:50 mà không đăng kí
   OT thì hệ thống chỉ tính theo ca đăng kí, 50 phút dư
   không tính công/lương. Giờ dư (giờ thực tế ra − vào
   trừ giờ tính công) chỉ quản lí/HCNS/Admin/Giám đốc thấy
   ở Chấm công CHUNG và Giám sát tính lương, nhân viên
   thường không thấy (June chốt 15:56 18/12/2026); có giải
   trình thì HCNS/Admin duyệt, phần dư mới cộng vào OT,
   công và cột (4)
   lương. OT đăng kí trước được duyệt cũng cộng tự động.
   Chi tiết Nhân sự hiện hình thức làm việc, thời gian
   làm việc và Lương cơ bản; bảng lương cột (1) tự lấy
   Lương cơ bản ở Nhân sự, sửa ở Nhân sự cập nhật lương
   kỳ chưa chốt, kỳ đã chốt giữ số đã chốt. */
state.otBonusMin=state.otBonusMin||{};
if(!state.otExcess) state.otExcess=[
  {id:"DU-01",who:"Bùi Linh",dept:"ketoan",
   day:"2026-12-14",reg:"08:00–18:00",in:"08:00",
   out:"18:50",excessMin:50,status:"Chờ giải trình",
   explain:"",decidedBy:"",approvedMin:0},
  {id:"DU-02",who:"Vũ Thùy Linh",dept:"sale",
   day:"2026-12-13",reg:"08:30–18:00",in:"08:03",
   out:"18:40",excessMin:67,status:"Chờ duyệt",
   explain:"Chốt đơn khách hẹn tối, đã báo quản lí",
   decidedBy:"",approvedMin:0},
  {id:"DU-03",who:"Đoàn Thị Phương Mai",dept:"kho",
   day:"2026-12-12",reg:"08:30–18:00",in:"07:45",
   out:"18:30",excessMin:75,status:"Chờ duyệt",
   explain:"Kiểm tra tồn cua thịt cuối ca",
   decidedBy:"",approvedMin:0}
];
function wcMins(t){
  var q=String(t||"").split(":");
  return q.length===2?Number(q[0])*60+Number(q[1]):null;
}
function wcClock(m){
  m=Math.max(0,Math.round(m));
  return (Math.floor(m/60)<10?"0":"")+Math.floor(m/60)
    +":"+(m%60<10?"0":"")+(m%60);
}
function wcFmt(m){
  m=Math.round(m||0);
  if(!m) return "0 phút";
  var h=Math.floor(m/60),mm=m%60;
  return (h?h+" giờ":"")+(h&&mm?" ":"")
    +(mm?mm+" phút":"");
}
function wcWorkForm(p){ return defaultModeLabel(p); }
function wcWorkTime(p){
  if(wcWorkForm(p)==="Đối tác")
    return "Đối tác · không lịch làm việc, không chấm công";
  if(wcWorkForm(p)==="Parttime"){
    var t=(state.shiftTimes||{})[p.name+"|"+wsIso(WS_TODAY)];
    if(t) return t+" · đăng kí giờ từng ngày";
    return p.workTime
      ?p.workTime+" · đăng kí giờ từng ngày"
      :"Đăng kí giờ từng ngày";
  }
  return fixedShiftOf(p)||"Chưa điền";
}
function wcBaseSalary(p){
  if(p.baseSalary==null){
    var x=state.ktSalary.filter(function(v){
      return v.name===p.name&&v.dept===p.dept; })[0];
    p.baseSalary=x?x.base:0;
  }
  return p.baseSalary||0;
}
function wcBaseTxt(p){
  var b=wcBaseSalary(p);
  return b?fmtMoney(b)+"/tháng"
    :(wcWorkForm(p)==="Parttime"
      ?"0đ · Parttime tính theo giờ đăng kí"
      :wcWorkForm(p)==="Đối tác"
        ?"Đối tác · tính theo chuyến/phí, không chấm công"
        :"Chưa điền");
}
state.ktRoster.forEach(wcBaseSalary);
function wcValidateWorkTime(form,wt){
  wt=String(wt||"").trim();
  if(!wt) return (form==="Parttime"||form==="Đối tác")?""
    :"Chưa điền thời gian làm việc, ví dụ 08:00–18:00";
  var ok=wt.split("·").every(function(seg){
    var m=seg.trim().match(
      /^(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})$/);
    return m&&Number(m[1])*60+Number(m[2])
      <Number(m[3])*60+Number(m[4]);
  });
  return ok?"":"Thời gian làm việc chưa đúng, ví dụ "
    +"08:00–18:00 hoặc 08:30–12:00 · 13:30–18:00";
}
function wcRegWindow(person,date){
  var iso=wsIso(date), mode=wsModeOn(person,date);
  var code=saleShiftCode(person,date);
  if(code==="P"||code==="Đ"||code==="NGHI"||mode==="off")
    return {label:"Nghỉ",from:null,to:null,iso:iso};
  var time=mode==="parttime"
    ?((state.shiftTimes||{})[person.name+"|"+iso]||"")
    :shiftTimeOf(person,date,code);
  var times=String(time||"").match(/\d{1,2}:\d{2}/g)||[];
  if(times.length<2)
    return {label:time||"Chưa đăng kí giờ",
      from:null,to:null,iso:iso};
  return {label:time,from:wcMins(times[0]),
    to:wcMins(times[times.length-1]),iso:iso};
}
function wcCalc(person,date,inT,outT){
  var reg=wcRegWindow(person,date);
  var i=wcMins(inT),o=wcMins(outT);
  var raw=(i!=null&&o!=null&&o>i)?o-i:0;
  var segs=[],otSegs=[];
  if(reg.from!=null) segs.push([reg.from,reg.to]);
  (state.otList||[]).forEach(function(x){
    if(x.who===person.name&&x.day===reg.iso
        &&x.status==="Đã duyệt"){
      var seg=[wcMins(x.from),wcMins(x.to)];
      if(seg[0]!=null&&seg[1]!=null&&seg[1]>seg[0]){
        segs.push(seg); otSegs.push(seg);
      }
    }
  });
  function unionMin(list){
    if(!raw) return 0;
    var parts=list.map(function(seg){
      return [Math.max(seg[0],i),Math.min(seg[1],o)];
    }).filter(function(seg){ return seg[1]>seg[0]; })
      .sort(function(a,b){ return a[0]-b[0]; });
    var total=0,cur=null;
    parts.forEach(function(seg){
      if(!cur){ cur=seg.slice(); return; }
      if(seg[0]<=cur[1]) cur[1]=Math.max(cur[1],seg[1]);
      else{ total+=cur[1]-cur[0]; cur=seg.slice(); }
    });
    if(cur) total+=cur[1]-cur[0];
    return total;
  }
  var paid=unionMin(segs);
  var paidReg=reg.from!=null
    ?unionMin([[reg.from,reg.to]]):0;
  return {reg:reg,regLabel:reg.label,rawMin:raw,
    paidMin:paid,paidRegMin:paidReg,
    otMin:Math.max(0,paid-paidReg),
    excessMin:Math.max(0,raw-paid)};
}
function wcExcessPending(dept,name){
  return (state.otExcess||[]).filter(function(x){
    return x.dept===dept&&x.who===name
      &&(x.status==="Chờ giải trình"
        ||x.status==="Chờ duyệt");
  });
}
function wcExcessPendingMin(dept,name){
  return wcExcessPending(dept,name).reduce(
    function(t,x){ return t+x.excessMin; },0);
}
function wcExcessRows(dept,name){
  return (state.otExcess||[]).filter(function(x){
    return x.dept===dept&&x.who===name;
  }).map(function(x){
    return ["Giờ dư "+x.day.split("-").reverse().join("/"),
      "Ca đăng kí "+x.reg+" · vào "+x.in+" · ra "+x.out
      +" · dư "+wcFmt(x.excessMin)+" · "+x.status
      +(x.explain?" · Giải trình: "+x.explain:"")
      +(x.decidedBy?" · "+x.decidedBy:"")];
  });
}
function wcAddOtBonus(dept,name,min){
  if(!min) return;
  state.otBonusMin=state.otBonusMin||{};
  var k=dept+"|"+name;
  state.otBonusMin[k]=(state.otBonusMin[k]||0)+min;
}
function wcActorLabel(){
  return typeof dtActor==="function"?dtActor().label
    :DEPTS[state.dept].user;
}
function wcApproveExcess(x,approveMin,explain){
  approveMin=Math.min(approveMin,x.excessMin);
  var remaining=x.excessMin-approveMin;
  var actor=wcActorLabel();
  x.status="Đã duyệt";
  x.approvedMin=approveMin;
  x.explain=explain||x.explain;
  x.decidedBy=actor;
  x.decidedAt=nowTime()+" hôm nay";
  wcAddOtBonus(x.dept,x.who,approveMin);
  /* Ghi vào Lịch sử OT đúng khoảng dư được duyệt:
     phần sau giờ đăng kí trước, phần vào sớm sau */
  var regTimes=String(x.reg).match(/\d{1,2}:\d{2}/g)||[];
  var regFrom=wcMins(regTimes[0]),regTo=wcMins(
    regTimes[regTimes.length-1]);
  var inM=wcMins(x.in),outM=wcMins(x.out);
  var left=approveMin;
  function addOt(from,to){
    if(to<=from) return;
    state.otList.unshift({id:"OT-DU-"+Date.now()+"-"
        +Math.floor(Math.random()*1000),
      who:x.who,dept:x.dept,day:x.day,
      from:wcClock(from),to:wcClock(to),
      mode:(state.workForms||{})[x.who]||"Offline",
      why:"Giải trình giờ dư: "+x.explain,
      status:"Đã duyệt",by:actor,payCounted:true});
  }
  if(regTo!=null&&outM>regTo&&left>0){
    var late=Math.min(left,outM-regTo);
    addOt(regTo,regTo+late); left-=late;
  }
  if(regFrom!=null&&inM<regFrom&&left>0){
    var early=Math.min(left,regFrom-inM);
    addOt(regFrom-early,regFrom); left-=early;
  }
  if(left>0&&outM!=null) addOt(outM-left,outM);
  state.donTuPay.unshift({who:x.who,dept:x.dept,
    kind:"Giờ OT giải trình đã duyệt",
    qty:wcFmt(approveMin),don:x.id,period:"12/2026",
    by:actor});
  if(remaining>0)
    state.otExcess.unshift({id:x.id+"-còn",who:x.who,
      dept:x.dept,day:x.day,reg:x.reg,in:x.in,out:x.out,
      excessMin:remaining,status:"Chờ giải trình",
      explain:"",decidedBy:"",approvedMin:0});
  var p=hrPerson(x.dept+"|"+x.who);
  if(p) hrTrace(p,"Duyệt OT phần dư",
    x.day.split("-").reverse().join("/")+" · ca "+x.reg
    +" · vào "+x.in+" · ra "+x.out+" · duyệt "
    +wcFmt(approveMin)+" · giải trình: "+x.explain);
  pushNotif(x.dept,"he-thong",
    actor+" đã duyệt OT phần dư của "+x.who,
    wcFmt(approveMin)+" · đã cộng vào công và lương kỳ");
  pushActivity(actor,"Duyệt OT phần dư của "+x.who,
    wcFmt(approveMin)+" · giải trình: "+x.explain);
  return approveMin;
}
function wcOpenExcess(dept,name){
  if(!hrCanEdit()){
    toast("err","Chỉ HCNS/Admin duyệt OT phần dư được");
    return;
  }
  if(name===DEPTS[state.dept].user){
    toast("err","Không tự duyệt giờ dư của chính mình");
    return;
  }
  var list=wcExcessPending(dept,name);
  if(!list.length){
    toast("ok",name+" không còn giờ dư chờ duyệt");
    return;
  }
  var x=list[0];
  var fields=[
    ["minutes","Số phút duyệt OT","number",
      String(x.excessMin),
      "Tối đa "+x.excessMin+" phút",1],
    ["explain","Giải trình của nhân viên (cần nhập)",
      "textarea","",
      x.explain?"Để trống nếu giữ giải trình đã gửi"
        :"Nhập giải trình cụ thể",
      x.explain?0:1]];
  openModal("Duyệt OT phần dư · "+x.who,
    x.day.split("-").reverse().join("/")
    +" · ca đăng kí "+x.reg+" · vào "+x.in
    +" · ra "+x.out+" · dư "+wcFmt(x.excessMin)
    +" chưa tính công/lương"
    +(x.explain?" · Giải trình đã gửi: "+x.explain:"")
    +(list.length>1?" · còn "+list.length
      +" lượt dư, duyệt lượt cũ nhất trước":""),
    fields.map(fieldHTML).join(""),
    "Duyệt OT phần dư",function(){
      var v=readForm(fields);
      if(!v){ toast("err",
        "Chưa đủ số phút và giải trình"); return; }
      var mins=Number(String(v.minutes).replace(/\D/g,""));
      if(!mins||mins<=0||mins>x.excessMin){
        toast("err","Số phút duyệt cần từ 1 đến "
          +x.excessMin); return; }
      var explain=v.explain.trim()||x.explain;
      if(!explain){
        toast("err","Chưa nhập giải trình của nhân viên");
        return; }
      var done=wcApproveExcess(x,mins,explain);
      closeModal();
      toast("ok","Đã duyệt OT phần dư "+wcFmt(done)
        +" cho "+x.who
        +" · đã cộng vào công và cột (4) lương");
      renderPreservingScroll();
    });
}
function wcRejectExcess(dept,name){
  if(!hrCanEdit()){
    toast("err","Chỉ HCNS/Admin xử lí giờ dư được");
    return;
  }
  var list=wcExcessPending(dept,name);
  if(!list.length) return;
  var x=list[0];
  openModal("Từ chối giờ dư · "+x.who,
    x.day.split("-").reverse().join("/")
    +" · ca đăng kí "+x.reg+" · vào "+x.in
    +" · ra "+x.out+" · dư "+wcFmt(x.excessMin)
    +" · từ chối thì phần dư không tính công/lương",
    fieldHTML(["reason","Lý do từ chối (cần nhập)",
      "textarea","","Nhập lý do cụ thể",1]),
    "Từ chối giờ dư",function(){
      var v=readForm([["reason","Lý do","textarea",
        "","",1]]);
      if(!v){ toast("err","Chưa nhập lý do từ chối");
        return; }
      x.status="Từ chối";
      x.decidedBy=wcActorLabel();
      x.rejectReason=v.reason.trim();
      x.explain=x.explain
        ?x.explain+" · Từ chối: "+v.reason.trim()
        :"Từ chối: "+v.reason.trim();
      closeModal();
      pushNotif(x.dept,"he-thong",
        wcActorLabel()+" đã từ chối giờ dư của "+x.who,
        wcFmt(x.excessMin)+" · lý do: "+v.reason.trim());
      pushActivity(wcActorLabel(),
        "Từ chối giờ dư của "+x.who,v.reason.trim());
      toast("ok","Đã từ chối giờ dư của "+x.who
        +" · không tính công/lương");
      renderPreservingScroll();
    });
}
function wcTodayRecord(person){
  var a=wsAttOf(person);
  var wc=wcCalc(person,WS_TODAY,a.in,a.out);
  if(!wc.excessMin) return null;
  var iso=wsIso(WS_TODAY);
  var x=wcExcessPending(person.dept,person.name)
    .filter(function(v){ return v.day===iso; })[0];
  if(!x){
    x={id:"DU-"+iso.replace(/-/g,"")+"-"
        +Math.floor(Math.random()*10000),
      who:person.name,dept:person.dept,day:iso,
      reg:wc.regLabel,in:a.in,out:a.out,
      excessMin:wc.excessMin,status:"Chờ giải trình",
      explain:"",decidedBy:"",approvedMin:0};
    state.otExcess.unshift(x);
  }else{
    x.reg=wc.regLabel; x.in=a.in; x.out=a.out;
    x.excessMin=wc.excessMin;
  }
  return x;
}
function wcExplainToday(){
  if(!attCanSeeExcess()){
    toast("err","Giờ dư do quản lí/HCNS xử lí");
    return;
  }
  var me=wsMe(), x=wcTodayRecord(me);
  if(!x){
    toast("ok","Hôm nay bạn không có giờ dư chưa tính");
    return;
  }
  openModal("Giải trình giờ dư hôm nay",
    "Ca đăng kí "+x.reg+" · vào "+x.in+" · ra "+x.out
    +" · dư "+wcFmt(x.excessMin)
    +" chưa tính công/lương · HCNS duyệt mới cộng OT"
    +(x.explain?" · Giải trình đã gửi: "+x.explain:""),
    fieldHTML(["explain","Giải trình (cần nhập)",
      "textarea","",
      x.explain?"Để trống nếu giữ giải trình đã gửi"
        :"Ví dụ: chốt đơn khách hẹn tối, đã báo quản lí",
      x.explain?0:1]),
    "Gửi giải trình",function(){
      var v=readForm([["explain","Giải trình",
        "textarea","","",x.explain?0:1]]);
      if(!v){ toast("err","Chưa nhập giải trình");
        return; }
      x.explain=v.explain.trim()||x.explain;
      x.status="Chờ duyệt";
      closeModal();
      ["hcns","admin"].forEach(function(dk){
        if(dk!==state.dept) pushNotif(dk,"he-thong",
          me.name+" giải trình giờ dư "+wcFmt(x.excessMin),
          x.explain+" · chờ HCNS duyệt thêm OT");
      });
      pushActivity(me.name,"Giải trình giờ dư hôm nay",
        wcFmt(x.excessMin)+" · "+x.explain);
      toast("ok","Đã gửi giải trình giờ dư "
        +wcFmt(x.excessMin)+" · chờ HCNS duyệt OT");
      renderPreservingScroll();
    });
}
/* OT đăng kí được duyệt ở Chấm công/Đơn từ tự cộng vào
   công và cột (4) lương, đúng một lần */
var wcOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="wc-excess-open"){
    var q=String(arg||"").split("|");
    wcOpenExcess(q[0],q.slice(1).join("|")); return;
  }
  if(kind==="wc-excess-reject"){
    var q2=String(arg||"").split("|");
    wcRejectExcess(q2[0],q2.slice(1).join("|")); return;
  }
  if(kind==="wc-excess-today"){
    var q3=String(arg||"").split("|");
    var person=wsPeople().filter(function(p){
      return p.dept===q3[0]
        &&p.name===q3.slice(1).join("|"); })[0];
    if(person&&wcTodayRecord(person))
      wcOpenExcess(person.dept,person.name);
    else toast("ok","Không còn giờ dư hôm nay chờ duyệt");
    return;
  }
  if(kind==="wc-explain-today"){ wcExplainToday(); return; }
  if(kind==="ot-approve"){
    var ot=(state.otList||[]).filter(function(o){
      return o.id===arg; })[0];
    var before=ot&&ot.status;
    wcOrigHandleAct(kind,arg,label,el);
    if(ot&&before!=="Đã duyệt"&&ot.status==="Đã duyệt"
        &&!ot.payCounted){
      ot.payCounted=true;
      wcAddOtBonus(otDeptOf(ot),ot.who,otMins(ot));
    }
    return;
  }
  return wcOrigHandleAct(kind,arg,label,el);
};
if(typeof dtDecide==="function"){
  var wcOrigDtDecide=dtDecide;
  dtDecide=function(d,ok,reason,actor,silent){
    var before=d&&d.status;
    var r=wcOrigDtDecide(d,ok,reason,actor,silent);
    if(r&&ok&&before==="Chờ duyệt"&&d.type==="ot"
        &&!d.payCountedOt){
      d.payCountedOt=true;
      wcAddOtBonus(d.dept,d.who,
        Math.max(0,(wcMins(d.toTime)||0)
          -(wcMins(d.fromTime)||0)));
      var o=(state.otList||[]).filter(function(x){
        return x.id===d.linkId; })[0];
      if(o) o.payCounted=true;
    }
    return r;
  };
}
/* Quy trình: ghi rõ luật tính công theo ca đăng kí */
Object.keys(RULES).forEach(function(dk){
  var r=RULES[dk];
  if(!r.rules.some(function(x){
      return x.indexOf("tính công theo thời gian đăng kí")>=0; }))
    r.rules.push("Hệ thống tự tính công/lương theo thời "
      +"gian đăng kí: ca đăng kí 08:00–18:00, chấm ra "
      +"18:50 mà không đăng kí OT thì chỉ tính theo ca "
      +"đăng kí, 50 phút dư không tính. Giờ dư chỉ quản lí, "
      +"HCNS, Admin, Giám đốc xem ở Chấm công và Giám sát "
      +"tính lương, nhân viên không thấy phần dư; có giải "
      +"trình thì HCNS/Admin duyệt, phần dư mới cộng "
      +"vào OT, công và lương. OT đăng kí trước được duyệt "
      +"cũng cộng tự động. Thiếu 1 lần nhấn chấm công "
      +"= 0 giờ.");
});
if(RULES.hcns&&!RULES.hcns.rules.some(function(x){
    return x.indexOf("Lương cơ bản ở Nhân sự")>=0; }))
  RULES.hcns.rules.push("Chi tiết Nhân sự hiện hình thức "
    +"làm việc, thời gian làm việc và Lương cơ bản. Bảng "
    +"lương cột (1) tự lấy Lương cơ bản ở Nhân sự; sửa ở "
    +"Nhân sự cập nhật lương kỳ chưa chốt, kỳ đã chốt giữ "
    +"số đã chốt và áp từ kỳ sau.");

/* Ship xác nhận nộp COD ở Ví tiền: kèm bill chuyển khoản
   hoặc chụp lại bill, có bill rồi mới ghi nhận đã nộp để
   Thu ngân và Vận đơn đối soát theo bill đó. */
if(!state.codPayBills) state.codPayBills={};
function codPayHeld(){
  var held=0;
  todayOrders().forEach(function(o){
    if(o.ship===MY_SHIP&&o.stage==="done") held+=o.codCollected||0;
  });
  return held;
}
function codPayRemain(){
  var held=codPayHeld();
  return held-Math.min(held,state.codPaid[MY_SHIP]||0);
}
function openCodPayBill(){
  var remain=codPayRemain();
  if(remain<=0){ toast("ok","Đã nộp đủ COD hôm nay"); return; }
  var proof={done:false,url:"",via:""};
  var body='<div class="d-row"><span>COD còn nộp hôm nay</span><b>'
      +esc(fmtMoney(remain))+'</b></div>'
    +'<div class="d-row"><span>Hạn nộp</span><b>Trước 22:00 hôm nay</b></div>'
    +'<p style="margin:10px 0;font-size:13px;color:var(--muted)">'
    +'Kèm bill chuyển khoản hoặc chụp lại bill để Thu ngân đối soát, '
    +'có bill rồi bấm Xác nhận nộp COD.</p>'
    +'<div class="photo-box" id="codBillBox"><div id="codBillInner">'
    +ic("receipt")+'<div>Chưa có bill nộp COD</div>'
    +'<div class="proof-actions">'
    +'<button type="button" class="btn tinted sm" id="codBillCapture">'
    +ic("camera")+'Chụp lại bill</button>'
    +'<button type="button" class="btn gray sm" id="codBillUpload">'
    +ic("img")+'Tải bill chuyển khoản</button></div></div></div>'
    +'<input type="file" id="codBillCaptureInput" accept="image/*" '
    +'capture="environment" hidden>'
    +'<input type="file" id="codBillUploadInput" accept="image/*" hidden>';
  openModal("Xác nhận đã nộp COD",
    MY_SHIP+" · nộp "+fmtMoney(remain)+" vào tài khoản công ty",
    body,"Xác nhận nộp COD",function(){
      if(!proof.done){
        toast("err","Chưa có bill — tải bill chuyển khoản hoặc chụp "
          +"lại bill rồi bấm xác nhận nhé");
        var cap=$("codBillCapture"); if(cap) cap.focus({preventScroll:true});
        return;
      }
      var held=codPayHeld(), amount=codPayRemain();
      if(amount<=0){ closeModal(); toast("ok","Đã nộp đủ COD hôm nay"); return; }
      state.codPaid[MY_SHIP]=held;
      state.codPayBills[MY_SHIP]={url:proof.url,amount:amount,
        via:proof.via,time:nowTime()};
      closeModal();
      pushNotif("vandon","he-thong",
        "Ship "+MY_SHIP+" đã nộp COD "+fmtMoney(amount)+" kèm bill",
        "COD hôm nay đã nộp đủ "+fmtMoney(held)+" · "+proof.via
        +" kèm theo để đối soát");
      pushNotif("thungan","he-thong",
        "Ship "+MY_SHIP+" đã nộp COD "+fmtMoney(amount)+" kèm bill",
        "COD hôm nay đã nộp đủ "+fmtMoney(held)+" · "+proof.via
        +" kèm theo, Thu ngân đối soát");
      pushActivity(MY_SHIP,"Nộp COD "+fmtMoney(amount)+" kèm bill",
        "COD hôm nay đã nộp đủ "+fmtMoney(held)+" · "+proof.via);
      toast("ok","Đã ghi nhận "+MY_SHIP+" nộp COD "+fmtMoney(amount)
        +" kèm bill · Thu ngân sẽ đối soát");
      renderScreen();
    });
  function pick(input){ input.value=""; input.click(); }
  function bindCodBillButtons(){
    $("codBillCapture").addEventListener("click",function(){
      pick($("codBillCaptureInput")); });
    $("codBillUpload").addEventListener("click",function(){
      pick($("codBillUploadInput")); });
  }
  function onCodBillFile(input,via){
    var file=input.files&&input.files[0]; if(!file) return;
    if(file.type&&file.type.indexOf("image/")!==0){
      toast("err","Ảnh chưa đúng định dạng, chụp hoặc tải bill khác");
      return;
    }
    if(proof.url) URL.revokeObjectURL(proof.url);
    proof.url=URL.createObjectURL(file);
    proof.done=true; proof.via=via;
    $("codBillBox").className="photo-box done";
    $("codBillInner").innerHTML='<img class="bill-capture-preview" src="'
      +proof.url+'" alt="Bill nộp COD vừa kèm">'
      +'<div>Đã có bill · '+esc(via)+'</div>'
      +'<div class="proof-actions">'
      +'<button type="button" class="btn tinted sm" id="codBillCapture">'
      +ic("camera")+'Chụp lại bill</button>'
      +'<button type="button" class="btn gray sm" id="codBillUpload">'
      +ic("img")+'Tải bill khác</button></div>';
    bindCodBillButtons();
  }
  bindCodBillButtons();
  $("codBillCaptureInput").addEventListener("change",function(){
    onCodBillFile(this,"Ảnh chụp bill"); });
  $("codBillUploadInput").addEventListener("change",function(){
    onCodBillFile(this,"Bill chuyển khoản"); });
}
function openCodBillView(){
  var bill=(state.codPayBills||{})[MY_SHIP];
  if(!bill||!bill.url){ toast("err","Chưa mở được bill nộp COD này"); return; }
  openModal("Bill nộp COD",
    MY_SHIP+" nộp "+fmtMoney(bill.amount)+" · "+bill.via
    +" · "+(bill.time||"Vừa xong")+" hôm nay",
    '<img class="bill-view-img" src="'+esc(bill.url)
    +'" alt="Bill nộp COD của '+esc(MY_SHIP)+'">',"",null);
  var modal=document.querySelector(".modal");
  if(modal) modal.classList.add("wide");
}
/* Ví tiền hôm nay: nhắc kèm bill khi còn COD, nộp xong hiện
   bill đã kèm ngay dưới nút để ship xem lại khi cần. */
var codBillOrigMoneyRows=moneyRows;
moneyRows=function(today){
  var h=codBillOrigMoneyRows(today);
  if(!today) return h;
  var bill=(state.codPayBills||{})[MY_SHIP];
  if(bill&&bill.url){
    return h+'<button type="button" class="cod-row" '
      +'data-act="cod-bill-view" aria-label="Xem bill nộp COD '
      +esc(fmtMoney(bill.amount))+'">'
      +'<img src="'+esc(bill.url)+'" alt="" style="width:44px;height:44px;'
      +'object-fit:cover;border-radius:10px;flex:none">'
      +'<span class="cod-main"><b>Bill nộp COD</b><span>'
      +esc(bill.via)+' · '+(bill.time||"Vừa xong")+' hôm nay</span></span>'
      +'<span class="cod-amt"><b>'+esc(fmtMoney(bill.amount))+'</b>'
      +'<span>Bấm xem bill</span></span>'
      +'<span class="cod-chev">'+ic("chev","sm")+'</span></button>';
  }
  if(codPayRemain()>0){
    return h+'<p class="bill-note" style="margin-top:8px">'
      +ic("receipt","xs")
      +'Khi xác nhận nộp COD, kèm bill chuyển khoản hoặc chụp lại bill '
      +'để Thu ngân đối soát.</p>';
  }
  return h;
};
var codBillOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="cod-pay-self"){ openCodPayBill(); return; }
  if(kind==="cod-bill-view"){ openCodBillView(); return; }
  return codBillOrigHandleAct(kind,arg,label,el);
};
/* Quy trình Ship: ghi rõ bước kèm bill khi nộp COD */
if(RULES.ship){
  RULES.ship.process.forEach(function(step){
    if(step[0]==="Nộp COD và đối soát Ví tiền")
      step[1]="nộp đủ COD trước 22:00, mở Ví tiền xem đơn đã giao "
        +"Hôm nay / Hôm qua để đối soát; khi xác nhận nộp COD, kèm "
        +"bill chuyển khoản hoặc chụp lại bill, có bill rồi hệ thống "
        +"mới ghi nhận đã nộp.";
  });
  if(!RULES.ship.rules.some(function(x){
      return x.indexOf("kèm bill chuyển khoản")>=0; }))
    RULES.ship.rules.push("Khi xác nhận nộp COD ở Ví tiền, ship kèm "
      +"bill chuyển khoản hoặc chụp lại bill; bill hiện ngay ở Ví "
      +"tiền và đi kèm thông báo để Thu ngân, Vận đơn đối soát.");
}

/* ===== Kho: Báo quản lí sản phẩm chưa có trong danh mục
   (June báo 16:23 18/12/2026 Kho chưa tạo được phiếu, rà
   toàn bộ chức năng Kho). Nhân viên không tự tạo sản phẩm:
   báo quản lí Kho thêm vào danh mục trước, thông báo đi
   Kho + Admin, ghi nhật ký tên người báo. ===== */
function openKhoReportManager(reporter){
  var me=DEPTS[state.dept].user;
  var fields=[
    ["prod","Tên sản phẩm chưa có trong danh mục","text","",
      "Ví dụ: Cá hồi nguyên con",1],
    ["note","Ghi chú cho quản lí","textarea","",
      "Số lượng sắp nhập, đơn vị tính…",0]];
  openModal("Báo quản lí · sản phẩm chưa có trong danh mục",
    me+" báo Đoàn Thị Phương Mai (Quản lí Kho) thêm sản phẩm "
    +"vào danh mục trước khi tạo phiếu",
    fields.map(fieldHTML).join(""),"Gửi báo quản lí",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa nhập tên sản phẩm"); return; }
      var prod=v.prod.trim();
      if(productByValue(prod)){
        toast("err",prod+" đã có trong danh mục, tạo phiếu luôn được");
        return;
      }
      closeModal();
      pushNotif("kho","he-thong",
        me+" báo sản phẩm chưa có trong danh mục: "+prod,
        "Đoàn Thị Phương Mai thêm vào danh mục trước khi tạo phiếu"
        +(v.note&&v.note.trim()?" · "+v.note.trim():""));
      pushNotif("admin","he-thong",
        me+" (Kho) báo sản phẩm chưa có trong danh mục: "+prod,
        "Chờ quản lí Kho thêm vào danh mục"
        +(v.note&&v.note.trim()?" · "+v.note.trim():""));
      pushActivity(me,"Báo quản lí sản phẩm chưa có trong danh mục",
        prod+(reporter&&reporter!==me?" · người báo trước: "+reporter:""));
      toast("ok","Đã báo quản lí Kho: "+prod
        +" · thêm vào danh mục xong tạo phiếu được");
      renderPreservingScroll();
    });
}
var khoReportOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="kho-report-manager"){
    if(el){
      if(el._khoReportBusy) return;
      el._khoReportBusy=true;
      setTimeout(function(){ el._khoReportBusy=false; },0);
    }
    openKhoReportManager(arg);
    return;
  }
  return khoReportOrigHandleAct(kind,arg,label,el);
};

/* ============================================================
   VẤN ĐỀ HỆ THỐNG: QUẢN TRỊ & TỐI ƯU GHI SỔ (18/12/2026)
   June chốt: các vấn đề do Quản trị & Tối ưu ghi, không có
   nút thao tác xử lí trên từng hàng. Ghi mới và ghi cập nhật
   đều qua biểu mẫu ghi, tự ghi người ghi + thời gian, giữ
   lịch sử ghi. Có màn Báo cáo Giám đốc tổng hợp từ sổ này
   để báo lại Giám đốc.
   ============================================================ */
state.qtIssues.forEach(function(x){
  if(!x.recordedBy) x.recordedBy="June · Quản trị & Tối ưu";
  if(!x.recordedAt) x.recordedAt="15/12/2026";
  if(!x.history) x.history=[{time:x.recordedAt,by:x.recordedBy,
    txt:"Ghi vấn đề vào sổ · "+x.st}];
});
state.qtReports=[{id:"BC-1512",time:"15/12/2026 20:34",
  by:"June · Quản trị & Tối ưu",
  summary:"6 vấn đề · 6 đang mở · 2 mức cao · 3 chờ xử lí",
  note:"Hai vấn đề mức cao: đơn Mới tồn ở Sale và COD ship "
    +"nộp còn thiếu cuối ngày, hạn chốt trong ngày.",
  need:"Giám đốc theo dõi phần tồn cuối ngày cùng Sale và Thu ngân.",
  status:"Đã gửi Giám đốc"}];
