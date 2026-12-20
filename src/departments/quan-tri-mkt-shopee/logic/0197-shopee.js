"use strict";
var DATA_SHEETS=[
  ["Báo cáo Sale","Sale nộp/sửa báo cáo ngày",1840,312,"21:02"],
  ["Lịch & chấm công","Đăng kí lịch, vào/ra ca",1265,428,"21:04"],
  ["Kho nhập xuất","Phiếu nhập/xuất/kiểm/chế biến",642,218,"20:58"],
  ["Đối soát COD","COD ship nộp, phí ship",518,164,"21:01"],
  ["Danh mục sản phẩm","Đọc danh mục chuẩn cho Kho/Sale",2310,12,"21:05"],
  ["Nhật ký thao tác","Ghi nhật ký, đăng nhập",96,874,"21:05"],
  ["Chương trình Sale","Đọc chương trình gửi khách",388,24,"20:47"]
];
var DATA_CALLS=[
  ["POS Pancake","Đơn, tồn, danh mục sản phẩm",3420,486,"Đơn Chờ chuyển hàng + tồn kho"],
  ["Neon · Sale","Báo cáo, KPI, lịch Sale",2180,640,"Bảng báo cáo Sale đọc lặp"],
  ["Neon · Kho","Phiếu kho, tồn, cân hàng",1540,520,"Ảnh phiếu + lịch sử tồn"],
  ["Neon · Ship–Vận đơn","Đơn giữ, COD, đối soát",3960,1180,"Hồ đơn quét/giữ cập nhật 60 giây"],
  ["Neon · Nhân viên","Nhân sự, chấm công, phân quyền",1720,590,"Chấm công + vị trí trong ca"],
  ["Google Sheets","Gương báo cáo, danh mục, nhật ký",7059,2032,"Danh mục sản phẩm đọc nhiều nhất"],
  ["Google Drive","Ảnh bill, ảnh cân, sao lưu đêm",214,168,"Ảnh bill lưu 7 ngày"]
];
function dataFactor(){ return state.dataPeriod==="week"?6.4:state.dataPeriod==="month"?17.5:1; }
function dataNum(n){ return Math.round(n*dataFactor()).toLocaleString("vi-VN"); }
CUSTOM.dataConn=function(){
  if(isDirector()){
    return '<div class="panel"><div class="panel-head"><span class="chip blue">'+ic("globe")
      +'</span><h3>Trạng thái kết nối</h3></div><div class="rows">'
      +state.connections.map(function(c){
        return rowHTML({t:c.name,s:c.dept+" · kiểm tra gần nhất "+c.last,badge:[connStatus(c)==="run"?"Đang chạy":connStatus(c)==="wait"?"Đang chờ":"Lỗi kết nối",connStatus(c)==="run"?"green":connStatus(c)==="wait"?"amber":"red"],acts:[]});
      }).join("")+'</div><p class="report-note">Chi tiết lượt gọi, hạn mức và khóa kết nối chỉ Admin thấy đầy đủ.</p></div>';
  }
  var f=dataFactor();
  var sheetsTotal=DATA_SHEETS.reduce(function(a,x){return a+x[2]+x[3];},0);
  var callsTotal=DATA_CALLS.reduce(function(a,x){return a+x[2]+x[3];},0);
  var neon=state.connections.filter(function(c){return c.type==="Cơ sở dữ liệu Neon";});
  var transfer=neon.reduce(function(a,c){return a+(c.quota[0]?c.quota[0].used:0);},0);
  var bad=state.connections.filter(function(c){return connStatus(c)!=="run";});
  var kpis=[
    ["chart","Tổng truyền Neon","479,47 <small>MB</small>","Neon Console 08:14 18/12 · kỳ từ 03/12",""],
    ["box","Neon tốn nhất","Kho 243,17 <small>MB</small>","4,86% trần 5 GB","warn"],
    ["clock","Compute cao nhất","Ship 4,90<small>/100 giờ</small>","4,90% trần Free",""],
    ["file","Gọi Google Sheets","Chưa có số thật","Chờ bộ đếm bền theo ngày","warn"],
    ["alert","Kết nối lỗi",bad.length+" <small>cổng</small>",bad.map(function(c){return c.name;}).join(" · ")||"Không có",bad.length?"warn":""]
  ];
  var h='<div class="filter-row" role="group" aria-label="Kỳ xem dữ liệu">'
    +[["today","Hôm nay"],["week","7 ngày"],["month","Tháng này"]].map(function(x){
      return '<button type="button" class="fchip" data-act="data-period" data-arg="'+x[0]
        +'" aria-pressed="'+(state.dataPeriod===x[0])+'">'+x[1]+'</button>';}).join("")+'</div>';
  h+='<div class="kpi-grid admin-kpis">'+kpis.map(kpiHTML).join("")+'</div>';
  h+='<p class="report-note"><b>Cơ sở đếm:</b> mỗi request API tính 1 lượt gọi; truyền dữ liệu tính cả gửi + nhận; '
    +'hạn mức Free mỗi dự án Neon: truyền 5 GB/tháng, lưu 1 GB, compute 100 CU-hrs/tháng; cảnh báo vàng từ 70%, đỏ từ 90%. '
    +'Số Neon là số thật Neon Console 08:14 18/12/2026, lũy kế kỳ từ 03/12/2026, đặt lại 01/01, Neon có thể chậm tối đa 1 giờ. Số lần gọi Sheets/POS/Neon chưa có bộ đếm bền nên ghi Chưa có số thật — chờ bộ đếm bền, không hiển thị số ước lượng.</p>';
  /* Bảng nguồn dữ liệu */
  var srcRows=state.connections.map(function(c){
    var call=DATA_CALLS.filter(function(x){return x[0]===c.name||(c.id==="pos"&&x[0]==="POS Pancake")
      ||(c.id==="sheets"&&x[0]==="Google Sheets")||(c.id==="drive"&&x[0]==="Google Drive");})[0];
    var calls=c.id==="oracle"?"—":"Chưa có số thật";
    var usage=c.quota?("Truyền "+fmtQuotaNum(c.quota[0].used)+" MB/5 GB · lưu "+fmtQuotaNum(c.quota[2].used)+" MB/1 GB")
      :c.id==="oracle"?"Chưa chạy qua cổng này":"Không áp hạn mức Free";
    var open=state.dataOpen===c.id;
    return '<tr class="'+(open?"row-open":"")+'" data-search="'+esc(c.name+" "+c.dept+" "+c.note)+'">'
      +dtNameCell("Nguồn",c.name,c.type)
      +dtCell("Vai trò",esc(c.note),"dt-left dt-wrap")
      +dtCell("Trạng thái",connStatusPill(c),"dt-center")
      +dtCell("Lượt gọi",calls,"dt-num")
      +dtCell("Truyền / lưu",esc(usage),"dt-left dt-wrap")
      +dtCell("Kiểm tra cuối",esc(c.last),"dt-center")
      +dtActsCell([[open?"Thu gọn":"Chi tiết","data-open",c.id,open?"gray":"tinted",open?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  h+=dtPanel("globe","blue","Nguồn dữ liệu",pill("8 cổng","grey"),
    listSearchHTML("Tìm nguồn dữ liệu, bộ phận phục vụ…")
    +dtPagedWrap(dtTable("Bảng nguồn dữ liệu",
      [["Nguồn","dt-left"],["Vai trò","dt-left"],["Trạng thái","dt-center"],["Lượt gọi"],
       ["Truyền / lưu","dt-left"],["Kiểm tra cuối","dt-center"],["Thao tác"]],
      srcRows),"Chưa có nguồn nào"));
  var openC=state.connections.filter(function(c){return c.id===state.dataOpen;})[0];
  if(openC){
    var call2=DATA_CALLS.filter(function(x){return x[0]===openC.name||(openC.id==="pos"&&x[0]==="POS Pancake")
      ||(openC.id==="sheets"&&x[0]==="Google Sheets")||(openC.id==="drive"&&x[0]==="Google Drive");})[0];
    h+='<div class="panel detail-below"><div class="panel-head"><span class="chip green">'+ic("eye")
      +'</span><h3>Chi tiết '+esc(openC.name)+'</h3>'+connStatusPill(openC)+'</div>'
      +'<div class="d-row"><span>Phục vụ</span><b>'+esc(openC.dept)+'</b></div>'
      +'<div class="d-row"><span>Vai trò</span><b>'+esc(openC.note)+'</b></div>'
      +(call2?'<div class="d-row"><span>Lượt gọi</span><b>Chưa có số thật — chờ bộ đếm bền</b></div>'
        +'<div class="d-row"><span>Việc cần đếm</span><b>'+esc(call2[1])+'</b></div>':"")
      +(openC.quota?openC.quota.map(function(q){
          return '<div class="d-row"><span>'+esc(q.label)+'</span><b>'+fmtQuotaNum(q.used)+'/'+fmtQuotaNum(q.limit)
            +' '+esc(q.unit)+' · '+connQuotaPct(q)+'%</b></div>';}).join(""):"")
      +'<div class="d-row"><span>Kiểm tra cuối</span><b>'+esc(openC.last)+'</b></div>'
      +'<div class="d-row"><span>Khóa kết nối</span><b>'+esc(openC.masked||"•••• đã cấu hình")+'</b></div>'
      +'<div class="row-actions" style="margin-top:10px">'
      +actBtn(["Sửa kết nối","conn-edit",openC.id,"tinted","edit"],true)
      +actBtn(["Kiểm tra kết nối","settings-conn",openC.id,"gray","refresh"],true)
      +'</div></div>';
  }
  /* Hạn mức Neon */
  var neonRows=neon.map(function(c){
    function cell(q){
      var pct=connQuotaPct(q);
      return fmtQuotaNum(q.used)+'/'+fmtQuotaNum(q.limit)+' '+esc(q.unit)+' · '+pct+'%'
        +'<span class="data-bar"><i class="'+connTone(pct)+'" style="width:'+Math.min(pct,100)+'%"></i></span>';
    }
    var maxPct=connMaxPct(c);
    return '<tr data-search="'+esc(c.name)+'">'
      +dtNameCell("Dự án Neon",c.name,c.dept)
      +dtCell("Truyền / 5 GB",cell(c.quota[0]),"dt-left")
      +dtCell("Lưu / 1 GB",cell(c.quota[2]),"dt-left")
      +dtCell("Compute (CU-hrs)",cell(c.quota[1]),"dt-left")
      +dtCell("Cảnh báo",pill(maxPct>=90?"Đỏ · gần hết":maxPct>=70?"Vàng · sắp chạm":"Bình thường",
        maxPct>=90?"red":maxPct>=70?"amber":"green"),"dt-center")+'</tr>';
  }).join("");
  h+=dtPanel("chart","teal","Hạn mức Neon",pill("70% vàng · 90% đỏ","amber"),
    dtPagedWrap(dtTable("Bảng hạn mức Neon",
      [["Dự án Neon","dt-left"],["Truyền / 5 GB","dt-left"],["Lưu / 1 GB","dt-left"],
       ["Compute (CU-hrs)","dt-left"],["Cảnh báo","dt-center"]],neonRows),"Chưa có dự án Neon"));
  var DATA_SHEET_JOBS=[
    ["Sản phẩm mới cho Kho","Chỉ cập nhật khi có sản phẩm mới · tồn Kho tự quản lí sau mốc đầu kỳ"],
    ["Cầu tạm khẩn cấp","Ghi/đọc khi cơ sở dữ liệu chính gặp sự cố"],
    ["Lưu trữ Shopee 23:30","Đơn thành công, COD, phí vận chuyển, hủy/hoàn sau chốt cuối ngày"],
    ["Đọc/ghi khác","Các tab còn lại chưa tách việc"]
  ];
  var sheetRows=DATA_SHEET_JOBS.map(function(x){
    return '<tr data-search="'+esc(x[0]+" "+x[1])+'">'
      +dtNameCell("Gọi Sheets",x[0],x[1])
      +dtCell("Đọc","Chưa có số thật","dt-center")
      +dtCell("Ghi","Chưa có số thật","dt-center")
      +dtCell("Trạng thái",pill("Chờ bộ đếm bền","amber"),"dt-center")
      +'</tr>';
  }).join("");
  h+=dtPanel("file","green","Lượt gọi Google Sheets",pill("Chờ bộ đếm bền","amber"),
    '<p class="report-note">Chưa có số thật — chờ bộ đếm bền theo ngày (Asia/Bangkok). Bộ đếm hiện nằm trong bộ nhớ máy chủ, mất khi triển khai lại nên không dùng làm số chính thức.</p>'
    +dtPagedWrap(dtTable("Bảng lượt gọi Google Sheets theo việc",
      [["Gọi Sheets","dt-left"],["Đọc","dt-center"],["Ghi","dt-center"],["Trạng thái","dt-center"]],
      sheetRows),"Chưa có việc nào"));
  var DATA_CALL_JOBS=[
    ["POS · Lấy hồ đơn Ship","Đơn Chờ chuyển hàng/Đang đóng hàng cho Ship–Vận đơn"],
    ["POS · Ghi trạng thái/đối tác/phí","Ship xác nhận, Vận đơn điều phối ghi ngược POS"],
    ["POS · Đồng bộ danh mục","Sản phẩm/biến thể xuống app Kho"],
    ["POS · Đối soát","Đối chiếu đơn, COD, phí ship"],
    ["Neon · Sale","Báo cáo, KPI, lịch Sale"],
    ["Neon · Kho","Phiếu kho, tồn, cân hàng"],
    ["Neon · Ship–Vận đơn","Đơn giữ, COD, đối soát"],
    ["Neon · Nhân viên","Nhân sự, chấm công, phân quyền"],
    ["Google Drive","Ảnh bill, ảnh cân, sao lưu"]
  ];
  var callRows=DATA_CALL_JOBS.map(function(x){
    return '<tr data-search="'+esc(x[0]+" "+x[1])+'">'
      +dtNameCell("Hệ thống",x[0],x[1])
      +dtCell("Lượt gọi","Chưa có số thật","dt-center")
      +dtCell("Trạng thái",pill("Chờ bộ đếm bền","amber"),"dt-center")+'</tr>';
  }).join("");
  h+=dtPanel("route","orange","Lượt gọi theo việc",
    pill("Chờ bộ đếm bền","amber"),
    '<p class="report-note">Tốn truyền đã biết từ số Neon thật: Kho 243,17 MB cao nhất kỳ, Ship 153,28 MB. Lượt gọi từng việc chờ bộ đếm bền mới xếp hạng được.</p>'
    +dtPagedWrap(dtTable("Bảng lượt gọi hệ thống theo việc",
      [["Hệ thống","dt-left"],["Lượt gọi","dt-center"],["Trạng thái","dt-center"]],
      callRows),"Chưa có hệ thống nào"));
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
