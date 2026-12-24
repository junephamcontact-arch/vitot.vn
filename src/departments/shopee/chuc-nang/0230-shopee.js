"use strict";
CUSTOM.mktDaily=function(){
  var screen="bao-cao-ads", open=state.ktOpen[screen];
  var spend=ktSum(state.mktDaily,"spend"), lead=ktSum(state.mktDaily,"lead"),
      orders=ktSum(state.mktDaily,"orders"), rev=ktSum(state.mktDaily,"rev");
  var rows=state.mktDaily.map(function(x){
    return nbRow(screen,x.id,"ngay",x.day+" quảng cáo lead chốt",
      dtNameCell("Ngày",x.day,x.id==="d15"?"Hôm nay":"Báo cáo hiệu quả quảng cáo")
      +ktMoneyCell("Chi phí",x.spend)
      +'<td class="dt-num" data-label="Lead">'+x.lead+' lead</td>'
      +'<td class="dt-num" data-label="Đơn chốt">'+x.orders+' đơn</td>'
      +dtCell("Tỉ lệ chốt",nbPct(x.orders,x.lead))
      +ktMoneyCell("Doanh thu từ lead",x.rev)
      +dtCell("Doanh thu / chi phí",dtDec(x.rev/x.spend)+" lần")
      +dtCell("Trạng thái",pill(x.id==="d15"?"Hôm nay":"Đã chốt",x.id==="d15"?"blue":"green"),"dt-center"),
      nbDetailAct(screen,x.id),
      'data-spend="'+x.spend+'" data-lead="'+x.lead+'" data-orders="'+x.orders+'" data-rev="'+x.rev+'"');
  }).join("");
  var cur=state.mktDaily.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"chart",tone:"blue",title:"Báo cáo hiệu quả quảng cáo · 09–15/12/2026",
    headPill:pill("7 ngày","grey"),
    search:"Tìm theo ngày…",
    empty:"Chưa có ngày báo cáo nào",
    table:dtTable("Bảng báo cáo hiệu quả quảng cáo theo ngày",
      [["Ngày","dt-left"],["Chi phí"],["Lead"],["Đơn chốt"],["Tỉ lệ chốt"],
       ["Doanh thu từ lead"],["Doanh thu / chi phí"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      nbFoot("ngày",state.mktDaily.length,"Doanh thu từ lead do Sale chốt và báo lại",
        nbTotalCell("Chi phí","spend","money",fmtMoney(spend))
        +nbTotalCell("Lead","lead","don",lead+" lead")
        +nbTotalCell("Đơn chốt","orders","don",orders+" đơn")
        +dtCell("Tỉ lệ chốt",nbPct(orders,lead))
        +nbTotalCell("Doanh thu từ lead","rev","money",fmtMoney(rev))
        +dtCell("Doanh thu / chi phí",dtDec(rev/spend)+" lần"))),
    detail:cur?ktDetailPanel("Quảng cáo ngày "+cur.day,nbPct(cur.orders,cur.lead)+" chốt",[
      ["Chi phí quảng cáo",fmtMoney(cur.spend)],["Lead",cur.lead+" lead"],
      ["Đơn Sale chốt",cur.orders+" đơn"],["Doanh thu từ lead",fmtMoney(cur.rev)],
      ["Chi phí / đơn chốt",fmtMoney(Math.round(cur.spend/cur.orders))],
      ["Doanh thu / chi phí",dtDec(cur.rev/cur.spend)+" lần"]]):""
  });
};

/* ================= SHOPEE ================= */
state.spOrders=[
  {id:"sp1",code:"SP-251201",prod:"Cua thịt Y8 · 1 kg",value:860000,st:"Chờ Kho đóng",tone:"amber",cat:"cho-dong",partner:"Đối tác sàn",due:"Đóng trước 15:00"},
  {id:"sp2",code:"SP-251202",prod:"Bào ngư sống · 12 con",value:1240000,st:"Chờ Kho đóng",tone:"amber",cat:"cho-dong",partner:"Đối tác sàn",due:"Đóng trước 15:00"},
  {id:"sp3",code:"SP-251203",prod:"Ghẹ xanh · 1 kg",value:540000,st:"Chờ Kho đóng",tone:"amber",cat:"cho-dong",partner:"Đối tác sàn",due:"Đóng trước 16:00"},
  {id:"sp4",code:"SP-251204",prod:"Tôm sú · 500 g",value:390000,st:"Chờ Kho đóng",tone:"amber",cat:"cho-dong",partner:"Đối tác sàn",due:"Đóng trước 16:00"},
  {id:"sp5",code:"SP-251205",prod:"Cua thịt Y8 · 2 kg",value:1720000,st:"Chờ Kho đóng",tone:"amber",cat:"cho-dong",partner:"Đối tác sàn",due:"Đóng trước 17:00"},
  {id:"sp6",code:"SP-251206",prod:"Bào ngư sống · 6 con",value:620000,st:"Chờ Kho đóng",tone:"amber",cat:"cho-dong",partner:"Đối tác sàn",due:"Đóng trước 17:00"},
  {id:"sp7",code:"SP-251191",prod:"Ghẹ xanh · 2 kg",value:1080000,st:"Đang đóng hàng",tone:"blue",cat:"dang-dong",partner:"Đối tác sàn",due:"Đối tác lấy 16:30"},
  {id:"sp8",code:"SP-251192",prod:"Cua thịt Y8 · 1 kg",value:860000,st:"Đang đóng hàng",tone:"blue",cat:"dang-dong",partner:"Đối tác sàn",due:"Đối tác lấy 16:30"},
  {id:"sp9",code:"SP-251180",prod:"Tôm sú · 1 kg",value:760000,st:"Đang giao",tone:"blue",cat:"dang-giao",partner:"Đối tác sàn",due:"Giao trong hôm nay"},
  {id:"sp10",code:"SP-251181",prod:"Bào ngư sống · 12 con",value:1240000,st:"Đang giao",tone:"blue",cat:"dang-giao",partner:"Đối tác sàn",due:"Giao trong hôm nay"},
  {id:"sp11",code:"SP-251170",prod:"Cua thịt Y8 · 1 kg",value:860000,st:"Đã giao",tone:"green",cat:"da-giao",partner:"Đối tác sàn",due:"Đã giao 13:20"},
  {id:"sp12",code:"SP-251171",prod:"Ghẹ xanh · 1 kg",value:540000,st:"Đã giao",tone:"green",cat:"da-giao",partner:"Đối tác sàn",due:"Đã giao 14:05"}
];
state.spBatches=[
  {id:"bd1",name:"Đợt đóng sáng 15/12",orders:18,kho:"Bùi Thúy Hằng",partner:"Đối tác sàn lấy 11:30",st:"Đã bàn giao",tone:"green",cat:"xong"},
  {id:"bd2",name:"Đợt đóng chiều 15/12",orders:8,kho:"Đoàn Thị Phương Mai",partner:"Đối tác sàn lấy 16:30",st:"Kho đang đóng",tone:"blue",cat:"dang-lam"},
  {id:"bd3",name:"Đợt đóng tối 15/12",orders:6,kho:"Đoàn Thị Lành",partner:"Đối tác sàn lấy 19:00",st:"Chờ Kho đóng",tone:"amber",cat:"cho"}
];
state.spReturns=[
  {id:"hh1",code:"SP-251150",prod:"Ghẹ xanh · 1 kg",value:540000,reason:"Khách đổi ý, hàng hoàn về",goods:"Chưa về Kho",st:"Chờ hàng hoàn",tone:"amber",cat:"cho"},
  {id:"hh2",code:"SP-251151",prod:"Tôm sú · 500 g",value:390000,reason:"Khách hủy trước giao",goods:"Không có hàng hoàn",st:"Chờ đối soát tiền",tone:"amber",cat:"cho"},
  {id:"hh3",code:"SP-251152",prod:"Cua thịt Y8 · 1 kg",value:860000,reason:"Giao không thành công",goods:"Đã về Kho, chờ kiểm",st:"Kho kiểm hàng",tone:"blue",cat:"dang-xu-li"},
  {id:"hh4",code:"SP-251140",prod:"Bào ngư sống · 6 con",value:620000,reason:"Khách hoàn hàng",goods:"Đã kiểm, nhập lại tồn",st:"Đã xử lí",tone:"green",cat:"xong"}
];
state.spRecon=[
  {id:"ds15",day:"15/12/2026",rev:12480000,fee:998400,shipFee:624000,returns:0,real:0,st:"Chưa tới đợt về tiền",tone:"grey",cat:"cho"},
  {id:"ds14",day:"14/12/2026",rev:11260000,fee:900800,shipFee:563000,returns:620000,real:8991200,st:"Còn lệch 185.000đ",tone:"amber",cat:"lech"},
  {id:"ds13",day:"13/12/2026",rev:10940000,fee:875200,shipFee:547000,returns:390000,real:9127800,st:"Đã khớp",tone:"green",cat:"khop"},
  {id:"ds12",day:"12/12/2026",rev:9860000,fee:788800,shipFee:493000,returns:0,real:8578200,st:"Đã khớp",tone:"green",cat:"khop"},
  {id:"ds11",day:"11/12/2026",rev:9240000,fee:739200,shipFee:462000,returns:540000,real:7498800,st:"Đã khớp",tone:"green",cat:"khop"}
];
function spExpected(x){ return x.rev-x.fee-x.shipFee-x.returns; }
CUSTOM.spHome=function(){
  var choDong=state.spOrders.filter(function(x){return x.cat==="cho-dong";});
  var dangGiao=state.spOrders.filter(function(x){return x.cat==="dang-giao";});
  var returns=state.spReturns.filter(function(x){return x.cat!=="xong";});
  var reconWait=state.spRecon.filter(function(x){return x.cat==="lech";});
  var todayRev=state.spRecon[0].rev;
  var h=ktKpis([
    ["store","Đơn Shopee","32 <small>đơn</small>",
      "Doanh thu sàn hôm nay "+fmtMoney(todayRev),"",""],
    ["box","Chờ Kho đóng",choDong.length+" <small>đơn</small>",
      "Đóng theo hạn từng đơn, đối tác sàn lấy giao",choDong.length?"warn":"",""],
    ["truck","Đối tác đang giao",dangGiao.length+" <small>đơn</small>",
      "Vận đơn chỉ theo dõi ngoại lệ đơn sàn","",""],
    ["money","Tiền sàn",nbMoney(spExpected(state.spRecon[0])),
      "Đợt 15/12 sau phí sàn và phí vận chuyển","",""],
    ["refresh","Hoàn / hủy chờ xử lí",returns.length+" <small>đơn</small>",
      reconWait.length+" đợt tiền sàn còn lệch",returns.length?"warn":"",""]
  ]);
  h+=ktAttention([
    [choDong.length+" đơn Shopee chờ Kho đóng hàng",
     "Hạn đóng sớm nhất 15:00 · Kho đóng xong bàn giao đối tác sàn",
     "don-shopee","Xem đơn sàn"],
    [returns.length+" đơn hoàn / hủy chờ xử lí",
     "Hàng hoàn về Kho kiểm lại, tiền hoàn đối soát Thu ngân/Kế toán",
     "hoan-huy-san","Hoàn / hủy"],
    ["Tiền sàn đợt 14/12 còn lệch 185.000đ",
     "Đối chiếu phí sàn, phí vận chuyển và hoàn hủy trước khi chốt",
     "doi-soat-san","Đối soát tiền sàn"]
  ]);
  h+='<div class="bento">'
    +nbPanelRows("route","green","Luồng đơn sàn","ban-giao-kho-san",[
      ["Shopee nhận đơn","32 đơn hôm nay"],
      ["Kho đóng hàng",choDong.length+" đơn đang chờ"],
      ["Đối tác sàn giao",dangGiao.length+" đơn đang giao"],
      ["Thu ngân / Kế toán đối soát","Phí · hoàn hủy · tiền về"]])
    +nbPanelRows("money","blue","Tiền sàn gần nhất","doi-soat-san",
      state.spRecon.slice(0,4).map(function(x){
        return ["Đợt "+x.day,x.st]; }))
    +'</div>';
  return h;
};
CUSTOM.spOrders=function(){
  var screen="don-shopee", open=state.ktOpen[screen];
  var rows=state.spOrders.map(function(x){
    return nbRow(screen,x.id,x.cat,
      x.code+" "+x.prod+" "+x.st+" "+x.partner,
      dtNameCell("Đơn Shopee",x.code,x.prod)
      +ktMoneyCell("Giá trị đơn",x.value)
      +dtCell("Đối tác giao",esc(x.partner),"dt-left")
      +dtCell("Hạn đóng / giao",esc(x.due),"dt-left dt-wrap")
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center"),
      nbDetailAct(screen,x.id),
      'data-value="'+x.value+'"');
  }).join("");
  var cur=state.spOrders.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"store",tone:"orange",title:"Đơn Shopee · 15/12/2026",
    headPill:pill(state.spOrders.filter(function(x){return x.cat==="cho-dong";}).length+" đơn chờ Kho đóng","amber"),
    search:"Tìm mã đơn sàn, sản phẩm, trạng thái…",
    filters:[["all","Tất cả"],["cho-dong","Chờ Kho đóng"],["dang-dong","Đang đóng"],
             ["dang-giao","Đang giao"],["da-giao","Đã giao"]],
    empty:"Chưa có đơn Shopee nào ở bộ lọc này",
    table:dtTable("Bảng đơn Shopee",
      [["Đơn Shopee","dt-left"],["Giá trị đơn"],["Đối tác giao","dt-left"],
       ["Hạn đóng / giao","dt-left"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      nbFoot("đơn",state.spOrders.length,"Đơn sàn → Kho đóng → đối tác sàn giao, Vận đơn chỉ ngoại lệ",
        nbTotalCell("Giá trị đơn","value","money",fmtMoney(ktSum(state.spOrders,"value")))
        +dtCell("Đối tác giao","—","dt-left")+dtCell("Hạn đóng / giao","—","dt-left"))),
    detail:cur?ktDetailPanel(cur.code+" · "+cur.prod,cur.st,[
      ["Giá trị đơn",fmtMoney(cur.value)],["Trạng thái",cur.st],
      ["Hạn đóng / giao",cur.due],
      ["Luồng xử lí","Shopee nhận đơn → Kho đóng hàng → đối tác sàn lấy giao"],
      ["Vận đơn","Chỉ theo dõi ngoại lệ, không gán ship nhà cho đơn sàn"],
      ["Tiền sàn","Thu ngân/Kế toán đối soát phí sàn, phí vận chuyển và hoàn hủy theo đợt"]]):""
  });
};
CUSTOM.spBatches=function(){
  var screen="ban-giao-kho-san", open=state.ktOpen[screen];
  var rows=state.spBatches.map(function(x){
    return nbRow(screen,x.id,x.cat,x.name+" "+x.kho+" "+x.partner+" "+x.st,
      dtNameCell("Đợt đóng hàng",x.name,x.partner)
      +'<td class="dt-num" data-label="Số đơn">'+x.orders+' đơn</td>'
      +dtCell("Kho phụ trách",esc(x.kho),"dt-left")
      +dtCell("Bàn giao",esc(x.partner),"dt-left dt-wrap")
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center"),
      nbDetailAct(screen,x.id),
      'data-orders="'+x.orders+'"');
  }).join("");
  var cur=state.spBatches.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"box",tone:"orange",title:"Bàn giao đối tác · 15/12/2026",
    headPill:pill("Vận đơn chỉ ngoại lệ","grey"),
    search:"Tìm đợt đóng, tên tài khoản Kho…",
    filters:[["all","Tất cả"],["cho","Chờ Kho đóng"],["dang-lam","Kho đang đóng"],["xong","Đã bàn giao"]],
    empty:"Chưa có đợt đóng hàng nào",
    table:dtTable("Bảng bàn giao Kho và đối tác sàn",
      [["Đợt đóng hàng","dt-left"],["Số đơn"],["Kho phụ trách","dt-left"],
       ["Bàn giao","dt-left"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      nbFoot("đợt",state.spBatches.length,"Kho đóng xong bàn giao thẳng đối tác sàn",
        nbTotalCell("Số đơn","orders","don",ktSum(state.spBatches,"orders")+" đơn")
        +dtCell("Kho phụ trách","—","dt-left")+dtCell("Bàn giao","—","dt-left"))),
    detail:cur?ktDetailPanel(cur.name,cur.st,[
      ["Số đơn",cur.orders+" đơn"],["Kho phụ trách",cur.kho],
      ["Bàn giao",cur.partner],["Trạng thái",cur.st],
      ["Ngoại lệ","Đơn kẹt hoặc đối tác không lấy hàng thì báo Vận đơn theo dõi ngoại lệ"]]):""
  });
};
CUSTOM.spReturns=function(){
  var screen="hoan-huy-san", open=state.ktOpen[screen];
  var rows=state.spReturns.map(function(x){
    var extra=x.cat!=="xong"?[["Đánh dấu đã xử lí","sp-return-done",x.id,"primary","check"]]:[];
    return nbRow(screen,x.id,x.cat,x.code+" "+x.prod+" "+x.reason+" "+x.st,
      dtNameCell("Đơn hoàn / hủy",x.code,x.prod)
      +ktMoneyCell("Giá trị đơn",x.value)
      +dtCell("Lý do",esc(x.reason),"dt-left dt-wrap")
      +dtCell("Hàng hoàn",esc(x.goods),"dt-left dt-wrap")
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center"),
      nbDetailAct(screen,x.id,extra),
      'data-value="'+x.value+'"');
  }).join("");
  var cur=state.spReturns.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"refresh",tone:"orange",title:"Hoàn / hủy đơn sàn",
    headPill:pill(state.spReturns.filter(function(x){return x.cat!=="xong";}).length+" đơn chờ xử lí","amber"),
    search:"Tìm mã đơn sàn, sản phẩm, lý do hoàn hủy…",
    filters:[["all","Tất cả"],["cho","Chờ xử lí"],["dang-xu-li","Đang xử lí"],["xong","Đã xử lí"]],
    empty:"Chưa có đơn hoàn / hủy nào ở bộ lọc này",
    table:dtTable("Bảng hoàn hủy đơn sàn",
      [["Đơn hoàn / hủy","dt-left"],["Giá trị đơn"],["Lý do","dt-left"],
       ["Hàng hoàn","dt-left"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      nbFoot("đơn",state.spReturns.length,"Hàng hoàn qua Kho kiểm lại, tiền hoàn đối soát Thu ngân/Kế toán",
        nbTotalCell("Giá trị đơn","value","money",fmtMoney(ktSum(state.spReturns,"value")))
        +dtCell("Lý do","—","dt-left")+dtCell("Hàng hoàn","—","dt-left"))),
    detail:cur?ktDetailPanel(cur.code+" · "+cur.prod,cur.st,[
      ["Giá trị đơn",fmtMoney(cur.value)],["Lý do",cur.reason],
      ["Hàng hoàn",cur.goods],["Trạng thái",cur.st],
      ["Việc cần làm",cur.cat==="xong"?"Đã xong, tiền hoàn đã vào đối soát đợt"
        :"Kho kiểm hàng hoàn, Thu ngân/Kế toán đối soát tiền hoàn và phí phát sinh"]]):""
  });
};
CUSTOM.spRecon=function(){
  var screen="doi-soat-san", open=state.ktOpen[screen];
  var rev=ktSum(state.spRecon,"rev"), fee=ktSum(state.spRecon,"fee"),
      shipFee=ktSum(state.spRecon,"shipFee"), returns=ktSum(state.spRecon,"returns"),
      expected=state.spRecon.reduce(function(s,x){return s+spExpected(x);},0),
      real=ktSum(state.spRecon,"real");
  var rows=state.spRecon.map(function(x){
    var exp=spExpected(x), diff=x.real?x.real-exp:0;
    return nbRow(screen,x.id,x.cat,x.day+" tiền sàn "+x.st,
      dtNameCell("Đợt đối soát",x.day,x.id==="ds15"?"Hôm nay · chưa tới đợt về tiền":"Đối soát tiền sàn theo đợt")
      +ktMoneyCell("Doanh thu sàn",x.rev)
      +ktMoneyCell("Phí sàn",x.fee)
      +ktMoneyCell("Phí ship",x.shipFee)
      +ktMoneyCell("Hoàn / hủy",x.returns)
      +ktMoneyCell("Tiền cần về",exp)
      +ktMoneyCell("Tiền thực về",x.real)
      +'<td class="dt-num" data-label="Chênh lệch">'
      +(diff?'<span class="kt-num-neg">'+esc(ktSigned(diff))+'</span>':"—")+'</td>'
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center"),
      nbDetailAct(screen,x.id),
      'data-rev="'+x.rev+'" data-fee="'+x.fee+'" data-shipfee="'+x.shipFee
      +'" data-returns="'+x.returns+'" data-expected="'+exp+'" data-real="'+x.real
      +'" data-diff="'+diff+'"');
  }).join("");
  var cur=state.spRecon.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"money",tone:"green",title:"Đối soát tiền sàn · 11–15/12/2026",
    headPill:pill("Thu ngân / Kế toán đối soát","grey"),
    search:"Tìm theo ngày đối soát…",
    filters:[["all","Tất cả"],["khop","Đã khớp"],["lech","Còn lệch"],["cho","Chưa về tiền"]],
    empty:"Chưa có đợt đối soát nào",
    table:dtTable("Bảng đối soát tiền sàn Shopee",
      [["Đợt đối soát","dt-left"],["Doanh thu sàn"],["Phí sàn"],["Phí ship"],
       ["Hoàn / hủy"],["Tiền cần về"],["Tiền thực về"],["Chênh lệch"],
       ["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      nbFoot("đợt",state.spRecon.length,"Tiền cần về = doanh thu sàn − phí sàn − phí vận chuyển − hoàn hủy",
        nbTotalCell("Doanh thu sàn","rev","money",fmtMoney(rev))
        +nbTotalCell("Phí sàn","fee","money",fmtMoney(fee))
        +nbTotalCell("Phí ship","shipfee","money",fmtMoney(shipFee))
        +nbTotalCell("Hoàn / hủy","returns","money",fmtMoney(returns))
        +nbTotalCell("Tiền cần về","expected","money",fmtMoney(expected))
        +nbTotalCell("Tiền thực về","real","money",fmtMoney(real))
        +nbTotalCell("Chênh lệch","diff","money",fmtMoney(real-(expected-spExpected(state.spRecon[0])))))),
    detail:cur?ktDetailPanel("Tiền sàn đợt "+cur.day,cur.st,[
      ["Doanh thu sàn",fmtMoney(cur.rev)],["Phí sàn",fmtMoney(cur.fee)],
      ["Phí ship sàn",fmtMoney(cur.shipFee)],
      ["Hoàn / hủy",fmtMoney(cur.returns)],
      ["Tiền cần về",fmtMoney(spExpected(cur))],
      ["Tiền thực về",cur.real?fmtMoney(cur.real):"Chưa tới đợt về tiền"],
      ["Chênh lệch",cur.real?ktSigned(cur.real-spExpected(cur)):"—"],
      ["Người đối soát","Thu ngân trực ca và Bùi Linh (Kế toán)"]]):""
  });
};

/* ----- Đăng ký màn 3 bộ phận mới ----- */
