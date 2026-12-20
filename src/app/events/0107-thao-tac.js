"use strict";
var reportEditDate="2026-12-15";
function reportForDate(dateStr){
  if(dateStr==="2026-12-15"){
    var me=mySale();
    return {orders:me.today.orders,lead:me.today.lead,newOrders:me.today.newOrders,rev:me.today.rev,
      reported:me.today.reported,reportTime:me.today.reportTime};
  }
  return state.myReports[dateStr]||null;
}
CUSTOM.saleReport=function(){
  var r=reportForDate(reportEditDate)||{orders:"",lead:"",newOrders:"",rev:"",reported:false};
  var dateTxt=reportEditDate.split("-").reverse().join("/");
  var meToday=mySale().today;
  var h='<div class="snap-line"><span>Báo cáo: <b>'+meToday.orders+' đơn</b></span><span>Lead <b>'+meToday.lead+'</b></span><span>Đơn lead mới <b>'+meToday.newOrders+'</b></span><span>Doanh thu bán hàng <b>'+esc(fmtTr(meToday.rev))+'</b></span><span>'+(meToday.reported?"Đã nộp lúc <b>"+esc(meToday.reportTime)+"</b>":"<b>Chưa nộp</b> báo cáo hôm nay")+'</span></div>'
    +'<div class="panel"><div class="panel-head"><span class="chip green">'+ic("file")+'</span><h3>Báo cáo của '+esc(MY_SALE)+'</h3></div>'
    +'<div class="form-grid report-grid">'
    +'<div class="field"><label for="repDate">Ngày báo cáo</label><input type="date" id="repDate" value="'+reportEditDate+'"></div>'
    +'<div class="field"><label for="repOrders">Tổng đơn</label><input type="number" id="repOrders" min="0" value="'+r.orders+'"></div>'
    +'<div class="field"><label for="repLead">Lead</label><input type="number" id="repLead" min="0" value="'+r.lead+'"></div>'
    +'<div class="field"><label for="repNew">Đơn lead mới</label><input type="number" id="repNew" min="0" value="'+r.newOrders+'"></div>'
    +'<div class="field"><label for="repRevenue">Doanh thu (đ)</label><input type="text" inputmode="numeric" data-money="1" id="repRevenue" value="'+Number(r.rev||0).toLocaleString("vi-VN")+'" placeholder="Ví dụ: 1.000.000"></div>'
    +'</div>'+(r.reported&&r.reportTime?'<p class="report-note">Giờ báo cáo lần đầu: '+dateTxt+' '+r.reportTime+'</p>':"")
    +'<div class="row-actions">'+actBtn(["Lưu báo cáo","save-report","","primary","check"])+'</div></div>';
  var dates=Object.keys(state.myReports).sort().reverse();
  h+='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("history")+'</span><h3>Báo cáo gần đây'+esc(MY_SALE)+'</h3></div><div class="rows">';
  var me=mySale();
  h+=rowHTML({t:"15/12/2026 · hôm nay",s:MY_SALE+(me.today.reported?" đã nộp lúc "+me.today.reportTime:" chưa nộp")+" · "+me.today.orders+" đơn · lead "+me.today.lead+" · đơn lead mới "+me.today.newOrders+" · "+fmtTr(me.today.rev),
    badge:[me.today.reported?"Đã nộp":"Chưa nộp",me.today.reported?"green":"amber"],
    acts:[["Sửa báo cáo 15/12/2026","report-load","2026-12-15","tinted","edit","icon"]]});
  dates.forEach(function(d){
    var x=state.myReports[d];
    h+=rowHTML({t:d.split("-").reverse().join("/"),s:MY_SALE+" đã nộp · "+x.orders+" đơn · lead "+x.lead+" · đơn lead mới "+x.newOrders+" · "+fmtTr(x.rev)+(x.edited?" · "+x.edited:""),
      badge:["Đã nộp","green"],acts:[["Sửa báo cáo "+d.split("-").reverse().join("/"),"report-load",d,"tinted","edit","icon"]]});
  });
  return h+'</div></div>';
};

/* ---------- Lịch làm: lịch tháng của tôi + lịch chung cả đội ---------- */
var WEEK_DAYS=["T2 15/12","T3 16/12","T4 17/12","T5 18/12","T6 19/12","T7 20/12","CN 21/12"];
function modeLabel(m){ return m==="cty"?"Offline":m==="online"?"Online":m==="parttime"?"Parttime":m==="partner"?"Partner":"Nghỉ"; }
function modeTone(m){ return m==="cty"?"green":m==="online"?"blue":m==="parttime"?"amber":"grey"; }
function modeLabelTone(label){ return label==="Online"?"blue":label==="Parttime"?"amber":label==="Partner"?"purple":label==="Nghỉ"?"grey":"green"; }
var teamWeekOffset=0;
function teamWeekMode(name,i,dateObj){
  var modes=state.scheduleWeek[name]||[];
  if(name===MY_SALE){
    var own=state.calModes[calKey(dateObj.getFullYear(),dateObj.getMonth(),dateObj.getDate())];
    if(own) return own;
  }
  if(teamWeekOffset===0) return modes[i]||"off";
  if(i===6) return "off";
  return modes[((i+teamWeekOffset)%6+6)%6]||"off";
}
function teamWeekTableHTML(isAdmin){
  var dow=["T2","T3","T4","T5","T6","T7","CN"];
  var dates=dow.map(function(_,i){ return new Date(2026,11,15+teamWeekOffset*7+i); });
  function fmt(d){ return (d.getDate()<10?"0":"")+d.getDate()+"/"+(d.getMonth()+1<10?"0":"")+(d.getMonth()+1); }
  var h='<div class="week-head"><span class="chip blue">'+ic("users")+'</span>'
    +'<h3>Lịch chung cả đội · tuần '+fmt(dates[0])+'–'+fmt(dates[6])+'/'+dates[6].getFullYear()+'</h3>'
    +'<div class="week-nav">'
    +'<button type="button" class="btn gray sm" data-team-week="-1" aria-label="Xem tuần trước">‹ Tuần trước</button>'
    +(teamWeekOffset!==0?'<button type="button" class="btn tinted sm" data-team-week="0">Tuần này</button>':"")
    +'<button type="button" class="btn gray sm" data-team-week="1" aria-label="Xem tuần sau">Tuần sau ›</button>'
    +'</div></div>'
    +'<div class="cal-legend" style="margin-bottom:8px">'
    +'<span class="lg"><span class="sw cty"></span>Offline</span>'
    +'<span class="lg"><span class="sw online"></span>Online</span>'
    +'<span class="lg"><span class="sw off"></span>Nghỉ</span></div>'
    +'<table class="week-table" aria-label="Lịch chung cả đội tuần '+fmt(dates[0])+' đến '+fmt(dates[6])+'">'
    +'<thead><tr><th class="wk-name" scope="col">Sale · giờ làm</th>'
    +dates.map(function(d,i){
        var isToday=teamWeekOffset===0&&i===0;
        return '<th scope="col"'+(isToday?' class="today"':"")+'>'+dow[i]+'<br>'+fmt(d)+(isToday?'<br>Hôm nay':"")+'</th>';
      }).join("")
    +'</tr></thead><tbody>';
  SALE9.forEach(function(n){
    var p=salePerson(n), me=n===MY_SALE;
    h+='<tr'+(me?' class="me"':"")+'><td class="wk-name"><span class="wk-name-row"><b>'+esc(n)
      +(me&&!isAdmin?' (bạn)':"")+'</b>'
      +(isAdmin?actBtn(["Sửa đăng ký lịch của "+n,"form:schedule-edit",n,"tinted","edit","icon"],true):"")
      +'</span><span>'+esc(p?p.mode:"")+'</span>'
      +(p&&p.workHours?'<span class="wk-hours">'+esc(p.workHours)+'</span>':"")+'</td>'
      +dates.map(function(d,i){
          var mode=teamWeekMode(n,i,d);
          var isToday=teamWeekOffset===0&&i===0;
          return '<td class="wk-cell '+mode+(isToday?" today":"")+'" aria-label="'+esc(n)+' '+dow[i]+' '+fmt(d)+': '+modeLabel(mode)+(mode!=="off"&&p&&p.workHours?', giờ làm '+esc(p.workHours):"")+'">'
            +'<span class="wk-full">'+modeLabel(mode)+'</span>'
            +'<span class="wk-short">'+(mode==="cty"?"Offline":modeLabel(mode))+'</span></td>';
        }).join("")
      +'</tr>';
  });
  h+='</tbody><tfoot><tr><td class="wk-name"><b>TỔNG · '+SALE9.length+' Sale</b>'
    +'<span>Đếm theo từng ngày</span></td>'
    +dates.map(function(d,i){
        var cty=0, online=0, off=0;
        SALE9.forEach(function(n){
          var m=teamWeekMode(n,i,d);
          if(m==="cty") cty++; else if(m==="online") online++; else off++;
        });
        return '<td aria-label="Tổng '+dow[i]+' '+fmt(d)+': Offline '+cty
          +', online '+online+', Nghỉ '+off+'">Offline '+cty+'<br>Online '+online
          +'<br>Nghỉ '+off+'</td>';
      }).join("")
    +'</tr></tfoot>';
  return h+'</table>';
}
CUSTOM.myScheduleTeam=function(){
  return '<div class="panel">'+teamWeekTableHTML(false)+'</div>';
};
function openCalDay(y,m,d){
  var cur=calMode(y,m,d);
  var dowTxt=["Chủ nhật","Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7"][new Date(y,m,d).getDay()];
  var isPast=new Date(y,m,d)<new Date(CAL_TODAY.y,CAL_TODAY.m,CAL_TODAY.d);
  if(isPast){
    openModal(dowTxt+" · "+calFmt(y,m,d),"Ngày đã qua, không sửa đăng ký được",
      '<div class="d-row"><span>Hình thức đã đăng ký</span><b>'+CAL_MODES[cur][0]+'</b></div>'
      +'<div class="d-row"><span>Hình thức mặc định của '+esc(MY_SALE)+'</span><b>'+esc(mySale().mode)+'</b></div>',"",null);
    return;
  }
  openModal(dowTxt+" · "+calFmt(y,m,d),"Đăng ký hình thức làm việc",
    '<div class="rows">'+Object.keys(CAL_MODES).map(function(k){
      return '<div class="row"><div class="r-main"><b>'+CAL_MODES[k][0]+'</b><span>'+(k===cur?"Đang đăng ký ngày này":"Bấm để đổi sang hình thức này")+'</span></div>'
        +'<button type="button" class="btn '+(k===cur?"primary":"tinted")+' sm" data-cal-mode="'+k+'" data-cal-date="'+y+'|'+m+'|'+d+'">'+(k===cur?"Đang chọn":"Chọn")+'</button></div>';
    }).join("")+'</div>',"",null);
}

/* ---------- Chấm công của tôi + lịch sử + xác nhận vị trí ---------- */
CUSTOM.myAttendance=function(){
  var me=mySale(), a=attOf(MY_SALE), st=attStatus(MY_SALE);
  var h='<div class="panel" style="text-align:center;padding:18px 14px">'
    +'<span class="chip '+(st[2]==="dang-lam"?"green":"grey")+'" style="width:44px;height:44px;margin:0 auto 8px">'+ic("clock")+'</span>'
    +'<h3 style="margin:0 0 4px;font-size:17px">'+(st[2]==="hoan-thanh"?"Đã ra ca hôm nay":st[2]==="dang-lam"?"Đang trong ca":"Chưa vào ca")+'</h3>'
    +'<p style="color:var(--muted);margin:0 0 10px">'+esc(MY_SALE)+' · hôm nay '+esc(a.mode)
    +(a.in?" · vào ca "+a.in:"")+(a.out?" · ra ca "+a.out+" · tổng "+attHours(a):"")+'</p>'
    +'<div class="row-actions" style="justify-content:center">'
    +(st[2]==="hoan-thanh"?actBtn(["Xem lịch làm","go","sale:lich-lam","tinted","cal"])
      : st[2]==="dang-lam"?actBtn(["Ra ca","check-out","","danger","clock"])
      : actBtn(["Vào ca","check-in","","primary","clock"]))
    +'</div></div>';
  if(state.locAsk[MY_SALE]){
    h+='<div class="attention"><h3>'+ic("pin")+'Xác nhận vị trí</h3><p class="hint">'+esc(state.locAsk[MY_SALE].by)+' yêu cầu xác nhận vị trí lúc '+esc(state.locAsk[MY_SALE].time)+'</p>'
      +'<div class="row-actions">'+actBtn(["Xác nhận vị trí","loc-confirm","","primary","pin"])+'</div></div>';
  }
  h+='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("history")+'</span><h3>Lịch sử chấm công'+esc(MY_SALE)+'</h3></div><div class="rows">'
    +rowHTML({t:"15/12/2026 · hôm nay",s:a.mode+" · vào "+(a.in||"—")+" · ra "+(a.out||"—")+(a.out?" · tổng "+attHours(a):""),
      badge:[st[0],st[1]],acts:[]})
    +state.myAttendanceHistory.map(function(x){
      return rowHTML({t:x.day,s:x.mode+" · vào "+x.in+" · ra "+x.out+" · tổng "+x.hours,
        badge:[x.badge,x.badge==="Đủ giờ"?"green":"amber"],acts:[]});
    }).join("")
    +'</div></div>';
  return h;
};

/* ---------- KPI của tôi: đủ thành phần điểm ---------- */
CUSTOM.saleKpi=function(){
  var me=mySale(), sc=kpiScore(me), w=state.kpiPlan.weights, team=teamKpiScore();
  function comp(label,pts,max,sub){
    return '<tr>'+dtNameCell("Thành phần",label,sub)
      +dtCell("Điểm đạt",'<span class="dt-score"><b>'+dtDec(Math.round(pts*10)/10)+'</b>'
        +dtProg(pts/max*100)+'</span>',"dt-num")
      +dtCell("Trọng số",max,"dt-num")
      +dtCell("% đạt",pctTxt(pts,max),"dt-num")+'</tr>';
  }
  var h='<div class="snap-line"><span>Báo cáo: <b>'+me.today.orders+' đơn</b></span><span>Lead <b>'+me.today.lead+'</b></span><span>Đơn lead mới <b>'+me.today.newOrders+'</b></span><span>Doanh thu bán hàng <b>'+esc(fmtTr(me.today.rev))+'</b></span><span>'+(me.today.reported?"Đã nộp lúc <b>"+esc(me.today.reportTime)+"</b>":"<b>Chưa nộp</b> báo cáo hôm nay")+'</span></div>'
    +'<div class="kpi-grid admin-kpis">'
    +[["target","Điểm KPI tháng",String(sc.total).replace(".",",")+"<small>/100</small>","Hạng "+myRank()+"/9 trong đội","","",""],
      ["money","Doanh thu bán hàng",fmtTr(me.month.rev).replace("đ","<small>đ</small>"),"Mục tiêu "+fmtTr(me.month.revTarget)+" · "+pctTxt(me.month.rev,me.month.revTarget),"","",""],
      ["star","Điểm thái độ",sc.att+"<small>/20</small>",me.attitudeBy+" chấm","","",""],
      ["users","Thi đua cả đội",String(team.total).replace(".",",")+"<small>/100</small>","Doanh thu bán hàng "+pctTxt(team.rev,team.revT)+" kế hoạch","","",""]].map(kpiHTML).join("")+'</div>';
  h+='<div class="bento">'
    +dtPanel("target","green","Điểm KPI · "+MY_SALE,"",
      dtTable("Điểm KPI · "+MY_SALE,
        [["Thành phần","dt-left"],["Điểm đạt"],["Trọng số"],["% đạt"]],
        comp("Doanh thu bán hàng",sc.dt,w.dt,fmtTr(me.month.rev)+" / "+fmtTr(me.month.revTarget))
        +comp("Tỉ lệ chốt KH mới",sc.chot,w.chot,me.month.newOrders+" đơn chốt / "+me.month.lead+" lead = "+pctTxt(me.month.newOrders,me.month.lead)+" · mốc 20%")
        +comp("Giá trị trung bình/đơn",sc.gttb,w.gttb,fmtMoney(Math.round(sc.gttbVal))+"/đơn")
        +comp("Thái độ",sc.thaido,w.thaido,ATT_LABELS.map(function(l,i){return l.split(" ")[0]+" "+me.attitude[i]+"/5";}).join(" · ")),
        '<tr>'+dtTotalName("thành phần",5,"Hạng "+myRank()+"/9 trong đội")
        +dtCell("Điểm đạt",dtDec(sc.total),"dt-rev")
        +dtCell("Trọng số",100,"dt-num")
        +dtCell("% đạt",pctTxt(sc.total,100),"dt-num")+'</tr>'))
    +'<div>'
    +dtPanel("users","blue","Thi đua cả đội","",
      dtTable("Thi đua cả đội",
        [["Hạng mục","dt-left"],["Điểm đạt"],["Tối đa"]],
        '<tr>'+dtNameCell("Hạng mục","Cá nhân quy đổi","Điểm trung bình 9 Sale quy đổi")
          +dtCell("Điểm đạt",dtDec(team.caNhan),"dt-num")+dtCell("Tối đa",70,"dt-num")+'</tr>'
        +'<tr>'+dtNameCell("Hạng mục","Đóng góp đội","Doanh thu bán hàng "+fmtTr(team.rev)+" / "+fmtTr(team.revT))
          +dtCell("Điểm đạt",'<span class="dt-score"><b>'+dtDec(team.dongGop)+'</b>'
            +dtProg(team.rev/team.revT*100)+'</span>',"dt-num")
          +dtCell("Tối đa",20,"dt-num")+'</tr>'
        +'<tr>'+dtNameCell("Hạng mục","Bonus trụ cột","Đội đạt trên 55% kế hoạch doanh thu")
          +dtCell("Điểm đạt",team.bonus,"dt-num")+dtCell("Tối đa",10,"dt-num")+'</tr>',
        '<tr>'+dtTotalName("hạng mục",3,team.orders+" / "+team.ordersT+" đơn chốt tháng này")
        +dtCell("Điểm đạt",dtDec(team.total),"dt-rev")
        +dtCell("Tối đa",100,"dt-num")+'</tr>'))
    +dtPanel("alert","orange","Lỗi của tôi",
      pill(me.errors.length+" lỗi",me.errors.length?"amber":"green"),
      dtTable("Lỗi của "+MY_SALE+" tháng này",
        [["Mã lỗi","dt-left"],["Mức phạt"],["Trạng thái","dt-center"]],
        me.errors.length?me.errors.map(function(e){
            var info=errInfo(e.code);
            return '<tr>'+dtCell("Mã lỗi",'<span class="dt-code">'+esc(e.code)+'</span> '
                +'<span class="dt-err-name">'+esc(info[1])+'</span>'
                +'<span class="dt-sub">'+esc(e.by)+" ghi · "+esc(e.time)
                +(e.note?" · "+esc(e.note):"")+'</span>',"dt-left")
              +dtCell("Mức phạt",e.fine?esc(fmtMoney(e.fine)):"Nhắc nhở","dt-rev")
              +dtCell("Trạng thái",pill(e.paid?"Đã nộp phạt":"Chưa nộp phạt",e.paid?"green":"amber"),"dt-center")
              +'</tr>';
          }).join("")
          :'<tr>'+dtNameCell("Mã lỗi","Chưa có lỗi nào","Tháng này "+MY_SALE+" chưa bị ghi lỗi")
            +dtCell("Mức phạt","—","dt-num")
            +dtCell("Trạng thái",pill("Sạch","green"),"dt-center")+'</tr>',
        me.errors.length?'<tr>'+dtTotalName("lỗi",me.errors.length,
            unpaidFine(MY_SALE)?"Chưa nộp "+fmtMoney(unpaidFine(MY_SALE)):"Đã nộp đủ")
          +dtCell("Mức phạt",esc(fmtMoney(me.errors.reduce(function(t,e){return t+e.fine;},0))),"dt-rev")
          +dtCell("Trạng thái","—","dt-center")+'</tr>':"")
      +'<div class="row-actions" style="margin-top:8px">'
      +actBtn(["Xem lỗi & phạt","go","sale:loi-cua-toi","tinted","alert"],true)+'</div>')
    +'</div></div>';
  return h;
};

/* ---------- Lỗi & phạt của tôi (từng bộ phận xem của mình) ---------- */
function myErrorPanelHTML(user,deptKey,asTable){
  var errs=personErrors(user);
  var head='<div class="panel"><div class="panel-head"><span class="chip red">'+ic("alert")+'</span>'
    +'<h3>Lỗi của '+esc(user)+' · '+esc(errDeptLabel(deptKey))+'</h3>'
    +pill(errs.length+" lỗi",errs.length?"amber":"green")+'</div>';
  if(asTable){
    var totalFine=errs.reduce(function(t,e){return t+e.fine;},0);
    return head+dtTable("Lỗi của "+user,
      [["Mã lỗi","dt-left"],["Mức phạt"],["Trạng thái","dt-center"],["Thao tác"]],
      errs.length?errs.map(function(e){
          var info=errInfo(e.code);
          return '<tr>'+dtCell("Mã lỗi",'<span class="dt-code">'+esc(e.code)+'</span> '
              +'<span class="dt-err-name">'+esc(info[1])+'</span>'
              +'<span class="dt-sub">'+esc(errDeptLabel(deptKey))+" · "+esc(info[2])
              +" · "+esc(e.by)+" ghi · "+esc(e.time)
              +(e.note?" · "+esc(e.note):"")+'</span>',"dt-left")
            +dtCell("Mức phạt",e.fine?esc(fmtMoney(e.fine)):"Nhắc nhở","dt-rev")
            +dtCell("Trạng thái",pill(e.paid?"Đã nộp phạt":"Chưa nộp phạt",e.paid?"green":"amber"),"dt-center")
            +dtActsCell([["Chi tiết","detail","Lỗi "+e.code+" của "+user+"|Bộ phận:"+errDeptLabel(deptKey)
              +"|Nội dung:"+info[1]+"|Nhóm:"+info[2]
              +"|Mức phạt:"+(e.fine?fmtMoney(e.fine):"Nhắc nhở, không phạt tiền")
              +"|Người ghi:"+e.by+"|Lúc:"+e.time
              +"|Trạng thái:"+(e.paid?"Đã nộp phạt":"Chưa nộp phạt"),"gray","eye"]])
            +'</tr>';
        }).join("")
        :'<tr>'+dtNameCell("Mã lỗi","Chưa có lỗi nào","Tháng này "+user+" chưa bị ghi lỗi")
          +dtCell("Mức phạt","—","dt-num")
          +dtCell("Trạng thái",pill("Sạch","green"),"dt-center")
          +dtCell("Thao tác","","dt-actions")+'</tr>',
      errs.length?'<tr><td class="dt-name" data-label=""><b>TỔNG · '+errs.length+' lỗi</b>'
        +'<span>'+(unpaidFine(user)?"Chưa nộp "+esc(fmtMoney(unpaidFine(user))):"Đã nộp đủ")+'</span></td>'
        +dtCell("Mức phạt",esc(fmtMoney(totalFine)),"dt-rev")
        +dtCell("Trạng thái","—","dt-center")
        +dtCell("Thao tác","","dt-actions")+'</tr>':"")
      +'</div>';
  }
  return head+'<div class="rows">'
    +(errs.length?errs.map(function(e){
        var info=errInfo(e.code);
        return rowHTML({t:e.code+" · "+info[1],
          s:errDeptLabel(deptKey)+" · "+info[2]+" · "+e.by+" ghi · "+e.time+(e.note?" · "+e.note:""),
          amt:e.fine?fmtMoney(e.fine):"Nhắc nhở",
          badge:[e.paid?"Đã nộp phạt":"Chưa nộp phạt",e.paid?"green":"amber"],
          acts:[["Chi tiết","detail","Lỗi "+e.code+" của "+user+"|Bộ phận:"+errDeptLabel(deptKey)
            +"|Nội dung:"+info[1]+"|Nhóm:"+info[2]
            +"|Mức phạt:"+(e.fine?fmtMoney(e.fine):"Nhắc nhở, không phạt tiền")
            +"|Người ghi:"+e.by+"|Lúc:"+e.time
            +"|Trạng thái:"+(e.paid?"Đã nộp phạt":"Chưa nộp phạt"),"gray","eye"]]});
      }).join("")
      :rowHTML({t:"Chưa có lỗi nào",s:"Tháng này "+user+" chưa bị ghi lỗi",badge:["Sạch","green"],acts:[]}))
    +'</div></div>';
}
function errCatalogPanelHTML(deptKey,user,asTable){
  var errs=personErrors(user);
  var head='<div class="panel"><div class="panel-head"><span class="chip orange">'+ic("list")+'</span>'
    +'<h3>Danh mục mã lỗi '+esc(errDeptLabel(deptKey))+' '+esc(errRangeLabel(deptKey))+'</h3>'
    +pill(errCatalogOf(deptKey).length+" mã","grey")+'</div>';
  if(asTable){
    var totalMine=errs.length;
    return head+dtTable("Danh mục mã lỗi "+errDeptLabel(deptKey),
      [["Mã lỗi","dt-left"],["Tên lỗi","dt-left"],["Mức phạt"],["Đã mắc","dt-center"]],
      errCatalogOf(deptKey).map(function(info){
          var mine=errs.filter(function(e){return e.code===info[0];}).length;
          return '<tr>'+dtCell("Mã lỗi",'<span class="dt-code">'+esc(info[0])+'</span>',"dt-left dt-code-cell")
            +dtCell("Tên lỗi",'<span class="dt-err-name">'+esc(info[1])+'</span>'
              +'<span class="dt-sub">'+esc(info[2])+'</span>',"dt-left")
            +dtCell("Mức phạt",info[3]?esc(fmtMoney(info[3])):"Nhắc nhở","dt-rev")
            +dtCell("Đã mắc",mine?pill(mine+" lần","amber"):pill("Chưa mắc","green"),"dt-center")
            +'</tr>';
        }).join(""),
      '<tr><td class="dt-name" data-label=""><b>TỔNG · '
        +errCatalogOf(deptKey).length+' mã</b><span>Mã lỗi bộ phận '
        +esc(errDeptLabel(deptKey))+'</span></td>'
        +dtCell("Tên lỗi","—","dt-left")
        +dtCell("Mức phạt","—","dt-num")
        +dtCell("Đã mắc",totalMine?pill(totalMine+" lần","amber"):pill("Chưa mắc","green"),"dt-center")
        +'</tr>')
      +'</div>';
  }
  return head+'<div class="rows">'
    +errCatalogOf(deptKey).map(function(info){
        var mine=errs.filter(function(e){return e.code===info[0];}).length;
        return rowHTML({t:info[0]+" · "+info[1],
          s:"Bộ phận "+errDeptLabel(deptKey)+" · "+info[2],
          amt:info[3]?fmtMoney(info[3]):"Nhắc nhở",
          badge:mine?["Đã mắc "+mine+" lần","amber"]:["Chưa mắc","green"],acts:[]});
      }).join("")
    +'</div></div>';
}
CUSTOM.myErrors=function(){
  var me=mySale(), errs=me.errors;
  var h='<div class="kpi-grid admin-kpis">'
    +[["alert","Lỗi tháng này",errs.length+" <small>lỗi</small>",errs.length?"Xem chi tiết phía dưới":"Chưa bị ghi lỗi","","",""],
      ["money","Phạt chưa nộp",fmtMoney(unpaidFine(MY_SALE)).replace("đ","<small>đ</small>"),"Nộp phạt theo quy định công ty",unpaidFine(MY_SALE)?"warn":"","",""],
      ["star","Điểm thái độ",me.attitude.reduce(function(s,x){return s+x;},0)+"<small>/20</small>",me.attitudeBy+" chấm 4 mục","","",""]].map(kpiHTML).join("")+'</div>';
  var attTotal=me.attitude.reduce(function(s,x){return s+x;},0);
  h+='<div class="bento">'+myErrorPanelHTML(MY_SALE,"sale",true)
    +dtPanel("star","orange","Chấm thái độ 4 mục",
      pill(attTotal+"/20","grey"),
      dtTable("Chấm thái độ của "+MY_SALE,
        [["Mục chấm","dt-left"],["Điểm"],["Tối đa"]],
        ATT_LABELS.map(function(l,i){
          return '<tr>'+dtNameCell("Mục chấm",l,me.attitudeBy+" chấm")
            +dtCell("Điểm",'<span class="dt-score"><b>'+me.attitude[i]+'</b>'
              +dtProg(me.attitude[i]/5*100)+'</span>',"dt-num")
            +dtCell("Tối đa",5,"dt-num")+'</tr>';
        }).join(""),
        '<tr>'+dtTotalName("mục",4,me.attitudeBy+" chấm")
        +dtCell("Điểm",attTotal,"dt-rev")
        +dtCell("Tối đa",20,"dt-num")+'</tr>'))
    +'</div>'
    +errCatalogPanelHTML("sale",MY_SALE,true);
  return h;
};
CUSTOM.myDeptErrors=function(){
  var deptKey=state.dept, user=DEPTS[deptKey].user, errs=personErrors(user);
  var totalFine=errs.reduce(function(s,e){return s+e.fine;},0);
  var h='<div class="kpi-grid admin-kpis">'
    +[["alert","Lỗi tháng này",errs.length+" <small>lỗi</small>",errs.length?"Xem chi tiết phía dưới":"Chưa bị ghi lỗi","","",""],
      ["money","Phạt chưa nộp",fmtMoney(unpaidFine(user)).replace("đ","<small>đ</small>"),"Nộp phạt theo quy định công ty",unpaidFine(user)?"warn":"","",""],
      ["flag","Tổng phạt",fmtMoney(totalFine).replace("đ","<small>đ</small>"),"Mã lỗi "+errRangeLabel(deptKey)+" của bộ phận "+errDeptLabel(deptKey),"","",""]].map(kpiHTML).join("")+'</div>';
  h+='<div class="bento">'+myErrorPanelHTML(user,deptKey)
    +errCatalogPanelHTML(deptKey,user)+'</div>';
  return h;
};

/* ---------- Chương trình Sale: dữ liệu thật, giá thường / giá KM ---------- */
CUSTOM.promoAdmin=function(){
  return '<div class="row-actions" style="margin-bottom:10px">'+actBtn(["Thêm mới","form:promo","","primary","plus"])+'</div>'+promoTable(true);
};
CUSTOM.promoSale=function(){ return promoTable(false); };

/* ---------- OT của tôi ---------- */
