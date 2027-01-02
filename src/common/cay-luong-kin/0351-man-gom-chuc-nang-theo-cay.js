"use strict";
function regMonthPanel(){
  return ""; /* June 27/12/2026: bỏ lịch tháng mọi màn, chỉ lịch tuần. */
  var me=wsMe(), y=state.wsCalYear, m=state.wsCalMonth;
  var first=new Date(y,m,1), offset=wsDow(first);
  var days=new Date(y,m+1,0).getDate();
  var prevDays=new Date(y,m,0).getDate();
  var counts={std:0,pt:0,exc:0,off:0}, registered=0;
  for(var d=1;d<=days;d++){
    var dt=new Date(y,m,d);
    var cd=saleShiftCode(me,dt);
    if(wsModeOn(me,dt)==="parttime") counts.pt++;
    else if(cd&&cd!=="NGHI") counts.exc++;
    else if(cd==="NGHI"||wsModeOn(me,dt)==="off") counts.off++;
    else counts.std++;
    if(regIsRegistered(me,dt)) registered++;
  }
  function cell(date,other){
    var mode=wsModeOn(me,date);
    var isToday=wsIso(date)===wsIso(WS_TODAY);
    var reg=regIsRegistered(me,date);
    var shift=saleShiftCode(me,date);
    /* Parttime chỉ hiện Parttime + giờ đã đăng kí */
    var pt=mode==="parttime";
    var exc=!pt&&shift&&shift!=="NGHI";
    var off=!pt&&(shift==="NGHI"||(!shift&&mode==="off"));
    var time=pt?(state.shiftTimes[me.name+"|"+wsIso(date)]||"")
      :off?"":shiftTimeOf(me,date,shift);
    return '<button type="button" class="cal-day '
      +(off?"off":"cty")
      +((exc||pt)?" shift-exc":"")
      +(other?" other":"")+(isToday?" today":"")
      +'" data-ws-cal-day="'+wsIso(date)+'" aria-label="'
      +esc(wsFmtFull(date)+" · "
        +(pt?"Parttime"+(time?" · "+time:" · chưa chọn giờ")
          :exc?shift+" "+SALE_SHIFT[shift]
            +(time?" · "+time:"")
          :off?"Nghỉ":time?"Theo mặc định · "+time
            :"Chưa chọn giờ")
        +(reg?" · đã đăng kí":" · chưa đăng kí")
        +(isToday?" · hôm nay":"")
        +". Bấm để đăng kí ca")+'">'
      +'<span class="dnum">'+date.getDate()+'</span>'
      +(isToday?'<span class="today-tag">Hôm nay</span>':"")
      +(pt?'<span class="shift-tag">Parttime</span>'
        +'<span class="shift-time">'
        +(time||"Chưa chọn giờ")+'</span>'
        :exc?'<span class="shift-tag"><span class="shift-code '
        +saleShiftCls(shift)+'">'+shift+'</span> '
        +SALE_SHIFT[shift]+'</span>'
        +(time?'<span class="shift-time">'+time+'</span>':"")
        :off?'<span class="shift-time">Nghỉ</span>'
        :'<span class="shift-time">'
          +(time||"Chưa chọn giờ")+'</span>')
      +(function(){
          var pend=state.donTu&&state.donTu.some(
            function(x){
              return x.who===me.name
                &&x.status==="Chờ duyệt"&&x.fromSchedule
                &&x.fromSchedule.iso===wsIso(date); });
          if(pend) return '<span class="reg-mark">'
            +'<span class="reg-full">◐ Lưu tạm · chờ duyệt'
            +'</span><span class="reg-short">◐ Chờ duyệt'
            +'</span></span>';
          return reg?'<span class="reg-mark">'
            +'<span class="reg-full">✓ Đã đăng kí</span>'
            +'<span class="reg-short">✓ Đã kí</span></span>'
            :"";
        })()
      +'</button>';
  }
  var goDept=isDirector()?"admin":state.dept;
  var h='<div class="panel ws-panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("cal")+'</span>'
    +'<h3>Đăng kí lịch tháng '+(m+1)+'/'+y+'</h3>'
    +pill(me.name,"grey")
    +pill(WS_DEPT_LBL[me.dept],"grey")
    +pill(defaultModeLabel(me),
      modeLabelTone(defaultModeLabel(me)))
    +'<div class="ws-tools">'
    +'<button type="button" class="btn gray sm ws-step" '
    +'data-act="ws-cal-nav" data-arg="-1" '
    +'aria-label="Tháng trước"><span class="kpi-flip">'
    +ic("chev","sm")+'</span></button>'
    +'<button type="button" class="btn tinted sm" '
    +'data-act="ws-cal-nav" data-arg="0">Tháng này</button>'
    +'<button type="button" class="btn gray sm ws-step" '
    +'data-act="ws-cal-nav" data-arg="1" '
    +'aria-label="Tháng sau">'+ic("chev","sm")+'</button>'
    +'</div></div>'
    +'<div class="reg-note">'
    +pill("Đã đăng kí "+registered+"/"+days+" ngày","grey")
    +actBtn(["Chấm công của tôi","go",
      goDept+":cham-cong-ca-nhan","tinted","clock"],true)
    +'</div>'
    +saleShiftLegendHTML()
    +'<div class="cal-grid" role="grid" aria-label="'
    +'Đăng kí lịch tháng '+(m+1)+'/'+y+' của '
    +esc(me.name)+'">'
    +["Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7","CN"]
      .map(function(x){
        return '<div class="cal-dow">'+x+'</div>'; }).join("");
  for(var i=offset-1;i>=0;i--)
    h+=cell(new Date(y,m-1,prevDays-i),true);
  for(var dd=1;dd<=days;dd++) h+=cell(new Date(y,m,dd),false);
  var tail=(7-((offset+days)%7))%7;
  for(var j=1;j<=tail;j++) h+=cell(new Date(y,m+1,j),true);
  h+='</div><div class="cal-summary">'
    +'<div class="cs"><b>'+counts.std+' ngày</b>'
    +'<span>Ca chuẩn</span></div>'
    +(counts.pt?'<div class="cs"><b>'+counts.pt+' ngày</b>'
      +'<span>Parttime</span></div>':"")
    +'<div class="cs"><b>'+counts.exc+' ngày</b>'
    +'<span>Ngoại lệ P/Đ/S/C</span></div>'
    +'<div class="cs"><b>'+counts.off+' ngày</b>'
    +'<span>Nghỉ</span></div></div>';
  /* Parttime chỉ đăng kí giờ từng ngày, không đăng kí nhanh */
  if(state.schedOpen&&defaultModeLabel(me)!=="Parttime")
    h+='<div class="reg-bulk"><b>Đăng kí nhanh</b>'
      +'<span class="common-sum">ngày chưa đăng kí, '
      +'từ ngày mai</span>'
      +[["std-weekdays","Ca chuẩn T2–T6"],
          ["off-weekend","Nghỉ T7–CN"]].map(function(b){
          return '<button type="button" class="btn tinted sm" '
            +'data-act="reg-bulk" data-arg="'+b[0]+'">'
            +'<span class="btn-label">'+b[1]
            +'</span></button>';
        }).join("")+'</div>';
  return h+'</div>';
}
/* Chấm công hôm nay của chính mình */
function attOwnPanel(){
  var me=wsMe(), a=wsAttOf(me);
  var goDept=isDirector()?"admin":state.dept;
  var btn="";
  if(state.dept==="sale"){
    btn=a.st==="Đã hoàn thành"?pill("Đã hoàn thành","green")
      :a.in?actBtn(["Ra ca","check-out","","danger","clock"],true)
      /* v84: chưa thấy giờ Vào vẫn hiện Ra ca cạnh Vào ca —
         Sale đã vào ca mà dữ liệu nạp thiếu không bị kẹt. */
      :actBtn(["Vào ca","check-in","","primary","clock"],true)
        +actBtn(["Ra ca","check-out","","danger","clock"],true);
    if(state.locAsk[MY_SALE])
      btn+=actBtn(["Xác nhận vị trí","loc-confirm","",
        "primary","pin"],true);
  }else{
    btn=a.st==="Đã hoàn thành"?pill("Đã hoàn thành","green")
      :a.in?actBtn(["Ra ca","common-att-out","","danger",
          "clock"],true)
      :actBtn(["Vào ca","common-att-in","","primary",
          "clock"],true)
        +actBtn(["Ra ca","common-att-out","","danger",
          "clock"],true);
  }
  btn+=actBtn(["Đăng kí lịch tháng","go",
    goDept+":lich-lam-viec","tinted","cal","text",
    state.schedOpen===false?"disabled":""],true);
  if(state.dept==="sale")
    btn+=actBtn(["Đăng ký OT","form:ot","","tinted","clock"],
      true);
  var wc=wcCalc(me,WS_TODAY,a.in,a.out);
  var hours=a.out?wcFmt(wc.paidMin)
    :(a.in?"Đang làm":"0 giờ");
  return '<div class="panel ws-panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("clock")+'</span>'
    +'<h3>Chấm công của tôi · hôm nay '
    +wsFmtFull(WS_TODAY)+'</h3>'
    +pill(a.st,a.tone)+attScopePill()+'</div>'
    +'<div class="ws-me"><div class="ws-me-main"><b>'
    +esc(me.name)+' · '+esc(WS_DEPT_LBL[me.dept])+'</b>'
    +pill("Hôm nay · "+a.mode,modeTone(wsModeKey(a.mode)))
    +'</div><span class="row-actions">'+btn+'</span></div>'
    +'<div class="att-own-grid">'
    +'<div class="cs"><span>Hình thức</span><b>'
    +esc(a.mode)+'</b></div>'
    +'<div class="cs"><span>Vào ca</span><b>'
    +esc(a.in||"Chưa vào ca")+'</b></div>'
    +'<div class="cs"><span>Ra ca</span><b>'
    +esc(a.out||"Chưa ra ca")+'</b></div>'
    +'<div class="cs"><span>Giờ tính công</span><b>'
    +esc(hours)+'</b></div>'
    +(attCanSeeExcess()
      ?'<div class="cs"><span>Giờ dư chưa tính</span><b>'
        +esc(a.out?(wc.excessMin?wcFmt(wc.excessMin)
          :"Không có"):"—")+'</b></div>':"")
    +'</div>'
    +(attCanSeeExcess()&&a.out&&wc.excessMin>0
      ?'<div class="row-actions" style="margin-top:10px">'
        +actBtn(["Giải trình giờ dư "+wcFmt(wc.excessMin),
          "wc-explain-today","","tinted","file"],true)
        +'</div>':"")
    +'</div>';
}
/* Lịch sử chấm công của chính mình: hôm nay + ngày trước */
function attHistoryRows(){
  var me=wsMe(), a=wsAttOf(me), rows=[];
  rows.push({day:wsFmtFull(WS_TODAY),mode:a.mode,in:a.in,
    out:a.out,minutes:a.minutes,st:a.st,tone:a.tone});
  if(state.dept==="sale"){
    state.myAttendanceHistory.forEach(function(x){
      var p=x.in.split(":"),q=x.out.split(":");
      rows.push({day:x.day,mode:x.mode,in:x.in,out:x.out,
        minutes:Math.max(0,(+q[0]*60+ +q[1])
          -(+p[0]*60+ +p[1])),
        st:x.badge,tone:"green"});
    });
    return rows;
  }
  [1,2,3].forEach(function(back,idx){
    var date=wsAddDays(WS_TODAY,-back);
    var mode=modeLabel(wsModeOn(me,date));
    if(mode==="Nghỉ"){
      rows.push({day:wsFmtFull(date),mode:mode,in:"",out:"",
        minutes:0,st:"Nghỉ",tone:"grey"});
      return;
    }
    var inT=me.in||"08:00", p=inT.split(":");
    var total=+p[0]*60+ +p[1]+570-idx*2;
    var outT=Math.floor(total/60)+":"
      +(total%60<10?"0":"")+(total%60);
    rows.push({day:wsFmtFull(date),mode:mode,in:inT,
      out:outT,minutes:570-idx*2,st:"Đủ giờ",tone:"green"});
  });
  return rows;
}
function attHistoryPanel(){
  var me=wsMe(), rows=attHistoryRows();
  var closed=rows.reduce(function(t,r){
    return t+(r.out?r.minutes:0); },0);
  var body=rows.map(function(r){
    return '<tr data-search="'+esc(r.day+" "+r.mode+" "
      +r.st)+'">'
      +dtNameCell("Ngày",r.day,
        r.day===wsFmtFull(WS_TODAY)?"Hôm nay":"")
      +dtCell("Hình thức",
        pill(r.mode,modeTone(wsModeKey(r.mode))),"dt-center")
      +dtCell("Vào ca",esc(r.in||"—"),"dt-center")
      +dtCell("Ra ca",esc(r.out||"—"),"dt-center")
      +dtCell("Giờ làm",r.out?esc(commonFmtMinutes(r.minutes))
        :(r.in?"Đang làm":"—"),"dt-center")
      +dtCell("Trạng thái",pill(r.st,r.tone),"dt-center")
      +'</tr>';
  }).join("");
  var foot='<tr>'
    +dtTotalName("ngày",rows.length,"Giờ làm = ra ca − vào ca")
    +dtCell("Hình thức","—","dt-center")
    +dtCell("Vào ca","—","dt-center")
    +dtCell("Ra ca","—","dt-center")
    +dtCell("Giờ làm",esc(commonFmtMinutes(closed)),
      "dt-center")
    +dtCell("Trạng thái","—","dt-center")+'</tr>';
  return dtPanel("history","green",
    "Lịch sử chấm công của tôi",
    pill(me.name,"grey"),
    dtTable("Lịch sử chấm công của "+me.name,
      [["Ngày","dt-left"],["Hình thức","dt-center"],
       ["Vào ca","dt-center"],["Ra ca","dt-center"],
       ["Giờ làm","dt-center"],["Trạng thái","dt-center"]],
      body,foot));
}
/* Bảng đội: chỉ quản lí/HCNS/Admin/Giám đốc */
function attTeamPanel(){
  if(!attCanSeeTeam()) return "";
  var title=(isAdminLike()||state.dept==="hcns")
    ?"Chấm công toàn bộ nhân viên hôm nay"
    :"Chấm công đội "+WS_DEPT_LBL[state.dept]+" hôm nay";
  return wsAttPanel().replace("Chấm công hôm nay",title);
}
/* Lịch làm việc Chung: đăng kí tháng lên đầu */
CUSTOM.workSchedule=function(){
  return schedBannerHTML()+regMonthPanel()+wsWeekPanel()
    +attTeamPanel()+wsOtPanel();
};
/* Chấm công Chung: của mình trước, bảng đội theo quyền */
CUSTOM.commonAtt=function(){
  return attOwnPanel()+attHistoryPanel()+attTeamPanel();
};
/* Đăng kí nhanh cả tháng cho ngày chưa đăng kí */
var regOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="reg-bulk"){
    if(!state.schedOpen){
      toast("err","Lịch đã khóa, liên hệ quản lí");
      return;
    }
    var me=wsMe(), parts=String(arg).split("-");
    var mode=parts[0], weekend=parts[1]==="weekend";
    var y=state.wsCalYear, m=state.wsCalMonth;
    var days=new Date(y,m+1,0).getDate(), n=0;
    for(var d=1;d<=days;d++){
      var date=new Date(y,m,d);
      if(date<=WS_TODAY) continue;
      var dow=wsDow(date);
      if(weekend?dow<5:dow>=5) continue;
      if(regIsRegistered(me,date)) continue;
      regSetMode(me,date,mode); n++;
    }
    if(!n){
      toast("err","Các ngày này đã đăng kí rồi · đổi từng "
        +"ngày cần lý do, chờ duyệt");
      return;
    }
    pushActivity(me.name,
      "Đăng kí lịch tháng "+(m+1)+"/"+y,
      modeLabel(mode)+" · "+n+" ngày chưa đăng kí");
    toast("ok",me.name+" đã đăng kí "+modeLabel(mode)
      +" cho "+n+" ngày tháng "+(m+1)+"/"+y);
    renderPreservingScroll();
    return;
  }
  regOrigHandleAct(kind,arg,label,el);
};
/* Bảng đội ở màn Chấm công: bấm hàng mở chi tiết ngay dưới */
document.addEventListener("click",function(e){
  if(state.screen!=="cham-cong-ca-nhan") return;
  if(document.body.classList.contains("cfg-text-on")) return;
  if(!e.target.closest) return;
  if(e.target.closest("button,a,input,select,textarea,label"))
    return;
  var tr=e.target.closest("tr[data-ws-att]");
  if(!tr) return;
  var key=tr.getAttribute("data-ws-att");
  state.wsOpen=state.wsOpen===key?"":key;
  renderPreservingScroll();
});
document.addEventListener("keydown",function(e){
  if(state.screen!=="cham-cong-ca-nhan") return;
  if(e.key!=="Enter"&&e.key!==" ") return;
  var tr=e.target.closest
    ?e.target.closest("tr[data-ws-att]"):null;
  if(!tr||e.target!==tr) return;
  e.preventDefault();
  var key=tr.getAttribute("data-ws-att");
  state.wsOpen=state.wsOpen===key?"":key;
  renderPreservingScroll();
});
/* Quy trình ghi rõ quyền xem chấm công + đăng kí lịch tháng */
Object.keys(RULES).forEach(function(dk){
  var r=RULES[dk];
  if(!r.rules.some(function(x){
      return x.indexOf("chỉ thấy chấm công của mình")>=0; }))
    r.rules.push("Chấm công ở phần Chung: nhân viên chỉ thấy "
      +"chấm công của mình (vào ca, ra ca, giờ làm, lịch sử); "
      +"quản lí bộ phận, HCNS, Admin và Giám đốc mới thấy "
      +"bảng chấm công đội. Đăng kí lịch tháng ở Lịch làm "
      +"việc: bấm từng ngày chọn Offline / Online / Parttime / Nghỉ.");
});


/* ============================================================
   QUYỀN TẠO NHẮC VIỆC (June chốt 11:54 18/12/2026)
   Nhân viên thường mọi bộ phận KHÔNG có quyền tạo nhắc
   việc: bỏ nút Tạo nhắc việc, chỉ xem và Đánh dấu xong
   nhắc việc của mình. Chỉ quản lí bộ phận, Admin, Giám
   đốc và HCNS mới tạo / giao việc (kể cả Giao lại).
   Chặn cả ở nút lẫn khi mở biểu mẫu để giữ đúng quy trình.
   Chỉ demo.
   ============================================================ */
function canCreateRemind(){
  return isAdminLike()||state.dept==="hcns"
    ||(typeof wsIsManager==="function"&&wsIsManager());
}
/* HCNS là người giao việc: có màn Nhắc việc ở CHUNG như
   Admin, xem toàn bộ và giao việc cho nhân viên */
if(!S["hcns:nhac-viec"]){
  def("hcns:nhac-viec",{sub:"Giao việc cho nhân viên · theo dõi việc chưa xong",
    src:"demo",
    headActs:[["Tạo nhắc việc","form:remind","","primary","plus"]],
    search:"Tìm việc, tên tài khoản người làm…",
    filters:[["all","Tất cả"],["chua-xong","Chưa xong"],
      ["xong","Đã xong"]]});
  TITLES["hcns:nhac-viec"]="Nhắc việc";
  if(DYNAMIC["admin:nhac-viec"])
    DYNAMIC["hcns:nhac-viec"]=DYNAMIC["admin:nhac-viec"];
  var hcnsChung=(DEPTS.hcns.groups||[]).filter(function(g){
    return g[0]==="Chung"; })[0];
  if(hcnsChung&&!hcnsChung[1].some(function(it){
      return it[0]==="nhac-viec"; })){
    var at=hcnsChung[1].findIndex(function(it){
      return it[0]==="tai-khoan"||it[0]==="cay-luong-kin"; });
    var item=["nhac-viec","Nhắc việc","flag"];
    if(at>=0) hcnsChung[1].splice(at,0,item);
    else hcnsChung[1].push(item);
  }
}
/* Gỡ nút tạo khỏi màn Nhắc việc của bộ phận mà tài khoản
   demo là nhân viên thường; quản lí/Admin/HCNS giữ nút */
Object.keys(S).forEach(function(k){
  if(!/:nhac-viec$/.test(k)) return;
  var dk=k.split(":")[0];
  var creator=dk==="admin"||dk==="giamdoc"||dk==="hcns"
    ||/Quản lí/.test((DEPTS[dk]||{}).role||"");
  if(creator){
    if(dk!=="admin"&&dk!=="hcns")
      S[k].sub="Việc của bạn · quản lí giao việc cho đội";
    return;
  }
  S[k].headActs=(S[k].headActs||[]).filter(function(a){
    return a[1]!=="form:remind"; });
  S[k].sub="Việc được giao cho bạn · xem và đánh dấu xong";
});
/* Chặn mở biểu mẫu tạo/giao việc với nhân viên thường,
   kể cả nút Giao lại nếu lọt vào màn của họ */
var remindOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="form:remind"&&!canCreateRemind()){
    toast("err","Nhân viên không tạo nhắc việc · "
      +"chỉ quản lí, Admin, Giám đốc, HCNS giao việc");
    return;
  }
  return remindOrigHandleAct(kind,arg,label,el);
};
var remindOrigOpenForm=openForm;
openForm=function(name,arg){
  if(name==="remind"&&!canCreateRemind()){
    toast("err","Nhân viên không tạo nhắc việc · "
      +"chỉ quản lí, Admin, Giám đốc, HCNS giao việc");
    return;
  }
  return remindOrigOpenForm(name,arg);
};
/* Quy trình ghi rõ quyền nhắc việc mọi bộ phận */
Object.keys(RULES).forEach(function(dk){
  var r=RULES[dk];
  if(!r.rules.some(function(x){
      return x.indexOf("không có quyền tạo nhắc việc")>=0; }))
    r.rules.push("Nhắc việc: nhân viên thường không có quyền "
      +"tạo nhắc việc, chỉ xem và đánh dấu xong việc của "
      +"mình; chỉ quản lí bộ phận, Admin, Giám đốc và HCNS "
      +"mới tạo và giao việc.");
});


/* ============================================================
   CA LÀM VIỆC (June gửi 11:55–11:57 18/12/2026)
   Ô trống = làm đúng ca chuẩn · P Nghỉ phép ·
   Đ Nghỉ đột xuất · S Chỉ ca sáng · C Chỉ ca chiều.
   Lịch tuần ô ngày chỉ giờ ca chuẩn/mã ngoại lệ nền
   vàng nhẹ không viền đậm/Nghỉ; Online/Offline là hình
   thức hiện cạnh tên/bộ phận, không điền vào ô ngày.
   Đăng kí tháng bấm ngày chọn mã ca + giờ. Chỉ demo.
   ============================================================ */
var SALE_SHIFT={"":"Theo mặc định",P:"Nghỉ phép",
  "Đ":"Nghỉ đột xuất",S:"Ca sáng",C:"Ca tối",
  NGHI:"Nghỉ"};
/* Ngoại lệ mẫu tuần 14–20/12/2026 để thấy đủ mã;
   Hà Thị Kim P đúng ngày nghỉ phép 15/12 trong snapshot */
var SALE_SHIFT_SEED={
  "Hà Thị Kim|2026-12-15":"P",
  "Nguyễn Thị Thanh Trúc|2026-12-16":"S",
  "Giang Ngọc Bích|2026-12-17":"Đ",
  "Hoàng Thị Quỳnh|2026-12-18":"C",
  "Lê Thị Tâm|2026-12-19":"S"};
state.saleShiftCodes=state.saleShiftCodes||{};
function saleShiftCls(code){
  return code==="P"?"p":code==="Đ"?"d"
    :code==="S"?"s":code==="C"?"c":"";
}
function saleShiftCode(person,date){
  if(!person) return "";
  var k=person.name+"|"+wsIso(date);
  var code=Object.prototype.hasOwnProperty.call(
      state.saleShiftCodes,k)
    ?state.saleShiftCodes[k]:(SALE_SHIFT_SEED[k]||"");
  /* v94: mã NGHI là mặc định cũ còn sót, không phải đăng kí
     nghỉ — chuẩn hóa thành chưa đăng kí để hiện giờ làm mặc
     định ở mọi màn lịch/tổng đếm. Chỉ P/Đ mới là nghỉ. */
  return code==="NGHI"?"":code;
}
function saleShiftLegendHTML(){
  return '<div class="shift-legend" '
    +'aria-label="Chú thích lịch tuần">'
    +["P","Đ","S","C"].map(function(code){
      return '<span class="lg"><span class="shift-code '
        +saleShiftCls(code)+'">'+code+'</span> '
        +SALE_SHIFT[code]+'</span>';
    }).join("")
    +'<span class="lg">Nghỉ</span>'
    +'</div>';
}
/* Hình thức làm việc: Offline / Online / Parttime,
   hiện cạnh tên/bộ phận */
state.workForms=state.workForms||{};
function defaultModeLabel(person){
  if(state.workForms[person.name])
    return state.workForms[person.name];
  if(person.dept==="sale"){
    var sp=(state.salePeople||[]).filter(function(x){
      return x.name===person.name; })[0];
    if(sp&&sp.mode) return sp.mode;
  }
  var monday=wsMonday(WS_TODAY), cty=0, online=0;
  for(var i=0;i<5;i++){
    var m=wsModeOn(person,wsAddDays(monday,i));
    if(m==="online") online++; else if(m==="cty") cty++;
  }
  return online>cty?"Online":"Offline";
}
/* Ca cố định của nhân sự. Parttime không có ca cố định:
   đăng kí ca chọn giờ ở dưới. Có ca cố
   định thì giờ tự theo ca cố định, không cần điền nữa. */
function fixedShiftOf(person){
  if(defaultModeLabel(person)==="Parttime"
      ||["Partner","Đối tác"].indexOf(defaultModeLabel(person))>=0) return "";
  if(person.workTime) return person.workTime;
  if(person.dept==="sale"){
    var sp=(state.salePeople||[]).filter(function(x){
      return x.name===person.name; })[0];
    if(sp&&sp.workHours) return sp.workHours;
  }
  return "08:30–18:00";
}
function fixedShiftParts(person){
  return fixedShiftOf(person).split("·").map(function(x){
    return x.trim(); }).filter(Boolean);
}
function fixedShiftSpan(person){
  var parts=fixedShiftParts(person);
  if(!parts.length) return "";
  return parts[0].split("–")[0]+"–"
    +parts[parts.length-1].split("–")[1];
}
function fixedShiftPortion(person,code){
  var parts=fixedShiftParts(person);
  if(!parts.length) return "";
  if(code==="S")
    return parts.length>1?parts[0]
      :parts[0].split("–")[0]+"–12:00";
  if(code==="C")
    return parts.length>1?parts[parts.length-1]
      :"13:30–"+parts[0].split("–")[1];
  return fixedShiftSpan(person);
}
state.shiftTimes=state.shiftTimes||{};
/* Giờ đăng kí từng ngày: S Chỉ ca sáng / C Chỉ ca chiều
   không gắn giờ cứng, chỉ hiện giờ nhân viên đã chọn ở
   dưới. Ô trống hiện giờ ca cố định; Parttime chưa chọn
   giờ thì trống. */
function shiftTimeOf(person,date,code){
  if(code==="P"||code==="Đ"||code==="NGHI") return "";
  if(code==="S"||code==="C"){
    var custom=state.shiftTimes[person.name+"|"+wsIso(date)];
    return custom||"";
  }
  /* Theo mặc định hiện đúng giờ mặc định đã cài, bỏ giờ
     đăng ký riêng còn sót của lựa chọn ca gộp cũ. */
  return fixedShiftOf(person);
}
function shiftDayLabel(person,date){
  /* Parttime chỉ hiện Parttime + giờ đã đăng kí */
  if(wsModeOn(person,date)==="parttime"){
    var pt=state.shiftTimes[person.name+"|"+wsIso(date)]||"";
    return pt?"Parttime · "+pt:"Parttime · chưa chọn giờ";
  }
  var code=saleShiftCode(person,date);
  if(code&&code!=="NGHI")
    return code+" "+SALE_SHIFT[code]
      +(shiftTimeOf(person,date,code)
        ?" · "+shiftTimeOf(person,date,code):"");
  if(code==="NGHI"||wsModeOn(person,date)==="off")
    return "Nghỉ";
  var t=shiftTimeOf(person,date,"");
  return t?"Theo mặc định · "+t:"Chưa chọn giờ";
}
/* Đăng kí hình thức + mã ca + giờ trong hộp bấm từng
   ngày, mọi bộ phận. Parttime chỉ đăng kí giờ bắt đầu–
   kết thúc (cần nhập), không mã ca. S/C không giờ cứng:
   chưa có ca cố định thì chọn giờ ở dưới mới
   lưu được; có ca cố định thì giờ tự theo ca, khỏi điền. */
document.addEventListener("click",function(e){
  if(!e.target.closest) return;
  var formBtn=e.target.closest("[data-work-form]");
  var custom=e.target.closest("[data-sale-shift-custom]");
  var b=e.target.closest("[data-sale-shift]");
  if(!formBtn&&!custom&&!b) return;
  e.preventDefault(); e.stopPropagation();
  var me=wsMe();
  var iso=formBtn?formBtn.getAttribute("data-work-form-date")
    :custom?custom.getAttribute("data-sale-shift-custom")
    :b.getAttribute("data-sale-shift-date");
  var x=iso.split("-").map(Number);
  var date=new Date(x[0],x[1]-1,x[2]);
  if(!state.schedOpen){
    toast("err","Lịch đã khóa, liên hệ quản lí");
    return;
  }
  if(date<WS_TODAY){
    toast("err","Ngày đã qua, không đăng kí ca được");
    return;
  }
  if(formBtn){
    var form=formBtn.getAttribute("data-work-form");
    state.workForms=state.workForms||{};
    state.workForms[me.name]=form;
    /* Parttime không giữ mã ca đang chọn dở */
    if(form==="Partner") state.pendingShift=null;
    if(me.dept==="sale"){
      var sp=(state.salePeople||[]).filter(function(y){
        return y.name===me.name; })[0];
      if(sp) sp.mode=form;
    }
    pushActivity(me.name,"Đổi hình thức làm việc",form);
    renderPreservingScroll();
    wsOpenCalDay(iso);
    return;
  }
  if(custom){
    var from=document.getElementById("shiftFrom");
    var to=document.getElementById("shiftTo");
    if(!from||!to||!from.value||!to.value){
      toast("err","Chưa chọn giờ làm việc · "
        +"chọn giờ bắt đầu và giờ kết thúc ở dưới");
      return;
    }
    if(from.value>=to.value){
      toast("err","Giờ bắt đầu cần trước giờ kết thúc");
      return;
    }
    var isPart=defaultModeLabel(me)==="Parttime";
    var pick=(state.pendingShift
        &&state.pendingShift.iso===iso)
      ?state.pendingShift.code:saleShiftCode(me,date);
    /* Parttime lưu giờ thôi, xóa mọi mã ca của ngày đó */
    var code2=(pick==="S"||pick==="C"||pick==="P"||pick==="Đ")?pick:"";
    if(!isPart&&!code2){
      toast("ok","Theo mặc định · không cần đăng ký giờ");
      return;
    }
    var time2=from.value+"–"+to.value;
    state.shiftTimes[me.name+"|"+iso]=time2;
    state.saleShiftCodes[me.name+"|"+iso]=code2;
    state.pendingShift=null;
    if(typeof regSetMode==="function")
      regSetMode(me,date,wsModeKey(defaultModeLabel(me)));
    pushActivity(me.name,"Đăng kí ca "+wsFmtFull(date),
      isPart?"Parttime · "+time2
        :(code2?code2+" "+SALE_SHIFT[code2]+" · ":"")+time2
        +" · "+defaultModeLabel(me));
    closeModal();
    toast("ok",isPart
      ?me.name+" đã đăng kí Parttime "+wsFmtFull(date)
        +": "+time2
      :me.name+" đã đăng kí ca "+wsFmtFull(date)
      +": "+(code2?code2+" "+SALE_SHIFT[code2]+" · ":"")
      +time2);
    renderPreservingScroll();
    return;
  }
  var code=b.getAttribute("data-sale-shift");
  if(defaultModeLabel(me)==="Partner"){
    toast("err","Partner không có lịch làm việc và chấm công");
    return;
  }
  if((code==="S"||code==="C")&&!fixedShiftOf(me)
      &&!state.shiftTimes[me.name+"|"+iso]){
    state.pendingShift={iso:iso,code:code};
    wsOpenCalDay(iso);
    toast("err","Chọn giờ làm việc ở dưới "
      +"rồi bấm Lưu giờ");
    return;
  }
  state.pendingShift=null;
  state.saleShiftCodes[me.name+"|"+iso]=code;
  if(code==="S"||code==="C"){
    if(!state.shiftTimes[me.name+"|"+iso])
      state.shiftTimes[me.name+"|"+iso]
        =fixedShiftPortion(me,code);
  }else delete state.shiftTimes[me.name+"|"+iso];
  if(typeof regSetMode==="function")
    regSetMode(me,date,
      (code==="P"||code==="Đ"||code==="NGHI")?"off"
        :wsModeKey(defaultModeLabel(me)));
  var time=shiftTimeOf(me,date,code);
  pushActivity(me.name,"Đăng kí ca "+wsFmtFull(date),
    code==="NGHI"?"Nghỉ"
      :code?code+" · "+SALE_SHIFT[code]
        +(time?" · "+time:"")
      :"Theo mặc định"
        +(time?" · "+time:""));
  closeModal();
  toast("ok",me.name+" đã đăng kí ca "+wsFmtFull(date)+": "
    +(code==="NGHI"?"Nghỉ"
      :code?code+" "+SALE_SHIFT[code]
        +(time?" · "+time:"")
      :"theo mặc định"
        +(time?" · "+time:"")));
  renderPreservingScroll();
},true);
/* Đăng kí nhanh: ca chuẩn T2–T6 / Nghỉ T7–CN, không Online/Offline */
var shiftOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="reg-bulk"){
    if(!state.schedOpen){
      toast("err","Lịch đã khóa, liên hệ quản lí");
      return;
    }
    var me=wsMe(), weekend=arg==="off-weekend";
    if(defaultModeLabel(me)==="Parttime"){
      toast("err","Parttime chỉ đăng kí giờ từng ngày · "
        +"bấm từng ngày chọn giờ bắt đầu–kết thúc (cần chọn)");
      return;
    }
    var y=state.wsCalYear, m=state.wsCalMonth;
    var days=new Date(y,m+1,0).getDate(), n=0;
    for(var d=1;d<=days;d++){
      var date=new Date(y,m,d);
      if(date<=WS_TODAY) continue;
      var dow=wsDow(date);
      if(weekend?dow<5:dow>=5) continue;
      if(regIsRegistered(me,date)) continue;
      state.saleShiftCodes[me.name+"|"+wsIso(date)]
        =weekend?"NGHI":"";
      regSetMode(me,date,weekend?"off"
        :wsModeKey(defaultModeLabel(me)));
      n++;
    }
    if(!n){
      toast("err","Các ngày này đã đăng kí rồi · đổi từng "
        +"ngày cần lý do, chờ duyệt");
      return;
    }
    pushActivity(me.name,
      "Đăng kí lịch tháng "+(m+1)+"/"+y,
      (weekend?"Nghỉ T7–CN":"Theo mặc định T2–T6 · "
        +shiftTimeOf(me,WS_TODAY,""))+" · "+n+" ngày");
    toast("ok",me.name+" đã đăng kí "
      +(weekend?"Nghỉ T7–CN":"theo mặc định T2–T6")
      +" cho "+n+" ngày tháng "+(m+1)+"/"+y);
    renderPreservingScroll();
    return;
  }
  return shiftOrigHandleAct(kind,arg,label,el);
};
/* Quy trình Sale ghi rõ mã ca */
if(RULES.sale&&!RULES.sale.rules.some(function(x){
    return x.indexOf("ô trống = làm đúng ca chuẩn")>=0; }))
  RULES.sale.rules.push("Ca làm việc: ô trống = làm "
    +"đúng ca chuẩn, P Nghỉ phép, Đ Nghỉ đột xuất, "
    +"S Chỉ ca sáng, C Chỉ ca chiều và Nghỉ. Lịch tuần "
    +"ô ngày hiện giờ đăng kí, mã ngoại lệ nền vàng nhẹ; "
    +"Offline/Online/Parttime là hình thức hiện cạnh "
    +"tên/bộ phận, không điền vào ô ngày. S Chỉ ca sáng "
    +"và C Chỉ ca chiều không gắn giờ cứng: nhân viên "
    +"chọn giờ làm việc ở dưới; đã có ca cố "
    +"định thì không cần điền nữa. Parttime chỉ đăng kí "
    +"giờ bắt đầu–kết thúc, không ca chuẩn/P/Đ/S/C/Nghỉ; "
    +"lịch hiện Parttime kèm giờ đã đăng kí.");

/* ============================================================
   OT RIÊNG TỪNG TÀI KHOẢN + GIỜ ĐĂNG KÍ TRONG LỊCH SỬ
   CHẤM CÔNG (June chốt 12:01–12:02 18/12/2026)
   1) Bỏ bảng OT khỏi Lịch làm việc, không cho chung ra
      ngoài. Lịch chỉ còn đăng kí tháng, lịch tuần, bảng
      đội theo quyền và Đổi lịch chờ duyệt.
   2) Chấm công cá nhân có LỊCH SỬ OT CỦA TÔI: mỗi tài
      khoản chỉ thấy OT của mình, tự đăng ký/hủy khi chờ
      duyệt. Duyệt theo quyền: quản lí duyệt OT đội mình,
      HCNS/Admin/Giám đốc duyệt toàn bộ; không ai duyệt
      OT của chính mình. Đăng ký OT ghi đúng tài khoản
      đang đăng nhập, không ghi hộ Sale.
   3) Lịch sử chấm công thêm cột ĐĂNG KÍ cạnh Vào/Ra ca:
      giờ đăng kí làm việc của nhân viên đó, ví dụ
      08:30–18:00 ca chuẩn, P/Đ/S/C ngoại lệ, Nghỉ.
      Thẻ Chấm công hôm nay cũng hiện Đăng kí hôm nay.
   Chỉ demo.
   ============================================================ */
function otDeptOf(o){
  if(o.dept) return o.dept;
  var p=wsPeople().filter(function(x){
    return x.name===o.who; })[0];
  return p?p.dept:"sale";
}
function otActorLabel(){
  var d=DEPTS[state.dept];
  return d.user===d.role?d.user:d.user+" ("+d.role+")";
}
function otIsApprover(){
  return isAdminLike()||state.dept==="hcns"||wsIsManager();
}
function otCanApprove(o){
  if(!o||o.status!=="Chờ duyệt") return false;
  if(o.who===wsMe().name) return false;
  /* June chốt 14:33 18/12/2026 (E): OT vượt trần tháng
     chỉ Giám đốc duyệt; đơn thường quản lí đội mình,
     HCNS/Admin duyệt toàn bộ */
  if(typeof otEscalated==="function"&&otEscalated(o))
    return state.dept==="giamdoc";
  if(state.dept==="giamdoc") return false;
  if(state.dept==="admin"||state.dept==="hcns") return true;
  return wsIsManager()&&otDeptOf(o)===state.dept;
}
function otDayFmt(o){
  return o.day.split("-").reverse().join("/");
}
function otMins(o){
  function m(x){
    var a=String(x).split(":");
    return Number(a[0])*60+Number(a[1]||0);
  }
  return Math.max(0,m(o.to)-m(o.from));
}
function otStatusPill(o){
  if(o.status==="Chờ duyệt"
      &&typeof otEscalated==="function"&&otEscalated(o))
    return pill("Chờ Giám đốc duyệt","amber");
  return pill(o.status,o.status==="Đã duyệt"?"green"
    :o.status==="Chờ duyệt"?"amber":"red");
}
/* Lịch sử OT của chính tài khoản đang đăng nhập */
function otHistoryPanel(){
  var me=wsMe();
  var list=state.otList.filter(function(o){
    return o.who===me.name; });
  var approvedMins=list.filter(function(o){
      return o.status==="Đã duyệt"; })
    .reduce(function(t,o){ return t+otMins(o); },0);
  var body=list.length?list.map(function(o){
      return '<tr data-search="'+esc(o.id+" "+otDayFmt(o)
          +" "+o.why+" "+o.status)+'">'
        +dtNameCell("Ngày",otDayFmt(o),o.id)
        +dtCell("Giờ",esc(o.from)+"–"+esc(o.to)
          +'<span class="dt-sub">'
          +esc(commonFmtMinutes(otMins(o)))+'</span>',
          "dt-center")
        +dtCell("Hình thức",
          pill(o.mode,modeLabelTone(o.mode)),
          "dt-center")
        +dtCell("Lý do",esc(o.why),"dt-left dt-wrap")
        +dtCell("Trạng thái",otStatusPill(o),"dt-center")
        +dtCell("Người duyệt",esc(o.by||"—")
          +(o.status==="Từ chối"&&o.rejectReason
            ?'<span class="dt-sub">Lý do: '
              +esc(o.rejectReason)+'</span>':""),
          "dt-left dt-wrap")
        +dtActsCell(o.status==="Chờ duyệt"
          ?[["Hủy đăng ký","ot-cancel",o.id,
              "danger-tinted","x"]]:[])
        +'</tr>';
    }).join("")
    :'<tr>'+dtNameCell("Ngày","Chưa có đăng ký OT",
        "Bấm Đăng ký OT để đăng ký làm thêm giờ")
      +dtCell("Giờ","—","dt-center")
      +dtCell("Hình thức","—","dt-center")
      +dtCell("Lý do","—","dt-left")
      +dtCell("Trạng thái",pill("Trống","grey"),"dt-center")
      +dtCell("Người duyệt","—","dt-left")
      +dtCell("Thao tác","","dt-actions")+'</tr>';
  var foot=list.length?'<tr>'
    +dtTotalName("đăng ký",list.length,
      "Chỉ OT của "+me.name)
    +dtCell("Giờ",esc(commonFmtMinutes(approvedMins))
      +'<span class="dt-sub">đã duyệt</span>',"dt-center")
    +dtCell("Hình thức","—","dt-center")
    +dtCell("Lý do","—","dt-left")
    +dtCell("Trạng thái","—","dt-center")
    +dtCell("Người duyệt","—","dt-left")
    +dtCell("Thao tác","","dt-actions")+'</tr>':"";
  return dtPanel("clock","orange","Lịch sử OT của tôi",
    pill(me.name,"grey")
    +pill(list.length+" đăng ký",list.length?"amber":"grey")
    +actBtn(["Đăng ký OT","form:ot","","primary","plus"],true),
    dtTable("Lịch sử OT của "+me.name,
      [["Ngày","dt-left"],["Giờ","dt-center"],
       ["Hình thức","dt-center"],["Lý do","dt-left"],
       ["Trạng thái","dt-center"],["Người duyệt","dt-left"],
       ["Thao tác"]],
      body,foot));
}
/* OT chờ duyệt theo quyền: quản lí đội mình,
   HCNS/Admin/Giám đốc toàn bộ */
function otApprovePanel(){
  if(!otIsApprover()) return "";
  var list=state.otList.filter(otCanApprove);
  var scope=state.dept==="giamdoc"
    ?"OT vượt trần tháng"
    :(state.dept==="admin"||state.dept==="hcns")
      ?"Toàn bộ nhân viên · đơn thường"
      :"Đội "+WS_DEPT_LBL[state.dept];
  var body=list.length?list.map(function(o){
      return '<tr data-search="'+esc(o.who+" "
          +WS_DEPT_LBL[otDeptOf(o)]+" "+o.why)+'">'
        +dtNameCell("Nhân viên",o.who,
          WS_DEPT_LBL[otDeptOf(o)]+" · "+o.id)
        +dtCell("Ngày",esc(otDayFmt(o)),"dt-center")
        +dtCell("Giờ",esc(o.from)+"–"+esc(o.to)
          +'<span class="dt-sub">'
          +esc(commonFmtMinutes(otMins(o)))+'</span>',
          "dt-center")
        +dtCell("Hình thức",
          pill(o.mode,modeLabelTone(o.mode)),
          "dt-center")
        +dtCell("Lý do",esc(o.why),"dt-left dt-wrap")
        +dtCell("Trạng thái",otStatusPill(o),"dt-center")
        +dtActsCell([["Duyệt OT","ot-approve",o.id,
              "primary","check"],
            ["Từ chối","ot-reject",o.id,
              "danger-tinted","x"]])
        +'</tr>';
    }).join("")
    :'<tr>'+dtNameCell("Nhân viên","Không có OT chờ duyệt",
        "Đăng ký OT trong phạm vi duyệt của bạn sẽ hiện tại đây")
      +dtCell("Ngày","—","dt-center")
      +dtCell("Giờ","—","dt-center")
      +dtCell("Hình thức","—","dt-center")
      +dtCell("Lý do","—","dt-left")
      +dtCell("Trạng thái",pill("Trống","grey"),"dt-center")
      +dtCell("Thao tác","","dt-actions")+'</tr>';
  return dtPanel("clock","orange","OT chờ duyệt",
    pill(scope,"blue")
    +pill(list.length+" đăng ký",list.length?"amber":"grey"),
    dtTable("OT chờ duyệt",
      [["Nhân viên","dt-left"],["Ngày","dt-center"],
       ["Giờ","dt-center"],["Hình thức","dt-center"],
       ["Lý do","dt-left"],["Trạng thái","dt-center"],
       ["Thao tác"]],
      body));
}
/* Đổi lịch chờ duyệt ở lại Lịch làm việc, tách khỏi OT */
function schedPendingPanel(){
  if(!wsPrivAll()||!state.schedPending.length) return "";
  return dtPanel("cal","orange","Đổi lịch chờ duyệt",
    pill(state.schedPending.length+" yêu cầu","amber"),
    dtTable("Đổi lịch chờ duyệt",
      [["Nhân viên","dt-left"],["Ngày"],["Đổi"],
       ["Lý do","dt-left"],["Thao tác"]],
      state.schedPending.map(function(x,i){
        return '<tr>'+dtNameCell("Nhân viên",x.who,"")
          +dtCell("Ngày",esc(x.day),"dt-center")
          +dtCell("Đổi",esc(x.from)+" → "+esc(x.to),
            "dt-center")
          +dtCell("Lý do",esc(x.reason),"dt-left dt-wrap")
          +dtActsCell([["Duyệt đổi lịch","ws-pend-ok",
                String(i),"primary","check"],
              ["Từ chối","ws-pend-no",String(i),
                "danger-tinted","x"]])
          +'</tr>';
      }).join("")));
}
/* Lịch làm việc không còn bảng OT */
CUSTOM.workSchedule=function(){
  return schedBannerHTML()+regMonthPanel()+wsWeekPanel()
    +attTeamPanel()+schedPendingPanel();
};
/* Ô Đăng kí: giờ đăng kí làm việc / P/Đ/S/C / Nghỉ */
function regShiftCell(person,date){
  /* Parttime chỉ hiện Parttime + giờ đã đăng kí */
  if(wsModeOn(person,date)==="parttime"){
    var pt=state.shiftTimes[person.name+"|"+wsIso(date)]||"";
    return "Parttime"+(pt
      ?'<span class="dt-sub">'+esc(pt)+'</span>'
      :'<span class="dt-sub">Chưa chọn giờ</span>');
  }
  var code=saleShiftCode(person,date);
  if(code&&code!=="NGHI"){
    var time=shiftTimeOf(person,date,code);
    return '<span class="shift-code '+saleShiftCls(code)
      +'">'+code+'</span> '+esc(SALE_SHIFT[code])
      +(time?'<span class="dt-sub">'+esc(time)+'</span>':"");
  }
  if(code==="NGHI"||wsModeOn(person,date)==="off")
    return "Nghỉ";
  var t=shiftTimeOf(person,date,"");
  return t?esc(t)+'<span class="dt-sub">Theo mặc định</span>'
    :"Chưa chọn giờ";
}
/* Lịch sử chấm công (June duyệt 22:14 01/01/2027):
   nút lịch chuẩn góc phải panel, mặc định tháng hiện tại,
   hiện từng ngày 1→hôm nay; chọn kỳ nào kéo đúng kỳ đó
   từ máy chủ (chỉ của chính mình), không trùng dòng hôm nay. */
var vtAttHist={from:"",to:"",rows:null,loading:false,error:"",key:""};
function vtAttIso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function vtAttRange(){
  if(vtAttHist.from&&vtAttHist.to)return [vtAttHist.from,vtAttHist.to];
  var t=new Date(WS_TODAY.getFullYear(),WS_TODAY.getMonth(),WS_TODAY.getDate());
  return [vtAttIso(new Date(t.getFullYear(),t.getMonth(),1)),vtAttIso(t)];
}
function vtAttLoad(from,to){
  var key=from+"|"+to;
  if(vtAttHist.loading&&vtAttHist.key===key)return;
  vtAttHist.from=from;vtAttHist.to=to;vtAttHist.key=key;
  vtAttHist.loading=true;vtAttHist.error="";
  if(!window.vitotApiFetch){vtAttHist.loading=false;return;}
  window.vitotApiFetch("/api/legacy/att/my-history?from="+from+"&to="+to)
    .then(function(j){
      if(vtAttHist.key!==key)return;
      vtAttHist.loading=false;
      vtAttHist.rows=(j&&j.rows)||[];
      if(document.getElementById("vtAttHistPanel"))
        renderScreen({preserve:true});
    }).catch(function(e){
      if(vtAttHist.key!==key)return;
      vtAttHist.loading=false;
      vtAttHist.error=(e&&e.message)||"Chưa đọc được lịch sử chấm công";
      if(document.getElementById("vtAttHistPanel"))
        renderScreen({preserve:true});
    });
}
function vtAttPreset(v){
  var t=new Date(WS_TODAY.getFullYear(),WS_TODAY.getMonth(),WS_TODAY.getDate());
  function sh(n){var d=new Date(t);d.setDate(d.getDate()+n);return vtAttIso(d);}
  if(v==="today")return [vtAttIso(t),vtAttIso(t)];
  if(v==="yesterday")return [sh(-1),sh(-1)];
  if(v==="7d")return [sh(-6),vtAttIso(t)];
  if(v==="month")return [vtAttIso(new Date(t.getFullYear(),t.getMonth(),1)),vtAttIso(t)];
  return null;
}
if(!window.__vtAttHistEvents){
  window.__vtAttHistEvents=true;
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-att-history-period]");
    if(!b)return;
    var v=b.getAttribute("data-att-history-period");
    if(v==="custom")return; /* chờ ô từ/đến ngày của lịch chuẩn */
    var r=vtAttPreset(v);if(!r)return;
    vtAttHist.rows=null;vtAttLoad(r[0],r[1]);
    renderScreen({preserve:true});
  },true);
  var vtAttCustomTimer=null;
  document.addEventListener("change",function(e){
    if(e.target.id!=="vtAttFrom"&&e.target.id!=="vtAttTo")return;
    clearTimeout(vtAttCustomTimer);
    vtAttCustomTimer=setTimeout(function(){
      var f=document.getElementById("vtAttFrom"),
          t=document.getElementById("vtAttTo");
      if(!f||!t||!f.value||!t.value)return;
      var a=f.value,b=t.value;if(a>b){var x=a;a=b;b=x;}
      vtAttHist.rows=null;vtAttLoad(a,b);
      renderScreen({preserve:true});
    },80);
  },true);
}
attHistoryPanel=function(){
  var me=wsMe(),range=vtAttRange(),from=range[0],to=range[1];
  if(!vtAttHist.rows&&!vtAttHist.loading&&!vtAttHist.error)
    setTimeout(function(){vtAttLoad(from,to);},0);
  var byDate={};
  (vtAttHist.rows||[]).forEach(function(r){byDate[r.date]=r;});
  /* Chưa có dữ liệu kỳ: hiện khung từng ngày của kỳ, không
     bịa giờ; hôm nay lấy trạng thái thật đang hiển thị. */
  var days=[],d=new Date(from+"T00:00:00"),end=new Date(to+"T00:00:00");
  while(d<=end&&days.length<92){days.push(vtAttIso(d));d.setDate(d.getDate()+1);}
  days.reverse();
  var todayIso=vtAttIso(WS_TODAY),aToday=wsAttOf(me);
  var closed=0;
  var body=days.map(function(iso){
    var q=iso.split("-").map(Number);
    var date=new Date(q[0],q[1]-1,q[2]);
    var r=byDate[iso]||null;
    var inT=r?r.in:"",outT=r?r.out:"";
    if(iso===todayIso&&!r){inT=aToday.in||"";outT=aToday.out||"";}
    var wc=wcCalc(me,date,inT,outT);
    if(outT)closed+=wc.paidMin;
    var modeKey=r&&r.mode?(r.mode==="office"?"cty":r.mode):wsModeOn(me,date);
    var modeLbl=modeLabel(modeKey);
    var rest=modeKey==="off"||modeLbl==="Nghỉ";
    var st,tone;
    if(rest&&!inT&&!outT){st="Nghỉ";tone="grey";}
    else if(inT&&outT){st="Đã ra ca";tone="green";}
    else if(inT){st=iso===todayIso?"Đang làm":"Thiếu giờ ra";tone=iso===todayIso?"blue":"amber";}
    else if(outT){st="Thiếu giờ vào";tone="amber";}
    else if(iso>todayIso){st="Chưa tới ngày";tone="grey";}
    else{st="Chưa chấm công";tone="grey";}
    var dayLbl=String(q[2]).padStart(2,"0")+"/"+String(q[1]).padStart(2,"0")+"/"+q[0];
    return '<tr data-search="'+esc(dayLbl+" "+modeLbl+" "+shiftDayLabel(me,date)+" "+st)+'">'
      +dtNameCell("Ngày",dayLbl,iso===todayIso?"Hôm nay":"")
      +dtCell("Hình thức",modeLbl?pill(modeLbl,modeTone(wsModeKey(modeLbl))):"—","dt-center")
      +dtCell("Đăng kí",regShiftCell(me,date),"dt-center")
      +dtCell("Vào ca",esc(inT||"—"),"dt-center")
      +dtCell("Ra ca",esc(outT||"—"),"dt-center")
      +dtCell("Giờ tính công",outT?esc(wcFmt(wc.paidMin))
        +(attCanSeeExcess()&&wc.excessMin
          ?'<span class="dt-sub">dư '+esc(wcFmt(wc.excessMin))+' chưa tính</span>':"")
        :(inT?"Đang làm":"—"),"dt-center")
      +dtCell("Trạng thái",pill(st,tone),"dt-center")
      +'</tr>';
  }).join("");
  var foot='<tr>'
    +dtTotalName("ngày",days.length,
      attCanSeeExcess()
        ?"Tính công theo ca đăng kí · dư chưa duyệt OT không tính"
        :"Tính công theo ca đăng kí")
    +dtCell("Hình thức","—","dt-center")
    +dtCell("Đăng kí","—","dt-center")
    +dtCell("Vào ca","—","dt-center")
    +dtCell("Ra ca","—","dt-center")
    +dtCell("Giờ tính công",esc(wcFmt(closed)),"dt-center")
    +dtCell("Trạng thái","—","dt-center")+'</tr>';
  var active=(from===vtAttPreset("month")[0]&&to===vtAttPreset("month")[1])?"month"
    :(from===to&&from===todayIso)?"today":"custom";
  var chips=[["today","Hôm nay"],["yesterday","Hôm qua"],["7d","7 ngày qua"],
    ["month","Tháng này"],["custom","Tùy chọn"]].map(function(x){
      return '<button type="button" class="fchip'+(x[0]===active?" on":"")
        +'" data-att-history-period="'+x[0]+'" aria-pressed="'+(x[0]===active)+'">'+x[1]+"</button>";
    }).join("");
  /* June 22:32 01/01/2027: chip kỳ/ô ngày gốc chỉ là nguồn
     cho lịch chuẩn 0484 dời lên góc phải thanh cố định;
     panel không hiện bộ lọc thứ hai. */
  var head='<span class="vt-att-hist-filter vt-df-hidden" aria-hidden="true">'+chips
    +'<input type="date" id="vtAttFrom" value="'+from+'" aria-label="Từ ngày">'
    +'<input type="date" id="vtAttTo" value="'+to+'" aria-label="Đến ngày"></span>';
  var note=vtAttHist.loading
    ?'<p class="report-note">Đang đọc lịch sử chấm công…</p>'
    :(vtAttHist.error?'<p class="report-note" style="color:#c00000">'
      +esc(vtAttHist.error)+'</p>':"");
  var panel=dtPanel("history","green",
    "Lịch sử chấm công của tôi",head,
    note+dtTable("Lịch sử chấm công của "+me.name,
      [["Ngày","dt-left"],["Hình thức","dt-center"],
       ["Đăng kí","dt-center"],["Vào ca","dt-center"],
       ["Ra ca","dt-center"],["Giờ tính công","dt-center"],
       ["Trạng thái","dt-center"]],
      body,foot));
  return panel.replace('<div class="panel">',
    '<div class="panel" id="vtAttHistPanel">');
};
/* Thẻ hôm nay: hiện Đăng kí hôm nay, bỏ nút OT trùng
   (nút Đăng ký OT nằm ở Lịch sử OT của tôi) */
var otOrigAttOwnPanel=attOwnPanel;
attOwnPanel=function(){
  var h=otOrigAttOwnPanel();
  h=h.replace(actBtn(["Đăng ký OT","form:ot","",
    "tinted","clock"],true),"");
  var reg='<div class="cs"><span>Đăng kí hôm nay</span><b>'
    +regShiftCell(wsMe(),WS_TODAY)+'</b></div>';
  h=h.replace('<div class="cs"><span>Vào ca</span>',
    reg+'<div class="cs"><span>Vào ca</span>');
  return h;
};
/* Chấm công: của mình, lịch sử chấm công, lịch sử OT,
   OT chờ duyệt theo quyền, bảng đội theo quyền */
CUSTOM.commonAtt=function(){
  return attOwnPanel()+attHistoryPanel()+otHistoryPanel()
    +otApprovePanel()+attTeamPanel();
};
/* Đăng ký OT ghi đúng tài khoản đang đăng nhập */
var otOrigFormSaveHook=formSaveHook;
formSaveHook=function(name,arg,v,photoState){
  if(name!=="ot")
    return otOrigFormSaveHook(name,arg,v,photoState);
  if(!/^\d{2}:\d{2}$/.test(v.from||"")
      ||!/^\d{2}:\d{2}$/.test(v.to||"")||v.from>=v.to){
    toast("err","Giờ OT chưa đúng · nhập từ giờ trước "
      +"đến giờ, ví dụ 17:30–19:30");
    return "stop";
  }
  var me=wsMe();
  var ot={id:"OT-"+Date.now(),who:me.name,dept:me.dept,
    day:v.day,from:v.from,to:v.to,mode:v.mode,why:v.why,
    status:"Chờ duyệt",by:""};
  state.otList.unshift(ot);
  if(typeof otEscalated==="function"&&otEscalated(ot))
    pushNotif("giamdoc","he-thong",
      me.name+" đăng ký OT vượt trần tháng",
      otDayFmt(ot)+" "+v.from+"–"+v.to+" · "+v.why
      +" · chờ Giám đốc duyệt trong Chấm công");
  ["admin","hcns"].forEach(function(dk){
    if(dk===state.dept) return;
    pushNotif(dk,"he-thong",
      me.name+" đăng ký OT "+otDayFmt(ot)
        +" "+v.from+"–"+v.to,
      WS_DEPT_LBL[me.dept]+" · "+v.mode+" · "+v.why
        +" · chờ duyệt trong Chấm công");
  });
  pushActivity(me.name,"Đăng ký OT "+v.from+"–"+v.to,
    otDayFmt(ot)+" · "+v.mode+" · "+v.why);
  return "act";
};
if(FORMS["ot"])
  FORMS["ot"].sub="OT của riêng bạn · quản lí, HCNS, "
    +"Admin, Giám đốc duyệt trong Chấm công";
/* Hủy OT chỉ chủ đăng ký; duyệt/từ chối đúng quyền */
var otOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="ot-cancel"||kind==="ot-approve"
      ||kind==="ot-reject"){
    var ot=state.otList.filter(function(o){
      return o.id===arg; })[0];
    if(!ot) return;
    var me=wsMe(), actor=otActorLabel();
    if(kind==="ot-cancel"){
      if(ot.who!==me.name||ot.status!=="Chờ duyệt"){
        toast("err","Chỉ hủy được đăng ký OT của chính "
          +"bạn khi đang chờ duyệt");
        return;
      }
      ot.status="Đã hủy"; ot.by=actor;
      ["admin","hcns"].forEach(function(dk){
        if(dk===state.dept) return;
        pushNotif(dk,"he-thong",
          me.name+" đã hủy đăng ký OT "+otDayFmt(ot)
            +" "+ot.from+"–"+ot.to,ot.why);
      });
      pushActivity(me.name,
        "Hủy đăng ký OT "+ot.from+"–"+ot.to,
        otDayFmt(ot)+" · "+ot.why);
      toast("ok",me.name+" đã hủy đăng ký OT");
      renderPreservingScroll(); return;
    }
    if(!otCanApprove(ot)){
      toast("err","Bạn không có quyền duyệt OT này · "
        +"quản lí duyệt đội mình, HCNS/Admin/Giám đốc "
        +"duyệt toàn bộ");
      return;
    }
    if(kind==="ot-approve"){
      ot.status="Đã duyệt"; ot.by=actor;
      pushNotif(otDeptOf(ot),"he-thong",
        actor+" đã duyệt OT của "+ot.who,
        otDayFmt(ot)+" "+ot.from+"–"+ot.to+" · "+ot.mode
          +" · xem trong Lịch sử OT ở Chấm công");
      pushActivity(actor,"Duyệt OT của "+ot.who,
        otDayFmt(ot)+" "+ot.from+"–"+ot.to);
      toast("ok","Đã duyệt OT của "+ot.who);
      renderPreservingScroll(); return;
    }
    openModal("Từ chối OT của "+ot.who,
      otDayFmt(ot)+" · "+ot.from+"–"+ot.to+" · "+ot.why,
      fieldHTML(["reason","Lý do từ chối (cần nhập)",
        "textarea","","Nhập lý do cụ thể",1]),
      "Từ chối OT",function(){
        var v=readForm([["reason","Lý do","textarea",
          "","",1]]);
        if(!v){
          toast("err","Chưa nhập lý do từ chối"); return;
        }
        ot.status="Từ chối"; ot.by=actor;
        ot.rejectReason=v.reason;
        pushNotif(otDeptOf(ot),"he-thong",
          actor+" đã từ chối OT của "+ot.who,
          otDayFmt(ot)+" "+ot.from+"–"+ot.to
            +" · lý do: "+v.reason);
        pushActivity(actor,"Từ chối OT của "+ot.who,
          otDayFmt(ot)+" · lý do: "+v.reason);
        closeModal();
        toast("ok",actor+" đã từ chối OT của "+ot.who);
        renderPreservingScroll();
      });
    return;
  }
  return otOrigHandleAct(kind,arg,label,el);
};
/* Màn OT cũ và Chấm công Sale cũ về Chấm công Chung */
wsAliasScreen=function(dept,screen){
  if(["lich-sale","lich-lam","lich-cham-cong","lich-kho"]
      .indexOf(screen)>=0) return "lich-lam-viec";
  if(screen==="ot") return "cham-cong-ca-nhan";
  if(dept==="sale"&&screen==="cham-cong")
    return "cham-cong-ca-nhan";
  return screen;
};
/* Quy trình ghi rõ OT riêng từng tài khoản + giờ đăng kí */
Object.keys(RULES).forEach(function(dk){
  var r=RULES[dk];
  if(!r.rules.some(function(x){
      return x.indexOf("Lịch sử OT")>=0; }))
    r.rules.push("OT hiển thị riêng từng tài khoản trong "
      +"Lịch sử OT ở Chấm công, không hiện chung ở Lịch "
      +"làm việc; nhân viên chỉ thấy OT của mình, quản lí "
      +"duyệt OT đội mình, HCNS/Admin/Giám đốc duyệt toàn "
      +"bộ. Lịch sử chấm công hiện thời gian đăng kí làm "
      +"việc cạnh vào/ra ca.");
});


/* June chốt 14:29 18/12/2026: không tab kiểm tra riêng.
   Logic thật tích hợp ngay các màn bộ phận trên trạng thái
   dùng chung, phản hồi ngay giữa Admin/nhân viên/mọi bộ phận;
   đặt lại dữ liệu và tùy chỉnh giao diện chỉ trong
   Admin · Cài đặt, không chip trên thanh trên. */

/* Đăng kí lịch: Admin bật/tắt trực tiếp ở lớp 0397. */
state.schedOpen=true;
function schedBannerHTML(){return "";}

/* ============================================================
   THÔNG TIN CÁ NHÂN MỌI TÀI KHOẢN (June chốt 13:56
   18/12/2026) Admin/Giám đốc/HCNS/Kế toán/MKT Ads/Sale/
   Shopee/Kho/Vận đơn/Ship/Thu ngân/Quản trị & Tối ưu đều
   sửa Họ tên, SĐT, ngày sinh, địa chỉ, Gmail làm việc
   trong Cài đặt cá nhân. Lưu thật dùng chung trong demo:
   tên mới hiện ở tài khoản, lịch, chấm công, thông báo
   và nhật ký liên quan. Kiểm tra SĐT Việt Nam, Gmail,
   ngày sinh không ở tương lai; lỗi hiện ngay dưới ô và
   không lưu khi sai. Chỉ demo, không ghi hệ thống thật.
   ============================================================ */
state.profiles=state.profiles||{};
Object.keys(DEPTS).forEach(function(dk){
  if(!state.profiles[dk])
    state.profiles[dk]={name:DEPTS[dk].user,phone:"",
      dob:"",address:"",gmail:"",joined:""};
  if(S[dk+":tai-khoan"])
    S[dk+":tai-khoan"].sub="Họ tên, SĐT, ngày sinh, địa chỉ, "
      +"Gmail làm việc, đổi PIN cá nhân";
  if(S[dk+":cai-dat-ca-nhan"])
    S[dk+":cai-dat-ca-nhan"].sub="Họ tên, SĐT, ngày sinh, "
      +"địa chỉ, Gmail làm việc, đổi PIN cá nhân";
});
function profileOf(dept){
  dept=dept||state.dept;
  if(!state.profiles[dept])
    state.profiles[dept]={name:DEPTS[dept].user,phone:"",
      dob:"",address:"",gmail:"",joined:""};
  return state.profiles[dept];
}
function profileField(id,label,type,value,ph,wide){
  return '<div class="field'+(wide?" wide":"")+'">'
    +'<label for="'+id+'">'+label+'</label>'
    +'<input id="'+id+'" type="'+type+'" value="'
    +esc(value||"")+'" placeholder="'+esc(ph||"")
    +'" aria-label="'+label+'" autocomplete="off">'
    +'<span class="profile-err" id="'+id+'Err" '
    +'role="alert"></span></div>';
}
function profilePanelHTML(){
  var pr=profileOf(state.dept);
  return '<div class="panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("user")+'</span>'
    +'<h3>Thông tin cá nhân</h3>'
    +pill(DEPTS[state.dept].name,"grey")+'</div>'
    +'<div class="profile-grid">'
    +profileField("profileName","Họ và tên *","text",pr.name,
      "Ví dụ: Nguyễn Văn A")
    +profileField("profilePhone","SĐT *","tel",
      pr.phone,"Ví dụ: 0912 345 678")
    +profileField("profileDob","Ngày sinh","date",pr.dob,"")
    +profileField("profileGmail","Gmail làm việc","email",
      pr.gmail,"Ví dụ: ten@gmail.com")
    +profileField("profileAddress","Địa chỉ *","text",
      pr.address,"Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành",true)
    +'</div><div class="profile-actions">'
    +'<button type="button" class="btn primary sm" '
    +'data-profile-save="1"><span class="btn-label">'
    +'Lưu thông tin</span></button></div></div>';
}
var profileOrigAccount=CUSTOM.account;
CUSTOM.account=function(){
  return profilePanelHTML()+profileOrigAccount();
};
function profileSetErr(id,msg){
  var inp=document.getElementById(id);
  var err=document.getElementById(id+"Err");
  if(inp) inp.setAttribute("aria-invalid",msg?"true":"false");
  if(err){ err.textContent=msg||"";
    err.className="profile-err"+(msg?" on":""); }
  return !msg;
}
function profileRenameKeys(obj,oldName,newName){
  if(!obj||typeof obj!=="object") return;
  Object.keys(obj).forEach(function(k){
    if(k.indexOf(oldName)<0) return;
    var nk=k.split(oldName).join(newName);
    if(nk!==k){ obj[nk]=obj[k]; delete obj[k]; }
  });
}
function profileReplaceText(list,oldName,newName,fields){
  (list||[]).forEach(function(x){
    if(!x||typeof x!=="object") return;
    fields.forEach(function(f){
      if(typeof x[f]==="string"&&x[f].indexOf(oldName)>=0)
        x[f]=x[f].split(oldName).join(newName);
    });
  });
}
function profileApplyName(dept,oldName,newName,pr){
  if(oldName===newName) return;
  Object.keys(DEPTS).forEach(function(dk){
    if(DEPTS[dk].user===oldName){
      DEPTS[dk].user=newName;
      var words=newName.trim().split(/\s+/);
      DEPTS[dk].initial=(words[words.length-1]||"V")
        .charAt(0).toUpperCase();
      if(state.profiles[dk]) state.profiles[dk].name=newName;
    }
  });
  if(typeof MY_ADMIN!=="undefined"&&MY_ADMIN===oldName)
    MY_ADMIN=newName;
  if(typeof MY_SALE!=="undefined"&&MY_SALE===oldName)
    MY_SALE=newName;
  if(typeof MY_KHO!=="undefined"&&MY_KHO===oldName)
    MY_KHO=newName;
  if(typeof MY_VANDON!=="undefined"&&MY_VANDON===oldName)
    MY_VANDON=newName;
  if(typeof MY_SHIP!=="undefined"&&MY_SHIP===oldName)
    MY_SHIP=newName;
  [typeof SALE9!=="undefined"?SALE9:null,
   typeof SHIP5!=="undefined"?SHIP5:null,
   typeof KHO_STAFF!=="undefined"?KHO_STAFF:null]
    .forEach(function(arr){
      if(!arr) return;
      for(var i=0;i<arr.length;i++)
        if(arr[i]===oldName) arr[i]=newName;
    });
  (state.salePeople||[]).forEach(function(x){
    if(x.name===oldName) x.name=newName;
    ["attitudeBy"].forEach(function(f){
      if(typeof x[f]==="string")
        x[f]=x[f].split(oldName).join(newName);
    });
    profileReplaceText(x.errors,oldName,newName,["by","note"]);
    if(x.review&&typeof x.review.by==="string")
      x.review.by=x.review.by.split(oldName).join(newName);
  });
  (state.ktRoster||[]).forEach(function(x){
    if(x.name===oldName){
      x.name=newName;
      x.phone=pr.phone; x.dob=pr.dob;
      x.address=pr.address; x.gmail=pr.gmail;
      x.joined=pr.joined;
    }
  });
  ["attendanceToday","attendancePrev","scheduleWeek",
   "locAsk","workForms","shiftTimes","saleShiftCodes",
   "wsCalModes","wsCalRegistered","commonAttTomorrow",
   "commonAttIn","commonAttOut","pinValues"]
    .forEach(function(k){
      profileRenameKeys(state[k],oldName,newName); });
  profileReplaceText(state.otList,oldName,newName,
    ["who","by","why"]);
  profileReplaceText(state.reminders,oldName,newName,
    ["who","by","t","title"]);
  profileReplaceText(state.weighTickets,oldName,newName,
    ["sale","khoBy"]);
  profileReplaceText(state.orders,oldName,newName,
    ["ship","assignedBy","packedBy","sale"]);
  profileReplaceText(state.schedPending,oldName,newName,
    ["who","reason"]);
  profileReplaceText(state.activityLog,oldName,newName,
    ["actor","action","detail"]);
  profileReplaceText(state.adminNotifs,oldName,newName,
    ["t","s"]);
  Object.keys(state.deptNotifs||{}).forEach(function(dk){
    profileReplaceText(state.deptNotifs[dk],oldName,newName,
      ["t","s"]);
  });
}
document.addEventListener("input",function(e){
  if(!e.target||!/^profile(Name|Phone|Dob|Gmail|Address|Joined)$/
      .test(e.target.id||"")) return;
  profileSetErr(e.target.id,"");
});
document.addEventListener("click",function(e){
  if(!e.target.closest) return;
  var btn=e.target.closest("[data-profile-save]");
  if(!btn) return;
  e.preventDefault(); e.stopPropagation();
  var dept=state.dept, pr=profileOf(dept);
  var name=(document.getElementById("profileName")||{})
    .value||"";
  var phone=(document.getElementById("profilePhone")||{})
    .value||"";
  var dob=(document.getElementById("profileDob")||{})
    .value||"";
  var gmail=(document.getElementById("profileGmail")||{})
    .value||"";
  var address=(document.getElementById("profileAddress")||{})
    .value||"";
  var joinedEl=document.getElementById("profileJoined");
  var joined=joinedEl?joinedEl.value:(pr.joined||"");
  name=name.trim().replace(/\s+/g," ");
  phone=phone.trim();
  gmail=gmail.trim().toLowerCase();
  address=address.trim().replace(/\s+/g," ");
  var ok=true;
  if(!profileSetErr("profileName",
      name.length>=2?"":"Nhập họ và tên")) ok=false;
  var phoneDigits=phone.replace(/[\s.()-]/g,"");
  if(!profileSetErr("profilePhone",
      /^(0|\+84)[35789]\d{8}$/.test(phoneDigits)?""
        :"SĐT Việt Nam chưa đúng, ví dụ 0912 345 678"))
    ok=false;
  var dobErr="";
  if(dob&&!/^\d{4}-\d{2}-\d{2}$/.test(dob))
    dobErr="Ngày sinh chưa đúng";
  else if(dob){
    var x=dob.split("-").map(Number);
    var dt=new Date(x[0],x[1]-1,x[2]);
    var today=(typeof WS_TODAY!=="undefined")
      ?WS_TODAY:new Date(2026,11,15);
    if(dt.getFullYear()!==x[0]||dt.getMonth()!==x[1]-1
        ||dt.getDate()!==x[2])
      dobErr="Ngày sinh chưa đúng";
    else if(dt>today)
      dobErr="Ngày sinh không ở tương lai";
  }
  if(!profileSetErr("profileDob",dobErr)) ok=false;
  if(!profileSetErr("profileGmail",
      !gmail||/^[a-z0-9][a-z0-9._%+-]*@gmail\.com$/.test(gmail)?""
        :"Gmail làm việc nhập dạng ten@gmail.com"))
    ok=false;
  if(!profileSetErr("profileAddress",
      address.length>=5?"":"Nhập địa chỉ đầy đủ")) ok=false;
  var joinedErr="";
  if(joinedEl&&!/^\d{4}-\d{2}-\d{2}$/.test(joined))
    joinedErr="Chọn ngày vào làm";
  else if(joined){
    var jx=joined.split("-").map(Number);
    var jdt=new Date(jx[0],jx[1]-1,jx[2]);
    var jtoday=(typeof WS_TODAY!=="undefined")
      ?WS_TODAY:new Date(2026,11,15);
    if(jdt.getFullYear()!==jx[0]
        ||jdt.getMonth()!==jx[1]-1
        ||jdt.getDate()!==jx[2])
      joinedErr="Ngày vào làm chưa đúng";
    else if(jdt>jtoday)
      joinedErr="Ngày vào làm không ở tương lai";
    else if(dob&&joined<=dob)
      joinedErr="Ngày vào làm cần sau ngày sinh";
  }
  if(!profileSetErr("profileJoined",joinedErr)) ok=false;
  if(!ok){
    toast("err","Thông tin chưa đúng · sửa các ô báo lỗi rồi lưu lại");
    var bad=document.querySelector(
      '.profile-grid input[aria-invalid="true"]');
    if(bad) bad.focus({preventScroll:true});
    return;
  }
  var oldName=DEPTS[dept].user;
  pr.name=name; pr.phone=phone; pr.dob=dob;
  pr.address=address; pr.gmail=gmail; pr.joined=joined;
  profileApplyName(dept,oldName,name,pr);
  (state.ktRoster||[]).forEach(function(x){
    if(x.dept===dept&&x.name===name){
      x.phone=phone; x.dob=dob;
      x.address=address; x.gmail=gmail;
      x.joined=joined;
    }
  });
  pushActivity(name,"Cập nhật thông tin cá nhân",
    DEPTS[dept].name+" · họ tên, SĐT, ngày sinh, địa chỉ, Gmail làm việc");
  ["admin","hcns"].forEach(function(dk){
    if(dk===dept) return;
    pushNotif(dk,"he-thong",
      name+" đã cập nhật thông tin cá nhân",
      DEPTS[dept].name+" · xem trong Cài đặt cá nhân của tài khoản");
  });
  if(typeof syncAcctChips==="function") syncAcctChips();
  toast("ok","Đã lưu thông tin cá nhân của "+name);
  renderPreservingScroll();
},true);
Object.keys(RULES).forEach(function(dk){
  var r=RULES[dk];
  if(!r.rules.some(function(x){
      return x.indexOf("Thông tin cá nhân")>=0; }))
    r.rules.push("Thông tin cá nhân: mọi tài khoản tự sửa "
      +"Họ tên, SĐT, ngày sinh, địa chỉ và Gmail làm việc "
      +"trong Cài đặt cá nhân; HCNS xem đầy đủ tại Nhân sự. "
      +"SĐT Việt Nam, Gmail và ngày sinh được kiểm tra định "
      +"dạng, sai thì báo lỗi ngay dưới ô và không lưu. "
      +"Thông báo, Lịch làm việc và Quy trình & Quy định ở "
      +"nhóm Chung; Đăng xuất ở menu tài khoản.");
});


/* ============================================================
   GPS + WIFI CÔNG TY KHI CHẤM CÔNG (June chốt 14:06
   18/12/2026) + ĐĂNG KÍ LỊCH TỰ ĐỘNG MỞ THỨ 7 HẰNG TUẦN
   (June chốt thêm 14:07 18/12/2026)
   - Cột Vị trí ở giám sát lấy GPS nhân viên: tọa độ,
     khoảng cách tới công ty, wifi/IP và trạng thái.
   - Bất kỳ nhân viên Offline nào cũng cần dùng wifi
     công ty mới chấm Vào/Ra ca được; sai mạng là chặn
     thật trong demo, không ghi giờ. Online/Parttime ghi
     GPS khi chấm, không bắt wifi công ty. Tắt GPS thì
     không chấm được ở mọi hình thức.
   - Admin cấu hình tên wifi, IP, tọa độ công ty và công
     tắc cần wifi trong Cài đặt · Vận hành. Nhân viên
     chỉ thấy thông báo ngắn, không thấy IP/tọa độ chi tiết.
   - Mạng/GPS của máy đang dùng là mô phỏng trong phòng
     test (chọn wifi công ty / wifi khác / 4G-5G, GPS tại
     công ty / xa / tắt) để kiểm chứng chặn thật.
   - Đăng kí lịch: Admin bật/tắt trực tiếp; mở thì nhân viên
     đăng kí được ngay, khóa thì bị chặn với thông báo ngắn
     "Đăng kí lịch đang khóa, liên hệ quản lí".
   Chỉ demo, không ghi hệ thống thật.
   ============================================================ */
