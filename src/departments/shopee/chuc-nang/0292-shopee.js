"use strict";
var rev3OrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="rev3-mode"){
    if(state.rev3Mode!==arg){
      state.rev3Mode=arg;state.rev3Open="";
      renderScreen({preserve:true});
    }
    return;
  }
  if(kind==="rev3-step"){
    var n=Number(arg)||0;
    var anchor=state.rev3Anchor||"2026-12-15";
    var p=rev3Parse(anchor);
    if(state.rev3Mode==="day") anchor=rev3AddDays(anchor,n);
    else if(state.rev3Mode==="week")
      anchor=rev3AddDays(anchor,n*7);
    else{
      var m=p.m+n,y=p.y;
      while(m<1){m+=12;y--;}
      while(m>12){m-=12;y++;}
      var last=new Date(Date.UTC(y,m,0)).getUTCDate();
      anchor=rev3Iso(y,m,Math.min(p.d,last));
    }
    state.rev3Anchor=anchor;state.rev3Open="";
    renderScreen({preserve:true});
    return;
  }
  rev3OrigHandleAct(kind,arg,label,el);
};
document.addEventListener("change",function(e){
  if(!e.target) return;
  if(e.target.id==="rev3Date"
      &&/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)){
    state.rev3Anchor=e.target.value;state.rev3Open="";
    renderScreen({preserve:true});
  }else if(e.target.id==="rev3Month"
      &&/^\d{4}-\d{2}$/.test(e.target.value)){
    var p=rev3Parse(state.rev3Anchor||"2026-12-15");
    var y=Number(e.target.value.slice(0,4));
    var m=Number(e.target.value.slice(5,7));
    var last=new Date(Date.UTC(y,m,0)).getUTCDate();
    state.rev3Anchor=rev3Iso(y,m,Math.min(p.d,last));
    state.rev3Open="";
    renderScreen({preserve:true});
  }
});
/* Bấm hàng mở chi tiết ngay dưới bảng, bấm lại để đóng;
   đang sửa chữ trên PC thì không mở/đóng */
function rev3ToggleRow(key){
  state.rev3Open=state.rev3Open===key?"":key;
  renderPreservingScroll();
}
function rev3GoRow(key){
  var x=String(key).split("|");
  state.rev3Mode=x[0];state.rev3Anchor=x[1];state.rev3Open="";
  renderScreen({preserve:false});
}
document.addEventListener("click",function(e){
  if(!isAdminLike()||state.screen!=="doanh-thu-3-luong") return;
  if(document.body.classList.contains("cfg-text-on")) return;
  if(e.target.closest("button,a,input,select,textarea,label"))
    return;
  var goTr=e.target.closest("tr[data-rev3-go]");
  if(goTr){ rev3GoRow(goTr.getAttribute("data-rev3-go"));
    return; }
  var tr=e.target.closest("tr[data-rev3-row]");
  if(!tr) return;
  rev3ToggleRow(tr.getAttribute("data-rev3-row"));
});
document.addEventListener("keydown",function(e){
  if(!isAdminLike()||state.screen!=="doanh-thu-3-luong") return;
  if(e.key!=="Enter"&&e.key!==" ") return;
  var goTr=e.target.closest
    ?e.target.closest("tr[data-rev3-go]"):null;
  if(goTr){
    e.preventDefault();
    rev3GoRow(goTr.getAttribute("data-rev3-go"));
    return;
  }
  var tr=e.target.closest?e.target.closest("tr[data-rev3-row]")
    :null;
  if(!tr) return;
  e.preventDefault();
  rev3ToggleRow(tr.getAttribute("data-rev3-row"));
});

/* ===== CHUNG mọi bộ phận + LỊCH LÀM VIỆC dùng chung =====
   June chốt 18/12/2026: chức năng chung nhân viên nhìn thấy
   đều ở CHUNG đủ 12 bộ phận theo một thứ tự: Cây vận hành,
   Luồng kín, Lịch làm việc, Thông báo, Nhắc việc của tôi,
   Lỗi & phạt của tôi, Quy trình & Quy định, Cài đặt cá nhân
   (mục nào bộ phận đã có mới hiện). Bỏ Lịch Sale riêng, lịch
   riêng từng bộ phận gộp vào một mục LỊCH LÀM VIỆC trong
   CHUNG: mọi bộ phận thấy Offline / Online / Parttime / Nghỉ của nhau
   để phối hợp; giờ vào/ra, vị trí, lỗi chấm công chỉ Admin,
   Giám đốc, HCNS và quản lí bộ phận (bộ phận của mình) xem.
   Chức năng riêng giữ trong bộ phận; quản trị nhạy cảm
   (Cài đặt hệ thống, Nhân sự, Giám sát chấm công Sale,
   Chấm công & lương HCNS) không đưa xuống Chung. Tiêu đề
   IN HOA ngắn, lịch chọn tuần góc phải cùng dòng tiêu đề,
   PC tùy chỉnh, Mobile tự theo cùng cấu hình. */
state.wsWeekOffset=0; state.wsDept="all"; state.wsOpen="";
state.wsCalYear=2026; state.wsCalMonth=11;
state.wsCalModes={}; state.wsCalRegistered={};
var WS_DEPT_LBL={giamdoc:"Giám đốc",hcns:"HCNS",
  quantri:"Quản trị & Tối ưu",ketoan:"Kế toán",mkt:"MKT Ads",
  sale:"Sale",shopee:"Shopee",kho:"Kho",vandon:"Vận đơn",
  ship:"Ship",thungan:"Thu ngân",admin:"Admin"};
var WS_TODAY=new Date(2026,11,15);
function wsIso(d){
  return d.getFullYear()+"-"+(d.getMonth()+1<10?"0":"")
    +(d.getMonth()+1)+"-"+(d.getDate()<10?"0":"")+d.getDate();
}
function wsFmt(d){
  return (d.getDate()<10?"0":"")+d.getDate()+"/"
    +(d.getMonth()+1<10?"0":"")+(d.getMonth()+1);
}
function wsFmtFull(d){ return wsFmt(d)+"/"+d.getFullYear(); }
function wsAddDays(d,n){
  var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());
  x.setDate(x.getDate()+n); return x;
}
/* Thứ tính theo lịch thật: 15/12/2026 là Thứ 3,
   tuần hiện tại 14/12–20/12/2026 */
function wsDow(d){ return (d.getDay()+6)%7; }
function wsMonday(d){
  return wsAddDays(d,-wsDow(d));
}
function wsPeople(){
  var out=[], seen={};
  function add(p){
    if(!p||!p.name||!p.dept)return;
    var k=p.dept+"|"+p.name;
    if(seen[k])return;
    seen[k]=1; out.push(p);
  }
  COMMON_ORDER.forEach(function(dk){
    if(dk==="giamdoc"||dk==="hcns"){
      var real=(state.ktRoster||[]).filter(function(p){
        return p.dept===dk; });
      if(real.length){ real.forEach(add); return; }
      add({name:DEPTS[dk].user,dept:dk,
        role:dk==="giamdoc"?"Giám đốc":"HCNS",
        mode:"Offline",in:"08:00",flag:""});
      return;
    }
    (state.ktRoster||[]).filter(function(p){
      return p.dept===dk; }).forEach(add);
    /* v89: roster chưa về/rỗng không làm lịch tuần 0 người.
       Bù từ danh sách nhân sự tối thiểu, Sale và tên đã đăng kí
       lịch đúng bộ phận; dữ liệu thật hr.people vẫn là nguồn chính. */
    if(!out.some(function(p){return p.dept===dk;})){
      (state.staffList||[]).filter(function(p){
        return p.dept===dk; }).forEach(function(p){
          add({name:p.name,dept:dk,role:p.role||WS_DEPT_LBL[dk],
            mode:p.mode||p.form||"",form:p.form||"",flag:""}); });
      if(dk==="sale")(state.salePeople||[]).forEach(function(p){
        add({name:p.name,dept:"sale",role:"Sale",
          mode:p.mode||"",form:p.mode||"",flag:""}); });
      Object.keys(state.wsCalModes||{}).forEach(function(k){
        var x=k.split("|");
        if(x.length>=3&&x[0]===dk)
          add({name:x[1],dept:dk,role:WS_DEPT_LBL[dk]||dk,
            mode:"",form:"",flag:""});
      });
      var u=window.VITOT_AUTH_USER||{};
      if((u.dept||state.dept)===dk&&u.name)
        add({name:u.name,dept:dk,role:DEPTS[dk].role,
          mode:"",form:"",flag:""});
    }
  });
  return out;
}
/* June chốt 27/12/2026: mỗi bộ phận chỉ xem lịch chung của
   bộ phận mình; Admin/HCNS/Giám đốc xem toàn công ty. */
function wsCanSeeAllSchedule(){
  var u=window.VITOT_AUTH_USER||{};
  return isAdminLike()||state.dept==="hcns"||u.dept==="hcns"
    ||u.admin===true||u.director===true;
}
function wsOwnDept(){
  var u=window.VITOT_AUTH_USER||{};
  return u.dept||state.dept;
}
function wsVisiblePeople(){
  var all=wsPeople();
  if(wsCanSeeAllSchedule()) return all;
  var own=wsOwnDept();
  return all.filter(function(p){ return p.dept===own; });
}
function wsKey(p){ return p.dept+"|"+p.name; }
function wsMe(){
  var dk=state.dept, name=DEPTS[dk].user;
  return wsPeople().filter(function(p){
    return p.dept===dk&&p.name===name; })[0]
    ||{name:name,dept:dk,role:DEPTS[dk].role,mode:"Offline",
      in:"",flag:""};
}
function wsModeKey(label){
  return label==="Online"?"online"
    :label==="Parttime"?"parttime"
    :(label==="Partner"||label==="Đối tác")?"partner"
    :(label==="Nghỉ"||label==="Nghỉ phép"||label==="Nghỉ đột xuất")?"off":"cty";
}
function wsTodayMode(p){
  if(p.dept==="sale") return wsModeKey(attOf(p.name).mode);
  return wsModeKey(p.mode||"Offline");
}
function wsBaseModes(p){
  if(p.dept==="sale"&&state.scheduleWeek[p.name])
    return state.scheduleWeek[p.name].slice();
  if(["kho","ship","vandon","thungan"].indexOf(p.dept)>=0)
    return ["cty","cty","cty","cty","cty","cty","off"];
  if(p.dept==="mkt"||p.dept==="shopee")
    return ["cty","online","cty","cty","online","cty","off"];
  var seed=typeof seedFromText==="function"
    ?seedFromText(p.name):p.name.length;
  var modes=["cty","cty","cty","cty","cty","off","off"];
  modes[seed%5]="online";
  return modes;
}
function wsModeOn(p,date){
  var iso=wsIso(date), key=wsKey(p)+"|"+iso;
  /* v91: ô Nghỉ cũ còn sót (mode off không kèm mã P/Đ) là
     mặc định cũ, không phải đăng kí nghỉ — June chỉ ra ô
     Vũ Thuỳ Linh CN 27/12 vẫn Nghỉ sau v90. Chỉ P Nghỉ phép
     và Đ Nghỉ đột xuất mới là nghỉ thật. */
  var code=typeof saleShiftCode==="function"
    ?saleShiftCode(p,date):"";
  var rest=code==="P"||code==="Đ";
  if(state.wsCalModes[key]
      &&(state.wsCalModes[key]!=="off"||rest))
    return state.wsCalModes[key];
  if(rest)return "off";
  if(iso===wsIso(WS_TODAY)){
    var tm=wsTodayMode(p);
    if(tm!=="off")return tm;
  }
  if(iso===wsIso(wsAddDays(WS_TODAY,1))){
    var tom=state.commonAttTomorrow[
      (p.dept==="giamdoc"?"admin":p.dept)+"|"+p.name];
    if(tom&&wsModeKey(tom)!=="off") return wsModeKey(tom);
  }
  if(p.dept==="sale"&&p.name===MY_SALE
      &&state.calModes[calKey(date.getFullYear(),
        date.getMonth(),date.getDate())]
      &&state.calModes[calKey(date.getFullYear(),
        date.getMonth(),date.getDate())]!=="off")
    return state.calModes[calKey(date.getFullYear(),
      date.getMonth(),date.getDate())];
  /* v90 June chốt: không đăng kí thì mặc định đi làm theo
     hình thức/giờ mặc định, kể cả cuối tuần. Chỉ ngày đã đăng
     kí Nghỉ/Nghỉ phép/Nghỉ đột xuất mới hiện Nghỉ. */
  var form=(state.workForms&&state.workForms[p.name])||p.form||p.mode||"";
  if(!form&&p.dept==="sale"){
    var sp=(state.salePeople||[]).filter(function(x){
      return x.name===p.name;})[0];
    if(sp)form=sp.mode||"";
  }
  var key=wsModeKey(form);
  return key==="off"?"cty":key;
}
function wsAttOf(p){
  var mode=modeLabel(wsTodayMode(p)), inT="", outT="",
    flag=p.flag||"";
  if(p.dept==="sale"){
    var a=attOf(p.name);
    inT=a.in||""; outT=a.out||""; flag=a.flag||flag;
  }else{
    var key=(p.dept==="giamdoc"?"admin":p.dept)+"|"+p.name;
    inT=state.commonAttIn[key]||p.in||"";
    outT=state.commonAttOut[key]||"";
  }
  var st,tone;
  if(mode==="Nghỉ"){ st="Nghỉ"; tone="grey"; inT=""; outT=""; }
  else if(outT){ st="Đã hoàn thành"; tone="green"; }
  else if(inT){ st="Đang làm"; tone="green"; }
  else{ st="Chưa vào ca"; tone="amber"; }
  var minutes=0;
  if(inT&&outT){
    var x=inT.split(":"),y=outT.split(":");
    minutes=Math.max(0,(+y[0]*60+ +y[1])-(+x[0]*60+ +x[1]));
  }
  var loc=mode==="Nghỉ"?"—"
    :mode==="Online"
      ?(state.locAsk[p.name]?"Chờ xác nhận vị trí"
        :"Vị trí đã xác nhận")
      :(inT?"Tại công ty":"Chưa chấm vào");
  var err=flag||(mode!=="Nghỉ"&&!inT?"Chưa vào ca":"");
  return {mode:mode,in:inT,out:outT,flag:flag,st:st,tone:tone,
    minutes:minutes,loc:loc,err:err};
}
function wsPrivAll(){
  return isAdminLike()||state.dept==="hcns";
}
function wsIsManager(){
  return /Quản lí/.test(DEPTS[state.dept].role||"");
}
function wsCanDetail(p){
  return wsPrivAll()
    ||(wsIsManager()&&p.dept===state.dept)
    ||wsKey(p)===wsKey(wsMe());
}
function wsDetailPeople(){
  if(wsPrivAll()) return wsVisiblePeople();
  if(wsIsManager())
    return wsVisiblePeople().filter(function(p){
      return p.dept===state.dept; });
  return [];
}
function wsOwnPanel(){
  var me=wsMe(), a=wsAttOf(me);
  var btn="";
  if(state.dept==="sale"){
    btn=a.st==="Đã hoàn thành"?pill("Đã hoàn thành","green")
      :a.in?actBtn(["Ra ca","check-out","","danger","clock"],true)
      :actBtn(["Vào ca","check-in","","primary","clock"],true);
    if(state.locAsk[MY_SALE])
      btn+=actBtn(["Xác nhận vị trí","loc-confirm","",
        "primary","pin"],true);
  }else{
    btn=a.st==="Đã hoàn thành"?pill("Đã hoàn thành","green")
      :a.in?actBtn(["Ra ca","common-att-out","","danger",
          "clock"],true)
      :actBtn(["Vào ca","common-att-in","","primary",
          "clock"],true);
  }
  if(state.dept==="sale")
    btn+=actBtn(["Đăng ký OT","form:ot","","tinted","clock"],
      true);
  return '<div class="panel ws-panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("clock")+'</span>'
    +'<h3>Ca của tôi</h3>'+pill(a.st,a.tone)+'</div>'
    +'<div class="ws-me"><div class="ws-me-main"><b>'
    +esc(me.name)+' · '+esc(WS_DEPT_LBL[me.dept])+'</b>'
    +pill("Hôm nay · "+a.mode,modeTone(wsModeKey(a.mode)))
    +(a.in?pill("Vào "+a.in,"grey"):"")
    +(a.out?pill("Ra "+a.out,"grey"):"")
    +'</div><span class="row-actions">'+btn+'</span></div></div>';
}
function wsMonthPanel(){
  var me=wsMe(), y=state.wsCalYear, m=state.wsCalMonth;
  var first=new Date(y,m,1), offset=wsDow(first);
  var days=new Date(y,m+1,0).getDate();
  var prevDays=new Date(y,m,0).getDate();
  var counts={cty:0,online:0,off:0};
  for(var d=1;d<=days;d++)
    counts[wsModeOn(me,new Date(y,m,d))]++;
  function cell(date,other){
    var mode=wsModeOn(me,date);
    var isToday=wsIso(date)===wsIso(WS_TODAY);
    return '<button type="button" class="cal-day '+mode
      +(other?" other":"")+(isToday?" today":"")
      +'" data-ws-cal-day="'+wsIso(date)+'" aria-label="'
      +esc(wsFmtFull(date)+" · "+modeLabel(mode)
        +(isToday?" · hôm nay":"")
        +". Bấm để đăng ký hoặc đổi hình thức")+'">'
      +'<span class="dnum">'+date.getDate()+'</span>'
      +(isToday?'<span class="today-tag">Hôm nay</span>':"")
      +'<span class="dmode">'+modeLabel(mode)+'</span></button>';
  }
  var h='<div class="panel ws-panel"><div class="panel-head">'
    +'<span class="chip blue">'+ic("cal")+'</span>'
    +'<h3>Lịch của tôi · tháng '+(m+1)+'/'+y+'</h3>'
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
    +'<div class="cal-legend" style="margin-bottom:10px">'
    +'<span class="lg"><span class="sw cty"></span>Offline</span>'
    +'<span class="lg"><span class="sw online"></span>Online</span>'
    +'<span class="lg"><span class="sw off"></span>Nghỉ</span>'
    +'</div><div class="cal-grid" role="grid" aria-label="'
    +'Lịch tháng '+(m+1)+'/'+y+' của '+esc(me.name)+'">'
    +["Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7","CN"]
      .map(function(x){
        return '<div class="cal-dow">'+x+'</div>'; }).join("");
  for(var i=offset-1;i>=0;i--)
    h+=cell(new Date(y,m-1,prevDays-i),true);
  for(var dd=1;dd<=days;dd++) h+=cell(new Date(y,m,dd),false);
  var tail=(7-((offset+days)%7))%7;
  for(var j=1;j<=tail;j++) h+=cell(new Date(y,m+1,j),true);
  return h+'</div><div class="cal-summary">'
    +'<div class="cs"><b>'+counts.cty+' ngày</b>'
    +'<span>Offline</span></div>'
    +'<div class="cs"><b>'+counts.online+' ngày</b>'
    +'<span>Online</span></div>'
    +'<div class="cs"><b>'+counts.off+' ngày</b>'
    +'<span>Nghỉ</span></div></div></div>';
}
function wsWeekPanel(){
  var offset=state.wsWeekOffset||0;
  var monday=wsAddDays(wsMonday(WS_TODAY),offset*7);
  var dates=[0,1,2,3,4,5,6].map(function(i){
    return wsAddDays(monday,i); });
  var dow=["T2","T3","T4","T5","T6","T7","CN"];
  var canAll=wsCanSeeAllSchedule();
  var dept=canAll?(state.wsDept||"all"):wsOwnDept();
  if(!canAll)state.wsDept=dept;
  var list=wsVisiblePeople().filter(function(p){
    return dept==="all"||p.dept===dept; });
  var chipOrder=canAll?COMMON_ORDER:[dept];
  var chips='<div class="filter-row" role="group" '
    +'aria-label="Lọc lịch theo bộ phận">'
    +(canAll?[["all","Tất cả"]]:[]).concat(chipOrder.map(function(k){
        return [k,WS_DEPT_LBL[k]||k]; }))
      .map(function(f){
        return '<button type="button" class="fchip" '
          +'data-act="ws-dept" data-arg="'+f[0]
          +'" aria-pressed="'+(dept===f[0])+'">'
          +esc(f[1])+'</button>';
      }).join("")+'</div>';
  var h=chips+'<div class="panel ws-panel"><div class="panel-head">'
    +'<span class="chip blue">'+ic("cal")+'</span>'
    +'<h3>Lịch tuần '+wsFmt(dates[0])+'–'+wsFmt(dates[6])
    +'/'+dates[6].getFullYear()+'</h3>'
    +'<div class="ws-tools">'
    +'<button type="button" class="btn gray sm ws-step" '
    +'data-act="ws-week-step" data-arg="-1" '
    +'aria-label="Tuần trước"><span class="kpi-flip">'
    +ic("chev","sm")+'</span></button>'
    +'<input type="date" id="wsWeekDate" value="'
    +wsIso(monday)+'" aria-label="Chọn ngày trong tuần">'
    +(offset!==0
      ?'<button type="button" class="btn tinted sm" '
        +'data-act="ws-week-step" data-arg="0">Tuần này</button>'
      :"")
    +'<button type="button" class="btn gray sm ws-step" '
    +'data-act="ws-week-step" data-arg="1" '
    +'aria-label="Tuần sau">'+ic("chev","sm")+'</button>'
    +'</div></div>'
    +'<div class="cal-legend" style="margin-bottom:8px">'
    +pill(list.length+" người","grey")+'</div>'
    +saleShiftLegendHTML()
    +'<div class="cal-legend" style="margin-bottom:8px">'
    +pill("Ô trống: mặc định đi làm","grey")+'</div>'
    +'<table class="week-table ws-week-table" aria-label="'
    +'Lịch làm việc mọi bộ phận tuần '+wsFmt(dates[0])
    +' đến '+wsFmt(dates[6])+'"><thead><tr>'
    +'<th class="wk-name" scope="col">Nhân viên</th>'
    +dates.map(function(d,i){
        var isToday=wsIso(d)===wsIso(WS_TODAY);
        return '<th scope="col"'+(isToday?' class="today"':"")
          +'>'+dow[i]+'<br>'+wsFmt(d)
          +(isToday?'<br>Hôm nay':"")+'</th>';
      }).join("")+'</tr></thead><tbody>';
  list.forEach(function(p){
    var me=wsKey(p)===wsKey(wsMe());
    var can=wsCanDetail(p)&&(wsPrivAll()||wsIsManager());
    h+='<tr'+(me?' class="me"':"")
      +(can?' data-ws-person="'+esc(wsKey(p))+'" tabindex="0"'
        +' aria-label="Xem chấm công '+esc(p.name)+'"':"")
      +'><td class="wk-name"><div class="wk-name-row"><b>'
      +esc(p.name)+(me?" (bạn)":"")+'</b>'
      +(isAdminLike()&&p.dept==="sale"
        ?actBtn(["Sửa đăng ký lịch của "+p.name,
            "form:schedule-edit",p.name,"tinted","edit","icon"],
            true):"")
      +'</div><div>'+pill(WS_DEPT_LBL[p.dept],
          KT_DEPT_TONE[p.dept]||"grey")+' '
      +pill(defaultModeLabel(p),
          modeLabelTone(defaultModeLabel(p)))
      +'</div></td>'
      +dates.map(function(d,i){
          var mode=wsModeOn(p,d);
          var isToday=wsIso(d)===wsIso(WS_TODAY);
          var code=saleShiftCode(p,d);
          /* Parttime chỉ hiện Parttime + giờ đã đăng kí */
          var pt=mode==="parttime";
          var off=!pt&&(code==="NGHI"||(!code&&mode==="off"));
          var exc=!pt&&code&&code!=="NGHI";
          var time=pt?(state.shiftTimes[p.name+"|"+wsIso(d)]||"")
            :off?"":shiftTimeOf(p,d,code);
          var lbl=pt?"Parttime"+(time?" · "+time:" · chưa chọn giờ")
            :exc?code+" "+SALE_SHIFT[code]
            +(time?" · "+time:"")
            :off?"Nghỉ":time?"Theo mặc định · "+time:"Chưa chọn giờ";
          /* June 27/12/2026: ô mặc định đi làm để trống cho
             gọn, chỉ hiện nghỉ/ca đăng kí đặc biệt (P/Đ/S/C,
             Parttime, Nghỉ). Giờ làm vẫn nằm trong tooltip khi
             rê chuột/chạm/focus (lớp 0466), kể cả ô trống. */
          var leave=off||code==="P"||code==="Đ"||code==="NGHI";
          var isDefault=!pt&&!exc&&!off;
          var status=pt?"Parttime"
            :exc?(SALE_SHIFT[code]||code)
            :off?"Nghỉ"
            :"Mặc định đi làm";
          var tip=p.name+" · "+dow[i]+" "+wsFmt(d)+" · "+status
            +(leave?" · Không có giờ làm"
              :time?" · Giờ làm: "+time:" · Chưa chọn giờ");
          return '<td class="wk-cell '
            +(pt?"wk-pt":exc?"wk-exc":off?"wk-off":"wk-std")
            +(isToday?" today":"")+'" tabindex="0"'
            +' data-wk-tip="'+esc(tip)+'" aria-label="'
            +esc(p.name+" "+dow[i]+" "+wsFmt(d)+": "+lbl)+'">'
            +(isDefault?""
              :'<span class="wk-status">'+esc(status)+'</span>')
            +'</td>';
        }).join("")+'</tr>';
  });
  h+='</tbody><tfoot><tr><td class="wk-name"><b>TỔNG · '
    +list.length+' người</b></td>'
    +dates.map(function(d,i){
        var working=0,off=0;
        list.forEach(function(p){
          var code=saleShiftCode(p,d);
          if(wsModeOn(p,d)!=="parttime"
              &&(code==="P"||code==="Đ"||code==="NGHI"
              ||(!code&&wsModeOn(p,d)==="off"))) off++;
          else working++;
        });
        return '<td aria-label="Tổng '+dow[i]+' '+wsFmt(d)
          +': Đang làm '+working+', Nghỉ '+off
          +'">Đang làm '+working+'<br>Nghỉ '+off+'</td>';
      }).join("")+'</tr></tfoot></table></div>';
  return h;
}
function wsAttPanel(){
  var people=wsDetailPeople();
  if(!people.length) return "";
  var rows=people.map(function(p){
    var a=wsAttOf(p), open=state.wsOpen===wsKey(p);
    var wc=wcCalc(p,WS_TODAY,a.in,a.out);
    return '<tr data-ws-att="'+esc(wsKey(p))+'" tabindex="0"'
      +(open?' class="kt-open"':"")
      +' data-search="'+esc(p.name+" "+WS_DEPT_LBL[p.dept]
        +" "+p.role+" "+a.mode+" "+a.st+" "+a.err
        +" "+wc.regLabel)+'">'
      +dtNameCell("Nhân viên",p.name,
        WS_DEPT_LBL[p.dept]+" · "+p.role)
      +dtCell("Hình thức",pill(a.mode,modeTone(wsModeKey(a.mode))),
        "dt-center")
      +dtCell("Ca đăng kí",esc(wc.regLabel),"dt-center")
      +dtCell("Vào ca",esc(a.in||"—"),"dt-center")
      +dtCell("Ra ca",esc(a.out||"—"),"dt-center")
      +dtCell("Tính công / Dư",a.out
        ?esc(wcFmt(wc.paidMin))
          +'<span class="dt-sub">'
          +(wc.excessMin?"dư "+wcFmt(wc.excessMin)
              +" chưa tính":"không dư")+'</span>'
        :(a.in?"Đang làm":"—"),"dt-center")
      +dtCell("Trạng thái",pill(a.st,a.tone),"dt-center")
      +dtCell("Vị trí",a.gps?a.gps.lines.map(function(l){
          return '<span class="loc-line">'+esc(l)+'</span>';
        }).join(""):esc(a.loc),"dt-left dt-wrap loc-cell")
      +dtCell("Lỗi",esc(a.err||"—"),"dt-left dt-wrap")
      +'</tr>';
  }).join("");
  var h=dtPanel("clock","green","Chấm công hôm nay",
    pill(people.length+" người","grey"),
    listSearchHTML("Tìm theo tên tài khoản…")
    +dtPagedWrap(dtTable("Bảng chấm công hôm nay",
      [["Nhân viên","dt-left"],["Hình thức","dt-center"],
       ["Ca đăng kí","dt-center"],["Vào ca","dt-center"],
       ["Ra ca","dt-center"],["Tính công / Dư","dt-center"],
       ["Trạng thái","dt-center"],
       ["Vị trí","dt-left"],["Lỗi","dt-left"]],
      rows),"Chưa có ai"));
  var cur=people.filter(function(p){
    return wsKey(p)===state.wsOpen; })[0];
  if(cur){
    var a=wsAttOf(cur);
    var wc=wcCalc(cur,WS_TODAY,a.in,a.out);
    h+=ktDetailPanel(cur.name+" · "+WS_DEPT_LBL[cur.dept],a.st,[
      ["Tên tài khoản",cur.name],
      ["Bộ phận",WS_DEPT_LBL[cur.dept]],
      ["Vai trò",cur.role],
      ["Hình thức làm việc",wcWorkForm(cur)
        +" · hôm nay "+a.mode],
      ["Thời gian làm việc đăng kí",wc.regLabel],
      ["Vào ca",a.in||"Chưa vào ca"],
      ["Ra ca",a.out||"Chưa ra ca"],
      ["Giờ thực tế (ra − vào)",a.out?wcFmt(wc.rawMin)
        :(a.in?"Đang làm, chưa chốt giờ"
          :"0 giờ · thiếu lần nhấn chấm công")],
      ["Giờ tính công",a.out?wcFmt(wc.paidMin)
        +" · theo ca đăng kí"
        +(wc.otMin?" + OT đã duyệt "+wcFmt(wc.otMin):"")
        :"Chưa chốt"],
      ["Giờ dư chưa tính",wc.excessMin
        ?wcFmt(wc.excessMin)
          +" · quá giờ chưa đăng kí OT, không tính công/lương"
          +" · HCNS duyệt thêm OT khi có giải trình"
        :"Không có"],
      ["Vị trí",a.loc],
      ["Lỗi / ghi chú",a.err||"Không có"]]);
    if(wc.excessMin>0&&hrCanEdit()
        &&cur.name!==DEPTS[state.dept].user)
      h+='<div class="row-actions" style="margin-top:10px">'
        +actBtn(["Duyệt OT phần dư hôm nay",
          "wc-excess-today",wsKey(cur),"primary","check"],true)
        +'</div>';
  }
  return h;
}
function wsOtPanel(){
  var h="";
  if(wsPrivAll()&&state.schedPending.length){
    h+=dtPanel("cal","orange","Đổi lịch chờ duyệt",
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
            +dtActsCell([["Duyệt đổi lịch","ws-pend-ok",String(i),
                "primary","check"],
              ["Từ chối","ws-pend-no",String(i),
                "danger-tinted","x"]])
            +'</tr>';
        }).join("")));
  }
  var list=[];
  if(state.dept==="sale")
    list=state.otList.filter(function(o){
      return o.who===MY_SALE; });
  else if(wsPrivAll())
    list=state.otList.filter(function(o){
      return o.status==="Chờ duyệt"; });
  if(!list.length&&state.dept!=="sale") return h;
  h+=dtPanel("clock","orange",
    wsPrivAll()?"OT chờ duyệt":"OT của tôi",
    pill(list.length+" đăng ký",list.length?"amber":"grey"),
    dtTable("OT",
      [["Nhân viên","dt-left"],["Ngày"],["Giờ"],
       ["Hình thức","dt-center"],["Lý do","dt-left"],
       ["Trạng thái","dt-center"],["Thao tác"]],
      list.length?list.map(function(o){
          var acts=wsPrivAll()&&o.status==="Chờ duyệt"
            ?[["Duyệt OT","ot-approve",o.id,"primary","check"],
              ["Từ chối","ot-reject",o.id,"danger-tinted","x"]]
            :(state.dept==="sale"&&o.status==="Chờ duyệt"
              ?[["Hủy đăng ký","ot-cancel",o.id,
                  "danger-tinted","x"]]:[]);
          return '<tr>'+dtNameCell("Nhân viên",o.who,o.id)
            +dtCell("Ngày",
              esc(o.day.split("-").reverse().join("/")),
              "dt-center")
            +dtCell("Giờ",esc(o.from)+"–"+esc(o.to),"dt-center")
            +dtCell("Hình thức",
              pill(o.mode,modeLabelTone(o.mode)),
              "dt-center")
            +dtCell("Lý do",esc(o.why),"dt-left dt-wrap")
            +dtCell("Trạng thái",pill(o.status,
              o.status==="Đã duyệt"?"green"
                :o.status==="Chờ duyệt"?"amber":"red"),
              "dt-center")
            +dtActsCell(acts)+'</tr>';
        }).join("")
        :'<tr>'+dtNameCell("Nhân viên","Chưa có OT","")
          +dtCell("Ngày","—","dt-center")
          +dtCell("Giờ","—","dt-center")
          +dtCell("Hình thức","—","dt-center")
          +dtCell("Lý do","—","dt-left")
          +dtCell("Trạng thái",pill("Trống","grey"),"dt-center")
          +dtCell("Thao tác","","dt-actions")+'</tr>'));
  return h;
}
CUSTOM.workSchedule=function(){
  return schedBannerHTML()+wsOwnPanel()+wsWeekPanel()
    +wsAttPanel()+wsMonthPanel()+wsOtPanel();
};
function wsRegister(date,mode){
  var me=wsMe(), iso=wsIso(date);
  state.wsCalModes[wsKey(me)+"|"+iso]=mode;
  state.wsCalRegistered[wsKey(me)+"|"+iso]=true;
  if(state.dept==="sale"){
    state.calModes[calKey(date.getFullYear(),
      date.getMonth(),date.getDate())]=mode;
    state.calRegistered[calKey(date.getFullYear(),
      date.getMonth(),date.getDate())]=true;
    if(wsIso(wsMonday(date))===wsIso(wsMonday(WS_TODAY))
        &&state.scheduleWeek[MY_SALE])
      state.scheduleWeek[MY_SALE][wsDow(date)]=mode;
  }
  if(iso===wsIso(wsAddDays(WS_TODAY,1)))
    state.commonAttTomorrow[
      (me.dept==="giamdoc"?"admin":me.dept)+"|"+me.name]
      =modeLabel(mode);
  pushActivity(me.name,"Đăng ký lịch "+wsFmtFull(date),
    modeLabel(mode)+" · hiệu lực ngay");
  closeModal();
  toast("ok",me.name+" đã đăng ký "+wsFmtFull(date)+": "
    +modeLabel(mode));
  renderPreservingScroll();
}
function wsOpenCalDay(iso){
  var x=iso.split("-").map(Number);
  var date=new Date(x[0],x[1]-1,x[2]);
  var me=wsMe(), cur=wsModeOn(me,date);
  var dowTxt=["Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6",
    "Thứ 7","Chủ nhật"][wsDow(date)];
  if(date<WS_TODAY){
    openModal(dowTxt+" · "+wsFmtFull(date),
      "Ngày đã qua, không sửa đăng ký được",
      '<div class="d-row"><span>Ca đã đăng kí</span><b>'
      +shiftDayLabel(me,date)+'</b></div>',"",null);
    return;
  }
  if(!state.schedOpen){
    toast("err","Lịch đã khóa, liên hệ quản lí");
    return;
  }
  var registered=!!state.wsCalRegistered[wsKey(me)+"|"+iso]
    ||(state.dept==="sale"
      &&!!state.calRegistered[calKey(x[0],x[1]-1,x[2])]);
  var curCode=saleShiftCode(me,date)
    ||(cur==="off"?"NGHI":"");
  var form=defaultModeLabel(me);
  /* June chốt 14:11 18/12/2026: Parttime chỉ đăng kí giờ.
     Chọn Parttime thì ẩn ca chuẩn/P/Đ/S/C/Nghỉ, chỉ còn
     giờ bắt đầu–kết thúc cần chọn. Chỉ demo. */
  var isPart=form==="Parttime";
  var fixed=fixedShiftOf(me);
  var pending=(state.pendingShift&&state.pendingShift.iso===iso)
    ?state.pendingShift.code:"";
  var pickCode=pending||curCode;
  var custom=state.shiftTimes[me.name+"|"+iso]||"";
  var hourVal=isPart?custom
    :(pickCode==="S"||pickCode==="C")
      ?(custom||fixedShiftPortion(me,pickCode))
      :fixedShiftSpan(me);
  var hourParts=hourVal?hourVal.split("–"):["",""];
  var needHour=isPart||(!fixed
    &&(pickCode==="S"||pickCode==="C"||pickCode===""));
  var codes=form==="Partner"?[]:["","S","C","P","Đ"];
  openModal(dowTxt+" · "+wsFmtFull(date),
    isPart?"Parttime · chỉ đăng kí giờ bắt đầu–kết thúc"
      :registered?"Đã đăng kí ngày này · đổi ca cần lý do, chờ duyệt"
      :"Đăng kí ca mới · hiệu lực ngay",
    '<div class="rows">'
    +'<div class="row"><div class="r-main"><b>'
    +esc(me.name)+' · '+esc(WS_DEPT_LBL[me.dept])
    +'</b></div>'
    +'<div class="shift-time-row" role="group" '
    +'aria-label="Hình thức làm việc">'
    +["Online","Offline","Parttime","Partner"].map(function(f){
        return '<button type="button" class="btn '
          +(f===form?"primary":"gray")+' sm" '
          +'data-work-form="'+f+'" data-work-form-date="'
          +iso+'" aria-pressed="'+(f===form)+'">'
          +'<span class="btn-label">'+f+'</span></button>';
      }).join("")
    +'</div></div>'
    +codes.map(function(code){
      var time=code===""?fixedShiftOf(me)
        :(code==="S"||code==="C")&&custom&&curCode===code
          ?custom:"";
      var label=code==="NGHI"?"Nghỉ"
        :code?SALE_SHIFT[code]
        :SALE_SHIFT[code];
      var active=code===pickCode;
      return '<div class="row"><div class="r-main"><b>'
        +(code&&code!=="NGHI"
          ?'<span class="shift-code '+saleShiftCls(code)
            +'">'+code+'</span> '+SALE_SHIFT[code]
          :label)
        +(time?' · '+time:"")+'</b>'
        +(code===curCode
          ?'<span>'+(code?"Đang đăng kí ca này"
            :"Đang theo mặc định")+'</span>':"")
        +'</div><button type="button" class="btn '
        +(active?"primary":"tinted")+' sm" '
        +'data-sale-shift="'+code+'" '
        +'data-sale-shift-date="'+iso+'" '
        +'aria-label="Chọn '+esc(label)+' ngày '
        +esc(wsFmtFull(date))+'">'
        +(active?"Đang chọn":"Chọn")
        +'</button></div>';
    }).join("")
    +'<div class="row"><div class="r-main"><b>'
    +(isPart?"Giờ đăng kí Parttime":"Giờ làm việc")
    +(needHour?' <span class="pill amber">Cần chọn giờ</span>':"")
    +'</b>'
    +(isPart&&custom
      ?'<span>Đã đăng kí Parttime · '+esc(custom)+'</span>'
      :fixed?'<span>Ca cố định '+esc(fixed)+'</span>':"")
    +'</div>'
    +'<div class="shift-time-row">'
    +'<input type="time" id="shiftFrom" value="'
    +(hourParts[0]||"")
    +'" aria-label="Giờ bắt đầu"'
    +(needHour?" required":"")
    +(!isPart&&pickCode===""?" disabled":"")+'>'
    +'<span>–</span>'
    +'<input type="time" id="shiftTo" value="'
    +(hourParts[1]||"")
    +'" aria-label="Giờ kết thúc"'
    +(needHour?" required":"")
    +(!isPart&&pickCode===""?" disabled":"")+'>'
    +'<button type="button" class="btn '
    +(needHour?"primary":"tinted")+' sm"'
    +(!isPart&&pickCode===""?" disabled":"")
    +' data-sale-shift-custom="'+iso+'">'
    +'<span class="btn-label">Lưu giờ</span></button>'
    +'</div></div></div>',"",null);
}
document.addEventListener("click",function(e){
  if(!e.target.closest) return;
  var modeBtn=e.target.closest("[data-ws-cal-mode]");
  if(modeBtn){
    e.preventDefault(); e.stopPropagation();
    var iso=modeBtn.getAttribute("data-ws-cal-date");
    var mode=modeBtn.getAttribute("data-ws-cal-mode");
    var x=iso.split("-").map(Number);
    var date=new Date(x[0],x[1]-1,x[2]);
    var me=wsMe(), cur=wsModeOn(me,date);
    if(mode===cur){ closeModal(); return; }
    var registered=!!state.wsCalRegistered[wsKey(me)+"|"+iso]
      ||(state.dept==="sale"
        &&!!state.calRegistered[calKey(x[0],x[1]-1,x[2])]);
    if(!registered){ wsRegister(date,mode); return; }
    openModal("Đổi hình thức "+wsFmtFull(date),
      "Ngày này đã đăng ký "+modeLabel(cur)+" · đổi sang "
        +modeLabel(mode)+" cần lý do, chờ duyệt",
      fieldHTML(["reason","Lý do đổi hình thức (cần nhập)",
        "textarea","","Ví dụ: việc gia đình, xin đổi sang Online",1]),
      "Gửi chờ duyệt",function(){
        var v=readForm([["reason","Lý do","textarea","","",1]]);
        if(!v){ toast("err","Chưa nhập lý do đổi hình thức");
          return; }
        state.schedPending.push({who:me.name,dept:me.dept,
          day:wsFmtFull(date),iso:iso,from:modeLabel(cur),
          to:modeLabel(mode),mode:mode,reason:v.reason});
        pushNotif("admin","tin",
          me.name+" xin đổi lịch "+wsFmtFull(date),
          modeLabel(cur)+" → "+modeLabel(mode)
            +" · lý do: "+v.reason
            +" · chờ duyệt trong Lịch làm việc");
        pushNotif("hcns","tin",
          me.name+" xin đổi lịch "+wsFmtFull(date),
          modeLabel(cur)+" → "+modeLabel(mode)
            +" · lý do: "+v.reason
            +" · chờ duyệt trong Lịch làm việc");
        pushActivity(me.name,"Xin đổi lịch "+wsFmtFull(date),
          modeLabel(mode)+" · chờ duyệt · "+v.reason);
        closeModal();
        toast("ok","Đã gửi yêu cầu đổi lịch "+wsFmtFull(date)
          +" · chờ duyệt, lịch hiện tại chưa đổi");
        renderPreservingScroll();
      });
    return;
  }
  if(state.screen!=="lich-lam-viec") return;
  if(document.body.classList.contains("cfg-text-on")) return;
  var dayBtn=e.target.closest("[data-ws-cal-day]");
  if(dayBtn){
    wsOpenCalDay(dayBtn.getAttribute("data-ws-cal-day"));
    return;
  }
  if(e.target.closest("button,a,input,select,textarea,label"))
    return;
  var tr=e.target.closest("tr[data-ws-att],tr[data-ws-person]");
  if(!tr) return;
  var key=tr.getAttribute("data-ws-att")
    ||tr.getAttribute("data-ws-person");
  state.wsOpen=state.wsOpen===key?"":key;
  renderPreservingScroll();
});
document.addEventListener("keydown",function(e){
  if(state.screen!=="lich-lam-viec") return;
  if(e.key!=="Enter"&&e.key!==" ") return;
  var tr=e.target.closest
    ?e.target.closest("tr[data-ws-att],tr[data-ws-person]")
    :null;
  if(!tr||e.target!==tr) return;
  e.preventDefault();
  var key=tr.getAttribute("data-ws-att")
    ||tr.getAttribute("data-ws-person");
  state.wsOpen=state.wsOpen===key?"":key;
  renderPreservingScroll();
});
document.addEventListener("change",function(e){
  if(!e.target||e.target.id!=="wsWeekDate") return;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return;
  var x=e.target.value.split("-").map(Number);
  var date=new Date(x[0],x[1]-1,x[2]);
  state.wsWeekOffset=Math.round(
    (wsMonday(date)-wsMonday(WS_TODAY))/(7*24*3600*1000));
  renderPreservingScroll();
});
var wsOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="ws-dept"){
    state.wsDept=arg; renderPreservingScroll(); return;
  }
  if(kind==="ws-week-step"){
    state.wsWeekOffset=Number(arg)===0?0
      :(state.wsWeekOffset||0)+Number(arg);
    renderPreservingScroll(); return;
  }
  if(kind==="ws-cal-nav"){
    if(Number(arg)===0){
      state.wsCalYear=2026; state.wsCalMonth=11;
    }else{
      var m=state.wsCalMonth+Number(arg);
      state.wsCalYear+=Math.floor(m/12);
      state.wsCalMonth=((m%12)+12)%12;
    }
    renderPreservingScroll(); return;
  }
  if(kind==="ws-pend-ok"||kind==="ws-pend-no"){
    var item=state.schedPending[Number(arg)];
    if(!item) return;
    state.schedPending.splice(Number(arg),1);
    if(kind==="ws-pend-ok"){
      var mode=item.mode||wsModeKey(item.to);
      var iso=item.iso;
      if(!iso&&item.day){
        var p=item.day.split("/");
        iso=p[2]+"-"+p[1]+"-"+p[0];
      }
      var dept=item.dept||"sale";
      state.wsCalModes[dept+"|"+item.who+"|"+iso]=mode;
      state.wsCalRegistered[dept+"|"+item.who+"|"+iso]=true;
      if(dept==="sale"){
        var x=iso.split("-").map(Number);
        state.calModes[calKey(x[0],x[1]-1,x[2])]=mode;
        state.calRegistered[calKey(x[0],x[1]-1,x[2])]=true;
        var pdate=new Date(x[0],x[1]-1,x[2]);
        if(wsIso(wsMonday(pdate))===wsIso(wsMonday(WS_TODAY))
            &&state.scheduleWeek[item.who])
          state.scheduleWeek[item.who][wsDow(pdate)]=mode;
      }
      pushNotif(dept,"tin","Đã duyệt đổi lịch "+item.day,
        item.who+" · "+item.from+" → "+item.to);
      pushActivity(DEPTS[state.dept].user,
        "Duyệt đổi lịch của "+item.who,
        item.day+" · "+item.from+" → "+item.to);
      toast("ok","Đã duyệt đổi lịch của "+item.who
        +" · "+item.day+": "+item.to);
    }else{
      pushNotif(item.dept||"sale","tin",
        "Chưa duyệt đổi lịch "+item.day,
        item.who+" · giữ nguyên "+item.from);
      pushActivity(DEPTS[state.dept].user,
        "Từ chối đổi lịch của "+item.who,
        item.day+" · giữ nguyên "+item.from);
      toast("ok","Đã từ chối đổi lịch của "+item.who
        +" · giữ nguyên "+item.from);
    }
    renderPreservingScroll(); return;
  }
  wsOrigHandleAct(kind,arg,label,el);
};
/* Gom chức năng chung vào CHUNG, bỏ lịch riêng từng bộ phận */
var WS_COMMON_REMOVE=["cay-van-hanh","luong-kin-van-hanh",
  "lich-lam-viec","lich-sale","lich-lam","lich-cham-cong",
  "lich-kho","thong-bao","nhac-viec","loi-cua-toi",
  "quy-trinh-quy-dinh","tai-khoan"];
Object.keys(DEPTS).forEach(function(dk){
  if(dk==="giamdoc") return;
  var d=DEPTS[dk];
  d.groups.forEach(function(g){
    g[1]=g[1].filter(function(it){
      if(WS_COMMON_REMOVE.indexOf(it[0])>=0) return false;
      if(dk==="sale"&&(it[0]==="cham-cong"||it[0]==="ot"))
        return false;
      return true;
    });
  });
  d.groups=d.groups.filter(function(g){ return g[1].length; });
  var chung=d.groups.filter(function(g){
    return g[0]==="Chung"; })[0];
  if(!chung){ chung=["Chung",[],"file"]; }
  d.groups=d.groups.filter(function(g){ return g!==chung; });
  var items=[
    ["cay-van-hanh","Cây vận hành Vitot","tree"],
    ["luong-kin-van-hanh","Luồng kín vận hành","route"],
    ["lich-lam-viec","Lịch làm việc","cal"],
    ["thong-bao","Thông báo","bell"]];
  if(S[dk+":nhac-viec"])
    items.push(["nhac-viec",
      dk==="admin"?"Nhắc việc":"Nhắc việc của tôi","flag",
      dk==="admin"?undefined:1]);
  if(S[dk+":loi-cua-toi"])
    items.push(["loi-cua-toi","Lỗi & phạt của tôi","alert"]);
  items.push(["quy-trinh-quy-dinh","Quy trình & Quy định",
    "file"]);
  if(dk!=="admin")
    items.push(["tai-khoan","Cài đặt cá nhân","user"]);
  chung[1]=items;
  d.groups.push(chung);
  def(dk+":lich-lam-viec",{sub:"",src:"demo",
    custom:"workSchedule"});
  TITLES[dk+":lich-lam-viec"]="Lịch làm việc";
  TITLES[dk+":tai-khoan"]="Cài đặt cá nhân";
});
DEPTS.giamdoc.groups=DEPTS.admin.groups;
DEPTS.giamdoc.tabs=DEPTS.admin.tabs;
