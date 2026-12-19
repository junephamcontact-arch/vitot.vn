"use strict";
(function(){
  /* Admin/Giám đốc: bỏ hub Chấm công ở HCNS; Giám sát tính
     lương vào Lương · Thưởng · Phạt, Hình thức mặc định vào
     Nhân sự; Chấm công cá nhân chỉ ở CHUNG */
  if(TREE_HUBS["luong-thuong-phat"]
      &&!TREE_HUBS["luong-thuong-phat"].items.some(
        function(it){ return it[0]==="giam-sat-cham-cong"; }))
    TREE_HUBS["luong-thuong-phat"].items.unshift(
      ["giam-sat-cham-cong","Giám sát tính lương","wallet"]);
  if(TREE_HUBS["hcns-nhan-su"]
      &&!TREE_HUBS["hcns-nhan-su"].items.some(
        function(it){ return it[0]==="ca-chuan"; }))
    TREE_HUBS["hcns-nhan-su"].items.push(
      ["ca-chuan","Hình thức mặc định","cal"]);
  delete TREE_HUBS["hcns-cham-cong"];
  DEPTS.admin.groups.forEach(function(g){
    if(g[0]==="HCNS")
      g[1]=g[1].filter(function(it){
        return it[0]!=="hcns-cham-cong"; });
  });
  TITLES["admin:giam-sat-cham-cong"]="Giám sát tính lương";
  TITLES["giamdoc:giam-sat-cham-cong"]="Giám sát tính lương";
  if(typeof TREE_SCREEN_GROUP!=="undefined"){
    TREE_SCREEN_GROUP["lich-lam-viec"]=6;
    TREE_SCREEN_GROUP["quy-trinh-quy-dinh"]=6;
    TREE_SCREEN_GROUP["giam-sat-cham-cong"]=3;
    TREE_SCREEN_GROUP["ca-chuan"]=3;
  }
  if(typeof TREE_SCREEN_HUB!=="undefined"){
    TREE_SCREEN_HUB["giam-sat-cham-cong"]=
      "luong-thuong-phat";
    TREE_SCREEN_HUB["ca-chuan"]="hcns-nhan-su";
    delete TREE_SCREEN_HUB["cham-cong-hcns"];
  }
  /* HCNS: màn chấm công giám sát đổi tên đúng việc của nó,
     không trùng Chấm công ở CHUNG */
  DEPTS.hcns.groups.forEach(function(g){
    g[1].forEach(function(it){
      if(it[0]==="cham-cong"){
        it[1]="Giám sát tính lương"; it[2]="wallet";
      }
    });
  });
  DEPTS.hcns.tabs=DEPTS.hcns.tabs.map(function(tab){
    return tab[0]==="cham-cong"
      ?["cham-cong","Tính lương","wallet"]:tab;
  });
  TITLES["hcns:cham-cong"]="Giám sát tính lương";
  if(typeof DEPT_HOME!=="undefined"&&DEPT_HOME.hcns){
    DEPT_HOME.hcns.viec.forEach(function(r){
      if(r[2]==="cham-cong") r[0]="Giám sát tính lương";
    });
    DEPT_HOME.hcns.bao.forEach(function(r){
      if(r[1]==="cham-cong") r[0]="Giám sát tính lương";
    });
  }
  /* Mọi bộ phận: cùng một màn chỉ xuất hiện một lần trong
     menu; màn thuộc CHUNG thì giữ ở CHUNG, gỡ ở nhóm khác */
  Object.keys(DEPTS).forEach(function(dk){
    if(dk==="giamdoc") return; /* dùng chung menu Admin */
    var d=DEPTS[dk], seen={};
    var chung=d.groups.filter(function(g){
      return g[0]==="Chung"; })[0];
    if(chung) chung[1]=chung[1].filter(function(it){
      if(seen[it[0]]) return false;
      seen[it[0]]=true; return true;
    });
    d.groups.forEach(function(g){
      if(g===chung) return;
      g[1]=g[1].filter(function(it){
        if(seen[it[0]]) return false;
        seen[it[0]]=true; return true;
      });
    });
    d.groups=d.groups.filter(function(g){
      return g[1].length||g[0]==="Chung"; });
  });
  DEPTS.giamdoc.groups=DEPTS.admin.groups;
  DEPTS.giamdoc.tabs=DEPTS.admin.tabs;
})();

/* ----- Chi tiết inline ngay dưới hàng/thẻ được bấm ----- */
state.inlineDetail=null;
