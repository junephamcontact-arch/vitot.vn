"use strict";
def("admin:nhac-viec",{sub:"Nhắc việc",src:"demo",
  headActs:[["Tạo nhắc việc","form:remind","primary","plus"]],
  filters:[["all","Tất cả"],["chua-xong","Chưa xong"],["xong","Đã xong"]],
  items:[
    {t:"Rà soát 17 đơn Mới tồn",s:"June (Admin) giao cho June · Hạn 12:00 hôm nay",badge:["Chưa xong","amber"],cat:"chua-xong",acts:[["Đánh dấu xong","done","Đã đánh dấu xong việc rà soát đơn Mới tồn","primary","check"],["Giao lại","form:remind","gray","users"]]},
    {t:"Đối soát COD hôm qua còn thiếu 1 đơn",s:"June (Admin) giao cho Vận đơn trực ca · Hạn 15:00 hôm nay",badge:["Chưa xong","amber"],cat:"chua-xong",acts:[["Đánh dấu xong","done","Đã đánh dấu xong việc đối soát COD","primary","check"]]},
    {t:"Kiểm tra tồn cua thịt cuối ca",s:"June (Admin) giao cho Đoàn Thị Phương Mai · Đã xong 09:40",badge:["Đã xong","green"],cat:"xong",acts:[["Xem lại","detail","Kiểm tra tồn cua thịt|Người giao:June (Admin)|Người làm:Đoàn Thị Phương Mai (Quản lí Kho)|Xong lúc:09:40","gray","eye"]]}
  ]});
