"use strict";
def("admin:nhan-vien-dang-lam",{sub:"Tài khoản đang online và việc đang làm lúc này",src:"demo",
  filters:[["all","Tất cả"],["sale","Sale"],["kho","Kho"],["ship","Ship"],["vandon","Vận đơn"]],
  items:[
    {t:"Vũ Thùy Linh",s:"Sale · Offline · vào ca 08:02",badge:["Đang làm","green"],cat:"sale",acts:[["Xem KPI","go","admin:tong-quan-sale","tinted","target"]]},
    {t:"Giang Ngọc Bích",s:"Sale · Offline · vào ca 08:05",badge:["Đang làm","green"],cat:"sale",acts:[["Xem KPI","go","admin:tong-quan-sale","tinted","target"]]},
    {t:"Nguyễn Thị Thanh Trúc",s:"Sale · Online · vào ca 09:01",badge:["Đang làm","green"],cat:"sale",acts:[["Xem KPI","go","admin:tong-quan-sale","tinted","target"]]},
    {t:"Đoàn Thị Phương Mai",s:"Quản lí Kho · đang điều phối cân hàng",badge:["Đang làm","green"],cat:"kho",acts:[["Xem Kho","go","admin:kho-so","tinted","box"]]},
    {t:"Lê Tuấn Sơn",s:"Ship nhà · đang giao hàng",badge:["Đang làm","green"],cat:"ship",acts:[["Xem giám sát","go","admin:van-don-giam-sat","tinted","route"]]},
    {t:"Vận đơn trực ca",s:"Vận đơn · điều phối đơn chờ chuyển hàng",badge:["Đang làm","green"],cat:"vandon",acts:[["Mở giám sát","go","admin:van-don-giam-sat","tinted","route"]]}
  ]});
