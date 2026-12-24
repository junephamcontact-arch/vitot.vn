"use strict";
def("sale:ot",{sub:"Đăng ký làm thêm giờ",src:"demo",
  headActs:[["Đăng ký OT","form:ot","primary","plus"]],
  items:[
    {t:"OT tối nay 17:30–19:30",s:"Vũ Thùy Linh đã đăng ký · chờ June (Admin) duyệt",badge:["Chờ duyệt","amber"],acts:[["Hủy đăng ký","confirm","Đã hủy đăng ký OT tối nay","danger-tinted","x"]]},
    {t:"OT 14/12 · 2 giờ",s:"June (Admin) đã duyệt · Vũ Thùy Linh đã làm",badge:["Đã duyệt","green"],acts:[["Chi tiết","detail","OT 14/12 của Vũ Thùy Linh|Giờ:17:30–19:30|Người duyệt:June (Admin)|Trạng thái:Đã duyệt","gray","eye"]]}
  ]});
