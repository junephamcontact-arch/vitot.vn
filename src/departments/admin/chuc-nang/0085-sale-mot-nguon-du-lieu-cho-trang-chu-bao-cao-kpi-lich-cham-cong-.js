"use strict";
var state = {
  dept:"admin", screen:"tong-quan", mobile:false, navOpen:{},
  /* Tên mục sidebar đã đổi (chuột phải / giữ lâu): một tên dùng chung
     cho mọi tài khoản, khóa theo màn hình hoặc "group:<nhóm gốc>" */
  navLabels:{},
  notifUnread:3,
  adminNotifs:[
    {type:"loi",t:"Lê Tuấn Sơn quét mã không tìm thấy đơn",s:"Lê Tuấn Sơn (Ship) · vừa xong · đã báo June (Admin)",unread:true},
    {type:"he-thong",t:"17 đơn Mới đang tồn · 12.391.000đ",s:"Pipeline FOOD từ 13/12 · lớn nhất #251037 2.968.000đ từ 17:43 14/12 · June (Admin) theo dõi",unread:true},
    {type:"he-thong",t:"COD chưa thu 39.964.330đ",s:"89 đơn tạo hôm nay · đã giao chưa thu 47 đơn 25.626.782đ · Vận đơn trực ca đối soát trước 22:00",unread:true},
    {type:"loi",t:"Phiếu cân PC-1038 thiếu ảnh cân",s:"Bùi Thúy Hằng (Kho) · hôm qua · chờ bổ sung ảnh",unread:false}
  ],
  /* Nhật ký thao tác: mọi thao tác đều ghi tên tài khoản người thực hiện
     để truy tìm khi cần; thao tác mới trong phiên tự ghi thêm vào đầu */
  activityLog:[
    {actor:"Lê Tuấn Sơn",dept:"Ship",action:"Giữ đơn #251090",detail:"Chị Phương Linh · COD 860.000đ · chờ chụp ảnh đơn hàng",time:"15:12 hôm nay",badge:["Ship","amber"]},
    {actor:"Vận đơn trực ca",dept:"Vận đơn",action:"Điều phối hồ đơn chờ chuyển hàng",detail:"5 đơn chưa gán ship · gán lẻ hoặc hàng loạt",time:"14:58 hôm nay",badge:["Vận đơn","blue"]},
    {actor:"Bùi Thúy Hằng",dept:"Kho",action:"Cân xong phiếu PC-1041",detail:"Tôm sú 2,35 kg · Sale Giang Ngọc Bích tạo phiếu",time:"14:20 hôm nay",badge:["Kho","green"]},
    {actor:"Vũ Thùy Linh",dept:"Sale",action:"Tạo phiếu cân PC-1042",detail:"Cua thịt Y8 · ghi chú: cân đúng con lớn",time:"13:45 hôm nay",badge:["Sale","blue"]},
    {actor:"June",dept:"Admin",action:"Sửa báo cáo Sale của Hoàng Thị Quỳnh",detail:"5 đơn thành 6 đơn · có vết sửa, KPI tính lại",time:"09:12 hôm nay",badge:["Báo cáo","blue"]},
    {actor:"Đoàn Thị Phương Mai",dept:"Kho",action:"Chốt phiên đối soát trừ kho",detail:"Phiếu xuất trừ kho đã tạo",time:"21:40 hôm qua",badge:["Kho","green"]},
    {actor:"June",dept:"Admin",action:"Cấp PIN tạm cho Hoàng Thị Quỳnh",detail:"PIN dùng một lần, hết hạn 30 phút",time:"08:30 hôm nay",badge:["Bảo mật","amber"]}
  ],
  /* Bộ phận và nhân sự: Admin thêm bộ phận mới ở màn Nhân sự,
     bộ phận mới hiện ngay trong lọc và ô chọn bộ phận khi thêm nhân sự */
  departments:[
    {key:"sale",label:"Sale",tone:"blue"},
    {key:"kho",label:"Kho",tone:"green"},
    {key:"vandon",label:"Vận đơn",tone:"blue"},
    {key:"ship",label:"Ship",tone:"amber"}
  ],
  staffList:SALE9.map(function(n){return {name:n,role:"Sale",dept:"sale"};})
    .concat([{name:"Đoàn Thị Phương Mai",role:"Quản lí Kho",dept:"kho"},
             {name:"Bùi Thúy Hằng",role:"Kho",dept:"kho"},
             {name:"Đoàn Thị Lành",role:"Kho",dept:"kho"},
             {name:"Vận đơn trực ca",role:"Điều phối giao hàng",dept:"vandon"}])
    .concat(SHIP5.map(function(n){return {name:n,role:"Ship nhà",dept:"ship"};})),
  /* Dữ liệu đơn DÙNG CHUNG cho Vận đơn → Ship → Admin:
     một đơn chỉ có một bản ghi, mọi màn tính số từ đây nên không lệch.
     stage: dong (Đang đóng hàng) · cho (Chờ chuyển hàng) ·
            sent (Đã gửi hàng, ship đang giao) · done (đã có kết quả).
     ship: ship đang giữ/được gán ("" = chưa gán, nằm ở hồ chung).
     assignedBy: tên tài khoản Vận đơn gán đơn ("" = ship tự giữ/quét QR).
     packedBy: tên tài khoản Kho đóng gói · sale: Sale tạo đơn.
     Kho vận hành độc lập kiểm soát hàng hóa số lượng dưới kho,
     không hiện trạng thái đơn POS. Sale vận hành độc lập. */
  orders:[],
  shipSeq:[], /* thứ tự Đơn của tôi xếp theo chuyến */
  cancelHoldEvents:[], /* lượt hủy giữ hôm nay theo ship, cho giám sát */
  codPaid:{}, /* COD từng ship đã nộp hôm nay */
  deptNotifs:{
    sale:[
      {type:"he-thong",t:"Bùi Thúy Hằng đã cân xong phiếu PC-1041",s:"Tôm sú 2,35 kg · phiếu của Giang Ngọc Bích · xác nhận lấy theo dòng gắn mã đơn",unread:true},
      {type:"he-thong",t:"June (Admin) nhắc nộp báo cáo ngày",s:"Vũ Thùy Linh nộp trước 21:00 hôm nay",unread:false}
    ],
    kho:[
      {type:"he-thong",t:"Vũ Thùy Linh tạo phiếu cân PC-1042 chờ cân",s:"Cua thịt Y8 · ghi chú: cân đúng con lớn",unread:true},
      {type:"he-thong",t:"Đoàn Thị Phương Mai có 2 đề xuất nhập chờ duyệt",s:"Cua thịt Y8 và bào ngư sống · chờ June (Admin) duyệt",unread:false},
      {type:"he-thong",t:"Bùi Thúy Hằng báo tôm sú hết hàng",s:"Tồn thực tế 0 kg · cần đề xuất nhập",unread:false}
    ],
    vandon:[
      {type:"he-thong",t:"Lê Tuấn Sơn giữ đơn #251090",s:"Chị Phương Linh · Chờ chuyển hàng · COD 860.000đ · chờ chụp ảnh đơn hàng",unread:false}
    ],
    ship:[
      {type:"he-thong",t:"Lê Tuấn Sơn đã giữ đơn #251090",s:"Chị Phương Linh · Chờ chuyển hàng · COD 860.000đ · chụp ảnh đơn hàng hoặc quét QR để hiện nút kết quả",unread:true},
      {type:"he-thong",t:"Nhắc Lê Tuấn Sơn nộp COD trước 22:00",s:"Nộp đủ 100% COD theo bill, phí ship trả riêng · Vận đơn trực ca đối soát",unread:false},
      {type:"he-thong",t:"Có đơn mới Chờ chuyển hàng",s:"Vận đơn trực ca điều phối · quét QR nhận trực tiếp hiện nút ngay, hoặc bấm Giữ đơn rồi chụp ảnh đơn hàng tại Đơn của tôi",unread:false}
    ]
  },
  shipTab:"mine", shipProofBills:[], shipItemsOpen:{},
  calYear:2026, calMonth:11, calModes:{}, /* tháng 12/2026, hôm nay 15/12 */
  shipMon:{period:"today",query:"",ship:"all",range:""},
  partnerFrom:"2026-12-15", partnerTo:"2026-12-15", /* khoảng ngày xem Tổng quan ĐVVC của Vận đơn, mặc định hôm nay */
  dispatchSelected:{}, /* đơn Vận đơn đã chọn loạt để gán ship */
  rulesDept:"admin", rulesData:null, /* Admin quản lí Quy trình & Quy định theo bộ phận */
  /* Phiếu cân có thời gian tạo; danh sách xếp phiếu chờ lâu nhất
     (tạo sớm nhất) ở đầu, phiếu đã cân xong xuống sau. */
  weighTickets:[
    {id:"PC-1040",sale:"Hoàng Thị Quỳnh",created:"07:42",createdMin:462,wait:"chờ 1 giờ 48 phút",status:"Chờ cân",prod:"Ghẹ xanh",kg:"",khoBy:"",
     lines:[{prod:"Ghẹ xanh",note:"",st:"cho",kg:"",khoBy:"",photo:"",order:"",recall:0,takenBy:""}]},
    {id:"PC-1042",sale:"Vũ Thùy Linh",created:"08:15",createdMin:495,wait:"chờ 1 giờ 15 phút",status:"Chờ cân",prod:"Cua thịt Y8 +1 sản phẩm",kg:"1,20",khoBy:"Đoàn Thị Phương Mai",
     lines:[{prod:"Cua thịt Y8",note:"Cân đúng con lớn",st:"cho",kg:"",khoBy:"",photo:"",order:"",recall:0,takenBy:""},
            {prod:"Bào ngư sống",note:"Đếm đủ con",st:"da-can",kg:"1,20",khoBy:"Đoàn Thị Phương Mai",photo:"",order:"",recall:0,takenBy:""}]},
    {id:"PC-1043",sale:"Lê Thị Tâm",created:"08:47",createdMin:527,wait:"chờ 43 phút",status:"Chờ cân",prod:"Bào ngư sống",kg:"",khoBy:"",
     lines:[{prod:"Bào ngư sống",note:"Đếm đủ con",st:"cho",kg:"",khoBy:"",photo:"",order:"",recall:0,takenBy:""}]},
    {id:"PC-1041",sale:"Giang Ngọc Bích",created:"07:58",createdMin:478,wait:"",status:"Đã cân xong",prod:"Tôm sú",kg:"2,35",khoBy:"Bùi Thúy Hằng",
     lines:[{prod:"Tôm sú",note:"",st:"da-can",kg:"2,35",khoBy:"Bùi Thúy Hằng",photo:"",order:"",recall:0,takenBy:""}]},
    {id:"PC-1038",sale:"Mai Thị Viện",created:"07:20",createdMin:440,wait:"chờ 2 giờ 10 phút",status:"Hết hàng",prod:"Tôm sú",kg:"",khoBy:"Bùi Thúy Hằng",
     lines:[{prod:"Tôm sú",note:"Khách lấy trong sáng",st:"het",kg:"",khoBy:"Bùi Thúy Hằng",photo:"",order:"",recall:0,takenBy:"",hetReason:"Tôm sú đã hết dưới kho"}]},
    {id:"PC-1036",sale:"Vũ Thùy Linh",created:"06:55",createdMin:415,wait:"",status:"Đã cân xong",prod:"Cua gạch",kg:"0,85",khoBy:"Đoàn Thị Lành",
     lines:[{prod:"Cua gạch",note:"",st:"da-lay",kg:"0,85",khoBy:"Đoàn Thị Lành",photo:"",order:"251088",recall:0,takenBy:"Vũ Thùy Linh"}]}
  ],
  /* Phiếu nhập / xuất hàng của Kho: phiếu nào cũng kèm ảnh
     chụp, ghi tên tài khoản người tạo và thời gian tạo phiếu.
     photo là ảnh thật khi Kho vừa chụp/tải trong phiên xem này. */
  stockIn:[
    {id:"PN-1512-03",prod:"Mực ống",qty:"30",unit:"kg",by:"Đoàn Thị Lành",time:"09:05 hôm nay",status:"Đã nhập",tone:"green",photo:"",photoLabel:"Ảnh nhập hàng mực ống",note:"",expect:"",cancelled:""},
    {id:"PN-1512-02",prod:"Bào ngư sống",qty:"200",unit:"con",by:"Bùi Thúy Hằng",time:"08:20 hôm nay",status:"Đã nhập",tone:"green",photo:"",photoLabel:"Ảnh nhập hàng bào ngư sống",note:"",expect:"",cancelled:""},
    {id:"PN-1512-01",prod:"Cua thịt Y8",qty:"50",unit:"kg",by:"Đoàn Thị Phương Mai",time:"07:40 hôm nay",status:"Đã nhập",tone:"green",photo:"",photoLabel:"Ảnh nhập hàng cua thịt Y8",note:"",expect:"",cancelled:""},
    {id:"PN-1512-04",prod:"Tôm sú",qty:"20",unit:"kg",by:"Đoàn Thị Phương Mai",time:"10:15 hôm nay",status:"Chờ hàng về",tone:"blue",photo:"",photoLabel:"Ảnh phiếu đặt tôm sú",note:"Đặt trước, hàng về sáng mai",expect:"2026-12-16",cancelled:""}
  ],
  stockOut:[
    {id:"PX-1512-03",prod:"Bào ngư sống",qty:"40",unit:"con",why:"Theo nhu cầu hôm nay",by:"Bùi Thúy Hằng",time:"09:15 hôm nay",status:"Đã xuất",tone:"green",photo:"",photoLabel:"Ảnh xuất hàng bào ngư sống",note:"",expect:"",cancelled:""},
    {id:"PX-1512-02",prod:"Tôm sú",qty:"5",unit:"kg",why:"Theo nhu cầu hôm nay",by:"Bùi Thúy Hằng",time:"08:50 hôm nay",status:"Đã xuất",tone:"green",photo:"",photoLabel:"Ảnh xuất hàng tôm sú",note:"",expect:"",cancelled:""},
    {id:"PX-1512-01",prod:"Cua thịt Y8",qty:"12",unit:"kg",why:"Sang chế biến",by:"Đoàn Thị Lành",time:"08:05 hôm nay",status:"Còn tồn",tone:"green",photo:"",photoLabel:"Ảnh xuất hàng sang chế biến",note:"",expect:"",cancelled:""},
    {id:"PX-1512-04",prod:"Mực ống",qty:"5",unit:"kg",why:"Sang chế biến",by:"Bùi Thúy Hằng",time:"07:45 hôm nay",status:"Đã chế biến hết",tone:"grey",photo:"",photoLabel:"Ảnh xuất mực ống sang chế biến",note:"",expect:"",cancelled:""},
    {id:"PX-1412-01",prod:"Hàng đối soát trừ kho",qty:"32",unit:"dòng",why:"Đối soát trừ kho hôm qua",by:"Đoàn Thị Phương Mai",time:"21:40 hôm qua",status:"Đã chốt phiên",tone:"blue",photo:"",photoLabel:"Ảnh phiếu xuất đối soát trừ kho",note:"",expect:"",cancelled:""}
  ],
  /* Phiếu kiểm / chế biến / đề xuất nhập của Kho: dữ liệu dùng chung
     với phía Admin. Kho không tự xóa bất kỳ phiếu/thẻ nào; chỉ
     Admin xóa được, xóa kèm lý do và ghi nhật ký tên tài khoản Admin. */
  khoChecks:[
    {id:"KK-1512-01",prod:"Cua thịt Y8",by:"Bùi Thúy Hằng",book:42,real:41.5,diff:-0.5,unit:"kg",
     status:"Chờ giải trình",explain:"",explainBy:"",approvedBy:"",time:"09:30 hôm nay",note:""},
    {id:"KK-1512-02",prod:"Bào ngư sống",by:"Đoàn Thị Lành",book:140,real:140,diff:0,unit:"con",
     status:"Khớp",explain:"",explainBy:"",approvedBy:"",time:"08:40 hôm nay",note:""},
    {id:"KK-1512-03",prod:"Mực ống",by:"Đoàn Thị Phương Mai",book:25,real:25,diff:0,unit:"kg",
     status:"Khớp",explain:"",explainBy:"",approvedBy:"",time:"09:20 hôm nay",note:""}
  ],
  khoProcess:[
    {id:"CB-1512-01",title:"Chế biến cua thịt Y8",prod:"Cua thịt Y8",by:"Đoàn Thị Lành",
     inKg:10,outKg:8.2,leftKg:1.2,wasteKg:0.3,status:"Đang chế biến",slipId:"PX-1512-01",time:"08:10 hôm nay"},
    {id:"CB-1512-02",title:"Sơ chế mực ống",prod:"Mực ống",by:"Bùi Thúy Hằng",
     inKg:5,outKg:4.1,leftKg:0.6,wasteKg:0.3,status:"Đã xong",slipId:"PX-1512-04",time:"07:50 hôm nay"}
  ],
  khoSuggests:[
    {id:"DX-1512-01",prod:"cua thịt Y8",prodLabel:"Cua thịt Y8",qty:"50 kg",qtyNum:50,unit:"kg",by:"Đoàn Thị Phương Mai",note:"tồn hiện tại thấp",status:"Chờ duyệt",approvedBy:"",rejectReason:"",time:"09:00 hôm nay"},
    {id:"DX-1512-02",prod:"bào ngư sống",prodLabel:"Bào ngư sống",qty:"200 con",qtyNum:200,unit:"con",by:"Đoàn Thị Phương Mai",note:"bán chạy cuối tuần",status:"Chờ duyệt",approvedBy:"",rejectReason:"",time:"09:02 hôm nay"},
    {id:"DX-1512-03",prod:"tôm sú",prodLabel:"Tôm sú",qty:"20 kg",qtyNum:20,unit:"kg",by:"Bùi Thúy Hằng",note:"tôm sú đã hết dưới kho",status:"Chờ duyệt",approvedBy:"",rejectReason:"",time:"09:35 hôm nay"}
  ],
  saleTickets:[
    {id:"PC-1042",prod:"Cua thịt Y8",status:"Kho đang cân",khoBy:"Đoàn Thị Phương Mai",lines:[["Cua thịt Y8","Chưa cân"],["Bào ngư sống","Đã cân 1,20 kg"]]}
  ],
  attendanceIn:true, checkedOut:false,
  /* ===== SALE: một nguồn dữ liệu cho Trang chủ, Báo cáo, KPI,
     Lịch, Chấm công, Lỗi & phạt và phía Admin ===== */
  salePeople:[
    {name:"Vũ Thùy Linh",workHours:"08:30–12:00 · 13:30–18:00",mode:"Offline",
     today:{orders:21,lead:64,newOrders:19,rev:13550000,reported:true,reportTime:"14:55",note:"",edited:""},
     month:{orders:312,lead:980,newOrders:286,rev:86000000,revTarget:120000000,ordersTarget:430,profit:15500000,profitTarget:21600000},
     attitude:[5,4,4,4],attitudeBy:"June (Admin)",
     errors:[{code:"L14",fine:0,paid:true,by:"June (Admin)",time:"12/12",note:"Phiếu cân thiếu ghi chú, đã nhắc nhở"}],
     review:{score:8.4,note:"Chốt đơn tốt, cần giảm đơn Mới tồn cuối ca",by:"June (Admin)",period:"Tháng 11/2026"}},
    {name:"Giang Ngọc Bích",workHours:"08:30–12:00 · 13:30–18:00",mode:"Offline",
     today:{orders:13,lead:40,newOrders:12,rev:7930000,reported:true,reportTime:"15:05",note:"",edited:""},
     month:{orders:238,lead:760,newOrders:224,rev:63000000,revTarget:95000000,ordersTarget:360,profit:10800000,profitTarget:17100000},
     attitude:[4,4,4,4],attitudeBy:"June (Admin)",errors:[],
     review:{score:7.9,note:"Ổn định",by:"June (Admin)",period:"Tháng 11/2026"}},
    {name:"Nguyễn Thị Thanh Trúc",workHours:"09:00–19:00",mode:"Online",
     today:{orders:14,lead:48,newOrders:12,rev:6030000,reported:true,reportTime:"15:10",note:"",edited:""},
     month:{orders:226,lead:820,newOrders:210,rev:58000000,revTarget:90000000,ordersTarget:350,profit:9900000,profitTarget:16200000},
     attitude:[4,3,4,4],attitudeBy:"June (Admin)",
     errors:[{code:"L05",fine:100000,paid:true,by:"June (Admin)",time:"08/12",note:"Nộp báo cáo muộn, đã nộp phạt"}],
     review:{score:7.6,note:"Tư vấn tốt, chú ý hạn báo cáo",by:"June (Admin)",period:"Tháng 11/2026"}},
    {name:"Hoàng Thị Quỳnh",workHours:"09:00–19:00",mode:"Online",
     today:{orders:5,lead:45,newOrders:5,rev:3090000,reported:true,reportTime:"14:40",note:"Nhiều hội thoại, khách hỏi giá là chính",edited:""},
     month:{orders:132,lead:890,newOrders:124,rev:31000000,revTarget:80000000,ordersTarget:330,profit:5200000,profitTarget:14400000},
     attitude:[3,3,4,3],attitudeBy:"June (Admin)",
     errors:[{code:"L12",fine:200000,paid:false,by:"June (Admin)",time:"14/12",note:"Để 3 đơn Mới tồn qua ca"},
             {code:"L08",fine:100000,paid:true,by:"June (Admin)",time:"05/12",note:"Phản hồi khách chậm, đã nộp phạt"}],
     review:{score:6.8,note:"Nhiều hội thoại, tỉ lệ chốt thấp",by:"June (Admin)",period:"Tháng 11/2026"}},
    {name:"Lê Thị Tâm",workHours:"08:00–17:30",mode:"Online",
     today:{orders:15,lead:50,newOrders:14,rev:11620000,reported:true,reportTime:"15:00",note:"",edited:""},
     month:{orders:268,lead:840,newOrders:248,rev:74000000,revTarget:105000000,ordersTarget:390,profit:13100000,profitTarget:18900000},
     attitude:[4,4,4,4],attitudeBy:"June (Admin)",errors:[],
     review:{score:8.1,note:"Chốt KH mới tốt",by:"June (Admin)",period:"Tháng 11/2026"}},
    {name:"Hà Thị Kim",workHours:"08:00–12:00 · 14:00–18:30",mode:"Offline",
     today:{orders:0,lead:0,newOrders:0,rev:0,reported:false,reportTime:"",note:"Nghỉ phép hôm nay",edited:""},
     month:{orders:158,lead:610,newOrders:146,rev:38000000,revTarget:70000000,ordersTarget:300,profit:6600000,profitTarget:12600000},
     attitude:[4,4,3,3],attitudeBy:"June (Admin)",
     errors:[{code:"L02",fine:0,paid:true,by:"June (Admin)",time:"10/12",note:"Quên chấm ra ca, đã nhắc nhở"}],
     review:null},
    {name:"Nguyễn Thị Mai Phương",workHours:"14:00–18:00",mode:"Offline",
     today:{orders:0,lead:0,newOrders:0,rev:0,reported:false,reportTime:"",note:"",edited:""},
     month:{orders:118,lead:480,newOrders:110,rev:27000000,revTarget:55000000,ordersTarget:240,profit:4700000,profitTarget:9900000},
     attitude:[4,3,4,3],attitudeBy:"June (Admin)",errors:[],review:null},
    {name:"Bùi Ngọc Trúc Linh",workHours:"14:00–18:00",mode:"Online",
     today:{orders:0,lead:0,newOrders:0,rev:0,reported:false,reportTime:"",note:"",edited:""},
     month:{orders:86,lead:390,newOrders:80,rev:19000000,revTarget:45000000,ordersTarget:200,profit:3300000,profitTarget:8100000},
     attitude:[4,4,4,3],attitudeBy:"June (Admin)",errors:[],review:null},
    {name:"Mai Thị Viện",workHours:"13:30–19:00",mode:"Offline",
     today:{orders:3,lead:18,newOrders:3,rev:1860000,reported:true,reportTime:"15:12",note:"",edited:""},
     month:{orders:74,lead:350,newOrders:68,rev:16000000,revTarget:40000000,ordersTarget:190,profit:2800000,profitTarget:7200000},
     attitude:[3,4,4,3],attitudeBy:"June (Admin)",
     errors:[{code:"L11",fine:0,paid:true,by:"June (Admin)",time:"11/12",note:"Sai số điện thoại khách, đã nhắc nhở"}],
     review:null}
  ],
  kpiPlan:{prevRev:640000000,tier:10,locked:false,
    weights:{dt:40,ln:15,chot:15,gttb:10,thaido:20}},
  saleWeek:{rev:286000000,orders:1024,lead:3410,newOrders:918},
  saleWeekPrev:{rev:261000000,orders:968,lead:3260,newOrders:852},
  myReports:{
    "2026-12-14":{orders:15,lead:52,newOrders:13,rev:11200000,note:"",reported:true,reportTime:"20:45",edited:""},
    "2026-12-13":{orders:12,lead:44,newOrders:10,rev:8900000,note:"",reported:true,reportTime:"20:30",edited:""}
  },
  attendanceToday:{
    "Vũ Thùy Linh":{mode:"Offline",in:"08:02",out:"",flag:""},
    "Giang Ngọc Bích":{mode:"Offline",in:"08:05",out:"",flag:""},
    "Nguyễn Thị Thanh Trúc":{mode:"Online",in:"09:01",out:"",flag:""},
    "Hoàng Thị Quỳnh":{mode:"Online",in:"09:00",out:"",flag:"Mất tín hiệu vị trí 12 phút lúc 10:20"},
    "Lê Thị Tâm":{mode:"Online",in:"08:00",out:"",flag:""},
    "Hà Thị Kim":{mode:"Nghỉ phép",in:"",out:"",flag:""},
    "Nguyễn Thị Mai Phương":{mode:"Offline",in:"",out:"",flag:"Chưa vào ca, ca bắt đầu 14:00"},
    "Bùi Ngọc Trúc Linh":{mode:"Online",in:"",out:"",flag:"Chưa vào ca, ca bắt đầu 14:00"},
    "Mai Thị Viện":{mode:"Offline",in:"13:32",out:"",flag:""}
  },
  attendancePrev:{
    "Vũ Thùy Linh":{mode:"Offline",in:"08:01",out:"17:35",flag:""},
    "Giang Ngọc Bích":{mode:"Offline",in:"08:04",out:"17:32",flag:""},
    "Nguyễn Thị Thanh Trúc":{mode:"Online",in:"09:02",out:"19:01",flag:""},
    "Hoàng Thị Quỳnh":{mode:"Online",in:"09:00",out:"18:58",flag:""},
    "Lê Thị Tâm":{mode:"Online",in:"08:00",out:"17:30",flag:""},
    "Hà Thị Kim":{mode:"Offline",in:"08:00",out:"18:30",flag:""},
    "Nguyễn Thị Mai Phương":{mode:"Offline",in:"14:02",out:"18:01",flag:""},
    "Bùi Ngọc Trúc Linh":{mode:"Online",in:"14:01",out:"18:02",flag:""},
    "Mai Thị Viện":{mode:"Offline",in:"13:31",out:"19:02",flag:""}
  },
  myAttendanceHistory:[
    {day:"14/12/2026",mode:"Offline",in:"08:01",out:"17:35",hours:"9 giờ 34 phút",badge:"Đủ giờ"},
    {day:"13/12/2026",mode:"Online",in:"08:03",out:"17:31",hours:"9 giờ 28 phút",badge:"Đủ giờ"},
    {day:"12/12/2026",mode:"Offline",in:"08:00",out:"17:30",hours:"9 giờ 30 phút",badge:"Đủ giờ"}
  ],
  scheduleWeek:{
    "Vũ Thùy Linh":["cty","cty","online","cty","cty","online","off"],
    "Giang Ngọc Bích":["cty","online","cty","cty","online","cty","off"],
    "Nguyễn Thị Thanh Trúc":["online","online","cty","online","online","online","off"],
    "Hoàng Thị Quỳnh":["online","cty","online","online","cty","online","off"],
    "Lê Thị Tâm":["online","online","online","cty","online","cty","off"],
    "Hà Thị Kim":["off","cty","cty","cty","cty","cty","off"],
    "Nguyễn Thị Mai Phương":["cty","cty","online","cty","cty","off","off"],
    "Bùi Ngọc Trúc Linh":["online","online","online","online","online","off","off"],
    "Mai Thị Viện":["cty","cty","cty","online","cty","cty","off"]
  },
  locAsk:{},
  otList:[
    {id:"OT-1512-01",who:"Vũ Thùy Linh",day:"2026-12-15",from:"17:30",to:"19:30",mode:"Offline",why:"Chốt đơn khách hẹn tối",status:"Chờ duyệt",by:""},
    {id:"OT-1412-01",who:"Vũ Thùy Linh",day:"2026-12-14",from:"17:30",to:"19:30",mode:"Offline",why:"Xử lí đơn tồn cuối tuần",status:"Đã duyệt",by:"June (Admin)"},
    {id:"OT-1612-01",who:"Hoàng Thị Quỳnh",day:"2026-12-16",from:"19:00",to:"21:00",mode:"Online",why:"Trực tư vấn buổi tối",status:"Chờ duyệt",by:""}
  ],
  promos:[
    {name:"Cua thịt Y8 — giá tốt hôm nay",price:890000,salePrice:690000,img:"Ảnh cua thịt",from:"2026-12-15",to:"2026-12-17",status:"Đang chạy",note:"Giảm sâu cho đơn đặt trong ngày",by:"June (Admin)"},
    {name:"Bào ngư sống tươi mỗi sáng",price:65000,salePrice:52000,img:"Ảnh bào ngư",from:"2026-12-15",to:"2026-12-20",status:"Đang chạy",note:"Số lượng có hạn, đặt trước để giữ hàng",by:"June (Admin)"},
    {name:"Tôm sú cuối tuần",price:420000,salePrice:350000,img:"Ảnh tôm sú",from:"2026-12-13",to:"2026-12-15",status:"Đang chạy",note:"Chương trình sắp kết thúc",by:"June (Admin)"}
  ],
  reminders:[
    {id:"NV-01",who:"Vũ Thùy Linh",dept:"sale",by:"June (Admin)",title:"Đăng ký lịch tuần tới trước thứ 7",due:"thứ 7 tuần này",done:false,doneBy:""},
    {id:"NV-02",who:"Vũ Thùy Linh",dept:"sale",by:"June (Admin)",title:"Nộp báo cáo ngày trước 21:00",due:"21:00 hôm nay",done:false,doneBy:""},
    {id:"NV-03",who:"Đoàn Thị Phương Mai",dept:"kho",by:"June (Admin)",title:"Kiểm tra tồn cua thịt cuối ca",due:"17:00 hôm nay",done:false,doneBy:""},
    {id:"NV-04",who:"Đoàn Thị Phương Mai",dept:"kho",by:"June (Admin)",title:"Chốt phiên đối soát trừ kho trước 21:30",due:"21:30 hôm nay",done:false,doneBy:""},
    {id:"NV-05",who:"June",dept:"admin",by:"June (Admin)",title:"Rà soát 17 đơn Mới tồn",due:"hôm nay",done:false,doneBy:""},
    {id:"NV-06",who:"Vận đơn trực ca",dept:"vandon",by:"June (Admin)",title:"Đối soát COD hôm qua còn thiếu 1 đơn",due:"15:00 hôm nay",done:false,doneBy:""}
  ],
  devices:{
    "Vũ Thùy Linh":[{name:"Điện thoại cá nhân",by:"Vũ Thùy Linh",time:"02/12/2026",status:"Đang dùng"}],
    "Đoàn Thị Phương Mai":[{name:"Máy tính Kho",by:"Đoàn Thị Phương Mai",time:"01/12/2026",status:"Đang dùng"}],
    "Hoàng Thị Quỳnh":[{name:"Điện thoại mới",by:"Hoàng Thị Quỳnh",time:"15/12/2026 09:12",status:"Chờ duyệt"}],
    "Lê Tuấn Sơn":[{name:"Điện thoại ship",by:"Lê Tuấn Sơn",time:"03/12/2026",status:"Đang dùng"}]
  },
  /* Cài đặt Admin 5 mục: giá trị đã lưu + bản nháp từng mục,
     bấm Lưu của mục nào mới áp mục đó. */
  settings:{
    effects:true,
    posSync:true,posOrderMins:30,posStockHours:2,posNightSync:true,
    geminiKg:true,weighSpeaker:true,weighHoldMins:0,
    nightlyBackup:true,backupTime:"22:45",sheetMirror:true,drivePhotos:true,
    appDomain:"vitot.onrender.com",khoDomain:"kho.vitot.vn",googleConnected:true,
    blockForeignIp:true,ipDept_sale:false,ipDept_kho:false,ipDept_vandon:false,ipDept_ship:false,
    autoLogout:true,autoLogoutMins:30,pinThrottle:true,sessionDays:60,instantUpdate:true,
    locGate:false,gpsPrimary:true,onlineCheckin:true,locPingMins:5,
    randomCheck:3,randomTimeoutMins:10,locRadiusM:500,
    deviceRegister:true,shipDeviceExempt:true,
    /* Mức quyền khác mặc định bộ phận; không có tên = đúng chuẩn.
       Vũ Thùy Linh là ngoại lệ mẫu để thấy rõ trạng thái khác chuẩn. */
    permLevels:{"Đoàn Thị Phương Mai":"Quản lí bộ phận",
      "Vận đơn trực ca":"Quản lí bộ phận"},
    auditLogin:true,auditIpLoc:true
  },
  settingsDraft:null,
  ipAllowlist:[],
  /* Cổng kết nối trong Cài đặt mục Kết nối (chỉ Admin thấy đầy đủ,
     Giám đốc xem tổng quan, nhân viên không thấy): 4 dự án Neon một
     tài khoản theo bộ phận, POS Pancake, Google Sheets, Google
     Drive, Oracle đang chờ hỗ trợ. Hạn mức Neon cập nhật số thật 08:14 18/12/2026 ở lớp v187. Tuyệt đối không lưu/hiện khóa, mật khẩu
     hay chuỗi kết nối đầy đủ — chỉ dạng che + đã cấu hình. */
  connections:[
    {id:"neon-sale",name:"Neon · Sale",type:"Cơ sở dữ liệu Neon",dept:"Sale",
     note:"Dự án Neon riêng của Sale · một tài khoản Neon chung",status:"run",
     lastKind:"kiểm tra",last:"21:02 hôm nay",masked:"•••••••• · đã cấu hình",
     quota:[{label:"Truyền dữ liệu",used:1.85,limit:5,unit:"GB"},
            {label:"Compute",used:38,limit:100,unit:"CU-hrs"},
            {label:"Lưu trữ",used:0.32,limit:1,unit:"GB"}]},
    {id:"neon-kho",name:"Neon · Kho",type:"Cơ sở dữ liệu Neon",dept:"Kho",
     note:"Dự án Neon riêng của Kho · một tài khoản Neon chung",status:"error",
     lastKind:"kiểm tra",last:"20:58 hôm nay",masked:"•••••••• · đã cấu hình",
     quota:[{label:"Truyền dữ liệu",used:2.6,limit:5,unit:"GB"},
            {label:"Compute",used:54,limit:100,unit:"CU-hrs"},
            {label:"Lưu trữ",used:0.47,limit:1,unit:"GB"}]},
    {id:"neon-ship",name:"Neon · Ship–Vận đơn",type:"Cơ sở dữ liệu Neon",dept:"Ship · Vận đơn",
     note:"Dự án Neon riêng của Ship–Vận đơn · một tài khoản Neon chung",status:"run",
     lastKind:"kiểm tra",last:"21:04 hôm nay",masked:"•••••••• · đã cấu hình",
     quota:[{label:"Truyền dữ liệu",used:4.35,limit:5,unit:"GB"},
            {label:"Compute",used:76,limit:100,unit:"CU-hrs"},
            {label:"Lưu trữ",used:0.58,limit:1,unit:"GB"}]},
    {id:"neon-nhanvien",name:"Neon · Nhân viên",type:"Cơ sở dữ liệu Neon",dept:"Nhân viên",
     note:"Dự án Neon riêng cho nhân sự, chấm công, phân quyền · một tài khoản Neon chung",status:"run",
     lastKind:"kiểm tra",last:"21:03 hôm nay",masked:"•••••••• · đã cấu hình",
     quota:[{label:"Truyền dữ liệu",used:4.62,limit:5,unit:"GB"},
            {label:"Compute",used:88,limit:100,unit:"CU-hrs"},
            {label:"Lưu trữ",used:0.71,limit:1,unit:"GB"}]},
    {id:"pos",name:"POS Pancake",type:"POS bán hàng",dept:"Sale · Kho · Vận đơn · Ship",
     note:"Đơn hàng, tồn kho, danh mục sản phẩm",status:"run",
     lastKind:"đồng bộ",last:"21:05 hôm nay",masked:"•••••••• · đã cấu hình",quota:null},
    {id:"sheets",name:"Google Sheets",type:"Bảng tính",dept:"Toàn hệ thống",
     note:"Danh mục sản phẩm chuẩn · bản chụp báo cáo · nhật ký khẩn cấp",status:"run",
     lastKind:"ghi",last:"21:00 hôm nay",masked:"•••••••• · đã cấu hình",quota:null},
    {id:"drive",name:"Google Drive",type:"Lưu trữ đám mây",dept:"Toàn hệ thống",
     note:"Sao lưu đêm · ảnh bill · ảnh cân",status:"run",
     lastKind:"lưu",last:"22:45 hôm qua",masked:"•••••••• · đã cấu hình",quota:null},
    {id:"oracle",name:"Oracle Cloud",type:"Dự phòng đám mây",dept:"Dự phòng tương lai",
     note:"Đang chờ hỗ trợ 261216-000770 · chưa phải đường chính, app không chạy qua cổng này",status:"wait",
     lastKind:"kiểm tra",last:"21:10 hôm nay",masked:"Chưa cấu hình · chờ tài khoản Oracle",quota:null}
  ],
  pinRequests:[
    {name:"Hoàng Thị Quỳnh",dept:"Sale",time:"15/12/2026 09:05",status:"Chờ duyệt"}
  ],
  onlineUsers:[
    {name:"June",dept:"Admin",doing:"Đang xem Cài đặt",device:"Máy tính văn phòng",ip:"192.168.1.10",last:"Vừa xong"},
    {name:"Giám đốc",dept:"Giám đốc",doing:"Đang xem Tổng quan",device:"Máy tính văn phòng",ip:"—",last:"Vừa xong"},
    {name:"Vũ Thùy Linh",dept:"Sale",doing:"Offline · đang tư vấn khách",device:"Điện thoại cá nhân",ip:"192.168.1.21",last:"1 phút trước"},
    {name:"Giang Ngọc Bích",dept:"Sale",doing:"Offline · đang tạo phiếu cân",device:"Máy tính Sale",ip:"192.168.1.22",last:"2 phút trước"},
    {name:"Nguyễn Thị Thanh Trúc",dept:"Sale",doing:"Online · đang tư vấn khách",device:"Điện thoại cá nhân",ip:"113.161.44.8",last:"3 phút trước"},
    {name:"Đoàn Thị Phương Mai",dept:"Kho",doing:"Đang điều phối cân hàng",device:"Máy tính Kho",ip:"192.168.1.31",last:"Vừa xong"},
    {name:"Vận đơn trực ca",dept:"Vận đơn",doing:"Đang điều phối ship",device:"Máy tính Vận đơn",ip:"192.168.1.41",last:"1 phút trước"},
    {name:"Lê Tuấn Sơn",dept:"Ship",doing:"Đang giao hàng",device:"Điện thoại ship",ip:"171.224.90.15",last:"4 phút trước"}
  ],
  khoErrors:{
    "Đoàn Thị Phương Mai":[{code:"K04",fine:100000,paid:false,by:"June (Admin)",time:"14/12",note:"Phiếu cân chờ lâu chưa phân công người cân"}],
    "Bùi Thúy Hằng":[{code:"K01",fine:0,paid:true,by:"June (Admin)",time:"09/12",note:"Phiếu nhập thiếu ảnh, đã bổ sung và nhắc nhở"}]
  },
  vandonErrors:{
    "Vận đơn trực ca":[{code:"VD04",fine:200000,paid:false,by:"June (Admin)",time:"13/12",note:"Đối soát COD còn thiếu 1 đơn chưa xử lí"}]
  },
  shipErrors:{
    "Lê Tuấn Sơn":[{code:"SH08",fine:50000,paid:false,by:"June (Admin)",time:"14/12",note:"Chưa lưu ảnh bill 2 đơn đã giao hôm qua"}],
    "Nguyễn Bá Dần":[{code:"SH02",fine:300000,paid:true,by:"June (Admin)",time:"10/12",note:"Nộp COD sau 22:00, đã nộp phạt"}]
  },
  /* ===== KHO: tồn kho dùng chung cho tra cứu, nhập/xuất/kiểm,
     chế biến, phiếu cân và đối soát trừ kho ===== */
  inventory:[
    {prod:"Cua thịt Y8",unit:"kg",book:42,real:41.5,min:20,checkedBy:"Bùi Thúy Hằng",checkTime:"09:30 hôm nay",
     history:[{time:"09:30 hôm nay",by:"Bùi Thúy Hằng",txt:"Kiểm kho phiếu KK-1512-01 · thực tế 41,5 kg",delta:-0.5},
              {time:"08:05 hôm nay",by:"Đoàn Thị Lành",txt:"Phiếu xuất PX-1512-01 · Sang chế biến",delta:-10},
              {time:"07:40 hôm nay",by:"Đoàn Thị Phương Mai",txt:"Phiếu nhập PN-1512-01 kèm ảnh chụp",delta:50}]},
    {prod:"Bào ngư sống",unit:"con",book:140,real:140,min:50,checkedBy:"Đoàn Thị Lành",checkTime:"08:40 hôm nay",
     history:[{time:"09:15 hôm nay",by:"Bùi Thúy Hằng",txt:"Phiếu xuất PX-1512-03 · Theo nhu cầu hôm nay",delta:-40},
              {time:"08:20 hôm nay",by:"Bùi Thúy Hằng",txt:"Phiếu nhập PN-1512-02 kèm ảnh chụp",delta:200}]},
    {prod:"Tôm sú",unit:"kg",book:0,real:0,min:10,checkedBy:"Bùi Thúy Hằng",checkTime:"09:35 hôm nay",
     history:[{time:"08:50 hôm nay",by:"Bùi Thúy Hằng",txt:"Phiếu xuất PX-1512-02 · Theo nhu cầu hôm nay",delta:-5}]},
    {prod:"Mực ống",unit:"kg",book:25,real:25,min:10,checkedBy:"Đoàn Thị Phương Mai",checkTime:"09:20 hôm nay",
     history:[{time:"09:05 hôm nay",by:"Đoàn Thị Lành",txt:"Phiếu nhập PN-1512-03 kèm ảnh chụp",delta:30},
              {time:"07:45 hôm nay",by:"Bùi Thúy Hằng",txt:"Phiếu xuất PX-1512-04 · Sang chế biến",delta:-5}]},
    {prod:"Ghẹ xanh",unit:"kg",book:12,real:12,min:5,checkedBy:"Đoàn Thị Lành",checkTime:"08:10 hôm nay",history:[]},
    {prod:"Cua gạch",unit:"con",book:15,real:15,min:5,checkedBy:"Bùi Thúy Hằng",checkTime:"08:15 hôm nay",
     history:[{time:"07:20 hôm nay",by:"Vũ Thùy Linh",txt:"Xác nhận lấy hàng cân phiếu PC-1036 gắn mã đơn 251088",delta:-0.85}]},
    {prod:"Cá hồi phi lê",unit:"kg",book:8.5,real:8.5,min:3,checkedBy:"Đoàn Thị Phương Mai",checkTime:"08:00 hôm nay",history:[]},
    {prod:"Ốc hương",unit:"kg",book:6,real:6,min:3,checkedBy:"Đoàn Thị Lành",checkTime:"08:05 hôm nay",history:[]}
  ],
  recon:{by:"Đoàn Thị Phương Mai",closed:false,closedBy:"",slipId:"",matchedCount:32,
    matched:[
      {prod:"Cua thịt Y8",qty:3,unit:"kg",order:"#251090"},
      {prod:"Bào ngư sống",qty:20,unit:"con",order:"#251102"},
      {prod:"Mực ống",qty:2,unit:"kg",order:"#251098"},
      {prod:"Ghẹ xanh",qty:1.5,unit:"kg",order:"#251105"}
    ],
    mismatch:[
      {prod:"Cua thịt Y8 không dây",qty:1,unit:"kg",why:"Tên sản phẩm chưa khớp danh mục kho",order:"#251071"},
      {prod:"Tôm sú",qty:500,unit:"g",why:"Đơn vị g chưa khớp kg trong kho",order:"#251066"}
    ]},
  khoWeek:{
    "Đoàn Thị Phương Mai":["Sáng","Sáng","Sáng","Sáng","Sáng","Sáng","Nghỉ"],
    "Bùi Thúy Hằng":["Sáng","Sáng","Chiều","Sáng","Sáng","Sáng","Nghỉ"],
    "Đoàn Thị Lành":["Sáng","Chiều","Sáng","Sáng","Chiều","Sáng","Nghỉ"]
  },
  khoSettings:{
    units:["Khối lượng","Hộp","Con","Gói","Khay","Set 10 con","Chai","Bao","kg","thùng"],
    stages:["Sơ chế","Cân","Đóng gói","Cấp đông"],
    /* Định mức thật nạp từ Cài đặt máy chủ (business.norms);
       không để định mức mẫu hiện như đã cài đặt thật. */
    norms:[]
  }
};

/* ================= Hiển thị ================= */
var $ = function(id){return document.getElementById(id);};
var content = $("content"), shell = $("shell");

/* Phiên bản app nội bộ: v1 + ngày DDMMYY + số thứ tự, tới 99 thì lên v2 */
var APP_VER = "App nội bộ v3.171226.187";

function srcTag(src){ return ""; }

function actBtn(a,sm){
  var label=a[0],kind=a[1],arg=a[2]||"",style=a[3]||"gray",icon=a[4]||"";
  var disabled=a[6]==="disabled";
  if(a[5]==="icon"||kind==="confirm-del"||(a[5]!=="text"&&(label==="Xóa"||label.indexOf("Xóa ")===0))){
    return '<button type="button" class="btn '+style+' sm icon-only" data-act="'+esc(kind)+'" data-arg="'+esc(arg)+'" data-label="'+esc(label)
      +'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+ic(icon||"trash","sm")+'</button>';
  }
  return '<button type="button" class="btn '+style+(sm?" sm":"")
    +(disabled?" vt-btn-disabled":"")+'" data-act="'+esc(kind)
    +'" data-arg="'+esc(arg)+'" data-label="'+esc(label)+'"'
    +(disabled?' disabled aria-disabled="true" title="Đăng kí lịch đang khóa"':"")
    +'>'+(icon?ic(icon):"")+'<span class="btn-label">'
    +esc(label)+'</span></button>';
}
/* Tìm kiếm không dấu: gõ "le tuan son" vẫn ra Lê Tuấn Sơn */
function normText(s){
  return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
}
/* ===== Tìm + chọn sản phẩm dùng chung mọi bộ phận =====
   Gõ không dấu theo tên/mã mẫu, gợi ý hiện mã mẫu · tồn · ĐVT,
   bấm/Enter là chọn luôn và tự điền ĐVT liên quan. Dùng cho
   phiếu cân Sale, nhập/xuất/kiểm/chế biến/đề xuất/đối soát/
   định mức Kho và tên sản phẩm Chương trình Sale. */
var prodComboSeq=0;
function prodNorm(s){
  return normText(s).replace(/[^a-z0-9]+/g," ").trim();
}
/* June 28/12/2026: picker chỉ sản phẩm ĐANG HOẠT ĐỘNG và có mã mẫu
   thật 100%. Không suy mã mẫu từ Mã SP/SKU; thiếu cờ hoạt động cũng loại.
   Sản phẩm cũ đã chọn chỉ giữ hiển thị lịch sử ở productComboHTML. */
function prodEligible(p){
  if(!p||!String(p.sampleCode||"").trim()) return false;
  if(p.posActive===true||p.active===true) return true;
  var st=prodNorm(p.posStatus||p.status||"");
  return st==="hoat dong"||st==="dang hoat dong"||st==="active";
}
function productCatalog(){
  var cat=(typeof KHO_CATALOG!=="undefined"&&KHO_CATALOG)?KHO_CATALOG:[];
  var byName={};
  cat.forEach(function(c){ byName[c[0]]=c; });
  var out=(state.inventory||[]).map(function(x){
    var c=byName[x.prod]||[];
    var sample=String(x.sampleCode||"").trim();
    return {value:x.prod,label:x.prod,code:sample,unit:x.unit,warehouse:x.warehouse||"",
      sku:x.sku||x.productCode||"",sampleCode:sample,barcode:x.barcode||"",attribute:x.attribute||x.variant||x.variantAttrs||"",variant:x.variant||"",
      stock:x.posStock!=null?x.posStock:(x.stock!=null?x.stock:x.qty),posStock:x.posStock!=null?x.posStock:x.stock,posSellable:x.posSellable!=null?x.posSellable:x.sellable,
      min:x.min,price:x.price||x.retailPrice||c[3]||0,
      imageUrl:x.imageUrl||x.image||x.photoUrl||"",incoming:x.incoming!=null?x.incoming:(x.sapVe!=null?x.sapVe:null),
      sellable:x.sellable!=null?x.sellable:(x.posSellable!=null?x.posSellable:null),weight:x.weight||x.kl||"",
      posActive:x.posActive,active:x.active,posStatus:x.posStatus||x.status||"",
      search:x.prod+" "+(x.sku||x.productCode||"")+" "+sample+" "+(x.barcode||"")+" "+x.unit+" "+(x.attribute||x.variant||x.variantAttrs||"")};
  });
  /* KHO_CATALOG tĩnh không có cờ hoạt động POS nên không đưa vào picker;
     chỉ dùng bổ giá cho dòng inventory đã đủ điều kiện. */
  return out.filter(prodEligible);
}
function productByValue(v){
  var q=prodNorm(v);
  if(!q) return null;
  return productCatalog().filter(function(p){
    return prodNorm(p.value)===q||prodNorm(p.label)===q
      ||prodNorm(p.code)===q;
  })[0]||null;
}
function productFromCampaign(v){
  var raw=String(v||"").trim();
  var list=productCatalog().slice().sort(function(a,b){
    return b.label.length-a.label.length;
  });
  return list.filter(function(p){
    return raw===p.label||raw.indexOf(p.label+" ")===0
      ||raw.indexOf(p.label+" —")===0
      ||raw.indexOf(p.label+" -")===0
      ||raw.indexOf(p.label+":")===0;
  })[0]||null;
}
function prodStockValue(p){
  if(!p) return null;
  var vals=[p.posStock,p.stock];
  for(var i=0;i<vals.length;i++){
    if(vals[i]==null||vals[i]==="") continue;
    var n=Number(vals[i]);
    if(isFinite(n)) return n;
  }
  return null;
}
function prodStockClass(p){
  var stock=prodStockValue(p);
  if(stock==null) return "is-unknown";
  if(stock<=0) return "is-out";
  if(p.min!=null&&stock<=Number(p.min)) return "is-low";
  return "";
}
function prodAttribute(p){
  var attr=String((p&&(p.attribute||p.variant||p.variantAttrs))||"").trim();
  if(!attr||prodNorm(attr)===prodNorm(p&&p.label)) return "";
  return attr;
}
function prodNumOrNull(v){
  if(v==null||v==="") return null;
  var n=Number(v); return isFinite(n)?n:null;
}
function prodStockHTML(p){
  var stock=prodStockValue(p);
  if(stock==null)
    return '<span class="prod-stock is-unknown">Tồn: <b>—'
      +(p&&p.unit?" "+esc(p.unit):"")+'</b> · Chưa có tồn</span>';
  var out=stock<=0;
  return '<span class="prod-stock'+(out?" is-out":(prodStockClass(p)==="is-low"?" is-low":""))+'">Tồn: <b>'
    +fmtQty(stock)+(p.unit?" "+esc(p.unit):"")+"</b>"
    +(out?" · Hết hàng":"")+"</span>";
}
function prodOptionMetaHTML(p){
  if(!p) return "";
  var sku=String(p.sku||p.productCode||"").trim();
  var sample=String(p.sampleCode||p.code||"").trim();
  var attr=prodAttribute(p);
  var parts=[];
  if(sku) parts.push("Mã SP: "+esc(sku));
  if(sample) parts.push("Mã mẫu: "+esc(sample));
  if(attr) parts.push("Thuộc tính: "+esc(attr));
  var stock=prodStockHTML(p);
  if(stock) parts.push(stock);
  return parts.join(" · ");
}
/* June 28/12/2026: thẻ như POS Sản phẩm/Combo — ảnh trái, tên +
   thuộc tính/KL, chip Mã SP xanh + Mã mẫu hồng, hàng số dưới.
   Chỉ hiện Sắp về/Có thể bán/Tồn khi dữ liệu thật có; không hiện Giá bán (June 29/12/2026). */
function prodCardHTML(p){
  var sku=String(p.sku||p.productCode||"").trim();
  var sample=String(p.sampleCode||p.code||"").trim();
  var attr=prodAttribute(p);
  var weight=String(p.weight||p.kl||"").trim();
  var sub=weight?("KL: "+weight):"";
  var img=String(p.imageUrl||p.image||p.photoUrl||"").trim();
  var safeImg=/^https:\/\//i.test(img)?img:"";
  var h='<span class="prod-card-media" aria-hidden="true">'
    +(safeImg?'<img src="'+esc(safeImg)+'" alt="" loading="lazy">'
      :ic("box","prod-card-media-icon"))+"</span>";
  h+='<span class="prod-card-body"><span class="prod-card-main">'
    +'<span class="prod-card-title"><b class="prod-name">'+esc(p.label)+"</b>"
    +(attr?'<span class="prod-card-attribute" title="Thuộc tính">'
      +esc(attr)+"</span>":"")+"</span>";
  if(sub) h+='<span class="prod-card-sub">'+esc(sub)+"</span>";
  if(sku||sample){
    h+='<span class="prod-code-row">';
    if(sku) h+='<span class="prod-code prod-code-sp" title="Mã SP">'
      +esc(sku)+"</span>";
    if(sample) h+='<span class="prod-code prod-code-sample" title="Mã mẫu">'
      +esc(sample)+"</span>";
    h+="</span>";
  }
  h+="</span>";
  var incoming=prodNumOrNull(p.incoming!=null?p.incoming:p.sapVe);
  var sellable=prodNumOrNull(p.sellable!=null?p.sellable:p.posSellable);
  var stock=prodStockValue(p);
  var left=[],right=[];
  if(incoming!=null) left.push('<span>Sắp về: <b>'+fmtQty(incoming)+"</b></span>");
  if(sellable!=null) left.push('<span>Có thể bán: <b>'+fmtQty(sellable)+"</b></span>");
  if(stock==null){
    right.push('<span class="prod-card-stock is-unknown">Tồn: <b>—'
      +(p.unit?" "+esc(p.unit):"")+'</b> · Chưa có tồn</span>');
  }else{
    var out=stock<=0;
    right.push('<span class="prod-card-stock'+(out?" is-out":(prodStockClass(p)==="is-low"?" is-low":""))+'">Tồn: <b>'
      +fmtQty(stock)+(p.unit?" "+esc(p.unit):"")+"</b>"
      +(out?" · Hết hàng":"")+"</span>");
  }
  /* June 28/12/2026: mọi thẻ luôn có hàng Tồn, kể cả chưa có số. */
  h+='<span class="prod-card-stats"><span class="prod-card-stats-left">'
      +left.join("")+'</span><span class="prod-card-stats-right">'
      +right.join("")+"</span></span>";
  h+="</span>";
  return h;
}
function prodMetaHTML(p,comboId,photoUrl,noPhoto){
  if(!p) return "Gõ tên không dấu hoặc mã mẫu, bấm gợi ý để chọn luôn";
  var warn=(p.meta&&prodNorm(p.meta).indexOf("ton ")!==0)
    ?'<span class="prod-selected-warn">'+esc(p.meta)+"</span>":"";
  var done=photoUrl
    ?'<span class="prod-photo-done">Đã chụp ảnh</span>'
      +'<a class="prod-photo-view" href="'+esc(photoUrl)
      +'" target="_blank" rel="noopener">Xem ảnh</a>'
      +'<button type="button" class="prod-photo-clear"'
      +' data-prod-photo-clear>Xóa ảnh</button>':"";
  /* v6.311226.11 (June 31/12/2026): Sale tạo phiếu cân không
     cần nút Chụp ảnh trên thẻ sản phẩm; Kho vẫn giữ ở form của Kho. */
  if(noPhoto) return '<span class="prod-selected-card">'
    +prodCardHTML(p)+warn+"</span>";
  return '<span class="prod-selected-card">'
    +prodCardHTML(p)+warn
    +'<span class="prod-selected-actions">'
    +'<button type="button" class="prod-selected-camera"'
    +' data-prod-selected-camera'
    +(comboId?' data-prod-combo-id="'+esc(comboId)+'"':"")
    +' aria-label="Chụp ảnh '+esc(p.label)+'">'
    +ic("camera","sm")+'<span>Chụp ảnh</span></button>'
    +done+"</span></span>";
}
function comboNormOption(o){
  if(o==null) return null;
  if(typeof o!=="object")
    return {value:String(o),label:String(o),code:"",unit:"",
      stock:null,min:null,price:0,meta:"",search:String(o)};
  return {value:String(o.value!=null?o.value:(o.label||"")),
    label:String(o.label!=null?o.label:(o.value||"")),
    code:String(o.sampleCode||"").trim(),unit:o.unit||"",warehouse:o.warehouse||"",
    sku:o.sku||o.productCode||"",
    sampleCode:String(o.sampleCode||"").trim(),barcode:o.barcode||"",
    posActive:o.posActive,active:o.active,posStatus:o.posStatus||o.status||"",
    attribute:o.attribute||o.variant||o.variantAttrs||"",variant:o.variant||"",
    stock:prodStockValue(o),
    min:o.min!=null?o.min:null,price:o.price||o.retailPrice||0,
    imageUrl:o.imageUrl||o.image||o.photoUrl||"",
    incoming:o.incoming!=null?o.incoming:(o.sapVe!=null?o.sapVe:null),
    sellable:o.sellable!=null?o.sellable:(o.posSellable!=null?o.posSellable:null),posStock:o.posStock!=null?o.posStock:o.stock,posSellable:o.posSellable!=null?o.posSellable:o.sellable,
    weight:o.weight||o.kl||"",
    meta:o.meta||"",
    search:(o.search||((o.label||o.value||"")+" "+(o.code||"")
      +" "+(o.unit||"")+" "+(o.meta||"")))
      +" "+(o.sku||o.productCode||"")+" "+(o.sampleCode||"")
      +" "+(o.barcode||"")
      +" "+(o.attribute||o.variant||o.variantAttrs||"")};
}
function productComboHTML(opts){
  opts=opts||{};
  var options=(opts.options?opts.options.map(comboNormOption)
    :productCatalog()).filter(prodEligible);
  var selected=null;
  if(opts.selectedValue!=null)
    selected=options.filter(function(o){
      return o.value===String(opts.selectedValue);
    })[0]||null;
  if(!selected&&opts.value){
    var q=prodNorm(opts.value);
    selected=options.filter(function(o){
      return prodNorm(o.value)===q||prodNorm(o.label)===q
        ||prodNorm(o.code)===q||prodNorm(o.sku)===q
        ||prodNorm(o.sampleCode)===q;
    })[0]||null;
    if(!selected&&opts.allowCampaign)
      selected=productFromCampaign(opts.value);
    if(!selected){
      /* Dòng/phiếu cũ: giữ tên + mã đã lưu để xem lịch sử, nhưng
         sản phẩm không đủ điều kiện không nằm trong dropdown chọn mới. */
      selected={value:String(opts.value),label:String(opts.value),
        code:String(opts.code||opts.sampleCode||"").trim(),
        sampleCode:String(opts.sampleCode||opts.code||"").trim(),
        sku:String(opts.sku||opts.productCode||"").trim(),
        unit:opts.unit||"",warehouse:opts.warehouse||"",
        attribute:opts.attribute||"",stock:opts.stock!=null?opts.stock:null,
        min:null,price:opts.price||0,imageUrl:opts.imageUrl||"",
        incoming:opts.incoming!=null?opts.incoming:null,
        sellable:opts.sellable!=null?opts.sellable:null,weight:opts.weight||"",
        meta:"Sản phẩm cũ — chỉ giữ hiển thị lịch sử",
        search:String(opts.value),historical:true};
    }
  }
  var inputValue=opts.value!=null&&opts.value!==""
    ?String(opts.value):(selected?selected.label:"");
  var id=opts.id||("prodCombo"+(++prodComboSeq));
  var menuId=id+"Menu";
  var encoded=opts.options
    ?encodeURIComponent(JSON.stringify(options)):"";
  var campaignSuffix="";
  if(opts.allowCampaign&&selected&&opts.value
      &&String(opts.value).indexOf(selected.label)===0){
    var suffix0=String(opts.value).slice(selected.label.length);
    if(/^\s*(—|-|:)/.test(suffix0)) campaignSuffix=suffix0;
  }
  return '<div class="prod-combo" data-prod-combo'
    +(opts.allowCampaign?' data-allow-campaign="1"':"")
    +(opts.noPhoto?' data-no-photo="1"':"")
    +(opts.emptyText?' data-empty-text="'+esc(opts.emptyText)+'"':"")
    +(campaignSuffix?' data-campaign-suffix="'+esc(campaignSuffix)+'"':"")
    +(encoded?' data-options="'+esc(encoded)+'"':"")+'>'
    +ic("search","prod-combo-icon")
    +'<input id="'+esc(id)+'" type="text" data-prod-input'
    +(opts.className?' class="'+esc(opts.className)+'"':"")
    +' value="'+esc(inputValue)+'"'
    +' placeholder="'+esc(opts.placeholder
      ||"Gõ tên hoặc mã mẫu, ví dụ CUA-Y8")+'"'
    +' aria-label="'+esc(opts.ariaLabel||"Sản phẩm")+'"'
    +' role="combobox" aria-autocomplete="list"'
    +' aria-expanded="false" aria-controls="'+esc(menuId)+'"'
    +' autocomplete="off" autocapitalize="off" spellcheck="false"'
    +' data-selected="'+esc(selected?selected.value:"")+'"'
    +' data-code="'+esc(selected?selected.code:"")+'"'
    +' data-sku="'+esc(selected?selected.sku:"")+'"'
    +' data-sample-code="'+esc(selected?selected.sampleCode:"")+'"'
    +' data-unit="'+esc(selected?selected.unit:"")+'"'
    +' data-price="'+esc(selected?selected.price:"")+'">'
    +'<button type="button" class="prod-clear" data-prod-clear'
    +' tabindex="-1" aria-label="Xóa sản phẩm đã chọn"'
    +(inputValue?"":" hidden")+'>'+ic("x")+'</button>'
    +'<button type="button" class="prod-toggle" data-prod-toggle'
    +' tabindex="-1" aria-label="Mở gợi ý sản phẩm">'
    +ic("chev-down")+'</button>'
    +'<div class="prod-menu" id="'+esc(menuId)+'" role="listbox"'
    +' aria-label="Gợi ý sản phẩm" hidden></div></div>'
    +(opts.noMeta?"":'<div class="prod-meta" data-prod-meta>'
      +prodMetaHTML(selected,id,"",opts.noPhoto)+"</div>");
}
function comboOptions(combo){
  var raw=combo.getAttribute("data-options");
  if(raw){
    try{
      return JSON.parse(decodeURIComponent(raw)).map(comboNormOption)
        .filter(prodEligible);
    }catch(e){ return []; }
  }
  return productCatalog();
}
function comboInput(combo){
  return combo?combo.querySelector("[data-prod-input]"):null;
}
function comboMenu(combo){
  return combo?combo.querySelector(".prod-menu"):null;
}
function comboClose(combo){
  if(!combo) return;
  var input=comboInput(combo), menu=comboMenu(combo);
  if(menu) menu.hidden=true;
  if(input){
    input.setAttribute("aria-expanded","false");
    input.removeAttribute("aria-activedescendant");
  }
  combo.removeAttribute("data-active");
}
function comboCloseAll(except){
  document.querySelectorAll("[data-prod-combo]").forEach(function(c){
    if(c!==except) comboClose(c);
  });
}
function comboSetActive(combo,idx){
  var menu=comboMenu(combo), input=comboInput(combo);
  if(!menu||!input) return;
  var opts=Array.prototype.slice.call(
    menu.querySelectorAll(".prod-option"));
  if(!opts.length){ combo.removeAttribute("data-active"); return; }
  idx=Math.max(0,Math.min(opts.length-1,idx));
  combo.setAttribute("data-active",String(idx));
  opts.forEach(function(o,i){
    o.classList.toggle("active",i===idx);
    o.setAttribute("aria-selected",i===idx?"true":"false");
  });
  input.setAttribute("aria-activedescendant",opts[idx].id);
  /* Chỉ cuộn trong dropdown; scrollIntoView từng kéo cả modal và
     làm thẻ đầu bị cắt khi kết quả tìm trả về. */
  if(idx===0) menu.scrollTop=0;
  else{
    var top=opts[idx].offsetTop,bottom=top+opts[idx].offsetHeight;
    if(top<menu.scrollTop) menu.scrollTop=top;
    else if(bottom>menu.scrollTop+menu.clientHeight)
      menu.scrollTop=bottom-menu.clientHeight;
  }
}
function comboRenderMenu(combo,showAll){
  if(!combo||document.body.classList.contains("cfg-text-on")) return;
  var input=comboInput(combo), menu=comboMenu(combo);
  if(!input||!menu) return;
  comboCloseAll(combo);
  var selectedValue=input.getAttribute("data-selected")||"";
  var options=comboOptions(combo);
  var selected=options.filter(function(o){
    return o.value===selectedValue;
  })[0]||null;
  var q=showAll?"":prodNorm(input.value);
  var tokens=q?q.split(" "):[];
  var shown=options.map(function(o,i){
    var hay=prodNorm(o.search+" "+o.label+" "+o.value+" "+o.code
      +" "+o.sku+" "+o.sampleCode+" "+(o.barcode||"")+" "+o.unit+" "+o.meta);
    if(tokens.some(function(t){return hay.indexOf(t)<0;}))
      return null;
    var score=5;
    if(q&&(prodNorm(o.code)===q||prodNorm(o.sku)===q
        ||prodNorm(o.sampleCode)===q||prodNorm(o.barcode)===q)) score=0;
    else if(q&&(prodNorm(o.label)===q||prodNorm(o.value)===q))
      score=1;
    else if(q&&prodNorm(o.label).indexOf(q)===0) score=2;
    else if(q&&(prodNorm(o.code).indexOf(q)===0
        ||prodNorm(o.sku).indexOf(q)===0
        ||prodNorm(o.sampleCode).indexOf(q)===0
        ||prodNorm(o.barcode).indexOf(q)===0)) score=3;
    else if(q&&tokens.every(function(t){
      return hay.split(" ").some(function(w){
        return w.indexOf(t)===0;
      });
    })) score=4;
    return {o:o,i:i,score:score};
  }).filter(Boolean).sort(function(a,b){
    return a.score-b.score||a.i-b.i;
  }).map(function(x){return x.o;});
  if(!shown.length){
    var emptyText=combo.getAttribute("data-empty-text")
      ||"Không thấy sản phẩm khớp “{q}”. Kiểm tra lại tên hoặc mã mẫu; chưa có trong danh mục thì báo quản lí.";
    menu.innerHTML='<div class="prod-empty">'
      +esc(emptyText.replace("{q}",input.value.trim()))+'</div>';
  }else{
    menu.innerHTML=shown.map(function(o,i){
      return '<div class="prod-option" role="option"'
        +' id="'+esc(menu.id+"-opt-"+i)+'" tabindex="-1"'
        +' data-prod-option="'+esc(o.value)+'"'
        +' data-prod-option-code="'+esc(o.sampleCode||o.code||"")+'" aria-selected="false">'
        +'<button type="button" class="prod-option-pick" data-prod-pick'
        +' aria-label="Chọn '+esc(o.label)+'">'
        +'<span class="prod-option-main">'+prodCardHTML(o)+'</span></button></div>';
    }).join("");
  }
  menu.hidden=false;
  input.setAttribute("aria-expanded","true");
  var active=0;
  if(selected){
    var at=shown.map(function(o){return o.value;})
      .indexOf(selected.value);
    if(at>=0) active=at;
  }
  comboSetActive(combo,active);
}
function comboUpdateMeta(combo,opt){
  var wrap=combo.parentElement;
  var meta=wrap?wrap.querySelector("[data-prod-meta]"):null;
  var input=comboInput(combo);
  if(meta) meta.innerHTML=prodMetaHTML(opt,input?input.id:"",
    input?input.getAttribute("data-photo-url"):"",
    combo.getAttribute("data-no-photo")==="1");
}
function comboNextField(combo){
  var modal=combo.closest(".modal");
  if(modal){
    var fields=Array.prototype.slice.call(modal.querySelectorAll(
      "input:not([type=file]):not([data-prod-input]),select,textarea"));
    var all=Array.prototype.slice.call(modal.querySelectorAll(
      "input,select,textarea"));
    var input=comboInput(combo), at=all.indexOf(input);
    return fields.filter(function(el){
      return all.indexOf(el)>at&&!el.disabled
        &&el.offsetParent!==null
        &&["f_unit","f_from","f_img"].indexOf(el.id)<0;
    })[0]||null;
  }
  var weigh=combo.closest(".weigh-line");
  if(weigh) return weigh.querySelector(".weigh-note");
  var kho=combo.closest(".kho-line");
  if(kho) return kho.querySelector(".kl-qty");
  return null;
}
function comboAutofill(combo,opt){
  var kho=combo.closest(".kho-line");
  if(kho){
    var unit=kho.querySelector(".kl-unit");
    if(unit&&opt.unit) unit.value=khoRememberUnit(opt.unit);
  }
  var modal=combo.closest(".modal");
  if(modal&&!kho){
    var unitEl=modal.querySelector("#f_unit");
    if(!unitEl){
      var fromEl=modal.querySelector("#f_from");
      if(fromEl&&fromEl.tagName==="SELECT") unitEl=fromEl;
    }
    if(unitEl&&opt.unit){
      if(unitEl.tagName==="SELECT"){
        var has=Array.prototype.some.call(unitEl.options,function(o){
          return o.value===opt.unit||o.text===opt.unit;
        });
        if(has) unitEl.value=opt.unit;
      }else unitEl.value=khoRememberUnit(opt.unit);
    }
    var priceEl=modal.querySelector("#f_price");
    var saleEl=modal.querySelector("#f_sale");
    if(priceEl&&!priceEl.value&&opt.price)
      priceEl.value=Number(opt.price).toLocaleString("vi-VN");
    if(saleEl&&!saleEl.value&&opt.price)
      saleEl.value=Number(opt.price).toLocaleString("vi-VN");
    var imgEl=modal.querySelector("#f_img");
    if(imgEl){
      var img=normText(opt.label).indexOf("cua")>=0?"Ảnh cua thịt"
        :normText(opt.label).indexOf("bao ngu")>=0?"Ảnh bào ngư"
        :normText(opt.label).indexOf("tom")>=0?"Ảnh tôm sú"
        :normText(opt.label).indexOf("muc")>=0?"Ảnh mực ống":"";
      if(img&&Array.prototype.some.call(imgEl.options,function(o){
        return o.value===img||o.text===img;
      })) imgEl.value=img;
    }
  }
  return comboNextField(combo);
}
function comboSelect(combo,opt,focusNext){
  if(!combo||!opt) return;
  var input=comboInput(combo);
  if(!input) return;
  var nextValue=opt.label;
  if(combo.hasAttribute("data-allow-campaign")){
    var before=productFromCampaign(input.value);
    var suffix="";
    if(before){
      suffix=input.value.slice(before.label.length);
      if(!/^\s*(—|-|:)/.test(suffix)) suffix="";
    }
    if(!suffix) suffix=combo.getAttribute("data-campaign-suffix")||"";
    if(suffix) nextValue=opt.label+suffix;
    combo.setAttribute("data-campaign-suffix",suffix);
  }
  if(input.getAttribute("data-selected")!==opt.value){
    input.removeAttribute("data-photo-file");
    input.removeAttribute("data-photo-url");
  }
  input.value=nextValue;
  input.setAttribute("data-selected",opt.value);
  input.setAttribute("data-code",opt.code||"");
  input.setAttribute("data-sku",opt.sku||"");
  input.setAttribute("data-unit",opt.unit||"");
  input.setAttribute("data-price",opt.price||"");
  input.setAttribute("data-warehouse",opt.warehouse||"");
  input.setAttribute("data-sample-code",opt.sampleCode||opt.code||"");
  var clear=combo.querySelector("[data-prod-clear]");
  if(clear) clear.hidden=false;
  var field=combo.closest(".field");
  if(field) field.classList.remove("invalid");
  comboUpdateMeta(combo,opt);
  comboClose(combo);
  var next=comboAutofill(combo,opt);
  combo.setAttribute("data-suppress","1");
  input.dispatchEvent(new Event("input",{bubbles:true}));
  input.dispatchEvent(new Event("change",{bubbles:true}));
  combo.removeAttribute("data-suppress");
  if(focusNext&&next){
    next.focus({preventScroll:true});
    if(next.select) try{ next.select(); }catch(e){}
  }
}
function comboClear(combo,focus){
  var input=comboInput(combo);
  if(!input) return;
  input.value="";
  input.setAttribute("data-selected","");
  input.setAttribute("data-code","");input.setAttribute("data-sku","");
  input.setAttribute("data-unit","");
  input.setAttribute("data-price","");input.setAttribute("data-warehouse","");input.setAttribute("data-sample-code","");
  input.removeAttribute("data-photo-file");
  input.removeAttribute("data-photo-url");
  var clear=combo.querySelector("[data-prod-clear]");
  if(clear) clear.hidden=true;
  comboUpdateMeta(combo,null);
  combo.setAttribute("data-suppress","1");
  input.dispatchEvent(new Event("input",{bubbles:true}));
  input.dispatchEvent(new Event("change",{bubbles:true}));
  combo.removeAttribute("data-suppress");
  if(focus){
    input.focus({preventScroll:true});
    comboRenderMenu(combo,true);
  }
}
function comboExactOption(combo){
  var input=comboInput(combo);
  if(!input) return null;
  var q=prodNorm(input.value);
  var options=comboOptions(combo);
  var exact=options.filter(function(o){
    return prodNorm(o.value)===q||prodNorm(o.label)===q
      ||prodNorm(o.code)===q||prodNorm(o.sku)===q
      ||prodNorm(o.sampleCode)===q||prodNorm(o.barcode)===q;
  })[0]||null;
  if(!exact&&combo.hasAttribute("data-allow-campaign"))
    exact=productFromCampaign(input.value);
  return exact;
}
function addWeighLine(focus){
  var box=$("weighLines");
  if(!box) return null;
  box.insertAdjacentHTML("beforeend",weighLineHTML("",""));
  var lines=box.querySelectorAll(".weigh-line");
  var line=lines[lines.length-1];
  if(focus&&line){
    var input=line.querySelector("[data-prod-input]");
    if(input){
      input.focus({preventScroll:true});
      comboRenderMenu(input.closest("[data-prod-combo]"),true);
    }
  }
  return line;
}
document.addEventListener("focusin",function(e){
  if(document.body.classList.contains("cfg-text-on")) return;
  var input=e.target.closest?e.target.closest("[data-prod-input]"):null;
  if(input&&input.hasAttribute("data-suppress-open")){
    input.removeAttribute("data-suppress-open");
    return;
  }
  if(input) comboRenderMenu(input.closest("[data-prod-combo]"),true);
});
/* v2.201226.79 June: Kho chạm gợi ý sản phẩm là chọn ngay, quá
   nhạy khi muốn kéo xuống tìm. Chỉ chọn ở pointerup nếu ngón tay
   gần như đứng yên; kéo quá 10px hoặc trình duyệt hủy cử chỉ để
   cuộn menu thì không chọn. Click bàn phím/chương trình vẫn chọn. */
var comboPointer=null,comboPointerSelectedAt=0,comboOutsidePointerAt=0;
function comboCamera(combo){
  if(!combo) return false;
  var input=comboInput(combo);
  if(!input) return false;
  var value=input.getAttribute("data-selected")||"";
  var opt=comboOptions(combo).filter(function(o){
    return o.value===value;
  })[0]||comboExactOption(combo);
  if(!opt) return false;
  var lineScope=combo.closest(".weigh-line,.kho-line,.vt450-card");
  var scope=lineScope||combo.closest(".modal")||combo.closest("form")
    ||document;
  var existing=scope.querySelector
    ?scope.querySelector('input[data-vt450-photo][capture],'
      +'#photoCaptureInput,#promoPhotoInput,'
      +'input[type="file"][accept*="image"][capture]')
    :null;
  if(!existing&&lineScope){
    var outer=combo.closest(".modal")||combo.closest("form");
    if(outer&&outer!==lineScope)
      existing=outer.querySelector(
        'input[data-vt450-photo][capture],'
        +'#photoCaptureInput,#promoPhotoInput,'
        +'input[type="file"][accept*="image"][capture]');
  }
  if(existing&&!existing.hasAttribute("data-prod-camera-input")){
    try{ existing.click(); return true; }
    catch(e){}
  }
  var file=document.createElement("input");
  file.type="file";file.accept="image/*";
  file.setAttribute("capture","environment");
  file.setAttribute("data-prod-camera-input","1");
  file.hidden=true;
  combo.appendChild(file);
  file.addEventListener("change",function(){
    var f=file.files&&file.files[0];
    if(!f){ file.remove(); return; }
    if(!window.vitotDriveUpload){
      if(typeof toast==="function")
        toast("err","Chưa mở được lưu ảnh, thử lại giúp nhé");
      file.remove();return;
    }
    var kind=combo.closest(".weigh-line")?"weigh":"kho";
    var ref=opt.sku||opt.sampleCode||opt.code||opt.label;
    window.vitotDriveUpload(f,kind,ref,file).then(function(up){
      if(input){
        input.setAttribute("data-photo-file",up.fileId||"");
        input.setAttribute("data-photo-url",up.photoUrl||"");
      }
      comboUpdateMeta(combo,opt);
      if(typeof toast==="function")
        toast("ok","Đã chụp ảnh "+opt.label);
    }).catch(function(){
      if(typeof toast==="function")
        toast("err","Chưa lưu được ảnh, chụp lại giúp nhé");
    }).then(function(){ file.remove(); });
  },{once:true});
  try{ file.click(); }
  catch(e){
    file.remove();
    if(typeof toast==="function")
      toast("err","Chưa mở được camera, thử lại giúp nhé");
    return false;
  }
  return true;
}
function comboSelectOption(option){
  if(!option)return false;
  var combo=option.closest("[data-prod-combo]");
  if(!combo)return false;
  var value=option.getAttribute("data-prod-option");
  var code=option.getAttribute("data-prod-option-code")||"";
  var opt=comboOptions(combo).filter(function(o){
    return o.value===value
      &&(!code||String(o.sampleCode||o.code||"")===code);
  })[0];
  if(!opt)return false;
  comboSelect(combo,opt,true);
  return true;
}
document.addEventListener("pointerdown",function(e){
  if(!e.target.closest) return;
  if(e.target.closest("[data-prod-selected-camera],[data-prod-photo-clear],.prod-photo-view")) return;
  var option=e.target.closest("[data-prod-option]");
  if(option){
    comboPointer={id:e.pointerId,option:option,
      x:e.clientX,y:e.clientY,at:Date.now(),moved:false};
    return;
  }
  var combo2=e.target.closest("[data-prod-combo]");
  if(!combo2){ comboOutsidePointerAt=Date.now(); comboCloseAll(null); }
},true);
document.addEventListener("pointermove",function(e){
  if(!comboPointer||e.pointerId!==comboPointer.id)return;
  if(Math.hypot(e.clientX-comboPointer.x,
      e.clientY-comboPointer.y)>10)
    comboPointer.moved=true;
},true);
document.addEventListener("pointerup",function(e){
  if(!comboPointer||e.pointerId!==comboPointer.id)return;
  var tap=comboPointer;comboPointer=null;
  var option=e.target&&e.target.closest
    ?e.target.closest("[data-prod-option]"):null;
  if(!tap.moved&&Date.now()-tap.at<800
      &&option===tap.option&&document.contains(tap.option)){
    e.preventDefault();
    if(comboSelectOption(tap.option))
      comboPointerSelectedAt=Date.now();
  }
},true);
document.addEventListener("pointercancel",function(e){
  if(comboPointer&&e.pointerId===comboPointer.id)
    comboPointer=null;
},true);
document.addEventListener("click",function(e){
  if(!e.target.closest
      ||document.body.classList.contains("cfg-text-on")) return;
  var camera=e.target.closest("[data-prod-selected-camera]");
  if(camera){
    e.preventDefault();e.stopPropagation();
    var camId=camera.getAttribute("data-prod-combo-id");
    var camInput=camId?document.getElementById(camId):null;
    comboCamera(camInput?camInput.closest("[data-prod-combo]"):null);
    return;
  }
  var photoClear=e.target.closest("[data-prod-photo-clear]");
  if(photoClear){
    e.preventDefault();e.stopPropagation();
    var metaBox=photoClear.closest("[data-prod-meta]");
    var clearBtn=metaBox?metaBox.querySelector("[data-prod-selected-camera]"):null;
    var clearId=clearBtn?clearBtn.getAttribute("data-prod-combo-id"):"";
    var clearInput=clearId?document.getElementById(clearId):null;
    var clearCombo=clearInput?clearInput.closest("[data-prod-combo]"):null;
    if(clearInput){
      clearInput.removeAttribute("data-photo-file");
      clearInput.removeAttribute("data-photo-url");
    }
    if(clearCombo) comboUpdateMeta(clearCombo,comboExactOption(clearCombo));
    return;
  }
  var option=e.target.closest("[data-prod-option]");
  if(option){
    e.preventDefault();
    if(Date.now()-comboPointerSelectedAt>=700)
      comboSelectOption(option);
    return;
  }
  var clear=e.target.closest("[data-prod-clear]");
  if(clear){
    e.preventDefault();
    comboClear(clear.closest("[data-prod-combo]"),true);
    return;
  }
  var prodInput=e.target.closest("[data-prod-input]");
  if(prodInput){
    var pCombo=prodInput.closest("[data-prod-combo]");
    var pMenu=comboMenu(pCombo);
    if(pMenu&&pMenu.hidden) comboRenderMenu(pCombo,true);
    return;
  }
  var toggle=e.target.closest("[data-prod-toggle]");
  if(toggle){
    e.preventDefault();
    var combo=toggle.closest("[data-prod-combo]");
    var input=comboInput(combo), menu=comboMenu(combo);
    if(menu&&!menu.hidden){ comboClose(combo); return; }
    if(input) input.focus({preventScroll:true});
    comboRenderMenu(combo,true);
  }
});
document.addEventListener("input",function(e){
  var input=e.target.closest?e.target.closest("[data-prod-input]"):null;
  if(!input) return;
  var combo=input.closest("[data-prod-combo]");
  if(!combo||combo.hasAttribute("data-suppress")) return;
  var exact=comboExactOption(combo);
  if(exact&&(prodNorm(input.value)===prodNorm(exact.label)
      ||prodNorm(input.value)===prodNorm(exact.value)
      ||prodNorm(input.value)===prodNorm(exact.code)
      ||prodNorm(input.value)===prodNorm(exact.sku)
      ||prodNorm(input.value)===prodNorm(exact.sampleCode)
      ||prodNorm(input.value)===prodNorm(exact.barcode))){
    input.setAttribute("data-selected",exact.value);
    input.setAttribute("data-code",exact.code||"");
    input.setAttribute("data-unit",exact.unit||"");
    input.setAttribute("data-price",exact.price||"");
    input.setAttribute("data-warehouse",exact.warehouse||"");
    input.setAttribute("data-sample-code",exact.sampleCode||exact.code||"");
    comboUpdateMeta(combo,exact);
  }else{
    input.setAttribute("data-selected","");
    input.setAttribute("data-code","");input.setAttribute("data-sku","");
    input.setAttribute("data-unit","");
    input.setAttribute("data-price","");input.setAttribute("data-warehouse","");input.setAttribute("data-sample-code","");
    input.removeAttribute("data-photo-file");
    input.removeAttribute("data-photo-url");
    comboUpdateMeta(combo,null);
  }
  var clear=combo.querySelector("[data-prod-clear]");
  if(clear) clear.hidden=!input.value;
  comboRenderMenu(combo);
});
document.addEventListener("keydown",function(e){
  if(document.body.classList.contains("cfg-text-on")) return;
  var note=e.target.closest?e.target.closest(".weigh-note"):null;
  if(note&&e.key==="Enter"){
    e.preventDefault();
    addWeighLine(true);
    return;
  }
  var price=e.target.closest?e.target.closest(".kl-bi"):null;
  if(price&&e.key==="Enter"&&$("khoAddLine")){
    e.preventDefault();
    $("khoAddLine").click();
    return;
  }
  var input=e.target.closest?e.target.closest("[data-prod-input]"):null;
  if(!input) return;
  var combo=input.closest("[data-prod-combo]");
  var menu=comboMenu(combo);
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){
    e.preventDefault();
    if(!menu||menu.hidden){ comboRenderMenu(combo,true); return; }
    var active=Number(combo.getAttribute("data-active")||0);
    comboSetActive(combo,active+(e.key==="ArrowDown"?1:-1));
  }else if(e.key==="Enter"){
    if(menu&&!menu.hidden){
      e.preventDefault();
      var opts=menu.querySelectorAll(".prod-option");
      var active2=Number(combo.getAttribute("data-active")||0);
      var btn=opts[active2]||opts[0];
      if(btn){
        var value=btn.getAttribute("data-prod-option");
        var code=btn.getAttribute("data-prod-option-code")||"";
        var opt=comboOptions(combo).filter(function(o){
          return o.value===value
            &&(!code||String(o.sampleCode||o.code||"")===code);
        })[0];
        if(opt) comboSelect(combo,opt,true);
      }
    }
  }else if(e.key==="Escape"){
    if(menu&&!menu.hidden){
      e.preventDefault();
      e.stopPropagation();
      comboClose(combo);
    }
  }else if(e.key==="Tab"){
    comboClose(combo);
  }
},true);
document.addEventListener("focusout",function(e){
  var input=e.target.closest?e.target.closest("[data-prod-input]"):null;
  if(!input) return;
  var combo=input.closest("[data-prod-combo]");
  if(!combo) return;
  if(e.relatedTarget&&combo.contains(e.relatedTarget)) return;
  setTimeout(function(){
    if(combo.contains(document.activeElement)) return;
    /* 25/12/2026 (June): tắt/ẩn bàn phím mobile chỉ blur, không
       phải bấm ngoài — giữ nguyên danh sách kết quả để chọn tiếp.
       Chỉ đóng khi vừa có pointerdown ngoài combo rõ ràng (đường
       đó đã đóng menu) hoặc chọn/xóa từ khóa. */
    if(Date.now()-comboOutsidePointerAt>700){
      if(typeof window.vtPositionProductCombos==="function")
        window.vtPositionProductCombos();
      return;
    }
    var exact=comboExactOption(combo);
    if(exact&&input.getAttribute("data-selected")!==exact.value)
      comboSelect(combo,exact,false);
    else comboClose(combo);
  },0);
});
function listSearchHTML(placeholder){
  return '<div class="list-search"><label>'+ic("search","sm")
    +'<input type="search" data-list-search placeholder="'+esc(placeholder)+'" aria-label="'+esc(placeholder)+'" autocomplete="off"></label></div>';
}
function rowHTML(it){
  var h='<div class="row" data-cat="'+esc(it.cat||"")+'" data-search="'+esc(it.t+" "+(it.s||""))+'"><div class="r-main"><b>'+esc(it.t)
    +(it.badge?' '+pill(it.badge[0],it.badge[1]):"")+'</b><span>'+esc(it.s||"")+'</span>';
  if(it.prog!=null) h+='<span class="prog"><i style="width:'+it.prog+'%"></i></span>';
  h+='</div>';
  if(it.amt) h+='<div class="r-amt">'+esc(it.amt)+(it.amtSub?'<small>'+esc(it.amtSub)+'</small>':"")+'</div>';
  if(it.acts&&it.acts.length) h+='<div class="row-actions">'+it.acts.map(function(a){return actBtn(a,true);}).join("")+'</div>';
  return h+'</div>';
}
function cardHTML(it){
  var h='<div class="card item-card" data-cat="'+esc(it.cat||"")+'" data-search="'+esc(it.t+" "+(it.s||""))+'"><h4>'+esc(it.t)
    +(it.badge?' '+pill(it.badge[0],it.badge[1]):"")+'</h4>'
    +'<div class="c-sub">'+esc(it.s||"")+'</div>';
  if(it.prog!=null) h+='<span class="prog"><i style="width:'+it.prog+'%"></i></span>';
  if(it.amt) h+='<div class="ic-amt">'+esc(it.amt)+(it.amtSub?'<small>'+esc(it.amtSub)+'</small>':"")+'</div>';
  if(it.acts&&it.acts.length) h+='<div class="row-actions">'+it.acts.map(function(a){return actBtn(a,true);}).join("")+'</div>';
  return h+'</div>';
}
/* Bảng dữ liệu dùng chung (Sale): tiêu đề cột và nhãn mobile
   (data-label) luôn khớp nhau; số căn phải tabular; dòng TỔNG
   cộng đúng các dòng đang hiện sau lọc / tìm / phân trang. */
function dtDec(v){ return String(Math.round(v*10)/10).replace(".",","); }
function dtCell(label,html,cls){
  return '<td'+(cls?' class="'+cls+'"':"")+' data-label="'+esc(label)+'">'+html+'</td>';
}
function dtNameCell(label,name,sub){
  return dtCell(label,'<b>'+esc(name)+'</b>'+(sub?'<span>'+esc(sub)+'</span>':""),"dt-name");
}
function dtActsCell(acts){
  return dtCell("Thao tác",'<div class="row-actions">'
    +acts.map(function(a){return actBtn(a,true);}).join("")+'</div>',"dt-actions");
}
function dtProg(pct){
  return '<span class="prog dt-prog"><i style="width:'
    +Math.max(0,Math.min(100,Math.round(pct)))+'%"></i></span>';
}
function dtTable(label,cols,rows,foot){
  return '<table class="dt-table" aria-label="'+esc(label)+'"><thead><tr>'
    +cols.map(function(c){
        return '<th scope="col"'+(c[1]?' class="'+c[1]+'"':"")+'>'+esc(c[0])+'</th>';
      }).join("")
    +'</tr></thead><tbody>'+rows+'</tbody>'
    +(foot?'<tfoot>'+foot+'</tfoot>':"")+'</table>';
}
function dtTotalName(unit,count,sub){
  return '<td class="dt-name" data-label=""><b data-total-count data-total-unit="'
    +esc(unit)+'">TỔNG · '+count+' '+esc(unit)+'</b>'
    +(sub?'<span>'+esc(sub)+'</span>':"")+'</td>';
}
function dtPanel(icon,tone,title,headExtra,body){
  return '<div class="panel"><div class="panel-head"><span class="chip '+tone+'">'
    +ic(icon)+'</span><h3>'+esc(title)+'</h3>'+(headExtra||"")+'</div>'+body+'</div>';
}
function dtPagedWrap(tableHtml,emptyTitle){
  return '<div data-paged data-paged-unit="dòng" data-filter="all">'+tableHtml
    +'<div class="empty" data-empty hidden><span class="chip grey">'+ic("list")
    +'</span><b>'+esc(emptyTitle)+'</b><p>Không có dòng nào ở bộ lọc này.</p></div></div>';
}
function fmtDtTotal(v,format){
  if(format==="money") return fmtMoney(Math.round(v));
  if(format==="don") return Math.round(v)+" đơn";
  if(format==="ngay") return Math.round(v)+" ngày";
  if(format==="tr") return fmtTr(v);
  if(format==="dec1") return dtDec(v);
  if(format==="pct1") return dtDec(v)+"%";
  if(format==="hours"){
    if(!v) return "—";
    var h=Math.floor(v/60), m=Math.round(v%60);
    return h+" giờ "+(m<10?"0":"")+m+" phút";
  }
  return String(Math.round(v*100)/100).replace(".",",");
}
function updateDtTotals(box,rows){
  if(!box||!box.querySelectorAll) return;
  function sum(key){
    var t=0;
    rows.forEach(function(r){
      var v=r.getAttribute("data-"+key);
      if(v!=null&&v!=="") t+=Number(v)||0;
    });
    return t;
  }
  box.querySelectorAll("[data-total]").forEach(function(td){
    var k=td.getAttribute("data-total");
    td.textContent=fmtDtTotal(sum(k),
      td.getAttribute("data-total-format")||(k==="rev"?"money":"int"));
  });
  box.querySelectorAll("[data-total-avg]").forEach(function(td){
    var k=td.getAttribute("data-total-avg"), vals=[];
    rows.forEach(function(r){
      var v=r.getAttribute("data-"+k);
      if(v!=null&&v!=="") vals.push(Number(v)||0);
    });
    td.textContent=vals.length
      ?fmtDtTotal(vals.reduce(function(a,b){return a+b;},0)/vals.length,
          td.getAttribute("data-total-format")||"dec1"):"—";
  });
  box.querySelectorAll("[data-total-pct]").forEach(function(td){
    var parts=td.getAttribute("data-total-pct").split("/");
    td.textContent=pctTxt(sum(parts[0]),sum(parts[1]));
  });
  box.querySelectorAll("[data-total-ratio]").forEach(function(td){
    var parts=td.getAttribute("data-total-ratio").split("/");
    var den=sum(parts[1]);
    td.textContent=den?fmtDtTotal(sum(parts[0])/den,
      td.getAttribute("data-total-format")||"money"):"—";
  });
  var tc=box.querySelector("[data-total-count]");
  if(tc) tc.textContent="TỔNG · "+rows.length+" "
    +(tc.getAttribute("data-total-unit")||"Sale");
}
function itemsPanel(sc){
  var h="";
  if(sc.filters) h+='<div class="filter-row" role="group" aria-label="Lọc danh sách">'+sc.filters.map(function(f,i){
    return '<button type="button" class="fchip" data-filter="'+esc(f[0])+'" aria-pressed="'+(i===0)+"\">"+esc(f[1])+'</button>';}).join("")+'</div>';
  if(sc.search) h+=listSearchHTML(sc.search);
  /* Riêng Ship giữ bố cục danh sách như hiện tại; các bộ phận còn lại
     dùng lưới thẻ PC tối đa 2 thẻ/dòng + phân trang 30–50 thẻ/trang */
  if(state.dept==="ship"){
    h+='<div class="panel"><div class="rows" data-rows>'+(sc.items||[]).map(rowHTML).join("")+'</div>'
      +'</div>';
    return h;
  }
  h+='<div class="cards" data-paged data-filter="all">'+(sc.items||[]).map(cardHTML).join("")
    +'</div>';
  return h;
}
/* Phân trang danh sách thẻ: PC hiện 30 hoặc 50 thẻ/trang, hết trang
   bấm Sau/số trang chuyển trang mới; mobile hiện tất cả cuộn dọc.
   Bộ lọc danh sách tính lại số thẻ và quay về trang 1. */
function isPcLayout(){ return !shell.classList.contains("mobile") && window.innerWidth>767; }
function pagedCards(box){
  /* Bảng phân trang: mỗi dòng tbody là một mục; thẻ: mỗi thẻ con */
  var tbody=box.querySelector("table.dt-table tbody");
  if(tbody) return Array.prototype.slice.call(tbody.children);
  return Array.prototype.filter.call(box.children,function(el){return !el.hasAttribute("data-empty");});
}
function pageNumbers(page,pages){
  if(pages<=7){ var a=[]; for(var i=1;i<=pages;i++) a.push(i); return a; }
  var keep=[1,page-1,page,page+1,pages].filter(function(p,i,arr){
    return p>=1&&p<=pages&&arr.indexOf(p)===i;
  }).sort(function(x,y){return x-y;});
  var out=[];
  keep.forEach(function(p,i){
    if(i>0&&p-keep[i-1]>1) out.push("…");
    out.push(p);
  });
  return out;
}
function applyPaged(box){
  var cards=pagedCards(box), filter=box.getAttribute("data-filter")||"all";
  var q=box.getAttribute("data-q")||"";
  var matching=cards.filter(function(c){
    if(filter!=="all"&&c.getAttribute("data-cat")!==filter) return false;
    if(!q) return true;
    return normText(c.getAttribute("data-search")||c.textContent).indexOf(q)>=0;
  });
  var per=Number(box.getAttribute("data-per-page"))||30;
  var pages=Math.max(1,Math.ceil(matching.length/per));
  var page=Math.min(Math.max(1,Number(box.getAttribute("data-page"))||1),pages);
  box.setAttribute("data-page",String(page));
  var pc=isPcLayout();
  var start=pc?(page-1)*per:0, end=pc?Math.min(matching.length,start+per):matching.length;
  cards.forEach(function(c){ c.style.display="none"; });
  matching.slice(start,end).forEach(function(c){ c.style.display=""; });
  /* Dòng TỔNG của bảng cộng đúng các dòng khớp lọc / tìm kiếm */
  updateDtTotals(box,matching);
  var empty=box.querySelector("[data-empty]");
  if(empty) empty.hidden=matching.length>0;
  var pager=pagerForBox(box);
  if(pager){
    /* Vừa một trang thì không hiện thanh phân trang thừa;
       chỉ bảng/danh sách dài hơn 30–50 mục mới có thanh của nó */
    pager.hidden=!pc||pages<=1;
    var unit=box.getAttribute("data-paged-unit")||"thẻ";
    pager.querySelector(".pg-info").textContent=matching.length
      ?"Hiển thị "+(start+1)+"–"+end+" / "+matching.length+" "+unit:"0 "+unit;
    var sizeLbl=pager.querySelector(".pg-size");
    if(sizeLbl&&sizeLbl.childNodes[0])
      sizeLbl.childNodes[0].textContent=(unit==="dòng"?"Dòng":"Thẻ")+"/trang ";
    var sel=pager.querySelector("[data-page-size]");
    if(sel){ sel.value=String(per); sel.setAttribute("aria-label","Số "+unit+" mỗi trang"); }
    var pagesEl=pager.querySelector(".pg-pages");
    pagesEl.innerHTML="";
    pageNumbers(page,pages).forEach(function(p){
      if(p==="…"){
        var sp=document.createElement("span");
        sp.className="pg-ellipsis"; sp.textContent="…"; sp.setAttribute("aria-hidden","true");
        pagesEl.appendChild(sp); return;
      }
      var b=document.createElement("button");
      b.type="button"; b.className="pg-btn"; b.textContent=String(p);
      b.setAttribute("data-page-go",String(p));
      b.setAttribute("aria-label","Trang "+p+" / "+pages);
      if(p===page) b.setAttribute("aria-current","page");
      pagesEl.appendChild(b);
    });
    var prev=pager.querySelector("[data-page-prev]"), next=pager.querySelector("[data-page-next]");
    prev.disabled=page<=1; next.disabled=page>=pages;
    prev.setAttribute("aria-label","Trang trước (đang ở trang "+page+"/"+pages+")");
    next.setAttribute("aria-label","Trang sau (đang ở trang "+page+"/"+pages+")");
  }
}
/* Mỗi bảng/danh sách có đúng một thanh phân trang nằm ngay dưới
   chính nó; liên kết hai chiều box <-> pager để lọc, đổi trang
   và đổi số thẻ/trang vẫn đúng danh sách của nó. */
function pagerForBox(box){
  if(box._pager) return box._pager;
  var next=box.nextElementSibling;
  return (next&&next.classList.contains("pager"))?next:null;
}
function boxForPager(pager){
  if(!pager) return null;
  if(pager._box) return pager._box;
  var prev=pager.previousElementSibling;
  return (prev&&prev.hasAttribute("data-paged"))?prev:null;
}
/* Ô tìm kiếm / chip lọc tác động đúng bảng ngay sau nó trong cùng
   panel (hoặc cùng màn), không lấy bảng đầu tiên của màn khi màn
   có nhiều bảng */
function pagedBoxForControl(el){
  if(!el||!el.closest) return null;
  var scopes=[el.closest(".panel"),el.closest(".screen")||content];
  for(var si=0;si<scopes.length;si++){
    var scope=scopes[si];
    if(!scope) continue;
    var boxes=scope.querySelectorAll("[data-paged]");
    for(var i=0;i<boxes.length;i++){
      if(el.compareDocumentPosition(boxes[i])
        &Node.DOCUMENT_POSITION_FOLLOWING) return boxes[i];
    }
    if(boxes.length) return boxes[0];
  }
  return null;
}
function initPagedLists(saved){
  /* Dọn thanh phân trang mồ côi không còn gắn với bảng nào */
  content.querySelectorAll(".pager").forEach(function(pg){
    if(!pg._box||!pg._box.isConnected) pg.remove();
  });
  content.querySelectorAll("[data-paged]").forEach(function(box,bi){
    var sv=saved&&saved[bi];
    if(sv){
      /* Vẽ lại cùng màn: giữ nguyên trang / số thẻ / lọc / tìm kiếm */
      box.setAttribute("data-per-page",sv.per||"30");
      box.setAttribute("data-page",sv.page||"1");
      box.setAttribute("data-filter",sv.filter||"all");
      if(sv.q) box.setAttribute("data-q",sv.q); else box.removeAttribute("data-q");
    }
    if(!box.getAttribute("data-per-page")) box.setAttribute("data-per-page","30");
    if(!box.getAttribute("data-page")) box.setAttribute("data-page","1");
    if(!box.getAttribute("data-filter")) box.setAttribute("data-filter","all");
    var pager=pagerForBox(box);
    if(!pager){
      pager=document.createElement("nav");
      pager.className="pager";
      pager.setAttribute("aria-label","Phân trang danh sách");
      pager.innerHTML='<span class="pg-info"></span>'
        +'<label class="pg-size">Thẻ/trang <select data-page-size aria-label="Số thẻ mỗi trang">'
        +'<option value="30">30</option><option value="50">50</option></select></label>'
        +'<button type="button" class="pg-btn" data-page-prev>‹ Trước</button>'
        +'<span class="pg-pages"></span>'
        +'<button type="button" class="pg-btn" data-page-next>Sau ›</button>';
    }
    box._pager=pager; pager._box=box;
    var tbl=box.querySelector("table.dt-table");
    var panel=box.closest(".panel");
    var h3=panel?panel.querySelector(".panel-head h3"):null;
    var tblName=(h3&&h3.textContent.trim())
      ||(tbl&&tbl.getAttribute("aria-label"))||"danh sách";
    pager.setAttribute("aria-label","Phân trang: "+tblName);
    /* Thanh nằm ngay dưới đúng bảng/danh sách của nó, trong cùng
       panel; không gom mọi thanh xuống cuối màn hình nữa */
    box.parentNode.insertBefore(pager,box.nextSibling);
    applyPaged(box);
  });
}
function applyAllPaged(){
  content.querySelectorAll("[data-paged]").forEach(applyPaged);
}

/* ============================================================
   Giữ vị trí cuộn + thẻ đang thao tác, chống nháy màn hình.
   Nguyên nhân cũ: mọi thao tác đều vẽ lại toàn màn (innerHTML),
   chạy lại animation vào màn và scrollTo(0,0) nên đang ở dưới
   trang là nháy một cái rồi nhảy lên đầu.
   Quy tắc mới:
   - Vẽ lại CÙNG một màn (bấm nút, tick chọn, mở/thu thẻ, lưu
     form/hộp thoại, chuyển tab trong màn, lọc, phân trang,
     đổi kỳ/ngày, đổi PC/mobile): giữ nguyên vị trí cuộn, neo
     theo thẻ đang thao tác (thẻ mất đi thì thẻ kế tiếp đứng
     đúng chỗ đó), giữ trang/lọc/tìm kiếm/thẻ đang mở/focus.
   - Chỉ khi chuyển sang màn hình KHÁC hẳn (đổi bộ phận, bấm
     menu/tab sang màn khác) mới cuộn lên đầu + animation.
   ============================================================ */
var lastRenderedKey=null, lastRenderedDept=null;
var lastAnchorInfo=null, lastAnchorAt=0, lastAnchorScrollY=null;
var lastControlInfo=null, lastControlAt=0;
var preserveToken=0, renderSerial=0;
/* Bộ nhớ vị trí theo từng bộ phận + màn + dạng PC/Mobile.
   Chỉ nằm trong phiên demo hiện tại, không lưu trữ bền. */
var screenViewMemory={};
var historyReady=false, lastHistoryKey=null, suppressHistoryPush=false;
var suppressViewRemember=false;
function viewMemoryKey(dept,screen){
  return dept+":"+screen+":"
    +((state.mobile||window.innerWidth<=767)?"m":"d");
}
function rememberCurrentView(){
  if(!lastRenderedKey) return;
  var i=lastRenderedKey.indexOf(":");
  var saved=captureViewState({forMemory:true});
  saved.fromMemory=true;
  screenViewMemory[viewMemoryKey(
    lastRenderedKey.slice(0,i),lastRenderedKey.slice(i+1))]=saved;
}
function clearScreenViewMemory(){ screenViewMemory={};
  if(typeof window!=="undefined"
      &&typeof window.vtClearScreenDomCache==="function")
    window.vtClearScreenDomCache(); }
function syncHistory(key){
  try{ history.scrollRestoration="manual"; }catch(e){}
  if(lastHistoryKey===key) return;
  var st={vt:1,dept:state.dept,screen:state.screen};
  try{
    if(suppressHistoryPush||!historyReady)
      history.replaceState(st,"");
    else history.pushState(st,"");
    historyReady=true;
  }catch(e){ historyReady=false; }
  lastHistoryKey=key;
}
var ANCHOR_SEL=".ship-card,.dispatch-card,.weigh-card,.inline-detail,.dept-block,.func-grid>button,.quick-card>button,.card,.row,.cod-row,.bill-thumb,.rank,.kpi,.cal-day,.panel,.seg,.filter-row,.list-search,.dispatch-bulk,.pager,.page-head,.set-row,.func-row,tr[data-cat],.dt-table tbody tr,.sm-table tbody tr,article,li";
var ANCHOR_FALLBACK_SEL=".ship-card,.dispatch-card,.weigh-card,.inline-detail,.dept-block,.func-grid>button,.quick-card>button,.card,.row,.cod-row,.bill-thumb,.rank,.cal-day,.dt-table tbody tr,article,li";
function anchorCandidates(){
  return Array.prototype.slice.call(content.querySelectorAll(ANCHOR_SEL));
}
function isShownEl(el){
  if(!el||!el.isConnected) return false;
  var r=el.getBoundingClientRect();
  return r.height>0&&r.width>0&&getComputedStyle(el).display!=="none";
}
function directText(el){
  var t="";
  if(!el) return t;
  for(var i=0;i<el.childNodes.length;i++){
    if(el.childNodes[i].nodeType===3) t+=el.childNodes[i].textContent;
  }
  return t.replace(/\s+/g," ").trim();
}
function anchorKeyOf(el){
  if(!el) return "";
  var type=(el.className&&typeof el.className==="string")?el.className.split(/\s+/)[0]:"el";
  var ship=el.getAttribute&&el.getAttribute("data-ship-code");
  if(ship) return type+":ship:"+ship;
  var chk=el.querySelector?el.querySelector("[data-dispatch-check]"):null;
  if(chk) return type+":dispatch:"+chk.getAttribute("data-dispatch-check");
  if(el.id) return type+":id:"+el.id;
  var cal=el.getAttribute&&el.getAttribute("data-cal-day");
  if(cal) return type+":cal:"+cal;
  var dept=el.getAttribute&&el.getAttribute("data-open-dept");
  if(dept) return type+":dept:"+dept;
  var lblEl=el.querySelector?el.querySelector(".lbl"):null;
  if(lblEl) return type+":lbl2:"+normText(directText(lblEl)||lblEl.textContent).slice(0,80);
  var head=el.querySelector?el.querySelector("h4,h3,h1,.r-main > b,.cod-main > b,b"):null;
  var title=directText(head)||(head?head.textContent.replace(/\s+/g," ").trim():"");
  if(title) return type+":t:"+normText(title).slice(0,80);
  var ph=el.querySelector?el.querySelector("input[placeholder]"):null;
  if(ph) return type+":ph:"+normText(ph.getAttribute("placeholder")).slice(0,80);
  var act=el.querySelector?el.querySelector("[data-act]"):null;
  if(act) return type+":act:"+act.getAttribute("data-act")+"|"+(act.getAttribute("data-arg")||"").slice(0,60);
  var lbl=el.getAttribute&&(el.getAttribute("aria-label")||"");
  if(lbl) return type+":lbl:"+normText(lbl).slice(0,80);
  return type+":x:"+normText(el.textContent).replace(/\s+/g," ").trim().slice(0,80);
}
function describeAnchor(el,offset){
  if(!el) return null;
  var all=anchorCandidates();
  var visibleFallback=all.filter(function(c){
    return c.matches(ANCHOR_FALLBACK_SEL)&&isShownEl(c);
  });
  return {key:anchorKeyOf(el),
    index:all.indexOf(el),
    visibleIndex:visibleFallback.indexOf(el),
    offset:(offset!=null?offset:el.getBoundingClientRect().top),
    fallback:el.matches?el.matches(ANCHOR_FALLBACK_SEL):false};
}
function viewportAnchorInfo(){
  var cands=anchorCandidates().filter(isShownEl);
  var crossing=cands.filter(function(c){
    var r=c.getBoundingClientRect();
    return r.bottom>72&&r.top<window.innerHeight;
  });
  if(!crossing.length) return null;
  /* Neo theo thẻ/hàng nhỏ nhất đang nhìn thấy, không neo theo panel
     lớn bao ngoài — panel đổi chiều cao không xô vị trí đang thao tác */
  crossing.sort(function(a,b){
    return a.getBoundingClientRect().height-b.getBoundingClientRect().height;
  });
  return describeAnchor(crossing[0],crossing[0].getBoundingClientRect().top);
}
function controlRootOf(el){
  if(!el) return "";
  var drawer=document.querySelector(".ds-nav-drawer");
  if(content.contains(el)) return "content";
  if($("sideNav")&&$("sideNav").contains(el)) return "nav";
  if($("tabbar")&&$("tabbar").contains(el)) return "tabs";
  if(drawer&&drawer.contains(el)) return "drawer";
  if(document.querySelector(".toolbar")
      &&document.querySelector(".toolbar").contains(el)) return "toolbar";
  if((document.querySelector(".pc-header")
      &&document.querySelector(".pc-header").contains(el))
    ||(document.querySelector(".m-header")
      &&document.querySelector(".m-header").contains(el))) return "header";
  if($("cfgBar")&&$("cfgBar").contains(el)) return "cfg";
  if($("scrim")&&$("scrim").contains(el)) return "modal";
  if($("acctMenu")&&$("acctMenu").contains(el)) return "acct";
  if(el.closest&&el.closest(".nav-ctx-menu")) return "navctx";
  if(el.closest&&el.closest(".overlay")) return "overlay";
  return "";
}
function controlInfoOf(el){
  if(!el||el===document.body||!el.getAttribute) return null;
  var attrs={};
  for(var i=0;i<el.attributes.length;i++){
    var a=el.attributes[i];
    if(a.name==="id"||a.name==="aria-label"||a.name==="class"
        ||a.name.indexOf("data-")===0) attrs[a.name]=a.value;
  }
  if(!Object.keys(attrs).length) return null;
  var selStart=null,selEnd=null;
  try{ selStart=el.selectionStart; selEnd=el.selectionEnd; }catch(e){}
  return {tag:el.tagName,attrs:attrs,selStart:selStart,selEnd:selEnd,
    root:controlRootOf(el),
    text:(el.textContent||"").replace(/\s+/g," ").trim().slice(0,70)};
}
function findControl(info){
  if(!info) return null;
  var byRoot={content:content,nav:$("sideNav"),tabs:$("tabbar"),
    drawer:document.querySelector(".ds-nav-drawer"),
    toolbar:document.querySelector(".toolbar"),
    header:document.querySelector(".pc-header"),
    cfg:$("cfgBar"),modal:$("scrim"),acct:$("acctMenu")};
  var roots=[byRoot[info.root],content,$("sideNav"),$("tabbar"),
    document.querySelector(".ds-nav-drawer"),
    document.querySelector(".toolbar"),
    document.querySelector(".pc-header"),
    document.querySelector(".m-header"),$("cfgBar"),$("scrim"),
    document.body]
    .filter(function(r,i,a){ return r&&a.indexOf(r)===i; });
  var best=null,bestScore=-1;
  roots.forEach(function(root){
    root.querySelectorAll("button,input,select,textarea,a[href],[tabindex]")
      .forEach(function(el){
      if(el.tagName!==info.tag) return;
      var score=0,ok=true;
      Object.keys(info.attrs).forEach(function(k){
        if(el.getAttribute(k)===info.attrs[k]) score++;
        else if(k==="id"||k==="data-act"||k==="data-go"
            ||k==="data-ship-tab"||k==="data-filter"
            ||k==="data-dept") ok=false;
      });
      if(info.text&&(el.textContent||"").replace(/\s+/g," ").trim()
          .slice(0,70)===info.text) score+=2;
      if(ok&&score>bestScore){ best=el; bestScore=score; }
    });
  });
  return bestScore>0?best:null;
}
function focusNoScroll(el){
  if(!el||el.disabled) return false;
  try{ el.focus({preventScroll:true}); }catch(e){ return false; }
  return document.activeElement===el;
}
/* Ghi nhớ thẻ + nút đang thao tác ngay từ lúc chạm/bấm, để hộp
   thoại lưu xong vẫn quay về đúng thẻ đó dù trang có xô lệch. */
function rememberInteraction(target){
  if(!target||!target.closest) return;
  var root=controlRootOf(target);
  if(!root) return;
  var ctl=target.closest("button,input,select,textarea,a[href],[tabindex]");
  if(ctl){ lastControlInfo=controlInfoOf(ctl); lastControlAt=Date.now(); }
  if(root==="content"){
    var card=target.closest(ANCHOR_SEL);
    if(card){
      lastAnchorInfo=describeAnchor(card);
      lastAnchorAt=Date.now();
      lastAnchorScrollY=window.scrollY||0;
    }
  }
}
document.addEventListener("pointerdown",function(e){ rememberInteraction(e.target); },true);
document.addEventListener("click",function(e){ rememberInteraction(e.target); },true);
document.addEventListener("focusin",function(e){
  rememberInteraction(e.target);
},true);
/* Người dùng tự cuộn thì hủy mọi neo chỉnh muộn, không giành cuộn */
["wheel","touchmove"].forEach(function(ev){
  window.addEventListener(ev,function(){ preserveToken++; },{passive:true});
});
/* Form nháp trong nội dung: chỉ giữ ô đã sửa khác giá trị gốc.
   Khi quay lại, giá trị gốc còn khớp mới khôi phục — dữ liệu mới
   tải hoặc vừa lưu xong không bị bản nháp cũ ghi đè. Không giữ
   PIN/mật khẩu/file/hidden trong bộ nhớ vị trí. */
function formControlList(){
  return Array.prototype.slice.call(
    content.querySelectorAll("input,select,textarea"))
    .filter(function(el){
      var t=(el.type||"").toLowerCase();
      return ["password","file","hidden","button","submit","reset","image"]
        .indexOf(t)<0;
    });
}
function formControlSignature(el){
  var parts=[el.tagName,(el.type||"").toLowerCase(),el.id||"",
    el.name||"",el.getAttribute("aria-label")||"",
    el.getAttribute("placeholder")||"",
    String(el.className||"").split(/\s+/).filter(function(c){
      return c&&c!=="invalid"&&c!=="kp-bad"&&c!=="on";
    }).join(".")];
  if(el.attributes) for(var i=0;i<el.attributes.length;i++){
    var a=el.attributes[i];
    if(a.name.indexOf("data-")===0
        &&["data-selected","data-code","data-unit","data-price",
          "data-suppress-open","data-cfg-key"].indexOf(a.name)<0)
      parts.push(a.name+"="+a.value);
  }
  if((el.type==="radio"||el.type==="checkbox")&&el.name)
    parts.push("value="+el.value);
  return parts.join("|");
}
function formBaseline(el){
  if(el.tagName==="SELECT"){
    var vals=[];
    Array.prototype.forEach.call(el.options,function(o){
      if(o.defaultSelected) vals.push(o.value);
    });
    if(!vals.length&&!el.multiple&&el.options.length)
      vals=[el.options[0].value];
    return vals;
  }
  if(el.type==="checkbox"||el.type==="radio") return !!el.defaultChecked;
  return el.defaultValue||"";
}
function formCurrent(el){
  if(el.tagName==="SELECT")
    return Array.prototype.map.call(el.selectedOptions||[],
      function(o){ return o.value; });
  if(el.type==="checkbox"||el.type==="radio") return !!el.checked;
  return el.value||"";
}
function captureFormDrafts(){
  var list=formControlList(), seen={}, drafts=[];
  list.forEach(function(el){
    var sig=formControlSignature(el);
    var occ=seen[sig]||0; seen[sig]=occ+1;
    var base=formBaseline(el), cur=formCurrent(el);
    var prod=el.hasAttribute&&el.hasAttribute("data-prod-input");
    var selected=prod?el.getAttribute("data-selected")||"":"";
    if(JSON.stringify(base)===JSON.stringify(cur)&&!selected) return;
    drafts.push({sig:sig,occ:occ,base:base,cur:cur,
      selected:selected,
      code:prod?el.getAttribute("data-code")||"":"",
      unit:prod?el.getAttribute("data-unit")||"":"",
      price:prod?el.getAttribute("data-price")||"":""});
  });
  return drafts;
}
