"use strict";
def("sale:nhac-viec",{sub:"Việc được giao cho bạn",src:"demo",
  items:[
    {t:"Đăng ký lịch tuần tới trước thứ 7",s:"June (Admin) giao cho Vũ Thùy Linh · hạn thứ 7 tuần này",badge:["Chưa xong","amber"],acts:[["Đánh dấu xong","done","Đã đánh dấu xong việc đăng ký lịch tuần tới","primary","check"],["Mở lịch làm","go","sale:lich-lam","gray","cal"]]},
    {t:"Nộp báo cáo ngày trước 21:00",s:"Việc hằng ngày của Vũ Thùy Linh",badge:["Chưa xong","amber"],acts:[["Mở báo cáo","go","sale:bao-cao-ngay","tinted","file"]]}
  ]});
