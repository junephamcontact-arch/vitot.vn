"use strict";
def("kho:lich-kho",{sub:"Lịch làm của đội Kho",src:"demo",
  items:[
    {t:"Hôm nay · ca sáng",s:"Đoàn Thị Phương Mai · Bùi Thúy Hằng · Đoàn Thị Lành đang làm",badge:["Đang làm","green"],acts:[["Chi tiết","detail","Lịch kho hôm nay|Quản lí Kho:Đoàn Thị Phương Mai|Kho:Bùi Thúy Hằng, Đoàn Thị Lành","gray","eye"]]},
    {t:"Ngày mai · ca sáng",s:"Đoàn Thị Phương Mai chưa đăng ký · đăng ký trước 20:00 hôm nay",badge:["Chưa đăng ký","amber"],acts:[["Đăng ký ca","kho-shift-reg","Đoàn Thị Phương Mai","primary","check"]]}
  ]});
