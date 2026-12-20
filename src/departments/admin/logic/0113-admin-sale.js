"use strict";
CUSTOM.account=function(){
  var d=DEPTS[state.dept];
  var extra="";
  if(state.dept==="sale"){
    var me=mySale(), a=attOf(MY_SALE);
    extra='<div class="set-row"><div><b>Hình thức làm việc</b><span>Mặc định '+esc(me.mode)+' · hôm nay '+esc(a.mode)+'</span></div>'
      +actBtn(["Lịch làm","go","sale:lich-lam","tinted","cal"],true)+'</div>';
  }
  if(state.dept==="kho"){
    extra='<div class="set-row"><div><b>Lịch kho tuần này</b><span>'+esc(MY_KHO)+' · '+(state.khoWeek[MY_KHO]||[]).join(" · ")+'</span></div>'
      +actBtn(["Lịch kho","go","kho:lich-kho","tinted","cal"],true)+'</div>';
  }
  var devices=(state.devices[d.user]||[]);
  var devRows=devices.map(function(x){
    return '<div class="set-row"><div><b>'+esc(x.name)+'</b><span>'+esc(x.by)+' đăng ký · '+esc(x.time)+' · '+esc(x.status)+'</span></div>'
      +pill(x.status,x.status==="Đang dùng"?"green":"amber")+'</div>';
  }).join("");
  return '<div class="panel"><div class="set-row"><div><b>'+esc(d.user)+'</b><span>'+esc(d.role)+' · Vitot Food</span></div><span class="avatar" aria-hidden="true">'+esc(d.initial)+'</span></div>'
    +extra
    +'<div class="set-row"><div><b>Đổi PIN</b><span>PIN dùng để đăng nhập app</span></div>'+actBtn(["Đổi PIN","form:pin","","tinted","key"],true)+'</div>'
    +'<div class="set-row"><div><b>Giao diện tối</b><span>Đổi sáng / tối cho máy này</span></div><label class="switch"><input type="checkbox" id="setTheme" '+(document.documentElement.getAttribute("data-theme")==="dark"?"checked":"")+' aria-label="Giao diện tối"><span class="tr"></span></label></div>'
    +'<div class="set-row"><div><b>Đăng xuất</b><span>Thoát khỏi app trên máy này</span></div>'+actBtn(["Đăng xuất","confirm","Đã đăng xuất khỏi app","danger-tinted","x"],true)+'</div></div>'
    +(state.dept==="sale"||state.dept==="kho"
      ?'<div class="panel"><div class="panel-head"><span class="chip blue">'+ic("monitor")+'</span><h3>Thiết bị đăng ký'+esc(d.user)+'</h3></div>'
        +(devRows||'<p style="color:var(--muted);margin:0">Chưa có thiết bị nào được ghi nhận.</p>')
        +'<div class="row-actions" style="margin-top:10px">'+actBtn(["Đăng ký thiết bị","form:device","","tinted","plus"],true)+'</div>'
        +'</div>'
      :"");
};

/* ================= ADMIN — SALE ================= */
/* Tổng quan Sale: 4 số đội, xếp hạng KPI cá nhân + thi đua đội,
   bảng chỉ số từng Sale, so sánh tuần */
CUSTOM.saleRank=function(){
  var tk=teamKpiScore(), ranks=saleRankList(), teamToday=saleTeamToday();
  var chuaNop=state.salePeople.filter(function(p){return !p.today.reported;}).map(function(p){return p.name;});
  var h='<div class="kpi-grid admin-kpis">'
    +[["money","Doanh thu bán hàng",fmtTr(teamToday.rev).replace("đ","<small>đ</small>"),teamToday.orders+" đơn · "+teamToday.reported+"/9 Đã nộp báo cáo","","",""],
      ["users","Lead",teamToday.lead+"<small> lead</small>",teamToday.newOrders+" đơn lead mới · chốt "+pctTxt(teamToday.newOrders,teamToday.lead),"","",""],
      ["file","Đã nộp báo cáo",teamToday.reported+"<small>/9 Sale</small>",chuaNop.length?"Chưa nộp: "+chuaNop.join(", "):"Đã nộp đủ 9/9","","",""],
      ["target","KPI đội",pctTxt(tk.rev,tk.revT).replace("%","<small>%</small>"),fmtTr(tk.rev)+" / "+fmtTr(tk.revT),"","",""]].map(kpiHTML).join("")+'</div>';
  var rankRows=ranks.map(function(x,i){
    var p=x.p;
    return '<tr'+(i===0?' class="dt-top"':"")
      +' data-search="'+esc(p.name)+'" data-orders="'+(p.today.reported?p.today.orders:0)
      +'" data-lead="'+(p.today.reported?p.today.lead:0)+'" data-rev="'+p.month.rev
      +'" data-att="'+x.score.att+'" data-score="'+x.score.total+'">'
      +dtCell("Hạng",'<span class="dt-rank-no">'+(i+1)+'</span>',"dt-center")
      +dtNameCell("Sale",p.name,p.mode)
      +dtCell("Tổng đơn",p.today.reported?p.today.orders:"—","dt-num")
      +dtCell("Lead",p.today.reported?p.today.lead:"—","dt-num")
      +dtCell("Doanh thu bán hàng",esc(fmtTr(p.month.rev)),"dt-rev")
      +dtCell("Thái độ",x.score.att+"/20","dt-num")
      +dtCell("Điểm KPI",'<span class="dt-score"><b>'+dtDec(x.score.total)+'</b>'
        +dtProg(x.score.total)+'</span>',"dt-num")
      +'</tr>';
  }).join("");
  h+=dtPanel("chart","green","Xếp hạng KPI",
    pill("9 Sale","grey"),
    dtTable("Xếp hạng KPI",
      [["Hạng","dt-center"],["Sale","dt-left"],["Tổng đơn"],
       ["Lead"],["Doanh thu bán hàng"],["Thái độ"],["Điểm KPI"]],
      rankRows,
      '<tr>'+dtCell("Hạng","—","dt-center")
      +dtTotalName("Sale",ranks.length,"Điểm KPI là trung bình đội")
      +'<td class="dt-num" data-label="Tổng đơn" data-total="orders" data-total-format="don">'
      +teamToday.orders+'</td>'
      +'<td class="dt-num" data-label="Lead" data-total="lead">'
      +teamToday.lead+'</td>'
      +'<td class="dt-rev" data-label="Doanh thu bán hàng" data-total="rev" data-total-format="tr">'
      +esc(fmtTr(tk.rev))+'</td>'
      +'<td class="dt-num" data-label="Thái độ" data-total-avg="att" data-total-format="dec1">'
      +dtDec(ranks.reduce(function(t,x){return t+x.score.att;},0)/ranks.length)+'</td>'
      +'<td class="dt-rev" data-label="Điểm KPI" data-total-avg="score" data-total-format="dec1">'
      +dtDec(ranks.reduce(function(t,x){return t+x.score.total;},0)/ranks.length)+'</td>'
      +'</tr>'));
  h+='<div class="bento"><div>'
    +dtPanel("users","blue","Thi đua đội","",
      dtTable("Thi đua cả đội",
        [["Hạng mục","dt-left"],["Điểm đạt"],["Tối đa"]],
        '<tr>'+dtNameCell("Hạng mục","Cá nhân quy đổi","Điểm KPI trung bình 9 Sale × 70%")
          +dtCell("Điểm đạt",dtDec(tk.caNhan),"dt-num")+dtCell("Tối đa",70,"dt-num")+'</tr>'
        +'<tr>'+dtNameCell("Hạng mục","Đóng góp đội","Doanh thu bán hàng "+fmtTr(tk.rev)+" / "+fmtTr(tk.revT))
          +dtCell("Điểm đạt",'<span class="dt-score"><b>'+dtDec(tk.dongGop)+'</b>'
            +dtProg(tk.rev/tk.revT*100)+'</span>',"dt-num")
          +dtCell("Tối đa",20,"dt-num")+'</tr>'
        +'<tr>'+dtNameCell("Hạng mục","Bonus trụ cột","Đội đạt trên 55% kế hoạch doanh thu")
          +dtCell("Điểm đạt",tk.bonus,"dt-num")+dtCell("Tối đa",10,"dt-num")+'</tr>',
        '<tr>'+dtTotalName("hạng mục",3,tk.orders+" / "+tk.ordersT+" đơn chốt tháng này")
        +dtCell("Điểm đạt",dtDec(tk.total),"dt-rev")
        +dtCell("Tối đa",100,"dt-num")+'</tr>')
      +'<div class="row-actions" style="margin-top:8px">'
      +actBtn(["Kế hoạch KPI","go","admin:ke-hoach-kpi","gray","target"],true)+'</div>')
    +'</div><div>'
    +dtPanel("chart","orange","So sánh tuần","",
      dtTable("So sánh tuần",
        [["Chỉ số","dt-left"],["Tuần trước"],["Tuần này"],["Chênh lệch"],["Xu hướng","dt-center"]],
        [["Doanh thu bán hàng",state.saleWeekPrev.rev,state.saleWeek.rev,true],
         ["Đơn chốt",state.saleWeekPrev.orders,state.saleWeek.orders,false],
         ["Lead thực nhận",state.saleWeekPrev.lead,state.saleWeek.lead,false],
         ["Đơn chốt KH mới",state.saleWeekPrev.newOrders,state.saleWeek.newOrders,false]]
        .map(function(r){
          var diff=r[1]?Math.round((r[2]-r[1])/r[1]*100):0;
          function val(v){ return r[3]?esc(fmtTr(v)):v; }
          return '<tr>'+dtNameCell("Chỉ số",r[0],"")
            +dtCell("Tuần trước",val(r[1]),"dt-num")
            +dtCell("Tuần này",val(r[2]),"dt-rev")
            +dtCell("Chênh lệch",(diff>=0?"▲ ":"▼ ")+Math.abs(diff)+"%","dt-num")
            +dtCell("Xu hướng",pill(diff>=0?"Tăng":"Giảm",diff>=0?"green":"red"),"dt-center")
            +'</tr>';
        }).join("")))
    +'</div></div>';
  var actRows=state.salePeople.map(function(p){
    var sc=kpiScore(p);
    var st=p.today.reported?["Đã nộp","green"]:["Chưa nộp","amber"];
    function num(v){ return p.today.reported?v:"—"; }
    return '<tr data-search="'+esc(p.name+" "+st[0])+'" data-orders="'+(p.today.reported?p.today.orders:0)
      +'" data-lead="'+(p.today.reported?p.today.lead:0)+'" data-newOrders="'+(p.today.reported?p.today.newOrders:0)
      +'" data-rev="'+(p.today.reported?p.today.rev:0)+'">'
      +dtNameCell("Sale",p.name,p.mode)
      +dtCell("Tổng đơn",num(p.today.orders),"dt-num")
      +dtCell("Lead",num(p.today.lead),"dt-num")
      +dtCell("Đơn lead mới",num(p.today.newOrders),"dt-num")
      +dtCell("Doanh thu bán hàng",p.today.reported
        ?esc(fmtTr(p.today.rev))+'<span class="dt-sub">nộp lúc '
          +esc(p.today.reportTime)+"</span>"
        :'—<span class="dt-sub">chưa nộp báo cáo</span>',"dt-rev")
      +dtCell("Báo cáo",pill(st[0],st[1]),"dt-center")
      +dtActsCell([["Báo cáo","go","admin:bao-cao-sale","tinted","file"],
        ["Chi tiết","detail","KPI "+p.name+"|Điểm tổng:"+dtDec(sc.total)+"/100|Doanh thu bán hàng:"+fmtTr(p.month.rev)+" / "+fmtTr(p.month.revTarget)+"|Chốt KH mới tháng:"+pctTxt(p.month.newOrders,p.month.lead)+"|Thái độ:"+sc.att+"/20","gray","eye"]])
      +'</tr>';
  }).join("");
  h+=dtPanel("list","teal","Báo cáo Sale",
    pill(teamToday.reported+"/9 đã nộp · "+teamToday.orders+" đơn · "+fmtTr(teamToday.rev)+"","grey"),
    listSearchHTML("Tìm Sale…")
    +dtPagedWrap(dtTable("Báo cáo Sale",
      [["Sale","dt-left"],["Tổng đơn"],["Lead"],["Đơn lead mới"],
       ["Doanh thu bán hàng"],["Báo cáo","dt-center"],["Thao tác"]],
      actRows,
      '<tr>'+dtTotalName("Sale",state.salePeople.length,"Cộng các dòng đang hiện")
      +'<td class="dt-num" data-label="Tổng đơn" data-total="orders" data-total-format="don">'
      +teamToday.orders+'</td>'
      +'<td class="dt-num" data-label="Lead" data-total="lead">'
      +teamToday.lead+'</td>'
      +'<td class="dt-num" data-label="Đơn lead mới" data-total="newOrders">'
      +teamToday.newOrders+'</td>'
      +'<td class="dt-rev" data-label="Doanh thu bán hàng" data-total="rev" data-total-format="tr">'
      +esc(fmtTr(teamToday.rev))+'</td>'
      +dtCell("Báo cáo",teamToday.reported+"/9 đã nộp","dt-center")
      +dtCell("Thao tác","","dt-actions")+'</tr>'),
      "Chưa có Sale nào"));
  return h;
};

/* Kế hoạch KPI tháng: bậc tăng, trọng số, chốt khóa / mở khóa */
CUSTOM.kpiPlanTable=function(){
  var tk=teamKpiScore(), w=state.kpiPlan.weights;
  var h=dtPanel("target","green","Mục tiêu đội tháng 12",
    pill(state.kpiPlan.locked?"Đã chốt khóa":"Đang chạy",
      state.kpiPlan.locked?"green":"blue"),
    dtTable("Mục tiêu đội tháng 12",
      [["Chỉ tiêu","dt-left"],["Căn cứ"],["Mục tiêu"],["Đã đạt"],["Tiến độ"],
       ["Trạng thái","dt-center"],["Thao tác"]],
      '<tr>'+dtNameCell("Chỉ tiêu","Doanh thu bán hàng","Bậc tăng +"+state.kpiPlan.tier+"% so tháng trước")
        +dtCell("Căn cứ",esc(fmtTr(state.kpiPlan.prevRev)),"dt-num")
        +dtCell("Mục tiêu",esc(fmtTr(tk.revT)),"dt-num")
        +dtCell("Đã đạt",esc(fmtTr(tk.rev)),"dt-rev")
        +dtCell("Tiến độ",'<span class="dt-score"><b>'+pctTxt(tk.rev,tk.revT)+'</b>'
          +dtProg(tk.rev/tk.revT*100)+'</span>',"dt-num")
        +dtCell("Trạng thái",pill("Đang chạy","blue"),"dt-center")
        +dtActsCell([["Chi tiết","detail","Kế hoạch tháng 12|Tháng trước:"+fmtTr(state.kpiPlan.prevRev)+"|Bậc tăng:+"+state.kpiPlan.tier+"%|Mục tiêu:"+fmtTr(tk.revT)+"|Đã đạt:"+fmtTr(tk.rev),"gray","eye"]])
        +'</tr>'
      +'<tr>'+dtNameCell("Chỉ tiêu","Đơn chốt","Đơn chốt của cả đội tháng 12")
        +dtCell("Căn cứ","—","dt-num")
        +dtCell("Mục tiêu",tk.ordersT+" đơn","dt-num")
        +dtCell("Đã đạt",tk.orders+" đơn","dt-rev")
        +dtCell("Tiến độ",'<span class="dt-score"><b>'+pctTxt(tk.orders,tk.ordersT)+'</b>'
          +dtProg(tk.orders/tk.ordersT*100)+'</span>',"dt-num")
        +dtCell("Trạng thái",pill("Đang chạy","blue"),"dt-center")
        +dtCell("Thao tác","","dt-actions")+'</tr>'));
  h+=dtPanel("list","blue","Tỷ trọng & khóa","",
    dtTable("Trọng số và khóa kế hoạch KPI",
      [["Hạng mục","dt-left"],["Chi tiết","dt-left"],["Giá trị"],
       ["Trạng thái","dt-center"],["Thao tác"]],
      '<tr>'+dtNameCell("Hạng mục","Trọng số điểm KPI","Thang 100 điểm")
        +dtCell("Chi tiết","Doanh thu bán hàng "+w.dt+" · Lợi nhuận "+w.ln
          +" · Chốt KH mới "+w.chot+" · GTTB "+w.gttb
          +" · Thái độ "+w.thaido,"dt-left dt-wrap")
        +dtCell("Giá trị",w.dt+w.ln+w.chot+w.gttb+w.thaido,"dt-rev")
        +dtCell("Trạng thái",pill("Thang 100","grey"),"dt-center")
        +dtActsCell([["Sửa trọng số","form:kpi-weights","","tinted","edit","icon"]])+'</tr>'
      +'<tr>'+dtNameCell("Hạng mục","Khóa kế hoạch KPI",
          state.kpiPlan.locked?"June (Admin) đã chốt khóa · mở khóa có ghi nhật ký"
            :"Chốt khóa để cố định mục tiêu tháng")
        +dtCell("Chi tiết",state.kpiPlan.locked
          ?"Mục tiêu tháng đã cố định":"Chưa chốt khóa","dt-left dt-wrap")
        +dtCell("Giá trị","—","dt-num")
        +dtCell("Trạng thái",pill(state.kpiPlan.locked?"Đã chốt khóa":"Chưa khóa",
          state.kpiPlan.locked?"green":"amber"),"dt-center")
        +dtActsCell([state.kpiPlan.locked
          ?["Mở khóa","kpi-unlock","","gray","key"]
          :["Chốt khóa","kpi-lock","","primary","check"]])+'</tr>'));
  var rows=state.salePeople.map(function(p){
    return '<tr data-search="'+esc(p.name)+'" data-rev="'+p.month.rev
      +'" data-revt="'+p.month.revTarget+'" data-orders="'+p.month.orders
      +'" data-orderst="'+p.month.ordersTarget+'" data-profit="'+p.month.profit
      +'" data-profitt="'+p.month.profitTarget+'">'
      +dtNameCell("Sale",p.name,p.mode)
      +dtCell("Doanh thu bán hàng",esc(fmtTr(p.month.rev)),"dt-rev")
      +dtCell("Mục tiêu",esc(fmtTr(p.month.revTarget)),"dt-num")
      +dtCell("% đạt",'<span class="dt-score"><b>'
        +pctTxt(p.month.rev,p.month.revTarget)+'</b>'
        +dtProg(p.month.rev/p.month.revTarget*100)+'</span>',"dt-num")
      +dtCell("Đơn chốt",p.month.orders+" / "+p.month.ordersTarget,"dt-num")
      +dtCell("Báo cáo",pill(p.today.reported?"Đã nộp":"Chưa nộp",
        p.today.reported?"green":"amber"),"dt-center")
      +'</tr>';
  }).join("");
  var profit=state.salePeople.reduce(function(t,p){return t+p.month.profit;},0);
  var profitT=state.salePeople.reduce(function(t,p){return t+p.month.profitTarget;},0);
  h+=dtPanel("users","teal","Mục tiêu Sale tháng 12",
    pill("9 Sale","grey"),
    listSearchHTML("Tìm Sale…")
    +dtPagedWrap(dtTable("Mục tiêu Sale tháng 12",
      [["Sale","dt-left"],["Doanh thu bán hàng"],["Mục tiêu"],
       ["% đạt"],["Đơn chốt"],["Báo cáo","dt-center"]],
      rows,
      '<tr>'+dtTotalName("Sale",state.salePeople.length,"Cộng các dòng đang hiện")
      +'<td class="dt-rev" data-label="Doanh thu bán hàng" data-total="rev" data-total-format="tr">'
      +esc(fmtTr(tk.rev))+'</td>'
      +'<td class="dt-num" data-label="Mục tiêu" data-total="revt" data-total-format="tr">'
      +esc(fmtTr(tk.revT))+'</td>'
      +'<td class="dt-num" data-label="% đạt" data-total-pct="rev/revt">'
      +pctTxt(tk.rev,tk.revT)+'</td>'
      +'<td class="dt-num" data-label="Đơn chốt"><span data-total="orders" data-total-format="don">'
      +tk.orders+'</span> / <span data-total="orderst">'+tk.ordersT+'</span></td>'
      +dtCell("Báo cáo",
        state.salePeople.filter(function(p){return p.today.reported;}).length+"/9 đã nộp",
        "dt-center")+'</tr>'),
      "Chưa có Sale nào"));
  return h;
};

/* Báo cáo Sale phía Admin: dạng bảng đủ 9 người, sửa giữ vết thật.
   Cột: Sale · Tổng đơn · Lead · Đơn lead mới · Doanh thu bán hàng ·
   Trạng thái · Xem/Sửa giữ vết · Thời gian báo cáo (cột cuối,
   ngày giờ nộp lần đầu). Lọc + tìm theo tên dùng cơ chế chung,
   dòng TỔNG cộng các dòng đang hiện. Mobile xếp thành thẻ từng Sale. */
CUSTOM.saleReportTable=function(){
  var counts={all:0,"hom-nay":0,"chua-nop":0,"da-sua":0};
  var tot={orders:0,lead:0,newOrders:0,rev:0};
  var rows=state.salePeople.map(function(p){
    var cat=p.today.edited?"da-sua":(p.today.reported?"hom-nay":"chua-nop");
    counts.all++; counts[cat]++;
    var rd=(p.today.reportDate||"2026-12-15").split("-");
    var rdTxt=rd[2]+"/"+rd[1], rdFull=rdTxt+"/"+rd[0];
    if(p.today.reported){
      tot.orders+=p.today.orders; tot.lead+=p.today.lead;
      tot.newOrders+=p.today.newOrders; tot.rev+=p.today.rev;
    }
    var status=p.today.edited?["Đã sửa","amber"]
      :p.today.reported?["Đã nộp","blue"]:["Chưa nộp","red"];
    var detail="Báo cáo "+p.name+" "+rdTxt
      +"|Ngày báo cáo:"+rdFull
      +"|Tổng đơn:"+p.today.orders+"|Lead:"+p.today.lead
      +"|Đơn lead mới:"+p.today.newOrders
      +"|Doanh thu bán hàng:"+fmtMoney(p.today.rev)
      +(p.today.reported&&p.today.reportTime
        ?"|Thời gian báo cáo lần đầu:"+rdFull+" "+p.today.reportTime
        :"|Thời gian báo cáo:Chưa nộp")
      +(p.today.edited?"|Vết sửa:"+p.today.edited:"");
    function num(v){ return p.today.reported?String(v):"—"; }
    return '<tr data-cat="'+cat+'" data-search="'+esc(p.name+" "+status[0]+" "+rdFull)+'"'
      +' data-orders="'+(p.today.reported?p.today.orders:0)+'"'
      +' data-lead="'+(p.today.reported?p.today.lead:0)+'"'
      +' data-newOrders="'+(p.today.reported?p.today.newOrders:0)+'"'
      +' data-rev="'+(p.today.reported?p.today.rev:0)+'">'
      +'<td class="dt-name" data-label="Sale"><b>'+esc(p.name)+'</b><span>'
        +esc(p.mode)
        +'</span></td>'
      +'<td class="dt-num" data-label="Tổng đơn">'+num(p.today.orders)+'</td>'
      +'<td class="dt-num" data-label="Lead">'+num(p.today.lead)+'</td>'
      +'<td class="dt-num" data-label="Đơn lead mới">'+num(p.today.newOrders)+'</td>'
      +'<td class="dt-rev" data-label="Doanh thu bán hàng">'+(p.today.reported?esc(fmtMoney(p.today.rev)):"—")+'</td>'
      +'<td class="dt-center" data-label="Trạng thái">'+pill(status[0],status[1])
        +(p.today.edited?'<span class="dt-sub">'+esc(p.today.edited)+'</span>':"")
        +'</td>'
      +'<td class="dt-actions" data-label="Thao tác"><div class="row-actions">'
        +actBtn(["Xem","detail",detail,"gray","eye"],true)
        +actBtn(["Sửa báo cáo của "+p.name,"form:report-edit",p.name,"tinted","edit","icon"],true)
        +'</div></td>'
      +'<td class="dt-time'+(p.today.reported?"":" muted")+'" data-label="Thời gian báo cáo">'
        +(p.today.reported&&p.today.reportTime
          ?esc(rdFull+" "+p.today.reportTime):"Chưa nộp")
        +'</td></tr>';
  }).join("");
  var reported=state.salePeople.filter(function(p){return p.today.reported;}).length;
  var h='<div class="partner-summary">'
    +'<div class="ps"><span class="ps-lbl">Doanh thu bán hàng</span><b>'+esc(fmtMoney(tot.rev))+'</b></div>'
    +'<div class="ps"><span class="ps-lbl">Tổng đơn</span><b>'+tot.orders+' <small>đơn</small></b></div>'
    +'<div class="ps"><span class="ps-lbl">Lead</span><b>'+tot.lead+' <small>lead</small></b>'
    +'<span class="ps-sub">Đơn lead mới <strong>'+tot.newOrders+' đơn</strong></span>'
    +'<span class="ps-sub">Tỉ lệ chốt <strong>'+pctTxt(tot.newOrders,tot.lead)+'</strong></span></div>'
    +'<div class="ps"><span class="ps-lbl">Đã nộp báo cáo</span><b>'+reported+'<small>/9 Sale</small></b>'
    +'<span class="ps-sub">Ngày 15/12/2026</span></div></div>'
    +'<div class="filter-row" role="group" aria-label="Lọc báo cáo Sale">'
    +[["all","Tất cả"],["hom-nay","Đã nộp"],["chua-nop","Chưa nộp"],["da-sua","Đã sửa"]]
      .map(function(f,i){
        return '<button type="button" class="fchip" data-filter="'+f[0]+'" aria-pressed="'+(i===0)+'">'
          +f[1]+" ("+counts[f[0]]+")</button>";
      }).join("")+'</div>'
    +listSearchHTML("Tìm Sale…")
    +'<div class="panel"><div class="panel-head"><span class="chip green">'+ic("file")+'</span>'
    +'<h3>Báo cáo ngày 15/12/2026</h3>'+pill("Đã nộp "+reported+"/9 Sale",reported===9?"green":"amber")+'</div>'
    +'<div data-rows data-report-table data-filter="all">'
    +'<table class="dt-table" aria-label="Bảng báo cáo Sale ngày 15/12/2026"><thead><tr>'
    +'<th scope="col">Sale</th><th scope="col">Tổng đơn</th><th scope="col">Lead</th>'
    +'<th scope="col">Đơn lead mới</th><th scope="col">Doanh thu bán hàng</th>'
    +'<th scope="col" class="dt-center">Trạng thái</th><th scope="col">Thao tác</th>'
    +'<th scope="col">Thời gian báo cáo</th>'
    +'</tr></thead><tbody>'+rows+'</tbody>'
    +'<tfoot><tr class="total">'
    +'<td class="dt-name" data-label=""><b data-total-count>TỔNG · '+counts.all+' Sale</b>'
    +'<span>Cộng các dòng đang hiện</span></td>'
    +'<td class="dt-num" data-label="Tổng đơn" data-total="orders" data-total-format="don">'+tot.orders+'</td>'
    +'<td class="dt-num" data-label="Lead" data-total="lead">'+tot.lead+'</td>'
    +'<td class="dt-num" data-label="Đơn lead mới" data-total="newOrders">'+tot.newOrders+'</td>'
    +'<td class="dt-rev" data-label="Doanh thu bán hàng" data-total="rev">'+esc(fmtMoney(tot.rev))+'</td>'
    +'<td class="dt-center" data-label="Trạng thái">—</td>'
    +'<td class="dt-actions" data-label="Thao tác"></td>'
    +'<td class="dt-time muted" data-label="Thời gian báo cáo">—</td>'
    +'</tr></tfoot></table>'
    +'<div class="empty" data-empty hidden><span class="chip grey">'+ic("file")+'</span>'
    +'<b>Chưa có Sale nào</b><p>Không có Sale nào ở bộ lọc này.</p></div>'
    +'</div></div>';
  return h;
};

/* Lịch Sale + duyệt OT trong màn Lịch */
CUSTOM.saleSchedule=function(){
  var h='<div class="panel">'+teamWeekTableHTML(true)+'</div>';
  var pending=state.otList.filter(function(o){return o.status==="Chờ duyệt";});
  function otMins(o){
    function m(x){ var a=x.split(":"); return Number(a[0])*60+Number(a[1]); }
    return Math.max(0,m(o.to)-m(o.from));
  }
  var totalMins=pending.reduce(function(t,o){return t+otMins(o);},0);
  h+=dtPanel("clock","orange","OT chờ duyệt",
    pill(pending.length+" đăng ký",pending.length?"amber":"grey"),
    dtTable("OT chờ duyệt",
      [["Sale","dt-left"],["Ngày OT"],["Giờ OT"],["Hình thức"],
       ["Lý do","dt-left"],["Trạng thái","dt-center"],["Thao tác"]],
      pending.length?pending.map(function(o){
          return '<tr>'+dtNameCell("Sale",o.who,o.id)
            +dtCell("Ngày OT",esc(o.day.split("-").reverse().join("/")),"dt-time")
            +dtCell("Giờ OT",esc(o.from)+"–"+esc(o.to)
              +'<span class="dt-sub">'+fmtDtTotal(otMins(o),"hours")+'</span>',"dt-num")
            +dtCell("Hình thức",pill(o.mode,modeLabelTone(o.mode)),"dt-center")
            +dtCell("Lý do",esc(o.why),"dt-left dt-wrap")
            +dtCell("Trạng thái",pill("Chờ duyệt","amber"),"dt-center")
            +dtActsCell([["Duyệt OT","ot-approve",o.id,"primary","check"],
              ["Từ chối","ot-reject",o.id,"danger-tinted","x"]])
            +'</tr>';
        }).join("")
        :'<tr>'+dtNameCell("Sale","Không có OT chờ duyệt","Đăng ký OT của Sale sẽ hiện tại đây")
          +dtCell("Ngày OT","—","dt-num")+dtCell("Giờ OT","—","dt-num")
          +dtCell("Hình thức","—","dt-center")
          +dtCell("Lý do","—","dt-left")
          +dtCell("Trạng thái",pill("Trống","grey"),"dt-center")
          +dtCell("Thao tác","","dt-actions")+'</tr>',
      pending.length?'<tr><td class="dt-name" data-label=""><b>TỔNG · '
        +pending.length+' đăng ký</b><span>Chờ June (Admin) duyệt</span></td>'
        +dtCell("Ngày OT","—","dt-num")
        +dtCell("Giờ OT",fmtDtTotal(totalMins,"hours"),"dt-rev")
        +dtCell("Hình thức","—","dt-center")
        +dtCell("Lý do","—","dt-left")
        +dtCell("Trạng thái","—","dt-center")
        +dtCell("Thao tác","","dt-actions")+'</tr>':""));
  return h;
};

/* Giám sát chấm công: lọc ngày, sửa hình thức, xóa lượt, hỏi vị trí */
var attViewDate="2026-12-15";
CUSTOM.attendance=function(){
  var isToday=attViewDate==="2026-12-15";
  var data=isToday?state.attendanceToday:state.attendancePrev;
  var counts={all:0,"dang-lam":0,"chua-vao":0,"hoan-thanh":0,nghi:0};
  function mins(x){ var a=x.split(":"); return Number(a[0])*60+Number(a[1]); }
  var rows=SALE9.map(function(n){
    var p=salePerson(n), a=data[n]||{mode:"",in:"",out:"",flag:""};
    var st=!isToday?(a.mode==="Nghỉ phép"||a.mode==="Nghỉ"?["Nghỉ","grey","nghi"]:a.in&&a.out?["Đã hoàn thành","blue","hoan-thanh"]:a.in?["Đang làm","green","dang-lam"]:["Chưa vào ca","amber","chua-vao"])
      :attStatus(n);
    counts.all++; counts[st[2]]++;
    var acts=[];
    if(isToday){
      acts.push(["Sửa hình thức của "+n,"form:att-mode",n,"tinted","edit","icon"]);
      if(a.mode==="Online"&&st[2]==="dang-lam"&&!state.locAsk[n])
        acts.push(["Hỏi vị trí","att-ask-loc",n,"gray","pin"]);
      if(state.locAsk[n]) acts.push(["Chờ vị trí","detail","Hỏi vị trí "+n+"|Người hỏi:"+state.locAsk[n].by+"|Lúc:"+state.locAsk[n].time+"|Trạng thái:Đang chờ Sale xác nhận","gray","pin"]);
      if(a.in) acts.push(["Xóa lượt vào ca của "+n,"att-del-in",n,"danger-tinted","trash"]);
      if(a.out) acts.push(["Xóa lượt ra ca của "+n,"att-del-out",n,"danger-tinted","trash"]);
    }
    var hoursMin=a.in&&a.out?Math.max(0,mins(a.out)-mins(a.in)):0;
    return '<tr data-cat="'+st[2]+'" data-search="'+esc(n+" "+a.mode+" "+st[0])
      +'" data-hours="'+hoursMin+'">'
      +dtNameCell("Sale",n,"Mặc định "+p.mode+" · giờ làm "+p.workHours)
      +dtCell("Hình thức",a.mode?pill(a.mode,
          a.mode==="Online"?"blue":a.mode==="Offline"?"green":"grey"):"—","dt-center")
      +dtCell("Vào ca",a.in?esc(a.in):"—","dt-time"+(a.in?"":" muted"))
      +dtCell("Ra ca",a.out?esc(a.out):"—","dt-time"+(a.out?"":" muted"))
      +dtCell("Tổng giờ",a.in&&a.out?esc(attHours(a)):"—","dt-num")
      +dtCell("Trạng thái",pill(st[0],st[1]),"dt-center")
      +dtCell("Ghi chú",a.flag?esc(a.flag):"—","dt-left dt-wrap")
      +dtActsCell(acts)+'</tr>';
  }).join("");
  var totalHours=SALE9.reduce(function(t,n){
    var a=data[n]||{};
    return t+(a.in&&a.out?Math.max(0,mins(a.out)-mins(a.in)):0);
  },0);
  var h='<div class="filter-row" role="group" aria-label="Lọc chấm công">'
    +[["all","Tất cả ("+counts.all+")"],["dang-lam","Đang làm ("+counts["dang-lam"]+")"],["chua-vao","Chưa vào ca ("+counts["chua-vao"]+")"],["hoan-thanh","Đã hoàn thành ("+counts["hoan-thanh"]+")"],["nghi","Nghỉ ("+counts.nghi+")"]].map(function(f,i){
      return '<button type="button" class="fchip" data-filter="'+f[0]+'" aria-pressed="'+(i===0)+'">'+f[1]+'</button>';}).join("")+'</div>';
  h+=dtPanel("users","teal","Chấm công Sale · "+(isToday?"15/12/2026":"14/12/2026"),
      pill(counts["dang-lam"]+" đang làm","green")
      +'<div class="row-actions att-date-tools"><button type="button" class="btn '+(isToday?"gray":"tinted")+' sm" data-act="att-date" data-arg="2026-12-14">14/12</button>'
      +'<button type="button" class="btn '+(isToday?"tinted":"gray")+' sm" data-act="att-date" data-arg="2026-12-15">Hôm nay</button></div>',
      listSearchHTML("Tìm Sale…")
      +dtPagedWrap(dtTable("Bảng giám sát chấm công Sale",
        [["Sale","dt-left"],["Hình thức","dt-center"],["Vào ca"],["Ra ca"],
         ["Tổng giờ"],["Trạng thái","dt-center"],["Ghi chú","dt-left"],["Thao tác"]],
        rows,
        '<tr>'+dtTotalName("Sale",counts.all,"Cộng các dòng đang hiện")
        +dtCell("Hình thức","—","dt-center")
        +dtCell("Vào ca","—","dt-time muted")
        +dtCell("Ra ca","—","dt-time muted")
        +'<td class="dt-rev" data-label="Tổng giờ" data-total="hours" data-total-format="hours">'
        +fmtDtTotal(totalHours,"hours")+'</td>'
        +dtCell("Trạng thái","—","dt-center")
        +dtCell("Ghi chú","—","dt-left")
        +dtCell("Thao tác","","dt-actions")+'</tr>'),
        "Chưa có ai"));
  return h;
};

/* Hình thức mặc định: sửa lưu thật */
CUSTOM.modeTable=function(){
  var rows=state.salePeople.map(function(p){
    var a=attOf(p.name), st=attStatus(p.name);
    return '<tr data-search="'+esc(p.name+" "+p.mode+" "+a.mode+" "+st[0])+'">'
      +dtNameCell("Sale",p.name,"Giờ làm "+p.workHours)
      +dtCell("Mặc định",pill(p.mode,modeLabelTone(p.mode)),"dt-center")
      +dtCell("Hôm nay",a.mode?pill(a.mode,
          a.mode==="Online"?"blue":a.mode==="Offline"?"green":"grey"):"—","dt-center")
      +dtCell("Vào ca",a.in?esc(a.in):"Chưa vào ca",
        "dt-time"+(a.in?"":" muted"))
      +dtCell("Trạng thái",pill(st[0],st[1]),"dt-center")
      +dtActsCell([["Sửa hình thức mặc định của "+p.name,"form:sale-mode",p.name,"tinted","edit","icon"]])
      +'</tr>';
  }).join("");
  var cty=state.salePeople.filter(function(p){return p.mode==="Offline";}).length;
  return dtPanel("cal","green","Hình thức mặc định",
    pill("9 Sale","grey"),
    listSearchHTML("Tìm Sale…")
    +dtPagedWrap(dtTable("Bảng hình thức mặc định từng Sale",
      [["Sale","dt-left"],["Mặc định","dt-center"],
       ["Hôm nay","dt-center"],["Vào ca"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("Sale",state.salePeople.length,
        "Mặc định: Offline "+cty+" · Online "+(state.salePeople.length-cty))
      +dtCell("Mặc định","—","dt-center")
      +dtCell("Hôm nay","—","dt-center")
      +dtCell("Vào ca","—","dt-time muted")
      +dtCell("Trạng thái","—","dt-center")
      +dtCell("Thao tác","","dt-actions")+'</tr>'),
      "Chưa có Sale nào"));
};

/* Lỗi & phạt: danh mục mã lỗi Sale/Kho/Vận đơn/Ship,
   ghi lỗi chọn bộ phận + mã tương ứng, chấm thái độ Sale.
   Ghi thật vào dữ liệu từng người, nhân viên nhận thông báo. */
var errDeptFilter="all";
CUSTOM.penalty=function(){
  var allErrs=allDeptErrors();
  var deptTone={sale:"blue",kho:"green",vandon:"amber",ship:"red"};
  var h='<div class="row-actions" style="margin-bottom:10px">'
    +actBtn(["Ghi lỗi","form:penalty","","primary","plus"])+'</div>';
  h+='<div class="filter-row" role="group" aria-label="Lọc danh mục mã lỗi theo bộ phận">'
    +[["all","Tất cả bộ phận"]].concat(ERR_DEPTS.map(function(d){
        return [d[0],d[1]+" "+errRangeLabel(d[0])];
      })).map(function(f){
        return '<button type="button" class="fchip" data-err-dept="'+f[0]+'" aria-pressed="'
          +(errDeptFilter===f[0])+'">'+esc(f[1])+'</button>';
      }).join("")+'</div>';
  var shownDepts=ERR_DEPTS.filter(function(d){
    return errDeptFilter==="all"||errDeptFilter===d[0];
  });
  var shownCount=shownDepts.reduce(function(s2,d){return s2+errCatalogOf(d[0]).length;},0);
  var shownErrs=allErrs.filter(function(x){
    return errDeptFilter==="all"||errDeptFilter===x.deptKey;
  });
  var catalogRows="";
  shownDepts.forEach(function(d){
    errCatalogOf(d[0]).forEach(function(info){
      var count=allErrs.filter(function(x){return x.e.code===info[0];}).length;
      catalogRows+='<tr>'+dtCell("Mã lỗi",'<span class="dt-code">'+esc(info[0])+'</span>',"dt-left dt-code-cell")
        +dtCell("Tên lỗi",'<span class="dt-err-name">'+esc(info[1])+'</span>'
          +'<span class="dt-sub">'+esc(info[2])+'</span>',"dt-left")
        +dtCell("Bộ phận",pill(d[1],deptTone[d[0]]),"dt-center")
        +dtCell("Mức phạt",info[3]?esc(fmtMoney(info[3])):"Nhắc nhở","dt-rev")
        +dtCell("Lượt tháng",count?pill(count+" lượt","amber"):pill("0","green"),"dt-center")
        +dtActsCell([["Ghi lỗi","form:penalty",info[0],"tinted","edit"]])
        +'</tr>';
    });
  });
  h+=dtPanel("alert","red","Danh mục mã lỗi",
    pill(shownCount+" mã","grey"),
    dtTable("Danh mục mã lỗi",
      [["Mã lỗi","dt-left"],["Tên lỗi","dt-left"],["Bộ phận","dt-center"],
       ["Mức phạt"],["Lượt tháng","dt-center"],["Thao tác"]],
      catalogRows,
      '<tr><td class="dt-name" data-label=""><b>TỔNG · '+shownCount+' mã</b>'
      +'<span>'+(errDeptFilter==="all"?"Sale, Kho, Vận đơn, Ship"
        :"Bộ phận "+esc(errDeptLabel(errDeptFilter)))+'</span></td>'
      +dtCell("Tên lỗi","—","dt-left")
      +dtCell("Bộ phận","—","dt-center")
      +dtCell("Mức phạt","—","dt-num")
      +dtCell("Lượt tháng",shownErrs.length?pill(shownErrs.length+" lượt","amber"):pill("0","green"),"dt-center")
      +dtCell("Thao tác","","dt-actions")+'</tr>'));
  var totalFine=allErrs.reduce(function(t,x){return t+x.e.fine;},0);
  var unpaid=allErrs.reduce(function(t,x){return t+(x.e.paid?0:x.e.fine);},0);
  h+=dtPanel("flag","red","Lỗi đã ghi",
    pill(allErrs.length+" lỗi",allErrs.length?"amber":"green"),
    dtTable("Lỗi đã ghi",
      [["Nhân viên","dt-left"],["Mã lỗi","dt-left"],["Tên lỗi","dt-left"],
       ["Mức phạt"],["Trạng thái","dt-center"],["Thao tác"]],
      allErrs.length?allErrs.map(function(x){
          var info=errInfo(x.e.code);
          return '<tr>'+dtNameCell("Nhân viên",x.who,"Bộ phận "+x.dept)
            +dtCell("Mã lỗi",'<span class="dt-code">'+esc(x.e.code)+'</span>',"dt-left dt-code-cell")
            +dtCell("Tên lỗi",'<span class="dt-err-name">'+esc(info[1])+'</span>'
              +'<span class="dt-sub">'+esc(x.e.by)+" ghi · "+esc(x.e.time)
              +(x.e.note?" · "+esc(x.e.note):"")+'</span>',"dt-left")
            +dtCell("Mức phạt",x.e.fine?esc(fmtMoney(x.e.fine)):"Nhắc nhở","dt-rev")
            +dtCell("Trạng thái",pill(x.e.paid?"Đã nộp phạt":"Chưa nộp phạt",
              x.e.paid?"green":"amber"),"dt-center")
            +dtActsCell((x.e.fine&&!x.e.paid
                ?[["Đã nộp","err-pay",x.who+"|"+x.idx,"primary","check"]]:[])
              .concat([["Xóa lỗi "+x.e.code+" của "+x.who,"err-del",
                x.who+"|"+x.idx,"danger-tinted","trash"]]))
            +'</tr>';
        }).join("")
        :'<tr>'+dtNameCell("Nhân viên","Chưa ghi lỗi nào","Lỗi đã ghi sẽ hiện tại đây")
          +dtCell("Mã lỗi","—","dt-left")+dtCell("Tên lỗi","—","dt-left")
          +dtCell("Mức phạt","—","dt-num")
          +dtCell("Trạng thái",pill("Sạch","green"),"dt-center")
          +dtCell("Thao tác","","dt-actions")+'</tr>',
      allErrs.length?'<tr><td class="dt-name" data-label=""><b>TỔNG · '
        +allErrs.length+' lỗi</b><span>'
        +(unpaid?"Chưa nộp "+esc(fmtMoney(unpaid)):"Đã nộp đủ")+'</span></td>'
        +dtCell("Mã lỗi","—","dt-left")
        +dtCell("Tên lỗi","—","dt-left")
        +dtCell("Mức phạt",esc(fmtMoney(totalFine)),"dt-rev")
        +dtCell("Trạng thái","—","dt-center")
        +dtCell("Thao tác","","dt-actions")+'</tr>':""));
  var attRows=state.salePeople.map(function(p){
    var att=p.attitude.reduce(function(t,x){return t+x;},0);
    return '<tr>'+dtNameCell("Sale",p.name,p.attitudeBy+" chấm")
      +p.attitude.map(function(v,i){
          return dtCell(ATT_LABELS[i],v+"/5","dt-num");
        }).join("")
      +dtCell("Tổng",'<span class="dt-score"><b>'+att+'/20</b>'
        +dtProg(att/20*100)+'</span>',"dt-num")
      +dtActsCell([["Chấm điểm","form:attitude",p.name,"tinted","star"]])
      +'</tr>';
  }).join("");
  var attAvg=state.salePeople.reduce(function(t,p){
    return t+p.attitude.reduce(function(a,b){return a+b;},0);
  },0)/state.salePeople.length;
  h+=dtPanel("star","orange","Chấm thái độ Sale",
    pill("TB đội "+dtDec(attAvg)+"/20","grey"),
    dtTable("Chấm thái độ Sale",
      [["Sale","dt-left"]].concat(ATT_LABELS.map(function(l){return [l];}))
        .concat([["Tổng"],["Thao tác"]]),
      attRows,
      '<tr>'+dtTotalName("Sale",state.salePeople.length,"Điểm trung bình đội")
      +ATT_LABELS.map(function(l,i){
          var avg=state.salePeople.reduce(function(t,p){return t+p.attitude[i];},0)
            /state.salePeople.length;
          return dtCell(l,dtDec(avg)+"/5","dt-num");
        }).join("")
      +dtCell("Tổng",dtDec(attAvg)+"/20","dt-rev")
      +dtCell("Thao tác","","dt-actions")+'</tr>'));
  h+='<div class="insight"><h3>'+ic("alert")+'Thang xử lí</h3><ul>'
    +'<li>Nhắc nhở trước, tái phạm mới phạt tiền theo quy định.</li>'
    +'<li>Sale, Kho, Vận đơn, Ship chỉ thấy lỗi và phạt của chính mình, kèm danh mục mã lỗi bộ phận mình.</li>'
    +'<li>Ghi lỗi xong nhân viên nhận thông báo ngay, ghi rõ tên tài khoản người ghi.</li></ul></div>';
  return h;
};

/* Đánh giá năng lực: chỉ số từng Sale */
CUSTOM.reviewTable=function(){
  var rows=state.salePeople.map(function(p){
    var gttb=p.month.orders?Math.round(p.month.rev/p.month.orders):0;
    var grade=p.review?(p.review.score>=8?["Tốt","green"]
      :p.review.score>=6.5?["Đạt","blue"]:["Cần cải thiện","amber"])
      :["Chưa đánh giá","grey"];
    return '<tr data-search="'+esc(p.name+" "+grade[0]
        +(p.review?" "+p.review.by:""))
      +'" data-rev="'+p.month.rev+'" data-orders="'+p.month.orders
      +'" data-new="'+p.month.newOrders+'" data-lead="'+p.month.lead
      +'" data-score="'+(p.review?p.review.score:"")+'">'
      +dtNameCell("Sale",p.name,p.review
        ?p.review.period+": "+p.review.note+" · "+p.review.by+" đánh giá"
        :"Chưa đánh giá kỳ này")
      +dtCell("Doanh thu bán hàng",esc(fmtTr(p.month.rev)),"dt-rev")
      +dtCell("Chốt KH mới",pctTxt(p.month.newOrders,p.month.lead)
        +'<span class="dt-sub">'+p.month.newOrders+" / "+p.month.lead+" lead</span>","dt-num")
      +dtCell("GTTB",esc(fmtMoney(gttb)),"dt-num")
      +dtCell("Phản hồi khách","—","dt-num")
      +dtCell("Điểm đánh giá",p.review?dtDec(p.review.score)+"/10":"—","dt-rev")
      +dtCell("Xếp loại",pill(grade[0],grade[1]),"dt-center")
      +dtActsCell([["Chi tiết","detail","Đánh giá năng lực "+p.name
          +"|Doanh thu bán hàng:"+fmtTr(p.month.rev)
          +"|Tỉ lệ chốt KH mới:"+pctTxt(p.month.newOrders,p.month.lead)
          +"|GTTB:"+fmtMoney(gttb)
          +"|Thời gian phản hồi:—"
          +(p.review?"|Đánh giá "+p.review.period+":"+dtDec(p.review.score)
            +"/10 · "+p.review.note+" · "+p.review.by:""),"gray","eye"],
        ["Đánh giá","form:review",p.name,"tinted","edit"]])
      +'</tr>';
  }).join("");
  var reviewed=state.salePeople.filter(function(p){return p.review;});
  var totRev=state.salePeople.reduce(function(t,p){return t+p.month.rev;},0);
  var totOrders=state.salePeople.reduce(function(t,p){return t+p.month.orders;},0);
  return dtPanel("star","green","Đánh giá năng lực",
    pill(reviewed.length+"/9 đã đánh giá",reviewed.length===9?"green":"amber"),
    listSearchHTML("Tìm Sale…")
    +dtPagedWrap(dtTable("Bảng đánh giá năng lực Sale",
      [["Sale","dt-left"],["Doanh thu bán hàng"],["Chốt KH mới"],
       ["GTTB"],["Phản hồi khách"],["Điểm đánh giá"],
       ["Xếp loại","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("Sale",state.salePeople.length,
        "Điểm là trung bình người đã đánh giá")
      +'<td class="dt-rev" data-label="Doanh thu bán hàng" data-total="rev" data-total-format="tr">'
      +esc(fmtTr(totRev))+'</td>'
      +'<td class="dt-num" data-label="Chốt KH mới" data-total-pct="new/lead">'
      +pctTxt(state.salePeople.reduce(function(t,p){return t+p.month.newOrders;},0),
          state.salePeople.reduce(function(t,p){return t+p.month.lead;},0))+'</td>'
      +'<td class="dt-num" data-label="GTTB" data-total-ratio="rev/orders" data-total-format="money">'
      +esc(fmtMoney(totOrders?Math.round(totRev/totOrders):0))+'</td>'
      +dtCell("Phản hồi khách","—","dt-num")
      +'<td class="dt-rev" data-label="Điểm đánh giá" data-total-avg="score" data-total-format="dec1">'
      +(reviewed.length?dtDec(reviewed.reduce(function(t,p){
          return t+p.review.score;},0)/reviewed.length):"—")+'</td>'
      +dtCell("Xếp loại","—","dt-center")
      +dtCell("Thao tác","","dt-actions")+'</tr>'),
      "Chưa có Sale nào"));
};

/* ================= KHO ================= */
function invFind(prod){ return state.inventory.filter(function(x){return x.prod===prod;})[0]; }
function invProducts(){ return state.inventory.map(function(x){return x.prod;}); }
function invAdjust(prod,delta,by,txt){
  var x=invFind(prod); if(!x) return null;
  x.book=Math.round((x.book+delta)*100)/100;
  x.real=Math.round((x.real+delta)*100)/100;
  x.history.unshift({time:nowTime()+" hôm nay",by:by,txt:txt,delta:delta});
  return x;
}
function invAlerts(){
  return state.inventory.filter(function(x){
    return x.real<=0||Math.abs(x.book-x.real)>0.001;
  }).map(function(x){
    if(x.real<=0) return {x:x,kind:"Hết hàng",tone:"red",txt:"tồn thực tế 0 "+x.unit};
    if(Math.abs(x.book-x.real)>0.001) return {x:x,kind:"Lệch tồn",tone:"amber",
      txt:"tồn sổ "+fmtQty(x.book)+" "+x.unit+" · thực tế "+fmtQty(x.real)+" "+x.unit+" · lệch "+fmtQty(x.real-x.book)+" "+x.unit};
    return {x:x,kind:"Lệch tồn",tone:"amber",txt:"còn "+fmtQty(x.real)+" "+x.unit};
  });
}
function weighLineStatus(l){
  return {cho:["Chờ cân","amber"],"da-can":["Đã cân xong","green"],het:["Hết hàng","red"],
    "da-dat":["Đã đặt hàng","blue"],"da-lay":["Đã xác nhận lấy","grey"],
    "huy-lay":["Đã hủy","grey"]}[l.st]||[l.st,"grey"];
}
function updateWeighStatus(t){
  var sts=t.lines.map(function(l){return l.st;});
  if(sts.length&&sts.every(function(s){return s==="huy-lay";})) t.status="Đã hủy";
  else if(sts.every(function(s){return s==="da-can"||s==="da-lay"||s==="huy-lay";})
      &&sts.some(function(s){return s!=="huy-lay";})) t.status="Đã cân xong";
  else if(sts.indexOf("cho")>=0) t.status="Chờ cân";
  else if(sts.indexOf("het")>=0) t.status="Hết hàng";
  else if(sts.indexOf("da-dat")>=0) t.status="Đã đặt hàng";
  else t.status="Đã cân xong";
  t.prod=!t.lines.length?"":t.lines.length===1?t.lines[0].prod:t.lines[0].prod+" +"+(t.lines.length-1)+" sản phẩm";
  var weighed=t.lines.filter(function(l){return l.kg;});
  t.kg=weighed.length?fmtKg(weighed.reduce(function(s,l){return s+Number(String(l.kg).replace(",","."));},0)):"";
  var lastKho=t.lines.filter(function(l){return l.khoBy;}).slice(-1)[0];
  t.khoBy=lastKho?lastKho.khoBy:"";
  return t;
}
function weighTicket(id){ return state.weighTickets.filter(function(t){return t.id===id;})[0]; }
function pendingWeighLines(t){ return t.lines.filter(function(l){return l.st==="cho";}); }
function todaySlips(list){
  return list.filter(function(s){return s.time.indexOf("hôm nay")>=0&&!s.cancelled;});
}

/* Trang chủ Kho: cảnh báo tồn, phiếu cân, nhập/xuất/kiểm/chế biến/đối soát */
