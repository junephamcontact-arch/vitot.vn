"use strict";
var TREE_COMMON_REMOVE=["cay-van-hanh","luong-kin-van-hanh",
  "cay-luong-kin","lich-lam-viec","lich-sale","lich-lam",
  "lich-cham-cong","lich-kho","thong-bao","nhac-viec",
  "loi-cua-toi","quy-trinh-quy-dinh","tai-khoan","de-xuat"];
Object.keys(DEPTS).forEach(function(dk){
  if(dk==="giamdoc"||dk==="admin") return;
  var d=DEPTS[dk];
  d.groups.forEach(function(g){
    g[1]=g[1].filter(function(it){
      return TREE_COMMON_REMOVE.indexOf(it[0])<0;
    });
  });
  d.groups=d.groups.filter(function(g){
    return g[1].length;
  });
  var items=[
    ["lich-lam-viec","Lịch làm việc","cal"],
    ["thong-bao","Thông báo","bell"],
    ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
    ["de-xuat","Đề xuất","flag"],
    ["cay-luong-kin","Cây vận hành · Luồng kín","tree"]];
  if(S[dk+":nhac-viec"])
    items.push(["nhac-viec","Nhắc việc của tôi","flag",1]);
  if(S[dk+":loi-cua-toi"])
    items.push(["loi-cua-toi","Lỗi & phạt của tôi","alert"]);
  items.push(["tai-khoan","Cài đặt cá nhân","user"]);
  d.groups.push(["Chung",items,"file"]);
  def(dk+":de-xuat",{sub:"",src:"demo",custom:"proposals"});
  def(dk+":cay-luong-kin",{sub:"",src:"demo",
    custom:"cayLuongKin"});
  TITLES[dk+":de-xuat"]="Đề xuất";
  TITLES[dk+":cay-luong-kin"]="Cây vận hành · Luồng kín";
  TITLES[dk+":lich-lam-viec"]="Lịch làm việc";
  TITLES[dk+":thong-bao"]="Thông báo";
  TITLES[dk+":quy-trinh-quy-dinh"]="Quy trình & Quy định";
});
