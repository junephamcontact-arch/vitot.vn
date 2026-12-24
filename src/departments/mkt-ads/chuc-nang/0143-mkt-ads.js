"use strict";
CUSTOM.qtImprovements=function(){
  var screen="cai-tien", open=state.ktOpen[screen];
  var rows=state.qtImprovements.map(function(x){
    var extra=x.prog<100?[["Cập nhật tiến độ","qt-improve",x.id,"primary","refresh"]]:[];
    return nbRow(screen,x.id,x.cat,
      x.title+" "+x.dept+" "+x.stage+" "+x.owner,
      dtNameCell("Cải tiến",x.title,x.dept)
      +dtCell("Giai đoạn",pill(x.stage,x.tone),"dt-center")
      +dtCell("Người làm",esc(x.owner),"dt-left")
      +dtCell("Hạn",esc(x.due),"dt-center")
      +dtCell("Tiến độ",x.prog+"%"+dtProg(x.prog),"dt-num"),
      nbDetailAct(screen,x.id,extra));
  }).join("");
  var cur=state.qtImprovements.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"refresh",tone:"green",title:"Cải tiến đang làm",
    headPill:pill("Việc lớn chờ Giám đốc duyệt","grey"),
    search:"Tìm cải tiến, bộ phận, người làm…",
    filters:[["all","Tất cả"],["dang-lam","Đang làm"],["cho-duyet","Chờ kiểm tra / duyệt"],["de-xuat","Đề xuất"]],
    empty:"Chưa có cải tiến nào ở bộ lọc này",
    table:dtTable("Bảng cải tiến đang làm",
      [["Cải tiến","dt-left"],["Giai đoạn","dt-center"],["Người làm","dt-left"],
       ["Hạn","dt-center"],["Tiến độ"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("cải tiến",state.qtImprovements.length,"Cải tiến kèm số liệu trước và sau khi áp dụng")
      +dtCell("Giai đoạn","—","dt-center")+dtCell("Người làm","—","dt-left")
      +dtCell("Hạn","—","dt-center")+dtCell("Tiến độ","—")
      +dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel(cur.title,cur.stage,[
      ["Bộ phận hưởng lợi",cur.dept],["Giai đoạn",cur.stage],
      ["Người làm",cur.owner],["Hạn",cur.due],["Tiến độ",cur.prog+"%"],
      ["Báo cáo","Giám đốc vận hành duyệt việc lớn, June kiểm tra trước khi dựng app thật"]]):""
  });
};

/* ================= MKT ADS ================= */
state.mktCampaigns=[
  {id:"fb-cua",name:"Cua thịt Y8",channel:"Facebook Ads",spend:2400000,lead:86,orders:31,rev:18600000,st:"Đang chạy",tone:"green",cat:"chay"},
  {id:"tt-bao-ngu",name:"Bào ngư sống",channel:"TikTok Ads",spend:1650000,lead:54,orders:17,rev:11900000,st:"Đang chạy",tone:"green",cat:"chay"},
  {id:"fb-ghe",name:"Ghẹ xanh",channel:"Facebook Ads",spend:980000,lead:38,orders:11,rev:5500000,st:"Đang chạy",tone:"green",cat:"chay"},
  {id:"fb-tom",name:"Tôm sú",channel:"Facebook Ads",spend:720000,lead:29,orders:6,rev:2700000,st:"Tỉ lệ chốt thấp",tone:"amber",cat:"chu-y"}
];
state.mktLeads=[
  {id:"l-linh",sale:"Vũ Thùy Linh",lead:32,contacted:29,orders:11,rev:6600000},
  {id:"l-tam",sale:"Lê Thị Tâm",lead:30,contacted:29,orders:12,rev:7200000},
  {id:"l-bich",sale:"Giang Ngọc Bích",lead:28,contacted:26,orders:9,rev:5400000},
  {id:"l-truc",sale:"Nguyễn Thị Thanh Trúc",lead:26,contacted:22,orders:8,rev:4800000},
  {id:"l-quynh",sale:"Hoàng Thị Quỳnh",lead:24,contacted:19,orders:7,rev:4200000},
  {id:"l-phuong",sale:"Nguyễn Thị Mai Phương",lead:20,contacted:17,orders:6,rev:3600000},
  {id:"l-kim",sale:"Hà Thị Kim",lead:18,contacted:16,orders:5,rev:3000000},
  {id:"l-truc-linh",sale:"Bùi Ngọc Trúc Linh",lead:15,contacted:13,orders:4,rev:2400000},
  {id:"l-vien",sale:"Mai Thị Viện",lead:14,contacted:12,orders:3,rev:1500000}
];
state.mktChannels=[
  {id:"fb",channel:"Facebook Ads",budget:4500000,spend:4100000,lead:153,orders:48,rev:26800000,st:"Sắp chạm trần",tone:"amber",cat:"chu-y"},
  {id:"tt",channel:"TikTok Ads",budget:2000000,spend:1650000,lead:54,orders:17,rev:11900000,st:"Trong ngân sách",tone:"green",cat:"chay"}
];
state.mktDaily=[
  {id:"d15",day:"15/12/2026",spend:5750000,lead:207,orders:65,rev:38700000},
  {id:"d14",day:"14/12/2026",spend:5420000,lead:196,orders:61,rev:36500000},
  {id:"d13",day:"13/12/2026",spend:5180000,lead:188,orders:57,rev:34100000},
  {id:"d12",day:"12/12/2026",spend:4960000,lead:174,orders:52,rev:31200000},
  {id:"d11",day:"11/12/2026",spend:4730000,lead:165,orders:48,rev:28700000},
  {id:"d10",day:"10/12/2026",spend:4510000,lead:158,orders:45,rev:26900000},
  {id:"d09",day:"09/12/2026",spend:4280000,lead:149,orders:42,rev:25100000}
];
function mktTotals(){
  return {spend:ktSum(state.mktCampaigns,"spend"),lead:ktSum(state.mktCampaigns,"lead"),
    orders:ktSum(state.mktCampaigns,"orders"),rev:ktSum(state.mktCampaigns,"rev")};
}
CUSTOM.mktHome=function(){
  var t=mktTotals();
  var uncontacted=state.mktLeads.reduce(function(s,x){return s+(x.lead-x.contacted);},0);
  var h=ktKpis([
    ["money","Chi phí quảng cáo",nbMoney(t.spend),
      "Ngân sách ngày "+fmtMoney(ktSum(state.mktChannels,"budget")),"",""],
    ["users","Lead",t.lead+" <small>lead</small>",
      uncontacted+" lead Sale chưa liên hệ",uncontacted?"warn":"",""],
    ["receipt","Đơn chốt từ lead",t.orders+" <small>đơn</small>",
      "Doanh thu từ lead "+fmtMoney(t.rev),"",""],
    ["target","Tỉ lệ chốt",nbPct(t.orders,t.lead),
      t.orders+" đơn / "+t.lead+" lead · khép vòng với Sale","",""],
    ["chart","Chi phí / đơn chốt",nbMoney(Math.round(t.spend/t.orders)),
      "Doanh thu / chi phí quảng cáo "+dtDec(t.rev/t.spend)+" lần","",""]
  ]);
  h+=ktAttention([
    [uncontacted+" lead Sale chưa liên hệ trong ca",
     "Hoàng Thị Quỳnh còn 5 lead · Nguyễn Thị Thanh Trúc còn 4 lead",
     "lead-ban-giao","Lead bàn giao"],
    ["Chiến dịch Tôm sú tỉ lệ chốt thấp",
     "29 lead chốt 6 đơn (20,7%) · chi phí 120.000đ/đơn",
     "chien-dich","Xem chiến dịch"],
    ["Facebook Ads sắp chạm trần ngân sách ngày",
     "Đã chi 4.100.000đ / 4.500.000đ · còn 400.000đ",
     "chi-phi-quang-cao","Chi phí quảng cáo"]
  ]);
  h+='<div class="bento">'
    +nbPanelRows("route","green","Khép vòng MKT Ads ↔ Sale","lead-ban-giao",[
      ["Lead MKT Ads bàn giao",t.lead+" lead"],
      ["Sale đã liên hệ",(t.lead-uncontacted)+" lead"],
      ["Đơn Sale chốt",t.orders+" đơn"],
      ["Doanh thu từ lead",fmtMoney(t.rev)]])
    +nbPanelRows("target","blue","Chiến dịch hôm nay","chien-dich",
      state.mktCampaigns.map(function(x){
        return [x.channel+" · "+x.name,nbPct(x.orders,x.lead)+" chốt"]; }))
    +'</div>';
  return h;
};
CUSTOM.mktCampaigns=function(){
  var screen="chien-dich", open=state.ktOpen[screen], t=mktTotals();
  var rows=state.mktCampaigns.map(function(x){
    return nbRow(screen,x.id,x.cat,
      x.name+" "+x.channel+" "+x.st,
      dtNameCell("Chiến dịch",x.name,x.channel)
      +ktMoneyCell("Chi phí",x.spend)
      +'<td class="dt-num" data-label="Lead">'+x.lead+' lead</td>'
      +'<td class="dt-num" data-label="Đơn chốt">'+x.orders+' đơn</td>'
      +dtCell("Tỉ lệ chốt",nbPct(x.orders,x.lead))
      +ktMoneyCell("Doanh thu",x.rev)
      +ktMoneyCell("Chi phí / đơn",Math.round(x.spend/x.orders))
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center"),
      nbDetailAct(screen,x.id),
      'data-spend="'+x.spend+'" data-lead="'+x.lead+'" data-orders="'+x.orders+'" data-rev="'+x.rev+'"');
  }).join("");
  var cur=state.mktCampaigns.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"target",tone:"green",title:"Chiến dịch quảng cáo · 15/12/2026",
    headPill:pill("Tỉ lệ chốt chung "+nbPct(t.orders,t.lead),"green"),
    search:"Tìm chiến dịch, kênh quảng cáo…",
    filters:[["all","Tất cả"],["chay","Đang chạy"],["chu-y","Cần chú ý"]],
    empty:"Chưa có chiến dịch nào",
    table:dtTable("Bảng chiến dịch quảng cáo",
      [["Chiến dịch","dt-left"],["Chi phí"],["Lead"],["Đơn chốt"],["Tỉ lệ chốt"],
       ["Doanh thu"],["Chi phí / đơn"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      nbFoot("chiến dịch",state.mktCampaigns.length,"Đơn chốt và doanh thu do Sale báo lại theo nguồn lead",
        nbTotalCell("Chi phí","spend","money",fmtMoney(t.spend))
        +nbTotalCell("Lead","lead","don",t.lead+" lead")
        +nbTotalCell("Đơn chốt","orders","don",t.orders+" đơn")
        +dtCell("Tỉ lệ chốt",nbPct(t.orders,t.lead))
        +nbTotalCell("Doanh thu","rev","money",fmtMoney(t.rev))
        +dtCell("Chi phí / đơn",fmtMoney(Math.round(t.spend/t.orders))))),
    detail:cur?ktDetailPanel(cur.channel+" · "+cur.name,cur.st,[
      ["Chi phí hôm nay",fmtMoney(cur.spend)],
      ["Lead bàn giao Sale",cur.lead+" lead"],
      ["Đơn Sale chốt",cur.orders+" đơn · tỉ lệ chốt "+nbPct(cur.orders,cur.lead)],
      ["Doanh thu từ lead",fmtMoney(cur.rev)],
      ["Chi phí / đơn chốt",fmtMoney(Math.round(cur.spend/cur.orders))],
      ["Việc cần làm",cur.cat==="chu-y"?"Giảm ngân sách hoặc đổi nội dung, theo dõi tỉ lệ chốt ngày mai":"Giữ ngân sách, theo dõi lead chưa liên hệ của Sale"]]):""
  });
};
CUSTOM.mktLeads=function(){
  var screen="lead-ban-giao", open=state.ktOpen[screen];
  var lead=ktSum(state.mktLeads,"lead"), contacted=ktSum(state.mktLeads,"contacted"),
      orders=ktSum(state.mktLeads,"orders"), rev=ktSum(state.mktLeads,"rev");
  var rows=state.mktLeads.map(function(x){
    var wait=x.lead-x.contacted;
    return nbRow(screen,x.id,wait?"chua-lien-he":"da-lien-he",
      x.sale+" lead "+x.lead+" chốt "+x.orders,
      dtNameCell("Sale nhận lead",x.sale,"Lead từ MKT Ads hôm nay")
      +'<td class="dt-num" data-label="Lead nhận">'+x.lead+' lead</td>'
      +'<td class="dt-num" data-label="Đã liên hệ">'+x.contacted+' lead</td>'
      +'<td class="dt-num" data-label="Chưa liên hệ">'+(wait?'<span class="kt-num-neg">'+wait+' lead</span>':"—")+'</td>'
      +'<td class="dt-num" data-label="Đơn chốt">'+x.orders+' đơn</td>'
      +dtCell("Tỉ lệ chốt",nbPct(x.orders,x.lead))
      +ktMoneyCell("Doanh thu",x.rev)
      +dtCell("Trạng thái",pill(wait?"Còn lead chưa liên hệ":"Đã liên hệ hết",wait?"amber":"green"),"dt-center"),
      nbDetailAct(screen,x.id,wait?[["Nhắc Sale liên hệ","mkt-remind",x.id,"primary","flag"]]:[]),
      'data-lead="'+x.lead+'" data-contacted="'+x.contacted+'" data-wait="'+wait
      +'" data-orders="'+x.orders+'" data-rev="'+x.rev+'"');
  }).join("");
  var cur=state.mktLeads.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"users",tone:"blue",title:"Lead bàn giao Sale · 15/12/2026",
    headPill:pill((lead-contacted)+" lead chưa liên hệ","amber"),
    search:"Tìm Sale…",
    filters:[["all","Tất cả"],["chua-lien-he","Còn lead chưa liên hệ"],["da-lien-he","Đã liên hệ hết"]],
    empty:"Chưa có Sale nào nhận lead",
    table:dtTable("Bảng lead bàn giao theo Sale",
      [["Sale nhận lead","dt-left"],["Lead nhận"],["Đã liên hệ"],["Chưa liên hệ"],
       ["Đơn chốt"],["Tỉ lệ chốt"],["Doanh thu"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      nbFoot("Sale",state.mktLeads.length,"Kết quả chốt quay về MKT Ads để tính hiệu quả quảng cáo",
        nbTotalCell("Lead nhận","lead","don",lead+" lead")
        +nbTotalCell("Đã liên hệ","contacted","don",contacted+" lead")
        +nbTotalCell("Chưa liên hệ","wait","don",(lead-contacted)+" lead")
        +nbTotalCell("Đơn chốt","orders","don",orders+" đơn")
        +dtCell("Tỉ lệ chốt",nbPct(orders,lead))
        +nbTotalCell("Doanh thu","rev","money",fmtMoney(rev)))),
    detail:cur?ktDetailPanel("Lead của "+cur.sale,nbPct(cur.orders,cur.lead)+" chốt",[
      ["Lead nhận",cur.lead+" lead"],["Đã liên hệ",cur.contacted+" lead"],
      ["Chưa liên hệ",(cur.lead-cur.contacted)+" lead"],
      ["Đơn chốt",cur.orders+" đơn"],["Doanh thu",fmtMoney(cur.rev)],
      ["Khép vòng","Sale báo kết quả từng lead, MKT Ads tính tỉ lệ chốt theo nguồn chiến dịch"]]):""
  });
};
CUSTOM.mktChannels=function(){
  var screen="chi-phi-quang-cao", open=state.ktOpen[screen];
  var budget=ktSum(state.mktChannels,"budget"), spend=ktSum(state.mktChannels,"spend"),
      lead=ktSum(state.mktChannels,"lead"), orders=ktSum(state.mktChannels,"orders"),
      rev=ktSum(state.mktChannels,"rev");
  var rows=state.mktChannels.map(function(x){
    return nbRow(screen,x.id,x.cat,x.channel+" "+x.st,
      dtNameCell("Quảng cáo",x.channel,"Ngân sách ngày "+fmtMoney(x.budget))
      +ktMoneyCell("Ngân sách",x.budget)
      +ktMoneyCell("Đã chi",x.spend)
      +ktMoneyCell("Còn lại",x.budget-x.spend)
      +'<td class="dt-num" data-label="Lead / đơn">'+x.lead+' lead · '+x.orders+' đơn</td>'
      +ktMoneyCell("Doanh thu từ lead",x.rev)
      +dtCell("Chi phí / doanh thu",nbPct(x.spend,x.rev))
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center"),
      nbDetailAct(screen,x.id),
      'data-budget="'+x.budget+'" data-spend="'+x.spend+'" data-left="'+(x.budget-x.spend)
      +'" data-rev="'+x.rev+'"');
  }).join("");
  var cur=state.mktChannels.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"money",tone:"green",title:"Chi phí quảng cáo theo kênh · 15/12/2026",
    headPill:pill("Đã chi "+fmtMoney(spend),"grey"),
    search:"Tìm kênh quảng cáo…",
    filters:[["all","Tất cả"],["chay","Trong ngân sách"],["chu-y","Sắp chạm trần"]],
    empty:"Chưa có kênh quảng cáo nào",
    table:dtTable("Bảng chi phí quảng cáo theo kênh",
      [["Quảng cáo","dt-left"],["Ngân sách"],["Đã chi"],["Còn lại"],
       ["Lead / đơn"],["Doanh thu từ lead"],["Chi phí / doanh thu"],
       ["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      nbFoot("kênh",state.mktChannels.length,"Chi phí ghi theo kênh và chiến dịch trong ngày",
        nbTotalCell("Ngân sách","budget","money",fmtMoney(budget))
        +nbTotalCell("Đã chi","spend","money",fmtMoney(spend))
        +nbTotalCell("Còn lại","left","money",fmtMoney(budget-spend))
        +dtCell("Lead / đơn",lead+" lead · "+orders+" đơn")
        +nbTotalCell("Doanh thu từ lead","rev","money",fmtMoney(rev))
        +dtCell("Chi phí / doanh thu",nbPct(spend,rev)))),
    detail:cur?ktDetailPanel(cur.channel,cur.st,[
      ["Ngân sách ngày",fmtMoney(cur.budget)],["Đã chi",fmtMoney(cur.spend)],
      ["Còn lại",fmtMoney(cur.budget-cur.spend)],
      ["Lead / đơn chốt",cur.lead+" lead · "+cur.orders+" đơn · tỉ lệ chốt "+nbPct(cur.orders,cur.lead)],
      ["Doanh thu từ lead",fmtMoney(cur.rev)],
      ["Chi phí / doanh thu",nbPct(cur.spend,cur.rev)]]):""
  });
};
