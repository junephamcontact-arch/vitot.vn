"use strict";
TITLES["hcns:luong"]="Lương · Thưởng · Phạt";

/* CHUNG toàn công ty đủ 7 mục + nhắc việc/lỗi cá nhân */
Object.keys(DEPTS).forEach(function(dk){
  if(dk==="giamdoc") return;
  def(dk+":cham-cong-ca-nhan",{sub:"",src:"demo",
    custom:"commonAtt"});
  TITLES[dk+":cham-cong-ca-nhan"]="Chấm công";
  var d=DEPTS[dk];
  var chung=d.groups.filter(function(g){
    return g[0]==="Chung"; })[0];
  if(!chung){ chung=["Chung",[],"file"]; d.groups.push(chung); }
  var extra=(chung[1]||[]).filter(function(it){
    return it[0]==="nhac-viec"||it[0]==="loi-cua-toi";
  });
  var items=[
    ["lich-lam-viec","Lịch làm việc","cal"],
    ["cham-cong-ca-nhan","Chấm công","clock"],
    ["thong-bao","Thông báo","bell"],
    ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
    ["de-xuat","Đề xuất","flag"]];
  extra.forEach(function(it){ items.push(it); });
  if(dk==="admin"){
    def("admin:cai-dat-ca-nhan",{sub:"",src:"demo",
      custom:"account"});
    TITLES["admin:cai-dat-ca-nhan"]="Cài đặt cá nhân";
    TITLES["giamdoc:cai-dat-ca-nhan"]="Cài đặt cá nhân";
    TITLES["giamdoc:cham-cong-ca-nhan"]="Chấm công";
    items.push(["cai-dat-ca-nhan","Cài đặt cá nhân","user"]);
  }else{
    items.push(["tai-khoan","Cài đặt cá nhân","user"]);
    TITLES[dk+":tai-khoan"]="Cài đặt cá nhân";
  }
  items.push(["cay-luong-kin","Cây vận hành · Luồng kín",
    "tree"]);
  chung[1]=items;
});
