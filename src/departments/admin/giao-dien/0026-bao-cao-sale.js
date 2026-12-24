"use strict";
def("admin:bao-cao-sale",{sub:"Báo cáo Sale",src:"demo",search:"Tìm Sale…",
  filters:[["all","Tất cả"],["hom-nay","Hôm nay"],["da-sua","Đã sửa"]],
  items:[
    {t:"Vũ Thùy Linh — báo cáo 15/12",s:"21 đơn · doanh thu cá nhân 18.400.000đ",badge:["Hôm nay","blue"],cat:"hom-nay",acts:[["Xem","detail","Báo cáo Vũ Thùy Linh 15/12|Ngày báo cáo:15/12/2026|Tổng đơn:21|Lead:64|Đơn lead mới:19|Doanh thu:18.400.000đ","gray","eye"],["Sửa giữ vết","form:report-edit","tinted","edit"]]},
    {t:"Giang Ngọc Bích — báo cáo 15/12",s:"13 đơn · doanh thu cá nhân 9.100.000đ",badge:["Hôm nay","blue"],cat:"hom-nay",acts:[["Xem","detail","Báo cáo Giang Ngọc Bích 15/12|Ngày báo cáo:15/12/2026|Tổng đơn:13|Lead:40|Đơn lead mới:12|Doanh thu:9.100.000đ","gray","eye"],["Sửa giữ vết","form:report-edit","tinted","edit"]]},
    {t:"Hoàng Thị Quỳnh — báo cáo 14/12",s:"June (Admin) đã sửa 1 lần lúc 09:12 · có vết sửa",badge:["Đã sửa","amber"],cat:"da-sua",acts:[["Xem vết sửa","detail","Vết sửa báo cáo Hoàng Thị Quỳnh|Trước:5 đơn|Sau:6 đơn|Người sửa:June (Admin)|Lúc:09:12 15/12","gray","history"]]}
  ]});
