"use strict";
if(S["ship:don-cua-toi"]){
  S["ship:don-cua-toi"]=Object.assign({},
    S["ship:don-cua-toi"],{custom:"deptHomeStd"});
  TITLES["ship:don-cua-toi"]="Đơn của tôi";
}
/* HCNS riêng: chấm công giám sát + lương, khác chấm công
   cá nhân ở CHUNG */
DEPTS.hcns.groups.forEach(function(g){
  g[1].forEach(function(it){
    if(it[0]==="cham-cong") it[1]="Chấm công & lương";
    if(it[0]==="luong") it[1]="Lương · Thưởng · Phạt";
  });
});
