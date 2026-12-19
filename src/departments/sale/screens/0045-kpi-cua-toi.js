"use strict";
def("sale:kpi-cua-toi",{sub:"Tiến độ, hạng, điểm thái độ và lỗi của mình",src:"demo",
  kpis:[["target","Tiến độ KPI","62<small>%</small>","Kế hoạch tháng này","","",""],["chart","Hạng trong đội","3<small>/9</small>","Trong đội Sale","","",""],["star","Điểm thái độ","8,6<small>/10</small>","4 mục chấm","","",""]],
  items:[
    {t:"Doanh thu bán hàng",s:"Đã đạt 62% kế hoạch cá nhân",amt:"62%",prog:62,badge:["Đang chạy","blue"],acts:[["Chi tiết","detail","KPI cá nhân|Tiến độ:62%|Hạng:3/9","gray","eye"]]},
    {t:"Điểm thái độ 4 mục",s:"Với khách 9 · quy trình 8 · phối hợp 9 · chủ động 8",amt:"8,6/10",badge:["Tốt","green"],acts:[["Chi tiết","detail","Thái độ|Với khách:9|Quy trình:8|Phối hợp đội:9|Chủ động báo cáo:8","gray","eye"]]},
    {t:"Lỗi của tôi",s:"1 lỗi nhẹ · chưa bị phạt tiền",amt:"1 lỗi",badge:["Nhắc nhở","amber"],acts:[["Chi tiết","detail","Lỗi của tôi|Số lỗi:1|Mức:Nhắc nhở|Phạt tiền:Chưa","gray","eye"]]}
  ]});
