"use strict";
function kpiParamsDefault(){
  return {month:"2026-12",baseInc:60,capPct:120,profitPct:20,
    closeStd:20,gttbStd:800000,workDays:27,
    from:"2026-12-01",to:"2026-12-31",calcDate:"2026-12-17",
    tiers:[{rev:150000000,inc:10},{rev:300000000,inc:15},
      {rev:500000000,inc:2}],
    grades:{c:0,c2:60,b:90,a:100,aplus:110}};
}
function kpiParams(){
  if(!state.kpiPlan.params) state.kpiPlan.params=kpiParamsDefault();
  return state.kpiPlan.params;
}
kpiParams();
state.kpiParamsOpen=false;
state.kpiPlan.weights={dt:40,ln:20,chot:10,gttb:10,thaido:20};
state.salePeople.forEach(function(p){
  p.month.profitTarget=Math.round(p.month.revTarget
    *kpiParams().profitPct/100);
});
/* ===== Kỳ kế hoạch KPI theo Tháng / Quý =====
   Mỗi kỳ lưu riêng thông số, tỷ trọng, khóa, căn cứ và mục
   tiêu + đã đạt từng Sale. Lịch chọn tháng/quý; kỳ chưa có
   thì tạo mới sao chép kỳ trước cùng loại (chưa có kỳ cùng
   loại thì sao chép kỳ đang xem, mục tiêu nhân/chia theo số
   tháng), đã đạt về 0 trừ kỳ chứa hôm nay. Tỷ trọng và khóa
   nằm trong Thông số KPI, sửa tại chỗ. Lợi nhuận không hiện
   ở màn Sale/Kế hoạch KPI, Kế toán tổng hợp cuối tháng. */
var KPI_TODAY="2026-12-17";
function kpiClone(o){ return JSON.parse(JSON.stringify(o)); }
function kpiPeriodParse(key){
  var m=String(key||"").match(/^(\d{4})-(\d{2})$/);
  if(m) return {kind:"month",year:Number(m[1]),n:Number(m[2])};
  var q=String(key||"").match(/^(\d{4})-Q([1-4])$/);
  if(q) return {kind:"quarter",year:Number(q[1]),n:Number(q[2])};
  return {kind:"month",year:2026,n:12};
}
function kpiPeriodKey(kind,year,n){
  return kind==="quarter"?year+"-Q"+n
    :year+"-"+(n<10?"0":"")+n;
}
function kpiPeriodLabel(key){
  var x=kpiPeriodParse(key);
  return (x.kind==="quarter"?"quý ":"tháng ")+x.n+"/"+x.year;
}
function kpiPeriodMonths(key){
  return kpiPeriodParse(key).kind==="quarter"?3:1;
}
function kpiPeriodRange(key){
  var x=kpiPeriodParse(key);
  var first=x.kind==="quarter"?(x.n-1)*3+1:x.n;
  var last=first+kpiPeriodMonths(key)-1;
  function iso(y,m,d){
    return y+"-"+(m<10?"0":"")+m+"-"+(d<10?"0":"")+d; }
  var endDay=new Date(x.year,last,0).getDate();
  var work=0, d=new Date(x.year,first-1,1), end=new Date(x.year,last-1,endDay);
  while(d<=end){ if(d.getDay()!==0) work++; d.setDate(d.getDate()+1); }
  return {from:iso(x.year,first,1),to:iso(x.year,last,endDay),
    workDays:work,firstMonth:iso(x.year,first,1).slice(0,7)};
}
function kpiPeriodShift(key,delta){
  var x=kpiPeriodParse(key);
  if(x.kind==="quarter"){
    var q=x.year*4+(x.n-1)+delta;
    return kpiPeriodKey("quarter",Math.floor(q/4),q%4+1);
  }
  var m=x.year*12+(x.n-1)+delta;
  return kpiPeriodKey("month",Math.floor(m/12),m%12+1);
}
function kpiPeriodContainsToday(key){
  var r=kpiPeriodRange(key);
  return KPI_TODAY>=r.from&&KPI_TODAY<=r.to;
}
function kpiPeriodStatus(key){
  var plan=state.kpiPlan.periods[key];
  if(key===state.kpiPlan.activePeriod&&state.kpiPlan.locked)
    return ["Đã chốt khóa","green"];
  if(plan&&plan.locked) return ["Đã chốt khóa","green"];
  var r=kpiPeriodRange(key);
  if(KPI_TODAY>r.to) return ["Đã qua kỳ","grey"];
  if(KPI_TODAY<r.from) return ["Chưa tới kỳ","amber"];
  return ["Đang chạy","blue"];
}
/* Mục tiêu Sale hệ thống tự tính theo thông số KPI, không
   nhập tay từng Sale: mục tiêu đội = doanh thu kỳ trước
   × (1 + bậc tăng mục tiêu đội), phân bổ từng Sale theo tỷ
   trọng phân bổ của Sale đó, mục tiêu đơn theo cùng tỷ lệ
   tăng của mục tiêu đội. Đổi thông số/kỳ là tính lại ngay. */
function kpiAutoTeamTarget(){
  return Math.round(state.kpiPlan.prevRev
    *(1+state.kpiPlan.tier/100)/1000000)*1000000;
}
function kpiApplyAutoTargets(){
  var teamTarget=kpiAutoTeamTarget();
  var curRevT=state.salePeople.reduce(function(t,p){
    return t+p.month.revTarget; },0);
  var curOrdT=state.salePeople.reduce(function(t,p){
    return t+p.month.ordersTarget; },0);
  if(!curRevT||!teamTarget) return;
  var ratio=teamTarget/curRevT;
  var teamOrdT=Math.round(curOrdT*ratio);
  state.salePeople.forEach(function(p){
    p.month.revTarget=Math.round(p.month.revTarget*ratio/100000)
      *100000;
    p.month.ordersTarget=Math.round(p.month.ordersTarget*ratio);
    p.month.profitTarget=Math.round(p.month.revTarget
      *kpiParams().profitPct/100);
  });
  var diffRev=teamTarget-state.salePeople.reduce(function(t,p){
    return t+p.month.revTarget; },0);
  var diffOrd=teamOrdT-state.salePeople.reduce(function(t,p){
    return t+p.month.ordersTarget; },0);
  var top=state.salePeople.slice().sort(function(a,b){
    return b.month.revTarget-a.month.revTarget; })[0];
  if(top){
    top.month.revTarget+=diffRev;
    top.month.ordersTarget+=diffOrd;
    top.month.profitTarget=Math.round(top.month.revTarget
      *kpiParams().profitPct/100);
  }
}
function kpiPeriodSnapshot(){
  var people={};
  state.salePeople.forEach(function(p){
    people[p.name]=kpiClone(p.month); });
  return {params:kpiClone(kpiParams()),
    weights:kpiClone(state.kpiPlan.weights),
    locked:!!state.kpiPlan.locked,
    prevRev:state.kpiPlan.prevRev,tier:state.kpiPlan.tier,
    people:people};
}
function kpiPeriodStoreCurrent(){
  if(!state.kpiPlan.periods) state.kpiPlan.periods={};
  state.kpiPlan.periods[state.kpiPlan.activePeriod||"2026-12"]
    =kpiPeriodSnapshot();
}
function kpiPeriodLoad(key){
  var plan=state.kpiPlan.periods[key];
  if(!plan) return false;
  state.kpiPlan.activePeriod=key;
  state.kpiPlan.periodKind=kpiPeriodParse(key).kind;
  state.kpiPlan.params=kpiClone(plan.params);
  state.kpiPlan.weights=kpiClone(plan.weights);
  state.kpiPlan.locked=!!plan.locked;
  state.kpiPlan.prevRev=plan.prevRev;
  state.kpiPlan.tier=plan.tier;
  state.salePeople.forEach(function(p){
    if(plan.people[p.name]) p.month=kpiClone(plan.people[p.name]);
  });
  kpiApplyAutoTargets();
  state.kpiCalYear=kpiPeriodParse(key).year;
  return true;
}
function kpiPeriodCreate(key){
  if(state.kpiPlan.periods[key]) return null;
  var kind=kpiPeriodParse(key).kind;
  var earlier=Object.keys(state.kpiPlan.periods)
    .filter(function(k){
      return kpiPeriodParse(k).kind===kind
        &&kpiPeriodRange(k).from<kpiPeriodRange(key).from;
    }).sort(function(a,b){
      return kpiPeriodRange(a).from<kpiPeriodRange(b).from?-1:1; });
  var srcKey=earlier.length?earlier[earlier.length-1]
    :state.kpiPlan.activePeriod;
  var src=kpiClone(state.kpiPlan.periods[srcKey]);
  var scale=kpiPeriodMonths(key)/kpiPeriodMonths(srcKey);
  var range=kpiPeriodRange(key);
  /* Căn cứ kỳ mới là mục tiêu đội kỳ trước: kỳ trước chưa
     kết thúc thì doanh thu đã đạt chưa đủ làm căn cứ */
  var srcTarget=Object.keys(src.people).reduce(function(t,n){
    return t+(src.people[n].revTarget||0); },0);
  src.params.month=range.firstMonth;
  src.params.from=range.from;
  src.params.to=range.to;
  src.params.workDays=range.workDays;
  src.params.calcDate=kpiPeriodContainsToday(key)
    ?KPI_TODAY:range.from;
  src.params.tiers=src.params.tiers.map(function(t){
    return {rev:Math.round(t.rev*scale/1000000)*1000000,
      inc:t.inc}; });
  src.locked=false;
  src.prevRev=Math.round(srcTarget*scale);
  var keepActual=kpiPeriodContainsToday(key)
    &&kpiPeriodContainsToday(srcKey);
  Object.keys(src.people).forEach(function(n){
    var m=src.people[n];
    m.revTarget=Math.round(m.revTarget*scale/1000000)*1000000;
    m.ordersTarget=Math.round(m.ordersTarget*scale);
    m.profitTarget=Math.round(m.revTarget
      *src.params.profitPct/100);
    if(!keepActual){
      m.rev=0; m.orders=0; m.lead=0; m.newOrders=0; m.profit=0;
    }
  });
  state.kpiPlan.periods[key]=src;
  return srcKey;
}
function kpiPeriodSwitch(key){
  kpiPeriodStoreCurrent();
  var createdFrom=kpiPeriodCreate(key);
  kpiPeriodLoad(key);
  state.kpiCalOpen=false;
  state.kpiParamsOpen=!!createdFrom;
  if(createdFrom){
    pushNotif("sale","he-thong",
      MY_ADMIN+" (Admin) đã tạo kế hoạch KPI "
        +kpiPeriodLabel(key),
      "Sao chép "+kpiPeriodLabel(createdFrom)
        +" · mục tiêu đội "+fmtTr(teamKpiScore().revT));
    pushActivity(MY_ADMIN,
      "Tạo kế hoạch KPI "+kpiPeriodLabel(key),
      "Sao chép "+kpiPeriodLabel(createdFrom)
        +" · mục tiêu đội "+fmtTr(teamKpiScore().revT)
        +" · "+teamKpiScore().ordersT+" đơn");
    toast("ok","Đã tạo kế hoạch "+kpiPeriodLabel(key)
      +" sao chép "+kpiPeriodLabel(createdFrom)
      +" · mục tiêu Sale tự tính theo thông số KPI");
    if(window.__cfgMarkDirty) window.__cfgMarkDirty();
  }else{
    toast("ok","Đang xem kế hoạch "+kpiPeriodLabel(key));
  }
  renderScreen({preserve:true});
}
function kpiPeriodPanelHTML(){
  var active=state.kpiPlan.activePeriod;
  var kind=state.kpiPlan.periodKind;
  var year=state.kpiCalYear||kpiPeriodParse(active).year;
  var status=kpiPeriodStatus(active);
  var nextKey=kpiPeriodShift(active,1);
  var h='<div class="panel kpi-period-panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("cal")+'</span>'
    +'<h3>Kỳ kế hoạch KPI</h3>'+pill(status[0],status[1])
    +'<div class="kpi-period-bar">'
    +'<div class="seg" role="group" aria-label="Chọn kỳ tháng hoặc quý">'
    +[["month","Tháng"],["quarter","Quý"]].map(function(k){
        return '<button type="button" data-act="kpi-period-kind" '
          +'data-arg="'+k[0]+'" data-label="Kỳ '+k[1]+'" '
          +'aria-pressed="'+(kind===k[0])+'">'+k[1]+'</button>';
      }).join("")+'</div>'
    +'<div class="kpi-period-nav">'
    +'<button type="button" class="btn gray kpi-period-step" '
    +'data-act="kpi-period-step" data-arg="-1" '
    +'data-label="Kỳ trước" aria-label="Kỳ trước" '
    +'title="Kỳ trước"><span class="kpi-flip">'
    +ic("chev","sm")+'</span></button>'
    +'<button type="button" class="btn tinted kpi-period-cur" '
    +'data-act="kpi-period-cal" data-label="Mở lịch chọn kỳ" '
    +'aria-expanded="'+(!!state.kpiCalOpen)+'" '
    +'aria-label="Mở lịch chọn kỳ, đang xem '
    +esc(kpiPeriodLabel(active))+'">'+ic("cal","sm")
    +'<span class="btn-label">'+esc(kpiPeriodLabel(active))
    +'</span>'+ic(state.kpiCalOpen?"chev-up":"chev-down","sm")
    +'</button>'
    +'<button type="button" class="btn gray kpi-period-step" '
    +'data-act="kpi-period-step" data-arg="1" '
    +'data-label="Kỳ sau" aria-label="Kỳ sau" title="Kỳ sau">'
    +ic("chev","sm")+'</button></div>'
    +'<button type="button" class="btn primary kpi-period-create" '
    +'data-act="kpi-period-create" '
    +'data-label="Tạo kế hoạch '+esc(kpiPeriodLabel(nextKey))+'" '
    +'aria-label="Tạo kế hoạch '+esc(kpiPeriodLabel(nextKey))
    +' sao chép kỳ trước">'+ic("plus","sm")
    +'<span class="btn-label">Tạo kế hoạch kỳ mới</span></button>'
    +'</div></div>';
  if(state.kpiCalOpen){
    var cells=[];
    var count=kind==="quarter"?4:12;
    for(var n=1;n<=count;n++){
      var key=kpiPeriodKey(kind,year,n);
      var has=!!state.kpiPlan.periods[key];
      var isActive=key===active;
      var st=isActive?"Đang xem"
        :has?kpiPeriodStatus(key)[0]:"Chưa có · bấm để tạo";
      var title=kind==="quarter"
        ?"Quý "+n+" · tháng "+((n-1)*3+1)+"–"+(n*3)
        :"Tháng "+n;
      cells.push('<button type="button" class="kpi-cal-cell'
        +(isActive?" active":has?" has":"")+'" '
        +'data-act="kpi-period-pick" data-arg="'+key+'" '
        +'data-label="'+esc(title+" "+year)+'" '
        +'aria-label="'+esc(title+"/"+year+" · "+st)+'">'
        +'<b>'+esc(title)+'</b><span>'+esc(st)+'</span></button>');
    }
    h+='<div class="kpi-cal"><div class="kpi-cal-head">'
      +'<button type="button" class="btn gray kpi-period-step" '
      +'data-act="kpi-cal-year" data-arg="-1" '
      +'data-label="Năm trước" aria-label="Năm trước">'
      +'<span class="kpi-flip">'+ic("chev","sm")+'</span></button>'
      +'<b>'+(kind==="quarter"?"Quý":"Tháng")+' · Năm '+year+'</b>'
      +'<button type="button" class="btn gray kpi-period-step" '
      +'data-act="kpi-cal-year" data-arg="1" '
      +'data-label="Năm sau" aria-label="Năm sau">'
      +ic("chev","sm")+'</button></div>'
      +'<div class="kpi-cal-grid'
      +(kind==="quarter"?" quarters":"")+'">'
      +cells.join("")+'</div></div>';
  }
  return h+'</div>';
}
if(!state.kpiPlan.periods){
  state.kpiPlan.activePeriod="2026-12";
  state.kpiPlan.periodKind="month";
  state.kpiPlan.periods={};
  kpiApplyAutoTargets();
  kpiPeriodStoreCurrent();
}
state.kpiCalOpen=false;
state.kpiCalYear=kpiPeriodParse(state.kpiPlan.activePeriod).year;
/* Lịch ngày Báo cáo Sale: chọn ngày để lọc, ngày chưa có
   báo cáo hiện trống rõ ràng. */
var saleReportDate="2026-12-15";
var kpiOrigSaleReportTable=CUSTOM.saleReportTable;
CUSTOM.saleReportTable=function(){
  var label=saleReportDate.split("-").reverse().join("/");
  var bar='<div class="panel report-date-panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("cal")+'</span>'
    +'<h3>Lịch báo cáo Sale</h3>'
    +'<div class="report-date-bar">'
    +'<button type="button" class="btn gray kpi-period-step" '
    +'data-act="report-date-step" data-arg="-1" '
    +'data-label="Ngày trước" aria-label="Ngày trước">'
    +'<span class="kpi-flip">'+ic("chev","sm")+'</span></button>'
    +'<label for="saleReportDate">Ngày</label>'
    +'<input type="date" id="saleReportDate" value="'
    +saleReportDate+'" aria-label="Chọn ngày báo cáo Sale">'
    +'<button type="button" class="btn gray kpi-period-step" '
    +'data-act="report-date-step" data-arg="1" '
    +'data-label="Ngày sau" aria-label="Ngày sau">'
    +ic("chev","sm")+'</button>'
    +(saleReportDate!=="2026-12-15"
      ?'<button type="button" class="btn tinted" '
        +'data-act="report-date-today" '
        +'data-label="Về 15/12/2026">'
        +'<span class="btn-label">15/12/2026</span></button>'
      :"")
    +'</div></div></div>';
  if(saleReportDate!=="2026-12-15"){
    return bar+'<div class="panel"><div class="panel-head">'
      +'<span class="chip grey">'+ic("file")+'</span>'
      +'<h3>Báo cáo ngày '+label+'</h3></div>'
      +'<div class="empty"><span class="chip grey">'
      +ic("file")+'</span><b>Chưa có báo cáo ngày '+label
      +'</b></div></div>';
  }
  return bar+kpiOrigSaleReportTable();
};
document.addEventListener("change",function(e){
  if(e.target&&e.target.id==="saleReportDate"
      &&/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)){
    saleReportDate=e.target.value;
    renderScreen({preserve:true});
  }
});
/* Lợi nhuận Sale giữ ở Kế toán, tổng hợp cuối tháng */
var kpiOrigKtDaily=CUSTOM.ktDaily;
if(kpiOrigKtDaily) CUSTOM.ktDaily=function(){
  var rows=state.salePeople.map(function(p){
    return '<tr data-search="'+esc(p.name)+'" data-rev="'
      +p.month.rev+'" data-profit="'+p.month.profit+'">'
      +dtNameCell("Sale",p.name,"")
      +dtCell("Doanh thu bán hàng",esc(fmtTr(p.month.rev)),"dt-rev")
      +dtCell("Lợi nhuận",esc(fmtTr(p.month.profit)),"dt-num")
      +dtCell("Mục tiêu lợi nhuận",
        esc(fmtTr(p.month.profitTarget)),"dt-num")+'</tr>';
  }).join("");
  var rev=state.salePeople.reduce(function(t,p){
    return t+p.month.rev; },0);
  var profit=state.salePeople.reduce(function(t,p){
    return t+p.month.profit; },0);
  var profitT=state.salePeople.reduce(function(t,p){
    return t+p.month.profitTarget; },0);
  return kpiOrigKtDaily()
    +dtPanel("money","green",
      "Lợi nhuận Sale "+kpiPeriodLabel(state.kpiPlan.activePeriod),
      pill("Kế toán tổng hợp","grey"),
      dtTable("Lợi nhuận Sale cuối tháng",
        [["Sale","dt-left"],["Doanh thu bán hàng"],["Lợi nhuận"],
         ["Mục tiêu lợi nhuận"]],
        rows,
        '<tr>'+dtTotalName("Sale",state.salePeople.length,"")
        +'<td class="dt-rev" data-label="Doanh thu bán hàng" '
        +'data-total="rev" data-total-format="tr">'
        +esc(fmtTr(rev))+'</td>'
        +'<td class="dt-num" data-label="Lợi nhuận" '
        +'data-total="profit" data-total-format="tr">'
        +esc(fmtTr(profit))+'</td>'
        +dtCell("Mục tiêu lợi nhuận",esc(fmtTr(profitT)),"dt-num")
        +'</tr>'));
};
function kpiMonthLabel(month){
  var x=String(month||"2026-12").split("-");
  return "tháng "+Number(x[1])+"/"+x[0];
}
function kpiDateLabel(iso){
  var x=String(iso||"").split("-");
  return x.length===3?x[2]+"/"+x[1]+"/"+x[0]:"—";
}
function kpiNumLabel(v){
  return String(Math.round(Number(v)*100)/100).replace(".",",");
}
function kpiGrade(total){
  var g=kpiParams().grades;
  if(total>=g.aplus) return ["A+ · Xuất sắc","green"];
  if(total>=g.a) return ["A · Đạt","green"];
  if(total>=g.b) return ["B · Trung bình","blue"];
  return ["C · Không đạt","red"];
}
/* Điểm KPI tính lại theo thông số đã lưu: trần đạt mỗi chỉ tiêu,
   lợi nhuận theo KPI lợi nhuận % của mục tiêu doanh thu, tỷ lệ
   chốt theo chuẩn, GTTB theo GTTB chuẩn. */
kpiScore=function(p){
  var w=state.kpiPlan.weights, kp=kpiParams();
  var capMax=kp.capPct>0?kp.capPct/100:1.2;
  function cap(r){ return Math.min(Math.max(r,0),capMax); }
  var dt=cap(p.month.revTarget?p.month.rev/p.month.revTarget:0)*w.dt;
  var profitTarget=kp.profitPct>0
    ?p.month.revTarget*kp.profitPct/100:p.month.profitTarget;
  var ln=cap(profitTarget?p.month.profit/profitTarget:0)*w.ln;
  var chotRate=p.month.lead?p.month.newOrders/p.month.lead:0;
  var chot=cap(kp.closeStd>0?chotRate/(kp.closeStd/100):0)*w.chot;
  var gttbVal=p.month.orders?p.month.rev/p.month.orders:0;
  var gt=cap(kp.gttbStd>0?gttbVal/kp.gttbStd:0)*w.gttb;
  var att=p.attitude.reduce(function(s,x){return s+x;},0);
  var thaiDo=att/20*w.thaido;
  var total=Math.round((dt+ln+chot+gt+thaiDo)*10)/10;
  return {dt:dt,ln:ln,chot:chot,gttb:gt,thaido:thaiDo,att:att,
    total:total,grade:kpiGrade(total),
    chotMoiRate:chotRate,gttbVal:gttbVal};
};
/* Bảng ô vàng sửa trực tiếp tại chỗ trong panel Thông số KPI:
   tiền tự định dạng dấu ngăn cách .000 khi gõ (data-money),
   tổng tỷ trọng hiện ngay và cần bằng 100 khi lưu. */
function kpiParamsEditHTML(){
  var kp=kpiParams(), w=state.kpiPlan.weights;
  var locked=!!state.kpiPlan.locked;
  function input(key,type,val,extra,label){
    var isMoney=type==="money";
    var shown=isMoney?Number(val).toLocaleString("vi-VN"):val;
    return '<input id="kp_'+key+'" data-kp="'+key+'" '
      +(extra||"")+' type="'+(isMoney?"text":type)+'" '
      +(isMoney?'inputmode="numeric" data-money="1" '
        :(type==="text"?'inputmode="decimal" ':""))
      +(locked?"disabled ":"")
      +'value="'+esc(shown)+'" aria-label="'+esc(label||key)+'">';
  }
  function sec(title,rows){
    return '<section class="kpi-param-sec"><h4>'+esc(title)+'</h4>'
      +'<table class="kpi-param-table" aria-label="'+esc(title)+'">'
      +'<thead><tr><th scope="col">Thông số</th>'
      +'<th scope="col">Giá trị (ô vàng)</th></tr></thead><tbody>'
      +rows+'</tbody></table></section>';
  }
  function row(label,control){
    return '<tr><td><label for="kp_'+control[0]+'">'+esc(label)
      +'</label></td><td class="kp-edit">'
      +input(control[0],control[1],control[2],control[3],label)
      +'</td></tr>';
  }
  var lockRow='<div class="kpi-lock-row" style="margin-top:12px">'
    +'<b>Khóa kế hoạch KPI</b>'
    +pill(locked?"Đã chốt khóa":"Chưa khóa",
      locked?"green":"amber")
    +'<button type="button" class="btn '
    +(locked?"gray":"primary")+' sm" data-act="'
    +(locked?"kpi-unlock":"kpi-lock")+'" data-label="'
    +(locked?"Mở khóa kế hoạch KPI":"Chốt khóa kế hoạch KPI")
    +'">'+ic(locked?"key":"check","sm")
    +'<span class="btn-label">'
    +(locked?"Mở khóa":"Chốt khóa")+'</span></button></div>';
  /* Không bảng mục tiêu riêng trong thông số: mục tiêu từng
     Sale hệ thống tự tính hiện một bảng duy nhất ở panel
     Mục tiêu Sale ngay dưới, tránh trùng lặp */
  return '<div class="kpi-param-grid">'
    +sec("Thông số kỳ & quy tắc",
      '<tr><td>Kỳ KPI</td><td class="kp-val">'
      +esc(kpiPeriodLabel(state.kpiPlan.activePeriod))
      +'</td></tr>'
      +row("Doanh thu kỳ trước (đ)",
        ["prevRev","money",state.kpiPlan.prevRev])
      +row("Bậc tăng mục tiêu đội (%)",
        ["tier","text",state.kpiPlan.tier])
      +row("Mức tăng cơ sở (DT < M1) (%)",["baseInc","text",kp.baseInc])
      +row("Trần đạt mỗi chỉ tiêu (%)",["capPct","text",kp.capPct])
      +row("KPI lợi nhuận (%)",["profitPct","text",kp.profitPct])
      +row("Tỷ lệ chốt chuẩn (%)",["closeStd","text",kp.closeStd])
      +row("GTTB chuẩn (đ)",["gttbStd","money",kp.gttbStd])
      +row("Ngày làm việc trong kỳ",
        ["workDays","text",kp.workDays])
      +row("Từ ngày",["from","date",kp.from])
      +row("Đến ngày",["to","date",kp.to])
      +row("Ngày tính tiến độ",["calcDate","date",kp.calcDate]))
    +sec("Quy tắc 3 mốc KPI doanh thu",
      [1,2,3].map(function(n){
        return row("Mức "+n+" · mốc DT (đ)",
            ["tier"+n+"Rev","money",kp.tiers[n-1].rev])
          +row("Mức "+n+" · % tăng",
            ["tier"+n+"Inc","text",kp.tiers[n-1].inc]);
      }).join(""))
    +sec("Tỷ trọng điểm",
      row("Doanh thu",["wDt","text",w.dt,'class="kp-weight"'])
      +row("Lợi nhuận",["wLn","text",w.ln,'class="kp-weight"'])
      +row("Tỷ lệ chốt",["wChot","text",w.chot,'class="kp-weight"'])
      +row("GTTB",["wGttb","text",w.gttb,'class="kp-weight"'])
      +row("Thái độ làm việc",
        ["wThaido","text",w.thaido,'class="kp-weight"'])
      +'<tr class="kp-total" id="kpWeightTotalRow">'
      +'<td>Tổng (tổng = 100)</td>'
      +'<td class="kp-val" id="kpWeightTotal">'
      +kpiNumLabel(w.dt+w.ln+w.chot+w.gttb+w.thaido)+'</td></tr>')
    +sec("Xếp loại từ tổng điểm (%)",
      row("C: Không đạt",["gradeC","text",kp.grades.c])
      +row("C: Không đạt (mốc trên)",["gradeC2","text",kp.grades.c2])
      +row("B: Trung bình",["gradeB","text",kp.grades.b])
      +row("A: Đạt",["gradeA","text",kp.grades.a])
      +row("A+: Xuất sắc",["gradeAplus","text",kp.grades.aplus]))
    +'</div>'+lockRow;
}
/* Màn Kế hoạch KPI: mục tiêu đội, thông số kỳ, tỷ trọng & khóa,
   mục tiêu + điểm + xếp loại từng Sale. */
CUSTOM.kpiPlanTable=function(){
  var kp=kpiParams(), tk=teamKpiScore(), w=state.kpiPlan.weights;
  var month=kpiPeriodLabel(state.kpiPlan.activePeriod);
  var status=kpiPeriodStatus(state.kpiPlan.activePeriod);
  var inPeriod=kpiPeriodContainsToday(state.kpiPlan.activePeriod);
  var h=kpiPeriodPanelHTML();
  h+=dtPanel("target","green","Mục tiêu đội "+month,
    pill(status[0],status[1]),
    dtTable("Mục tiêu đội "+month,
      [["Chỉ tiêu","dt-left"],["Căn cứ"],["Mục tiêu"],["Đã đạt"],["Tiến độ"],
       ["Trạng thái","dt-center"],["Thao tác"]],
      '<tr>'+dtNameCell("Chỉ tiêu","Doanh thu bán hàng","")
        +dtCell("Căn cứ",esc(fmtTr(state.kpiPlan.prevRev)),"dt-num")
        +dtCell("Mục tiêu",esc(fmtTr(tk.revT)),"dt-num")
        +dtCell("Đã đạt",esc(fmtTr(tk.rev)),"dt-rev")
        +dtCell("Tiến độ",'<span class="dt-score"><b>'
          +pctTxt(tk.rev,tk.revT)+'</b>'
          +dtProg(tk.rev/tk.revT*100)+'</span>',"dt-num")
        +dtCell("Trạng thái",pill(status[0],status[1]),"dt-center")
        +dtActsCell([["Chi tiết","detail",
          "Kế hoạch KPI "+month
          +"|Kỳ KPI:"+month
          +"|Từ ngày:"+kpiDateLabel(kp.from)
          +"|Đến ngày:"+kpiDateLabel(kp.to)
          +"|Ngày tính tiến độ:"+kpiDateLabel(kp.calcDate)
          +"|Số ngày làm việc:"+kp.workDays+" ngày"
          +"|Mức tăng cơ sở (DT < M1):"+kpiNumLabel(kp.baseInc)+"%"
          +"|Trần đạt mỗi chỉ tiêu:"+kpiNumLabel(kp.capPct)+"%"
          +"|KPI lợi nhuận:"+kpiNumLabel(kp.profitPct)+"%"
          +"|Tỷ lệ chốt chuẩn:"+kpiNumLabel(kp.closeStd)+"%"
          +"|GTTB chuẩn:"+fmtMoney(kp.gttbStd)
          +"|Mục tiêu đội tự tính:"+fmtTr(tk.revT)
          +"|Mục tiêu từng Sale:Hệ thống tự tính theo thông số KPI"
          +"|Đã đạt:"+fmtTr(tk.rev),"gray","eye"]])
        +'</tr>'
      +'<tr>'+dtNameCell("Chỉ tiêu","Đơn chốt","")
        +dtCell("Căn cứ","—","dt-num")
        +dtCell("Mục tiêu",tk.ordersT+" đơn","dt-num")
        +dtCell("Đã đạt",tk.orders+" đơn","dt-rev")
        +dtCell("Tiến độ",'<span class="dt-score"><b>'
          +pctTxt(tk.orders,tk.ordersT)+'</b>'
          +dtProg(tk.orders/tk.ordersT*100)+'</span>',"dt-num")
        +dtCell("Trạng thái",pill(status[0],status[1]),"dt-center")
        +dtCell("Thao tác","","dt-actions")+'</tr>'));
  var kpOpen=!!state.kpiParamsOpen;
  h+='<div class="panel kpi-params-panel"><div class="panel-head">'
    +'<span class="chip blue">'+ic("list")+'</span>'
    +'<h3>Thông số KPI</h3>'
    +pill(state.kpiPlan.locked?"Đã chốt khóa":"Chưa khóa",
      state.kpiPlan.locked?"green":"amber")
    +'<button type="button" class="btn tinted sm icon-only '
    +'kpi-params-toggle" data-act="kpi-params-toggle" '
    +'data-label="Tùy chỉnh thông số KPI" '
    +'aria-label="Tùy chỉnh thông số KPI" '
    +'aria-expanded="'+kpOpen+'" '
    +'title="Tùy chỉnh thông số KPI">'
    +ic(kpOpen?"chev-up":"edit","sm")+'</button></div>'
    +(kpOpen
      ?'<div class="kpi-params-body">'+kpiParamsEditHTML()
        +(state.kpiPlan.locked?""
          :'<div class="row-actions kpi-params-actions">'
            +'<button type="button" class="btn primary sm" '
            +'data-act="kpi-params-save" '
            +'data-label="Lưu thông số KPI">'+ic("check","sm")
            +'<span class="btn-label">Lưu thông số KPI</span>'
            +'</button></div>')
        +'</div>'
      :"")
    +'</div>';
  var rows=state.salePeople.map(function(p){
    var sc=kpiScore(p);
    return '<tr data-search="'+esc(p.name+" "+sc.grade[0])
      +'" data-rev="'+p.month.rev
      +'" data-revt="'+p.month.revTarget+'" data-orders="'+p.month.orders
      +'" data-orderst="'+p.month.ordersTarget
      +'" data-score="'+sc.total+'">'
      +dtNameCell("Sale",p.name,p.mode)
      +dtCell("Doanh thu bán hàng",esc(fmtTr(p.month.rev)),"dt-rev")
      +dtCell("Mục tiêu",esc(fmtTr(p.month.revTarget)),"dt-num")
      +dtCell("% đạt",'<span class="dt-score"><b>'
        +pctTxt(p.month.rev,p.month.revTarget)+'</b>'
        +dtProg(p.month.rev/p.month.revTarget*100)+'</span>',"dt-num")
      +dtCell("Đơn chốt",p.month.orders+" / "+p.month.ordersTarget,
        "dt-num")
      +dtCell("Điểm KPI",'<span class="dt-score"><b>'
        +dtDec(sc.total)+'</b>'+dtProg(sc.total)+'</span>',"dt-num")
      +dtCell("Xếp loại",pill(sc.grade[0],sc.grade[1]),"dt-center")
      +dtCell("Báo cáo",inPeriod
        ?pill(p.today.reported?"Đã nộp":"Chưa nộp",
          p.today.reported?"green":"amber"):"—",
        "dt-center")
      +'</tr>';
  }).join("");
  var avgScore=state.salePeople.reduce(function(t,p){
    return t+kpiScore(p).total;},0)/state.salePeople.length;
  h+=dtPanel("users","teal","Mục tiêu Sale "+month,
    pill("Tự tính theo thông số · 9 Sale","grey"),
    listSearchHTML("Tìm Sale…")
    +dtPagedWrap(dtTable("Mục tiêu Sale "+month,
      [["Sale","dt-left"],["Doanh thu bán hàng"],
       ["Mục tiêu"],["% đạt"],["Đơn chốt"],
       ["Điểm KPI"],["Xếp loại","dt-center"],
       ["Báo cáo","dt-center"]],
      rows,
      '<tr>'+dtTotalName("Sale",state.salePeople.length,"")
      +'<td class="dt-rev" data-label="Doanh thu bán hàng" '
      +'data-total="rev" data-total-format="tr">'
      +esc(fmtTr(tk.rev))+'</td>'
      +'<td class="dt-num" data-label="Mục tiêu" '
      +'data-total="revt" data-total-format="tr">'
      +esc(fmtTr(tk.revT))+'</td>'
      +'<td class="dt-num" data-label="% đạt" '
      +'data-total-pct="rev/revt">'+pctTxt(tk.rev,tk.revT)+'</td>'
      +'<td class="dt-num" data-label="Đơn chốt">'
      +'<span data-total="orders" data-total-format="don">'
      +tk.orders+'</span> / <span data-total="orderst">'
      +tk.ordersT+'</span></td>'
      +'<td class="dt-rev" data-label="Điểm KPI" '
      +'data-total-avg="score" data-total-format="dec1">'
      +dtDec(avgScore)+'</td>'
      +dtCell("Xếp loại",pill(kpiGrade(avgScore)[0],
        kpiGrade(avgScore)[1]),"dt-center")
      +dtCell("Báo cáo",inPeriod
        ?state.salePeople.filter(function(p){
          return p.today.reported;}).length+"/9 đã nộp":"—",
        "dt-center")+'</tr>'),
      "Chưa có Sale nào"));
  return h;
};
/* Sửa thông số KPI ngay tại panel, không mở hộp thoại:
   bấm icon ở đầu panel để mở rộng/thu gọn bảng ô vàng. */
function kpiRefreshWeightTotal(){
  var sum=0, ok=true;
  document.querySelectorAll(".kp-weight").forEach(function(el){
    var v=parseFloat(String(el.value).replace(/\./g,"")
      .replace(",","."));
    if(isNaN(v)) ok=false; else sum+=v;
  });
  var totalEl=$("kpWeightTotal"), rowEl=$("kpWeightTotalRow");
  if(totalEl) totalEl.textContent=ok?kpiNumLabel(sum):"—";
  if(rowEl) rowEl.classList.toggle("bad",!ok||sum!==100);
  return ok?sum:NaN;
}
document.addEventListener("input",function(e){
  if(!e.target.closest
      ||!e.target.closest(".kpi-params-panel")) return;
  if(e.target.hasAttribute("data-kp"))
    e.target.classList.remove("kp-bad");
  e.target.classList.remove("kp-bad");
  if(e.target.classList.contains("kp-weight"))
    kpiRefreshWeightTotal();
});
function openKpiParamsInline(){
  state.kpiParamsOpen=true;
  if(state.dept!=="admin"&&state.dept!=="giamdoc"){
    state.dept="admin"; syncDeptSeg();
  }
  if(state.screen!=="ke-hoach-kpi") go("ke-hoach-kpi");
  else renderScreen({preserve:true});
  setTimeout(function(){
    var panel=document.querySelector(".kpi-params-panel");
    if(panel) panel.scrollIntoView({block:"nearest"});
  },0);
}
var kpiOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  /* Cùng một lần bấm có thể tới đây hai lần qua hai bộ điều
     phối click của demo: chỉ xử lí một lần trên cùng một nút */
  var kpiKinds=["kpi-params-toggle","kpi-params-save",
    "kpi-period-kind","kpi-period-step","kpi-period-cal",
    "kpi-cal-year","kpi-period-pick","kpi-period-create",
    "kpi-lock","kpi-unlock","report-date-step",
    "report-date-today"];
  if(kpiKinds.indexOf(kind)>=0){
    if(el&&el._kpiActBusy) return;
    if(el){
      el._kpiActBusy=true;
      setTimeout(function(){ el._kpiActBusy=false; },0);
    }
  }
  if(kind==="kpi-params-toggle"){
    state.kpiParamsOpen=!state.kpiParamsOpen;
    renderScreen({preserve:true});
    return;
  }
  if(kind==="kpi-params-save"){ saveKpiParamsForm(); return; }
  if(kind==="kpi-period-cal"){
    state.kpiCalOpen=!state.kpiCalOpen;
    renderScreen({preserve:true});
    return;
  }
  if(kind==="kpi-cal-year"){
    state.kpiCalYear=(state.kpiCalYear
      ||kpiPeriodParse(state.kpiPlan.activePeriod).year)
      +Number(arg||0);
    renderScreen({preserve:true});
    return;
  }
  if(kind==="kpi-period-pick"){ kpiPeriodSwitch(arg); return; }
  if(kind==="kpi-period-step"){
    kpiPeriodSwitch(kpiPeriodShift(
      state.kpiPlan.activePeriod,Number(arg||0)));
    return;
  }
  if(kind==="kpi-period-create"){
    kpiPeriodSwitch(kpiPeriodShift(
      state.kpiPlan.activePeriod,1));
    return;
  }
  if(kind==="kpi-period-kind"){
    if(arg===state.kpiPlan.periodKind){
      state.kpiCalOpen=true;
      renderScreen({preserve:true});
      return;
    }
    var cur=kpiPeriodParse(state.kpiPlan.activePeriod);
    var target;
    if(arg==="quarter"){
      target=kpiPeriodKey("quarter",cur.year,
        Math.floor((cur.n-1)/3)+1);
    }else{
      var firstMonth=(cur.n-1)*3+1;
      var todayMonth=Number(KPI_TODAY.slice(5,7));
      var pickMonth=(Number(KPI_TODAY.slice(0,4))===cur.year
        &&todayMonth>=firstMonth&&todayMonth<firstMonth+3)
        ?todayMonth:firstMonth;
      target=kpiPeriodKey("month",cur.year,pickMonth);
    }
    kpiPeriodSwitch(target);
    return;
  }
  if(kind==="kpi-lock"||kind==="kpi-unlock"){
    var locking=kind==="kpi-lock";
    state.kpiPlan.locked=locking;
    kpiPeriodStoreCurrent();
    pushNotif("sale","he-thong",
      MY_ADMIN+" (Admin) đã "
        +(locking?"chốt khóa":"mở khóa")
        +" kế hoạch KPI "+kpiPeriodLabel(state.kpiPlan.activePeriod),
      "Mục tiêu đội "+fmtTr(teamKpiScore().revT));
    pushActivity(MY_ADMIN,
      (locking?"Chốt khóa":"Mở khóa")+" kế hoạch KPI "
        +kpiPeriodLabel(state.kpiPlan.activePeriod),
      "Mục tiêu đội "+fmtTr(teamKpiScore().revT));
    toast("ok",MY_ADMIN+" (Admin) đã "
      +(locking?"chốt khóa":"mở khóa")+" kế hoạch KPI "
      +kpiPeriodLabel(state.kpiPlan.activePeriod));
    if(window.__cfgMarkDirty) window.__cfgMarkDirty();
    renderScreen({preserve:true});
    return;
  }
  if(kind==="report-date-step"||kind==="report-date-today"){
    if(kind==="report-date-today"){
      saleReportDate="2026-12-15";
    }else{
      var d=new Date(saleReportDate+"T00:00:00");
      d.setDate(d.getDate()+Number(arg||0));
      saleReportDate=d.getFullYear()+"-"
        +String(d.getMonth()+1).padStart(2,"0")+"-"
        +String(d.getDate()).padStart(2,"0");
    }
    renderScreen({preserve:true});
    return;
  }
  kpiOrigHandleAct(kind,arg,label,el);
};
function saveKpiParamsForm(){
  if(state.kpiPlan.locked){
    toast("err","Kế hoạch KPI đã chốt khóa, mở khóa trước khi sửa");
    return;
  }
  function raw(key){ var el=$("kp_"+key); return el?el.value.trim():""; }
  function num(key){
    var v=parseFloat(raw(key).replace(/[\s.]/g,"").replace(",","."));
    return v;
  }
  function bad(key,msg){
    var el=$("kp_"+key);
    if(el){ el.classList.add("kp-bad"); el.focus({preventScroll:true}); }
    toast("err",msg);
  }
  var month=kpiParams().month, from=raw("from"), to=raw("to"),
    calcDate=raw("calcDate");
  if(!from) return bad("from","Chưa chọn từ ngày của kỳ KPI");
  if(!to) return bad("to","Chưa chọn đến ngày của kỳ KPI");
  if(from>to) return bad("to","Đến ngày cần từ ngày bắt đầu kỳ trở đi");
  if(!calcDate) return bad("calcDate","Chưa chọn ngày tính tiến độ");
  if(calcDate<from||calcDate>to)
    return bad("calcDate","Ngày tính tiến độ cần nằm trong kỳ KPI "
      +kpiDateLabel(from)+"–"+kpiDateLabel(to));
  var keys=["prevRev","tier","baseInc","capPct","profitPct",
    "closeStd","gttbStd",
    "workDays","tier1Rev","tier1Inc","tier2Rev","tier2Inc",
    "tier3Rev","tier3Inc","wDt","wLn","wChot","wGttb","wThaido",
    "gradeC","gradeC2","gradeB","gradeA","gradeAplus"];
  var v={};
  for(var i=0;i<keys.length;i++){
    v[keys[i]]=num(keys[i]);
    if(isNaN(v[keys[i]])||v[keys[i]]<0)
      return bad(keys[i],"Thông số này nhập số từ 0 trở lên");
  }
  if(v.capPct<=0)
    return bad("capPct","Trần đạt mỗi chỉ tiêu cần lớn hơn 0%");
  if(v.closeStd<=0)
    return bad("closeStd","Tỷ lệ chốt chuẩn cần lớn hơn 0%");
  if(v.gttbStd<=0)
    return bad("gttbStd","GTTB chuẩn cần lớn hơn 0đ");
  var maxWorkDays=kpiPeriodMonths(state.kpiPlan.activePeriod)*31;
  if(v.workDays<1||v.workDays>maxWorkDays
      ||Math.round(v.workDays)!==v.workDays)
    return bad("workDays",
      "Ngày làm việc nhập số nguyên 1–"+maxWorkDays);
  if(!(v.tier1Rev<v.tier2Rev&&v.tier2Rev<v.tier3Rev))
    return bad(v.tier1Rev<v.tier2Rev?"tier3Rev":"tier2Rev",
      "Mốc doanh thu cần tăng dần: mức 1 < mức 2 < mức 3");
  var weightSum=v.wDt+v.wLn+v.wChot+v.wGttb+v.wThaido;
  if(weightSum!==100){
    var rowEl=$("kpWeightTotalRow");
    if(rowEl) rowEl.classList.add("bad");
    toast("err","Tổng tỷ trọng điểm cần bằng 100, hiện đang "
      +kpiNumLabel(weightSum));
    return;
  }
  if(!(v.gradeC<v.gradeC2&&v.gradeC2<v.gradeB
      &&v.gradeB<v.gradeA&&v.gradeA<v.gradeAplus))
    return bad("gradeB",
      "Mốc xếp loại cần tăng dần C < B < A < A+");
  state.kpiPlan.params={month:month,baseInc:v.baseInc,
    capPct:v.capPct,profitPct:v.profitPct,closeStd:v.closeStd,
    gttbStd:v.gttbStd,workDays:v.workDays,from:from,to:to,
    calcDate:calcDate,
    tiers:[{rev:v.tier1Rev,inc:v.tier1Inc},
      {rev:v.tier2Rev,inc:v.tier2Inc},
      {rev:v.tier3Rev,inc:v.tier3Inc}],
    grades:{c:v.gradeC,c2:v.gradeC2,b:v.gradeB,a:v.gradeA,
      aplus:v.gradeAplus}};
  state.kpiPlan.weights={dt:v.wDt,ln:v.wLn,chot:v.wChot,
    gttb:v.wGttb,thaido:v.wThaido};
  state.kpiPlan.prevRev=v.prevRev;
  state.kpiPlan.tier=v.tier;
  kpiApplyAutoTargets();
  kpiPeriodStoreCurrent();
  state.kpiParamsOpen=false;
  pushNotif("sale","he-thong",
    MY_ADMIN+" (Admin) đã cập nhật thông số KPI "
      +kpiPeriodLabel(state.kpiPlan.activePeriod),
    "Tỉ trọng doanh thu "+kpiNumLabel(v.wDt)
      +" · lợi nhuận "+kpiNumLabel(v.wLn)
      +" · tỷ lệ chốt "+kpiNumLabel(v.wChot)
      +" · GTTB "+kpiNumLabel(v.wGttb)
      +" · thái độ "+kpiNumLabel(v.wThaido)
      +" · điểm KPI tính lại");
  pushActivity(MY_ADMIN,"Sửa thông số KPI "
    +kpiPeriodLabel(state.kpiPlan.activePeriod),
    "Kỳ "+kpiDateLabel(from)+"–"+kpiDateLabel(to)
      +" · "+v.workDays+" ngày làm việc · GTTB chuẩn "
      +fmtMoney(v.gttbStd)+" · tổng tỷ trọng 100");
  toast("ok","Đã lưu thông số KPI "
    +kpiPeriodLabel(state.kpiPlan.activePeriod)
    +", điểm KPI tính lại");
  if(window.__cfgMarkDirty) window.__cfgMarkDirty();
  renderScreen({preserve:true});
}
var kpiOrigOpenForm=openForm;
openForm=function(name,arg){
  if(name==="kpiplan"||name==="kpi-weights"){
    openKpiParamsInline(); return;
  }
  kpiOrigOpenForm(name,arg);
};

/* ===== Chế độ tùy chỉnh giao diện cho June tự sửa =====
   June chỉ tùy chỉnh trên PC, Mobile tự điều chỉnh theo cùng
   một cấu hình, không có cấu hình Mobile riêng: chữ đã sửa,
   tên menu/màn/thẻ, thứ tự tab dưới theo menu PC, ẩn/hiện,
   màu chủ đạo/sidebar áp dụng cả hai; cỡ chữ và mật độ sang
   Mobile tự thu gọn, chữ dài tự xuống dòng. Khi bật trên PC:
   bấm trực tiếp vào chữ để sửa (tiêu đề, mô tả, panel, cột
   bảng, nút, nhãn, placeholder), đổi tên menu/màn/thẻ, kéo
   thả hoặc mũi tên để sắp xếp, ẩn/hiện. Xem Mobile chỉ để
   kiểm tra, không sửa tại đó; chữ chỉ hiện ở Mobile cũng sửa
   từ PC bằng nút riêng. Cấu hình giữ trong phiên khi chuyển
   bộ phận/màn; Lưu cấu hình tải file JSON để June gửi trợ lý
   đẩy lên server, mở lại demo dùng Nhập cấu hình chọn file đó
   để khôi phục nguyên bản. Thông số KPI cùng file cấu hình. */
function cfgClone(o){ return JSON.parse(JSON.stringify(o)); }
function cfgDefaults(){
  return {version:1,savedAt:null,mobileAuto:true,
    theme:{primary:"#147a3d",sidebar:"#0b5a2a",font:1,density:1},
    labels:{},menu:{},cards:{},texts:{},
    kpi:{params:kpiParamsDefault(),
      weights:{dt:40,ln:20,chot:10,gttb:10,thaido:20},
      periods:null,activePeriod:"2026-12",
      periodKind:"month"}};
}
var UI_CFG=cfgDefaults();
UI_CFG.labels=cfgClone(state.navLabels||{});
kpiPeriodStoreCurrent();
UI_CFG.kpi={params:cfgClone(kpiParams()),
  weights:cfgClone(state.kpiPlan.weights),
  periods:cfgClone(state.kpiPlan.periods),
  activePeriod:state.kpiPlan.activePeriod,
  periodKind:state.kpiPlan.periodKind};
var cfgOn=false, cfgDirty=false, cfgTextOn=true;
/* Chỉ sửa khi đang ở giao diện PC trên màn hình đủ rộng.
   Xem Mobile (hoặc mở demo bằng điện thoại) là chế độ tự theo:
   cấu hình PC vẫn áp dụng đầy đủ, nhưng không có nút sửa. */
function cfgIsPc(){ return !state.mobile&&window.innerWidth>767; }
function cfgEditing(){ return cfgOn&&cfgIsPc(); }
function cfgTextCount(){
  var n=0, texts=UI_CFG.texts||{};
  Object.keys(texts).forEach(function(k){
    n+=Object.keys(texts[k]||{}).length; });
  return n;
}
function cfgStatusText(){
  var el=$("cfgStatus"); if(!el) return;
  var txt, cls="cfg-status";
  if(cfgDirty){
    txt="Có thay đổi chưa lưu · bấm Lưu cấu hình để chốt và tải file JSON";
    cls+=" dirty";
  }else if(UI_CFG.savedAt){
    txt="Đã lưu lúc "+cfgTimeLabel(UI_CFG.savedAt)
      +" · file cau-hinh-giao-dien-vitot.json";
    cls+=" saved";
  }else{
    txt="Đang dùng cấu hình mặc định · chưa lưu";
  }
  el.textContent=txt; el.className=cls;
  var cnt=$("cfgTextCount");
  if(cnt){
    var n=cfgTextCount();
    cnt.textContent=(n?"Đã sửa "+n+" chữ":"Chưa sửa chữ")
      +" · Mobile tự theo PC";
  }
}
function cfgTimeLabel(iso){
  var d=new Date(iso);
  if(isNaN(d)) return String(iso||"");
  function p(n){ return (n<10?"0":"")+n; }
  return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()
    +" "+p(d.getHours())+":"+p(d.getMinutes());
}
function cfgMarkDirty(){ cfgDirty=true; cfgStatusText(); }
window.__cfgMarkDirty=cfgMarkDirty;
function cfgShade(hex,amt){
  var n=parseInt(String(hex).replace("#",""),16);
  if(isNaN(n)) return hex;
  function ch(v){
    v=amt<0?Math.round(v*(1+amt)):Math.round(v+(255-v)*amt);
    return Math.max(0,Math.min(255,v));
  }
  var r=ch(n>>16), g=ch((n>>8)&255), b=ch(n&255);
  return "#"+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
}
function cfgApplyTheme(){
  var t=UI_CFG.theme, root=document.documentElement.style;
  root.setProperty("--primary",t.primary);
  root.setProperty("--primary-hover",cfgShade(t.primary,-0.18));
  root.setProperty("--primary-strong",cfgShade(t.primary,-0.18));
  root.setProperty("--primary-light",cfgShade(t.primary,0.88));
  root.setProperty("--primary-soft",cfgShade(t.primary,0.88));
  root.setProperty("--brand",t.primary);
  root.setProperty("--brand-strong",cfgShade(t.primary,-0.18));
  root.setProperty("--brand-soft",cfgShade(t.primary,0.88));
  root.setProperty("--vt-accent",cfgShade(t.primary,0.22));
  root.setProperty("--vt-accent-strong",t.primary);
  root.setProperty("--side",t.sidebar);
  root.setProperty("--side-2",cfgShade(t.sidebar,-0.25));
  /* Mobile tự thu gọn cỡ chữ/mật độ đã chọn trên PC để không
     tràn chữ, nhưng vẫn theo đúng lựa chọn đó */
  var mobile=state.mobile||window.innerWidth<=767;
  var fontEff=mobile?Math.min(1.1,1+(t.font-1)*0.5):t.font;
  var densityEff=mobile
    ?Math.max(0.9,Math.min(1.1,t.density)):t.density;
  root.setProperty("--cfg-font",fontEff);
  root.setProperty("--cfg-density",densityEff);
  if($("cfgPrimary")) $("cfgPrimary").value=t.primary;
  if($("cfgSidebar")) $("cfgSidebar").value=t.sidebar;
  if($("cfgFont")) $("cfgFont").value=String(t.font);
  if($("cfgDensity")) $("cfgDensity").value=String(t.density);
}
function cfgSyncFromState(){
  UI_CFG.labels=cfgClone(state.navLabels||{});
  kpiPeriodStoreCurrent();
  UI_CFG.kpi={params:cfgClone(kpiParams()),
    weights:cfgClone(state.kpiPlan.weights),
    periods:cfgClone(state.kpiPlan.periods),
    activePeriod:state.kpiPlan.activePeriod,
    periodKind:state.kpiPlan.periodKind};
}
function cfgApplyToState(){
  state.navLabels=cfgClone(UI_CFG.labels||{});
  if(UI_CFG.kpi&&UI_CFG.kpi.periods){
    state.kpiPlan.periods=cfgClone(UI_CFG.kpi.periods);
    kpiPeriodLoad(UI_CFG.kpi.activePeriod||"2026-12");
  }else{
    if(UI_CFG.kpi&&UI_CFG.kpi.params)
      state.kpiPlan.params=cfgClone(UI_CFG.kpi.params);
    if(UI_CFG.kpi&&UI_CFG.kpi.weights)
      state.kpiPlan.weights=cfgClone(UI_CFG.kpi.weights);
    var kp=kpiParams();
    state.salePeople.forEach(function(p){
      p.month.profitTarget=Math.round(p.month.revTarget
        *kp.profitPct/100);
    });
    kpiPeriodStoreCurrent();
  }
  cfgApplyTheme();
}
function cfgDownload(){
  cfgSyncFromState();
  var payload=cfgClone(UI_CFG);
  payload.mobileAuto=true;
  payload.huongDan="Cau hinh giao dien Vitot June da chot tren PC "
    +"trong demo: mau chu dao/sidebar, co chu, mat do, ten "
    +"menu/man/the chi so, chu da sua (texts: _all la moi man co "
    +"cung chu goc, khoa bo-phan:man la chi man do, @ph: la "
    +"placeholder), thu tu va an/hien menu/the, thong so KPI. "
    +"Mobile tu dieu chinh theo cung cau hinh PC, khong tao cau "
    +"hinh Mobile rieng: chu/ten menu/mau theo PC, thu tu tab "
    +"duoi theo menu PC, an/hien theo PC, ten cot bang da sua "
    +"ap dung ca nhan the xep chong Mobile, co chu va mat do "
    +"Mobile thu gon (font toi da 1.1, mat do 0.9-1.1), chu dai "
    +"tu xuong dong. Toan bo giao dien bo han chu nho va nut "
    +"Xem chi tiet/Thu gon chi tiet o mat chinh: tieu de "
    +"man/panel/the chinh IN HOA, cap chu ro, chi giu so chinh, "
    +"bang va thao tac can thiet; bam vao chinh muc/hang de mo "
    +"man hoac bang chi tiet rieng, ca PC lan Mobile. Ke hoach "
    +"KPI theo ky thang/quy trong kpi.periods, ky dang xem "
    +"kpi.activePeriod: lich chon ky, ky moi sao chep ky truoc, "
    +"muc tieu doi/tung Sale theo ky, ty trong va khoa trong "
    +"Thong so KPI sua tai cho, cot Loi nhuan khong hien o "
    +"Sale/Ke hoach KPI ma Ke toan tong hop cuoi thang, nhan "
    +"ngan DOANH THU BAN HANG, lich loc ngay o Bao cao Sale "
    +"va Ke hoach KPI. Doi day server ap dung file nay, "
    +"khong tu doi them.";
  var blob=new Blob([JSON.stringify(payload,null,2)],
    {type:"application/json;charset=utf-8"});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="cau-hinh-giao-dien-vitot.json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(a.href); },4000);
}
function cfgMenuOf(dept){
  if(!UI_CFG.menu[dept]) UI_CFG.menu[dept]={hidden:[],groups:{},tabs:[]};
  return UI_CFG.menu[dept];
}
function cfgCardsOf(key){
  if(!UI_CFG.cards[key])
    UI_CFG.cards[key]={order:[],hidden:[],labels:{}};
  return UI_CFG.cards[key];
}
function cfgSlug(s){
  return normText(s).replace(/[^a-z0-9]+/g,"-")
    .replace(/^-+|-+$/g,"")||"the";
}
function cfgCtlHTML(kind,key,hidden){
  if(!cfgEditing()) return "";
  function b(act,label,icon){
    return '<span role="button" tabindex="0" data-cfg-act="'+act
      +'" data-cfg-kind="'+kind+'" data-cfg-key="'+esc(key)
      +'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'
      +icon+'</span>';
  }
  if(kind==="group"||kind==="screen")
    return '<span class="cfg-ctl">'+b("rename","Đổi tên","✎")+'</span>';
  return '<span class="cfg-ctl">'
    +b("rename","Đổi tên","✎")
    +b("up","Đưa lên","↑")
    +b("down","Đưa xuống","↓")
    +b("toggle",hidden?"Hiện lại":"Ẩn",hidden?"◐":"◉")
    +'</span>';
}
/* Thứ tự menu PC của một bộ phận, kể cả nhóm đang gập: nguồn
   duy nhất để Mobile tự xếp tab dưới theo */
function cfgPcMenuOrder(dept){
  var menu=cfgMenuOf(dept), out=[];
  if(dept==="admin"||dept==="giamdoc") out.push("tong-quan");
  (DEPTS[dept].groups||[]).forEach(function(g){
    var items=g[1].map(function(it){ return it[0]; });
    var order=menu.groups[g[0]]||[];
    items.sort(function(a,b){
      var ia=order.indexOf(a), ib=order.indexOf(b);
      return (ia<0?999:ia)-(ib<0?999:ib);
    });
    out=out.concat(items);
  });
  return out;
}
/* v97 chống nháy: setAttribute/appendChild cùng giá trị vẫn tạo
   mutation và kích observer trang trí; chỉ ghi khi thật sự đổi. */
function cfgSetAttr(el,name,value){
  if(el.getAttribute(name)!==String(value))el.setAttribute(name,value);
}
function cfgReorder(parent,desired){
  var cur=Array.prototype.slice.call(parent.children);
  if(cur.length===desired.length
     &&cur.every(function(el,i){return el===desired[i];}))return;
  desired.forEach(function(el){parent.appendChild(el);});
}
function cfgDecorateNav(){
  var menu=cfgMenuOf(state.dept);
  var editing=cfgEditing();
  var nav=$("sideNav");
  if(nav){
    var group=null, segments={};
    Array.prototype.forEach.call(nav.children,function(el){
      if(el.classList.contains("nav-group-btn")){
        group=el.getAttribute("data-rename-key")||"";
        segments[group]=[];
        el.querySelectorAll(".cfg-ctl").forEach(function(c){
          c.remove(); });
        if(editing){
          el.insertAdjacentHTML("beforeend",
            cfgCtlHTML("group",group,false));
        }
        return;
      }
      if(!el.classList.contains("nav-item")) return;
      var screen=el.getAttribute("data-go")||"";
      cfgSetAttr(el,"data-cfg-group",group||"");
      if(group!=null&&segments[group]) segments[group].push(el);
      var hidden=menu.hidden.indexOf(screen)>=0;
      /* Đang sửa trên PC thì mục ẩn hiện mờ để mở lại; sang
         Mobile hoặc tắt tùy chỉnh thì ẩn hẳn theo cấu hình PC */
      el.classList.toggle("cfg-hidden",hidden&&!editing);
      el.classList.toggle("cfg-ghost",hidden&&editing);
      el.querySelectorAll(".cfg-ctl").forEach(function(c){
        c.remove(); });
      if(el.draggable!==(editing&&!cfgTextOn))el.draggable=editing&&!cfgTextOn;
      if(editing) el.insertAdjacentHTML("beforeend",
        cfgCtlHTML("menu",screen,hidden));
    });
    Object.keys(segments).forEach(function(g){
      var order=(menu.groups[g]||[]);
      if(!order.length||!segments[g].length) return;
      var items=segments[g].slice().sort(function(a,b){
        var ia=order.indexOf(a.getAttribute("data-go"));
        var ib=order.indexOf(b.getAttribute("data-go"));
        return (ia<0?999:ia)-(ib<0?999:ib);
      });
      var anchor=segments[g][segments[g].length-1].nextSibling;
      var curSeg=segments[g];
      if(!items.every(function(el,i){return el===curSeg[i];}))
        items.forEach(function(el){ nav.insertBefore(el,anchor); });
    });
  }
  /* Tab dưới Mobile: không sửa riêng, tự theo tên/thứ tự/ẩn-hiện
     của menu PC; nút quét FAB giữ nguyên vị trí */
  var tabbar=$("tabbar");
  if(tabbar){
    var children=Array.prototype.slice.call(tabbar.children);
    var fabIdx=-1;
    children.forEach(function(el,i){
      if(!el.getAttribute("data-go")) fabIdx=i; });
    var tabs=children.filter(function(el){
      return el.getAttribute("data-go"); });
    tabs.forEach(function(el){
      var screen=el.getAttribute("data-go")||"";
      var hidden=menu.hidden.indexOf(screen)>=0;
      el.classList.toggle("cfg-hidden",hidden);
      el.classList.remove("cfg-ghost");
      el.querySelectorAll(".cfg-ctl").forEach(function(c){
        c.remove(); });
      if(el.draggable)el.draggable=false;
    });
    var pcOrder=cfgPcMenuOrder(state.dept);
    tabs.sort(function(a,b){
      var ia=pcOrder.indexOf(a.getAttribute("data-go"));
      var ib=pcOrder.indexOf(b.getAttribute("data-go"));
      return (ia<0?999:ia)-(ib<0?999:ib);
    });
    menu.tabs=tabs.map(function(el){
      return el.getAttribute("data-go"); });
    var desired=tabs.slice();
    if(fabIdx>=0) desired.splice(
      Math.min(fabIdx,desired.length),0,children[fabIdx]);
    cfgReorder(tabbar,desired);
  }
  document.querySelectorAll(".func-grid [data-go]").forEach(function(el){
    var hidden=menu.hidden.indexOf(el.getAttribute("data-go"))>=0;
    el.classList.toggle("cfg-hidden",hidden&&!editing);
    el.classList.toggle("cfg-ghost",hidden&&editing);
  });
  /* Nút chức năng nhanh ở Mobile lấy tên menu đã đổi trên PC */
  document.querySelectorAll(".quick-card [data-go]").forEach(function(el){
    var lbl=el.querySelector("span:last-child");
    if(!lbl) return;
    var orig=el.getAttribute("data-cfg-quick-orig")
      ||lbl.textContent.trim();
    cfgSetAttr(el,"data-cfg-quick-orig",orig);
    var qLbl=navLabel(el.getAttribute("data-go"),orig);
    if(lbl.textContent!==qLbl)lbl.textContent=qLbl;
    var hidden=menu.hidden.indexOf(el.getAttribute("data-go"))>=0;
    el.classList.toggle("cfg-hidden",hidden);
  });
}
function cfgCardLabelEl(card){
  return card.querySelector(".lbl,.ps-lbl,.dm-lbl")
    ||card.querySelector("span:not(.ps-sub):not(.cfg-ctl)");
}
function cfgDecorateCards(){
  var key=state.dept+":"+state.screen;
  var cfg=cfgCardsOf(key);
  var cards=document.querySelectorAll(
    "#content .kpi, #content .ps, #content .sm-stat, "
    +"#content .dept-metric");
  var byParent=new Map();
  cards.forEach(function(card){
    var lblEl=cfgCardLabelEl(card);
    if(!lblEl) return;
    var orig=card.getAttribute("data-cfg-orig")
      ||lblEl.textContent.trim();
    cfgSetAttr(card,"data-cfg-orig",orig);
    var id=cfgSlug(orig);
    cfgSetAttr(card,"data-cfg-card",id);
    card.classList.add("cfg-card");
    if(cfg.labels[id]){
      Array.prototype.forEach.call(lblEl.childNodes,function(n){
        if(n.nodeType===3&&n.textContent.trim())
          n.textContent=cfg.labels[id];
      });
      if(!lblEl.querySelector("svg")
          &&lblEl.textContent.trim()!==cfg.labels[id])
        lblEl.textContent=cfg.labels[id];
    }
    var hidden=cfg.hidden.indexOf(id)>=0;
    card.classList.toggle("cfg-hidden",hidden&&!cfgEditing());
    card.classList.toggle("cfg-ghost",hidden&&cfgEditing());
    card.querySelectorAll(":scope > .cfg-ctl").forEach(function(c){
      c.remove(); });
    if(card.draggable!==(cfgEditing()&&!cfgTextOn))card.draggable=cfgEditing()&&!cfgTextOn;
    if(cfgEditing()) card.insertAdjacentHTML("beforeend",
      cfgCtlHTML("card",id,hidden));
    if(!byParent.has(card.parentElement))
      byParent.set(card.parentElement,[]);
    byParent.get(card.parentElement).push(card);
  });
  if(cfg.order.length){
    byParent.forEach(function(list,parent){
      if(!parent||parent.children.length!==list.length) return;
      list.slice().sort(function(a,b){
        var ia=cfg.order.indexOf(a.getAttribute("data-cfg-card"));
        var ib=cfg.order.indexOf(b.getAttribute("data-cfg-card"));
        return (ia<0?999:ia)-(ib<0?999:ib);
      });
      cfgReorder(parent,list.slice().sort(function(a,b){
        var ia=cfg.order.indexOf(a.getAttribute("data-cfg-card"));
        var ib=cfg.order.indexOf(b.getAttribute("data-cfg-card"));
        return (ia<0?999:ia)-(ib<0?999:ib);
      }));
    });
  }
  var h1=document.querySelector("#content .page-head h1");
  if(h1){
    h1.querySelectorAll(".cfg-ctl").forEach(function(c){ c.remove(); });
    if(cfgEditing()) h1.insertAdjacentHTML("beforeend",
      cfgCtlHTML("screen",state.screen,false));
  }
}
/* ===== Sửa chữ trên PC, Mobile tự theo =====
   Chữ đã sửa lưu theo chữ gốc: texts._all áp dụng mọi màn có
   cùng chữ gốc, texts["bộ-phận:màn"] chỉ màn đó và thắng _all.
   Khóa "@ph:..." là placeholder ô nhập. Mỗi lần vẽ màn, chữ
   gốc được thay bằng chữ đã sửa ở cả PC lẫn Mobile; tên cột
   bảng đã sửa cũng đổi nhãn thẻ xếp chồng trên Mobile. Chỉ
   sửa chữ nhãn/tiêu đề/nút/mô tả, không sửa số liệu. */
function cfgTextsOf(scope){
  if(!UI_CFG.texts) UI_CFG.texts={};
  if(!UI_CFG.texts[scope]) UI_CFG.texts[scope]={};
  return UI_CFG.texts[scope];
}
function cfgTextLookup(screenKey,orig){
  var t=UI_CFG.texts||{};
  if(t[screenKey]
      &&Object.prototype.hasOwnProperty.call(t[screenKey],orig))
    return t[screenKey][orig];
  if(t._all&&Object.prototype.hasOwnProperty.call(t._all,orig))
    return t._all[orig];
  return null;
}
function cfgDirectTextNode(el){
  var nodes=[];
  Array.prototype.forEach.call(el.childNodes,function(n){
    if(n.nodeType===3&&n.textContent.trim()) nodes.push(n); });
  return nodes.length===1?nodes[0]:null;
}
function cfgTextEligible(orig){
  return !!orig&&orig.length>=2&&orig.length<=260
    &&/[A-Za-zÀ-ỹ]/.test(orig)&&!/^\d/.test(orig);
}
var CFG_TEXT_SEL=[
  "#content .page-head p","#content h2","#content h3",
  "#content h4","#content th","#content .btn-label",
  "#content .btn","#content .link-btn","#content .fchip",
  "#content .tab-seg button","#content .seg button",
  "#content label","#content .pill","#content p","#content li",
  "#content .hero .h-lbl","#content .hero .h-sub span",
  "#content .kpi .sub span","#content .ps-sub",
  "#content .dm-sub","#content .dm-sub span",
  "#content .set-row > div > b","#content .set-row > div > span",
  "#content .set-nav-txt b","#content .set-nav-txt span",
  "#content .d-row > span","#content .empty b",
  "#content .rule-text","#content .tree-tier-lbl",
  "#content .snap-line span","#content .common-sum"
].join(",");
function cfgMarkTextEl(el,screenKey,forceScope,applyOnly){
  if(el.closest(".cfg-ctl,.func-grid,.quick-card")) return;
  if((el.tagName==="P"||el.tagName==="LI")
      &&el.closest(".row,.notif-card,.ship-card,.weigh-card,"
        +".stock-card,.item-card")) return;
  var node=cfgDirectTextNode(el);
  if(!node) return;
  var orig=el.getAttribute("data-cfg-text-orig");
  if(!orig){
    orig=node.textContent.trim().replace(/\s+/g," ");
    if(!cfgTextEligible(orig)) return;
    cfgSetAttr(el,"data-cfg-text-orig",orig);
  }
  if(forceScope) cfgSetAttr(el,"data-cfg-text-scope",forceScope);
  if(!applyOnly) el.classList.add("cfg-text");
  var next=cfgTextLookup(screenKey,orig);
  if(next!=null){
    var lead=node.previousSibling?" ":"";
    var trail=node.nextSibling?" ":"";
    var nextText=next?lead+next+trail:"";
    if(node.textContent!==nextText)node.textContent=nextText;
    if(!applyOnly){
      el.classList.add("cfg-text-edited");
      var cfgTitle="Đã sửa chữ trên PC · Mobile tự theo"
        +(cfgEditing()&&cfgTextOn?" · bấm để sửa tiếp":"");
      if(el.title!==cfgTitle)el.title=cfgTitle;
    }
    if(el.getAttribute("aria-label")===orig)
      cfgSetAttr(el,"aria-label",next);
  }else if(!applyOnly){
    el.classList.remove("cfg-text-edited");
    if(el.title&&el.title.indexOf("Đã sửa chữ")===0)
      el.removeAttribute("title");
  }
  if(el.tagName==="TH"){
    var table=el.closest("table");
    if(table) table.querySelectorAll("td[data-label]")
      .forEach(function(td){
        if(td.getAttribute("data-cfg-label-orig")==null)
          td.setAttribute("data-cfg-label-orig",
            td.getAttribute("data-label"));
        if(td.getAttribute("data-cfg-label-orig")===orig)
          cfgSetAttr(td,"data-label",next!=null?next:orig);
      });
  }
}
function cfgMarkPlaceholder(el,screenKey,forceScope){
  var orig=el.getAttribute("data-cfg-ph-orig");
  if(!orig){
    orig=(el.getAttribute("placeholder")||"").trim();
    if(!orig) return;
    cfgSetAttr(el,"data-cfg-ph-orig",orig);
  }
  if(forceScope) cfgSetAttr(el,"data-cfg-ph-scope",forceScope);
  cfgSetAttr(el,"data-cfg-ph","1");
  var next=cfgTextLookup(screenKey,"@ph:"+orig);
  if(next!=null){
    cfgSetAttr(el,"placeholder",next);
    el.classList.add("cfg-text-edited");
  }else{
    el.classList.remove("cfg-text-edited");
  }
}
function cfgDecorateTexts(){
  var screenKey=state.dept+":"+state.screen;
  document.querySelectorAll(CFG_TEXT_SEL).forEach(function(el){
    cfgMarkTextEl(el,screenKey); });
  document.querySelectorAll(
    "#content input[placeholder],#content textarea[placeholder]")
    .forEach(function(el){ cfgMarkPlaceholder(el,screenKey); });
  if($("globalSearch"))
    cfgMarkPlaceholder($("globalSearch"),screenKey,"all");
  document.querySelectorAll(".brand b,.m-header b")
    .forEach(function(el){ cfgMarkTextEl(el,screenKey,"all"); });
  var fab=document.querySelector("#tabbar .fab-label");
  if(fab) cfgMarkTextEl(fab,screenKey,"all");
  document.querySelectorAll(
    ".overlay h2,.overlay p,.overlay label,.overlay .btn")
    .forEach(function(el){
      cfgMarkTextEl(el,screenKey,"all",true); });
}
function cfgOpenTextEditor(key,forceScope,isPlaceholder){
  var screenKey=state.dept+":"+state.screen;
  var orig=isPlaceholder?key.slice(4):key;
  var screenMap=cfgTextsOf(screenKey), allMap=cfgTextsOf("_all");
  var hasScreen=Object.prototype.hasOwnProperty.call(screenMap,key);
  var hasAll=Object.prototype.hasOwnProperty.call(allMap,key);
  var cur=hasScreen?screenMap[key]:hasAll?allMap[key]:orig;
  var defScope=forceScope||(hasScreen?"screen":hasAll?"all"
    :(orig.length<=40&&!/\d/.test(orig)?"all":"screen"));
  var body='<p class="cfg-orig">Chữ gốc: <b>'+esc(orig)+'</b></p>'
    +'<div class="field"><label for="cfgTextInput">'
    +(isPlaceholder?"Chữ gợi ý trong ô nhập":"Chữ mới")+'</label>'
    +(orig.length>60||cur.length>60
      ?'<textarea id="cfgTextInput" rows="3">'+esc(cur)+'</textarea>'
      :'<input id="cfgTextInput" type="text" value="'+esc(cur)+'">')
    +'</div>'
    +(forceScope?""
      :'<div class="field"><label for="cfgTextScope">Áp dụng</label>'
        +'<select id="cfgTextScope">'
        +'<option value="screen"'
        +(defScope==="screen"?" selected":"")
        +'>Chỉ màn này</option>'
        +'<option value="all"'+(defScope==="all"?" selected":"")
        +'>Mọi màn có cùng chữ gốc</option></select></div>')
    +'<p class="cfg-modal-note">Sửa trên PC, Mobile tự hiện chữ '
    +'mới. Để trống nếu muốn bỏ dòng chữ này.</p>'
    +((hasScreen||hasAll)
      ?'<button type="button" class="btn gray sm cfg-restore" '
        +'id="cfgTextRestore">Khôi phục chữ gốc</button>':"");
  openModal("Sửa chữ","Chỉ sửa trên PC · Mobile tự điều chỉnh theo",
    body,"Lưu chữ",function(){
      var input=$("cfgTextInput");
      var val=input?input.value.trim().replace(/\s+/g," "):"";
      if(val.length>300){
        toast("err","Chữ tối đa 300 ký tự"); return; }
      var scope=forceScope
        ||($("cfgTextScope")?$("cfgTextScope").value:defScope);
      var map=scope==="all"?allMap:screenMap;
      if(val===orig) delete map[key]; else map[key]=val;
      closeModal(); cfgMarkDirty();
      renderScreen({preserve:true});
      toast("ok",val===orig
        ?"Đã về chữ gốc · Mobile tự theo"
        :"Đã sửa chữ thành “"+(val||"(trống)")+"” · Mobile tự theo");
    });
  var restore=$("cfgTextRestore");
  if(restore) restore.addEventListener("click",function(){
    delete screenMap[key]; delete allMap[key];
    closeModal(); cfgMarkDirty();
    renderScreen({preserve:true});
    toast("ok","Đã khôi phục chữ gốc · Mobile tự theo");
  });
  var input=$("cfgTextInput");
  if(input){
    input.focus({preventScroll:true}); if(input.select) input.select();
    input.addEventListener("keydown",function(e){
      if(e.key==="Enter"&&input.tagName!=="TEXTAREA"){
        e.preventDefault();
        if(modalOk) modalOk();
      }
    });
  }
}
function cfgEditTextEl(el){
  var orig=el.getAttribute("data-cfg-text-orig");
  if(orig) cfgOpenTextEditor(orig,
    el.getAttribute("data-cfg-text-scope")||"",false);
}
function cfgEditPlaceholderEl(el){
  var orig=el.getAttribute("data-cfg-ph-orig");
  if(orig) cfgOpenTextEditor("@ph:"+orig,
    el.getAttribute("data-cfg-ph-scope")||"",true);
}
/* Chữ chỉ hiện ở Mobile cũng sửa từ PC, không sửa trên điện thoại */
function cfgEditMobileTexts(){
  if(!cfgEditing()){
    toast("err","Về giao diện PC để sửa chữ Mobile"); return; }
  var screenKey=state.dept+":"+state.screen;
  var items=[], seen={};
  function add(el,label,scope){
    if(!el) return;
    var orig=el.getAttribute("data-cfg-text-orig")
      ||el.textContent.trim();
    if(!orig||seen[scope+"|"+orig]) return;
    seen[scope+"|"+orig]=1;
    items.push({orig:orig,label:label,scope:scope});
  }
  add(document.querySelector("#content .hero .h-lbl"),
    "Nhãn chính Mobile","screen");
  document.querySelectorAll("#content .only-mobile .panel-head h3")
    .forEach(function(el){
      add(el,"Tiêu đề khối chức năng Mobile","screen"); });
  add(document.querySelector("#tabbar .fab-label"),
    "Nút quét mã Mobile","all");
  add(document.querySelector(".m-header b"),
    "Tên thương hiệu (PC + Mobile)","all");
  if(!items.length){
    toast("ok","Màn này Mobile dùng chung chữ PC, "
      +"sửa chữ trên PC là Mobile tự theo");
    return;
  }
  var body=items.map(function(it,i){
    var cur=cfgTextLookup(screenKey,it.orig);
    if(cur==null) cur=it.orig;
    return '<div class="field"><label for="cfgMobText'+i+'">'
      +esc(it.label)+'</label><input id="cfgMobText'+i
      +'" type="text" value="'+esc(cur)+'"></div>'
      +'<p class="cfg-modal-note">Chữ gốc: '+esc(it.orig)+'</p>';
  }).join("");
  openModal("Sửa chữ Mobile từ PC",
    "Vẫn sửa trên PC · Mobile tự hiện theo, không sửa trên điện thoại",
    body,"Lưu chữ Mobile",function(){
      var bad=false;
      items.forEach(function(it,i){
        var el=$("cfgMobText"+i);
        it.val=el?el.value.trim().replace(/\s+/g," "):"";
        if(it.val.length>300) bad=true;
      });
      if(bad){ toast("err","Chữ tối đa 300 ký tự"); return; }
      items.forEach(function(it){
        var map=it.scope==="all"
          ?cfgTextsOf("_all"):cfgTextsOf(screenKey);
        if(it.val===it.orig) delete map[it.orig];
        else map[it.orig]=it.val;
      });
      closeModal(); cfgMarkDirty();
      renderScreen({preserve:true});
      toast("ok","Đã lưu chữ Mobile từ PC · Mobile tự hiện theo");
    });
  document.querySelectorAll(".modal input[id^='cfgMobText']")
    .forEach(function(el){
      el.addEventListener("keydown",function(e){
        if(e.key==="Enter"){
          e.preventDefault();
          if(modalOk) modalOk();
        }
      });
    });
}
/* ===== Bỏ hẳn chữ nhỏ và nút chi tiết ở mặt chính =====
   Dòng mô tả nhỏ dưới tiêu đề/thẻ/mục gỡ khỏi mặt chính,
   không còn link Xem chi tiết/Thu gọn chi tiết. Nút Chi tiết/
   Thu gọn trong bảng và thẻ cũng gỡ; bấm vào chính mục/hàng
   đó để mở màn hoặc bảng chi tiết riêng. Số chính, tên mục,
   trạng thái, địa chỉ/ghi chú vận hành là nội dung chính nên
   giữ nguyên. Bên trong bảng chi tiết riêng đã mở và hộp
   thoại thì giữ nguyên thông tin. */
var CFG_SMALL_SEL=[
  "#content .page-head p","#content .kpi .sub",
  "#content .ps-sub","#content .dm-sub","#content .hero .h-sub",
  "#content .r-main > span","#content .set-row > div > span",
  "#content .set-head-txt p","#content .set-note","#content .set-sum",
  "#content .conn-meta","#content .dt-sub","#content .c-sub",
  "#content .dt-name > span","#content .wk-name > span",
  "#content .r-amt small","#content .ic-amt small",
  "#content .sm-sub","#content .report-note",
  "#content .admin-note",
  "#content .snap-line","#content .rule-sub",
  "#content .empty p","#content .hint","#content .proof-note",
  "#content .bill-note","#content .set-locked-note",
  "#content .tree-flow-note","#content .tree-admin-note",
  "#content .dept-hl > div > span","#content .fr-main > span",
  "#content .lk-t > span","#content .tree-role"
].join(",");
function cfgIsSmallDesc(el){
  /* Hàng chỉ có một dòng chữ thì đó là tên mục chính, giữ lại;
     có tiêu đề đậm ở trên mới là dòng mô tả nhỏ bên dưới */
  if(el.matches(".r-main > span,.set-row > div > span"))
    return !!el.parentElement.querySelector(":scope > b");
  return true;
}
/* Xem/Xem lại mở hộp chi tiết trùng nội dung hàng cũng gỡ,
   bấm chính hàng để mở; nút Xem › chuyển màn, Xem ảnh cân,
   Xem vết sửa có tác dụng riêng nên giữ nguyên */
var CFG_DETAIL_LABELS={"Chi tiết":1,"Xem chi tiết":1,
  "Thu gọn chi tiết":1,"Thu gọn":1,"Chi tiết đơn":1,
  "Xem":1,"Xem lại":1};
function cfgRemoveDetailBtns(){
  document.querySelectorAll("#content button,#content a")
    .forEach(function(btn){
      var label=(btn.getAttribute("data-label")
        ||btn.textContent||"").trim().replace(/\s+/g," ");
      if(!CFG_DETAIL_LABELS[label]
          &&label.indexOf("Chi tiết ")!==0) return;
      if((label==="Xem"||label==="Xem lại")
          &&btn.getAttribute("data-act")!=="detail") return;
      /* Nút Thu gọn trong bảng chi tiết riêng đã mở: gỡ nút,
         đóng bằng cách bấm lại hàng/mục đã mở bảng đó */
      var inDetailPanel=btn.closest(".detail-below,.kt-detail");
      var c=btn.closest("tr,.row,.card,.item-card,.set-row,"
        +".conn-card");
      if(!inDetailPanel&&c&&btn.hasAttribute("data-act")
          &&!c.hasAttribute("data-act")
          &&!c.hasAttribute("data-go")
          &&!c.hasAttribute("data-open-dept")
          &&!c.hasAttribute("data-detail-act")){
        c.setAttribute("data-detail-act",
          btn.getAttribute("data-act"));
        c.setAttribute("data-detail-arg",
          btn.getAttribute("data-arg")||"");
        c.setAttribute("data-detail-label",label);
        c.classList.add("item-openable");
        if(!c.hasAttribute("tabindex"))
          c.setAttribute("tabindex","0");
      }
      btn.remove();
    });
  document.querySelectorAll("#content .row-actions")
    .forEach(function(el){
      if(!el.querySelector("button,a,input,select")
          &&!el.textContent.trim()) el.remove();
    });
  /* Cột Thao tác trống hẳn sau khi gỡ nút Chi tiết thì ẩn
     cả cột, không để cột rỗng trên mặt chính */
  document.querySelectorAll("#content table")
    .forEach(function(table){
      table.querySelectorAll("thead th")
        .forEach(function(th,idx){
          if(th.textContent.trim()!=="Thao tác") return;
          var empty=true;
          table.querySelectorAll("tbody tr,tfoot tr")
            .forEach(function(tr){
              var td=tr.children[idx];
              if(td&&(td.textContent.trim()
                  ||td.querySelector("button,a,input,select")))
                empty=false;
            });
          if(!empty) return;
          th.style.display="none";
          table.querySelectorAll("tbody tr,tfoot tr")
            .forEach(function(tr){
              if(tr.children[idx])
                tr.children[idx].style.display="none";
            });
        });
    });
}
function cfgDecorateDetails(){
  cfgRemoveDetailBtns();
  document.querySelectorAll(CFG_SMALL_SEL).forEach(function(el){
    if(el.closest(".cfg-bar,.toolbar,.scrim,.overlay,"
        +"#sideNav,#tabbar,.only-mobile .func-grid,"
        +".detail-below,.kt-detail")) return;
    if(!cfgIsSmallDesc(el)||!el.textContent.trim()) return;
    if(el.querySelector("input,select,textarea")) return;
    el.remove();
  });
}
function cfgDecorate(){
  /* Đổi tên bằng chuột phải/giữ lâu như cũ cũng tính là thay đổi
     cấu hình chưa lưu */
  if(JSON.stringify(state.navLabels||{})
      !==JSON.stringify(UI_CFG.labels||{})){
    UI_CFG.labels=cfgClone(state.navLabels||{});
    cfgMarkDirty();
  }
  cfgDecorateNav();
  cfgDecorateCards();
  cfgDecorateTexts();
  cfgDecorateDetails();
  cfgSyncBar();
  cfgStatusText();
}
var cfgOrigRenderNav=renderNav;
renderNav=function(){ cfgOrigRenderNav(); cfgDecorateNav(); };
var cfgOrigRenderScreen=renderScreen;
renderScreen=function(opts){
  cfgOrigRenderScreen(opts);
  /* v97: nội dung giống hệt thì không trang trí lại toàn màn. */
  if(!window.__vtLastRenderSkipped)cfgDecorate();
};
function cfgRename(kind,key){
  var screenKey=state.dept+":"+state.screen;
  var cur="";
  if(kind==="card"){
    var card=document.querySelector(
      '[data-cfg-card="'+key+'"]');
    cur=cfgCardsOf(screenKey).labels[key]
      ||(card?card.getAttribute("data-cfg-orig"):"")||key;
  }else if(kind==="group"){
    cur=navGroupLabel(key);
  }else{
    cur=navLabel(key,TITLES[state.dept+":"+key]
      ||TITLES["admin:"+key]||key);
  }
  var fields=[["cfgName","Tên mới","text",cur,"Nhập tên mới",1]];
  openModal("Đổi tên","Tên mới hiện ngay trên PC, Mobile tự theo · bấm Lưu cấu hình để chốt",
    fields.map(fieldHTML).join(""),"Đổi tên",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa nhập tên mới"); return; }
      var name=v.cfgName.trim().replace(/\s+/g," ");
      if(name.length>60){
        toast("err","Tên tối đa 60 ký tự"); return;
      }
      if(kind==="card"){
        cfgCardsOf(screenKey).labels[key]=name;
      }else{
        if(!state.navLabels) state.navLabels={};
        state.navLabels[kind==="group"?"group:"+key:key]=name;
        UI_CFG.labels=cfgClone(state.navLabels);
      }
      closeModal(); cfgMarkDirty();
      toast("ok","Đã đổi tên thành “"+name+"” · Mobile tự theo, chưa lưu cấu hình");
      renderScreen({preserve:true});
    });
}
function cfgMove(kind,key,dir,el){
  var screenKey=state.dept+":"+state.screen;
  if(kind==="card"){
    var card=el.closest("[data-cfg-card]");
    if(!card) return;
    var sib=dir<0?card.previousElementSibling
      :card.nextElementSibling;
    while(sib&&!sib.hasAttribute("data-cfg-card"))
      sib=dir<0?sib.previousElementSibling:sib.nextElementSibling;
    if(!sib) return;
    if(dir<0) card.parentElement.insertBefore(card,sib);
    else card.parentElement.insertBefore(sib,card);
    cfgCardsOf(screenKey).order=Array.prototype.map.call(
      card.parentElement.querySelectorAll("[data-cfg-card]"),
      function(x){ return x.getAttribute("data-cfg-card"); });
  }else if(kind==="menu"){
    var item=el.closest("[data-go]");
    if(!item) return;
    var parent=item.parentElement;
    var sib2=dir<0?item.previousElementSibling
      :item.nextElementSibling;
    while(sib2&&(!sib2.hasAttribute("data-go")
        ||sib2.getAttribute("data-cfg-group")
          !==item.getAttribute("data-cfg-group")))
      sib2=dir<0?sib2.previousElementSibling
        :sib2.nextElementSibling;
    if(!sib2) return;
    if(dir<0) parent.insertBefore(item,sib2);
    else parent.insertBefore(sib2,item);
    var menu=cfgMenuOf(state.dept);
    var g=item.getAttribute("data-cfg-group")||"";
    menu.groups[g]=Array.prototype.filter.call(
      parent.querySelectorAll("[data-go]"),function(x){
        return x.getAttribute("data-cfg-group")===g;
      }).map(function(x){ return x.getAttribute("data-go"); });
    /* Tab dưới Mobile xếp lại ngay theo menu PC vừa đổi */
    cfgDecorateNav();
  }else{
    return;
  }
  cfgMarkDirty();
}
function cfgToggleHidden(kind,key){
  var menu=cfgMenuOf(state.dept);
  var list=kind==="card"
    ?cfgCardsOf(state.dept+":"+state.screen).hidden:menu.hidden;
  var i=list.indexOf(key);
  if(i>=0) list.splice(i,1); else list.push(key);
  cfgMarkDirty();
  renderScreen({preserve:true});
}
document.addEventListener("click",function(e){
  if(!e.target.closest) return;
  /* Bấm vào chính mục/hàng để mở màn/bảng chi tiết riêng;
     nút thao tác khác trong hàng vẫn bấm bình thường. Đang
     bật Sửa chữ trên PC thì bấm chữ để sửa như cũ. */
  var openable=e.target.closest(".item-openable");
  if(openable&&!(cfgEditing()&&cfgTextOn)
      &&!e.target.closest("button,a,input,select,textarea,"
        +"label,[data-act],[data-go],[data-open-dept],"
        +".acc-head,.cfg-ctl")){
    e.preventDefault(); e.stopPropagation();
    handleAct(openable.getAttribute("data-detail-act"),
      openable.getAttribute("data-detail-arg")||"",
      openable.getAttribute("data-detail-label")||"Chi tiết",
      openable);
    return;
  }
  var ctl=e.target.closest("[data-cfg-act]");
  if(ctl){
    if(!cfgEditing()) return;
    e.preventDefault(); e.stopPropagation();
    var act=ctl.getAttribute("data-cfg-act");
    var kind=ctl.getAttribute("data-cfg-kind");
    var key=ctl.getAttribute("data-cfg-key");
    if(act==="rename") cfgRename(kind,key);
    else if(act==="up") cfgMove(kind,key,-1,ctl);
    else if(act==="down") cfgMove(kind,key,1,ctl);
    else if(act==="toggle") cfgToggleHidden(kind,key);
    return;
  }
  /* Bấm vào chữ để sửa, chỉ khi đang sửa trên PC và bật Sửa
     chữ. Menu bên trái vẫn chuyển màn; tiêu đề màn và nhãn thẻ
     đi qua đổi tên cũ để menu/tab Mobile đồng bộ theo. */
  if(!cfgEditing()||!cfgTextOn) return;
  if(e.target.closest(".cfg-bar,.toolbar,.scrim,.overlay,"
      +"#sideNav,#tabbar")) return;
  if(e.target.closest('[data-act="demo-cfg-toggle"]')) return;
  var ph=e.target.closest("[data-cfg-ph]");
  if(ph){
    e.preventDefault(); e.stopPropagation();
    cfgEditPlaceholderEl(ph); return;
  }
  var h1=e.target.closest("#content .page-head h1");
  if(h1){
    e.preventDefault(); e.stopPropagation();
    cfgRename("screen",state.screen); return;
  }
  var card=e.target.closest("[data-cfg-card]");
  if(card){
    var lblEl=cfgCardLabelEl(card);
    if(lblEl&&(e.target===lblEl||lblEl.contains(e.target))){
      e.preventDefault(); e.stopPropagation();
      cfgRename("card",card.getAttribute("data-cfg-card"));
      return;
    }
  }
  if(e.target.closest('[data-act="kpi-params-toggle"],'
      +'[data-act="kpi-params-save"],'
      +'.kpi-params-panel input,.kpi-params-panel label')) return;
  var txt=e.target.closest(".cfg-text");
  if(txt&&!txt.closest(".only-mobile,.hero")){
    e.preventDefault(); e.stopPropagation();
    cfgEditTextEl(txt);
  }
},true);
document.addEventListener("keydown",function(e){
  var openable=e.target.closest
    ?e.target.closest(".item-openable"):null;
  if(openable&&e.target===openable
      &&(e.key==="Enter"||e.key===" ")){
    e.preventDefault();
    handleAct(openable.getAttribute("data-detail-act"),
      openable.getAttribute("data-detail-arg")||"",
      openable.getAttribute("data-detail-label")||"Chi tiết",
      openable);
    return;
  }
  var ctl=e.target.closest?e.target.closest("[data-cfg-act]"):null;
  if(ctl&&(e.key==="Enter"||e.key===" ")){
    e.preventDefault(); ctl.click();
  }
},true);
/* Kéo thả sắp xếp menu PC và thẻ chỉ số khi đang tùy chỉnh
   trên PC và tắt Sửa chữ; Mobile tự theo thứ tự PC */
var cfgDragEl=null;
document.addEventListener("dragstart",function(e){
  if(!cfgEditing()||cfgTextOn) return;
  var el=e.target.closest
    ?e.target.closest(".nav-item,[data-cfg-card]")
    :null;
  if(!el) return;
  cfgDragEl=el; el.classList.add("cfg-dragging");
  if(e.dataTransfer) e.dataTransfer.effectAllowed="move";
});
document.addEventListener("dragend",function(){
  if(cfgDragEl) cfgDragEl.classList.remove("cfg-dragging");
  document.querySelectorAll(".cfg-drop").forEach(function(x){
    x.classList.remove("cfg-drop"); });
  cfgDragEl=null;
});
document.addEventListener("dragover",function(e){
  if(!cfgEditing()||cfgTextOn||!cfgDragEl) return;
  var el=e.target.closest
    ?e.target.closest(".nav-item,[data-cfg-card]")
    :null;
  if(!el||el===cfgDragEl
      ||el.parentElement!==cfgDragEl.parentElement) return;
  if(el.classList.contains("nav-item")
      &&el.getAttribute("data-cfg-group")
        !==cfgDragEl.getAttribute("data-cfg-group")) return;
  e.preventDefault();
  document.querySelectorAll(".cfg-drop").forEach(function(x){
    x.classList.remove("cfg-drop"); });
  el.classList.add("cfg-drop");
});
document.addEventListener("drop",function(e){
  if(!cfgEditing()||cfgTextOn||!cfgDragEl) return;
  var el=e.target.closest
    ?e.target.closest(".nav-item,[data-cfg-card]")
    :null;
  if(!el||el===cfgDragEl
      ||el.parentElement!==cfgDragEl.parentElement) return;
  e.preventDefault();
  var parent=el.parentElement;
  var items=Array.prototype.slice.call(parent.children);
  if(items.indexOf(cfgDragEl)<items.indexOf(el))
    parent.insertBefore(cfgDragEl,el.nextSibling);
  else parent.insertBefore(cfgDragEl,el);
  var menu=cfgMenuOf(state.dept);
  if(cfgDragEl.hasAttribute("data-cfg-card")){
    cfgCardsOf(state.dept+":"+state.screen).order=
      Array.prototype.map.call(
        parent.querySelectorAll("[data-cfg-card]"),
        function(x){ return x.getAttribute("data-cfg-card"); });
  }else{
    var g=cfgDragEl.getAttribute("data-cfg-group")||"";
    menu.groups[g]=Array.prototype.filter.call(
      parent.querySelectorAll("[data-go]"),function(x){
        return x.getAttribute("data-cfg-group")===g;
      }).map(function(x){ return x.getAttribute("data-go"); });
    cfgDecorateNav();
  }
  cfgMarkDirty();
});
/* Thanh tùy chỉnh theo đúng nơi đang xem: PC sửa được, Mobile
   chỉ xem tự theo (Lưu/Nhập/Xuất cấu hình vẫn dùng được) */
function cfgSyncBar(){
  var editing=cfgEditing();
  document.body.classList.toggle("cfg-on",cfgOn);
  document.body.classList.toggle("cfg-editing",editing);
  document.body.classList.toggle("cfg-text-on",
    editing&&cfgTextOn);
  var note=$("cfgMobileNote");
  if(note){
    note.hidden=!(cfgOn&&!editing);
    note.innerHTML=window.innerWidth<=767
      ?"Đang mở bằng điện thoại: giao diện tự điều chỉnh theo "
        +"cấu hình PC, không sửa tại đây. Muốn sửa thì mở demo "
        +"trên PC; Lưu / Nhập cấu hình vẫn dùng được."
      :"Đang xem Mobile: giao diện tự điều chỉnh theo cấu hình "
        +"PC, không sửa tại đây. Bấm <b>Về PC để sửa</b> rồi sửa "
        +"tiếp; Lưu / Nhập cấu hình vẫn dùng được.";
  }
  ["cfgPrimary","cfgSidebar","cfgFont","cfgDensity",
   "cfgTextToggleBtn","cfgMobileTextBtn","cfgKpiBtn"]
    .forEach(function(id){
      if($(id)) $(id).disabled=!editing; });
  document.querySelectorAll("[data-cfg-preset]")
    .forEach(function(btn){ btn.disabled=!editing; });
  var textBtn=$("cfgTextToggleBtn");
  if(textBtn){
    textBtn.setAttribute("aria-pressed",String(cfgTextOn));
    textBtn.textContent="✎ Sửa chữ: "+(cfgTextOn?"Bật":"Tắt");
  }
  var viewBtn=$("cfgViewBtn");
  if(viewBtn) viewBtn.textContent=window.innerWidth<=767
    ?(state.mobile?"Xem giao diện PC":"Về Mobile tự theo")
    :(state.mobile?"Về PC để sửa":"Xem Mobile tự theo");
}
function cfgSetOn(on){
  cfgOn=!!on;
  $("cfgBar").hidden=!cfgOn;
  cfgSyncBar();
  cfgStatusText();
  renderScreen({preserve:true});
  if(cfgOn) toast("ok",cfgEditing()
    ?"Đã bật tùy chỉnh trên PC · bấm vào chữ để sửa, Mobile tự theo"
    :"Đang xem Mobile tự theo cấu hình PC · về PC để sửa, "
      +"Lưu/Nhập cấu hình vẫn dùng được");
}
/* Bật tùy chỉnh từ Admin · Cài đặt; tắt ngay tại thanh này
   hoặc nút trong Admin · Cài đặt */
$("cfgOffBtn").addEventListener("click",function(){
  cfgSetOn(false);
  toast("ok",cfgDirty
    ?"Đã tắt tùy chỉnh · còn thay đổi chưa lưu, bật lại trong Admin · Cài đặt để Lưu cấu hình"
    :"Đã tắt chế độ tùy chỉnh");
});
$("cfgTextToggleBtn").addEventListener("click",function(){
  cfgTextOn=!cfgTextOn;
  cfgSyncBar();
  renderScreen({preserve:true});
  toast("ok",cfgTextOn
    ?"Đã bật Sửa chữ · bấm trực tiếp vào chữ trên PC để sửa"
    :"Đã tắt Sửa chữ · bấm nút trong nội dung để thao tác thử, "
      +"kéo thả sắp xếp được");
});
$("cfgMobileTextBtn").addEventListener("click",cfgEditMobileTexts);
$("cfgViewBtn").addEventListener("click",function(){
  setMode(!state.mobile);
});
document.querySelectorAll("[data-cfg-preset]").forEach(function(btn){
  btn.addEventListener("click",function(){
    var parts=btn.getAttribute("data-cfg-preset").split("|");
    UI_CFG.theme.primary=parts[0];
    UI_CFG.theme.sidebar=parts[1];
    cfgApplyTheme(); cfgMarkDirty();
  });
});
$("cfgPrimary").addEventListener("input",function(){
  UI_CFG.theme.primary=this.value;
  cfgApplyTheme(); cfgMarkDirty();
});
