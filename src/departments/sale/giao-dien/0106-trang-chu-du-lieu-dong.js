"use strict";
DYNAMIC["sale:trang-chu"]=function(){
  var me=mySale(), team=saleTeamToday(), sc=kpiScore(me);
  var myWait=state.weighTickets.filter(function(t){return t.sale===MY_SALE&&t.lines.some(function(l){return l.st==="cho";});}).length;
  var myDone=state.weighTickets.filter(function(t){return t.sale===MY_SALE&&t.lines.some(function(l){return l.st==="da-can";});}).length;
  var myHet=state.weighTickets.filter(function(t){return t.sale===MY_SALE&&t.lines.some(function(l){return l.st==="het";});}).length;
  var att=attOf(MY_SALE);
  var attention=[];
  if(!me.today.reported) attention.push(["Báo cáo ngày hôm nay chưa nộp","Nộp trước 21:00","bao-cao-ngay","Nộp báo cáo"]);
  else attention.push(["Báo cáo đã nộp lúc "+me.today.reportTime,"Doanh thu bán hàng "+fmtTr(me.today.rev)+" · "+me.today.orders+" đơn · lead "+me.today.lead+" · đơn lead mới "+me.today.newOrders,"bao-cao-ngay","Xem báo cáo"]);
  if(myDone) attention.push([myDone+" phiếu cân đã cân xong chờ xác nhận lấy","Xác nhận lấy theo từng dòng, gắn mã đơn để trừ kho đúng dòng","phieu-can","Xác nhận lấy"]);
  if(myHet) attention.push([myHet+" phiếu cân bị báo hết hàng","Đặt hàng hoặc gọi lại cân để Kho xử lí tiếp","phieu-can","Xem phiếu"]);
  if(unpaidFine(MY_SALE)>0) attention.push(["Còn "+fmtMoney(unpaidFine(MY_SALE))+" tiền phạt chưa nộp","Xem lỗi của mình và nộp phạt theo quy định","loi-cua-toi","Xem lỗi"]);
  attention.push(["Lịch tuần tới mở đăng ký thứ 7","Đăng ký Offline / Online / Parttime / Nghỉ, xem chung lịch cả đội","lich-lam","Xem lịch"]);
  return {
    hero:["Doanh thu bán hàng",fmtTr(me.today.rev).replace("đ","<small>đ</small>"),
      me.today.orders+" đơn · lead "+me.today.lead+" · đơn lead mới "+me.today.newOrders
      +(me.today.reported?" · đã nộp báo cáo "+me.today.reportTime:" · chưa nộp báo cáo")
      +" · hôm nay "+att.mode.toLowerCase()],
    kpis:[["money","Doanh thu bán hàng",fmtTr(team.rev).replace("đ","<small>đ</small>"),team.orders+" đơn · "+team.reported+"/9 Đã nộp báo cáo","","",""],
          ["scale","Phiếu cân của tôi",(myWait+myDone+myHet)+" <small>phiếu</small>",myWait+" chờ cân · "+myDone+" chờ xác nhận lấy","","",""],
          ["target","KPI của tôi",String(sc.total).replace(".",",")+"<small>/100</small>","Hạng "+myRank()+"/9 trong đội","","",""],
          ["clock","Hình thức hôm nay",att.mode,(att.in?"Đã vào ca "+att.in:"Chưa vào ca"),"","",""]],
    attention:attention,
    panelsTable:true,
    panels:[["cal","Lịch của tôi","lich-lam",[["Hôm nay 15/12",CAL_MODES[calMode(2026,11,15)][0]],["Ngày mai 16/12",CAL_MODES[calMode(2026,11,16)][0]],["Nhắc việc chưa xong",state.reminders.filter(function(r){return r.who===MY_SALE&&!r.done;}).length+" việc"]]],
            ["target","KPI & báo cáo","kpi-cua-toi",[["Doanh thu bán hàng",fmtTr(me.today.rev)+" · "+me.today.orders+" đơn"],["Lead",me.today.lead+" lead"],["Đơn lead mới",me.today.newOrders+" đơn"],["Báo cáo",me.today.reported?"Đã nộp "+me.today.reportTime:"Chưa nộp"],["Hạng trong đội",myRank()+"/9 · "+String(sc.total).replace(".",",")+" điểm"]]]]
  };
};

/* ---------- Báo cáo ngày: đúng 5 trường, lưu thật, sửa trực tiếp ---------- */
