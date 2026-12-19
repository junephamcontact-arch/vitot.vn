"use strict";
function nbPanelRows(icon,tone,title,go,rows){
  return '<div class="panel"><div class="panel-head"><span class="chip '+tone+'">'+ic(icon)
    +'</span><h3>'+esc(title)+'</h3><button type="button" class="link-btn" data-go="'+esc(go)+'">Xem '
    +ic("chev","xs")+'</button></div><div class="rows">'
    +rows.map(function(r){
      return '<div class="row"><div class="r-main"><span>'+esc(r[0])+'</span></div>'
        +'<div class="r-amt">'+esc(r[1])+'</div></div>'; }).join("")
    +'</div></div>';
}

/* ================= QUẢN TRỊ & TỐI ƯU HỆ THỐNG ================= */
state.qtBottlenecks=[
  {id:"bn-sale",flow:"Đơn hàng",route:"MKT Ads → Sale",wait:"17 đơn Mới tồn, 24 lead chưa liên hệ",since:"Lâu nhất từ 14/12",dept:"Sale",st:"Có điểm nghẽn",tone:"amber",
   detail:[["Việc đang chờ","17 đơn Mới tồn · 24 lead MKT Ads bàn giao chưa liên hệ"],["Giữ việc","Sale"],["Điểm kiểm soát","Đơn Mới tồn quá ca và lead chưa liên hệ hiện ở Cần chú ý của Sale"],["Ngoại lệ quay về","Lead kém chất lượng quay về MKT Ads đổi nguồn, không để Sale giữ lead không chốt được"],["Báo cáo","Giám đốc vận hành xem phần tồn cuối ngày"]]},
  {id:"bn-kho",flow:"Cân hàng & đóng hàng",route:"Sale / Shopee → Kho",wait:"3 phiếu cân chờ, 6 đơn Shopee chờ đóng",since:"Phiếu chờ lâu nhất 1 giờ 48 phút",dept:"Kho",st:"Có điểm nghẽn",tone:"amber",
   detail:[["Việc đang chờ","3 phiếu cân chờ cân · 6 đơn Shopee chờ Kho đóng"],["Giữ việc","Kho"],["Điểm kiểm soát","Phiếu chờ lâu nhất ở đầu danh sách, đơn sàn có hạn đóng riêng"],["Ngoại lệ quay về","Hết hàng quay về Sale báo khách hoặc Shopee hủy đơn sàn theo quy định sàn"],["Báo cáo","Quản trị & Tối ưu theo dõi thời gian chờ của Kho"]]},
  {id:"bn-vandon",flow:"Điều phối ship",route:"Kho → Vận đơn → Ship",wait:"Đơn Chờ chuyển hàng chưa gán ship",since:"Trong ca hôm nay",dept:"Vận đơn",st:"Đang khép",tone:"green",
   detail:[["Việc đang chờ","Đơn Chờ chuyển hàng chờ Vận đơn gán ship nhà"],["Giữ việc","Vận đơn"],["Điểm kiểm soát","Vận đơn chỉ điều phối ở CHỜ CHUYỂN HÀNG, không in đơn"],["Ngoại lệ quay về","Ship giao không được quay về Vận đơn điều phối lại"],["Báo cáo","Đơn chưa gán cuối ngày báo Giám đốc vận hành"]]},
  {id:"bn-cod",flow:"COD & đối soát tiền",route:"Ship → Thu ngân → Kế toán",wait:"COD còn thiếu 2.960.000đ của 2 ship",since:"Hạn bổ sung 22:00 hôm nay",dept:"Ship / Thu ngân",st:"Có điểm nghẽn",tone:"amber",
   detail:[["Việc đang chờ","Nguyễn Bá Dần thiếu 1.460.000đ · Nguyễn Xuân Hoàng thiếu 1.500.000đ"],["Giữ việc","Ship bổ sung, Thu ngân theo dõi, Kế toán đối soát"],["Điểm kiểm soát","COD nộp đủ 100% trước 22:00, phí ship trả riêng không trừ COD"],["Ngoại lệ quay về","Thiếu COD quay về đúng ship, không sửa số đối soát"],["Báo cáo","Kế toán báo cáo Giám đốc vận hành"]]},
  {id:"bn-shopee",flow:"Đơn sàn Shopee",route:"Shopee → Kho → Đối tác sàn",wait:"3 đơn hoàn / hủy, tiền sàn lệch 185.000đ",since:"Đợt đối soát 14/12",dept:"Shopee / Kế toán",st:"Có điểm nghẽn",tone:"amber",
   detail:[["Việc đang chờ","3 đơn hoàn / hủy chờ kiểm hàng và đối soát tiền"],["Giữ việc","Shopee xử lí đơn, Kho kiểm hàng hoàn, Thu ngân/Kế toán đối soát"],["Điểm kiểm soát","Phí sàn, phí vận chuyển và hoàn hủy khớp từng đợt mới chốt"],["Ngoại lệ quay về","Vận đơn chỉ theo dõi ngoại lệ, không gán ship nhà cho đơn sàn"],["Báo cáo","Quản trị & Tối ưu theo dõi tỉ lệ hoàn hủy của kênh sàn"]]},
  {id:"bn-hcns",flow:"Con người",route:"Nhân viên → HCNS → Giám đốc",wait:"3 đơn nghỉ chờ duyệt, 1 hợp đồng sắp hết hạn",since:"Hợp đồng hết hạn 31/12/2026",dept:"HCNS",st:"Đang khép",tone:"green",
   detail:[["Việc đang chờ","3 đơn nghỉ phép chờ duyệt · hợp đồng Hoàng Thị Quỳnh sắp hết hạn"],["Giữ việc","HCNS"],["Điểm kiểm soát","Lịch, chấm công và lương thưởng/phạt chốt theo kỳ"],["Ngoại lệ quay về","Thiếu chấm công quay về nhân viên giải trình, HCNS xử lí"],["Báo cáo","HCNS báo cáo Giám đốc vận hành"]]}
];
state.qtIssues=[
  {id:"vd1",code:"VD-001",title:"Đơn Mới tồn",dept:"Sale",level:"Cao",tone:"red",owner:"Sale trực ca",due:"15/12/2026",st:"Đang xử lí",cat:"dang-xu-li",
   detail:[["Mô tả","17 đơn Mới tồn, đơn lâu nhất từ 14/12"],["Ảnh hưởng","Khách chờ xác nhận, Kho chưa đóng được hàng"],["Việc cần làm","Sale xử lí hết đơn tồn trong ca, đơn hủy ghi rõ lý do"],["Người theo dõi","June · Quản trị & Tối ưu"]]},
  {id:"vd2",code:"VD-002",title:"COD ship nộp còn thiếu cuối ngày",dept:"Ship / Thu ngân",level:"Cao",tone:"red",owner:"Thu ngân trực ca",due:"15/12/2026 · 22:00",st:"Đang xử lí",cat:"dang-xu-li",
   detail:[["Mô tả","2 ship còn thiếu COD 2.960.000đ"],["Ảnh hưởng","Đối soát tiền ngày chưa chốt được"],["Việc cần làm","Ship bổ sung đủ trước 22:00, Kế toán đối soát lại"],["Người theo dõi","Kế toán"]]},
  {id:"vd3",code:"VD-003",title:"Tồn kho lệch sổ",dept:"Kho",level:"Trung bình",tone:"amber",owner:"Đoàn Thị Phương Mai",due:"16/12/2026",st:"Chờ giải trình",cat:"cho",
   detail:[["Mô tả","Cua thịt Y8 tồn sổ 42 kg, thực tế 41,5 kg"],["Ảnh hưởng","Chênh lệch chờ Kho giải trình trước khi chốt"],["Việc cần làm","Kho giải trình kèm phiếu kiểm, Kế toán xác nhận chốt"],["Người theo dõi","Kế toán"]]},
  {id:"vd4",code:"VD-004",title:"Lead chưa liên hệ",dept:"MKT Ads / Sale",level:"Trung bình",tone:"amber",owner:"MKT Ads trực ca",due:"15/12/2026",st:"Đang xử lí",cat:"dang-xu-li",
   detail:[["Mô tả","24 lead hôm nay chưa liên hệ"],["Ảnh hưởng","Tỉ lệ chốt giảm, chi phí quảng cáo lãng phí"],["Việc cần làm","Sale liên hệ hết lead trong ca, MKT Ads theo dõi kết quả"],["Người theo dõi","June · Quản trị & Tối ưu"]]},
  {id:"vd5",code:"VD-005",title:"Tiền sàn lệch",dept:"Shopee / Kế toán",level:"Trung bình",tone:"amber",owner:"Shopee trực ca",due:"16/12/2026",st:"Chờ đối soát",cat:"cho",
   detail:[["Mô tả","Đợt 14/12 còn lệch 185.000đ"],["Ảnh hưởng","Chưa chốt được tiền sàn đợt 14/12"],["Việc cần làm","Đối chiếu phí sàn, phí vận chuyển và hoàn hủy từng đơn"],["Người theo dõi","Thu ngân và Kế toán"]]},
  {id:"vd6",code:"VD-006",title:"Page Inbox lỗi",dept:"Sale / Hệ thống",level:"Thấp",tone:"grey",owner:"June",due:"17/12/2026",st:"Đang theo dõi",cat:"cho",
   detail:[["Mô tả","Page chính chưa đọc được tin qua kết nối Inbox"],["Ảnh hưởng","Giám sát Sale thiếu dấu vết tin nhắn của page này"],["Việc cần làm","Kiểm tra lại kết nối, không kết luận Sale không làm việc chỉ từ thiếu dấu vết"],["Người theo dõi","June · Quản trị & Tối ưu"]]}
];
state.qtConnections=[
  {id:"cn-pos",name:"Pancake POS",use:"Đơn hàng, sản phẩm, tồn POS",st:"Đang chạy",tone:"green",cat:"chay",checked:"15/12 · 20:34",todo:"Không có việc cần xử lí"},
  {id:"cn-inbox",name:"Pancake Inbox",use:"Tin nhắn khách theo page",st:"Cần chú ý",tone:"amber",cat:"chu-y",checked:"15/12 · 20:30",todo:"1 page chưa đọc được tin, kiểm tra kết nối"},
  {id:"cn-db-sale",name:"Dữ liệu Sale",use:"Báo cáo, lịch, chấm công Sale",st:"Đang chạy",tone:"green",cat:"chay",checked:"15/12 · 20:34",todo:"Không có việc cần xử lí"},
  {id:"cn-db-kho",name:"Dữ liệu Kho",use:"Phiếu nhập xuất, cân, chế biến",st:"Đang chạy",tone:"green",cat:"chay",checked:"15/12 · 20:34",todo:"Không có việc cần xử lí"},
  {id:"cn-db-ship",name:"Dữ liệu Ship – Vận đơn",use:"Giữ đơn, ảnh bill, COD",st:"Đang chạy",tone:"green",cat:"chay",checked:"15/12 · 20:34",todo:"Không có việc cần xử lí"},
  {id:"cn-db-nv",name:"Dữ liệu Nhân viên",use:"Nhân sự, PIN, lịch toàn bộ phận",st:"Đang chạy",tone:"green",cat:"chay",checked:"15/12 · 20:34",todo:"Không có việc cần xử lí"},
  {id:"cn-sheets",name:"Google Sheets gương",use:"Bản gương lưu trữ, đối chiếu",st:"Đang chạy",tone:"green",cat:"chay",checked:"15/12 · 19:00",todo:"Không có việc cần xử lí"},
  {id:"cn-drive",name:"Drive ảnh",use:"Ảnh bill, ảnh cân, ảnh phiếu",st:"Đang chạy",tone:"green",cat:"chay",checked:"15/12 · 20:20",todo:"Không có việc cần xử lí"}
];
state.qtImprovements=[
  {id:"ct1",title:"Thiết kế bộ phận",dept:"Toàn hệ thống",stage:"Chờ June kiểm tra",tone:"amber",cat:"cho-duyet",owner:"June",due:"17/12/2026",prog:90},
  {id:"ct2",title:"Khép vòng lead",dept:"MKT Ads / Sale",stage:"Đang làm",tone:"blue",cat:"dang-lam",owner:"MKT Ads trực ca",due:"20/12/2026",prog:60},
  {id:"ct3",title:"Đối soát tiền sàn",dept:"Shopee / Kế toán",stage:"Đang làm",tone:"blue",cat:"dang-lam",owner:"Shopee trực ca",due:"21/12/2026",prog:45},
  {id:"ct4",title:"Cảnh báo đơn tồn theo trạng thái",dept:"Sale / Kho / Vận đơn",stage:"Đề xuất",tone:"grey",cat:"de-xuat",owner:"June",due:"Chờ duyệt",prog:20},
  {id:"ct5",title:"Giảm hao hụt kho từ 9% xuống 5–6%",dept:"Kho",stage:"Đang làm",tone:"blue",cat:"dang-lam",owner:"Đoàn Thị Phương Mai",due:"31/12/2026",prog:55}
];
CUSTOM.qtHome=function(){
  var openIssues=state.qtIssues.filter(function(x){return x.cat!=="xong";});
  var high=openIssues.filter(function(x){return x.level==="Cao";});
  var bottlenecks=state.qtBottlenecks.filter(function(x){return x.st==="Có điểm nghẽn";});
  var connOk=state.qtConnections.filter(function(x){return x.cat==="chay";});
  var improving=state.qtImprovements.filter(function(x){return x.cat==="dang-lam";});
  var h=ktKpis([
    ["route","Luồng kín",(state.qtBottlenecks.length-bottlenecks.length)+" <small>/ "+state.qtBottlenecks.length+" luồng</small>",
      bottlenecks.length+" luồng có điểm nghẽn cần xử lí trong ngày",bottlenecks.length?"warn":"",""],
    ["alert","Vấn đề đang mở",openIssues.length+" <small>vấn đề</small>",
      high.length+" vấn đề mức cao · hạn chốt trong ngày",high.length?"warn":"",""],
    ["flag","Điểm nghẽn",bottlenecks.length+" <small>điểm</small>",
      bottlenecks.map(function(x){return x.dept;}).join(" · "),bottlenecks.length?"warn":"",""],
    ["globe","Kết nối đang chạy",connOk.length+" <small>/ "+state.qtConnections.length+"</small>",
      "1 kết nối cần chú ý: Pancake Inbox page chính","",""],
    ["refresh","Cải tiến đang làm",improving.length+" <small>việc</small>",
      "1 việc chờ June kiểm tra · báo cáo Giám đốc vận hành","",""]
  ]);
  h+=ktAttention([
    [high.length+" vấn đề mức cao chưa chốt",
     high.map(function(x){return x.code+" "+x.title;}).join(" · "),
     "van-de-he-thong","Xem vấn đề"],
    [bottlenecks.length+" điểm nghẽn trong luồng kín hôm nay",
     "Việc tắc rõ bộ phận giữ việc, ngoại lệ quay về đúng bộ phận",
     "luong-kin-diem-nghen","Xem điểm nghẽn"],
    ["Báo cáo Giám đốc vận hành cuối ngày",
     "Điểm nghẽn, vấn đề còn mở và cải tiến đang làm · Admin ngoài chuỗi",
     "cay-van-hanh","Cây vận hành"]
  ]);
  h+='<div class="bento">'
    +nbPanelRows("route","green","Điểm nghẽn theo bộ phận","luong-kin-diem-nghen",
      state.qtBottlenecks.map(function(x){return [x.flow+" · "+x.dept,x.st];}))
    +nbPanelRows("shield","blue","Báo cáo Giám đốc vận hành","van-de-he-thong",[
      ["Vấn đề mức cao còn mở",high.length+" vấn đề"],
      ["Luồng có điểm nghẽn",bottlenecks.length+" luồng"],
      ["Kết nối cần chú ý","1 kết nối"],
      ["Cải tiến chờ June kiểm tra","1 việc"]])
    +'</div>';
  return h;
};
CUSTOM.qtBottlenecks=function(){
  var screen="luong-kin-diem-nghen", open=state.ktOpen[screen];
  var rows=state.qtBottlenecks.map(function(x){
    return nbRow(screen,x.id,x.st==="Có điểm nghẽn"?"nghen":"khep",
      x.flow+" "+x.route+" "+x.wait+" "+x.dept+" "+x.st,
      dtNameCell("Luồng",x.flow,x.route)
      +dtCell("Việc đang chờ",esc(x.wait), "dt-left dt-wrap")
      +dtCell("Thời gian chờ",esc(x.since),"dt-left dt-wrap")
      +dtCell("Giữ việc",esc(x.dept),"dt-left")
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center"),
      nbDetailAct(screen,x.id));
  }).join("");
  var cur=state.qtBottlenecks.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"route",tone:"green",title:"Luồng kín · 15/12/2026",
    headPill:pill(state.qtBottlenecks.filter(function(x){return x.st==="Có điểm nghẽn";}).length+" điểm nghẽn","amber"),
    search:"Tìm luồng, bộ phận, việc đang chờ…",
    filters:[["all","Tất cả"],["nghen","Có điểm nghẽn"],["khep","Đang khép"]],
    empty:"Chưa có luồng nào",
    table:dtTable("Bảng luồng kín và điểm nghẽn",
      [["Luồng","dt-left"],["Việc đang chờ","dt-left"],["Thời gian chờ","dt-left"],
       ["Giữ việc","dt-left"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      nbFoot("luồng",state.qtBottlenecks.length,"Ngoại lệ quay về đúng bộ phận chịu trách nhiệm",
        dtCell("Việc đang chờ","—","dt-left")+dtCell("Thời gian chờ","—","dt-left")
        +dtCell("Giữ việc","—","dt-left"))),
    detail:cur?ktDetailPanel(cur.flow+" · "+cur.route,cur.st,cur.detail):""
  });
};
CUSTOM.qtIssues=function(){
  var screen="van-de-he-thong", open=state.ktOpen[screen];
  var rows=state.qtIssues.map(function(x){
    return nbRow(screen,x.id,x.cat,
      x.code+" "+x.title+" "+x.dept+" "+x.level+" "+x.owner+" "+x.st,
      dtNameCell("Vấn đề",x.code+" · "+x.title,x.dept)
      +dtCell("Mức độ",pill(x.level,x.tone),"dt-center")
      +dtCell("Phụ trách",esc(x.owner),"dt-left")
      +dtCell("Hạn chốt",esc(x.due),"dt-center")
      +dtCell("Trạng thái",pill(x.st,x.cat==="xong"?"green":x.cat==="cho"?"amber":"blue"),"dt-center"),
      nbDetailAct(screen,x.id));
  }).join("");
  var cur=state.qtIssues.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"alert",tone:"orange",title:"Vấn đề hệ thống",
    headPill:pill(state.qtIssues.filter(function(x){return x.cat!=="xong";}).length+" đang mở","amber"),
    search:"Tìm mã vấn đề, bộ phận, người phụ trách…",
    filters:[["all","Tất cả"],["dang-xu-li","Đang xử lí"],["cho","Chờ xử lí"],["xong","Đã xử lí"]],
    empty:"Chưa có vấn đề nào ở bộ lọc này",
    table:dtTable("Bảng vấn đề hệ thống",
      [["Vấn đề","dt-left"],["Mức độ","dt-center"],["Phụ trách","dt-left"],
       ["Hạn chốt","dt-center"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      nbFoot("vấn đề",state.qtIssues.length,"Xử lí xong ghi kết quả, không xóa vết",
        dtCell("Mức độ","—","dt-center")+dtCell("Phụ trách","—","dt-left")
        +dtCell("Hạn chốt","—","dt-center"))),
    detail:cur?ktDetailPanel(cur.code+" · "+cur.title,cur.st,
      cur.detail.concat([["Mức độ",cur.level],["Phụ trách",cur.owner],
        ["Hạn chốt",cur.due],["Trạng thái",cur.st]])):""
  });
};
CUSTOM.qtConnections=function(){
  var screen="app-du-lieu-ket-noi", open=state.ktOpen[screen];
  var rows=state.qtConnections.map(function(x){
    return nbRow(screen,x.id,x.cat,
      x.name+" "+x.use+" "+x.st+" "+x.todo,
      dtNameCell("Hệ thống",x.name,x.use)
      +dtCell("Kiểm tra cuối",esc(x.checked),"dt-center")
      +dtCell("Việc cần làm",esc(x.todo),"dt-left dt-wrap")
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center"),
      nbDetailAct(screen,x.id));
  }).join("");
  var cur=state.qtConnections.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"globe",tone:"teal",title:"App & kết nối",
    headPill:pill("Chỉ màn Quản trị & Tối ưu thấy chi tiết","grey"),
    search:"Tìm hệ thống, kết nối, việc cần làm…",
    filters:[["all","Tất cả"],["chay","Đang chạy"],["chu-y","Cần chú ý"]],
    empty:"Chưa có kết nối nào",
    table:dtTable("Bảng app dữ liệu và kết nối",
      [["Hệ thống","dt-left"],["Kiểm tra cuối","dt-center"],
       ["Việc cần làm","dt-left"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      nbFoot("kết nối",state.qtConnections.length,"Không hiện thông tin kỹ thuật trên màn nhân viên",
        dtCell("Kiểm tra cuối","—","dt-center")+dtCell("Việc cần làm","—","dt-left"))),
    detail:cur?ktDetailPanel(cur.name,cur.st,[
      ["Dùng cho",cur.use],["Trạng thái",cur.st],
      ["Kiểm tra cuối",cur.checked],["Việc cần làm",cur.todo],
      ["Người theo dõi","June · Quản trị & Tối ưu"]]):""
  });
};
